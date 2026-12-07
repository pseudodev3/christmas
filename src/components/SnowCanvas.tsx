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

interface Flake {
  x: number;
  y: number;
  prevY: number;
  radius: number;
  depth: number;
  speedY: number;
  driftAmp: number;
  driftPhase: number;
  driftFreq: number;
  opacity: number;
  palette: 'frost' | 'crimson' | 'gold' | 'bright';
  crystalline: boolean;
  rotation: number;
  spin: number;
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
  still: 38,
  gentle: 96,
  flurry: 190,
};

function createFlake(width: number, height: number, randomY: boolean): Flake {
  const depth = 0.28 + Math.random() * 0.72;
  const radius = depth < 0.5 ? 1.1 + Math.random() * 1.4 : 1.9 + Math.random() * 2.6;
  const roll = Math.random();
  const palette: Flake['palette'] =
    roll < 0.54 ? 'frost' : roll < 0.78 ? 'bright' : roll < 0.9 ? 'gold' : 'crimson';
  const y = randomY ? Math.random() * height : -14 - Math.random() * 44;

  return {
    x: Math.random() * width,
    y,
    prevY: y,
    radius,
    depth,
    speedY: (18 + Math.random() * 28) * depth,
    driftAmp: (9 + Math.random() * 18) * depth,
    driftPhase: Math.random() * Math.PI * 2,
    driftFreq: 0.4 + Math.random() * 0.65,
    opacity: 0.3 + depth * 0.62,
    palette,
    crystalline: depth > 0.74 && Math.random() < 0.4,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.55,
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

  // Natural initial soft dusting so snow pillows are immediately visible and grow organically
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

export function SnowCanvas({ density, wind, warmth, gustTrigger }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gustRef = useRef(0);
  const gustPuffPendingRef = useRef(false);
  const pointerXRef = useRef(0);
  const configRef = useRef({ density, wind, warmth });

  useEffect(() => {
    configRef.current = { density, wind, warmth };
  }, [density, wind, warmth]);

  useEffect(() => {
    if (gustTrigger > 0) {
      gustRef.current = 1.15;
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

    const styles = getComputedStyle(document.documentElement);
    const colors = {
      frost: styles.getPropertyValue('--color-snow-frost').trim(),
      crimson: styles.getPropertyValue('--color-snow-crimson').trim(),
      bright: styles.getPropertyValue('--color-snow-bright').trim(),
      gold: styles.getPropertyValue('--color-snow-gold').trim(),
      settled: styles.getPropertyValue('--color-snow-settled').trim(),
      settledOutline: styles.getPropertyValue('--color-snow-settled-outline').trim(),
      settledShadow: styles.getPropertyValue('--color-snow-settled-shadow').trim(),
      settledGlint: styles.getPropertyValue('--color-snow-settled-glint').trim(),
    };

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
        // Skip hidden, tiny, or off-viewport elements (and keep clear of top Christmas lights)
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

    const depositSnow = (ledge: VisibleLedge, impactX: number, radius: number) => {
      const norm = (impactX - ledge.left) / ledge.width;
      const idx = Math.max(1, Math.min(BUCKET_COUNT - 2, Math.round(norm * (BUCKET_COUNT - 1))));
      const amount = 0.55 + radius * 0.26;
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
        // Release loose snowflakes flying off the snowy top edge
        for (let s = 0; s < 3 && spawned < 24; s += 1) {
          const targetIdx = spawned % flakes.length;
          const f = flakes[targetIdx];
          f.x = ledge.left + Math.random() * ledge.width;
          f.y = ledge.top - 4 - Math.random() * 6;
          f.prevY = f.y;
          f.vxBoost = 70 + Math.random() * 110;
          f.vyBoost = -(35 + Math.random() * 55);
          spawned += 1;
        }
      }
    };

    const drawSettledSnow = () => {
      for (const ledge of cachedLedges) {
        const { buckets, lipPhase } = ledge.state;
        const stepX = ledge.width / (BUCKET_COUNT - 1);
        const baseY = ledge.top + 1.5;

        // Check if any snow exists on this ledge
        let peak = 0;
        for (let i = 1; i < BUCKET_COUNT - 1; i += 1) {
          if (buckets[i] > peak) peak = buckets[i];
        }
        if (peak < 0.6) continue;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ledge.left, baseY);

        // Smooth quadratic upper snow drift curve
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

        // Gentle scalloped lower snow lip gripping the top edge of the element
        for (let i = BUCKET_COUNT - 1; i >= 0; i -= 1) {
          const x = ledge.left + i * stepX;
          const env = edgeEnvelope(i, BUCKET_COUNT);
          const droop = (1.2 + Math.sin(i * 0.75 + lipPhase) * 0.9) * env;
          ctx.lineTo(x, baseY + droop);
        }
        ctx.closePath();

        // Soft shadow + luminous frosted snow fill
        ctx.shadowColor = colors.settledShadow;
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = colors.settled;
        ctx.fill();

        // Crisp subtle icy rim so snow pillows pop on snow-white surfaces too
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.strokeStyle = colors.settledOutline;
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Sunlit highlight glint along top ridge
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

    const drawCrystal = (flake: Flake) => {
      ctx.save();
      ctx.translate(flake.x, flake.y);
      ctx.rotate(flake.rotation);
      ctx.lineWidth = 0.95;
      const arm = flake.radius * 2.1;
      ctx.beginPath();
      for (let i = 0; i < 3; i += 1) {
        const angle = (i * Math.PI) / 3;
        const dx = Math.cos(angle) * arm;
        const dy = Math.sin(angle) * arm;
        ctx.moveTo(-dx, -dy);
        ctx.lineTo(dx, dy);
      }
      ctx.stroke();
      ctx.restore();
    };

    let frameCounter = 0;

    const renderFrame = (dt: number, elapsed: number, animate: boolean) => {
      syncCount();
      frameCounter += 1;
      // Keep ledge positions crisp against layout/DOM transitions without per-frame overhead
      if (frameCounter % 6 === 0) {
        refreshLedges();
      }

      if (gustPuffPendingRef.current && animate) {
        gustPuffPendingRef.current = false;
        puffSnowOffLedges();
      }

      ctx.clearRect(0, 0, width, height);

      // Draw settled snow pillows resting on elements first
      drawSettledSnow();

      const { density: curDensity, wind: curWind, warmth: curWarmth } = configRef.current;
      const densitySpeed = curDensity === 'still' ? 0 : curDensity === 'flurry' ? 1.65 : 1;
      const baseWind = curWind === 'breeze' ? 32 : 8;

      if (animate && gustRef.current > 0.005) {
        gustRef.current = Math.max(0, gustRef.current - dt * 0.52);
      }

      const gustForce = gustRef.current * 165;
      const pointerWind = pointerXRef.current * 22;

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];

        if (animate && densitySpeed > 0) {
          f.prevY = f.y;
          const sway = Math.sin(elapsed * f.driftFreq + f.driftPhase) * f.driftAmp * dt;
          f.x += ((baseWind + pointerWind + gustForce) * f.depth + f.vxBoost) * dt + sway;
          f.y += (f.speedY * densitySpeed + gustForce * 0.12 * f.depth + f.vyBoost) * dt;
          f.rotation += f.spin * dt;
          f.vxBoost *= 0.94;
          f.vyBoost *= 0.93;

          // Check physical landing against visible snow ledges
          let landed = false;
          if (f.vyBoost >= -6 && f.y > 64) {
            for (let l = 0; l < cachedLedges.length; l += 1) {
              const ledge = cachedLedges[l];
              if (
                f.prevY <= ledge.top + 2 &&
                f.y >= ledge.top - 1 &&
                f.x >= ledge.left &&
                f.x <= ledge.right
              ) {
                if (Math.random() < 0.62) {
                  depositSnow(ledge, f.x, f.radius);
                  flakes[i] = createFlake(width, height, false);
                  landed = true;
                  break;
                }
              }
            }
          }
          if (landed) continue;

          if (f.y > height + 18) {
            flakes[i] = createFlake(width, height, false);
            continue;
          }
          if (f.x > width + 22) f.x = -18;
          if (f.x < -22) f.x = width + 18;
        }

        const colorKey =
          curWarmth === 'frost' && (f.palette === 'crimson' || f.palette === 'gold')
            ? 'frost'
            : f.palette;

        ctx.globalAlpha = f.opacity;
        ctx.fillStyle = colors[colorKey];
        ctx.strokeStyle = colors[colorKey];

        if (f.crystalline) {
          drawCrystal(f);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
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
      pointerXRef.current = (e.clientX / Math.max(width, 1) - 0.5) * 2;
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
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="snow-canvas" aria-hidden="true" />;
}
