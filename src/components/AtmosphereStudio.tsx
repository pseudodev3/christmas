import { memo } from 'react';
import { Music, Pause, Play, Volume2, VolumeX, Wind } from 'lucide-react';
import { CAROL_LIST, type CarolId } from '../utils/musicBox';
import type { SnowDensity, SnowWarmth, SnowWind } from './SnowCanvas';

interface AtmosphereStudioProps {
  density: SnowDensity;
  wind: SnowWind;
  warmth: SnowWarmth;
  snowSoundOn: boolean;
  musicPlaying: boolean;
  carol: CarolId;
  onDensityChange: (next: SnowDensity) => void;
  onWindChange: (next: SnowWind) => void;
  onWarmthChange: (next: SnowWarmth) => void;
  onToggleSnowSound: () => void;
  onTriggerGust: () => void;
  onToggleMusic: () => void;
  onCarolChange: (next: CarolId) => void;
}

export const AtmosphereStudio = memo(function AtmosphereStudio({
  density,
  wind,
  warmth,
  snowSoundOn,
  musicPlaying,
  carol,
  onDensityChange,
  onWindChange,
  onWarmthChange,
  onToggleSnowSound,
  onTriggerGust,
  onToggleMusic,
  onCarolChange,
}: AtmosphereStudioProps) {
  return (
    <section id="atmosphere" className="atmosphere-section" aria-labelledby="atmosphere-heading">
      <div className="container">
        <div className="atmosphere-panel" data-snow-ledge data-snow-max="12">
          <div className="atmosphere-head">
            <span className="section-kicker tabular">03 — Winter ambience</span>
            <h2 id="atmosphere-heading" className="section-title">
              Snowfall sound & holiday music box
            </h2>
            <p className="section-subtitle">
              Listen to soft winter wind through snow-heavy pines, shape the drift, or play celesta carols.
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

            <div className="control-group">
              <span className="control-label">Winter ambience</span>
              <button
                type="button"
                className="btn-pill"
                aria-pressed={snowSoundOn}
                onClick={onToggleSnowSound}
              >
                <span className="icon-swap" aria-hidden="true">
                  <Volume2
                    size={15}
                    strokeWidth={1.5}
                    className={`icon-layer ${snowSoundOn ? 'is-visible' : 'is-hidden'}`}
                  />
                  <VolumeX
                    size={15}
                    strokeWidth={1.5}
                    className={`icon-layer ${snowSoundOn ? 'is-hidden' : 'is-visible'}`}
                  />
                </span>
                <span>{snowSoundOn ? 'Snowfall sound on' : 'Listen to snow'}</span>
              </button>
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
                    className={`icon-layer optical-play ${musicPlaying ? 'is-hidden' : 'is-visible'}`}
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
});
