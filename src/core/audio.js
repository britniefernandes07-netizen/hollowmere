// src/core/audio.js — all music and sound is generated live in the browser (no audio files needed)
import { SETTINGS } from './settings.js';

export const AUDIO = (() => {
  let ctx = null, master, music, sfx, amb, rev, musicTimer = null, mood = 'mystery', windG, waveG, rainG, started = false;
  const SC = { mystery: [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 53, 57], [45, 52, 57, 61]], calm: [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]], grand: [[50, 57, 62, 66, 69], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64], [50, 57, 62, 66, 74]], storm: [[49, 56, 61, 64], [50, 57, 62, 65], [49, 56, 61, 64], [46, 53, 58, 61]] };
  const MEL = { mystery: [62, 65, 69, 70, 72, 74, 77], calm: [62, 66, 69, 71, 74, 78], grand: [62, 66, 69, 74, 78, 81], storm: [61, 64, 65, 68, 70] };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function noiseBuf(sec = 2) { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate); const d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 } return b }
  function whiteBuf(sec = 1) { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b }
  function impulse(sec = 3.5) { const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) } return b }
  function init() {
    if (ctx) return; ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.connect(ctx.destination);
    rev = ctx.createConvolver(); rev.buffer = impulse(); const revG = ctx.createGain(); revG.gain.value = 0.55; rev.connect(revG); revG.connect(master);
    music = ctx.createGain(); music.gain.value = SETTINGS.music / 100 * 0.5; music.connect(master); music.connect(rev);
    sfx = ctx.createGain(); sfx.gain.value = SETTINGS.sfx / 100; sfx.connect(master); const sr = ctx.createGain(); sr.gain.value = 0.25; sfx.connect(sr); sr.connect(rev);
    amb = ctx.createGain(); amb.gain.value = SETTINGS.sfx / 100 * 0.9; amb.connect(master);
    // wind
    const wn = ctx.createBufferSource(); wn.buffer = noiseBuf(4); wn.loop = true; const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = 0.8; windG = ctx.createGain(); windG.gain.value = 0.12; wn.connect(wf); wf.connect(windG); windG.connect(amb); wn.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 320; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    // waves
    const wv = ctx.createBufferSource(); wv.buffer = noiseBuf(4); wv.loop = true; const vf = ctx.createBiquadFilter(); vf.type = 'lowpass'; vf.frequency.value = 700; waveG = ctx.createGain(); waveG.gain.value = 0.0; wv.connect(vf); vf.connect(waveG); waveG.connect(amb); wv.start();
    const wl = ctx.createOscillator(); wl.frequency.value = 0.11; const wlg = ctx.createGain(); wlg.gain.value = 0.09; wl.connect(wlg); wlg.connect(waveG.gain); wl.start(); waveG.gain.value = 0.11;
    // rain
    const rn = ctx.createBufferSource(); rn.buffer = whiteBuf(2); rn.loop = true; const rf = ctx.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 1500; rainG = ctx.createGain(); rainG.gain.value = 0; rn.connect(rf); rf.connect(rainG); rainG.connect(amb); rn.start();
  }
  function pad(notes, t, dur, gain) {
    for (const n of notes) for (const det of [-6, 5]) {
      const o = ctx.createOscillator(); o.type = det < 0 ? 'sawtooth' : 'triangle'; o.frequency.value = mtof(n); o.detune.value = det;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = mood === 'grand' ? 2200 : 900; f.Q.value = 0.4;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain / notes.length * (det < 0 ? 0.35 : 1), t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur * 1.05);
      o.connect(f); f.connect(g); g.connect(music); o.start(t); o.stop(t + dur * 1.1);
    }
    const b = ctx.createOscillator(); b.type = 'sine'; b.frequency.value = mtof(notes[0] - 12); const bg = ctx.createGain(); bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(gain * 0.45, t + 1.5); bg.gain.linearRampToValueAtTime(0, t + dur); b.connect(bg); bg.connect(music); b.start(t); b.stop(t + dur + 0.1);
  }
  function pluck(n, t, gain = 0.12) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(n); const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(n) * 3.01; const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + 2.4); const g2 = ctx.createGain(); g2.gain.value = 0.15; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(music); o.start(t); o2.start(t); o.stop(t + 2.5); o2.stop(t + 2.5) }
  let ci = 0;
  function schedule() {
    if (!ctx) return; const t = ctx.currentTime + 0.05, chords = SC[mood], dur = mood === 'grand' ? 5 : 8;
    pad(chords[ci % chords.length], t, dur, mood === 'grand' ? 0.32 : 0.2);
    const mel = MEL[mood]; const n = mood === 'grand' ? 6 : 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) if (Math.random() < 0.8) pluck(mel[Math.floor(Math.random() * mel.length)] + (Math.random() < 0.3 ? 12 : 0), t + 0.6 + i * (dur / n) + Math.random() * 0.3, mood === 'grand' ? 0.1 : 0.07);
    ci++; musicTimer = setTimeout(schedule, dur * 1000 * 0.92);
  }
  const api = {
    start() { init(); if (ctx.state === 'suspended') ctx.resume(); if (!started) { started = true; schedule() } },
    get ready() { return !!ctx },
    setMood(m) { if (mood === m) return; mood = m; if (ctx && musicTimer) { clearTimeout(musicTimer); schedule() } },
    vol() { if (!ctx) return; music.gain.value = SETTINGS.music / 100 * 0.5; sfx.gain.value = SETTINGS.sfx / 100; amb.gain.value = SETTINGS.sfx / 100 * 0.9 },
    wind(v) { if (ctx) windG.gain.setTargetAtTime(v, ctx.currentTime, 0.8) },
    waves(v) { if (ctx) waveG.gain.setTargetAtTime(v, ctx.currentTime, 0.8) },
    rain(v) { if (ctx) rainG.gain.setTargetAtTime(v, ctx.currentTime, 0.6) },
    tone(f, dur, type = 'sine', g0 = 0.2, f2) { if (!ctx) return; const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); const g = ctx.createGain(); g.gain.setValueAtTime(g0, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + 0.05) },
    noise(dur, freq, g0 = 0.3, type = 'lowpass') { if (!ctx) return; const t = ctx.currentTime; const s = ctx.createBufferSource(); s.buffer = whiteBuf(Math.max(0.1, dur)); const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = ctx.createGain(); g.gain.setValueAtTime(g0, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(f); f.connect(g); g.connect(sfx); s.start(t); s.stop(t + dur) },
    step(run) { this.noise(0.09, run ? 900 : 650, run ? 0.16 : 0.11) },
    click() { this.tone(880, 0.08, 'triangle', 0.06) },
    hoot() { this.tone(520, 0.35, 'sine', 0.16, 470); setTimeout(() => this.tone(500, 0.55, 'sine', 0.14, 430), 380) },
    chime() { [74, 78, 81, 86].forEach((m, i) => setTimeout(() => this.tone(mtof(m), 1.4, 'sine', 0.09), i * 110)) },
    pick() { [79, 86].forEach((m, i) => setTimeout(() => this.tone(mtof(m), 0.8, 'triangle', 0.08), i * 90)) },
    door() { this.tone(110, 0.9, 'sawtooth', 0.05, 70); this.noise(0.6, 300, 0.12) },
    thunder() { this.noise(2.6, 160, 0.6); setTimeout(() => this.noise(1.8, 90, 0.4), 300) },
    swell() { if (!ctx) return; const t = ctx.currentTime; pad([50, 57, 62, 66, 69, 74], t, 6, 0.5); [74, 78, 81, 86, 90].forEach((m, i) => pluck(m, t + 0.8 + i * 0.25, 0.12)) },
    mech() { for (let i = 0; i < 3; i++) setTimeout(() => { this.noise(0.08, 2400, 0.2, 'bandpass'); this.tone(180, 0.12, 'square', 0.03) }, i * 70) },
    whisper() { this.noise(1.6, 3000, 0.05, 'bandpass') },
  };
  return api;
})();
