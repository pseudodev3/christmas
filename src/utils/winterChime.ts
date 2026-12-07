/* Gentle synthesized celesta winter chime via Web Audio API.
 * Strictly opt-in (muted by default); zero external audio assets.
 */

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

const WINTER_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function playChimeNote(index = 0) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const freq = WINTER_NOTES[Math.abs(index) % WINTER_NOTES.length];

  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();
  const overtoneGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

  overtoneGain.gain.setValueAtTime(0.0001, now);
  overtoneGain.gain.exponentialRampToValueAtTime(0.018, now + 0.014);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

  osc.connect(gain);
  overtone.connect(overtoneGain);
  gain.connect(ctx.destination);
  overtoneGain.connect(ctx.destination);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + 1.9);
  overtone.stop(now + 0.7);
}

export function playChimeChord() {
  const ctx = getContext();
  if (!ctx) return;
  [0, 2, 3, 5].forEach((noteIndex, step) => {
    window.setTimeout(() => playChimeNote(noteIndex), step * 110);
  });
}
