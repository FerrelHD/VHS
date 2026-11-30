"use client";

import { useEffect, useRef } from "react";
import { CRT_CONSTANTS } from "@/lib/math";

/**
 * Parabolic Curved Scanlines Overlay.
 * Curves horizontally with K = 0.16 to mimic the cylindrical curvature of a CRT tube glass.
 */
export function CrtLines() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const render = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const K = CRT_CONSTANTS.K;
      const step = 12;
      const count = Math.ceil((width + step) / step) + 1;

      // Precompute parabolic curvature lookup table once per width
      const xs = new Float32Array(count);
      const invCurv = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const x = i * step;
        const nx = (x - cx) / cx;
        xs[i] = x;
        invCurv[i] = 1 / (1 + K * nx * nx);
      }

      ctx.fillStyle = CRT_CONSTANTS.SCANLINE_COLOR;
      const pad = 3 * Math.ceil((height * K) / 3);

      // Batch all non-overlapping scanlines into a single fill call
      ctx.beginPath();
      for (let y = -pad; y < height + pad; y += CRT_CONSTANTS.SCANLINE_SPACING) {
        const dy = y - cy;
        ctx.moveTo(xs[0], cy + dy * invCurv[0]);
        for (let i = 1; i < count; i++) {
          ctx.lineTo(xs[i], cy + dy * invCurv[i]);
        }
        for (let i = count - 1; i >= 0; i--) {
          ctx.lineTo(xs[i], cy + dy * invCurv[i] + 1);
        }
        ctx.closePath();
      }
      ctx.fill();
    };

    const scheduleRender = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        render();
      });
    };

    render();
    const observer = new ResizeObserver(scheduleRender);
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-30"
      aria-hidden="true"
    />
  );
}

