import { useEffect, useState } from 'react';
import { playBellNote } from '../utils/musicBox';
import './ChristmasLights.css';

type LightSequence = 'shimmer' | 'wave' | 'harmony' | 'sparkle';

const SEQUENCE_ORDER: LightSequence[] = ['shimmer', 'wave', 'harmony', 'sparkle'];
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
    shimmerDur: 2.8 + (i % 5) * 0.45,
    shimmerDelay: (i * 210) % 2100,
    sparkleDelay: ((i * 7) % 21) * 130,
  };
});

export function ChristmasLights({ chimeOnBrush, cascadePulse }: ChristmasLightsProps) {
  const [seqIndex, setSeqIndex] = useState(0);
  const [swayingIds, setSwayingIds] = useState<number[]>([]);

  // Automatically cycle through curated festive light sequences
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeqIndex((prev) => (prev + 1) % SEQUENCE_ORDER.length);
    }, SEQUENCE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, []);

  // Clicking the Wish Tree star jumps immediately into the golden wave cascade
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
    <div
      className={`lights-strand lights-seq-${sequence}`}
      aria-hidden="true"
    >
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
              ? bulb.id * 115
              : sequence === 'harmony'
                ? isEven
                  ? 0
                  : 1350
                : sequence === 'sparkle'
                  ? bulb.sparkleDelay
                  : bulb.shimmerDelay;

          const durationSec =
            sequence === 'wave'
              ? 2.6
              : sequence === 'harmony'
                ? 2.7
                : sequence === 'sparkle'
                  ? 1.85
                  : bulb.shimmerDur;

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
              <span
                className="light-aura"
                style={{
                  animationDuration: `${durationSec}s`,
                  animationDelay: `${delayMs}ms`,
                }}
              />
              <span className="light-cap" />
              <span
                className="light-glass"
                style={{
                  animationDuration: `${durationSec}s`,
                  animationDelay: `${delayMs}ms`,
                }}
              >
                <span className="light-core" />
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
