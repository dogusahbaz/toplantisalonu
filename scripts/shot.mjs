import { chromium } from "playwright-core";

const BASE = "http://localhost:3007";

const pages = [
  ["login", "/login", 1440, 900, false, false],
  ["dashboard", "/dashboard", 1600, 1000, false, false],
  ["schedule", "/schedule", 1600, 1000, false, false],
  ["calendar", "/calendar", 1600, 1000, false, false],
  ["resources", "/admin/resources", 1600, 1000, false, true],
  ["users", "/admin/users", 1600, 1000, false, true],
  ["schedules", "/admin/schedules", 1600, 1000, false, true],
  ["settings", "/admin/settings", 1600, 1000, false, true],
  ["my", "/my-reservations", 1600, 1000, false, true],
];

const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
const page = await context.newPage();

// Admin oturumu aç
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Demo yönetici/ }).click();
await page.waitForURL(/\/dashboard/, { timeout: 15000 });

for (const [name, path, width, height, fullPage, needsAdmin] of pages) {
  if (name === "login") {
    const anon = await browser.newContext({ viewport: { width, height } });
    const anonPage = await anon.newPage();
    await anonPage.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    await anonPage.waitForTimeout(500);
    await anonPage.screenshot({ path: `D:/toplanti-yeni/docs/screen-${name}.png`, fullPage });
    await anon.close();
    console.log(name, "ok");
    continue;
  }
  if (needsAdmin) {
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  } else {
    const anon = await browser.newContext({ viewport: { width, height } });
    const anonPage = await anon.newPage();
    await anonPage.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    await anonPage.waitForTimeout(500);
    await anonPage.screenshot({ path: `D:/toplanti-yeni/docs/screen-${name}.png`, fullPage });
    await anon.close();
    console.log(name, "ok");
    continue;
  }
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `D:/toplanti-yeni/docs/screen-${name}.png`, fullPage });
  console.log(name, "ok");
}

// Mobil görünüm (anonim dashboard)
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mobilePage = await mobile.newPage();
await mobilePage.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await mobilePage.waitForTimeout(400);
await mobilePage.screenshot({ path: "D:/toplanti-yeni/docs/screen-mobile.png", fullPage: false });
await mobile.close();
console.log("mobile ok");

await browser.close();
