// Visual models for the two word problems that compare sizes.
(() => {
  'use strict';
  const x = '<i class="variable">x</i>';
  const measure = value => {
    if (value === 'x') return x;
    const parts = String(value).match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
    return parts ? `<span class="mixed" role="math" aria-label="${parts[1] ? parts[1] + ' and ' : ''}${parts[2]} over ${parts[3]}">${parts[1] || ''}<span class="frac"><span>${parts[2]}</span><span>${parts[3]}</span></span></span>` : value;
  };
  const tabs = (label, options, selected) =>
    `<div role="group" class="wp-tabs" aria-label="${label}">${options.map((name,i) =>
      `<button type="button" data-wp-tab="${i}" aria-pressed="${i===selected}">${name}</button>`
    ).join('')}</div>`;

  function ages({years,multiple,gap}) {
    const unit = `<span class="wp-unit">${x} − ${years}</span>`;
    const add = `<span class="wp-plus">+${years}</span>`;
    // Put the added years at the same end of each bar. The unmatched
    // boxes stay stacked under the bracket at both points in time.
    return `<div class="wp-model wp-ages" data-wp-view="0">
      <div class="wp-heading">${tabs('Compare ages', [years+' years ago','Today'],0)}
        <span>${x} is Steve’s age today.</span>
      </div>
      <div class="wp-bars" style="--wp-count:${multiple}">
        <strong><span aria-hidden="true">👦</span> Steve</strong>${add}${unit}
        <span class="wp-bracket">${gap} years</span>
        <strong><span aria-hidden="true">👩</span> Anita</strong>${add}${unit.repeat(multiple)}
      </div>
      <div class="wp-note" aria-live="polite">
        <span>${multiple===2?'The extra box shows':'The '+(multiple-1)+' extra boxes show'} the ${gap}-year gap.</span>
        <span>Both gain ${years} years. The gap stays ${gap} years.</span>
      </div>
    </div>`;
  }

  const flowers = `<svg aria-hidden="true" width="33" height="54" viewBox="0 0 33 54">
    <path d="M8 43q0-17 7-25m-5 17q-10 0-8-10 9 0 8 10m-1 4q1-11 10-8 0 9-10 8" fill="#39a66e" stroke="#39a66e" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18 44q12-1 11-14-10 3-11 14" fill="#7ac659"/>
    <path d="M15 10C12 2 2 8 9 14 1 18 10 26 14 19 16 28 27 22 21 16 30 15 25 4 19 10 21 2 11 2 15 10Z" fill="#fff" stroke="#fff" stroke-width="2"/>
    <circle cx="15.8" cy="14" r="4.5" fill="#ffb635"/>
  </svg>`;
  function garden(q,stage) {
    const length = measure(stage && q.length ? q.length : 'x') + ' ft';
    const width = measure(q.width)+' ft';
    return `<div class="wp-model wp-garden" data-wp-view="${stage ? 1 : 0}">
      ${tabs('See the rectangle’s measurements',['Area','Perimeter'],stage ? 1 : 0)}
      <div class="wp-plot">
        <span class="wp-side wp-long">${length}</span>
        <span class="wp-side wp-short">${width}</span>
        <div class="wp-lawn">${flowers}
          <strong><span>${q.area} ft²</span><span>All 4 sides</span></strong>
          ${flowers}
        </div>
        <span class="wp-side wp-short wp-repeat">${width}</span>
        <span class="wp-side wp-long wp-repeat">${length}</span>
      </div>
      <div class="wp-note" aria-live="polite">
        <span>Area counts square feet inside.</span>
        <span>Perimeter measures feet around the edge.</span>
      </div>
    </div>`;
  }

  function draw(q,stage=0) {
    return q.id==='ages' ? ages(q) : q.id==='garden' ? garden(q,stage) : '';
  }
  function bind(root) {
    const model=root.matches('.wp-model') ? root : root.querySelector('.wp-model');
    if(!model)return;
    const buttons=model.querySelectorAll('[data-wp-tab]');
    for(const button of buttons)button.onclick=()=>{
      model.dataset.wpView=button.dataset.wpTab;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    };
  }
  globalThis.WordPictures={draw,bind};
})();
