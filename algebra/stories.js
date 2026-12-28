// In both stories a difference between two rates tells us what changes in a minute.
(() => {
  'use strict';

  const levels = [
    { name: 'Growing piles', goal: 'Find how much a pile grows each minute, then how long it takes.' },
    { name: 'Catching up', goal: 'Use the difference in speeds to find when a gap closes.' }
  ];
  const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const row = (...tokens) => tokens.map(String);

  function shuffle(numbers) {
    for (let i = numbers.length - 1; i > 0; i--) {
      const j = random(0, i);
      [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }
    return numbers;
  }

  function step(prompt, value, distractors, hint, equation) {
    return {
      prompt, correct: String(value), choices: shuffle([value, ...distractors]).map(String),
      hint, rows: [equation]
    };
  }

  function question(story, prompt, model, steps) {
    const { type, start, plus, minus, target, unit } = model;
    const rate = plus - minus;
    const amount = Math.abs(target - start);
    const answer = amount / rate;
    const nearby = [-3, -2, -1, 1, 2, 3].map(n => answer + n).filter(n => n > 0);
    const choices = shuffle([answer, ...shuffle(nearby).slice(0, 3)]);
    const change = type === 'change' ? 'The total grows' : 'The gap shrinks';
    const hints = [
      `${change} by ${rate} ${unit} a minute. How many groups of ${rate} make ${amount}?`,
      `Divide ${amount} by ${rate} to find the number of minutes.`
    ];
    const explanation = `${change} by ${rate} ${unit} a minute. ${amount} ÷ ${rate} = ${answer} minutes.`;
    return { story, prompt, fruit: 'minutes', rows: [], model, answer, choices, hints, explanation, steps };
  }

  // Starting pile, amount added per minute, amount removed per minute, elapsed minutes.
  const piles = [
    ['shells', 2, 3, 1, 3, (s, a, b) => `Jo has ${s} shells. Each minute she finds ${a} and gives ${b} away.`],
    ['blocks', 4, 5, 2, 4, (s, a, b) => `A tower has ${s} blocks. Each minute Sam adds ${a} and ${b} fall off.`],
    ['acorns', 9, 9, 4, 6, (s, a, b) => `A pile holds ${s} acorns. Each minute a squirrel adds ${a} and a mouse takes ${b}.`],
    ['sticks', 5, 7, 3, 10, (s, a, b) => `Finn’s pile has ${s} sticks. Each minute his friends add ${a} and Finn takes away ${b}.`],
    ['beads', 17, 16, 7, 8, (s, a, b) => `A tray holds ${s} beads. Each minute a machine drops in ${a} and Lea uses ${b}.`]
  ];

  function growing([unit, start, plus, minus, minutes, text], replay) {
    if (replay) {
      start += random(1, 4);
      plus += random(1, 3);
      minutes += random(-1, 2);
    }
    const rate = plus - minus;
    const gain = rate * minutes;
    const target = start + gain;
    return question(text(start, plus, minus), `How many minutes to reach ${target} ${unit}?`,
      { type: 'change', start, plus, minus, target, unit }, [
        step(`How many more ${unit} each minute?`, rate, [plus, plus + minus],
          `Start with the ${plus} added each minute. Take away ${minus} to find what stays.`,
          row(rate, '⋅', 'minutes', '+', start, '=', target)),
        step(`How many more ${unit} are needed in all?`, gain, [target, target + start],
          `You already have ${start} of the ${target} ${unit}. Take ${start} away from ${target}.`,
          row(rate, '⋅', 'minutes', '=', gain))
      ]);
  }

  // Follower, leader, their speeds in meters per minute, elapsed minutes.
  const chases = [
    ['robot', 'toy car', 8, 5, 4],
    ['duck', 'goose', 45, 39, 5],
    ['runner', 'walker', 105, 90, 6],
    ['dog', 'fox', 750, 720, 2],
    ['cyclist', 'skater', 332, 307, 9]
  ];

  function catching([follower, leader, plus, minus, minutes], replay) {
    if (replay) {
      plus += random(1, 3) * (minus > 80 ? 5 : 1);
      minutes += random(1, 3);
    }
    const rate = plus - minus;
    const start = rate * minutes;
    const story = `A ${follower} moves at ${plus} m/min. A ${leader} ${start} m ahead moves the same way at ${minus} m/min.`;
    const offset = rate > 10 ? 10 : 2;
    return question(story, `How many minutes until the ${follower} catches up?`,
      { type: 'chase', start, plus, minus, target: 0, unit: 'm' }, [
        step('By how many meters does the gap shrink each minute?', rate, [rate - offset, rate + offset],
          `Both move forward. The ${follower} gains only the extra distance. Try ${plus} − ${minus}.`,
          row(rate, '⋅', 'minutes', '=', start))
      ]);
  }

  function lesson(index, replay = false) {
    if (index === 0) return piles.map(pile => growing(pile, replay));
    if (index === 1) return chases.map(chase => catching(chase, replay));
    throw new RangeError('Unknown story lesson');
  }

  const api = { levels, lesson };
  globalThis.GroveStories = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
