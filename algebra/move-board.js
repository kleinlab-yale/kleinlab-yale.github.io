// A single working equation. The equality sign stays put while the sides
// rearrange. A move takes effect on release, never on hover.
(() => {
  'use strict';
  const {initial,moves,solved,label,text,equation}=MoveMath;
  const key=pair=>pair.join('-');
  const reduced=()=>document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const modes=['÷','/','bar'];
  const formatName=['Division sign','Slash','Fraction bar'];
  const same=(a,b)=>a[0]===b[0] && a[1]===b[1];
  const center=el=>{const b=el.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};};
  let dispose=()=>{};

  function mount(board,config){
    dispose();
    const {q,id,icon,token,nav,session,onWin,notify,pop}=config;
    const first=initial(q,id);
    const independent=id===12 && !!GroveHomework.match(id,q);
    const seeExample=`<button class="teach-btn" data-act="pip-example">${icon('book',19)} See example</button>`;
    let checkpoint;
    // Photo practice is normally temporary, unlike regular lessons and stories.
    // Keep unfinished moves in this tab when Safari reloads the page.
    const practice=config.example && independent && location.hash==='#equations'?'mathGrove135e':null;
    if(practice && !session.work)try{
      const saved=JSON.parse(sessionStorage.getItem(practice));
      if(saved?.work?.length && JSON.stringify(saved.work[0].sides)===JSON.stringify(first)){
        session.work=saved.work;
        session.notation=saved.notation;
        session.misses=saved.misses;
      }
    }catch{}
    const history=session.work ??= [{sides:first}];
    function save(){
      config.save();
      if(practice)try{
        if(session.solved || history.length===1)sessionStorage.removeItem(practice);
        else sessionStorage.setItem(practice,JSON.stringify({work:history,notation:session.notation,misses:session.misses}));
      }catch{}
    }
    const current=()=>history.at(-1).sides;
    const $=s=>board.querySelector(s);
    const all=s=>Array.from(board.querySelectorAll(s));
    const piece=pair=>$('[data-atom="'+key(pair)+'"]');
    const spread=()=>history.at(-1).spread;
    // A distribution is one algebraic rewrite but two separate gestures.
    // Keep the original equality until the last term has received a copy.
    function canMove(){
      return moves(current()).flatMap(m=>{
        if(m.kind!=='distribute')return spread()?[]:[m];
        return [0,1].filter(term=>term!==spread()?.hit).map(term=>({...m,term}));
      });
    }
    const targetFor=move=>move.kind==='distribute'?$('[data-spread="'+move.term+'"]'):
      move.sign?$('[data-side="'+move.to[0]+'"]'):piece(move.to);
    let drag, demo, showingWhy=false, timer, focusMove, busy=false;
    const symbol=()=>session.notation || 'bar';
    const hasDivision=sides=>sides.some(parts=>parts.some(t=>t.op==='÷'));
    const group=t=>t.kind==='group';
    const signed=(t,s)=>s?'<span class="eq-sign">'+s+'</span>':'';
    function content(t) {
      if(group(t))return '<span class="eq-group">('+t.items.map(a=>signed(a,a.op)+content(a)).join(' ')+')</span>';
      if(t.kind==='multiple')return (t.n>1?String(t.n):'')+token('x');
      if(t.kind==='variable'||t.kind==='known')return token(t.name);
      return String(t.n);
    }
    function side(parts,idx,mode,available=null) {
      const bar=mode==='bar' && parts[1]?.op==='÷';
      const atom=(t,i)=>{
        const implicit=t.op==='⋅' && parts[i-1]?.kind==='number' &&
          (group(t) || t.kind==='variable' && t.name==='x');
        const glued=implicit?' eq-adjacent':'';
        const op=implicit?'':t.op==='÷'?(bar?'':mode):t.op;
        const inside=signed(t,op)+content(t);
        if(!available) return '<span class="eq-literal'+glued+'">'+inside+'</span>';
        if(available.some(m=>m.kind==='distribute'&&same(m.to,[idx,i]))){
          const pads=t.items.map((term,j)=>{
            const used=spread()?.hit===j;
            const name=(term.op?term.op+' ':'')+label(term);
            return `<button data-spread="${j}" ${used?'disabled':''}
              aria-label="${used?'Already multiplied':'Multiply '+parts[0].n+' by'} ${name}">${signed(term,term.op)+content(term)}</button>`;
          });
          return `<span class="eq-piece eq-terms${glued}" data-atom="${idx}-${i}">(${pads.join('')})</span>`;
        }
        const actions=available.filter(move=>same(move.from,[idx,i]));
        // Tapping either landing pad also performs the corresponding drag.
        // An alternate movable term keeps its own tap unless it is a choice.
        const landing=available.find(move=>same(move.to,[idx,i]) &&
          (move.kind==='distribute'||(!actions.length && move===available[0])));
        const main=same(available[0]?.from||[],[idx,i]);
        const role=main?' main-piece':actions.length?' alt-piece':'';
        const tap=landing?' data-landing="'+available.indexOf(landing)+'"':'';
        const button=actions.length||landing;
        const tag=button?'button':'span';
        const select=actions.some(m=>m.kind==='distribute');
        const name=select?'Select '+label(t):landing?landing.cue.replace('Drag','Move'):'Move '+label(t);
        return `<${tag} class="eq-piece${role}${glued}${!actions.length&&landing?' eq-pad':''}" data-atom="${idx}-${i}"${tap} ${button?'aria-label="'+name+'"':''}${select?' aria-pressed="false"':''}>${inside}</${tag}>`;
      };
      const items=parts.map(atom);
      if(bar)items.splice(0,2,'<span class="eq-stack"><span>'+items[0]+'</span><span>'+items[1]+'</span></span>');
      return items.join('');
    }
    const mini=(sides,mode)=>side(sides[0],0,mode)+'<span class="eq-sign">=</span>'+side(sides[1],1,mode);
    function forms(sides){
      return `<div class="eq-forms" role="group" aria-label="Three ways to write the same division">
        ${modes.map((m,i)=>`<button data-format="${m}" aria-label="${formatName[i]}" aria-pressed="${m===symbol()}">${mini(sides,m)}</button>`).join('')}
        </div>`;
    }
    function guide(move){
      if(!move)return '';
      const term=current()[move.from[0]][move.from[1]];
      if(group(term) && move.sign==='⋅')return 'Drag '+label(term)+' onto '+label(current()[move.to[0]][0])+', or tap the group.';
      return move.cue;
    }
    const dot=icon('tap',23);
    const product=sides=>sides?.find(a=>a[0].kind==='number' && a[1]?.kind==='group' && a[1].op==='⋅');
    function expansion(pair){
      if(!pair)return '';
      const n=pair[0].n, [variable,t]=pair[1].items;
      if(variable.name!=='x'||!['+','−'].includes(t.op))return '';
      const x=token('x');
      return `<div class="eq-dist"><strong>Distributive property</strong>
        Multiply both parts inside by ${n}. Keep the ${t.op==='−'?'minus':'plus'} sign.
        <div class="eq-proof-line"><span><b>${n}</b>${content(pair[1])}</span> =
        <span><b>${n}</b> ⋅ ${x}</span> ${t.op} <span><b>${n}</b> ⋅ ${t.n}</span> =
        <span>${n}${x} ${t.op} ${n*t.n}</span></div></div>`;
    }
    function routes(available){
      if(spread())return '';
      const distribute=available.find(m=>m.kind==='distribute');
      if(!distribute)return '';
      const divide=available.find(m=>m.sign==='÷' && same(m.from,distribute.from));
      const n=current()[distribute.from[0]][0].n;
      const choices=[divide,distribute].sort((a,b)=>a.to[0]-b.to[0]);
      return `<div class="eq-routes">${choices.map(m=>{
        const path=m===distribute?'distribute':'divide';
        const name=m===distribute?'Distribute '+n:'Divide by '+n;
        return `<button data-route="${path}"><strong>${name}${session.paths?.[path]?' ✓':''}</strong>
          ${m===distribute?'<span class="eq-each">Multiply each part</span>':
            '<span class="eq-before">'+mini(m.after,'÷')+'</span>'}</button>`;
      }).join('')}</div>`;
    }
    function spreadNote(pair){
      const n=pair[0].n, hit=spread().hit;
      if(hit===null)return '<div class="eq-message">Start with either part. Tap it or drag '+n+' onto it.</div>';
      const part=pair[1].items[hit];
      const input=hit?'('+signed(part,part.op)+content(part)+')':token('x');
      const result=hit?signed(part,part.op)+String(n*part.n):n+token('x');
      return `<div class="eq-products" role="status">${n} ⋅ ${input} = <strong>${result}</strong></div>`;
    }
    // Build the two short examples from the same legal moves as the board.
    function recap(){
      const fork=product(first)?first:moves(first)[0]?.after;
      if(!fork)return '';
      const options=moves(fork),pair=product(fork);
      const spread=options.find(m=>m.kind==='distribute');
      if(!spread || !pair)return '';
      const n=pair[0].n;
      const column=(move,title)=>{
        const lines=[];
        for(let i=0;move && i<6;i++){
          const state=move.after;
          lines.push('<div class="eq-before">'+mini(state,'÷')+'</div>');
          move=moves(state)[0];
        }
        return '<div><strong>'+title+'</strong>'+lines.join('')+'</div>';
      };
      return `<div class="eq-compare">
        <strong>Both ways keep the two sides equal.</strong>
        <div class="eq-before">${mini(fork,'÷')}</div>
        <div class="eq-columns">${column(options[0],'Divide by '+n)}${column(spread,'Distribute '+n)}</div></div>`;
    }
    function instruction(move){
      if(!move)return 'The letter is on its own!';
      const from=current()[move.from[0]][move.from[1]];
      if(group(from) && move.sign==='⋅')return 'Everything below the bar moves together.';
      if(move.sign) return move.why;
      if(from.kind==='known')return 'Use the first clue to replace the matching picture.';
      if(from.kind==='group')return q.model?'Subtract to find the change each minute.':'Tap the group to simplify it.';
      if(from.kind==='variable')return 'Matching pictures have the same value.';
      if(from.kind==='multiple')return 'Subtract the matching x terms.';
      return 'Bring the numbers together to calculate.';
    }
    function why(){
      const m=canMove()[0];
      const record=history.at(-1);
      const before=history.at(-2)?.sides;
      const after=current();
      if(!m && !before)return '';
      if(spread() || (canMove().some(m=>m.kind==='distribute') && !record.law)){
        return '<div class="eq-proof">The number outside multiplies each part inside the parentheses. Keep the sign with its number.</div>';
      }
      if(independent && !record.law && m && solved(m.after))return '';
      const selected=record.law?record:{law:m?.why,after:m?.after,sign:m?.sign,from:m?.from};
      if(!selected.law)return '';
      const old=record.law?before:after;
      const next=record.law?after:selected.after;
      const t=selected.from && old?.[selected.from[0]][selected.from[1]];
      let proof='';
      if(selected.sign && t) {
        const change='<b>'+selected.sign+' '+content(t)+'</b>';
        const extend=(parts,idx)=> (['÷','⋅'].includes(selected.sign)&&parts.some(t=>t.op==='+'||t.op==='−')?'('+side(parts,idx,'÷')+')':side(parts,idx,'÷'))+change;
        proof='<div class="eq-proof-line">'+extend(old[0],0)+' = '+extend(old[1],1)+'</div>';
      }
      return `<div class="eq-proof"><div>${selected.law}</div>
        <div class="eq-proof-line">${mini(old,'÷')}</div>${proof}
        <div class="eq-proof-line">${mini(next,'÷')}</div>
        ${record.route==='distribute'?expansion(product(old)):''}</div>`;
    }
    // Keep the final calculation on the mat until the learner supplies x.
    // This catches either route, swapped sides, and drags in either direction.
    function askForX(move){
      PipCoach.cue('last',true);
      checkpoint={move,input:'',wrong:false};
      const sides=current();
      const [a,b]=sides.find(side=>side.length===2);
      checkpoint.hint=b.op==='÷' ? `What number times ${b.n} makes ${a.n}?` :
        'Make a ten first. Move one from 11 to 9, then add the two groups.';
      showingWhy=false;
      focusMove=null;
      board.innerHTML=`
        <div class="eq-head">${nav}
          <div class="eq-history">
            <button data-action="undo">${icon('back',19)} Back to equation</button>
            <button data-action="reset" aria-label="Start over">${icon('restart',18)} <span>Start over</span></button>
          </div>
        </div>
        <section class="eq-mat eq-checkpoint" aria-label="Finish the calculation">
          <div class="eq-question">
            <h1>What is ${token('x')}?</h1>
            <div class="eq-live" aria-label="${equation(sides)}">${mini(sides,symbol())}</div>
            <div class="eq-entry">${token('x')} = <output aria-label="Your answer">?</output></div>
            <div class="eq-message" role="status">Use the keypad or type your answer.</div>
          </div>
          <div class="eq-keys">
            <div class="keypad">${[1,2,3,4,5,6,7,8,9,'help',0,'erase'].map(n=>
              `<button data-answer="${n}" ${n==='help'?'aria-label="Hint"':n==='erase'?'aria-label="Backspace"':''}>${n==='help'?icon('hint'):n==='erase'?icon('erase'):n}</button>`).join('')}</div>
            <button class="primary" data-answer="check" disabled>${icon('check')} Check answer</button>
          </div>
        </section>
        <div class="eq-foot">${seeExample}</div>`;
      board.focus({preventScroll:true});
      notify(equation(sides)+'. What is x?');
    }
    function answer(key){
      const c=checkpoint, message=$('.eq-message');
      if(key==='help'){
        message.textContent=c.hint;
        return;
      }
      if(key==='check'){
        if(!c.input || c.wrong)return;
        if(Number(c.input)===Number(q.answer)){
          checkpoint=null;
          return commit(c.move,null,true);
        }
        c.wrong=true;
        session.misses++;
        save();
        message.textContent='Try again. '+c.hint;
        window.PipCoach?.mistake();
      } else {
        if(key==='erase')c.input=c.input.slice(0,-1);
        else if(c.wrong || c.input==='0')c.input=key;
        else if(c.input.length<3)c.input+=key;
        c.wrong=false;
        $('output').textContent=c.input || '?';
        message.textContent='';
      }
      $('output').classList.toggle('wrong',c.wrong);
      $('[data-answer="check"]').disabled=!c.input || c.wrong;
    }
    function keydown(e){
      if(!checkpoint || e.altKey || e.metaKey || e.ctrlKey || e.repeat || document.querySelector('dialog[open]'))return;
      const key=e.key;
      if(/^\d$/.test(key))answer(key);
      else if(key==='Backspace')answer('erase');
      else if(key==='Escape')$('[data-action="undo"]').click();
      else if(key==='Enter' && (!e.target.closest('button') || e.target.closest('[data-answer]')))answer('check');
      else return;
      e.preventDefault();
    }
    function render(origin) {
      clearTimeout(timer);
      const sides=current(),last=history.at(-1),prev=history.at(-2);
      const available=canMove(),guideMove=available[0],done=solved(sides);
      const division=hasDivision(sides);
      const line=spread()?'distribute':PipCoach.equation(sides,guideMove,q);
      PipCoach.cue(line);
      const pair=product(sides),choices=routes(available);
      const fork=!!choices||!!spread();
      const remaining=spread()&&pair[1].items[guideMove.term];
      const prompt=choices?'Drag '+pair[0].n+' across, or onto each part inside.':
        spread()?.hit===null?'Drag '+pair[0].n+' onto each part.':
        remaining?'Now drag '+pair[0].n+' onto '+remaining.op+label(remaining)+'.':guide(guideMove);
      const again=done && history.some(h=>h.route);
      const compare=again && session.paths?.distribute;
      const both=session.paths?.divide && session.paths?.distribute;
      const varName=q.fruit==='x'?'x':q.model?'minutes':label({name:q.fruit,kind:'variable'});
      const top=pair?`<div class="eq-form-label">${pair[0].n} multiplies the whole group</div>
        <div class="eq-before"><span>${pair[0].n}${content(pair[1])}</span> = ${pair[0].n} ⋅ ${content(pair[1])}</div>`:
        division?`<div class="eq-form-label">Same equation, three ways · Tap to switch</div>${forms(sides)}`:
        prev?`<div class="eq-form-label">Before your move</div><div class="eq-before">${mini(prev.sides,symbol())}</div>`:
        id===6?`<div class="eq-form-label">First clue</div><div class="eq-before">${q.rows[0].map(token).join('')}</div>`:
        `<div class="eq-start">Get ${q.model?'the minutes':q.fruit==='x'?'x':'one '+varName} by itself.</div>`;
      const end=done?'<div class="eq-finished">'+icon('star',28)+' '+(q.fruit==='x'?'x':q.model?'Time':token(q.fruit))+' = '+q.answer+(q.model?' minutes':q.seed?' '+q.unit:'')+'</div>':'';
      const explain=done?(both?'Two ways, same answer! ':'')+q.explanation:division&&history.length===1&&id===12?
        (symbol()==='bar'?'The bar means divide by everything underneath.':'Divide by the whole group in parentheses.'):
        last.sign==='⋅' && prev && group(prev.sides[last.from[0]][last.from[1]]) ?
          'Multiplying both sides by '+label(prev.sides[last.from[0]][last.from[1]])+' undoes the division.':
          last.law || instruction(guideMove);
      board.innerHTML=`
        <div class="eq-head">${nav}
          <div class="eq-history">
            <button data-action="undo" ${!prev?'disabled':''}>${icon('back',19)} Undo</button>
            <button data-action="reset" aria-label="Start over">${icon('restart',18)} <span>Start over</span></button>
          </div>
        </div>
        ${q.model?`<div class="eq-story">${q.story} ${q.prompt}</div>`:''}
        ${config.context||''}
        <div class="eq-top">${top}</div>
        <section class="eq-mat${fork?' eq-fork':''}" aria-label="Equation playground">
          ${done?end:`<h1>${prompt}</h1>`}
          <div class="eq-stage">
            <div class="eq-live" aria-label="${equation(sides)}">
              <div class="eq-half" data-side="0">${side(sides[0],0,symbol(),available)}</div>
              <button class="eq-equals" data-action="flip" aria-label="Swap the sides of the equation">=</button>
              <div class="eq-half" data-side="1">${side(sides[1],1,symbol(),available)}</div>
            </div>
            <svg class="eq-trail" aria-hidden="true"><path/><path/></svg>
            ${fork?'<svg class="eq-trail eq-branch" aria-hidden="true"><path/><path/></svg>'.repeat(2):''}
          </div>
          ${spread()?spreadNote(pair):choices || `<div class="eq-message" role="status">${done?icon('check',22):last.sign?`<span class="eq-turn">${last.intro} → ${last.sign}</span>`:dot}<span>${explain}</span></div>`}
          ${again?`<button class="eq-retry" data-action="other">${icon('restart',18)} ${both?'Explore again':'Try the other way'}</button>`:''}
        </section>
        ${showingWhy?compare?recap():why():''}
        <div class="eq-foot">
          <button class="subtle" data-action="why" aria-expanded="${showingWhy}">${icon('hint',21)} ${showingWhy?'Hide steps':compare?'Compare ways':'Why?'}</button>
          <button class="link" data-action="flip">${icon('restart',18)} Swap sides</button>
          ${independent?seeExample:config.lessonButton||`<button class="link" data-act="teach">${icon('book',19)} Teach me</button>`}
          ${q.model?`<button class="link" data-act="model">Move time</button>`:''}
          ${done?config.nextButton||`<button class="primary" data-act="next">${config.example?'More puzzles':session.index===4?'Finish lesson':'Next puzzle'} ${icon('arrow',20)}</button>`:
          independent?'':`<button class="teach-btn" data-action="show">${icon('play',17)} Show one move</button>`}
        </div>`;
      if(guideMove) mark(guideMove);
      else fit();
      if(origin && !reduced()){
        const landed=origin.target?piece(origin.target):$('.eq-live');
        if(landed){
          const pt=center(landed);
          landed.animate?.([{transform:'translate('+(origin.x-pt.x)+'px,'+(origin.y-pt.y)+'px) scale(.9)',background:'#c0f7d8'},
            {transform:'translate(0,0) scale(1.06)',background:'#b6f0d0',offset:.68},{transform:'none'}],{duration:530,easing:'ease-out'});
        }
      }
      if(showingWhy) $('.eq-foot')?.scrollIntoView({block:'nearest'});
    }

    function mark(move) {
      focusMove=move;
      const stage=$('.eq-stage'),live=$('.eq-live');
      if(!live)return;
      all('.eq-destination,.eq-near,.eq-option').forEach(el=>el.classList.remove('eq-destination','eq-near','eq-option'));
      const from=piece(move.from);
      const target=targetFor(move);
      target.classList.add('eq-destination');
      const branches=all('.eq-branch');
      const others=branches.length && !drag && !busy?
        canMove().filter(m=>m.kind==='distribute' && same(m.from,move.from) && m.term!==move.term):[];
      branches.forEach((branch,i)=>{
        branch.style.display=others[i]?'':'none';
        if(others[i])targetFor(others[i]).classList.add('eq-option');
      });
      fit();
      trail(from,target,stage,$('.eq-trail'));
      others.forEach((m,i)=>trail(from,targetFor(m),stage,branches[i]));
    }
    function fit(){
      const line=$('.eq-live');
      if(!line)return;
      line.style.removeProperty('font-size');
      for(let i=0;i<3;i++){
        const max=($('.eq-stage').clientWidth-$('.eq-equals').offsetWidth)/2-parseFloat(getComputedStyle(line).gap)-9;
        const width=Math.max(...all('.eq-half').map(el=>el.scrollWidth));
        if(width<=max)break;
        const size=parseFloat(getComputedStyle(line).fontSize);
        line.style.fontSize=Math.max(13,size*(max-3)/width)+'px';
      }
    }
    function trail(a,z,stage,svg){
      const box=stage.getBoundingClientRect(),x=center(a).x-box.left,x2=center(z).x-box.left;
      const y=a.getBoundingClientRect().bottom-box.top+10, y2=z.getBoundingClientRect().bottom-box.top+10;
      const dip=Math.min(40,Math.abs(x2-x)*.27);
      const [line,tip]=svg.querySelectorAll('path');
      if(Math.abs(x2-x)<5){
        const sign=a.closest('[data-side]').dataset.side==='0'?-1:1;
        const sx=x+sign*(a.offsetWidth/2+9),ex=x2+sign*(z.offsetWidth/2+9);
        const sy=center(a).y-box.top,ey=center(z).y-box.top;
        const dx=sign*Math.min(52,Math.min(sx,box.width-sx));
        line.setAttribute('d',`M${sx},${sy} C${sx+dx},${sy} ${ex+dx},${ey} ${ex},${ey}`);
        tip.setAttribute('d',`M${ex+sign*9},${ey-6} L${ex},${ey} L${ex+sign*9},${ey+6}`);
        return;
      }
      const bottom=Math.min(box.height-4,Math.max(y,y2)+dip);
      line.setAttribute('d',`M${x},${y} C${x},${bottom} ${x2},${bottom} ${x2},${y2+1}`);
      tip.setAttribute('d',`M${x2-6},${y2+9} L${x2},${y2} L${x2+6},${y2+9}`);
    }
    function beginSpread(hit=null){
      history.push({sides:current(),spread:{hit}});
      showingWhy=false;
      PipAudio.stop();pop();save();render();
      if(hit===null)PipAudio.say('distribute');
      notify($('.eq-mat h1').textContent);
    }
    function commit(move,pt,checked=false){
      if(!move)return;
      if(move.kind==='distribute' && spread()?.hit==null)return beginSpread(move.term);
      if(independent && !checked && solved(move.after))return askForX(move);
      const [s,i]=move.from;
      const original=current()[s][i];
      const target=move.sign?[1-s,move.after[1-s].findIndex(t=>t.kind===original.kind && label(t)===label(original) && t.op===move.sign)]:[s,0];
      const atChoice=canMove().some(m=>m.kind==='distribute' && same(m.from,move.from));
      const route=atChoice ? move.kind==='distribute'?'distribute':'divide' : undefined;
      history.push({sides:move.after,law:move.why,sign:move.sign,intro:move.intro,from:move.from,route});
      if(history.length>65){history.splice(1,1);history[1]={sides:history[1].sides};}
      showingWhy=false;
      if(solved(current())){
        const path=history.slice().reverse().find(h=>h.route)?.route;
        if(path)(session.paths??={})[path]=true;
      }
      PipAudio.stop();
      if(solved(current())) {
        if(!session.solved)onWin();
        else PipCoach.praise();
      } else {
        pop();
        if(route==='distribute')PipAudio.say('distribute');
        else if(route==='divide')PipAudio.say('divide');
        else if(move.sign==='⋅' && group(original) && product(current()))PipAudio.say(canMove().some(m=>m.kind==='distribute')?'fork':'multiply');
        else if(move.sign==='+'||move.sign==='−')PipAudio.say(move.sign==='+'?'add':'subtract');
      }
      save();
      render(pt && {...pt,target:target[1]===-1?[1-s,0]:target});
      notify(equation(current()));
    }
    function cancel(){
      clearTimeout(timer);
      demo?.remove();
      demo=null;
      all('.eq-lift').forEach(el=>el.classList.remove('eq-lift'));
      busy=false;
      if(drag){
        drag.el.classList.remove('eq-lift');
        drag=null;
      }
      $('.eq-mat')?.classList.remove('eq-moving');
      all('.eq-near').forEach(e=>e.classList.remove('eq-near'));
    }
    function ghostOf(el){
      const copy=document.createElement('div');
      copy.className='eq-flying';
      copy.setAttribute('aria-hidden','true');
      copy.style.fontSize=getComputedStyle(el).fontSize;
      document.body.append(copy);
      return copy;
    }
    function ghostText(move,across) {
      const atom=current()[move.from[0]][move.from[1]];
      return signed(atom,across?move.sign:move.intro || atom.op)+content(atom);
    }
    function fly(move){
      if(!move || busy)return;
      if(!reduced())busy=true;
      mark(move);
      const el=piece(move.from),dest=$('.eq-destination');
      const a=center(el),z=center(dest);
      if(reduced())return commit(move,z);
      demo=ghostOf(el);
      demo.innerHTML=ghostText(move,false);
      el.classList.add('eq-lift');
      dest.classList.add('eq-near');
      const frame=(t)=>'translate('+(a.x+(z.x-a.x)*t)+'px,'+(a.y+(z.y-a.y)*t-Math.sin(Math.PI*t)*32)+'px) translate(-50%,-50%)';
      const flight=demo.animate(Array.from({length:11},(_,i)=>({transform:frame(i/10)})),{duration:840,easing:'ease-in-out',fill:'forwards'});
      timer=setTimeout(()=>{if(demo)demo.innerHTML=ghostText(move,!!move.sign);},400);
      flight.onfinish=()=>{
        if(!isLive()||!busy)return;
        cancel();
        commit(move,z);
      };
    }
    const isLive=()=>!!$('.eq-live');
    function start(e){
      if(!isLive())return;
      if(drag||!e.isPrimary||busy){e.preventDefault();return;}
      justDragged=false;
      const el=e.target.closest('[data-atom]');
      if(!el)return;
      const pair=el.dataset.atom.split('-').map(Number);
      const allMoves=canMove();
      const options=allMoves.filter(m=>same(m.from,pair));
      const reverse=allMoves.find(m=>!m.sign && m.kind!=='distribute' && same(m.to,pair));
      if(reverse) options.push({...reverse,from:pair,to:reverse.from});
      if(!options.length)return;
      drag={el,options,id:e.pointerId,x:e.clientX,y:e.clientY};
      (e.target.closest('[data-spread]')||el).setPointerCapture(e.pointerId);
    }
    function update(e) {
      if(!drag||e.pointerId!==drag.id)return;
      const {el,x,y,options}=drag;
      if(!demo && Math.hypot(e.clientX-x,e.clientY-y)<6)return;
      if(!demo) {
        demo=ghostOf(el);
        el.classList.add('eq-lift');
        $('.eq-mat').classList.add('eq-moving');
      }
      const split=center($('.eq-equals')).x;
      const across=options[0].from[0]===0?e.clientX>split:e.clientX<split;
      let move=options.find(m=>!!m.sign===across)||options[0];
      const card=options.some(m=>m.kind==='distribute') &&
        document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-route]')?.dataset.route;
      if(card==='divide')move=options.find(m=>m.sign==='÷');
      if(card==='distribute'||move.kind==='distribute'){
        const distance=m=>Math.abs(e.clientX-center(targetFor(m)).x);
        move=options.filter(m=>m.kind==='distribute').sort((a,b)=>distance(a)-distance(b))[0];
      }
      if(move!==drag.preview) {
        mark(move);
        drag.preview=move;
      }
      const pad=$('.eq-destination');
      const bounds=pad.getBoundingClientRect();
      const stage=$('.eq-stage').getBoundingClientRect();
      const above=e.clientY>stage.top-35&&e.clientY<stage.bottom+35;
      const padding=move.kind==='distribute'||move.kind==='factor'?4:28;
      const near=e.clientX>=bounds.left-padding&&e.clientX<=bounds.right+padding &&
        e.clientY>=bounds.top-26&&e.clientY<=bounds.bottom+35;
      const ok=card ? (move.sign==='÷' && card==='divide' || move.kind==='distribute' && card==='distribute') :
        above && e.clientX>=stage.left-16 && e.clientX<=stage.right+16 && (move.sign?across:near);
      drag.landing=ok?move:null;
      drag.routeOnly=card==='distribute';
      pad.classList.toggle('eq-near',ok);
      demo.innerHTML=ghostText(move,!!move.sign && ok);
      demo.classList.toggle('eq-flipped',!!move.sign && ok);
      demo.style.transform='translate('+e.clientX+'px,'+(e.clientY-(e.pointerType==='touch'?29:8))+'px) translate(-50%,-50%)';
    }
    let justDragged=false;
    function drop(e){
      if(!drag||drag.id!==e.pointerId)return;
      if(e.type==='pointerup'&&!demo){drag=null;return;}
      justDragged=true;
      if(e.type==='pointerup')update(e);
      const move=e.type==='pointerup'&&drag.landing;
      const choose=move&&drag.routeOnly;
      cancel();
      if(choose)return beginSpread();
      if(move)commit(move,{x:e.clientX,y:e.clientY});
      else render();
    }
    function click(e) {
      if(!isLive()||busy||drag||justDragged&&e.detail)return;
      const el=e.target.closest('button') || e.target.closest('.eq-half.eq-destination')?.querySelector('[data-landing]');
      if(!el)return;
      if(checkpoint){
        if(el.dataset.answer)return answer(el.dataset.answer);
        if(!['undo','reset'].includes(el.dataset.action))return;
        PipAudio.stop();
        checkpoint=null;
        if(el.dataset.action==='undo')return render();
      }
      if(el.hasAttribute('data-spread')){
        return fly(canMove().find(m=>m.kind==='distribute' && m.term===Number(el.dataset.spread)));
      }
      if(el.dataset.atom) {
        if(el.hasAttribute('data-landing'))return fly(canMove()[Number(el.dataset.landing)]);
        const pair=el.dataset.atom.split('-').map(Number);
        if(canMove().some(m=>m.kind==='distribute'&&same(m.from,pair))){
          el.setAttribute('aria-pressed',String(el.classList.toggle('eq-picked')));
          return;
        }
        return fly(canMove().find(m=>same(m.from,pair)));
      }
      if(el.dataset.route){
        if(el.dataset.route==='distribute')return beginSpread();
        return fly(canMove().find(m=>m.sign==='÷'));
      }
      if(el.dataset.format){
        session.notation=el.dataset.format;
        PipAudio.say('forms');
        pop();save();render();
        $('.eq-live').animate?.([{opacity:.55},{opacity:1}],{duration:reduced()?0:270});
        return;
      }
      switch(el.dataset.action){
        case 'undo':if(history.length>1)history.pop();break;
        case 'reset':history.splice(1);break;
        case 'other':{
          const fork=history.findLastIndex(h=>h.route);
          if(fork>0)history.splice(fork);
          while(history.at(-1).spread && history.length>1)history.pop();
          break;
        }
        case 'flip':history.push({sides:current().slice().reverse(),spread:spread(),law:'Both sides are equal, so you can read them in either order.'});break;
        case 'show':{
          const options=canMove();
          const alternative=session.paths?.divide && !session.paths.distribute && options.find(m=>m.kind==='distribute');
          return fly(alternative || options[0]);
        }
        case 'why':{
          showingWhy=!showingWhy;
          render();
          if(!showingWhy) return PipAudio.stop();
          const last=history.at(-1),prior=history.at(-2)?.sides;
          const term=last.from && prior?.[last.from[0]][last.from[1]];
          const explanation=last.route==='distribute'?'distribute':
            last.sign==='⋅' && group(term)?'multiply':
            ({'+':'add','−':'subtract','÷':'divide'})[last.sign];
          PipAudio.say(spread()?'distribute':explanation || (solved(current()) && session.paths?.distribute?'fork':PipCoach.equation(current(),canMove()[0],q)));
          return;
        }
        default:return;
      }
      PipAudio.stop();
      if(el.dataset.action==='flip')PipAudio.say('swap');
      showingWhy=false;save();pop();render();notify(equation(current()));
    }
    const resize=()=>{
      if(checkpoint || !isLive())return;
      if(drag||busy){cancel();render();return;}
      if(focusMove && !solved(current()))mark(focusMove);
      else fit();
    };
    const interrupt=()=>{if(drag||busy){cancel();render();}};
    const listeners=[[board,'pointerdown',start],[board,'pointermove',update],[board,'pointerup',drop],
      [board,'pointercancel',drop],[board,'lostpointercapture',drop],[board,'click',click],
      [window,'resize',resize],[window,'blur',interrupt],[document,'visibilitychange',interrupt],[document,'keydown',keydown]];
    listeners.forEach(([el,event,handler])=>el.addEventListener(event,handler));
    // Marking a different target may change the height during a drag. Only
    // reflow when the usable width changes, e.g. iPad split view.
    let width=board.clientWidth;
    const observer=new ResizeObserver(()=>{
      if(width!==board.clientWidth){width=board.clientWidth;resize();}
    });
    observer.observe(board);
    dispose=()=>{
      listeners.forEach(([el,event,handler])=>el.removeEventListener(event,handler));
      observer.disconnect();
      cancel();
    };
    render();
    document.fonts.ready.then(()=>{if(board.contains($('.eq-stage'))&&isLive()&&$('.eq-head')===head)resize();});
    const head=$('.eq-head');
  }
  globalThis.MoveBoard={mount,leave(){dispose();dispose=()=>{};}};
})();
