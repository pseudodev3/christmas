import { useEffect, useRef } from 'react';
import './SnowCanvas.css';

export type SnowDensity = 'still' | 'gentle' | 'flurry';
export type SnowWind = 'calm' | 'breeze';
export type SnowWarmth = 'frost' | 'crimson-gold';

interface SnowCanvasProps {
  density: SnowDensity;
  wind: SnowWind;
  warmth: SnowWarmth;
  gustTrigger: number;
}

type FlakeKind = 'dust' | 'fluff' | 'dendriteA' | 'dendriteB' | 'bokeh';
type FlakePalette = 'frost' | 'bright' | 'gold' | 'crimson';

interface Flake {
  x: number;
  y: number;
  prevY: number;
  size: number;
  depth: number;
  kind: FlakeKind;
  palette: FlakePalette;
  speedY: number;
  flutterAmp: number;
  flutterFreq1: number;
  flutterFreq2: number;
  phase1: number;
  phase2: number;
  opacity: number;
  rotation: number;
  spin: number;
  tumblePhase: number;
  tumbleSpeed: number;
  vxBoost: number;
  vyBoost: number;
}

interface LedgeState {
  buckets: Float32Array;
  maxHeight: number;
  lipPhase: number;
}

interface VisibleLedge {
  el: Element;
  state: LedgeState;
  left: number;
  right: number;
  top: number;
  width: number;
}

const BUCKET_COUNT = 28;

const COUNTS: Record<SnowDensity, number> = {
  still: 42,
  gentle: 112,
  flurry: 215,
};

function createFlake(width: number, height: number, randomY: boolean): Flake {
  const layerRoll = Math.random();
  let depth: number;
  let kind: FlakeKind;
  let size: number;
  let opacity: number;

  if (layerRoll < 0.34) {
    // Far diamond dust
    depth = 0.22 + Math.random() * 0.22;
    kind = 'dust';
    size = 3 + Math.random() * 3.2;
    opacity = 0.34 + Math.random() * 0.28;
  } else if (layerRoll < 0.66) {
    // Mid feathery snow fluff
    depth = 0.45 + Math.random() * 0.28;
    kind = 'fluff';
    size = 6.5 + Math.random() * 5.5;
    opacity = 0.56 + Math.random() * 0.32;
  } else if (layerRoll < 0.92) {
    // Near intricate 6-branch dendritic crystal snowflakes
    depth = 0.72 + Math.random() * 0.24;
    kind = Math.random() < 0.5 ? 'dendriteA' : 'dendriteB';
    size = 12 + Math.random() * 10;
    opacity = 0.68 + Math.random() * 0.28;
  } else {
    // Ultra-near soft bokeh out-of-focus camera snowflakes
    depth = 0.96 + Math.random() * 0.24;
    kind = 'bokeh';
    size = 20 + Math.random() * 16;
    opacity = 0.2 + Math.random() * 0.16;
  }

  const palRoll = Math.random();
  const palette: FlakePalette =
    palRoll < 0.52 ? 'frost' : palRoll < 0.8 ? 'bright' : palRoll < 0.92 ? 'gold' : 'crimson';

  const y = randomY ? Math.random() * height : -size - Math.random() * 48;

  return {
    x: Math.random() * width,
    y,
    prevY: y,
    size,
    depth,
    kind,
    palette,
    speedY: (16 + Math.random() * 24) * (0.45 + depth * 0.95),
    flutterAmp: (12 + Math.random() * 24) * (0.5 + depth * 0.65),
    flutterFreq1: 0.45 + Math.random() * 0.55,
    flutterFreq2: 1.05 + Math.random() * 0.85,
    phase1: Math.random() * Math.PI * 2,
    phase2: Math.random() * Math.PI * 2,
    opacity,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.85,
    tumblePhase: Math.random() * Math.PI * 2,
    tumbleSpeed: 0.6 + Math.random() * 1.1,
    vxBoost: 0,
    vyBoost: 0,
  };
}

