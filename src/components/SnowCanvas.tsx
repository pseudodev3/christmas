import { memo, useEffect, useRef } from 'react';
import './SnowCanvas.css';

export type SnowDensity = 'still' | 'gentle' | 'flurry';
export type SnowWind = 'calm' | 'breeze';
export type SnowWarmth = 'frost' | 'crimson-gold';

interface SnowCanvasProps {
  density: SnowDensity;
  wind: SnowWind;
  warmth: SnowWarmth;
  gustTrigger: number;
  ledgeVersion: number;
}

type FlakeTier = 'far' | 'mid' | 'near';
type FlakePalette = 'bright' | 'frost' | 'gold' | 'crimson';

interface Flake {
  x: number;
  y: number;
  prevY: number;
  size: number;
  depth: number;
  tier: FlakeTier;
  palette: FlakePalette;
  speedY: number;
  flutterAmp: number;
  flutterFreq1: number;
  flutterFreq2: number;
  phase1: number;
  phase2: number;
  opacity: number;
  vxBoost: number;
  vyBoost: number;
}

interface LedgeRecord {
  el: HTMLElement;
  capCanvas: HTMLCanvasElement;
  capCtx: CanvasRenderingContext2D | null;
  buckets: Float32Array;
  maxHeight: number;
  lipPhase: number;
  cssWidth: number;
  // Viewport hit rect (refreshed on scroll/resize/ledge change for flake collision)
  left: number;
  right: number;
  top: number;
  width: number;
  visible: boolean;
}

const BUCKET_COUNT = 26;
const CAP_HEIGHT = 20;

const BASE_COUNTS: Record<SnowDensity, number> = {
  still: 42,
  gentle: 115,
  flurry: 215,
};

function getTargetFlakeCount(density: SnowDensity, viewportWidth: number): number {
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
  const scale = viewportWidth < 640 || cores <= 4 ? 0.72 : 1;
  return Math.max(28, Math.round(BASE_COUNTS[density] * scale));
}

function createFlake(width: number, height: number, randomY: boolean): Flake {
  const roll = Math.random();
  let depth: number;
  let tier: FlakeTier;
  let size: number;
  let opacity: number;

  if (roll < 0.45) {
    depth = 0.25 + Math.random() * 0.25;
    tier = 'far';
    size = 3 + Math.random() * 2.2;
    opacity = 0.38 + Math.random() * 0.28;
  } else if (roll < 0.85) {
    depth = 0.5 + Math.random() * 0.28;
    tier = 'mid';
    size = 4.6 + Math.random() * 2.8;
    opacity = 0.62 + Math.random() * 0.3;
  } else {
    depth = 0.8 + Math.random() * 0.25;
    tier = 'near';
    size = 6.8 + Math.random() * 3.4;
    opacity = 0.52 + Math.random() * 0.34;
  }

  const palRoll = Math.random();
  const palette: FlakePalette =
    palRoll < 0.74 ? 'bright' : palRoll < 0.9 ? 'frost' : palRoll < 0.96 ? 'gold' : 'crimson';

  const y = randomY ? Math.random() * height : -size - Math.random() * 44;

  return {
    x: Math.random() * width,
    y,
    prevY: y,
    size,
    depth,
    tier,
    palette,
    speedY: (16 + Math.random() * 24) * (0.45 + depth * 0.95),
    flutterAmp: (10 + Math.random() * 20) * (0.5 + depth * 0.65),
    flutterFreq1: 0.45 + Math.random() * 0.55,
    flutterFreq2: 1.05 + Math.random() * 0.85,
    phase1: Math.random() * Math.PI * 2,
    phase2: Math.random() * Math.PI * 2,
    opacity,
    vxBoost: 0,
    vyBoost: 0,
  };
}

const EDGE_ENVELOPE = Float32Array.from({ length: BUCKET_COUNT }, (_, i) => {
  const t = i / (BUCKET_COUNT - 1);
  return Math.pow(Math.sin(t * Math.PI), 0.65);
});

