import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto("http://localhost:3007/schedule", { waitUntil: "networkidle" });

const row = page.locator("div.group").filter({ hasText: "İdari Bina 2 Mavi Salon" }).first();
const track = row.locator("div.relative.h-\\[46px\\]").first();
const box = await track.boundingBox();
console.log("track box", box);
await page.mouse.click(box.x + box.width * 0.22, box.y + box.height / 2);
await page.waitForTimeout(400);
await page.screenshot({ path: "docs/screen-modal.png" });

await page.locator('input[placeholder^="Örn."]').fill("Deneme toplantısı");
await page.locator('input[type="number"]').fill("5");
await page.getByRole("button", { name: "Rezervasyon oluştur" }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: "docs/screen-created.png" });
console.log("errors", errors.slice(0, 5));

await page.setViewportSize({ width: 390, height: 844 });
await page.goto("http://localhost:3007/dashboard", { waitUntil: "networkidle" });
await page.waitForTimeout(300);
await page.screenshot({ path: "docs/screen-mobile.png", fullPage: false });

await browser.close();
