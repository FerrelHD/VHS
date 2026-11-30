"use client";

import { useEffect, useRef, useCallback } from "react";
import { audio } from "@/lib/audio";
import { useCrtBend } from "@/lib/useCrtBend";

interface ContactViewProps {
  onBack: () => void;
}

interface DisplaceableLine {
  el: HTMLElement;
  side: "left" | "right";
  initialTop: number;
  displaced: boolean;
}

// Tuned production values for Cyberpunk: Edgerunners credits reel
const INITIAL_TOP = 102;
const INITIAL_SCALE = 0.49;
const FINAL_SCALE = 1.05;
const BASE_COL_GAP = 34;
const REPULSION_PUSH = 132;
const REPULSION_RADIUS = 210;

/**
 * Single complete set of Cyberpunk: Edgerunners Production Credits.
 * Duplicated seamlessly in ContactView to allow infinite rolling loops without visual breaks.
 */
function CreditsContent({ onBack }: { onBack: () => void }) {
  return (
    <div className="w-full flex flex-col items-center pt-[120px] sm:pt-[175px] pb-[120px] sm:pb-[160px]">
      {/* SECTION A: MASSIVE EDITORIAL SERIF HEADLINE */}
      <div className="w-full max-w-2xl text-center mb-10 sm:mb-24 pt-2 sm:pt-6">
        <h1 className="font-serif italic text-xl sm:text-3xl md:text-4xl text-white/90 leading-relaxed font-normal tracking-tight">
          An original animated tragedy forged by Studio TRIGGER and CD PROJEKT RED,
          setting fire to the skies of Night City.
        </h1>
      </div>

      {/* SECTION B: CREDITS PAIR 01 - STUDIOS & CREATIVE DIRECTION */}
      <div
        style={{ columnGap: `${BASE_COL_GAP}px` }}
        className="w-full grid grid-cols-1 md:grid-cols-2 gap-y-10 my-10 sm:my-16 text-xs sm:text-sm"
      >
        {/* Left Column (Pushes to the LEFT when passing tape) */}
        <div className="flex flex-col md:items-end">
          <h2
            data-displace="left"
            className="text-[11px] text-crt-phosphor/60 tracking-widest uppercase mb-3 font-mono will-change-transform"
          >
            [PRODUCTION ENTITIES]
          </h2>
          <ul className="flex flex-col gap-3 w-full md:items-end">
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">STUDIO TRIGGER</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">ANIMATION</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">CD PROJEKT RED</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">ORIGINAL IP</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">MIKE PONDSMITH</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">CYBERPUNK CREATOR</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">NETFLIX</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">GLOBAL BROADCAST</span>
            </li>
          </ul>
        </div>

        {/* Right Column (Pushes to the RIGHT when passing tape) */}
        <div className="flex flex-col md:items-start">
          <h2
            data-displace="right"
            className="text-[11px] text-crt-phosphor/60 tracking-widest uppercase mb-3 font-mono will-change-transform"
          >
            [CREATIVE DIRECTION]
          </h2>
          <ul className="flex flex-col gap-3 w-full md:items-start">
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">HIROYUKI IMAISHI</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">SERIES DIRECTOR</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">YOH YOSHINARI</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">CHARACTER DESIGN</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">MASAHIKO OTSUKA</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">COMPOSITION</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">YOSHIKI USA</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">SCREENPLAY</span>
            </li>
          </ul>
        </div>
      </div>

      {/* SECTION C: CREDITS PAIR 02 - SOUNDTRACK & SCORE */}
      <div
        style={{ columnGap: `${BASE_COL_GAP}px` }}
        className="w-full grid grid-cols-1 md:grid-cols-2 gap-y-10 my-10 sm:my-16 text-xs sm:text-sm"
      >
        {/* Left Column: Music & Themes (Pushes LEFT) */}
        <div className="flex flex-col md:items-end">
          <h2
            data-displace="left"
            className="text-[11px] text-crt-phosphor/60 tracking-widest uppercase mb-3 font-mono will-change-transform"
          >
            [SOUNDTRACK &amp; SCORE]
          </h2>
          <ul className="flex flex-col gap-3 w-full md:items-end">
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">AKIRA YAMAOKA</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">ORIGINAL SCORE</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">MARCIN PRZYBYŁOWICZ</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">MUSIC DIRECTOR</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">ROSA WALTON</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">&ldquo;STAY AT YOUR HOUSE&rdquo;</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">FRANZ FERDINAND</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">&ldquo;THIS FFFIRE&rdquo; (OP)</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">DAWID PODSIADŁO</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">&ldquo;LET YOU DOWN&rdquo; (ED)</span>
            </li>
          </ul>
        </div>

        {/* Right Column: Key Voice Cast (Pushes RIGHT) */}
        <div className="flex flex-col md:items-start">
          <h2
            data-displace="right"
            className="text-[11px] text-crt-phosphor/60 tracking-widest uppercase mb-3 font-mono will-change-transform"
          >
            [PRINCIPAL CAST]
          </h2>
          <ul className="flex flex-col gap-3 w-full md:items-start">
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">DAVID MARTINEZ</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">KENN / ZACH AGUILAR</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">LUCY KUSHINADA</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">AOI YŪKI / EMI LO</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">REBECCA</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">TOMOYO KUROSAWA</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">MAINE</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">HIROKI TOUCHI</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">ADAM SMASHER</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">YŪKI MATSUYAMA</span>
            </li>
          </ul>
        </div>
      </div>

      {/* SECTION D: CREDITS PAIR 03 - NIGHT CITY REALM & SQUAD */}
      <div
        style={{ columnGap: `${BASE_COL_GAP}px` }}
        className="w-full grid grid-cols-1 md:grid-cols-2 gap-y-10 my-10 sm:my-16 text-xs sm:text-sm"
      >
        {/* Left Column: Locations (Pushes LEFT) */}
        <div className="flex flex-col md:items-end">
          <h2
            data-displace="left"
            className="text-[11px] text-crt-phosphor/60 tracking-widest uppercase mb-3 font-mono will-change-transform"
          >
            [NIGHT CITY RELAYS]
          </h2>
          <ul className="flex flex-col gap-3 w-full md:items-end">
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">SANTO DOMINGO</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">ARROYO MEGATOWER</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">WATSON &amp; PACIFICA</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">COMBAT CORRIDOR</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">ARASAKA TOWER</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">CORPO ROOFTOP</span>
            </li>
            <li
              data-displace="left"
              className="flex items-baseline justify-between md:justify-end gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">TYCHO BASIN</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">LUNAR DREAMS</span>
            </li>
          </ul>
        </div>

        {/* Right Column: Squad Alliances (Pushes RIGHT) */}
        <div className="flex flex-col md:items-start">
          <h2
            data-displace="right"
            className="text-[11px] text-crt-phosphor/60 tracking-widest uppercase mb-3 font-mono will-change-transform"
          >
            [EDGERUNNER LEGACY]
          </h2>
          <ul className="flex flex-col gap-3 w-full md:items-start">
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">DAVID &amp; LUCY</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">MOONLIT PROMISE</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">MAINE &amp; DORIO</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">SANTO SHIELD</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">REBECCA &amp; PILAR</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">CUSTOM GUNNERS</span>
            </li>
            <li
              data-displace="right"
              className="flex items-baseline justify-between md:justify-start gap-2 w-full will-change-transform"
            >
              <span className="font-bold text-white">KIWI &amp; FALCO</span>
              <span className="text-crt-phosphor/25 tracking-tighter hidden sm:inline">---------</span>
              <span className="text-crt-phosphor/70">NET &amp; GETAWAY</span>
            </li>
          </ul>
        </div>
      </div>

      {/* SECTION E: COMMEMORATIVE EPILOGUE & DEDICATION */}
      <div className="w-full max-w-xl text-center mt-12 sm:mt-24 pt-10 border-t border-crt-phosphor/20 flex flex-col items-center gap-3">
        <span className="text-[10px] text-crt-phosphor/40 tracking-widest uppercase">
          [EPILOGUE • NIGHT CITY 2076]
        </span>
        <blockquote className="text-xs sm:text-sm text-crt-phosphor/80 italic font-mono leading-relaxed max-w-md">
          &ldquo;I really want to stay at your house, and I hope it finds you well.&rdquo;
        </blockquote>
        <p className="text-[10px] sm:text-[11px] text-crt-phosphor/50 leading-relaxed font-mono max-w-md">
          A tribute archive honoring Studio TRIGGER and CD PROJEKT RED.
          Dedicated to every legend that burned out too bright in the dark skies of Santo Domingo.
        </p>
        <div className="text-[9px] text-crt-phosphor/30 tracking-wider pt-2">
          PAL HI-FI STEREO &bull; COLOR &bull; © 2026 CYBERPUNK EDGERUNNERS HOMAGE
        </div>

        <button
          type="button"
          onClick={() => {
            audio.playClick(0.9);
            onBack();
          }}
          className="mt-6 text-white hover:text-amber-400 font-bold tracking-wider transition-colors cursor-pointer text-xs py-1"
        >
          [ ← RETURN TO REELS / ESC ]
        </button>
      </div>
    </div>
  );
}

