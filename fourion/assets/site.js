(() => {
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('[data-hero]');
  const scene = document.querySelector('[data-binding-scene]');
  const story = scene.closest('.binding-story');
  const optics = hero.querySelector('.optics-frame');
  const topTone = header.dataset.tone;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const chapters = [...header.querySelectorAll('nav a, .nav-contact')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1))
  }));
  const timelines = [...document.querySelectorAll('.stage-track')].map(track => ({
    track,
    first: track.querySelector('.stage-node'),
    current: track.querySelector('[aria-current="step"] .stage-node'),
    width: 0,
    fill: null
  }));
  let activeChapter;
  let frame = 0;
  let previousHeaderHeight = 0;
  let lastDistance;

  function showBoundPoster() {
    scene.classList.add('binding-still');
    story?.classList.add('binding-still');
    scene.querySelectorAll('source').forEach(source => source.remove());
    scheduleUpdate();
  }
  for (const image of scene.querySelectorAll('img')) {
    image.addEventListener('error', showBoundPoster, { once: true });
    if (image.complete && !image.naturalWidth) showBoundPoster();
  }

  function updateBindingPosition(scroll, viewport, headerHeight) {
    if (motion.matches || scene.classList.contains('binding-still')) return;
    const pinnedRange = story ? story.offsetHeight - hero.offsetHeight : 0;
    let progress;
    if (pinnedRange > 0) {
      progress = (headerHeight - story.getBoundingClientRect().top) / pinnedRange;
    } else {
      // Time the approach to when the receptor itself is visible on shorter screens.
      const bounds = scene.getBoundingClientRect();
      const targetY = scroll + bounds.top + bounds.height * .43;
      const available = viewport - headerHeight;
      const start = Math.max(0, targetY - headerHeight - available * .84);
      const end = Math.min(targetY - headerHeight - available * .19, start + Math.min(320, available * .45));
      progress = (scroll - start) / Math.max(1, end - start);
    }
    progress = Math.max(0, Math.min(1, progress));
    const distance = (1 - progress * progress * (3 - 2 * progress)).toFixed(4);
    if (distance !== lastDistance) {
      scene.style.setProperty('--distance', distance);
      lastDistance = distance;
    }
  }

  function updateTimelines(viewport, headerHeight) {
    if (motion.matches) return;
    const available = viewport - headerHeight;
    for (const timeline of timelines) {
      const { track, first, current } = timeline;
      const bounds = track.getBoundingClientRect();
      const start = first.getBoundingClientRect();
      if (bounds.width !== timeline.width) {
        const end = current.getBoundingClientRect();
        const from = start.left + start.width / 2;
        track.style.setProperty('--line-left', (from - bounds.left) + 'px');
        track.style.setProperty('--line-length', (end.left + end.width / 2 - from) + 'px');
        track.classList.add('scroll-track');
        timeline.width = bounds.width;
      }
      const y = start.top + start.height / 2;
      const depth = Math.min(viewport - y, y - headerHeight);
      const fraction = Math.max(0, Math.min(1, (depth - available * .035) / Math.min(220, Math.max(1, available * .32))));
      const fill = (fraction * fraction * (3 - 2 * fraction)).toFixed(4);
      if (fill !== timeline.fill) {
        track.style.setProperty('--line-fill', fill);
        timeline.fill = fill;
      }
    }
  }

  function updateReadingPosition() {
    frame = 0;
    const root = document.documentElement;
    const height = Math.ceil(header.getBoundingClientRect().height);
    const viewport = root.clientHeight;
    const scrollable = Math.max(0, root.scrollHeight - viewport);
    const scroll = Math.max(0, Math.min(window.scrollY, scrollable));
    const marker = height + Math.min(80, viewport * .12);
    let chapter;
    for (const item of chapters) {
      if (item.section.getBoundingClientRect().top > marker) break;
      chapter = item;
    }
    if (scrollable > 0 && scroll >= scrollable - 2) chapter = chapters[chapters.length - 1];

    if (previousHeaderHeight !== height) {
      root.style.setProperty('--header-height', height + 'px');
      previousHeaderHeight = height;
    }
    if (chapter !== activeChapter) {
      activeChapter?.link.removeAttribute('aria-current');
      chapter?.link.setAttribute('aria-current', 'location');
      header.dataset.tone = chapter?.section.dataset.navTone || topTone;
      activeChapter = chapter;
    }
    header.classList.toggle('is-scrolled', scroll > 12);
    header.style.setProperty('--read-progress', scrollable ? (scroll / scrollable).toFixed(4) : '0');
    updateBindingPosition(scroll, viewport, height);
    updateTimelines(viewport, height);
    if (optics) {
      const departure = Math.min(1, scroll / Math.max(1, hero.getBoundingClientRect().height));
      hero.style.setProperty('--art-scale', motion.matches ? '1' : (1 + departure * .055).toFixed(4));
    }
  }

  function scheduleUpdate() {
    if (!frame) frame = window.requestAnimationFrame(updateReadingPosition);
  }
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  motion.addEventListener('change', scheduleUpdate);
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(scheduleUpdate);
    sizes.observe(header);
    sizes.observe(document.body);
    sizes.observe(scene);
    for (const { track } of timelines) sizes.observe(track);
  }
  updateReadingPosition();
})();
