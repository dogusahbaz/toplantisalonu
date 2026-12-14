import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Salon adları için doğal (sayı farkındalıklı) sıralama.
 * T1, T2, T10 gibi adlar rakam sırasına göre dizilir; diğer adlar
 * Türkçe alfabetik düzende kalır.
 */
const roomNameCollator = new Intl.Collator("tr", { numeric: true, sensitivity: "base" });

export function compareRoomNames(a: string, b: string) {
  return roomNameCollator.compare(a, b);
}

export function minutesToLabel(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function minutesTo12h(min: number) {
  const h24 = Math.floor(min / 60);
  const m = min % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function durationLabel(startMin: number, endMin: number) {
  const total = Math.max(0, endMin - startMin);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h} sa ${m} dk`;
  if (h) return `${h} sa`;
  return `${m} dk`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
}

export function roomCode(name: string) {
  const t = name.match(/^(T\d+)/i);
  if (t) return t[1].toUpperCase();
  if (/mavi/i.test(name)) return "İM";
  if (/turuncu/i.test(name)) return "İT";
  if (/konferans/i.test(name)) return "KF";
  if (/yönetim kurulu/i.test(name)) return "YK";
  if (/eğitim/i.test(name)) return "EĞ";
  if (/^HB\b/i.test(name)) return "HB";
  if (/batısöke/i.test(name)) return "BS";
  return initials(name);
}


export const SLOT_MINUTES = 30;

/**
 * Güvenli bağlam (HTTPS/localhost) dışında `crypto.randomUUID` bulunmayabilir.
 * İntranet HTTP kullanımında da çalışan basit bir kimlik üretici.
 */
export function newId(prefix = "id") {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return `${prefix}-${uuid}`;
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
