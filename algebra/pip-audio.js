(() => {
  'use strict';

  const enabled = { voice: true, sound: true };
  const tracks = { voice: null, sound: null };
  const buffers = new Map();
  let context, ready, interacted = false;

  // Run resume() inside the gesture itself, before fetching or decoding. Touch
  // on iPad may require touchend even when pointerdown has already fired.
  function unlock() {
    interacted = true;
    if (document.hidden || !(enabled.voice || enabled.sound)) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      const fresh = !context || context.state === 'closed';
      if (fresh) context = new Audio();
      const running = context.state === 'running';
      ready = running ? Promise.resolve(true) : context.resume().then(() => true, () => false);
      if (fresh || !running) {
        const silent = context.createBufferSource();
        silent.buffer = context.createBuffer(1, 1, context.sampleRate);
        silent.connect(context.destination);
        silent.start();
      }
    } catch { ready = Promise.resolve(false); }
  }

  // One decode per recording, shared by any lines requested while it loads.
  // A failed request can be retried with another tap.
  function load(url) {
    if (!buffers.has(url)) {
      const request = fetch(url).then(response => {
        if (!response.ok) throw new Error('Audio unavailable');
        return response.arrayBuffer();
      }).then(data => context.decodeAudioData(data))
        .catch(error => {
          buffers.delete(url);
          throw error;
        });
      buffers.set(url, request);
    }
    return buffers.get(url);
  }

  function notify(error = false) {
    const { id = '', caption = '' } = tracks.voice || {};
    document.dispatchEvent(new CustomEvent('pipchange', { detail: { id, caption, error } }));
  }

  function stop(channel, error = false) {
    const job = tracks[channel];
    if (!job) return;
    tracks[channel] = null;
    clearTimeout(job.timer);
    if (job.source) {
      job.source.onended = null;
      job.source.stop();
      job.source.disconnect();
      job.gain.disconnect();
    }
    if (channel === 'voice') notify(error);
  }

  async function start(channel, job, [url, offset, duration]) {
    try {
      if (!context || context.state === 'closed') unlock();
      if (!context) throw new Error('No audio context');
      const [running, buffer] = await Promise.all([ready, load(url)]);
      // Only the last request on each channel can play, even if downloads
      // finish out of order or the same line is selected twice.
      if (tracks[channel] !== job) return;
      if (document.hidden || !running || offset >= buffer.duration) return stop(channel, true);
      clearTimeout(job.timer);
      const source = context.createBufferSource(), gain = context.createGain();
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(context.destination);
      const now = context.currentTime, volume = channel === 'voice' ? .95 : .32;
      const length = Math.min(duration, buffer.duration - offset);
      const fade = Math.min(.008, length / 3);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + fade);
      gain.gain.setValueAtTime(volume, now + length - fade);
      gain.gain.linearRampToValueAtTime(0, now + length);
      source.onended = () => {
        if (tracks[channel] === job) stop(channel);
      };
      source.start(now, offset, length);
      Object.assign(job, { source, gain });
    } catch {
      if (tracks[channel] === job) stop(channel, true);
    }
  }

  function play(channel, id) {
    const clip = window.PipClips?.[id];
    if (!enabled[channel] || document.hidden || !interacted || !Array.isArray(clip)) return false;
    stop(channel);
    const job = tracks[channel] = { id, caption: clip[3] };
    // Do not play feedback long after the answer that triggered it.
    job.timer = setTimeout(() => {
      if (tracks[channel] === job) stop(channel, true);
    }, channel === 'voice' ? 8000 : 1500);
    if (channel === 'voice') notify();
    start(channel, job, clip);
    return true;
  }

  function configure(settings) {
    for (const key of Object.keys(enabled)) {
      if (settings[key] !== undefined) enabled[key] = !!settings[key];
      if (!enabled[key]) stop(key);
    }
  }

  function quiet() {
    stop('voice');
    stop('sound');
  }
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
  window.addEventListener('pagehide', quiet);

  window.PipAudio = {
    configure, unlock,
    say: id => play('voice', id),
    effect: id => play('sound', id),
    stop: () => stop('voice'),
    current: () => tracks.voice?.id || ''
  };
})();
