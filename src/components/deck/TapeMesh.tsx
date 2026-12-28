"use client";

import { memo, useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { TapeProject, TAPE_PROJECTS } from "@/data/tapes";
import { onArc, VHS_METRICS, smoothEntranceEase } from "@/lib/math";
import { CASSETTE, CASSETTE_MATERIALS } from "./cassetteModel";

export interface CarouselSharedState {
  currentOffset: number;
  enterProgress: number;
  velocity: number;
  squash: number;
  tilt: { x: number; y: number };
}

interface TapeMeshProps {
  tape: TapeProject;
  index: number;
  isSelected: boolean;
  onSelect: (index: number) => void;
  stateRef: React.RefObject<CarouselSharedState>;
}

export type SleeveArchetype =
  | "editorial"
  | "cyber"
  | "swiss"
  | "expedition"
  | "arcade"
  | "eco";

export function getSleeveArchetype(tape: TapeProject): SleeveArchetype {
  if (tape.categoryFilter === "act-1") return "editorial";
  if (tape.categoryFilter === "act-2") return "cyber";
  if (tape.categoryFilter === "act-3") return "swiss";
  return "editorial";
}

// Shared sleeve geometry (allocated once at module level)
const SHARED_CASE_GEOMETRY = new THREE.BoxGeometry(
  VHS_METRICS.CASE.w,
  VHS_METRICS.CASE.h,
  VHS_METRICS.CASE.t
);
const EMPTY_SLEEVE_MATERIAL = new THREE.MeshBasicMaterial({ visible: false });

// Reel rotation per unit of carousel travel and of cassette slide
const REEL_SPIN = { travel: 0.02, peek: 0.1 };

export const TapeMesh = memo(function TapeMesh({
  tape,
  index,
  isSelected,
  onSelect,
  stateRef,
}: TapeMeshProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const cassetteRef = useRef<THREE.Group | null>(null);
  const hubRefs = useRef<(THREE.Mesh | null)[]>([]);
  const sleeveMeshRef = useRef<THREE.Mesh | null>(null);
  const currentPeekRef = useRef(isSelected ? VHS_METRICS.PEEK : VHS_METRICS.PEEK_IDLE);
  const lastPeekRef = useRef(currentPeekRef.current);
  const lastShadeRef = useRef(-1);

  // Dynamic front cover material reference for phosphor lighting adjustments
  const frontMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const spineMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  // Load sleeve textures and build materials inside useEffect for React StrictMode safety and clean disposal
  useEffect(() => {
    const sleeveMesh = sleeveMeshRef.current;
    if (!sleeveMesh) return;

    const loader = new THREE.TextureLoader();
    const v = tape.wearSeed || 1;

    const frontTexture = loader.load(`/tapes/${tape.id}-front.webp?v=${v}`);
    frontTexture.colorSpace = THREE.SRGBColorSpace;
    frontTexture.anisotropy = 4;
    frontTexture.minFilter = THREE.LinearMipmapLinearFilter;
    frontTexture.magFilter = THREE.LinearFilter;
    frontTexture.generateMipmaps = true;

    const spineTexture = loader.load(`/tapes/${tape.id}-spine.webp?v=${v}`);
    spineTexture.colorSpace = THREE.SRGBColorSpace;
    spineTexture.anisotropy = 4;
    spineTexture.minFilter = THREE.LinearMipmapLinearFilter;
    spineTexture.magFilter = THREE.LinearFilter;
    spineTexture.generateMipmaps = true;

    const sideMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(tape.color),
      roughness: 0.85,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      map: spineTexture,
      roughness: 0.65,
      metalness: 0.05,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTexture,
      roughness: 0.6,
      metalness: 0.08,
    });
    // Top opening: dark hollow inside cardboard
    const topMat = new THREE.MeshBasicMaterial({ color: 0x050505 });

    frontMatRef.current = frontMat;
    spineMatRef.current = spineMat;
    lastShadeRef.current = -1;
    sleeveMesh.material = [
      spineMat, // +x (right spine)
      spineMat, // -x (left spine)
      topMat,   // +y (top hollow opening)
      sideMat,  // -y (bottom)
      frontMat, // +z (front cover)
      frontMat, // -z (back cover)
    ];

    return () => {
      frontMatRef.current = null;
      spineMatRef.current = null;
      sleeveMesh.material = EMPTY_SLEEVE_MATERIAL;
      frontTexture.dispose();
      spineTexture.dispose();
      sideMat.dispose();
      spineMat.dispose();
      frontMat.dispose();
      topMat.dispose();
    };
  }, [tape.id, tape.wearSeed, tape.color]);

  // Direct Hardware Frame-Rate Independent Animation Loop (0 React re-renders)
  useFrame((_, delta) => {
    const group = groupRef.current;
    const cassette = cassetteRef.current;
    const state = stateRef.current;
    if (!group || !cassette || !state) return;

    const dt = Math.min(delta, 0.05);
    const M = state.enterProgress;

    const N = TAPE_PROJECTS.length;
    const loopPeriod = N * VHS_METRICS.SLOT_SPACING;
    const halfPeriod = loopPeriod / 2;

    // 1. Linear distance from active center slot with circular wrapping (Infinite Looping)
    const tapeLinearPos = index * VHS_METRICS.SLOT_SPACING;
    const rawOffset = tapeLinearPos - state.currentOffset;
    let offset = ((rawOffset + halfPeriod) % loopPeriod);
    if (offset < 0) offset += loopPeriod;
    offset -= halfPeriod;

    const distUnits = Math.abs(offset) / VHS_METRICS.SLOT_SPACING;

    // 2. Frustum Culling & Entrance Visibility (Zero pop-in before animation starts)
    const easeM = smoothEntranceEase(M);
    if (distUnits > 3.4 || easeM <= 0.0001) {
      group.visible = false;
      return;
    }
    group.visible = true;

    // 3. Cylindrical Arc Positioning (Ultra-smooth physical entrance)
    const arc = onArc(offset, VHS_METRICS.ARC_RADIUS);
    const baseY = VHS_METRICS.BASE_Y;
    const riseY = (1 - easeM) * 380; // Starts 380 units below, completely hidden outside screen
    const pushZ = Math.abs(offset) * 0.045 * state.squash;

    group.position.set(arc.x, baseY - riseY, -arc.dropZ - pushZ);

    // 4. 3D Physical Swoop Tilt + Velocity Banking + Mouse Parallax
    const isCenter = Math.max(0, 1 - distUnits);
    const tiltX = -0.32 * (1 - easeM) - 0.38 * state.squash - 0.16 * state.tilt.y * isCenter;
    const bankY = Math.max(-0.45, Math.min(0.45, -0.00014 * state.velocity)) + 0.22 * state.tilt.x * isCenter;

    group.rotation.set(tiltX, arc.rotationY + bankY, 0);

    // 5. Cassette Peek Animation (Slides out gracefully once sleeve reaches resting position)
    const shouldPeek = isSelected && easeM > 0.65;
    const targetPeek = shouldPeek ? VHS_METRICS.PEEK : VHS_METRICS.PEEK_IDLE;
    currentPeekRef.current += (targetPeek - currentPeekRef.current) * (1 - Math.exp(-9 * dt));
    if (Math.abs(currentPeekRef.current - lastPeekRef.current) > 0.01) {
      cassette.position.y = currentPeekRef.current;
      lastPeekRef.current = currentPeekRef.current;
    }
    cassette.visible = isSelected || currentPeekRef.current > 0.5;

    // Reels turn with the carousel and the slide, so they come to rest when the deck does
    if (cassette.visible) {
      const spin =
        state.currentOffset * REEL_SPIN.travel + currentPeekRef.current * REEL_SPIN.peek;
      for (const hub of hubRefs.current) if (hub) hub.rotation.z = -spin;
    }

    // 6. Dynamic Phosphor Smoothstep Lighting Falloff & Entrance Fade-In
    const litFactor = Math.max(0, 1 - distUnits / 1.75);
    const lit = litFactor * litFactor * (3 - 2 * litFactor) * easeM;
    const ambientFade = Math.min(1, easeM * 2.5); // Fades in smoothly from deep shadows
    const shade = 0.25 * ambientFade + 0.75 * lit;

    if (Math.abs(shade - lastShadeRef.current) > 0.002) {
      lastShadeRef.current = shade;
      if (frontMatRef.current) {
        frontMatRef.current.color.setRGB(shade, shade, shade);
      }
      if (spineMatRef.current) {
        spineMatRef.current.color.setRGB(shade, shade, shade);
      }
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(index);
      }}
    >
      {/* 1. Inner VHS Cassette (Slides out smoothly when selected, hidden when idle) */}
      <group ref={cassetteRef} visible={isSelected}>
        <mesh geometry={CASSETTE.shell} material={CASSETTE_MATERIALS.shell} />
        <mesh geometry={CASSETTE.screws} material={CASSETTE_MATERIALS.screws} />
        <mesh geometry={CASSETTE.well} material={CASSETTE_MATERIALS.well} />
        <mesh geometry={CASSETTE.spools} material={CASSETTE_MATERIALS.spools} />
        {CASSETTE.hubPositions.map((position, i) => (
          <mesh
            key={i}
            ref={(el) => {
              hubRefs.current[i] = el;
            }}
            geometry={CASSETTE.hub}
            material={CASSETTE_MATERIALS.hub}
            position={position}
          />
        ))}
        <mesh geometry={CASSETTE.glass} material={CASSETTE_MATERIALS.glass} />
      </group>

      {/* 2. Outer Cardboard Sleeve (Vertical Portrait) */}
      <mesh
        ref={sleeveMeshRef}
        geometry={SHARED_CASE_GEOMETRY}
        material={EMPTY_SLEEVE_MATERIAL}
      />
    </group>
  );
});
