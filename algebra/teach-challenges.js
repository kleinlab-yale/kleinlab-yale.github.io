(() => {
  'use strict';
  const repeat = (count, f) => Array.from({ length: count }, (_, i) => f(i)).join('');
  const key = id => id ? ' data-piece="' + id + '"' : '';
  const line = body => '<div class="tc-line">' + body + '</div>';
  const chip = (body, id, color = 'blue') => `<span class="tc-chip tc-${color}"${key(id)}>${body}</span>`;
  const grab = (body, label, id, cls = '') =>
    `<button type="button" data-grab class="tc-source ${cls}" aria-label="${label}"${key(id)}>${body}</button>`;
  const goal = (body, id, cls = '') => `<span data-goal class="tc-target ${cls}"${key(id)}>${body}</span>`;
  const done = body => line(chip(body + ' ✓', 'result', 'green'));
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function parts(value) {
    const [n, d = 1] = String(value).split('/').map(Number);
    return [n, d];
  }

  // Used only for the equal groups left at the end of multiplication chains.
  function boxes(count, each) {
    const across = count > 5 ? Math.ceil(count / 2) : count;
    const cols = Math.ceil(Math.sqrt(each));
    const groups = repeat(count, i => {
      const pile = repeat(each, j => `<i${key('coin' + (i * each + j))}></i>`);
      return `<span class="tc-box"><span class="tc-coins" style="--cols:${cols};--rows:${Math.ceil(each/cols)}" aria-hidden="true">${pile}</span></span>`;
    });
    return `<div class="tc-boxes" style="--across:${across}">${groups}</div>`;
  }

  // Each frame is one equivalent equation. Shared keys keep the actual
  // operands moving when an inverse operation takes effect on the next side.
  function divisors(q, { token = String }, frame, brief, route) {
    const [total, , , , op, amount, , , count] = q.rows[0];
    const size = Number(total) / Number(count);
    const inverse = { '−': '+', '+': '−', '⋅': '÷' }[op];
    const answer = { '−': size + Number(amount), '+': size - Number(amount), '⋅': size / Number(amount) }[op];
    const x = token('x');
    const inner = `${x} ${op} ${amount}`;
    const part = (value,id) => `<span${key(id)}>${value}</span>`;
    const move = (symbol, value, newSymbol, label, id) =>
      grab(`<span class="tc-sign" data-inverse="${newSymbol}">${symbol}</span>${value}`,label,id);
    const equation = (left, right) => `<div class="tc-eq">${left} = ${right}</div>`;
    const notation = (a,b) => `<div class="tc-notation" role="math">
      <span>${a} ÷ ${b}</span> = <span>${a} / ${b}</span> =
      <span class="tc-quotient"><span>${a}</span><span>${b}</span></span>
    </div>`;
    const undo = { '−': 'Add', '+': 'Subtract', '⋅': 'Divide by' }[op];
    const detail = { '−': `Add ${amount} to both sides to undo subtraction.`,
      '+': `Subtract ${amount} from both sides to undo addition.`,
      '⋅': `Divide both sides by ${amount} to undo multiplication.` }[op];
    const combine = (a, sign, b, leftID, rightID) =>
      goal(a, leftID) + ' ' + grab(sign + ' ' + b, `Calculate ${a} ${sign} ${b}`, rightID);

    frame('Move the whole group', brief ? `All three ways mean divide. Drag the group onto ${count} to multiply.` :
      `÷, / and the fraction bar all mean division. Multiply both sides by (x ${op} ${amount}) to undo it.`,
      notation(total,`(${inner})`) + equation(part(total,'total') + ' ' + move('÷',`(${inner})`,'⋅',`Move the divisor to ${count}`,'group'),
        goal(count,'factor')), 'Move the group');
    const canExpand = op === '+' || op === '−';
    const expanding = canExpand && route === 'distribute';
    const choice = (value,id,path,title) => `<button type="button" data-goal="${path}" data-tutor="${path==='finish'?'product':'route'}"
      aria-label="${title}" class="tc-target"${key(id)}>${value}</button>`;
    const divide = `Divide by ${count}`, distribute = `Distribute ${count}`;
    const left = canExpand ? choice(total,'total','divide',divide) : goal(total,'total');
    // While a product is unfinished, keep the original equation true. Only
    // mark the touched term and show its calculation on a separate line.
    function targets(first) {
      const term = (value,id,path,name) => first === id ? chip(value,id,'green') :
        choice(value,id,first?'finish':path,`Multiply ${name} by ${count}`);
      return `<span class="tc-terms">(${term(x,'x','distribute','x')}${op}${term(amount,'amount','distribute-number',amount)})</span>`;
    }
    const right = canExpand ? targets() : part(`(${inner})`,'group');
    const factor = move('',count,'÷',expanding ? distribute : divide,'factor');
    const product = group => '<span class="tc-product">'+factor+group+'</span>';
    frame(canExpand ? 'Both ways work!' : `Move ${count} left`, canExpand ?
      `Drag ${count} onto ${total} to divide. Or drag ${count} onto x and onto ${amount}, one at a time.` :
      `${count}(x ${op} ${amount}) means ${count} times the whole group. Drag ${count} onto ${total} to divide.`,
      (canExpand ? `<div class="tc-expand">${count}(${inner}) = ${count} ⋅ (${inner})</div>` : '') + equation(left,product(right)),
      expanding ? distribute : divide);
    if (expanding) {
      const times = Number(amount) * Number(count);
      const combined = answer * Number(count);
      function halfway(first) {
        const xFirst = first === 'x';
        const remaining = xFirst ? amount : 'x';
        const proof = `<div class="tc-expand"><b>${count}</b> ⋅ ${xFirst ? x : amount} = ${xFirst ? count+x : times}</div>`;
        return {
          text:`Now drag ${count} onto ${remaining}. Keep the ${op} sign between the two products.`,
          action:`Multiply ${remaining} by ${count}`,
          body:proof + equation(part(total,'total'),product(targets(first)))
        };
      }
      const middle = halfway('x'), other = halfway('amount');
      frame('One more multiplication',middle.text,middle.body,middle.action,
        {numberFirst:{text:other.text,html:scene(other.body),action:other.action}});
      const term = () => '<span class="tc-product">'+part(count,'factor')+part(x,'x')+'</span>';
      const multiplier = `<b>${count}</b>`;
      const proof = `<div class="tc-expand">${multiplier} ⋅ ${x} ${op} ${multiplier} ⋅ ${amount} = ${count}${x} ${op} ${times}</div>`;
      frame('You distributed!', `You multiplied both x and ${amount} by ${count}. Now ${undo.toLowerCase()} ${times} ${op==='−'?'to':'from'} both sides.`,
        proof + equation(goal(total,'total'),term()+move(op,times,inverse,`${undo} ${times}`,'amount')),
        `${undo} ${times}`);
      frame('Combine the numbers', `Drag ${inverse} ${times} onto ${total} to find the value of ${count}x.`,
        equation(combine(total,inverse,times,'total','amount'),term()),'Combine');
      frame('Find one x', `${count} copies of x make ${combined}. Drag ${count} across to divide both sides.`,
        equation(goal(combined,'total'),product(part(x,'x'))),divide);
      frame('Divide', `Drag ÷ ${count} onto ${combined}.`,
        notation(combined,count)+equation(combine(combined,'÷',count,'total','factor'),part(x,'x')),'Combine');
    } else {
      frame('Divide', `Drag ÷ ${count} onto ${total}.`,
        notation(total,count) + equation(combine(total,'÷',count,'total','factor'), part(inner,'group')), 'Combine');
      frame('Leave x alone', brief ? `Drag ${op} ${amount} onto ${size}. It becomes ${inverse} ${amount}.` : detail,
        equation(goal(size,'size'),part(x,'x')+' '+move(op,amount,inverse,`Move ${op} ${amount} to ${size}`,'amount')),
        `${undo} ${amount}`);
      frame('Combine the numbers', `Drag ${inverse} ${amount} onto ${size} to calculate ${size} ${inverse} ${amount}.`,
        equation(combine(size,inverse,amount,'size','amount'),part(x,'x')), 'Combine');
    }
    frame('Swap sides', 'Drag x to the left. Both sides still match.',
      equation(goal(answer,'answer'),grab(x,'Swap both sides','x')), 'Swap sides');
    frame(canExpand ? 'Both ways give the same x!' : 'You found x!', `Check it. ${total} ÷ (${answer} ${op} ${amount}) = ${total} ÷ ${size} = ${count}.`,
      equation(part(x,'x'),chip(answer,'answer','green')));
  }
  function stack(top, bottom) {
    return `<div class="tc-stack">${line(top)}${line(bottom)}</div>`;
  }
  function chains(q, { fraction }, frame) {
    const tokens = q.rows[0], up = [], down = [];
    tokens.forEach((t, i) => {
      if (i % 2 === 0) (tokens[i - 1] === '÷' ? down : up).push({ id: 'factor' + i, value: Number(t) });
    });
    const original = '<div class="tc-original">' + tokens.map((t, i) => i % 2 === 1 ? t :
      `<span class="tc-${tokens[i - 1] === '÷' ? 'purple' : 'blue'}">${t}</span>`).join(' ') + '</div>';
    const tiles = (list, src, dst) => list.map(item => {
      const { value, id } = item;
      if (item === src) return grab(value, 'Pair ' + value + ' with ' + dst.value, id);
      if (item === dst) return goal(value, id);
      return chip(value, id, list === up ? 'blue' : 'purple');
    }).join(' ⋅ ');
    const source = down.map(t => chip('÷ ' + t.value, t.id, 'purple')).join('');
    frame('Make one big fraction', 'Dividing by a number puts it below the line. Move the purple tiles together.',
      original + stack(tiles(up), goal('?', '', 'tc-wide')) + grab(source, 'Move the divisors below the line'),
      'Move the divisors');

    // Pair the exact factors selected by the lesson. A 1 may disappear only
    // when another factor is left on the same side of the fraction bar.
    function pair(topID, bottomID) {
      const a = up.find(t => t.id === 'factor' + topID), b = down.find(t => t.id === 'factor' + bottomID);
      const k = gcd(a.value, b.value);
      const label = k === b.value ? `${a.value} ÷ ${k} = ${a.value / k}` :
        fraction(a.value + '/' + b.value) + ' = ' + fraction(a.value / k + '/' + b.value / k);
      frame('Match a pair', `Pair ${b.value} with ${a.value}. Divide both by ${k} to keep the same value.`,
        original + stack(tiles(up, b, a), tiles(down, b, a)) + line(label), 'Divide both by ' + k);
      a.value /= k;
      b.value /= k;
      if (a.value === 1 && up.length > 1) up.splice(up.indexOf(a), 1);
      if (b.value === 1) down.splice(down.indexOf(b), 1);
    }
    if (tokens.length === 9) {
      pair(0, 8);
      pair(0, 2);
      pair(6, 2);
      pair(6, 4);
    } else if (tokens.length === 5) {
      pair(0, 2);
    } else if (tokens[3] === '⋅') {
      pair(0, 6);
      pair(4, 2);
    } else {
      pair(0, 2);
      pair(6, 4);
    }

    if (!down.length) {
      const [a, b] = up;
      frame('Multiply the last pair', `No divisors left! Make ${a.value} groups of ${b.value}.`,
        original + line(tiles(up, b, a)) + boxes(a.value, b.value), 'Multiply the tiles');
    }
    const [n, d] = parts(q.answer);
    const picture = d > 1 ? strip(d, n, 'part') : boxes(up[0].value, up[1].value);
    frame('Chain complete!', d > 1 ? `${n} out of ${d} equal parts. Each move kept the value the same.` :
      `${up[0].value} groups of ${up[1].value} give ${q.answer} in all.`, original + picture + done(fraction(q.answer)));
  }

  // A dark divider marks each whole. Keep individual cells addressable so
  // the counted parts can move between strips when the child adds or removes.
  function strip(d, n, id, opts = {}) {
    const total = (opts.wholes || Math.ceil(n / d)) * d;
    const cell = i => {
      const tint = i >= n ? 'empty' : i >= (opts.split ?? Infinity) ? 'extra' : 'filled';
      return `<i class="tc-${tint}${i && i % d === 0 ? ' tc-whole' : ''}"${i < n ? key(id + (i + (opts.offset || 0))) : ''}></i>`;
    };
    const cells = opts.remove ?
      repeat(opts.split, cell) +
      grab(repeat(n - opts.split, i => cell(i + opts.split)), 'Take away the orange pieces', '', 'tc-take') +
      repeat(total - n, i => cell(i + n)) : repeat(total, cell);
    return `<span class="tc-strip"${opts.remove ? '' : ' aria-hidden="true"'}>${cells}</span>`;
  }
  function mixedNumbers(q, { fraction: f }, frame) {
    const [left, op, mid, sign, last] = q.rows[0];
    const [whole, tail] = left.split(' '), [num, d] = parts(tail);
    const leftCount = Number(whole) * d + num;
    const ratio = q.steps.at(-1).correct, [h, k] = parts(ratio);
    const change = h * d / k;
    const adding = op === '+';
    const result = adding ? leftCount + change : leftCount - change;
    const sum = right => line(f(left) + ' ' + op + ' ' + f(right));
    const original = line(f(left) + ' ' + op + ' ' + chip(f(mid) + ' ' + sign + ' ' + f(last), 'inner', 'purple'));

    if (sign === '⋅') {
      const [n, base] = parts(mid);
      frame('Multiply first', `Take ${last} copies of ${mid}. Slide the pieces together to make ${ratio}.`,
        original + grab(strip(base, n * Number(last), 'slice'), 'Join the pieces', '', 'tc-strip-holder') +
        goal(f(ratio), '', 'tc-wide'), 'Join the pieces');
    } else {
      const [n, a] = parts(q.steps[0].correct), [b] = parts(q.steps[1].correct);
      function unfold(mixed, denom, id, heading) {
        const wholes = Math.floor(n / denom), remainder = n % denom;
        frame('Count all the pieces',
          `Each whole has ${denom} pieces. Join ${wholes * denom} pieces with the extra ${remainder}.`,
          heading + line(grab(strip(denom, wholes * denom, id), 'Count the whole pieces', '', 'tc-multi tc-count-' + wholes) +
            ' + ' + goal(strip(denom, remainder, id, { offset: wholes * denom }), '', 'tc-single')) +
          line(f(mixed) + ' = ' + f(n + '/' + denom)), 'Count the pieces', {mixed:[mixed]});
      }
      unfold(mid, a, 'middle', original);
      if (b > 1) unfold(last, b, 'last', line(chip(f(n + '/' + a), 'middle0') + ' ÷ ' + f(last)));
      const leftSide = active => stack(active ? goal(n, 'middle0') : chip(n, 'middle0'), chip(a, 'denominator'));
      frame('Flip the second fraction', `Dividing by ${n}/${b} is the same as multiplying by ${b}/${n}. Swap the top and bottom.`,
        line(leftSide(false) + ' ÷ ' + stack(grab(n, 'Flip the divisor', 'last0'), goal(b, 'flip-bottom'))) +
        line('÷ ' + f(n + '/' + b) + ' → ⋅ ' + f(b + '/' + n)), 'Flip and multiply');
      frame('Cancel a matching pair', `One ${n} is above the line and one is below. The pair makes ${n} ÷ ${n}, which is 1.`,
        line(leftSide(true) + ' ⋅ ' + stack(chip(b, 'flip-bottom', 'purple'), grab(n, 'Cancel both ' + n + 's', 'last0'))) +
        line(f(n + '/' + n) + ' = 1'), 'Cancel the pair');
      if (gcd(b, a) > 1) {
        frame('Group equal pieces', `Group the ${a} tiny pieces in sets of ${gcd(a, b)}. The shaded part stays the same size.`,
          line(f(b + '/' + a) + ' = ' + f(ratio)) +
          grab(strip(a, b, 'group'), 'Group the shaded parts', '', 'tc-strip-holder') +
          goal(strip(k, h, 'large'), '', 'tc-strip-holder'), 'Group the pieces');
      }
    }

    if (d !== k) {
      frame('Make the pieces match', `Split each piece into ${d / k}. Now both fractions use ${d} equal parts per whole.`,
        sum(ratio) + line(f(ratio) + grab(strip(k, h, 'slice'), 'Split the pieces', '', 'tc-strip-holder')) +
        line(f(change + '/' + d) + goal(strip(d, change, 'target'), '', 'tc-strip-holder')), 'Split the pieces');
    }
    const units = Math.ceil(leftCount / d);
    const source = adding ? strip(d, change, 'sum', { offset: leftCount }) :
      strip(d, leftCount, 'sum', { split: result, remove: true });
    const target = adding ? strip(d, leftCount, 'sum') : f(change + '/' + d);
    const top = adding ? goal(target, '', 'tc-strip-holder') :
      `<div class="tc-strip-holder" style="--take:${change}">${source}</div>`;
    const bottom = adding ? `<div style="--units:${units}" class="tc-one">` +
      grab(source, 'Add the shaded pieces', '', 'tc-strip-holder') + '</div>' : goal('− ' + target, '', 'tc-wide');
    frame(adding ? 'Join the pieces' : 'Take away the pieces',
      adding ? `Add ${change} more pieces to the ${leftCount} you already have. Every ${d} makes a whole.` :
      `There are ${leftCount} pieces, including the whole strips. Take away ${change} orange pieces.`,
      sum(change + '/' + d) + top + bottom, adding ? 'Add the pieces' : 'Take them away', {mixed:[left]});
    frame('Count the wholes', `Each set of ${d} pieces is a whole. You have ${result} pieces in all.`,
      sum(ratio) + '<div class="tc-strip-holder">' + strip(d, result, 'sum', { split: leftCount, wholes: units }) +
      '</div>' + done(f(result + '/' + d) + ' = ' + f(q.answer)));
  }

  const scene = body => '<div class="tc-stage">' + body + '</div>';
  globalThis.teachChallenges = (q, level, tools, brief=false, route='divide') => {
    const frames = [];
    const frame = (title, text, body, action, options) => {
      frames.push({title, text, html:scene(body), action, ...options});
    };
    [divisors, chains, mixedNumbers][level - 12](q, tools, frame, brief, route);
    return frames;
  };
})();
