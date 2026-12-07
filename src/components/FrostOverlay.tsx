import { memo, useEffect, useRef } from 'react';
import type { SnowDensity } from './SnowCanvas';
import './FrostOverlay.css';

interface FrostOverlayProps {
  density: SnowDensity;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FrostOverlay = memo(function FrostOverlay({ density }: FrostOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const densityRef = useRef<SnowDensity>(density);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    densityRef.current = density;
    redrawRef.current?.();
  }, [density]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const frostBuffer = document.createElement('canvas');
    const frostCtx = frostBuffer.getContext('2d');
    const meltMask = document.createElement('canvas');
    const meltCtx = meltMask.getContext('2d');

    let meltEnergy = 0;
    let pointerPos = { x: -999, y: -999, active: false };

    let palette = {
      base: '',
      facet: '',
      shadow: '',
      glint: '',
    };

    const readTokens = () => {
      const s = getComputedStyle(document.documentElement);
      palette = {
        base: s.getPropertyValue('--color-frost-ice-base').trim(),
        facet: s.getPropertyValue('--color-frost-ice-facet').trim(),
        shadow: s.getPropertyValue('--color-frost-ice-shadow').trim(),
        glint: s.getPropertyValue('--color-frost-glint').trim(),
      };
    };

    const bakeFrostTexture = () => {
      if (!frostCtx) return;
      frostBuffer.width = Math.max(1, Math.floor(width));
      frostBuffer.height = Math.max(1, Math.floor(height));
      frostCtx.clearRect(0, 0, width, height);

      const rand = mulberry32(20261225);
      const cornerReach = Math.min(width, height) * (width < 640 ? 0.34 : 0.27);
      const edgeRim = width < 640 ? 22 : 34;

      const frostStrength = (x: number, y: number): number => {
        const dLeft = x;
        const dRight = width - x;
        const dTop = y;
        const dBottom = height - y;

        const minCornerDist = Math.min(
          Math.hypot(dLeft, dTop),
          Math.hypot(dRight, dTop),
          Math.hypot(dLeft, dBottom),
          Math.hypot(dRight, dBottom)
        );
        const cornerVal = Math.max(0, 1 - minCornerDist / cornerReach);
        const minEdgeDist = Math.min(dLeft, dRight, dTop, dBottom);
        const edgeVal = Math.max(0, 1 - minEdgeDist / edgeRim) * 0.42;

        return Math.min(1, Math.max(cornerVal * cornerVal * 1.15, edgeVal));
      };

      const corners = [
        { x: 0, y: 0 },
        { x: width, y: 0 },
        { x: 0, y: height },
        { x: width, y: height },
      ];

      for (const corner of corners) {
        for (let i = 0; i < 40; i += 1) {
          const angle = rand() * Math.PI * 2;
          const dist = Math.pow(rand(), 1.35) * cornerReach * 0.92;
          const px = corner.x + Math.cos(angle) * dist;
          const py = corner.y + Math.sin(angle) * dist;
          if (px < -40 || px > width + 40 || py < -40 || py > height + 40) continue;

          const falloff = Math.max(0.05, 1 - dist / cornerReach);
          const rad = (14 + rand() * 34) * (0.45 + falloff * 0.75);

          frostCtx.globalAlpha = falloff * (0.1 + rand() * 0.14);
          frostCtx.fillStyle = rand() < 0.65 ? palette.base : palette.shadow;
          frostCtx.beginPath();
          frostCtx.arc(px, py, rad, 0, Math.PI * 2);
          frostCtx.fill();
        }
      }

      const bloomCount = width < 640 ? 105 : 195;
      for (let i = 0; i < bloomCount; i += 1) {
        const corner = corners[i % 4];
        const angle = rand() * Math.PI * 2;
        const dist = Math.pow(rand(), 1.15) * cornerReach * 1.05;
        const cx = corner.x + Math.cos(angle) * dist;
        const cy = corner.y + Math.sin(angle) * dist;
        if (cx < -10 || cx > width + 10 || cy < -10 || cy > height + 10) continue;

        const str = frostStrength(cx, cy);
        if (str < 0.04) continue;

        const petalCount = 5 + Math.floor(rand() * 3);
        const clusterRadius = (5 + rand() * 16) * (0.4 + str * 0.85);
        const rot = rand() * Math.PI * 2;

        frostCtx.save();
        frostCtx.translate(cx, cy);
        frostCtx.rotate(rot);

        for (let p = 0; p < petalCount; p += 1) {
          frostCtx.rotate((Math.PI * 2) / petalCount);
          const len = clusterRadius * (0.65 + rand() * 0.55);
          const w = len * (0.28 + rand() * 0.22);

          frostCtx.globalAlpha = str * (0.18 + rand() * 0.26);
          frostCtx.fillStyle = rand() < 0.62 ? palette.facet : palette.base;
          frostCtx.beginPath();
          frostCtx.moveTo(0, 0);
          frostCtx.lineTo(w, -len * 0.45);
          frostCtx.lineTo(0, -len);
          frostCtx.lineTo(-w, -len * 0.45);
          frostCtx.closePath();
          frostCtx.fill();
        }
        frostCtx.restore();

        // Crisp specular ice glints baked directly into frost texture (0% idle CPU)
        if (str > 0.24 && rand() < 0.36) {
          frostCtx.globalAlpha = str * 0.72;
          frostCtx.fillStyle = palette.glint;
          frostCtx.beginPath();
          frostCtx.arc(cx, cy, 1.2 + rand() * 1.3, 0, Math.PI * 2);
          frostCtx.fill();
        }
      }

      const grainCount = width < 640 ? 420 : 840;
      for (let i = 0; i < grainCount; i += 1) {
        let gx: number;
        let gy: number;
        if (rand() < 0.72) {
          const corner = corners[Math.floor(rand() * 4)];
          const angle = rand() * Math.PI * 2;
          const dist = Math.pow(rand(), 0.95) * cornerReach * 1.08;
          gx = corner.x + Math.cos(angle) * dist;
          gy = corner.y + Math.sin(angle) * dist;
        } else {
          const edge = Math.floor(rand() * 4);
          const depth = Math.pow(rand(), 1.8) * edgeRim;
          if (edge === 0) {
            gx = rand() * width;
            gy = depth;
          } else if (edge === 1) {
            gx = rand() * width;
            gy = height - depth;
          } else if (edge === 2) {
            gx = depth;
            gy = rand() * height;
          } else {
            gx = width - depth;
            gy = rand() * height;
          }
        }

        if (gx < 0 || gx > width || gy < 0 || gy > height) continue;
        const str = frostStrength(gx, gy);
        if (str < 0.03) continue;

        const r = 0.7 + rand() * 2.3;
        frostCtx.globalAlpha = str * (0.24 + rand() * 0.44);
        frostCtx.fillStyle = rand() < 0.55 ? palette.facet : palette.base;
        frostCtx.beginPath();
        frostCtx.arc(gx, gy, r, 0, Math.PI * 2);
        frostCtx.fill();
      }

      frostCtx.globalAlpha = 1;
    };

    const stampWarmMelt = (x: number, y: number) => {
      if (!meltCtx) return;
      const mx = x / 2;
      const my = y / 2;
      const r = 34;

      meltCtx.fillStyle = palette.glint;
      meltCtx.globalAlpha = 0.24;
      meltCtx.beginPath();
      meltCtx.arc(mx, my, r, 0, Math.PI * 2);
      meltCtx.fill();

      meltCtx.globalAlpha = 0.48;
      meltCtx.beginPath();
      meltCtx.arc(mx, my, r * 0.58, 0, Math.PI * 2);
      meltCtx.fill();

      meltCtx.globalAlpha = 1;
      meltEnergy = 1;
    };

    const drawCurrent = (allowMelt: boolean) => {
      ctx.clearRect(0, 0, width, height);
      const levelOpacity =
        densityRef.current === 'still' ? 0.46 : densityRef.current === 'flurry' ? 1.0 : 0.82;

      if (allowMelt && pointerPos.active) {
        stampWarmMelt(pointerPos.x, pointerPos.y);
      }

      ctx.save();
      ctx.globalAlpha = levelOpacity;
      ctx.drawImage(frostBuffer, 0, 0, width, height);

      if (meltEnergy > 0.01 && meltCtx) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.drawImage(meltMask, 0, 0, width, height);
      }
      ctx.restore();

      if (allowMelt && meltEnergy > 0.01 && meltCtx) {
        meltCtx.save();
        meltCtx.globalCompositeOperation = 'destination-out';
        meltCtx.fillStyle = palette.glint;
        meltCtx.globalAlpha = 0.036;
        meltCtx.fillRect(0, 0, meltMask.width, meltMask.height);
        meltCtx.restore();
        meltEnergy = Math.max(0, meltEnergy - 0.014);
        if (meltEnergy <= 0.01) {
          meltEnergy = 0;
          meltCtx.clearRect(0, 0, meltMask.width, meltMask.height);
        }
      }
    };

