(function () {
  "use strict";
  const chapters = window.SIMDFKS_DEMOS;
  const groups = [];
  const groupElements = new Map();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hero = document.getElementById("hero-video");
  const heroToggle = document.getElementById("hero-toggle");
  const heroSeek = document.getElementById("hero-seek");
  const heroTime = document.getElementById("hero-time");
  let fullscreenItem = null;
  let heroManualPause = reducedMotion.matches;
  let heroVisible = false;
  const icons = {
    play: '<path d="m5 3 9 5-9 5Z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M5 3v10M11 3v10" stroke-width="2.5"/>',
    restart: '<path d="M3 6a5.5 5.5 0 1 1 0 4M3 2v4h4"/>',
    expand: '<path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${icons[name]}</svg>`;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(className, label) {
    const node = element("button", className, label);
    node.type = "button";
    return node;
  }
  function formatTime(time) {
    return `${time.toFixed(2)}s`;
  }
  function stopOthers(active) {
    for (const group of groups) if (group !== active && (group.playing || group.loading)) group.pause();
    hero.pause();
  }
  function loadVideo(item) {
    const video = item.video;
    if (video.readyState >= 1) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => done(new Error("Video loading timed out. Press Play to retry.")), 30000);
      function cleanup() {
        clearTimeout(timeout);
        video.removeEventListener("loadedmetadata", loaded);
        video.removeEventListener("error", failed);
      }
      function done(error) { cleanup(); error ? reject(error) : resolve(); }
      function loaded() { done(); }
      function failed() { done(new Error("Video unavailable. Press Play to retry.")); }
      video.addEventListener("loadedmetadata", loaded, { once: true });
      video.addEventListener("error", failed, { once: true });
      video.preload = "metadata";
      if (!video.getAttribute("src")) video.src = item.src;
      video.load();
    });
  }

  function makeCard(item) {
    const card = element("figure", `video-card ${item.role || ""}`);
    const heading = element("figcaption", "player-heading");
    heading.id = `${item.id}-label`;
    heading.append(element("span", "method-label", item.method));
    if (item.role) heading.append(element("span", "method-role", item.role === "ours" ? "Ours" : "Reference"));
    const frame = element("div", "video-frame");
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "none";
    video.poster = `static/images/${item.id}.jpg`;
    video.width = item.width;
    video.height = item.height;
    video.style.setProperty("--video-ratio", `${item.width} / ${item.height}`);
    video.setAttribute("aria-labelledby", heading.id);
    video.setAttribute("disablepictureinpicture", "");
    const full = button("fullscreen-button");
    full.innerHTML = icon("expand");
    full.setAttribute("aria-label", `View ${item.method}${item.detail ? `, ${item.detail}` : ""} fullscreen`);
    full.title = "Fullscreen";
    heading.append(full);
    frame.append(video);
    card.append(heading, frame);
    if (item.detail) card.append(element("p", "video-detail", item.detail));
    return { card, video, full, src: `static/videos/${item.id}.mp4`, duration: item.duration, fps: item.fps };
  }

  function makeGroup(config, sceneTitle) {
    const container = element("div", "playback-group");
    container.id = config.id;
    const grid = element("div", `video-grid ${config.layout}`);
    const items = config.videos.map(makeCard);
    items.forEach(item => grid.append(item.card));
    const controls = element("div", "playback-controls");
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", `${sceneTitle} playback controls`);
    const play = button("play-button");
    const playIcon = element("span");
    const playLabel = element("span");
    play.append(playIcon, playLabel);
    let previousAction = "";
    const restart = button("restart-button");
    restart.innerHTML = `${icon("restart")}<span>Restart</span>`;
    restart.setAttribute("aria-label", `Restart ${sceneTitle}`);
    const timeline = element("div", "timeline");
    const seek = element("input", "seek");
    seek.type = "range";
    seek.min = "0";
    seek.max = String(Math.max(...items.map(item => item.duration)));
    seek.step = "0.01";
    seek.value = "0";
    seek.setAttribute("aria-label", `${sceneTitle} video time`);
    const time = element("span", "time-readout");
    timeline.append(seek, time);
    const speedLabel = element("label", "speed-label");
    speedLabel.append(element("span", null, "Playback"));
    const speed = element("select", "speed-select");
    speed.setAttribute("aria-label", `${sceneTitle} playback speed`);
    [0.25, 0.5, 1, 2].forEach(rate => {
      const option = element("option", null, `${rate}×`);
      option.value = String(rate);
      speed.append(option);
    });
    speed.value = String(config.rate || 1);
    speedLabel.append(speed);
    controls.append(play, restart, timeline, speedLabel);
    const message = element("p", "group-message");
    message.setAttribute("role", "status");
    container.append(grid, controls, message);
    if (items.some(item => Math.abs(item.duration - items[0].duration) > 0.001)) {
      container.append(element("p", "playback-hint", "Shorter clips hold their final frame until the comparison ends."));
    }
    let scrubbing = false;
    let resumeAfterScrub = false;
    const group = new window.SimDFKsPlaybackGroup(items, {
      rate: config.rate || 1,
      load: loadVideo,
      onPlay: stopOthers,
      onUpdate(state) {
        const active = state.playing || state.loading;
        const action = active ? "Pause" : state.ended ? "Replay" : "Play";
        // Keep the click target stable while the animation clock updates.
        if (action !== previousAction) {
          const text = `${action}${items.length > 1 ? " all" : ""}`;
          playIcon.innerHTML = icon(active ? "pause" : "play");
          playLabel.textContent = text;
          play.setAttribute("aria-label", `${text}: ${sceneTitle}`);
          previousAction = action;
        }
        play.setAttribute("aria-busy", String(state.loading));
        if (!scrubbing) seek.value = String(state.time);
        seek.style.setProperty("--progress", `${100 * state.time / state.duration}%`);
        seek.setAttribute("aria-valuetext", `${state.time.toFixed(2)} of ${state.duration.toFixed(2)} seconds`);
        time.textContent = `${formatTime(state.time)} / ${formatTime(state.duration)}`;
        message.textContent = state.error || (state.loading ? "Loading videos…" : "");
      }
    });
    groups.push(group);
    groupElements.set(container, group);
    group.update();
    play.addEventListener("click", () => group.toggle());
    restart.addEventListener("click", () => group.restart());
    speed.addEventListener("change", () => group.setRate(speed.value));
    seek.addEventListener("pointerdown", event => {
      scrubbing = true;
      resumeAfterScrub = group.playing || group.loading;
      seek.setPointerCapture(event.pointerId);
      group.pause();
    });
    seek.addEventListener("input", () => group.seek(seek.value));
    async function finishScrub() {
      if (!scrubbing) return;
      const shouldResume = resumeAfterScrub;
      scrubbing = false;
      resumeAfterScrub = false;
      await group.seek(seek.value, { resume: shouldResume });
      group.update();
    }
    seek.addEventListener("pointerup", finishScrub);
    seek.addEventListener("blur", finishScrub);
    seek.addEventListener("pointercancel", () => { scrubbing = false; resumeAfterScrub = false; group.update(); });
    for (const item of items) {
      item.video.addEventListener("click", () => {
        if (!fullscreenItem) group.toggle();
      });
      item.full.addEventListener("click", async () => {
        group.pause();
        stopOthers(group);
        try {
          await group.ensureLoaded();
          item.video.currentTime = Math.min(group.time, group.lastFrame(item));
          item.video.controls = true;
          fullscreenItem = { group, item };
          if (item.video.requestFullscreen) await item.video.requestFullscreen();
          else if (item.video.webkitEnterFullscreen) item.video.webkitEnterFullscreen();
          else throw new Error("This browser does not support fullscreen video.");
          if (item.video.currentTime >= group.lastFrame(item)) item.video.currentTime = 0;
          await item.video.play();
        } catch (error) {
          if (!document.fullscreenElement) {
            item.video.controls = false;
            fullscreenItem = null;
          }
          message.textContent = error.message;
        }
      });
      item.video.addEventListener("webkitendfullscreen", exitFullscreen);
      item.video.addEventListener("error", () => {
        group.ready = null;
        group.fail(new Error("Video unavailable. Press Play to retry."));
      });
      item.video.addEventListener("pause", () => {
        if (item.video.paused && group.playing && !fullscreenItem) group.tick();
      });
      item.video.addEventListener("ended", () => { if (group.playing) group.tick(); });
    }
    return { container, group };
  }

  function makeScene(scene) {
    const article = element("article", `scene ${scene.layout}`);
    article.id = scene.id;
    article.setAttribute("aria-labelledby", `${scene.id}-heading`);
    const copy = element("div", "scene-copy");
    const heading = element("div", "scene-heading");
    const title = element("h4", null, scene.title);
    title.id = `${scene.id}-heading`;
    const meta = element("p", "scene-meta");
    meta.textContent = `Scene ${scene.number} · ${scene.dimension} · ${scene.field}`;
    heading.append(title, meta);
    copy.append(heading, element("p", "scene-description", scene.description));
    if (scene.note) copy.append(element("p", "scene-note", scene.note));
    const content = element("div", "scene-content");
    if (scene.groups) scene.groups.forEach(config => content.append(makeGroup(config, scene.title).container));
    if (scene.variants) {
      const tabs = element("div", "variant-tabs");
      tabs.setAttribute("role", "group");
      tabs.setAttribute("aria-label", `${scene.title} video version`);
      const panels = scene.variants.map((variant, index) => {
        const result = makeGroup(variant.group, `${scene.title}, ${variant.label}`);
        const tab = button("variant-tab", variant.label);
        tab.setAttribute("aria-controls", variant.group.id);
        tab.setAttribute("aria-pressed", String(index === 0));
        result.container.hidden = index !== 0;
        tabs.append(tab);
        return { ...result, tab };
      });
      panels.forEach((panel, index) => panel.tab.addEventListener("click", () => {
        panels.forEach((other, otherIndex) => {
          if (otherIndex !== index) other.group.pause();
          other.container.hidden = otherIndex !== index;
          other.tab.setAttribute("aria-pressed", String(otherIndex === index));
        });
      }));
      content.append(tabs, ...panels.map(panel => panel.container));
    }
    article.append(copy, content);
    return article;
  }

  const chapterRoot = document.getElementById("chapters");
  for (const chapter of chapters) {
    const section = element("section", "chapter");
    section.id = chapter.id;
    section.setAttribute("aria-labelledby", `${chapter.id}-heading`);
    const heading = element("div", "chapter-heading");
    const title = element("h3", null, chapter.title);
    title.id = `${chapter.id}-heading`;
    heading.append(element("span", "chapter-number", chapter.number), title);
    section.append(heading, element("p", "chapter-description", chapter.description));
    chapter.scenes.forEach(scene => section.append(makeScene(scene)));
    chapterRoot.append(section);
  }

  function exitFullscreen() {
    if (!document.fullscreenElement && fullscreenItem) {
      const { group, item } = fullscreenItem;
      const targetTime = item.video.ended ? item.duration : item.video.currentTime;
      item.video.pause();
      item.video.controls = false;
      fullscreenItem = null;
      group.seek(targetTime);
    }
  }
  document.addEventListener("fullscreenchange", exitFullscreen);

  const updateHero = () => {
    heroToggle.innerHTML = icon(hero.paused ? "play" : "pause");
    heroToggle.title = hero.paused ? "Play preview" : "Pause preview";
    heroToggle.setAttribute("aria-label", heroToggle.title);
  };
  heroToggle.hidden = false;
  updateHero();
  function startHero() {
    hero.play().catch(() => updateHero());
  }
  // The three panels are encoded together, so every seek lands on one shared frame.
  const updateHeroTime = () => {
    if (!Number.isFinite(hero.duration)) return;
    heroSeek.value = hero.currentTime;
    heroSeek.style.setProperty("--progress", `${100 * hero.currentTime / hero.duration}%`);
    heroTime.textContent = `${formatTime(hero.currentTime)} / ${formatTime(hero.duration)}`;
  };
  function initHeroTime() {
    // With autoplay disabled, match the timeline to the poster at frame 440.
    if (reducedMotion.matches && hero.paused && hero.currentTime === 0) hero.currentTime = 8.8;
    updateHeroTime();
  }
  if (hero.readyState >= 1) initHeroTime();
  else hero.addEventListener("loadedmetadata", initHeroTime, { once: true });
  hero.addEventListener("timeupdate", updateHeroTime);
  heroSeek.addEventListener("input", () => {
    hero.currentTime = Number(heroSeek.value);
    updateHeroTime();
  });
  hero.addEventListener("play", updateHero);
  hero.addEventListener("pause", updateHero);
  hero.addEventListener("click", () => heroToggle.click());
  heroToggle.addEventListener("click", () => {
    if (hero.paused) { heroManualPause = false; stopOthers(null); startHero(); }
    else { heroManualPause = true; hero.pause(); }
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) { heroManualPause = true; hero.pause(); }
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const group = groupElements.get(entry.target);
        if (entry.isIntersecting) group.ensureLoaded().catch(error => group.fail(error));
      }
    }, { rootMargin: "300px 0px" });
    groupElements.forEach((group, node) => observer.observe(node));
    const pauseObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const group = groupElements.get(entry.target);
        if (!entry.isIntersecting && (group.playing || group.loading) && !fullscreenItem) group.pause();
      }
    });
    groupElements.forEach((group, node) => pauseObserver.observe(node));
    new IntersectionObserver(entries => {
      heroVisible = entries[0].isIntersecting;
      if (heroVisible && !heroManualPause && !document.hidden && !groups.some(group => group.playing || group.loading)) startHero();
      else if (!heroVisible) hero.pause();
    }, { threshold: 0.2 }).observe(hero);
  }

  const navLinks = [...document.querySelectorAll(".chapters-nav a")];
  const navSections = navLinks.map(link => document.querySelector(link.getAttribute("href")));
  let navigationFrame = false;
  function updateNavigation() {
    navigationFrame = false;
    let active = -1;
    navSections.forEach((section, index) => {
      const bounds = section.getBoundingClientRect();
      if (bounds.top <= 185 && bounds.bottom > 100) active = index;
    });
    navLinks.forEach((link, index) => index === active ? link.setAttribute("aria-current", "location") : link.removeAttribute("aria-current"));
  }
  window.addEventListener("scroll", () => {
    if (!navigationFrame) { navigationFrame = true; requestAnimationFrame(updateNavigation); }
  }, { passive: true });
  updateNavigation();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { groups.forEach(group => group.pause()); hero.pause(); }
    else if (heroVisible && !heroManualPause) startHero();
  });
})();
