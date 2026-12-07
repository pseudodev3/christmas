import { memo, useEffect, useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';
import './SnowGlobe.css';

interface SnowGlobeProps {
  onShake: () => void;
}

interface GlobeFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  gold: boolean;
}

const TREE_LIGHTS = [
  { x: 162, y: 158, tone: 'gold' },
  { x: 175, y: 163, tone: 'snow' },
  { x: 150, y: 184, tone: 'crimson' },
  { x: 168, y: 189, tone: 'gold' },
  { x: 186, y: 185, tone: 'crimson' },
  { x: 138, y: 212, tone: 'gold' },
  { x: 158, y: 218, tone: 'snow' },
  { x: 178, y: 218, tone: 'crimson' },
  { x: 196, y: 212, tone: 'gold' },
  { x: 126, y: 242, tone: 'crimson' },
  { x: 148, y: 248, tone: 'gold' },
  { x: 170, y: 250, tone: 'snow' },
  { x: 192, y: 247, tone: 'crimson' },
  { x: 210, y: 242, tone: 'gold' },
  { x: 114, y: 274, tone: 'gold' },
  { x: 138, y: 280, tone: 'crimson' },
  { x: 164, y: 282, tone: 'gold' },
  { x: 190, y: 280, tone: 'snow' },
  { x: 216, y: 274, tone: 'crimson' },
] as const;

