// Spoken hints are keyed to the current math, independent of the learner's
// numbers. Only the worked example has a number-specific recording.
(() => {
  'use strict';
  const audio = window.PipAudio;
  const icon = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 5q7 7 0 14"/></svg>';
  const stopIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><rect x="4" y="4" width="16" height="16" rx="4" fill="currentColor"/></svg>';
  let voice = true, boardLine = 'hello', lessonLine = '', cheers = 0, tries = 0;
  const right = ['fantastic','wow','nice','yes'];
  const retry = ['retry','slow','clue'];
  function configure(state) {
    voice = state.voice;
    audio.configure(state);
    update();
  }
  function button(lesson=false) {
    return '<button type="button" class="pip-listen" data-pip="'+(lesson?'lesson':'board')+'"'+(voice?'':' hidden')+' aria-label="Hear Pip">'+
      (lesson?'':'<img src="./assets/pip.png" draggable="false" alt="">')+
      '<span class="pip-speaker">'+icon+'</span><span class="pip-label">Hear Pip</span></button>';
  }
  function update(event) {
    const playing = !!audio.current();
    const error = event?.detail?.error;
    const title = playing?'Stop Pip':error?'Try audio again':'Hear Pip';
    document.querySelectorAll('[data-pip]').forEach(el=>{
      el.hidden=!voice;
      el.setAttribute('aria-label',title);
      el.setAttribute('aria-pressed',String(playing));
      el.title=error?'Couldn’t play the recording. Tap to try again.':title;
      el.querySelector('.pip-speaker').innerHTML=playing?stopIcon:icon;
      el.querySelector('.pip-label').textContent=title;
    });
    if (error) document.getElementById('announcer').textContent='Couldn’t play the recording. Tap Hear Pip to try again.';
  }
  document.addEventListener('pipchange',update);
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-pip]');
    if(!el)return;
    if(audio.current())audio.stop();
    else audio.say(el.dataset.pip==='lesson'?lessonLine:boardLine);
  });
  function cue(line,play=false) {
    boardLine=line||'hello';
    if(play)audio.say(boardLine);
  }
  function mistake() {
    audio.effect('bob');
    audio.say(retry[tries++%retry.length]);
  }
  function praise(first=true,finish=false) {
    audio.effect(finish?'prize':'sparkle');
    audio.say(finish?'win':first?right[cheers++%right.length]:'proud');
  }

  function clue(q,i,accepted) {
    if(q.id==='ages')return ['unknown','younger','copies','extra','gap'][i];
    if(q.id==='garden')return q.stage?['trace','half'][i]:['length','area','width','inside'][i];
    if(i===1&&accepted)return 'speed';
    return ['unknown',q.id==='dog'?'dog':'lion','time',q.id==='dog'?'catch':'apart'][i];
  }
  function rectangle(stage,i,frames) {
    if(i===frames.length-1)return stage?'check':'perimeter';
    if(stage)return ['perimeter','short','long',frames.length>5?'match':'pieces','pieces','mixed'][i];
    const line=frames[i].line;
    if(i<3)return ['divide','mixed','reciprocal'][i];
    if(line[3]==='÷')return 'fit';
    return frames.length===7&&i===3?'cancel':'combine';
  }
  function equation(sides,move,q) {
    if(!move)return q.model||q.seed?'check':'nice';
    const term=sides[move.from[0]][move.from[1]];
    if(term.kind==='group'&&move.sign==='⋅')return 'group';
    const inside=sides[move.from[0]][1]?.items;
    if(move.sign==='÷' && inside?.[0]?.name==='x' && ['+','−'].includes(inside[1].op))return 'fork';
    if(move.sign)return ({'+':'add','−':'subtract','÷':'divide','⋅':'balance'})[move.sign];
    if(term.kind==='group'&&q.fast)return 'speed';
    if(term.kind==='group'&&q.model)return q.model.type==='change'?'gain':'speed';
    if(['known','variable'].includes(term.kind))return 'fruit';
    return term.kind==='multiple'?'balance':'combine';
  }
  const titles={
    'Share the stars':'share','Take turns':'share','Keep sharing equally':'equal',
    'Remove a matching pair':'subtract','Put back what’s missing':'add',
    'Count one basket':'one','What was the whole?':'equal','Put the shares together':'times',
    'A letter is a mystery number':'letter','Use what you know':'fruit',
    'Match the x tiles':'balance','Both sides still match':'balance',
    'Count only what stays':'gain','Remember the first 5':'start','One bundle per minute':'fit',
    'What goes out?':'gain','What stays?':'gain','Count what we have':'start','Why divide?':'fit',
    'Watch the gap':'fox','How much closer?':'speed','They meet!':'compare',
    'Can they catch up?':'speed','Compare one minute':'speed','How many minutes?':'compare',
    'Make one fraction':'chain','Make one big fraction':'chain','Look for an easy pair':'cancel',
    'Match a pair':'cancel','Find a third':'cancel','What part of 40 is 5?':'fit',
    'Divide before you subtract':'order','One out of three':'fit','Take away two sixths':'match',
    'Count the pieces left':'mixed','Flip the second fraction':'reciprocal',
    'Cancel a matching pair':'cancel','Group equal pieces':'cancel','Make the pieces match':'match','Join the pieces':'pieces',
    'Count the wholes':'mixed','Move the whole group':'group','Both ways work!':'fork',
    'One more multiplication':'distribute','You distributed!':'distribute','Combine the numbers':'combine','Divide':'fit',
    'Find one x':'divide','Swap sides':'swap','Share the oranges':'equal','Look at one basket':'one',
    'Check with multiplication':'times','Picture the story':'unknown'
  };
  function lesson(topic,f,index,demo,expanded,final) {
    let id;
    if(demo) {
      const common=['demoGroup','demoFork'];
      const route=expanded?['distribute','demoSpread','demoThirty','demoOne','fit']:['demoDivide','demoAdd','demoSum'];
      id=[...common,...route,'demoCheck','demoTurn'][index];
    } else if(f.title==='Make equal groups')id=topic===17?'times':'share';
    else if(f.title==='Leave x alone')id=f.action.startsWith('Add')?'add':f.action.startsWith('Subtract')?'subtract':'divide';
    else if(final)id=topic===10||topic===11?'check':'nice';
    else id=titles[f.title] || (topic<10?'balance':topic===10?'fit':topic===11?'speed':
      topic===12?'balance':topic===13?'combine':topic===14?'mixed':['put','left','times','equal'][topic-15]);
    const repeat=lessonLine===id;
    lessonLine=id;
    if(repeat)audio.stop();
    else audio.say(id);
    update();
  }
  function replay(){if(lessonLine)audio.say(lessonLine);}
  function endLesson(){lessonLine='';audio.stop();}
  window.PipCoach={configure,button,update,cue,mistake,praise,clue,rectangle,equation,lesson,endLesson,replay};
})();
