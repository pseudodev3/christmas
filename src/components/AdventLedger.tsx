import { memo, useState } from 'react';
import { Check, Eye, Lock } from 'lucide-react';
import { DECEMBER_WISHES, type AdventWish } from '../data/wishes';
import { WishModal } from './WishModal';

interface AdventLedgerProps {
  currentDecemberDay: number;
  openedDays: number[];
  onOpenDay: (wish: AdventWish) => void;
  onLockedNotice: (day: number) => void;
  onUseWishInCard: (wish: AdventWish) => void;
}

export const AdventLedger = memo(function AdventLedger({
  currentDecemberDay,
  openedDays,
  onOpenDay,
  onLockedNotice,
  onUseWishInCard,
}: AdventLedgerProps) {
  const [previewAll, setPreviewAll] = useState(false);
  const [activeWish, setActiveWish] = useState<AdventWish | null>(null);

  const handleDoorClick = (wish: AdventWish) => {
    const isUnlocked = previewAll || wish.day <= currentDecemberDay;
    if (!isUnlocked) {
      onLockedNotice(wish.day);
      return;
    }
    onOpenDay(wish);
    setActiveWish(wish);
  };

  return (
    <section id="advent" className="advent-section" aria-labelledby="advent-heading">
      <div className="container">
        <div className="advent-header">
          <div className="advent-heading-group">
            <span className="section-kicker tabular">02 — Advent ledger</span>
            <h2 id="advent-heading" className="section-title">
              Twenty-four December wishes
            </h2>
            <p className="section-subtitle">
              Open each date up to today for a quiet holiday blessing.
            </p>
          </div>

          <button
            type="button"
            className="btn-pill"
            aria-pressed={previewAll}
            onClick={() => setPreviewAll((prev) => !prev)}
          >
            <Eye size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>{previewAll ? 'Showing all dates' : 'Preview all dates'}</span>
          </button>
        </div>

        <div className="advent-grid" role="list" aria-label="December advent wishes">
          {DECEMBER_WISHES.map((wish) => {
            const isToday = wish.day === currentDecemberDay;
            const isEve = wish.day === 24;
            const isUnlocked = previewAll || wish.day <= currentDecemberDay;
            const isOpened = openedDays.includes(wish.day);

            const doorClasses = [
              'advent-door',
              isToday ? 'advent-door-today' : '',
              isEve ? 'advent-door-eve' : '',
              isOpened ? 'advent-door-opened' : '',
              !isUnlocked ? 'advent-door-locked' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div key={wish.day} role="listitem" className="advent-cell">
                <button
                  type="button"
                  className={doorClasses}
                  data-snow-ledge={wish.day <= 6 || isToday || isEve ? '' : undefined}
                  data-snow-max={isEve ? '8' : '6'}
                  onClick={() => handleDoorClick(wish)}
                  aria-label={`December ${wish.day}${isToday ? ', today' : ''}${
                    !isUnlocked ? ', sealed until that date' : isOpened ? ', opened' : ', available'
                  }`}
                >
                  <span className="advent-door-top">
                    <span className="advent-day-num tabular">
                      {String(wish.day).padStart(2, '0')}
                    </span>
                    {!isUnlocked ? (
                      <Lock size={14} strokeWidth={1.5} className="advent-door-icon" aria-hidden="true" />
                    ) : isOpened ? (
                      <Check size={14} strokeWidth={1.5} className="advent-door-icon-open" aria-hidden="true" />
                    ) : null}
                  </span>

                  <span className="advent-door-meta">
                    {isToday ? 'Today' : isEve ? 'Christmas Eve' : isUnlocked ? wish.title : 'Sealed'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <WishModal
        wish={activeWish}
        onClose={() => setActiveWish(null)}
        onUseInCard={(wish) => {
          setActiveWish(null);
          onUseWishInCard(wish);
        }}
      />
    </section>
  );
});
