import type { AppUser, Reservation, Resource, Schedule } from "./types";
import { addDays } from "date-fns";
import { toKey, upcomingWeekStart } from "./date";

export const schedules: Schedule[] = [
  { id: "s1", name: "BATIÇİM", isDefault: true, weekStart: 1, daysVisible: 7, openMin: 480, closeMin: 1080 },
  { id: "s2", name: "BORNOVA BETON", weekStart: 1, daysVisible: 7, openMin: 480, closeMin: 1080 },
  { id: "s3", name: "BATISÖKE", weekStart: 1, daysVisible: 5, openMin: 480, closeMin: 1080 },
];

export const resources: Resource[] = [
  {
    id: "r1",
    name: "İdari Bina 2 Mavi Salon",
    capacity: 20,
    location: "İdari Bina 2",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-sky-500 to-blue-700",
    features: ["Projeksiyon", "Video konferans", "Klima"],
  },
  {
    id: "r2",
    name: "İdari Bina 2 Turuncu Salon",
    capacity: 20,
    location: "İdari Bina 2",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-amber-500 to-orange-700",
    features: ["Projeksiyon", "Klima"],
  },
  {
    id: "r3",
    name: "T1 Toplantı Salonu",
    capacity: 8,
    location: "T Blok · 1. Kat",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-teal-500 to-emerald-700",
    features: ["Ekran", "Klima"],
  },
  {
    id: "r4",
    name: "T2 Toplantı Salonu",
    capacity: 8,
    location: "T Blok · 1. Kat",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-indigo-500 to-violet-700",
    features: ["Ekran", "Klima"],
  },
  {
    id: "r5",
    name: "T5 Toplantı Salonu",
    capacity: 4,
    location: "T Blok · 2. Kat",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-rose-500 to-pink-700",
    features: ["Ekran"],
  },
  {
    id: "r6",
    name: "T7 Toplantı Salonu",
    capacity: 4,
    location: "T Blok · 2. Kat",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-cyan-500 to-sky-700",
    features: ["Ekran"],
  },
  {
    id: "r7",
    name: "T8 Toplantı Salonu",
    capacity: 10,
    location: "T Blok · 3. Kat",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-lime-500 to-green-700",
    features: ["Projeksiyon", "Klima"],
  },
  {
    id: "r8",
    name: "T9 Toplantı Salonu",
    capacity: 8,
    location: "T Blok · 3. Kat",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-fuchsia-500 to-purple-700",
    features: ["Ekran", "Klima"],
  },
  {
    id: "r9",
    name: "T10 Yönetim Kurulu Salonu",
    capacity: 16,
    location: "T Blok · 4. Kat",
    scheduleId: "s1",
    active: true,
    requiresApproval: true,
    accent: "from-slate-600 to-slate-900",
    features: ["Projeksiyon", "Video konferans", "İkram"],
  },
  {
    id: "r10",
    name: "T11 Toplantı Salonu",
    capacity: 6,
    location: "T Blok · 4. Kat",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-blue-500 to-indigo-700",
    features: ["Ekran"],
  },
  {
    id: "r11",
    name: "Konferans Salonu",
    capacity: 60,
    location: "Ana Bina · Zemin",
    scheduleId: "s1",
    active: true,
    requiresApproval: true,
    accent: "from-violet-600 to-purple-900",
    features: ["Sahne", "Ses sistemi", "Projeksiyon", "Kayıt"],
  },
  {
    id: "r12",
    name: "T3 Toplantı Salonu",
    capacity: 12,
    location: "T Blok · 1. Kat",
    scheduleId: "s1",
    active: true,
    requiresApproval: false,
    accent: "from-emerald-500 to-teal-700",
    features: ["Projeksiyon"],
  },
  {
    id: "r13",
    name: "HB Bornova Eğitim Salonu",
    capacity: 30,
    location: "Bornova Beton",
    scheduleId: "s2",
    active: true,
    requiresApproval: false,
    accent: "from-orange-500 to-red-700",
    features: ["Eğitim düzeni", "Projeksiyon"],
  },
  {
    id: "r14",
    name: "Batısöke Toplantı Salonu",
    capacity: 12,
    location: "Batısöke",
    scheduleId: "s3",
    active: true,
    requiresApproval: false,
    accent: "from-sky-500 to-cyan-700",
    features: ["Ekran", "Klima"],
  },
];