    let rafId = 0;
    let lastDraw = 0;
    let hidden = document.hidden;

    /* 0% idle CPU: loop ONLY runs while actively thawing or refreezing a warm cursor trail */
    const tick = (now: number) => {
      if (hidden || reducedMotion || (!pointerPos.active && meltEnergy <= 0.01)) {
        rafId = 0;
        drawCurrent(false);
        return;
      }
      if (now - lastDraw >= 33) {
        lastDraw = now;
        drawCurrent(true);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const wakeMeltLoop = () => {
      if (rafId !== 0 || hidden || reducedMotion) return;
      lastDraw = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width));
      canvas.height = Math.max(1, Math.floor(height));

      meltMask.width = Math.max(1, Math.floor(width / 2));
      meltMask.height = Math.max(1, Math.floor(height / 2));
      meltCtx?.clearRect(0, 0, meltMask.width, meltMask.height);
      meltEnergy = 0;

      readTokens();
      bakeFrostTexture();
      drawCurrent(false);
    };

    redrawRef.current = () => {
      drawCurrent(false);
    };

    resize();

    const onPointerMove = (e: PointerEvent) => {
      const margin = Math.min(width, height) * 0.3;
      const nearCorner =
        (e.clientX < margin || e.clientX > width - margin) &&
        (e.clientY < margin || e.clientY > height - margin);
      pointerPos = { x: e.clientX, y: e.clientY, active: nearCorner };
      if (nearCorner) {
        wakeMeltLoop();
      }
    };

    const onPointerLeave = () => {
      pointerPos.active = false;
    };

    const onVisibility = () => {
      hidden = document.hidden;
      if (hidden) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (meltEnergy > 0.01 || pointerPos.active) {
        wakeMeltLoop();
      }
    };

    const onMotion = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        meltEnergy = 0;
        drawCurrent(false);
      }
    };

    const themeObserver = new MutationObserver(() => {
      readTokens();
      bakeFrostTexture();
      drawCurrent(false);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    mediaQuery.addEventListener('change', onMotion);

    return () => {
      redrawRef.current = null;
      window.cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      mediaQuery.removeEventListener('change', onMotion);
    };
  }, []);

  return (
    <div className={`frost-overlay frost-level-${density}`} aria-hidden="true">
      <span className="frost-glass-patch frost-glass-tl" />
      <span className="frost-glass-patch frost-glass-tr" />
      <span className="frost-glass-patch frost-glass-bl" />
      <span className="frost-glass-patch frost-glass-br" />
      <div className="frost-viewport-rime" />
      <canvas ref={canvasRef} className="frost-canvas" />
    </div>
  );
});
