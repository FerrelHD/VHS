import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  const coverRequests = [];
  page.on("request", (req) => {
    if (req.url().includes("/tapes/ep-01-front.webp")) coverRequests.push(req.url());
  });

  // 1. Load Home Deck
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("header", { timeout: 15000 });

  // Wait for VHS loader to finish
  await page.waitForTimeout(1800);

  // 1b. Clicking a neighboring tape selects it, clicking the active one opens it
  await page.waitForTimeout(5000);
  assert.strictEqual(new Set(coverRequests).size, 1, "Preload must reuse the deck's EP.01 cover URL");
  await page.mouse.click(1010, 440);
  await page.waitForSelector("[role=region] h2:has-text('LIKE A BOY')", { timeout: 10000 });
  await page.waitForTimeout(2500);
  await page.mouse.click(720, 400);
  await page.waitForURL(/view=work&tape=ep-02/, { timeout: 10000 });
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1800);

  // 2. Test Archive view + Story Arc filter + Grid view
  await page.getByRole("button", { name: "ARCHIVE", exact: true }).click();
  await page.waitForSelector("text=BRAINDANCE VAULT");
  await page.getByRole("button", { name: "[ACT III: ENDGAME]", exact: true }).click();
  await page.waitForSelector("text=SHOWING 4 OF 10 SHARDS");
  await page.getByRole("button", { name: /Toggle between 3D Void and Grid/i }).click();
  await page.waitForSelector("text=MY MOON MY MAN");

  // 2b. Floating tapes must stay clear of the header and footer, even at full parallax drift
  for (const [width, height] of [[1440, 900], [1280, 720], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${BASE_URL}/?view=archive`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("footer .rv-in", { state: "attached", timeout: 15000 });
    for (const mouseY of [2, height - 2]) {
      await page.mouse.move(width / 2, mouseY);
      await page.waitForTimeout(1500);
      const covered = await page.evaluate(() => {
        const hud = [...document.querySelectorAll("header .rv-i, footer .rv-i")]
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0);
        const headerBottom = Math.max(...hud.filter((r) => r.top < innerHeight / 2).map((r) => r.bottom));
        const footerTop = Math.min(...hud.filter((r) => r.top > innerHeight / 2).map((r) => r.top));
        return [...document.querySelectorAll('button[aria-label^="Play EP"]')]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.top < headerBottom || r.bottom > footerTop;
          })
          .map((el) => el.getAttribute("aria-label"));
      });
      assert.deepStrictEqual(covered, [], `Archive tapes cover the HUD at ${width}x${height}`);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // 3. Test Crew Dossiers view + status filter + operative switch
  await page.getByRole("button", { name: "CREW", exact: true }).click();
  await page.waitForSelector("text=EDGERUNNERS CREW DOSSIERS");
  await page.getByRole("button", { name: "[SURVIVED]", exact: true }).click();
  await page.waitForSelector("h2:has-text('Lucy Kushinada')");
  await page.waitForTimeout(300);
  const survivedFilter = page.getByRole("button", { name: "[SURVIVED]", exact: true });
  assert.strictEqual(
    await survivedFilter.getAttribute("aria-pressed"),
    "true",
    "Status filter must stay selected after the active operative changes"
  );
  await page.waitForSelector("text=2 OF 11");

  // 3b. Search must survive the operative change it triggers
  await page.getByRole("button", { name: "[ALL OPERATIVES]", exact: true }).click();
  await page.locator("#crew-search").pressSequentially("falco", { delay: 60 });
  await page.waitForSelector("h2:has-text('Falco')");
  await page.waitForTimeout(300);
  assert.strictEqual(await page.locator("#crew-search").inputValue(), "falco", "Search must keep its text");

  // 3c. Browser Back still restores the previous operative and clears the search
  await page.goBack();
  await page.waitForFunction(() => document.querySelector("#crew-search")?.value === "");

  // 4. Test N54 News Watch view + WEATHER filter
  await page.getByRole("button", { name: "NEWS", exact: true }).click();
  await page.waitForSelector("text=NIGHT CITY NEWS WATCH");
  await page.getByRole("button", { name: "[WEATHER]", exact: true }).click();
  await page.waitForSelector("text=ACID RAIN ADVISORY");

  // 4b. News & Crew must scroll to the end on short desktop viewports
  await page.setViewportSize({ width: 1440, height: 750 });
  for (const view of ["NEWS", "CREW"]) {
    await page.goto(`${BASE_URL}/?view=${view.toLowerCase()}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".pj-scroll", { timeout: 15000 });
    await page.waitForTimeout(1800);
    await page.mouse.move(720, 375);
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(400);
    const { top, max } = await page.evaluate(() => {
      const el = document.querySelector(".pj-scroll");
      return { top: el.scrollTop, max: el.scrollHeight - el.clientHeight };
    });
    assert.ok(max > 0 && top >= max - 1, `${view} should scroll to the end (${top}/${max})`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // 5. Test Deep Link into Episode 10 + StillLightbox
  await page.goto(`${BASE_URL}/?view=work&tape=ep-10`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("text=MY MOON MY MAN", { timeout: 15000 });
  await page.getByRole("button", { name: /Inspect frame 01/i }).click();
  await page.waitForSelector("[role='dialog']");
  await page.keyboard.press("Escape");

  // 6. Test Keyboard Shortcuts Modal (?) and Phosphor Mode Cycle (B)
  await page.keyboard.press("?");
  await page.waitForSelector("text=KEYBOARD CONTROLS");
  await page.keyboard.press("Escape");

  await page.keyboard.press("b");
  const hasBwClass = await page.evaluate(() => document.documentElement.classList.contains("bw"));
  assert.ok(hasBwClass, "Pressing B should switch CRT to B&W mode");
  await page.keyboard.press("b");
  const hasAmberClass = await page.evaluate(() => document.documentElement.classList.contains("amber"));
  assert.ok(hasAmberClass, "Pressing B again should switch CRT to P3 AMBER mode");

  // 7. Test 404 CRT NO SIGNAL page
  const notFoundResp = await page.goto(`${BASE_URL}/channel-offline-404`, {
    waitUntil: "domcontentloaded",
  });
  assert.strictEqual(notFoundResp?.status(), 404, "Unknown route must return HTTP 404");
  await page.waitForSelector("text=CHANNEL NOT FOUND");

  // 8. Test Mobile Viewport (390x844) horizontal overflow check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE_URL}/?view=crew`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("text=EDGERUNNERS CREW DOSSIERS", { timeout: 15000 });
  const overflowX = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  assert.strictEqual(overflowX, false, "Mobile Crew view must have zero horizontal overflow");

  // 8b. Header/footer items must not overlap or leave the screen, with the widest toggle labels
  await page.evaluate(() => {
    localStorage.setItem("oldtape_bw", "amber");
    localStorage.setItem("oldtape_muted", "1");
  });
  for (const width of [360, 390, 640, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${BASE_URL}/?view=archive`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("header nav .rv-in", { timeout: 15000 });
    await page.waitForSelector("text=[MUTED]");
    const collisions = await page.evaluate(() =>
      ["header", "footer"].flatMap((bar) => {
        const items = [...document.querySelectorAll(`${bar} .rv-i`)]
          .map((el) => ({ text: el.textContent, rect: el.getBoundingClientRect() }))
          .filter(({ rect }) => rect.width > 0)
          .sort((a, b) => a.rect.left - b.rect.left);
        return items
          .filter(({ rect }, i) =>
            rect.left < 0 ||
            rect.right > window.innerWidth ||
            (i > 0 && rect.left < items[i - 1].rect.right)
          )
          .map(({ text }) => `${bar}: ${text}`);
      })
    );
    assert.deepStrictEqual(collisions, [], `HUD items collide at ${width}px`);
  }

  assert.strictEqual(
    pageErrors.length,
    0,
    `Uncaught runtime page errors detected: ${pageErrors.join("; ")}`
  );

  await browser.close();
  console.log("✓ Playwright E2E smoke test passed across desktop and mobile!");
}

run().catch((err) => {
  console.error("E2E smoke test failed:", err);
  process.exit(1);
});
