// First find a missing side from the area. Then walk all four sides.
(() => {
  'use strict';
  // Each row stores width as an exact number of parts, then area in ft².
  const examples = [[25, 6, 35], [3, 2, 5], [5, 2, 8]];
  function gcd(a, b) {
    while (b) [a, b] = [b, a % b];
    return a;
  }
  function reduce(n, d) {
    const k = gcd(n, d);
    return [n / k, d / k];
  }
  function mixed(n, d) {
    [n, d] = reduce(n, d);
    if (d === 1) return String(n);
    return (n >= d ? Math.floor(n / d) + ' ' : '') + n % d + '/' + d;
  }
  function parts(s) {
    const [f, whole = '0'] = s.split(' ').reverse();
    const [n, d = 1] = f.split('/').map(Number);
    return [Number(whole) * d + n, d];
  }
  function problem(variant = 0) {
    const [w, d, area] = examples[variant % examples.length];
    const [l, b] = reduce(area * d, w);
    return {
      id:'garden', width:mixed(w, d), area, length:mixed(l, b),
      perimeter:mixed(2 * (w * b + l * d), d * b)
    };
  }

  function lengthSteps({width, area, length}) {
    const [n, d] = parts(width);
    const [whole, tail] = width.split(' ');
    const divisor = n + '/' + d;
    const reciprocal = d + '/' + n;
    const k = gcd(area, n), top = area / k, bottom = n / k;
    const total = top * d;
    const frames = [
      {line:[width, '⋅', 'x', '=', String(area)], from:0, to:4,
        cue:`Drag the width onto ${area}.`,
        why:'Divide both sides by the width to leave x by itself.',
        detail:`Width ⋅ length gives the area. To find the length, undo multiplication with division. ${width} means ${whole} + ${tail}.`},
      {line:['x', '=', String(area), '÷', width], convert:width,
        cue:'Write the width as one fraction.',
        why:`Each whole has ${d} parts. Count the whole feet first, then the extra pieces.`},
      {line:['x', '=', String(area), '÷', divisor], from:4, to:3,
        cue:`Drag ${divisor} onto ÷ to flip it.`,
        why:`Dividing by ${divisor} is the same as multiplying by ${reciprocal}.`,
        detail:`Only flip the number you divide by. ${divisor} ⋅ ${reciprocal} = 1, so they undo each other.`}
    ];
    if (k > 1) {
      frames.push({line:['x', '=', String(area), '⋅', reciprocal], from:4, to:2,
        cue:`Slide ${reciprocal} onto ${area} to simplify.`,
        why:`Divide ${area} and ${n} by ${k}. The numbers get smaller and the value stays the same.`,
        detail:`Think of ${area} as ${area}/1. The ${area} is on top and ${n} is underneath. ${area} ÷ ${k} = ${top} and ${n} ÷ ${k} = ${bottom}.`});
    }
    frames.push(
      {line:['x', '=', String(top), '⋅', d + '/' + bottom], from:4, to:2,
        cue:'Bring the factors together.',
        why:`Multiply the top by ${top}. Keep ${bottom} on the bottom.`,
        detail:`${top} ⋅ ${d} = ${total}. The fraction ${total}/${bottom} also means ${total} ÷ ${bottom}.`},
      {line:['x', '=', String(total), '÷', String(bottom)], from:4, to:2,
        cue:`Slide ${bottom} onto ${total} to count wholes.`,
        why:`Each group of ${bottom} parts makes one whole foot.`,
        detail:`${bottom} fits into ${total} a total of ${Math.floor(total / bottom)} times with ${total % bottom} left over. The leftover part is ${total % bottom}/${bottom} of a foot.`},
      {line:['x', '=', length], cue:`The length is ${length} feet!`,
        why:`${width} ⋅ ${length} = ${area} square feet. Now we know both side lengths.`}
    );
    return frames;
  }

  function perimeterSteps({width, length, perimeter}) {
    const [w, d] = parts(width), [l, b] = parts(length);
    const [u, v] = reduce(2 * w, d), [s, t] = reduce(2 * l, b);
    const widths = mixed(u, v), lengths = mixed(s, t);
    const doubles = (n, base, result) =>
      `Double the whole feet and the fraction. ${Math.floor(n / base)} ⋅ 2 = ${2 * Math.floor(n / base)} and ${n % base}/${base} ⋅ 2 = ${2 * (n % base)}/${base}. Together that’s ${result} feet.`;
    const frames = [
      {line:['P', '=', '2', '(', width, '+', length, ')'], from:2, to:4,
        cue:'Drag 2 onto the width.',
        why:'There are two short sides. Give the width a copy of the 2.',
        second:{to:6, cue:'Now drag the same 2 onto the length.',
          why:'There are two long sides too. Give the length its own copy of the 2.',
          partial:['P', '=', '2', '⋅', width, '+', '?', '⋅', length]},
        detail:'A width and a length take you halfway around. Multiply each by 2 to count all four edges.'},
      {line:['P', '=', '2', '⋅', width, '+', '2', '⋅', length], from:2, to:4,
        cue:'Drag the first 2 onto the width.',
        why:'Count both short edges together.', detail:doubles(w, d, widths)},
      {line:['P', '=', widths, '+', '2', '⋅', length], from:4, to:6,
        cue:'Drag the other 2 onto the length.',
        why:'Count both long edges together.', detail:doubles(l, b, lengths)}
    ];
    if (v > 1 && t > 1) {
      const denom = v * t / gcd(v, t);
      const left = (u % v) * (denom / v), right = (s % t) * (denom / t);
      const a = Math.floor(u / v), c = Math.floor(s / t);
      const sum = left + right;
      frames.push(
        {line:['P', '=', widths, '+', lengths], from:4, to:2,
          cue:'Bring the lengths together to match the pieces.',
          why:`Both ${v} and ${t} divide into ${denom}. Cut each foot into ${denom} equal pieces.`,
          detail:`Multiply top and bottom by the same number. ${u % v}/${v} = ${left}/${denom} and ${s % t}/${t} = ${right}/${denom}.`},
        {line:['P', '=', a + ' ' + left + '/' + denom, '+', c + ' ' + right + '/' + denom], from:4, to:2,
          cue:'Slide the matching pieces together.',
          why:`Add whole feet first, then add the pieces. The pieces stay the same size.`,
          detail:`${a} + ${c} = ${a + c} whole feet. ${left}/${denom} + ${right}/${denom} = ${sum}/${denom} of a foot.`},
        {line:['P', '=', String(a + c), '+', sum + '/' + denom], from:4, to:2,
          cue:'Move one more whole foot into the total.',
          why:`${denom}/${denom} makes one whole foot. There are ${sum - denom} pieces left.`,
          detail:`${sum}/${denom} = 1 + ${sum - denom}/${denom}. Add that extra foot to ${a + c}.`}
      );
    } else {
      frames.push({line:['P', '=', widths, '+', lengths], from:4, to:2,
        cue:'Add the two pairs of edges.',
        why:'Add the whole feet and keep the extra piece.',
        detail:`${widths} + ${Math.floor(s / t)} = ${u + Math.floor(s / t)} whole feet. Add the remaining ${s % t}/${t} of a foot.`});
    }
    frames.push({line:['P', '=', perimeter], cue:`The perimeter is ${perimeter} feet!`,
      why:'Perimeter counts feet along the edge. Area counts square feet inside.'});
    return frames;
  }

  const steps = (q, stage = 0) => stage === 0 ? lengthSteps(q) : perimeterSteps(q);
  globalThis.WordRectangle = {problem, steps};
  if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.WordRectangle;
})();
