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
    const pair = `<button type="button" class="wp-unit wp-pair" aria-pressed="false">${x} − ${years}</button>`;
    const add = `<span class="wp-plus">+${years}</span>`;
    // Put the added years at the same end of each bar. The unmatched
    // boxes stay stacked under the bracket at both points in time.
    return `<div class="wp-model wp-ages" data-wp-view="0">
      <div class="wp-heading">${tabs('Compare ages', [years+' years ago','Today'],0)}
        <span>${x} is Steve’s age today.</span>
      </div>
      <div class="wp-bars" style="--wp-count:${multiple}">
        <strong><span aria-hidden="true">👦</span> Steve</strong>${add}${pair}
        <span class="wp-bracket">${gap} years</span>
        <strong><span aria-hidden="true">👩</span> Anita</strong>${add}${pair}${unit.repeat(multiple-1)}
      </div>
      <div class="wp-note" aria-live="polite">
        <span>Tap a purple box to cross out the matching pair.</span>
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
    // The grid shows one row per foot, including a partial last row.
    const [whole,top,bottom]=q.width.split(/[ /]/).map(Number);
    const rows=whole+top/bottom;
    const side = (id, kind, value, repeat='') => `<button type="button" data-edge="${id}" aria-pressed="false" class="wp-side wp-${kind} ${repeat}"><span>${value}</span></button>`;
    return `<div class="wp-model wp-garden" data-wp-view="${stage ? 1 : 0}">
      ${tabs('See the rectangle’s measurements',['Area','Perimeter'],stage ? 1 : 0)}
      <div class="wp-plot">
        ${side('top','long',length)}
        ${side('left','short',width)}
        <div class="wp-lawn" style="--wp-rows:${rows};--wp-cols:${q.area/rows}">${flowers}
          <strong><span>${q.area} ft²</span><span>0 of 4</span></strong>
          ${flowers}
        </div>
        ${side('right','short',width,'wp-repeat')}
        ${side('bottom','long',length,'wp-repeat')}
      </div>
      <div class="wp-note" aria-live="polite">
        <span>Area counts square feet inside.</span>
        <span>Trace around the edge or tap each side.</span>
      </div>
    </div>`;
  }

  function draw(q,stage=0) {
    return q.id==='ages' ? ages(q) : q.id==='garden' ? garden(q,stage) : '';
  }
  const modelFor=root=>root.matches('.wp-model') ? root : root.querySelector('.wp-model');
  function focus(root,q,i,accepted){
    const model=modelFor(root);
    if(!model)return;
    const ages=q.id==='ages';
    const name=(ages ? ['steve','then','anita','pair','gap'] : q.stage ? ['walk','half'] : ['length','inside','width','area'])[i];
    const change=model.dataset.focus!==name;
    model.dataset.focus=name;
    if(change) {
      if(ages && i<3)model.classList.remove('wp-crossed');
      model.querySelector(`[data-wp-tab="${ages ? +(i===0) : +q.stage}"]`).click();
    }
    if(ages && (i===3 && accepted || i===4 && change))model.classList.add('wp-crossed');
    model.refreshPicture();
  }
  function bind(root,q) {
    const model=modelFor(root);
    if(!model)return;
    const note=model.querySelector('.wp-note');
    const around=()=>model.dataset.wpView==='1';
    const nodes=selector=>Array.from(model.querySelectorAll(selector));
    const buttons=model.querySelectorAll('[data-wp-tab]');
    for(const button of buttons)button.onclick=e=>{
      model.dataset.wpView=button.dataset.wpTab;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      model.refreshPicture();
      if(e.isTrusted){
        if(q.id==='ages')PipAudio.say(around()?'gap':'younger');
        else PipAudio.say(around()?'trace':['inside','area'].includes(model.dataset.focus)?'units':'area');
      }
    };
    if(model.classList.contains('wp-ages')){
      const pairs=nodes('.wp-pair');
      pairs.forEach(b=>b.onclick=()=>{
        const crossed=model.classList.toggle('wp-crossed');
        if(crossed)PipAudio.say('same');
        else PipAudio.stop();
        model.refreshPicture();
      });
      model.refreshPicture=()=>{
        const crossed=model.classList.contains('wp-crossed');
        pairs.forEach(b=>{
          b.setAttribute('aria-pressed',String(crossed));
          b.setAttribute('aria-label',crossed?'Restore both matching boxes':'Cross out both matching boxes');
        });
        note.firstElementChild.textContent=crossed?
          `${q.multiple-1} extra boxes = ${q.gap} years. Tap to restore.`:
          ({then:`Go back ${q.years} years. Each box is Steve’s age then.`,anita:'Count the boxes in Anita’s row.'}[model.dataset.focus]||
          'Tap a purple box to cross out the matching pair.');
        note.lastElementChild.textContent=crossed?`Both gain ${q.years}. The gap stays ${q.gap} years. Tap to restore.`:
          `Both gain ${q.years} years. Tap a purple box to compare.`;
      };
    }else{
      const plot=model.querySelector('.wp-plot'), lawn=plot.querySelector('.wp-lawn');
      const sides=nodes('[data-edge]'), traced=new Set();
      model.refreshPicture=()=>{
        const label={length:'The missing side is measured in feet.',width:'The short side gives the width in feet.',inside:'How many square feet cover the inside?',area:'Area counts square feet inside.'};
        note.firstElementChild.textContent=label[model.dataset.focus]||label.area;
        const half=model.dataset.focus==='half';
        note.lastElementChild.textContent=traced.size===4?'2 lengths + 2 widths. Tap a side to start again.':
          half?'Follow a short side and a long side. That’s halfway!':'Trace around the edge or tap each side.';
        lawn.querySelector('strong span:last-child').textContent=traced.size===4?'✓ 4 of 4':traced.size+' of 4';
        for(const b of sides){
          b.disabled=!around();
          b.setAttribute('aria-label',b.dataset.edge+' '+(b.classList.contains('wp-long')?'length':'width')+' '+b.textContent);
          b.setAttribute('aria-pressed',String(traced.has(b.dataset.edge)));
        }
      };
      function trace(side,restart){
        if(restart && traced.size===4)traced.clear();
        if(traced.has(side))return;
        traced.add(side);
        PipAudio.effect(traced.size===4?'sparkle':'snap');
        if(traced.size===4)PipAudio.say('twin');
        model.refreshPicture();
      }
      let finger;
      function touch(e,first=false){
        const r=lawn.getBoundingClientRect();
        const distances=['top','right','bottom','left'].map((name,i)=>[name,Math.abs(r[name]-(i%2?e.clientX:e.clientY))]);
        const [side,d]=distances.sort((a,b)=>a[1]-b[1])[0];
        if(d<25 && e.clientX>=r.left-25 && e.clientX<=r.right+25 && e.clientY>=r.top-25 && e.clientY<=r.bottom+25)trace(side,first);
      }
      plot.onpointerdown=e=>{
        if(!around()||!e.isPrimary||e.button!==0)return;
        finger=e.pointerId;
        plot.setPointerCapture(finger);
        const b=e.target.closest('[data-edge]');
        if(b)trace(b.dataset.edge,true);else touch(e,true);
      };
      plot.onpointermove=e=>{if(e.pointerId===finger)touch(e);};
      plot.onlostpointercapture=()=>{finger=null;};
      for(const b of sides)b.onclick=e=>{if(!e.detail)trace(b.dataset.edge,true);};
    }
    model.refreshPicture();
  }
  globalThis.WordPictures={draw,bind,focus};
})();
