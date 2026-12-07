import { Music, Snowflake } from 'lucide-react';
import type { SnowDensity } from './SnowCanvas';
import './Navbar.css';

interface NavbarProps {
  snowDensity: SnowDensity;
  musicPlaying: boolean;
  onCycleSnow: () => void;
  onToggleMusic: () => void;
}

const SNOW_LABELS: Record<SnowDensity, string> = {
  still: 'Snow: Still',
  gentle: 'Snow: Gentle',
  flurry: 'Snow: Flurry',
};

export function Navbar({
  snowDensity,
  musicPlaying,
  onCycleSnow,
  onToggleMusic,
}: NavbarProps) {
  return (
    <header className="navbar" id="top">
      <div className="container navbar-inner">
        <a href="#top" className="navbar-brand">
          Maison Noël
        </a>

        <nav className="navbar-nav" aria-label="Primary">
          <a href="#wish-tree" className="navbar-link">
            Wish tree
          </a>
          <a href="#advent" className="navbar-link">
            Advent
          </a>
          <a href="#keepsake" className="navbar-link">
            Keepsake
          </a>

          <div className="navbar-controls">
            <button
              type="button"
              className="btn-pill navbar-snow-pill"
              onClick={onCycleSnow}
              aria-label={`Cycle snowfall intensity, currently ${snowDensity}`}
            >
              <Snowflake size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>{SNOW_LABELS[snowDensity]}</span>
            </button>

            <button
              type="button"
              className="btn-pill"
              aria-pressed={musicPlaying}
              onClick={onToggleMusic}
              aria-label={musicPlaying ? 'Pause holiday music box' : 'Play holiday music box'}
            >
              <Music size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>{musicPlaying ? 'Playing' : 'Music box'}</span>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
