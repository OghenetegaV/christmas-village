// Synthesised soundtrack: music-box carols (public domain melodies), winter wind and sleigh bells.
// No audio files needed. Browsers only allow sound after a click, so start() is called from "Enter the village".

const NOTE = n => { // 'C4', 'F#4', 'Bb3'
  const m = /^([A-G])([#b]?)(\d)$/.exec(n); const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
  const semi = base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
  return 440 * 2 ** ((semi - 69) / 12);
};
const seq = s => s.trim().split(/\s+/).map(t => { const [n, d] = t.split(':'); return [n, +d]; });

// Jingle Bells (chorus), in C. beats
const JINGLE = {
  bpm: 132,
  melody: seq(`E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:0.5 E5:4
    F5:1 F5:1 F5:1.5 F5:0.5 F5:1 E5:1 E5:1 E5:0.5 E5:0.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2
    E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:0.5 E5:4
    F5:1 F5:1 F5:1.5 F5:0.5 F5:1 E5:1 E5:1 E5:0.5 E5:0.5 G5:1 G5:1 F5:1 D5:1 C5:4`),
  bass: seq(`C3:4 C3:4 C3:4 C3:4 F3:4 C3:4 D3:4 G2:4 C3:4 C3:4 C3:4 C3:4 F3:4 C3:4 G2:4 C3:4`),
};
// We Wish You a Merry Christmas, in G, 3/4
const WEWISH = {
  bpm: 112,
  melody: seq(`D4:1 G4:1 G4:0.5 A4:0.5 G4:0.5 F#4:0.5 E4:1 E4:1 E4:1 A4:1 A4:0.5 B4:0.5 A4:0.5 G4:0.5 F#4:1 D4:1 D4:1
    B4:1 B4:0.5 C5:0.5 B4:0.5 A4:0.5 G4:1 E4:1 D4:0.5 D4:0.5 E4:1 A4:1 F#4:1 G4:2 R:1`),
  bass: seq(`R:1 G2:3 C3:3 A2:3 D3:3 B2:3 C3:3 D3:3 G2:3`),
};

export function createAudio() {
  let ctx, master, music, ambience, bells, started = false, muted = false, nextT = 0, song = 0, timer;
  const queue = [];

  function reverb() {
    const len = ctx.sampleRate * 2.8, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
    const cv = ctx.createConvolver(); cv.buffer = b; return cv;
  }

  function musicBox(freq, t, dur, vol = 0.22) {
    const out = ctx.createGain(); out.connect(music);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(vol, t + 0.005);
    out.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(1.4, dur * 2.2));
    for (const [mult, g, type] of [[1, 1, 'sine'], [2, 0.18, 'sine'], [3.01, 0.08, 'triangle'], [5.4, 0.04, 'sine']]) {
      const o = ctx.createOscillator(), gg = ctx.createGain(); o.type = type; o.frequency.value = freq * mult;
      gg.gain.value = g; o.connect(gg).connect(out); o.start(t); o.stop(t + Math.max(1.5, dur * 2.3));
    }
  }
  function pad(freq, t, dur, vol = 0.05) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = freq; o2.frequency.value = freq * 2.003;
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.25); g.gain.setTargetAtTime(0, t + dur * 0.9, 0.35);
    o.connect(f); o2.connect(f); f.connect(g).connect(music); o.start(t); o2.start(t); o.stop(t + dur + 2); o2.stop(t + dur + 2);
  }

  function scheduleSong(s, t0) {
    const spb = 60 / s.bpm; let t = t0;
    for (const [n, d] of s.melody) { if (n !== 'R') musicBox(NOTE(n), t, d * spb); t += d * spb; }
    let tb = t0; for (const [n, d] of s.bass) { if (n !== 'R') pad(NOTE(n), tb, d * spb); tb += d * spb; }
    return Math.max(t, tb);
  }
  function scheduler() {
    // keep about 6 seconds of music queued
    while (nextT < ctx.currentTime + 6) {
      const s = JINGLE; song++;
      nextT = scheduleSong(s, nextT) + 2.5;   // breath between carols
    }
  }

  function wind() {
    const len = ctx.sampleRate * 4, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.6;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 260; lfo.connect(lg).connect(f.frequency); lfo.start();
    const g = ctx.createGain(); g.gain.value = 0.25; src.connect(f).connect(g).connect(ambience); src.start();
  }

  function jingle(t, vol) {
    // one shake of sleigh bells: a cluster of short metallic pings
    for (let k = 0; k < 5; k++) {
      const tt = t + k * 0.018 + Math.random() * 0.01, base = 2400 + Math.random() * 1800;
      const g = ctx.createGain(); g.connect(bells);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(vol * (0.5 + Math.random() * 0.5), tt + 0.002); g.gain.exponentialRampToValueAtTime(0.0005, tt + 0.22);
      for (const m of [1, 1.47, 2.09]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = base * m; const gg = ctx.createGain(); gg.gain.value = 0.12 / m; o.connect(gg).connect(g); o.start(tt); o.stop(tt + 0.25); }
    }
  }

  return {
    get started() { return started; },
    /** true once the browser actually lets sound out (it may hold a context suspended until a tap) */
    get running() { return started && ctx.state === 'running'; },
    onchange: null,
    /** start, or wake a context the browser created suspended; safe to call on every tap */
    unlock() { if (!started) this.start(); else if (ctx.state !== 'running') ctx.resume().catch(() => {}); },
    get muted() { return muted; },
    start() {
      if (started) return; started = true;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      ctx.onstatechange = () => this.onchange && this.onchange();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const comp = ctx.createDynamicsCompressor(); comp.connect(master);
      const rv = reverb(), wet = ctx.createGain(); wet.gain.value = 0.5; rv.connect(wet).connect(comp);
      music = ctx.createGain(); music.gain.value = 0.9; music.connect(comp); music.connect(rv);
      ambience = ctx.createGain(); ambience.gain.value = 0.6; ambience.connect(comp);
      bells = ctx.createGain(); bells.gain.value = 0; bells.connect(comp); bells.connect(rv);
      nextT = ctx.currentTime + 0.6; scheduler(); timer = setInterval(scheduler, 1000);
      master.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 2.5);
    },
    toggle() {
      if (!started || ctx.state !== 'running') { this.unlock(); if (muted) { muted = false; master.gain.setTargetAtTime(0.85, ctx.currentTime, 0.2); } return false; }
      muted = !muted; master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.2);
      return muted;
    },
    /** soften the music under a voice message (on) and bring it back (off) */
    duck(on) { if (started) music.gain.setTargetAtTime(on ? 0.22 : 0.9, ctx.currentTime, on ? 0.25 : 0.8); },
    /** called every frame: sleighBells 0..1 */
    update(dt, sleighBells) {
      if (!started || muted) return;
      bells.gain.setTargetAtTime(sleighBells * 0.5, ctx.currentTime, 0.3);
      if (sleighBells > 0.05 && Math.random() < dt * 7) jingle(ctx.currentTime + 0.02, 0.4);
    },
  };
}
