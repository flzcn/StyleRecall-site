'use strict';
(() => {
  const data = window.STYLE_RECALL_EXTRAS, media = window.STYLE_RECALL_MEDIA, ui = window.STYLE_RECALL_UI;
  if (!data || !ui) return;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const samples = Object.fromEntries(data.smallcityKeys.map(key => [key.replace('smallcity-', ''), media.find(s => s.key === key)]));
  const names = {original:'TeleStyle (original)', vace:'VACE-14B', joyai:'JoyAI-0811'};
  const frame = n => `Frame ${n}`;
  class SystemPlayer extends window.StyleRecallComparison {
    constructor() {
      super($('#system-player'), ui.pauseOthers);
      ui.registerPlayer(this); this.configureSystem('watercolor', 'original');
      new IntersectionObserver(entries => entries.forEach(e => { if (!e.isIntersecting) this.pause(); }), {threshold:0}).observe(this.root);
    }
    configureSystem(style, baseline, initialTime = 4) {
      this.style = style; this.baseline = baseline;
      const sample = samples[style];
      this.configure({
        sample, initialTime, subtitle: 'Complete sequence · 30 fps',
        left: {label: names[baseline], note: 'Comparison method', src: sample.videos[baseline], poster: sample.posters[baseline]},
        right: {label: 'StyleRecall', note: 'Scene + image retrieval', src: sample.videos.ours, poster: sample.posters.ours},
        source: {label: 'Source rendering', src: sample.videos.source, poster: sample.posters.source}
      });
      $$('[data-system-style]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.systemStyle === style)));
    }
    async change(style, baseline) {
      if (style === this.style && baseline === this.baseline) return;
      const time = this.time, wasPlaying = this.playing || this.switchPlaying, used = !!this.loading;
      this.switchPlaying = wasPlaying;
      this.configureSystem(style, baseline, time);
      if (used) {
        const pending = this.seek(time), action = this.action, version = this.version;
        const ok = await pending;
        if (version === this.version) {
          this.switchPlaying = false;
          if (ok && wasPlaying && action === this.action && !document.hidden && !document.querySelector('dialog[open]')) this.play();
        }
      } else this.switchPlaying = false;
    }
  }
  const system = new SystemPlayer();
  $$('[data-system-style]').forEach(b => b.addEventListener('click', () => system.change(b.dataset.systemStyle, system.baseline)));
  $('#system-baseline').addEventListener('change', e => system.change(system.style, e.target.value));

  $('#retrieval-query').src = data.retrieval.source;
  $('#retrieval-output').src = data.retrieval.output;
  function retrieval(branch) {
    const selection = data.retrieval.branches.find(b => b.key === branch);
    $('#retrieval-history').innerHTML = selection.frames.map((item, i) => `<figure><img src="${item.image}" alt="Selected historical patches at ${frame(item.frame)}." width="960" height="544" loading="lazy"><figcaption>${frame(item.frame)}</figcaption></figure>`).join('');
    $('#retrieval-description').textContent = branch === 'S' ? 'Geometry and material appearance identify complementary historical views.' : 'Source-image features provide a complementary set of historical views.';
    $$('[data-retrieval]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.retrieval === branch)));
  }
  $$('[data-retrieval]').forEach(b => b.addEventListener('click', () => retrieval(b.dataset.retrieval)));
  retrieval('S');

  let studyTime = 'earlier';
  function renderStudy() {
    const study = data.styleStudies.find(s => s.key === $('#study-scene').value);
    $('#style-study-grid').innerHTML = study.variants.map(v => `<figure><img src="${v[studyTime]}" alt="${study.title}, ${v.label}, ${studyTime} at ${frame(study[studyTime])}." width="960" height="544" loading="lazy"><figcaption>${v.label}</figcaption></figure>`).join('');
    $('#style-study-caption').textContent = `${study.title} · ${frame(study[studyTime])} · ${study.gap.toFixed(1)} s between the two views · Sampled output frames.`;
    $$('[data-study-time]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.studyTime === studyTime)));
  }
  $('#study-scene').addEventListener('change', renderStudy);
  $$('[data-study-time]').forEach(b => b.addEventListener('click', () => { studyTime = b.dataset.studyTime; renderStudy(); }));
  renderStudy();
})();
