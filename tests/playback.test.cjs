"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const PlaybackGroup = require("../static/js/playback.js");

function makeHarness(durations = [1, 4], overrides = {}) {
  const scheduled = new Map();
  let nextFrame = 0;
  const items = durations.map(duration => ({
    duration, fps: 20,
    video: {
      currentTime: 0, playbackRate: 1, paused: true, ended: false,
      play() { this.paused = false; this.ended = false; return Promise.resolve(); },
      pause() { this.paused = true; }
    }
  }));
  const group = new PlaybackGroup(items, {
    schedule(fn) { const id = ++nextFrame; scheduled.set(id, fn); return id; },
    cancel(id) { scheduled.delete(id); },
    ...overrides
  });
  return { group, items, scheduled };
}

test("comparison starts all clips together at the configured slow-motion rate", async () => {
  const { group, items } = makeHarness([1, 1, 1], { rate: 0.25 });
  await group.play();
  assert.equal(group.playing, true);
  assert.ok(items.every(item => !item.video.paused && item.video.currentTime === 0 && item.video.playbackRate === 0.25));
});

test("a shorter clip holds its last frame without looping while the longer clip continues", async () => {
  const { group, items } = makeHarness();
  await group.play();
  items[0].video.currentTime = 1;
  items[0].video.ended = true;
  items[1].video.currentTime = 2.4;
  group.tick();
  assert.equal(items[0].video.paused, true);
  assert.ok(Math.abs(items[0].video.currentTime - 0.95) < 0.00001);
  assert.equal(items[1].video.paused, false);
  assert.equal(group.time, 2.4);
  assert.equal(group.playing, true);
});

test("comparison seeks clamp each clip independently and remain paused", async () => {
  const { group, items } = makeHarness();
  await group.seek(2.5);
  assert.equal(group.time, 2.5);
  assert.equal(items[0].video.currentTime, 0.95);
  assert.equal(items[1].video.currentTime, 2.5);
  assert.ok(items.every(item => item.video.paused));
  await group.seek(-10);
  assert.equal(group.time, 0);
  await group.seek(999);
  assert.equal(group.time, 4);
});

test("seeking backward resumes an ended short clip within a running comparison", async () => {
  const { group, items } = makeHarness();
  await group.play();
  items[1].video.currentTime = 2;
  group.tick();
  await group.seek(0.4);
  assert.equal(group.playing, true);
  assert.equal(items[0].video.currentTime, 0.4);
  assert.equal(items[0].video.paused, false);
});

test("the final frame stops the group; replay resets every clip", async () => {
  const { group, items } = makeHarness();
  await group.play();
  items[1].video.currentTime = 4;
  items[1].video.ended = true;
  group.tick();
  assert.equal(group.playing, false);
  assert.equal(group.state.ended, true);
  assert.ok(items.every(item => item.video.paused));
  await group.play();
  assert.equal(group.time, 0);
  assert.ok(items.every(item => !item.video.paused && item.video.currentTime === 0));
});

test("playing after a seek into the last frame restarts the clock", async () => {
  const { group, items } = makeHarness([1, 4]);
  await group.seek(3.99);
  await group.play();
  assert.equal(group.time, 0);
  assert.ok(items.every(item => !item.video.paused));
});

test("pausing during an asynchronous load cancels the pending playback", async () => {
  const pending = [];
  const { group, items } = makeHarness([1, 2], {
    load: () => new Promise(resolve => pending.push(resolve))
  });
  const playback = group.play();
  assert.equal(group.loading, true);
  group.pause();
  pending.forEach(resolve => resolve());
  await playback;
  assert.equal(group.loading, false);
  assert.equal(group.playing, false);
  assert.ok(items.every(item => item.video.paused));
});

test("a load failure is visible and can be retried", async () => {
  let failed = false;
  const { group } = makeHarness([1], {
    load: () => { if (!failed) { failed = true; return Promise.reject(new Error("Missing video")); } return Promise.resolve(); }
  });
  await group.play();
  assert.equal(group.playing, false);
  assert.equal(group.error, "Missing video");
  await group.play();
  assert.equal(group.playing, true);
  assert.equal(group.error, "");
});

test("changing speed updates every member and rejects invalid rates", async () => {
  const { group, items } = makeHarness();
  await group.play();
  group.setRate(0.5);
  assert.ok(items.every(item => item.video.playbackRate === 0.5));
  group.setRate(-1);
  assert.equal(group.rate, 0.5);
});

test("simultaneous seek requests use the most recent requested position", async () => {
  const pending = [];
  const { group, items } = makeHarness([2, 4], {
    load: () => new Promise(resolve => pending.push(resolve))
  });
  const first = group.seek(1.4);
  const second = group.seek(0.6);
  pending.forEach(resolve => resolve());
  await Promise.all([first, second]);
  assert.equal(group.time, 0.6);
  assert.ok(items.every(item => item.video.currentTime === 0.6));
});

test("drift is corrected against the longest media clock", async () => {
  const { group, items } = makeHarness([3, 4]);
  await group.play();
  items[0].video.currentTime = 0.8;
  items[1].video.currentTime = 1.2;
  group.tick();
  assert.equal(items[0].video.currentTime, 1.2);
});

test("pause cancels a restart that is still loading", async () => {
  const pending = [];
  const { group, items } = makeHarness([2, 4], {
    load: () => new Promise(resolve => pending.push(resolve))
  });
  const restarting = group.restart();
  group.pause();
  pending.forEach(resolve => resolve());
  await restarting;
  assert.equal(group.playing, false);
  assert.equal(group.loading, false);
  assert.ok(items.every(item => item.video.paused));
});

test("rapid seeks preserve playback intent and use the newest position", async () => {
  const { group, items } = makeHarness([2, 4]);
  await group.play();
  await Promise.all([group.seek(1.4), group.seek(0.6)]);
  assert.equal(group.time, 0.6);
  assert.equal(group.playing, true);
  assert.ok(items.every(item => !item.video.paused && item.video.currentTime === 0.6));
});

test("the play toggle cancels a pending start immediately", async () => {
  const pending = [];
  const { group, items } = makeHarness([2, 4], {
    load: () => new Promise(resolve => pending.push(resolve))
  });
  const starting = group.toggle();
  assert.equal(group.loading, true);
  group.toggle();
  assert.equal(group.loading, false);
  pending.forEach(resolve => resolve());
  await starting;
  assert.equal(group.playing, false);
  assert.ok(items.every(item => item.video.paused));
});

test("an external pause is reflected in the group and pauses every clip", async () => {
  const { group, items } = makeHarness([2, 4]);
  await group.play();
  items[1].video.currentTime = 0.6;
  items[1].video.pause();
  group.tick();
  assert.equal(group.playing, false);
  assert.equal(group.time, 0.6);
  assert.ok(items.every(item => item.video.paused));
});

test("a stalled play promise times out and leaves every clip paused", async () => {
  const { group, items } = makeHarness([2, 4], { startTimeout: 5 });
  items[0].video.play = function () { this.paused = false; return new Promise(() => {}); };
  await group.play();
  assert.equal(group.loading, false);
  assert.equal(group.playing, false);
  assert.match(group.error, /did not start/);
  assert.ok(items.every(item => item.video.paused));
});
