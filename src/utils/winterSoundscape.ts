/* Procedural Winter Snowfall Soundscape (Web Audio API)
 * Synthesizes:
 *  1. Silky stereo pink-noise snowfall hush filtered like wind through snow-heavy pine boughs
 *  2. Ultra-delicate high-frequency frost crystal whispers
 *  3. Smooth gust whoosh swells when shaking the snow globe or sending a snow gust
 * Strictly opt-in (starts only on user click), zero external audio files.
 */

import type { SnowDensity, SnowWind } from '../components/SnowCanvas';

interface SoundscapeNodes {
  ctx: AudioContext;
  masterGain: GainNode;
  windFilter: BiquadFilterNode;
  windGain: GainNode;
  frostFilter: BiquadFilterNode;
  frostGain: GainNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  sources: AudioBufferSourceNode[];
}

let nodes: SoundscapeNodes | null = null;
let isPlaying = false;
let currentDensity: SnowDensity = 'gentle';
let currentWind: SnowWind = 'calm';

function createPinkNoiseBuffer(ctx: AudioContext, durationSeconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSeconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const out = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      out[i] = pink * 0.048;
    }

    // Cross-fade loop tail into head for completely seamless looping
    const fadeSamples = Math.min(4410, Math.floor(length * 0.05));
    for (let i = 0; i < fadeSamples; i += 1) {
      const t = i / fadeSamples;
      out[i] = out[i] * t + out[length - fadeSamples + i] * (1 - t);
    }
  }
  return buffer;
}

function getTargetLevels(density: SnowDensity, wind: SnowWind) {
  const densityGain = density === 'still' ? 0.14 : density === 'flurry' ? 0.62 : 0.38;
  const windBoost = wind === 'breeze' ? 1.35 : 1.0;
  const cutoff =
    (density === 'still' ? 280 : density === 'flurry' ? 680 : 460) *
    (wind === 'breeze' ? 1.28 : 1.0);
  const frostLevel = density === 'still' ? 0.01 : density === 'flurry' ? 0.07 : 0.038;

  return {
    windVol: Math.min(0.85, densityGain * windBoost),
    cutoff,
    frostVol: frostLevel,
  };
}

function initSoundscape(): SoundscapeNodes | null {
  if (typeof window === 'undefined') return null;
  if (nodes) return nodes;

  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  const ctx = new Ctx();
  const noiseBuffer = createPinkNoiseBuffer(ctx, 6);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  masterGain.connect(ctx.destination);

  // Layer 1: Velvety low-passed winter snowfall air hush
  const windSource = ctx.createBufferSource();
  windSource.buffer = noiseBuffer;
  windSource.loop = true;

  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'lowpass';
  windFilter.frequency.setValueAtTime(440, ctx.currentTime);
  windFilter.Q.setValueAtTime(1.1, ctx.currentTime);

  const windGain = ctx.createGain();
  windGain.gain.setValueAtTime(0.38, ctx.currentTime);

  // Slow organic breathing modulation on wind filter cutoff
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.14, ctx.currentTime);
  const lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(115, ctx.currentTime);
  lfo.connect(lfoGain);
  lfoGain.connect(windFilter.frequency);

  windSource.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(masterGain);

  // Layer 2: Delicate crystalline frost shimmer (band-passed soft whisper)
  const frostSource = ctx.createBufferSource();
  frostSource.buffer = noiseBuffer;
  frostSource.loop = true;
  frostSource.playbackRate.setValueAtTime(1.35, ctx.currentTime);

  const frostFilter = ctx.createBiquadFilter();
  frostFilter.type = 'bandpass';
  frostFilter.frequency.setValueAtTime(3600, ctx.currentTime);
  frostFilter.Q.setValueAtTime(2.6, ctx.currentTime);

  const frostGain = ctx.createGain();
  frostGain.gain.setValueAtTime(0.036, ctx.currentTime);

  frostSource.connect(frostFilter);
  frostFilter.connect(frostGain);
  frostGain.connect(masterGain);

  windSource.start();
  frostSource.start();
  lfo.start();

  nodes = {
    ctx,
    masterGain,
    windFilter,
    windGain,
    frostFilter,
    frostGain,
    lfo,
    lfoGain,
    sources: [windSource, frostSource],
  };

  return nodes;
}

export function startSnowSound(density: SnowDensity, wind: SnowWind) {
  currentDensity = density;
  currentWind = wind;
  const s = initSoundscape();
  if (!s) return;
  if (s.ctx.state === 'suspended') {
    void s.ctx.resume();
  }
  isPlaying = true;

  const now = s.ctx.currentTime;
  const levels = getTargetLevels(density, wind);
  s.windFilter.frequency.setTargetAtTime(levels.cutoff, now, 0.35);
  s.windGain.gain.setTargetAtTime(levels.windVol, now, 0.35);
  s.frostGain.gain.setTargetAtTime(levels.frostVol, now, 0.35);
  s.masterGain.gain.cancelScheduledValues(now);
  s.masterGain.gain.setTargetAtTime(0.55, now, 0.45);
}

export function stopSnowSound() {
  isPlaying = false;
  if (!nodes) return;
  const now = nodes.ctx.currentTime;
  nodes.masterGain.gain.cancelScheduledValues(now);
  nodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
}

export function updateSnowSound(density: SnowDensity, wind: SnowWind) {
  currentDensity = density;
  currentWind = wind;
  if (!nodes || !isPlaying) return;
  const now = nodes.ctx.currentTime;
  const levels = getTargetLevels(density, wind);
  nodes.windFilter.frequency.setTargetAtTime(levels.cutoff, now, 0.4);
  nodes.windGain.gain.setTargetAtTime(levels.windVol, now, 0.4);
  nodes.frostGain.gain.setTargetAtTime(levels.frostVol, now, 0.4);
}

export function playSnowGustWhoosh() {
  if (!nodes || !isPlaying) return;
  const now = nodes.ctx.currentTime;
  const base = getTargetLevels(currentDensity, currentWind);

  nodes.windFilter.frequency.cancelScheduledValues(now);
  nodes.windFilter.frequency.setValueAtTime(nodes.windFilter.frequency.value, now);
  nodes.windFilter.frequency.linearRampToValueAtTime(Math.min(1450, base.cutoff * 2.2), now + 0.45);
  nodes.windFilter.frequency.exponentialRampToValueAtTime(Math.max(220, base.cutoff), now + 2.4);

  nodes.windGain.gain.cancelScheduledValues(now);
  nodes.windGain.gain.setValueAtTime(nodes.windGain.gain.value, now);
  nodes.windGain.gain.linearRampToValueAtTime(Math.min(0.95, base.windVol * 1.6), now + 0.38);
  nodes.windGain.gain.exponentialRampToValueAtTime(Math.max(0.08, base.windVol), now + 2.4);

  nodes.frostGain.gain.cancelScheduledValues(now);
  nodes.frostGain.gain.setValueAtTime(nodes.frostGain.gain.value, now);
  nodes.frostGain.gain.linearRampToValueAtTime(Math.min(0.14, base.frostVol * 2.4), now + 0.4);
  nodes.frostGain.gain.exponentialRampToValueAtTime(Math.max(0.01, base.frostVol), now + 2.2);
}
