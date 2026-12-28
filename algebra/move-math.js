// Algebra moves operate on whole terms. Distribution and factoring rewrite
// one side. A factor can cross only if it multiplies the entire side.
(() => {
  'use strict';
  const num=(n,op='')=>({kind:'number',n:+n,op});
  const variable=(name,op='')=>({kind:'variable',name,op});
  const group=(items,op='')=>({kind:'group',items,op});
  const mono=(n,op='')=>({kind:'multiple',n:+n,op});
  const isNumber=t=>t?.kind==='number';
  const isVariable=t=>t?.kind==='variable';
  const isProduct=t=>t.op==='⋅'||t.op==='÷';
  const arithmetic=(a,b)=>({'+':a.n+b.n,'−':a.n-b.n,'⋅':a.n*b.n,'÷':a.n/b.n})[b.op];
  const invert={'+':'−','−':'+','⋅':'÷','÷':'⋅'};
  const named={berry:'strawberry',cherry:'pair of cherries'};
  const label=t=>t.kind==='group'?'('+text(t.items)+')':t.kind==='multiple'?(t.n===1?'':t.n)+'x':
    t.kind==='number'?String(t.n):named[t.name]||t.name;
  function text(side) {
    return side.map((t,i)=>t.op==='⋅' && (t.kind==='group'||t.name==='x') && isNumber(side[i-1]) ?
      label(t) : (i?' ':'')+(t.op?t.op+' ':'')+label(t)).join('');
  }
  const equation=sides=>sides.map(text).join(' = ');
  const change=(t,op)=>({...t,op});
  const other=(sides,s,a,b)=>s===0?[a,b]:[b,a];
  function initial(q,id) {
    if(q.seed)return q.seed;
    const t=q.rows.at(-1);
    const v=variable(q.fruit);
    if(q.model){
      const {plus,minus,start,target}=q.model;
      return [[group([num(plus),num(minus,'−')]),variable('minutes','⋅'),...(target?[num(start,'+')]:[])],[num(target||start)]];
    }
    const eq=t.indexOf('=');
    const right=[num(t.at(-1))];
    if(id===12) return [[num(t[0]),group([v,num(t[5],t[4])],'÷')],right];
    if(id===9) return [[mono(t[0])],[mono(t[eq+1]==='x'?1:t[eq+1]),num(t.at(-1),'+')]];
    if(id<2) return [[v,...Array.from({length:id+1},()=>variable(q.fruit,'+'))],right];
    if(id===6) return [[{kind:'known',name:t[0],n:+q.rows[0].at(-1)/2,op:''},variable(q.fruit,'+')],right];
    if(t[1]==='⋅'||t[1]==='x'){
      const left=[num(t[0]),variable(q.fruit,'⋅')];
      if(t[eq-2]==='+'||t[eq-2]==='−') left.push(num(t[eq-1],t[eq-2]));
      return [left,right];
    }
    if(t[0]!==q.fruit) return [[num(t[0]),variable(q.fruit,'+')],right];
    return [[v,num(t[2],t[1])],right];
  }
  function solved(sides){
    return sides.every(s=>s.length===1) && sides.some(s=>isVariable(s[0])) && sides.some(s=>isNumber(s[0]));
  }
  function normalize(terms) {
    const a=terms.map((t,i)=>i?t:change(t,''));
    if(a.length===1 && a[0].kind==='group')return a[0].items;
    if(a.length===1 && a[0].kind==='multiple')return a[0].n===1?[variable('x')]:[num(a[0].n),variable('x','⋅')];
    return a;
  }
  function moves(sides) {
    if(solved(sides))return [];
    const all=[];
    for(const s of [0,1]){
      const a=sides[s],b=sides[1-s],first=a[0],last=a.at(-1);
      const add=(rank,from,to,after,cue,why,sign='',intro='',kind='')=>{
        all.push({rank,from:[s,from],to:[sign?1-s:s,to],after,cue,why,sign,intro,kind});
      };
      function combine(i,j,updated,cue,why,rank=2,kind=''){
        add(rank,i,j,other(sides,s,updated,b),cue,why,'','',kind);
      }
      function cross(i,op,rank,guide) {
        const term=a[i],inv=invert[op],name=label(term);
        let dest,source=a.filter((_,k)=>k!==i);
        if(term.kind==='multiple' && inv==='+'){
          // Undo moving bx across in ax = bx + c. Keep both x terms
          // intact so either orientation can group them again.
          dest=[change(term,''),change(b[0],'+')];
        } else if((inv==='+'||inv==='−') && b.length===2 && isNumber(b[0]) && b[1].name==='x' && b[1].op==='⋅'){
          // Moving +88 back to 8x restores the two terms 8x − 88.
          dest=[mono(b[0].n),change(term,inv)];
        } else if(inv==='⋅' && b.length===1 && b[0].name==='x' && isNumber(term)){
          dest=[change(term,''),change(b[0],'⋅')];
        } else if(isProduct({op}) && b.length>1){
          if(b.length!==2)return;
          if(inv==='⋅' && isVariable(b[0])){
            dest=[change(term,''),group(b,'⋅')];
          } else if(inv==='÷' && b.every(isNumber)){
            // A factor divides the entire opposite expression. Preserve
            // the parentheses if the child moves it before simplifying.
            dest=[group(b),change(term,'÷')];
          } else return;
        } else dest=[...b,change(term,inv)];
        if(source[0].kind!=='multiple' || isNumber(term))source=normalize(source);
        const after=other(sides,s,source,dest);
        const to=s?'left':'right';
        const how={'+':'Subtract '+name+' from both sides.','−':'Add '+name+' to both sides.',
          '⋅':'Divide both sides by '+name+'.','÷':'Multiply both sides by '+name+'.'}[op];
        const why=term.kind==='group' && inv==='⋅'?'Multiply both sides by the whole group. On the '+(s?'right':'left')+', dividing and multiplying by the same group cancel.':how;
        const cue=guide || 'Drag '+(term.op==='+'||term.op==='−'?term.op+' ':'')+name+' to the '+to+'.';
        add(rank,i,0,after,cue,why,inv,op);
      }
      if(first.kind==='known'){
        combine(0,1,[num(first.n),a[1]],'Drag the '+label(first)+' onto the other fruit to use the clue.','The pair is worth '+first.n*2+', so one is worth '+first.n+'.');
        continue;
      }
      if(first.kind==='group' && isNumber(first.items[0])){
        const value=arithmetic(...first.items);
        const rate=a[1].name==='minutes';
        combine(0,1,[num(value),...a.slice(1)],rate?'Simplify the group to find the change in one minute.':'Simplify inside the parentheses first.',
          text(first.items)+' = '+value+(rate?' each minute.':'.'),1);
        if(a.length===3)cross(2,last.op,5);
        if(last.op==='÷')cross(1,last.op,8);
        continue;
      }
      if(a.length===1)continue;
      if(a.every(isVariable)) {
        for(let i=1;i<a.length;i++){
          combine(i,0,[num(a.length),variable(first.name,'⋅')],'Drag a picture onto the first one to group them.',a.length+' identical pictures make '+a.length+' equal groups.');
        }
        continue;
      }
      if(first.kind==='multiple' && last.kind==='multiple'){
        const n=first.n-last.n;
        combine(1,0,normalize([mono(n)]),'Bring the two x terms together.',label(first)+' − '+label(last)+' = '+n+'x.');
        cross(1,'−',9);
        continue;
      }
      if(first.kind==='multiple' && isNumber(last) && isNumber(b[0])){
        cross(1,last.op,1);
        const n=first.n;
        if(n>1 && last.n%n===0){
          const part=last.n/n;
          combine(0,1,[num(n),group([variable('x'),num(part,last.op)],'⋅')],
            'Drag '+label(first)+' onto '+last.n+' to factor out '+n+'.',
            'Both terms have a factor of '+n+'. Put '+n+' outside the parentheses.',6,'factor');
        }
        continue;
      }
      if(first.kind==='multiple' && last.op==='+'){
        cross(0,'+',1,'Drag '+label(first)+' across to join the other x terms.');
        continue;
      }
      if(a[1].kind==='group'){
        if(a[1].op==='÷'){
          cross(1,'÷',0,'Drag the whole group across the equals sign.');
        }else{
          cross(0,'⋅',1,'Drag the '+first.n+' across to divide.');
          const [x,part]=a[1].items;
          if(x.name==='x' && isNumber(part) && (part.op==='+'||part.op==='−')){
            const n=first.n,product=n*part.n;
            combine(0,1,[mono(n),num(product,part.op)],
              'Drag '+n+' onto '+label(a[1])+' to distribute.',
              'Multiply both parts by '+n+'. '+n+' ⋅ x '+part.op+' '+n+' ⋅ '+part.n+' = '+n+'x '+part.op+' '+product+'.',2,'distribute');
          }
          cross(1,'⋅',9,'Drag the group back to divide.');
        }
        continue;
      }
      if(isNumber(first) && isNumber(a[1])){
        const next=a[1],value=arithmetic(first,next);
        const exp=first.n+' '+next.op+' '+next.n;
        if(Number.isInteger(value))combine(1,0,[num(value),...a.slice(2)],
          'Drag '+next.n+' onto '+first.n+' to simplify.',exp+' = '+value+'.');
        if(a.length===3 && (last.op==='+'||last.op==='−'))cross(2,last.op,8);
        if(a.length===2){
          if(!isProduct(next) || b.length===1 || isVariable(b[0]))cross(1,next.op,8);
          if((next.op==='+'||next.op==='⋅') && b.length===1 && isVariable(b[0]))cross(0,next.op,9);
        }
        continue;
      }
      if(a.length===3 && (isVariable(a[1]) || isVariable(first))) {
        cross(2,last.op,1);
        continue;
      }
      if(a.length===2 && isVariable(first)){
        cross(1,last.op,3);
      } else if(a.length===2 && isVariable(last)) {
        cross(0,last.op,3);
      }
    }
    return all.sort((x,y)=>x.rank-y.rank);
  }
  globalThis.MoveMath={initial,solved,moves,label,text,equation};
})();
