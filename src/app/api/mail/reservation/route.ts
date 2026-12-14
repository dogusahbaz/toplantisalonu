import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  buildReservationMail,
  isMailConfigured,
  ownerEmailOf,
  readMailSettings,
  sendMail,
} from "@/lib/mail";
import type { Reservation } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  let body: {
    reservation?: Reservation;
    resourceName?: string;
    location?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const reservation = body.reservation;
  if (!reservation?.id || !reservation.ownerId || !reservation.date) {
    return NextResponse.json({ error: "Rezervasyon bilgisi eksik." }, { status: 400 });
  }

  const settings = readMailSettings();
  if (!isMailConfigured(settings)) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const to = ownerEmailOf(reservation.ownerId);
  if (!to) {
    return NextResponse.json({ ok: true, skipped: true, reason: "Sahibin e-posta adresi yok." });
  }

  const message = buildReservationMail({
    reservation,
    resourceName: body.resourceName || "Toplantı salonu",
    location: body.location,
  });

  const result = await sendMail(settings, { to, ...message });
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 502 });
  }

  return NextResponse.json({ ok: true, to });
}
