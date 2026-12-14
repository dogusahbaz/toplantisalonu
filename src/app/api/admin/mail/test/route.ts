import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { readMailSettings, sendMail } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  let to = session.email;
  try {
    const body = (await request.json()) as { to?: string };
    if (body.to?.trim()) to = body.to.trim();
  } catch {
    // gövde opsiyonel
  }

  const settings = readMailSettings();
  const result = await sendMail(settings, {
    to,
    subject: "BATIÇİM Toplantı Yönetimi · SMTP test",
    text: [
      "Bu bir SMTP test e-postasıdır.",
      "",
      "Bu mesajı aldıysanız rezervasyon bildirimleri de gönderilebilir.",
      `Gönderim zamanı: ${new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}`,
    ].join("\n"),
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 502 });
  }
  if (result.skipped) {
    return NextResponse.json(
      { ok: false, error: "E-posta gönderimi kapalı veya SMTP ayarları eksik." },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true, to });
}
