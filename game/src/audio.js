// Tiny synthesized sounds for Dewdrop Hollow: no audio files, just the
// WebAudio oscillator, so the game ships no assets and loads nothing.
// Every sound is a short envelope; the caller names the event, not the notes.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = false;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx || null;
  }

  function tone(freq, start, duration, type = 'sine', volume = 0.12) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, ac.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(volume, ac.currentTime + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + duration + 0.05);
  }

  function splash() {
    const ac = ensure();
    if (!ac || muted) return;
    // Filtered noise burst: water from the can.
    const length = Math.floor(ac.sampleRate * 0.25);
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const gain = ac.createGain();
    gain.gain.value = 0.15;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  return {
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
    /** Unlock the audio context from a user gesture (browsers require it). */
    unlock() {
      ensure();
    },
    play(name) {
      if (muted) return;
      switch (name) {
        case 'plant':
          tone(520, 0, 0.12, 'sine', 0.1);
          tone(780, 0.07, 0.14, 'sine', 0.08);
          break;
        case 'water':
          splash();
          tone(300, 0, 0.18, 'sine', 0.05);
          break;
        case 'harvest':
          tone(523, 0, 0.1, 'triangle', 0.12);
          tone(659, 0.08, 0.1, 'triangle', 0.12);
          tone(784, 0.16, 0.16, 'triangle', 0.12);
          break;
        case 'sell':
          tone(880, 0, 0.1, 'square', 0.06);
          tone(1174, 0.09, 0.18, 'square', 0.06);
          break;
        case 'buy':
          tone(660, 0, 0.08, 'sine', 0.09);
          tone(880, 0.06, 0.1, 'sine', 0.09);
          break;
        case 'day':
          tone(392, 0, 0.15, 'sine', 0.09);
          tone(523, 0.12, 0.2, 'sine', 0.09);
          break;
        case 'festival':
          [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle', 0.12));
          break;
        case 'error':
          tone(160, 0, 0.16, 'sawtooth', 0.06);
          break;
        default:
          break;
      }
    },
  };
}
