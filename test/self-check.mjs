import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");

function readSource(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function assertPublicAssetExists(webPath, context) {
  const cleanPath = webPath.split("?")[0].replace(/^\/+/, "");
  const fullPath = path.join(PUBLIC_DIR, cleanPath);
  assert.ok(fs.existsSync(fullPath), `Missing public asset (${context}): ${webPath}`);
}

// 1. Math constants & invariants synced with src/lib/math.ts
const mathSource = readSource("src/lib/math.ts");
const kMatch = mathSource.match(/K:\s*([0-9.]+)/);
const arcRadiusMatch = mathSource.match(/ARC_RADIUS:\s*([0-9.]+)/);
const slotSpacingMatch = mathSource.match(/SLOT_SPACING:\s*([0-9.]+)/);

assert.ok(kMatch, "CRT_CONSTANTS.K must be defined in src/lib/math.ts");
assert.ok(arcRadiusMatch, "VHS_METRICS.ARC_RADIUS must be defined in src/lib/math.ts");
assert.ok(slotSpacingMatch, "VHS_METRICS.SLOT_SPACING must be defined in src/lib/math.ts");

const K = Number(kMatch[1]);
const ARC_RADIUS = Number(arcRadiusMatch[1]);
const SLOT_SPACING = Number(slotSpacingMatch[1]);

assert.strictEqual(K, 0.07, "CRT_CONSTANTS.K must equal 0.07");
assert.strictEqual(ARC_RADIUS, 900, "VHS_METRICS.ARC_RADIUS must equal 900");
assert.strictEqual(SLOT_SPACING, 210, "VHS_METRICS.SLOT_SPACING must equal 210");

function onArc(offset, arcRadius = ARC_RADIUS) {
  const angle = offset / arcRadius;
  return {
    x: arcRadius * Math.sin(angle),
    dropZ: arcRadius * (1 - Math.cos(angle)),
    rotationY: angle,
  };
}

function expDecay(current, target, speed, dt) {
  return target + (current - target) * Math.exp(-speed * dt);
}

function smoothEntranceEase(t) {
  const clamped = Math.max(0, Math.min(1, t));
  const oneMinusT2 = 1 - clamped * clamped;
  return 1 - oneMinusT2 * oneMinusT2 * oneMinusT2;
}

const center = onArc(0);
assert.strictEqual(center.x, 0, "Center X must be 0");
assert.strictEqual(center.dropZ, 0, "Center dropZ must be 0");
assert.strictEqual(center.rotationY, 0, "Center rotationY must be 0");

const right = onArc(SLOT_SPACING);
assert.ok(right.x > 0, "Positive offset X must be > 0");
assert.ok(right.dropZ > 0, "Positive offset dropZ must curve backward");
assert.ok(right.rotationY > 0, "Positive offset rotationY must be > 0");

const left = onArc(-SLOT_SPACING);
assert.strictEqual(Math.round(left.x), -Math.round(right.x), "Arc X must be symmetric");
assert.strictEqual(Math.round(left.dropZ), Math.round(right.dropZ), "Arc dropZ must be symmetric");

let decayVal = 0;
for (let i = 0; i < 60; i++) {
  decayVal = expDecay(decayVal, 100, 10, 1 / 60);
}
assert.ok(Math.abs(decayVal - 100) < 0.1, "expDecay must converge within 1 second");

assert.strictEqual(smoothEntranceEase(0), 0, "smoothEntranceEase(0) must be 0");
assert.strictEqual(smoothEntranceEase(1), 1, "smoothEntranceEase(1) must be 1");
assert.ok(
  smoothEntranceEase(0.25) < smoothEntranceEase(0.5) &&
    smoothEntranceEase(0.5) < smoothEntranceEase(0.75),
  "smoothEntranceEase must be strictly increasing on (0, 1)"
);

// 1b. Deck framing: the active tape must stay between the header and the subtitle
const mathJs = ts.transpileModule(mathSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { frameTape, VHS_METRICS, CRT_CONSTANTS, DECK_CAMERA_FOV } = await import(
  `data:text/javascript,${encodeURIComponent(mathJs)}`
);
for (const [height, top, bottom, minZ] of [
  [798, 59, 622, 620], // 1600x842
  [607, 49, 439, 620], // 1280x640
  [1024, 69, 838, 620], // 1920x1080
  [827, 58, 629, 840], // 390x844
]) {
  const { z, y } = frameTape(height, top, bottom, minZ);
  const visible =
    2 * (z - VHS_METRICS.CASE.t / 2) * Math.tan((DECK_CAMERA_FOV * Math.PI) / 360) * CRT_CONSTANTS.ZOOM;
  const toPx = (worldY) => height / 2 - ((worldY - y) * height) / visible;
  const tapeTop = toPx(VHS_METRICS.BASE_Y + VHS_METRICS.PEEK + VHS_METRICS.TAPE.h / 2);
  const tapeBottom = toPx(VHS_METRICS.BASE_Y - VHS_METRICS.CASE.h / 2);
  assert.ok(z >= minZ, `Camera must not move closer than ${minZ}`);
  assert.ok(tapeTop > top, `Tape overlaps header at canvas height ${height}`);
  assert.ok(tapeBottom < bottom, `Tape overlaps subtitle at canvas height ${height}`);
}

// 2. Episode data & public asset integrity (src/data/tapes.ts)
const tapesSource = readSource("src/data/tapes.ts");
const episodeIds = [...tapesSource.matchAll(/"id":\s*"(ep-\d+)"/g)].map((m) => m[1]);
assert.strictEqual(episodeIds.length, 10, "TAPE_PROJECTS must contain exactly 10 episodes");
assert.strictEqual(new Set(episodeIds).size, 10, "Episode IDs must be unique");

for (const id of episodeIds) {
  assertPublicAssetExists(`/tapes/${id}-front.webp`, `${id} front sleeve`);
  assertPublicAssetExists(`/tapes/${id}-spine.webp`, `${id} spine sleeve`);
}

const shotUrls = [...tapesSource.matchAll(/"mediaUrl":\s*"([^"]+)"/g)].map((m) => m[1]);
assert.ok(shotUrls.length >= 40, "Expected at least 40 curated episode stills");
for (const shotUrl of shotUrls) {
  assertPublicAssetExists(shotUrl, "episode still");
}

const arcFilters = [...tapesSource.matchAll(/"categoryFilter":\s*"([^"]+)"/g)].map((m) => m[1]);
for (const arc of arcFilters) {
  assert.ok(["act-1", "act-2", "act-3"].includes(arc), `Unexpected story arc filter: ${arc}`);
}

// 3. Character dossiers & portraits integrity (src/data/characters.ts)
const charsSource = readSource("src/data/characters.ts");
const charIds = [...charsSource.matchAll(/id:\s*"([a-z0-9-]+)",\s*\r?\n\s*code:\s*"EDG-\d+"/g)].map(
  (m) => m[1]
);
assert.strictEqual(charIds.length, 11, "CHARACTERS must contain 11 Edgerunners operatives");
assert.strictEqual(new Set(charIds).size, 11, "Character IDs must be unique");

const portraitUrls = [...charsSource.matchAll(/image:\s*"(\/characters\/[^"]+)"/g)].map((m) => m[1]);
assert.strictEqual(portraitUrls.length, 11, "All 11 characters must reference a portrait image");
for (const portrait of portraitUrls) {
  assertPublicAssetExists(portrait, "character portrait");
}

const episodeSet = new Set(episodeIds);
const charEpisodeMatches = [...charsSource.matchAll(/relatedEpisodes:\s*\[([^\]]+)\]/g)];
assert.strictEqual(charEpisodeMatches.length, 11, "All 11 characters must define relatedEpisodes");
for (const match of charEpisodeMatches) {
  const refs = [...match[1].matchAll(/"(ep-\d+)"/g)].map((m) => m[1]);
  assert.ok(refs.length > 0, "Each character must reference at least one episode");
  for (const ref of refs) {
    assert.ok(episodeSet.has(ref), `Invalid character relatedEpisode reference: ${ref}`);
  }
}

// 4. N54 News Watch integrity (src/data/news.ts)
const newsSource = readSource("src/data/news.ts");
const newsIds = [...newsSource.matchAll(/id:\s*"(n54-\d+)"/g)].map((m) => m[1]);
assert.ok(newsIds.length >= 6, "N54_BULLETINS must contain at least 6 dispatches");
assert.strictEqual(new Set(newsIds).size, newsIds.length, "News bulletin IDs must be unique");
assert.ok(newsSource.includes('category: "WEATHER"'), "N54_BULLETINS must include a WEATHER dispatch");

const newsTapeRefs = [...newsSource.matchAll(/relatedTapeId:\s*"([^"]+)"/g)].map((m) => m[1]);
for (const ref of newsTapeRefs) {
  assert.ok(episodeSet.has(ref), `Invalid news relatedTapeId reference: ${ref}`);
}

// 5. Core CRT visual assets
for (const asset of [
  "/brand/tv-glass.webp",
  "/brand/tv-glass-1280.webp",
  "/brand/tv-glass-960.webp",
  "/tapes/vhs-cassette-front.webp",
  "/tapes/vhs-cassette-normal.webp",
  "/tapes/vhs-cassette-roughness.webp",
  "/tapes/vhs-cassette-top.webp",
  "/tapes/edgerunners-credits-tape.webp",
]) {
  assertPublicAssetExists(asset, "core CRT/VHS asset");
}

// 6. URL deep-link routes & SEO metadata routes
const urlStateSource = readSource("src/lib/urlState.ts");
for (const view of ["deck", "work", "archive", "crew", "news", "credits"]) {
  assert.ok(urlStateSource.includes(`"${view}"`), `urlState.ts must support view: ${view}`);
}
assert.ok(fs.existsSync(path.join(ROOT, "src/app/robots.ts")), "src/app/robots.ts must exist");
assert.ok(fs.existsSync(path.join(ROOT, "src/app/sitemap.ts")), "src/app/sitemap.ts must exist");

console.log(
  `✓ All OldTape checks passed (math invariants, ${episodeIds.length} tapes, ${shotUrls.length} stills, ${charIds.length} crew dossiers, ${newsIds.length} N54 bulletins, URL & SEO routes).`
);
