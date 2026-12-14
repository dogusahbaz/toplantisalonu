"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { ADMIN_EMAIL, DEMO_PASSWORD } from "@/lib/auth-shared";

export function LoginPage({ nextPath = "/dashboard" }: { nextPath?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (withEmail = email) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: withEmail, password: withEmail === email ? password : DEMO_PASSWORD }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Giriş yapılamadı.");
        setLoading(false);
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Sunucuya ulaşılamadı. Lütfen tekrar deneyin.");
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-sky-400/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "22px 22px" }}
        />

        <div className="relative">
          <Logo light />
        </div>

        <div className="relative mt-auto max-w-lg pb-10">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold ring-1 ring-white/15">
            <Sparkles className="h-3.5 w-3.5 text-accent-400" />
            Yeni nesil toplantı yönetimi
          </span>
          <h1 className="mt-5 text-[38px] font-bold leading-[1.12] tracking-tight">
            Salonlarınızı tek ekrandan
            <br />
            planlayın.
          </h1>
          <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-brand-100/80">
            BATIÇİM toplantı salonlarının müsaitliğini anlık görün. Rezervasyonları yönetici oluşturur,
            tüm çalışanlar takvimi görüntüleyerek salon talebinde bulunur.
          </p>

          <div className="mt-8 grid max-w-md grid-cols-2 gap-3">
            {[
              { icon: CalendarCheck2, title: "Anlık müsaitlik", desc: "Haftalık ve aylık görünüm" },
              { icon: Users, title: "Ekip planlaması", desc: "Katılımcı ve salon yönetimi" },
              { icon: ShieldCheck, title: "Yönetici kontrolü", desc: "Rezervasyon yetkisi merkezi" },
              { icon: CheckCircle2, title: "Düşük kaynak", desc: "Tek sunucuda stabil çalışma" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl bg-white/[0.06] p-3.5 ring-1 ring-white/10 backdrop-blur">
                  <Icon className="h-4.5 w-4.5 text-accent-400" />
                  <p className="mt-2 text-[12px] font-semibold">{item.title}</p>
                  <p className="text-[10.5px] text-brand-100/60">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 pt-4 text-[10.5px] text-brand-100/50">
          <span>© 2026 BATIÇİM · Bilgi Teknolojileri</span>
          <span>Yerel ağ sürümü</span>
        </div>
      </div>

      <div className="flex flex-col bg-[#f4f6f8]">
        <div className="flex items-center justify-between p-6 lg:hidden">
          <Logo />
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
            Yerel ağ
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-10">
          <div className="w-full max-w-[400px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-brand-600">Yönetici girişi</p>
            <h2 className="mt-2 text-[27px] font-bold tracking-tight text-slate-900">Hesabınıza giriş yapın</h2>
            <p className="mt-1.5 text-[12.5px] text-slate-500">
              Rezervasyon oluşturma yetkisi yalnızca yönetici hesabındadır.
            </p>

            <form
              className="mt-7 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <div className="space-y-1.5">
                <label className="text-[11.5px] font-semibold text-slate-600">E-posta</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-[13px] text-slate-800 shadow-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
                    placeholder="ad.soyad@baticim.com.tr"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11.5px] font-semibold text-slate-600">Şifre</label>
                  <span className="text-[11px] font-medium text-slate-400">BT: bt@baticim.com.tr</span>
                </div>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-[13px] text-slate-800 shadow-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={show ? "Şifreyi gizle" : "Şifreyi göster"}
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-[11.5px] text-slate-500">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-brand-900"
                />
                Beni bu cihazda hatırla
              </label>

              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-[11.5px] leading-relaxed text-rose-700 ring-1 ring-rose-100">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[13px] font-semibold text-white shadow-lg shadow-brand-900/20 transition hover:bg-brand-800 disabled:opacity-70"
              >
                {loading ? "Giriş yapılıyor..." : "Giriş yap"}
                {!loading && <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />}
              </button>
            </form>

            <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-white/70 p-3">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                Demo erişimi
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmail(ADMIN_EMAIL);
                  setPassword(DEMO_PASSWORD);
                  void submit(ADMIN_EMAIL);
                }}
                className="mt-2 flex w-full items-center justify-between rounded-lg bg-brand-50 px-2.5 py-2 text-left text-[11px] font-semibold text-brand-800 ring-1 ring-brand-100 hover:bg-brand-100"
              >
                <span>Demo yönetici girişi</span>
                <span className="text-[10px] font-medium text-brand-500">tek tıkla</span>
              </button>
              <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
                Diğer hesaplar yalnızca görüntüleme yetkisine sahiptir. Prototip şifresi:{" "}
                <span className="font-semibold text-slate-500">{DEMO_PASSWORD}</span>
              </p>
            </div>

            <p className="mt-8 text-center text-[10.5px] text-slate-400">
              Erişim sorunu için <span className="font-semibold text-slate-500">bt@baticim.com.tr</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
