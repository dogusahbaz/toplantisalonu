import type { SessionData } from "./types";

export const SESSION_COOKIE = "toplanti_session";

/** Demo hesapları — gerçek Auth.js entegrasyonunda kaldırılacak. */
export const ADMIN_EMAIL = "gokhansahbaz@baticim.com.tr";
export const VIEWER_EMAIL = "mehmet.dasdemir@baticim.com.tr";
export const DEMO_PASSWORD = "demo1234";

export function encodeSession(session: SessionData) {
  return encodeURIComponent(JSON.stringify(session));
}

export function decodeSession(value?: string | null): SessionData | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as SessionData;
    if (parsed?.uid && (parsed.role === "admin" || parsed.role === "user")) return parsed;
    return null;
  } catch {
    return null;
  }
}
