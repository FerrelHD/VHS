import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { VHS_METRICS } from "@/lib/math";

/**
 * Procedural VHS cassette shared by every tape on the deck.
 * Only the top edge ever leaves the sleeve, so all detail sits up there.
 */
const { TAPE } = VHS_METRICS;
const TOP = TAPE.h / 2;
const FACE = TAPE.t / 2;

const WINDOW = { w: 50, h: 32, y: TOP - 21, r: 7 };
const HUB = { x: 12.5, y: TOP - 17, r: 6 };
const CORNER = { w: 11, h: 26 };
const SCREW = { x: TAPE.w / 2 - 6.2, y: TOP - 7, r: 3.4 };

/** Rounded rectangle centered on (cx, cy), traced onto a shape or a hole. */
function roundedRect<T extends THREE.Path>(path: T, w: number, h: number, r: number, cx = 0, cy = 0) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  path.moveTo(x + r, y);
  path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  path.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  path.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

/** Extrudes a shape with a molded-plastic edge, keeping its outline and depth exact. */
function mold(shape: THREE.Shape, depth: number, bevel: number, z: number, curveSegments = 8) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments,
  }).translate(0, 0, z + bevel);
}

function disc(r: number, depth: number, x: number, y: number, z: number) {
  return new THREE.CylinderGeometry(r, r, depth, 40).rotateX(Math.PI / 2).translate(x, y, z);
}

function buildShell() {
  const body = roundedRect(new THREE.Shape(), TAPE.w, TAPE.h, 3);
  body.holes.push(roundedRect(new THREE.Path(), WINDOW.w, WINDOW.h, WINDOW.r, 0, WINDOW.y));
  const parts = [mold(body, TAPE.t, 0.8, -FACE)];

  for (const side of [-1, 1]) {
    // Raised corner block with a round screw well
    const cx = side * (TAPE.w / 2 - CORNER.w / 2 - 0.6);
    const corner = roundedRect(new THREE.Shape(), CORNER.w, CORNER.h, 2, cx, TOP - CORNER.h / 2 - 0.8);
    corner.holes.push(new THREE.Path().absarc(side * SCREW.x, SCREW.y, SCREW.r, 0, Math.PI * 2, false) as THREE.Path);
    parts.push(mold(corner, 1.5, 0.45, FACE - 0.2, 20));

    // Vertical grip ribs between the corner and the window
    for (let i = 0; i < 5; i++) {
      const rib = roundedRect(new THREE.Shape(), 1.3, 24, 0.5, side * (28.8 + i * 2.2), TOP - 15.5);
      parts.push(mold(rib, 1.3, 0.35, FACE - 0.2, 3));
    }
  }

  // Molded lip around the window
  const lip = roundedRect(new THREE.Shape(), WINDOW.w + 3, WINDOW.h + 3, WINDOW.r + 1.5, 0, WINDOW.y);
  lip.holes.push(roundedRect(new THREE.Path(), WINDOW.w, WINDOW.h, WINDOW.r, 0, WINDOW.y));
  parts.push(mold(lip, 1, 0.35, FACE - 0.2, 12));
  return mergeGeometries(parts);
}

/** Screw heads at the bottom of the corner wells. */
function buildScrews() {
  return mergeGeometries([-1, 1].map((side) => disc(2.5, 0.6, side * SCREW.x, SCREW.y, FACE + 0.1)));
}

/** Wound tape: a full supply reel and a smaller take-up reel. */
function buildSpools() {
  return mergeGeometries([disc(17, 2, -HUB.x, HUB.y, 0), disc(10.5, 2, HUB.x, HUB.y, 0)]);
}

/** Hub ring with six drive teeth pointing inward. */
function buildHub() {
  const shape = new THREE.Shape().absarc(0, 0, HUB.r, 0, Math.PI * 2, false) as THREE.Shape;
  const hole = new THREE.Path();
  const teeth = 6;
  const inner = HUB.r * 0.36;
  const outer = HUB.r * 0.68;
  const points: THREE.Vector2[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    for (const [r, t] of [
      [inner, a - 0.22],
      [inner, a + 0.22],
      [outer, a + 0.16],
      [outer, a + Math.PI / teeth],
      [outer, a + (Math.PI * 2) / teeth - 0.16],
    ]) {
      points.push(new THREE.Vector2(Math.cos(t) * r, Math.sin(t) * r));
    }
  }
  hole.setFromPoints(points).closePath();
  shape.holes.push(hole);
  return mold(shape, 1.6, 0.3, 0, 32);
}

export const CASSETTE = {
  shell: buildShell(),
  screws: buildScrews(),
  well: new THREE.PlaneGeometry(WINDOW.w + 4, WINDOW.h + 4).translate(0, WINDOW.y, -2),
  spools: buildSpools(),
  hub: buildHub(),
  hubPositions: [
    [-HUB.x, HUB.y, 1],
    [HUB.x, HUB.y, 1],
  ] as [number, number, number][],
  glass: new THREE.ShapeGeometry(
    roundedRect(new THREE.Shape(), WINDOW.w, WINDOW.h, WINDOW.r, 0, WINDOW.y),
    12
  ).translate(0, 0, FACE - 0.7),
};

export const CASSETTE_MATERIALS = {
  shell: new THREE.MeshStandardMaterial({ color: 0x2c2d31, roughness: 0.5, metalness: 0.08 }),
  screws: new THREE.MeshStandardMaterial({ color: 0x3a3b40, roughness: 0.4, metalness: 0.3 }),
  well: new THREE.MeshBasicMaterial({ color: 0x050506 }),
  spools: new THREE.MeshStandardMaterial({ color: 0x1c1512, roughness: 0.4 }),
  hub: new THREE.MeshStandardMaterial({ color: 0xc9c5bb, roughness: 0.6 }),
  // Smoked acrylic: the reels only read as soft silhouettes behind it
  glass: new THREE.MeshStandardMaterial({
    color: 0x8b8b8d,
    roughness: 0.35,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  }),
};
