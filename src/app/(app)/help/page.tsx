import { PageHeader } from "@/components/ui";
import { Info, Mail, ShieldCheck, Timer } from "lucide-react";

const items = [
  {
    icon: Timer,
    title: "Rezervasyon süresi",
    text: "Rezervasyonlar 30 dakikalık dilimler halinde, 08:00–18:00 arasında oluşturulur. Toplantı bitişinden sonra salonu boş bırakmanız rica olunur.",
  },
  {
    icon: ShieldCheck,
    title: "Onay gerektiren salonlar",
    text: "Yönetim Kurulu ve Konferans Salonu rezervasyonları yönetici onayına düşer. Onaylandığında e-posta ile bilgilendirilirsiniz.",
  },
  {
    icon: Info,
    title: "İptal ve değişiklik",
    text: "Başlamamış rezervasyonlarınızı 'Rezervasyonlarım' ekranından iptal edebilirsiniz. İptal edilen saatler diğer kullanıcılara anında açılır.",
  },
  {
    icon: Mail,
    title: "Destek",
    text: "Salon, donanım veya yetki talepleriniz için bt@baticim.com.tr adresine yazabilirsiniz.",
  },
];

export default function HelpPage() {
  return (
    <div>
      <PageHeader title="Yardım" description="Salon kullanımı ve rezervasyon kuralları hakkında kısa bilgiler." />

      <div className="grid gap-3 md:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-3 text-[13.5px] font-bold text-slate-900">{item.title}</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{item.text}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 rounded-2xl bg-gradient-to-br from-brand-900 to-brand-950 p-6 text-white shadow-lg shadow-brand-900/15">
        <h2 className="text-[15px] font-bold">Bir sorun mu var?</h2>
        <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-brand-100/80">
          Eski sistemdeki rezervasyonlarınız taşınırken geçmiş veriler korunacak. Taşıma sonrası eksik gördüğünüz
          kayıtları BT ekibine bildirebilirsiniz.
        </p>
        <a href="mailto:bt@baticim.com.tr" className="mt-3 inline-flex rounded-lg bg-white/10 px-3 py-2 text-[11.5px] font-semibold ring-1 ring-white/15 hover:bg-white/15">
          bt@baticim.com.tr
        </a>
      </div>
    </div>
  );
}
