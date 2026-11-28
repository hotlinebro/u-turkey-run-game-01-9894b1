// All sound is synthesised with WebAudio: no audio files, no network. The context is
// created on the first user gesture (browsers block sound before one), and every effect
// is a few oscillators and noise bursts shaped by a gain envelope.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted || context.state === 'suspended') return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur);
  }

  function noise(dur, vol, lowpass) {
    if (!ensure() || muted || context.state === 'suspended') return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    /** Unlock audio after a gesture (a key press or click). */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** The turkey's gobble: three quick descending clucks. */
    gobble() {
      tone(520, 0.09, 'square', 0.25, 380);
      setTimeout(() => tone(470, 0.09, 'square', 0.25, 340), 90);
      setTimeout(() => tone(420, 0.14, 'square', 0.3, 280), 180);
    },
    jump() {
      tone(280, 0.16, 'sine', 0.3, 620);
    },
    slide() {
      noise(0.22, 0.2, 900);
    },
    pickup() {
      tone(880, 0.08, 'triangle', 0.3);
      setTimeout(() => tone(1320, 0.12, 'triangle', 0.3), 70);
    },
    thud() {
      tone(140, 0.18, 'sawtooth', 0.35, 70);
      noise(0.15, 0.3, 500);
    },
    /** The farmer's whistle when he spots the turkey and closes in. */
    whistle() {
      tone(1200, 0.12, 'sine', 0.22, 1600);
      setTimeout(() => tone(1600, 0.18, 'sine', 0.22, 1100), 130);
    },
    hide() {
      noise(0.35, 0.15, 600);
      tone(300, 0.25, 'sine', 0.15, 180);
    },
    caught() {
      tone(220, 0.5, 'sawtooth', 0.3, 55);
      setTimeout(() => tone(180, 0.6, 'sawtooth', 0.25, 50), 200);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.22, 'triangle', 0.3), index * 130);
      });
    },
  };
}
