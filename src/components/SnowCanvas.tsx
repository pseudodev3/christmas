import { useEffect, useRef } from 'react';
import './SnowCanvas.css';

export type SnowDensity = 'still' | 'gentle' | 'flurry';
export type SnowWind = 'calm' | 'breeze';
export type SnowWarmth = 'frost' | 'candlelit';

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
  depth: number; // 0.25 (far) to 1.0 (near)
  speedY: number;
  driftAmp: number;
  driftPhase: number;
  driftFreq: number;
  opacity: number;
  warm: boolean;
  crystalline: boolean;
  rotation: number;
  spin: number;
}

const COUNTS: Record<SnowDensity, number> = {
  still: 32,
  gentle: 78,
  flurry: 150,
};

function createFlake(width: number, height: number, randomY: boolean): Flake {
  const depth = 0.25 + Math.random() * 0.75;
  const radius = depth < 0.5 ? 0.8 + Math.random() * 1.1 : 1.4 + Math.random() * 2.1;
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -12 - Math.random() * 40,
    radius,
    depth,
    speedY: (12 + Math.random() * 22) * depth,
    driftAmp: (8 + Math.random() * 18) * depth,
    driftPhase: Math.random() * Math.PI * 2,
    driftFreq: 0.35 + Math.random() * 0.55,
    opacity: 0.2 + depth * 0.55,
    warm: Math.random() < 0.24,
    crystalline: depth > 0.84 && Math.random() < 0.28,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.45,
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
      gustRef.current = 1.0;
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
    const frostColor = styles.getPropertyValue('--color-snow-frost').trim();
    const warmColor = styles.getPropertyValue('--color-snow-warm').trim();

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

    const drawCrystalline = (flake: Flake) => {
      ctx.save();
      ctx.translate(flake.x, flake.y);
      ctx.rotate(flake.rotation);
      ctx.lineWidth = 0.75;
      const arm = flake.radius * 1.9;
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
      const densitySpeed = curDensity === 'still' ? 0 : curDensity === 'flurry' ? 1.55 : 1;
      const baseWind = curWind === 'breeze' ? 28 : 7;

      if (animate && gustRef.current > 0.005) {
        gustRef.current = Math.max(0, gustRef.current - dt * 0.55);
      }

      const gustForce = gustRef.current * 140;
      const pointerWind = pointerXRef.current * 18;

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];

        if (animate && densitySpeed > 0) {
          const sway = Math.sin(elapsed * f.driftFreq + f.driftPhase) * f.driftAmp * dt;
          f.x += ((baseWind + pointerWind + gustForce) * f.depth) * dt + sway;
          f.y += (f.speedY * densitySpeed + gustForce * 0.16 * f.depth) * dt;
          f.rotation += f.spin * dt;

          if (f.y > height + 16) {
            flakes[i] = createFlake(width, height, false);
            continue;
          }
          if (f.x > width + 20) f.x = -16;
          if (f.x < -20) f.x = width + 16;
        }

        const useWarm = curWarmth === 'candlelit' && f.warm;
        ctx.globalAlpha = f.opacity;
        ctx.fillStyle = useWarm ? warmColor : frostColor;
        ctx.strokeStyle = useWarm ? warmColor : frostColor;

        if (f.crystalline) {
          drawCrystalline(f);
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
