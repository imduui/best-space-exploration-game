// Starlight Salvage — synthesized sound: no audio files, all WebAudio.
// One clear job: every beep, ping and chime the game makes.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let thrustNodes = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, type, volume, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopThrust();
      return muted;
    },
    get muted() { return muted; },
    click() { tone(660, 0.07, 'triangle', 0.08); },
    scanPing() {
      tone(880, 0.5, 'sine', 0.12, 0, 440);
      tone(1320, 0.4, 'sine', 0.07, 0.12, 660);
    },
    discover() {
      tone(523, 0.16, 'triangle', 0.12);
      tone(659, 0.16, 'triangle', 0.12, 0.1);
      tone(784, 0.3, 'triangle', 0.14, 0.2);
    },
    mineTick() { tone(220 + Math.random() * 80, 0.06, 'square', 0.05); },
    dock() {
      tone(392, 0.14, 'sine', 0.12);
      tone(523, 0.22, 'sine', 0.12, 0.12);
    },
    alarm() { tone(196, 0.25, 'sawtooth', 0.07, 0, 147); },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.13, i * 0.13));
    },
    startThrust() {
      if (muted || thrustNodes) return;
      const ac = ensure();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      gain.gain.value = 0.0;
      gain.gain.linearRampToValueAtTime(0.035, ac.currentTime + 0.15);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      thrustNodes = { osc, gain };
    },
    stopThrust() {
      if (!thrustNodes || !ctx) return;
      const { osc, gain } = thrustNodes;
      thrustNodes = null;
      gain.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.12);
      osc.stop(ctx.currentTime + 0.15);
    },
  };
}
