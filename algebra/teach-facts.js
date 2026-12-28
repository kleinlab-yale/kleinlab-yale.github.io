(() => {
  'use strict';

  const repeat = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');
  const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;
  const board = (equation, picture) =>
    `<div class="tf-board"><div class="tf-equation">${equation}</div>${picture}</div>`;
  const result = ({a, b, op, answer}) =>
    `${a} ${op} ${b} = <strong class="tf-result">${answer}</strong>`;
  const move = (n, op, qty, label) =>
    `<span class="tf-goal" data-goal>${n}</span><button class="tf-grab" data-grab aria-label="${label}">${op} ${qty}</button>`;
  const fruit = (kind, i, marked = false) =>
    `<span class="tf-fruit tf-${kind}${marked ? ' tf-marked' : ''}" data-piece="fruit${i}"></span>`;

  // First bridge to a multiple of ten, then move whole tens and any leftover ones.
  function chunk(here, toMove, adding) {
    const ones = here % 10;
    const gap = ones && (adding ? 10 - ones : ones);
    if (gap) return Math.min(gap, toMove);
    return Math.floor(toMove / 10) * 10 || toMove;
  }

  function apples(q) {
    const {a, b, op, answer} = q;
    const adding = op === '+', total = adding ? answer : a;
    const cols = total <= 20 ? 5 : 10;
    const size = Math.min(33, Math.floor(124 / Math.max(1, Math.ceil(total / cols))));
    const frames = [];
    let here = a, remaining = b;
    function picture(moving) {
      const lo = adding ? here : here - moving;
      const tray = (start, n, label) => {
        const cells = repeat(n, i => {
          const id = start + i;
          return fruit('apple', id, id >= lo && id < lo + moving);
        });
        const blanks = repeat(n ? (cols - n % cols) % cols : cols, () => '<span class="tf-empty"></span>');
        return `<div class="tf-tray"><span>${n} ${label}</span><div class="tf-apples" aria-hidden="true">${cells}${blanks}</div></div>`;
      };
      return `<div class="tf-pair" style="--tf-n:${cols};--tf-size:${size}px">
        ${tray(0, here, adding ? 'here' : 'left')}
        <span aria-hidden="true">${moving ? (adding ? '←' : '→') : ''}</span>
        ${tray(here, total - here, adding ? 'to add' : 'taken')}
      </div>`;
    }
    do {
      const amount = chunk(here, remaining, adding);
      const next = here + (adding ? amount : -amount);
      const rest = remaining - amount;
      const action = adding ? `Add ${amount}` : `Take away ${amount}`;
      const equation = move(here, op, amount, action) + (rest ? ` ${op} ${rest}` : '') + ' = ?';
      const title = !amount ? 'What changes?' : rest ? `Start with ${here} ${op} ${remaining}` :
        amount % 10 === 0 ? 'Move whole tens' : adding ? 'Put the apples together' : 'Take apples away';
      let text;
      if (!amount) text = adding ? 'The second tray is empty. How many apples will join the first tray?' :
        'We are taking away zero apples. How many will stay?';
      else if (rest) text = `Split ${remaining} into ${amount} and ${rest}. ${action} first to reach ${next}.`;
      else text = `${action}. Count the apples ${adding ? 'together' : 'left in the first tray'}.`;
      frames.push({title, text, html:board(equation, picture(amount)), action});
      remaining = rest;
      here = next;
    } while (remaining);
    const text = !b ? `${adding ? 'Adding' : 'Taking away'} zero keeps the number at ${a}.` :
      !answer ? 'All the apples moved out. An empty tray means zero.' :
      adding ? `The two piles made ${count(answer, 'apple')} in all.` :
      `We moved ${b} out of the first tray. That leaves ${count(answer, 'apple')}.`;
    frames.push({title:adding ? 'Count the total' : 'Count what’s left', text,
      html:board(result(q), picture(0))});
    return frames;
  }

  // The first basket is the template for multiplication, and the share to count for division.
  function baskets(groups, each, filled, mode) {
    const cols = groups <= 3 ? groups : groups === 4 ? 2 : groups <= 6 ? 3 : 4;
    const rows = Math.ceil(groups / cols);
    const across = each === 4 ? 2 : each <= 6 || each === 9 ? Math.min(each, 3) : 4;
    const height = mode === 'count' ? 124 : 148;
    const size = Math.min(37, Math.floor((height / rows - 12) / Math.ceil(each / across)));
    const list = repeat(groups, i => {
      const full = i < filled;
      const items = repeat(each, j => full ? fruit('orange', j * groups + i) : '<span class="tf-empty"></span>');
      const focus = mode === 'share' && !i;
      const copy = mode === 'copy' && !i;
      const target = mode === 'copy' && i === 1;
      const tag = copy ? 'button' : 'div';
      const label = copy ? `Copy ${count(each,'orange')}` : full ? count(each,'orange') : 'Empty basket';
      return `<${tag} class="tf-basket${full ? '' : ' tf-open'}${focus ? ' tf-focus' : ''}"
        ${copy ? 'data-grab' : target ? 'data-goal' : 'role="img"'} aria-label="${label}">
        <span class="tf-oranges" aria-hidden="true">${items}</span>
      </${tag}>`;
    });
    return `<div class="tf-baskets" style="--tf-cols:${cols};--tf-n:${across};--tf-size:${size}px">${list}</div>`;
  }

  function multiply(q) {
    const {a, b} = q;
    const question = `${a} ⋅ ${b} = ?`;
    const frames = [{
      title:'Make equal groups',
      text:a === 1 ? `There’s just one basket of ${b}. Count the oranges.` :
        `We need ${a} baskets of ${b}. Copy the first basket into the next one.`,
      html:board(question, baskets(a, b, 1, a > 1 ? 'copy' : '')),
      action:a === 1 ? 'Count the oranges' : 'Copy the basket'
    }];
    if (a > 2) frames.push({
      title:'Two baskets full',
      text:`${b} + ${b} makes ${2*b}. Put ${b} in ${a === 3 ? 'the last basket' : 'each empty basket'} too.`,
      html:board(`${b} + ${b} = ${2*b}`, baskets(a, b, 2)),
      action:'Fill the rest'
    });
    if (a > 2) {
      const by = Array.from({length:a}, (_, i) => (i+1)*b);
      frames.push({
        title:b === 1 ? 'Count by ones' : `Count by ${b}s`,
        text:`Add ${b} for each basket. The last number is the total.`,
        html:board(question, baskets(a, b, a, 'count') + `<div class="tf-tally">${by.join(', ')}</div>`),
        action:'Check the total'
      });
    }
    frames.push({
      title:'All together',
      text:a === 1 ? `One group of ${b} is just ${b}.` :
        a === 2 ? `Two groups of ${b} make ${b} + ${b}, or ${q.answer}.` :
        `${a} groups of ${b} make ${count(q.answer,'orange')} in all.`,
      html:board(result(q), baskets(a, b, a))
    });
    return frames;
  }

  function divide(q) {
    const {a, b, answer} = q;
    const cols = Math.ceil(Math.sqrt(a * 1.5));
    const size = Math.min(34, Math.floor(150 / Math.ceil(a / cols)));
    const pile = `<div class="tf-pile" role="img" aria-label="${count(a,'orange')}"
      style="--tf-n:${cols};--tf-size:${size}px">${repeat(a,i=>fruit('orange',i))}</div>`;
    return [{
      title:'Share the oranges',
      text:b === 1 ? 'Put all the oranges in just one basket.' :
        `Share ${count(a,'orange')} among ${b} baskets. Give each basket one at a time.`,
      html:board(move(a, '÷', b, 'Share the oranges') + ' = ?', pile),
      action:'Fill the baskets'
    },{
      title:'Look at one basket',
      text:b === 1 ? 'Nothing was split up. Count the oranges in the basket.' :
        'Every basket has the same amount. Count just the green one.',
      html:board(`${a} ÷ ${b} = ?`, baskets(b, answer, b, 'share')),
      action:'Count one share'
    },{
      title:'Check with multiplication',
      text:`Each basket has ${count(answer,'orange')}. Multiply to check. ${b} ⋅ ${answer} = ${a}.`,
      html:board(result(q), baskets(b, answer, b, 'share'))
    }];
  }

  function teachFacts(q) {
    if (q.op === '+' || q.op === '−') return apples(q);
    if (q.op === '⋅') return multiply(q);
    if (q.op === '÷') return divide(q);
    throw new RangeError('Unknown Flash Facts operation');
  }

  globalThis.teachFacts = teachFacts;
  if (typeof module !== 'undefined' && module.exports) module.exports = teachFacts;
})();
