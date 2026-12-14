import { chromium } from "playwright-core";

const BASE = "http://localhost:3007";
const log = (...a) => console.log(...a);

const browser = await chromium.launch({ channel: "msedge", headless: true });

async function loginAsAdmin(page) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Demo yönetici/ }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
}

async function loginAsViewer(page) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').fill("mehmet.dasdemir@baticim.com.tr");
  await page.locator('input[type="password"]').fill("demo1234");
  await page.getByRole("button", { name: /^Giriş yap$/ }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
}

// ---- Admin akışı ----
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, locale: "tr-TR" });
const page = await ctx.newPage();
page.on("console", (m) => {
  if (m.type() === "error") log("CONSOLE ERROR:", m.text());
});
page.on("pageerror", (e) => log("PAGE ERROR:", e.message));

// Login ekranında kullanıcı listesi olmamalı
const loginText = await page.goto(`${BASE}/login`, { waitUntil: "networkidle" }).then(() =>
  page.locator("body").innerText(),
);
log("login has viewer list:", /Kullanıcı ·/.test(loginText));

await page.getByRole("button", { name: /Demo yönetici/ }).click();
await page.waitForURL(/\/dashboard/, { timeout: 20000 });
log("admin login ok");

// Kayıtlı olmayan e-posta reddedilmeli
const unknownLogin = await page.request.post(`${BASE}/api/auth/login`, {
  data: { email: "yok@baticim.com.tr", password: "demo1234" },
});
log("unknown email rejected:", unknownLogin.status() === 401);

// Dashboard'da kullanıcı sayısı/listesi olmamalı
const dashText = await page.locator("main").innerText();
log("dashboard lists users:", /Kullanıcı/.test(dashText));

// ---- Salonlar: sıralama + düzenle + yeni + sil ----
await page.goto(`${BASE}/admin/resources`, { waitUntil: "networkidle" });
const roomNames = await page.locator("h3").allInnerTexts();
const roomCollator = new Intl.Collator("tr", { numeric: true, sensitivity: "base" });
const sorted = [...roomNames].sort((a, b) => roomCollator.compare(a, b));
log("rooms sorted by name:", JSON.stringify(roomNames) === JSON.stringify(sorted));
const tRooms = roomNames.filter((n) => /^T\d+\b/.test(n)).map((n) => n.match(/^T\d+/)[0]);
log("T rooms natural order:", tRooms.join(",") === "T1,T2,T3,T5,T7,T8,T9,T10,T11");

// Düzenle (ilk salon)
await page.getByRole("button", { name: /Düzenle/ }).first().click();
await page.waitForSelector(".animate-pop");
const editInput = page.locator(".animate-pop input").first();
const original = await editInput.inputValue();
await editInput.fill(original + " · Test");
await page.getByRole("button", { name: /Kaydet/ }).click();
await page.waitForTimeout(500);
const editedVisible = await page.locator(`text=${original} · Test`).first().isVisible().catch(() => false);
log("room edit works:", editedVisible);
// Geri al
const editedCard = page.locator("div.rounded-2xl").filter({ hasText: `${original} · Test` }).last();
await editedCard.getByRole("button", { name: /Düzenle/ }).click();
await page.waitForSelector(".animate-pop");
await page.locator(".animate-pop input").first().fill(original);
await page.getByRole("button", { name: /Kaydet/ }).click();
await page.waitForTimeout(400);

// Yeni salon ekle
await page.getByRole("button", { name: /Yeni salon/ }).click();
await page.waitForSelector(".animate-pop");
const modalInputs = page.locator(".animate-pop input");
await modalInputs.nth(0).fill("ZZ Otomasyon Salonu");
await modalInputs.nth(1).fill("Test Bina");
await modalInputs.nth(2).fill("8");
await page.getByRole("button", { name: /Kaydet/ }).click();
await page.waitForTimeout(500);
const createdRoom = await page.locator("text=ZZ Otomasyon Salonu").first().isVisible().catch(() => false);
log("room create works:", createdRoom);
const namesAfterCreate = await page.locator("h3").allInnerTexts();
log(
  "new room sorted last:",
  namesAfterCreate[namesAfterCreate.length - 1] === "ZZ Otomasyon Salonu",
);
// Sil
const createdCard = page.locator("div.rounded-2xl", { hasText: "ZZ Otomasyon Salonu" }).last();
await createdCard.getByRole("button", { name: /Sil/ }).click();
await page.waitForTimeout(400);
log("room delete works:", (await page.locator("h3", { hasText: "ZZ Otomasyon Salonu" }).count()) === 0);

// ---- Rezervasyon oluştur + mail isteği + iptal ----
await page.goto(`${BASE}/schedule`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Yeni rezervasyon/ }).first().click();
await page.waitForSelector("form");
const dialogDate = await page.locator('input[type="date"]').inputValue();
log("default date:", dialogDate);

