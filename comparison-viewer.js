'use strict';
(() => {
  const frameName = n => `Frame ${n}`;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const grip = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 8-4 4 4 4m8-8 4 4-4 4M4 12h16"/></svg>';

  // A shared clock and transport control the videos. The wipe changes only clipping.
  class ComparisonViewer {
    constructor(root, pauseOthers, initialSplit = 50) {
      this.root = root; this.pauseOthers = pauseOthers;
      this.videos = []; this.action = 0; this.version = 0;
      this.layout = 'wipe'; this.split = initialSplit; this.sourceVisible = false;
      this.playing = false; this.time = 0;
      this.root.classList.add('comparison-viewer');
      document.addEventListener('click', event => {
        const menu = this.root.querySelector('.cv-options');
        if (menu?.open && !menu.contains(event.target)) menu.open = false;
      });
      this.root.addEventListener('keydown', event => {
        const menu = this.root.querySelector('.cv-options');
        if (event.key === 'Escape' && menu?.open) {
          menu.open = false; menu.querySelector('summary').focus(); event.stopPropagation();
        }
      });
    }
    configure(options) {
      this.pause(); this.abort?.abort(); this.abort = new AbortController();
      this.videos.forEach(v => { v.removeAttribute('src'); v.load(); });
      this.version++; this.options = options; this.sample = options.sample;
      this.time = options.initialTime ?? 0; this.loading = null; this.loaded = false;
      this.preview = true; this.seeking = false; this.buffering = false;
      this.lastTime = Math.max(0, this.sample.duration - 1 / 30);
      this.root.dataset.layout = this.layout;
      const cell = (method, side) => `<figure class="cv-cell cv-${side}"><video muted playsinline preload="none" poster="${escape(method.poster)}" aria-label="${escape(method.label)}, ${escape(this.sample.title)}"></video></figure>`;
      const label = (method, side) => `<div class="cv-label cv-label-${side}" title="${escape(method.note || method.label)}"><strong>${escape(method.label)}</strong></div>`;
      const marks = this.sample.earlier !== undefined ? `<button type="button" data-cv-jump="earlier">Earlier view</button><button type="button" data-cv-jump="revisit">Revisit</button>` : `<button type="button" data-cv-restart>Restart</button>`;
      this.root.classList.toggle('cv-has-reference', !!options.reference);
      this.root.innerHTML = `
        <div class="cv-heading"><div class="cv-title"><strong>${escape(this.sample.scene)} · ${escape(this.sample.style)}</strong><span>${escape(options.subtitle || '')}</span></div>
          <details class="cv-options"><summary>View options</summary><div class="cv-options-panel"><div class="cv-layouts" role="group" aria-label="Comparison layout"><button type="button" data-cv-layout="wipe" aria-pressed="${this.layout === 'wipe'}">Split view</button><button type="button" data-cv-layout="side" aria-pressed="${this.layout === 'side'}">Side by side</button></div><div class="cv-jumps">${marks}${options.onDetails ? '<button type="button" data-cv-detail>Frame pairs ↗</button>' : ''}<button type="button" class="cv-center" ${this.layout === 'side' ? 'hidden' : ''}>Center split</button>${options.source ? `<button type="button" class="cv-source-toggle" aria-expanded="${this.sourceVisible}" aria-controls="${this.root.id}-source">${this.sourceVisible ? 'Hide' : 'Show'} source</button>` : ''}</div><span class="cv-phase"></span></div></details>
        </div>
        <div class="cv-viewer-body"><div class="cv-main">
        <div class="cv-stage" style="--split:${this.split}%">
          ${cell(options.left, 'left')}${cell(options.right, 'right')}
          <div class="cv-labels">${label(options.left, 'left')}${label(options.right, 'right')}</div>
          <div class="cv-divider" aria-hidden="true"><span>${grip}</span></div>
          <input type="range" class="cv-wipe" min="0" max="100" step="1" value="${this.split}" aria-label="Comparison split, ${escape(options.left.label)} on the left" ${this.layout === 'side' ? 'hidden' : ''}>
        </div>
        <div class="cv-transport"><button type="button" class="cv-play"><span aria-hidden="true">▶</span><span class="cv-play-label">Play sequence</span></button><input type="range" class="cv-timeline" min="0" max="${this.lastTime}" step="${1 / 30}" value="${this.time}" aria-label="Comparison playback position"><span class="cv-time"></span></div>
        </div>
        ${options.reference ? `<aside class="cv-reference"><div class="cv-reference-head"><p class="cv-reference-kicker">Reference · ${frameName(this.sample.earlier)}</p><p class="cv-reference-title">Earlier appearance</p><p class="cv-reference-meta">StyleRecall output</p></div><button type="button" class="cv-reference-image" data-cv-detail aria-label="Inspect earlier and revisited frame pairs"><img src="${escape(options.reference.image)}" alt="StyleRecall's earlier generated appearance at ${frameName(this.sample.earlier)}" width="960" height="544"><span class="cv-reference-zoom" aria-hidden="true">Compare ↗</span></button><p class="cv-reference-copy">View returns after <strong>${this.sample.gap.toFixed(1)} s</strong>. Compare the trees, paving and watercolor texture.</p><button class="cv-frame-link" type="button" data-cv-detail><span>Inspect frame pairs</span><span aria-hidden="true">↗</span></button></aside>` : ''}
        </div>
        ${options.source ? `<div class="cv-source" id="${this.root.id}-source" ${this.sourceVisible ? '' : 'hidden'}><figure><video muted playsinline preload="none" poster="${escape(options.source.poster)}" aria-label="Source rendering, ${escape(this.sample.title)}"></video><figcaption>Source rendering · Synchronized with both methods</figcaption></figure></div>` : ''}
        <p class="cv-status" role="status"></p>`;
      this.videos = [...this.root.querySelectorAll('video')];
      this.range = this.root.querySelector('.cv-timeline');
      this.playButton = this.root.querySelector('.cv-play');
      this.status = this.root.querySelector('.cv-status');
      this.root.querySelector('.cv-wipe').addEventListener('input', e => this.setSplit(e.target.value));
      this.root.querySelector('.cv-center').addEventListener('click', () => this.setSplit(50));
      this.root.querySelectorAll('[data-cv-layout]').forEach(b => b.addEventListener('click', () => this.setLayout(b.dataset.cvLayout)));
      this.playButton.addEventListener('click', () => this.playing ? this.pause() : this.play());
      this.range.addEventListener('input', () => this.seek(Number(this.range.value)));
      this.root.querySelectorAll('[data-cv-jump]').forEach(b => b.addEventListener('click', () => this.seek((this.sample[b.dataset.cvJump] - this.sample.start) / 30)));
      this.root.querySelector('[data-cv-restart]')?.addEventListener('click', () => this.seek(0));
      this.root.querySelectorAll('[data-cv-detail]').forEach(b => {
        b.addEventListener('click', () => this.options.onDetails?.());
        b.addEventListener('pointerenter', () => this.options.onWarmDetails?.(), {once: true});
        b.addEventListener('focus', () => this.options.onWarmDetails?.(), {once: true});
      });
      this.root.querySelector('.cv-source-toggle')?.addEventListener('click', e => {
        this.sourceVisible = !this.sourceVisible;
        this.root.querySelector('.cv-source').hidden = !this.sourceVisible;
        e.currentTarget.setAttribute('aria-expanded', String(this.sourceVisible));
        e.currentTarget.textContent = `${this.sourceVisible ? 'Hide' : 'Show'} source`;
      });
      const version = this.version;
      this.videos.forEach(v => {
        v.muted = true;
        v.addEventListener('waiting', () => {
          if (version !== this.version || !this.playing || this.buffering) return;
          this.buffering = true; this.videos.forEach(video => video.pause());
          this.status.textContent = 'Buffering synchronized views…';
        });
        ['canplay', 'seeked'].forEach(event => v.addEventListener(event, () => { if (version === this.version) this.resumeBuffered(); }));
        v.addEventListener('error', () => {
          if (version !== this.version || !v.getAttribute('src')) return;
          this.pause(); this.loading = null; this.loaded = false;
          this.status.textContent = 'A video could not load. Press Play to retry.';
        });
      });
      this.videos[0].addEventListener('ended', () => {
        if (version !== this.version) return;
        this.seek(this.lastTime);
      });
      this.setSplit(this.split); this.render(); this.renderPlay();
    }
    setSplit(value) {
      this.split = Math.max(0, Math.min(100, Number(value)));
      this.root.querySelector('.cv-stage').style.setProperty('--split', `${this.split}%`);
      const range = this.root.querySelector('.cv-wipe'); range.value = this.split;
      range.setAttribute('aria-valuetext', `${this.options.left.label}: ${this.split} percent; ${this.options.right.label}: ${100 - this.split} percent`);
      const opacity = fraction => this.layout === 'side' ? 1 : Math.max(0, Math.min(1, (fraction - 8) / 17));
      this.root.querySelector('.cv-label-left').style.opacity = opacity(this.split);
      this.root.querySelector('.cv-label-right').style.opacity = opacity(100 - this.split);
    }
    setLayout(layout) {
      this.layout = layout; this.root.dataset.layout = layout;
      this.root.querySelectorAll('[data-cv-layout]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cvLayout === layout)));
      this.root.querySelector('.cv-wipe').hidden = layout !== 'wipe';
      this.root.querySelector('.cv-center').hidden = layout !== 'wipe';
      this.setSplit(this.split);
    }
    load() {
      if (!this.loading) {
        const version = this.version, signal = this.abort.signal;
        const methods = [this.options.left, this.options.right, this.options.source].filter(Boolean);
        this.loading = Promise.all(this.videos.map((v, i) => new Promise((resolve, reject) => {
          const cleanup = () => { v.removeEventListener('loadedmetadata', loaded); v.removeEventListener('error', failed); signal.removeEventListener('abort', aborted); };
          const loaded = () => { cleanup(); resolve(); };
          const failed = () => { cleanup(); reject(new Error('Media unavailable')); };
          const aborted = () => { cleanup(); reject(new DOMException('Cancelled', 'AbortError')); };
          v.addEventListener('loadedmetadata', loaded); v.addEventListener('error', failed); signal.addEventListener('abort', aborted, {once:true});
          if (signal.aborted) { aborted(); return; }
          v.src = methods[i].src; v.load();
        }))).then(() => { if (version === this.version) this.loaded = true; });
      }
      return this.loading;
    }
    position(time, signal) {
      return Promise.all(this.videos.map(v => new Promise((resolve, reject) => {
        let timer;
        const events = ['seeked', 'loadeddata', 'canplay'];
        const cleanup = () => { clearTimeout(timer); events.forEach(e => v.removeEventListener(e, check)); signal.removeEventListener('abort', abort); };
        const check = () => { if (!v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - time) < .034) { cleanup(); resolve(); } };
        const abort = () => { cleanup(); reject(new DOMException('Cancelled', 'AbortError')); };
        events.forEach(e => v.addEventListener(e, check)); signal.addEventListener('abort', abort, {once:true});
        if (signal.aborted) { abort(); return; }
        timer = setTimeout(() => { cleanup(); reject(new Error('Seek timed out')); }, 20000);
        v.currentTime = time; check();
      })));
    }
    async play() {
      const fromStart = this.preview || this.time >= this.lastTime - .04;
      this.pause(); this.pauseOthers(this);
      const action = this.action, version = this.version, videos = this.videos;
      this.operation = new AbortController();
      this.seeking = true; this.status.textContent = 'Loading synchronized views…'; this.playButton.disabled = true;
      try {
        await this.load();
        if (action !== this.action || version !== this.version) return;
        const t = fromStart ? 0 : this.time;
        await this.position(t, this.operation.signal);
        if (action !== this.action || version !== this.version) return;
        this.time = t; this.preview = false; this.seeking = false;
        await Promise.all(videos.map(v => v.play()));
        if (action !== this.action || version !== this.version) { videos.forEach(v => v.pause()); return; }
        this.playing = true; this.status.textContent = ''; this.renderPlay(); this.tick();
      } catch (error) {
        if (action === this.action && version === this.version && error.name !== 'AbortError') {
          this.pause(); this.loading = null; this.status.textContent = 'Could not play all views. Press Play to retry.';
        }
      } finally { if (version === this.version) this.playButton.disabled = false; }
    }
    pause() {
      this.action++; this.operation?.abort(); this.playing = false; this.buffering = false;
      this.videos.forEach(v => v.pause()); cancelAnimationFrame(this.raf);
      if (this.playButton) { this.playButton.disabled = false; this.renderPlay(); }
      if (this.status && /Loading|Buffering/.test(this.status.textContent)) this.status.textContent = '';
    }
    async seek(time) {
      this.pause(); const action = this.action, version = this.version;
      const t = Math.max(0, Math.min(time, this.lastTime));
      this.operation = new AbortController(); this.time = t; this.preview = false; this.seeking = true;
      this.render(); this.renderPlay(); this.status.textContent = 'Loading synchronized views…';
      try {
        await this.load();
        if (action !== this.action || version !== this.version) return false;
        await this.position(t, this.operation.signal);
        if (action !== this.action || version !== this.version) return false;
        this.seeking = false; this.status.textContent = ''; this.render(); return true;
      } catch (error) {
        if (action === this.action && version === this.version && error.name !== 'AbortError') {
          this.loading = null; this.status.textContent = 'Could not seek all views. Press Play to retry.';
        }
        return false;
      }
    }
    async resumeBuffered() {
      if (!this.playing || !this.buffering || !this.videos.every(v => v.readyState >= 3 && !v.seeking)) return;
      const action = this.action, version = this.version, videos = this.videos;
      this.buffering = false;
      const t = videos[0].currentTime;
      videos.slice(1).forEach(v => { if (Math.abs(v.currentTime - t) > .025) v.currentTime = t; });
      try {
        await Promise.all(videos.map(v => v.play()));
        if (action !== this.action || version !== this.version) videos.forEach(v => v.pause()); else this.status.textContent = '';
      } catch { if (action === this.action && version === this.version) { this.pause(); this.status.textContent = 'Press Play to resume the comparison.'; } }
    }
    tick() {
      if (!this.playing) return;
      const master = this.videos[0];
      if (!this.buffering && !master.seeking) {
        this.videos.slice(1).forEach(v => { if (!v.seeking && Math.abs(v.currentTime - master.currentTime) > .04) v.currentTime = master.currentTime; });
        this.time = master.currentTime; this.render();
      }
      this.raf = requestAnimationFrame(() => this.tick());
    }
    renderPlay() {
      if (!this.playButton) return;
      this.playButton.firstElementChild.textContent = this.playing ? 'Ⅱ' : '▶';
      const label = this.playing ? 'Pause' : this.preview ? 'Play sequence' : this.time >= this.lastTime - .04 ? 'Replay' : 'Play';
      this.playButton.querySelector('.cv-play-label').textContent = label;
      this.playButton.setAttribute('aria-label', `${label}, synchronized comparison`);
    }
    render() {
      const t = Math.max(0, Math.min(this.time, this.lastTime));
      const f = Math.min(this.sample.end, this.sample.start + Math.round(t * 30));
      this.range.value = t;
      this.range.setAttribute('aria-valuetext', `${frameName(f)}, ${t.toFixed(1)} seconds into clip`);
      this.root.querySelector('.cv-time').textContent = `${t.toFixed(1)} / ${this.sample.duration.toFixed(1)} s`;
      let phase = 'Continuous sequence';
      if (this.sample.revisit !== undefined) phase = f >= this.sample.revisit ? 'Revisited view' : f <= this.sample.earlier + 2 ? 'Earlier appearance' : 'Camera moves';
      if (this.sample.leave !== undefined) phase = f < this.sample.leave ? 'First appearance' : f < this.sample.reentry ? 'Character out of view' : 'Character returns';
      this.root.querySelector('.cv-phase').textContent = `${phase} · ${frameName(f)}`;
    }
  }
  window.StyleRecallComparison = ComparisonViewer;
})();
