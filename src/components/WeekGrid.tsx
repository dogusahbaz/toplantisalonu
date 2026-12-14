"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Info,
  MapPin,
  Plus,
  Users,
  X,
} from "lucide-react";
import { addDays, format } from "date-fns";
import { tr } from "date-fns/locale";
import { schedules } from "@/lib/mock-data";
import type { NewReservationInput, Reservation, Resource } from "@/lib/types";
import {
  formatDayLong,
  formatWeekRange,
  fromKey,
  isTodayKey,
  isPastKey,
  isWeekend,
  nextWeekdayKey,
  toKey,
  upcomingWeekStart,
  weekDays,
} from "@/lib/date";
import { cn, compareRoomNames, durationLabel, minutesToLabel } from "@/lib/utils";
import { useReservations } from "./ReservationProvider";
import { PageHeader, StatusBadge } from "./ui";

const OPEN = 8 * 60;
const CLOSE = 18 * 60;
const STEP = 30;

export function WeekGrid() {
  const { reservations, createReservation, cancelReservation, canBook, currentUserId, resources } =
    useReservations();
  const [scheduleId, setScheduleId] = useState("s1");
  const [anchor, setAnchor] = useState(() => upcomingWeekStart(new Date()));
  const [dayFilter, setDayFilter] = useState<"all" | number>("all");
  const [createState, setCreateState] = useState<{ resourceId: string; date: string; startMin: number } | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const minDate = useMemo(() => toKey(new Date()), []);
  const schedule = schedules.find((s) => s.id === scheduleId) ?? schedules[0];
  const days = useMemo(
    () => weekDays(anchor, 7).filter((d) => !isWeekend(d) && !isPastKey(toKey(d))),
    [anchor],
  );
  const rooms = useMemo(
    () =>
      resources
        .filter((r) => r.scheduleId === scheduleId && r.active)
        .sort((a, b) => compareRoomNames(a.name, b.name)),
    [scheduleId, resources],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, Reservation[]>();
    for (const day of days) {
      const key = toKey(day);
      map.set(
        key,
        reservations
          .filter((r) => r.date === key && r.status !== "cancelled" && rooms.some((room) => room.id === r.resourceId))
          .sort((a, b) => a.startMin - b.startMin),
      );
    }
    return map;
  }, [days, reservations, rooms]);

  const detail = detailId ? reservations.find((r) => r.id === detailId) ?? null : null;
  const total = [...byDay.values()].reduce((acc, list) => acc + list.length, 0);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const shiftWeek = (direction: number) => {
    setDayFilter("all");
    setAnchor((d) => addDays(d, direction * 7));
  };

  const openCreate = (resourceId?: string, date?: string, startMin = 9 * 60) => {
    if (!canBook) return;
    const fallbackRoom = resourceId ?? rooms[0]?.id;
    if (!fallbackRoom) return;
    const fallbackDate = date ?? nextWeekdayKey();
    const snapped = Math.min(Math.max(startMin, OPEN), CLOSE - STEP);
    setCreateState({ resourceId: fallbackRoom, date: fallbackDate, startMin: snapped });
  };

  const activeDay = dayFilter === "all" ? null : (days[dayFilter] ?? null);
  const visibleDays = activeDay ? [activeDay] : days;

  return (
    <div>
      <PageHeader
        title="Haftalık Takvim"
        description={
          canBook
            ? "Salon müsaitliğini görüntüleyin, boş bir saat aralığına tıklayarak rezervasyon oluşturun."
            : "Salon müsaitliğini görüntülüyorsunuz. Rezervasyon oluşturma yalnızca yöneticiye açıktır; talebinizi yöneticiye iletebilirsiniz."
        }
        actions={
          canBook ? (
            <button
              onClick={() => openCreate()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-md shadow-brand-900/20 transition hover:bg-brand-800"
            >
              <Plus className="h-4 w-4" />
              Yeni rezervasyon
            </button>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12px] font-semibold text-amber-700 ring-1 ring-amber-100">
              Görüntüleme modu · rezervasyon yapılamaz
            </span>
          )
        }
      />

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={scheduleId}
              onChange={(e) => {
                setScheduleId(e.target.value);
                setDayFilter("all");
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[12.5px] font-semibold text-slate-700 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            >
              {schedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="flex items-center rounded-xl border border-slate-200 bg-white">
              <button onClick={() => shiftWeek(-1)} className="p-2.5 text-slate-500 hover:text-slate-900" aria-label="Önceki hafta">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="border-x border-slate-100 px-3 text-[12.5px] font-semibold text-slate-800">
                {formatWeekRange(days)}
              </span>
              <button onClick={() => shiftWeek(1)} className="p-2.5 text-slate-500 hover:text-slate-900" aria-label="Sonraki hafta">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={() => setAnchor(upcomingWeekStart(new Date()))}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[12px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              Bu hafta
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand-600" /> Rezerv edildi</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-teal-600" /> Benim rezervasyonum</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Onay bekliyor</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm border border-slate-200 bg-white" /> Müsait</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          <button
            onClick={() => setDayFilter("all")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition",
              dayFilter === "all" ? "bg-brand-900 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200",
            )}
          >
            Tüm hafta
          </button>
          {days.map((day, i) => (
            <button
              key={toKey(day)}
              onClick={() => setDayFilter(i)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition",
                dayFilter === i ? "bg-brand-900 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200",
                isTodayKey(toKey(day)) && dayFilter !== i && "ring-1 ring-brand-300",
              )}
            >
              {format(day, "EEE d", { locale: tr })}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-slate-400">{total} rezervasyon · {rooms.length} salon</span>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {visibleDays.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <CalendarDays className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-slate-700">Bu haftada gösterilecek gün yok</p>
              <p className="mt-1 text-[12px] text-slate-400">
                Hafta sonu ve geçmiş tarihler takvimde gösterilmez. Sonraki haftaya geçebilirsiniz.
              </p>
            </div>
            <button
              onClick={() => shiftWeek(1)}
              className="rounded-xl bg-brand-900 px-4 py-2.5 text-[12px] font-semibold text-white hover:bg-brand-800"
            >
              Sonraki hafta
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <div className="min-w-[880px]">
              {visibleDays.map((day) => (
                <DaySection
                  key={toKey(day)}
                  day={day}
                  rooms={rooms}
                  reservations={byDay.get(toKey(day)) ?? []}
                  canBook={canBook}
                  currentUserId={currentUserId}
                  onSlotClick={(resourceId, startMin) => openCreate(resourceId, toKey(day), startMin)}
                  onReservationClick={setDetailId}
                />
              ))}
            </div>
          </div>
        )}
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

      {createState && (
        <CreateDialog
          key={`${createState.resourceId}-${createState.date}-${createState.startMin}`}
          initial={createState}
          rooms={rooms}
          minDate={minDate}
          onClose={() => setCreateState(null)}
          onSubmit={createReservation}
          onCreated={(reservation) => {
            setCreateState(null);
            setDetailId(reservation.id);
            setToast(reservation.status === "pending" ? "Talebiniz onaya gönderildi." : "Rezervasyonunuz oluşturuldu.");
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] flex items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-[12.5px] font-medium text-white shadow-2xl">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500">
            <Check className="h-3.5 w-3.5" />
          </span>
          {toast}
        </div>
      )}
    </div>
  );
}

function DaySection({
  day,
  rooms,
  reservations,
  canBook,
  currentUserId,
  onSlotClick,
  onReservationClick,
}: {
  day: Date;
  rooms: Resource[];
  reservations: Reservation[];
  canBook: boolean;
  currentUserId: string | null;
  onSlotClick: (resourceId: string, startMin: number) => void;
  onReservationClick: (id: string) => void;
}) {
  const key = toKey(day);
  const today = isTodayKey(key);
  const hours = Array.from({ length: (CLOSE - OPEN) / 60 }, (_, i) => OPEN + i * 60);

  return (
    <section className={cn("border-b border-slate-200 last:border-b-0", today && "bg-brand-50/30")}>
      <div className="flex items-stretch border-b border-slate-200 bg-slate-50/80">
        <div className={cn("sticky left-0 z-20 flex w-[210px] shrink-0 items-center gap-3 border-r border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur")}>
          <div
            className={cn(
              "grid h-10 w-10 place-items-center rounded-xl text-center",
              today ? "bg-brand-900 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200",
            )}
          >
            <span className="text-[15px] font-bold leading-none">{format(day, "d")}</span>
            <span className="text-[8.5px] font-semibold uppercase leading-none opacity-70">{format(day, "MMM", { locale: tr })}</span>
          </div>
          <div>
            <div className="text-[12.5px] font-bold text-slate-800">
              {format(day, "EEEE", { locale: tr })}
              {today && <span className="ml-2 rounded-full bg-accent-500 px-1.5 py-0.5 text-[8.5px] font-bold uppercase text-white">Bugün</span>}
            </div>
            <div className="text-[10.5px] text-slate-400">
              {format(day, "d MMMM yyyy", { locale: tr })} · {reservations.length} rezervasyon
            </div>
          </div>
        </div>

        <div className="relative flex flex-1">
          {hours.map((h) => (
            <div key={h} className="relative flex-1 border-l border-slate-200 px-1 py-3 first:border-l-0">
              <span className="text-[9.5px] font-semibold text-slate-400">{minutesToLabel(h)}</span>
            </div>
          ))}
          <span className="pointer-events-none absolute right-2 top-3 text-[9.5px] font-semibold text-slate-400">18:00</span>
        </div>
      </div>

      {rooms.map((room) => {
        const items = reservations.filter((r) => r.resourceId === room.id);
        return (
          <div key={room.id} className="group flex items-stretch border-b border-slate-200 last:border-b-0 hover:bg-slate-50/40">
            <div className="sticky left-0 z-10 flex w-[210px] shrink-0 items-center border-r border-slate-200 bg-white px-4 py-2.5 group-hover:bg-slate-50">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-[11.5px] font-semibold text-slate-700" title={room.name}>
                  <span className={"h-2 w-2 shrink-0 rounded-full bg-gradient-to-br " + room.accent} />
                  <span className="truncate">{room.name}</span>
                </p>
                <p className="truncate text-[9.5px] text-slate-400">
                  {room.location} · {room.capacity} kişi
                </p>
              </div>
            </div>

            <div
              className={cn(
                "relative h-[46px] flex-1",
                canBook ? "cursor-crosshair" : "cursor-default",
              )}
              style={{
                backgroundImage:
                  "repeating-linear-gradient(to right, var(--grid-hour) 0, var(--grid-hour) 1px, transparent 1px, transparent 10%), repeating-linear-gradient(to right, var(--grid-half) 0, var(--grid-half) 1px, transparent 1px, transparent 5%)",
              }}
              onClick={(e) => {
                if (!canBook) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (e.clientX - rect.left) / rect.width;
                const raw = OPEN + ratio * (CLOSE - OPEN);
                const snapped = Math.floor(raw / STEP) * STEP;
                onSlotClick(room.id, snapped);
              }}
            >
              {items.map((r) => {
                const left = ((r.startMin - OPEN) / (CLOSE - OPEN)) * 100;
                const width = ((r.endMin - r.startMin) / (CLOSE - OPEN)) * 100;
                const mine = !!currentUserId && r.ownerId === currentUserId;
                const pending = r.status === "pending";
                const narrow = width < 9;
                return (
                  <button
                    key={r.id}
                    title={`${r.subject} · ${r.ownerName} · ${minutesToLabel(r.startMin)}–${minutesToLabel(r.endMin)}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onReservationClick(r.id);
                    }}
                    style={{ left: `${left}%`, width: `calc(${width}% - 3px)` }}
                    className={cn(
                      "absolute top-[5px] z-[5] flex h-[36px] items-center gap-1.5 overflow-hidden rounded-md px-2 text-left shadow-sm ring-1 transition hover:z-20 hover:shadow-md",
                      pending
                        ? "bg-amber-400 text-amber-950 ring-amber-500/40 hover:bg-amber-300"
                        : mine
                          ? "bg-teal-600 text-white ring-teal-700/30 hover:bg-teal-500"
                          : "bg-brand-600 text-white ring-brand-700/30 hover:bg-brand-500",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10.5px] font-bold leading-tight">{r.ownerName}</span>
                      {!narrow && (
                        <span className="block truncate text-[9px] leading-tight opacity-85">
                          {minutesToLabel(r.startMin)} · {r.subject}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function DialogShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className="animate-pop relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:max-w-[520px] sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <h2 className="text-[15px] font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[11.5px] text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Kapat">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function CreateDialog({
  initial,
  rooms,
  minDate,
  onClose,
  onSubmit,
  onCreated,
}: {
  initial: { resourceId: string; date: string; startMin: number };
  rooms: Resource[];
  minDate: string;
  onClose: () => void;
  onSubmit: (input: NewReservationInput) => { ok: true; reservation: Reservation } | { ok: false; error: string };
  onCreated: (reservation: Reservation) => void;
}) {
  const [resourceId, setResourceId] = useState(initial.resourceId);
  const [date, setDate] = useState(initial.date);
  const [startMin, setStartMin] = useState(initial.startMin);
  const [endMin, setEndMin] = useState(Math.min(initial.startMin + 60, CLOSE));
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [attendees, setAttendees] = useState("");
  const [error, setError] = useState<string | null>(null);

  const room = rooms.find((r) => r.id === resourceId);
  const options = Array.from({ length: (CLOSE - OPEN) / STEP + 1 }, (_, i) => OPEN + i * STEP);

  return (
    <DialogShell title="Yeni rezervasyon" subtitle="Boş bir salon ve saat aralığı seçin" onClose={onClose}>
      <form
        noValidate
        className="space-y-4 px-5 py-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (isPastKey(date)) {
            setError("Geçmiş tarihte rezervasyon oluşturulamaz.");
            return;
          }
          const result = onSubmit({
            resourceId,
            date,
            startMin,
            endMin,
            subject,
            description,
            attendees: attendees ? Number(attendees) : undefined,
          });
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onCreated(result.reservation);
        }}
      >
        <div className="space-y-1.5">
          <label className="text-[11.5px] font-semibold text-slate-600">Salon</label>
          <select
            value={resourceId}
            onChange={(e) => setResourceId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} · {r.capacity} kişi
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1.5">
            <label className="text-[11.5px] font-semibold text-slate-600">Tarih</label>
            <input
              type="date"
              min={minDate}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11.5px] font-semibold text-slate-600">Başlangıç</label>
            <select
              value={startMin}
              onChange={(e) => {
                const v = Number(e.target.value);
                setStartMin(v);
                if (endMin <= v) setEndMin(Math.min(v + 60, CLOSE));
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            >
              {options.slice(0, -1).map((m) => (
                <option key={m} value={m}>{minutesToLabel(m)}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[11.5px] font-semibold text-slate-600">Bitiş</label>
            <select
              value={endMin}
              onChange={(e) => setEndMin(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            >
              {options.filter((m) => m > startMin).map((m) => (
                <option key={m} value={m}>{minutesToLabel(m)}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11.5px] font-semibold text-slate-600">Toplantı konusu</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Örn. Haftalık üretim değerlendirmesi"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none placeholder:text-slate-300 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11.5px] font-semibold text-slate-600">Katılımcı sayısı</label>
            <input
              type="number"
              min={1}
              max={room?.capacity ?? 99}
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              placeholder={`${room?.capacity ?? ""} kişiye kadar`}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none placeholder:text-slate-300 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11.5px] font-semibold text-slate-600">Süre</label>
            <div className="flex h-[42px] items-center rounded-xl bg-slate-50 px-3 text-[12.5px] font-semibold text-slate-600 ring-1 ring-slate-100">
              {durationLabel(startMin, endMin)}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11.5px] font-semibold text-slate-600">Açıklama <span className="font-normal text-slate-400">(isteğe bağlı)</span></label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Gündem, katılımcılar veya hazırlık notları..."
            className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none placeholder:text-slate-300 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
          />
        </div>

        {room?.requiresApproval && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[11.5px] leading-relaxed text-amber-800 ring-1 ring-amber-100">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Bu salon için rezervasyonlar yönetici onayı gerektirir. Talebiniz onaya gönderilecek.
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-[11.5px] leading-relaxed text-rose-700 ring-1 ring-rose-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-[12.5px] font-semibold text-slate-500 hover:bg-slate-100">
            Vazgeç
          </button>
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-md shadow-brand-900/20 hover:bg-brand-800">
            <Check className="h-4 w-4" />
            Rezervasyon oluştur
          </button>
        </div>
      </form>
    </DialogShell>
  );
}

export function ReservationDetail({
  reservation,
  canBook,
  currentUserId,
  onClose,
  onCancel,
}: {
  reservation: Reservation;
  canBook?: boolean;
  currentUserId?: string | null;
  onClose: () => void;
  onCancel: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const { resources } = useReservations();
  const room = resources.find((r) => r.id === reservation.resourceId);
  const mine = !!currentUserId && reservation.ownerId === currentUserId;
  const canCancel = canBook !== false && mine;

  return (
    <DialogShell title="Rezervasyon detayı" subtitle={room?.name} onClose={onClose}>
      <div className="space-y-4 px-5 py-5">
        <div className="flex items-center justify-between gap-3">
          <StatusBadge status={reservation.status} />
          {mine && <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10.5px] font-semibold text-teal-700 ring-1 ring-teal-100">Benim rezervasyonum</span>}
        </div>

        <div>
          <h3 className="text-[17px] font-bold leading-snug text-slate-900">{reservation.subject}</h3>
          <p className="mt-1 text-[12.5px] text-slate-500">{reservation.ownerName} tarafından oluşturuldu</p>
        </div>

        {!canBook && (
          <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11.5px] leading-relaxed text-slate-500 ring-1 ring-slate-100">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Görüntüleme modundasınız. Rezervasyon işlemleri yalnızca yönetici tarafından yapılabilir.
          </div>
        )}

        <div className="grid gap-2 rounded-2xl bg-slate-50 p-3 text-[12.5px] ring-1 ring-slate-100">
          <div className="flex items-center gap-2 text-slate-600">
            <CalendarDays className="h-4 w-4 text-slate-400" />
            {formatDayLong(fromKey(reservation.date))}
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <Clock3 className="h-4 w-4 text-slate-400" />
            {minutesToLabel(reservation.startMin)} – {minutesToLabel(reservation.endMin)}
            <span className="text-slate-400">({durationLabel(reservation.startMin, reservation.endMin)})</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <MapPin className="h-4 w-4 text-slate-400" />
            {room?.location}
          </div>
          {reservation.attendees && (
            <div className="flex items-center gap-2 text-slate-600">
              <Users className="h-4 w-4 text-slate-400" />
              {reservation.attendees} katılımcı
            </div>
          )}
        </div>

        {reservation.description && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Açıklama</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{reservation.description}</p>
          </div>
        )}

        {reservation.status === "pending" && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[11.5px] leading-relaxed text-amber-800 ring-1 ring-amber-100">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Bu rezervasyon yönetici onayı bekliyor. Onaylandığında e-posta ile bilgilendirileceksiniz.
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <button onClick={onClose} className="rounded-xl px-4 py-2.5 text-[12.5px] font-semibold text-slate-500 hover:bg-slate-100">
            Kapat
          </button>
          {canCancel && reservation.status !== "cancelled" && (
            <>
              {confirming ? (
                <div className="flex items-center gap-2">
                  <button onClick={() => setConfirming(false)} className="rounded-xl px-3 py-2.5 text-[12px] font-semibold text-slate-500 hover:bg-slate-100">
                    Vazgeç
                  </button>
                  <button onClick={onCancel} className="rounded-xl bg-rose-600 px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-rose-500">
                    Evet, iptal et
                  </button>
                </div>
              ) : (
                <button onClick={() => setConfirming(true)} className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-[12.5px] font-semibold text-rose-600 hover:bg-rose-100">
                  Rezervasyonu iptal et
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </DialogShell>
  );
}
