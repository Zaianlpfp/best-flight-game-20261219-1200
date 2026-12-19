'use strict';
/* sound-synth.js — every sound is synthesized: a puttering prop engine that
   follows RPM, slipstream wind, ring chimes, a stall warbler, parcel thumps
   and a soft dusk pad on the menu. No audio files, no network. */
window.EMBER = window.EMBER || {};

EMBER.createSoundSynth = function createSoundSynth() {
  let ctx = null, master = null, engineOsc = null, engineGain = null;
  let windSource = null, windGain = null, muted = false, alarmTimer = 0;

  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 62;
    const engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(engineFilter); engineFilter.connect(engineGain); engineGain.connect(master);
    engineOsc.start();
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    windSource = ctx.createBufferSource(); windSource.buffer = noiseBuffer; windSource.loop = true;
    const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 760;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    windSource.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
    windSource.start();
    return true;
  }

  function tone(freq, dur, type, gainValue, slideTo) {
    if (!ensureContext()) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(gainValue || 0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(); osc.stop(ctx.currentTime + dur + 0.02);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    updateEngine(throttle, speedMps, stalled, dt) {
      if (!ctx || !engineOsc) return;
      const rpm = 0.25 + throttle * 0.95;
      engineOsc.frequency.setTargetAtTime(48 + rpm * 74, ctx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.028 + throttle * 0.075, ctx.currentTime, 0.1);
      windGain.gain.setTargetAtTime(Math.min(0.11, speedMps / 900), ctx.currentTime, 0.15);
      alarmTimer -= dt;
      if (stalled && alarmTimer <= 0) { tone(880, 0.16, 'square', 0.05, 660); alarmTimer = 0.42; }
    },
    ringChime(combo) { tone(880 + combo * 60, 0.34, 'sine', 0.18); tone(1320 + combo * 60, 0.42, 'sine', 0.10); },
    parcelThump() { tone(150, 0.22, 'sine', 0.22, 62); },
    photoShutter() { tone(1900, 0.06, 'square', 0.07); setTimeout(() => tone(1200, 0.07, 'square', 0.06), 70); },
    landingGrade(grade) {
      const notes = grade === 'BUTTER' ? [523, 659, 784, 1046] : grade === 'CRASH' ? [220, 164, 110] : [440, 554, 659];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.4, 'triangle', 0.16), i * 130));
    },
    crashNoise() { tone(90, 0.8, 'sawtooth', 0.24, 38); },
    menuPad() { [261, 329, 392].forEach((n) => tone(n, 2.4, 'triangle', 0.045)); },
  };
};
