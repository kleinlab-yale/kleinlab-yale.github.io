// Accessories share the 600 × 600 coordinate system of Pip's portrait.
// Each crop fits the same drawing into a wardrobe tile.
(() => {
  const items = [
    { id: 'daisy', name: 'Daisy clip', slot: 'head', xp: 30 },
    { id: 'specs', name: 'Bookworm specs', slot: 'face', xp: 60 },
    { id: 'bow', name: 'Cherry bow', slot: 'neck', xp: 100 },
    { id: 'explorer', name: 'Explorer hat', slot: 'head', xp: 150 },
    { id: 'hearts', name: 'Heart shades', slot: 'face', xp: 225 },
    { id: 'medal', name: 'Star medal', slot: 'neck', xp: 300 },
    { id: 'pirate', name: 'Captain’s hat', slot: 'head', xp: 400 },
    { id: 'crown', name: 'Royal crown', slot: 'head', xp: 500 },
    { id: 'wizard', name: 'Starry hat', slot: 'head', xp: null },
  ];

  const crops = {
    daisy: '55 21 217 178',
    specs: '93 161 367 149',
    bow: '157 344 212 119',
    explorer: '66 -59 425 225',
    hearts: '81 165 391 151',
    medal: '174 358 183 173',
    pirate: '59 -104 439 267',
    crown: '125 -99 313 244',
    wizard: '64 -119 432 286',
  };

  const path = (d, fill, stroke = 'none', width = 0) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const oval = (x, y, rx, ry, fill, stroke = 'none', width = 0) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const group = (transform, art) => `<g transform="${transform}">${art}</g>`;
  const glint = (x, y, scale, fill = '#fff9bc') => group(`translate(${x} ${y}) scale(${scale})`,
    path('M0-20 Q2-3 15 0 Q2 3 0 20 Q-2 3-15 0 Q-2-3 0-20', fill));

  // A separate gradient namespace keeps avatars and thumbnails independent.
  let serial = 0;
  function draw(id) {
    const prefix = 'pip' + serial++ + '-';
    let defs = '';
    function gradient(...colors) {
      const key = prefix + defs.length;
      defs += `<linearGradient id="${key}" x2="0" y2="1">` +
        colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('') +
        '</linearGradient>';
      return `url(#${key})`;
    }
    const amber = '#ac5316';
    const gold = gradient('#fff698', '#ffda30', '#ffac13', '#f98713');
    const star = (x, y, scale, fill = gold, stroke = amber) => group(`translate(${x} ${y}) scale(${scale})`,
      path('M-6-36 Q0-48 6-36 L15-17 36-14 Q48-12 39-3 L23 12 26 33 Q28 45 16 39 L0 29-17 39 Q-28 45-26 33 L-23 12-39-3 Q-48-12-36-14 L-15-17Z', fill, stroke, 5) +
      path('M-32-7 L-11-11 0-31-6-5Z', '#fff6ab'));
    let art;
    switch (id) {
      case 'daisy': {
        const petals = gradient('#fff', '#fff4d2', '#ffba76');
        const leaf = gradient('#b6ef61', '#42b243');
        art = path('M151 113 Q179 26 261 49 Q238 125 151 113Z', leaf, '#377c25', 6) +
          path('M158 120 Q211 123 218 191 Q147 190 142 131Z', leaf, '#377c25', 6) +
          path('M160 114Q203 72 233 66 M156 119L197 165', 'none', '#369636', 5) +
          Array.from({ length: 8 }, (_, i) => group(`rotate(${i * 45} 136 105)`,
            oval(136, 60, 24, 32, petals, '#bd6031', 5))).join('') +
          oval(136, 105, 35, 35, gold, '#c95318', 5) +
          oval(125, 91, 11, 7, '#fff8be') + oval(144, 85, 4, 4, '#fffcee');
        break;
      }
      case 'specs': {
        const rim = gradient('#63d5ff', '#2b8ed4', '#1e62b0');
        const glass = gradient('#cefffe', '#83d2ff');
        art = path('M105 214H139 M447 214H414 M249 227Q276 203 304 227', 'none', '#163d71', 19) +
          path('M105 213H139 M447 213H414 M249 226Q276 202 304 226', 'none', rim, 10);
        for (const x of [194, 359]) {
          art += `<g opacity=".18">${oval(x, 235, 60, 62, glass)}</g>` +
            oval(x, 235, 63, 63, 'none', '#163d71', 18) +
            oval(x, 235, 63, 63, 'none', rim, 10) +
            group(`translate(${x} 235)`, path('M-49-3Q-47-31-16-45', 'none', '#ffffffbf', 7) +
              path('M-42-48Q-24-63-2-63', 'none', '#d0faff', 4));
        }
        break;
      }
      case 'bow': {
        const red = gradient('#ff9296', '#ff3454', '#ca173f');
        const edge = '#931f38';
        const wing = path('M261 387 C182 326 156 337 165 400 C156 470 193 466 261 415Z', red, edge, 6) +
          path('M190 390Q220 386 248 401Q210 407 189 422Q210 402 190 390', '#ba123e') +
          path('M175 379Q175 344 216 367', 'none', '#ffc3b5', 7);
        art = wing + group('translate(526 0) scale(-1 1)', wing) +
          oval(263, 400, 26, 30, red, edge, 6) +
          oval(257, 385, 9, 5, '#ffe1cb');
        break;
      }
      case 'explorer': {
        const straw = gradient('#fff1ad', '#ffcd64', '#df8528');
        const brown = '#883d17';
        art = oval(278, 105, 207, 52, straw, brown, 7) +
          oval(278, 113, 181, 36, '#b65b1f') +
          oval(278, -37, 23, 16, gold, brown, 6) +
          path('M125 83 Q135-38 278-40 Q422-38 431 83 Q281 134 125 83Z', straw, brown, 7) +
          path('M211 86 Q214-21 278-40 Q341-21 345 86', 'none', '#ce7827', 5) +
          path('M164 30 Q181-3 226-18', 'none', '#fff4ba', 11) +
          path('M358 54 Q358-31 461-53 Q477 36 358 54Z', gradient('#d2fb6d', '#30ae49'), '#2e7036', 6) +
          path('M357 58Q410-2 439-26', 'none', '#34883e', 5) +
          path('M128 42 Q285 83 428 42 L435 89 Q278 139 121 89Z', gradient('#ca6531', '#8b351b'), '#6b2d1f', 6) +
          path('M239 59H317V111H239Z', gold, brown, 5) +
          path('M253 72H303V97H253Z', '#a84b23') +
          path('M283 84H310', 'none', '#ffe590', 8) +
          path('M79 106Q119 140 277 136Q431 140 477 106', 'none', '#ffe083', 12);
        break;
      }
      case 'hearts': {
        const lens = gradient('#322354', '#603092', '#bd4798');
        const rim = gradient('#ff9db7', '#ff366f', '#da1655');
        const edge = '#92144c';
        art = path('M94 213H125 M458 213H426 M242 219Q276 202 310 219', 'none', edge, 21) +
          path('M94 211H125 M458 211H426 M242 218Q276 201 310 218', 'none', rim, 10);
        for (const x of [190, 362]) {
          const heart = 'M0 25C-46-24-95 20-69 72Q-51 106 0 134Q51 106 69 72C95 20 46-24 0 25Z';
          art += group(`translate(${x} 170)`,
            path(heart, lens, edge, 20) + path(heart, 'none', rim, 11) +
            path('M-54 36Q-43 13-19 28', 'none', '#ebb9ff', 9) +
            glint(38, 48, .88, '#ffe5f6') + glint(18, 69, .38, '#ffe5f6'));
        }
        break;
      }
      case 'medal': {
        const ribbon = gradient('#62dfff', '#2480eb', '#333daf');
        art = path('M181 364L224 370L265 426L309 370L350 364L273 465H250Z', ribbon, '#223981', 5) +
          path('M199 369L265 448L331 368', 'none', '#bcf7ff', 6) +
          oval(265, 469, 55, 55, gold, amber, 6) +
          oval(265, 469, 43, 43, '#f89c13', '#ffd550', 4) +
          star(265, 467, .91, '#fff47c', '#d8790c') +
          glint(309, 439, 1.2, 'white') + glint(222, 500, .7, 'white');
        break;
      }
      case 'pirate': {
        const edge = '#291b3e';
        const navy = gradient('#58527c', '#34294f', '#211834');
        art = path('M139 96 L409 96 L428 140 Q277 165 120 140Z', gradient('#ff6764', '#c71836'), '#88112a', 7) +
          path('M359 58Q385-86 479-95Q494-19 441 0L456 2Q435 46 359 58Z', gradient('#fffda8', '#ffb10a'), amber, 6) +
          path('M362 58Q411-24 461-71', 'none', '#dc7211', 6) +
          path('M133 123 Q71 82 66 5 Q128 37 189-27 Q277-124 366-27 Q408 24 487 5 Q481 82 419 123 Q277 141 133 123Z', navy, edge, 8) +
          path('M142 108Q102 80 87 30 Q144 47 202-15 Q278-96 355-15 Q403 37 466 29 Q452 77 414 108 Q278 126 142 108Z', 'none', gold, 10) +
          path('M236 80 Q222 63 245 51 Q278 13 310 51 Q332 65 318 80 Q311 89 292 83 Q278 77 260 83 Q245 89 236 80Z', '#fff9e4') +
          oval(227, 32, 12, 16, '#fff9e4') + oval(257, 12, 14, 19, '#fff9e4') +
          oval(297, 12, 14, 19, '#fff9e4') + oval(327, 32, 12, 16, '#fff9e4') +
          star(160, 76, .49) + star(394, 76, .49);
        break;
      }
      case 'crown': {
        const gem = gradient('#ff7f94', '#f31a4d', '#ae1243');
        art = path('M176 98L147-25L223 23L280-73L337 23L413-25L384 98Q288 141 176 98Z', gold, amber, 8) +
          path('M159-5L220 37L188 82Z M280-49L320 25L280 3L241 25Z M402-5L339 37L371 82Z', '#fff373') +
          path('M175 73 Q280 101 385 73 Q395 72 391 93 L386 117 Q284 149 174 117 L169 93Q165 72 175 73Z', gold, amber, 6) +
          path('M180 87 Q280 113 380 87', 'none', '#fff499', 9) +
          oval(147, -25, 18, 18, gold, amber, 6) + oval(413, -25, 18, 18, gold, amber, 6) +
          oval(280, -73, 20, 20, gold, amber, 6) +
          oval(212, 67, 15, 17, '#23ccf6', amber, 5) + oval(348, 67, 15, 17, '#23ccf6', amber, 5) +
          path('M280 0L317 49L280 99L243 49Z', gem, amber, 6) +
          path('M280 12L280 53L254 48Z', '#ffbcc1') +
          glint(304, 25, 1.1, 'white') + glint(375, 91, .76, 'white');
        break;
      }
      case 'wizard': {
        const plum = '#421965';
        const violet = gradient('#b985ff', '#9250ee', '#672bc6', '#462091');
        art = oval(280, 104, 190, 52, '#452081', plum, 7) +
          path('M90 104 Q109 60 183 49 L380 45 Q446 50 470 104 Q454 128 280 132 Q104 128 90 104Z', violet, plum, 7) +
          path('M134 87 C191 9 184-108 309-110 Q383-112 420-55 Q373-68 349-29 C325 6 390 51 419 85 Q276 137 134 87Z', violet, plum, 7) +
          path('M202 10 Q245-127 380-81 Q359-84 333-60 Q276-55 202 10Z', '#c792ff') +
          path('M328-42Q302-14 333 21L373 36Q330-8 355-38Z', '#6224b7') +
          path('M162 36Q255 71 380 39L419 85Q272 140 134 87Z', gold, amber, 6) +
          path('M169 52Q255 82 382 53', 'none', '#fff48b', 8) +
          path('M410-60L422-19', 'none', '#e58e10', 7) +
          group('rotate(14 425 -13)', star(425, -13, .9)) +
          group('rotate(-8 261 71)', star(261, 71, 1.33)) +
          glint(278, -23, 1.2) + glint(316, -56, .58) + glint(227, 12, .53) +
          oval(316, 8, 6, 6, '#ffe59c') + glint(212, 57, .84, 'white') +
          glint(111, 7, 1.84, '#ffc616') + glint(154, -41, .98, '#ffbe1b') +
          glint(476, 39, 1.04, '#ffc616');
        break;
      }
      default: return '';
    }
    return `<defs>${defs}</defs>${art}`;
  }

  function svg(box, content) {
    return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="100%" height="100%" viewBox="${box}" overflow="visible" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
  }
  function accessory(id) {
    return items.some(item => item.id === id) ? svg(crops[id], draw(id)) : '';
  }
  function avatar(equipped = {}) {
    let layers = '<image href="assets/pip.png" width="600" height="600"/>';
    for (const item of items) {
      if (equipped[item.slot] === item.id) layers += draw(item.id);
    }
    return svg('0 0 600 600', layers);
  }
  globalThis.GroveWear = { items, accessory, avatar };
})();