export const users: AppUser[] = [
  { id: "u1", name: "Gökhan Şahbaz", email: "gokhansahbaz@baticim.com.tr", username: "gokhansahbaz", role: "Yönetici", active: true, group: "Bilgi Teknolojileri", lastLogin: "12.12.2026 08:42" },
  { id: "u2", name: "Mehmet Daşdemir", email: "mehmet.dasdemir@baticim.com.tr", username: "mdasdemir", role: "Kullanıcı", active: true, group: "Üretim", lastLogin: "12.12.2026 08:15" },
  { id: "u3", name: "İrem Bahar Özay", email: "irem.ozay@baticim.com.tr", username: "iozay", role: "Kullanıcı", active: true, group: "Satış", lastLogin: "11.12.2026 17:03" },
  { id: "u4", name: "Umut Taş", email: "umut.tas@baticim.com.tr", username: "utas", role: "Kullanıcı", active: true, group: "Üretim", lastLogin: "11.12.2026 16:21" },
  { id: "u5", name: "Nurgül Ertürk", email: "nurgul.erturk@baticim.com.tr", username: "nerturk", role: "Kullanıcı", active: true, group: "İnsan Kaynakları", lastLogin: "10.12.2026 09:12" },
  { id: "u6", name: "Canbek Yılmaz", email: "canbek.yilmaz@baticim.com.tr", username: "cyilmaz", role: "Kullanıcı", active: true, group: "Satın Alma", lastLogin: "09.12.2026 14:44" },
  { id: "u7", name: "Seyhun Sarı", email: "seyhun.sari@baticim.com.tr", username: "ssari", role: "Kullanıcı", active: true, group: "Tedarik Zinciri", lastLogin: "08.12.2026 10:02" },
  { id: "u8", name: "Yücel Kavcar", email: "yucel.kavcar@baticim.com.tr", username: "ykavcar", role: "Grup Yöneticisi", active: true, group: "Yönetim", lastLogin: "12.12.2026 07:55" },
  { id: "u9", name: "Elif Duman", email: "elif.duman@baticim.com.tr", username: "eduman", role: "Kullanıcı", active: true, group: "İnsan Kaynakları", lastLogin: "05.12.2026 13:30" },
  { id: "u10", name: "Ayşe Mutlu", email: "ayse.mutlu@baticim.com.tr", username: "amutlu", role: "Grup Yöneticisi", active: true, group: "Yönetim", lastLogin: "11.12.2026 15:10" },
  { id: "u11", name: "Atahan Atabey", email: "atahan.atabey@baticim.com.tr", username: "aatabey", role: "Kullanıcı", active: true, group: "Proje Ofisi", lastLogin: "04.12.2026 11:26" },
  { id: "u12", name: "Ömer Düşen", email: "omer.dusen@baticim.com.tr", username: "odusen", role: "Kullanıcı", active: false, group: "Bakım", lastLogin: "22.09.2025 08:18" },
];

const R = (
  id: string,
  resourceId: string,
  ownerId: string,
  date: string,
  startMin: number,
  endMin: number,
  subject: string,
  status: Reservation["status"] = "approved",
  extra: Partial<Reservation> = {},
): Reservation => {
  const owner = users.find((u) => u.id === ownerId);
  return {
    id,
    resourceId,
    ownerId,
    ownerName: owner?.name ?? "Bilinmeyen",
    subject,
    date,
    startMin,
    endMin,
    status,
    ...extra,
  };
};