export const SnowGlobe = memo(function SnowGlobe({ onShake }: SnowGlobeProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const swirlRef = useRef(0.35);
  const tiltRef = useRef({ x: 0, y: 0 });
  const [shaking, setShaking] = useState(false);

  const triggerShake = () => {
    swirlRef.current = 1.65;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 520);
    onShake();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const c = {
      sky: styles.getPropertyValue('--color-globe-sky').trim(),
      skyDeep: styles.getPropertyValue('--color-globe-sky-deep').trim(),
      snow: styles.getPropertyValue('--color-globe-snow-drift').trim(),
      pine: styles.getPropertyValue('--color-pine').trim(),
      pineDeep: styles.getPropertyValue('--color-pine-deep').trim(),
      pineLight: styles.getPropertyValue('--color-pine-light').trim(),
      chalet: styles.getPropertyValue('--color-globe-chalet').trim(),
      win: styles.getPropertyValue('--color-globe-window').trim(),
      crimson: styles.getPropertyValue('--color-bulb-crimson').trim(),
      gold: styles.getPropertyValue('--color-bulb-gold').trim(),
      bulbSnow: styles.getPropertyValue('--color-bulb-snow').trim(),
      rim: styles.getPropertyValue('--color-globe-glass-rim').trim(),
      shine: styles.getPropertyValue('--color-globe-glass-shine').trim(),
    };

    const size = 380;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 6;

    /* Pre-bake the detailed chalet + lush 6-tier snow-draped Nordic spruce tree onto an offscreen canvas ONCE */
    const sceneBuffer = document.createElement('canvas');
    sceneBuffer.width = size * dpr;
    sceneBuffer.height = size * dpr;
    const sc = sceneBuffer.getContext('2d');
    if (sc) {
      sc.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Distant snowy ridge
      sc.fillStyle = c.snow;
      sc.globalAlpha = 0.2;
      sc.beginPath();
      sc.ellipse(cx - 46, size - 68, 178, 56, 0, 0, Math.PI * 2);
      sc.fill();
      sc.globalAlpha = 1;

      // Cozy crimson alpine chalet on right with warm window light spill
      const chaletX = cx + 48;
      const chaletY = size - 122;

      sc.fillStyle = c.chalet;
      sc.fillRect(chaletX + 42, chaletY - 22, 11, 24);
      sc.fillRect(chaletX, chaletY, 64, 48);

      // Snow-covered pitched chalet roof
      sc.fillStyle = c.snow;
      sc.beginPath();
      sc.moveTo(chaletX - 10, chaletY + 4);
      sc.lineTo(chaletX + 32, chaletY - 30);
      sc.lineTo(chaletX + 74, chaletY + 4);
      sc.closePath();
      sc.fill();

      // Warm window glow cast onto snow
      sc.fillStyle = c.win;
      sc.globalAlpha = 0.22;
      sc.beginPath();
      sc.ellipse(chaletX + 32, chaletY + 52, 34, 9, 0, 0, Math.PI * 2);
      sc.fill();
      sc.globalAlpha = 1;

      // Paned chalet windows
      sc.fillStyle = c.win;
      sc.fillRect(chaletX + 12, chaletY + 14, 14, 16);
      sc.fillRect(chaletX + 38, chaletY + 14, 14, 16);
      sc.fillStyle = c.chalet;
      sc.fillRect(chaletX + 18.5, chaletY + 14, 1.5, 16);
      sc.fillRect(chaletX + 12, chaletY + 21.5, 14, 1.5);
      sc.fillRect(chaletX + 44.5, chaletY + 14, 1.5, 16);
      sc.fillRect(chaletX + 38, chaletY + 21.5, 14, 1.5);

      // Sculpted lush 6-tier snow-draped Nordic spruce tree
      const treeX = cx - 22;
      const drawBoughTier = (
        tipY: number,
        baseY: number,
        halfW: number,
        shadowCol: string,
        mainCol: string
      ) => {
        // Deep evergreen under-bough with scalloped drooping edge
        sc.fillStyle = shadowCol;
        sc.beginPath();
        sc.moveTo(treeX, tipY);
        sc.quadraticCurveTo(treeX - halfW * 0.52, (tipY + baseY) * 0.56, treeX - halfW, baseY);
        sc.quadraticCurveTo(treeX - halfW * 0.5, baseY + 11, treeX, baseY + 4);
        sc.quadraticCurveTo(treeX + halfW * 0.5, baseY + 11, treeX + halfW, baseY);
        sc.quadraticCurveTo(treeX + halfW * 0.52, (tipY + baseY) * 0.56, treeX, tipY);
        sc.closePath();
        sc.fill();

        // Lush mid-lit upper foliage
        sc.fillStyle = mainCol;
        sc.beginPath();
        sc.moveTo(treeX, tipY + 3);
        sc.quadraticCurveTo(
          treeX - halfW * 0.48,
          (tipY + baseY) * 0.55,
          treeX - halfW * 0.86,
          baseY - 3
        );
        sc.quadraticCurveTo(treeX - halfW * 0.42, baseY + 5, treeX, baseY - 1);
        sc.quadraticCurveTo(treeX + halfW * 0.42, baseY + 5, treeX + halfW * 0.86, baseY - 3);
        sc.quadraticCurveTo(treeX + halfW * 0.48, (tipY + baseY) * 0.55, treeX, tipY + 3);
        sc.closePath();
        sc.fill();

        // Soft snow pillow resting on outer bough tips
        sc.fillStyle = c.snow;
        sc.globalAlpha = 0.78;
        sc.beginPath();
        sc.ellipse(treeX - halfW * 0.68, baseY - 3, halfW * 0.24, 3.6, 0.22, 0, Math.PI * 2);
        sc.ellipse(treeX + halfW * 0.68, baseY - 3, halfW * 0.24, 3.6, -0.22, 0, Math.PI * 2);
        sc.fill();
        sc.globalAlpha = 1;
      };

      // Trunk + pedestal collar
      sc.fillStyle = c.chalet;
      sc.fillRect(treeX - 8, size - 88, 16, 22);

      drawBoughTier(240, 294, 72, c.pineDeep, c.pine);
      drawBoughTier(210, 262, 62, c.pineDeep, c.pine);
      drawBoughTier(182, 232, 52, c.pineDeep, c.pineLight);
      drawBoughTier(156, 204, 42, c.pineDeep, c.pine);
      drawBoughTier(136, 178, 32, c.pine, c.pineLight);
      drawBoughTier(120, 154, 21, c.pine, c.pine);

      // Frosted snow crown tip
      sc.fillStyle = c.snow;
      sc.globalAlpha = 0.55;
      sc.beginPath();
      sc.moveTo(treeX, 120);
      sc.lineTo(treeX - 10, 138);
      sc.quadraticCurveTo(treeX, 141, treeX + 10, 138);
      sc.closePath();
      sc.fill();
      sc.globalAlpha = 1;

      // Delicate draped gold tinsel garlands across boughs
      sc.strokeStyle = c.gold;
      sc.lineWidth = 1.1;
      sc.globalAlpha = 0.75;
      [
        [152, 156, 184, 156, 168, 165],
        [139, 184, 197, 184, 168, 195],
        [128, 212, 208, 212, 168, 225],
        [116, 242, 220, 242, 168, 256],
        [106, 274, 230, 274, 168, 288],
      ].forEach(([x1, y1, x2, y2, qx, qy]) => {
        sc.beginPath();
        sc.moveTo(x1, y1);
        sc.quadraticCurveTo(qx, qy, x2, y2);
        sc.stroke();
      });
      sc.globalAlpha = 1;

      // Foreground snowbank base inside globe
      sc.fillStyle = c.snow;
      sc.beginPath();
      sc.ellipse(cx, size - 36, 185, 58, 0, 0, Math.PI * 2);
      sc.fill();

      // Tiny wrapped gifts under the snow-globe tree
      sc.fillStyle = c.chalet;
      sc.fillRect(treeX - 30, size - 78, 14, 11);
      sc.fillStyle = c.gold;
      sc.fillRect(treeX - 24, size - 78, 2.5, 11);

      sc.fillStyle = c.gold;
      sc.fillRect(treeX + 16, size - 77, 13, 10);
      sc.fillStyle = c.chalet;
      sc.fillRect(treeX + 21.5, size - 77, 2.5, 10);
    }

    const flakes: GlobeFlake[] = Array.from({ length: 140 }, () => {
      const a = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * (radius - 12);
      return {
        x: cx + Math.cos(a) * rad,
        y: cy + Math.sin(a) * rad,
        vx: (Math.random() - 0.5) * 14,
        vy: 14 + Math.random() * 24,
        r: 1.1 + Math.random() * 2.2,
        alpha: 0.35 + Math.random() * 0.62,
        gold: Math.random() < 0.16,
      };
    });

    const stars = Array.from({ length: 22 }, (_, i) => ({
      x: cx + Math.cos(i * 2.4) * (radius * (0.28 + ((i * 19) % 58) / 100)),
      y: 42 + ((i * 37) % 116),
      r: 0.8 + (i % 3) * 0.45,
      phase: i * 0.7,
    }));

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;

    const drawScene = (dt: number, elapsed: number, animate: boolean) => {
      ctx.clearRect(0, 0, size, size);

      const tx = tiltRef.current.x * 7;
      const ty = tiltRef.current.y * 4;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Nocturnal Christmas Eve sky
      ctx.fillStyle = c.skyDeep;
      ctx.fillRect(0, 0, size, size);

      ctx.fillStyle = c.sky;
      ctx.beginPath();
      ctx.arc(cx + tx * 0.4, cy + 28, radius * 0.86, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling stars
      for (const s of stars) {
        const twinkle = animate ? 0.45 + 0.55 * Math.sin(elapsed * 2 + s.phase) : 0.75;
        ctx.globalAlpha = twinkle * 0.8;
        ctx.fillStyle = c.bulbSnow;
        ctx.beginPath();
        ctx.arc(s.x + tx * 0.3, s.y + ty * 0.3, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Crescent winter moon
      ctx.fillStyle = c.win;
      ctx.beginPath();
      ctx.arc(cx + 84 + tx * 0.35, 86 + ty * 0.3, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.skyDeep;
      ctx.beginPath();
      ctx.arc(cx + 90 + tx * 0.35, 82 + ty * 0.3, 12.5, 0, Math.PI * 2);
      ctx.fill();

      // Gentle animated hearth smoke wisps rising from chalet chimney
      for (let w = 0; w < 3; w += 1) {
        const phase = (elapsed * 0.42 + w * 0.33) % 1;
        const sx = cx + 96 + tx * 0.85 + Math.sin(phase * 4 + w) * 6;
        const sy = size - 148 + ty * 0.4 - phase * 34;
        ctx.globalAlpha = (1 - phase) * 0.26;
        ctx.fillStyle = c.snow;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5 + phase * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Single fast blit of pre-baked chalet + 6-tier snow-draped Nordic spruce tree + gifts
      ctx.drawImage(sceneBuffer, tx * 0.85, ty * 0.4, size, size);

      // Glowing gold tree-topper star
      const starX = cx - 22 + tx * 0.85;
      const starY = 114 + ty * 0.4;
      const starPulse = animate ? 0.85 + 0.15 * Math.sin(elapsed * 3.4) : 1;
      ctx.fillStyle = c.gold;
      ctx.globalAlpha = 0.28 * starPulse;
      ctx.beginPath();
      ctx.arc(starX, starY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.win;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rStar = i % 2 === 0 ? 8.5 : 3.8;
        const px = starX + Math.cos(ang) * rStar;
        const py = starY + Math.sin(ang) * rStar;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Rich glowing miniature fairy lights across the sculpted tree
      TREE_LIGHTS.forEach((lt, idx) => {
        const lx = lt.x + tx * 0.85;
        const ly = lt.y + ty * 0.4;
        const intensity = animate ? 0.62 + 0.38 * Math.sin(elapsed * 2.8 + idx * 1.1) : 0.92;
        const bulbColor =
          lt.tone === 'crimson' ? c.crimson : lt.tone === 'gold' ? c.gold : c.bulbSnow;

        ctx.fillStyle = bulbColor;
        ctx.globalAlpha = intensity * 0.42;
        ctx.beginPath();
        ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.max(0.55, intensity);
        ctx.beginPath();
        ctx.arc(lx, ly, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Swirling snow physics inside glass sphere
      if (animate && swirlRef.current > 0.08) {
        swirlRef.current = Math.max(0.08, swirlRef.current - dt * 0.42);
      }

      const swirl = swirlRef.current;
      for (const f of flakes) {
        if (animate) {
          const dx = f.x - cx;
          const dy = f.y - cy;
          const dist = Math.hypot(dx, dy) || 1;

          const tangentX = -dy / dist;
          const tangentY = dx / dist;
          f.vx += (tangentX * swirl * 95 + Math.sin(elapsed * 2 + f.y * 0.04) * 8) * dt;
          f.vy += (tangentY * swirl * 62 + 24 - swirl * 10) * dt;

          f.vx *= 0.982;
          f.vy *= 0.985;

          f.x += f.vx * dt;
          f.y += f.vy * dt;

          const ndx = f.x - cx;
          const ndy = f.y - cy;
          const ndist = Math.hypot(ndx, ndy);
          if (ndist > radius - 8) {
            if (f.y > cy + radius * 0.48 && swirl < 0.35) {
              f.x = cx + (Math.random() - 0.5) * radius * 1.3;
              f.y = cy - radius * 0.72 + Math.random() * 24;
              f.vx = (Math.random() - 0.5) * 16;
              f.vy = 14 + Math.random() * 18;
            } else {
              const nx = ndx / ndist;
              const ny = ndy / ndist;
              f.x = cx + nx * (radius - 9);
              f.y = cy + ny * (radius - 9);
              f.vx *= -0.5;
              f.vy *= -0.5;
            }
          }
        }

        ctx.fillStyle = f.gold ? c.gold : c.snow;
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Crisp specular glass reflection arcs
      ctx.strokeStyle = c.shine;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 18, Math.PI * 1.12, Math.PI * 1.38);
      ctx.stroke();

      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 16, Math.PI * 1.44, Math.PI * 1.5);
      ctx.stroke();

      ctx.restore();

      ctx.strokeStyle = c.rim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    };

    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;
    let inView = true;

    const tick = (now: number) => {
      if (hidden || reducedMotion || !inView) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      drawScene(dt, now / 1000, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startOrStatic = () => {
      window.cancelAnimationFrame(rafId);
      if (reducedMotion) {
        drawScene(0, 0, false);
      } else if (!hidden && inView) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        startOrStatic();
      },
      { threshold: 0.01 }
    );
    if (stageRef.current) {
      intersectionObserver.observe(stageRef.current);
    }

    const onVisibility = () => {
      hidden = document.hidden;
      startOrStatic();
    };

    const onMotion = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startOrStatic();
    };

    document.addEventListener('visibilitychange', onVisibility);
    mediaQuery.addEventListener('change', onMotion);
    startOrStatic();

    return () => {
      window.cancelAnimationFrame(rafId);
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      mediaQuery.removeEventListener('change', onMotion);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className={`snow-globe-stage ${shaking ? 'snow-globe-shaking' : ''}`}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        tiltRef.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        };
      }}
      onPointerLeave={() => {
        tiltRef.current = { x: 0, y: 0 };
      }}
    >
      <button
        type="button"
        className="snow-globe-dome-btn"
        onClick={triggerShake}
        aria-label="Shake the Christmas snow globe to swirl the snowfall"
      >
        <canvas ref={canvasRef} className="snow-globe-canvas" width={380} height={380} />
      </button>

      <div className="snow-globe-pedestal" aria-hidden="true">
        <div className="pedestal-collar" />
        <div className="pedestal-body">
          <span className="pedestal-plaque tabular">Noël 2026</span>
        </div>
        <div className="pedestal-foot" />
      </div>

      <button
        type="button"
        className="btn-secondary snow-globe-cta"
        data-snow-ledge
        data-snow-max="6"
        onClick={triggerShake}
      >
        <Snowflake size={15} strokeWidth={1.5} aria-hidden="true" />
        <span>Shake snow globe</span>
      </button>
    </div>
  );
});
