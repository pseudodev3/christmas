import { memo, useState, type FormEvent } from 'react';
import { Plus, Star } from 'lucide-react';
import './WishTree.css';

export type BaubleFinish = 'crimson' | 'ivory' | 'gold';

export interface TreeOrnament {
  id: string;
  wish: string;
  author: string;
  finish: BaubleFinish;
  x: number;
  y: number;
}

const BRANCH_SLOTS = [
  { x: 50, y: 29 },
  { x: 42, y: 40 },
  { x: 58, y: 42 },
  { x: 35, y: 53 },
  { x: 50, y: 52 },
  { x: 64, y: 55 },
  { x: 30, y: 66 },
  { x: 44, y: 65 },
  { x: 56, y: 67 },
  { x: 70, y: 68 },
  { x: 26, y: 78 },
  { x: 39, y: 77 },
  { x: 52, y: 79 },
  { x: 65, y: 78 },
  { x: 74, y: 80 },
];

const INITIAL_ORNAMENTS: TreeOrnament[] = [
  {
    id: 'seed-1',
    wish: 'May your home glow with warmth, laughter, and unhurried mornings.',
    author: 'Christmas blessing',
    finish: 'gold',
    ...BRANCH_SLOTS[0],
  },
  {
    id: 'seed-2',
    wish: 'Wishing snow on the rooftops and peace around every table.',
    author: 'Winter note',
    finish: 'ivory',
    ...BRANCH_SLOTS[1],
  },
  {
    id: 'seed-3',
    wish: 'May old friends feel close, however many miles lie between.',
    author: 'Holiday wish',
    finish: 'crimson',
    ...BRANCH_SLOTS[2],
  },
  {
    id: 'seed-4',
    wish: 'Here is to candlelight, warm mugs, and a bright new year ahead.',
    author: 'December eve',
    finish: 'gold',
    ...BRANCH_SLOTS[4],
  },
  {
    id: 'seed-5',
    wish: 'Wishing you gentle rest after a full and busy year.',
    author: 'Quiet season',
    finish: 'ivory',
    ...BRANCH_SLOTS[6],
  },
  {
    id: 'seed-6',
    wish: 'Merry Christmas to every heart gathered near and far.',
    author: 'Maison Noël',
    finish: 'crimson',
    ...BRANCH_SLOTS[9],
  },
];

const STORAGE_KEY = 'maison-noel-tree-ornaments';

function loadOrnaments(): TreeOrnament[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_ORNAMENTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length >= INITIAL_ORNAMENTS.length) {
      return parsed as TreeOrnament[];
    }
    return INITIAL_ORNAMENTS;
  } catch {
    return INITIAL_ORNAMENTS;
  }
}

interface WishTreeProps {
  onStarClick: () => void;
  onOrnamentHung: (wish: string) => void;
  onOrnamentInspect: (index: number) => void;
}

