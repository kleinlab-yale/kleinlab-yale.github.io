// Connect the words, the drawing and a real equation. The algebra board takes
// over once the student has built the model. Rectangle arithmetic uses exact
// fraction frames and the same tap or drag interaction as the clue builder.
(() => {
  'use strict';
  const {topics,lesson,variants}=WordLessons;
  let leave=()=>{};
  const reduced=()=>document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const key=(id,v)=>id+'-'+v;
  const center=el=>{const b=el.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2];};
  const place=(action,text,cls='link')=>`<button class="${cls}" data-word="${action}">${text}</button>`;
  function mount(board,{id,records,icon,token,fraction,pop,save,notify,win}){
    const $=selector=>board.querySelector(selector);
    const arrow=icon('arrow',18);
    let q,s,drag,busy=false,ghost,miss=false,hint=false,extra=false,suppress=false;
    let stopConversion,stopEntry;
    const math=value=>String(value)
      .replace(/(?:\d+ )?\d+\/\d+/g,fraction)
      .replace(/(^|[^a-z])x(?![a-z])/gi,(_,pre)=>pre+token('x'));
    const picture=()=>q.fast?WordRace:WordPictures;
    const title=()=>s.variant?variants[s.variant]:'#'+q.number;
    const back=()=>place('menu',icon('back',18)+' Stories','wl-back');
    const miniNav=()=>`<div class="wl-title">${back()}<strong>${q.title}</strong><span>${title()}</span></div>`;
    const receipt=()=>`<div class="wl-credit">${icon('check',17)} Solved · 10 XP</div>`;
    function up(){
      window.scrollTo(0,0);
      board.focus({preventScroll:true});
    }
    function clear(){
      if(drag)drag.el.classList.remove('wl-lift');
      drag=null; busy=false;
      ghost?.remove();ghost=null;
      $('.wl-near')?.classList.remove('wl-near');
    }
    function closeFractionTools(){
      stopConversion?.();stopEntry?.();
      stopConversion=stopEntry=null;
    }
    function reset(){
      clear();closeFractionTools();MoveBoard.leave();
      extra=hint=miss=false;
    }
    function menu(){
      reset();q=s=null;PipAudio.stop();PipCoach.cue('unknown');
      board.innerHTML=`<div class="wl-intro"><h1>Words to equations</h1>
        <p>Pick a story. Explore the picture, build the equation, then solve it.</p></div>
        <div class="wl-grid">${topics.map(t=>{
          const record=v=>records[key(t.id,v)];
          const played=record(0);
          const label=played?.won?'Play again':played?'Continue':'Start';
          return `<section class="wl-card wl-${t.id}">
            <button class="wl-open" data-open="${t.id}" data-variant="0">
              <span class="wl-art">${t.art}</span>
              <span class="wl-topic"><small>${played?.won?'✓ ':''}#${t.number} · Photo problem</small>
                <strong>${t.title}</strong><span>${t.idea}</span></span>
              <span class="wl-go">${label} ${arrow}</span>
            </button>
            <div class="wl-variants">${[1,2].map(v=>`<button data-open="${t.id}" data-variant="${v}">${record(v)?.won?icon('check',18):''}${variants[v]}${icon('right',15)}</button>`).join('')}</div>
            </section>`;
        }).join('')}</div>
        <button class="link wl-library" data-act="homework">${icon('book',19)} All homework examples ${icon('right',15)}</button>`;
      up();
    }
    function open(topic,v=0){
      reset();
      const k=key(topic,v);
      if(!records[k] || records[k].won)records[k]={id:topic,variant:v,stage:0,i:0,frame:0};
      s=records[k];
      q=lesson(topic,v,s.stage);
      if(s.solve)solve();else build();
      save();up();
    }
    function markWin(){
      if(s.won)return;
      s.won=true;
      win(q.id,!s.missed);
    }
    function story(phrase){
      const [left,right]=q.story.split(phrase);
      return math(left)+'<mark>'+math(phrase)+'</mark>'+math(right);
    }
    function build(){
      reset();
      s.solve=false;
      const viz=picture();
      board.innerHTML=`<div class="wl-head">${miniNav()}
        <span class="wl-progress"></span></div>
        <div class="wl-read"><div class="wl-story"></div>
          <div class="wl-picture">${viz.draw(q,q.stage||0)}</div></div>
        <div class="wl-build"></div>`;
      viz.bind($('.wl-picture'),q);
      renderClue();up();
    }
    function renderClue(){
      const {i,accepted}=s, c=q.clues[i],last=i===q.clues.length-1;
      PipCoach.cue(PipCoach.clue(q,i,accepted),!miss&&!accepted);
      const [before,after]=c.line.split('@');
      $('.wl-progress').innerHTML=(q.stage?'Perimeter':q.id==='garden'?'Length':'Clue')+' '+(i+1)+' of '+q.clues.length;
      $('.wl-story').innerHTML=`<div class="wl-kicker">${icon('book',19)} Read the clue</div>
        <p>${story(c.phrase)}</p>${i && !q.stage?`<div class="wl-x">${token('x')} = ${q.meaning}</div>`:''}`;
      if(q.id==='ages'){
        const revealed=i>1 || (i===1 && accepted);
        $('.wp-heading>span').innerHTML=i||accepted?token('x')+' is Steve’s age today.':'Compare the two ages.';
        board.querySelectorAll('.wp-unit').forEach(box=>{
          box.innerHTML=revealed?math('x − '+q.years):'?';
        });
      }
      picture().focus?.($('.wl-picture'),q,i,!!accepted);
      const options=c.others.slice();
      if(s.slot==null)s.slot=Math.floor(Math.random()*3);
      options.splice(s.slot,0,c.answer);
      const msg=accepted?c.why:miss?'Try again. '+c.hint:hint?c.hint:'Tap a piece or drag it to the outline.';
      const answer=accepted?math(c.answer):'?';
      const forward=last?'Solve it':'Next clue';
      $('.wl-build').innerHTML=`<section class="wl-clue ${accepted?'wl-fit':''}">
        <h1>${c.ask}</h1>
        <div class="wl-line ${c.words?'wl-text':''}">${math(before)}
          <span class="wl-slot" data-target role="group" aria-label="${accepted?c.answer:'Missing piece'}"><span>${answer}</span></span>${math(after)}</div>
        ${!accepted?`<div class="wl-bank ${c.words?'wl-text':''}">${options.map((v,j)=>
          `<button data-drag="${j}" aria-label="${v}"><span>${math(v)}</span></button>`).join('')}</div>`:''}
        <div class="wl-help" role="status">${icon(accepted?'check':miss||hint?'hint':'tap',22)}<span>${math(msg)}</span></div>
      </section>
      <div class="wl-controls">
        ${i||s.stage||accepted?place('back',icon('back',18)+' Back'):place('menu',icon('map',18)+' All stories')}
        ${accepted?place('advance',forward+' '+arrow,'primary'):
          place('hint',icon('hint',18)+' Hint','subtle')+place('show',icon('play',16)+' Show me','teach-btn')}
      </div>`;
      save();
    }
    function check(index,help){
      if(s.accepted)return;
      if(index!==s.slot){
        miss=s.missed=true;
        PipCoach.mistake();
        renderClue();
        notify(q.clues[s.i].hint);
        return;
      }
      if(help)s.missed=true;
      s.accepted=true;
      if(help){pop();PipAudio.say(PipCoach.clue(q,s.i,true));}
      else if(q.id==='garden'&&!s.stage&&s.i===1){pop(true);PipAudio.say('units');}
      else if(q.fast && s.i===1){pop(true);PipAudio.say('speed');}
      else PipCoach.praise(!miss);
      renderClue();
      notify(q.clues[s.i].why);
    }
    // Read each piece of the original equation in story units, even after
    // it has moved. Its label brings back the matching words and picture.
    function breakdown(alternate=''){
      const cell=(expression,name,index,color)=>`<button data-clue="${index}" class="wl-color-${color}" aria-pressed="false">
        <b>${math(expression)}</b><span>${name}</span></button>`;
      let line;
      if(q.fast){
        const dog=q.id==='dog';
        const gap=cell(q.gap,dog?'Head start in yards':'Goal in miles',3,3);
        line=s.alt ?
          cell(q.fast+'x',dog?'Dog’s yards':'Fast lion’s miles',1,1)+' = '+
          cell(q.slow+'x',dog?'Julian’s yards':'Slow lion’s miles',2,2)+' + '+gap :
          cell('('+q.fast+' − '+q.slow+')',dog?'Yards gained each second':'Miles gained each hour',1,1)+' ⋅ '+
          cell('x',dog?'Seconds':'Hours',0,2)+' = '+gap;
      } else if(q.id==='ages'){
        line=cell(q.multiple-1,'Extra boxes',3,1)+' ⋅ '+
          cell('(x − '+q.years+')','Steve’s age then',1,2)+' = '+cell(q.gap,'Years apart',4,3);
      } else {
        line=q.stage ? cell(2,'Two pairs',0,1)+' ⋅ '+cell('('+q.width+' + '+q.length+')','Width + length',1,2)+' = '+cell('P','Feet around',0,3):
          cell(q.width,'Width in feet',2,1)+' ⋅ '+cell('x','Length in feet',0,2)+' = '+cell(q.area,'Square feet',3,3);
      }
      return `<div class="wl-part-head"><div class="wl-parts" role="group" aria-label="Tap part of the equation to see its clue">${line}</div>${alternate}</div>
        <div class="wl-connect" hidden></div>`;
    }
    function connect(el){
      const target=$('.wl-connect');
      const open=el.getAttribute('aria-pressed')!=='true';
      board.querySelectorAll('[data-clue]').forEach(b=>b.setAttribute('aria-pressed',String(open&&b===el)));
      target.hidden=!open;
      if(!open){target.replaceChildren();PipAudio.stop();return;}
      const i=Number(el.dataset.clue),clue=q.clues[i],viz=picture();
      const detail=q.fast&&s.alt?q.altMeaning:clue.why;
      const phrase=q.fast && s.alt && i<3 ?
        (i===1?q.fast:q.slow)+' '+(q.id==='dog'?'yards per second':'mph'):clue.phrase;
      target.innerHTML=`<div class="wl-read"><div class="wl-story">
        <p>${story(phrase)}</p><div class="wl-key">${math(detail)}</div></div>
        <div class="wl-picture">${viz.draw(q,q.stage||0)}</div></div>`;
      const box=target.querySelector('.wl-picture');
      viz.bind(box,q);
      viz.focus(box,q,i,true);
      PipAudio.say(q.fast&&s.alt&&i<3?'time':PipCoach.clue(q,i,true));
      pop();
    }
    function review(){
      reset();
      PipCoach.cue(q.fast?'speed':q.id==='ages'?'gap':'perimeter',true);
      const clues=q.stage?[...lesson(q.id,q.variant).clues,...q.clues]:q.clues;
      const gap=q.id==='ages'?`<div class="wl-match">
        <strong>Anita then − Steve then = age gap</strong>
        <span>${math(q.multiple+'(x − '+q.years+') − (x − '+q.years+') = '+q.gap)}</span>
        <p>Take away one matching box. That leaves ${q.multiple-1} boxes.</p></div>`:'';
      board.innerHTML=`<div class="wl-head">${miniNav()}${place('solve','Back to equation '+arrow,'subtle')}</div>
        <h1>How the words became math</h1>
        <div class="wl-equation-map">${breakdown()}</div>
        <div class="wl-notes">${clues.map((c,i)=>
          (i===clues.length-1?gap:'')+
          `<div class="wl-match"><strong>${math(c.phrase)}</strong>
          <span>${math(c.line.replace('@',c.answer))}</span>
          <p>${math(c.why)}</p></div>`).join('')}
          ${q.fast?`<div class="wl-match"><strong>Compare both distances</strong>
          <span>${math(MoveMath.equation(q.alternative))}</span>
          <p>${q.altMeaning} Multiply each speed by the time to find each distance.</p></div>`:''}</div>
        <div class="wl-controls">${place('build',icon('restart',18)+' Rebuild the equation')}
        ${place('solve','Keep solving '+arrow,'primary')}</div>`;
      up();
    }
    function solve(){
      reset();s.solve=true;PipAudio.stop();
      save();
      if(q.id==='garden')return drawFraction();
      const session=s.alt?(s.other??={}):(s.main??={});
      const puzzle={...q,seed:s.alt?q.alternative:q.seed};
      const alternate=q.alternative?place('alternate',icon('restart',17)+(s.alt?'Use the gap':'Use both distances'),'wl-alternate'):'';
      MoveBoard.mount(board,{q:puzzle,id:'word',session,icon,token,nav:miniNav(),pop,save,notify,
        context:`<div class="wl-equation-map">${breakdown(alternate)}<div class="wl-reading">${token('x')} = ${q.meaning}. Tap a colored piece to see the picture.</div></div>`,
        lessonButton:place('review',icon('book',18)+' My clues'),
        nextButton:place('finish','Check the story '+arrow,'primary'),
        onWin(){session.solved=true;markWin();}
      });
      if(!session.solved && session.work?.length===1)PipAudio.say('storyWords');
    }
    function enterMeasurement(){
      const feedback=$('.wl-help');
      stopEntry=MixedDrag.entry(value=>{
        stopEntry=null;
        if(!feedback.isConnected)return;
        if(MixedDrag.equal(value,s.stage?q.perimeter:q.length))return step();
        s.missed=true;
        const msg='Check the whole feet and the extra pieces. Try again.';
        feedback.innerHTML=icon('hint',22)+'<span>'+msg+'</span>';
        PipCoach.mistake();notify(msg);save();
      });
    }
    function drawFraction(){
      closeFractionTools();
      const frames=WordRectangle.steps(q,s.stage),current=frames[s.frame];
      const f=s.distributed?{...current,...current.second}:current;
      const end=!f.convert&&f.from===undefined;
      const canEnter=s.frame===frames.length-2;
      PipCoach.cue(f.partial?'distribute':PipCoach.rectangle(s.stage,s.frame,frames),!(end&&s.stage));
      if(end&&s.stage)markWin();
      const prior=frames[s.frame-1];
      const left=place('undo',icon('back',18)+(s.frame||s.distributed?' Undo':' My clues'))+
        (s.frame||s.distributed?place('review',icon('book',17)+' My clues'):'');
      const intro=f.convert?
        `<div class="wl-kicker">${f.cue}</div><p class="wl-conversion-line">${math(f.line.join(' '))}</p><p>${f.why}</p>`:
        `<div class="wl-kicker">${s.stage?'Perimeter':'Area'}</div>
          <p>${math(q.story)}</p><div class="wl-x">${s.stage?'P':token('x')} = ${q.meaning} in feet</div>`;
      const head=`<div class="wl-head">${miniNav()}
        <span class="wl-progress">${s.stage?'Perimeter':'Length'} · ${s.frame+1} of ${frames.length}</span></div>
        <div class="wl-read wl-fraction-model">
          <div class="wl-story">${intro}</div>
          <div class="wl-picture">${WordPictures.draw(q,s.stage||Number(end))}</div>
        </div>`;
      if(f.convert){
        board.innerHTML=head+`<section class="wl-conversion"></section><div class="wl-controls">${left}</div>`;
        WordPictures.bind($('.wl-picture'),q);
        const root=$('.wl-conversion');
        stopConversion=MixedDrag.mount(root,f.convert,()=>{
          stopConversion=null;
          if(root.isConnected)step();
        });
        save();
        return;
      }
      board.innerHTML=head+`
        <section class="wl-clue wl-calc ${end?'wl-fit':''}">
          ${prior?`<div class="wl-prior">Before &nbsp; ${math(prior.line.join(' '))}</div>`:''}
          <h1>${math(f.cue)}</h1>
          <div class="wl-sum" role="group" aria-label="${f.line.join(' ')}">${f.line.map((v,j)=>{
            if(j===f.from)return `<button data-drag="piece" aria-label="Move ${v}">${math(v)}</button>`;
            if(j===f.to)return `<button data-target aria-label="Move onto ${v}">${math(v)}</button>`;
            return `<span>${math(v)}</span>`;
          }).join('')}</div>
          ${f.partial?`<div class="wl-partial" role="status">${f.partial.map(value=>
            value==='?'?'<span class="wl-empty">?</span>':math(value)).join(' ')}</div>`:
            `<div class="wl-help" role="status">${icon(end?'check':'tap',22)}<span>${math(f.why)}</span></div>`}
          ${extra&&f.detail?`<div class="wl-detail">${math(f.detail)}</div>`:''}
        </section>
        <div class="wl-controls">
          ${left}
          ${canEnter?place('enter','Enter '+(s.stage?'perimeter':'length'),'primary'):''}
          ${end?place(s.stage?'finish':'perimeter',(s.stage?'Check the story':'Find perimeter')+' '+arrow,'primary'):
            place('detail',icon('hint',18)+(extra?' Hide steps':' Why?'),'subtle')+place('show',icon('play',17)+' Show me','teach-btn')}
        </div>`;
      WordPictures.bind($('.wl-picture'),q);
      const line=$('.wl-sum');
      const width=line.scrollWidth;
      if(width>line.clientWidth)line.style.fontSize=Math.max(16,parseFloat(getComputedStyle(line).fontSize)*(line.clientWidth-10)/width)+'px';
      if(extra)$('.wl-controls').scrollIntoView({block:'nearest'});
      save();
    }
    function finish(){
      PipCoach.cue('check',true);
      reset();
      const viz=picture();
      const result=q.id==='garden'?'P = '+q.perimeter:'x = '+q.answer;
      const checkText=q.id==='garden'?
        `The width and length cover ${q.area} square feet. Two widths and two lengths make ${q.perimeter} feet around the outside.`:q.explanation;
      board.innerHTML=`<div class="wl-head">${miniNav()}${receipt()}</div>
        <div class="wl-check">
          <h1>${icon('star',32)} ${math(result)} ${q.unit}</h1>
          <p>${math(checkText)}</p>
          <div class="wl-picture">${viz.draw(q,q.fast?q.answer:1)}</div>
          <div class="wl-concept">${math(q.id==='garden'?q.width+' ⋅ '+q.length+' = '+q.area+' &nbsp; · &nbsp; 2('+q.width+' + '+q.length+') = '+q.perimeter:
            q.fast?`(${q.fast} − ${q.slow}) ⋅ ${q.answer} = ${q.gap}`:
            `${q.multiple-1}(${q.answer} − ${q.years}) = ${q.gap}`)}</div>
        </div>
        <div class="wl-controls">${place('solve',icon('back',18)+' Equation')}
        ${place('menu','All stories','subtle')}
        ${place('another',(s.variant?'Photo problem':'New numbers')+' '+arrow,'primary')}</div>`;
      viz.bind($('.wl-picture'),q);
      if(q.id==='ages'){
        $('[data-wp-tab="1"]').click();
        $('.wp-heading>span').textContent='Each box is '+(q.answer-q.years)+' years.';
        board.querySelectorAll('.wp-unit').forEach(box=>box.textContent=q.answer-q.years);
      }
      up();
    }
    function step(){
      if(!s.solve)return check(s.slot,true);
      const frame=WordRectangle.steps(q,s.stage)[s.frame];
      // Keep the original equation intact until the factor has reached both
      // terms. Only the second drop completes the expansion.
      if(frame.second&&!s.distributed)s.distributed=true;
      else {s.distributed=false;s.frame++;}
      extra=false;pop();drawFraction();
    }
    function move(el,help=false){
      if(!el||busy)return;
      const dest=$('[data-target]');
      const land=()=>{
        clear();
        if(s.solve)step();else check(Number(el.dataset.drag),help);
      };
      if(reduced())return land();
      const a=center(el),z=center(dest);
      const copy=lift(el);
      busy=true;
      const pos=([x,y])=>'translate('+x+'px,'+y+'px) translate(-50%,-50%)';
      const anim=copy.animate([{transform:pos(a)},{transform:pos(z)}],{duration:490,easing:'ease-in-out',fill:'forwards'});
      anim.onfinish=()=>{if(copy===ghost)land();};
    }
    function lift(el){
      const copy=document.createElement('div');
      copy.className='wl-ghost';
      copy.innerHTML=el.innerHTML;
      copy.style.font=getComputedStyle(el).font;
      copy.setAttribute('aria-hidden','true');
      document.body.append(copy);
      ghost=copy;
      return copy;
    }
    function pressed(e){
      if(!e.isPrimary||e.button!==0||busy||drag)return;
      suppress=false;
      const el=e.target.closest('[data-drag]');
      if(!el)return;
      drag={el,id:e.pointerId,x:e.clientX,y:e.clientY};
      el.setPointerCapture(e.pointerId);
    }
    function slide(e){
      if(!drag||drag.id!==e.pointerId)return;
      if(!ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      if(!ghost){lift(drag.el);drag.el.classList.add('wl-lift');}
      ghost.style.transform='translate('+e.clientX+'px,'+(e.clientY-21)+'px) translate(-50%,-50%)';
      const dest=$('[data-target]'),b=dest.getBoundingClientRect();
      const pad=s.solve?9:24;
      const hit=e.clientX>b.left-pad&&e.clientX<b.right+pad&&e.clientY>b.top-18&&e.clientY<b.bottom+29;
      dest.classList.toggle('wl-near',hit);
      drag.hit=hit;
    }
    function end(e){
      if(!drag||drag.id!==e.pointerId)return;
      const el=drag.el;
      if(e.type==='pointerup'&&!ghost){drag=null;return;}
      suppress=true;
      if(e.type==='pointerup')slide(e);
      const ok=e.type==='pointerup'&&drag.hit;
      clear();
      if(ok){
        if(s.solve)step();else check(Number(el.dataset.drag),false);
      }
    }
    function click(e){
      if(busy||drag||suppress&&e.detail)return;
      const el=e.target.closest('button');
      if(!el)return;
      if(el.dataset.clue!==undefined)return connect(el);
      if(el.dataset.open)return open(el.dataset.open,Number(el.dataset.variant));
      if(el.hasAttribute('data-drag'))return move(el);
      if(el.hasAttribute('data-target') && s.solve)return move($('[data-drag]'));
      if(!el.dataset.word)return;
      const act=el.dataset.word;
      switch(act){
        case 'menu':return menu();
        case 'hint':hint=true;miss=false;return renderClue();
        case 'detail':extra=!extra;return drawFraction();
        case 'enter':return enterMeasurement();
        case 'show':return move(s.solve?$('[data-drag]'):$('[data-drag="'+s.slot+'"]'),true);
        case 'advance':
          if(s.i===q.clues.length-1){solve();up();return;}
          s.i++;s.accepted=false;s.slot=null;break;
        case 'back':
          if(s.accepted)s.accepted=false;
          else if(s.i){s.i--;s.slot=null;}
          else if(s.stage){s.stage=0;s.distributed=false;s.i=lesson(q.id,s.variant).clues.length-1;s.accepted=true;
            q=lesson(q.id,s.variant);s.frame=WordRectangle.steps(q,0).length-1;return solve();}
          break;
        case 'undo':
          if(s.distributed){s.distributed=false;extra=false;return drawFraction();}
          if(s.frame){
            s.frame--;
            s.distributed=!!WordRectangle.steps(q,s.stage)[s.frame].second;
            extra=false;return drawFraction();
          }
          return review();
        case 'review':return review();
        case 'build':s.i=0;s.slot=null;s.accepted=false;return build();
        case 'solve':solve();up();return;
        case 'alternate':s.alt=!s.alt;return solve();
        case 'perimeter':
          s.stage=1;s.frame=s.i=0;s.distributed=false;s.slot=null;s.accepted=false;
          q=lesson(q.id,s.variant,1);return build();
        case 'finish':return finish();
        case 'another':return open(q.id,s.variant?0:2);
      }
      miss=hint=false;renderClue();
    }
    const listeners=[['click',click],['pointerdown',pressed],['pointermove',slide],['pointerup',end],
      ['pointercancel',end],['lostpointercapture',end]];
    listeners.forEach(([name,f])=>board.addEventListener(name,f));
    window.addEventListener('blur',clear);
    window.addEventListener('resize',clear);
    leave=()=>{
      clear();closeFractionTools();listeners.forEach(([name,f])=>board.removeEventListener(name,f));
      window.removeEventListener('blur',clear);
      window.removeEventListener('resize',clear);
    };
    if(id)open(id);else menu();
  }
  globalThis.WordLab={mount,leave:()=>leave()};
})();
