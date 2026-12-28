(() => {
  'use strict';
  const motion=()=>!document.body.classList.contains('still') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;

  function draw({plan:m,picked,opened,token,slot}) {
    const tokens=m.tokens;
    const dotHandle='<span class="mat-grip" aria-hidden="true"></span>';
    const tokensHtml=arr=>arr.map(token).join('');
    const dragText=tokensHtml(tokens.slice(m.from,m.end));
    const grab=`<button type="button" class="mat-grab" data-slide data-act="slide" aria-label="${m.cue}">${dotHandle}<span>${dragText}</span></button>`;
    const goal=`<span class="mat-goal" data-land>${tokensHtml(tokens.slice(m.to,m.stop))}</span>`;
    const part=(start,end)=>{
      let result='';
      for(let i=start;i<end;){
        if(i===m.from) {result+=grab;i=m.end;}
        else if(i===m.to) {result+=goal;i=m.stop;}
        else result+=token(tokens[i++]);
      }
      return result;
    };
    const hint=text=>`<div class="mat-cue">${text}</div>`;
    if(!opened) {
      const length=tokens.length;
      const cls=length>=8?'mat-long':length>5?'mat-wide':'';
      const answer = m.kind!=='convert' ? slot : picked===null ?
        `<span class="mat-goal" data-land data-place><span class="frac"><span>?</span><span>${m.den}</span></span></span>` :
        `<span data-land>${slot}</span>`;
      return `<div class="mat-line ${cls}">${part(0,length)}</div>${hint(m.cue)}`+
        `<div class="mat-result">${answer}</div>`;
    }
    const work=m.work.map(token).join('');
    let equation=work+token('=')+slot;
    if(m.kind==='convert'){
      equation=work+token('=')+`<span class="frac"><span>${m.whole} ⋅ ${m.den} + ${m.num}</span><span>${m.den}</span></span>`+token('=')+slot;
    } else if(m.kind==='flip') {
      // The new factor is the reciprocal of the divisor, not its equal.
      equation=token('÷')+work+'<span class="mat-turn">→</span>'+token('⋅')+slot;
    }
    return `<div class="mat-line mat-work ${m.kind==='convert'?'mat-wide':''}">${equation}</div>${hint(m.why)}`;
  }

  // Flying copies are decorative. Input and state changes never wait on timeouts.
  function land(board,origin) {
    if(!motion()) return;
    const targets=board.querySelectorAll('.mat-work,.slot.filled');
    targets.forEach(el=>{
      const r=el.getBoundingClientRect();
      const path=el.classList.contains('mat-work') ? {transform:'translateY(-14px) scale(.94)',opacity:.25} :
        {transform:`translate(${origin.x-r.left-r.width/2}px,${origin.y-r.top-r.height/2}px) scale(.82)`,opacity:.45};
      el.animate?.([path,{transform:'translate(0,0) scale(1)',opacity:1}],{duration:375,easing:'cubic-bezier(.18,.81,.28,1)'});
    });
  }
  function bind(board,{deliver,miss}) {
    let drag=null;
    const targets=()=>Array.from(board.querySelectorAll(drag.slide?'[data-land]':'[data-place]'));
    const match=(x,y)=>{
      const padding=drag.slide?25:21;
      return targets().find(el=>{
        const b=el.getBoundingClientRect();
        return x>=b.left-padding && x<=b.right+padding && y>=b.top-padding && y<=b.bottom+padding;
      });
    };
    function clear() {
      if(!drag) return;
      const {tile,ghost}=drag;
      board.querySelectorAll('.mat-ready').forEach(el=>el.classList.remove('mat-ready'));
      tile.classList.remove('lifting');
      ghost?.remove();
      drag=null;
    }
    function cancel() {
      if(!drag) return;
      const {tile}=drag;
      clear();
      // Discard a pending click when iPadOS cancels a gesture or the app rotates.
      if(tile.isConnected) tile.replaceWith(tile.cloneNode(true));
    }
    board.addEventListener('pointerdown',e=>{
      const tile=e.target.closest('[data-tile],[data-slide]');
      if(!tile || drag || !e.isPrimary || e.button!==0) return;
      drag={id:e.pointerId,tile,slide:tile.hasAttribute('data-slide'),x:e.clientX,y:e.clientY};
      tile.setPointerCapture(e.pointerId);
    });
    board.addEventListener('pointermove',e=>{
      if(!drag || drag.id!==e.pointerId) return;
      const {tile}=drag;
      if(!tile.isConnected) return clear();
      if(!drag.ghost && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7) return;
      if(!drag.ghost){
        const b=tile.getBoundingClientRect();
        const ghost=tile.cloneNode(true);
        ghost.classList.add('mat-ghost');
        ghost.setAttribute('aria-hidden','true');
        ghost.inert=true;
        ghost.removeAttribute('data-act');
        ghost.removeAttribute('data-slide');
        ghost.removeAttribute('data-tile');
        ghost.style.width=b.width+'px';
        ghost.style.height=b.height+'px';
        ghost.style.fontSize=getComputedStyle(tile).fontSize;
        document.body.append(ghost);
        drag.ghost=ghost;
        tile.classList.add('lifting');
      }
      // Lift the number above the fingertip but measure the drop at the finger.
      const lift=e.pointerType==='touch'?25:6;
      drag.ghost.style.transform=`translate(${e.clientX}px,${e.clientY-lift}px) translate(-50%,-50%) rotate(-4deg)`;
      const hit=match(e.clientX,e.clientY);
      targets().forEach(el=>el.classList.toggle('mat-ready',!!hit && (!drag.slide || el===hit)));
    });
    function release(e) {
      if(!drag || drag.id!==e.pointerId) return;
      if(e.type!=='pointerup') return cancel();
      const {tile,ghost,slide}=drag;
      if(!ghost || !tile.isConnected) return clear();
      const ok=!!match(e.clientX,e.clientY);
      clear();
      // Replacing the source suppresses a second action from the compatibility click.
      tile.replaceWith(tile.cloneNode(true));
      if(ok) deliver(slide?null:Number(tile.dataset.value),{x:e.clientX,y:e.clientY});
      else miss(slide);
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture']) board.addEventListener(event,release);
    board.addEventListener('contextmenu',e=>{if(e.target.closest('[data-tile],[data-slide]')) e.preventDefault();});
    window.addEventListener('blur',cancel);
    window.addEventListener('orientationchange',cancel);
    document.addEventListener('visibilitychange',()=>{if(document.hidden) cancel();});
    document.addEventListener('pointerdown',e=>{
      if(drag && e.pointerId!==drag.id) cancel();
    },true);
    return clear;
  }
  globalThis.GroveMat={draw,land,bind};
})();
