import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { users } from "./mock-data";
import type { Reservation } from "./types";

export type MailSettings = {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromName: string;
  fromEmail: string;
};

export const DEFAULT_MAIL_SETTINGS: MailSettings = {
  enabled: false,
  host: "",
  port: 587,
  secure: false,
  user: "",
  password: "",
  fromName: "BATIÇİM Toplantı Yönetimi",
  fromEmail: "toplanti@baticim.com.tr",
};

const SETTINGS_PATH =
  process.env.MAIL_SETTINGS_FILE ??
  path.join(process.cwd(), "data", "mail-settings.json");

export function readMailSettings(): MailSettings {
  try {
    const raw = fs.readFileSync(/* turbopackIgnore: true */ SETTINGS_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<MailSettings>;
    return {
      ...DEFAULT_MAIL_SETTINGS,
      ...parsed,
      port: Number(parsed.port) || DEFAULT_MAIL_SETTINGS.port,
    };
  } catch {
    return { ...DEFAULT_MAIL_SETTINGS };
  }
}

export function writeMailSettings(next: Partial<MailSettings>): MailSettings {
  const merged: MailSettings = {
    ...readMailSettings(),
    ...next,
    port: Number(next.port ?? readMailSettings().port) || DEFAULT_MAIL_SETTINGS.port,
    secure: Boolean(next.secure ?? readMailSettings().secure),
    enabled: Boolean(next.enabled ?? readMailSettings().enabled),
  };

  fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true });
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(merged, null, 2), "utf8");
  return merged;
}

/** Arayüze gönderirken şifreyi asla açık göstermeyiz. */
export function publicMailSettings(settings: MailSettings) {
  return {
    enabled: settings.enabled,
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    user: settings.user,
    fromName: settings.fromName,
    fromEmail: settings.fromEmail,
    hasPassword: Boolean(settings.password),
  };
}

export function isMailConfigured(settings: MailSettings) {
  return Boolean(settings.enabled && settings.host && settings.fromEmail);
}

function createTransport(settings: MailSettings) {
  return nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: settings.user ? { user: settings.user, pass: settings.password } : undefined,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
}

export type SendResult = { ok: true; skipped?: boolean } | { ok: false; error: string };

export async function sendMail(
  settings: MailSettings,
  message: { to: string; subject: string; text: string; html?: string },
): Promise<SendResult> {
  if (!isMailConfigured(settings)) return { ok: true, skipped: true };
  if (!message.to) return { ok: false, error: "Alıcı adresi bulunamadı." };

  try {
    const transport = createTransport(settings);
    await transport.sendMail({
      from: `"${settings.fromName}" <${settings.fromEmail}>`,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return { ok: true };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Bilinmeyen hata";
    return { ok: false, error: detail };
  }
}

export function ownerEmailOf(ownerId: string) {
  return users.find((u) => u.id === ownerId)?.email ?? "";
}

const TR_DATE = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  weekday: "long",
  timeZone: "Europe/Istanbul",
});

function minutesToLabel(min: number) {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function buildReservationMail(input: {
  reservation: Reservation;
  resourceName: string;
  location?: string;
}) {
  const { reservation, resourceName, location } = input;
  const date = TR_DATE.format(new Date(`${reservation.date}T12:00:00`));
  const time = `${minutesToLabel(reservation.startMin)} – ${minutesToLabel(reservation.endMin)}`;
  const status =
    reservation.status === "pending"
      ? "Onay bekliyor"
      : reservation.status === "cancelled"
        ? "İptal edildi"
        : "Onaylandı";

  const subject = `Rezervasyon: ${reservation.subject} · ${date} ${minutesToLabel(reservation.startMin)}`;
  const lines = [
    `Merhaba ${reservation.ownerName},`,
    "",
    "Toplantı salonu rezervasyonunuz oluşturuldu.",
    "",
    `Konu      : ${reservation.subject}`,
    `Salon     : ${resourceName}${location ? ` (${location})` : ""}`,
    `Tarih     : ${date}`,
    `Saat      : ${time}`,
    `Durum     : ${status}`,
    reservation.attendees ? `Katılımcı : ${reservation.attendees} kişi` : "",
    reservation.description ? `Not       : ${reservation.description}` : "",
    "",
    "Bu e-posta BATIÇİM Toplantı Yönetimi tarafından otomatik gönderilmiştir.",
  ].filter(Boolean);

  const text = lines.join("\n");
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#0f172a;line-height:1.6">
  <p>Merhaba <strong>${escapeHtml(reservation.ownerName)}</strong>,</p>
  <p>Toplantı salonu rezervasyonunuz oluşturuldu.</p>
  <table style="border-collapse:collapse">
    <tr><td style="padding:4px 12px 4px 0;color:#64748b">Konu</td><td style="padding:4px 0"><strong>${escapeHtml(reservation.subject)}</strong></td></tr>
    <tr><td style="padding:4px 12px 4px 0;color:#64748b">Salon</td><td style="padding:4px 0">${escapeHtml(resourceName)}${location ? ` · ${escapeHtml(location)}` : ""}</td></tr>
    <tr><td style="padding:4px 12px 4px 0;color:#64748b">Tarih</td><td style="padding:4px 0">${escapeHtml(date)}</td></tr>
    <tr><td style="padding:4px 12px 4px 0;color:#64748b">Saat</td><td style="padding:4px 0">${escapeHtml(time)}</td></tr>
    <tr><td style="padding:4px 12px 4px 0;color:#64748b">Durum</td><td style="padding:4px 0">${escapeHtml(status)}</td></tr>
    ${reservation.attendees ? `<tr><td style="padding:4px 12px 4px 0;color:#64748b">Katılımcı</td><td style="padding:4px 0">${reservation.attendees} kişi</td></tr>` : ""}
    ${reservation.description ? `<tr><td style="padding:4px 12px 4px 0;color:#64748b">Not</td><td style="padding:4px 0">${escapeHtml(reservation.description)}</td></tr>` : ""}
  </table>
  <p style="margin-top:18px;color:#94a3b8;font-size:12px">Bu e-posta BATIÇİM Toplantı Yönetimi tarafından otomatik gönderilmiştir.</p>
</div>`;

  return { subject, text, html };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
