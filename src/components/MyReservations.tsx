"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock3, MapPin, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { fromKey, isOlderThanRetention, RETENTION_DAYS, toKey } from "@/lib/date";
import { cn, durationLabel, minutesToLabel } from "@/lib/utils";
import { useReservations } from "./ReservationProvider";
import { EmptyState, PageHeader, StatusBadge } from "./ui";
import { ReservationDetail } from "./WeekGrid";

export function MyReservations() {
  const { reservations, cancelReservation, canBook, currentUserId, resources, session } = useReservations();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [detailId, setDetailId] = useState<string | null>(null);
  const todayKey = toKey(new Date());
  const accountEmail = session?.email;

  const mine = useMemo(
    () =>
      reservations
        .filter((r) => !!currentUserId && r.ownerId === currentUserId)
        .filter((r) => !isOlderThanRetention(r.date))
        .sort((a, b) => (a.date + a.startMin).localeCompare(b.date + b.startMin)),
    [reservations, currentUserId],
  );

  const upcoming = mine.filter((r) => r.date >= todayKey && r.status !== "cancelled");
  const past = mine.filter((r) => r.date < todayKey || r.status === "cancelled").sort((a, b) => b.date.localeCompare(a.date));

  const list = tab === "upcoming" ? upcoming : past;
  const pendingCount = upcoming.filter((r) => r.status === "pending").length;
  const detail = detailId ? reservations.find((r) => r.id === detailId) ?? null : null;

  return (
    <div>
      <PageHeader
        title="Rezervasyonlarım"
        description="Oluşturduğunuz rezervasyonları görüntüleyin ve yönetin."
        actions={
          canBook ? (
            <Link
              href="/schedule"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-md shadow-brand-900/20 hover:bg-brand-800"
            >
              <Plus className="h-4 w-4" />
              Yeni rezervasyon
            </Link>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12px] font-semibold text-amber-700 ring-1 ring-amber-100">
              Görüntüleme modu
            </span>
          )
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">Yaklaşan</p>
          <p className="mt-1.5 text-[22px] font-bold text-slate-900">{upcoming.length}</p>
          <p className="text-[10.5px] text-slate-400">aktif rezervasyon</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">Onay bekleyen</p>
          <p className="mt-1.5 text-[22px] font-bold text-amber-600">{pendingCount}</p>
          <p className="text-[10.5px] text-slate-400">talebiniz var</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">Toplam</p>
          <p className="mt-1.5 text-[22px] font-bold text-slate-900">{mine.length}</p>
          <p className="text-[10.5px] text-slate-400">rezervasyon</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center gap-1 border-b border-slate-100 px-3 pt-3">
          {[
            { key: "upcoming" as const, label: "Yaklaşan", count: upcoming.length },
            { key: "past" as const, label: "Geçmiş ve iptal", count: past.length },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "rounded-t-xl px-4 py-2.5 text-[12.5px] font-semibold transition",
                tab === t.key ? "border-b-2 border-brand-900 text-brand-900" : "text-slate-400 hover:text-slate-600",
              )}
            >
              {t.label}
              <span className="ml-2 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{t.count}</span>
            </button>
          ))}
          <span className="ml-auto hidden pb-2 text-[11px] text-slate-400 sm:block">{accountEmail}</span>
        </div>

        {tab === "past" && (
          <div className="border-b border-slate-100 bg-slate-50/60 px-4 py-2.5 text-[10.5px] text-slate-500">
            Yalnızca son <strong>{RETENTION_DAYS} gün</strong> içindeki kayıtlar gösterilir; daha eski
            kayıtlar otomatik olarak temizlenir.
          </div>
        )}

        {list.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title={tab === "upcoming" ? "Yaklaşan rezervasyonunuz yok" : "Geçmiş rezervasyon bulunmuyor"}
              description="Haftalık takvimden boş bir saat seçerek yeni bir toplantı planlayabilirsiniz."
              action={
                <Link href="/schedule" className="rounded-xl bg-brand-900 px-4 py-2.5 text-[12px] font-semibold text-white hover:bg-brand-800">
                  Takvimi aç
                </Link>
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {list.map((r) => {
              const room = resources.find((x) => x.id === r.resourceId);
              return (
                <div key={r.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center">
                  <div className="flex w-[92px] shrink-0 items-center gap-3">
                    <div className={cn("grid h-11 w-11 place-items-center rounded-xl text-center", r.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-brand-50 text-brand-800")}>
                      <span className="text-[15px] font-bold leading-none">{format(fromKey(r.date), "d")}</span>
                      <span className="text-[8.5px] font-semibold uppercase leading-none opacity-70">{format(fromKey(r.date), "MMM", { locale: tr })}</span>
                    </div>
                    <div className="text-[10.5px] leading-tight text-slate-400">
                      <div>{format(fromKey(r.date), "yyyy", { locale: tr })}</div>
                      <div>{format(fromKey(r.date), "EEEE", { locale: tr })}</div>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[13px] font-semibold text-slate-800">{r.subject}</p>
                      <StatusBadge status={r.status} />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-500">
                      <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> {minutesToLabel(r.startMin)}–{minutesToLabel(r.endMin)} ({durationLabel(r.startMin, r.endMin)})</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {room?.name}</span>
                      {r.attendees && <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {r.attendees} kişi</span>}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button onClick={() => setDetailId(r.id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11.5px] font-semibold text-slate-600 hover:bg-slate-50">
                      Detay
                    </button>
                    {canBook && r.status !== "cancelled" && r.date >= todayKey && (
                      <button
                        onClick={() => cancelReservation(r.id)}
                        className="rounded-lg border border-rose-100 bg-rose-50 p-1.5 text-rose-500 hover:bg-rose-100"
                        title="Rezervasyonu iptal et"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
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
          }}
        />
      )}
    </div>
  );
}
