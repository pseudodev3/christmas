import { Snowflake } from 'lucide-react';
import type { SnowDensity } from './SnowCanvas';
import './Navbar.css';

interface NavbarProps {
  snowDensity: SnowDensity;
  onCycleSnow: () => void;
}

const DENSITY_LABELS: Record<SnowDensity, string> = {
  still: 'Snow: Still',
  gentle: 'Snow: Gentle',
  flurry: 'Snow: Flurry',
};

export function Navbar({ snowDensity, onCycleSnow }: NavbarProps) {
  return (
    <header className="navbar" id="top">
      <div className="container navbar-inner">
        <a href="#top" className="navbar-brand">
          Maison Hiver
        </a>

        <nav className="navbar-nav" aria-label="Primary">
          <a href="#advent" className="navbar-link">
            Advent
          </a>
          <a href="#evening" className="navbar-link">
            Evening
          </a>
          <a href="#keepsake" className="navbar-link">
            Keepsake
          </a>
          <button
            type="button"
            className="btn-pill navbar-snow-btn"
            onClick={onCycleSnow}
            aria-label={`Change snowfall intensity, currently ${snowDensity}`}
          >
            <Snowflake size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>{DENSITY_LABELS[snowDensity]}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
