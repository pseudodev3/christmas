import { useState } from 'react';
import { playBellNote } from '../utils/musicBox';
import './ChristmasLights.css';

interface ChristmasLightsProps {
  chimeOnBrush: boolean;
  cascadePulse: number;
}

interface BulbSpec {
  id: number;
  xPercent: number;
  dropPx: number;
  tone: 'crimson' | 'gold' | 'snow' | 'pine';
  durationSec: number;
  delayMs: number;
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
    durationSec: 2.9 + (i % 5) * 0.45,
    delayMs: (i * 190) % 1900,
  };
});

export function ChristmasLights({ chimeOnBrush, cascadePulse }: ChristmasLightsProps) {
  const [swayingIds, setSwayingIds] = useState<number[]>([]);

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
      className={`lights-strand ${cascadePulse > 0 ? 'lights-cascade-boost' : ''}`}
      data-cascade={cascadePulse}
      aria-hidden="true"
    >
      <svg
        className="lights-wire-svg"
        viewBox="0 0 1200 64"
        preserveAspectRatio="none"
      >
        {/* Dark spruce braided cord */}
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
              <span className="light-aura" />
              <span className="light-cap" />
              <span
                className="light-glass"
                style={{
                  animationDuration: `${bulb.durationSec}s`,
                  animationDelay: `${bulb.delayMs}ms`,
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
