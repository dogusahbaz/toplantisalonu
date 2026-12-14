"use client";

import { useMemo, useState } from "react";
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  addMonths,
} from "date-fns";
import { tr } from "date-fns/locale";
import { AlertTriangle, CalendarDays, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { schedules } from "@/lib/mock-data";
import { formatMonthTitle, fromKey, isTodayKey, isPastKey, isWeekend, toKey } from "@/lib/date";
import { cn, compareRoomNames, minutesToLabel } from "@/lib/utils";
import { useReservations } from "./ReservationProvider";
import { PageHeader, StatusBadge } from "./ui";
import { ReservationDetail } from "./WeekGrid";

const WEEKDAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

export function MonthCalendar() {
  const { reservations, cancelReservation, canBook, currentUserId, resources } = useReservations();
  const [scheduleId, setScheduleId] = useState("s1");
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [detailId, setDetailId] = useState<string | null>(null);
  const [dayKey, setDayKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rooms = useMemo(
    () =>
      resources
        .filter((r) => r.scheduleId === scheduleId && r.active)
        .sort((a, b) => compareRoomNames(a.name, b.name)),
    [scheduleId, resources],
  );
  const roomIds = useMemo(() => new Set(rooms.map((r) => r.id)), [rooms]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [month]);

  const visible = useMemo(
    () =>
      reservations.filter(
        (r) => r.status !== "cancelled" && !isPastKey(r.date) && roomIds.has(r.resourceId),
      ),
    [reservations, roomIds],
  );

  const visibleDays = useMemo(
    () => days.filter((d) => !isWeekend(d) && !isPastKey(toKey(d))),
    [days],
  );

  // Geçmiş tarihli kayıtlar görünümden gizlenir; kullanıcıya bilgi verilir.
  const pastCount = useMemo(
    () =>
      reservations.filter(
        (r) => r.status !== "cancelled" && roomIds.has(r.resourceId) && isPastKey(r.date),
      ).length,
    [reservations, roomIds],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, typeof reservations>();
    for (const day of visibleDays) {
      const key = toKey(day);
      map.set(key, visible.filter((r) => r.date === key).sort((a, b) => a.startMin - b.startMin));
    }
    return map;
  }, [visibleDays, visible]);

  const monthReservations = useMemo(
    () => visible.filter((r) => isSameMonth(fromKey(r.date), month)),
    [visible, month],
  );

  const totalMinutes = monthReservations.reduce((acc, r) => acc + (r.endMin - r.startMin), 0);
  const hours = Math.round(totalMinutes / 60);
  const capacityHours = rooms.length * 10 * 22;
  const occupancy = capacityHours ? Math.min(100, Math.round((hours / capacityHours) * 100)) : 0;

  const busiest = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of monthReservations) count.set(r.resourceId, (count.get(r.resourceId) ?? 0) + 1);
    const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
    return top ? resources.find((r) => r.id === top[0]) : undefined;
  }, [monthReservations]);

  const detail = detailId ? reservations.find((r) => r.id === detailId) ?? null : null;
  const dayList = dayKey ? byDay.get(dayKey) ?? [] : [];

  return (
    <div>
      <PageHeader
        title="Aylık Görünüm"
        description="Tüm salon rezervasyonlarını ay bazında görüntüleyin."
        actions={
          canBook ? (
            <a
              href="/schedule"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-md shadow-brand-900/20 hover:bg-brand-800"
            >
              <Plus className="h-4 w-4" />
              Yeni rezervasyon
            </a>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12px] font-semibold text-amber-700 ring-1 ring-amber-100">
              Görüntüleme modu
            </span>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <select
          value={scheduleId}
          onChange={(e) => setScheduleId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[12.5px] font-semibold text-slate-700 outline-none focus:border-brand-400"
        >
          {schedules.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="flex items-center rounded-xl border border-slate-200 bg-white">
          <button onClick={() => setMonth((m) => addMonths(m, -1))} className="p-2.5 text-slate-500 hover:text-slate-900" aria-label="Önceki ay">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="border-x border-slate-100 px-4 text-[12.5px] font-semibold capitalize text-slate-800">
            {formatMonthTitle(month)}
          </span>
          <button onClick={() => setMonth((m) => addMonths(m, 1))} className="p-2.5 text-slate-500 hover:text-slate-900" aria-label="Sonraki ay">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={() => setMonth(startOfMonth(new Date()))}
          className="rounded-xl border border-slate-200 px-3 py-2.5 text-[12px] font-semibold text-slate-600 hover:bg-slate-50"
        >
          Bu ay
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand-600" /> Rezerv edildi</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-teal-600" /> Benim</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Onay bekliyor</span>
        </div>
      </div>

      {pastCount > 0 && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11.5px] leading-relaxed text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>{pastCount} geçmiş tarihli rezervasyon</strong> takvimden gizlendi. Geçmiş
            tarihlere yeni rezervasyon oluşturulamaz; geçmiş kayıtlar arşivde tutulur.
          </span>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="grid grid-cols-5 border-b border-slate-200 bg-slate-50/80">
            {WEEKDAYS.slice(0, 5).map((d) => (
              <div key={d} className="px-3 py-2.5 text-center text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-5">
            {visibleDays.map((day) => {
              const key = toKey(day);
              const items = byDay.get(key) ?? [];
              const inMonth = isSameMonth(day, month);
              const today = isTodayKey(key);
              return (
                <div
                  key={key}
                  className={cn(
                    "min-h-[128px] border-b border-r border-slate-100 p-1.5 last:border-r-0",
                    !inMonth && "bg-slate-50/60",
                    today && "bg-brand-50/50 ring-1 ring-inset ring-brand-200",
                  )}
                >
                  <div className="mb-1 flex items-center justify-between px-1">
                    <span
                      className={cn(
                        "grid h-6 min-w-6 place-items-center rounded-lg px-1 text-[11px] font-bold",
                        today ? "bg-brand-900 text-white" : inMonth ? "text-slate-700" : "text-slate-300",
                      )}
                    >
                      {format(day, "d")}
                    </span>
                    {items.length > 0 && (
                      <span className="text-[9px] font-semibold text-slate-400">{items.length}</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {items.slice(0, 3).map((r) => {
                      const mine = !!currentUserId && r.ownerId === currentUserId;
                      const pending = r.status === "pending";
                      return (
                        <button
                          key={r.id}
                          onClick={() => setDetailId(r.id)}
                          className={cn(
                            "block w-full truncate rounded-md px-1.5 py-1 text-left text-[9.5px] font-semibold leading-tight ring-1 transition hover:brightness-95",
                            pending
                              ? "bg-amber-50 text-amber-800 ring-amber-200"
                              : mine
                                ? "bg-teal-50 text-teal-800 ring-teal-200"
                                : "bg-brand-50 text-brand-800 ring-brand-100",
                          )}
                          title={`${r.subject} · ${r.ownerName}`}
                        >
                          <span className="opacity-70">{minutesToLabel(r.startMin)}</span> {r.ownerName.split(" ")[0]}
                          <span className="block truncate font-medium opacity-75">{r.subject}</span>
                        </button>
                      );
                    })}
                    {items.length > 3 && (
                      <button
                        onClick={() => setDayKey(key)}
                        className="w-full rounded-md bg-slate-100 px-1.5 py-0.5 text-left text-[9px] font-bold text-slate-500 hover:bg-slate-200"
                      >
                        +{items.length - 3} rezervasyon daha
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-[12px] font-bold text-slate-800">
              <CalendarDays className="h-4 w-4 text-brand-600" />
              Ay özeti
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Rezervasyon</p>
                <p className="mt-1 text-[20px] font-bold text-slate-900">{monthReservations.length}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Toplam saat</p>
                <p className="mt-1 text-[20px] font-bold text-slate-900">{hours}<span className="ml-1 text-[11px] font-medium text-slate-400">sa</span></p>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Doluluk oranı</span>
                <span className="text-slate-800">%{occupancy}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-800" style={{ width: `${occupancy}%` }} />
              </div>
              <p className="mt-1.5 text-[10px] text-slate-400">Hafta içi 08:00–18:00 kapasitesine göre</p>
            </div>

            {busiest && (
              <div className="mt-4 rounded-xl bg-brand-50/70 p-3 ring-1 ring-brand-100">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-500">En yoğun salon</p>
                <p className="mt-1 text-[12px] font-bold text-brand-900">{busiest.name}</p>
                <p className="text-[10.5px] text-brand-600">{busiest.location} · {busiest.capacity} kişi</p>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between rounded-xl bg-amber-50 p-3 ring-1 ring-amber-100">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-600">Onay bekleyen</p>
                <p className="text-[18px] font-bold text-amber-800">{visible.filter((r) => r.status === "pending" && isSameMonth(fromKey(r.date), month)).length}</p>
              </div>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-100 text-amber-600">!</span>
            </div>
          </div>

          <div className="rounded-2xl border border-dashed border-brand-200 bg-gradient-to-br from-brand-50 to-white p-4">
            <p className="text-[12px] font-bold text-brand-900">İpucu</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
              Haftalık takvimde boş bir saat aralığına tıklayarak saniyeler içinde rezervasyon oluşturabilirsiniz.
            </p>
            <a href="/schedule" className="mt-2 inline-flex text-[11.5px] font-semibold text-brand-700 hover:text-brand-900">
              Haftalık takvime git →
            </a>
          </div>
        </div>
      </div>

      {detail && (
        <ReservationDetail
          reservation={detail}
          canBook={canBook}
          currentUserId={currentUserId}
          onClose={() => setDetailId(null)}
          onCancel={() => {
            cancelReservation(detail.id);
            setDetailId(null);
            setToast("Rezervasyon iptal edildi.");
          }}
        />
      )}

      {dayKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]" onClick={() => setDayKey(null)} />
          <div className="animate-pop relative max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">{format(fromKey(dayKey), "d MMMM yyyy, EEEE", { locale: tr })}</h3>
                <p className="text-[11.5px] text-slate-500">{dayList.length} rezervasyon</p>
              </div>
              <button onClick={() => setDayKey(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {dayList.map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    setDayKey(null);
                    setDetailId(r.id);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-left hover:border-brand-200 hover:bg-brand-50/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-slate-800">{r.subject}</p>
                    <p className="truncate text-[10.5px] text-slate-500">{r.ownerName} · {resources.find((x) => x.id === r.resourceId)?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10.5px] font-bold text-slate-700">{minutesToLabel(r.startMin)}</p>
                    <StatusBadge status={r.status} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] rounded-xl bg-slate-900 px-4 py-3 text-[12.5px] font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
