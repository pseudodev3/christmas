/* Synthesized Celesta & Glockenspiel Holiday Music Box (Web Audio API)
 * Strictly opt-in (muted by default); plays real Christmas carol arrangements
 * and interactive glass-bell bulb notes.
 */

export type CarolId = 'silent-night' | 'merry-christmas' | 'deck-the-halls';

interface NoteStep {
  freq: number;
  beats: number;
  harmony?: number;
}

// Note frequencies (Hz)
const N = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
  R: 0,
};

const CAROLS: Record<CarolId, { bpm: number; notes: NoteStep[] }> = {
  'silent-night': {
    bpm: 104,
    notes: [
      { freq: N.G4, beats: 1.5, harmony: N.C4 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 1 },
      { freq: N.E4, beats: 3, harmony: N.C4 },
      { freq: N.G4, beats: 1.5, harmony: N.C4 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 1 },
      { freq: N.E4, beats: 3, harmony: N.C4 },
      { freq: N.D5, beats: 2, harmony: N.G4 },
      { freq: N.D5, beats: 1 },
      { freq: N.B4, beats: 3, harmony: N.G4 },
      { freq: N.C5, beats: 2, harmony: N.E4 },
      { freq: N.C5, beats: 1 },
      { freq: N.G4, beats: 3, harmony: N.E4 },
      { freq: N.A4, beats: 2, harmony: N.F4 },
      { freq: N.A4, beats: 1 },
      { freq: N.C5, beats: 1.5, harmony: N.F4 },
      { freq: N.B4, beats: 0.5 },
      { freq: N.A4, beats: 1 },
      { freq: N.G4, beats: 1.5, harmony: N.E4 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 1 },
      { freq: N.E4, beats: 3, harmony: N.C4 },
    ],
  },
  'merry-christmas': {
    bpm: 138,
    notes: [
      { freq: N.D4, beats: 1 },
      { freq: N.G4, beats: 1, harmony: N.B4 },
      { freq: N.G4, beats: 0.5 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 0.5 },
      { freq: N.Fs5 / 2, beats: 0.5 },
      { freq: N.E4, beats: 1, harmony: N.C4 },
      { freq: N.E4, beats: 1 },
      { freq: N.E4, beats: 1 },
      { freq: N.A4, beats: 1, harmony: N.D4 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.B4, beats: 0.5 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 0.5 },
      { freq: N.Fs5 / 2, beats: 1, harmony: N.D4 },
      { freq: N.D4, beats: 1 },
      { freq: N.D4, beats: 1 },
      { freq: N.B4, beats: 1, harmony: N.G4 },
      { freq: N.B4, beats: 0.5 },
      { freq: N.C5, beats: 0.5 },
      { freq: N.B4, beats: 0.5 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 1, harmony: N.E4 },
      { freq: N.E4, beats: 1 },
      { freq: N.D4, beats: 0.5 },
      { freq: N.D4, beats: 0.5 },
      { freq: N.E4, beats: 1, harmony: N.C4 },
      { freq: N.A4, beats: 1, harmony: N.D4 },
      { freq: N.Fs5 / 2, beats: 1 },
      { freq: N.G4, beats: 2, harmony: N.B4 },
      { freq: N.R, beats: 1 },
    ],
  },
  'deck-the-halls': {
    bpm: 132,
    notes: [
      { freq: N.G5, beats: 1.5, harmony: N.C5 },
      { freq: N.F5, beats: 0.5 },
      { freq: N.E5, beats: 1 },
      { freq: N.D5, beats: 1 },
      { freq: N.C5, beats: 1, harmony: N.E4 },
      { freq: N.D5, beats: 1 },
      { freq: N.E5, beats: 1 },
      { freq: N.C5, beats: 1 },
      { freq: N.D5, beats: 0.5, harmony: N.G4 },
      { freq: N.E5, beats: 0.5 },
      { freq: N.F5, beats: 0.5 },
      { freq: N.D5, beats: 0.5 },
      { freq: N.E5, beats: 1.5, harmony: N.C5 },
      { freq: N.D5, beats: 0.5 },
      { freq: N.C5, beats: 1 },
      { freq: N.B4, beats: 1 },
      { freq: N.C5, beats: 2, harmony: N.E4 },
      { freq: N.R, beats: 2 },
    ],
  },
};

export const CAROL_LIST: { id: CarolId; label: string }[] = [
  { id: 'silent-night', label: 'Silent Night' },
  { id: 'merry-christmas', label: 'We Wish You' },
  { id: 'deck-the-halls', label: 'Deck the Halls' },
];

let audioCtx: AudioContext | null = null;
let loopTimer: number | null = null;
let currentStep = 0;
let activeCarol: CarolId = 'silent-night';
let playing = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playCelestaTone(freq: number, volume = 0.075, decay = 1.6) {
  const ctx = getAudioContext();
  if (!ctx || freq <= 0) return;
  const now = ctx.currentTime;

  const fundamental = ctx.createOscillator();
  const chime = ctx.createOscillator();
  const gain = ctx.createGain();
  const chimeGain = ctx.createGain();

  fundamental.type = 'sine';
  fundamental.frequency.setValueAtTime(freq, now);

  chime.type = 'triangle';
  chime.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

  chimeGain.gain.setValueAtTime(0.0001, now);
  chimeGain.gain.exponentialRampToValueAtTime(volume * 0.24, now + 0.01);
  chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + decay * 0.45);

  fundamental.connect(gain);
  chime.connect(chimeGain);
  gain.connect(ctx.destination);
  chimeGain.connect(ctx.destination);

  fundamental.start(now);
  chime.start(now);
  fundamental.stop(now + decay + 0.06);
  chime.stop(now + decay * 0.5);
}

const BELL_SCALE = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6, N.E5, N.G5];

export function playBellNote(index = 0) {
  playCelestaTone(BELL_SCALE[Math.abs(index) % BELL_SCALE.length], 0.07, 1.45);
}

export function playFestiveArpeggio() {
  [N.C5, N.E5, N.G5, N.C6].forEach((freq, i) => {
    window.setTimeout(() => playCelestaTone(freq, 0.065, 1.7), i * 95);
  });
}

function scheduleNextStep() {
  if (!playing) return;
  const carol = CAROLS[activeCarol];
  const step = carol.notes[currentStep % carol.notes.length];
  if (step.freq > 0) {
    playCelestaTone(step.freq, 0.065, 1.8);
    if (step.harmony) {
      playCelestaTone(step.harmony, 0.032, 2.0);
    }
  }
  currentStep = (currentStep + 1) % carol.notes.length;
  const ms = (60 / carol.bpm) * step.beats * 1000;
  loopTimer = window.setTimeout(scheduleNextStep, ms);
}

export function startMusicBox(carol: CarolId) {
  stopMusicBox();
  activeCarol = carol;
  currentStep = 0;
  playing = true;
  scheduleNextStep();
}

export function switchMusicBoxCarol(carol: CarolId) {
  activeCarol = carol;
  currentStep = 0;
  if (playing) {
    if (loopTimer !== null) window.clearTimeout(loopTimer);
    scheduleNextStep();
  }
}

export function stopMusicBox() {
  playing = false;
  if (loopTimer !== null) {
    window.clearTimeout(loopTimer);
    loopTimer = null;
  }
}
