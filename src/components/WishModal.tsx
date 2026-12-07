import { useEffect, useRef } from 'react';
import { X, TreePine, Flame, Star } from 'lucide-react';
import type { AdventWish } from '../data/wishes';
import './WishModal.css';

interface WishModalProps {
  wish: AdventWish | null;
  onClose: () => void;
  onUseInCard: (wish: AdventWish) => void;
}

function SealGlyph({ seal }: { seal: AdventWish['seal'] }) {
  if (seal === 'pine') return <TreePine size={16} strokeWidth={1.5} aria-hidden="true" />;
  if (seal === 'cedar') return <Flame size={16} strokeWidth={1.5} aria-hidden="true" />;
  return <Star size={16} strokeWidth={1.5} aria-hidden="true" />;
}

export function WishModal({ wish, onClose, onUseInCard }: WishModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!wish) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [wish, onClose]);

  if (!wish) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wish-modal-title"
      >
        <div className="modal-header">
          <div className="modal-date-row">
            <span className="modal-seal-badge" aria-hidden="true">
              <SealGlyph seal={wish.seal} />
            </span>
            <span className="modal-date tabular">
              December {String(wish.day).padStart(2, '0')}
            </span>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close wish"
          >
            <X size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <h3 id="wish-modal-title" className="modal-title">
          {wish.title}
        </h3>

        <p className="modal-blessing">{wish.blessing}</p>

        <div className="modal-divider" role="separator" />

        <div className="modal-ritual">
          <p className="modal-ritual-label">Quiet seasonal note</p>
          <p className="modal-ritual-text">{wish.ritual}</p>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onUseInCard(wish)}
          >
            Use in a holiday card
          </button>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
