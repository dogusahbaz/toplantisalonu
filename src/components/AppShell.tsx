"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import {
  Bell,
  Bookmark,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  Clock3,
  DoorOpen,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Moon,
  Settings2,
  Sun,
  Users,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { cn, initials } from "@/lib/utils";
import { users } from "@/lib/mock-data";
import { useTheme } from "@/lib/theme";
import type { SessionData } from "@/lib/types";

const workspaceNav = [
  { href: "/dashboard", label: "Genel Bakış", icon: LayoutDashboard },
  { href: "/schedule", label: "Haftalık Takvim", icon: CalendarDays },
  { href: "/calendar", label: "Aylık Görünüm", icon: CalendarRange },
  { href: "/my-reservations", label: "Rezervasyonlarım", icon: Bookmark },
];

const adminNav = [
  { href: "/admin/resources", label: "Salonlar", icon: DoorOpen },
  { href: "/admin/users", label: "Kullanıcılar", icon: Users },
  { href: "/admin/schedules", label: "Zamanlamalar", icon: Clock3 },
  { href: "/admin/settings", label: "Ayarlar", icon: Mail },
];

export function AppShell({
  session,
  children,
}: {
  session: SessionData | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => setMounted(true), []);

  const isAdmin = session?.role === "admin";
  const account = session ? users.find((u) => u.id === session.uid) : null;
  const displayName = account?.name ?? session?.email ?? "Ziyaretçi";
  const displayRole = isAdmin ? "Yönetici" : session ? "Kullanıcı (görüntüleme)" : "Giriş yapılmadı";

  const groups = [
    { section: "Çalışma Alanı", items: workspaceNav },
    ...(isAdmin ? [{ section: "Yönetim", items: adminNav }] : []),
  ];

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-[72px] items-center justify-between px-5">
        <Link href="/dashboard" onClick={() => setOpen(false)}>
          <Logo />
        </Link>
        <button
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Menüyü kapat"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((group) => (
          <div key={group.section} className="mb-6">
            <p className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {group.section}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition",
                      active
                        ? "bg-brand-900 text-white shadow-sm shadow-brand-900/20"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px]",
                        active ? "text-accent-400" : "text-slate-400 group-hover:text-slate-600",
                      )}
                    />
                    <span className="flex-1">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        <div className="mx-1 rounded-2xl bg-gradient-to-br from-brand-50 to-white p-3 ring-1 ring-brand-100">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-brand-900">
            <Settings2 className="h-4 w-4 text-brand-600" />
            Yardım mı gerekiyor?
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
            Rezervasyon kuralları ve salon kullanımı hakkında bilgi alın.
          </p>
          <Link
            href="/help"
            className="mt-2 inline-flex text-[11.5px] font-semibold text-brand-700 hover:text-brand-900"
          >
            Kullanım kılavuzu →
          </Link>
        </div>
      </nav>

      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-2.5 rounded-xl p-2">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-brand-900 text-[11px] font-bold text-white">
            {initials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-semibold text-slate-800">{displayName}</div>
            <div className="truncate text-[10.5px] text-slate-400">{displayRole}</div>
          </div>
          {session && <ChevronDown className="h-4 w-4 text-slate-400" />}
        </div>
        {session ? (
          <a
            href="/api/auth/logout"
            className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2 text-[12.5px] font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
            Çıkış yap
          </a>
        ) : (
          <Link
            href="/login"
            className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2 text-[12.5px] font-medium text-brand-700 hover:bg-brand-50"
          >
            <LogIn className="h-4 w-4" />
            Yönetici girişi
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-slate-200/80 bg-white lg:block">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-white shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md lg:px-8">
          <button
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Menüyü aç"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="lg:hidden">
            <Logo compact />
          </div>

          <div className="hidden items-center gap-2 rounded-xl bg-slate-100/80 px-3 py-2 text-[12.5px] text-slate-500 md:flex">
            <CalendarDays className="h-4 w-4" />
            <span className="font-medium text-slate-700">
              {format(new Date(), "d MMMM yyyy, EEEE", { locale: tr })}
            </span>
          </div>

          {!isAdmin && (
            <div className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-100 md:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Görüntüleme modu
            </div>
          )}

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-[11.5px] font-semibold text-emerald-700 ring-1 ring-emerald-100 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Yerel ağ · Çevrimiçi
            </div>
            <button
              onClick={toggleTheme}
              className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"
              aria-label="Tema değiştir"
              title={mounted && theme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"}
            >
              {mounted && theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button
              className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"
              aria-label="Bildirimler"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent-500 ring-2 ring-white" />
            </button>
            {session ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5">
                <div className="grid h-7 w-7 place-items-center rounded-full bg-brand-900 text-[10px] font-bold text-white">
                  {initials(displayName)}
                </div>
                <div className="hidden pr-1 sm:block">
                  <div className="text-[11.5px] font-semibold leading-tight text-slate-800">
                    {displayName}
                  </div>
                  <div className="text-[10px] leading-tight text-slate-400">{displayRole}</div>
                </div>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-900 px-3 py-2 text-[11.5px] font-semibold text-white hover:bg-brand-800"
              >
                <LogIn className="h-3.5 w-3.5" />
                Giriş yap
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] p-4 pb-16 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
