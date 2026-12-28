// Renders the 1200x630 link preview from the real tape covers.
// Usage: node scripts/generate-og-image.mjs   (set CHROMIUM_PATH to use a specific browser)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataUrl = (file, mime) =>
  `data:${mime};base64,${fs.readFileSync(path.join(ROOT, "public", file)).toString("base64")}`;

// Fanned like the home deck: angle in degrees around a pivot far below the frame
const TAPES = [
  { id: "ep-06", angle: -29, dim: 0.7 },
  { id: "ep-04", angle: 29, dim: 0.7 },
  { id: "ep-10", angle: -14.5, dim: 0.88 },
  { id: "ep-02", angle: 14.5, dim: 0.88 },
  { id: "ep-01", angle: 0, dim: 1.12 },
];

const html = `<!doctype html><style>
@font-face { font-family: Bit; src: url(${dataUrl("fonts/NeueBit-Bold.woff2", "font/woff2")}); }
@font-face { font-family: Mono; src: url(${dataUrl("fonts/PPNeueMontrealMono-Medium.woff2", "font/woff2")}); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; position: relative; color: #f1ece2;
  background: radial-gradient(ellipse at 50% 38%, #24222c 0%, #0d0d11 55%, #050505 100%); }
.tape { position: absolute; left: 50%; top: 34px; width: 270px; margin-left: -135px; aspect-ratio: 1040/1568;
  transform-origin: 50% 1130px; border-radius: 4px; box-shadow: 0 18px 50px #000, 0 0 0 1px #ffffff1f; }
.shade { position: absolute; inset: 0; background: linear-gradient(transparent 56%, #050505f2 80%, #050505); }
.text { position: absolute; left: 0; right: 0; bottom: 36px; text-align: center; }
h1 { font: 136px/0.72 Bit; letter-spacing: -2px; text-shadow: 0 0 26px #ffffff55; }
p { font: 24px/1 Mono; letter-spacing: 3px; margin-top: 26px; color: #fbbf24; }
.lines { position: absolute; inset: 0; background: repeating-linear-gradient(#0000 0 2px, #0000002e 2px 4px); }
.vignette { position: absolute; inset: 0; box-shadow: inset 0 0 130px #000c; }
</style>
${TAPES.map(
  ({ id, angle, dim }) =>
    `<img class="tape" src="${dataUrl(`tapes/${id}-front.webp`, "image/webp")}" style="transform:rotate(${angle}deg);filter:brightness(${dim})">`
).join("")}
<div class="shade"></div><div class="lines"></div><div class="vignette"></div>
<div class="text"><h1>OLDTAPE</h1><p>CYBERPUNK: EDGERUNNERS VHS ARCHIVE</p></div>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
await page.screenshot({ path: path.join(ROOT, "src/app/opengraph-image.jpg"), type: "jpeg", quality: 88 });
await browser.close();