function buildDotSprite(
  tier: FlakeTier,
  dotColor: string,
  outlineColor: string,
  glintColor: string
): HTMLCanvasElement {
  const dim = 24;
  const half = dim / 2;
  const off = document.createElement('canvas');
  off.width = dim;
  off.height = dim;
  const c = off.getContext('2d');
  if (!c) return off;

  c.translate(half, half);

  if (tier === 'near') {
    c.globalAlpha = 0.24;
    c.fillStyle = outlineColor;
    c.beginPath();
    c.arc(0, 0, 9.5, 0, Math.PI * 2);
    c.fill();

    c.globalAlpha = 0.96;
    c.fillStyle = dotColor;
    c.beginPath();
    c.arc(0, 0, 6.2, 0, Math.PI * 2);
    c.fill();

    c.globalAlpha = 1;
    c.fillStyle = glintColor;
    c.beginPath();
    c.arc(-1.2, -1.2, 2.6, 0, Math.PI * 2);
    c.fill();
    return off;
  }

  if (tier === 'mid') {
    c.globalAlpha = 0.28;
    c.fillStyle = outlineColor;
    c.beginPath();
    c.arc(0, 0, 7.6, 0, Math.PI * 2);
    c.fill();

    c.globalAlpha = 0.98;
    c.fillStyle = dotColor;
    c.beginPath();
    c.arc(0, 0, 5.8, 0, Math.PI * 2);
    c.fill();
    return off;
  }

  c.globalAlpha = 0.95;
  c.fillStyle = dotColor;
  c.beginPath();
  c.arc(0, 0, 5.2, 0, Math.PI * 2);
  c.fill();
  return off;
}

