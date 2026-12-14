import { chromium } from "playwright-core";

const BASE = "http://localhost:3007";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function newCtx(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, ...opts });
  const page = await ctx.newPage();
  return { ctx, page };
}

const results = [];
const ok = (name, pass, extra = "") => {
  results.push(`${pass ? "PASS" : "FAIL"}  ${name}${extra ? " :: " + extra : ""}`);
};

// 1) Anonymous dashboard is view-only
{
  const { ctx, page } = await newCtx();
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  const createVisible = await page.getByRole("link", { name: "Yeni rezervasyon" }).count();
  const readonly = await page.getByText("Görüntüleme modu").count();
  ok("anonymous dashboard no create button", createVisible === 0, `create=${createVisible}`);
  ok("anonymous dashboard shows read-only badge", readonly > 0);

  await page.goto(`${BASE}/admin/users`, { waitUntil: "networkidle" });
  ok("anonymous /admin redirects to login", page.url().includes("/login"), page.url());

  await page.goto(`${BASE}/schedule`, { waitUntil: "networkidle" });
  const slot = page.locator('div[class*="relative"][class*="h-[46px]"]').first();
  if (await slot.count()) {
    const box = await slot.boundingBox();
    if (box) await page.mouse.click(box.x + box.width * 0.2, box.y + box.height / 2);
  }
  await page.waitForTimeout(300);
  const dialog = await page.getByText("Yeni rezervasyon", { exact: true }).count();
  ok("anonymous schedule slot click opens no dialog", dialog === 0, `dialog=${dialog}`);
  await ctx.close();
}

// 2) Admin login
let adminCtx;
{
  const { ctx, page } = await newCtx();
  adminCtx = ctx;
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Yönetici ·/ }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 15000 });
  ok("admin login redirects to dashboard", page.url().includes("/dashboard"));

  await page.goto(`${BASE}/admin/users`, { waitUntil: "networkidle" });
  ok("admin can open /admin/users", page.url().includes("/admin/users"));

  await page.goto(`${BASE}/admin/schedules`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Düzenle" }).first().click();
  await page.waitForTimeout(300);
  const modal = await page.getByRole("heading", { name: "Zamanlamayı düzenle" }).count();
  ok("AdminSchedules Düzenle opens modal", modal > 0);
  const nameInput = page.locator('input[placeholder="Örn. BATIÇİM"]');
  await nameInput.fill("BATIÇİM (güncellendi)");
  await page.getByRole("button", { name: "Kaydet" }).click();
  await page.waitForTimeout(400);
  const updated = await page.getByText("BATIÇİM (güncellendi)").count();
  ok("AdminSchedules edit saves", updated > 0);

  await page.goto(`${BASE}/admin/users`, { waitUntil: "networkidle" });
  const rows = page.locator("tbody tr");
  const firstMenu = rows.first().locator('button[aria-label="Kullanıcı işlemleri"]');
  await firstMenu.click();
  await page.waitForTimeout(200);
  const menuItem = await page.getByRole("button", { name: "Düzenle", exact: true }).count();
  ok("AdminUsers row menu opens", menuItem > 0);
  await page.getByRole("button", { name: "Düzenle", exact: true }).click();
  await page.waitForTimeout(300);
  const userModal = await page.getByRole("heading", { name: "Kullanıcıyı düzenle" }).count();
  ok("AdminUsers edit opens modal", userModal > 0);
  await page.getByRole("button", { name: "Vazgeç" }).click();

  // create reservation
  await page.goto(`${BASE}/schedule`, { waitUntil: "networkidle" });
  const row = page.locator("div.group").filter({ hasText: "İdari Bina 2 Mavi Salon" }).first();
  const track = row.locator('div[class*="h-[46px]"]').first();
  const box = await track.boundingBox();
  await page.mouse.click(box.x + box.width * 0.22, box.y + box.height / 2);
  await page.waitForTimeout(300);
  const createDialog = await page.getByRole("heading", { name: "Yeni rezervasyon" }).count();
  ok("admin slot click opens create dialog", createDialog > 0);
  if (createDialog) {
    await page.locator('input[placeholder^="Örn."]').fill("Yetki testi toplantısı");
    await page.getByRole("button", { name: "Rezervasyon oluştur" }).click();
    await page.waitForTimeout(500);
    const detail = await page.getByRole("heading", { name: "Rezervasyon detayı" }).count();
    const toast = await page.getByText("Rezervasyonunuz oluşturuldu.").count();
    ok("admin can create reservation", detail > 0 || toast > 0, `detail=${detail} toast=${toast}`);
    if (detail) {
      await page.getByRole("button", { name: "Rezervasyonu iptal et" }).click();
      await page.getByRole("button", { name: "Evet, iptal et" }).click();
      await page.waitForTimeout(400);
      const cancelled = await page.getByText("Rezervasyon iptal edildi.").count();
      ok("admin can cancel reservation", cancelled > 0);
    }
  }
  await ctx.close();
}

// 3) Viewer login
{
  const { ctx, page } = await newCtx();
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Kullanıcı ·/ }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 15000 });
  const createVisible = await page.getByRole("link", { name: "Yeni rezervasyon" }).count();
  const adminLinks = await page.getByRole("link", { name: "Kullanıcılar" }).count();
  ok("viewer dashboard no create button", createVisible === 0, `create=${createVisible}`);
  ok("viewer sidebar hides admin nav", adminLinks === 0, `adminLinks=${adminLinks}`);

  await page.goto(`${BASE}/admin/users`, { waitUntil: "networkidle" });
  ok("viewer /admin redirected to dashboard", page.url().includes("/dashboard"), page.url());

  await page.goto(`${BASE}/schedule`, { waitUntil: "networkidle" });
  const slot = page.locator("div.group").filter({ hasText: "İdari Bina 2 Mavi Salon" }).first().locator('div[class*="h-[46px]"]').first();
  const box = await slot.boundingBox();
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height / 2);
  await page.waitForTimeout(300);
  const dialog = await page.getByRole("heading", { name: "Yeni rezervasyon" }).count();
  ok("viewer slot click opens no create dialog", dialog === 0, `dialog=${dialog}`);
  await ctx.close();
}

await browser.close();
console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
