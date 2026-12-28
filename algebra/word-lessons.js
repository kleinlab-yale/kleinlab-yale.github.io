// Each prompt connects a phrase in the story to a single part of the equation.
// Numbers in the photos and both practice sets use the same underlying model.
(() => {
  'use strict';
  const topics=[
    {id:'ages',number:'3003',title:'Steve and Anita',idea:'Which part of their ages stays the same?',art:'🎂'},
    {id:'lions',number:'3010.b',title:'Two racing lions',idea:'How fast does the gap grow?',art:'🦁'},
    {id:'dog',number:'3009.b',title:'Julian and his dog',idea:'How fast does the gap shrink?',art:'🐕'},
    {id:'garden',number:'65',title:'Around the rectangle',idea:'How can the area help us find the perimeter?',art:'📐'}
  ];
  const variants=['Photo problem','Warm-up','New numbers'];
  const clue=(phrase,ask,line,answer,others,hint,why,words=false)=>({phrase,ask,line,answer,others,hint,why,words});
  const num=(n,op='')=>({kind:'number',op,n});
  const x=(op='')=>({kind:'variable',op,name:'x'});
  const group=(items,op='')=>({kind:'group',items,op});
  const multiple=(n,op='')=>({kind:'multiple',n,op});

  function age(v){
    const [years,multiple,gap]=[[6,3,36],[2,3,10],[4,4,27]][v];
    const ago=years+' years ago', times=multiple===3?'three times':'four times';
    const old='x − '+years, extra=multiple-1;
    const then=gap/extra,answer=then+years;
    return {years,multiple,gap,answer,unit:'years',meaning:'Steve’s age now',
      story:`${ago}, Anita was ${times} as old as Steve. Anita is ${gap} years older than Steve. How old is Steve now?`,
      clues:[
        clue('How old is Steve now?', 'What are we trying to find?', 'x = @', 'Steve’s age now',
          ['Anita’s age now','The age gap'], 'Read the very last question. Whose age does it ask for?',
          'Let x stand for Steve’s age today. Every box in the picture shows his age back then.',true),
        clue(ago,'How old was Steve back then?', 'Steve then = @', old,
          ['x + '+years,years+'x'], 'Going back in time makes both people younger.',
          `Start at x today. Take away ${years} years to get Steve’s age back then.`),
        clue(times+' as old', 'How old was Anita back then?', 'Anita then = @', multiple+'('+old+')',
          [multiple+'x − '+years,'('+old+') + '+multiple], 'Give Anita one copy of Steve’s earlier age for each box.',
          `Each box is ${old}. Anita has ${multiple} whole boxes. The number next to the parentheses multiplies everything inside.`),
        clue(gap+' years older','How many extra boxes does Anita have?', multiple+' − 1 = @', String(extra),
          [String(multiple),String(multiple+1)], 'Line up both rows. Cover the first box in each row.',
          `The age gap is ${gap} years, even back then. Both people have had the same ${years} years since then.`),
        clue(gap+' years older','What do those extra boxes add up to?',extra+'('+old+') = @', String(gap),
          [String(gap-years),String(years)], 'Use the difference between their ages. That difference never changes.',
          `${extra} copies of Steve’s earlier age make the ${gap}-year gap. Now find x, his age today.`)
      ],
      seed:[[num(extra),group([x(),num(years,'−')],'⋅')],[num(gap)]],
      explanation:`Steve was ${then} and Anita was ${multiple*then}. Today they’re ${answer} and ${answer+gap}, still ${gap} years apart.`
    };
  }

  function race(id,v){
    const lions=id==='lions';
    const [fast,slow,gap]=(lions?[[30,25,25],[8,5,9],[22,18,28]]:[[8,3,350],[5,3,12],[10,4,90]])[v];
    const one=lions?'hour':'second',unit=one+'s',distance=lions?'miles':'yards';
    const speed=lions?'mph':'yards per second';
    const together=lions?'the same starting line':'in the same direction';
    const question=lions?'How many hours':'How many seconds';
    const story=lions?`Two lions race from ${together} in the same direction. One runs at ${slow} mph and the other at ${fast} mph. ${question} until they’re ${gap} miles apart?`:
      `Julian is ${gap} yards ahead of his dog. They run ${together}. The dog runs ${fast} yards per second and Julian runs ${slow} yards per second. ${question} until the dog catches Julian?`;
    const diff=fast-slow,answer=gap/diff;
    const rate=fast+' − '+slow;
    const diffWord=lions?'grows':'shrinks';
    const purpose=lions?'the lions are that far apart':'the dog closes the entire starting gap';
    const who=lions?'faster lion':'dog';
    return {fast,slow,gap,answer,unit,meaning:`the number of ${unit}`,story,
      clues:[
        clue(question,'What should x count?', 'x = @',unit,
          [distance,speed],`We know the speeds. Read the last sentence to find the missing unit.`,
          `Let x count the ${unit} they run. Both runners use the same clock.`,true),
        clue('in the same direction',`How do we find the change in the gap each ${one}?`,
          'Gap change = @',rate,[fast+' + '+slow,fast+' ÷ '+slow],
          `Slide time to 1 ${one}. How much farther did the ${who} run?`,
          `Both move forward. The ${who} covers ${diff} extra ${distance} each ${one}, so the gap ${diffWord} by ${diff}.`),
        clue(fast+' '+speed,`How much does the gap change in x ${unit}?`,
          'Total change = @','('+rate+') ⋅ x',['('+rate+') + x','('+rate+') ÷ x'],
          `In 2 ${unit} the gap changes by ${diff} + ${diff}. How do you write x copies of ${diff}?`,
          `Each ${one} contributes ${diff} ${distance}. Multiply that change by the number of ${unit}.`),
        clue(gap+' '+distance+(lions?' apart':' ahead'),lions?'How big must the gap grow?':'How much ground must the dog make up?',
          '('+rate+') ⋅ x = @',String(gap),[String(fast),'0'],
          lions?'Find the distance apart at the finish. Look for miles, not mph.':
            'The gap ends at zero. How many yards did the dog have to gain to close it?',
          `The gap must change by ${gap} ${distance} so ${purpose}. That gives us the equation.`)
      ],
      seed:[[group([num(fast),num(slow,'−')]),x('⋅')],[num(gap)]],
      alternative:[[multiple(fast)],[multiple(slow),num(gap,'+')]],
      altMeaning:lions?`The faster lion runs ${gap} miles farther than the slower lion.`:
        `To catch up, the dog must run Julian’s distance plus his ${gap}-yard head start.`,
      explanation:lions?`After ${answer} hours the lions have run ${fast*answer} and ${slow*answer} miles. The gap is ${gap} miles!`:
        `The dog runs ${fast*answer} yards. Julian moves ${slow*answer} yards past his ${gap}-yard head start. They meet at ${fast*answer} yards!`
    };
  }

  function rectangle(v,stage){
    const q=WordRectangle.problem(v),{width:w,area:a,length:l}=q;
    const story=`A rectangle is ${w} feet wide. Its area is ${a} square feet. What is the perimeter of the rectangle?`;
    const clues=stage?[
      clue('perimeter','Which edges go around the rectangle?', 'P = @','2 widths + 2 lengths',
        ['width ⋅ length','1 width + 1 length'],'Trace the outline with your finger. Count the long sides and the short sides.',
        'Opposite edges match. One trip around uses each measurement twice.',true),
      clue('perimeter','What goes inside the pair we double?', 'P = 2(@)',w+' + '+l,
        [w+' ⋅ '+l,a+' + '+w],'One short edge and one long edge make half the trip.',
        'Add one width and one length, then double the sum. The distance around is measured in feet.')
    ]:[
      clue('perimeter','What do we need to find first?', 'x = @','the missing length',
        ['the width','the area'],'Look for the side that has no measurement yet.',
        'To walk around all four sides we need both the width and the length. We already know the width.',true),
      clue('area','How do we measure the space inside?', 'Area = @','width ⋅ length',
        ['width + length','2(width + length)'],'Think about rows of square tiles. Multiply the two side lengths.',
        'Area tells how many square feet cover the inside. Perimeter measures the distance around the edges.',true),
      clue(w+' feet wide','Which measurement multiplies x?', '@ ⋅ x = area',w,
        [String(a),'2'],'Find the width in feet. The area uses square feet.',
        'The width times the missing length gives the area.'),
      clue(a+' square feet','What is the area equal to?', w+' ⋅ x = @',String(a),
        [w,'2'],'The space inside is measured in square feet.',
        'Now we can undo the multiplication to find the missing side. Then we’ll use it to find the perimeter.')
    ];
    return {...q,story,clues,stage,meaning:stage?'the perimeter':'the length',unit:'feet'};
  }

  function lesson(id,variant=0,stage=0){
    const topic=topics.find(t=>t.id===id);
    const data=id==='ages'?age(variant):id==='garden'?rectangle(variant,stage):race(id,variant);
    return {...topic,variant,fruit:'x',...data};
  }
  globalThis.WordLessons={topics,variants,lesson};
})();
