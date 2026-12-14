import { NextResponse } from "next/server";
import {
  ADMIN_EMAIL,
  DEMO_PASSWORD,
  SESSION_COOKIE,
  encodeSession,
} from "@/lib/auth-shared";
import { users } from "@/lib/mock-data";
import type { SessionData } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
  };

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!email || !password) {
    return NextResponse.json({ error: "E-posta ve şifre zorunludur." }, { status: 400 });
  }
  if (password !== DEMO_PASSWORD) {
    return NextResponse.json({ error: "E-posta veya şifre hatalı." }, { status: 401 });
  }

  const user = users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    return NextResponse.json(
      { error: "Bu e-posta adresi kayıtlı değil. BT ile iletişime geçin." },
      { status: 401 },
    );
  }

  const isAdmin = email === ADMIN_EMAIL.toLowerCase();
  const session: SessionData = {
    uid: user.id,
    role: isAdmin ? "admin" : "user",
    email: user.email,
  };

  const response = NextResponse.json({ ok: true, role: session.role });
  response.cookies.set(SESSION_COOKIE, encodeSession(session), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
    secure: false, // intranet HTTP; TLS sonrası true yapılmalı
  });
  return response;
}
