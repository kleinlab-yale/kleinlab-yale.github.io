(() => {
  'use strict';

  const levels = [
    { name: 'Hidden divisors', goal: 'Find the value in brackets, then solve for x.' },
    { name: 'Clever chains', goal: 'Pair factors to make multiplication and division easier.' },
    { name: 'Mixed numbers', goal: 'Multiply or divide before adding or subtracting fractions.' }
  ];
  const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const pick = list => list[random(0, list.length - 1)];
  const rows = tokens => [tokens.map(String)];
  function shuffle(list) {
    const result = list.map(String);
    for (let i = result.length - 1; i > 0; i--) {
      const j = random(0, i);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  // Keep fractions exact and turn improper results into mixed numbers for display.
  function reduced(n, d) {
    let a = n, b = d;
    while (b) [a, b] = [b, a % b];
    return [n / a, d / a];
  }
  function fraction(n, d) {
    [n, d] = reduced(n, d);
    if (d === 1) return String(n);
    return (n > d ? Math.floor(n / d) + ' ' : '') + (n % d) + '/' + d;
  }
  // Options start with the correct value. Shuffle only after recording it.
  function neighbors(n) {
    const offsets = [-2, -1, 1, 2, 3].filter(k => n + k > 0);
    const options = [n];
    while (options.length < 4) {
      const [k] = offsets.splice(random(0, offsets.length - 1), 1);
      options.push(n + k);
    }
    return options;
  }
  const nearby = (n, d = 1) => neighbors(n).map(v => fraction(v, d));
  function fractionOptions(n, d) {
    [n, d] = reduced(n, d);
    return n === 1 ? neighbors(d).map(v => fraction(1, v)) : nearby(n, d);
  }
  function step(prompt, options, hint, next) {
    return { prompt, correct: String(options[0]), choices: shuffle(options.slice(0, 3)), hint, rows: rows(next) };
  }
  function puzzle(initial, steps, options, hints, explanation, fruit = 'answer') {
    const prompt = fruit === 'x' ? 'What is the value of x?' : 'What is the final answer?';
    return { fruit, prompt, rows: rows(initial), steps, choices: shuffle(options),
      answer: String(options[0]), hints, explanation };
  }

  // A ÷ (expression) = B. Build A from the intended divisor and quotient.
  function divisor(value, quotient, op, amount) {
    const a = value * quotient;
    const undo = { '+': '−', '−': '+', '⋅': '÷' }[op];
    const x = op === '+' ? value - amount : op === '−' ? value + amount : value / amount;
    const inner = ['x', op, amount];
    const first = step(`What is the value of ${inner.join(' ')}?`, nearby(value),
      `What number times ${quotient} makes ${a}? Try ${a} ÷ ${quotient}.`, [...inner, '=', value]);
    const second = step(`Which move on both sides undoes ${op} ${amount}?`,
      [`${undo} ${amount}`, `${op} ${amount}`, `${undo} ${amount + 1}`],
      `Use the opposite operation. Apply ${undo} ${amount} to both sides.`, ['x', '=', value, undo, amount]);
    return puzzle([a, '÷', '(', ...inner, ')', '=', quotient], [first, second], nearby(x),
      [`The whole bracket equals ${a} ÷ ${quotient}, which is ${value}.`,
        `Try a choice in ${inner.join(' ')}. Does it give you ${value}?`],
      `${x} ${op} ${amount} = ${value}, and ${a} ÷ ${value} = ${quotient}.`, 'x');
  }
  function divisors(replay) {
    const factor = random(2, 4);
    return replay ? [
      divisor(random(6, 10), random(2, 5), '+', random(2, 4)),
      divisor(random(5, 9), random(4, 7), '−', random(3, 6)),
      divisor(random(11, 15), random(4, 7), '+', random(5, 8)),
      divisor(random(7, 12), random(6, 9), '−', random(10, 18)),
      divisor(factor * random(4, 9), random(2, 5), '⋅', factor)
    ] : [
      divisor(6, 3, '+', 2), divisor(7, 4, '−', 2), divisor(14, 4, '+', 5),
      divisor(9, 8, '−', 11), divisor(24, 3, '⋅', 2)
    ];
  }

  // Reordering is safe here because each divisor travels with its division sign.
  const pairHint = d => `Dividing by ${d} means multiplying by 1/${d}. Factors can change places.`;
  function shortChain(a, b, c) {
    return puzzle([a * b, '÷', b, '⋅', c], [
      step(`What is ${a * b} ÷ ${b}?`, nearby(a),
        'Multiplication and division have the same priority. Work from left to right.', [a, '⋅', c])
    ], nearby(a * c), [`Now make ${a} groups of ${c}.`, `Count by ${c} a total of ${a} times.`],
    `${a * b} ÷ ${b} = ${a}, then ${a} ⋅ ${c} = ${a * c}.`);
  }
  function pairedChain(a, b, c, k) {
    return puzzle([a * b, '÷', c, '⋅', c * k, '÷', b], [
      step(`Pair the ends. What is ${a * b} ÷ ${b}?`, nearby(a), pairHint(b), [a, '÷', c, '⋅', c * k]),
      step(`What is ${c * k} ÷ ${c}?`, nearby(k), pairHint(c), [a, '⋅', k])
    ], nearby(a * k), [`The two pairs gave you ${a} and ${k}. Multiply them.`, `Count ${a} groups of ${k}.`],
    `Pair ${a * b} ÷ ${b} with ${c * k} ÷ ${c}. That gives ${a} ⋅ ${k} = ${a * k}.`);
  }
  function unitChain(a, b, c, k) {
    return puzzle([a * b, '÷', b, '÷', c * k, '⋅', k], [
      step(`What is ${a * b} ÷ ${b}?`, nearby(a), `What number times ${b} makes ${a * b}?`, [a, '÷', c * k, '⋅', k]),
      step(`Simplify ${k} ÷ ${c * k} as a fraction.`, fractionOptions(1, c),
        `Write ${k}/${c * k}. Divide top and bottom by ${k}.`, [a, '⋅', fraction(1, c)])
    ], fractionOptions(a, c), [`Take ${a} copies of 1/${c}.`, 'Multiply the numerator and keep the denominator.'],
    `${k}/${c * k} simplifies to 1/${c}. Then ${a} ⋅ 1/${c} = ${fraction(a, c)}.`);
  }
  function longChain(a, b, c, n, d) {
    const start = [a * b, '÷', a * c, '÷', d, '⋅', c * n, '÷', b];
    return puzzle(start, [
      step(`Pair the ends. What is ${a * b} ÷ ${b}?`, nearby(a), pairHint(b), [a, '÷', a * c, '÷', d, '⋅', c * n]),
      step(`Simplify ${a} ÷ ${a * c} as a fraction.`, fractionOptions(1, c),
        `Divide the top and bottom of ${a}/${a * c} by ${a}.`, [fraction(1, c), '÷', d, '⋅', c * n]),
      step(`Pair the factors. What is 1/${c} ⋅ ${c * n}?`, nearby(n),
        `Keep ÷ ${d} for later. Find one of ${c} equal parts of ${c * n}.`, [n, '÷', d])
    ], fractionOptions(n, d), [`Write the last division as ${n}/${d}.`,
      `Divide top and bottom by ${n / reduced(n, d)[0]} to simplify.`],
    `The factors give ${n} ÷ ${d}, which simplifies to ${fraction(n, d)}.`);
  }
  function chains(replay) {
    if (!replay) return [
      shortChain(4, 5, 3), pairedChain(4, 5, 3, 2), unitChain(2, 12, 3, 5),
      longChain(9, 8, 3, 5, 40), longChain(12, 8, 3, 6, 15)
    ];
    const factor = random(3, 6);
    const scale = random(2, 4);
    return [
      shortChain(random(3, 9), random(2, 9), random(2, 9)),
      pairedChain(random(3, 7), random(4, 8), random(2, 5), random(2, 5)),
      unitChain(2, random(6, 12), pick([3, 5, 7]), random(3, 6)),
      longChain(random(5, 10), random(6, 9), random(3, 5), factor, factor * random(3, 9)),
      longChain(random(8, 12), random(5, 9), random(2, 4), 2 * scale, pick([5, 7, 9]) * scale)
    ];
  }

  // N/F ÷ N/H = H/F. Pick denominators so the final addition or subtraction
  // can always use the first mixed number's denominator without an extra step.
  function mixed(whole, top, d, op, n, f, h) {
    const left = whole * d + top;
    const first = fraction(left, d);
    const middle = fraction(n, f), last = fraction(n, h);
    const ratio = fraction(h, f);
    const right = h * d / f;
    const result = op === '+' ? left + right : left - right;
    const final = [first, op, ratio];
    const steps = [
      step(`Division first. What is ${middle} as an improper fraction?`,
        [`${n}/${f}`, `${n - 1}/${f}`, `${n + 1}/${f}`],
        `Multiply ${Math.floor(n / f)} by ${f}, then add ${n % f}. Keep ${f} on the bottom.`,
        [first, op, `${n}/${f}`, '÷', last]),
      step(`To divide by ${last}, what do you multiply by?`,
        [`${h}/${n}`, `${n}/${h}`, `${h + 1}/${n}`],
        `Write ${last} as ${n}/${h}. Flip it to get the reciprocal.`,
        [first, op, `${n}/${f}`, '⋅', `${h}/${n}`]),
      step(`What is ${n}/${f} ⋅ ${h}/${n}?`, fractionOptions(h, f),
        `The ${n} on top and the ${n} on the bottom cancel. Simplify what remains.`, final)
    ];
    return puzzle([first, op, middle, '÷', last], steps, nearby(result, d),
      [`Use a common denominator. ${ratio} equals ${right}/${d}.`,
        `Try ${left}/${d} ${op} ${right}/${d}. Keep ${d} on the bottom.`],
      `Division gives ${ratio}. Then ${left}/${d} ${op} ${right}/${d} = ${fraction(result, d)}.`);
  }
  function mixedIntro(whole, d, factor) {
    const start = fraction(whole * d + 1, d);
    const unit = fraction(1, d);
    const part = fraction(1, d * factor);
    const result = whole * d + 2;
    return puzzle([start, '+', part, '⋅', factor], [
      step(`Multiply first. What is ${part} ⋅ ${factor}?`, fractionOptions(1, d),
        `Multiply the top by ${factor}, keep ${d * factor} on the bottom, then simplify.`, [start, '+', unit])
    ], nearby(result, d), ['Keep the whole number and add the fractions.', `Add ${unit} + ${unit}, then simplify.`],
    `${part} ⋅ ${factor} = ${unit}. Then ${start} + ${unit} = ${fraction(result, d)}.`);
  }
  function mixedNumbers(replay) {
    const whole = () => replay ? random(2, 5) : 2;
    const d = replay ? random(2, 4) : 2;
    return [
      mixedIntro(replay ? whole() : 1, replay ? random(4, 7) : 4, replay ? random(2, 4) : 2),
      mixed(whole(), 2 * d - 1, 2 * d, '−', d + 1, d, 1),
      mixed(replay ? whole() : 1, 1, 6, '+', replay ? pick([5, 7, 9]) : 5, 4, 2),
      mixed(whole(), 1, 6, '−', replay ? pick([10, 11, 13, 14]) : 11, 9, 3),
      mixed(replay ? whole() : 3, 1, 8, '−', replay ? pick([5, 7, 11]) : 7, 4, 3)
    ];
  }

  function lesson(levelIndex, replay = false) {
    const make = [divisors, chains, mixedNumbers][levelIndex];
    if (!make) throw new RangeError('Unknown challenge');
    return make(replay);
  }
  const api = { levels, lesson };
  globalThis.ChallengeMath = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
