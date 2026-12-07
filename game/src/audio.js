// Morning Dew FC sound: every noise is made with WebAudio oscillators and
// filtered noise at play time, so the game ships no audio files. A kick thump,
// a pass tap, a referee whistle, a post ping, a triangle chime, a save thud and
// a crowd cheer that swells on goals. M toggles mute.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  function noise(dur, gain, filterFreq, type) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(t);
  }

  function cheer(big) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const dur = big ? 2.2 : 1.0;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * 0.7;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 900; filter.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(big ? 0.5 : 0.22, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(t);
  }

  function whistle(long) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const dur = long ? 0.55 : 0.16;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2350, t);
    osc.frequency.linearRampToValueAtTime(2500, t + dur);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 38; lfoGain.gain.value = 0.05;
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
    lfo.start(t); lfo.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    play(name, extra) {
      if (!ctx || muted) return;
      switch (name) {
        case 'kick': tone(extra && extra.dew ? 160 : 110, 0.16, 'sine', 0.5, 45); noise(0.05, 0.12, 500, 'lowpass'); break;
        case 'pass': tone(190, 0.07, 'triangle', 0.22, 90); break;
        case 'bounce': tone(140, 0.06, 'sine', 0.1, 80); break;
        case 'tackle': noise(0.09, 0.2, 700); tone(90, 0.1, 'sine', 0.25, 50); break;
        case 'whiff': noise(0.08, 0.08, 1200); break;
        case 'block': tone(100, 0.1, 'sine', 0.3, 55); break;
        case 'save': tone(120, 0.14, 'sine', 0.35, 60); cheer(false); break;
        case 'post': tone(1240, 0.35, 'triangle', 0.25, 900); break;
        case 'chime': tone(880, 0.12, 'sine', 0.16); setTimeout(() => tone(1174, 0.14, 'sine', 0.16), 70); setTimeout(() => tone(1568, 0.2, 'sine', 0.14), 140); break;
        case 'cheer': cheer(true); break;
        case 'whistle': whistle(true); break;
        case 'whistleShort': whistle(false); break;
        case 'click': tone(660, 0.05, 'triangle', 0.12); break;
        default: break;
      }
    },
  };
}
