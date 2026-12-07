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
  { x: 0.49, y: 0.36, tone: 'gold' },
  { x: 0.44, y: 0.44, tone: 'crimson' },
  { x: 0.54, y: 0.45, tone: 'snow' },
  { x: 0.41, y: 0.52, tone: 'gold' },
  { x: 0.49, y: 0.51, tone: 'crimson' },
  { x: 0.57, y: 0.54, tone: 'gold' },
  { x: 0.37, y: 0.61, tone: 'crimson' },
  { x: 0.46, y: 0.6, tone: 'snow' },
  { x: 0.54, y: 0.62, tone: 'crimson' },
  { x: 0.61, y: 0.63, tone: 'gold' },
  { x: 0.35, y: 0.69, tone: 'gold' },
  { x: 0.44, y: 0.68, tone: 'crimson' },
  { x: 0.52, y: 0.7, tone: 'snow' },
  { x: 0.62, y: 0.71, tone: 'crimson' },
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
    const ctx = canvas.getContext('2d');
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

    const flakes: GlobeFlake[] = Array.from({ length: 145 }, () => {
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
      y: 42 + ((i * 37) % 120),
      r: 0.8 + (i % 3) * 0.45,
      phase: i * 0.7,
    }));

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;

    const drawScene = (dt: number, elapsed: number, animate: boolean) => {
      ctx.clearRect(0, 0, size, size);

      const tx = tiltRef.current.x * 8;
      const ty = tiltRef.current.y * 5;

      // Clip everything inside crystal sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Deep serene nocturnal Christmas Eve backdrop (solid flat circles, zero linear-gradient)
      ctx.fillStyle = c.skyDeep;
      ctx.fillRect(0, 0, size, size);

      ctx.fillStyle = c.sky;
      ctx.beginPath();
      ctx.arc(cx + tx * 0.4, cy + 28, radius * 0.86, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling winter stars & soft moon
      for (const s of stars) {
        const twinkle = animate ? 0.45 + 0.55 * Math.sin(elapsed * 2 + s.phase) : 0.75;
        ctx.globalAlpha = twinkle * 0.8;
        ctx.fillStyle = c.bulbSnow;
        ctx.beginPath();
        ctx.arc(s.x + tx * 0.3, s.y + ty * 0.3, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Crescent moon
      ctx.fillStyle = c.win;
      ctx.beginPath();
      ctx.arc(cx + 84 + tx * 0.35, 86 + ty * 0.3, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.skyDeep;
      ctx.beginPath();
      ctx.arc(cx + 90 + tx * 0.35, 82 + ty * 0.3, 12.5, 0, Math.PI * 2);
      ctx.fill();

      // Distant snowy hill
      ctx.fillStyle = c.snow;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.ellipse(cx - 48 + tx * 0.5, size - 68, 175, 58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Cozy crimson Christmas chalet on the right
      const chaletX = cx + 52 + tx * 0.85;
      const chaletY = size - 122 + ty * 0.4;

      // Chimney
      ctx.fillStyle = c.chalet;
      ctx.fillRect(chaletX + 42, chaletY - 22, 11, 24);

      // Chalet walls
      ctx.fillStyle = c.chalet;
      ctx.fillRect(chaletX, chaletY, 64, 48);

      // Snowy roof
      ctx.fillStyle = c.snow;
      ctx.beginPath();
      ctx.moveTo(chaletX - 10, chaletY + 3);
      ctx.lineTo(chaletX + 32, chaletY - 30);
      ctx.lineTo(chaletX + 74, chaletY + 3);
      ctx.closePath();
      ctx.fill();

      // Warm glowing paned windows
      ctx.fillStyle = c.win;
      ctx.fillRect(chaletX + 12, chaletY + 14, 14, 16);
      ctx.fillRect(chaletX + 38, chaletY + 14, 14, 16);
      ctx.fillStyle = c.chalet;
      ctx.fillRect(chaletX + 18.5, chaletY + 14, 1.5, 16);
      ctx.fillRect(chaletX + 12, chaletY + 21.5, 14, 1.5);
      ctx.fillRect(chaletX + 44.5, chaletY + 14, 1.5, 16);
      ctx.fillRect(chaletX + 38, chaletY + 21.5, 14, 1.5);

      // Centerpiece layered Christmas pine tree
      const treeX = cx - 22 + tx;
      const treeBaseY = size - 74 + ty * 0.5;

      // Trunk
      ctx.fillStyle = c.chalet;
      ctx.fillRect(treeX - 8, treeBaseY - 14, 16, 22);

      // 4 crisp snowy evergreen tiers
      const tiers = [
        { y: treeBaseY - 10, w: 72, h: 48, col: c.pineDeep },
        { y: treeBaseY - 46, w: 60, h: 44, col: c.pine },
        { y: treeBaseY - 82, w: 46, h: 40, col: c.pineLight },
        { y: treeBaseY - 114, w: 32, h: 36, col: c.pine },
      ];

      tiers.forEach((tier) => {
        ctx.fillStyle = tier.col;
        ctx.beginPath();
        ctx.moveTo(treeX, tier.y - tier.h);
        ctx.lineTo(treeX - tier.w, tier.y);
        ctx.lineTo(treeX + tier.w, tier.y);
        ctx.closePath();
        ctx.fill();

        // Frosted snow edge along bough tips
        ctx.fillStyle = c.snow;
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.moveTo(treeX, tier.y - tier.h);
        ctx.lineTo(treeX - tier.w * 0.36, tier.y - tier.h * 0.62);
        ctx.lineTo(treeX + tier.w * 0.36, tier.y - tier.h * 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Glowing gold tree-topper star
      const starX = treeX;
      const starY = treeBaseY - 154;
      const starPulse = animate ? 0.85 + 0.15 * Math.sin(elapsed * 3.4) : 1;
      ctx.fillStyle = c.gold;
      ctx.globalAlpha = 0.24 * starPulse;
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

      // Rich glowing miniature tree lights
      TREE_LIGHTS.forEach((lt, idx) => {
        const lx = lt.x * size - 16 + tx;
        const ly = lt.y * size + 24 + ty * 0.5;
        const intensity = animate ? 0.65 + 0.35 * Math.sin(elapsed * 2.8 + idx * 1.1) : 0.92;
        const bulbColor =
          lt.tone === 'crimson' ? c.crimson : lt.tone === 'gold' ? c.gold : c.bulbSnow;

        ctx.fillStyle = bulbColor;
        ctx.globalAlpha = intensity * 0.42;
        ctx.beginPath();
        ctx.arc(lx, ly, 9.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.max(0.55, intensity);
        ctx.beginPath();
        ctx.arc(lx, ly, 3.4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Foreground snowbank base inside globe
      ctx.fillStyle = c.snow;
      ctx.beginPath();
      ctx.ellipse(cx + tx * 0.4, size - 36, 185, 58, 0, 0, Math.PI * 2);
      ctx.fill();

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

          // Tangential vortex swirl + gravity
          const tangentX = -dy / dist;
          const tangentY = dx / dist;
          f.vx += (tangentX * swirl * 95 + Math.sin(elapsed * 2 + f.y * 0.04) * 8) * dt;
          f.vy += (tangentY * swirl * 62 + 24 - swirl * 10) * dt;

          // Gentle fluid drag
          f.vx *= 0.982;
          f.vy *= 0.985;

          f.x += f.vx * dt;
          f.y += f.vy * dt;

          // Keep strictly inside curved glass wall
          const ndx = f.x - cx;
          const ndy = f.y - cy;
          const ndist = Math.hypot(ndx, ndy);
          if (ndist > radius - 8) {
            if (f.y > cy + radius * 0.48 && swirl < 0.35) {
              // Respawn softly near top of dome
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

      // Outer crystal glass hairline ring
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

    // Pause snow globe physics completely when scrolled out of viewport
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
