// Plain scripts keep the game playable from a local folder as well as GitHub Pages.
(() => {
  'use strict';

  const levels = [
    { name: 'Fruit friends', goal: 'Split the total in half to find one picture’s value.' },
    { name: 'Equal groups', goal: 'Split a total into three equal parts.' },
    { name: 'Missing pieces', goal: 'Subtract the part you know to find the missing part.' },
    { name: 'Undo subtraction', goal: 'Add the same amount to both sides.' },
    { name: 'Make groups', goal: 'Undo multiplication by dividing.' },
    { name: 'Share equally', goal: 'Undo division by multiplying.' },
    { name: 'Fruit swap', goal: 'Use one equation to solve another.' },
    { name: 'Two-step puzzles', goal: 'Work backward to get one picture alone.' },
    { name: 'Meet x', goal: 'Solve for a letter just like a picture.' },
    { name: 'Both sides', goal: 'Gather the x terms on one side of the equation.' }
  ];
  const fruits = ['apple', 'orange', 'pear', 'berry', 'cherry', 'lemon'];
  const names = { berry: 'strawberry', cherry: 'pair of cherries' };
  const plurals = { berry: 'strawberries', cherry: 'pairs of cherries' };
  const name = fruit => names[fruit] || fruit;
  const plural = fruit => plurals[fruit] || fruit + 's';
  const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const pick = items => items[random(0, items.length - 1)];
  function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = random(0, i);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  // Construct equations from known solutions. Only the displayed tokens become strings.
  const row = (...tokens) => tokens.map(String);
  const product = (n, fruit) => fruit === 'x' ? [String(n), 'x'] : row(n, '⋅', fruit);
  function problem(fruit, answer, rows, hints, explanation, steps = []) {
    const prompt = fruit === 'x' ? 'What is the value of x?' : `What is one ${name(fruit)} worth?`;
    const choices = shuffled([-3, -2, -1, 1, 2, 3].map(d => answer + d).filter(n => n >= 0));
    return { fruit, prompt, rows, answer, choices: shuffled([answer, ...choices.slice(0, 3)]), hints, explanation, steps };
  }

  // The last balance move leaves the arithmetic on screen for the learner.
  const inverse = { '+': '−', '−': '+', '⋅': '÷', '÷': '⋅' };
  function move(op, amount, hint, result) {
    const correct = `${op} ${amount}`;
    const wrongAmount = amount === 'x' ? '2x' : typeof amount === 'string' ? 'x' : amount + 1;
    const choices = shuffled([correct, `${inverse[op]} ${amount}`, `${op} ${wrongAmount}`]);
    return { choices, correct, hint, rows: [result] };
  }

  function matching(fruit, answer, count) {
    const total = count * answer;
    const terms = count === 2 ? [fruit, '+', fruit] : [fruit, '+', fruit, '+', fruit];
    const hints = [
      `Matching ${plural(fruit)} have the same value. Each gets an equal share of ${total}.`,
      count === 2 ? `Try doubling a choice. Does it make ${total}?` : `Divide ${total} by 3 to find one share.`
    ];
    return problem(fruit, answer, [row(...terms, '=', total)], hints,
      `${Array(count).fill(answer).join(' + ')} = ${total}. Each ${name(fruit)} is worth ${answer}.`);
  }

  function additive(fruit, answer, op, n, reversed = false) {
    const total = op === '+' ? answer + n : answer - n;
    const undo = inverse[op];
    const intro = fruit === 'x' ? 'The letter x stands for a mystery number. ' : '';
    const hint = op === '+' ? `Subtract ${n} from both sides to undo addition.` : `Add ${n} to both sides to undo subtraction.`;
    const terms = reversed ? [n, op, fruit] : [fruit, op, n];
    return problem(fruit, answer, [row(...terms, '=', total)],
      [intro + `What undoes ${op} ${n}?`, hint],
      `${total} ${undo} ${n} = ${answer}. Check with ${terms.map(t => t === fruit ? answer : t).join(' ')} = ${total}.`,
      [move(undo, n, hint, row(fruit, '=', total, undo, n))]);
  }

  function multiply(fruit, answer, n, extra = 0) {
    const subtotal = n * answer;
    const total = subtotal + extra;
    const op = extra > 0 ? '+' : '−';
    const b = Math.abs(extra);
    const terms = product(n, fruit);
    const hint = `Divide both sides by ${n} to leave just one ${name(fruit)}.`;
    const intro = fruit === 'x' ? `${n}x means ${n} ⋅ x.` : `There are ${n} equal groups.`;
    const steps = [];
    if (extra) {
      steps.push(move(inverse[op], b, `Undo ${op} ${b} first. Use ${inverse[op]} ${b} on both sides.`,
        row(...terms, '=', subtotal)));
    }
    steps.push(move('÷', n, hint, row(fruit, '=', subtotal, '÷', n)));
    return problem(fruit, answer, [row(...terms, ...(extra ? [op, b] : []), '=', total)], [
      extra ? `${intro} Undo the ${op} ${b} first.` : `${intro} What is one group worth?`,
      extra ? `${total} ${inverse[op]} ${b} = ${subtotal}. Now divide ${subtotal} by ${n}.` : hint
    ], extra ? `${total} ${inverse[op]} ${b} = ${subtotal}, then ${subtotal} ÷ ${n} = ${answer}.` :
      `${subtotal} ÷ ${n} = ${answer}. Check with ${n} ⋅ ${answer} = ${subtotal}.`, steps);
  }

  function divide(fruit, share, n) {
    const hint = `Multiply both sides by ${n} to undo division.`;
    return problem(fruit, share * n, [row(fruit, '÷', n, '=', share)],
      [`Imagine ${n} equal piles with ${share} in each. How many in all?`, hint],
      `${n} groups of ${share} make ${share * n}. Check with ${share * n} ÷ ${n} = ${share}.`,
      [move('⋅', n, hint, row(fruit, '=', share, '⋅', n))]);
  }

  function swap(fruit, answer) {
    const known = pick(fruits.filter(f => f !== fruit));
    const value = pick([2, 3, 4, 5, 6, 7, 8].filter(n => n !== answer));
    const total = answer + value;
    return problem(fruit, answer, [row(known, '+', known, '=', 2 * value), row(known, '+', fruit, '=', total)],
      [`Start with the two ${plural(known)}. Each is worth half of ${2 * value}.`,
        `Replace the ${name(known)} in the second line with ${value}. What goes with ${value} to make ${total}?`],
      `One ${name(known)} is ${2 * value} ÷ 2 = ${value}. So one ${name(fruit)} is ${total} − ${value} = ${answer}.`,
      [move('−', value, `One ${name(known)} is worth ${value}. Subtract it from both sides of the second line.`,
        row(fruit, '=', total, '−', value))]);
  }

  function bothSides(answer, left, right) {
    const difference = left - right;
    const value = difference * answer;
    const term = right === 1 ? 'x' : `${right}x`;
    const hints = [
      `${left}x means ${left} copies of x. Take away ${term} from both sides.`,
      `That leaves ${difference}x = ${value}. Divide both sides by ${difference}.`
    ];
    return problem('x', answer, [row(left, 'x', '=', ...(right === 1 ? ['x'] : [right, 'x']), '+', value)], hints,
      `${left}x − ${term} = ${difference}x, so ${difference}x = ${value}. Then ${value} ÷ ${difference} = ${answer}.`,
      [move('−', term, hints[0], row(difference, 'x', '=', value)),
        move('÷', difference, hints[1], row('x', '=', value, '÷', difference))]);
  }

  function lesson(levelIndex, replay = false) {
    const first = levelIndex === 0 && !replay;
    const pictures = first ? ['apple', ...shuffled(fruits.slice(1))] : shuffled(fruits);
    const values = shuffled([2, 3, 4, 5, 6, 7, 8, 9].filter(v => !first || v !== 5));
    if (first) values.unshift(5);
    return values.slice(0, 5).map((v, i) => {
      const fruit = pictures[i];
      const n = random(2, 4 + i);
      const offset = random(2, 8) * (i === 2 || i === 4 ? -1 : 1);
      switch (levelIndex) {
        case 0: {
          const item = matching(fruit, v, 2);
          if (first && i === 0) item.choices = [3, 4, 5, 6];
          return item;
        }
        case 1: return matching(fruit, v, 3);
        case 2: return additive(fruit, v, '+', n, i % 2 === 1);
        case 3: return additive(fruit, v + n, '−', n);
        case 4: return multiply(fruit, v, n);
        case 5: return divide(fruit, v, n);
        case 6: return swap(fruit, v);
        case 7: return multiply(fruit, v + 2, n, offset);
        case 8:
          if (i === 0) return additive('x', v, '+', n);
          if (i === 1) return additive('x', v + n, '−', n);
          return multiply('x', v + 2, n, i === 2 ? 0 : offset);
        case 9: {
          const right = i < 2 ? 1 : random(2, 4);
          return bothSides(v, right + random(2, i + 2), right);
        }
        default: throw new RangeError('Unknown lesson');
      }
    });
  }

  const ranges = {
    easy: { sum: 20, tables: [2, 5, 10], factor: 10 },
    medium: { sum: 50, factor: 10 },
    hard: { sum: 100, factor: 12 }
  };

  function additionHint(a, b) {
    const small = Math.min(a, b), big = Math.max(a, b);
    if (!small) return 'Adding zero leaves the other number unchanged.';
    if (a === b) return `Double ${a}.`;
    if (big === small + 1) return `Double ${small}, then add one more.`;
    const gap = 10 - big % 10;
    if (gap < small && gap < 10) return `Start at ${big}. Add ${gap} to reach ${big + gap}, then add ${small - gap}.`;
    return small < 10 ? `Start at ${big} and count forward ${small}.` : 'Add the tens, then add the ones.';
  }

  function subtractionHint(a, b) {
    if (!b) return 'Taking away zero leaves the number unchanged.';
    if (a === b) return 'How much is left if you take everything away?';
    if (a - b <= 5) return `Count up from ${b} to ${a}. How many steps did you take?`;
    const ones = a % 10;
    if (ones && b > ones) return `Take away ${ones} to reach ${a - ones}. Then take away ${b - ones}.`;
    return b < 10 ? `Count back ${b} from ${a}.` : 'Take away the tens, then take away the ones.';
  }

  function timesHint(a, b) {
    const small = Math.min(a, b), big = Math.max(a, b);
    if (small === 1) return 'Multiplying by 1 keeps the other number the same.';
    if (small === 2) return `Double ${big}.`;
    if (big === 10 || small === 10) return 'Multiplying a whole number by 10 adds a zero at the end.';
    if (small === 5) return `Think of 10 ⋅ ${big}, then take half.`;
    if (big === 9) return `Start with 10 ⋅ ${small}, then take away one group of ${small}.`;
    if (big > 10) return `Break ${big} into 10 and ${big - 10}. Multiply each by ${small}, then add.`;
    if (small <= 4) return `Try adding ${small} groups of ${big}.`;
    return `Break ${small} into 5 and ${small - 5}. Multiply each by ${big}, then add.`;
  }

  function flash(ops, difficulty) {
    const range = ranges[difficulty];
    if (!range || !ops.length) throw new RangeError('Choose a difficulty and at least one operation');
    const op = pick(ops);
    if (op === '+' || op === '−') {
      const sum = random(2, range.sum);
      const part = random(0, sum);
      const other = sum - part;
      if (op === '+') return { a: part, b: other, op, answer: sum, hint: additionHint(part, other),
        explanation: `${part} + ${other} = ${sum}. Check with ${sum} − ${other} = ${part}.` };
      return { a: sum, b: part, op, answer: other, hint: subtractionHint(sum, part),
        explanation: `${sum} − ${part} = ${other}, because ${other} + ${part} = ${sum}.` };
    }
    const table = range.tables ? pick(range.tables) : random(1, range.factor);
    const factor = random(1, range.factor);
    const total = factor * table;
    if (op === '⋅') return { a: factor, b: table, op, answer: total, hint: timesHint(factor, table),
      explanation: `${factor} ⋅ ${table} = ${total}. Check with ${total} ÷ ${table} = ${factor}.` };
    if (op === '÷') return { a: total, b: table, op, answer: factor,
      hint: `Think backward. What number times ${table} makes ${total}?`,
      explanation: `${total} ÷ ${table} = ${factor}, because ${factor} ⋅ ${table} = ${total}.` };
    throw new RangeError('Unknown operation');
  }

  const api = { levels, lesson, flash };
  globalThis.GroveMath = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
