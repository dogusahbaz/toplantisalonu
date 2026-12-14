import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  publicMailSettings,
  readMailSettings,
  writeMailSettings,
  type MailSettings,
} from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "admin") return null;
  return session;
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  return NextResponse.json({ settings: publicMailSettings(readMailSettings()) });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  let body: Partial<MailSettings> & { password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const current = readMailSettings();
  const next: Partial<MailSettings> = {
    enabled: Boolean(body.enabled),
    host: String(body.host ?? "").trim(),
    port: Number(body.port) || 587,
    secure: Boolean(body.secure),
    user: String(body.user ?? "").trim(),
    fromName: String(body.fromName ?? "").trim() || current.fromName,
    fromEmail: String(body.fromEmail ?? "").trim(),
  };

  // Boş şifre gönderilirse mevcut şifre korunur.
  if (typeof body.password === "string" && body.password.length > 0) {
    next.password = body.password;
  }

  if (next.enabled) {
    if (!next.host) {
      return NextResponse.json({ error: "SMTP sunucu adresi zorunludur." }, { status: 400 });
    }
    if (!next.fromEmail || !next.fromEmail.includes("@")) {
      return NextResponse.json({ error: "Geçerli bir gönderen e-posta adresi girin." }, { status: 400 });
    }
  }

  const saved = writeMailSettings(next);
  return NextResponse.json({ ok: true, settings: publicMailSettings(saved) });
}
