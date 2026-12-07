import { useEffect, useRef } from 'react';
import type { SnowDensity } from './SnowCanvas';
import './FrostOverlay.css';

interface FrostOverlayProps {
  density: SnowDensity;
}

interface GlintSpot {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

/* Deterministic pseudo-random helper so frost pattern feels organic & rich */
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

export function FrostOverlay({ density }: FrostOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const densityRef = useRef<SnowDensity>(density);

  useEffect(() => {
    densityRef.current = density;
  }, [density]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Offscreen pre-baked procedural frost texture + live warm-cursor thaw mask
    const frostBuffer = document.createElement('canvas');
    const frostCtx = frostBuffer.getContext('2d');
    const meltMask = document.createElement('canvas');
    const meltCtx = meltMask.getContext('2d');

    let glints: GlintSpot[] = [];
    let hasActiveMelt = false;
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

    /* Paint realistic multi-scale hoarfrost crystallization:
     * frosted condensation cloud + feathered organic crystalline blooms + micro-faceted ice grain
     */
    const bakeFrostTexture = () => {
      if (!frostCtx) return;
      frostBuffer.width = Math.max(1, Math.floor(width));
      frostBuffer.height = Math.max(1, Math.floor(height));
      frostCtx.clearRect(0, 0, width, height);

      const rand = mulberry32(20261225);
      const nextGlints: GlintSpot[] = [];
      const cornerReach = Math.min(width, height) * (width < 640 ? 0.34 : 0.27);
      const edgeRim = width < 640 ? 22 : 34;

      // Helper: how strongly frosted a point (x, y) is (1 at outer corners, 0 in center)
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

      // 1. Soft milky frost condensation base clouds tucked in the 4 corners & perimeter
      const corners = [
        { x: 0, y: 0 },
        { x: width, y: 0 },
        { x: 0, y: height },
        { x: width, y: height },
      ];

      for (const corner of corners) {
        for (let i = 0; i < 42; i += 1) {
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

      // 2. Organic feathery hoarfrost crystal blooms (clustered micro-facets, NOT stick lines!)
      const bloomCount = width < 640 ? 110 : 210;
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

          // Translucent diamond-shaped ice platelet facet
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

        if (str > 0.22 && rand() < 0.34 && nextGlints.length < 52) {
          nextGlints.push({
            x: cx,
            y: cy,
            r: 1.1 + rand() * 1.6,
            phase: rand() * Math.PI * 2,
            speed: 1.1 + rand() * 1.9,
          });
        }
      }

      // 3. Fine crystalline rime grain scattered along outer perimeter & corners
      const grainCount = width < 640 ? 480 : 950;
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
          // Ultra-fine icy perimeter rim along viewport edges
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

        const r = 0.7 + rand() * 2.4;
        frostCtx.globalAlpha = str * (0.24 + rand() * 0.44);
        frostCtx.fillStyle = rand() < 0.55 ? palette.facet : palette.base;

        // Tiny hexagonal ice grain facet
        frostCtx.beginPath();
        frostCtx.arc(gx, gy, r, 0, Math.PI * 2);
        frostCtx.fill();
      }

      frostCtx.globalAlpha = 1;
      glints = nextGlints;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      meltMask.width = Math.max(1, Math.floor(width / 2));
      meltMask.height = Math.max(1, Math.floor(height / 2));
      meltCtx?.clearRect(0, 0, meltMask.width, meltMask.height);
      hasActiveMelt = false;

      readTokens();
      bakeFrostTexture();
    };

    resize();

    const stampWarmMelt = (x: number, y: number) => {
      if (!meltCtx) return;
      const mx = x / 2;
      const my = y / 2;
      const r = 34;

      // Soft concentric thaw circles (zero CSS gradients — pure soft feathered alpha stamp)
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
      hasActiveMelt = true;
    };

    const renderFrame = (elapsed: number, animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const levelOpacity =
        densityRef.current === 'still' ? 0.46 : densityRef.current === 'flurry' ? 1.0 : 0.82;

      // Stamp warm pointer thaw near frosted regions
      if (animate && pointerPos.active) {
        stampWarmMelt(pointerPos.x, pointerPos.y);
      }

      // Draw pre-baked procedural frost crystallization
      ctx.save();
      ctx.globalAlpha = levelOpacity;
      ctx.drawImage(frostBuffer, 0, 0, width, height);

      // Subtle sparkling ice-crystal glints catching light
      for (const g of glints) {
        const pulse = animate ? 0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * g.speed + g.phase), 3) : 0.55;
        ctx.globalAlpha = levelOpacity * pulse * 0.75;
        ctx.fillStyle = palette.glint;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Erase thawed spots gently where warm cursor brushed the glass
      if (hasActiveMelt && meltCtx) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.drawImage(meltMask, 0, 0, width, height);
      }
      ctx.restore();

      // Gradually re-freeze the melt mask over time so frost organically grows back
      if (animate && hasActiveMelt && meltCtx) {
        meltCtx.save();
        meltCtx.globalCompositeOperation = 'destination-out';
        meltCtx.fillStyle = palette.glint;
        meltCtx.globalAlpha = 0.014;
        meltCtx.fillRect(0, 0, meltMask.width, meltMask.height);
        meltCtx.restore();
      }
    };

    let rafId = 0;
    let hidden = document.hidden;

    const tick = (now: number) => {
      if (hidden || reducedMotion) return;
      renderFrame(now / 1000, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startOrStatic = () => {
      window.cancelAnimationFrame(rafId);
      if (reducedMotion) {
        renderFrame(0, false);
      } else if (!hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const margin = Math.min(width, height) * 0.3;
      const nearCorner =
        (e.clientX < margin || e.clientX > width - margin) &&
        (e.clientY < margin || e.clientY > height - margin);
      pointerPos = { x: e.clientX, y: e.clientY, active: nearCorner };
    };

    const onPointerLeave = () => {
      pointerPos.active = false;
    };

    const onVisibility = () => {
      hidden = document.hidden;
      startOrStatic();
    };

    const onMotion = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startOrStatic();
    };

    const themeObserver = new MutationObserver(() => {
      readTokens();
      bakeFrostTexture();
      if (reducedMotion) renderFrame(0, false);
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

    startOrStatic();

    return () => {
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
      {/* Subtle optical frosted-glass blur tucked cleanly inside the four outer corners */}
      <span className="frost-glass-patch frost-glass-tl" />
      <span className="frost-glass-patch frost-glass-tr" />
      <span className="frost-glass-patch frost-glass-bl" />
      <span className="frost-glass-patch frost-glass-br" />
      <div className="frost-viewport-rime" />
      <canvas ref={canvasRef} className="frost-canvas" />
    </div>
  );
}
