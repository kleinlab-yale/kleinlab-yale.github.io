(() => {
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('[data-hero]');
  const topTone = header.dataset.tone;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const chapters = [...header.querySelectorAll('nav a, .nav-contact')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1))
  }));
  let activeChapter;
  let frame = 0;
  let previousHeaderHeight = 0;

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

    const departure = Math.min(1, scroll / Math.max(1, hero.getBoundingClientRect().height));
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
    hero.style.setProperty('--art-scale', motion.matches ? '1' : (1 + departure * .055).toFixed(4));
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
  }

  // Keep every stage visible in the base HTML. Animate a row once, on arrival.
  if ('IntersectionObserver' in window) {
    const arrivals = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in-view');
        arrivals.unobserve(entry.target);
      }
    }, { threshold: .16 });
    document.querySelectorAll('.program-row').forEach(row => arrivals.observe(row));
  }
  updateReadingPosition();
})();
