"use client";

import { useEffect, useRef, useState } from "react";

interface VhsLoaderProps {
  ready?: boolean;
  onDone: () => void;
  onStartOut?: () => void;
}

/**
 * Authentic VHS CRT Loading Screen (100% Arc Marumo format).
 * Features bottom tabular loading percentage, vintage CRT ticks bar,
 * dashed inactive progress rail, and smooth exponential easing.
 */
export function VhsLoader({ ready = false, onDone, onStartOut }: VhsLoaderProps) {
  const [percent, setPercent] = useState(0);
  const [isOut, setIsOut] = useState(false);
  const animRef = useRef(0);
  const onDoneRef = useRef(onDone);
  const onStartOutRef = useRef(onStartOut);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    onStartOutRef.current = onStartOut;
  }, [onStartOut]);

  // Exponential progress interpolation
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.25, (now - lastTime) / 1000);
      lastTime = now;

      // Glide smoothly to ~96% if not yet ready, then rush to 100% once ready
      const target = ready ? 100 : 96;
      animRef.current += (target - animRef.current) * (1 - Math.exp(-6 * dt));

      if (ready && 100 - animRef.current < 0.4) {
        animRef.current = 100;
      }

      const floorVal = Math.min(100, Math.floor(animRef.current));
      setPercent((prev) => (floorVal > prev ? floorVal : prev));

      if (animRef.current < 100) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [ready]);

  // Outro transition when 100% is reached
  useEffect(() => {
    if (percent < 100) return;

    // Hold 100% for 300ms, then trigger fade-out & entrance animation choreography
    const tOut = setTimeout(() => {
      setIsOut(true);
      onStartOutRef.current?.();
    }, 300);

    // After 800ms (300ms hold + 500ms fade), signal parent completion
    const tDone = setTimeout(() => {
      onDoneRef.current();
    }, 800);

    return () => {
      clearTimeout(tOut);
      clearTimeout(tDone);
    };
  }, [percent]);

  return (
    <div
      role="status"
      aria-label={`Loading, ${percent}%`}
      className={`vhs-loader absolute inset-0 z-50 flex flex-col justify-end p-8 sm:p-12 md:p-16 select-none font-mono ${
        isOut ? "is-out" : ""
      }`}
    >
      {/* Label and Percentage Numbers */}
      <div className="flex items-center justify-between text-xs sm:text-sm text-crt-phosphor tracking-widest uppercase mb-2">
        <span className="font-mono">Loading</span>
        <span className="font-mono tabular-nums font-bold">{percent}</span>
      </div>

      {/* Retro Ticks & Dashes Progress Bar (Compositor-only clip-path + translate3d, zero layout reflow) */}
      <div
        className="relative w-full h-3 sm:h-3.5 overflow-hidden"
        aria-hidden="true"
      >
        {/* Active Progress Ticks (Vertical stripes clipped cleanly from right) */}
        <div
          className="vhs-loader-ticks absolute inset-0 transition-[clip-path] duration-75 ease-out"
          style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
        />

        {/* Inactive Dashed Track */}
        <div
          className="vhs-loader-dashes absolute left-0 right-0 top-1/2 h-[2px] ml-1.5 opacity-40 transition-transform duration-75 ease-out"
          style={{ transform: `translate3d(${percent}%, -50%, 0)` }}
        />
      </div>
    </div>
  );
}

