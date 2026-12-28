// Distances are measured from the same start. Both racers advance by the
// same amount of time, even when a child pulls just one of them.
(() => {
  'use strict';

  function model(q) {
    const chase=q.id==='dog', gain=q.fast-q.slow;
    const goal=q.gap/gain;
    const end=goal+Math.max(1,Math.round(goal/6));
    return {
      chase,gain,goal,end,scale:q.fast*end,headStart:chase?q.gap:0,
      unit:chase?'yd':'mi',period:chase?'second':'hour',speed:chase?'yd/s':'mph',
      names:chase?['Dog','Julian']:['Fast lion','Slow lion'],
      faces:chase?['🐕','🏃']:['🦁','🦁']
    };
  }

  const clock=(m,t)=>t+' '+m.period+(t===1?'':'s');
  function reading(q,m,t) {
    const a=q.fast*t, b=m.headStart+q.slow*t;
    const gap=Math.abs(a-b);
    const result=t===m.goal ? (m.chase?'Caught up!':gap+' '+m.unit+' apart ✓') :
      m.chase && a>b ? 'Dog leads by '+gap+' yd' : gap+' '+m.unit+' apart';
    const pct=n=>100*n/m.scale+'%';
    return {a,b,result,css:{'--wr-first':pct(a),'--wr-second':pct(b),
      '--wr-left':pct(Math.min(a,b)),'--wr-gap':pct(gap),'--wr-time':100*t/m.end+'%'}};
  }

  // Compare distances travelled, rather than positions on the course.
  // The common part lines up, even when Julian starts far ahead of the dog.
  function compare(q,m) {
    const row=i=>`<div class="wr-strip">
      <strong><span aria-hidden="true">${m.faces[i]}</span> ${m.names[i]}</strong>
      <div class="wr-bars">
        <span>${q.slow}</span>${i?'':'<b>+'+m.gain+'</b>'}
      </div>
      <strong>${i?q.slow:q.fast} ${m.unit}</strong>
    </div>`;
    return `<div class="wr-compare" style="--wr-common:${100*q.slow/q.fast}%">
      <div>Distance run in 1 ${m.period}</div>
      ${row(0)}${row(1)}
      <div class="wr-change"><span>${q.fast} − ${q.slow} = <b>${m.gain} ${m.unit}</b></span>
        <span>Gap ${m.chase?'shrinks':'grows'} <b>${m.headStart} → ${m.chase?q.gap-m.gain:m.gain} ${m.unit}</b></span>
      </div>
    </div>`;
  }

  function draw(q,time=0) {
    const m=model(q),t=Math.max(0,Math.min(m.end,Math.round(time))),r=reading(q,m,t);
    const lane=(i,v)=>`<div class="wr-lane">
      <div class="wr-speed"><strong>${m.names[i]}</strong><span>${i?q.slow:q.fast} ${m.speed}</span></div>
      <div class="wr-road">
        <div class="wr-scale">
          <div class="wr-fill"></div>
          ${i&&m.chase?`<div class="wr-offset" style="width:${100*m.headStart/m.scale}%"></div>`:''}
          <button type="button" class="wr-runner" data-wr-runner="${i}" aria-label="Move ${m.names[i]} one ${m.period} forward">
            <span aria-hidden="true">${m.faces[i]}</span>
          </button>
          ${i?'':'<span class="wr-gap" aria-hidden="true"></span>'}
        </div>
      </div>
      <div class="wr-pos">${v} ${m.unit}</div>
    </div>`;
    return `<div class="wr-race" data-wr-goal="${t===m.goal}" style="${Object.entries(r.css).map(([k,v])=>k+':'+v).join(';')}">
      <div class="wr-header">
        <div class="wr-views" role="group" aria-label="Race picture">
          <button type="button" data-wr-view="all" aria-pressed="true">Whole race</button>
          <button type="button" data-wr-view="one" aria-pressed="false">Run 1 ${m.period}</button>
        </div>
        <strong class="wr-result" role="status">${r.result}</strong>
      </div>
      ${compare(q,m)}
      <div class="wr-track">
        <div class="wr-start">${m.chase?'<i class="wr-offset"></i> Julian’s '+q.gap+' yd head start':'Same start · Goal is '+q.gap+' mi apart'} · Drag a runner →</div>
        ${lane(0,r.a)}${lane(1,r.b)}
      </div>
      <div class="wr-clock">
        <strong>${clock(m,t)}</strong>
        <button type="button" data-wr-step="-1" aria-label="Back one ${m.period}" ${t===0?'disabled':''}>−</button>
        <input type="range" min="0" max="${m.end}" value="${t}" step="1" aria-label="Time since the start" aria-valuetext="${clock(m,t)}" autocomplete="off">
        <button type="button" data-wr-step="1" aria-label="Forward one ${m.period}" ${t===m.end?'disabled':''}>+</button>
      </div>
    </div>`;
  }

  const views=new WeakMap();
  function bind(root,q) {
    const el=root.matches?.('.wr-race')?root:root.querySelector('.wr-race');
    if(!el||el.dataset.wrBound)return;
    el.dataset.wrBound='1';
    const m=model(q), slider=el.querySelector('input');
    const [back,next]=el.querySelectorAll('[data-wr-step]');
    const [a,b]=el.querySelectorAll('.wr-pos');
    const readout=el.querySelector('.wr-clock strong'),result=el.querySelector('.wr-result');
    function set(value){
      const t=Math.max(0,Math.min(m.end,Math.round(value)));
      const r=reading(q,m,t);
      for(const [k,v] of Object.entries(r.css))el.style.setProperty(k,v);
      el.dataset.wrGoal=String(t===m.goal);
      a.textContent=r.a+' '+m.unit;
      b.textContent=r.b+' '+m.unit;
      result.textContent=r.result;
      readout.textContent=clock(m,t);
      slider.value=t;
      slider.setAttribute('aria-valuetext',clock(m,t));
      back.disabled=t===0;
      next.disabled=t===m.end;
    }
    slider.addEventListener('input',()=>set(slider.valueAsNumber));
    back.addEventListener('click',()=>set(slider.valueAsNumber-1));
    next.addEventListener('click',()=>set(slider.valueAsNumber+1));

    const [all,one]=el.querySelectorAll('[data-wr-view]');
    function show(compare) {
      all.setAttribute('aria-pressed',String(!compare));
      one.setAttribute('aria-pressed',String(compare));
      el.classList.toggle('wr-one',compare);
      if(compare) {
        set(1);
        if(!document.body.classList.contains('still')&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
          for(const bars of el.querySelectorAll('.wr-bars')){
            bars.animate?.([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:850,easing:'ease-out'});
          }
        }
      }
    }
    one.addEventListener('click',()=>{show(true);PipAudio.say('strips');});
    all.addEventListener('click',()=>{show(false);PipAudio.stop();});
    views.set(el,show);

    // Preserve the initial offset of the finger within the runner badge.
    for(const btn of el.querySelectorAll('[data-wr-runner]')){
      let hand,moved=false;
      const speed=btn.dataset.wrRunner==='1'?q.slow:q.fast;
      btn.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.button!==0||hand)return;
        hand={id:e.pointerId,x:e.clientX,t:slider.valueAsNumber,width:btn.parentElement.getBoundingClientRect().width};
        moved=false;
        btn.setPointerCapture(e.pointerId);
      });
      btn.addEventListener('pointermove',e=>{
        if(e.pointerId!==hand?.id)return;
        const diff=e.clientX-hand.x;
        if(!moved&&Math.abs(diff)<5)return;
        moved=true;
        set(hand.t+diff*m.scale/(hand.width*speed));
      });
      function release(e){
        if(e.pointerId!==hand?.id)return;
        hand=null;
      }
      for(const event of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(event,release);
      btn.addEventListener('click',e=>{
        if(!moved||!e.detail)set(slider.valueAsNumber+1);
        moved=false;
      });
    }
  }

  // Change perspective with the question. Let the learner keep their chosen
  // picture on a retry, when asking for a hint or when checking a tile.
  function focus(root,q,i){
    const el=root.querySelector('.wr-race');
    if(!el || el.dataset.wrClue===String(i))return;
    el.dataset.wrClue=String(i);
    views.get(el)?.(i===1);
  }
  globalThis.WordRace={draw,bind,focus};
})();
