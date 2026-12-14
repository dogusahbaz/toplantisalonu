"use client";

import { useMemo, useState } from "react";
import {
  Check,
  DoorOpen,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { schedules } from "@/lib/mock-data";
import type { Resource } from "@/lib/types";
import { cn, compareRoomNames, newId, roomCode } from "@/lib/utils";
import { PageHeader } from "./ui";
import { Field, Modal, ghostBtnClass, inputClass, primaryBtnClass } from "./Modal";
import { useReservations } from "./ReservationProvider";

const ACCENTS = [
  { label: "Mavi", value: "from-sky-500 to-blue-700" },
  { label: "Turuncu", value: "from-amber-500 to-orange-700" },
  { label: "Yeşil", value: "from-emerald-500 to-teal-700" },
  { label: "Mor", value: "from-violet-500 to-purple-700" },
  { label: "Kırmızı", value: "from-rose-500 to-red-700" },
  { label: "Gri", value: "from-slate-500 to-slate-700" },
];

const EMPTY: Resource = {
  id: "",
  name: "",
  capacity: 10,
  location: "",
  scheduleId: "s1",
  active: true,
  requiresApproval: false,
  accent: ACCENTS[0].value,
  features: [],
};

const byName = (a: Resource, b: Resource) => compareRoomNames(a.name, b.name);

export function AdminResources() {
  const { resources, saveResource, deleteResource } = useReservations();
  const [query, setQuery] = useState("");
  const [scheduleId, setScheduleId] = useState("all");
  const [editing, setEditing] = useState<Resource | null>(null);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2600);
  };

  const filtered = useMemo(
    () =>
      [...resources]
        .filter((r) => {
          const haystack = (r.name + " " + r.location).toLocaleLowerCase("tr");
          const matchesQuery = haystack.includes(query.toLocaleLowerCase("tr"));
          const matchesSchedule = scheduleId === "all" || r.scheduleId === scheduleId;
          return matchesQuery && matchesSchedule;
        })
        .sort(byName),
    [resources, query, scheduleId],
  );

  const activeCount = resources.filter((r) => r.active).length;

  const save = (next: Resource) => {
    saveResource(next);
    setEditing(null);
    setCreating(false);
    flash(next.name + " kaydedildi.");
  };

  const remove = (room: Resource) => {
    deleteResource(room.id);
    flash(room.name + " silindi.");
  };

  return (
    <div>
      <PageHeader
        title="Salonlar"
        description="Toplantı salonlarını, kapasitelerini ve rezervasyon kurallarını yönetin. Liste salon adına göre sıralanır."
        actions={
          <button onClick={() => setCreating(true)} className={primaryBtnClass}>
            <Plus className="h-4 w-4" />
            Yeni salon
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Salon adı veya lokasyon ara..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-[12.5px] outline-none placeholder:text-slate-400 focus:border-brand-400 focus:bg-white"
          />
        </div>
        <select
          value={scheduleId}
          onChange={(e) => setScheduleId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[12px] font-semibold text-slate-600 outline-none"
        >
          <option value="all">Tüm zamanlamalar</option>
          {schedules.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <span className="ml-auto rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
          {activeCount} aktif / {resources.length} salon
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((room) => {
          const schedule = schedules.find((s) => s.id === room.scheduleId);
          return (
            <div key={room.id} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:shadow-md">
              <div className={cn("relative h-24 bg-gradient-to-br", room.accent)}>
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, white 1px, transparent 1px)", backgroundSize: "16px 16px" }} />
                <span className="absolute left-4 top-4 rounded-lg bg-white/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white ring-1 ring-white/20 backdrop-blur">
                  {schedule?.name}
                </span>
                <div className="absolute bottom-3 right-4 grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-[15px] font-bold text-white ring-1 ring-white/25 backdrop-blur">
                  {roomCode(room.name)}
                </div>
                <DoorOpen className="absolute bottom-4 left-4 h-9 w-9 text-white/50" />
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[13.5px] font-bold leading-snug text-slate-900">{room.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-slate-400">
                      <MapPin className="h-3 w-3" /> {room.location}
                    </p>
                  </div>
                  <button
                    onClick={() => saveResource({ ...room, active: !room.active })}
                    className={cn("relative h-5 w-9 shrink-0 rounded-full transition", room.active ? "bg-emerald-500" : "bg-slate-300")}
                    aria-label={room.active ? "Pasife al" : "Aktif et"}
                  >
                    <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition", room.active ? "left-[18px]" : "left-0.5")} />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                    <Users className="h-3 w-3" /> {room.capacity} kişi
                  </span>
                  {room.requiresApproval && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-100">
                      <ShieldCheck className="h-3 w-3" /> Onay gerekli
                    </span>
                  )}
                  {!room.active && (
                    <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 ring-1 ring-rose-100">Pasif</span>
                  )}
                  {room.active && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                      <Check className="h-3 w-3" /> Aktif
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {room.features?.map((f) => (
                    <span key={f} className="rounded-md bg-slate-50 px-1.5 py-0.5 text-[9.5px] text-slate-400 ring-1 ring-slate-100">
                      {f}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <button
                    onClick={() => setEditing(room)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" /> Düzenle
                  </button>
                  <button
                    onClick={() => remove(room)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3 w-3" /> Sil
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-[12.5px] text-slate-400">
          Aramanıza uyan salon bulunamadı.
        </div>
      )}

      {(creating || editing) && (
        <ResourceModal
          initial={editing ?? EMPTY}
          isNew={creating}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSave={save}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-[12px] font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

function ResourceModal({
  initial,
  isNew,
  onClose,
  onSave,
}: {
  initial: Resource;
  isNew: boolean;
  onClose: () => void;
  onSave: (room: Resource) => void;
}) {
  const [draft, setDraft] = useState<Resource>({ ...initial, features: initial.features ?? [] });
  const [featureText, setFeatureText] = useState((initial.features ?? []).join(", "));
  const [error, setError] = useState<string | null>(null);

  const update = <K extends keyof Resource>(key: K, value: Resource[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const submit = () => {
    if (!draft.name.trim()) return setError("Salon adı zorunludur.");
    if (!draft.location.trim()) return setError("Lokasyon zorunludur.");
    if (!Number.isFinite(draft.capacity) || draft.capacity < 1)
      return setError("Kapasite en az 1 olmalıdır.");

    const features = featureText
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean);

    onSave({
      ...draft,
      id: draft.id || newId("r"),
      name: draft.name.trim(),
      location: draft.location.trim(),
      features,
    });
  };

  return (
    <Modal
      title={isNew ? "Yeni salon" : "Salon düzenle"}
      subtitle="Salon bilgileri tüm takvimlerde anında güncellenir."
      onClose={onClose}
      footer={
        <>
          <button onClick={onClose} className={ghostBtnClass}>Vazgeç</button>
          <button onClick={submit} className={primaryBtnClass}>
            <Check className="h-4 w-4" /> Kaydet
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11.5px] font-medium text-rose-700">
            {error}
          </div>
        )}

        <Field label="Salon adı">
          <input
            value={draft.name}
            onChange={(e) => update("name", e.target.value)}
            placeholder="Örn. İdari Bina 2 Mavi Salon"
            className={inputClass}
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Lokasyon">
            <input
              value={draft.location}
              onChange={(e) => update("location", e.target.value)}
              placeholder="Örn. İdari Bina 2"
              className={inputClass}
            />
          </Field>
          <Field label="Kapasite">
            <input
              type="number"
              min={1}
              value={draft.capacity}
              onChange={(e) => update("capacity", Number(e.target.value))}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Zamanlama">
            <select
              value={draft.scheduleId}
              onChange={(e) => update("scheduleId", e.target.value)}
              className={inputClass}
            >
              {schedules.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Renk">
            <select
              value={draft.accent}
              onChange={(e) => update("accent", e.target.value)}
              className={inputClass}
            >
              {ACCENTS.map((a) => (
                <option key={a.value} value={a.value}>{a.label}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Özellikler" hint="Virgülle ayırın. Örn. Projeksiyon, Klima, Video konferans">
          <input
            value={featureText}
            onChange={(e) => setFeatureText(e.target.value)}
            className={inputClass}
          />
        </Field>

        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-[12px] font-medium text-slate-600">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) => update("active", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Aktif salon
          </label>
          <label className="flex items-center gap-2 text-[12px] font-medium text-slate-600">
            <input
              type="checkbox"
              checked={draft.requiresApproval}
              onChange={(e) => update("requiresApproval", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Yönetici onayı gereksin
          </label>
        </div>
      </div>
    </Modal>
  );
}
