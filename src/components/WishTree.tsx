import { memo, useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';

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
  { x: 50, y: 27 },
  { x: 43, y: 36 },
  { x: 57, y: 38 },
  { x: 37, y: 47 },
  { x: 50, y: 46 },
  { x: 63, y: 48 },
  { x: 32, y: 58 },
  { x: 45, y: 57 },
  { x: 57, y: 59 },
  { x: 69, y: 60 },
  { x: 27, y: 69 },
  { x: 40, y: 68 },
  { x: 52, y: 70 },
  { x: 64, y: 69 },
  { x: 74, y: 71 },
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

const TREE_FAIRY_LIGHTS: { x: number; y: number; tone: 'gold' | 'crimson' | 'snow' }[] = [
  { x: 162, y: 112, tone: 'gold' },
  { x: 180, y: 117, tone: 'snow' },
  { x: 198, y: 112, tone: 'crimson' },

  { x: 144, y: 160, tone: 'crimson' },
  { x: 166, y: 168, tone: 'gold' },
  { x: 192, y: 168, tone: 'snow' },
  { x: 216, y: 160, tone: 'gold' },

  { x: 124, y: 212, tone: 'gold' },
  { x: 152, y: 222, tone: 'crimson' },
  { x: 180, y: 225, tone: 'gold' },
  { x: 208, y: 222, tone: 'snow' },
  { x: 236, y: 212, tone: 'crimson' },

  { x: 102, y: 268, tone: 'snow' },
  { x: 132, y: 279, tone: 'gold' },
  { x: 164, y: 284, tone: 'crimson' },
  { x: 196, y: 284, tone: 'gold' },
  { x: 228, y: 279, tone: 'crimson' },
  { x: 258, y: 268, tone: 'gold' },

  { x: 82, y: 326, tone: 'gold' },
  { x: 114, y: 338, tone: 'crimson' },
  { x: 148, y: 344, tone: 'snow' },
  { x: 180, y: 346, tone: 'gold' },
  { x: 212, y: 344, tone: 'crimson' },
  { x: 246, y: 338, tone: 'gold' },
  { x: 278, y: 326, tone: 'snow' },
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
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(true);
  const [ornaments, setOrnaments] = useState<TreeOrnament[]>(loadOrnaments);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_ORNAMENTS[0].id);
  const [wishText, setWishText] = useState('');
  const [authorText, setAuthorText] = useState('');
  const [finish, setFinish] = useState<BaubleFinish>('gold');
  const [formError, setFormError] = useState<string | null>(null);
  const [starBurst, setStarBurst] = useState(false);

  // Pause tree fairy-light animations whenever section is scrolled offscreen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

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
      ref={sectionRef}
      id="wish-tree"
      className={`wish-tree-section on-crimson ${inView ? '' : 'tree-offscreen'}`}
      aria-labelledby="wish-tree-heading"
    >
      <div className="container wish-tree-grid">
        <div className="tree-stage">
          <div className="tree-frame-shell" data-snow-ledge data-snow-max="12">
            <div className="tree-canvas-frame">
            <svg
              className="tree-svg"
              viewBox="0 0 360 460"
              role="img"
              aria-label="Lush snow-draped Nordic Christmas tree strung with golden fairy lights, wrapped gifts, and wish ornaments"
            >
              {/* Soft winter snowfall ground & distant frosted pines */}
              <ellipse cx="180" cy="424" rx="154" ry="26" className="tree-snow-base" />
              <ellipse cx="180" cy="422" rx="112" ry="13" className="tree-skirt-shadow" />

              {/* Velvet crimson skirt & turned brass pedestal stand */}
              <path d="M 118 416 Q 180 432 242 416 L 222 396 L 138 396 Z" className="tree-skirt" />
              <path d="M 122 416 Q 180 430 238 416" className="tree-skirt-trim" />
              <rect x="166" y="354" width="28" height="46" rx="4" className="tree-trunk" />
              <rect x="158" y="392" width="44" height="8" rx="3" className="tree-brass-collar" />

              {/* Lush 6-tier sculpted drooping Nordic spruce boughs (deep shadow + lush mid + sunlit highlight) */}
              {/* Tier 6 (lowest, fullest) */}
              <path
                d="M 180 264 C 138 296 86 336 44 366 Q 74 378 106 368 Q 142 384 180 374 Q 218 384 254 368 Q 286 378 316 366 C 274 336 222 296 180 264 Z"
                className="tree-tier-deep"
              />
              <path
                d="M 180 272 C 142 302 96 336 60 360 Q 86 368 114 360 Q 148 372 180 364 Q 212 372 246 360 Q 274 368 300 360 C 264 336 218 302 180 272 Z"
                className="tree-tier-mid"
              />
              {/* Drifted snow accents on Tier 6 tips */}
              <path
                d="M 52 362 Q 74 372 98 364 Q 76 356 52 362 Z M 262 364 Q 286 372 308 362 Q 284 356 262 364 Z"
                className="tree-bough-snow"
              />

              {/* Tier 5 */}
              <path
                d="M 180 212 C 142 242 98 280 60 310 Q 90 322 122 312 Q 152 326 180 318 Q 208 326 238 312 Q 270 322 300 310 C 262 280 218 242 180 212 Z"
                className="tree-tier-deep"
              />
              <path
                d="M 180 218 C 146 246 108 280 76 304 Q 100 312 126 304 Q 154 316 180 308 Q 206 316 234 304 Q 260 312 284 304 C 252 280 214 246 180 218 Z"
                className="tree-tier-mid"
              />
              <path
                d="M 68 306 Q 90 315 112 307 Q 92 300 68 306 Z M 248 307 Q 270 315 292 306 Q 268 300 248 307 Z"
                className="tree-bough-snow"
              />

              {/* Tier 4 */}
              <path
                d="M 180 162 C 148 190 112 224 80 254 Q 108 265 134 256 Q 158 268 180 260 Q 202 268 226 256 Q 252 265 280 254 C 248 224 212 190 180 162 Z"
                className="tree-tier-deep"
              />
              <path
                d="M 180 168 C 152 194 120 224 94 248 Q 116 256 138 249 Q 160 258 180 252 Q 200 258 222 249 Q 244 256 266 248 C 240 224 208 194 180 168 Z"
                className="tree-tier-light"
              />
              <path
                d="M 88 250 Q 108 258 126 251 Q 108 244 88 250 Z M 234 251 Q 252 258 272 250 Q 252 244 234 251 Z"
                className="tree-bough-snow"
              />

              {/* Tier 3 */}
              <path
                d="M 180 118 C 154 144 124 174 98 200 Q 124 210 148 202 Q 164 212 180 206 Q 196 212 212 202 Q 236 210 262 200 C 236 174 206 144 180 118 Z"
                className="tree-tier-deep"
              />
              <path
                d="M 180 124 C 156 148 132 174 110 195 Q 130 202 150 196 Q 166 204 180 198 Q 194 204 210 196 Q 230 202 250 195 C 228 174 204 148 180 124 Z"
                className="tree-tier-mid"
              />
              <path
                d="M 106 196 Q 124 203 140 197 Q 124 191 106 196 Z M 220 197 Q 236 203 254 196 Q 236 191 220 197 Z"
                className="tree-bough-snow"
              />

              {/* Tier 2 */}
              <path
                d="M 180 82 C 160 104 138 128 118 152 Q 140 160 160 153 Q 170 160 180 156 Q 190 160 200 153 Q 220 160 242 152 C 222 128 200 104 180 82 Z"
                className="tree-tier-light"
              />
              <path
                d="M 124 149 Q 138 155 152 150 Q 138 145 124 149 Z M 208 150 Q 222 155 236 149 Q 222 145 208 150 Z"
                className="tree-bough-snow"
              />

              {/* Tier 1 (Crown tip) */}
              <path
                d="M 180 54 C 168 74 152 94 138 112 Q 158 118 180 114 Q 202 118 222 112 C 208 94 192 74 180 54 Z"
                className="tree-tier-mid"
              />
              <path
                d="M 180 54 C 173 66 164 78 156 88 Q 168 92 180 88 Q 192 92 204 88 C 196 78 187 66 180 54 Z"
                className="tree-bough-snow-crown"
              />

              {/* Five delicate draped golden bead garlands */}
              <path d="M 148 108 Q 180 124 212 108" className="tree-garland-wire" />
              <path d="M 128 154 Q 180 178 232 154" className="tree-garland-wire" />
              <path d="M 108 204 Q 180 236 252 204" className="tree-garland-wire" />
              <path d="M 88 260 Q 180 298 272 260" className="tree-garland-wire" />
              <path d="M 68 318 Q 180 360 292 318" className="tree-garland-wire" />

              {/* Soft glowing fairy-light micro-bulbs along the garlands */}
              {TREE_FAIRY_LIGHTS.map((lt, idx) => (
                <g
                  key={idx}
                  className={`tree-fairy-group tree-fairy-${lt.tone}`}
                  style={{ animationDelay: `${(idx % 6) * 240}ms` }}
                >
                  <circle cx={lt.x} cy={lt.y} r="6.5" className="tree-fairy-halo" />
                  <circle cx={lt.x} cy={lt.y} r="2.7" className="tree-fairy-dot" />
                </g>
              ))}

              {/* Wrapped holiday gift boxes nestled beneath the boughs */}
              {/* Left porcelain snow-white gift with crimson ribbon */}
              <g transform="translate(86 382)">
                <rect x="0" y="6" width="38" height="28" rx="3" className="gift-box-ivory" />
                <rect x="-2" y="3" width="42" height="7" rx="2" className="gift-lid-ivory" />
                <rect x="16" y="3" width="6" height="31" className="gift-ribbon-crimson" />
                <rect x="0" y="17" width="38" height="5" className="gift-ribbon-crimson" />
                <path d="M 19 3 C 12 -4 7 2 16 4 M 19 3 C 26 -4 31 2 22 4" className="gift-bow-crimson" />
              </g>

              {/* Right velvet crimson gift with brushed-gold ribbon */}
              <g transform="translate(228 380)">
                <rect x="0" y="6" width="42" height="30" rx="3" className="gift-box-crimson" />
                <rect x="-2" y="2" width="46" height="8" rx="2" className="gift-lid-crimson" />
                <rect x="18" y="2" width="6" height="34" className="gift-ribbon-gold" />
                <rect x="0" y="18" width="42" height="5" className="gift-ribbon-gold" />
                <path d="M 21 2 C 13 -5 8 1 18 3 M 21 2 C 29 -5 34 1 24 3" className="gift-bow-gold" />
              </g>

              {/* Small center-left pine gift with ivory ribbon */}
              <g transform="translate(132 394)">
                <rect x="0" y="4" width="26" height="20" rx="2.5" className="gift-box-pine" />
                <rect x="10.5" y="4" width="5" height="20" className="gift-ribbon-ivory" />
                <rect x="0" y="12" width="26" height="4" className="gift-ribbon-ivory" />
              </g>
            </svg>

            {/* Interactive Faceted 8-Point Brass Star Topper */}
            <button
              type="button"
              className={`tree-star-btn ${starBurst ? 'tree-star-burst' : ''}`}
              onClick={handleStarPress}
              aria-label="Tap the Christmas tree star to send a light wave and snow flurry"
            >
              <span className="tree-star-halo" aria-hidden="true" />
              <svg viewBox="0 0 36 36" className="tree-star-svg" aria-hidden="true">
                <polygon
                  points="18,2 21.6,12.4 32,12.4 23.6,18.8 26.8,29.6 18,23.2 9.2,29.6 12.4,18.8 4,12.4 14.4,12.4"
                  className="tree-star-outer"
                />
                <polygon
                  points="18,6 20.2,14 27.6,14 21.6,18.4 23.8,25.6 18,21.4 12.2,25.6 14.4,18.4 8.4,14 15.8,14"
                  className="tree-star-inner"
                />
              </svg>
            </button>

            {/* Interactive Hanging Glass Bauble Ornaments */}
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
                  <span className="bauble-hook" aria-hidden="true" />
                  <span className="bauble-cap" aria-hidden="true" />
                  <span className="bauble-shine" aria-hidden="true" />
                </button>
              );
            })}
            </div>
          </div>

          <p className="tree-hint">
            Tap any glass bauble to read its wish, or tap the brass star on top for a snow flurry.
          </p>
        </div>

        <div className="tree-panel">
          <div>
            <span className="section-kicker tabular">01 — Wish tree</span>
            <h2 id="wish-tree-heading" className="tree-heading">
              The Christmas wish tree
            </h2>
          </div>
          <p className="tree-lead">
            Hang a gleaming glass bauble with your holiday wish on our snow-dusted evergreens.
          </p>

          <div
            className="ornament-reading-card"
            data-snow-ledge
            data-snow-max="11"
            aria-live="polite"
          >
            <div className="ornament-reading-head">
              <span
                className={`reading-swatch reading-swatch-${selected.finish}`}
                aria-hidden="true"
              />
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
                      <span
                        className={`reading-swatch reading-swatch-${opt.id}`}
                        aria-hidden="true"
                      />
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
