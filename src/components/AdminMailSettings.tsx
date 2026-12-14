"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Mail, Send, Server, ShieldCheck } from "lucide-react";
import { PageHeader } from "./ui";
import { Field, inputClass, primaryBtnClass } from "./Modal";

type PublicSettings = {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  fromName: string;
  fromEmail: string;
  hasPassword: boolean;
};

const EMPTY: PublicSettings = {
  enabled: false,
  host: "",
  port: 587,
  secure: false,
  user: "",
  fromName: "BATIÇİM Toplantı Yönetimi",
  fromEmail: "toplanti@baticim.com.tr",
  hasPassword: false,
};

export function AdminMailSettings() {
  const [settings, setSettings] = useState<PublicSettings>(EMPTY);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/mail")
      .then((r) => r.json())
      .then((data) => {
        if (active && data.settings) setSettings(data.settings);
      })
      .catch(() => {
        if (active) setMessage({ type: "err", text: "Ayarlar okunamadı." });
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const update = <K extends keyof PublicSettings>(key: K, value: PublicSettings[K]) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ayarlar kaydedilemedi.");
      setSettings(data.settings);
      setPassword("");
      setMessage({ type: "ok", text: "E-posta ayarları kaydedildi." });
    } catch (error) {
      setMessage({
        type: "err",
        text: error instanceof Error ? error.message : "Ayarlar kaydedilemedi.",
      });
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    setTesting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/mail/test", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Test e-postası gönderilemedi.");
      setMessage({ type: "ok", text: `Test e-postası gönderildi: ${data.to}` });
    } catch (error) {
      setMessage({
        type: "err",
        text: error instanceof Error ? error.message : "Test e-postası gönderilemedi.",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Ayarlar"
        description="Rezervasyon bildirimlerinin gönderileceği SMTP sunucusunu yapılandırın."
      />

      {message && (
        <div
          className={
            "mb-4 rounded-xl px-4 py-3 text-[12px] font-medium ring-1 " +
            (message.type === "ok"
              ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
              : "bg-rose-50 text-rose-700 ring-rose-100")
          }
        >
          {message.text}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
              <Server className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[14px] font-bold text-slate-900">SMTP sunucusu</h2>
              <p className="text-[11px] text-slate-400">
                Kurum içi mail relay veya Gmail/Office 365 SMTP kullanabilirsiniz.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="mt-6 flex items-center gap-2 text-[12px] text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Ayarlar yükleniyor...
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
                <span>
                  <span className="block text-[12.5px] font-semibold text-slate-700">
                    E-posta bildirimleri
                  </span>
                  <span className="block text-[10.5px] text-slate-400">
                    Kapalıyken rezervasyon oluşturma akışı etkilenmez.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => update("enabled", !settings.enabled)}
                  className={
                    "relative h-6 w-11 shrink-0 rounded-full transition " +
                    (settings.enabled ? "bg-emerald-500" : "bg-slate-300")
                  }
                  aria-label={settings.enabled ? "E-posta bildirimlerini kapat" : "E-posta bildirimlerini aç"}
                >
                  <span
                    className={
                      "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition " +
                      (settings.enabled ? "left-[22px]" : "left-0.5")
                    }
                  />
                </button>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="SMTP sunucu">
                  <input
                    value={settings.host}
                    onChange={(e) => update("host", e.target.value)}
                    placeholder="mail.baticim.com.tr"
                    className={inputClass}
                  />
                </Field>
                <Field label="Port">
                  <input
                    type="number"
                    value={settings.port}
                    onChange={(e) => update("port", Number(e.target.value))}
                    placeholder="587"
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Kullanıcı adı" hint="Boş bırakılabilir (kimlik doğrulamasız relay).">
                  <input
                    value={settings.user}
                    onChange={(e) => update("user", e.target.value)}
                    placeholder="toplanti@baticim.com.tr"
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="Şifre"
                  hint={settings.hasPassword ? "Kayıtlı şifre var. Değiştirmek için yeni şifre girin." : "Henüz şifre kaydedilmedi."}
                >
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={settings.hasPassword ? "••••••••" : "SMTP şifresi"}
                    className={inputClass}
                    autoComplete="new-password"
                  />
                </Field>
              </div>

              <label className="flex items-center gap-2 text-[11.5px] text-slate-500">
                <input
                  type="checkbox"
                  checked={settings.secure}
                  onChange={(e) => update("secure", e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-brand-900"
                />
                SSL/TLS (genellikle port 465)
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Gönderen adı">
                  <input
                    value={settings.fromName}
                    onChange={(e) => update("fromName", e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Gönderen e-posta">
                  <input
                    type="email"
                    value={settings.fromEmail}
                    onChange={(e) => update("fromEmail", e.target.value)}
                    placeholder="toplanti@baticim.com.tr"
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                <button onClick={save} disabled={saving} className={primaryBtnClass}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  Ayarları kaydet
                </button>
                <button
                  onClick={sendTest}
                  disabled={testing}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                >
                  {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Test e-postası gönder
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-brand-700" />
              <h2 className="text-[13px] font-bold text-slate-900">Nasıl çalışır?</h2>
            </div>
            <ul className="mt-3 space-y-2 text-[11.5px] leading-relaxed text-slate-500">
              <li>• Yönetici rezervasyon oluşturduğunda sahibine otomatik e-posta gider.</li>
              <li>• E-posta gönderimi arka planda çalışır; hata olsa bile rezervasyon kaydı bozulmaz.</li>
              <li>• Ayarlar <code className="rounded bg-slate-100 px-1">data/mail-settings.json</code> dosyasında tutulur.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-amber-200/80 bg-amber-50 p-5">
            <div className="flex items-center gap-2 text-amber-800">
              <ShieldCheck className="h-4 w-4" />
              <h2 className="text-[13px] font-bold">Güvenlik notu</h2>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-amber-800/90">
              SMTP şifresi prototipte düz metin olarak saklanır. Sunucuda dosya izinlerini
              kısıtlayın ve gerçek kurulumda uygulama hesabına özel bir uygulama şifresi
              (app password) kullanın. Ayrıntı: <code>docs/mail-ayarlari.md</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
