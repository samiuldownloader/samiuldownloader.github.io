import React, { useEffect, useRef } from 'react';

/**
 * Option 2 (Framer Obsidian Silk-Wave) & Option 1 (Mindly Pearl Light)
 * Ultra-smooth 60fps flowing liquid-silk backdrop — minimal, calm, Apple/Framer luxury.
 */
export default function SilkCanvas({ theme = 'dark' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const pointer = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = Math.min(window.innerHeight * 1.05, 980);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e) => {
      if (!width || !height) return;
      pointer.tx = e.clientX / width;
      pointer.ty = Math.min(1, e.clientY / height);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const isLight = theme === 'light';

    const drawRibbon = (t, cfg) => {
      const {
        yRatio,
        amp1,
        amp2,
        freq1,
        freq2,
        speed1,
        speed2,
        thickness,
        alphaCore,
        alphaEdge,
        tilt,
      } = cfg;

      const steps = Math.max(36, Math.floor(width / 26));
      const baseY = height * yRatio + (pointer.y - 0.45) * 26 * tilt;
      const shiftX = (pointer.x - 0.5) * 0.45;

      const topPts = [];
      const botPts = [];

      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * (width + 120) - 60;
        const wave =
          Math.sin(u * freq1 + t * speed1 + shiftX) * amp1 +
          Math.cos(u * freq2 - t * speed2 - shiftX * 0.6) * amp2;
        const pinch = 0.55 + 0.45 * Math.sin(u * Math.PI * 1.15 + t * 0.35);
        const halfT = thickness * pinch;
        const cy = baseY + wave + (u - 0.5) * height * 0.14 * tilt;
        topPts.push([x, cy - halfT]);
        botPts.push([x, cy + halfT]);
      }

      const grad = ctx.createLinearGradient(0, baseY - thickness * 1.8, width, baseY + thickness * 1.8);
      if (isLight) {
        grad.addColorStop(0, `rgba(148, 163, 184, ${alphaEdge * 0.5})`);
        grad.addColorStop(0.32, `rgba(203, 213, 225, ${alphaCore * 0.9})`);
        grad.addColorStop(0.55, `rgba(255, 255, 255, ${alphaCore * 1.15})`);
        grad.addColorStop(0.78, `rgba(186, 200, 218, ${alphaCore * 0.7})`);
        grad.addColorStop(1, `rgba(148, 163, 184, 0)`);
      } else {
        grad.addColorStop(0, `rgba(160, 174, 192, ${alphaEdge})`);
        grad.addColorStop(0.28, `rgba(232, 236, 244, ${alphaCore})`);
        grad.addColorStop(0.52, `rgba(255, 255, 255, ${alphaCore * 1.32})`);
        grad.addColorStop(0.76, `rgba(190, 198, 214, ${alphaCore * 0.75})`);
        grad.addColorStop(1, `rgba(120, 130, 148, 0)`);
      }

      ctx.beginPath();
      ctx.moveTo(topPts[0][0], topPts[0][1]);
      for (let i = 1; i < topPts.length; i++) {
        ctx.lineTo(topPts[i][0], topPts[i][1]);
      }
      for (let i = botPts.length - 1; i >= 0; i--) {
        ctx.lineTo(botPts[i][0], botPts[i][1]);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle silk highlight crest along the top spine
      ctx.beginPath();
      ctx.moveTo(topPts[0][0], topPts[0][1]);
      for (let i = 1; i < topPts.length; i++) {
        ctx.lineTo(topPts[i][0], topPts[i][1]);
      }
      ctx.strokeStyle = isLight
        ? `rgba(255, 255, 255, ${alphaCore * 1.1})`
        : `rgba(255, 255, 255, ${alphaCore * 1.25})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    };

    const ribbons = [
      {
        yRatio: 0.44,
        amp1: 62,
        amp2: 34,
        freq1: 3.1,
        freq2: 5.4,
        speed1: 0.36,
        speed2: 0.24,
        thickness: 96,
        alphaCore: isLight ? 0.34 : 0.125,
        alphaEdge: 0.02,
        tilt: -0.65,
      },
      {
        yRatio: 0.56,
        amp1: 78,
        amp2: 42,
        freq1: 2.5,
        freq2: 4.3,
        speed1: 0.28,
        speed2: 0.31,
        thickness: 128,
        alphaCore: isLight ? 0.28 : 0.095,
        alphaEdge: 0.015,
        tilt: 0.55,
      },
      {
        yRatio: 0.34,
        amp1: 48,
        amp2: 26,
        freq1: 3.8,
        freq2: 6.1,
        speed1: 0.42,
        speed2: 0.2,
        thickness: 64,
        alphaCore: isLight ? 0.22 : 0.075,
        alphaEdge: 0.01,
        tilt: 0.3,
      },
    ];

    let start = performance.now();

    const render = (now) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      const t = prefersReduced ? 1.4 : (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);

      // Soft studio top spotlight dome
      const rad = ctx.createRadialGradient(
        width * (0.5 + (pointer.x - 0.5) * 0.14),
        height * 0.12,
        20,
        width * 0.5,
        height * 0.35,
        Math.max(width * 0.62, 540)
      );
      if (isLight) {
        rad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        rad.addColorStop(0.55, 'rgba(226, 232, 240, 0.35)');
        rad.addColorStop(1, 'rgba(246, 247, 249, 0)');
      } else {
        rad.addColorStop(0, 'rgba(255, 255, 255, 0.095)');
        rad.addColorStop(0.42, 'rgba(180, 190, 210, 0.04)');
        rad.addColorStop(1, 'rgba(5, 6, 8, 0)');
      }
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.filter = 'blur(18px)';
      for (const r of ribbons) {
        drawRibbon(t, r);
      }
      ctx.restore();

      // Bottom smooth fade to page surface
      const fade = ctx.createLinearGradient(0, height * 0.65, 0, height);
      if (isLight) {
        fade.addColorStop(0, 'rgba(246, 247, 249, 0)');
        fade.addColorStop(1, 'rgba(246, 247, 249, 1)');
      } else {
        fade.addColorStop(0, 'rgba(6, 7, 10, 0)');
        fade.addColorStop(1, 'rgba(6, 7, 10, 1)');
      }
      ctx.fillStyle = fade;
      ctx.fillRect(0, height * 0.65, width, height * 0.35);

      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [theme]);

  return (
    <div className="silk-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="silk-canvas" />
      <div className="silk-grain" />
    </div>
  );
}
