# Değişiklik Günlüğü

Bu dosya, prototip üzerinde yapılan tüm işlevsel ve görsel değişikliklerin
özetini tutar. Ayrıntılı prosedürler ilgili dokümanlardadır.

---

## 13.12.2026 — Bakım ve özellik turu

### Düzeltmeler

| Sorun | Yapılan | Dosya |
| --- | --- | --- |
| “Düzenle” düğmesi çalışmıyordu | Salon ekleme/düzenleme/silme modalı eklendi; değişiklikler tüm ekranlara yayılıyor | `src/components/AdminResources.tsx`, `ReservationProvider.tsx` |
| Önizleme bozuktu | Eksik `CalendarDays` importu eklendi; derleme temizlendi | `src/components/WeekGrid.tsx` |
| Takvim boş kalıyordu | Sabit 2026 tarihleri kaldırıldı; demo veri `upcomingWeekStart(new Date())` ile üretiliyor | `src/lib/mock-data.ts`, `src/lib/date.ts` |
| Grid çizgileri soluktu | Saat/yarım saat çizgileri iki katmanlı ve belirgin hale getirildi; koyu tema değişkenleri eklendi | `src/app/globals.css`, `WeekGrid.tsx` |
| Aylık görünüm hizasız | Hafta sonu gizlenince 7 sütun yerine 5 sütun kullanıldı | `src/components/MonthCalendar.tsx` |
| Dashboard ölü kod/bozuk JSX | Bileşen baştan yazıldı; salon renkleri ve yaklaşan toplantılar düzeltildi | `src/components/Dashboard.tsx` |
| Hafta sonu rezervasyonu | Cumartesi/Pazar engellendi, Türkçe uyarı eklendi | `ReservationProvider.tsx`, `WeekGrid.tsx` |

### Yeni özellikler

| Özellik | Açıklama | Doküman |
| --- | --- | --- |
| Salonlar ada göre sıralı | Türkçe alfabetik + doğal sayı sırası (`T1, T2, T9, T10, T11`) — takvim, aylık görünüm, salon yönetimi ve pano | `src/lib/utils.ts` (`compareRoomNames`) |
| Yalnızca yönetici rezervasyon yapar | `canBook = role === "admin"`; görüntüleme hesaplarında butonlar gizli, sunucu tarafı da korumalı | `kurulum.md` |
| Kullanıcı listesi gizliliği | Giriş ekranındaki demo kullanıcı listesi kaldırıldı; pano KPI’sı kaldırıldı; liste yalnızca `/admin/users` | `kurulum.md` |
| Yönetici bağlantısı gizleme | Panodaki “Salonları yönet” bağlantısı yalnızca yöneticide görünür | `Dashboard.tsx` |
| Otomatik e-posta | Rezervasyon oluşturulunca sahibine SMTP ile bildirim; `/admin/settings` ayar sayfası | `mail-ayarlari.md` |
| 30 gün saklama | `RETENTION_DAYS = 30`; eski kayıtlar listelerde gizlenir; temizlik SQL’i | `veri-aktarim.md`, `temizlik.sql` |
| E-posta testi | `npm run mail-test` ile geçici SMTP sunucusu üzerinden uçtan uca doğrulama | `mail-ayarlari.md` |
| Düşük kaynak ayarları | Sıkıştırma, kaynak haritası kapalı, telemetri kapalı, `start:local` / `start:lan` | `performans.md` |
| Windows kurulum dokümanları | Windows 10/11 ve Windows Server 2008/2019+ prosedürleri | `kurulum-windows-10-11.md`, `windows-server-2008-kurulum.md` |
| Canlı veri aktarımı | MySQL `mysqldump`/CSV, son 30 gün filtresi, uploads kopyalama, çapraz doğrulama | `veri-aktarim.md` |

### Güvenlik / sağlamlık

- Kayıtlı olmayan e-posta ile giriş reddediliyor.
- `/api/admin/mail*` ve `/api/mail/reservation` yalnızca yönetici oturumu kabul ediyor.
- `crypto.randomUUID` bulunmayan HTTP intranet ortamları için `newId()` fallback’i eklendi.
- SMTP şifresi düz metin saklanıyor; dosya izinleri ve app password önerisi belgelendi.
- Panodaki “Salonları yönet” bağlantısı yalnızca yöneticide görünüyor.
- Build sırasında `.next` kilitlenmesine yol açan günlük dosyası kullanımı belgelendi
  (`EADDRINUSE` / `EBUSY` → `docs/kurulum.md` bölüm 10.1).

### Testler

```powershell
npm run build
npm run verify     # işlevsel kontroller
npm run mail-test  # 2 e-posta uçtan uca
npm run shot       # 10 ekran görüntüsü
```

Son sonuç: tüm kontroller başarılı, konsol hatası yok.

---

## Önceki turlar

- Eski PHP/Booked Scheduler uygulamasının analizi (`analiz.md`).
- Next.js 16 + React 19 + Tailwind 4 iskeleti.
- Haftalık/aylık takvim, rezervasyon detayı, iptal akışı.
- Koyu tema ve responsive yerleşim.
- PostgreSQL hedef şeması (`veri-modeli.sql`).