export const WishTree = memo(function WishTree({
  onStarClick,
  onOrnamentHung,
  onOrnamentInspect,
}: WishTreeProps) {
  const [ornaments, setOrnaments] = useState<TreeOrnament[]>(loadOrnaments);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_ORNAMENTS[0].id);
  const [wishText, setWishText] = useState('');
  const [authorText, setAuthorText] = useState('');
  const [finish, setFinish] = useState<BaubleFinish>('gold');
  const [formError, setFormError] = useState<string | null>(null);
  const [starBurst, setStarBurst] = useState(false);

  const selected = ornaments.find((o) => o.id === selectedId) ?? ornaments[0];
  const canAddMore = ornaments.length < BRANCH_SLOTS.length;

  const handleStarPress = () => {
    setStarBurst(true);
    window.setTimeout(() => setStarBurst(false), 650);
    onStarClick();
  };

  const handleHangOrnament = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanedWish = wishText.trim();
    if (cleanedWish.length < 4) {
      setFormError('Write a short holiday wish to hang on the tree.');
      return;
    }

    const usedKeys = new Set(ornaments.map((o) => `${o.x},${o.y}`));
    const openSlot =
      BRANCH_SLOTS.find((s) => !usedKeys.has(`${s.x},${s.y}`)) ??
      BRANCH_SLOTS[ornaments.length % BRANCH_SLOTS.length];

    const newOrnament: TreeOrnament = {
      id: `user-${Date.now()}`,
      wish: cleanedWish,
      author: authorText.trim() || 'A holiday guest',
      finish,
      x: openSlot.x,
      y: openSlot.y,
    };

    const nextList = [...ornaments, newOrnament];
    setOrnaments(nextList);
    setSelectedId(newOrnament.id);
    setWishText('');
    setAuthorText('');
    setFormError(null);

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // Storage unavailable
    }

    onOrnamentHung(cleanedWish);
  };

  return (
    <section
      id="wish-tree"
      className="wish-tree-section on-crimson"
      aria-labelledby="wish-tree-heading"
    >
      <div className="container wish-tree-grid">
        <div className="tree-stage">
          <div
            className="tree-canvas-frame"
            data-snow-ledge
            data-snow-max="12"
          >
            <svg
              className="tree-svg"
              viewBox="0 0 360 440"
              role="img"
              aria-label="Illuminated Nordic Christmas tree strung with golden fairy lights and wish ornaments"
            >
              {/* Soft snow floor */}
              <ellipse cx="180" cy="408" rx="146" ry="22" className="tree-snow-base" />

              {/* Stand / Trunk */}
              <rect x="164" y="352" width="32" height="52" rx="4" className="tree-trunk" />
              <path d="M 134 404 L 226 404 L 214 388 L 146 388 Z" className="tree-skirt" />

              {/* Four layered frosted pine tiers */}
              <polygon points="180,224 44,364 316,364" className="tree-tier-deep" />
              <polygon points="180,156 66,292 294,292" className="tree-tier-mid" />
              <polygon points="180,100 94,220 266,220" className="tree-tier-light" />
              <polygon points="180,54 124,148 236,148" className="tree-tier-mid" />

              {/* Frosted snow highlights on bough tips */}
              <polygon points="180,54 156,94 204,94" className="tree-frost-tip" />
              <polygon points="180,100 152,138 208,138" className="tree-frost-tip" />

              {/* Golden draped fairy-light garlands across boughs */}
              <path
                d="M 134 134 Q 180 154 226 134"
                className="tree-garland-wire"
              />
              <path
                d="M 106 202 Q 180 232 254 202"
                className="tree-garland-wire"
              />
              <path
                d="M 80 274 Q 180 310 280 274"
                className="tree-garland-wire"
              />
              <path
                d="M 56 346 Q 180 384 304 346"
                className="tree-garland-wire"
              />

              {/* Tiny fairy-light beads along the garlands */}
              {[
                [146, 141], [168, 146], [192, 146], [214, 141],
                [122, 211], [150, 219], [180, 222], [210, 219], [238, 211],
                [98, 284], [134, 294], [180, 298], [226, 294], [262, 284],
                [78, 355], [122, 366], [180, 370], [238, 366], [282, 355],
              ].map(([fx, fy], idx) => (
                <circle
                  key={idx}
                  cx={fx}
                  cy={fy}
                  r="3.2"
                  className="tree-fairy-dot"
                  style={{ animationDelay: `${(idx % 5) * 260}ms` }}
                />
              ))}
            </svg>

            {/* Interactive Brass Star Topper */}
            <button
              type="button"
              className={`tree-star-btn ${starBurst ? 'tree-star-burst' : ''}`}
              onClick={handleStarPress}
              aria-label="Tap the Christmas tree star to send a light cascade and snow flurry"
            >
              <Star size={24} strokeWidth={1.5} fill="currentColor" aria-hidden="true" />
            </button>

            {/* Interactive Wish Ornaments */}
            {ornaments.map((orn, idx) => {
              const isSelected = orn.id === selected.id;
              return (
                <button
                  key={orn.id}
                  type="button"
                  className={[
                    'tree-bauble',
                    `tree-bauble-${orn.finish}`,
                    isSelected ? 'tree-bauble-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{ left: `${orn.x}%`, top: `${orn.y}%` }}
                  onClick={() => {
                    setSelectedId(orn.id);
                    onOrnamentInspect(idx);
                  }}
                  aria-label={`Read holiday wish from ${orn.author}`}
                  aria-pressed={isSelected}
                >
                  <span className="bauble-cap" aria-hidden="true" />
                  <span className="bauble-shine" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <p className="tree-hint">
            Tap any glass bauble to read its wish, or tap the star on top for a snow flurry.
          </p>
        </div>

        <div className="tree-panel">
          <h2 id="wish-tree-heading" className="tree-heading">
            The Christmas wish tree
          </h2>
          <p className="tree-lead">
            Hang a gleaming bauble with your holiday wish on our evergreens.
          </p>

          <div
            className="ornament-reading-card"
            data-snow-ledge
            data-snow-max="11"
            aria-live="polite"
          >
            <div className="ornament-reading-head">
              <span className={`reading-swatch reading-swatch-${selected.finish}`} aria-hidden="true" />
              <span className="reading-author">{selected.author}</span>
            </div>
            <p className="ornament-reading-wish">{selected.wish}</p>
          </div>

          <form className="tree-form" onSubmit={handleHangOrnament} noValidate>
            <div className="tree-field">
              <label htmlFor="tree-wish-input" className="tree-label">
                Your wish for the tree
              </label>
              <input
                id="tree-wish-input"
                type="text"
                maxLength={120}
                className="tree-input"
                value={wishText}
                onChange={(e) => {
                  setWishText(e.target.value);
                  if (formError) setFormError(null);
                }}
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? 'tree-wish-error' : undefined}
              />
              {formError && (
                <p id="tree-wish-error" className="tree-error" role="alert">
                  {formError}
                </p>
              )}
            </div>

            <div className="tree-row">
              <div className="tree-field">
                <label htmlFor="tree-author-input" className="tree-label">
                  Your name (optional)
                </label>
                <input
                  id="tree-author-input"
                  type="text"
                  maxLength={40}
                  className="tree-input"
                  value={authorText}
                  onChange={(e) => setAuthorText(e.target.value)}
                />
              </div>

              <fieldset className="tree-finish-fieldset">
                <legend className="tree-label">Bauble finish</legend>
                <div className="finish-group" role="radiogroup" aria-label="Bauble finish">
                  {(
                    [
                      { id: 'gold', label: 'Gold' },
                      { id: 'crimson', label: 'Crimson' },
                      { id: 'ivory', label: 'Ivory' },
                    ] as { id: BaubleFinish; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={finish === opt.id}
                      className={`finish-chip ${finish === opt.id ? 'finish-chip-active' : ''}`}
                      onClick={() => setFinish(opt.id)}
                    >
                      <span className={`reading-swatch reading-swatch-${opt.id}`} aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="tree-submit-row">
              <button type="submit" className="btn-ivory" disabled={!canAddMore}>
                <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{canAddMore ? 'Hang on the tree' : 'Tree is full of wishes'}</span>
              </button>
              <span className="tree-count tabular">
                {ornaments.length} / {BRANCH_SLOTS.length} baubles hung
              </span>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
});
