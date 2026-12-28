"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { TAPE_PROJECTS, TapeProject } from "@/data/tapes";
import { DECK_CAMERA_FOV, VHS_METRICS, expDecay, frameTape } from "@/lib/math";
import { audio } from "@/lib/audio";
import { TapeMesh, CarouselSharedState } from "./TapeMesh";
import { BentPostProcessing } from "./BentPostProcessing";

/** Pointer travel in px below which a press still counts as a click. */
const CLICK_SLOP = 6;

interface TapeDeckProps {
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onOpenProject: (tape: TapeProject) => void;
  intro?: boolean;
  onReady?: () => void;
  onCardsEntered?: () => void;
  active?: boolean;
  /** HUD blocks above and below the active tape; the camera frames the tape between them. */
  headerRef: React.RefObject<HTMLElement | null>;
  subtitleRef: React.RefObject<HTMLElement | null>;
}

function TapeCarousel({
  targetOffsetRef,
  currentIndex,
  onSelectTape,
  onSlotCrossed,
  intro = true,
  active = true,
  mouseRef,
  isDraggingRef,
  onCardsEntered,
  onActivityChange,
}: {
  targetOffsetRef: React.RefObject<number>;
  currentIndex: number;
  onSelectTape: (index: number) => void;
  onSlotCrossed?: (index: number) => void;
  intro?: boolean;
  active?: boolean;
  mouseRef: React.RefObject<{ x: number; y: number }>;
  isDraggingRef: React.RefObject<boolean>;
  onCardsEntered?: () => void;
  onActivityChange?: (isActive: boolean) => void;
}) {
  const sharedStateRef = useRef<CarouselSharedState>({
    currentOffset: currentIndex * VHS_METRICS.SLOT_SPACING,
    enterProgress: 0,
    velocity: 0,
    squash: 0,
    tilt: { x: 0, y: 0 },
  });

  const prevOffsetRef = useRef(currentIndex * VHS_METRICS.SLOT_SPACING);
  const enteredCalledRef = useRef(false);
  const lastSlotRef = useRef(currentIndex);
  const stillStartTimeRef = useRef(performance.now());
  const isIdleSignaledRef = useRef(false);

  // Keep slot tracker aligned when index changes externally while deck is inactive
  useEffect(() => {
    if (!active) {
      lastSlotRef.current = currentIndex;
    }
  }, [active, currentIndex]);

  useFrame((_, delta) => {
    const dt = Math.min(0.1, delta);
    const state = sharedStateRef.current;

    // 1. Enter progress (Smooth 0.85s physical glide)
    if (intro) {
      state.enterProgress = Math.min(1, state.enterProgress + dt / 0.85);
      if (state.enterProgress >= 0.92 && !enteredCalledRef.current) {
        enteredCalledRef.current = true;
        setTimeout(() => onCardsEntered?.(), 0);
      }
    } else {
      state.enterProgress = 0;
      enteredCalledRef.current = false;
    }

    // 2. Position exponential decay & physics tracking
    const targetOffset = targetOffsetRef.current ?? 0;
    const prev = state.currentOffset;
    const next = expDecay(prev, targetOffset, isDraggingRef.current ? 26 : 14, dt);
    state.currentOffset = next;

    // 3. Velocity tracking
    const rawVel = dt > 0 ? (next - prevOffsetRef.current) / dt : 0;
    prevOffsetRef.current = next;
    state.velocity = expDecay(state.velocity, rawVel, 10, dt);

    // 4. Dynamic squash & depth compression during fast spin
    const targetSquash = Math.min(1, Math.abs(state.velocity) / 2400 + (isDraggingRef.current ? 0.2 : 0));
    state.squash = expDecay(state.squash, targetSquash, targetSquash > state.squash ? 8 : 3.5, dt);

    // 5. Mouse Parallax Tilt
    const targetMouse = mouseRef.current || { x: 0, y: 0 };
    state.tilt.x = expDecay(state.tilt.x, targetMouse.x, 2.5, dt);
    state.tilt.y = expDecay(state.tilt.y, targetMouse.y, 2.5, dt);

    // 6. Slot traversal check for tactile clicks and subtitle updates
    const N = TAPE_PROJECTS.length;
    const approxSlot = Math.round(next / VHS_METRICS.SLOT_SPACING);
    const approxIndex = ((approxSlot % N) + N) % N;
    if (approxIndex !== lastSlotRef.current) {
      lastSlotRef.current = approxIndex;
      onSlotCrossed?.(approxIndex);
    }

    // 7. Motion & Activity check for Idle Sleep mode (0% GPU when still)
    const isMoving =
      (intro && state.enterProgress < 0.999) ||
      Boolean(isDraggingRef.current) ||
      Math.abs(next - targetOffset) > 0.08 ||
      Math.abs(state.velocity) > 0.8 ||
      Math.abs(state.squash) > 0.005 ||
      Math.abs(targetMouse.x - state.tilt.x) > 0.01 ||
      Math.abs(targetMouse.y - state.tilt.y) > 0.01;

    const now = performance.now();
    if (isMoving) {
      stillStartTimeRef.current = now;
      if (isIdleSignaledRef.current) {
        isIdleSignaledRef.current = false;
        onActivityChange?.(true);
      }
    } else {
      if (!isIdleSignaledRef.current && now - stillStartTimeRef.current > 750) {
        isIdleSignaledRef.current = true;
        onActivityChange?.(false);
      }
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Authentic CRT Studio Lighting */}
      <ambientLight intensity={0.65} color="#ece9e1" />
      <directionalLight position={[0, 220, 420]} intensity={2.2} color="#ffffff" />
      <pointLight position={[0, 50, 260]} intensity={1.2} color="#f5f0e6" distance={750} />
      <pointLight position={[0, -160, -100]} intensity={0.5} color="#38bdf8" distance={600} />

      {TAPE_PROJECTS.map((tape, idx) => (
        <TapeMesh
          key={tape.id}
          tape={tape}
          index={idx}
          isSelected={idx === currentIndex}
          onSelect={onSelectTape}
          stateRef={sharedStateRef}
        />
      ))}
    </group>
  );
}

/**
 * Frames the active tape (sleeve + peeking cassette) in the gap between the header and the
 * subtitle, pulling the camera back when that gap is too short for the default size.
 * On narrow portrait screens the default is further back so adjacent cards still peek in.
 */
function ResponsiveDeckCamera({
  active,
  headerRef,
  subtitleRef,
}: Pick<TapeDeckProps, "active" | "headerRef" | "subtitleRef">) {
  const { camera, size, gl, invalidate } = useThree();

  useEffect(() => {
    // The subtitle is only mounted in deck view; keep the last framing elsewhere
    if (!active || !headerRef.current || !subtitleRef.current) return;

    const canvas = gl.domElement.getBoundingClientRect();
    const top = headerRef.current.getBoundingClientRect().bottom - canvas.top;
    const bottom = subtitleRef.current.getBoundingClientRect().top - canvas.top;
    const aspect = size.width / Math.max(1, size.height);
    const baseZ =
      aspect < 1 ? Math.min(840, Math.max(620, 620 / Math.max(0.68, aspect * 1.35))) : 620;

    const { z, y } = frameTape(size.height, top, bottom, baseZ);
    camera.position.set(0, y, z);
    camera.updateProjectionMatrix();
    invalidate();
  }, [active, camera, gl, headerRef, invalidate, size.width, size.height, subtitleRef]);

  return null;
}

export function TapeDeck({
  currentIndex,
  onIndexChange,
  onOpenProject,
  intro = true,
  onReady,
  onCardsEntered,
  active = true,
  headerRef,
  subtitleRef,
}: TapeDeckProps) {
  const targetOffsetRef = useRef(currentIndex * VHS_METRICS.SLOT_SPACING);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, time: 0, offset: 0 });
  const dragDistanceRef = useRef(0);
  const dragVelocityRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const wheelLockRef = useRef(false);
  const wheelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const [isIdle, setIsIdle] = useState(false);

  const wakeUp = useCallback(() => {
    setIsIdle((prev) => (prev ? false : prev));
  }, []);

  const handleActivityChange = useCallback((activeState: boolean) => {
    setIsIdle(!activeState);
  }, []);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    return () => {
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, []);

  const snapToSlot = useCallback(
    (slot: number) => {
      wakeUp();
      const N = TAPE_PROJECTS.length;
      const newOffset = slot * VHS_METRICS.SLOT_SPACING;
      const normalizedIndex = ((slot % N) + N) % N;
      targetOffsetRef.current = newOffset;
      onIndexChange(normalizedIndex);
      audio.playSnap();
    },
    [onIndexChange, wakeUp]
  );

  // Sync external index changes (shortest circular path)
  useEffect(() => {
    wakeUp();
    const N = TAPE_PROJECTS.length;
    const currentSlot = Math.round(targetOffsetRef.current / VHS_METRICS.SLOT_SPACING);
    const currentNorm = ((currentSlot % N) + N) % N;
    let diff = currentIndex - currentNorm;
    if (diff > N / 2) diff -= N;
    if (diff < -N / 2) diff += N;
    if (diff !== 0) {
      targetOffsetRef.current = (currentSlot + diff) * VHS_METRICS.SLOT_SPACING;
    }
  }, [currentIndex, wakeUp]);

  useEffect(() => {
    if (active) wakeUp();
  }, [intro, active, wakeUp]);

  // Keyboard navigation (Endless Left / Right, only when deck is active)
  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(target?.closest("button, a, input, select, textarea"));

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        wakeUp();
        const currentSlot = Math.round(targetOffsetRef.current / VHS_METRICS.SLOT_SPACING);
        snapToSlot(currentSlot - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        wakeUp();
        const currentSlot = Math.round(targetOffsetRef.current / VHS_METRICS.SLOT_SPACING);
        snapToSlot(currentSlot + 1);
      } else if ((e.key === "Enter" || e.key === " ") && !isInteractive) {
        e.preventDefault();
        onOpenProject(TAPE_PROJECTS[currentIndex]);
      } else if (!isInteractive && !e.metaKey && !e.ctrlKey && !e.altKey && /^[0-9]$/.test(e.key)) {
        const targetIdx = e.key === "0" ? 9 : Number(e.key) - 1;
        if (targetIdx < TAPE_PROJECTS.length) {
          e.preventDefault();
          wakeUp();
          const N = TAPE_PROJECTS.length;
          const currentSlot = Math.round(targetOffsetRef.current / VHS_METRICS.SLOT_SPACING);
          const currentNorm = ((currentSlot % N) + N) % N;
          let diff = targetIdx - currentNorm;
          if (diff > N / 2) diff -= N;
          if (diff < -N / 2) diff += N;
          snapToSlot(currentSlot + diff);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [active, currentIndex, snapToSlot, onOpenProject, wakeUp]);

  // Mouse Wheel navigation on the 3D Carousel (Infinite Looping)
  const handleWheel = (e: React.WheelEvent) => {
    wakeUp();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 25) return;
    if (wheelLockRef.current) return;

    wheelLockRef.current = true;
    const currentSlot = Math.round(targetOffsetRef.current / VHS_METRICS.SLOT_SPACING);
    if (delta > 0) {
      snapToSlot(currentSlot + 1);
    } else {
      snapToSlot(currentSlot - 1);
    }

    if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    wheelTimerRef.current = setTimeout(() => {
      wheelLockRef.current = false;
    }, 240);
  };

  // Pointer drag interactions & Mouse Parallax Tracking
  const handlePointerDown = (e: React.PointerEvent) => {
    wakeUp();
    const now = performance.now();
    isDraggingRef.current = true;
    dragDistanceRef.current = 0;
    dragStartRef.current = {
      x: e.clientX,
      time: now,
      offset: targetOffsetRef.current,
    };
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;
    dragVelocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    wakeUp();
    // 1. Update normalized mouse coordinates for 3D parallax tilt [-1, 1]
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      mouseRef.current = {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: -(((e.clientY - rect.top) / rect.height) * 2 - 1),
      };
    }

    // 2. Continuous drag physics (0 React re-renders during motion)
    if (!isDraggingRef.current) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    const dx = e.clientX - lastXRef.current;
    dragDistanceRef.current += Math.abs(dx);

    // Capture only once this is a real drag: capturing on press would retarget the click
    // away from the canvas and tapes could never be selected
    const container = containerRef.current;
    if (container && dragDistanceRef.current > CLICK_SLOP && !container.hasPointerCapture(e.pointerId)) {
      try {
        container.setPointerCapture(e.pointerId);
      } catch {
        // Pointer capture unsupported or unavailable
      }
    }
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;

    // Instant velocity in px/sec with smoothing
    const instantVelocity = (-dx / dt) * 1000;
    dragVelocityRef.current = 0.55 * dragVelocityRef.current + 0.45 * instantVelocity;

    const totalDx = e.clientX - dragStartRef.current.x;
    targetOffsetRef.current = dragStartRef.current.offset - totalDx * 1.18;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    wakeUp();
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    try {
      if (containerRef.current?.hasPointerCapture(e.pointerId)) {
        containerRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Capture already released
    }

    // Apply luxurious momentum fling based on release speed (Arc Marumo physics)
    const fling = Math.max(-3600, Math.min(3600, dragVelocityRef.current * 0.26));
    const projectedOffset = targetOffsetRef.current + fling;
    const targetSlot = Math.round(projectedOffset / VHS_METRICS.SLOT_SPACING);
    snapToSlot(targetSlot);
  };

  const handleSelectTape = useCallback(
    (idx: number) => {
      if (dragDistanceRef.current > CLICK_SLOP) return;
      wakeUp();
      const N = TAPE_PROJECTS.length;
      const currentSlot = Math.round(targetOffsetRef.current / VHS_METRICS.SLOT_SPACING);
      const currentNorm = ((currentSlot % N) + N) % N;
      let diff = idx - currentNorm;
      if (diff > N / 2) diff -= N;
      if (diff < -N / 2) diff += N;
      const targetSlot = currentSlot + diff;

      if (diff === 0) {
        onOpenProject(TAPE_PROJECTS[idx]);
      } else {
        snapToSlot(targetSlot);
      }
    },
    [onOpenProject, snapToSlot, wakeUp]
  );

  const handleSlotCrossed = useCallback(
    (normalizedIndex: number) => {
      onIndexChange(normalizedIndex);
      audio.playClick(0.65);
    },
    [onIndexChange]
  );

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing select-none touch-none"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <Canvas
        camera={{ position: [0, 0, 620], fov: DECK_CAMERA_FOV, near: 10, far: 3000 }}
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: "high-performance",
        }}
        dpr={[1, 1.35]}
        frameloop={active ? (isIdle ? "demand" : "always") : "never"}
      >
        <ResponsiveDeckCamera active={active} headerRef={headerRef} subtitleRef={subtitleRef} />
        <TapeCarousel
          targetOffsetRef={targetOffsetRef}
          currentIndex={currentIndex}
          intro={intro}
          active={active}
          mouseRef={mouseRef}
          isDraggingRef={isDraggingRef}
          onSelectTape={handleSelectTape}
          onSlotCrossed={handleSlotCrossed}
          onCardsEntered={onCardsEntered}
          onActivityChange={handleActivityChange}
        />

        {/* The CRT Optical Barrel Distortion Post-Processing Pass */}
        <BentPostProcessing paused={!active} />
      </Canvas>
    </div>
  );
}
