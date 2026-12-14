"use client";

import { useState } from "react";
import { CalendarDays, Check, Clock3, DoorOpen, Globe2, Plus, Settings2 } from "lucide-react";
import { schedules as seedSchedules } from "@/lib/mock-data";
import type { Schedule } from "@/lib/types";
import { cn, minutesToLabel } from "@/lib/utils";
import { PageHeader } from "./ui";
import { Field, Modal, ghostBtnClass, inputClass, primaryBtnClass } from "./Modal";
import { useReservations } from "./ReservationProvider";

const HOURS = Array.from({ length: 25 }, (_, i) => i * 60);

export function AdminSchedules() {
  const { resources } = useReservations();
  const [schedules, setSchedules] = useState<Schedule[]>(seedSchedules);
  const [editing, setEditing] = useState<Schedule | null>(null);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2600);
  };

  const save = (next: Schedule) => {
    setSchedules((prev) => {
      const exists = prev.some((s) => s.id === next.id);
      const normalized = prev.map((s) =>
        next.isDefault ? { ...s, isDefault: s.id === next.id } : s,
      );
      return exists
        ? normalized.map((s) => (s.id === next.id ? next : s))
        : [...normalized, next];
    });
    setEditing(null);
    setCreating(false);
    flash(creating ? "Yeni zamanlama eklendi." : "Zamanlama güncellendi.");
  };

  return (
    <div>
      <PageHeader
        title="Zamanlamalar"
        description="Her zamanlama kendi çalışma saatlerini, günlerini ve salonlarını tanımlar."
        actions={
          <button
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-md shadow-brand-900/20 hover:bg-brand-800"
          >
            <Plus className="h-4 w-4" />
            Yeni zamanlama
          </button>
        }
      />

      <div className="mb-4 flex items-start gap-2 rounded-2xl bg-brand-50 p-4 text-[11.5px] leading-relaxed text-brand-800 ring-1 ring-brand-100">
        <Settings2 className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Zamanlama (schedule), salonların hangi gün ve saatlerde rezerve edilebileceğini belirler. Tüm saatler
          <strong className="mx-1">Europe/Istanbul</strong> dilimindedir. Rezervasyon dilimi 30 dakikadır.
        </p>
      </div>

      <div className="space-y-4">
        {schedules.map((s) => {
          const rooms = resources.filter((r) => r.scheduleId === s.id);
          const openRatio = (s.openMin - 0) / (24 * 60);
          const widthRatio = (s.closeMin - s.openMin) / (24 * 60);
          return (
            <div key={s.id} className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[15px] font-bold text-slate-900">{s.name}</h2>
                    {s.isDefault && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-100">
                        Varsayılan
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9.5px] font-semibold text-slate-500">
                      {s.daysVisible} gün görünür
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1"><Globe2 className="h-3.5 w-3.5" /> Europe/Istanbul</span>
                    <span className="inline-flex items-center gap-1"><DoorOpen className="h-3.5 w-3.5" /> {rooms.length} salon</span>
                    <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> {minutesToLabel(s.openMin)} – {minutesToLabel(s.closeMin)}</span>
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> Hafta {s.weekStart === 1 ? "Pazartesi" : "Pazar"} başlar</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => setEditing(s)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Düzenle
                  </button>
                  <button
                    onClick={() => setEditing(s)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-600"
                    aria-label="Zamanlama ayarları"
                  >
                    <Settings2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 px-5 py-4">
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  <span>Günlük yerleşim</span>
                  <span>{minutesToLabel(s.openMin)} – {minutesToLabel(s.closeMin)} rezerve edilebilir</span>
                </div>
                <div className="relative flex h-9 overflow-hidden rounded-lg ring-1 ring-slate-200">
                  <div
                    className="grid place-items-center bg-[repeating-linear-gradient(135deg,#f1f5f9,#f1f5f9_5px,#e2e8f0_5px,#e2e8f0_10px)] text-[8.5px] font-semibold text-slate-400"
                    style={{ width: `${openRatio * 100}%` }}
                    title="Rezerve edilemeyen saatler"
                  >
                    00–{minutesToLabel(s.openMin).slice(0, 2)}
                  </div>
                  <div
                    className="relative flex items-center bg-gradient-to-r from-brand-100 to-brand-50"
                    style={{ width: `${widthRatio * 100}%` }}
                  >
                    <div className="absolute inset-0 grid grid-cols-10">
                      {Array.from({ length: 10 }).map((_, i) => (
                        <div key={i} className="border-r border-white/70 last:border-r-0" />
                      ))}
                    </div>
                    <span className="relative z-10 pl-2 text-[9.5px] font-bold text-brand-700">Rezerve edilebilir</span>
                    <span className="relative z-10 ml-auto pr-2 text-[9px] font-medium text-brand-500">30 dk dilimler</span>
                  </div>
                  <div
                    className="grid place-items-center bg-[repeating-linear-gradient(135deg,#f1f5f9,#f1f5f9_5px,#e2e8f0_5px,#e2e8f0_10px)] text-[8.5px] font-semibold text-slate-400"
                    style={{ width: `${(1 - openRatio - widthRatio) * 100}%` }}
                    title="Rezerve edilemeyen saatler"
                  >
                    {minutesToLabel(s.closeMin).slice(0, 2)}–24
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {rooms.map((r) => (
                    <span key={r.id} className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9.5px] font-medium ring-1", r.active ? "bg-white text-slate-500 ring-slate-200" : "bg-slate-50 text-slate-300 ring-slate-100")}>
                      <Check className={cn("h-2.5 w-2.5", r.active ? "text-emerald-500" : "text-slate-300")} />
                      {r.name}
                    </span>
                  ))}
                  {rooms.length === 0 && (
                    <span className="rounded-md bg-slate-50 px-2 py-0.5 text-[9.5px] text-slate-400 ring-1 ring-slate-100">
                      Bu zamanlamaya henüz salon atanmadı
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {(editing || creating) && (
        <ScheduleForm
          initial={
            editing ?? {
              id: `s-${Date.now()}`,
              name: "",
              isDefault: false,
              weekStart: 1,
              daysVisible: 7,
              openMin: 8 * 60,
              closeMin: 18 * 60,
            }
          }
          isNew={creating}
          existingNames={schedules.filter((s) => s.id !== editing?.id).map((s) => s.name)}
          onClose={() => {
            setEditing(null);
            setCreating(false);
          }}
          onSave={save}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] rounded-xl bg-slate-900 px-4 py-3 text-[12.5px] font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}

function ScheduleForm({
  initial,
  isNew,
  existingNames,
  onClose,
  onSave,
}: {
  initial: Schedule;
  isNew: boolean;
  existingNames: string[];
  onClose: () => void;
  onSave: (schedule: Schedule) => void;
}) {
  const [form, setForm] = useState<Schedule>(initial);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof Schedule>(key: K, value: Schedule[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = () => {
    if (!form.name.trim()) {
      setError("Zamanlama adı zorunludur.");
      return;
    }
    if (existingNames.some((n) => n.toLocaleLowerCase("tr") === form.name.trim().toLocaleLowerCase("tr"))) {
      setError("Bu isimde bir zamanlama zaten var.");
      return;
    }
    if (form.closeMin <= form.openMin) {
      setError("Kapanış saati açılıştan sonra olmalıdır.");
      return;
    }
    onSave({ ...form, name: form.name.trim() });
  };

  return (
    <Modal
      title={isNew ? "Yeni zamanlama" : "Zamanlamayı düzenle"}
      subtitle={isNew ? "Çalışma günleri ve saatlerini tanımlayın" : initial.name}
      onClose={onClose}
      footer={
        <>
          <button onClick={onClose} className={ghostBtnClass}>Vazgeç</button>
          <button onClick={submit} className={primaryBtnClass}>
            <Check className="h-4 w-4" />
            Kaydet
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Zamanlama adı">
          <input
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            className={inputClass}
            placeholder="Örn. BATIÇİM"
            autoFocus
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Hafta başlangıcı">
            <select
              value={form.weekStart}
              onChange={(e) => set("weekStart", Number(e.target.value))}
              className={inputClass}
            >
              <option value={1}>Pazartesi</option>
              <option value={0}>Pazar</option>
            </select>
          </Field>
          <Field label="Görünür gün sayısı">
            <select
              value={form.daysVisible}
              onChange={(e) => set("daysVisible", Number(e.target.value))}
              className={inputClass}
            >
              <option value={5}>5 gün (hafta içi)</option>
              <option value={7}>7 gün</option>
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Açılış saati">
            <select
              value={form.openMin}
              onChange={(e) => set("openMin", Number(e.target.value))}
              className={inputClass}
            >
              {HOURS.slice(0, 24).map((m) => (
                <option key={m} value={m}>{minutesToLabel(m)}</option>
              ))}
            </select>
          </Field>
          <Field label="Kapanış saati">
            <select
              value={form.closeMin}
              onChange={(e) => set("closeMin", Number(e.target.value))}
              className={inputClass}
            >
              {HOURS.filter((m) => m > form.openMin).map((m) => (
                <option key={m} value={m}>{m === 24 * 60 ? "24:00" : minutesToLabel(m)}</option>
              ))}
            </select>
          </Field>
        </div>

        <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-[11.5px] font-medium text-slate-600 ring-1 ring-slate-100">
          <input
            type="checkbox"
            checked={form.isDefault}
            onChange={(e) => set("isDefault", e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-brand-900"
          />
          Varsayılan zamanlama olarak kullan
        </label>

        {error && (
          <div className="rounded-xl bg-rose-50 p-3 text-[11.5px] text-rose-700 ring-1 ring-rose-100">{error}</div>
        )}
      </div>
    </Modal>
  );
}
