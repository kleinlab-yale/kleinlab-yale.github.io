(() => {
  'use strict';

  const { icon, meadow } = GroveArt;
  const { avatar, accessory, items } = GroveWear;
  const { credit, finish, unlocked, daysLeft, ops, refresh } = GroveProgress;
  const books = [GroveMath, GroveStories, ChallengeMath];
  const levels = books.flatMap(book => book.levels.map((level, i) => ({
    ...level, generate: replay => book.lesson(i, replay)
  })));
  const boundary = GroveMath.levels.length;
  const $ = selector => document.querySelector(selector);
  const top = $('#top'), board = $('#board'), buddy = $('#buddy'), modal = $('#popup');
  const storage = 'mathGrove1';
  const state = load();
  // Respect the old all-sound switch when migrating a saved profile.
  state.voice ??= state.sound !== false;
  PipCoach.configure(state);
  let page = state.current < boundary ? 'learn' : 'challenge';
  let hint = 0, picked = null, feedback = '', mistaken = false, unlocks = [];
  let flash = null, timer = null;
  let opened = false, example = null;
  let showChallengeMap = false, wordId;
  let removeMixed, converted = new Map();
  const levelId = () => example?.id ?? state.current;
  const session = () => example || state.sessions[state.current];
  const puzzle = () => session().questions[session().index];
  const step = () => !session().skip && puzzle().steps[session().move];
  const tab = id => id === page ? 'aria-current="page"' : '';
  const act = (name, value='') => `data-act="${name}" data-value="${value}"`;
  const speak = msg => { $('#announcer').textContent = msg; };
  const count = (n, name) => `${n} ${name}${n === 1 ? '' : 's'}`;
  const labels = ['Addition','Subtraction','Multiplication','Division'];
  const factLabel = op => labels[ops.indexOf(op)];
  const teachButton = () => `<button ${act('teach')} class="teach-btn">${icon('book',21)} Teach me</button>`;

  function teach(browse=false) {
    const facts = page==='flash' && flash && !flash.done;
    const active = facts ? flash.q : !browse ? puzzle() : null;
    const topic = facts ? levels.length + ops.indexOf(flash.q.op) : levelId();
    stopClock();
    if (modal.open) modal.close();
    GroveTutor.open({
      active, topic, browse, levels, labels, ops, inRound:flash && !flash.done, tools:{token, row, fraction, icon},
      equipped:state.equipped, onMove:pop, onClose:startClock, example:tryExample, words:openWords,
      practice: id => {
        if (id < levels.length) return pickLesson(id);
        // While a round is in progress, return to it without discarding the clock.
        if (!flash || flash.done) {
          state.facts.ops=[ops[id-levels.length]];
          state.facts.timed=false;
          flash=null;
          save();
        }
        navigate('flash');
      }
    });
  }

  function load() {
    try {
      // Earlier saves used a cross in questions, flash settings and stats keys.
      const saved = JSON.parse(localStorage.getItem(storage)?.replaceAll('\u00d7','⋅') || 'null');
      if (saved && saved.current >= 0 && saved.current < levels.length) return saved;
    } catch { $('#save-warning').hidden = false; }
    return GroveProgress.fresh();
  }
  function save() {
    try { localStorage.setItem(storage, JSON.stringify(state)); }
    catch { $('#save-warning').hidden = false; }
  }
  function ensureSession(id, replay=false) {
    if (!state.sessions[id] || replay) {
      state.sessions[id] = {
        questions: levels[id].generate(replay || !!state.wins[id]),
        index: 0, move: 0, skip: false, solved: false, misses: 0, first: 0
      };
    }
    state.current = id;
    if (id < boundary) state.lastLevel = id;
    save();
  }
  function resetInput() {
    converted.clear();
    opened = false;
    picked = null;
    hint = 0;
    feedback = '';
    mistaken = false;
    unlocks = [];
  }
  function pickLesson(id, replay=false) {
    stopClock();
    example = null;
    if (modal.open) closePopup();
    page = id < boundary ? 'learn' : 'challenge';
    showChallengeMap = false;
    ensureSession(id, replay || state.sessions[id]?.done);
    resetInput();
    paint(true);
  }

  function tryExample(id) {
    stopClock();
    page='challenge';
    showChallengeMap=false;
    const q=levels[id].generate(false)[3];
    example={id,questions:[q],index:0,move:0,skip:false,solved:false,misses:0,first:0};
    resetInput();
    paint(true);
  }

  function pop(win=false) {
    PipAudio.effect(win?'sparkle':'snap');
  }

  function celebrate(big=false) {
    if (state.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = board.getBoundingClientRect();
    for (let i=0; i<(big ? 64 : 22); i++) {
      const bit = document.createElement('i');
      bit.style.left = rect.x + rect.width * .5 + 'px';
      bit.style.top = rect.y + rect.height * .53 + 'px';
      bit.style.background = ['#ffb12c','#9a6fff','#33cb88','#ff7394','#58bafd'][i%5];
      $('#party').append(bit);
      const dx = (Math.random() - .5) * rect.width * (big ? 1.6 : 1);
      const dy = 45 + Math.random() * rect.height * (big ? .65 : .32);
      bit.animate([
        {transform:'scale(.6)', opacity:1},
        {transform:`translate(${dx*.65}px,${-dy}px) rotate(180deg)`,opacity:1,offset:.4},
        {transform:`translate(${dx}px,110px) rotate(480deg)`,opacity:0}
      ],{duration:650 + Math.random()*500,easing:'ease-out'}).onfinish=()=>bit.remove();
    }
  }

  function header() {
    top.innerHTML = `
      <button class="logo" ${act('learn')} aria-label="Math Grove home"><img src="./assets/sprout.svg" alt=""><span>Math<span>Grove</span></span></button>
      <nav aria-label="Practice modes">
        <button ${act('learn')} ${tab('learn')}>${icon('book')}Algebra</button>
        <button ${act('words')} ${tab('words')}>${icon('flag')}<span class="word-wide">Word problems</span><span class="word-short">Stories</span></button>
        <button ${act('flash')} ${tab('flash')}>${icon('bolt')}Flash Facts</button>
        <button ${act('challenge')} ${tab('challenge')}>${icon('trophy')}Challenges</button>
        <button ${act('exam')}>${icon('exam')}Exam</button>
        <button ${act('rewards')} ${tab('rewards')}>${icon('gift')}Rewards</button>
      </nav>
      <div class="tools">
        <button ${act('stats')} title="Practice streak" aria-label="${count(state.streak, 'day')} in a row. My progress">${icon('flame',27)}${state.streak}</button>
        <button ${act('stats')} title="My progress">${icon('star',27)}${state.xp} XP</button>
        ${PipCoach.button()}
        <button class="gear-btn" ${act('settings')} aria-label="Settings">${icon('gear',25)}</button>
      </div>`;
    PipCoach.update();
  }

  function speech() {
    if (page === 'rewards') return 'How do I look?';
    if (page === 'flash') return flash?.done ? 'Way to practice!' : 'Ready when you are!';
    if (showChallengeMap) return 'Pick a challenge!';
    if (session().done) return 'Look at you grow!';
    if (mistaken) return 'Let’s try together!';
    if (session().solved) return ['You did it!', 'Great thinking!', 'High five!', 'You’re on a roll!', 'We did it!'][session().index];
    return ['You’ve got this!', 'One step at a time!', 'Take your time!', 'Keep it up!', 'One more to go!'][session().index];
  }

  function side() {
    const complete = state.quest.count === 10;
    buddy.innerHTML = `
      <div class="card pal">
        <div class="scene">
          ${meadow()}
          <span class="bubble">${speech()}</span>
          ${icon('spark',22)}${icon('spark',14)}${icon('spark',25)}
          <button class="pip ${state.equipped.head ? 'hat-on' : ''}" aria-label="Dress up Pip the fox" ${act('rewards')}>${avatar(state.equipped)}</button>
        </div>
        <div class="pal-line"><div>Pip the Fox</div>
          <button class="dress" ${act('rewards')}>${icon('shirt',20)} Dress up</button>
        </div>
      </div>
      <button class="card quest" ${act('quest')}>
        <span class="quest-head">${icon('calendar',25)} 10-Day Quest ${icon('right',19)}</span>
        <span class="prize"><span class="prize-icon">${accessory('wizard')}</span>
          <span><strong>Starry Hat</strong>
            <span>${complete ? 'You earned this magical hat for Pip!' : 'Finish 10 lessons to unlock this hat!'}</span>
          </span>
        </span>
        <span class="meter"><i style="width:${state.quest.count*10}%"></i></span>
        <span class="quest-bottom"><span>${state.quest.count} / 10 lessons</span>
          <span>${complete ? icon('check',18)+' Unlocked!' : `${icon('clock',16)} ${count(daysLeft(state),'day')} left`}</span>
        </span>
      </button>`;
  }

  function paint(start=false) {
    removeMixed?.();
    removeMixed=null;
    PipAudio.stop();
    PipCoach.cue('hello');
    clearDrag();
    WordLab.leave();
    MoveBoard.leave();
    document.body.classList.remove('on-equation','on-words');
    refresh(state);
    document.body.classList.toggle('still', state.reduced);
    header();
    side();
    if (page === 'words') {
      document.body.classList.add('on-equation','on-words');
      WordLab.mount(board,{id:wordId, records:state.wordWork??={},icon,token,fraction,pop,save,notify:speak,
        win(id,first){
          state.wordCount=(state.wordCount||0)+1;
          if(state.wordCount%5===0)finish(state);
          award('word-'+id,first);
          header();side();celebrate(true);
        }
      });
    }
    else if (page === 'flash') flashView();
    else if (page === 'rewards') wardrobe();
    else if (showChallengeMap) challengeMap();
    else lessonView();
    if (start) {
      window.scrollTo(0,0);
      board.focus({preventScroll:true});
    }
  }

  function fraction(value) {
    const match = String(value).match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
    return match ? `<span class="mixed" role="math" aria-label="${match[1] ? match[1]+' and ' : ''}${match[2]} over ${match[3]}">${match[1] || ''}<span class="frac"><span>${match[2]}</span><span>${match[3]}</span></span></span>` : value;
  }
  function token(value) {
    if (['apple','pear','cherry','orange','berry','lemon'].includes(value)) {
      const alt = {berry:'strawberry', cherry:'pair of cherries'}[value] || value;
      return `<img class="fruit" src="./assets/${value}.svg" draggable="false" alt="${alt}">`;
    }
    if (value === 'minutes') return '<span class="minutes">minutes</span>';
    if (value === 'x') return '<i class="variable">x</i>';
    return `<span class="${['+','−','⋅','÷','='].includes(value) ? 'math-sign' : ''}">${fraction(value)}</span>`;
  }

  function row(tokens, extra='') {
    const pieces = [];
    for (let i=0; i<tokens.length; i++) {
      if (/^\d+$/.test(tokens[i]) && tokens[i+1] === 'x') {
        pieces.push(`<span>${tokens[i]}${token('x')}</span>`); i++;
      } else pieces.push(token(tokens[i]));
    }
    return `<div class="equation ${tokens.length > 7 ? 'long' : tokens.length > 5 ? 'wide' : ''} ${extra}">${pieces.join('')}</div>`;
  }

  function lessonNav(s) {
    if(example) return `<div class="level-row">
      <button class="level" ${act('examples')}><span>${icon('back',19)} Examples</span>
      <strong>#${GroveHomework.match(example.id,puzzle()).number}</strong></button>
      <span class="progress">Step ${s.move+1} / ${puzzle().steps.length+1}</span></div>`;
    const challenge = state.current >= boundary;
    const current = state.current - (challenge ? boundary : 0) + 1;
    return `<div class="level-row">
        <button ${act(challenge ? 'challenge' : 'levels')} class="level" aria-label="Choose ${challenge?'challenge':'level'}, current ${current}">
          <span>${icon(challenge ? 'trophy' : 'map',20)} ${challenge?'Challenge':'Level'} ${current} ${icon('down',16)}</span>
          <strong>${levels[state.current].name}</strong>
        </button>
        <div class="progress" aria-label="Problem ${s.index+1} of 5"><span>${Array.from({length:5},(_,i)=>`<i class="${i<=s.index?'active':''}"></i>`).join('')}</span>${s.index+1} / 5</div>
      </div>`;
  }

  function movePlan() {
    const s=session();
    if(s.solved || s.skip || s.done) return null;
    return GroveEquations.plan(puzzle(),levelId(),s.move);
  }
  function lessonView() {
    removeMixed?.();
    removeMixed=null;
    clearDrag();
    const s = session(), q = puzzle(), part = step();
    if (s.done) return summary();
    if(levelId()<=12){
      document.body.classList.add('on-equation');
      const nav=example?
        `<button class="level" ${act('examples')}><span>${icon('back',18)} Examples</span>
          <strong>${levelId()===12?'Your turn · ':''}#${GroveHomework.match(example.id,q).number}</strong></button>`:lessonNav(s);
      MoveBoard.mount(board,{q,session:s,id:levelId(),example:!!example,icon,token,nav,save,notify:speak,pop,
        onWin(){
          s.solved=true;
          if(!s.misses)s.first++;
          award(levelId(),!s.misses,s.index===4);
          header();side();celebrate(true);
        }
      });
      return;
    }
    PipCoach.cue(s.solved?'nice':levelId()===13?(s.move?'cancel':'chain'):
      q.rows[0][1]==='−' && q.rows[0][3]==='÷' && !s.move?'order':'mixed');
    const plan=movePlan();
    if(plan?.kind==='convert') {
      const value=plan.work[0];
      board.innerHTML=`${lessonNav(s)}
        <div class="exercise advanced ex-convert">
          <h1>Make an improper fraction</h1>
          ${row(q.rows[0],'before')}
          <div class="ex-mixed-area"></div>
        </div>
        <div class="actions"><button ${act('hint')} class="hint">${icon('hint')} Hint</button>
          ${teachButton()}<button class="link" ${act('convert-again')}>${icon('restart',18)} Start over</button></div>`;
      removeMixed=MixedDrag.mount(board.querySelector('.ex-mixed-area'),value,result=>{
        picked=result;
        check();
      });
      return;
    }
    const val = s.solved ? q.answer : picked;
    const prompt = part ? part.prompt : q.prompt;
    const rewrite=t=>converted.get(t) ?? t;
    const originalRows=s.move ? q.steps[s.move-1].rows : q.rows;
    const rows=originalRows.map(values=>values.map(rewrite));
    if(plan) {
      plan.tokens=plan.tokens.map(rewrite);
      plan.work=plan.work.map(rewrite);
    }
    const choices = part ? part.choices : q.choices;
    const slot = `<span data-place class="slot ${val!==null ? 'filled' : ''} ${s.solved?'good':mistaken?'wrong':''}">${fraction(val ?? '?')}</span>`;
    const answerRow = part ? '' : `<div class="equation answer-row">${slot}</div>`;
    const history = s.move ? q.rows.map(tokens=>row(tokens,'before')).join('') : '';
    const content = plan ? GroveMat.draw({plan,picked,opened,token,slot}) :
      rows.map(tokens=>row(tokens)).join('')+answerRow;
    const formatted = prompt.replace(/(?:\d+ )?\d+\/\d+/g, v=>fraction(rewrite(v)));
    const promptLine = `<h1 class="${prompt.length>34 ? 'long-title':''}">${formatted}</h1>`;
    const undo=!s.solved && (opened || picked!==null || s.move>0);
    const instruction = !part ? 'Choose or enter your answer' : 'Tap the matching value';
    const convertible = levelId()===14 && !s.solved ?
      [...new Set(originalRows.flat().filter(t=>MixedDrag.convert(t)))] : [];
    board.innerHTML = `
      ${lessonNav(s)}
      <div class="exercise advanced">
        ${promptLine}
        <div class="paper complex ${plan?'mat':''}">
          ${history}${content}
          ${convertible.length?'<div class="ex-convert-options">'+convertible.map(v=>`<button class="link" ${act('convert',v)}>${converted.has(v)?'Restore':'Convert'} ${fraction(v)}</button>`).join('')+'</div>':''}
        </div>
        ${s.solved ? `<div class="win"><strong>${icon('check')} Nice work! &nbsp;+10 XP</strong>
              <div>${q.explanation}</div>${unlockBadge()}</div>` :
          `<div class="instruction ${feedback?'feedback':''}"><span>${feedback || icon('tap',19)+' '+instruction}</span>
            ${undo?`<button class="mat-undo" ${act('undo')}>${icon('restart',17)} Undo</button>`:''}</div>
          <div class="tiles ${part?'moves':''}">
          ${choices.map((n,i)=>`<button class="tile c${i}" ${act('choice',i)} aria-pressed="${n===picked}" data-tile>${fraction(n)}</button>`).join('')}
          </div>`}
      </div>
      <div class="actions">
        ${s.solved ? `<button ${act('explain')} class="subtle">${icon('hint')} See why</button>
          ${teachButton()}
          <button ${act('next')} class="primary">${example?'Examples':s.index===4?'Finish lesson':'Next puzzle'} ${icon('arrow',22)}</button>` :
          `<button ${act('hint')} class="hint">${icon('hint')} Hint</button>
          ${teachButton()}
          ${!part?'<button class="link" '+act('manual')+'>Enter answer</button>':''}
          <button ${act('check')} class="primary">${icon('check',23)} ${part ? 'Try this step' : 'Check answer'}</button>`}
      </div>`;
  }

  function unlockBadge() {
    return unlocks.map(item => `<button ${act('rewards')} class="link">${icon('gift',19)} ${item.name} unlocked!</button>`).join('');
  }
  function award(key, firstTry, last=false) {
    const before = items.filter(item => !unlocked(state,item));
    credit(state,key,firstTry);
    if (last) finish(state, state.current);
    unlocks = before.filter(item => unlocked(state,item));
    save();
    if(page==='flash' && flash?.timed && flash.count%5!==0){PipAudio.stop();pop(true);}
    else PipCoach.praise(firstTry,last);
  }

  function choose(i) {
    if (session().solved) return;
    const list = step() ? step().choices : puzzle().choices;
    picked = list[i];
    if (picked === undefined) { picked = null; return; }
    feedback = '';
    mistaken = false;
    lessonView();
    const selected = $('.tile[aria-pressed=true]');
    selected.focus({preventScroll:true});
    speak(`${picked} selected`);
    pop();
  }

  function slide(origin) {
    const plan=movePlan();
    if(!plan) return;
    opened=true;
    feedback='';
    lessonView();
    pop();
    speak(plan.why);
    GroveMat.land(board,origin);
  }

  function undo() {
    const s=session();
    if(s.done || s.solved) return;
    if(picked!==null) {
      picked=null;
      mistaken=false;
      feedback='';
    } else if(opened) opened=false;
    else if(s.move) {
      s.move--;
      s.skip=false;
      resetInput();
      save();
    }
    lessonView();
    speak('Undone. '+(movePlan()?.cue || puzzle().prompt));
    pop();
  }

  function correction(q) {
    if (step()) return step().hint;
    return q.hints[Math.min(1,session().misses-1)];
  }

  function check() {
    const s = session(), q = puzzle(), part = step();
    if (s.solved) return;
    if (picked === null) feedback = 'Pick a tile first, then check it here.';
    else if (part ? picked !== part.correct : !MixedDrag.equal(picked,q.answer)) {
      mistaken = true;
      s.misses++;
      feedback = correction(q);
      PipCoach.mistake();
    } else if (part) {
      s.move++;
      resetInput();
      feedback = part.prompt ? `Yes! ${part.correct} is right. Now try the next step.` : `Nice! You used ${part.correct} on both sides.`;
      PipCoach.praise();
    } else {
      if (!s.misses) s.first++;
      s.solved = true;
      award(levelId(), !s.misses, s.index===4);
      celebrate(s.index===4 || unlocks.length);
    }
    save();
    lessonView();
    side();
    header();
    speak(s.solved ? `Correct. ${q.explanation} Plus 10 XP.` : feedback);
    board.querySelector(s.solved?'[data-act=next]':'.tile')?.focus({preventScroll:true});
  }

  function next() {
    const s = session();
    if (!s.solved) return;
    if (example) return examples();
    if (s.index===4) s.done = true;
    else Object.assign(s, {index:s.index+1,move:0,skip:false,misses:0,solved:false,work:null,paths:null});
    resetInput();
    save();
    paint(true);
  }

  function summary() {
    const id=state.current, last = id===levels.length-1;
    board.innerHTML = `<div class="summary">
      ${icon('trophy',86)}<h1>Lesson complete!</h1><h2>${levels[id].name}</h2>
      <p>5 puzzles solved · ${session().first} on the first try</p>
      <div class="won">${icon('star',34)} +50 XP</div>
      ${state.quest.count===10 ? `<button ${act('rewards')} class="link">Try on the Starry Hat ${icon('right',18)}</button>`:`<p>${state.quest.count} of 10 lessons toward the Starry Hat</p>`}
      <button ${last?act('challenge'):act('lesson',id+1)} class="primary">${last?'Choose a challenge':id===boundary-1?'Try a challenge':'Next lesson'} ${icon('arrow')}</button>
      <button ${act('replay',id)} class="link">${icon('restart',19)} Play again with new puzzles</button>
      <button ${act(id<boundary?'levels':'challenge')} class="link">${icon('map',19)} Choose a different lesson</button>
    </div>`;
  }

  function entries(min,max) {
    return levels.slice(min,max).map(({name,goal},i)=>{
      const id = min+i;
      const s = state.sessions[id];
      const done = !!s?.done;
      const progress = done ? 'Replay' : s ? `${s.index+Number(s.solved)} / 5` : '';
      return `<button class="entry ${id===state.current?'current':''}" ${act(done?'replay':'lesson',id)}>
          <span class="level-no c${i%4}">${state.wins[id]?icon('check',23):i+1}</span>
          <span class="entry-copy"><strong>${name}</strong><span>${goal}</span></span>
          <span class="entry-progress">${progress}</span>${icon('right',17)}
        </button>`;
    }).join('');
  }

  function challengeMap() {
    board.innerHTML = `<div class="section-title">${icon('trophy',33)}<h1>Challenges</h1></div>
      <button class="teach-btn hw-open" ${act('words')}>${icon('flag',21)} Words to equations ${icon('right',17)}</button>
      <button class="eq-direct" ${act('equations')}>${icon('tap',22)} Move the equation · 72 ÷ (x − 11) = 8</button>
      <button class="teach-btn hw-open" ${act('homework')}>${icon('book',21)} Homework examples ${icon('right',17)}</button>
      <div class="entries challenges">${entries(boundary,levels.length)}</div>`;
  }

  function wardrobe() {
    board.innerHTML = `<div class="section-title">${icon('gift',33)}<h1>Pip’s wardrobe</h1></div>
      <div class="mobile-preview">${avatar(state.equipped)}</div>
      <p class="center">Tap an item to put it on or take it off.</p>
      <div class="items">${items.map(item=>{
        const canWear = unlocked(state,item), on = state.equipped[item.slot]===item.id;
        return `<button class="item ${canWear?'':'locked'}" ${act('wear',item.id)} aria-pressed="${on}">
          <span class="item-art">${accessory(item.id)}</span>
          <b>${item.name}</b>
          <span>${canWear ? (on?icon('check',16)+' Wearing':'Try on') : icon('lock',14) + (item.xp===null?'10-Day Quest':`${item.xp} XP`)}</span>
        </button>`;
      }).join('')}</div>
      <button class="link centered" ${act('stats')}>${icon('stats',18)} My progress · ${state.xp} XP</button>`;
  }

  function wear(id) {
    const item = items.find(item=>item.id===id);
    if (!unlocked(state,item)) {
      if (item.xp===null) return showQuest();
      return popup(item.name, `<div class="accessory">${accessory(id)}</div>
        <p>Earn ${item.xp-state.xp} more XP to unlock this ${item.slot === 'face' ? 'pair' : 'item'} for Pip.</p>
        <p>You get 10 XP for each puzzle and 5 XP for each flash fact. Your XP stays with you.</p>
        <button class="primary" ${act('learn')}>Practice algebra ${icon('arrow')}</button>`);
    }
    const on = state.equipped[item.slot]===id;
    if (on) delete state.equipped[item.slot];
    else state.equipped[item.slot]=id;
    save();
    pop(!on);
    side();
    wardrobe();
    $(`[data-act=wear][data-value="${id}"]`).focus({preventScroll:true});
    speak(`${item.name} ${on?'removed':'on'}`);
  }

  function popup(title, html) {
    PipAudio.stop();
    stopClock();
    modal.innerHTML = `<div class="dialog-top"><h2 id="dialog-title">${title}</h2>
        <button ${act('close')} class="close" aria-label="Close">${icon('close',21)}</button></div>
        <div class="dialog-body">${html}</div>`;
    if (!modal.open) modal.showModal();
    modal.scrollTop=0;
    modal.querySelector('.close').focus({preventScroll:true});
  }
  function closePopup() {
    PipAudio.stop();
    modal.close();
    startClock();
  }

  function showQuest() {
    refresh(state);
    const done = state.quest.count===10;
    const start = state.quest.start;
    const last = start===null ? '' : new Date((start+9)*86400000).toLocaleDateString(undefined,{timeZone:'UTC',month:'long',day:'numeric'});
    popup('10-Day Quest',`<div class="accessory">${accessory('wizard')}</div>
      <h3>${done?'The Starry Hat is yours!':`${state.quest.count} of 10 lessons complete`}</h3>
      ${done ? '<p>You can wear this hat whenever you like. Your work paid off!</p>' :
      `<p>${start===null?'Your first correct answer starts the 10 days.':`Your quest runs through ${last}.`} Finish 10 lessons to earn Pip’s Starry Hat.</p>
      <p>Each set of 5 algebra or challenge puzzles counts as a lesson. So do 5 word problems or 10 flash facts, even across rounds.</p>
      <p>Replays count too. If time runs out, only the quest restarts. You keep all your XP and outfits.</p>`}
      <button class="primary" ${act(done?'rewards':'close')}>${done ? 'Dress up Pip' : 'Got it!'} ${icon('check')}</button>`);
  }

  function showStats() {
    const data = [...levels.map((level,index)=>[level.name,index]),...WordLessons.topics.map(t=>[t.title,'word-'+t.id]),...ops.map(op=>[factLabel(op),op])];
    const active = data.filter(([,key]) => state.stats[key]);
    popup('My progress',`<div class="stats">
        <b>${icon('flame')}${count(state.streak,'day')} in a row</b>
        <b>${icon('star')}${state.xp} XP</b>
      </div>
      <p>${count(state.solved,'puzzle')} solved · ${count(state.flashSolved,'fact')} practiced<br>
      Best 60-second sprint · ${state.best} correct</p>
      ${active.length ? `<table><thead><tr><th>Skill</th><th>Solved</th><th>First try</th></tr></thead>
        <tbody>${active.map(([name,key]) => `<tr><td>${name}</td><td>${state.stats[key].total}</td><td>${state.stats[key].first}</td></tr>`).join('')}</tbody></table>` :
      '<p>Start a puzzle or a flash round to see your skills here.</p>'}
      <p>Progress saves in this browser on this device. Earn 10 XP per puzzle and 5 XP per fact.</p>
      <button ${act('quest')} class="link">${icon('calendar',21)}10-Day Quest ${icon('right',18)}</button>`);
  }

  function settings() {
    popup('Settings',`<div class="settings">
      ${[['voice','Pip’s voice'],['sound','Sound effects'],['reduced','Reduce motion']].map(([key,label])=>`<button ${act('setting',key)} role="switch" aria-checked="${state[key]}">${label}<span></span></button>`).join('')}
      <button ${act('stats')}>My progress ${icon('right',19)}</button>
      <button ${act('library')}>Picture lessons ${icon('book',19)}</button>
      <button ${act('how')}>How to play ${icon('right',19)}</button>
      </div><p>Progress saves in this browser on this device.</p>`);
  }

  function guidance(complete=false) {
    const q = puzzle(), s = session(), part = step();
    const early = levelId()<2;
    const counters = early ? `<div class="groups">${Array.from({length:state.current+2},()=>`<div>${token(q.fruit)}<div class="dots">${'<i></i>'.repeat(q.answer)}</div></div>`).join('')}</div>` : '';
    const demo = q.model ? storyDemo(q) : '';
    const title = complete?'Here’s why' : hint===0?'Pip’s hint' : hint===1?'One more clue':'Worked solution';
    const clue = part && hint===0 ? part.hint : part && hint===1 ?
      `Try ${part.correct}${part.prompt ? '.' : ' on both sides.'}` : q.hints[hint];
    const solved = complete || hint>=2;
    const work = solved ? q.steps.map(m=>`<p>${m.prompt ? `${m.prompt} <b>${m.correct}</b>` : `Use <b>${m.correct}</b> on both sides.`}</p>${m.rows.map(t=>row(t)).join('')}`).join('') : '';
    popup(title,`<div class="guide">
      ${q.rows.map(t=>row(t)).join('')}${work}
      <p>${solved?q.explanation:clue}</p>
      ${counters}${demo}
      </div>
      <div class="hint-buttons">${solved?'':`<button ${act('more')} class="link">${hint?'Show solution':'Another hint'}</button>`}
      <button ${act('close')} class="primary">${complete?'Got it!':'I’ll try it'} ${icon('arrow',19)}</button></div>`);
  }

  function flashSetup() {
    const f = state.facts;
    const desc = {easy:'Sums to 20 · Tables of 2, 5 and 10',medium:'Sums to 50 · Tables through 10',hard:'Sums to 100 · Tables through 12'};
    board.innerHTML = `
      <div class="section-title">${icon('bolt',34)}<h1>Flash Facts</h1></div>
      <p class="center">Practice at your pace or race the clock.</p>
      <div class="setup">
        <h3>Pick one or more operations</h3>
        <div class="operators">${ops.map((op,i)=>`<button ${act('op',op)} class="c${i}" aria-pressed="${f.ops.includes(op)}"><b>${op}</b>${factLabel(op)}</button>`).join('')}</div>
        <h3>Choose a difficulty</h3>
        <div class="modes">${['easy','medium','hard'].map((n,i)=>`<button ${act('difficulty',n)} aria-pressed="${f.difficulty===n}">${['Easy','Medium','Hard'][i]}</button>`).join('')}</div>
        <p class="center">${desc[f.difficulty]}</p>
        <h3>How do you want to play?</h3>
        <div class="modes">
          <button ${act('timed','no')} aria-pressed="${!f.timed}">${icon('book',19)}10 facts</button>
          <button ${act('timed','yes')} aria-pressed="${f.timed}">${icon('clock',19)}60 seconds</button>
        </div>
        <button ${act('start')} class="primary">Start round ${icon('arrow',22)}</button>
      </div>`;
  }

  function startFlash(retry=false) {
    stopClock();
    const list = retry ? flash.retry : [];
    flash = { timed: !retry && state.facts.timed, remaining:60000, since:null,
      count:0, first:0, done:false, review:retry, queue:[...list],
      limit:retry?list.length:10, retry:[], bag:[], seen:[], record:false };
    nextFact();
    paint(true);
    startClock();
  }

  function nextFact() {
    const f=flash;
    if (f.review) f.q = f.queue.shift();
    else {
      if (!f.bag.length) f.bag=[...state.facts.ops];
      const op=f.bag.splice(Math.floor(Math.random()*f.bag.length),1)[0];
      let signature;
      for (let i=0;i<12;i++) {
        f.q=GroveMath.flash([op],state.facts.difficulty);
        signature = `${f.q.a}${op}${f.q.b}`;
        if (!f.seen.includes(signature)) break;
      }
      f.seen = [signature,...f.seen.slice(0,8)];
    }
    Object.assign(f,{input:'',miss:false,wrong:false,correct:false,empty:false});
  }

  function startClock() {
    if (GroveExam.isOpen()) return;
    if (!flash?.timed || page!=='flash' || flash.done || modal.open || GroveTutor.isOpen() || document.hidden || timer!==null) return;
    flash.since=performance.now();
    timer=setInterval(tick,100);
  }
  function stopClock() {
    if (timer===null) return;
    clearInterval(timer); timer=null;
    flash.remaining -= performance.now()-flash.since;
    flash.since=null;
  }
  function seconds() {
    return Math.ceil((flash.remaining-(flash.since===null?0:performance.now()-flash.since))/1000);
  }
  function tick() {
    if (timer===null) return;
    const left=seconds();
    if (left<=0) return endFlash();
    if ($('#seconds')) $('#seconds').textContent=left;
  }
  function endFlash() {
    stopClock();
    flash.done=true;
    if (flash.timed && flash.count>state.best) {
      flash.record=true;
      state.best=flash.count;
    }
    save();
    paint(true);
    if (flash.count) { celebrate(true); PipCoach.praise(true,true); }
  }

  function flashView() {
    if (!flash) return flashSetup();
    const f=flash, q=f.q;
    PipCoach.cue(f.done||f.correct?'nice':q.op==='⋅'?'times':q.op==='÷'?'equal':'slow');
    if (f.done) {
      board.innerHTML = `<div class="summary">
        ${icon('trophy',75)}
        <h1>${f.record?'New personal best!':f.timed?'Time’s up!':'Round complete!'}</h1>
        <h2>${count(f.count,'fact')} solved · ${f.first} on the first try</h2>
        <div class="won">${icon('star',28)} +${f.count*5} XP</div>
        ${f.retry.length?`<button ${act('retry')} class="subtle">${icon('restart',18)} Practice ${count(f.retry.length,'tricky fact')}</button>`:''}
        <button ${act('start')} class="primary">Play again ${icon('arrow',20)}</button>
        <button ${act('setup')} class="link">Change round</button>
      </div>`;
      return;
    }
    board.innerHTML=`
      <div class="level-row"><button class="link" ${act('pause')}>${icon('pause',18)}Pause</button>
        ${teachButton()}
        <b class="flash-progress">${f.timed?`${icon('clock',22)} <span id="seconds">${seconds()}</span>s · ${f.count} correct`:`${Math.min(f.count+1,f.limit)} / ${count(f.limit,'fact')}`}</b>
      </div>
      <div class="flash-game">
        <div class="paper"><div class="equation">${[q.a,q.op,q.b,'='].map(token).join('')}<span class="slot ${f.correct?'good':f.wrong?'wrong':''}">${f.input||'?'}</span></div></div>
        <div class="fact-message">${f.correct ? `Great work! +5 XP &nbsp; ${q.explanation}` : f.wrong?q.hint:f.empty?'Type your answer first.':f.timed&&f.count?'Nice! +5 XP · Keep going!':'Use the keypad or type your answer.'}</div>
        <div class="keypad">${[1,2,3,4,5,6,7,8,9,'help',0,'erase'].map(n=>`<button ${act('key',n)} ${f.correct?'disabled':''} ${n==='help'?'aria-label="Hint"':n==='erase'?'aria-label="Backspace"':''}>${n==='help'?icon('hint'):n==='erase'?icon('erase'):n}</button>`).join('')}</div>
        <button ${act('fact')} class="primary">${f.correct?(f.count===f.limit?'Finish round':'Next fact')+icon('arrow'):icon('check')+'Check answer'}</button>
      </div>`;
  }

  function key(n) {
    const f=flash;
    if (f.done || f.correct) return;
    if (n==='help') return popup('Pip’s hint',`<p>${f.q.hint}</p>${f.miss?`<p>${f.q.explanation}</p>`:''}${teachButton()}<button class="primary" ${act('close')}>I’ll try it</button>`);
    if (n==='erase') f.input=f.input.slice(0,-1);
    else if (f.wrong || f.input==='0') f.input=n;
    else if (f.input.length<3) f.input+=n;
    f.empty=false; f.wrong=false;
    flashView();
    board.querySelector(`[data-value="${n}"]`).focus({preventScroll:true});
    speak(f.input || 'Empty');
  }
  function submitFact() {
    const f=flash;
    if (f.done) return;
    if (f.timed && seconds()<=0) return endFlash();
    if (f.correct) {
      PipAudio.stop();
      if (f.count===f.limit) return endFlash();
      nextFact();
    } else if (!f.input) f.empty=true;
    else if (+f.input===f.q.answer) {
      f.count++;
      f.correct=true;
      if (!f.miss) f.first++;
      award(f.q.op,!f.miss);
      header(); side();
      if (f.timed) nextFact();
    } else {
      if (!f.miss) f.retry.push(f.q);
      f.miss=true;
      f.wrong=true;
      PipCoach.mistake();
    }
    flashView();
    speak($('.fact-message').textContent);
    $('[data-act=fact]').focus({preventScroll:true});
  }

  function pause() {
    if (!flash || flash.done || page!=='flash') return;
    popup('Round paused',`<p>${count(flash.count,'fact')} solved so far. Your XP is saved.</p>
      <div class="hint-buttons"><button class="link" ${act('setup')}>End round</button>
      <button class="primary" ${act('close')}>Resume ${icon('play',17)}</button></div>`);
  }

  function openWords(id){
    wordId=id;
    navigate('words');
  }
  function openExam(){
    if(GroveExam.isOpen())return;
    stopClock();
    PipAudio.configure({voice:false,sound:false});
    const prior=location.hash==='#exam' ? '' : location.hash;
    if(location.hash!=='#exam')history.replaceState(null,'','#exam');
    GroveExam.open(()=>{
      if(location.hash==='#exam')history.replaceState(null,'',location.pathname+location.search+prior);
      PipCoach.configure(state);
      startClock();
    });
  }
  function navigate(name) {
    stopClock();
    example=null;
    if (modal.open) modal.close();
    resetInput();
    page=name;
    showChallengeMap=name==='challenge';
    if (name==='learn' && state.current>=boundary) ensureSession(state.lastLevel ?? 0);
    paint(true);
    startClock();
  }

  function actOn(name,val,button) {
    switch(name) {
      case 'exam':openExam();break;
      case 'convert-again':lessonView();break;
      case 'convert':
        PipAudio.stop();
        if(converted.delete(val)) lessonView();
        else MixedDrag.open(val,result=>{converted.set(val,result);lessonView();});
        break;
      case 'manual':
        PipAudio.stop();
        MixedDrag.entry(value=>{picked=value;check();});break;
      case 'words':openWords(val);break;
      case 'learn': case 'flash': case 'challenge': case 'rewards':
        navigate(name); break;
      case 'levels':
        popup('Choose a level',`<div class="entries">${entries(0,boundary)}</div>`); break;
      case 'lesson': case 'replay':
        pickLesson(+val,name==='replay'); break;
      case 'choice': choose(+val); break;
      case 'slide': {
        const r=button.getBoundingClientRect();
        slide({x:r.left+r.width/2,y:r.top+r.height/2});
        break;
      }
      case 'undo': undo(); break;
      case 'check': check(); break;
      case 'next': next(); break;
      case 'hint': hint=0; guidance(); break;
      case 'pip-example':
      case 'teach': teach(); break;
      case 'library': teach(true); break;
      case 'homework': teach('homework'); break;
      case 'equations': tryExample(12); break;
      case 'examples': examples(); break;
      case 'model': {
        const q=puzzle();
        popup('Move time',`<p>${q.story} ${q.prompt}</p>${storyDemo(q)}
          <button ${act('close')} class="primary">Back to the puzzle ${icon('arrow',19)}</button>`);
        PipAudio.say(q.model.type==='chase'?'speed':'gain');
        break;
      }
      case 'more': hint++; guidance(); break;
      case 'explain': guidance(true); break;
      case 'wear': wear(val); break;
      case 'quest': showQuest(); break;
      case 'stats': showStats(); break;
      case 'settings': settings(); break;
      case 'setting':
        state[val]=!state[val];
        button.setAttribute('aria-checked',String(state[val]));
        document.body.classList.toggle('still',state.reduced);
        PipCoach.configure(state);
        if (val==='sound') pop();
        if (val==='voice' && state.voice) PipAudio.say('hello');
        save(); break;
      case 'how':
        popup('How to play',`<h3>Picture algebra</h3>
        <p>Matching pictures stand for the same number. Drag a picture onto another to group them. Tap the level name to change lessons.</p>
        <h3>Word problems</h3><p>Read the highlighted words, explore the picture, then tap or drag a matching piece into the equation. Try a warm-up for a simpler example.</p>
        <h3>Moving equations</h3><p>Drag the purple piece along an arrow or tap it. Tap Why? to see how doing the same thing to both sides keeps them equal. You can drag pieces back or use Undo.</p>
        <p>When you see two arrows, either move works! In 8(x − 11), slide 8 onto the group to multiply both parts by 8. Slide it across the equals sign to divide both sides by 8. After solving, tap Compare ways.</p>
        <p>Tap any of the three division pictures to change how the equation looks. The numbers stay the same. Try Challenges → Move the equation.</p>
        <h3>Picture lessons</h3><p>Choose Teach me to see your puzzle in pictures. Drag the pieces one step at a time, or press Show me to watch. All lessons opens the library.</p>
        <h3>Challenges</h3><p>Practice word problems, fractions and equations. Look in Hint for an example or a model you can move.</p>
        <h3>Flash Facts</h3><p>Pick your operations. A sprint lasts 60 seconds. Choose 10 facts to play without a timer.</p>
        <h3>Rewards</h3><p>Earn XP to dress up Pip. You can always try again, and a wrong answer never costs XP.</p>`); break;
      case 'close': closePopup(); break;
      case 'difficulty': case 'op': case 'timed': {
        const f=state.facts;
        if (name==='op') {
          if (!f.ops.includes(val)) f.ops.push(val);
          else if (f.ops.length>1) f.ops=f.ops.filter(v=>v!==val);
          else {
            speak('Choose at least one operation.');
            return;
          }
        } else if (name==='timed') f.timed=val==='yes';
        else f.difficulty=val;
        save(); flashSetup();
        board.querySelector(`[data-act="${name}"][data-value="${val}"]`).focus({preventScroll:true});
        break;
      }
      case 'start': case 'retry': startFlash(name==='retry'); break;
      case 'key': key(val); break;
      case 'fact': submitFact(); break;
      case 'pause': pause(); break;
      case 'setup':
        stopClock(); flash=null; navigate('flash'); break;
    }
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('button[data-act]');
    if (button && !button.disabled) actOn(button.dataset.act,button.dataset.value,button);
  });
  modal.addEventListener('cancel',event=>{ event.preventDefault(); closePopup(); });
  modal.addEventListener('click',event=>{
    if (event.target!==modal) return;
    const b=modal.getBoundingClientRect();
    if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) closePopup();
  });

  const clearDrag=GroveMat.bind(board,{
    deliver(i,origin) {
      if(i===null) return slide(origin);
      choose(i);
      GroveMat.land(board,origin);
    },
    miss(isTerm) {
      const message=isTerm?'Drop on the blue outline, or tap the purple piece.':
        'Drop on the answer box, or tap your choice.';
      const label=board.querySelector('.instruction span');
      if(label) label.textContent=message;
      speak(message);
    }
  });
  document.addEventListener('keydown',e=>{
    if (document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
    if(document.body.classList.contains('on-equation'))return;
    if (page==='flash' && flash && !flash.done) {
      if (e.key==='Escape') {
        e.preventDefault();
        pause();
        return;
      }
      if (/^\d$/.test(e.key) || e.key==='Backspace') {
        e.preventDefault();
        key(e.key==='Backspace'?'erase':e.key);
      } else if (e.key==='Enter' && (!e.target.closest('button') || e.target.closest('[data-act=key]'))) {
        e.preventDefault(); submitFact();
      }
    } else if ((page==='learn' || page==='challenge') && !showChallengeMap && !session().done) {
      if (e.key==='Enter' && (!e.target.closest('button') || (picked!==null && e.target.closest('.tile[aria-pressed=true]')))) {
        e.preventDefault();
        if (session().solved) next();
        else check();
      } else if (/^\d$/.test(e.key) && !session().solved) {
        const list = step() ? step().choices : puzzle().choices;
        const i = list.findIndex(n => String(n) === e.key);
        if (i !== -1) choose(i);
      }
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && !modal.open && timer!==null) pause();
    if (!document.hidden) {
      refresh(state);
      if (!modal.open) { header(); side(); startClock(); }
    }
  });

  ensureSession(state.current);
  paint();
  function examples() {
    navigate('challenge');
    teach('homework');
  }
  function openLink() {
    if (location.hash==='#exam') return openExam();
    if (GroveExam.isOpen()) GroveExam.close();
    if (GroveTutor.isOpen()) return;
    if (location.hash==='#fractions') return tryExample(14);
    if (location.hash==='#words') return openWords();
    const problem=WordLessons.topics.find(t=>location.hash==='#'+t.number);
    if(problem)return openWords(problem.id);
    if (location.hash==='#homework') examples();
    if (location.hash==='#equations' || location.hash==='#example') tryExample(12);
    if (location.hash==='#example') teach();
  }
  window.addEventListener('hashchange',openLink);
  openLink();
  if(!location.hash && !state.equationIntro){
    state.equationIntro=true;save();
    tryExample(12);
  }
})();
