import { Music, Pause, Play, Wind } from 'lucide-react';
import { CAROL_LIST, type CarolId } from '../utils/musicBox';
import type { LightPattern } from './ChristmasLights';
import type { SnowDensity, SnowWarmth, SnowWind } from './SnowCanvas';
import './AtmosphereStudio.css';

interface AtmosphereStudioProps {
  lightPattern: LightPattern;
  density: SnowDensity;
  wind: SnowWind;
  warmth: SnowWarmth;
  musicPlaying: boolean;
  carol: CarolId;
  onLightPatternChange: (next: LightPattern) => void;
  onDensityChange: (next: SnowDensity) => void;
  onWindChange: (next: SnowWind) => void;
  onWarmthChange: (next: SnowWarmth) => void;
  onTriggerGust: () => void;
  onToggleMusic: () => void;
  onCarolChange: (next: CarolId) => void;
}

export function AtmosphereStudio({
  lightPattern,
  density,
  wind,
  warmth,
  musicPlaying,
  carol,
  onLightPatternChange,
  onDensityChange,
  onWindChange,
  onWarmthChange,
  onTriggerGust,
  onToggleMusic,
  onCarolChange,
}: AtmosphereStudioProps) {
  return (
    <section id="atmosphere" className="atmosphere-section" aria-labelledby="atmosphere-heading">
      <div className="container">
        <div className="atmosphere-panel">
          <div className="atmosphere-head">
            <h2 id="atmosphere-heading" className="section-title">
              Lights, snow & holiday music box
            </h2>
            <p className="section-subtitle">
              Tailor the Christmas lights above, snowfall drift, and celesta carol melody.
            </p>
          </div>

          <div className="atmosphere-controls">
            <div className="control-group" role="group" aria-label="Christmas lights pattern">
              <span className="control-label">Christmas lights</span>
              <div className="segmented-track">
                {(
                  [
                    { id: 'twinkle', label: 'Twinkle' },
                    { id: 'cascade', label: 'Cascade' },
                    { id: 'warm', label: 'Warm' },
                    { id: 'off', label: 'Off' },
                  ] as { id: LightPattern; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={lightPattern === opt.id}
                    onClick={() => onLightPatternChange(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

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

            <div className="control-group" role="group" aria-label="Snowflake palette">
              <span className="control-label">Snow sparkle</span>
              <div className="segmented-track">
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={warmth === 'crimson-gold'}
                  onClick={() => onWarmthChange('crimson-gold')}
                >
                  Crimson & gold
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={warmth === 'frost'}
                  onClick={() => onWarmthChange('frost')}
                >
                  Pure frost
                </button>
              </div>
            </div>
          </div>

          <div className="atmosphere-music-bar">
            <div className="music-box-left">
              <button
                type="button"
                className="btn-primary"
                aria-pressed={musicPlaying}
                onClick={onToggleMusic}
              >
                <span className="icon-swap" aria-hidden="true">
                  <Pause
                    size={15}
                    strokeWidth={1.5}
                    className={`icon-layer ${musicPlaying ? 'is-visible' : 'is-hidden'}`}
                  />
                  <Play
                    size={15}
                    strokeWidth={1.5}
                    className={`icon-layer ${musicPlaying ? 'is-hidden' : 'is-visible'}`}
                  />
                </span>
                <span>{musicPlaying ? 'Pause music box' : 'Play holiday carols'}</span>
              </button>

              <div className="carol-picker" role="group" aria-label="Choose Christmas carol">
                <Music size={15} strokeWidth={1.5} className="carol-icon" aria-hidden="true" />
                {CAROL_LIST.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="btn-pill"
                    aria-pressed={carol === item.id}
                    onClick={() => onCarolChange(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn-secondary"
              onClick={onTriggerGust}
              disabled={density === 'still'}
            >
              <Wind size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Send snow gust</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
