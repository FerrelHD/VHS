export const CRT_CONSTANTS = {
  K: 0.07, // Subtle, refined optical curvature matching Sony Trinitron PVM
  ZOOM: 0.935, // UV scale (<1 magnifies) so the bent image still covers the pillowed corners
  FADE: 0.06, // Gentle edge vignette fade
  SCANLINE_SPACING: 3, // Spacing between scanlines in px
  SCANLINE_COLOR: "rgba(0, 0, 0, 0.28)",
};

/**
 * Millimetric physical metrics for vertical portrait VHS sleeves & tape cassettes.
 * Slim cardboard sleeve profile matching authentic Arc Marumo reference (14mm case, 10mm cassette).
 */
export const VHS_METRICS = {
  CASE: { w: 130, h: 196, t: 14 },
  TAPE: { w: 106, h: 185, t: 10 },
  PEEK: 28, // Exposes the corner screws, grip ribs and the top of the smoked window
  PEEK_IDLE: 0, // Fully tucked inside sleeve when unselected
  BASE_Y: 24, // Resting height of the sleeve center
  ARC_RADIUS: 900, // Radius of the tape carousel cylinder in 3D units
  SLOT_SPACING: 210, // Distance between consecutive vertical tapes along the arc
};

/**
 * Calculates 3D position and rotation on a cylindrical arc.
 */
export function onArc(offset: number, arcRadius = VHS_METRICS.ARC_RADIUS) {
  const angle = offset / arcRadius;
  return {
    x: arcRadius * Math.sin(angle),
    dropZ: arcRadius * (1 - Math.cos(angle)),
    rotationY: angle,
  };
}

export const DECK_CAMERA_FOV = 38;

/**
 * Camera distance and height that fit the active tape between two canvas pixel rows.
 * Never moves closer than `minZ`.
 */
export function frameTape(canvasHeight: number, topPx: number, bottomPx: number, minZ: number) {
  const { CASE, TAPE, PEEK, BASE_Y } = VHS_METRICS;
  const tapeTop = BASE_Y + PEEK + TAPE.h / 2;
  const tapeBottom = BASE_Y - CASE.h / 2;
  topPx += canvasHeight * 0.025;
  bottomPx -= canvasHeight * 0.06; // Text sits well clear of the sleeve
  const available = Math.max(canvasHeight * 0.2, bottomPx - topPx);

  // Pixels per world unit on the sleeve's front face = focal / distance to that face
  const focal =
    canvasHeight / (2 * Math.tan((DECK_CAMERA_FOV * Math.PI) / 360) * CRT_CONSTANTS.ZOOM);
  const front = CASE.t / 2;
  const z = Math.max(minZ, (focal * (tapeTop - tapeBottom)) / available + front);
  const scale = focal / (z - front);
  const y = (tapeTop + tapeBottom) / 2 + ((topPx + bottomPx) / 2 - canvasHeight / 2) / scale;
  return { z, y };
}

/**
 * Exponential decay spring physics.
 */
export function expDecay(current: number, target: number, speed: number, dt: number): number {
  return target + (current - target) * Math.exp(-speed * dt);
}

/**
 * Ultra-smooth physical entrance easing with zero initial jerk and luxurious deceleration tail.
 * f(t) = 1 - (1 - t^2)^3
 * Derivative f'(0) = 0 (smooth, gentle takeoff), f'(1) = 0 (silky cushioned landing).
 */
export function smoothEntranceEase(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const oneMinusT2 = 1 - clamped * clamped;
  return 1 - oneMinusT2 * oneMinusT2 * oneMinusT2;
}
