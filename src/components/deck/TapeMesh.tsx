"use client";

import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { TapeProject, TAPE_PROJECTS } from "@/data/tapes";
import { onArc, VHS_METRICS, smoothEntranceEase } from "@/lib/math";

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
  if (tape.id === "araki-art" || tape.id === "ferrel-portfolio") return "editorial";
  if (tape.id === "tactiq") return "cyber";
  if (tape.id === "student-life") return "swiss";
  if (tape.id === "gunung-gede" || tape.id === "nusantara-observatory") return "expedition";

  if (tape.categoryFilter === "ml") return "cyber";
  if (tape.categoryFilter === "games") return "arcade";
  if (tape.categoryFilter === "creative") return "editorial";
  return "swiss";
}

// 1. Shared static geometries (allocated once at module level, 0 duplicate allocations)
const SHARED_CASE_GEOMETRY = new THREE.BoxGeometry(
  VHS_METRICS.CASE.w,
  VHS_METRICS.CASE.h,
  VHS_METRICS.CASE.t
);
const SHARED_TAPE_GEOMETRY = new THREE.BoxGeometry(
  VHS_METRICS.TAPE.w,
  VHS_METRICS.TAPE.h,
  VHS_METRICS.TAPE.t
);
const EMPTY_SLEEVE_MATERIAL = new THREE.MeshBasicMaterial({ visible: false });

// 2. Singleton Cassette Materials & Textures (4 WebGL textures total instead of 40)
let sharedCassetteMaterials: THREE.Material[] | null = null;

function getSharedCassetteMaterials(): THREE.Material[] {
  if (sharedCassetteMaterials) return sharedCassetteMaterials;

  const loader = new THREE.TextureLoader();

  const cFront = loader.load("/tapes/vhs-cassette-front.webp");
  cFront.colorSpace = THREE.SRGBColorSpace;
  cFront.anisotropy = 4;
  cFront.minFilter = THREE.LinearMipmapLinearFilter;
  cFront.magFilter = THREE.LinearFilter;
  cFront.generateMipmaps = true;

  const cNormal = loader.load("/tapes/vhs-cassette-normal.webp");
  cNormal.anisotropy = 4;
  cNormal.minFilter = THREE.LinearMipmapLinearFilter;
  cNormal.magFilter = THREE.LinearFilter;
  cNormal.generateMipmaps = true;

  const cRough = loader.load("/tapes/vhs-cassette-roughness.webp");
  cRough.anisotropy = 2;
  cRough.minFilter = THREE.LinearMipmapLinearFilter;
  cRough.generateMipmaps = true;

  const cTop = loader.load("/tapes/vhs-cassette-top.webp");
  cTop.colorSpace = THREE.SRGBColorSpace;
  cTop.anisotropy = 4;
  cTop.minFilter = THREE.LinearMipmapLinearFilter;
  cTop.magFilter = THREE.LinearFilter;
  cTop.generateMipmaps = true;

  const plasticSide = new THREE.MeshStandardMaterial({
    color: 0x14161c,
    roughness: 0.78,
    metalness: 0.1,
  });
  const plasticTop = new THREE.MeshStandardMaterial({
    map: cTop,
    roughness: 0.72,
    metalness: 0.12,
  });
  const plasticFront = new THREE.MeshPhysicalMaterial({
    map: cFront,
    normalMap: cNormal,
    normalScale: new THREE.Vector2(1.8, 1.8),
    roughnessMap: cRough,
    roughness: 0.65,
    metalness: 0.14,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
    reflectivity: 0.5,
  });

  sharedCassetteMaterials = [
    plasticSide,  // +x (right edge)
    plasticSide,  // -x (left edge)
    plasticTop,   // +y (top hinge face)
    plasticSide,  // -y (bottom)
    plasticFront, // +z (front face showing window, reel, ribs, screws)
    plasticFront, // -z (back face)
  ];

  return sharedCassetteMaterials;
}

export const TapeMesh = memo(function TapeMesh({
  tape,
  index,
  isSelected,
  onSelect,
  stateRef,
}: TapeMeshProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const cassetteMeshRef = useRef<THREE.Mesh | null>(null);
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

  // 3. Shared Cassette Body Materials (Singleton reference)
  const cassetteMaterials = useMemo(() => {
    if (typeof window === "undefined") return [];
    return getSharedCassetteMaterials();
  }, []);

  // Direct Hardware Frame-Rate Independent Animation Loop (0 React re-renders)
  useFrame((_, delta) => {
    const group = groupRef.current;
    const cassette = cassetteMeshRef.current;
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
    const baseY = 24;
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
      <mesh
        ref={cassetteMeshRef}
        geometry={SHARED_TAPE_GEOMETRY}
        visible={isSelected}
        material={cassetteMaterials}
      />

      {/* 2. Outer Cardboard Sleeve (Vertical Portrait) */}
      <mesh
        ref={sleeveMeshRef}
        geometry={SHARED_CASE_GEOMETRY}
        material={EMPTY_SLEEVE_MATERIAL}
      />
    </group>
  );
});
