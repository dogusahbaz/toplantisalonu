import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import { fromKey, isOlderThanRetention, isPastKey, isWeekend } from "./src/lib/date";
import { newId } from "./src/lib/utils";
import type { AdContact, Reservation, Resource, Schedule } from "./src/lib/types";
import {
  clearSessionCookie,
  extractSessionFromRequest,
  hasEnvPasscode,
  hashPassword,
  requireAdmin,
  setSessionCookie,
  signSession,
  verifyEnvPasscode,
  verifyPassword,
  type AuthedRequest,
} from "./server/auth";
import { commitImport, prepareImport } from "./server/importer";
import {
  publicLdapSettings,
  searchAdDirectory,
  syncLdapDirectory,
  testLdapConnection,
} from "./server/ldap";
import { publicMailSettings, sendMail, sendReservationNotification } from "./server/mail";
import { ALLOWED_ADMIN_EMAILS } from "./server/seed";
import { store } from "./server/store";

import { normalizeBasePath } from "./src/lib/base";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const IS_PROD = process.env.NODE_ENV === "production";
const APP_BASE_PATH = normalizeBasePath(process.env.APP_BASE_PATH);

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  if (APP_BASE_PATH) {
    app.use((req, _res, next) => {
      if (req.url === APP_BASE_PATH) {
        req.url = "/";
      } else if (req.url.startsWith(`${APP_BASE_PATH}/`) || req.url.startsWith(`${APP_BASE_PATH}?`)) {
        req.url = req.url.slice(APP_BASE_PATH.length) || "/";
      }
      next();
    });
  }

  app.use(express.json({ limit: "15mb" }));

  // Health endpoint (lightweight, zero DB overhead)
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      uptimeSec: Math.round(process.uptime()),
      retention: store.getRetentionStats(),
    });
  });

  // Public + authenticated bootstrap state (past/expired filtered, PII emails masked when not admin)
  app.get("/api/bootstrap", (req, res) => {
    const { session } = extractSessionFromRequest(req);
    const state = store.getState();
    const visibleReservations = state.reservations
      .filter((r) => !isOlderThanRetention(r.date))
      .map((r) =>
        session
          ? r
          : {
              ...r,
              ownerEmail: "",
              createdByEmail: undefined,
            },
      );

    res.json({
      session,
      schedules: state.schedules,
      resources: state.resources,
      reservations: visibleReservations,
      retention: store.getRetentionStats(),
      envPasscodeActive: hasEnvPasscode(),
    });
  });

  // Check if an allowed admin needs first-run password setup
  app.get("/api/auth/check", (req, res) => {
    const email = String(req.query.email ?? "").trim().toLowerCase();
    if (!email || !ALLOWED_ADMIN_EMAILS.has(email) || hasEnvPasscode()) {
      return res.json({ needsSetup: false });
    }
    const admin = store.getAdminByEmail(email);
    return res.json({ needsSetup: Boolean(admin && !admin.passwordHash) });
  });

  // One-time first-run password setup for one of the 3 allowed admins
  app.post("/api/auth/setup-password", (req, res) => {
    if (hasEnvPasscode()) {
      return res.status(400).json({
        error: "Sunucuda ADMIN_BOOTSTRAP_PASSCODE tanımlı olduğu için ilk kurulum kapalıdır.",
      });
    }
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");

    if (!ALLOWED_ADMIN_EMAILS.has(email)) {
      return res.status(403).json({
        error: "Yalnızca yetkili 3 yönetici hesabı sisteme giriş yapabilir.",
      });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Şifre en az 6 karakter olmalıdır." });
    }

    const admin = store.getAdminByEmail(email);
    if (!admin) {
      return res.status(403).json({ error: "Yetkisiz hesap." });
    }
    if (admin.passwordHash) {
      return res.status(409).json({ error: "Bu yönetici hesabı için şifre zaten tanımlanmış." });
    }

    store.setAdminPasswordHash(email, hashPassword(password));
    store.touchAdminLogin(email);

    const session = {
      uid: admin.id,
      role: "admin" as const,
      email: admin.email,
      name: admin.name,
    };
    const token = signSession(session);
    setSessionCookie(req, res, token);
    return res.json({ ok: true, session, token });
  });

  // Login — strictly ONLY the 3 allowed admin emails!
  app.post("/api/auth/login", (req, res) => {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");

    if (!email || !password) {
      return res.status(400).json({ error: "E-posta ve şifre zorunludur." });
    }

    if (!ALLOWED_ADMIN_EMAILS.has(email)) {
      return res.status(403).json({
        error: "Bu e-posta yetkili değildir. Sisteme yalnızca 3 yetkili yönetici giriş yapabilir.",
      });
    }

    const admin = store.getAdminByEmail(email);
    if (!admin) {
      return res.status(403).json({ error: "Yetkisiz hesap." });
    }

    const envMatches = verifyEnvPasscode(password);
    const localMatches = admin.passwordHash ? verifyPassword(password, admin.passwordHash) : false;

    if (!admin.passwordHash && !hasEnvPasscode()) {
      return res.status(409).json({
        error: "Bu hesap için henüz şifre belirlenmemiş. Lütfen ilk kurulum şifrenizi oluşturun.",
        needsSetup: true,
      });
    }

    if (!(envMatches || localMatches)) {
      return res.status(401).json({ error: "E-posta veya şifre hatalı." });
    }

    store.touchAdminLogin(email);
    const session = {
      uid: admin.id,
      role: "admin" as const,
      email: admin.email,
      name: admin.name,
    };
    const token = signSession(session);
    setSessionCookie(req, res, token);
    return res.json({ ok: true, session, token });
  });

  app.post("/api/auth/logout", (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post("/api/auth/change-password", requireAdmin, (req: AuthedRequest, res) => {
    const email = req.adminSession!.email;
    const newPassword = String(req.body?.newPassword ?? "");
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "Yeni şifre en az 6 karakter olmalıdır." });
    }
    store.setAdminPasswordHash(email, hashPassword(newPassword));
    res.json({ ok: true });
  });

  // Reservations (Admin only mutations with full server-side validation)
  app.post("/api/reservations", requireAdmin, async (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    const resourceId = String(body.resourceId ?? "").trim();
    const date = String(body.date ?? "").trim();
    const startMin = Number(body.startMin);
    const endMin = Number(body.endMin);
    const subject = String(body.subject ?? "").trim();
    const ownerEmail = String(body.ownerEmail ?? "").trim().toLowerCase();
    const ownerName = String(body.ownerName ?? "").trim();
    const description = body.description ? String(body.description).trim() : undefined;
    const attendees = body.attendees ? Number(body.attendees) : undefined;

    const state = store.getState();
    const resource = state.resources.find((r) => r.id === resourceId);
    if (!resource) {
      return res.status(404).json({ error: "Salon bulunamadı." });
    }
    if (!ownerEmail || !ownerEmail.includes("@") || !ownerName) {
      return res.status(400).json({
        error: "Toplantı sahibi (AD/LDAP e-posta adresi) seçilmelidir.",
      });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isPastKey(date)) {
      return res.status(400).json({ error: "Geçmiş tarihlerde rezervasyon oluşturulamaz." });
    }
    if (isWeekend(fromKey(date))) {
      return res.status(400).json({ error: "Hafta sonu (Cumartesi/Pazar) rezervasyon oluşturulamaz." });
    }
    if (!Number.isFinite(startMin) || !Number.isFinite(endMin) || endMin <= startMin) {
      return res.status(400).json({ error: "Bitiş saati başlangıç saatinden sonra olmalıdır." });
    }

    const conflict = state.reservations.some(
      (r) =>
        r.resourceId === resourceId &&
        r.date === date &&
        r.status !== "cancelled" &&
        startMin < r.endMin &&
        endMin > r.startMin,
    );
    if (conflict) {
      return res.status(409).json({
        error: "Bu salon ve saat aralığında başka bir rezervasyon var. Farklı bir saat seçin.",
      });
    }

    const reservation: Reservation = {
      id: newId("res"),
      resourceId,
      ownerId: req.adminSession!.uid,
      ownerName,
      ownerEmail,
      ownerUsername: body.ownerUsername ? String(body.ownerUsername) : undefined,
      ownerDepartment: body.ownerDepartment ? String(body.ownerDepartment) : undefined,
      createdByEmail: req.adminSession!.email,
      subject,
      date,
      startMin,
      endMin,
      status: resource.requiresApproval ? "pending" : "approved",
      description,
      attendees: attendees && Number.isFinite(attendees) ? attendees : undefined,
      createdAt: new Date().toISOString(),
    };

    store.addReservation(reservation);
    store.flushSync();

    // LDAP üzerinden seçilen e-posta adresine otomatik SMTP bildirim gönder
    const mailResult = await sendReservationNotification({
      reservation,
      resourceName: resource.name,
      location: resource.location,
      eventType: "created",
    });

    return res.status(201).json({ ok: true, reservation, mailResult });
  });

  app.patch("/api/reservations/:id/status", requireAdmin, async (req, res) => {
    const { id } = req.params;
    const status = String(req.body?.status ?? "") as Reservation["status"];
    if (!["approved", "pending", "cancelled"].includes(status)) {
      return res.status(400).json({ error: "Geçersiz rezervasyon durumu." });
    }
    const updated = store.updateReservationStatus(id, status);
    if (!updated) {
      return res.status(404).json({ error: "Rezervasyon bulunamadı." });
    }
    store.flushSync();

    const resource = store.getState().resources.find((r) => r.id === updated.resourceId);
    let mailResult = null;
    if (status === "approved" || status === "cancelled") {
      mailResult = await sendReservationNotification({
        reservation: updated,
        resourceName: resource?.name ?? "Toplantı Salonu",
        location: resource?.location,
        eventType: status,
      });
    }
    return res.json({ ok: true, reservation: updated, mailResult });
  });

  // LDAP / Active Directory search for reservation owner picker
  app.get("/api/ldap/users", requireAdmin, async (req, res) => {
    const q = String(req.query.q ?? "");
    const live = req.query.live === "1";
    const contacts = await searchAdDirectory(q, live);
    res.json({
      contacts,
      ldapEnabled: store.getState().ldapSettings.enabled,
      totalCached: store.getState().adContacts.length,
    });
  });

  // Admin: Fixed 3 Admin Users view (NO adding other users!)
  app.get("/api/admin/users", requireAdmin, (_req, res) => {
    res.json({
      admins: store.getPublicAdmins(),
      adContactsCount: store.getState().adContacts.length,
      adContactsSample: store.getState().adContacts.slice(0, 50),
    });
  });

  app.post("/api/admin/users/:id/reset-password", requireAdmin, (req, res) => {
    const admin = store.getPublicAdmins().find((a) => a.id === req.params.id);
    if (!admin) {
      return res.status(404).json({ error: "Yetkili yönetici bulunamadı." });
    }
    const newPassword = String(req.body?.password ?? "");
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "Yeni şifre en az 6 karakter olmalıdır." });
    }
    store.setAdminPasswordHash(admin.email, hashPassword(newPassword));
    res.json({ ok: true });
  });

  // Admin: Resources
  app.post("/api/admin/resources", requireAdmin, (req, res) => {
    const body = req.body as Partial<Resource>;
    if (!body.name?.trim()) {
      return res.status(400).json({ error: "Salon adı zorunludur." });
    }
    const resource: Resource = {
      id: body.id && body.id.trim() ? body.id.trim() : newId("r"),
      name: body.name.trim(),
      capacity: Math.max(1, Number(body.capacity) || 10),
      location: String(body.location ?? "").trim() || "Merkez",
      scheduleId: String(body.scheduleId ?? "s1"),
      active: body.active !== false,
      requiresApproval: Boolean(body.requiresApproval),
      description: body.description?.trim() || undefined,
      accent: body.accent || "from-sky-500 to-blue-700",
      features: Array.isArray(body.features) ? body.features : [],
    };
    store.saveResource(resource);
    store.flushSync();
    res.json({ ok: true, resource, resources: store.getState().resources });
  });

  app.delete("/api/admin/resources/:id", requireAdmin, (req, res) => {
    store.deleteResource(req.params.id);
    store.flushSync();
    res.json({ ok: true, resources: store.getState().resources });
  });

  // Admin: Schedules
  app.post("/api/admin/schedules", requireAdmin, (req, res) => {
    const body = req.body as Partial<Schedule>;
    if (!body.name?.trim()) {
      return res.status(400).json({ error: "Zamanlama adı zorunludur." });
    }
    const schedule: Schedule = {
      id: body.id && body.id.trim() ? body.id.trim() : newId("s"),
      name: body.name.trim(),
      isDefault: Boolean(body.isDefault),
      weekStart: Number(body.weekStart) === 0 ? 0 : 1,
      daysVisible: Math.min(7, Math.max(1, Number(body.daysVisible) || 5)),
      openMin: Math.max(0, Math.min(1380, Number(body.openMin) || 480)),
      closeMin: Math.max(60, Math.min(1440, Number(body.closeMin) || 1080)),
    };
    store.saveSchedule(schedule);
    store.flushSync();
    res.json({ ok: true, schedule, schedules: store.getState().schedules });
  });

  // Admin: LDAP Settings + Test + Sync + Manual Contact CSV Import
  app.get("/api/admin/ldap", requireAdmin, (_req, res) => {
    res.json({
      settings: publicLdapSettings(),
      contacts: store.getState().adContacts.slice(0, 100),
    });
  });

  app.put("/api/admin/ldap", requireAdmin, (req, res) => {
    const body = req.body ?? {};
    store.updateLdapSettings({
      enabled: Boolean(body.enabled),
      url: String(body.url ?? "").trim(),
      bindDn: String(body.bindDn ?? "").trim(),
      ...(typeof body.bindPassword === "string" && body.bindPassword.length > 0
        ? { bindPassword: body.bindPassword }
        : {}),
      baseDn: String(body.baseDn ?? "").trim(),
      userFilter: String(body.userFilter ?? "(&(objectCategory=person)(objectClass=user)(mail=*))").trim(),
      nameAttr: String(body.nameAttr ?? "displayName").trim(),
      emailAttr: String(body.emailAttr ?? "mail").trim(),
      usernameAttr: String(body.usernameAttr ?? "sAMAccountName").trim(),
      departmentAttr: String(body.departmentAttr ?? "department").trim(),
      rejectUnauthorized: body.rejectUnauthorized !== false,
    });
    store.flushSync();
    res.json({ ok: true, settings: publicLdapSettings() });
  });

  app.post("/api/admin/ldap/test", requireAdmin, async (req, res) => {
    const result = await testLdapConnection(req.body ?? {});
    if (!result.ok) {
      return res.status(502).json(result);
    }
    return res.json(result);
  });

  app.post("/api/admin/ldap/sync", requireAdmin, async (_req, res) => {
    const result = await syncLdapDirectory();
    if (!result.ok) {
      return res.status(502).json(result);
    }
    store.flushSync();
    return res.json({
      ...result,
      settings: publicLdapSettings(),
      contacts: store.getState().adContacts.slice(0, 100),
    });
  });

  app.post("/api/admin/ldap/import-contacts", requireAdmin, (req, res) => {
    const raw = String(req.body?.csv ?? "");
    const lines = raw
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const contacts: AdContact[] = [];
    for (const line of lines) {
      const delim = line.includes(";") ? ";" : ",";
      const parts = line.split(delim).map((p) => p.replace(/^"|"$/g, "").trim());
      const email = parts.find((p) => p.includes("@"))?.toLowerCase();
      if (!email) continue;
      const displayName = parts.find((p) => p && !p.includes("@")) || email.split("@")[0];
      contacts.push({
        id: `manual-${email}`,
        displayName,
        email,
        username: email.split("@")[0],
        department: parts[2] || undefined,
        source: "manual",
      });
    }
    if (contacts.length === 0) {
      return res.status(400).json({ error: "Geçerli e-posta içeren AD satırı bulunamadı." });
    }
    store.mergeAdContacts(contacts, false);
    store.flushSync();
    return res.json({
      ok: true,
      added: contacts.length,
      settings: publicLdapSettings(),
      contacts: store.getState().adContacts.slice(0, 100),
    });
  });

  // Admin: SMTP Mail Settings
  app.get("/api/admin/mail", requireAdmin, (_req, res) => {
    res.json({ settings: publicMailSettings() });
  });

  app.put("/api/admin/mail", requireAdmin, (req, res) => {
    const body = req.body ?? {};
    store.updateMailSettings({
      enabled: Boolean(body.enabled),
      host: String(body.host ?? "").trim(),
      port: Number(body.port) || 587,
      secure: Boolean(body.secure),
      rejectUnauthorized: Boolean(body.rejectUnauthorized),
      user: String(body.user ?? "").trim(),
      ...(typeof body.password === "string" && body.password.length > 0
        ? { password: body.password }
        : {}),
      fromName: String(body.fromName ?? "BATIANADOLU Toplantı Yönetimi").trim(),
      fromEmail: String(body.fromEmail ?? "toplanti@baticim.com.tr").trim(),
    });
    store.flushSync();
    res.json({ ok: true, settings: publicMailSettings() });
  });

  app.post("/api/admin/mail/test", requireAdmin, async (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    const to = String(body.to ?? req.adminSession!.email).trim();
    const current = store.getState().mailSettings;
    const settings = {
      ...current,
      ...(typeof body.host === "string" ? { enabled: true, host: body.host.trim() } : {}),
      ...(body.port !== undefined ? { port: Number(body.port) || current.port } : {}),
      ...(typeof body.secure === "boolean" ? { secure: body.secure } : {}),
      ...(typeof body.rejectUnauthorized === "boolean"
        ? { rejectUnauthorized: body.rejectUnauthorized }
        : {}),
      ...(typeof body.user === "string" ? { user: body.user.trim() } : {}),
      ...(typeof body.password === "string" && body.password.length > 0
        ? { password: body.password }
        : {}),
      ...(typeof body.fromName === "string" ? { fromName: body.fromName.trim() } : {}),
      ...(typeof body.fromEmail === "string" ? { fromEmail: body.fromEmail.trim() } : {}),
    };
    const result = await sendMail(settings, {
      to,
      subject: "BATIANADOLU Toplantı Sistemi — SMTP Test E-postası",
      text: `Merhaba,\n\nBu mesaj BATIANADOLU Toplantı Salonu Rezervasyon Sistemi SMTP ayarlarını doğrulamak için gönderilmiştir.\nAlıcı: ${to}`,
    });
    if (!result.ok) {
      return res.status(502).json(result);
    }
    if (result.skipped) {
      return res.status(400).json({ ok: false, error: "SMTP ayarları aktif değil veya sunucu adresi eksik." });
    }
    return res.json({
      ok: true,
      to,
      response: result.response,
      messageId: result.messageId,
      accepted: result.accepted,
      rejected: result.rejected,
    });
  });

  // Admin: 30-Day Retention & Purge
  app.get("/api/admin/retention", requireAdmin, (_req, res) => {
    res.json({ retention: store.getRetentionStats() });
  });

  app.post("/api/admin/retention/purge", requireAdmin, (_req, res) => {
    const removed = store.purgeExpiredReservations(true);
    store.flushSync();
    res.json({ ok: true, removed, retention: store.getRetentionStats() });
  });

  // Admin: SQL / CSV Data Import (Today & Future Only)
  app.post("/api/admin/import/preview", requireAdmin, (req, res) => {
    const content = String(req.body?.content ?? "");
    const clearExisting = Boolean(req.body?.clearExisting);
    if (!content.trim()) {
      return res.status(400).json({ error: "İçe aktarılacak SQL veya CSV içeriği boş." });
    }
    const prepared = prepareImport(content, clearExisting);
    return res.json({ ok: true, preview: prepared.preview });
  });

  app.post("/api/admin/import/commit", requireAdmin, (req, res) => {
    const content = String(req.body?.content ?? "");
    const clearExisting = Boolean(req.body?.clearExisting);
    if (!content.trim()) {
      return res.status(400).json({ error: "İçe aktarılacak SQL veya CSV içeriği boş." });
    }
    const result = commitImport(content, clearExisting);
    return res.json({
      ok: true,
      result,
      schedules: store.getState().schedules,
      resources: store.getState().resources,
      reservations: store.getState().reservations.filter((r) => !isOlderThanRetention(r.date)),
      retention: store.getRetentionStats(),
    });
  });

  // Frontend serving (Vite middleware in dev, dist/ in production)
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    const rawHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
    const htmlCache = new Map<string, string>();
    const renderHtml = (basePath: string) => {
      const cached = htmlCache.get(basePath);
      if (cached) return cached;
      const baseHref = basePath ? `${basePath}/` : "/";
      const html = rawHtml
        .replace('href="/assets/', 'href="./assets/')
        .replace(
          "<head>",
          `<head>\n    <base href="${baseHref}" />\n    <meta name="app-base" content="${basePath}" />`,
        );
      htmlCache.set(basePath, html);
      return html;
    };

    app.use(express.static(distDir, { maxAge: "1h", index: false }));
    app.get("*", (req, res) => {
      const forwardedPrefix = normalizeBasePath(
        typeof req.headers["x-forwarded-prefix"] === "string"
          ? req.headers["x-forwarded-prefix"].split(",")[0]
          : "",
      );
      const effectiveBase = APP_BASE_PATH || forwardedPrefix;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.send(renderHtml(effectiveBase));
    });
  }

  app.listen(PORT, HOST, () => {
    const baseSuffix = APP_BASE_PATH ? `${APP_BASE_PATH}/` : "/";
    console.log(`[toplanti] Sunucu hazır: http://${HOST}:${PORT}${baseSuffix} (${IS_PROD ? "prod" : "dev"})`);
  });
}

startServer().catch((err) => {
  console.error("[toplanti] Sunucu başlatılamadı:", err);
  process.exit(1);
});
