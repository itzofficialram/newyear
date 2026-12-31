/* ═══════════════════════════════════════════════════════════
   ROMANTIC MUSIC — a soft, generative music-box lullaby
   built with the Web Audio API. No audio files needed.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const supported = !!AudioCtx;

  const BPM = 68;
  const STEP = 60 / BPM / 2;          // one eighth note
  const CHORD_STEPS = 8;
  const LOOKAHEAD = 0.28;

  // Lush, warm progression in D major: Dmaj9 – Bm9 – Gmaj9 – A6/9
  const CHORDS = [
    { pad: [50, 57, 61, 64], arp: [62, 66, 69, 73, 76, 73, 69, 66], bell: { 2: 81, 6: 78 } },
    { pad: [47, 54, 57, 62], arp: [59, 62, 66, 69, 74, 69, 66, 64], bell: { 0: 78, 5: 81 } },
    { pad: [43, 50, 54, 59], arp: [55, 59, 62, 66, 71, 74, 71, 66], bell: { 3: 83, 7: 86 } },
    { pad: [45, 52, 57, 61], arp: [57, 61, 64, 69, 73, 76, 73, 69], bell: { 0: 85, 4: 81 } }
  ];

  let ctx = null, master = null, dry = null, wet = null, delay = null;
  let playing = false;
  let timer = null;
  let step = 0;
  let nextTime = 0;
  let suspendTimeout = null;
  const listeners = new Set();

  function emit() {
    listeners.forEach((fn) => { try { fn(playing); } catch (e) { /* noop */ } });
  }

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function buildGraph() {
    ctx = new AudioCtx();

    master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    dry = ctx.createGain();
    dry.gain.value = 1;
    dry.connect(master);

    wet = ctx.createGain();
    wet.gain.value = 0.46;

    delay = ctx.createDelay(2);
    delay.delayTime.value = 0.47;

    const feedback = ctx.createGain();
    feedback.gain.value = 0.34;

    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2100;

    wet.connect(delay);
    delay.connect(tone);
    tone.connect(feedback);
    feedback.connect(delay);
    tone.connect(master);
  }

  function connectVoice(node, pan) {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan || 0;
      node.connect(panner);
      panner.connect(dry);
      panner.connect(wet);
    } else {
      node.connect(dry);
      node.connect(wet);
    }
  }

  function playKey(midi, time, level, duration, pan) {
    const freq = midiToFreq(midi);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(level, time + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3000, time);
    filter.frequency.exponentialRampToValueAtTime(1200, time + duration);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;

    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.value = freq * 2.003;
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(level * 0.17, time);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.55);

    osc.connect(env);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(env);
    env.connect(filter);
    connectVoice(filter, pan);

    osc.start(time);
    shimmer.start(time);
    osc.stop(time + duration + 0.08);
    shimmer.stop(time + duration + 0.08);
  }

  function playPad(notes, time, duration) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(1, time + 1.5);
    env.gain.setValueAtTime(1, time + duration - 1.7);
    env.gain.linearRampToValueAtTime(0.0001, time + duration + 1.3);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.4;
    filter.frequency.setValueAtTime(480, time);
    filter.frequency.linearRampToValueAtTime(980, time + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(560, time + duration + 1.2);

    filter.connect(env);
    env.connect(dry);
    const padSend = ctx.createGain();
    padSend.gain.value = 0.35;
    env.connect(padSend);
    padSend.connect(wet);

    notes.forEach((midi, i) => {
      const freq = midiToFreq(midi);
      [-5, 5].forEach((detune, j) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = detune + (i - 1.5) * 1.2;
        const g = ctx.createGain();
        g.gain.value = 0.026 / (j === 0 ? 1 : 0.85);
        osc.connect(g);
        g.connect(filter);
        osc.start(time);
        osc.stop(time + duration + 1.35);
      });
    });
  }

  function playBell(midi, time) {
    const freq = midiToFreq(midi);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(0.045, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 3.4);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = freq * 2;
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.12;

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(dry);
    const send = ctx.createGain();
    send.gain.value = 0.8;
    env.connect(send);
    send.connect(wet);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + 3.5);
    overtone.stop(time + 3.5);
  }

  function scheduleStep(index, time) {
    const chord = CHORDS[Math.floor(index / CHORD_STEPS) % CHORDS.length];
    const pos = index % CHORD_STEPS;

    if (pos === 0) {
      playPad(chord.pad, time, CHORD_STEPS * STEP);
    }

    const midi = chord.arp[pos];
    const noteLevels = [0.085, 0.064, 0.074, 0.06, 0.09, 0.06, 0.07, 0.058];
    const pan = Math.sin(index * 0.7) * 0.28;
    playKey(midi, time, noteLevels[pos] || 0.07, 2.5, pan);

    if (chord.bell && Object.prototype.hasOwnProperty.call(chord.bell, pos)) {
      playBell(chord.bell[pos], time + 0.035);
    }
  }

  function schedulerTick() {
    if (!playing || !ctx) return;
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      scheduleStep(step, nextTime);
      nextTime += STEP;
      step += 1;
    }
  }

  function fadeMaster(target, seconds) {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.exponentialRampToValueAtTime(Math.max(target, 0.0001), now + seconds);
  }

  function start() {
    if (!supported) return false;
    if (!ctx) buildGraph();
    if (suspendTimeout) { clearTimeout(suspendTimeout); suspendTimeout = null; }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (playing) return true;

    playing = true;
    step = 0;
    nextTime = ctx.currentTime + 0.15;
    fadeMaster(0.62, 2.2);
    schedulerTick();
    timer = setInterval(schedulerTick, 100);
    emit();
    return true;
  }

  function stop() {
    if (!ctx) { playing = false; emit(); return; }
    playing = false;
    if (timer) { clearInterval(timer); timer = null; }
    fadeMaster(0.0001, 0.55);
    suspendTimeout = setTimeout(() => {
      if (!playing && ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    }, 700);
    emit();
  }

  function toggle() {
    if (playing) stop(); else start();
    return playing;
  }

  window.RomanticMusic = {
    supported,
    start,
    stop,
    toggle,
    isPlaying: function () { return playing; },
    onChange: function (fn) {
      listeners.add(fn);
      return function () { listeners.delete(fn); };
    }
  };
})();
