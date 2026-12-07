# Maison Hiver — Design System Master

## Kickoff Contract

- **MODE:** `build`
- **PRODUCT:** Maison Hiver — a non-commercial, soft-luxury Christmas holiday greeting website for wishing friends and loved ones a warm season.
- **JOB:** Write and share a personalized keepsake Christmas wish card (supported by a live Christmas countdown, 24 December holiday blessings, and interactive snowfall controls).
- **AUDIENCE:** Friends, family, and loved ones opening a holiday greeting or crafting a quiet seasonal wish to send on.
- **TONE:** Soft luxury — candlelit evergreen stillness, frosted ivory, brushed brass.
- **MATERIAL:**
  - `real:` Live Christmas 2026 countdown (`2026-12-25T00:00:00`), current December 7, 2026 calendar state, 24 original winter blessings, URL-shareable keepsake holiday card composer, interactive HTML5 canvas snowfall + Web Audio celesta chime.
  - `pictures:` Two bespoke editorial still-life photographs in `public/images/hero-candlelight.png` (4:5 portrait) and `public/images/winter-table.png` (4:3 landscape) serving as clearly replaceable stand-in photography slots.
  - `absent:` No user-supplied photography, no prices, no testimonials, no visitor metrics, no logo walls.
- **STACK:** React 19 + TypeScript + Vite + Plain Modular CSS Tokens (`src/styles/tokens.css`) + `lucide-react` (`1.5px` stroke icons).
- **REFERENCE:** `reference-hero.png` — asymmetric nocturnal pine-charcoal desktop hero, Instrument Serif sentence-case headline in warm ivory, DM Sans muted parchment copy, single solid antique champagne gold button, framed candlelight portrait with hairline outline, sparse snow drift.
- **DIRECTION:** Asymmetric nocturnal winter editorial resting on deep pine-charcoal stillness, warm frosted alabaster type, and gentle layered snowfall.
- **MOOD:** Still, luminous, intimate.
- **GENRE:** Atmospheric editorial.
- **SIGNATURE:** Interactive layered snowfall drifting over deep nocturnal evergreen beside a candlelit still-life and live `tabular-nums` Christmas countdown, leading directly to sealing and sharing a personalized holiday wish card.
- **MIRROR TEST:** Rejects the centred red-and-green festive landing template and three generic feature boxes in favour of an asymmetrical dark-pine editorial split, zero linear gradients, zero emoji icons, a date-aware 24-day December wishes ledger, and a real URL-encoded letterpress greeting card studio.
- **DIALS:** Variance `7/10` · Motion `5/10` · Density `3/10`.

## Product-Type Reasoning (§2.5)

- **Recommended pattern:** Asymmetric editorial hero → interactive seasonal calendar ledger → single atmospheric editorial interlude → tactile atmosphere studio → personalized holiday wish composer & live preview → quiet architectural footer.
- **Style priority:** Soft Nocturnal Editorial, Quiet Luxury Print, Tactile Seasonal Atelier.
- **Colour mood:** Deep pine-charcoal ground (`#0D1412`), frosted alabaster ivory (`#F3EDE2`), antique champagne gold (`#D4B483`), mulled claret wax seal (`#7A2E3A`). Solid surfaces only; zero linear gradients.
- **Typography mood:** Expressive high-contrast modern editorial serif (`Instrument Serif`, 400) paired with calm geometric humanist sans (`DM Sans`, 400–600). Sentence case only, zero tracked-caps eyebrow system.
- **Key effects:** Layered interactive HTML5 Canvas snowfall (depth parallax, gentle pointer breeze, density/warmth/gust controls, `prefers-reduced-motion` static snow freeze), concentric radii, `scale(0.96)` press feedback, optional muted-by-default Web Audio celesta winter chord.
- **Anti-patterns for holiday greeting sites:** Bright saturated red/green clashes, cheesy Santa clipart or emoji snowflakes, linear gradients, flashing blinking lights, auto-playing audio, fake shop pricing, crowded word walls.

## Token Reference (`src/styles/tokens.css`)

- Neutrals: `--color-bg`, `--color-surface`, `--color-surface-raised`, `--color-parchment`, `--color-fg`, `--color-fg-muted`, `--color-ink`, `--color-ink-muted`, `--color-border`, `--color-border-strong`, `--color-image-outline`
- Accents: `--color-primary` (champagne gold), `--color-seal` (mulled claret), `--color-error`, `--color-success`
- Type: `--font-display`, `--font-body`; scale `12 / 14 / 16 / 20 / 24 / 36 / clamp(2.75rem, 4.6vw, 4.25rem)`
- Spacing: `4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96`
- Radii (concentric): `4 / 8 / 12 / 16 / 24 / 9999`
- Motion: `100ms / 200ms / 300ms / 500ms`; `ease-out` in, `ease-in` out, transform & opacity only.
