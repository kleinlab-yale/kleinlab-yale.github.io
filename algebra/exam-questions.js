// Work backwards from a whole-number solution. A seed identifies a complete
// paper, so reopening it never changes the questions under a student's work.
(() => {
  'use strict';
  const sum = (...terms) => ['+', ...terms];
  const times = (k, group = 'x') => ['*', k, group];
  const over = (top, bottom) => ['/', top, bottom];
  const range = (low, high) => Array.from({ length: high - low + 1 }, (_, i) => i + low);

  function make(seed = 0) {
    const paper = [];
    const used = new Set();
    let state = Math.imul(seed, 0x9e3779b1);
    function pick(first, options) {
      if (!seed) return first;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return options[Math.floor(state / 4294967296 * options.length)];
    }
    const number = (first, low, high) => pick(first, range(low, high));
    const change = (first, max) => pick(first, range(-max, max).filter(n => Math.abs(n) >= 2));
    const answer = (first, low, high) => pick(first, range(low, high).filter(x => !used.has(x)));
    function add(x, left, right) {
      const sides = [left, right];
      if (number(0, 0, 3) === 1) sides.reverse();
      paper.push({ sides, answer: x });
      used.add(x);
    }

    // Each first argument to the pickers specifies the original paper.
    {
      const x = answer(7, 3, 14), a = number(3, 2, 6), b = change(5, 5);
      add(x, sum(times(a), b), a * x + b);
    }
    {
      const x = pick(18, [8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24].filter(n => !used.has(n)));
      const d = pick(3, [2, 3, 4, 5].filter(n => x % n === 0 && x / n >= 3));
      const b = change(-2, 2);
      add(x, sum(over('x', d), b), x / d + b);
    }
    {
      // The original grouped divisor is problem 3 on the first paper.
      const x = answer(20, 10, 21), q = number(8, 3, 8);
      const d = number(9, Math.max(3, x - 11), Math.min(10, x - 2));
      add(x, over(d * q, sum('x', d - x)), q);
    }
    {
      const x = answer(6, 5, 14), a = number(4, 2, 5), b = change(4, 4);
      add(x, a * (x + b), times(a, sum('x', b)));
    }
    {
      const x = answer(10, 3, 16), a = number(2, 2, 5);
      const d = pick(4, [2, 3, 4, 5].filter(n => a % n !== 0));
      const q = Math.floor(a * x / d) + number(2, 1, 2);
      add(x, over(sum(times(a), d * q - a * x), d), q);
    }
    {
      const x = answer(4, 3, 15), b = change(-4, 5);
      const a = number(2, 2, 3), extra = number(3, 2, 4);
      add(x, sum(times(a + extra), b), sum(times(a), extra * x + b));
    }
    {
      const x = answer(9, 4, 13), a = number(3, 2, 5), b = change(-2, 3);
      const c = number(7, 2, 9) * (b < 0 ? 1 : -1);
      add(x, sum(times(a, sum('x', b)), c), a * (x + b) + c);
    }
    {
      const x = answer(12, 3, 12), b = number(4, 2, 6);
      const q = number(3, 3, 5), c = pick(-1, [-2, -1, 1, 2]);
      add(x, sum(over(q * (x + b), sum('x', b)), c), q + c);
    }
    {
      const x = answer(5, 3, 13), a = number(2, 2, 4);
      const b = pick(3, [2, 3, 4].filter(n => n !== a)), c = change(-6, 8);
      const group = sum(times(a), times(b), c);
      const total = (a + b) * x + c;
      // Later papers also offer a three-term group. Either collect the
      // matching terms first or distribute over all three individually.
      if (seed % 2 && total <= 60) add(x, times(2,group), 2 * total);
      else add(x, group, total);
    }
    {
      const x = answer(15, 4, 20), d = number(2, 2, 5), c = number(6, 2, 7);
      const b = pick(-3, range(-6, 6).filter(n => n && (x + n) % d === 0 && x + n >= 2 * d));
      add(x, sum(over(sum('x', b), d), c), (x + b) / d + c);
    }
    {
      const x = answer(8, 3, 14), k = number(2, 2, 3);
      const a = k + number(3, 2, 3);
      const b = pick(-1, range(-3, 3).filter(n => n && a * (x + n) > k * x));
      add(x, times(a, sum('x', b)), sum(times(k), a * (x + b) - k * x));
    }
    {
      // Choose a common total for the two sides with different group sizes.
      const x = answer(11, 3, 16), k = number(2, 2, 4), a = k + number(2, 1, 2);
      const b = pick(2, range(1, k).filter(n => a * (x + n) % k === 0));
      const total = a * (x + b);
      add(x, times(a, sum('x', b)), times(k, sum('x', total / k - x)));
    }
    return paper;
  }

  globalThis.ExamQuestions = { make };
  if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.ExamQuestions;
})();
