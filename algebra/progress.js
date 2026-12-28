(() => {
  'use strict';

  const ops = ['+', '−', '⋅', '÷'];

  // Count local calendar dates across daylight saving changes.
  function day(now = new Date()) {
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  }

  function fresh() {
    return {
      xp: 0, streak: 0, last: null, quest: { start: null, count: 0 },
      wins: {}, current: 0, sessions: {}, equipped: {},
      facts: { ops: ops.slice(), difficulty: 'easy', timed: false },
      solved: 0, flashSolved: 0, best: 0, stats: {},
      voice: true, sound: true, reduced: false
    };
  }

  function daysLeft(state, today = day()) {
    return Math.max(0, Math.min(10, 10 - (today - (state.quest.start ?? today))));
  }

  function refresh(state, today = day()) {
    if (state.last !== null && state.last < today - 1) state.streak = 0;
    if (state.quest.count < 10 && !daysLeft(state, today)) {
      state.quest = { start: null, count: 0 };
    }
  }

  function credit(state, key, firstTry, today = day()) {
    refresh(state, today);
    if (state.last !== today) state.streak++;
    state.last = today;
    if (state.quest.start === null) state.quest.start = today;
    const stats = state.stats[key] ??= { total: 0, first: 0 };
    stats.total++;
    if (firstTry) stats.first++;
    const flash = ops.includes(key);
    state.xp += flash ? 5 : 10;
    if (flash) {
      state.flashSolved++;
      if (!(state.flashSolved % 10)) finish(state);
    } else state.solved++;
  }

  function finish(state, level) {
    if (level !== undefined) state.wins[level] = (state.wins[level] || 0) + 1;
    if (state.quest.count < 10) state.quest.count++;
  }

  function unlocked(state, item) {
    return item.xp === null ? state.quest.count >= 10 : state.xp >= item.xp;
  }

  const api = { ops, day, fresh, daysLeft, refresh, credit, finish, unlocked };
  globalThis.GroveProgress = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
