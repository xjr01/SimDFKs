"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const PlaybackGroup = require("../static/js/playback.js");

// A small DOM/media double executes the actual app event handlers. Browser
// decoding, visual layout, and autoplay policy still require browser review.
function setup() {
  const nodes = [];
  class Element extends EventTarget {
    constructor(tag) {
      super();
      this.tagName = tag;
      this.children = [];
      this.attributes = new Map();
      this.style = { setProperty() {} };
      this.currentTime = 0;
      this.readyState = 1;
      this.paused = true;
      this.ended = false;
      this.disabled = false;
      this.htmlWrites = 0;
      nodes.push(this);
    }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    removeAttribute(name) { this.attributes.delete(name); }
    set innerHTML(value) { this.html = value; this.children = []; this.htmlWrites += 1; }
    get innerHTML() { return this.html; }
    set src(value) { this.setAttribute("src", value); }
    get src() { return this.getAttribute("src"); }
    play() { this.paused = false; this.ended = false; return Promise.resolve(); }
    pause() { this.paused = true; }
    load() {}
    setPointerCapture() {}
    getBoundingClientRect() { return { top: 500 }; }
  }
  const document = new EventTarget();
  document.createElement = tag => new Element(tag);
  document.getElementById = id => nodes.find(node => node.id === id) || null;
  document.querySelectorAll = () => [];
  document.hidden = false;
  for (const id of ["chapters", "hero-video", "hero-toggle", "hero-seek", "hero-time"]) {
    const node = new Element(id === "hero-video" ? "video" : "div");
    node.id = id;
    node.isConnected = true;
  }
  const groups = [];
  class ObservedGroup extends PlaybackGroup {
    constructor(items, options) {
      super(items, { ...options, schedule: () => 1, cancel() {} });
      groups.push(this);
    }
  }
  const window = new EventTarget();
  Object.assign(window, {
    SIMDFKS_DEMOS: require("../static/js/demos.js"),
    SimDFKsPlaybackGroup: ObservedGroup,
    matchMedia: () => Object.assign(new EventTarget(), { matches: true })
  });
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../static/js/app.js"), "utf8"), {
    window, document, setTimeout, clearTimeout, requestAnimationFrame() {}
  });
  return { groups, nodes, document };
}

async function settle() { for (let i = 0; i < 12; i++) await Promise.resolve(); }
const click = node => node.dispatchEvent(new Event("click"));

test("the reduced-motion teaser starts on its poster and seeking preserves pause", () => {
  const { document } = setup();
  const video = document.getElementById("hero-video");
  const seek = document.getElementById("hero-seek");
  const time = document.getElementById("hero-time");
  assert.equal(video.currentTime, 8.8);
  video.duration = 14.12;
  seek.value = "7.04";
  seek.dispatchEvent(new Event("input"));
  assert.equal(video.currentTime, 7.04);
  assert.equal(time.textContent, "7.04s / 14.12s");
  assert.ok(video.paused);
  video.currentTime = 0;
  video.dispatchEvent(new Event("timeupdate"));
  assert.equal(time.textContent, "0.00s / 14.12s");
});

test("clock updates keep the play button target stable and Pause stops every video", async () => {
  const { groups, nodes } = setup();
  const group = groups[1];
  const play = nodes.filter(node => node.className === "play-button")[1];
  click(play);
  await settle();
  assert.equal(group.playing, true);
  const children = [...play.children];
  const iconWrites = children[0].htmlWrites;
  for (let i = 1; i <= 20; i++) {
    group.master.video.currentTime = i / 100;
    group.tick();
  }
  assert.deepEqual(play.children, children);
  assert.equal(play.htmlWrites, 0);
  assert.equal(children[0].htmlWrites, iconWrites);
  assert.equal(children[1].textContent, "Pause all");
  click(play);
  assert.equal(group.playing, false);
  assert.ok(group.items.every(item => item.video.paused));
  assert.equal(children[1].textContent, "Play all");
});

test("the visible Pause all button remains usable while metadata loads", async () => {
  const { groups, nodes } = setup();
  const group = groups[1];
  const play = nodes.filter(node => node.className === "play-button")[1];
  group.items.forEach(item => { item.video.readyState = 0; });
  click(play);
  assert.equal(group.loading, true);
  assert.equal(play.disabled, false);
  assert.equal(play.children[1].textContent, "Pause all");
  click(play);
  assert.equal(group.loading, false);
  group.items.forEach(item => {
    item.video.readyState = 1;
    item.video.dispatchEvent(new Event("loadedmetadata"));
  });
  await settle();
  assert.equal(group.playing, false);
  assert.ok(group.items.every(item => item.video.paused));
  assert.equal(play.children[1].textContent, "Play all");
});

test("repeated Play all / Pause all clicks stay in sync with actual video state", async () => {
  const { groups, nodes } = setup();
  const group = groups[2];
  const play = nodes.filter(node => node.className === "play-button")[2];
  for (let i = 0; i < 20; i++) {
    click(play);
    await settle();
    assert.equal(group.playing, true);
    assert.ok(group.items.every(item => !item.video.paused));
    click(play);
    assert.equal(group.playing, false);
    assert.ok(group.items.every(item => item.video.paused));
  }
});
