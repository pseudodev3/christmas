import { useState } from 'react';
import { playBellNote } from '../utils/musicBox';
import './ChristmasLights.css';

export type LightPattern = 'twinkle' | 'cascade' | 'warm' | 'off';

interface ChristmasLightsProps {
  pattern: LightPattern;
  chimeOnTap: boolean;
  onBulbTap?: (index: number) => void;
}

interface BulbSpec {
  id: number;
  xPercent: number;
  dropPx: number;
  tone: 'crimson' | 'gold' | 'snow' | 'pine';
}

const BULB_TONES: BulbSpec['tone'][] = ['crimson', 'gold', 'snow', 'crimson', 'pine', 'gold'];

// 18 bulbs arranged along 3 gentle scalloped catenary curves
const BULBS: BulbSpec[] = Array.from({ length: 18 }, (_, i) => {
  const xPercent = ((i + 0.5) / 18) * 100;
  const localT = ((i % 6) + 0.5) / 6; // 0..1 across each scallop
  const sag = Math.sin(localT * Math.PI);
  const dropPx = Math.round(12 + sag * 20);
  return {
    id: i,
    xPercent,
    dropPx,
    tone: BULB_TONES[i % BULB_TONES.length],
  };
});

export function ChristmasLights({ pattern, chimeOnTap, onBulbTap }: ChristmasLightsProps) {
  const [dimmedIds, setDimmedIds] = useState<number[]>([]);
  const [swingingIds, setSwingingIds] = useState<number[]>([]);

  const handleTap = (id: number) => {
    setDimmedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setSwingingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    window.setTimeout(() => {
      setSwingingIds((prev) => prev.filter((item) => item !== id));
    }, 650);

    if (chimeOnTap) {
      playBellNote(id);
    }
    onBulbTap?.(id);
  };

  return (
    <div
      className={`lights-strand lights-pattern-${pattern}`}
      aria-label="Interactive Christmas fairy lights garland"
    >
      <svg
        className="lights-wire-svg"
        viewBox="0 0 1200 52"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 0 10 Q 200 44 400 10 Q 600 44 800 10 Q 1000 44 1200 10"
          className="lights-wire-path"
        />
        <path
          d="M 0 12 Q 200 46 400 12 Q 600 46 800 12 Q 1000 46 1200 12"
          className="lights-wire-garland"
        />
      </svg>

      <div className="lights-bulb-layer">
        {BULBS.map((bulb, idx) => {
          const isLit = pattern !== 'off' && !dimmedIds.includes(bulb.id);
          const isSwinging = swingingIds.includes(bulb.id);

          return (
            <button
              key={bulb.id}
              type="button"
              className={[
                'light-socket-btn',
                `light-tone-${bulb.tone}`,
                isLit ? 'light-is-lit' : 'light-is-off',
                isSwinging ? 'light-is-swinging' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                left: `${bulb.xPercent}%`,
                top: `${bulb.dropPx}px`,
                animationDelay: `${(idx % 6) * 180}ms`,
              }}
              onClick={() => handleTap(bulb.id)}
              aria-label={`Christmas light ${bulb.id + 1}, ${isLit ? 'lit' : 'unlit'}. Click to toggle and chime.`}
              aria-pressed={isLit}
            >
              <span className="light-cap" aria-hidden="true" />
              <span className="light-glass" aria-hidden="true">
                <span className="light-filament" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
