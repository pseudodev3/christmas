import { useEffect, useState } from 'react';
import './Hero.css';

interface HeroProps {
  onPrimaryAction: () => void;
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
    return {
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
      arrived: true,
    };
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

export function Hero({ onPrimaryAction, sharedCardNotice }: HeroProps) {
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
    <section className="hero" aria-labelledby="hero-heading">
      <div className="container hero-grid">
        <div className="hero-copy">
          {sharedCardNotice && (
            <p className="hero-greeting-note">
              A Christmas wish awaits {sharedCardNotice.recipient} from {sharedCardNotice.sender}.
            </p>
          )}

          <h1 id="hero-heading" className="hero-title">
            Quiet winter, kept by candlelight.
          </h1>

          <p className="hero-subtitle">
            Wishing you warm light, unhurried evenings, and peaceful Christmas holidays.
          </p>

          <div className="hero-actions">
            <button type="button" className="btn-primary" onClick={onPrimaryAction}>
              Write a holiday wish
            </button>
          </div>

          <div className="hero-countdown" aria-live="off">
            <span className="sr-only">Countdown to Christmas Day</span>
            {countdown.arrived ? (
              <p className="hero-countdown-arrived">Merry Christmas</p>
            ) : (
              <dl className="countdown-list tabular">
                <div className="countdown-unit">
                  <dt className="sr-only">Days</dt>
                  <dd>{countdown.days}d</dd>
                </div>
                <div className="countdown-unit">
                  <dt className="sr-only">Hours</dt>
                  <dd>{countdown.hours}h</dd>
                </div>
                <div className="countdown-unit">
                  <dt className="sr-only">Minutes</dt>
                  <dd>{countdown.minutes}m</dd>
                </div>
                <div className="countdown-unit">
                  <dt className="sr-only">Seconds</dt>
                  <dd>{countdown.seconds}s</dd>
                </div>
              </dl>
            )}
            <p className="hero-countdown-caption">Until Christmas morning</p>
          </div>
        </div>

        <figure className="hero-media">
          <div className="hero-image-frame">
            <img
              src="/images/hero-candlelight.jpg"
              alt="A lit beeswax taper candle in aged brass beside frosted crystal glassware and snow-dusted spruce branches"
              className="hero-image"
              width={896}
              height={1152}
              fetchPriority="high"
            />
          </div>
        </figure>
      </div>
    </section>
  );
}
