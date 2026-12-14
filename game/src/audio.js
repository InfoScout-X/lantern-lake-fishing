// Every sound is synthesised here — no audio files to ship. A soft plucked
// pentatonic loop under water sounds: splash, nibble tick, bite bell, reel
// clicks and the little arpeggio when a fish lands in the creel.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = 0;
  let noteIndex = 0;
  const SCALE = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33]; // D major pentatonic-ish

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, filterFreq, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const env = ctx.createGain();
    env.gain.value = gain;
    src.connect(filter).connect(env).connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    // Called each frame; schedules a sparse plucked note every few seconds.
    update(dt) {
      if (!ctx || muted) return;
      musicTimer -= dt;
      if (musicTimer <= 0) {
        musicTimer = 2.6 + Math.random() * 2.4;
        const pattern = [0, 2, 4, 3, 5, 4, 2, 1];
        const freq = SCALE[pattern[noteIndex % pattern.length]];
        noteIndex += 1;
        tone(freq, 1.6, 'triangle', 0.045);
        tone(freq * 2, 0.9, 'sine', 0.016);
      }
    },
    cast() { noise(0.22, 0.05, 2400); tone(620, 0.28, 'sine', 0.03, 300); },
    splash() { noise(0.35, 0.14, 1100); tone(210, 0.2, 'sine', 0.05, 120); },
    nibble() { tone(880, 0.09, 'sine', 0.05); noise(0.08, 0.03, 1600); },
    bite() { tone(1318, 0.35, 'sine', 0.14); tone(1760, 0.3, 'sine', 0.1, null, 0.07); },
    hooked() { noise(0.4, 0.16, 900); tone(392, 0.3, 'triangle', 0.12, 587); },
    reelClick() { noise(0.03, 0.035, 3200); },
    caught() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, null, i * 0.09));
      noise(0.3, 0.08, 1000);
    },
    escaped() { tone(330, 0.5, 'triangle', 0.1, 196); },
    snapped() { noise(0.12, 0.2, 3800); tone(740, 0.4, 'sawtooth', 0.05, 180); },
    coin() { tone(1568, 0.16, 'sine', 0.1); tone(2093, 0.28, 'sine', 0.09, null, 0.07); },
    buy() { tone(784, 0.2, 'triangle', 0.12); tone(1175, 0.34, 'triangle', 0.12, null, 0.09); },
  };
}