await page.locator('input[type="date"]').fill("2020-01-01");
await page.locator('input[placeholder*="Haftalık üretim"]').fill("Test geçmiş");
await page.getByRole("button", { name: /Rezervasyon oluştur/ }).click();
await page.waitForTimeout(400);
log("past date blocked:", await page.locator("text=Geçmiş tarihte").first().isVisible().catch(() => false));

await page.locator('input[type="date"]').fill("2026-12-19");
await page.getByRole("button", { name: /Rezervasyon oluştur/ }).click();
await page.waitForTimeout(400);
log("weekend blocked:", await page.locator("text=Hafta sonu").first().isVisible().catch(() => false));

await page.locator('input[type="date"]').fill(dialogDate);
await page.locator('input[placeholder*="Haftalık üretim"]').fill("Otomasyon testi");
const mailResponse = page
  .waitForResponse((r) => r.url().includes("/api/mail/reservation"), { timeout: 15000 })
  .catch(() => null);
await page.getByRole("button", { name: /Rezervasyon oluştur/ }).click();
await page.waitForTimeout(700);
const created = await page.locator("text=Otomasyon testi").first().isVisible().catch(() => false);
log("reservation created:", created);
const mail = await mailResponse;
log("reservation mail request:", mail ? mail.status() : "no request");

if (created) {
  await page.getByRole("button", { name: "Kapat", exact: true }).last().click();
  await page.locator("text=Otomasyon testi").first().click();
  await page.getByRole("button", { name: /Rezervasyonu iptal et/ }).click();
  await page.getByRole("button", { name: /Evet, iptal et/ }).click();
  await page.waitForTimeout(400);
  log("reservation cancelled");
}

// ---- Saklama süresi (30 gün) ----
await page.goto(`${BASE}/my-reservations`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Geçmiş ve iptal/ }).click();
await page.waitForTimeout(400);
const retentionNote = await page.locator("text=/son 30 gün/i").first().isVisible().catch(() => false);
const oldVisible = await page.locator("text=Arşiv Toplantısı").count();
log("retention note visible:", retentionNote);
log("older-than-30-days hidden:", oldVisible === 0);

// ---- Ayarlar sayfası ----
await page.goto(`${BASE}/admin/settings`, { waitUntil: "networkidle" });
const settingsLoaded = await page.locator("text=SMTP sunucusu").first().isVisible().catch(() => false);
log("mail settings page:", settingsLoaded);

// ---- Koyu tema ----
await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Tema değiştir" }).click();
await page.waitForTimeout(500);
log("dark mode toggled:", await page.evaluate(() => document.documentElement.classList.contains("dark")));
await page.screenshot({ path: "D:/toplanti-yeni/docs/tmp-dark-dashboard.png", fullPage: false });
await page.goto(`${BASE}/schedule`, { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.screenshot({ path: "D:/toplanti-yeni/docs/tmp-dark-schedule.png", fullPage: false });
await page.getByRole("button", { name: "Tema değiştir" }).click();
await page.waitForTimeout(300);
log("back to light:", await page.evaluate(() => !document.documentElement.classList.contains("dark")));
await ctx.close();

// ---- Viewer akışı ----
const viewerCtx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, locale: "tr-TR" });
const viewer = await viewerCtx.newPage();
await loginAsViewer(viewer);
await viewer.goto(`${BASE}/schedule`, { waitUntil: "networkidle" });
log("viewer create button count:", await viewer.getByRole("button", { name: /Yeni rezervasyon/ }).count());
const viewerUsers = await viewer.goto(`${BASE}/admin/users`, { waitUntil: "networkidle" }).then(() => viewer.url());
log("viewer /admin/users ->", viewerUsers);
const viewerSettings = await viewer.goto(`${BASE}/admin/settings`, { waitUntil: "networkidle" }).then(() => viewer.url());
log("viewer /admin/settings ->", viewerSettings);
await viewer.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
const viewerDash = await viewer.locator("main").innerText();
log("viewer dashboard hides admin link:", !/Salonları yönet/.test(viewerDash));
const viewerMailApi = await viewer.request.post(`${BASE}/api/admin/mail`, { data: { enabled: false } });
log("viewer admin mail API blocked:", viewerMailApi.status() === 403);
const viewerReservationMail = await viewer.request.post(`${BASE}/api/mail/reservation`, {
  data: { reservation: { id: "x", ownerId: "u1", date: "2026-12-14" } },
});
log("viewer reservation mail blocked:", viewerReservationMail.status() === 403);
await viewer.screenshot({ path: "D:/toplanti-yeni/docs/tmp-viewer-schedule.png", fullPage: false });
await viewerCtx.close();

await browser.close();
log("done");
