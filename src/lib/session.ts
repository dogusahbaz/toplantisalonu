import { cookies } from "next/headers";
import { SESSION_COOKIE, decodeSession } from "./auth-shared";
import type { SessionData } from "./types";

export async function getSession(): Promise<SessionData | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}
