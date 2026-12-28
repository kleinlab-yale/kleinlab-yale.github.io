// Mixed numbers, using the same whole, numerator and denominator on each screen.
(() => {
  'use strict';

  function parts(value) {
    if (!['number','string'].includes(typeof value)) return null;
    const text = String(value).trim();
    const match = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(text);
    if (!match && !/^\d+$/.test(text)) return null;
    const whole = Number(match ? match[1] || 0 : text);
    const numerator = match ? Number(match[2]) : 0;
    const denominator = match ? Number(match[3]) : 1;
    if (!denominator || ![whole,numerator,denominator].every(Number.isSafeInteger)) return null;
    const product = whole * denominator;
    const total = product + numerator;
    if (!Number.isSafeInteger(total)) return null;
    return {whole, numerator, denominator, product, total};
  }

  // Keep the original denominator, even when the result can be reduced.
  function convert(value) {
    const info = parts(value);
    if (!info || !info.whole || !info.numerator || info.numerator >= info.denominator) return null;
    return { ...info, improper: info.total + '/' + info.denominator };
  }
  function equal(a,b) {
    const left = parts(a), right = parts(b);
    return !!left && !!right &&
      BigInt(left.total) * BigInt(right.denominator) === BigInt(right.total) * BigInt(left.denominator);
  }

  const icon = (name, size = 20) => globalThis.GroveArt.icon(name, size);
  const fraction = (n,d) => '<span class="frac"><span>' + n + '</span><span>' + d + '</span></span>';
  function strips({whole, denominator, numerator}) {
    // Large numbers can still be converted without drawing hundreds of cells.
    if (whole > 8 || denominator > 12 || whole * denominator > 48) return '';
    const strip = (count,tail) => '<span class="' + (tail ? 'md-extra' : '') + '">' +
      '<i></i>'.repeat(count) + '<i class="md-space"></i>'.repeat(denominator-count) + '</span>';
    return '<div class="md-strips" aria-hidden="true">' +
      strip(denominator, false).repeat(whole) + strip(numerator, true) + '</div>';
  }

  function panel(info, phase) {
    const {whole:w, numerator:n, denominator:d, product:p, total:t} = info;
    const cue = [
      'Drag the bottom ' + d + ' onto ' + w + ' to multiply.',
      'Drag ' + p + ' up to ' + n + ' to add.',
      'The denominator stays ' + d + '.'
    ][phase];
    const tile = (name, value, role, label) =>
      '<button type="button" class="md-piece md-' + role + '" data-md="' + name +
      '" aria-label="' + label + '">' + value + '</button>';
    const whole = tile('whole',w,'goal','Whole number ' + w);
    const product = tile('product',p,'grab','Add ' + p + ' pieces to ' + n);
    const top = tile('numerator',n,'goal','Numerator ' + n);
    const bottom = tile('denominator',d,'grab','Multiply the denominator ' + d + ' by ' + w);
    const arrow = '<svg viewBox="0 0 90 70" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (phase === 0 ? '<path d="M84 43Q28 77 9 16m-5 16 5-16 16 6"/>' :
        '<path d="M7 62Q21 10 81 10m-11-7 11 7-9 11"/><path d="M53 30v20m-10-10h20"/>') +
      '</svg>';
    const move = '<div class="md-motion">' +
      (phase === 0 ? whole : '<div class="md-count">' + product + '<small>pieces</small></div>') +
      arrow + '<div class="md-stack">' +
      (phase === 0 ? '<span>' + n + '</span>' : top) + '<i></i>' +
      (phase === 0 ? bottom : '<span>' + d + '</span>') + '</div></div>';
    const done = '<div class="md-result" role="math" aria-label="' + w + ' and ' + n + ' over ' + d +
      ' equals ' + t + ' over ' + d + '">' + w + fraction(n,d) + '<span>=</span>' +
      '<span class="md-answer">' + fraction(t,d) + '</span></div>';
    const count = '<div class="md-formula">' + w + ' ⋅ ' + d + ' = <b>' + p + '</b></div>';
    const note = [
      'The bottom number is the <b>denominator</b>. Each whole has ' + d + ' equal pieces.',
      count + 'The top number is the <b>numerator</b>. Add ' + (n === 1 ? '1 more piece.' : n + ' more pieces.'),
      count + '<div class="md-formula">' + p + ' + ' + n + ' = <strong>' + t + '</strong></div>'
    ][phase];
    return '<div class="md-pane">' +
      '<div class="md-cue">' + cue + '</div>' +
      '<div class="md-row">' + (phase === 2 ? done : move) +
      '<div class="md-note">' + strips(info) + '<div>' + note + '</div></div></div>' +
      (phase === 2 ? '<div class="md-actions">' +
      '<button type="button" class="link" data-md="replay">' + icon('restart',18) + ' Again</button>' +
      '<button type="button" class="primary" data-md="continue">Continue ' + icon('arrow',18) + '</button></div>' : '') +
      '</div>';
  }

  function mount(root, value, onFinish) {
    const info = convert(value);
    if (!info) throw new RangeError('Expected a positive mixed number');
    const widget = document.createElement('div');
    widget.className = 'md-widget';
    widget.setAttribute('aria-live','polite');
    root.replaceChildren(widget);
    let phase = 0, drag;
    const find = selector => widget.querySelector(selector);
    function draw(keyboard = false) {
      widget.dataset.phase = phase;
      widget.innerHTML = panel(info,phase);
      if (keyboard) find('.md-grab, [data-md="continue"]').focus({preventScroll:true});
    }
    function clear() {
      if (!drag) return;
      drag.ghost?.remove();
      drag.goal.classList.remove('md-over');
      drag = null;
    }
    function leave() {
      clear();
      widget.remove();
    }
    function near(event) {
      const rect = drag.goal.getBoundingClientRect();
      return event.clientX >= rect.left - 20 && event.clientX <= rect.right + 20 &&
        event.clientY >= rect.top - 20 && event.clientY <= rect.bottom + 20;
    }
    widget.addEventListener('pointerdown', e => {
      const source = e.target.closest('.md-grab');
      if (!source || drag || !e.isPrimary || e.button !== 0) return;
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, source, goal:find('.md-goal')};
      source.setPointerCapture(e.pointerId);
    });
    widget.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
        const ghost = document.createElement('span');
        ghost.textContent = drag.source.textContent;
        ghost.className = 'md-piece md-grab md-ghost';
        ghost.setAttribute('aria-hidden','true');
        widget.append(ghost);
        drag.ghost = ghost;
      }
      const frame = widget.getBoundingClientRect();
      const lift = e.pointerType === 'touch' ? 22 : 4;
      drag.ghost.style.transform = 'translate(' + (e.clientX - frame.left) + 'px,' +
        (e.clientY - frame.top - lift) + 'px) translate(-50%,-50%) rotate(-4deg)';
      drag.goal.classList.toggle('md-over',near(e));
    });
    function release(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const dropped = e.type === 'pointerup' && drag.ghost && near(e);
      const redraw = drag.ghost || e.type !== 'pointerup';
      clear();
      // Replace the dragged button even on a miss to discard Safari's follow-up click.
      if (dropped) phase++;
      if (redraw) draw();
    }
    for (const name of ['pointerup','pointercancel','lostpointercapture']) {
      widget.addEventListener(name,release);
    }
    widget.addEventListener('contextmenu', e => e.preventDefault());
    widget.addEventListener('click', e => {
      const el = e.target.closest('[data-md]');
      if (!el || drag) return;
      e.stopPropagation();
      if (el.dataset.md === 'continue') {
        leave();
        onFinish?.(info.improper);
        return;
      }
      phase = el.dataset.md === 'replay' ? 0 : phase + 1;
      draw(e.detail === 0);
    });
    draw();
    return leave;
  }

  function modal(title) {
    const dialog = document.createElement('dialog');
    dialog.className = 'md-dialog';
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML = '<div class="dialog-top"><h2>' + title + '</h2>' +
      '<button class="close" type="button" data-md="close" aria-label="Close">' + icon('close') +
      '</button></div><div class="md-body"></div>';
    const close = () => {
      if (dialog.open) dialog.close();
      dialog.remove();
    };
    dialog.addEventListener('close',close);
    dialog.addEventListener('keydown',e => e.stopPropagation());
    dialog.addEventListener('click',e => {
      e.stopPropagation();
      if (e.target.closest('[data-md="close"]')) close();
    });
    document.body.append(dialog);
    return {dialog, body:dialog.querySelector('.md-body'), close};
  }

  function open(value,onFinish) {
    if (!convert(value)) throw new RangeError('Expected a positive mixed number');
    const {dialog,body,close} = modal('Make an improper fraction');
    mount(body,value,result => {
      close();
      onFinish?.(result);
    });
    dialog.showModal();
    return close;
  }

  function entry(onSubmit) {
    const {dialog,body,close} = modal('Your answer');
    const field = (name,label) => '<label><input type="text" inputmode="numeric" ' +
      'autocomplete="off" maxlength="5" name="' + name + '" aria-label="' + label +
      '"><span>' + label + '</span></label>';
    body.innerHTML = '<form class="md-entry" novalidate>' +
      '<p>Enter a whole number, a fraction or both.</p>' +
      '<div class="md-fields">' + field('whole','Whole') + '<div>' +
      field('numerator','Top') + '<i></i>' + field('denominator','Bottom') + '</div></div>' +
      '<p class="md-error" role="alert"></p><button type="submit" class="primary" data-md="submit">' +
      'Use answer ' + icon('check',18) + '</button></form>';
    const form = body.querySelector('form');
    const error = form.querySelector('.md-error');
    form.addEventListener('input',() => {error.textContent='';});
    form.addEventListener('submit',e => {
      e.preventDefault();
      e.stopPropagation();
      const values = ['whole','numerator','denominator'].map(name => form.elements.namedItem(name).value.trim());
      const [w,n,d] = values;
      if (values.some(value => !/^\d*$/.test(value))) error.textContent = 'Use digits from 0 to 9.';
      else if (!w && !n && !d) error.textContent = 'Enter a number first.';
      else if (!!n !== !!d) error.textContent = 'Fill in both the top and bottom of the fraction.';
      else if (d && Number(d) === 0) error.textContent = 'The bottom number must be greater than zero.';
      else {
        const result = !d ? String(Number(w)) : (Number(w) ? Number(w) + ' ' : '') + Number(n) + '/' + Number(d);
        close();
        onSubmit(result);
      }
    });
    dialog.showModal();
    return close;
  }

  const api = {mount,open,entry,convert,equal};
  globalThis.MixedDrag = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
