export type SoundKind = 'water' | 'gong' | 'radio' | 'paper' | 'pencil' | 'tick' | 'arcade';

export interface TourAudio {
  play: (kind: SoundKind) => void;
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
}

export function createTourAudio(): TourAudio {
  let ctx: AudioContext | null = null;
  let noiseBuffer: AudioBuffer | null = null;
  let muted = false;

  function ensureContext(): AudioContext | null {
    if (muted || typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function ensureNoise(audio: AudioContext): AudioBuffer {
    if (!noiseBuffer) {
      const len = Math.floor(audio.sampleRate * 0.25);
      noiseBuffer = audio.createBuffer(1, len, audio.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  function playTone(
    audio: AudioContext,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainPeak: number,
    delay = 0,
  ) {
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function playFilteredNoise(audio: AudioContext, freq: number, q: number, duration: number, gainPeak: number) {
    const t = audio.currentTime;
    const src = audio.createBufferSource();
    src.buffer = ensureNoise(audio);
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(q, t);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  return {
    play(kind) {
      const audio = ensureContext();
      if (!audio) return;
      switch (kind) {
        case 'water':
          playTone(audio, 'sine', 360, 620, 0.14, 0.032);
          playTone(audio, 'sine', 740, 520, 0.22, 0.014, 0.02);
          break;
        case 'gong':
          playTone(audio, 'sine', 528, 526, 1.55, 0.058);
          playTone(audio, 'triangle', 1056, 1050, 0.9, 0.022);
          playTone(audio, 'sine', 1584, 1572, 0.55, 0.011);
          break;
        case 'radio':
          playTone(audio, 'triangle', 920, 260, 0.032, 0.05);
          playFilteredNoise(audio, 1900, 1.6, 0.065, 0.024);
          break;
        case 'paper':
          playFilteredNoise(audio, 1450, 0.85, 0.18, 0.034);
          break;
        case 'pencil':
          playFilteredNoise(audio, 2900, 1.8, 0.09, 0.026);
          break;
        case 'tick':
          playTone(audio, 'square', 680, 420, 0.028, 0.022);
          break;
        case 'arcade':
          playTone(audio, 'square', 440, 220, 0.085, 0.024);
          playTone(audio, 'square', 660, 880, 0.05, 0.014, 0.045);
          break;
      }
    },
    setMuted(next) { muted = next; },
    isMuted: () => muted,
  };
}
