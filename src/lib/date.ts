import { addDays, format, startOfWeek } from "date-fns";
import { tr } from "date-fns/locale";

export const DATE_KEY = "yyyy-MM-dd";

export function toKey(date: Date) {
  return format(date, DATE_KEY);
}

export function fromKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function weekStartOf(date: Date) {
  return startOfWeek(date, { weekStartsOn: 1 });
}

export function weekDays(anchor: Date, days = 7) {
  const start = weekStartOf(anchor);
  return Array.from({ length: days }, (_, i) => addDays(start, i));
}

/**
 * Görünür takvimin başlangıcı: hafta içi günler tükendiyse (Cmt/Paz)
 * bir sonraki Pazartesi'yi döndürür. Böylece "bu hafta" görünümünde
 * tamamen geçmiş bir hafta gösterilmez.
 */
export function upcomingWeekStart(date: Date) {
  const monday = weekStartOf(date);
  const friday = addDays(monday, 4);
  return toKey(date) > toKey(friday) ? addDays(monday, 7) : monday;
}

/** Bugünden itibaren ilk hafta içi günün anahtarı. */
export function nextWeekdayKey(date = new Date()) {
  let cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  while (isWeekend(cursor)) cursor = addDays(cursor, 1);
  return toKey(cursor);
}

export function formatDayLong(date: Date) {
  return format(date, "d MMMM yyyy, EEEE", { locale: tr });
}

export function formatDayShort(date: Date) {
  return format(date, "d MMM", { locale: tr });
}

export function formatWeekRange(days: Date[]) {
  if (days.length === 0) return "Gösterilecek gün yok";
  const first = days[0];
  const last = days[days.length - 1];
  const sameMonth = first.getMonth() === last.getMonth();
  if (sameMonth) {
    return `${format(first, "d", { locale: tr })} – ${format(last, "d MMMM yyyy", { locale: tr })}`;
  }
  return `${format(first, "d MMM", { locale: tr })} – ${format(last, "d MMM yyyy", { locale: tr })}`;
}

export function formatMonthTitle(date: Date) {
  return format(date, "MMMM yyyy", { locale: tr });
}

export function isSameDayKey(key: string, date: Date) {
  return key === toKey(date);
}

export function isTodayKey(key: string) {
  return isSameDayKey(key, new Date());
}

export function todayKey() {
  return toKey(new Date());
}

export function isPastKey(key: string) {
  return key < todayKey();
}

export function isWeekend(date: Date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

/** Kayıt saklama süresi (gün). Bu süreden eski kayıtlar listelenmez. */
export const RETENTION_DAYS = 30;

export function retentionCutoffKey(days = RETENTION_DAYS) {
  return toKey(addDays(new Date(), -days));
}

export function isOlderThanRetention(key: string, days = RETENTION_DAYS) {
  return key < retentionCutoffKey(days);
}
