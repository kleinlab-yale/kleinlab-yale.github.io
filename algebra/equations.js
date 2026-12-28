// Numerical expressions in Clever chains and Mixed numbers. See move-math.js
// for the two-sided equation engine. Ranges refer to the visible tokens.
(() => {
  'use strict';
  const term = (tokens, from, end, to, stop, cue, work, why) =>
    ({kind:'pair',tokens,from,end,to,stop,cue,work,why});

  function plan(q,level,index) {
    const step=q.steps[index];
    const rows=index?q.steps[index-1].rows:q.rows;
    const t=rows.at(-1);
    if(!step) return null;
    if(level===13){
      // Reorder factors only with their signs. For instance, moving ÷ 8
      // past ⋅ 15 is multiplication by 1/8, not a change to the value.
      const len=t.length;
      const pair=(from,to,why)=>term(t,from,from+2,to,to+1,
        'Slide '+t[from]+' '+t[from+1]+' onto '+t[to]+'.',
        [t[to],t[from],t[from+1]],why);
      if(!index && (len===9 || len===7 && t.at(-2)==='÷'))
        return pair(len-2,0,'Move the division sign with its number.');
      if(index===1 && q.steps.length===2) {
        const start=t[1]==='÷'?1:3;
        return pair(start,start===1?4:2,'Simplify this pair first.');
      }
      if(index===2) return pair(3,0,'Keep the other division for later.');
      return pair(1,0,'Start with this pair.');
    }
    if(level===14){
      if(q.steps.length===1) return term(t,3,5,2,3,'Slide the multiplier onto the fraction.',t.slice(2),'Multiply before adding.');
      if(index===0) {
        const [whole,num,den]=t[2].split(/[ /]/);
        return {...term(t,2,3,2,3,'Slide the purple number into the fraction box.',
          [t[2]],'Each whole has '+den+' pieces. Count the extra pieces too.'),
          kind:'convert',whole,num,den};
      }
      if(index===1) {
        const [num,den]=step.correct.split('/');
        return {...term(t,3,5,2,3,'Slide the divisor onto the fraction to flip it.',
          [den+'/'+num],'Turn the divisor upside down. Then multiply.'),kind:'flip'};
      }
      return term(t,3,5,2,3,'Slide the last fraction onto the one beside it.',t.slice(2),'Multiply the fractions before finishing.');
    }
    return null;
  }
  globalThis.GroveEquations={plan};
})();
