(() => {
  'use strict';

  const list = (n, make) => Array.from({length:n},(_,i)=>make(i)).join('');
  const name = thing => ({cherry:'pair of cherries', berry:'strawberry'})[thing] || thing;
  const many = thing => ({cherry:'pairs of cherries',berry:'strawberries',x:'x tiles'})[thing] || thing+'s';
  const singular = thing => thing==='x' ? 'x' : `one ${name(thing)}`;
  // Stable IDs let the same counters travel from a shared pile to their baskets.
  function teachAlgebra(q, level, {row, token, icon}) {
    const frames=[];
    const {fruit,answer} = q;
    const step = (title,text,html,action) => frames.push({title,text,html:`<div class="ta-stage">${html}</div>`,action});
    const math = (...items) => row(items.map(String));
    const pic = (item,id) => `<span class="ta-pic" data-piece="pic${id}">${token(item)}</span>`;
    const star = i => `<span class="ta-star" data-piece="coin${i}">${icon('star',25)}</span>`;
    function stars(n, start=0) {
      return `<span class="ta-stars" style="--n:${Math.min(Math.ceil(Math.sqrt(n)),10)}" aria-label="${n} stars">${list(n,i=>star(start+i))}</span>`;
    }

    function share(item, groups, amount, intro) {
      const total=groups*amount;
      const cols=groups>4?Math.ceil(groups/2):groups;
      function baskets(given) {
        const done=given===total;
        const columns = Math.min(5,Math.ceil(Math.sqrt(amount)));
        const next=given%groups;
        const cards = list(groups,group=>{
          const held=Math.ceil((given-group)/groups);
          const target=group===next && !done;
          const cells=list(amount,i=>{
            const key=group+i*groups;
            return key<given?star(key):'<i class="ta-empty"></i>';
          });
          return `<div class="ta-basket ${target?'ta-next':''}" ${target?'data-goal':''}>
            <div class="ta-owner">${pic(item,group)} <b>${held}</b></div>
            <div class="ta-box" style="--cols:${columns}">${cells}</div>
          </div>`;
        });
        const shape=`<div class="ta-baskets ${groups>4?'ta-many':''}" style="--baskets:${cols}">${cards}</div>`;
        if (done) return shape;
        const size = Math.min(29,Math.floor(440/Math.min(18,total)),Math.floor(82/Math.ceil(total/18)));
        const pool = `<div class="ta-coins" style="--size:${size}px">
          <button data-grab class="ta-move" aria-label="Give a star">${star(given)}</button>
          ${list(total-given-1,i=>star(i+given+1))}</div>`;
        return `<div class="ta-pool"><span>${total-given} left</span>${pool}</div>${shape}`;
      }
      const heading = groups===2?'Share the stars':'Make equal groups';
      if (groups<=3) {
        step(heading,`${intro} Give the first basket a star.`,math(...Array(groups).fill(item).flatMap((v,i)=>i?['+',v]:[v]),'=',total)+baskets(0),'Give 1 star');
        for (let i=1;i<groups;i++) {
          step('Take turns',`Give the next basket one star. Matching pictures must have the same value.`,baskets(i),'Give 1 star');
        }
      } else {
        step(heading,`${intro} Start with one star in every basket.`,baskets(0),'Deal one each');
      }
      step('Keep sharing equally',`Each basket has 1 star. Keep giving one to each basket until you use all ${total}.`,baskets(groups),'Share the rest');
      return baskets(total);
    }

    // A move affects both pans at once. The tags on the two pans form a pair.
    function balance(item, groups, amount, change, isX=false) {
      const removing=change>0, n=Math.abs(change);
      const needed = groups*amount;
      const before=needed+change;
      const what=isX ? `${n===1?'':n}x` : n;
      const copies = (num,offset=0) => `<div class="ta-copies">${list(num,i=>pic(item,i+offset))}</div>`;
      const marker = side => `<span class="ta-mark" ${isX?'data-piece="mark'+side+'"':''}>${isX?what:stars(n,100+(side==='R'?n:0))}</span>`;
      const pans = (left,right) => `<div class="ta-scales"><div class="ta-pan">${left}</div>
        <span class="ta-eq">=</span><div class="ta-pan">${right}</div></div>`;
      const pile = n => n<=17 && groups===1 ? `<div class="ta-tally">${stars(n)}</div>` :
        `<span class="ta-weight">${n} ${icon('star',22)}</span>`;
      const startLeft = copies(groups)+(isX?'':`<span>${removing?'+':'−'}</span>`)+marker('L');
      const startRight = removing ? marker('R')+`<span>+</span>`+pile(needed) : pile(before);
      const grab = `<button data-grab class="ta-op">${removing?'−':'+'} ${what}</button>`;
      const goal = `<span data-goal class="ta-target">Both sides</span>`;
      const reminder=removing ? `Take away the ${what} pink stars on each side. Removing the same amount keeps both sides equal.` :
        `Put back the ${n} missing stars. Add ${n} stars on the right, too, so both sides stay equal.`;
      const initial = isX ? row(q.rows[0]) : groups===1 ? math(item,removing?'+':'−',n,'=',before) :
        math(groups,'⋅',item,removing?'+':'−',n,'=',before);
      step(isX?'Match the x tiles':removing?'Remove a matching pair':'Put back what’s missing',
        isX ? `Find ${what} on the right. Remove ${what} from each side so that only the left side has x tiles.`:reminder,
        initial+pans(startLeft,startRight)+`<div class="ta-choice">${grab}<span>→</span>${goal}</div>`,
        removing?`Remove ${what}`:`Add ${n}`);
      const left = copies(groups);
      const right = pile(needed);
      const removed = removing ? `<div class="ta-removed">${marker('L')} <span>Removed equally</span> ${marker('R')}</div>` : '';
      const worked = isX ?
        `${groups+n}x − ${what} = ${groups}x. We have ${groups} equal groups left.`:
        `${before} ${removing?'−':'+'} ${n} = ${needed}. ${groups>1?`Now split ${needed} into ${groups} equal groups.`:`That leaves ${singular(item)} on its own.`}`;
      const equation = groups>1 ? math(groups,'⋅',item,'=',needed):math(item,'=',needed);
      step(groups>1?'Both sides still match':'The mystery is solved',worked,
        equation+pans(left,right)+removed,groups>1?'Make groups':'Check it');
    }

    let count=1;
    if (level===0 || level===1) {
      count=level+2;
    } else if (level===5) {
      const groups=Number(q.rows[0][2]), amount=answer/groups;
      const parts = filled => `<div class="ta-baskets" style="--baskets:${groups>4?Math.ceil(groups/2):groups}">${list(groups,i=>{
        const tag=!filled && i===0?'button':'div';
        return `<${tag} class="ta-basket" ${!filled && i===0?'data-grab':!filled && i===1?'data-goal':''}>
          ${i===0||filled?stars(amount,i*amount):'<b>?</b>'}
        </${tag}>`;
      })}</div>`;
      step('What was the whole?',`One picture was split into ${groups} equal shares. Each share has ${amount} stars. Copy the first share.`,
        row(q.rows[0])+parts(false),'Fill the shares');
      step('Put the shares together',`There are ${groups} groups of ${amount}. Multiply to count them all.`,
        parts(true)+math(groups,'⋅',amount,'=','?'),'Find the total');
      step('Check by dividing',q.explanation,math(fruit,'=',answer)+parts(true)+math(answer,'÷',groups,'=',amount));
      return frames;
    } else if (level===6) {
      const known=q.rows[0][0], value=Number(q.rows[0].at(-1))/2;
      const result=share(known,2,value,`Solve the top line first. The two pictures share ${value*2} stars.`);
      step('Use what you know',`Each ${name(known)} is worth ${value}. Replace its picture in the second line with ${value}.`,
        result+`<div class="ta-substitute"><button data-grab class="ta-op">${value}</button> →
        <span data-goal class="ta-target">${token(known)}</span> + ${token(fruit)} = ${value+answer}</div>`,'Replace it');
      balance(fruit,1,answer,value);
    } else if (level===9) {
      count=Number(q.steps[0].rows[0][0]);
      balance('x',count,answer,Number(q.rows[0][0])-count,true);
    } else {
      const original=q.rows[0];
      const product=original.includes('⋅') || (fruit==='x' && original[1]==='x');
      count=product?Number(original[0]):1;
      if (fruit==='x') {
        step('A letter is a mystery number','The x stands for one number, just like a fruit. Every x in this puzzle has the same value.',
          row(original)+`<div class="ta-letter">${token('apple')} <span>→</span> ${pic('x',0)} <span>= ?</span></div>`,
          'Use x');
      }
      const change=Number(original.at(-1))-count*answer;
      if (change!==0) balance(fruit,count,answer,change);
    }
    if (count>1) {
      const result=share(fruit,count,answer,`The ${count} ${many(fruit)} share ${answer*count} stars equally.`);
      step('Count one basket',`Each basket has ${answer}. That’s why ${answer*count} ÷ ${count} = ${answer}.`,result+math(fruit,'=',answer),'Check it');
    }
    const check = q.rows.at(-1).map(v=>v===fruit?String(answer):v);
    const valid = level===6 ? math(Number(q.rows[0].at(-1))/2,'+',answer,'=',q.rows[1].at(-1)) :
      fruit==='x'? row(q.rows[0].flatMap((v,i,r)=>v!=='x'?[v]:/^\d+$/.test(r[i-1])?['⋅',String(answer)]:[String(answer)])) : row(check);
    step('Put the number back',`Try ${answer} in place of the ${fruit==='x'?'letter x':name(fruit)}. Both sides match!`,
      math(fruit,'=',answer)+`<div class="ta-check">${valid} ${icon('check',26)}</div>`);
    return frames;
  }
  globalThis.teachAlgebra=teachAlgebra;
  if (typeof module!=='undefined' && module.exports) module.exports=teachAlgebra;
})();
