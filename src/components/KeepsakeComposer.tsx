import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Flame, MailOpen, Printer, RotateCcw, Star, TreePine } from 'lucide-react';
import { SEAL_OPTIONS, type SealOption } from '../data/wishes';
import { encodeCardToHash, type HolidayCardData } from '../utils/cardCodec';

interface KeepsakeComposerProps {
  draft: HolidayCardData;
  isSealed: boolean;
  envelopeClosed: boolean;
  linkError: boolean;
  onDraftChange: (next: HolidayCardData) => void;
  onSealed: (card: HolidayCardData, shareUrl: string) => void;
  onBreakSeal: () => void;
  onResealPreview: () => void;
  onReset: () => void;
  onNotify: (message: string) => void;
  onDismissLinkError: () => void;
}

interface FieldErrors {
  to?: string;
  message?: string;
}

const MAX_MESSAGE_LEN = 240;

function SealIcon({ id }: { id: SealOption['id'] }) {
  if (id === 'pine') return <TreePine size={16} strokeWidth={1.5} aria-hidden="true" />;
  if (id === 'cedar') return <Flame size={16} strokeWidth={1.5} aria-hidden="true" />;
  return <Star size={16} strokeWidth={1.5} aria-hidden="true" />;
}

export function KeepsakeComposer({
  draft,
  isSealed,
  envelopeClosed,
  linkError,
  onDraftChange,
  onSealed,
  onBreakSeal,
  onResealPreview,
  onReset,
  onNotify,
  onDismissLinkError,
}: KeepsakeComposerProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSealing, setIsSealing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const activeSeal =
    SEAL_OPTIONS.find((option) => option.id === draft.seal) ?? SEAL_OPTIONS[0];

  const updateField = <K extends keyof HolidayCardData>(key: K, value: HolidayCardData[K]) => {
    onDraftChange({ ...draft, [key]: value });
    if (key === 'to' && errors.to) {
      setErrors((prev) => ({ ...prev, to: undefined }));
    }
    if (key === 'message' && errors.message) {
      setErrors((prev) => ({ ...prev, message: undefined }));
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSealing) return;

    const nextErrors: FieldErrors = {};
    if (!draft.to.trim()) {
      nextErrors.to = 'Add the name of the person you are writing to.';
    }
    if (draft.message.trim().length < 6) {
      nextErrors.message = 'Write at least a short sentence for your holiday wish.';
    }

    if (nextErrors.to || nextErrors.message) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSealing(true);

    window.setTimeout(() => {
      const hash = encodeCardToHash(draft);
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      window.history.replaceState(null, '', hash);
      setIsSealing(false);
      onSealed(draft, url);
    }, 420);
  };

  const handleCopyLink = async () => {
    const hash = encodeCardToHash(draft);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onNotify('Private wax-sealed card link copied.');
    } catch {
      onNotify('Copy the address bar URL to share this holiday card.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const hasContent = Boolean(draft.to.trim() || draft.message.trim() || draft.from.trim());
  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <section
      id="keepsake"
      className="keepsake-section on-crimson"
      aria-labelledby="keepsake-heading"
    >
      <div className="container">
        <div className={`keepsake-grid ${isSealed ? 'keepsake-grid-sealed' : ''}`}>
          <div className="keepsake-form-col">
            <span className="section-kicker tabular">04 — Holiday stationery</span>
            <h2 id="keepsake-heading" className="keepsake-title">
              Seal a Christmas card
            </h2>
            <p className="keepsake-subtitle">
              Write a personal holiday wish, press the crimson wax seal, and send a private envelope link.
            </p>

            {linkError && (
              <div className="keepsake-alert" role="alert">
                <p>That shared card link was incomplete. Write a fresh holiday wish below.</p>
                <button
                  type="button"
                  className="btn-secondary-crimson"
                  onClick={onDismissLinkError}
                >
                  Dismiss
                </button>
              </div>
            )}

            <form className="keepsake-form" onSubmit={handleSubmit} noValidate>
              {errorCount > 0 && (
                <p className="form-summary-error" role="alert">
                  Please check {errorCount === 1 ? 'the highlighted field' : 'the highlighted fields'} below before sealing.
                </p>
              )}

              <div className="field-group">
                <label htmlFor="wish-to" className="field-label">
                  To
                </label>
                <input
                  id="wish-to"
                  name="to"
                  type="text"
                  maxLength={60}
                  autoComplete="off"
                  className={`field-input ${errors.to ? 'field-input-error' : ''}`}
                  value={draft.to}
                  onChange={(e) => updateField('to', e.target.value)}
                  aria-invalid={Boolean(errors.to)}
                  aria-describedby={errors.to ? 'wish-to-error' : 'wish-to-help'}
                />
                {errors.to ? (
                  <p id="wish-to-error" className="field-error" role="alert">
                    {errors.to}
                  </p>
                ) : (
                  <p id="wish-to-help" className="field-help">
                    First name or household
                  </p>
                )}
              </div>

              <div className="field-group">
                <div className="field-label-row">
                  <label htmlFor="wish-message" className="field-label">
                    Your Christmas wish
                  </label>
                  <span className="field-counter tabular" aria-live="off">
                    {draft.message.length} / {MAX_MESSAGE_LEN}
                  </span>
                </div>
                <textarea
                  id="wish-message"
                  name="message"
                  rows={4}
                  maxLength={MAX_MESSAGE_LEN}
                  className={`field-textarea ${errors.message ? 'field-input-error' : ''}`}
                  value={draft.message}
                  onChange={(e) => updateField('message', e.target.value)}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'wish-message-error' : 'wish-message-help'}
                />
                {errors.message ? (
                  <p id="wish-message-error" className="field-error" role="alert">
                    {errors.message}
                  </p>
                ) : (
                  <p id="wish-message-help" className="field-help">
                    Write your own note or choose one from the December advent doors.
                  </p>
                )}
              </div>

              <div className="field-group">
                <label htmlFor="wish-from" className="field-label">
                  From
                </label>
                <input
                  id="wish-from"
                  name="from"
                  type="text"
                  maxLength={60}
                  autoComplete="name"
                  className="field-input"
                  value={draft.from}
                  onChange={(e) => updateField('from', e.target.value)}
                  aria-describedby="wish-from-help"
                />
                <p id="wish-from-help" className="field-help">
                  Optional signature at the foot of the card
                </p>
              </div>

              <fieldset className="seal-fieldset">
                <legend className="field-label">Botanical wax seal</legend>
                <div className="seal-options" role="radiogroup" aria-label="Botanical wax seal">
                  {SEAL_OPTIONS.map((option) => {
                    const selected = draft.seal === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`seal-chip ${selected ? 'seal-chip-selected' : ''}`}
                        onClick={() => updateField('seal', option.id)}
                      >
                        <SealIcon id={option.id} />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="form-actions">
                <button type="submit" className="btn-ivory" disabled={isSealing}>
                  {isSealing
                    ? 'Pressing wax seal...'
                    : isSealed
                      ? 'Update sealed envelope'
                      : 'Seal holiday card'}
                </button>

                {isSealed && (
                  <>
                    <button
                      type="button"
                      className="btn-secondary-crimson"
                      onClick={() => void handleCopyLink()}
                    >
                      <span className="icon-swap" aria-hidden="true">
                        <Check
                          size={15}
                          strokeWidth={1.5}
                          className={`icon-layer ${copied ? 'is-visible' : 'is-hidden'}`}
                        />
                        <Copy
                          size={15}
                          strokeWidth={1.5}
                          className={`icon-layer ${copied ? 'is-hidden' : 'is-visible'}`}
                        />
                      </span>
                      <span>{copied ? 'Link copied' : 'Copy share link'}</span>
                    </button>

                    <button type="button" className="btn-secondary-crimson" onClick={handlePrint}>
                      <Printer size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Print</span>
                    </button>

                    <button type="button" className="btn-secondary-crimson" onClick={onReset}>
                      <RotateCcw size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Start fresh</span>
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>

          <div className="keepsake-preview-col">
            {isSealed && envelopeClosed ? (
              <div className="envelope-stage">
                <div className="envelope-shell" data-snow-ledge data-snow-max="12">
                  <div className="holiday-envelope">
                  <svg
                    className="envelope-flap-svg"
                    viewBox="0 0 460 150"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <polygon points="0,0 460,0 230,136" className="envelope-flap-fill" />
                    <polyline points="0,0 230,136 460,0" className="envelope-flap-seam" />
                  </svg>

                  <div className="envelope-front-content">
                    <span className="envelope-house">Maison Noël</span>
                    <p className="envelope-recipient">For {draft.to.trim() || 'someone dear'}</p>
                    {draft.from.trim() && (
                      <p className="envelope-sender">Sent with warmth by {draft.from.trim()}</p>
                    )}

                    <button
                      type="button"
                      className="envelope-seal-btn"
                      onClick={onBreakSeal}
                      aria-label="Break the wax seal to open this Christmas card"
                    >
                      <span className="envelope-wax-circle" aria-hidden="true">
                        <SealIcon id={activeSeal.id} />
                      </span>
                      <span className="envelope-open-label">
                        <MailOpen size={15} strokeWidth={1.5} aria-hidden="true" />
                        <span>Break wax seal to open</span>
                      </span>
                    </button>
                  </div>
                </div>
                </div>
              </div>
            ) : (
              <div className="letterpress-wrap">
                <div
                  className={`letterpress-card ${isSealed ? 'letterpress-card-unfolded' : ''}`}
                  data-snow-ledge
                  data-snow-max="12"
                >
                  <div className="letterpress-inner">
                    <div className="letterpress-top">
                      <span className="letterpress-house">Maison Noël</span>
                      <span className="letterpress-year tabular">December 2026</span>
                    </div>

                    {hasContent ? (
                      <div className="letterpress-body">
                        <p className="letterpress-salutation">
                          {draft.to.trim() ? `Dearest ${draft.to.trim()},` : 'Dearest friend,'}
                        </p>
                        <p className="letterpress-message">
                          {draft.message.trim() ||
                            'Wishing you snow on the rooftops, candlelight indoors, and a joyful Christmas.'}
                        </p>
                        {draft.from.trim() && (
                          <p className="letterpress-signature">Warmly, {draft.from.trim()}</p>
                        )}
                      </div>
                    ) : (
                      <div className="letterpress-empty">
                        <p className="letterpress-empty-heading">Your keepsake awaits</p>
                        <p className="letterpress-empty-body">
                          Begin typing on the left to watch your embossed Christmas card take shape.
                        </p>
                      </div>
                    )}

                    <div className="letterpress-footer">
                      <span className="letterpress-inscription">{activeSeal.inscription}</span>
                      <span
                        className="wax-seal"
                        aria-label={`${activeSeal.label} wax seal`}
                      >
                        <SealIcon id={activeSeal.id} />
                      </span>
                    </div>
                  </div>
                </div>

                {isSealed && (
                  <button
                    type="button"
                    className="btn-secondary-crimson reseal-btn"
                    onClick={onResealPreview}
                  >
                    Preview sealed envelope
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
