(() => {
  'use strict';

  const player = document.querySelector('#lesson-player');
  const find = s => player.querySelector(s);
  const all = s => [...player.querySelectorAll(s)];
  const { icon } = GroveArt;
  const examples = [
    {a:8,b:5,op:'+',answer:13}, {a:13,b:6,op:'−',answer:7},
    {a:3,b:4,op:'⋅',answer:12}, {a:12,b:3,op:'÷',answer:4}
  ];
  let config, frames, topic, index, autoplay, flight, drag, suppressClick;
  const labels = () => [...config.levels.map(l=>l.name), ...config.labels];

  function open(options) {
    PipCoach.endLesson();
    config=options;
    player.showModal();
    document.body.classList.add('teaching');
    if (options.browse==='homework') homework();
    else if (options.browse) library();
    else select(options.topic, options.active);
  }
  function close(practice=false) {
    PipCoach.endLesson();
    stop();
    cancelDrag();
    player.close();
    player.replaceChildren();
    document.body.classList.remove('teaching');
    if (practice) config.practice(topic);
    config.onClose();
    config = frames = drag = null;
  }
  function closeButton() {
    return `<button class="close" aria-label="Close lesson" data-tutor="close">${icon('close',20)}</button>`;
  }
  function homework() {
    PipCoach.endLesson();
    stop();
    config.homework=true;
    player.innerHTML=`<div class="dialog-top"><h2 id="teach-name">Homework examples</h2>${closeButton()}</div>
      <div class="hw-list">
        ${WordLessons.topics.map(({id,number,title,idea,art})=>`
          <button data-word-topic="${id}">
            <span class="level-no c2">${art}</span>
            <span><strong>${title}</strong><small>${idea}</small></span>
            <b>#${number}</b>${icon('right',15)}
          </button>`).join('')}
        ${GroveHomework.topics.map(({id,number,title,idea},i)=>`
          <button data-topic="${id}">
            <span class="level-no c${i%4}">${i+1}</span>
            <span><strong>${title}</strong><small>${idea}</small></span>
            <b>#${number}</b>${icon('right',15)}
          </button>`).join('')}
        <button class="link" data-tutor="library">${icon('book',18)} All picture lessons</button>
      </div>`;
    find('.close').focus({preventScroll:true});
    player.scrollTop=0;
  }
  function library() {
    PipCoach.endLesson();
    stop();
    config.homework=false;
    const lessonNames = labels();
    const symbols = ['apple','pear','+','−','⋅','÷','berry','2⋅','x','3x','＋','→','(x)','÷','½',...config.ops];
    const group = (title,first,last) => `
      <h3>${title}</h3><div class="teach-topics">${lessonNames.slice(first,last).map((name,i)=>{
        const id=first+i;
        const art = [0,1,6].includes(id) ? config.tools.token(symbols[id]) :
          id===10?'🪵':id===11?'🦊':symbols[id];
        return `<button data-topic="${id}"><span class="c${i%4}">${art}</span>${name}</button>`;
      }).join('')}</div>`;
    player.innerHTML=`<div class="dialog-top"><h2 id="teach-name">Picture lessons</h2>${closeButton()}</div>
      <div class="teach-list">
        ${config.active?`<button class="link" data-tutor="current">${icon('back',18)} My puzzle · ${lessonNames[config.topic]}</button>`:''}
        <button class="teach-btn hw-open" data-tutor="homework">${icon('book',20)} Homework examples ${icon('right',16)}</button>
        ${group('Algebra',0,10)}${group('Challenges',10,15)}${group('Flash Facts',15,19)}
      </div>`;
    find('.close').focus({preventScroll:true});
    player.scrollTop=0;
  }
  function select(id, active, detailed=false) {
    PipCoach.endLesson();
    stop();
    topic=id;
    const tools = config.tools;
    const source=active || (id<15 ? config.levels[id].generate(false)[id>=10||id===8?3:0] : examples[id-15]);
    const sample=GroveHomework.match(id,source);
    // The tutor only demonstrates the parallel problem. Closing it preserves
    // every move, including a learner's partially typed final answer.
    config.demo = id===12 && !!sample;
    const question=config.demo ? GroveHomework.demo : source;
    const simple=sample && !detailed;
    frames = simple ? GroveHomework.explain(id,tools) : id<10 ? teachAlgebra(question,id,tools) :
      id<12 ? teachStories(question,tools) :
      id<15 ? teachChallenges(question,id,tools) : teachFacts(question,tools);
    config.routes = id === 12 && ['+','−'].includes(question.rows[0][4]) ?
      {divide:frames, distribute:teachChallenges(question,id,tools,simple,'distribute')} : null;
    config.numberFirst=false;
    config.converted=new Map();
    config.isExample = !active;
    if (question.story && !simple) {
      frames.unshift({
        title:'Picture the story',
        text:question.story,
        html:`<div class="teach-story"><div>${question.model.type==='change'?({shells:'🐚',blocks:'🧱',acorns:'🌰',sticks:'🪵',beads:'📿'})[question.model.unit]:'🏁'}</div>${question.prompt}</div>`,
        action:'Start the story'
      });
    }
    player.innerHTML = `<div class="dialog-top">
      <button class="teach-all" data-tutor="all">${icon('book',20)} ${config.homework?'Examples':'All lessons'}</button>
      <h2 id="teach-name">${config.demo?'Pip’s example':(sample?'#'+sample.number+' · ':'')+labels()[id]}</h2>${closeButton()}</div>
      <div class="teach-lesson">
        <div class="teach-track">${frames.map(()=>'<i></i>').join('')}</div>
        <div class="teach-coach">
          <div class="teach-pip">${GroveWear.avatar(config.equipped)}</div>
          <div role="status" aria-live="polite" aria-atomic="true">
            <div class="teach-count"></div>
            <h3></h3>
            <div class="teach-copy"></div>
          </div>
          ${PipCoach.button(true)}
        </div>
        <div class="teach-stage"></div>
        <div class="teach-instruction"></div>
        ${sample?`<div class="hw-actions">
          <button class="hw-toggle" data-tutor="${simple?'detail':'simple'}">${icon('book',16)} ${simple?'Show every step':'Show the big idea'}</button>
          ${!config.demo && config.isExample && config.example ? `<button class="hw-practice" data-tutor="example">${icon('tap',18)} Try this example</button>` : ''}
        </div>`:''}
        <div class="teach-controls">
          <button class="teach-back" data-tutor="prev">${icon('back',18)} Back</button>
          <button class="teach-play" data-tutor="auto"></button>
          <button class="primary" data-tutor="next"></button>
        </div>
      </div>`;
    index=0;
    render(true);
    find('.close').focus({preventScroll:true});
    player.scrollTop=0;
  }

  // Measure the old picture, then fly each surviving counter to its new position.
  // Work in stage coordinates so the open dialog can resize between explanations.
  function positions() {
    const stage=find('.teach-stage');
    const box=stage.getBoundingClientRect();
    return new Map(all('[data-piece]').map(el=>{
      const rect=el.getBoundingClientRect();
      return [el.dataset.piece,{x:rect.x+rect.width/2-box.x,y:rect.y+rect.height/2-box.y,el,w:rect.width,h:rect.height}];
    }));
  }
  function animate(before) {
    const now=positions();
    const stage=find('.teach-stage');
    let number=0;
    for (const [id,{x,y,el}] of now) {
      const old=before.get(id);
      if (!el.animate) continue;
      if (!old) {
        el.animate([{opacity:.15,scale:'.78'},{opacity:1,scale:'1'}],{duration:350,easing:'ease-out'});
      } else if (Math.hypot(old.x-x,old.y-y)>1) {
        el.animate([{translate:`${old.x-x}px ${old.y-y}px`},{translate:'0px 0px'}],
          {duration:600,delay:Math.min(450,number++*38),fill:'backwards',easing:'cubic-bezier(.33,0,.16,1)'});
      }
    }
    for (const [id,old] of before) {
      if (now.has(id) || old.el.closest('svg') || old.el.querySelector('[data-piece]')) continue;
      // A second tap can arrive before the previous flight ends. The measured
      // position already includes that flight, so don't apply its offset twice.
      const gone=old.el.cloneNode(true);
      gone.removeAttribute('data-piece');
      gone.removeAttribute('data-grab');
      gone.setAttribute('aria-hidden','true');
      gone.inert=true;
      gone.style.cssText += `;position:absolute;width:${old.w}px;height:${old.h}px;left:${old.x}px;top:${old.y}px;translate:-50% -50%;pointer-events:none`;
      stage.append(gone);
      gone.animate([{opacity:.7},{opacity:0,scale:'.3'}],{duration:260}).onfinish=()=>gone.remove();
    }
  }
  function currentFrame() {
    const f=frames[index];
    return config.numberFirst && f.numberFirst ? {...f, ...f.numberFirst} : f;
  }
  function conversionButtons(values) {
    const f=config.tools.fraction;
    return '<span class="teach-convert">'+values.map(value=>{
      const result=config.converted.get(value);
      return `<button type="button" data-tutor="convert" data-mixed="${value}" aria-haspopup="dialog"
        class="${result?'converted':''}">${result?f(value)+' = '+f(result):'Convert '+f(value)}</button>`;
    }).join('')+'</span>';
  }
  function render(initial=false) {
    const f=currentFrame();
    const final=index===frames.length-1;
    const focusInside=find('.teach-stage').contains(document.activeElement);
    const motion=!initial && !document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const before=motion?positions():null;
    find('.teach-stage').innerHTML=f.html;
    find('.teach-count').textContent=`${config.demo?'Different numbers · ':config.isExample?'Example · ':''}Step ${index+1} of ${frames.length}`;
    find('.teach-coach h3').textContent=f.title;
    find('.teach-copy').textContent=f.text;
    all('.teach-track i').forEach((dot,i)=>dot.classList.toggle('past',i<=index));
    find('.teach-back').disabled=index===0;
    const next=find('[data-tutor=next]');
    const exitText=config.demo?'Your turn · #135.e':config.isExample?(topic>=15 && config.inRound?'Back to round':'Try a puzzle'):'My turn';
    next.innerHTML=`${final?exitText:f.action} ${icon(final?'check':'arrow',19)}`;
    const item=find('[data-grab]');
    if (item && !item.getAttribute('aria-label')) item.setAttribute('aria-label',f.action);
    find('.teach-instruction').innerHTML=final && config.routes ?
      `<button class="tc-another" data-tutor="another">Try the other way ${icon('restart',18)}</button>` :
      final ? `${icon('star',19)} Now try it yourself!` :
      f.mixed ? `<span class="teach-tip">${icon('tap',18)} Drag to the outline or tap</span>${conversionButtons(f.mixed)}` :
      find('[data-tutor=route]') ? `${icon('tap',18)} Drag to an outline or tap it to choose.` :
      item ? `${icon('tap',18)} Drag to the outline or tap the piece` : 'Take a moment to look, then try the next move.';
    if (final) stop();
    playLabel();
    if (motion) animate(before);
    if (focusInside) (item||next).focus({preventScroll:true});
    if (!initial) config.onMove(final);
    PipCoach.lesson(topic,f,index,config.demo,config.routes?.distribute===frames,final);
  }
  function playLabel() {
    const button = find('.teach-play');
    if (button) button.innerHTML=autoplay?icon('pause',16)+'Pause':index===frames.length-1?icon('restart',17)+'Replay':icon('play',15)+'Show me';
  }
  function stop() {
    clearTimeout(autoplay);
    flight?.cancel();
    flight=null;
    autoplay=null;
    playLabel();
  }
  function play() {
    const delay = Math.max(3300,currentFrame().text.split(/\s+/).length*330);
    function next(){
      flight=null;
      index++;
      render();
      if (index<frames.length-1) play();
    }
    function forward(){
      // Allow the complete sentence to play even on a slow first download.
      if (PipAudio.current()) {autoplay=setTimeout(forward,220);return;}
      // Replay both multiplication gestures separately, in the chosen order.
      if (frames===config.routes?.distribute && find('.tc-terms') &&
          !document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const factor=find('[data-grab]');
        const goal=find('.tc-terms [data-goal="finish"]') || find(config.numberFirst?'[data-goal=distribute-number]':'[data-goal=distribute]');
        const a=factor.getBoundingClientRect(), b=goal.getBoundingClientRect();
        const dx=b.left+b.width/2-a.left-a.width/2;
        flight=factor.animate([{transform:'none'},{transform:`translate(${dx/2}px,-35px)`},
          {transform:`translateX(${dx}px)`}],{duration:620,easing:'ease-in-out',fill:'forwards'});
        autoplay=setTimeout(next,670);
      } else next();
    }
    autoplay=setTimeout(forward,delay);
    playLabel();
  }
  function choose(path) {
    config.numberFirst=path==='distribute-number';
    frames = config.routes[config.numberFirst?'distribute':path];
    find('.teach-track').innerHTML=frames.map(()=>'<i></i>').join('');
  }
  function advance(path) {
    stop();
    if (path) choose(path);
    if (index<frames.length-1) {
      index++;
      render();
    } else if(config.demo && config.isExample && config.example) {
      const practice=config.example;
      close(false);
      practice(12);
    } else close(config.isExample);
  }
  function back() {
    stop();
    if (index>0) {index--;render();}
  }
  player.addEventListener('click',e=>{
    // Ignore a second finger and the click some browsers dispatch after a drag.
    if (drag || (suppressClick && e.detail)) return;
    if (e.target.closest('[data-pip]')) {stop();return;}
    if (e.target.closest('[data-grab]')) {advance();return;}
    const button=e.target.closest('button');
    if (!button) return;
    if (button.dataset.wordTopic) {
      const openWord=config.words;
      close(false);
      return openWord(button.dataset.wordTopic);
    }
    if (button.hasAttribute('data-topic')) {
      if (button.dataset.topic==='12' && config.homework && config.example){
        const practice=config.example;
        close(false);
        return practice(12);
      }
      return select(+button.dataset.topic);
    }
    switch (button.dataset.tutor) {
      case 'convert': {
        stop();
        PipAudio.stop();
        const value=button.dataset.mixed;
        MixedDrag.open(value,result=>{
          if (!button.isConnected) return;
          config.converted.set(value,result);
          const f=config.tools.fraction;
          button.innerHTML=f(value)+' = '+f(result);
          button.classList.add('converted');
        });
        break;
      }
      case 'route': advance(button.dataset.goal);break;
      case 'another':
        stop();
        choose(frames===config.routes.divide?'distribute':'divide');
        index=1;
        render(true);
        break;
      case 'auto':
        if (autoplay) {PipAudio.stop();return stop();}
        if (index===frames.length-1) { index=0; render(true); }
        else if(!PipAudio.current()) PipCoach.replay();
        play();
        break;
      case 'all': config.homework?homework():library();break;
      case 'homework': homework();break;
      case 'example': {
        const lesson=config, id=topic;
        close(false);
        lesson.example(id);
        break;
      }
      case 'library': library();break;
      case 'detail': case 'simple':
        select(topic,config.isExample?null:config.active,button.dataset.tutor==='detail');break;
      case 'current': select(config.topic,config.active);break;
      case 'close': close();break;
      case 'product': case 'next': advance();break;
      case 'prev': back();break;
    }
  });
  player.addEventListener('cancel',e=>{ e.preventDefault();close(); });
  player.addEventListener('keydown',e=>{
    if (drag || e.repeat) return;
    if (e.key==='ArrowLeft' && find('.teach-stage')) {e.preventDefault();back();}
    if (e.key==='ArrowRight' && find('.teach-stage')) {e.preventDefault();advance();}
  });
  document.addEventListener('visibilitychange',()=>{
    if (player.open && document.hidden) {stop();cancelDrag();}
  });
  window.addEventListener('blur',cancelDrag);
  window.addEventListener('resize',cancelDrag);

  player.addEventListener('pointerdown',e=>{
    if (drag || !e.isPrimary) {e.preventDefault(); return;}
    suppressClick=false;
    const piece=e.target.closest('[data-grab]');
    if (!piece || e.button!==0) return;
    stop();
    // Finish any motion into the current slot before following the pointer.
    for (const animation of piece.getAnimations()) animation.finish();
    drag={piece,x:e.clientX,y:e.clientY,id:e.pointerId};
    piece.setPointerCapture(e.pointerId);
  });
  function hit(e) {
    const pad=e.pointerType==='touch'?22:14;
    // A large group can be held by one end. Accept the center of the group
    // over the destination as well as a fingertip on the destination.
    const r=drag.piece.getBoundingClientRect();
    return all('[data-goal]').find(el=>{
      const b=el.getBoundingClientRect();
      const inside=(x,y,margin)=>x>=b.left-margin && x<=b.right+margin && y>=b.top-margin && y<=b.bottom+margin;
      // The factor starts directly beside the parentheses, so generous
      // padding there could count a small wiggle as a deliberate choice.
      if (el.closest('.tc-terms')) return inside(e.clientX,e.clientY,3) || inside(r.left+r.width/2,r.top+r.height/2,0);
      return inside(e.clientX,e.clientY,pad) || inside(r.left+r.width/2,r.top+r.height/2,6);
    });
  }
  player.addEventListener('pointermove',e=>{
    if (!drag || drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy)<6) return;
    drag.moved=true;
    drag.piece.style.translate=`${dx}px ${dy}px`;
    drag.piece.classList.add('teach-dragging');
    const goal=hit(e);
    all('[data-goal]').forEach(el=>el.classList.toggle('teach-ready',el===goal));
  });
  function cancelDrag() {
    if (!drag) return;
    const {piece,id}=drag;
    drag=null;
    suppressClick=true;
    if (piece.hasPointerCapture(id)) piece.releasePointerCapture(id);
    piece.classList.remove('teach-dragging');
    piece.style.removeProperty('translate');
    all('[data-goal]').forEach(el=>el.classList.remove('teach-ready'));
  }
  function release(e) {
    if (!drag || drag.id!==e.pointerId) return;
    if (e.type!=='pointerup') return cancelDrag();
    if (!drag.moved) { drag=null; return; }
    const target=hit(e);
    if (target) {
      // Keep the piece at the drop position for the transition to the next step.
      drag=null;
      suppressClick=true;
      return advance(target.dataset.tutor==='route'?target.dataset.goal:null);
    }
    cancelDrag();
    (find('.teach-tip') || find('.teach-instruction')).textContent='Try the outline, or tap the piece.';
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) player.addEventListener(event,release);
  globalThis.GroveTutor={open,isOpen:()=>player.open};
})();
