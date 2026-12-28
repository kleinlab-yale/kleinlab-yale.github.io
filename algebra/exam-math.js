// Expression paths start with 0 (left) or 1 (right). Inside an expression,
// index 0 is the operator and the operands are at 1, 2, ... . Operations
// return fresh expressions so every gesture can be undone, including detours.
(() => {
  'use strict';
  const is = (t, op) => Array.isArray(t) && t[0] === op;
  const int = Number.isSafeInteger;
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  const numeric = t => int(t) || is(t,'/') && int(t[1]) && int(t[2]);
  const constant = t => int(t) || Array.isArray(t) && t.slice(1).every(constant);
  const parts = n => int(n) ? [n,1] : n.slice(1);
  const gcd = (n,d) => d ? gcd(d,n%d) : Math.abs(n);
  function reduce(n,d) {
    const g = gcd(n,d) * Math.sign(d);
    return d === g ? n/g : ['/', n/g, d/g];
  }
  function compute(a,op,b) {
    const [n,d] = parts(a), [p,q] = parts(b);
    if (op === '+') return reduce(n*q + p*d, d*q);
    if (op === '*') return reduce(n*p, d*q);
    return reduce(n*q, d*p);
  }
  const negative = t => int(t) ? t < 0 : is(t,'-') || (is(t,'*') || is(t,'/')) && negative(t[1]);
  function neg(t) {
    if (int(t)) return -t;
    if (is(t,'-')) return t[1];
    if (is(t,'*')) return times(neg(t[1]), t[2]);
    if (is(t,'/')) return ['/', neg(t[1]), t[2]];
    return times(-1,t);
  }
  function times(a,b) {
    if (a === 0 || b === 0) return 0;
    if (a === 1) return b;
    if (b === 1) return a;
    return ['*',a,b];
  }
  function sum(...values) {
    const t = values.flatMap(v => is(v,'+') ? v.slice(1) : [v]).filter(v=>v!==0);
    return t.length < 2 ? t[0] ?? 0 : ['+', ...t];
  }
  const coeff = t => t === 'x' ? 1 : is(t,'*') && t[2] === 'x' && numeric(t[1]) ? t[1] : null;
  function multiply(a,b) {
    if (numeric(a) && numeric(b)) return compute(a,'*',b);
    if (numeric(a) && coeff(b) !== null) return times(compute(a,'*',coeff(b)),'x');
    if (numeric(b) && !numeric(a)) return times(b,a);
    return times(a,b);
  }
  function combine(a,op,b) {
    if (numeric(a) && numeric(b)) return compute(a,op,b);
    if (op === '+') {
      if (coeff(a) !== null && coeff(b) !== null) return times(compute(coeff(a),'+',coeff(b)),'x');
      if (same(a,neg(b))) return 0;
    }
    if (op === '*' && numeric(a) && coeff(b) !== null) return multiply(a,b);
    if (op === '/' && numeric(b) && coeff(a) !== null) return times(compute(coeff(a),'/',b),'x');
    return null;
  }
  const solved = sides => sides.some((t,i) => t === 'x' && int(sides[1-i]));
  const literal = t => int(t) || t === 'x';
  const withinBounds = t => literal(t) ? t === 'x' || Math.abs(t) <= 99999 :
    Array.isArray(t) && t.slice(1).every(withinBounds);
  const get = (tree, path) => path.reduce((node,i)=>node[i],tree);
  function change(tree,[i,...path],value) {
    if (i === undefined) return value;
    const copy = tree.slice();
    copy[i] = change(tree[i],path,value);
    if (copy[0] === '+') return sum(...copy.slice(1));
    if (copy[0] === '*') return times(copy[1],copy[2]);
    return copy;
  }
  function moves(sides) {
    const out = [];
    if (solved(sides)) return out;
    function add(from,to,after,kind,extra) {
      if (same(after,sides) || !after.every(withinBounds) || JSON.stringify(after).length>330) return;
      out.push({from,to,after,kind,...extra});
    }
    function local(t,path) {
      if (literal(t)) return;
      const [op,a,b] = t;
      for (let i=1; i<t.length; i++) local(t[i],[...path,i]);
      if (op === '*' && numeric(a) && is(b,'+')) {
        // A separate target for EVERY term. The UI records the learner's
        // products and substitutes the expanded sum only after the last one.
        const products = b.slice(1).map(term=>multiply(a,term));
        const after = change(sides,path,sum(...products));
        products.forEach((product,i) => {
          add([...path,1],[...path,2,i+1],after,'distribute',
            {product, index:i, count:products.length});
        });
      }
      for (let i=1; i<t.length; i++) for (let j=i+1; j<t.length; j++) {
        const value = combine(t[i],op,t[j]);
        if (value !== null) {
          const result = op === '+' ? sum(...t.slice(1,i),value,...t.slice(i+1,j),...t.slice(j+1)) : value;
          const after = change(sides,path,result);
          add([...path,i],[...path,j],after,'combine');
          add([...path,j],[...path,i],after,'combine');
        } else if (op === '+') {
          // Rebuild k(x + b) by moving the coefficient onto the number.
          // Drag the x instead to simply exchange the two signed terms.
          for (const [u,v] of [[i,j],[j,i]]) {
            const k=coeff(t[u]);
            if (int(k) && Math.abs(k)>1 && int(t[v]) && t[v]%k===0) {
              const grouped=times(k,sum('x',t[v]/k));
              const result=sum(...t.slice(1,i),grouped,...t.slice(i+1,j),...t.slice(j+1));
              add([...path,u,1],[...path,v],change(sides,path,result),'factor');
            }
          }
          const swapped = t.slice();
          [swapped[i],swapped[j]] = [t[j],t[i]];
          add([...path,i],[...path,j],change(sides,path,swapped),'reorder');
          add([...path,j],[...path,i],change(sides,path,swapped),'reorder');
        }
      }
    }
    for (const s of [0,1]) {
      const a=sides[s], b=sides[1-s];
      local(a,[s]);
      const cross = (from,left,right) => add([s,...from],[1-s],s ? [right,left] : [left,right],'cross');
      // Subtracting either side's signed term from both sides also works
      // for the first term, a whole product, or the last remaining term.
      if (is(a,'+')) {
        for (let i=1; i<a.length; i++) {
          cross([i],sum(...a.slice(1,i),...a.slice(i+1)),sum(b,neg(a[i])));
        }
      } else if (a !== 0) cross([],0,sum(b,neg(a)));
      if (is(a,'*')) {
        for (const i of [1,2]) {
          // Dividing by a variable group is reversible when the other
          // side is a nonzero constant. Its value then cannot be zero.
          if (numeric(a[i]) || (numeric(b) && b!==0 && constant(a[3-i]))) {
            if (a[i]!==0 && a[i]!==1) cross([i],a[3-i],['/',b,a[i]]);
          }
        }
      }
      if (is(a,'/')) {
        // Remove a denominator as ONE unit, never a term inside it.
        const d = a[2];
        if (numeric(d) || numeric(a[1]) && constant(b)) {
          const product = numeric(d) && !numeric(b) ? times(d,b) : times(b,d);
          cross([2],a[1],product);
        }
      }
    }
    return out;
  }
  globalThis.ExamMath = { moves, solved, get, is, negative, neg, numeric };
})();
