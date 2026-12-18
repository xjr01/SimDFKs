(function (root) {
  "use strict";

  // One media clock drives a comparison, so a short clip never loops out of sync.
  class PlaybackGroup {
    constructor(items, options = {}) {
      this.items = items;
      this.duration = Math.max(...items.map(item => item.duration));
      this.master = items.reduce((longest, item) => item.duration > longest.duration ? item : longest);
      this.rate = options.rate || 1;
      this.time = 0;
      this.playing = false;
      this.loading = false;
      this.error = "";
      this.generation = 0;
      this.ready = null;
      this.frame = null;
      this.cancelStart = null;
      this.startTimeout = options.startTimeout || 15000;
      this.onUpdate = options.onUpdate || (() => {});
      this.onPlay = options.onPlay || (() => {});
      this.schedule = options.schedule || (fn => requestAnimationFrame(fn));
      this.cancel = options.cancel || (id => cancelAnimationFrame(id));
      this.load = options.load || (() => Promise.resolve());
    }

    get state() {
      return { time: this.time, duration: this.duration, rate: this.rate,
        playing: this.playing, loading: this.loading, error: this.error,
        ended: this.time >= this.duration - 0.001 };
    }

    update() { this.onUpdate(this.state); }

    ensureLoaded() {
      if (!this.ready) {
        this.ready = Promise.all(this.items.map(item => this.load(item))).catch(error => {
          this.ready = null;
          throw error;
        });
      }
      return this.ready;
    }

    lastFrame(item) { return Math.max(0, item.duration - 1 / item.fps); }

    align() {
      for (const item of this.items) {
        item.video.currentTime = Math.min(this.time, this.lastFrame(item));
        item.video.playbackRate = this.rate;
      }
    }

    pause() {
      this.generation += 1;
      if (this.playing || (this.loading && !this.master.video.paused)) {
        this.time = Math.min(this.master.video.currentTime, this.duration);
      }
      this.playing = false;
      this.loading = false;
      if (this.cancelStart) this.cancelStart();
      this.cancelStart = null;
      if (this.frame !== null) this.cancel(this.frame);
      this.frame = null;
      for (const item of this.items) item.video.pause();
      this.update();
    }

    toggle() { return this.playing || this.loading ? this.pause() : this.play(); }

    fail(error) {
      this.pause();
      this.error = error && error.message ? error.message : "The video could not be loaded.";
      this.update();
    }

    async play() {
      if (this.playing || this.loading) return;
      this.onPlay(this);
      // A seek within the last frame leaves no master clock to advance.
      if (this.time >= this.lastFrame(this.master)) this.time = 0;
      const generation = ++this.generation;
      this.error = "";
      this.loading = true;
      this.update();
      let cancelStart;
      let timeout;
      const cancelled = new Promise(resolve => { cancelStart = resolve; });
      this.cancelStart = cancelStart;
      try {
        const starting = this.ensureLoaded().then(async () => {
          if (generation !== this.generation) return;
          this.align();
          await Promise.all(this.items.map(item => this.time < this.lastFrame(item) ? item.video.play() : undefined));
        });
        const timedOut = new Promise((resolve, reject) => {
          timeout = setTimeout(() => reject(new Error("Playback did not start. Press Play to try again.")), this.startTimeout);
        });
        await Promise.race([starting, cancelled, timedOut]);
        if (generation !== this.generation) return;
        this.loading = false;
        this.playing = true;
        this.update();
        this.frame = this.schedule(() => this.tick());
      } catch (error) {
        if (generation === this.generation) this.fail(error);
      } finally {
        clearTimeout(timeout);
        if (this.cancelStart === cancelStart) this.cancelStart = null;
      }
    }

    tick() {
      if (!this.playing) return;
      if (this.frame !== null) this.cancel(this.frame);
      this.frame = null;
      this.time = Math.min(this.master.video.currentTime, this.duration);
      if (this.master.video.ended || this.time >= this.duration - 0.001) {
        this.pause();
        this.time = this.duration;
        this.align();
        this.update();
        return;
      }
      if (this.items.some(item => item.video.paused && !item.video.ended && this.time < this.lastFrame(item))) {
        this.pause();
        return;
      }
      for (const item of this.items) {
        if (item === this.master) continue;
        if (this.time >= this.lastFrame(item)) {
          item.video.pause();
          if (Math.abs(item.video.currentTime - this.lastFrame(item)) > 1 / item.fps) {
            item.video.currentTime = this.lastFrame(item);
          }
        } else if (Math.abs(item.video.currentTime - this.time) > 0.12) {
          item.video.currentTime = this.time;
        }
      }
      this.update();
      this.frame = this.schedule(() => this.tick());
    }

    async seek(time, options = {}) {
      const resume = options.resume ?? (this.playing || this.loading);
      this.pause();
      this.time = Math.min(Math.max(Number(time) || 0, 0), this.duration);
      const generation = this.generation;
      this.error = "";
      this.update();
      if (resume && !this.state.ended) return this.play();
      try {
        await this.ensureLoaded();
        if (generation !== this.generation) return;
        this.align();
        this.update();
      } catch (error) {
        if (generation === this.generation) this.fail(error);
      }
    }

    restart() {
      this.pause();
      this.time = 0;
      return this.play();
    }

    setRate(rate) {
      const next = Number(rate);
      if (![0.25, 0.5, 1, 2].includes(next)) return;
      this.rate = next;
      for (const item of this.items) item.video.playbackRate = next;
      this.update();
    }
  }

  root.SimDFKsPlaybackGroup = PlaybackGroup;
  if (typeof module !== "undefined" && module.exports) module.exports = PlaybackGroup;
})(typeof window !== "undefined" ? window : globalThis);
