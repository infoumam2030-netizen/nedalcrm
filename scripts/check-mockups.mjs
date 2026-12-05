// Responsive check for Phase 00 mockups: horizontal overflow + screenshots.
// Usage: BASE_URL=http://localhost:3102 node scripts/check-mockups.mjs
import { createRequire } from "node:module";
// Uses the machine's pre-installed Playwright (resolved via require); add @playwright/test in Phase 01.
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PAGES = ["/mockups", "/mockups/login", "/mockups/owner", "/mockups/approvals", "/mockups/tasks",
  "/mockups/tasks/new", "/mockups/team/my-day", "/mockups/team/task"];
const WIDTHS = [360, 390, 430, 768, 1440];
const SHOTS = { 390: "mobile", 1440: "desktop" };

const browser = await chromium.launch();
let failures = 0;
for (const w of WIDTHS) {
  const scale = SHOTS[w] ? 2 : 1;
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 800 ? 844 : 900 }, deviceScaleFactor: scale, locale: "ar-SA", timezoneId: "Asia/Riyadh" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  for (const p of PAGES) {
    const res = await page.goto(BASE + p, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // Ignore intentional horizontal scrollers (tabs, kanban): check the document only.
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    const ok = res.status() === 200 && sw <= cw && errors.length === 0;
    if (!ok) failures++;
    console.log(`${ok ? "PASS" : "FAIL"} ${String(w).padStart(4)}px ${p.padEnd(22)} status=${res.status()} overflow=${sw - cw}px errors=${errors.length}${errors.length ? " " + errors.join(" | ") : ""}${w === 360 && p === "/mockups" ? ` font=${font}` : ""}`);
    errors.length = 0;
    if (SHOTS[w]) {
      const name = p.replace(/^\/mockups\/?/, "").replace(/\//g, "-") || "index";
      await page.screenshot({ path: `docs/screenshots/${SHOTS[w]}-${name}.png`, fullPage: true });
    }
  }
  await ctx.close();
}
await browser.close();
console.log(failures ? `${failures} FAILED` : "ALL RESPONSIVE CHECKS PASSED");
process.exit(failures ? 1 : 0);
