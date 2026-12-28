// Short first explanations for the five homework problems. Replays with other
// numbers continue to use the general illustrated lesson for their topic.
(() => {
  'use strict';

  const topics=[
    {id:10,number:'97',title:'Finn’s firewood',idea:'How many sticks stay each minute?',story:[5,7,3,45]},
    {id:14,number:'114.a',title:'Mixed numbers',idea:'How many small bars fit in the big bar?',line:'2 1/6 − 1 2/9 ÷ 3 2/3'},
    {id:13,number:'118.d',title:'A long calculation',idea:'Which numbers make easy pairs?',line:'72 ÷ 27 ÷ 40 ⋅ 15 ÷ 8'},
    {id:11,number:'92',title:'The dog and the fox',idea:'How fast does the gap shrink?',story:[60,750,720,0]},
    {id:12,number:'135.e',title:'The mystery number',idea:'Can you move the whole group across the equals sign?',line:'72 ÷ ( x − 11 ) = 8'}
  ];
  // Keep #135.e for the learner. Both worked routes use this parallel problem.
  const demo={rows:['48 ÷ ( x − 5 ) = 6'.split(' ')],fruit:'x',answer:'13'};
  function match(id,q) {
    const topic=topics.find(t=>t.id===id);
    if(!topic) return null;
    if(topic.story) {
      const m=q.model;
      return m && topic.story.join() === [m.start,m.plus,m.minus,m.target].join() ? topic : null;
    }
    return q.rows[0].join(' ')===topic.line ? topic : null;
  }

  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const tile=(content,key)=>`<span class="hw-tile" data-piece="${key}">${content}</span>`;
  const take=(content,action)=>`<button class="hw-take" data-grab aria-label="${action}">${content}</button>`;
  const to=content=>`<span class="hw-to" data-goal>${content}</span>`;
  const line=content=>`<div class="hw-line">${content}</div>`;
  const note=content=>`<div class="hw-note">${content}</div>`;
  const sixths=(n,key)=>`<span class="hw-bar" aria-label="${n} out of 6 pieces">${many(6,i=>`<i ${i<n?`data-piece="${key}${i}"`:''}></i>`)}</span>`;

  function explain(id,tools,route='divide') {
    const {fraction:f}=tools;
    const frames=[];
    function step(title,text,art,action,mixed) {
      frames.push({title,text,html:`<div class="hw-art">${art}</div>`,action,mixed});
    }
    if(id===10){
      const sticks=(n,start=0)=>many(n,i=>`<i class="hw-stick" data-piece="stick${i+start}"></i>`);
      const piles=numbered=>`<div class="hw-piles">${many(10,i=>{
        const bundle=sticks(4,i*4);
        const group=!numbered && i===0 ? take(bundle,'Move one group of four into the division problem') : `<span>${bundle}</span>`;
        return `<div>${group}${numbered?`<b>${i+1}</b>`:''}</div>`;
      })}</div>`;
      step('Count only what stays','Finn starts with 5 sticks and wants 45. Each minute, 7 come in and 3 go into the fire. How many stay?',
        note('One minute')+line(`${sticks(4)} ${take(sticks(3,40),'Burn three sticks')} → ${to('🔥')}`)+line('7 − 3 = ?'),'Burn 3 sticks');
      step('Remember the first 5','Finn needs 40 more sticks. Each bundle of 4 takes one minute. Move one bundle into the division problem.',
        line('45 − 5 = 40')+piles(false)+line('40 ÷ '+to('4')+' = ? min'),'Count bundles');
      step('One bundle per minute','There are ten groups of 4 in 40. That means Finn needs 10 minutes.',
        piles(true)+line('40 ÷ 4 = '+tile('10 min','time'))+note('Check it. 5 + 10 ⋅ 4 = 45 sticks.'));
    } else if(id===14) {
      const pieces=(n,offset=0)=>`<span class="hw-ninths">${many(n,i=>`<i data-piece="ninth${i+offset}"></i>`)}</span>`;
      const row=(label,body)=>`<div class="hw-strips"><b>${label}</b>${body}</div>`;
      // The last two sixths straddle a whole. Keep their cells together so
      // the learner can lift both in one gesture, even on a narrow screen.
      const bars='<div class="hw-joined">'+sixths(6,'first')+
        many(5,i=>`<i data-piece="middle${i}"></i>`)+
        take('<i data-piece="middle5"></i><i data-piece="last0"></i>','Take away two sixths')+
        '<i></i>'.repeat(5)+'</div>';
      step('Divide before you subtract','Cut both bars into ninths. One third is 3 ninths.',
        line(`${f('2 1/6')} − ${take(f('1 2/9')+' ÷ '+f('3 2/3'),'Match the division to the picture')}`)+
        '<div class="hw-bars" data-goal>'+row(f('1 2/9'),pieces(11))+row(f('3 2/3'),pieces(33,11))+'</div>'+
        line(`<span class="hw-convert">${f('1 2/9')} = ${f('11/9')}</span><span class="hw-convert">${f('3 2/3')} = ${f('11/3')} = ${f('33/9')}</span>`),
        'Group the ninths',['1 2/9','3 2/3']);
      step('One out of three','Three small bars fit in the big bar. So the small bar is one third of the big bar.',
        line(`${f('11/9')} ÷ ${f('33/9')} = ${f('1/3')}`)+
        row('11',take(pieces(11),'Match 11 pieces'))+row('33',to(pieces(11,11))+pieces(11,22)+pieces(11,33)),
        'Match a third');
      step('Take away two sixths','A third is two sixths. Two whole bars and one extra sixth make 13 sixths. Take away 2 of those pieces.',
        line(`${f('2 1/6')} − ${f('1/3')} = ${f('13/6')} − ${f('2/6')}`)+bars+line(to('− '+f('2/6'))),'Take away 2',['2 1/6']);
      step('Count the pieces left','Eleven sixths make one whole bar with five sixths left over.',
        line(sixths(6,'first')+sixths(5,'middle'))+line(`${f('11/6')} = ${tile(f('1 5/6'),'answer')}`));
    } else if(id===13) {
      const ratio=(a,b)=>`<span class="hw-ratio"><span>${a}</span><span>${b}</span></span>`;
      const num=(n,key=n)=>tile(n,'number'+key);
      const bottom=()=>num(27)+' ⋅ '+num(40)+' ⋅ '+num(8);
      step('Make one fraction','The dot means multiply. Keep 72 and 15 on top. Put each number you divide by under the line.',
        line('72 ÷ 27 ÷ 40 ⋅ 15 ÷ 8')+line(ratio(num(72)+' ⋅ '+num(15),to('?')))+
        line(take(bottom(),'Move 27, 40 and 8 below the line')),'Move them down');
      step('Look for an easy pair','Divide the top and bottom by 8. The 72 becomes 9, and the 8 becomes 1.',
        line(ratio(to(num(72))+' ⋅ '+num(15),num(27)+' ⋅ '+num(40)+' ⋅ '+take(num(8),'Pair 8 with 72')))+line('72 ÷ 8 = 9'),'Make 9');
      step('Find a third','Now 9 over 27 is one third. Pair 3 with 15 to take a third of 15.',
        line(ratio(num(9)+' ⋅ '+num(15),num(27)+' ⋅ '+num(40))+' = '+ratio(to('15'),take('3','Pair 3 with 15')+' ⋅ 40'))+
        line('15 ÷ 3 = 5'),'Simplify');
      step('What part of 40 is 5?','Five fits into 40 eight times. One group of 5 is one eighth of 40.',
        line(`${f('5/40')} = ${tile(f('1/8'),'answer')}`)+
        `<div class="hw-eighths">${many(8,()=>'<b>5</b>')}</div>`+note('8 equal groups make 40.'));
    } else if(id===11) {
      function race(minute) {
        const p=minute*38+12;
        const dog='<span data-piece="dog">🐕</span>';
        const spot=minute<2?`<div style="left:${p+38}%">${to('⚑')}</div>`:'';
        return `<div class="hw-race"><div><div style="left:${p}%">${minute<2?take(dog,'Move the dog one minute ahead'):dog}</div>${spot}</div>
          <div><div style="left:88%"><span data-piece="fox">🦊</span></div></div></div>`+
          note(`${minute===0?'Start':minute===1?'After 1 minute':'After 2 minutes'} · ${60-30*minute} m apart`);
      }
      step('Watch the gap','The fox is 60 meters ahead. Each minute the dog runs 750 meters and the fox runs 720 in the same direction. Slide the dog to the flag.',
        race(0)+line('750 − 720 = ?'),'Run 1 minute');
      step('How much closer?','Imagine riding with the fox. The dog ran 30 meters farther than you, so the gap shrank by 30 meters.',
        race(1)+line('750 − 720 = 30 m'),'Run 1 more');
      step('They meet!','The dog gains 30 meters each minute. Two gains of 30 close the whole 60-meter gap.',
        race(2)+line('60 ÷ 30 = '+tile('2 min','time')));
    } else if(id===12) {
      return globalThis.teachChallenges(demo,id,tools,true,route);
    }
    return frames;
  }
  globalThis.GroveHomework={topics,match,explain,demo};
})();
