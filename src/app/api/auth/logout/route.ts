import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-shared";

export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  response.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}

export async function POST(request: Request) {
  return GET(request);
}
