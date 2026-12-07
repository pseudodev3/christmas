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
}

const COUNTS: Record<SnowDensity, number> = {
  still: 36,
  gentle: 92,
  flurry: 185,
};

function createFlake(width: number, height: number, randomY: boolean): Flake {
  const depth = 0.25 + Math.random() * 0.75;
  const radius = depth < 0.5 ? 1.1 + Math.random() * 1.4 : 1.9 + Math.random() * 2.8;
  const roll = Math.random();
  const palette: Flake['palette'] =
    roll < 0.54 ? 'frost' : roll < 0.76 ? 'bright' : roll < 0.89 ? 'gold' : 'crimson';

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -14 - Math.random() * 44,
    radius,
    depth,
    speedY: (16 + Math.random() * 28) * depth,
    driftAmp: (10 + Math.random() * 20) * depth,
    driftPhase: Math.random() * Math.PI * 2,
    driftFreq: 0.4 + Math.random() * 0.65,
    opacity: 0.28 + depth * 0.62,
    palette,
    crystalline: depth > 0.72 && Math.random() < 0.42,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.55,
  };
}

export function SnowCanvas({ density, wind, warmth, gustTrigger }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gustRef = useRef(0);
  const pointerXRef = useRef(0);
  const configRef = useRef({ density, wind, warmth });

  useEffect(() => {
    configRef.current = { density, wind, warmth };
  }, [density, wind, warmth]);

  useEffect(() => {
    if (gustTrigger > 0) {
      gustRef.current = 1.15;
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
    };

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

    resize();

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

    const renderFrame = (dt: number, elapsed: number, animate: boolean) => {
      syncCount();
      ctx.clearRect(0, 0, width, height);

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
          const sway = Math.sin(elapsed * f.driftFreq + f.driftPhase) * f.driftAmp * dt;
          f.x += (baseWind + pointerWind + gustForce) * f.depth * dt + sway;
          f.y += (f.speedY * densitySpeed + gustForce * 0.14 * f.depth) * dt;
          f.rotation += f.spin * dt;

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
      if (reducedMotion) {
        renderFrame(0, 0, false);
      } else if (!hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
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
      if (reducedMotion) renderFrame(0, 0, false);
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    mediaQuery.addEventListener('change', onMotionChange);

    startOrStatic();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="snow-canvas" aria-hidden="true" />;
}
