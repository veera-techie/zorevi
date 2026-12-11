import { useEffect, useRef } from 'react';

const FALLBACK_TOKENS = {
  primary: '#7C3AED',
  primaryHover: '#6D28D9',
  primaryDark: '#5B21B6',
  deepPlum: '#30105F',
  secondary: '#A855F7',
  softLavender: '#DCCBFA',
  primaryLight: '#EDE9FE',
  primaryLighter: '#F5F0FF',
  bg: '#FFFFFF',
};

function hexToRgb(hex, fallback) {
  const clean = (hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgba(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function readZoreviPalette() {
  const styles =
    typeof window !== 'undefined' && document.documentElement
      ? window.getComputedStyle(document.documentElement)
      : null;
  const readVar = (name, fb) => (styles ? styles.getPropertyValue(name).trim() || fb : fb);

  return {
    primary: hexToRgb(readVar('--color-primary', FALLBACK_TOKENS.primary), [124, 58, 237]),
    primaryHover: hexToRgb(readVar('--color-primary-hover', FALLBACK_TOKENS.primaryHover), [109, 40, 217]),
    primaryDark: hexToRgb(readVar('--color-primary-dark', FALLBACK_TOKENS.primaryDark), [91, 33, 182]),
    deepPlum: hexToRgb(FALLBACK_TOKENS.deepPlum, [48, 16, 95]),
    secondary: hexToRgb(readVar('--color-secondary', FALLBACK_TOKENS.secondary), [168, 85, 247]),
    softLavender: hexToRgb(FALLBACK_TOKENS.softLavender, [220, 203, 250]),
    primaryLight: hexToRgb(readVar('--color-primary-light', FALLBACK_TOKENS.primaryLight), [237, 233, 254]),
    primaryLighter: hexToRgb(readVar('--color-primary-lighter', FALLBACK_TOKENS.primaryLighter), [245, 240, 255]),
    bg: hexToRgb(readVar('--color-bg', FALLBACK_TOKENS.bg), [255, 255, 255]),
  };
}

function getParticleCount(width) {
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const perfScale = cores <= 2 ? 0.72 : 1;
  if (width >= 1120) return Math.round(92 * perfScale);
  if (width >= 680) return Math.round(58 * perfScale);
  return Math.round(32 * perfScale);
}

function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

function buildParticles(width, height, brand) {
  const count = getParticleCount(width);

  // Pure Zorevi brand spectrum: deep purple, violet, soft lavender, pale lilac & white
  const paletteStops = [
    { rgb: brand.primary, minAlpha: 0.22, maxAlpha: 0.48, glow: false },
    { rgb: brand.secondary, minAlpha: 0.24, maxAlpha: 0.46, glow: false },
    { rgb: brand.primaryHover, minAlpha: 0.18, maxAlpha: 0.36, glow: false },
    { rgb: brand.deepPlum, minAlpha: 0.14, maxAlpha: 0.26, glow: false },
    { rgb: brand.softLavender, minAlpha: 0.42, maxAlpha: 0.74, glow: true },
    { rgb: brand.primaryLight, minAlpha: 0.48, maxAlpha: 0.82, glow: true },
    { rgb: brand.primaryLighter, minAlpha: 0.52, maxAlpha: 0.84, glow: true },
    { rgb: brand.bg, minAlpha: 0.56, maxAlpha: 0.88, glow: true },
  ];

  const items = [];
  for (let i = 0; i < count; i += 1) {
    const tone = paletteStops[i % paletteStops.length];
    const depth = 0.28 + Math.random() * 0.72;
    const shapeRoll = i % 10;
    const shape = shapeRoll === 0 ? 'star' : shapeRoll <= 3 ? 'dot' : 'dash';
    const homeX = Math.random() * width;
    const homeY = Math.random() * height;
    const baseAngle = Math.random() * Math.PI * 2;
    const alpha = tone.minAlpha + Math.random() * (tone.maxAlpha - tone.minAlpha);

    items.push({
      homeX,
      homeY,
      x: homeX,
      y: homeY,
      vx: 0,
      vy: 0,
      swayAmp: 3.5 + Math.random() * 7.5,
      swayFreq: 0.00055 + Math.random() * 0.00075,
      phase: Math.random() * Math.PI * 2,
      radius: shape === 'star' ? 2.6 + depth * 2.2 : shape === 'dash' ? 1.1 + depth * 1.45 : 1.4 + depth * 2.1,
      length: shape === 'dash' ? 5 + depth * 8.5 : 0,
      baseAngle,
      angle: baseAngle,
      shape,
      color: rgba(tone.rgb, Number(alpha.toFixed(2))),
      haloColor: tone.glow ? rgba(tone.rgb, Number((alpha * 0.3).toFixed(2))) : null,
      depth,
    });
  }
  return items;
}

/**
 * Google Antigravity-inspired cursor-reactive background particle physics canvas
 * rendered exclusively in Zorevi's purple, violet, lavender, white palette.
 * Attaches a single pointermove/pointerleave listener to parallaxTargetRef and drives
 * decorative background CSS vars via a single RAF loop with zero React re-renders.
 */
export default function HeroParticlesCanvas({
  parallaxTargetRef,
  reducedMotion = false,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const host = parallaxTargetRef?.current || canvas.parentElement;
    const isTouchDevice =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const interactive = !reducedMotion && !isTouchDevice;

    const brand = readZoreviPalette();
    let width = 0;
    let height = 0;
    let rafId = null;
    let isVisible = true;
    let wasReacting = false;
    let particles = [];

    const pointer = { nx: 0.5, ny: 0.5, active: false, lastMoveTime: 0 };
    const planes = {
      bgX: 0,
      bgY: 0,
      midX: 0,
      midY: 0,
      fgX: 0,
      fgY: 0,
      rot: 0,
      lightX: 54,
      lightY: 38,
      active: 0,
    };
    const prevPointer = { x: 0.5, y: 0.5 };
    const startTs = performance.now();

    const onPointerMove = (e) => {
      if (!interactive || !host) return;
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      pointer.ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      pointer.active = true;
      pointer.lastMoveTime = performance.now();
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    if (host && interactive) {
      host.addEventListener('pointermove', onPointerMove, { passive: true });
      host.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const nextW = Math.max(320, Math.round(rect.width));
      const nextH = Math.max(300, Math.round(rect.height));
      const changed = Math.abs(nextW - width) > 20 || Math.abs(nextH - height) > 20;

      width = nextW;
      height = nextH;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particles.length === 0 || changed) {
        particles = buildParticles(width, height, brand);
      }
    };

    const drawFourPointStar = (r) => {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.closePath();
    };

    const drawParticles = (now) => {
      const elapsed = reducedMotion ? 0 : now - startTs;
      const idleElapsed = now - pointer.lastMoveTime;
      const isReacting = interactive && pointer.active && idleElapsed < 950;

      const targetPx = isReacting ? (pointer.nx - 0.5) * 2 : 0;
      const targetPy = isReacting ? (pointer.ny - 0.5) * 2 : 0;
      const targetRot = isReacting ? Math.atan2(pointer.ny - 0.5, pointer.nx - 0.5) * (180 / Math.PI) * 0.25 : 0;
      const targetLightX = isReacting ? pointer.nx * 100 : 54;
      const targetLightY = isReacting ? pointer.ny * 100 : 38;

      const bgEase = isReacting ? 0.08 : 0.04;
      const midEase = isReacting ? 0.1 : 0.045;
      const fgEase = isReacting ? 0.12 : 0.05;

      planes.bgX += (targetPx - planes.bgX) * bgEase;
      planes.bgY += (targetPy - planes.bgY) * bgEase;
      planes.midX += (targetPx - planes.midX) * midEase;
      planes.midY += (targetPy - planes.midY) * midEase;
      planes.fgX += (targetPx - planes.fgX) * fgEase;
      planes.fgY += (targetPy - planes.fgY) * fgEase;
      planes.rot += (targetRot - planes.rot) * midEase;
      planes.lightX += (targetLightX - planes.lightX) * bgEase;
      planes.lightY += (targetLightY - planes.lightY) * bgEase;
      planes.active += ((isReacting ? 1 : 0) - planes.active) * (isReacting ? 0.16 : 0.045);

      if (host && interactive) {
        host.style.setProperty('--hx-bg', planes.bgX.toFixed(4));
        host.style.setProperty('--hy-bg', planes.bgY.toFixed(4));
        host.style.setProperty('--hx-mid', planes.midX.toFixed(4));
        host.style.setProperty('--hy-mid', planes.midY.toFixed(4));
        host.style.setProperty('--hx-fg', planes.fgX.toFixed(4));
        host.style.setProperty('--hy-fg', planes.fgY.toFixed(4));
        host.style.setProperty('--hc-rot', planes.rot.toFixed(2));
        host.style.setProperty('--hero-lx', `${planes.lightX.toFixed(2)}%`);
        host.style.setProperty('--hero-ly', `${planes.lightY.toFixed(2)}%`);
      }

      ctx.clearRect(0, 0, width, height);

      const pointerX = pointer.nx * width;
      const pointerY = pointer.ny * height;
      const velX = wasReacting && isReacting ? Math.max(-28, Math.min(28, (pointer.nx - prevPointer.x) * width)) : 0;
      const velY = wasReacting && isReacting ? Math.max(-28, Math.min(28, (pointer.ny - prevPointer.y) * height)) : 0;
      wasReacting = isReacting;
      prevPointer.x = pointer.nx;
      prevPointer.y = pointer.ny;

      const baseRadius = width < 680 ? 150 : 250;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (!reducedMotion) {
          const ambientX = p.homeX + Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp;
          const ambientY = p.homeY + Math.cos(elapsed * p.swayFreq * 0.88 + p.phase) * (p.swayAmp * 0.72);
          const bgParallaxX = -planes.bgX * (8 + p.depth * 18);
          const bgParallaxY = -planes.bgY * (6 + p.depth * 14);

          let pushX = 0;
          let pushY = 0;
          let desiredAngle = p.baseAngle + Math.sin(elapsed * 0.00065 + p.phase) * 0.1;

          if (planes.active > 0.004) {
            const dx = p.homeX - pointerX;
            const dy = p.homeY - pointerY;
            const dist = Math.hypot(dx, dy);
            const effRadius = baseRadius * (0.76 + p.depth * 0.44);

            if (dist < effRadius) {
              const falloff = 1 - dist / effRadius;
              const ease = falloff * falloff * planes.active;
              const ux = dist > 0.001 ? dx / dist : Math.cos(p.phase);
              const uy = dist > 0.001 ? dy / dist : Math.sin(p.phase);
              const displace = (26 + p.depth * 46) * ease;

              pushX = ux * displace + velX * 0.9 * ease * (0.45 + p.depth * 0.65);
              pushY = uy * displace + velY * 0.9 * ease * (0.45 + p.depth * 0.65);

              const followAngle = Math.atan2(dy, dx);
              desiredAngle = lerpAngle(desiredAngle, followAngle, Math.min(1, ease * 1.65));
            }
          }

          const targetX = ambientX + bgParallaxX + pushX;
          const targetY = ambientY + bgParallaxY + pushY;
          const spring = 0.055 + p.depth * 0.035;
          p.vx = (p.vx + (targetX - p.x) * spring) * 0.76;
          p.vy = (p.vy + (targetY - p.y) * spring) * 0.76;
          p.x += p.vx;
          p.y += p.vy;
          p.angle = lerpAngle(p.angle, desiredAngle, 0.12);
        }

        if (p.haloColor) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.3, 0, Math.PI * 2);
          ctx.fillStyle = p.haloColor;
          ctx.fill();
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.shape === 'star') {
          ctx.rotate(p.angle);
          drawFourPointStar(p.radius * 1.4);
          ctx.fillStyle = p.color;
          ctx.fill();
        } else if (p.shape === 'dash') {
          ctx.rotate(p.angle);
          const halfLen = p.length * 0.5;
          ctx.beginPath();
          ctx.moveTo(-halfLen, 0);
          ctx.lineTo(halfLen, 0);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.radius * 1.45;
          ctx.lineCap = 'round';
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
        ctx.restore();
      }
    };

    resize();
    drawParticles(performance.now());

    const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (resizeObs && canvas.parentElement) resizeObs.observe(canvas.parentElement);

    const visibilityObs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              isVisible = entry ? entry.isIntersecting : true;
            },
            { threshold: 0.02 }
          )
        : null;
    if (visibilityObs && canvas.parentElement) visibilityObs.observe(canvas.parentElement);

    if (!reducedMotion) {
      const loop = (now) => {
        if (isVisible) drawParticles(now);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (host && interactive) {
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('pointerleave', onPointerLeave);
      }
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeObs) resizeObs.disconnect();
      if (visibilityObs) visibilityObs.disconnect();
    };
  }, [parallaxTargetRef, reducedMotion]);

  return <canvas ref={canvasRef} className="public-hero-particles-canvas" aria-hidden="true" />;
}
