(() => {
  'use strict';

  const racers = new Map([
    ['robot', '🤖'], ['toy car', '🚗'], ['duck', '🦆'], ['goose', '🪿'],
    ['runner', '🏃'], ['walker', '🚶'], ['dog', '🐕'], ['fox', '🦊'],
    ['cyclist', '🚴'], ['skater', '🛼']
  ]);
  const percent = n => `${100 * n}%`;
  const title = (label, note) => `<div class="sd-title"><strong>${label}</strong><span>${note}</span></div>`;

  function pile({ start, target, plus, minus, unit }, minute, limit) {
    const rate = plus - minus;
    const total = start + rate * minute;
    const width = start + rate * limit;
    const goal = percent(target / width);
    const segment = (x, amount, color) =>
      `<rect x="${percent(x / width)}" width="${percent(amount / width)}" y="2" height="28" rx="4" fill="${color}" stroke="#fff" stroke-width="1.5"/>`;
    const gains = Array.from({ length: minute }, (_, i) => segment(start + i * rate, rate, '#38c493'));
    return title(`${total} ${unit}`, total === target ? 'Goal reached!' : `Goal · ${target} ${unit}`) +
      `<div class="sd-pile">
        <div class="sd-key"><span>Start ${start}</span><span>+${rate} per minute</span></div>
        <div class="sd-bar">
          <svg width="100%" height="32" aria-hidden="true">
            <rect y="2" width="100%" height="28" rx="6" fill="#dfebf4"/>
            ${segment(0, start, '#6ab9f9')}${gains.join('')}
            <line x1="${goal}" x2="${goal}" y1="0" y2="32" stroke="#a34b0d" stroke-width="2"/>
          </svg>
          <svg style="left:${goal}" class="sd-flag" viewBox="0 0 20 18" aria-hidden="true">
            <path d="M2 17V2L18 7 2 12" fill="#ffc139" stroke="#a34b0d" stroke-linejoin="round" stroke-width="2"/>
          </svg>
        </div>
        <div class="sd-sum">${plus} in − ${minus} out = ${rate} more each minute</div>
      </div>`;
  }

  function chase({ start, plus, minus, names }, minute, limit) {
    const rate = plus - minus;
    const first = plus * minute;
    const second = start + minus * minute;
    const gap = second - first;
    // Pan both lanes together so even a small gap at high speeds stays visible.
    // Distance labels are always measured from the follower's starting point.
    const pan = Math.max(0, minus - rate / 2);
    const position = m => percent(.12 + .76 * (m - pan * minute) / ((plus - pan) * limit));
    const name = i => names[i] ? names[i][0].toUpperCase() + names[i].slice(1) : ['Faster', 'Slower'][i];
    const runner = (i, distance) => `<div class="sd-runner">
      <span>${name(i)}<b>${distance} m</b></span>
      <div class="sd-track" aria-hidden="true">
        <svg width="100%" height="30">
          <rect y="4" width="100%" height="22" rx="11" fill="${i ? '#c4e9ff' : '#b9f2de'}"/>
          <path d="M0 15H500" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="7 7"/>
        </svg>
        <span class="sd-runner-icon" style="left:${position(distance)}">${racers.get(names[i]) || '🏃'}</span>
      </div>
    </div>`;
    const status = gap > 0 ? `Gap · ${gap} m` : gap === 0 ? 'Caught up!' : `${-gap} m past`;
    return title(status, `${name(0)} gains ${rate} m/min`) +
      `<div class="sd-race">${runner(0, first)}${runner(1, second)}</div>`;
  }

  function scene(model, minute, limit) {
    return (model.type === 'chase' ? chase : pile)(model, minute, limit);
  }

  globalThis.storyDemo = q => {
    if (!q.model) return '';
    const model = { ...q.model };
    if (model.type === 'chase') {
      model.names = (q.story || '').match(/robot|toy car|duck|goose|runner|walker|dog|fox|cyclist|skater/g) || [];
    }
    const limit = q.answer + 2;
    return `<div class="story-demo" data-demo="${encodeURIComponent(JSON.stringify(model))}">
      <div class="sd-scene" aria-live="polite" aria-atomic="true">${scene(model, 0, limit)}</div>
      <div class="sd-controls">
        <b>0 min</b>
        <button type="button" data-minute="-1" aria-label="Go back one minute" disabled>−</button>
        <input type="range" aria-label="Time elapsed" aria-valuetext="0 minutes" min="0" max="${limit}" value="0" step="1" autocomplete="off">
        <button type="button" data-minute="1" aria-label="Go forward one minute">+</button>
      </div>
    </div>`;
  };

  function update(demo, change = 0) {
    const slider = demo.querySelector('input');
    const limit = Number(slider.max);
    const minute = Math.max(0, Math.min(limit, slider.valueAsNumber + change));
    slider.value = minute;
    slider.setAttribute('aria-valuetext', minute === 1 ? '1 minute' : `${minute} minutes`);
    demo.querySelector('.sd-controls b').textContent = `${minute} min`;
    demo.querySelector('[data-minute="-1"]').disabled = minute === 0;
    demo.querySelector('[data-minute="1"]').disabled = minute === limit;
    const model = JSON.parse(decodeURIComponent(demo.dataset.demo));
    demo.querySelector('.sd-scene').innerHTML = scene(model, minute, limit);
  }

  document.addEventListener('input', event => {
    if (event.target.matches?.('.story-demo input[type=range]')) update(event.target.closest('.story-demo'));
  });
  document.addEventListener('click', event => {
    const button = event.target.closest?.('.story-demo button[data-minute]');
    if (button) update(button.closest('.story-demo'), Number(button.dataset.minute));
  });
})();
