let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function unlockAudio(): void {
  getAudioContext();
}

interface SoftToneOptions {
  frequency: number;
  durationMs: number;
  peakGain: number;
  delayMs?: number;
  cutoffHz?: number;
  type?: OscillatorType;
}

function playSoftTone({
  frequency,
  durationMs,
  peakGain,
  delayMs = 0,
  cutoffHz = 1350,
  type = 'sine',
}: SoftToneOptions): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delayMs / 1000;
    const end = now + durationMs / 1000;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    // Gentle low-pass filter removes harsh high harmonics
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.Q.setValueAtTime(0.7, now);

    // Soft ADSR-like envelope prevents clicks or pops
    const attackEnd = Math.min(now + 0.018, end - 0.01);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, attackEnd);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(end + 0.025);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

export function playCountdownTick(enabled: boolean, countLeft?: number): void {
  if (!enabled) return;
  const freq = countLeft === 1 ? 493.88 : 440; // B4 on final tick, A4 on 3 & 2
  playSoftTone({
    frequency: freq,
    durationMs: 75,
    peakGain: 0.045,
    cutoffHz: 1000,
    type: 'sine',
  });
}

export function playStartSpeakingChime(enabled: boolean): void {
  if (!enabled) return;
  playSoftTone({
    frequency: 523.25, // C5
    durationMs: 140,
    peakGain: 0.055,
    delayMs: 0,
    cutoffHz: 1400,
    type: 'triangle',
  });
  playSoftTone({
    frequency: 783.99, // G5
    durationMs: 220,
    peakGain: 0.06,
    delayMs: 95,
    cutoffHz: 1400,
    type: 'sine',
  });
}

export function playPhaseChangeChime(enabled: boolean): void {
  if (!enabled) return;
  playSoftTone({
    frequency: 587.33, // D5
    durationMs: 200,
    peakGain: 0.055,
    delayMs: 0,
    cutoffHz: 1300,
    type: 'sine',
  });
  playSoftTone({
    frequency: 739.99, // F#5
    durationMs: 280,
    peakGain: 0.06,
    delayMs: 120,
    cutoffHz: 1300,
    type: 'sine',
  });
}

export function playSessionCompleteChime(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
  notes.forEach((freq, idx) => {
    playSoftTone({
      frequency: freq,
      durationMs: idx === notes.length - 1 ? 420 : 180,
      peakGain: idx === notes.length - 1 ? 0.07 : 0.055,
      delayMs: idx * 105,
      cutoffHz: 1600,
      type: 'sine',
    });
  });
}

export function playSoundTogglePreview(enabled: boolean): void {
  if (!enabled) return;
  playSoftTone({
    frequency: 659.25, // E5
    durationMs: 120,
    peakGain: 0.05,
    cutoffHz: 1300,
    type: 'sine',
  });
}
