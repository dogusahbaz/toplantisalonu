"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck2,
  CalendarDays,
  Clock3,
  DoorOpen,
  Plus,
  Sparkles,
} from "lucide-react";
import { addDays, format } from "date-fns";
import { tr } from "date-fns/locale";
import { fromKey, isPastKey, isWeekend, toKey, upcomingWeekStart, weekDays } from "@/lib/date";
import { compareRoomNames, minutesToLabel } from "@/lib/utils";
import { useReservations } from "./ReservationProvider";
import { PageHeader, StatusBadge } from "./ui";

export function Dashboard() {
  const { reservations, canBook, currentUserId, currentUserName, resources } = useReservations();
  const today = useMemo(() => new Date(), []);
  const todayKey = toKey(today);
  const weekBase = useMemo(() => upcomingWeekStart(today), [today]);
  const weekendToday = isWeekend(today);

  // Takvimlerle aynı kural: geçmiş tarihler ve hafta sonu gizlenir.
  const active = useMemo(
    () =>
      reservations.filter(
        (r) => r.status !== "cancelled" && !isPastKey(r.date) && !isWeekend(fromKey(r.date)),
      ),
    [reservations],
  );

  const weekKeys = useMemo(
    () => new Set(weekDays(weekBase, 7).filter((d) => !isWeekend(d)).map(toKey)),
    [weekBase],
  );

  const todays = useMemo(
    () => active.filter((r) => r.date === todayKey).sort((a, b) => a.startMin - b.startMin),
    [active, todayKey],
  );
  const weekItems = useMemo(() => active.filter((r) => weekKeys.has(r.date)), [active, weekKeys]);
  const pending = useMemo(() => active.filter((r) => r.status === "pending"), [active]);
  const mine = useMemo(
    () => active.filter((r) => !!currentUserId && r.ownerId === currentUserId),
    [active, currentUserId],
  );
  const upcoming = useMemo(
    () =>
      active
        .filter((r) => r.date > todayKey)
        .sort((a, b) => (a.date === b.date ? a.startMin - b.startMin : a.date < b.date ? -1 : 1))
        .slice(0, 5),
    [active, todayKey],
  );

  const activeRooms = useMemo(
    () => resources.filter((r) => r.active).sort((a, b) => compareRoomNames(a.name, b.name)),
    [resources],
  );
  const todayMinutes = todays.reduce((acc, r) => acc + (r.endMin - r.startMin), 0);
  const occupancyPercent = Math.min(
    100,
    Math.round((todayMinutes / (activeRooms.length * 600)) * 100),
  );

  const roomUsage = useMemo(
    () =>
      activeRooms
        .map((room) => ({
          room,
          count: weekItems.filter((r) => r.resourceId === room.id).length,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
    [activeRooms, weekItems],
  );
  const maxUsage = Math.max(1, ...roomUsage.map((x) => x.count));

  const weekRange = `${format(weekBase, "d MMM", { locale: tr })} – ${format(
    addDays(weekBase, 4),
    "d MMM",
    { locale: tr },
  )}`;

  const kpis = [
    {
      label: "Bugünkü rezervasyon",
      value: todays.length,
      sub: `${formatHours(todayMinutes)} saat dolu`,
      icon: CalendarDays,
    },
    { label: "Bu hafta", value: weekItems.length, sub: weekRange, icon: CalendarCheck2 },
    { label: "Onay bekleyen", value: pending.length, sub: "Yönetici onayında", icon: Clock3 },
    { label: "Aktif salon", value: activeRooms.length, sub: `${weekItems.length} haftalık kayıt`, icon: DoorOpen },
  ] as const;

  return (
    <div>
      <PageHeader
        title={`Merhaba, ${currentUserName.split(" ")[0]}`}
        description={format(today, "d MMMM yyyy, EEEE", { locale: tr })}
        actions={
          canBook ? (
            <Link
              href="/schedule"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-md shadow-brand-900/20 hover:bg-brand-800"
            >
              <Plus className="h-4 w-4" /> Yeni rezervasyon
            </Link>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12px] font-semibold text-amber-700 ring-1 ring-amber-100">
              Görüntüleme modu
            </span>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {kpi.label}
                  </p>
                  <p className="mt-2 text-[26px] font-bold leading-none text-slate-900">
                    {kpi.value}
                  </p>
                  <p className="mt-1.5 text-[10.5px] text-slate-400">{kpi.sub}</p>
                </div>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 ring-1 ring-brand-100">
                  <Icon className="h-[18px] w-[18px] text-brand-700" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-[14px] font-bold text-slate-900">Bugünün programı</h2>
                <p className="text-[11px] text-slate-400">
                  {todays.length} toplantı · {activeRooms.length} salon
                </p>
              </div>
              <Link
                href="/schedule"
                className="text-[11.5px] font-semibold text-brand-700 hover:text-brand-900"
              >
                Takvimi aç →
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {todays.length === 0 && (
                <div className="px-5 py-10 text-center text-[12.5px] text-slate-400">
                  {weekendToday
                    ? "Hafta sonu olduğu için bugün rezervasyon gösterilmiyor."
                    : "Bugün için rezervasyon bulunmuyor."}
                </div>
              )}
              {todays.map((r) => {
                const room = resources.find((x) => x.id === r.resourceId);
                return (
                  <div key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="w-12 shrink-0 text-right">
                      <p className="text-[11.5px] font-bold text-slate-800">
                        {minutesToLabel(r.startMin)}
                      </p>
                      <p className="text-[9.5px] text-slate-400">{minutesToLabel(r.endMin)}</p>
                    </div>
                    <span
                      className={
                        "h-9 w-1 shrink-0 rounded-full bg-gradient-to-b " +
                        (room?.accent ?? "from-brand-500 to-brand-800")
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-slate-800">
                        {r.subject}
                      </p>
                      <p className="flex items-center gap-1.5 truncate text-[10.5px] text-slate-500">
                        <span
                          className={
                            "h-2 w-2 shrink-0 rounded-full bg-gradient-to-br " +
                            (room?.accent ?? "from-brand-500 to-brand-800")
                          }
                        />
                        <span className="truncate">
                          {room?.name ?? "Salon"} · {r.ownerName}
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <Clock3 className="h-3.5 w-3.5" />
                Günlük doluluk
                <span className="font-bold text-slate-800">%{occupancyPercent}</span>
              </div>
              <div className="h-1.5 w-40 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-800"
                  style={{ width: occupancyPercent + "%" }}
                />
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-[14px] font-bold text-slate-900">Yaklaşan toplantılar</h2>
              <Link
                href="/my-reservations"
                className="text-[11.5px] font-semibold text-brand-700 hover:text-brand-900"
              >
                Tümünü gör →
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {upcoming.length === 0 && (
                <div className="px-5 py-8 text-center text-[12.5px] text-slate-400">
                  Yaklaşan rezervasyon bulunmuyor.
                </div>
              )}
              {upcoming.map((r) => {
                const room = resources.find((x) => x.id === r.resourceId);
                return (
                  <div key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="w-14 shrink-0">
                      <p className="text-[11px] font-bold uppercase text-slate-700">
                        {format(fromKey(r.date), "d MMM", { locale: tr })}
                      </p>
                      <p className="text-[9.5px] text-slate-400">
                        {format(fromKey(r.date), "EEE", { locale: tr })}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold text-slate-800">
                        {r.subject}
                      </p>
                      <p className="flex items-center gap-1.5 truncate text-[10.5px] text-slate-500">
                        <span
                          className={
                            "h-2 w-2 shrink-0 rounded-full bg-gradient-to-br " +
                            (room?.accent ?? "from-brand-500 to-brand-800")
                          }
                        />
                        <span className="truncate">
                          {room?.name ?? "Salon"} · {r.ownerName}
                        </span>
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-slate-500">
                      {minutesToLabel(r.startMin)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-bold text-slate-900">Salon kullanımı</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                Bu hafta
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {roomUsage.map(({ room, count }) => {
                const pct = Math.max(4, Math.round((count / maxUsage) * 100));
                return (
                  <div key={room.id}>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="flex min-w-0 items-center gap-1.5 font-medium text-slate-600">
                        <span
                          className={"h-2 w-2 shrink-0 rounded-full bg-gradient-to-br " + room.accent}
                        />
                        <span className="truncate">{room.name}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-slate-400">{count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={"h-full rounded-full bg-gradient-to-r " + room.accent}
                        style={{ width: pct + "%" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {canBook && (
              <Link
                href="/admin/resources"
                className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-700 hover:text-brand-900"
              >
                Salonları yönet <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-800 to-brand-950 p-5 text-white shadow-lg shadow-brand-900/15">
            <Sparkles className="absolute -right-4 -top-4 h-24 w-24 text-white/5" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-100/70">
              Hızlı erişim
            </p>
            <p className="mt-2 text-[15px] font-bold leading-snug">Boş salonu tek tıkla bulun</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-white/80">
              Haftalık takvimde müsait saatlere tıklayarak rezervasyon oluşturabilirsiniz.
            </p>
            <Link
              href="/schedule"
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-[11.5px] font-semibold ring-1 ring-white/15 hover:bg-white/15"
            >
              Takvime git <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/my-reservations"
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition duration-200 hover:border-brand-200 hover:shadow"
            >
              <CalendarCheck2 className="h-5 w-5 text-teal-600" />
              <p className="mt-2 text-[19px] font-bold text-slate-900">{mine.length}</p>
              <p className="text-[10.5px] text-slate-400">Rezervasyonum</p>
            </Link>
            <Link
              href="/calendar"
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition duration-200 hover:border-brand-200 hover:shadow"
            >
              <DoorOpen className="h-5 w-5 text-brand-600" />
              <p className="mt-2 text-[19px] font-bold text-slate-900">{activeRooms.length}</p>
              <p className="text-[10.5px] text-slate-400">Aktif salon</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatHours(minutes: number) {
  const value = minutes / 60;
  return value.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
}
