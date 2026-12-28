// A numbered minute group represents the same change everywhere in a lesson.
(() => {
  'use strict';

  // Use the same coordinates for large, movable pieces and the tiny piles.
  const pictures = {
    sticks: '<path d="M5 20L19 4M12 12L12 6" fill="none" stroke="#924421" stroke-width="5" stroke-linecap="round"/><path d="M4 19L18 4" stroke="#ffbe6c" stroke-width="2"/><circle cx="5" cy="20" r="2" fill="#ffdf93"/>',
    blocks: '<path d="M2 7L12 2L22 7V18L12 23L2 18Z" fill="#e94051" stroke="#ae2e40"/><path d="M2 7L12 2L22 7L12 12Z" fill="#ffa187"/><path d="M2 7L12 12V23L2 18Z" fill="#ff6a57"/>',
    beads: '<circle cx="12" cy="12" r="10" fill="#a061df" stroke="#613797" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="white" stroke="#613797"/><ellipse cx="8" cy="6" rx="3" ry="1.5" fill="#fad4ff"/>',
    acorns: '<path d="M4 8Q4 21 12 23Q21 20 20 8" fill="#e99537" stroke="#9c552c" stroke-width="1.6"/><path d="M2 11Q2 5 11 4V1H14V4Q22 5 22 11Z" fill="#77402a"/><path d="M8 13L9 16" stroke="#ffe6ae" stroke-width="2" stroke-linecap="round"/>',
    shells: '<path d="M9 22Q-3 12 3 8Q4 4 8 5Q12 0 16 5Q20 4 21 8Q27 12 15 22Z" fill="#ffb9ca" stroke="#d4557f" stroke-width="1.8"/><path d="M12 20L6 9M12 20V7M12 20L18 9" stroke="#e0648b" stroke-width="1.5"/>'
  };
  const list = (n, render) => Array.from({ length: n }, (_, i) => render(i)).join('');
  const box = (label, contents) => `<div class="ts-box"><b>${label}</b>${contents}</div>`;
  const pair = (a, b) => `<div class="ts-pair">${a}<span aria-hidden="true">${b.includes('data-goal') ? '→' : ''}</span>${b}</div>`;
  const goal = (name, contents) => box(name, `<div class="ts-target" data-goal>${contents}</div>`);
  const grab = (label, style, contents) =>
    `<button type="button" data-grab aria-label="${label}" class="ts-grab ${style}">${contents}</button>`;
  const frame = (title, text, art, action) => ({
    title, text, html: `<div class="ts-stage">${art}</div>`, ...(action ? { action } : {})
  });
  const math = (tools, ...tokens) => `<div class="ts-sum">${tools.row(tokens.map(String))}</div>`;

  function piles(q, tools) {
    const { plus, minus, unit, target, start } = q.model;
    const rate = plus - minus;
    const needed = target - start;
    const minutes = q.answer;
    // Keep each individual object identifiable as the player rearranges it.
    function pile(count, offset = 0, prefix = 'gain') {
      const cols = Math.ceil(Math.sqrt(count));
      return `<span class="ts-objects" style="--cols:${cols};--rows:${Math.ceil(count / cols)}" aria-hidden="true">` +
        list(count, i => `<span class="ts-object" data-piece="ts-${prefix}-${i + offset}"><svg viewBox="0 0 24 24">${pictures[unit]}</svg></span>`) + '</span>';
    }
    const incoming = pile(rate);
    const outgoing = pile(minus, 0, 'out');
    const groups = numbered => {
      const cols = Math.ceil(minutes / (minutes > 5 ? 2 : 1));
      return `<div class="ts-caption">Each group takes 1 minute</div><div class="ts-bundles" style="--cols:${cols}">` +
        list(minutes, i => `<div class="ts-mint">${pile(rate, i * rate)}${numbered ? `<b>${i + 1}</b>` : ''}</div>`) + '</div>';
    };
    return [
      frame('What goes out?', `Each minute, ${plus} ${unit} go in. Move the ${minus} that come out to the tray.`,
        pair(box(`${plus} in`, `<div class="ts-split">${incoming}${grab(`Take away ${minus}`, 'ts-coral', outgoing)}</div>`),
          goal('Out', `−${minus}`)) + math(tools, plus, '−', minus, '=', '?'), `Take away ${minus}`),
      frame('What stays?', `We keep ${rate} ${unit} every minute. Remember that group size.`,
        pair(box(`${rate} stay`, `<div class="ts-mint">${incoming}</div>`), box(`${minus} out`, `<div class="ts-gone">${outgoing}</div>`)) +
        math(tools, plus, '−', minus, '=', rate), 'Look at the goal'),
      frame('Count what we have', `The goal is ${target} ${unit}. Move the ${start} we already have into the start box.`,
        pair(box(`Goal · ${target}`, `<div class="ts-split">${pile(needed)}${grab(`Move ${start} to the start`, 'ts-blue', pile(start, 0, 'start'))}</div>`),
          goal('Start', start)) + math(tools, target, '−', start, '=', '?'), `Set aside ${start}`),
      frame('Make a minute group', `We still need ${needed} ${unit}. Move ${rate} into the box to show one minute’s growth.`,
        pair(box(`${needed} to go`, `<div class="ts-split">${pile(needed - rate, rate)}${grab(`Group ${rate}`, 'ts-mint', incoming)}</div>`),
          goal('1 minute', `+${rate}`)) + math(tools, target, '−', start, '=', needed), `Group by ${rate}`),
      frame('Why divide?', `Division tells us how many groups of ${rate} fit in ${needed}. Count the groups.`,
        groups(false) + math(tools, needed, '÷', rate, '=', '?'), 'Count the minutes'),
      frame(`${minutes} minutes`, `We gain ${needed} ${unit} in ${minutes} minutes. Add the ${start} we started with to get ${target}.`,
        groups(true) + math(tools, needed, '÷', rate, '=', minutes))
    ];
  }

  const racers = {
    robot: '🤖', 'toy car': '🚗', duck: '🦆', goose: '🪿', runner: '🏃', walker: '🚶',
    dog: '🐕', fox: '🦊', cyclist: '🚴', skater: '🛼'
  };

  function chases(q, tools) {
    const { start, plus, minus } = q.model;
    const rate = plus - minus;
    const minutes = q.answer;
    const [a, b] = Object.keys(racers).filter(name => q.story.includes(name))
      .sort((left,right) => q.story.indexOf(left)-q.story.indexOf(right));
    const actor = name => `<span class="ts-actor" data-piece="ts-${name.replace(' ', '-')}"><i aria-hidden="true">${racers[name]}</i>${name}</span>`;
    const speed = (actorName, bar) => `<div class="ts-speed">${actor(actorName)}<div>${bar}</div></div>`;
    const fraction = minus / plus * 100;
    const common = `<span data-piece="ts-shared">${minus} m</span>`;
    const gain = `<span data-piece="ts-extra">${rate} m</span>`;
    const chunks = `<div class="ts-chunks">` + list(minutes, i =>
      `<b data-piece="ts-part-${i}">${i + 1}</b>`) + '</div>';
    return [
      frame('Set the head start', `The ${b} starts ${start} meters ahead. Move it to the mark in front of the ${a}.`,
        `<div class="ts-launch"><div>${grab(`Move the ${b}`, 'ts-blue', actor(b))}${actor(a)}</div>
          <div class="ts-gap">${start} m<span>⟶</span></div>${goal('Ahead', '⚑')}</div>`, `Move the ${b}`),
      frame('Can they catch up?', `The ${a} is faster. How long will it take to close the whole gap?`,
        `<div class="ts-caption">Starting positions</div><div class="ts-launch">
          <div>${actor(a)}</div><div class="ts-gap">${start} m<span>⟶</span></div>${actor(b)}</div>
          <div class="ts-labels"><span>${plus} m/min</span><span>${minus} m/min</span></div>`, 'Compare speeds'),
      frame('Compare one minute', `Both move forward. Slide the ${b}’s ${minus} meters over the ${a}’s distance to see what matches.`,
        `<div class="ts-bars">${speed(a, `<div class="ts-target" data-goal>${plus} m</div>`)}
          ${speed(b, `<div style="width:${fraction}%">${grab(`Match ${minus} meters`, 'ts-blue', common)}</div>`)}</div>` +
        math(tools, plus, '−', minus, '=', '?'), 'Match the distances'),
      frame('Find the extra distance', `Both travel ${minus} meters. The ${a} goes ${rate} meters farther. Move that gain onto the gap.`,
        `<div class="ts-match"><span style="width:${fraction}%">${common} each</span></div>
         <div class="ts-extra-row">${grab(`Take ${rate} meters off the gap`, 'ts-gold', gain)}
         <span aria-hidden="true">→</span><div class="ts-target" data-goal>Gap · ${start} m</div></div>` +
        math(tools, plus, '−', minus, '=', rate), `Close ${rate} meters`),
      frame('How many minutes?', `Each minute closes ${rate} meters. Divide the whole ${start}-meter gap into pieces of that size.`,
        `<div class="ts-caption">After 1 minute</div><div class="ts-track"><div style="width:${100 / minutes}%"></div></div>
         <div class="ts-labels"><span>${gain} closed</span><span>${start - rate} m left</span></div>` +
        math(tools, start, '÷', rate, '=', '?'), 'Count equal steps'),
      frame(`Caught up in ${minutes} minutes`, `The ${a} gains ${rate} meters each minute. In ${minutes} minutes, that closes all ${start} meters.`,
        `<div class="ts-finish">${actor(a)}<span>Both at<br><b>${minutes * plus} m</b></span>${actor(b)}</div>
         ${chunks}<div class="ts-caption">${rate} m gained each minute</div>` + math(tools, start, '÷', rate, '=', minutes))
    ];
  }

  globalThis.teachStories = (q, tools) => q.model.type === 'chase' ? chases(q, tools) : piles(q, tools);
})();
