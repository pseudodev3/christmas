import { memo, useEffect, useState } from 'react';
import { playBellNote } from '../utils/musicBox';
import './ChristmasLights.css';

type LightSequence = 'harmony' | 'wave' | 'sparkle' | 'shimmer';

const SEQUENCE_ORDER: LightSequence[] = ['harmony', 'wave', 'sparkle', 'shimmer'];
const SEQUENCE_DURATION_MS = 9500;

interface ChristmasLightsProps {
  chimeOnBrush: boolean;
  cascadePulse: number;
}

interface BulbSpec {
  id: number;
  xPercent: number;
  dropPx: number;
  tone: 'crimson' | 'gold' | 'snow' | 'pine';
  shimmerDur: number;
  shimmerDelay: number;
  sparkleDelay: number;
}

const BULB_TONES: BulbSpec['tone'][] = [
  'crimson',
  'gold',
  'snow',
  'crimson',
  'gold',
  'pine',
  'gold',
  'crimson',
  'snow',
];

const BULBS: BulbSpec[] = Array.from({ length: 21 }, (_, i) => {
  const xPercent = ((i + 0.5) / 21) * 100;
  const localT = ((i % 7) + 0.5) / 7;
  const sag = Math.sin(localT * Math.PI);
  const dropPx = Math.round(11 + sag * 24);
  return {
    id: i,
    xPercent,
    dropPx,
    tone: BULB_TONES[i % BULB_TONES.length],
    shimmerDur: 2.9 + (i % 5) * 0.42,
    shimmerDelay: (i * 210) % 2100,
    sparkleDelay: ((i * 7) % 21) * 155,
  };
});

export const ChristmasLights = memo(function ChristmasLights({
  chimeOnBrush,
  cascadePulse,
}: ChristmasLightsProps) {
  const [seqIndex, setSeqIndex] = useState(0);
  const [swayingIds, setSwayingIds] = useState<number[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeqIndex((prev) => (prev + 1) % SEQUENCE_ORDER.length);
    }, SEQUENCE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (cascadePulse > 0) {
      setSeqIndex(1);
    }
  }, [cascadePulse]);

  const sequence = SEQUENCE_ORDER[seqIndex];

  const nudgeBulb = (id: number) => {
    setSwayingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    window.setTimeout(() => {
      setSwayingIds((prev) => prev.filter((item) => item !== id));
    }, 780);
    if (chimeOnBrush) {
      playBellNote(id);
    }
  };

  return (
    <div className={`lights-strand lights-seq-${sequence}`} aria-hidden="true">
      <svg
        className="lights-wire-svg"
        viewBox="0 0 1200 64"
        preserveAspectRatio="none"
      >
        <path
          d="M 0 10 Q 200 50 400 10 Q 600 50 800 10 Q 1000 50 1200 10"
          className="lights-wire-shadow"
        />
        <path
          d="M 0 9 Q 200 49 400 9 Q 600 49 800 9 Q 1000 49 1200 9"
          className="lights-wire-garland"
        />
        <path
          d="M 0 9 Q 200 49 400 9 Q 600 49 800 9 Q 1000 49 1200 9"
          className="lights-wire-core"
        />
      </svg>

      <div className="lights-bulb-layer">
        {BULBS.map((bulb) => {
          const isSwaying = swayingIds.includes(bulb.id);
          const isEven = bulb.id % 2 === 0;

          const delayMs =
            sequence === 'wave'
              ? bulb.id * 145
              : sequence === 'harmony'
                ? isEven
                  ? 0
                  : 1400
                : sequence === 'sparkle'
                  ? bulb.sparkleDelay
                  : bulb.shimmerDelay;

          const durationSec =
            sequence === 'wave'
              ? 3.05
              : sequence === 'harmony'
                ? 2.8
                : sequence === 'sparkle'
                  ? 2.4
                  : bulb.shimmerDur;

          const animStyle = {
            animationDuration: `${durationSec}s`,
            animationDelay: `${delayMs}ms`,
          };

          return (
            <span
              key={bulb.id}
              className={[
                'light-pendant',
                `light-tone-${bulb.tone}`,
                isSwaying ? 'light-is-swaying' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                left: `${bulb.xPercent}%`,
                top: `${bulb.dropPx}px`,
              }}
              onPointerEnter={() => nudgeBulb(bulb.id)}
              onClick={() => nudgeBulb(bulb.id)}
            >
              <span className="light-aura" style={animStyle} />
              <span className="light-cap" />

              {/* Dual-layer bulb: dark unlit glass base + full glowing lit layer that drops to opacity 0 */}
              <span className="light-glass-shell">
                <span className="light-glass-unlit">
                  <span className="light-unlit-glint" />
                </span>
                <span className="light-glass-lit" style={animStyle}>
                  <span className="light-core" />
                </span>
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
});
