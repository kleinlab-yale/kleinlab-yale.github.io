// Local artwork and icons keep the game independent of emoji and icon fonts.
(() => {
  const icons = {
    exam: '<rect x="5" y="3.5" width="14" height="18" rx="2.5" fill="currentColor" fill-opacity=".1"/><rect x="9" y="2" width="6" height="3.5" rx="1" fill="white"/><path d="M9 11h6m-6 5h4"/>',
    book: '<path fill="currentColor" opacity=".18" d="M2 4q6-1 10 2 4-3 10-2v15q-6-1-10 2-4-3-10-2Z"/><path d="M2 4q6-1 10 2 4-3 10-2v15q-6-1-10 2-4-3-10-2ZM12 6v15"/>',
    bolt: '<path fill="#ffcf38" stroke="#e88a11" stroke-width="1.65" d="M14.2 2Q14 1 13 2L3.6 13q-.9 1.2.8 1.2H10l-.9 7q.1 1.5 1.2.4L20.5 10q.6-1.2-.8-1.2h-6.5Z"/>',
    gift: '<g stroke="#cc4a5d" stroke-width="1.6"><path fill="#ffb235" d="M12 7C4 8 4 1 8 2q3 .4 4 5 1-5 4-5c4-1 4 6-4 5Z"/><rect x="4" y="10" width="16" height="12" rx="2" fill="#ff8192"/><rect x="2" y="7" width="20" height="5" rx="1.5" fill="#ff9caa"/><path fill="#ffe086" d="M10 7h4v15h-4Z"/></g>',
    flame: '<path fill="#ff8225" stroke="#ff712c" stroke-width="1" d="M10.5 1C13 6 7 9 7 13q-2-1-2.1-4.5C-1 17 6 23 12 23c8 0 12-8 6.3-15.5Q18 11 16 12C17 8 15 4 10.5 1Z"/><path fill="#ffdf44" stroke="none" d="M12 11c-.1 4-5 6-4 9 3 5 10 2 9-3q-1 2-2 2c1-4-2-7-3-8"/>',
    star: '<path fill="#ffce30" stroke="#efa016" stroke-width="1.45" d="M10.6 2.7q1.4-2.4 2.8 0L16 7.4l5.3 1q2.1.5.6 2.3L18 15l.7 5.1q.3 2.6-2 1.4L12 19.1l-4.7 2.4q-2.3 1.2-2-1.4L6 15l-3.9-4.3Q.6 9 2.7 8.4l5.3-1Z"/><path d="M10.5 8 12 5" stroke="#fff0a1"/>',
    gear: '<path d="m9.5 4 .6-2h3.8l.6 2 2 .9 2-.9 2.7 2.8-1 2 .8 2 1.5.6v3.3l-2 .7-.8 1.8.9 1.9-2.6 2.5-2.2-1-1.7.6-.6 1.5H10l-.6-2-1.9-.8-2 .8-2.7-2.6.9-2L3 14l-1.6-.6V10l2-.7.8-1.9-.8-2L6 2.9l1.9.9Z" transform="translate(1 1) scale(.92)"/><circle cx="12" cy="12.3" r="3.4"/>',
    map: '<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3Zm7-3v17m6-14v17"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    close: '<path d="m5 5 14 14M5 19 19 5"/>',
    check: '<path d="m4 12 5.5 5.5L20 6.8" stroke-width="3"/>',
    arrow: '<path d="M3 12h17m-6-6 6 6-6 6" stroke-width="2.8"/>',
    hint: '<path fill="#ffdc47" stroke="#e69a12" stroke-width="1.6" d="M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9Z"/><path d="M9.7 19h4.6m-3.7 2.5h2.8" stroke="#9e7834"/><path d="M8.6 9.2q0-2 2-3" stroke="white"/>',
    tap: '<path d="M9 13V5a2 2 0 1 1 4 0v5.5a1.8 1.8 0 0 1 3.5 0V12a1.7 1.7 0 1 1 3.4.5V14c3-1 2.2 4 .7 6.7Q20 22 18 22h-6q-2 0-3.4-2L4 14c-1.5-2 .9-3.8 2.5-2.6L9 14M5 7a6 6 0 0 1 10.8-4" stroke-width="1.8"/>',
    shirt: '<path d="m8 3-6 3L.8 12l4.8 1 .4-2v10h12V11l.4 2 4.8-1L22 6l-6-3a4 4 0 0 1-8 0Z" fill="#b49afa" stroke="#7952cf" stroke-width="1.7"/>',
    clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2.5"/>',
    flag: '<path d="M5 22V3m0 1c6-5 10 3 16-1v11c-6 4-10-4-16 1" />',
    back: '<path d="m10 6-6 6 6 6M4 12h16"/>',
    erase: '<path d="M8 4h14v16H8l-7-8Z M11 9l6 6m-6 0 6-6"/>',
    lock: '<rect x="4.5" y="10" width="15" height="12" rx="3"/><path d="M8 10V6a4 4 0 1 1 8 0v4m-4 5v2"/>',
    spark: '<path fill="#ffcc32" stroke="#ffb41e" stroke-width="1.3" d="M12 1C10 9 10 10 3 12q7 1 9 11c2-9 3-9 9-11q-7-1-9-11Z"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="5"/>',
    restart: '<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',
    play: '<path d="M6 3v18l14-9Z" fill="currentColor"/>',
    sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
    stats: '<path d="M4 20v-8m8 8V4m8 16V9" stroke-width="4"/>',
    trophy: '<path fill="#ffcf3d" stroke="#dc9108" d="M7 5H2q0 8 6 8m9-8h5q0 8-6 8M6 3h12v5q0 8-6 8T6 8ZM12 16v4m-4 1h8"/>',
    calendar: '<g stroke="#d66d4d" stroke-width="1.6"><rect x="2" y="4" width="20" height="18" rx="4" fill="#fff"/><path fill="#ff835c" d="M2 10V8q0-4 4-4h12q4 0 4 4v2Z"/><path stroke="#984f3b" stroke-width="2" d="M7 2v4m10-4v4"/><path d="M7 14h1m3.5 0h1m3.5 0h1M7 18h1m3.5 0h1"/></g>'
  };
  function icon(id, size=24) {
    return `<svg class="icon i-${id}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`;
  }
  function meadow() {
    return `<svg class="meadow" aria-hidden="true" viewBox="0 0 340 250" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c3efff"/><stop offset=".74" stop-color="#edfffa"/></linearGradient>
      <linearGradient id="hill" x2="0" y2="1"><stop stop-color="#c0f485"/><stop offset="1" stop-color="#82d574"/></linearGradient>
      <g id="daisy"><path d="M0 0V-5M0 0 5-1M0 0 3 5M0 0-3 5M0 0-5-1" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/><circle r="3.5" fill="#ffc029"/></g>
      <g id="tree"><path d="M0 0v-28" stroke="#90b780" stroke-width="6"/><path d="M-23-20Q0-69 19-27Q33-8 0-9T-23-20" fill="#66cd96"/><path d="M-18-37Q0-84 18-37Q24-24 0-24T-18-37" fill="#77d995"/><path d="M-14-51Q1-86 8-64L15-49Q17-42 0-42T-14-51" fill="#91e7a6"/></g>
      <path id="leaf" d="M0 0q12-31 28-30Q36-13 0 0"/>
    </defs>
    <path fill="url(#sky)" d="M0 0h340v250H0z"/>
    <path fill="#ffffff" opacity=".87" d="M0 60q19-2 24 18 25-7 26 11 18-3 20 10H0ZM340 71q-27-3-30 21-20-5-25 12-20 0-19 11h74Z"/>
    <path d="M0 144q38-30 93 6t115 5t132-13v105H0Z" fill="#a9ecbc"/>
    <path d="M0 163q47-24 125 18t215-28v85H0" fill="#8fe4a1"/>
    <use href="#tree" transform="translate(7 175) scale(1.17)"/><use href="#tree" transform="translate(52 189) scale(.73)"/><use href="#tree" transform="translate(291 192) scale(.9)"/><use href="#tree" transform="translate(336 177) scale(1.27)"/>
    <path d="M0 164q50-18 121 23t219-27v90H0" fill="#abe881"/>
    <path d="M0 209q159-47 340 0v43H0" fill="url(#hill)"/>
    <ellipse cx="166" cy="219" rx="81" ry="8" fill="#64b962" opacity=".44"/>
    <path d="M0 243q-5-45 15-48 13 0 13 23 42-34 33 7 19-16 24 7 21-5 22 18H0ZM340 195q-17-12-27 19-24-12-27 11-23-5-22 16-16-9-23 9h99Z" fill="#69cd77"/>
    <use href="#leaf" fill="#40b779" transform="translate(17 245) rotate(-64)"/><use href="#leaf" fill="#46b870" x="20" y="246"/>
    <use href="#leaf" fill="#40b779" transform="translate(302 254) rotate(-76)"/><use href="#leaf" fill="#46b870" x="304" y="250"/>
    <use href="#daisy" x="52" y="232"/><use href="#daisy" transform="translate(74 241) scale(.6)"/>
    <use href="#daisy" x="310" y="222"/><use href="#daisy" transform="translate(280 237) scale(.73)"/>
    <g fill="#fff867"><circle cx="23" cy="207" r="4"/><circle cx="91" cy="224" r="3"/><circle cx="267" cy="204" r="3"/><circle cx="334" cy="232" r="4"/></g>
    <path d="m68 203-2-6m6 6 4-4m151 36 3-5m-9 4-1-5m-98 9-3-5m8 5 3-3" stroke="#6ac767" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }
  globalThis.GroveArt = {icon, meadow};
})();