export const SnowCanvas = memo(function SnowCanvas({
  density,
  wind,
  warmth,
  gustTrigger,
  ledgeVersion,
}: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gustRef = useRef(0);
  const gustPuffPendingRef = useRef(false);
  const pointerRef = useRef({ x: -999, y: -999, vx: 0, vy: 0, normX: 0 });
  const configRef = useRef({ density, wind, warmth });
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const syncLedgesRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    configRef.current = { density, wind, warmth };
    wakeLoopRef.current?.();
  }, [density, wind, warmth]);

  useEffect(() => {
    if (gustTrigger > 0) {
      gustRef.current = 1.2;
      gustPuffPendingRef.current = true;
      wakeLoopRef.current?.();
    }
  }, [gustTrigger]);

  useEffect(() => {
    syncLedgesRef.current?.();
  }, [ledgeVersion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;

    const tiers: FlakeTier[] = ['far', 'mid', 'near'];
    const palettes: FlakePalette[] = ['bright', 'frost', 'gold', 'crimson'];
    let colors = {
      frost: '',
      crimson: '',
      bright: '',
      gold: '',
      settled: '',
      settledOutline: '',
      settledShadow: '',
      settledGlint: '',
    };
    let sprites = {} as Record<FlakeTier, Record<FlakePalette, HTMLCanvasElement>>;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let lastScrollY = window.scrollY;

    const recordsByEl = new Map<HTMLElement, LedgeRecord>();
    let activeRecords: LedgeRecord[] = [];
    let rectsDirty = true;

    const paintCapCanvas = (rec: LedgeRecord) => {
      const capCtx = rec.capCtx;
      if (!capCtx || rec.cssWidth < 20) return;

      const w = rec.cssWidth;
      const inset = Math.min(12, Math.max(4, w * 0.04));
      const innerW = Math.max(12, w - inset * 2);
      const stepX = innerW / (BUCKET_COUNT - 1);
      const baseY = CAP_HEIGHT - 4.5;

      capCtx.clearRect(0, 0, w, CAP_HEIGHT);

      let peak = 0;
      for (let i = 1; i < BUCKET_COUNT - 1; i += 1) {
        if (rec.buckets[i] > peak) peak = rec.buckets[i];
      }
      if (peak < 0.6) return;

      capCtx.lineCap = 'round';

      // Crisp 2px offset underside shadow (zero shadowBlur)
      capCtx.beginPath();
      capCtx.moveTo(inset + 2, baseY + 2);
      for (let i = 1; i < BUCKET_COUNT; i += 1) {
        const x = inset + i * stepX;
        const droop = (2.4 + Math.sin(i * 0.75 + rec.lipPhase) * 0.85) * EDGE_ENVELOPE[i];
        capCtx.lineTo(x, baseY + droop);
      }
      capCtx.lineTo(inset + innerW - 2, baseY + 1);
      capCtx.closePath();
      capCtx.fillStyle = colors.settledShadow;
      capCtx.fill();

      // Smooth rounded snow pillow body anchored directly to the element's top edge
      capCtx.beginPath();
      capCtx.moveTo(inset, baseY);
      for (let i = 0; i < BUCKET_COUNT - 1; i += 1) {
        const x0 = inset + i * stepX;
        const y0 = baseY - rec.buckets[i];
        const x1 = inset + (i + 1) * stepX;
        const y1 = baseY - rec.buckets[i + 1];
        capCtx.quadraticCurveTo(x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5);
      }
      capCtx.lineTo(inset + innerW, baseY);

      for (let i = BUCKET_COUNT - 1; i >= 0; i -= 1) {
        const x = inset + i * stepX;
        const droop = (1.1 + Math.sin(i * 0.75 + rec.lipPhase) * 0.85) * EDGE_ENVELOPE[i];
        capCtx.lineTo(x, baseY + droop);
      }
      capCtx.closePath();

      capCtx.fillStyle = colors.settled;
      capCtx.fill();
      capCtx.strokeStyle = colors.settledOutline;
      capCtx.lineWidth = 0.9;
      capCtx.stroke();

      // Sunlit snow crest highlights
      capCtx.beginPath();
      for (let i = 3; i < BUCKET_COUNT - 4; i += 2) {
        if (rec.buckets[i] < 2.2) continue;
        const gx = inset + i * stepX;
        const gy = baseY - rec.buckets[i] + 1.4;
        capCtx.moveTo(gx, gy);
        capCtx.lineTo(gx + stepX * 0.7, gy);
      }
      capCtx.strokeStyle = colors.settledGlint;
      capCtx.lineWidth = 1.2;
      capCtx.stroke();
    };

    const rebuildThemePalette = () => {
      const styles = getComputedStyle(document.documentElement);
      colors = {
        frost: styles.getPropertyValue('--color-snow-frost').trim(),
        crimson: styles.getPropertyValue('--color-snow-crimson').trim(),
        bright: styles.getPropertyValue('--color-snow-bright').trim(),
        gold: styles.getPropertyValue('--color-snow-gold').trim(),
        settled: styles.getPropertyValue('--color-snow-settled').trim(),
        settledOutline: styles.getPropertyValue('--color-snow-settled-outline').trim(),
        settledShadow: styles.getPropertyValue('--color-snow-settled-shadow').trim(),
        settledGlint: styles.getPropertyValue('--color-snow-settled-glint').trim(),
      };
      sprites = {} as Record<FlakeTier, Record<FlakePalette, HTMLCanvasElement>>;
      for (const t of tiers) {
        sprites[t] = {} as Record<FlakePalette, HTMLCanvasElement>;
        for (const p of palettes) {
          sprites[t][p] = buildDotSprite(t, colors[p], colors.settledOutline, colors.settledGlint);
        }
      }
      for (const rec of activeRecords) {
        paintCapCanvas(rec);
      }
    };

    const resizeCapCanvas = (rec: LedgeRecord, cssWidth: number) => {
      const w = Math.max(1, Math.round(cssWidth));
      if (rec.cssWidth === w && rec.capCanvas.width === Math.floor(w * dpr)) return;
      rec.cssWidth = w;
      rec.capCanvas.width = Math.floor(w * dpr);
      rec.capCanvas.height = Math.floor(CAP_HEIGHT * dpr);
      rec.capCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintCapCanvas(rec);
    };

    /* Mount a zero-lag 20px snow-cap canvas directly onto each [data-snow-ledge] element */
    const syncLedges = () => {
      const found = new Set<HTMLElement>();
      document.querySelectorAll<HTMLElement>('[data-snow-ledge]').forEach((el) => {
        found.add(el);
        if (!recordsByEl.has(el)) {
          const capCanvas = document.createElement('canvas');
          capCanvas.className = 'snow-cap-canvas';
          capCanvas.setAttribute('aria-hidden', 'true');
          el.appendChild(capCanvas);

          const attrMax = Number(el.getAttribute('data-snow-max'));
          const maxHeight = Math.min(13, Number.isFinite(attrMax) && attrMax > 0 ? attrMax : 10);
          const buckets = new Float32Array(BUCKET_COUNT);
          const seed = Math.random() * Math.PI * 2;
          for (let i = 0; i < BUCKET_COUNT; i += 1) {
            const undulation = 0.78 + 0.22 * Math.sin(i * 0.45 + seed);
            buckets[i] = maxHeight * 0.42 * EDGE_ENVELOPE[i] * undulation;
          }

          const rec: LedgeRecord = {
            el,
            capCanvas,
            capCtx: capCanvas.getContext('2d', { alpha: true }),
            buckets,
            maxHeight,
            lipPhase: seed,
            cssWidth: 0,
            left: 0,
            right: 0,
            top: 0,
            width: 0,
            visible: false,
          };
          recordsByEl.set(el, rec);
        }
      });

      // Clean up cap canvases for unmounted ledges (e.g. envelope <-> open card swap)
      for (const [el, rec] of recordsByEl.entries()) {
        if (!found.has(el)) {
          rec.capCanvas.remove();
          recordsByEl.delete(el);
        }
      }

      activeRecords = Array.from(recordsByEl.values());
      rectsDirty = true;
    };

    const refreshHitRects = () => {
      rectsDirty = false;
      for (let i = 0; i < activeRecords.length; i += 1) {
        const rec = activeRecords[i];
        const rect = rec.el.getBoundingClientRect();
        if (rect.width < 40 || rect.height < 18) {
          rec.visible = false;
          continue;
        }
        resizeCapCanvas(rec, rect.width);

        if (
          rect.top < 64 ||
          rect.top > height + 16 ||
          rect.right < 0 ||
          rect.left > width
        ) {
          rec.visible = false;
          continue;
        }

        const inset = Math.min(12, Math.max(4, rect.width * 0.04));
        rec.left = rect.left + inset;
        rec.right = rect.right - inset;
        rec.top = rect.top;
        rec.width = Math.max(20, rect.width - inset * 2);
        rec.visible = true;
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rectsDirty = true;
    };

    rebuildThemePalette();
    resize();
    syncLedges();
    refreshHitRects();

    let flakes: Flake[] = Array.from(
      { length: getTargetFlakeCount(configRef.current.density, width) },
      () => createFlake(width, height, true)
    );

    const syncCount = () => {
      const target = getTargetFlakeCount(configRef.current.density, width);
      if (flakes.length < target) {
        while (flakes.length < target) {
          flakes.push(createFlake(width, height, true));
        }
      } else if (flakes.length > target) {
        flakes = flakes.slice(0, target);
      }
    };

    const smoothBuckets = (rec: LedgeRecord) => {
      const b = rec.buckets;
      for (let i = 1; i < BUCKET_COUNT - 1; i += 1) {
        const avg = (b[i - 1] + b[i] * 2 + b[i + 1]) * 0.25;
        const cap = rec.maxHeight * EDGE_ENVELOPE[i];
        b[i] = avg < cap ? avg : cap;
      }
      b[0] = 0;
      b[BUCKET_COUNT - 1] = 0;
    };

    const depositSnow = (rec: LedgeRecord, impactX: number, flakeSize: number) => {
      const norm = (impactX - rec.left) / rec.width;
      const idx = Math.max(1, Math.min(BUCKET_COUNT - 2, Math.round(norm * (BUCKET_COUNT - 1))));
      const amount = 0.55 + Math.min(flakeSize, 10) * 0.1;

      for (let offset = -2; offset <= 2; offset += 1) {
        const k = idx + offset;
        if (k <= 0 || k >= BUCKET_COUNT - 1) continue;
        const falloff = offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.62 : 0.28;
        const cap = rec.maxHeight * EDGE_ENVELOPE[k];
        const nextVal = rec.buckets[k] + amount * falloff;
        rec.buckets[k] = nextVal < cap ? nextVal : cap;
      }
      smoothBuckets(rec);
      paintCapCanvas(rec);
    };

    const puffSnowOffLedges = () => {
      let spawned = 0;
      for (const rec of activeRecords) {
        if (!rec.visible) continue;
        for (let i = 1; i < BUCKET_COUNT - 1; i += 1) {
          rec.buckets[i] *= 0.68;
        }
        paintCapCanvas(rec);
        for (let s = 0; s < 3 && spawned < 24; s += 1) {
          const f = flakes[spawned % flakes.length];
          f.x = rec.left + Math.random() * rec.width;
          f.y = rec.top - 4 - Math.random() * 6;
          f.prevY = f.y;
          f.vxBoost = 75 + Math.random() * 115;
          f.vyBoost = -(38 + Math.random() * 58);
          spawned += 1;
        }
      }
    };

    /* Keep falling snow particles anchored naturally in world space when scrolling up or down */
    const applyScrollParallax = () => {
      const currentY = window.scrollY;
      const deltaY = currentY - lastScrollY;
      if (deltaY === 0) return;
      lastScrollY = currentY;

      const wrapSpan = height + 40;
      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        const shift = deltaY * (0.42 + f.depth * 0.58);
        f.y -= shift;
        // Seamless vertical wrap so viewport stays evenly filled at every scroll depth
        while (f.y < -20) f.y += wrapSpan;
        while (f.y > height + 20) f.y -= wrapSpan;
        f.prevY = f.y;
      }
    };

    const renderFrame = (dt: number, elapsed: number, animate: boolean) => {
      syncCount();
      applyScrollParallax();
      if (rectsDirty) {
        refreshHitRects();
      }

      if (gustPuffPendingRef.current && animate) {
        gustPuffPendingRef.current = false;
        puffSnowOffLedges();
      }

      ctx.clearRect(0, 0, width, height);

      const { density: curDensity, wind: curWind, warmth: curWarmth } = configRef.current;
      const densitySpeed = curDensity === 'still' ? 0 : curDensity === 'flurry' ? 1.55 : 1;
      const baseWind = curWind === 'breeze' ? 34 : 7;

      if (animate && gustRef.current > 0.005) {
        gustRef.current = Math.max(0, gustRef.current - dt * 0.5);
      }

      pointerRef.current.vx *= 0.88;
      pointerRef.current.vy *= 0.88;

      const gustForce = gustRef.current * 175;
      const pointerBreeze = pointerRef.current.normX * 20;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const pvx = pointerRef.current.vx;
      const pvy = pointerRef.current.vy;
      const recCount = activeRecords.length;

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];

        if (animate && densitySpeed > 0) {
          f.prevY = f.y;

          const fieldWave =
            Math.sin(f.y * 0.0045 - elapsed * 0.72) *
            Math.cos(f.x * 0.0022 + elapsed * 0.38) *
            22;

          const flutter =
            (Math.sin(elapsed * f.flutterFreq1 + f.phase1) +
              0.42 * Math.sin(elapsed * f.flutterFreq2 + f.phase2)) *
            f.flutterAmp;

          const dx = f.x - px;
          const dy = f.y - py;
          const distSq = dx * dx + dy * dy;
          if (distSq > 4 && distSq < 13225) {
            const dist = Math.sqrt(distSq);
            const influence = (1 - dist / 115) * f.depth;
            f.vxBoost += (pvx * 0.24 + (dx / dist) * 14) * influence * dt * 8;
            f.vyBoost += (pvy * 0.16 + (dy / dist) * 8) * influence * dt * 8;
          }

          f.x +=
            ((baseWind + pointerBreeze + fieldWave + gustForce) * f.depth + flutter + f.vxBoost) *
            dt;
          f.y +=
            (f.speedY * densitySpeed +
              Math.cos(elapsed * f.flutterFreq1 + f.phase1) * 5 * f.depth +
              gustForce * 0.11 * f.depth +
              f.vyBoost) *
            dt;

          f.vxBoost *= 0.93;
          f.vyBoost *= 0.92;

          let landed = false;
          if (f.vyBoost >= -6 && f.y > 64) {
            for (let l = 0; l < recCount; l += 1) {
              const rec = activeRecords[l];
              if (
                rec.visible &&
                f.prevY <= rec.top + 2 &&
                f.y >= rec.top - 1 &&
                f.x >= rec.left &&
                f.x <= rec.right
              ) {
                if (Math.random() < 0.56) {
                  depositSnow(rec, f.x, f.size);
                  flakes[i] = createFlake(width, height, false);
                  landed = true;
                  break;
                }
              }
            }
          }
          if (landed) continue;

          if (f.y > height + f.size + 10) {
            flakes[i] = createFlake(width, height, false);
            continue;
          }
          if (f.x > width + f.size + 18) f.x = -f.size - 12;
          if (f.x < -f.size - 18) f.x = width + f.size + 12;
        }

        const pal: FlakePalette =
          curWarmth === 'frost' && (f.palette === 'crimson' || f.palette === 'gold')
            ? 'bright'
            : f.palette;

        const sprite = sprites[f.tier][pal];
        const half = f.size * 0.5;
        ctx.globalAlpha = f.opacity;
        ctx.drawImage(sprite, f.x - half, f.y - half, f.size, f.size);
      }
      ctx.globalAlpha = 1;
    };

    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;

    const shouldRunLoop = () =>
      !hidden && !reducedMotion && (configRef.current.density !== 'still' || gustRef.current > 0.01);

    const tick = (now: number) => {
      if (!shouldRunLoop()) {
        rafId = 0;
        renderFrame(0, now / 1000, false);
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderFrame(dt, now / 1000, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startOrStatic = () => {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      rectsDirty = true;
      if (shouldRunLoop()) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      } else {
        renderFrame(0, performance.now() / 1000, false);
      }
    };

    wakeLoopRef.current = startOrStatic;
    syncLedgesRef.current = () => {
      syncLedges();
      refreshHitRects();
    };

    const onScroll = () => {
      rectsDirty = true;
      if (!shouldRunLoop()) {
        renderFrame(0, performance.now() / 1000, false);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = pointerRef.current;
      const vx = prev.x > -500 ? Math.max(-180, Math.min(180, (e.clientX - prev.x) * 3.2)) : 0;
      const vy = prev.y > -500 ? Math.max(-180, Math.min(180, (e.clientY - prev.y) * 3.2)) : 0;
      pointerRef.current = {
        x: e.clientX,
        y: e.clientY,
        vx,
        vy,
        normX: (e.clientX / Math.max(width, 1) - 0.5) * 2,
      };
    };

    const onVisibilityChange = () => {
      hidden = document.hidden;
      startOrStatic();
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startOrStatic();
    };

    const themeObserver = new MutationObserver(() => {
      rebuildThemePalette();
      if (!shouldRunLoop()) renderFrame(0, performance.now() / 1000, false);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    mediaQuery.addEventListener('change', onMotionChange);

    startOrStatic();

    return () => {
      wakeLoopRef.current = null;
      syncLedgesRef.current = null;
      window.cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      for (const rec of recordsByEl.values()) {
        rec.capCanvas.remove();
      }
      recordsByEl.clear();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="snow-canvas" aria-hidden="true" />;
});
