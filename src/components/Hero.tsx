import { memo, useEffect, useState } from 'react';
import { Gift } from 'lucide-react';
import { SnowGlobe } from './SnowGlobe';

interface HeroProps {
  onPrimaryAction: () => void;
  onTreeAction: () => void;
  onShakeGlobe: () => void;
  sharedCardNotice?: {
    recipient: string;
    sender: string;
  } | null;
}

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  arrived: boolean;
}

function getChristmasCountdown(now: Date): CountdownParts {
  const year = now.getFullYear();
  const target = new Date(year, 11, 25, 0, 0, 0);
  const diff = target.getTime() - now.getTime();

  if (diff <= 0) {
    return { days: '00', hours: '00', minutes: '00', seconds: '00', arrived: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
    arrived: false,
  };
}

/* Isolated 1s timer component so Hero and SnowGlobe never re-render every second */
const ChristmasCountdown = memo(function ChristmasCountdown() {
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    getChristmasCountdown(new Date())
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getChristmasCountdown(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="hero-countdown" aria-live="off">
      {!countdown.arrived && (
        <p className="hero-countdown-kicker">Until Christmas morning</p>
      )}
      {countdown.arrived ? (
        <p className="hero-countdown-arrived">Merry Christmas to all</p>
      ) : (
        <dl className="countdown-list tabular">
          <div className="countdown-unit">
            <dt>Days</dt>
            <dd>{countdown.days}</dd>
          </div>
          <div className="countdown-unit">
            <dt>Hours</dt>
            <dd>{countdown.hours}</dd>
          </div>
          <div className="countdown-unit">
            <dt>Minutes</dt>
            <dd>{countdown.minutes}</dd>
          </div>
          <div className="countdown-unit">
            <dt>Seconds</dt>
            <dd>{countdown.seconds}</dd>
          </div>
        </dl>
      )}
    </div>
  );
});

export const Hero = memo(function Hero({
  onPrimaryAction,
  onTreeAction,
  onShakeGlobe,
  sharedCardNotice,
}: HeroProps) {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="container hero-grid">
        <div className="hero-copy">
          {sharedCardNotice && (
            <button type="button" className="hero-envelope-banner" onClick={onPrimaryAction}>
              <Gift size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>
                A sealed Christmas card awaits {sharedCardNotice.recipient} from{' '}
                {sharedCardNotice.sender}
              </span>
            </button>
          )}

          <h1 id="hero-heading" className="hero-title">
            Merry Christmas, wrapped in snow.
          </h1>

          <p className="hero-subtitle">
            Shake the snow globe, hang a wish, or seal a Christmas card.
          </p>

          <div className="hero-actions">
            <button
              type="button"
              className="btn-primary"
              data-snow-ledge
              data-snow-max="7"
              onClick={onPrimaryAction}
            >
              Seal a Christmas card
            </button>
            <button
              type="button"
              className="btn-secondary"
              data-snow-ledge
              data-snow-max="6"
              onClick={onTreeAction}
            >
              Hang a tree wish
            </button>
          </div>

          <ChristmasCountdown />
        </div>

        <div className="hero-media">
          <SnowGlobe onShake={onShakeGlobe} />
        </div>
      </div>
    </section>
  );
});
