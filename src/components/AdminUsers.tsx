"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Download,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Power,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";
import { users as seedUsers } from "@/lib/mock-data";
import type { AppUser } from "@/lib/types";
import { cn, initials } from "@/lib/utils";
import { PageHeader } from "./ui";
import { Field, Modal, ghostBtnClass, inputClass, primaryBtnClass } from "./Modal";

type Role = AppUser["role"];
const ROLES: Role[] = ["Yönetici", "Grup Yöneticisi", "Kullanıcı"];

export function AdminUsers() {
  const [items, setItems] = useState<AppUser[]>(seedUsers);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<AppUser | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuId) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuId(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuId]);

  const flash = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2600);
  };

  const filtered = useMemo(
    () =>
      items.filter((u) => {
        const q = query.toLocaleLowerCase("tr");
        const matches = (u.name + " " + u.email + " " + u.group)
          .toLocaleLowerCase("tr")
          .includes(q);
        return matches && (role === "all" || u.role === role);
      }),
    [items, query, role],
  );

  const saveUser = (next: AppUser) => {
    setItems((prev) => {
      const exists = prev.some((u) => u.id === next.id);
      return exists ? prev.map((u) => (u.id === next.id ? next : u)) : [...prev, next];
    });
    flash(creating ? "Kullanıcı eklendi." : "Kullanıcı güncellendi.");
    setEditing(null);
    setCreating(false);
  };

  const toggleActive = (user: AppUser) => {
    setItems((prev) => prev.map((u) => (u.id === user.id ? { ...u, active: !u.active } : u)));
    flash(`${user.name} ${user.active ? "pasife alındı" : "aktif edildi"}.`);
    setMenuId(null);
  };

  const resetPassword = (user: AppUser) => {
    flash(`${user.name} için geçici şifre oluşturuldu: Demo1234!`);
    setMenuId(null);
  };

  const removeUser = () => {
    if (!deleting) return;
    setItems((prev) => prev.filter((u) => u.id !== deleting.id));
    flash(`${deleting.name} silindi.`);
    setDeleting(null);
  };

  const exportCsv = () => {
    const header = ["Ad Soyad", "E-posta", "Kullanıcı adı", "Rol", "Grup", "Durum", "Son giriş"];
    const rows = filtered.map((u) => [
      u.name,
      u.email,
      u.username,
      u.role,
      u.group,
      u.active ? "Aktif" : "Pasif",
      u.lastLogin,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
      .join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kullanicilar-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    flash(`${filtered.length} kullanıcı CSV olarak indirildi.`);
  };

  return (
    <div>
      <PageHeader
        title="Kullanıcılar"
        description="Hesapları, rolleri ve grup üyeliklerini yönetin."
        actions={
          <>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[12.5px] font-semibold text-slate-600 shadow-sm hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Dışa aktar
            </button>
            <button
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-md shadow-brand-900/20 hover:bg-brand-800"
            >
              <UserPlus className="h-4 w-4" />
              Kullanıcı ekle
            </button>
          </>
        }
      />

      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="İsim, e-posta veya grup ara..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-[12.5px] outline-none placeholder:text-slate-400 focus:border-brand-400 focus:bg-white"
            />
          </div>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[12px] font-semibold text-slate-600 outline-none"
          >
            <option value="all">Tüm roller</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <span className="ml-auto text-[11px] text-slate-400">{filtered.length} kayıt</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-[10.5px] uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-semibold">Kullanıcı</th>
                <th className="px-4 py-3 font-semibold">Rol</th>
                <th className="px-4 py-3 font-semibold">Grup</th>
                <th className="px-4 py-3 font-semibold">Son giriş</th>
                <th className="px-4 py-3 font-semibold">Durum</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.id} className="text-[12px] hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={cn("grid h-9 w-9 place-items-center rounded-full text-[10px] font-bold text-white", u.role === "Yönetici" ? "bg-gradient-to-br from-brand-600 to-brand-900" : "bg-gradient-to-br from-slate-500 to-slate-700")}>
                        {initials(u.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{u.name}</p>
                        <p className="truncate text-[10.5px] text-slate-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1", u.role === "Yönetici" ? "bg-brand-50 text-brand-700 ring-brand-100" : u.role === "Grup Yöneticisi" ? "bg-violet-50 text-violet-700 ring-violet-100" : "bg-slate-100 text-slate-500 ring-slate-200")}>
                      {u.role === "Yönetici" && <ShieldCheck className="h-3 w-3" />}
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{u.group}</td>
                  <td className="px-4 py-3 text-[11px] text-slate-500">{u.lastLogin}</td>
                  <td className="px-4 py-3">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold", u.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-400")}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", u.active ? "bg-emerald-500" : "bg-slate-400")} />
                      {u.active ? "Aktif" : "Pasif"}
                    </span>
                  </td>
                  <td className="relative px-4 py-3 text-right">
                    <button
                      onClick={() => setMenuId(menuId === u.id ? null : u.id)}
                      className={cn("rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600", menuId === u.id && "bg-slate-100 text-slate-700")}
                      aria-label="Kullanıcı işlemleri"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                    {menuId === u.id && (
                      <div
                        ref={menuRef}
                        className="animate-pop absolute right-4 top-11 z-30 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-left shadow-xl"
                      >
                        <button onClick={() => { setEditing(u); setMenuId(null); }} className="flex w-full items-center gap-2 px-3 py-2 text-[12px] text-slate-600 hover:bg-slate-50">
                          <Pencil className="h-3.5 w-3.5 text-slate-400" /> Düzenle
                        </button>
                        <button onClick={() => toggleActive(u)} className="flex w-full items-center gap-2 px-3 py-2 text-[12px] text-slate-600 hover:bg-slate-50">
                          <Power className="h-3.5 w-3.5 text-slate-400" /> {u.active ? "Pasife al" : "Aktif et"}
                        </button>
                        <button onClick={() => resetPassword(u)} className="flex w-full items-center gap-2 px-3 py-2 text-[12px] text-slate-600 hover:bg-slate-50">
                          <KeyRound className="h-3.5 w-3.5 text-slate-400" /> Şifre sıfırla
                        </button>
                        <div className="my-1 h-px bg-slate-100" />
                        <button onClick={() => { setDeleting(u); setMenuId(null); }} className="flex w-full items-center gap-2 px-3 py-2 text-[12px] text-rose-600 hover:bg-rose-50">
                          <Trash2 className="h-3.5 w-3.5" /> Sil
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[12px] text-slate-400">
                    Aramanızla eşleşen kullanıcı bulunamadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">
          <span>{filtered.length} kullanıcı listeleniyor</span>
          <span>{items.filter((u) => u.active).length} aktif · {items.filter((u) => !u.active).length} pasif</span>
        </div>
      </div>

      {(editing || creating) && (
        <UserForm
          initial={
            editing ?? {
              id: `u-${Date.now()}`,
              name: "",
              email: "",
              username: "",
              role: "Kullanıcı",
              active: true,
              group: "",
              lastLogin: "—",
            }
          }
          isNew={creating}
          existingEmails={items.filter((u) => u.id !== editing?.id).map((u) => u.email)}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSave={saveUser}
        />
      )}

      {deleting && (
        <Modal
          title="Kullanıcıyı sil"
          subtitle={deleting.name}
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button onClick={() => setDeleting(null)} className={ghostBtnClass}>Vazgeç</button>
              <button onClick={removeUser} className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-rose-500">
                <Trash2 className="h-4 w-4" /> Evet, sil
              </button>
            </>
          }
        >
          <p className="text-[12.5px] leading-relaxed text-slate-600">
            <strong className="font-semibold text-slate-800">{deleting.name}</strong> hesabı kalıcı olarak silinecek.
            Kullanıcının geçmiş rezervasyonları arşivde görünmeye devam eder. Bu işlem geri alınamaz.
          </p>
        </Modal>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] rounded-xl bg-slate-900 px-4 py-3 text-[12.5px] font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}

function UserForm({
  initial,
  isNew,
  existingEmails,
  onClose,
  onSave,
}: {
  initial: AppUser;
  isNew: boolean;
  existingEmails: string[];
  onClose: () => void;
  onSave: (user: AppUser) => void;
}) {
  const [form, setForm] = useState<AppUser>(initial);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof AppUser>(key: K, value: AppUser[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = () => {
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    if (!name) return setError("Ad soyad zorunludur.");
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setError("Geçerli bir e-posta girin.");
    if (existingEmails.some((e) => e.toLowerCase() === email)) return setError("Bu e-posta başka bir kullanıcıya ait.");
    if (!form.group.trim()) return setError("Grup zorunludur.");
    const username = form.username.trim() || email.split("@")[0];
    onSave({ ...form, name, email, username, group: form.group.trim() });
  };

  return (
    <Modal
      title={isNew ? "Kullanıcı ekle" : "Kullanıcıyı düzenle"}
      subtitle={isNew ? "Yeni hesap bilgilerini girin" : initial.email}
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
        <Field label="Ad soyad">
          <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inputClass} placeholder="Örn. Mehmet Daşdemir" autoFocus />
        </Field>
        <Field label="E-posta">
          <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={inputClass} placeholder="ad.soyad@baticim.com.tr" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kullanıcı adı" hint="Boş bırakılırsa e-postadan üretilir">
            <input value={form.username} onChange={(e) => set("username", e.target.value)} className={inputClass} placeholder="mdasdemir" />
          </Field>
          <Field label="Rol">
            <select value={form.role} onChange={(e) => set("role", e.target.value as Role)} className={inputClass}>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Grup / departman">
          <input value={form.group} onChange={(e) => set("group", e.target.value)} className={inputClass} placeholder="Örn. Üretim" />
        </Field>
        <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-[11.5px] font-medium text-slate-600 ring-1 ring-slate-100">
          <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-brand-900" />
          Hesap aktif (giriş yapabilir)
        </label>
        {!isNew && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-700 ring-1 ring-amber-100">
            Şifre bu ekrandan değiştirilmez. Kaydettikten sonra “Şifre sıfırla” ile geçici şifre oluşturabilirsiniz.
          </p>
        )}
        {error && <div className="rounded-xl bg-rose-50 p-3 text-[11.5px] text-rose-700 ring-1 ring-rose-100">{error}</div>}
      </div>
    </Modal>
  );
}