function edgeEnvelope(index: number, count: number): number {
  const t = index / (count - 1);
  return Math.pow(Math.sin(t * Math.PI), 0.65);
}

function createLedgeState(el: Element): LedgeState {
  const attrMax = Number(el.getAttribute('data-snow-max'));
  const maxHeight = Number.isFinite(attrMax) && attrMax > 0 ? attrMax : 10;
  const buckets = new Float32Array(BUCKET_COUNT);
  const seed = Math.random() * Math.PI * 2;

  for (let i = 0; i < BUCKET_COUNT; i += 1) {
    const env = edgeEnvelope(i, BUCKET_COUNT);
    const undulation = 0.78 + 0.22 * Math.sin(i * 0.45 + seed);
    buckets[i] = maxHeight * 0.42 * env * undulation;
  }

  return {
    buckets,
    maxHeight,
    lipPhase: seed,
  };
}

/* Pre-render crisp snowflake sprites onto tiny offscreen canvases for locked 60fps */
function buildFlakeSprite(
  kind: FlakeKind,
  primaryColor: string,
  outlineColor: string,
  coreColor: string
): HTMLCanvasElement {
  const dim = 64;
  const half = dim / 2;
  const off = document.createElement('canvas');
  off.width = dim;
  off.height = dim;
  const c = off.getContext('2d');
  if (!c) return off;

  c.translate(half, half);

  if (kind === 'dust') {
    c.fillStyle = primaryColor;
    c.beginPath();
    c.arc(0, 0, 12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = coreColor;
    c.beginPath();
    c.arc(0, 0, 5.5, 0, Math.PI * 2);
    c.fill();
    return off;
  }

  if (kind === 'fluff') {
    // Soft outer feathery aura + dimensional frosted body + bright core
    c.globalAlpha = 0.32;
    c.fillStyle = outlineColor;
    c.beginPath();
    c.arc(0, 0, 22, 0, Math.PI * 2);
    c.fill();

    c.globalAlpha = 0.92;
    c.fillStyle = primaryColor;
    c.beginPath();
    c.arc(0, 0, 15, 0, Math.PI * 2);
    c.fill();

    c.globalAlpha = 1;
    c.fillStyle = coreColor;
    c.beginPath();
    c.arc(-2.5, -2.5, 7, 0, Math.PI * 2);
    c.fill();
    return off;
  }

  if (kind === 'bokeh') {
    // Concentric translucent bokeh rings simulating shallow lens depth of field
    c.fillStyle = primaryColor;
    c.globalAlpha = 0.24;
    c.beginPath();
    c.arc(0, 0, 28, 0, Math.PI * 2);
    c.fill();

    c.globalAlpha = 0.36;
    c.beginPath();
    c.arc(0, 0, 20, 0, Math.PI * 2);
    c.fill();

    c.globalAlpha = 0.55;
    c.fillStyle = coreColor;
    c.beginPath();
    c.arc(0, 0, 11, 0, Math.PI * 2);
    c.fill();
    return off;
  }

  // Intricate 6-branch dendritic snow crystal (Variant A & Variant B)
  const armLen = 25;
  c.strokeStyle = primaryColor;
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Soft shadow halo behind crystal for visibility on snow-white ground
  c.save();
  c.shadowColor = outlineColor;
  c.shadowBlur = 4;

  for (let i = 0; i < 6; i += 1) {
    c.save();
    c.rotate((i * Math.PI) / 3);

    // Main crystal spine
    c.lineWidth = kind === 'dendriteA' ? 2.4 : 2.0;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -armLen);
    c.stroke();

    // Primary side dendrites
    c.lineWidth = 1.75;
    const b1 = kind === 'dendriteA' ? 11 : 9;
    const b2 = kind === 'dendriteA' ? 18 : 16;
    const len1 = kind === 'dendriteA' ? 7.5 : 8.5;
    const len2 = kind === 'dendriteA' ? 5.2 : 6;

    c.beginPath();
    c.moveTo(0, -b1);
    c.lineTo(-len1, -b1 - len1 * 0.72);
    c.moveTo(0, -b1);
    c.lineTo(len1, -b1 - len1 * 0.72);

    c.moveTo(0, -b2);
    c.lineTo(-len2, -b2 - len2 * 0.72);
    c.moveTo(0, -b2);
    c.lineTo(len2, -b2 - len2 * 0.72);
    c.stroke();

    if (kind === 'dendriteB') {
      // Delicate diamond tip plate
      c.fillStyle = coreColor;
      c.beginPath();
      c.arc(0, -armLen, 2.2, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
  }

  // Hexagonal crystal nucleus
  c.fillStyle = coreColor;
  c.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    const hx = Math.cos(a) * 4.5;
    const hy = Math.sin(a) * 4.5;
    if (i === 0) c.moveTo(hx, hy);
    else c.lineTo(hx, hy);
  }
  c.closePath();
  c.fill();
  c.restore();

  return off;
}

export function SnowCanvas({ density, wind, warmth, gustTrigger }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gustRef = useRef(0);
  const gustPuffPendingRef = useRef(false);
  const pointerRef = useRef({ x: -999, y: -999, vx: 0, vy: 0, normX: 0 });
  const configRef = useRef({ density, wind, warmth });

  useEffect(() => {
    configRef.current = { density, wind, warmth };
  }, [density, wind, warmth]);

  useEffect(() => {
    if (gustTrigger > 0) {
      gustRef.current = 1.2;
      gustPuffPendingRef.current = true;
    }
  }, [gustTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;

    const kinds: FlakeKind[] = ['dust', 'fluff', 'dendriteA', 'dendriteB', 'bokeh'];
    const palettes: FlakePalette[] = ['frost', 'bright', 'gold', 'crimson'];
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
    let sprites = {} as Record<FlakeKind, Record<FlakePalette, HTMLCanvasElement>>;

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
      sprites = {} as Record<FlakeKind, Record<FlakePalette, HTMLCanvasElement>>;
      for (const k of kinds) {
        sprites[k] = {} as Record<FlakePalette, HTMLCanvasElement>;
        for (const p of palettes) {
          sprites[k][p] = buildFlakeSprite(k, colors[p], colors.settledOutline, colors.settledGlint);
        }
      }
    };

    rebuildThemePalette();

    const themeObserver = new MutationObserver(() => {
      rebuildThemePalette();
      if (reducedMotion) renderFrame(0, 0, false);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const ledgeStates = new WeakMap<Element, LedgeState>();
    let cachedLedges: VisibleLedge[] = [];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const refreshLedges = () => {
      const nodes = document.querySelectorAll('[data-snow-ledge]');
      const next: VisibleLedge[] = [];
      nodes.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (
          rect.width < 44 ||
          rect.height < 20 ||
          rect.top < 64 ||
          rect.top > height + 16 ||
          rect.right < 0 ||
          rect.left > width
        ) {
          return;
        }
        let state = ledgeStates.get(el);
        if (!state) {
          state = createLedgeState(el);
          ledgeStates.set(el, state);
        }
        const inset = Math.min(12, Math.max(4, rect.width * 0.04));
        next.push({
          el,
          state,
          left: rect.left + inset,
          right: rect.right - inset,
          top: rect.top,
          width: Math.max(20, rect.width - inset * 2),
        });
      });
      cachedLedges = next;
    };

    resize();
    refreshLedges();

    let flakes: Flake[] = Array.from({ length: COUNTS[configRef.current.density] }, () =>
      createFlake(width, height, true)
    );

    const syncCount = () => {
      const target = COUNTS[configRef.current.density];
      if (flakes.length < target) {
        while (flakes.length < target) {
          flakes.push(createFlake(width, height, true));
        }
      } else if (flakes.length > target) {
        flakes = flakes.slice(0, target);
      }
    };

    const smoothBuckets = (state: LedgeState) => {
      const b = state.buckets;
      for (let i = 1; i < BUCKET_COUNT - 1; i += 1) {
        const avg = (b[i - 1] + b[i] * 2 + b[i + 1]) * 0.25;
        const cap = state.maxHeight * edgeEnvelope(i, BUCKET_COUNT);
        b[i] = Math.min(cap, avg);
      }
      b[0] = 0;
      b[BUCKET_COUNT - 1] = 0;
    };

    const depositSnow = (ledge: VisibleLedge, impactX: number, flakeSize: number) => {
      const norm = (impactX - ledge.left) / ledge.width;
      const idx = Math.max(1, Math.min(BUCKET_COUNT - 2, Math.round(norm * (BUCKET_COUNT - 1))));
      const amount = 0.55 + Math.min(flakeSize, 16) * 0.08;
      const { buckets, maxHeight } = ledge.state;

      for (let offset = -2; offset <= 2; offset += 1) {
        const k = idx + offset;
        if (k <= 0 || k >= BUCKET_COUNT - 1) continue;
        const falloff = offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.62 : 0.28;
        const cap = maxHeight * edgeEnvelope(k, BUCKET_COUNT);
        buckets[k] = Math.min(cap, buckets[k] + amount * falloff);
      }
      smoothBuckets(ledge.state);
    };

    const puffSnowOffLedges = () => {
      let spawned = 0;
      for (const ledge of cachedLedges) {
        const { buckets } = ledge.state;
        for (let i = 1; i < BUCKET_COUNT - 1; i += 1) {
          buckets[i] *= 0.68;
        }
        for (let s = 0; s < 3 && spawned < 28; s += 1) {
          const f = flakes[spawned % flakes.length];
          f.x = ledge.left + Math.random() * ledge.width;
          f.y = ledge.top - 4 - Math.random() * 6;
          f.prevY = f.y;
          f.vxBoost = 75 + Math.random() * 115;
          f.vyBoost = -(38 + Math.random() * 58);
          spawned += 1;
        }
      }
    };

    const drawSettledSnow = () => {
      for (const ledge of cachedLedges) {
        const { buckets, lipPhase } = ledge.state;
        const stepX = ledge.width / (BUCKET_COUNT - 1);
        const baseY = ledge.top + 1.5;

        let peak = 0;
        for (let i = 1; i < BUCKET_COUNT - 1; i += 1) {
          if (buckets[i] > peak) peak = buckets[i];
        }
        if (peak < 0.6) continue;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ledge.left, baseY);

        for (let i = 0; i < BUCKET_COUNT - 1; i += 1) {
          const x0 = ledge.left + i * stepX;
          const y0 = baseY - buckets[i];
          const x1 = ledge.left + (i + 1) * stepX;
          const y1 = baseY - buckets[i + 1];
          const midX = (x0 + x1) * 0.5;
          const midY = (y0 + y1) * 0.5;
          ctx.quadraticCurveTo(x0, y0, midX, midY);
        }
        ctx.lineTo(ledge.right, baseY);

        for (let i = BUCKET_COUNT - 1; i >= 0; i -= 1) {
          const x = ledge.left + i * stepX;
          const env = edgeEnvelope(i, BUCKET_COUNT);
          const droop = (1.2 + Math.sin(i * 0.75 + lipPhase) * 0.9) * env;
          ctx.lineTo(x, baseY + droop);
        }
        ctx.closePath();

        ctx.shadowColor = colors.settledShadow;
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = colors.settled;
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.strokeStyle = colors.settledOutline;
        ctx.lineWidth = 0.9;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 3; i < BUCKET_COUNT - 4; i += 2) {
          if (buckets[i] < 2.2) continue;
          const gx = ledge.left + i * stepX;
          const gy = baseY - buckets[i] + 1.4;
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx + stepX * 0.7, gy);
        }
        ctx.strokeStyle = colors.settledGlint;
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.restore();
      }
    };

    let frameCounter = 0;

    const renderFrame = (dt: number, elapsed: number, animate: boolean) => {
      syncCount();
      frameCounter += 1;
      if (frameCounter % 6 === 0) {
        refreshLedges();
      }

      if (gustPuffPendingRef.current && animate) {
        gustPuffPendingRef.current = false;
        puffSnowOffLedges();
      }

      ctx.clearRect(0, 0, width, height);
      drawSettledSnow();

      const { density: curDensity, wind: curWind, warmth: curWarmth } = configRef.current;
      const densitySpeed = curDensity === 'still' ? 0 : curDensity === 'flurry' ? 1.55 : 1;
      const baseWind = curWind === 'breeze' ? 34 : 7;

      if (animate && gustRef.current > 0.005) {
        gustRef.current = Math.max(0, gustRef.current - dt * 0.5);
      }

      // Gently decay pointer velocity wake
      pointerRef.current.vx *= 0.88;
      pointerRef.current.vy *= 0.88;

      const gustForce = gustRef.current * 175;
      const pointerBreeze = pointerRef.current.normX * 20;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const pvx = pointerRef.current.vx;
      const pvy = pointerRef.current.vy;

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];

        if (animate && densitySpeed > 0) {
          f.prevY = f.y;

          // Spatial wind-field ribbon wave (coherent billowing gusts across viewport)
          const fieldWave =
            Math.sin(f.y * 0.0045 - elapsed * 0.72) *
            Math.cos(f.x * 0.0022 + elapsed * 0.38) *
            22;

          // Dual-harmonic aerodynamic leaf flutter
          const flutter =
            (Math.sin(elapsed * f.flutterFreq1 + f.phase1) +
              0.42 * Math.sin(elapsed * f.flutterFreq2 + f.phase2)) *
            f.flutterAmp;

          // Subtle aerodynamic pointer wake within 115px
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

          f.rotation += (f.spin + gustForce * 0.004) * dt;
          f.tumblePhase += f.tumbleSpeed * dt;
          f.vxBoost *= 0.93;
          f.vyBoost *= 0.92;

          // Physical landing on website snow ledges (skip bokeh foreground puffs)
          let landed = false;
          if (f.kind !== 'bokeh' && f.vyBoost >= -6 && f.y > 64) {
            for (let l = 0; l < cachedLedges.length; l += 1) {
              const ledge = cachedLedges[l];
              if (
                f.prevY <= ledge.top + 2 &&
                f.y >= ledge.top - 1 &&
                f.x >= ledge.left &&
                f.x <= ledge.right
              ) {
                if (Math.random() < 0.58) {
                  depositSnow(ledge, f.x, f.size);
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
            ? 'frost'
            : f.palette;

        const sprite = sprites[f.kind][pal];
        const shimmer =
          animate && (f.kind === 'dendriteA' || f.kind === 'dendriteB')
            ? 0.8 + 0.2 * Math.sin(elapsed * 2.4 + f.phase2)
            : 1;

        ctx.save();
        ctx.globalAlpha = f.opacity * shimmer;
        ctx.translate(f.x, f.y);

        if (f.kind === 'dendriteA' || f.kind === 'dendriteB') {
          ctx.rotate(f.rotation);
          // Subtle 3D tumbling foreshortening as crystal flutters through air
          const tiltScale = 0.68 + 0.32 * Math.abs(Math.cos(f.tumblePhase));
          ctx.scale(1, tiltScale);
        }

        const half = f.size / 2;
        ctx.drawImage(sprite, -half, -half, f.size, f.size);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;

    const tick = (now: number) => {
      if (hidden || reducedMotion) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderFrame(dt, now / 1000, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startOrStatic = () => {
      window.cancelAnimationFrame(rafId);
      refreshLedges();
      if (reducedMotion) {
        renderFrame(0, 0, false);
      } else if (!hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      refreshLedges();
      if (reducedMotion) renderFrame(0, 0, false);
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

    const onResize = () => {
      resize();
      refreshLedges();
      if (reducedMotion) renderFrame(0, 0, false);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    mediaQuery.addEventListener('change', onMotionChange);

    startOrStatic();

    return () => {
      window.cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="snow-canvas" aria-hidden="true" />;
}
