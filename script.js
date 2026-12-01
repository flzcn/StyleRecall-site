'use strict';
(() => {
  const media = window.STYLE_RECALL_MEDIA;
  if (!Array.isArray(media)) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hoverDevice = window.matchMedia('(hover:hover) and (pointer:fine)');
  const coreCases = ['exact', 'aligned', 'dynamic'].map(key => media.find(sample => sample.key === key));
  const players = new Set();
  const standalone = new Set();
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const frameName = frame => `Frame ${frame}`;
  const methodName = baseline => baseline === 'off' ? 'History off' : 'TeleStyle (original)';
  const fullVideo = $('#full-video');
  const highlightVideo = $('#highlight-video');
  let presentationVersion = 0, overviewMode = 'showcase', fullLoadPromise = null;
  function pauseOthers(except) {
    if (except !== fullVideo) presentationVersion++;
    players.forEach(player => { if (player !== except) player.pause(); });
    standalone.forEach(video => { if (video !== except) video.pause(); });
  }
  function metadata(video, src) {
    return new Promise((resolve, reject) => {
      const cleanup = () => { video.removeEventListener('loadedmetadata', success); video.removeEventListener('error', failure); };
      const success = () => { cleanup(); resolve(); };
      const failure = () => { cleanup(); reject(new Error('Video could not be loaded.')); };
      video.addEventListener('loadedmetadata', success, {once:true});
      video.addEventListener('error', failure, {once:true});
      video.src = src;
      video.load();
    });
  }

  const warmedImages = new Set();
  function warmImage(src) {
    if (!src || warmedImages.has(src)) return;
    warmedImages.add(src);
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  }
  function evidenceUrls(sample, baseline) {
    if (sample.evidence) return [sample.evidence.source.earlier, sample.evidence.source.revisit, sample.evidence.ours.earlier, sample.evidence.ours.revisit];
    return ['earlier', 'revisit'].flatMap(time => [`assets/images/${sample.key}-${baseline}-${time}.webp`, `assets/images/${sample.key}-ours-${time}.webp`]);
  }

  class PairPlayer extends window.StyleRecallComparison {
    constructor(root, sample, baseline, hero = false) {
      super(root, pauseOthers, 30); this.hero = hero;
      players.add(this); this.setCase(sample, baseline);
    }
    setCase(sample, baseline, initialTime = (sample.revisit - sample.start) / 30) {
      this.baseline = baseline;
      this.configure({
        sample, initialTime,
        subtitle: `${sample.kind} · ${sample.gap.toFixed(1)} s apart`,
        left: {label: baseline === 'off' ? 'History off' : methodName(baseline), note: baseline === 'off' ? 'Same trained checkpoint' : 'Original backbone', src: sample.videos[baseline], poster: `assets/images/${sample.key}-${baseline}-revisit.webp`},
        right: {label: 'StyleRecall', note: baseline === 'off' ? 'History on' : '', src: sample.videos.ours, poster: `assets/images/${sample.key}-ours-revisit.webp`},
        onDetails: () => openEvidence(this.sample, this.baseline),
        onWarmDetails: () => evidenceUrls(this.sample, this.baseline).forEach(warmImage),
        reference: this.hero ? {image: `assets/images/${sample.key}-ours-earlier.webp`} : null
      });
    }
  }

  let selectedCase = coreCases[0], selectedBaseline = 'original';
  const hero = new PairPlayer($('#hero-player'), media.find(sample => sample.key === 'exact'), 'off', true);
  const comparison = new PairPlayer($('#comparison-player'), selectedCase, selectedBaseline);
  const caseNames = {dynamic:'Returning character', exact:'Same-view revisit', aligned:'Changed-view revisit'};
  $('#case-tabs').innerHTML = coreCases.map((sample, i) => `<button class="case-tab" id="case-${sample.key}" type="button" role="tab" aria-controls="comparison-panel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-case="${sample.key}"><img src="assets/images/${sample.key}-ours-revisit.webp" alt="" width="160" height="91" loading="lazy"><div><strong>${caseNames[sample.key]}</strong><span>${sample.scene} · ${sample.style}</span></div></button>`).join('');
  function chooseCase(sample) {
    selectedCase = sample; comparison.setCase(sample, selectedBaseline);
    $('#compare-title').textContent = caseNames[sample.key]; $('#compare-focus').textContent = sample.focus;
    $('#comparison-panel').setAttribute('aria-labelledby', `case-${sample.key}`);
    $$('[data-case]').forEach(tab => { const selected = tab.dataset.case === sample.key; tab.setAttribute('aria-selected', String(selected)); tab.tabIndex = selected ? 0 : -1; });
  }
  const caseTabs = $$('[data-case]');
  caseTabs.forEach((tab, i) => {
    tab.addEventListener('click', () => chooseCase(coreCases.find(sample => sample.key === tab.dataset.case)));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (i + 1) % caseTabs.length;
      if (event.key === 'ArrowLeft') next = (i + caseTabs.length - 1) % caseTabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = caseTabs.length - 1;
      if (next !== undefined) { event.preventDefault(); caseTabs[next].focus(); caseTabs[next].click(); }
    });
  });
  $('#baseline-select').addEventListener('change', async event => {
    const time = comparison.time, wasPlaying = comparison.playing, used = !!comparison.loading;
    selectedBaseline = event.target.value; comparison.setCase(selectedCase, selectedBaseline, time);
    $('#baseline-note').textContent = selectedBaseline === 'off' ? 'Same-checkpoint memory ablation: StyleRecall with historical retrieval disabled vs. enabled.' : 'Comparing against original TeleStyle. Switch to History off for the same-checkpoint memory ablation.';
    if (used) {
      const pending = comparison.seek(time), action = comparison.action, version = comparison.version;
      const ok = await pending;
      if (ok && wasPlaying && action === comparison.action && version === comparison.version && !document.hidden && !document.querySelector('dialog[open]')) comparison.play();
    }
  });

  const comparisonTabs = $$('[data-comparison-tab]');
  function selectComparisonStudy(study) {
    if (!comparisonTabs.length) return;
    pauseOthers();
    $('#revisit-study').hidden = study !== 'revisits';
    $('#smallcity-comparisons').hidden = study !== 'systems';
    comparisonTabs.forEach(tab => {
      const selected = tab.dataset.comparisonTab === study;
      tab.setAttribute('aria-selected', String(selected)); tab.tabIndex = selected ? 0 : -1;
    });
  }
  comparisonTabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectComparisonStudy(tab.dataset.comparisonTab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') next = 1 - i;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = 1;
      if (next !== undefined) { event.preventDefault(); comparisonTabs[next].focus(); comparisonTabs[next].click(); }
    });
  });
  function applyStudyHash() {
    if (location.hash === '#smallcity-comparisons') {
      if (comparisonTabs.length) {
        selectComparisonStudy('systems');
        $('#revisits').scrollIntoView({behavior:'instant'});
      } else {
        $('#smallcity-comparisons')?.scrollIntoView({behavior:'instant'});
      }
    }
  }
  window.addEventListener('hashchange', applyStudyHash);
  applyStudyHash();

  const playerObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const player = entry.target === hero.root ? hero : comparison;
      if (!entry.isIntersecting) player.pause();
      // The opening revisit remains still until the reader chooses to play.
    });
  }, {threshold:[0,.28]});
  players.forEach(player => playerObserver.observe(player.root));

  const indices = keys => keys.map(key => media.findIndex(sample => sample.key === key));
  const selectedKeys = ['airport', 'smallcity-anime', 'exact', 'gs-art'];
  const moreKeys = ['dynamic', 'airport-watercolor', 'gs-art-anime', 'smallcity-watercolor', 'downtown-character', 'aligned', 'gs-shop'];
  const gsKeys = ['gs-art-anime', 'gs-grocery', 'gs-room', 'gs-shop', 'gs-art', 'gs-retail', 'gs-plants'];
  const galleryGroups = {
    ue: indices([...selectedKeys, ...moreKeys]),
    gs: indices(gsKeys),
    smallcity: indices(['smallcity-anime', 'smallcity-watercolor'])
  };
  const displayTitles = {
    'smallcity-anime':'Small City', 'smallcity-watercolor':'Small City',
    'airport-watercolor':'Airport arrivals', 'downtown-character':'Downtown in motion',
    'dynamic':'A returning character', 'airport':'Airport concourse',
    'exact':'Downtown', 'aligned':'A different view',
    'gs-shop':'Neighborhood shop', 'gs-art':'Art gallery', 'gs-art-anime':'Art gallery', 'gs-plants':'Plant-filled interior',
    'gs-retail':'Retail interior', 'gs-grocery':'Grocery store', 'gs-room':'Living room'
  };
  const displaySubtitles = {
    'smallcity-anime':'Urban street · Unreal Engine', 'smallcity-watercolor':'Urban street · Unreal Engine',
    'airport-watercolor':'Terminal concourse · Unreal Engine', 'downtown-character':'Moving character · Unreal Engine',
    'dynamic':'Returning character · Unreal Engine', 'airport':'Terminal concourse · Unreal Engine',
    'exact':'Street revisit · Unreal Engine', 'aligned':'Changed viewpoint · Unreal Engine',
    'gs-shop':'Reconstructed interior · 3DGS', 'gs-art':'Reconstructed gallery · 3DGS', 'gs-art-anime':'Reconstructed gallery · 3DGS',
    'gs-plants':'Reconstructed interior · 3DGS', 'gs-retail':'Reconstructed store · 3DGS',
    'gs-grocery':'Reconstructed aisle · 3DGS', 'gs-room':'Reconstructed room · 3DGS'
  };
  const displayTitle = sample => displayTitles[sample.key] || sample.title;
  function renderGallery(root, group, keys) {
    root.innerHTML = indices(keys).map(i => {
      const sample = media[i];
      const subtitle = displaySubtitles[sample.key] || (sample.scene === '3DGS' ? 'Reconstructed scene · 3DGS' : 'Rendered scene');
      return `<article class="gallery-card"><button type="button" class="gallery-open" data-gallery="${i}" data-group="${group}" aria-label="Open ${displayTitle(sample)}, ${sample.style}"><video muted loop playsinline preload="none" poster="${sample.poster}" data-preview="${sample.videos.ours}" aria-hidden="true"></video><span class="gallery-style">${sample.style}</span><span class="gallery-play" aria-hidden="true">▶</span></button><div class="gallery-caption"><div><h3>${displayTitle(sample)}</h3><p>${subtitle}</p></div><span class="gallery-time">${sample.duration.toFixed(0)} s</span></div></article>`;
    }).join('');
  }
  renderGallery($('#gallery-grid'), 'ue', selectedKeys);
  renderGallery($('#gallery-more-grid'), 'ue', moreKeys);
  renderGallery($('#applications-grid'), 'gs', gsKeys.slice(0, 3));
  renderGallery($('#applications-more-grid'), 'gs', gsKeys.slice(3));
  $$('[data-gallery]').forEach(button => {
    const video = $('video', button); standalone.add(video);
    const sample = media[Number(button.dataset.gallery)];
    const posterTime = Number.isFinite(sample.posterFrame) ? (sample.posterFrame - sample.start) / 30 : null;
    function stopPreview() {
      video.pause();
      if (posterTime !== null && video.readyState >= 1) video.currentTime = posterTime;
    }
    button.addEventListener('click', () => openGallery(Number(button.dataset.gallery), button.dataset.group));
    button.addEventListener('mouseenter', () => {
      if (!hoverDevice.matches || reducedMotion.matches) return;
      pauseOthers(video); video.muted = true;
      if (!video.getAttribute('src')) {
        video.src = video.dataset.preview;
        if (posterTime !== null) video.currentTime = posterTime;
      }
      video.play().catch(() => {});
    });
    button.addEventListener('mouseleave', stopPreview);
    button.addEventListener('blur', stopPreview);
  });
  const previewObserver = new IntersectionObserver(entries => entries.forEach(entry => { if (!entry.isIntersecting) entry.target.pause(); }), {threshold:0});
  $$('[data-preview]').forEach(video => previewObserver.observe(video));

  const galleryDialog = $('#gallery-dialog'), galleryVideo = $('#gallery-video');
  standalone.add(galleryVideo);
  let galleryIndex = 0, galleryMode = 'ours', galleryVersion = 0, galleryGroup = 'ue';
  let galleryLoading = false, galleryRequestedTime = 0, galleryShouldPlay = false;
  const galleryPlayback = () => galleryLoading ? {time:galleryRequestedTime, play:galleryShouldPlay} : {time:galleryVideo.currentTime, play:!galleryVideo.paused};
  async function showGallery(index, mode = 'ours', time = 0, play = true) {
    const version = ++galleryVersion; galleryIndex = index;
    const sample = media[galleryIndex];
    if (!sample.videos[mode]) mode = 'ours';
    galleryMode = mode;
    galleryLoading = true; galleryRequestedTime = time; galleryShouldPlay = play;
    $('#gallery-dialog-title').textContent = displayTitle(sample);
    $('#gallery-kind').textContent = `${sample.scene} · ${sample.style}`;
    $('#gallery-position').textContent = `${galleryGroups[galleryGroup].indexOf(galleryIndex) + 1} / ${galleryGroups[galleryGroup].length}`;
    $('#gallery-caption').textContent = `${mode === 'ours' ? 'StyleRecall' : 'Source video'} · ${sample.duration.toFixed(0)} s · 30 fps`;
    $('#gallery-content-modes').hidden = !sample.videos.source;
    $('#gallery-frames').hidden = !sample.evidence;
    $('#gallery-style-modes').hidden = !sample.featured;
    $$('[data-gallery-style]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.galleryStyle === sample.style)));
    $$('[data-gallery-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.galleryMode === mode)));
    galleryVideo.pause(); galleryVideo.poster = mode === 'ours' ? sample.poster : '';
    try {
      await metadata(galleryVideo, sample.videos[mode]);
      if (version !== galleryVersion || !galleryDialog.open) return;
      galleryVideo.currentTime = Math.min(time, Math.max(0, galleryVideo.duration - .04));
      galleryLoading = false;
      if (play) { pauseOthers(galleryVideo); await galleryVideo.play(); }
    } catch { if (version === galleryVersion && galleryDialog.open) { galleryLoading = false; $('#gallery-caption').textContent = 'This clip could not play. Use the video controls to retry.'; } }
  }
  function openGallery(index, group) { galleryGroup = group; pauseOthers(); galleryDialog.showModal(); showGallery(index); }
  function stepGallery(direction) {
    const group = galleryGroups[galleryGroup];
    showGallery(group[(group.indexOf(galleryIndex) + direction + group.length) % group.length]);
  }
  $$('[data-gallery-mode]').forEach(button => button.addEventListener('click', () => { if (button.dataset.galleryMode !== galleryMode) { const playback = galleryPlayback(); showGallery(galleryIndex, button.dataset.galleryMode, playback.time, playback.play); } }));
  $$('[data-gallery-style]').forEach(button => button.addEventListener('click', () => {
    const index = galleryGroups.smallcity.find(i => media[i].style === button.dataset.galleryStyle);
    if (index !== undefined && index !== galleryIndex) { const playback = galleryPlayback(); showGallery(index, galleryMode, playback.time, playback.play); }
  }));
  $('#gallery-frames').addEventListener('click', () => openEvidence(media[galleryIndex]));
  $('#gallery-prev').addEventListener('click', () => stepGallery(-1));
  $('#gallery-next').addEventListener('click', () => stepGallery(1));
  galleryDialog.addEventListener('close', () => { galleryVersion++; galleryLoading = false; galleryVideo.pause(); });

  const evidenceDialog = $('#evidence-dialog');
  function setCrop(cropped) {
    $('#evidence-grid').classList.toggle('detail', cropped);
    $('#evidence-full').setAttribute('aria-pressed', String(!cropped));
    $('#evidence-detail').setAttribute('aria-pressed', String(cropped));
  }
  function openEvidence(sample, baseline) {
    pauseOthers(); setCrop(false);
    $('#evidence-title').textContent = caseNames[sample.key] || sample.title;
    $('#evidence-caption').textContent = `${sample.gap.toFixed(1)} seconds apart. ${sample.focus || 'Original source and generated frames from a static reconstructed scene.'}`;
    $('#evidence-detail').hidden = !!sample.evidence;
    const rows = sample.evidence ? [['source','Source rendering'], ['ours','StyleRecall']] : [[baseline, methodName(baseline)], ['ours','StyleRecall']];
    $('#evidence-grid').innerHTML = rows.map(([key, label]) => `<div class="evidence-row"><h3>${label}</h3>${['earlier','revisit'].map((time, i) => `<figure><figcaption>${i ? 'Revisit' : 'Earlier'} · ${frameName(sample[time])}</figcaption><div class="evidence-image"><img style="--crop:${sample.position?.[i] || '50% 50%'}" src="${sample.evidence ? sample.evidence[key][time] : `assets/images/${sample.key}-${key}-${time}.webp`}" alt="${label}, ${time} at ${frameName(sample[time])}" width="960" height="544" decoding="async" fetchpriority="high"></div></figure>`).join('')}</div>`).join('');
    $('#evidence-dialog > .section-note').textContent = sample.evidence ? 'Source renderings show the camera views; the StyleRecall row shows their generated appearances.' : 'Each row compares a method with its own earlier appearance. Detail crops use matching image coordinates.';
    evidenceDialog.showModal();
  }
  $('#open-evidence')?.addEventListener('click', () => openEvidence(selectedCase, selectedBaseline));
  $('#evidence-full').addEventListener('click', () => setCrop(false));
  $('#evidence-detail').addEventListener('click', () => setCrop(true));
  $('#open-method').addEventListener('click', () => { pauseOthers(); $('#figure-dialog').showModal(); });
  $$('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  $$('dialog').forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } }));

  const shots = $$('[data-shot-start]');
  const highlightToggle = $('#highlight-toggle');
  let autoTried = false, highlightsInView = false, pendingShot = null;
  function updateHighlightButton() {
    const playing = !highlightVideo.paused;
    highlightToggle.setAttribute('aria-label', playing ? 'Pause highlights' : 'Play highlights');
    highlightToggle.firstElementChild.textContent = playing ? 'Ⅱ' : '▶';
    highlightToggle.lastElementChild.textContent = playing ? 'Pause' : 'Play';
  }
  function markActiveShot(active) {
    shots.forEach(shot => shot.setAttribute('aria-pressed', String(shot === active)));
  }
  function updateActiveShot(event) {
    if (highlightVideo.seeking) return;
    if (pendingShot && event.type === 'seeked') pendingShot.seekIssued = false;
    if (highlightVideo.readyState < 2) return;
    const active = shots.findLast(shot => Number(shot.dataset.shotStart) <= highlightVideo.currentTime + 0.001);
    if (pendingShot) {
      if (pendingShot.seekIssued || active !== pendingShot.button) return;
      pendingShot = null;
    }
    markActiveShot(active);
  }
  function playHighlights() {
    autoTried = true;
    highlightVideo.play().catch(updateHighlightButton);
  }
  function maybeAutoplayHighlights() {
    if (autoTried || !highlightsInView || overviewMode !== 'showcase' || document.hidden ||
        reducedMotion.matches || navigator.connection?.saveData || document.querySelector('dialog[open]')) return;
    playHighlights();
  }
  function seekRequestedShot() {
    if (!pendingShot || pendingShot.seekIssued || highlightVideo.readyState < 1) return;
    const target = Number(pendingShot.button.dataset.shotStart);
    if (!highlightVideo.seeking && Math.abs(highlightVideo.currentTime - target) < 0.001) {
      pendingShot = null;
      return;
    }
    // With a progressive download, the target may become seekable only as more bytes arrive.
    const ranges = highlightVideo.seekable;
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= target && target <= ranges.end(i)) {
        pendingShot.seekIssued = true;
        highlightVideo.currentTime = target;
        return;
      }
    }
  }
  shots.forEach(shot => shot.addEventListener('click', () => {
    pendingShot = {button: shot, seekIssued: false};
    markActiveShot(shot);
    seekRequestedShot();
    playHighlights();
  }));
  ['loadedmetadata', 'progress', 'canplay'].forEach(type => highlightVideo.addEventListener(type, seekRequestedShot));
  highlightVideo.addEventListener('seeked', updateActiveShot);
  highlightVideo.addEventListener('timeupdate', updateActiveShot);
  highlightVideo.addEventListener('play', updateHighlightButton);
  highlightVideo.addEventListener('pause', updateHighlightButton);
  highlightToggle.addEventListener('click', () => {
    if (highlightVideo.paused) playHighlights();
    else highlightVideo.pause();
  });
  highlightVideo.controls = false;
  $('#highlight-controls').hidden = false;
  standalone.add(highlightVideo);
  standalone.add(fullVideo);
  standalone.forEach(video => video.addEventListener('play', () => {
    if ((video === fullVideo && overviewMode !== 'full') ||
        (video === highlightVideo && (overviewMode !== 'showcase' || document.hidden))) { video.pause(); return; }
    pauseOthers(video);
  }));
  async function loadFullVideo() {
    if (fullVideo.readyState >= 1) return;
    if (!fullLoadPromise) fullLoadPromise = metadata(fullVideo, 'assets/videos/full-demo.mp4').catch(error => { fullLoadPromise = null; throw error; });
    await fullLoadPromise;
  }
  async function playFullPresentation(time) {
    const version = ++presentationVersion; pauseOthers(fullVideo);
    $('#presentation-status').textContent = 'Loading presentation…';
    try {
      await loadFullVideo();
      if (version !== presentationVersion || overviewMode !== 'full') return;
      if (Number.isFinite(time)) fullVideo.currentTime = time;
      await fullVideo.play();
      if (version !== presentationVersion || overviewMode !== 'full') { fullVideo.pause(); return; }
      $('#presentation-status').textContent = '';
    } catch {
      if (version === presentationVersion && overviewMode === 'full') $('#presentation-status').textContent = 'Use the video Play control to start or retry the presentation.';
    }
  }
  const overviewTabs = $$('[data-overview]');
  function selectOverview(mode, play = false) {
    pauseOthers(); overviewMode = mode;
    $('#presentation-status').textContent = '';
    overviewTabs.forEach(tab => {
      const active = tab.dataset.overview === mode;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    if (play && mode === 'full') playFullPresentation();
    if (play && mode === 'showcase' && !reducedMotion.matches && !navigator.connection?.saveData) playHighlights();
  }
  function activateOverview(tab, play) {
    if (overviewMode !== tab.dataset.overview) selectOverview(tab.dataset.overview, play);
    const hash = '#' + tab.getAttribute('aria-controls');
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
  }
  overviewTabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activateOverview(tab, true));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (i + 1) % overviewTabs.length;
      if (event.key === 'ArrowLeft') next = (i + overviewTabs.length - 1) % overviewTabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = overviewTabs.length - 1;
      if (next !== undefined) { event.preventDefault(); overviewTabs[next].focus(); activateOverview(overviewTabs[next], false); }
    });
  });
  $$('[data-show-full]').forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    selectOverview('full', true);
  }));
  const chapters = $$('[data-seek]');
  chapters.forEach(button => button.addEventListener('click', () => playFullPresentation(Number(button.dataset.seek))));
  function applyPresentationHash() {
    // A click can already have started playback before the fragment changes.
    const tab = overviewTabs.find(item => '#' + item.getAttribute('aria-controls') === location.hash);
    if (tab && overviewMode !== tab.dataset.overview) selectOverview(tab.dataset.overview);
  }
  window.addEventListener('hashchange', applyPresentationHash);
  applyPresentationHash();
  new IntersectionObserver(([entry]) => {
    highlightsInView = entry.intersectionRatio >= 0.25;
    if (!entry.isIntersecting && !highlightVideo.paused) {
      highlightVideo.pause();
      autoTried = false;
    }
    if (highlightsInView) maybeAutoplayHighlights();
  }, {threshold:[0, 0.25]}).observe(highlightVideo);
  const latestChaptersFirst = [...chapters].reverse();
  function updateCurrentChapter() {
    const current = latestChaptersFirst.find(button => Number(button.dataset.seek) <= fullVideo.currentTime + .04);
    chapters.forEach(button => {
      if (button === current) button.setAttribute('aria-current', 'time');
      else button.removeAttribute('aria-current');
    });
  }
  updateCurrentChapter();
  fullVideo.addEventListener('timeupdate', updateCurrentChapter);
  fullVideo.addEventListener('seeked', updateCurrentChapter);
  $('#copy-citation').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#bibtex').textContent); $('#copy-status').textContent = 'BibTeX copied.'; }
    catch { const range = document.createRange(); range.selectNodeContents($('#bibtex')); const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); $('#copy-status').textContent = 'Citation selected. Press Ctrl+C or Command+C to copy.'; }
  });
  const navLinks = $$('.nav-links a[href^="#"]');
  const navTrack = $('.nav-links');
  function highlightNavigation(targetId) {
    if (targetId === 'smallcity-comparisons') targetId = 'revisits';
    const behavior = reducedMotion.matches ? 'instant' : 'smooth';
    if ((!targetId || targetId === 'overview') && navTrack && navTrack.scrollWidth > navTrack.clientWidth) {
      navTrack.scrollTo({left: 0, behavior});
    }
    navLinks.forEach(link => {
      const active = link.getAttribute('href') === `#${targetId}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
      if (active && targetId !== 'overview' && link.parentElement.scrollWidth > link.parentElement.clientWidth) {
        const track = link.parentElement, box = track.getBoundingClientRect(), item = link.getBoundingClientRect();
        const shift = item.left < box.left + 8 ? item.left - box.left - 12 : item.right > box.right - 28 ? item.right - box.right + 28 : 0;
        if (shift) track.scrollBy({left:shift, behavior});
      }
    });
  }
  const warmComparison = () => evidenceUrls(hero.sample, 'off').forEach(warmImage);
  $('#overview-quick-tab').addEventListener('pointerenter', warmComparison, {once:true});
  $('#overview-quick-tab').addEventListener('focus', warmComparison, {once:true});
  const navObserver = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (visible[0]) highlightNavigation(visible[0].target.id);
  }, {rootMargin:'-12% 0px -55% 0px', threshold:0});
  navLinks.forEach(link => { const target = $(link.getAttribute('href')); if (target) navObserver.observe(target); });
  if ($('#smallcity-comparisons')) navObserver.observe($('#smallcity-comparisons'));
  const mastheadObserver = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .8)) highlightNavigation(null);
  }, {rootMargin:'-90px 0px 0px 0px', threshold:[0,.8]});
  mastheadObserver.observe($('.masthead'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseOthers();
    else maybeAutoplayHighlights();
  });
  reducedMotion.addEventListener('change', event => { if (event.matches) pauseOthers(); });
  window.STYLE_RECALL_UI = {
    pauseOthers, openGallery,
    registerPlayer: player => players.add(player),
    registerVideo: video => { standalone.add(video); video.addEventListener('play', () => pauseOthers(video)); }
  };
})();
