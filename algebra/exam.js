// Self-contained, quiet worksheet. The current line and the entire undo
// history of each question are independent of the guided game.
(() => {
  'use strict';
  const M = ExamMath;
  const {is, negative, numeric, get, moves, solved} = M;
  const {icon} = GroveArt;
  const storage = 'mathGroveExam1';
  const pathOf = node => node.dataset.path.split('.').map(Number);
  const under = (part, parent) => parent.every((x,i)=>part[i]===x);
  const key = p => p.join('.');
  const symbol = (d, size=22) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
  const undo = symbol('M8 5 3 10l5 5M3 10h10c5 0 7 3 7 6v3');
  const redo = symbol('m16 5 5 5-5 5m5-5H11c-5 0-7 3-7 6v3');
  const intro = () => ({seed:0, index:0, format:'bar', work:{}});
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(storage));
      if (data?.work && Number.isInteger(data.seed) && data.index>=0 && data.index<12) return data;
    } catch {}
    return intro();
  }
  let state = load();
  let paper = ExamQuestions.make(state.seed);
  const question = () => paper[state.index];
  function work(i=state.index) {
    return state.work[i] ??= { index:0, history:[{sides:paper[i].sides}] };
  }
  const record = i => work(i).history[work(i).index];
  const complete = i => solved(record(i).sides) && record(i).sides.includes(paper[i].answer);
  const score = () => paper.filter((_,i)=>complete(i)).length;
  const save = () => {
    try { localStorage.setItem(storage,JSON.stringify(state)); } catch {}
  };
  const sheet = document.createElement('dialog');
  sheet.className = 'ex-sheet';
  sheet.setAttribute('aria-label','Algebra exam');
  document.body.append(sheet);
  const find = selector => sheet.querySelector(selector);
  const at = p => find('[data-path="'+key(p)+'"]');
  const grid = document.createElement('dialog');
  grid.className='ex-grid';
  grid.setAttribute('aria-labelledby','ex-grid-name');
  document.body.append(grid);
  const btn = (action, name, content, disabled=false) =>
    '<button type="button" data-ex="'+action+'" aria-label="'+name+'"'+(disabled?' disabled':'')+'>'+content+'</button>';
  const sign = v => '<span class="ex-op">'+v+'</span>';
  const parens = content => '<span class="ex-paren">(</span>'+content+'<span class="ex-paren">)</span>';
  function math(t, path, opts={}) {
    const {plus, absolute, bracket, hiddenOne} = opts;
    const neg = negative(t), minus = neg && !absolute;
    const prefix = minus ? '−' : plus ? '+' : '';
    const p = i => path.concat(i);
    let body, style='';
    if (Number.isInteger(t)) body = hiddenOne ? '' : String(Math.abs(t));
    else if (t === 'x') body = '<i>x</i>';
    else if (is(t,'+')) body = t.slice(1).map((v,i)=>math(v,p(i+1),{plus:i>0})).join('');
    else if (is(t,'*')) {
      const [,a,b]=t;
      const adjacent = numeric(a) && (b==='x' || is(b,'+'));
      // The minus sign of a negative coefficient is part of its drag area.
      const hide = adjacent && Math.abs(a)===1;
      body = math(a,p(1),{absolute,plus,hiddenOne:hide,
        bracket:is(a,'+') || is(a,'/') && state.format!=='bar',externalSign:true}) +
        (adjacent ? '' : sign('⋅')) +
        math(b,p(2),{bracket:is(b,'+') || negative(b) || !adjacent && is(b,'/') && state.format!=='bar'});
      style=' ex-product';
    } else if (is(t,'/')) {
      const [,a,b]=t, bar=state.format==='bar';
      const top=math(a,p(1),{absolute:true,bracket:!bar && is(a,'+')});
      const bottom=math(b,p(2),{bracket:!bar && (Array.isArray(b) || negative(b))});
      body = bar ? '<span class="ex-stack"><span>'+top+'</span><span>'+bottom+'</span></span>'
        : top + sign(state.format) + bottom;
      style=' ex-fraction';
    }
    if (prefix && !is(t,'*') && !opts.externalSign) body = sign(prefix)+body;
    if (bracket) body=parens(body);
    if (prefix && !is(t,'*') && opts.externalSign) body = sign(prefix)+body;
    return '<span class="ex-part'+style+'" data-path="'+key(path)+'">'+body+'</span>';
  }
  function label(t) {
    if (!Array.isArray(t)) return String(t).replace('-','−');
    const nested = (v,group=false) => is(v,'+') || group && (Array.isArray(v) || negative(v)) ?
      '('+label(v)+')' : label(v);
    if (is(t,'+')) return t.slice(1).map((v,i)=>{
      if (!i) return label(v);
      if (!negative(v)) return ' + '+label(v);
      const magnitude=M.neg(v);
      return ' − '+nested(magnitude,negative(magnitude));
    }).join('');
    if (is(t,'/')) return nested(t[1])+' ÷ '+nested(t[2],true);
    const adjacent = numeric(t[1]) && (is(t[2],'+') || t[2]==='x');
    return (adjacent && t[1]===-1?'−':nested(t[1],is(t[1],'/')))+(adjacent?'':' ⋅ ')+nested(t[2],true);
  }
  const containsDivision = t => is(t,'/') || Array.isArray(t) && t.slice(1).some(containsDivision);
  let available, drag, selected, dismissed, onExit, oldMeta;
  const band = () => sheet.querySelector('.ex-live');
  function draw() {
    clearPointer();
    select(null);
    const {sides,spreads=[]}=record(), {index:i}=state;
    const done=complete(i), last=i===paper.length-1;
    available = moves(sides);
    const labelLine = sides.map(label).join(' = ');
    const division = sides.some(containsDivision);
    const view = state.format === 'bar' ? '<span class="ex-glyph">a<span>b</span></span>' : state.format;
    const completed = score()===paper.length;
    sheet.innerHTML = '<div class="ex-page">'+
      '<div class="ex-head">'+btn('exit','Exit exam',icon('back',20)+'<span>Exit</span>')+
      btn('questions','Exam, question '+(i+1)+' of '+paper.length,
        '<b>Exam</b><span class="ex-count">'+(i+1)+' of '+paper.length+'</span>'+icon('down',16))+
      '<div class="ex-options">'+(division?btn('format','Change division notation',view):'')+
        btn('reset','Reset question',icon('restart',22),!work().index)+'</div></div>'+
      '<div class="ex-space"><div class="ex-live" role="group" aria-label="'+labelLine+'">'+
      math(sides[0],[0])+btn('swap','Swap sides','=')+math(sides[1],[1])+
      (done?'<span class="ex-tick" aria-label="Solved">'+icon('check',30)+'</span>':'')+
      '</div><div class="ex-products"></div></div>'+
      '<div class="ex-bottom">'+btn('prev','Previous question',icon('back',20)+'<span>Previous</span>',!i)+
      '<div class="ex-edits">'+btn('undo','Undo',undo+'<span>Undo</span>',!work().index)+
      btn('redo','Redo',redo+'<span>Redo</span>',work().index===work().history.length-1)+'</div>'+
      btn('next',completed?'Finish exam':last?'Review questions':'Next question',(completed?'Finish':last?'Review':'Next')+icon('right',19))+
      '</div></div>';
    for (const spread of spreads) {
      const targets=available.filter(m=>m.kind==='distribute' && key(m.from)===spread.source);
      for (const m of targets) if (spread.done.includes(m.index)) {
        at(m.to).classList.add('ex-used');
        const a=get(sides,m.from), b=get(sides,m.to);
        find('.ex-products').insertAdjacentHTML('beforeend','<span>'+label(a)+' ⋅ '+(negative(b)?'('+label(b)+')':label(b))+' = '+label(m.product)+'</span>');
      }
    }
    for (const node of sheet.querySelectorAll('.ex-part')) {
      const p=pathOf(node);
      if (!available.some(m=>key(m.from)===key(p) || key(m.to)===key(p))) continue;
      node.tabIndex=0;
      node.setAttribute('role','button');
      node.setAttribute('aria-label',label(get(sides,p)));
    }
    size();
    save();
  }
  function size() {
    const line=band();
    if (!line || !sheet.open) return;
    const max = find('.ex-space').clientWidth - 24;
    line.style.fontSize='';
    const font = parseFloat(getComputedStyle(line).fontSize);
    if (line.offsetWidth > max) line.style.fontSize = Math.max(20,Math.floor(font*max/line.offsetWidth))+'px';
  }
  function storeMove(next) {
    const w=work();
    w.history.splice(w.index+1);
    w.history.push(next);
    if (w.history.length>121) w.history.splice(1,1);
    w.index=w.history.length-1;
    draw();
  }
  function apply(m) {
    if (!m) return;
    const {sides,spreads=[]}=record();
    if (m.kind==='distribute') {
      const source=key(m.from);
      const done=spreads.find(v=>v.source===source)?.done || [];
      if (done.includes(m.index)) return;
      if (done.length+1 < m.count) {
        storeMove({sides,spreads:[...spreads.filter(v=>v.source!==source),{source,done:[...done,m.index]}]});
        return;
      }
    }
    // Keep partially distributed products on an untouched side of the line.
    storeMove({sides:m.after,spreads:spreads.filter(v=>m.after[v.source[0]]===sides[v.source[0]])});
  }
  function overview(confirm=false) {
    const count = score();
    grid.innerHTML = '<div class="ex-grid-title"><h2 id="ex-grid-name">'+
      (confirm?'Start a new set?':count===paper.length?'Exam complete':'Exam '+(state.seed+1))+
      '</h2>'+btn('close','Close',icon('close',20))+'</div>'+
      (confirm?'<p>This replaces the current set and your work on it.</p>'+
        '<div class="ex-confirm">'+btn('questions','Cancel','Cancel')+btn('fresh','Start new set','Start new set')+'</div>':
        '<p>'+count+' of '+paper.length+' solved</p><div class="ex-numbers">'+paper.map((_,i)=>
          '<button data-ex="jump" data-index="'+i+'"'+(i===state.index?' aria-current="step"':'')+
          (complete(i)?' class="ex-finished"':'')+'>'+ (i+1)+(complete(i)?icon('check',15):'')+'</button>').join('')+
        '</div>'+btn('new','New set','New set '+icon('arrow',18)));
    if (!grid.open) grid.showModal();
  }
  function action(name, node) {
    clearPointer();
    select(null);
    const w=work();
    switch (name) {
      case 'questions': return overview();
      case 'close': return grid.close();
      case 'new': if(score()!==paper.length) return overview(true);
        // Completed sets can be replaced immediately.
      case 'fresh':
        state={...intro(),seed:state.seed+1};
        paper=ExamQuestions.make(state.seed);
        grid.close(); break;
      case 'jump': state.index=Number(node.dataset.index); grid.close(); break;
      case 'swap': return storeMove({sides:record().sides.slice().reverse(),
        spreads:record().spreads?.map(v=>({...v,source:v.source.replace(/^./,n=>1-Number(n))}))});
      case 'reset': return storeMove({sides:question().sides});
      case 'undo': if(w.index) w.index--; break;
      case 'redo': if(w.index<w.history.length-1) w.index++; break;
      case 'prev': if(state.index) state.index--; break;
      case 'next':
        if (state.index===paper.length-1 || score()===paper.length) return overview();
        state.index++; break;
      case 'format': state.format=({bar:'÷','÷':'/','/':'bar'})[state.format]; break;
      case 'exit': return close();
      default: return;
    }
    draw();
  }
  function select(path) {
    selected=path;
    find('.ex-selected')?.classList.remove('ex-selected');
    if (path) at(sourceFor(path))?.classList.add('ex-selected');
  }
  function sourceFor(p) {
    // Start with the closest movable unit, including any attached sign.
    return available.filter(m=>under(p,m.from)).sort((a,b)=>b.from.length-a.from.length)[0]?.from || p;
  }
  function match(from,to) {
    if (!to) return;
    // In 3x + 5, grabbing either digit or letter moves the entire 3x
    // across the equals sign. Within a product the closest operand wins.
    return available.filter(m=>under(from,m.from) && under(to,m.to))
      .sort((a,b)=>b.from.length-a.from.length || b.to.length-a.to.length)[0];
  }
  function clearPointer() {
    if (drag) {
      drag.ghost?.remove();
      drag=null;
    }
    sheet.querySelectorAll('.ex-lift,.ex-over').forEach(el=>el.classList.remove('ex-lift','ex-over'));
  }
  function tap(p) {
    const option = selected && match(selected,p);
    if (option) { select(null); apply(option); }
    else if (selected && key(selected)===key(p)) select(null);
    else select(p);
  }
  function start(e) {
    if (!e.isPrimary || e.button!==0 || drag) return;
    dismissed=false;
    const node=e.target.closest('[data-path]');
    if (!node) { select(null);return; }
    const from=pathOf(node);
    if (!available.some(m=>under(from,m.from))) return;
    drag={from,node,id:e.pointerId,x:e.clientX,y:e.clientY};
    node.setPointerCapture(e.pointerId);
  }
  function preview(e) {
    if (!drag || drag.id!==e.pointerId) return;
    const {from}=drag;
    if (!drag.ghost && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return;
    if (!drag.ghost) {
      select(null);
      drag.ghost=document.createElement('span');
      drag.ghost.className='ex-ghost';
      drag.ghost.setAttribute('aria-hidden','true');
      sheet.append(drag.ghost);
    }
    const split = find('[data-ex=swap]').getBoundingClientRect();
    const across = from[0] ? e.clientX < split.left+split.width/2 : e.clientX > split.left+split.width/2;
    const hit = document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-path]');
    const row = band().getBoundingClientRect();
    const near = e.clientY>row.top-72 && e.clientY<row.bottom+72;
    const target = across && near ? [1-from[0]] : hit ? pathOf(hit) : null;
    const choice=match(from,target);
    const source=choice?.from ?? sourceFor(from);
    if (drag.hover!==choice || !drag.ghost.firstChild) {
      find('.ex-over')?.classList.remove('ex-over');
      find('.ex-lift')?.classList.remove('ex-lift');
      if (choice) at(choice.to).classList.add('ex-over');
      const el=at(source);
      el.classList.add('ex-lift');
      drag.ghost.innerHTML=el.innerHTML;
      drag.ghost.style.fontSize=getComputedStyle(el).fontSize;
      drag.hover=choice;
    }
    const rise=e.pointerType==='touch'?42:18;
    drag.ghost.style.transform='translate('+e.clientX+'px,'+(e.clientY-rise)+'px) translate(-50%,-50%)';
  }
  function end(e) {
    if (!drag || drag.id!==e.pointerId) return;
    if (e.type==='pointerup') preview(e);
    const m = e.type==='pointerup' && drag.hover;
    dismissed=!!drag.ghost || e.type!=='pointerup';
    clearPointer();
    if (m) apply(m);
  }
  function click(e) {
    if (dismissed && e.detail) return;
    const button=e.target.closest('[data-ex]');
    if (button) return action(button.dataset.ex,button);
    const node=e.target.closest('[data-path]');
    if (node) tap(pathOf(node));
  }
  function keyboard(e) {
    if (e.key==='Escape' && selected) {e.preventDefault(); select(null);}
    if (e.key==='ArrowLeft') action('prev');
    if (e.key==='ArrowRight') action('next');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='z') {
      e.preventDefault();
      action(e.shiftKey?'redo':'undo');
    }
    if (['Enter',' '].includes(e.key) && e.target.matches('[data-path]')) {
      e.preventDefault(); tap(pathOf(e.target));
    }
  }
  sheet.addEventListener('pointerdown',start);
  sheet.addEventListener('pointermove',preview);
  sheet.addEventListener('pointerup',end);
  sheet.addEventListener('pointercancel',end);
  sheet.addEventListener('lostpointercapture',end);
  sheet.addEventListener('click',click);
  sheet.addEventListener('keydown',keyboard);
  grid.addEventListener('click',e=>{
    const b=e.target.closest('[data-ex]');
    if (b) action(b.dataset.ex,b);
    else if (e.target===grid && (e.clientY<grid.getBoundingClientRect().top || e.clientY>grid.getBoundingClientRect().bottom)) grid.close();
  });
  sheet.addEventListener('cancel',e=>{e.preventDefault();close();});
  window.addEventListener('resize',()=>{clearPointer();size();});
  window.addEventListener('blur',clearPointer);
  function close() {
    if (!sheet.open) return;
    clearPointer();
    grid.close();
    sheet.close();
    document.documentElement.classList.remove('exam-open');
    document.querySelector('meta[name="theme-color"]').content=oldMeta;
    onExit?.();
  }
  function open(exit) {
    if (sheet.open) return;
    onExit=exit;
    dismissed=false;
    const meta=document.querySelector('meta[name="theme-color"]');
    oldMeta=meta.content;
    meta.content='white';
    document.documentElement.classList.add('exam-open');
    sheet.showModal();
    draw();
    document.fonts.ready.then(size);
  }
  globalThis.GroveExam={open,close,isOpen:()=>sheet.open};
})();
