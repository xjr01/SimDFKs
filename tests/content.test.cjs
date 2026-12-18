"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const chapters = require("../static/js/demos.js");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const scenes = chapters.flatMap(chapter => chapter.scenes);
const groups = scenes.flatMap(scene => scene.groups ?? scene.variants.map(v => v.group));
const videos = groups.flatMap(group => group.videos);

// Windows accepts case differences that GitHub Pages rejects.
function checkAsset(relativePath) {
  assert.match(relativePath, /^static\/[a-z0-9-]+\/[a-z0-9.-]+$/i);
  let current = root;
  for (const part of relativePath.split("/")) {
    assert.ok(fs.readdirSync(current).includes(part), relativePath);
    current = path.join(current, part);
  }
  assert.ok(fs.statSync(current).size > 0, relativePath);
}

test("all six video topics are linked, with unique scene and clip IDs", () => {
  assert.deepEqual(chapters.map(c => c.id), [
    "vortices", "boundaries", "incompressibility", "smoke", "harmonic", "recovery"
  ]);
  assert.equal(scenes.length, 10);
  assert.equal(groups.length, 11);
  assert.equal(videos.length, 27);
  const ids = [...chapters, ...scenes, ...groups, ...videos].map(item => item.id);
  assert.equal(ids.length, new Set(ids).size);
  const targets = new Set([...ids, ...Array.from(html.matchAll(/ id="([^"]+)"/g), m => m[1])]);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(targets.has(id), id);
  for (const chapter of chapters) assert.ok(html.includes('href="#' + chapter.id + '"'));
});

test("each video has a playable source file, poster and timing metadata", () => {
  const onDisk = fs.readdirSync(path.join(root, "static/videos")).sort();
  assert.deepEqual(onDisk, [...videos.map(video => video.id + ".mp4"), "rings-teaser.mp4"].sort());
  for (const v of videos) {
    checkAsset("static/images/" + v.id + ".jpg");
    checkAsset("static/videos/" + v.id + ".mp4");
    assert.ok(v.width > 0 && v.height > 0 && v.fps > 0 && v.duration > 0, v.id);
  }
});

test("the teaser compares three 50 fps ring sequences and links to all five methods", () => {
  const teaser = html.match(/<figure class="hero teaser">([\s\S]*?)<\/figure>/)[1];
  assert.match(teaser, /SimDFKs[\s\S]*4 leaps[\s\S]*Gaussian Fluids[\s\S]*3 leaps[\s\S]*Neural Flow Maps[\s\S]*2 leaps/);
  assert.ok(teaser.includes('src="static/videos/rings-teaser.mp4"'));
  assert.ok(teaser.includes('poster="static/images/rings-teaser.jpg"'));
  assert.ok(teaser.includes('href="#leapfrog-3d"'));
  assert.ok(teaser.includes('step="0.02"'));
  assert.equal(groups.find(group => group.id === "rings-comparison").videos.length, 5);
});

test("the Paper button, citation metadata and README link to the homepage PDF", () => {
  const pdf = "https://xjr01.github.io/files/SimDFKs.pdf";
  assert.ok(html.includes('href="' + pdf + '"'));
  assert.ok(html.includes('name="citation_pdf_url" content="' + pdf + '"'));
  assert.ok(fs.readFileSync(path.join(root, "README.md"), "utf8").includes("](" + pdf + ")"));
  assert.ok(!fs.readdirSync(path.join(root, "static"), { recursive: true }).some(name => /\.pdf$/i.test(name)));
});

test("local fonts and browser resources use relative, case-correct links", () => {
  for (const [, url] of html.matchAll(/(?:src|poster|href)="([^"]+)"/g)) {
    if (!url.startsWith("#") && !url.startsWith("https://")) checkAsset(url);
  }
  assert.doesNotMatch(html, /<(?:script|link|video)[^>]+(?:src|href)="https?:/);
  const css = fs.readFileSync(path.join(root, "static/css/index.css"), "utf8");
  for (const [, font] of css.matchAll(/url\("([^"]+)"\)/g)) {
    checkAsset(path.posix.join("static/css", font));
  }
  const title = html.match(/<title>(.+)<\/title>/)[1];
  assert.equal(html.match(/<h1[^>]+>(.+)<\/h1>/)[1].replace(/<[^>]+>/g, ""), title);
});

test("the reference comparisons and special playback rates are preserved", () => {
  const group = id => groups.find(g => g.id === id);
  assert.equal(group("smoke-comparison").rate, 0.25);
  assert.deepEqual(group("taylor-comparison").videos.map(v => v.method),
    ["SimDFKs", "Vortex-in-cell", "INSR", "Euler-512", "Euler-1281"]);
  assert.ok(group("rings-comparison").videos.every(v => v.duration === 14.12 && v.fps === 50));
  assert.equal(group("piston-comparison").videos.find(v => v.role === "reference").method, "Covector fluids");
  assert.equal(group("sphere-slow").videos[0].duration, 2 * group("sphere-original").videos[0].duration);
  const recovery = group("taylor-recovery-player").videos[0];
  assert.match(recovery.method, /Observation-only/);
  assert.equal(Math.round(recovery.fps * recovery.duration), 100);
});