/**
 * Cyberpunk: Edgerunners Production Credits View.
 * 100% Faithful recreation of arcmarumo.com/profile:
 * - Upright physical VHS tape in dead center with 3D Y-axis spinning on scroll + mouse parallax
 * - Dynamic Obstacle Repulsion ("Teks Minggir"): As each credit line approaches the vertical zone
 *   of the center tape, it dynamically slides outward (-132px to the left, +132px to the right),
 *   creating an organic magnetic corridor around the cassette!
 * - Large editorial serif statement sweeping behind the tape
 * - Smooth exponential inertia scrolling engine with top & bottom CRT cathode beam fade
 */
export function ContactView({ onBack }: ContactViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reelRef = useRef<HTMLDivElement>(null);
  const setARef = useRef<HTMLDivElement>(null);
  const tapeRef = useRef<HTMLDivElement>(null);

  const mouseRef = useRef({ x: 0, y: 0 });
  const startLoopRef = useRef<() => void>(() => {});

  // Clean up legacy tweak HUD storage keys
  useEffect(() => {
    try {
      localStorage.removeItem("vhs_credits_tweak_settings");
      localStorage.removeItem("vhs_credits_hud_pos");
    } catch {}
  }, []);

  // Apply authentic CRT barrel distortion curvature
  useCrtBend(0.09, containerRef);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (window.innerWidth <= 1024) return;
    const { innerWidth, innerHeight } = window;
    const x = (e.clientX / innerWidth - 0.5) * 2;
    const y = (e.clientY / innerHeight - 0.5) * 2;
    mouseRef.current = { x, y };
    startLoopRef.current();
  }, []);

  // Native Arc Marumo Kinetic Engine with Seamless Infinite Looping (Option A)
  useEffect(() => {
    const container = containerRef.current;
    const reel = reelRef.current;
    const tape = tapeRef.current;
    if (!container || !reel) return;

    let targetY = 0;
    let currentY = 0;
    let prevCurrentY = 0;
    let totalScrollY = 0;
    let velocity = 0;
    let loopHeight = 0;
    let hasCompletedIntro = false;
    let lastTime = performance.now();
    let isPointerDown = false;
    let pointerLastY = 0;
    let pointerLastTime = 0;
    let dragDist = 0;
    let rafId = 0;
    let lines: DisplaceableLine[] = [];

    // Cached viewport/layout metrics (updated only on mount/resize)
    let enableRepulsion = window.innerWidth > 768;
    let topAnchor = INITIAL_TOP;
    let baseTapeHeight = 331;
    let initialScale = INITIAL_SCALE;
    let finalScale = FINAL_SCALE;
    let scrollThreshold = 360;
    let targetCenterShift = 0;

    const EASE = 13;

    const measure = () => {
      if (!container || !reel || !setARef.current) return;
      loopHeight = setARef.current.offsetHeight;

      const vw = window.innerWidth;
      const isDesktop = vw > 640;
      enableRepulsion = vw > 768;
      topAnchor = isDesktop ? INITIAL_TOP : 70;
      baseTapeHeight = isDesktop ? 331 : 286;
      initialScale = isDesktop ? INITIAL_SCALE : 0.36;
      finalScale = isDesktop ? FINAL_SCALE : 0.72;
      scrollThreshold = isDesktop ? 360 : 280;
      targetCenterShift = Math.max(
        0,
        container.clientHeight / 2 - topAnchor - (baseTapeHeight * finalScale) / 2
      );

      if (tape) {
        tape.style.top = `${topAnchor}px`;
      }

      // Cache all displaceable lines across both duplicated sets
      const elements = Array.from(reel.querySelectorAll<HTMLElement>("[data-displace]"));
      lines = elements.map((el) => {
        el.style.transform = "";
        let top = 0;
        let curr: HTMLElement | null = el;
        while (curr && curr !== reel) {
          top += curr.offsetTop;
          curr = curr.offsetParent as HTMLElement | null;
        }
        return {
          el,
          side: (el.getAttribute("data-displace") as "left" | "right") || "left",
          initialTop: top + el.offsetHeight / 2,
          displaced: false,
        };
      });

      render();
    };

    /**
     * Render vertical scroll position, 3D tape rotation,
     * dynamic scale expansion from top to center,
     * and dynamic magnetic obstacle repulsion for each line!
     */
    const render = () => {
      if (!reel) return;

      // 1. Move credits reel vertically
      reel.style.transform = `translate3d(0, ${-currentY.toFixed(1)}px, 0)`;

      // 2. Dynamic Tape Position & Scale (Option A: stays locked in center after intro)
      if (!hasCompletedIntro && currentY >= scrollThreshold) {
        hasCompletedIntro = true;
      }

      const tapeProgress = hasCompletedIntro
        ? 1
        : Math.min(1, Math.max(0, currentY / scrollThreshold));

      const ease = 1 - Math.pow(1 - tapeProgress, 3);
      const tapeScale = initialScale + ease * (finalScale - initialScale);
      const dy = targetCenterShift * ease;
      const tapeScreenY = topAnchor + (baseTapeHeight * tapeScale) / 2 + dy;

      if (tape) {
        // Continuous 3D rotation on scroll without jump on wrap
        let deltaY = currentY - prevCurrentY;
        if (loopHeight > 0) {
          while (deltaY < -loopHeight / 2) {
            deltaY += loopHeight;
          }
          while (deltaY > loopHeight / 2) {
            deltaY -= loopHeight;
          }
        }
        totalScrollY += deltaY;
        prevCurrentY = currentY;

        const spinY = totalScrollY * 0.24 + mouseRef.current.x * 6;
        const tiltX = -mouseRef.current.y * 5;

        tape.style.transform = `translate3d(-50%, ${dy.toFixed(
          1
        )}px, 0) perspective(1200px) rotateY(${spinY.toFixed(2)}deg) rotateX(${tiltX.toFixed(
          2
        )}deg) scale(${tapeScale.toFixed(3)})`;
      }

      // 3. Dynamic Obstacle Repulsion ("Teks Minggir")
      if (enableRepulsion) {
        const radius = (REPULSION_RADIUS / 1.05) * tapeScale;
        const maxDisplacement = REPULSION_PUSH * Math.min(1.2, tapeScale);
        const halfPiOverRadius = (Math.PI / 2) / radius;

        for (const item of lines) {
          const absDy = Math.abs(item.initialTop - currentY - tapeScreenY);

          if (absDy < radius) {
            const push = maxDisplacement * Math.cos(absDy * halfPiOverRadius);
            const shiftX = item.side === "left" ? -push : push;
            item.el.style.transform = `translate3d(${shiftX.toFixed(1)}px, 0, 0)`;
            item.displaced = true;
          } else if (item.displaced) {
            item.el.style.transform = "";
            item.displaced = false;
          }
        }
      } else {
        for (const item of lines) {
          if (item.displaced) {
            item.el.style.transform = "";
            item.displaced = false;
          }
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (!isPointerDown && Math.abs(velocity) > 0.08) {
        targetY += velocity * dt;
        velocity *= Math.exp(-3.8 * dt);
        if (!hasCompletedIntro && targetY < 0) {
          targetY = 0;
        }
      }

      const diff = targetY - currentY;
      if (Math.abs(diff) > 0.1) {
        currentY += diff * (1 - Math.exp(-EASE * dt));
      } else if (currentY !== targetY) {
        currentY = targetY;
      }

      // Seamless infinite loop wrap-around
      if (loopHeight > 0 && hasCompletedIntro) {
        while (currentY >= loopHeight) {
          currentY -= loopHeight;
          targetY -= loopHeight;
        }
        while (currentY < 0) {
          currentY += loopHeight;
          targetY += loopHeight;
        }
      }

      render();

      if (isPointerDown || Math.abs(diff) > 0.1 || Math.abs(velocity) > 0.08) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    startLoopRef.current = startLoop;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 38;
      else if (e.deltaMode === 2) delta *= container.clientHeight;

      targetY += delta * 0.95;
      if (!hasCompletedIntro && targetY < 0) {
        targetY = 0;
      }
      startLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("button")) {
        return;
      }
      isPointerDown = true;
      dragDist = 0;
      pointerLastY = e.clientY;
      pointerLastTime = performance.now();
      velocity = 0;
      startLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isPointerDown) return;
      const dy = e.clientY - pointerLastY;
      dragDist += Math.abs(dy);
      const now = performance.now();
      const dt = Math.max(1, now - pointerLastTime);

      velocity = (-dy / dt) * 1000;
      targetY -= dy;
      if (!hasCompletedIntro && targetY < 0) {
        targetY = 0;
      }
      currentY = targetY;

      // Wrap during active drag
      if (loopHeight > 0 && hasCompletedIntro) {
        while (currentY >= loopHeight) {
          currentY -= loopHeight;
          targetY -= loopHeight;
        }
        while (currentY < 0) {
          currentY += loopHeight;
          targetY += loopHeight;
        }
      }

      render();

      pointerLastY = e.clientY;
      pointerLastTime = now;
      startLoop();
    };

    const onPointerUp = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      if (Math.abs(velocity) > 50) {
        velocity = Math.max(-2800, Math.min(2800, velocity * 0.8));
      }
      startLoop();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        targetY += 280;
        startLoop();
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        targetY -= 280;
        if (!hasCompletedIntro && targetY < 0) {
          targetY = 0;
        }
        startLoop();
      } else if (e.key === "Home") {
        e.preventDefault();
        targetY = 0;
        startLoop();
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (dragDist > 6) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    measure();
    const resizeObserver = new ResizeObserver(() => measure());
    resizeObserver.observe(container);
    resizeObserver.observe(reel);

    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("click", onClickCapture, true);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      resizeObserver.disconnect();
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("click", onClickCapture, true);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="absolute inset-0 select-none font-mono text-crt-phosphor overflow-hidden cursor-grab active:cursor-grabbing"
      tabIndex={0}
    >
      {/* 1. TOP & BOTTOM CRT SCANLINE FADE MASK */}
      <div
        className="absolute inset-0 pointer-events-none z-10"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, transparent calc(var(--pj-top) - 15px), #000 calc(var(--pj-top) + 40px), #000 calc(100% - var(--pj-bottom) - 45px), transparent calc(100% - var(--pj-bottom) + 10px), transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, transparent calc(var(--pj-top) - 15px), #000 calc(var(--pj-top) + 40px), #000 calc(100% - var(--pj-bottom) - 45px), transparent calc(100% - var(--pj-bottom) + 10px), transparent 100%)",
        }}
      >
        {/* 2. VERTICAL ROLLING CREDITS REEL (DUAL BLOCK SEAMLESS LOOP) */}
        <div
          ref={reelRef}
          style={{ paddingTop: `var(--pj-top)` }}
          className="w-full max-w-5xl mx-auto px-6 sm:px-10 flex flex-col items-center will-change-transform"
        >
          <div ref={setARef} className="w-full flex flex-col items-center">
            <CreditsContent onBack={onBack} />
          </div>
          <div className="w-full flex flex-col items-center">
            <CreditsContent onBack={onBack} />
          </div>
        </div>
      </div>

      {/* 3. HERO PHYSICAL 3D VHS CASSETTE (CSS-anchored, live adjustable) */}
      <div
        ref={tapeRef}
        className="absolute left-1/2 pointer-events-none z-20 flex flex-col items-center justify-center opacity-95 [transform-style:preserve-3d] origin-top will-change-transform"
        style={{
          top: `${INITIAL_TOP}px`,
          transform: `translate3d(-50%, 0px, 0) perspective(1200px) rotateY(0deg) rotateX(0deg) scale(${INITIAL_SCALE})`,
        }}
      >
        {/* 3D Cassette Box Container with 18px Depth */}
        <div className="relative w-[190px] sm:w-[220px] aspect-[130/196] [transform-style:preserve-3d]">
          {/* A. Drop Shadow behind the tape (pre-baked radial gradient, 0 per-frame blur filter) */}
          <div
            className="absolute inset-0 rounded-sm pointer-events-none"
            style={{
              transform: "translateZ(-30px) scale(1.25)",
              background:
                "radial-gradient(ellipse at center, rgba(0, 0, 0, 0.88) 0%, rgba(0, 0, 0, 0.45) 55%, transparent 78%)",
            }}
          />

          {/* B. Front Face (Poster artwork) */}
          <div
            className="absolute inset-0 bg-[#0d0d10] rounded-sm border border-crt-phosphor/40 overflow-hidden shadow-[0_15px_35px_rgba(0,0,0,0.8)] [backface-visibility:hidden]"
            style={{ transform: "translateZ(9px)" }}
          >
            <img
              src="/tapes/edgerunners-credits-tape.webp"
              alt="Cyberpunk Edgerunners Home Video Cassette"
              className="w-full h-full object-cover rounded-sm"
            />
            {/* Subtle gloss lighting diagonal gradient */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/15 pointer-events-none" />
          </div>

          {/* C. Back Face */}
          <div
            className="absolute inset-0 bg-[#09090c] rounded-sm border border-crt-phosphor/20 overflow-hidden flex flex-col justify-between p-3.5 text-crt-phosphor/60 [backface-visibility:hidden]"
            style={{ transform: "rotateY(180deg) translateZ(9px)" }}
          >
            <div className="flex items-center justify-between text-[8px] uppercase tracking-widest text-crt-phosphor/40 font-mono">
              <span>NC-2076 • TRIG-CDPR</span>
              <span>VHS PAL</span>
            </div>
            <div className="text-center font-bit text-xs text-crt-phosphor/80 uppercase tracking-wider">
              CYBERPUNK EDGERUNNERS
            </div>
            <div className="text-[7px] text-crt-phosphor/40 font-mono text-center">
              PROPERTY OF NIGHT CITY BROADCAST &bull; STEREO HI-FI
            </div>
          </div>

          {/* D. Left Spine (Thickness) */}
          <div
            className="absolute top-0 bottom-0 left-[-9px] w-[18px] bg-[#121216] border-l border-crt-phosphor/40 border-r border-black/80 flex items-center justify-center overflow-hidden"
            style={{ transform: "rotateY(-90deg)" }}
          >
            <span
              className="text-[7px] text-crt-phosphor/60 font-mono tracking-widest uppercase whitespace-nowrap rotate-90"
              style={{ transformOrigin: "center" }}
            >
              EDGERUNNERS &bull; 2076
            </span>
          </div>

          {/* E. Right Spine (Thickness) */}
          <div
            className="absolute top-0 bottom-0 right-[-9px] w-[18px] bg-[#121216] border-r border-crt-phosphor/40 border-l border-black/80"
            style={{ transform: "rotateY(90deg)" }}
          />

          {/* F. Top Edge (Thickness) */}
          <div
            className="absolute top-[-9px] left-0 right-0 h-[18px] bg-[#18181f] border-t border-crt-phosphor/30 border-b border-black/80"
            style={{ transform: "rotateX(90deg)" }}
          />

          {/* G. Bottom Edge (Thickness) */}
          <div
            className="absolute bottom-[-9px] left-0 right-0 h-[18px] bg-[#0c0c10] border-b border-black border-t border-black/50"
            style={{ transform: "rotateX(-90deg)" }}
          />
        </div>
      </div>
    </div>
  );
}
