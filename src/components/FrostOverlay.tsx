import type { SnowDensity } from './SnowCanvas';
import './FrostOverlay.css';

interface FrostOverlayProps {
  density: SnowDensity;
}

/* Delicate botanical frost-fern SVG branch mirrored subtly into the four outer screen corners */
function FrostCornerSvg({ className }: { className: string }) {
  return (
    <svg
      className={`frost-corner ${className}`}
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
    >
      {/* Main diagonal crystalline fern */}
      <path
        d="M 0 0 L 116 116 M 24 24 L 66 14 M 24 24 L 14 66 M 52 52 L 96 36 M 52 52 L 36 96 M 78 78 L 114 64 M 78 78 L 64 114"
        className="frost-stroke-main"
      />
      {/* Secondary ice rime along top edge */}
      <path
        d="M 0 10 L 148 16 M 34 11 L 58 32 M 68 13 L 94 34 M 104 14 L 126 30"
        className="frost-stroke-fine"
      />
      {/* Secondary ice rime along left edge */}
      <path
        d="M 10 0 L 16 148 M 11 34 L 32 58 M 13 68 L 34 94 M 14 104 L 30 126"
        className="frost-stroke-fine"
      />
      {/* Delicate 6-point frost micro-stars */}
      <g className="frost-stroke-fine" transform="translate(88 22)">
        <path d="M -6 0 L 6 0 M -3 -5.2 L 3 5.2 M -3 5.2 L 3 -5.2" />
      </g>
      <g className="frost-stroke-fine" transform="translate(22 88)">
        <path d="M -5 0 L 5 0 M -2.5 -4.3 L 2.5 4.3 M -2.5 4.3 L 2.5 -4.3" />
      </g>
      <g className="frost-stroke-fine" transform="translate(110 74)">
        <path d="M -4.5 0 L 4.5 0 M -2.2 -3.9 L 2.2 3.9 M -2.2 3.9 L 2.2 -3.9" />
      </g>
    </svg>
  );
}

export function FrostOverlay({ density }: FrostOverlayProps) {
  return (
    <div className={`frost-overlay frost-level-${density}`} aria-hidden="true">
      <div className="frost-viewport-rime" />
      <span className="frost-mist frost-mist-tl" />
      <span className="frost-mist frost-mist-tr" />
      <span className="frost-mist frost-mist-bl" />
      <span className="frost-mist frost-mist-br" />
      <FrostCornerSvg className="frost-tl" />
      <FrostCornerSvg className="frost-tr" />
      <FrostCornerSvg className="frost-bl" />
      <FrostCornerSvg className="frost-br" />
    </div>
  );
}