/**
 * Demo verisi her zaman "görünür hafta"ya göre üretilir.
 * BASE = içinde bulunulan haftanın Pazartesi'si (hafta sonuysa sonraki Pazartesi).
 * Böylece uygulama hangi gün açılırsa açılsın takvim dolu görünür;
 * geçmiş tarih filtresi ve hafta sonu gizleme gerçek tarihlerle çalışır.
 */
const BASE = upcomingWeekStart(new Date());
const d = (offset: number) => toKey(addDays(BASE, offset));

export const reservations: Reservation[] = [
  // 30 günden eski kayıt (saklama süresi filtresi örneği — listelerde görünmez)
  R("old1", "r1", "u1", d(-45), 600, 660, "Arşiv Toplantısı (30 günden eski)"),
  // Geçen hafta (geçmiş tarih örnekleri — takvimlerde gizlenir)
  R("x1", "r3", "u2", d(-7), 570, 660, "Vardiya Planlama"),
  R("x2", "r2", "u3", d(-7), 570, 720, "Bölge Satış Toplantısı"),
  R("x3", "r4", "u4", d(-7), 570, 660, "Hat Verimlilik Analizi"),
  R("x4", "r12", "u11", d(-7), 720, 780, "Proje Durum Değerlendirmesi"),
  R("x5", "r1", "u7", d(-6), 570, 660, "Tedarikçi Görüşmesi"),
  R("x6", "r3", "u8", d(-6), 570, 630, "Yönetim Kurulu Hazırlığı"),
  R("x7", "r11", "u9", d(-6), 840, 960, "Oryantasyon Programı"),
  R("x8", "r7", "u2", d(-6), 990, 1080, "Vardiya Devir Teslim"),
  R("x9", "r2", "u2", d(-5), 570, 720, "Haftalık Üretim Toplantısı"),
  R("x10", "r7", "u4", d(-5), 660, 720, "İş Güvenliği Brifingi"),
  R("x11", "r1", "u1", d(-5), 570, 630, "BT Yatırım Gözden Geçirme"),
  R("x12", "r1", "u3", d(-4), 570, 720, "Müşteri Sunumu"),
  R("x13", "r3", "u2", d(-4), 570, 630, "Kalite Kurulu"),
  R("x14", "r4", "u6", d(-4), 900, 1020, "Sipariş Değerlendirme"),
  // Geçen hafta sonu (hafta sonu gizleme örneği)
  R("x15", "r8", "u8", d(-2), 600, 660, "Bakım Planlaması"),
  R("x16", "r9", "u10", d(-2), 840, 960, "Yönetim Kurulu Oturumu"),

  // Pazartesi
  R("a1", "r1", "u3", d(0), 870, 1080, "Bölge Satış Değerlendirmesi", "approved", { attendees: 12 }),
  R("a2", "r2", "u2", d(0), 510, 720, "Haftalık Üretim Toplantısı", "approved", { attendees: 9 }),
  R("a3", "r2", "u2", d(0), 750, 780, "Öğle Brifingi"),
  R("a4", "r3", "u4", d(0), 510, 660, "Vardiya Planlama", "approved", { attendees: 6 }),
  R("a5", "r3", "u5", d(0), 720, 750, "İK Ön Görüşmesi"),
  R("a6", "r4", "u6", d(0), 570, 720, "Satın Alma Koordinasyonu", "approved", { attendees: 7 }),
  R("a7", "r4", "u7", d(0), 810, 990, "Tedarikçi Görüşmesi"),
  R("a8", "r12", "u11", d(0), 510, 720, "Proje Kick-off", "approved", { attendees: 10 }),

  // Salı
  R("b1", "r1", "u3", d(1), 510, 720, "Satış Ekibi Toplantısı", "approved", { attendees: 14 }),
  R("b2", "r1", "u1", d(1), 810, 900, "Bütçe Değerlendirme", "approved", { attendees: 5 }),
  R("b3", "r2", "u2", d(1), 510, 660, "Üretim Koordinasyonu"),
  R("b4", "r3", "u4", d(1), 510, 570, "Vardiya Devir Teslim"),
  R("b5", "r4", "u8", d(1), 510, 600, "Yönetim Kurulu Hazırlığı"),
  R("b6", "r7", "u1", d(1), 840, 930, "BT Proje Toplantısı", "approved", { attendees: 8 }),
  R("b7", "r11", "u9", d(1), 960, 1050, "Yıl Sonu Sunumu", "pending", { attendees: 45 }),

  // Çarşamba
  R("c1", "r1", "u7", d(2), 570, 660, "Tedarik Zinciri Görüşmesi"),
  R("c2", "r2", "u3", d(2), 570, 690, "Müşteri Ziyareti"),
  R("c3", "r3", "u5", d(2), 600, 660, "İK Görüşmesi"),
  R("c4", "r5", "u9", d(2), 780, 840, "Eğitim Planlaması"),
  R("c5", "r8", "u4", d(2), 540, 630, "İş Güvenliği Toplantısı"),
  R("c6", "r12", "u11", d(2), 900, 1020, "Proje İlerleme Toplantısı"),

  // Perşembe
  R("d1", "r1", "u2", d(3), 510, 600, "Üretim Brifingi"),
  R("d2", "r2", "u1", d(3), 600, 720, "Yatırım Değerlendirme", "approved", { attendees: 6 }),
  R("d3", "r3", "u8", d(3), 810, 930, "Bütçe Hazırlığı"),
  R("d4", "r4", "u12", d(3), 930, 1020, "Bakım Planı"),
  R("d5", "r7", "u9", d(3), 540, 600, "İK Süreç Gözden Geçirme"),
  R("d6", "r9", "u10", d(3), 840, 960, "Yönetim Kurulu", "approved", { attendees: 15 }),

  // Cuma
  R("e1", "r1", "u3", d(4), 540, 630, "Hafta Sonu Kampanya Planı"),
  R("e2", "r2", "u2", d(4), 510, 720, "Haftalık Üretim Toplantısı", "approved", { attendees: 9 }),
  R("e3", "r3", "u5", d(4), 600, 720, "İşe Alım Mülakatları"),
  R("e4", "r8", "u6", d(4), 780, 870, "Satın Alma Değerlendirme"),
  R("e5", "r11", "u9", d(4), 600, 720, "İK Bilgilendirme", "approved", { attendees: 38 }),

  // Cumartesi (takvimlerde gizlenir)
  R("f1", "r1", "u1", d(5), 600, 720, "Hafta Sonu Bakım Planı", "approved", { attendees: 4 }),
  R("f2", "r9", "u10", d(5), 780, 900, "Yönetim Kurulu Oturumu", "pending", { attendees: 12 }),

  // Gelecek hafta
  R("g1", "r2", "u2", d(7), 510, 720, "Haftalık Üretim Toplantısı"),
  R("g2", "r3", "u3", d(7), 570, 660, "Satış Değerlendirme"),
  R("g3", "r1", "u1", d(8), 600, 720, "Yıl Sonu BT Planlaması", "approved", { attendees: 5 }),
  R("g4", "r11", "u9", d(9), 840, 960, "Yıl Sonu Toplantısı", "pending", { attendees: 55 }),
  R("g5", "r4", "u4", d(10), 570, 720, "Vardiya Planlama"),
  R("g6", "r9", "u10", d(11), 840, 960, "Yönetim Kurulu"),

  // BORNOVA / BATISÖKE
  R("h1", "r13", "u2", d(3), 540, 720, "İş Başı Eğitimi", "approved", { attendees: 22 }),
  R("h2", "r13", "u5", d(9), 600, 780, "Liderlik Programı", "approved", { attendees: 18 }),
  R("h3", "r14", "u8", d(4), 570, 690, "Batısöke Üretim Toplantısı"),
  R("h4", "r14", "u4", d(8), 840, 960, "Bakım Koordinasyonu"),
];


export function resourceName(id: string) {
  return resources.find((r) => r.id === id)?.name ?? "Salon";
}
