import { Volume2, VolumeX, Wind } from 'lucide-react';
import type { SnowDensity, SnowWarmth, SnowWind } from './SnowCanvas';
import './AtmosphereStudio.css';

interface AtmosphereStudioProps {
  density: SnowDensity;
  wind: SnowWind;
  warmth: SnowWarmth;
  chimeEnabled: boolean;
  onDensityChange: (next: SnowDensity) => void;
  onWindChange: (next: SnowWind) => void;
  onWarmthChange: (next: SnowWarmth) => void;
  onTriggerGust: () => void;
  onToggleChime: () => void;
}

export function AtmosphereStudio({
  density,
  wind,
  warmth,
  chimeEnabled,
  onDensityChange,
  onWindChange,
  onWarmthChange,
  onTriggerGust,
  onToggleChime,
}: AtmosphereStudioProps) {
  return (
    <section id="atmosphere" className="atmosphere-section" aria-labelledby="atmosphere-heading">
      <div className="container">
        <div className="atmosphere-panel">
          <div className="atmosphere-head">
            <h2 id="atmosphere-heading" className="section-title">
              Shape the snowfall
            </h2>
            <p className="section-subtitle">
              Adjust the winter drift, candlelit frost, or soft celesta chime.
            </p>
          </div>

          <div className="atmosphere-controls">
            <div className="control-group" role="group" aria-label="Snowfall density">
              <span className="control-label">Snowfall</span>
              <div className="segmented-track">
                {(['still', 'gentle', 'flurry'] as SnowDensity[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={density === option}
                    onClick={() => onDensityChange(option)}
                  >
                    {option === 'still' ? 'Still' : option === 'gentle' ? 'Gentle' : 'Flurry'}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group" role="group" aria-label="Wind drift">
              <span className="control-label">Drift</span>
              <div className="segmented-track">
                {(['calm', 'breeze'] as SnowWind[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={wind === option}
                    onClick={() => onWindChange(option)}
                  >
                    {option === 'calm' ? 'Calm' : 'Breeze'}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group" role="group" aria-label="Snowflake tint">
              <span className="control-label">Light</span>
              <div className="segmented-track">
                {(['frost', 'candlelit'] as SnowWarmth[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={warmth === option}
                    onClick={() => onWarmthChange(option)}
                  >
                    {option === 'frost' ? 'Frost' : 'Candlelit'}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={onTriggerGust}
                disabled={density === 'still'}
              >
                <Wind size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Send a gust</span>
              </button>

              <button
                type="button"
                className="btn-pill"
                aria-pressed={chimeEnabled}
                onClick={onToggleChime}
              >
                <span className="icon-swap" aria-hidden="true">
                  <Volume2
                    size={16}
                    strokeWidth={1.5}
                    className={`icon-layer ${chimeEnabled ? 'is-visible' : 'is-hidden'}`}
                  />
                  <VolumeX
                    size={16}
                    strokeWidth={1.5}
                    className={`icon-layer ${chimeEnabled ? 'is-hidden' : 'is-visible'}`}
                  />
                </span>
                <span>{chimeEnabled ? 'Chime on' : 'Winter chime'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
