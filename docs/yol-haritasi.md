# Yeni Sürüm — Mimari ve Yol Haritası

## 1. Hedef mimari

```
Kullanıcı (intranet)
   │  HTTP/HTTPS
   ▼
IIS (opsiyonel reverse proxy + iç sertifika)
   │  127.0.0.1:3000
   ▼
Next.js 16 (Node.js, tek süreç)
   ├── Sunucu bileşenleri / Server Actions
   ├── Auth.js oturumu (httpOnly cookie)
   └── Drizzle ORM
          │  5432 (localhost)
          ▼
     PostgreSQL 16
```

- **Tek uygulama süreci**: ayrı API sunucusu, Redis, mesaj kuyruğu yok.
- **Düşük kaynak**: boşta ~150–250 MB Node + ~100–200 MB PostgreSQL.
  2 vCPU / 4 GB RAM, 1–20 kullanıcı için fazlasıyla yeterli.
- **Kapalı ağ**: CDN, Google Fonts, telemetri yok. Tüm varlıklar yerel.
- **Yükseltilebilir**: ileride dışarı açılırken yalnızca IIS/NAT + TLS eklenir;
  uygulama değişmez.

### Seçilen teknolojiler

| Katman | Seçim | Gerekçe |
| --- | --- | --- |
| UI | Next.js 16 App Router, React 19, TypeScript | Tek dil, sunucu tarafı render, düşük istemci yükü |
| Stil | Tailwind CSS 4 + mevcut bileşenler | Hızlı, tutarlı, tema kolay |
| DB | PostgreSQL 16 | Çakışma engeli (exclusion constraint), güvenilir yedek |
| ORM | Drizzle + postgres.js | Prisma’ya göre daha az bellek/derleme yükü, SQL kontrolü |
| Auth | Auth.js (Credentials) + argon2id | Yerel hesaplar; AD/LDAP sonra eklenebilir |
| Doğrulama | zod | Form ve Server Action girdileri |
| Tarih | date-fns + Europe/Istanbul | Türkçe biçim, sabit UTC+3 |
| Rapor | SQL + CSV / PDF (sunucu tarafı) | Ek servis gerektirmez |

## 2. Veri modeli

Tam DDL: [`veri-modeli.sql`](veri-modeli.sql)

Öne çıkan kararlar:

1. **Rezervasyon = tek kayıt** (MVP). Eski sistemdeki `series` + `instances`
   ayrımı yerine her gerçekleşme tek satır. Tekrarlama P1’de `recurrence_id` ile
   eklenir; geçmiş veri taşınırken series’ler instance’lara açılır.
2. **Çakışma veritabanında engellenir**:
   ```sql
   EXCLUDE USING gist (
     resource_id WITH =,
     tstzrange(starts_at, ends_at, '[)') WITH &&
   ) WHERE (status IN ('pending','approved'))
   ```
   Aynı salonda aynı anda iki kayıt fiziksel olarak imkânsız. Uygulama hatası
   veya eşzamanlı tıklama veri bozamaz.
3. **Zaman**: `timestamptz` (UTC) saklanır, `Europe/Istanbul` gösterilir.
   Türkiye’de yaz saati uygulaması olmadığı için dönüşüm sabittir.
4. **Yetki**: kullanıcı ve grup bazlı `resource_permissions`; MVP’de herkes
   tüm salonları görür, onay gerektiren salonlarda rezervasyon `pending` olur.
5. **Denetim**: `audit_log` (kim, ne, ne zaman, önce/sonra JSON, IP).
6. **Ekler/görseller**: dosya sistemi (`uploads/`), DB’de yol. Yedekleme
   `pg_dump` + klasör kopyası.

## 3. Ekran ve modül eşlemesi

| Eski | Yeni | Durum |
| --- | --- | --- |
| `schedule.php` | `/schedule` | Prototip hazır |
| `calendar.php` | `/calendar` | Prototip hazır |
| `dashboard.php` | `/dashboard` | Prototip hazır |
| rezervasyon popup | `/schedule` diyalogları | Prototip hazır |
| `profile.php`, `password.php` | `/account` (P1) | Planlandı |
| `notification-preferences.php` | `/account/notifications` (P1) | Planlandı |
| `admin/manage_resources.php` | `/admin/resources` | Prototip hazır |
| `admin/manage_users.php` | `/admin/users` | Prototip hazır |
| `admin/manage_groups.php` | `/admin/groups` (P1) | Planlandı |
| `admin/manage_schedules.php` | `/admin/schedules` | Prototip hazır |
| `admin/manage_blackouts.php` | `/admin/blackouts` (P1) | Planlandı |
| `reports/*` | `/reports` (P1) | Planlandı |
| iCal / monitor / QR | P2 | Opsiyonel |

## 4. Aşamalar ve kabul kriterleri

### Aşama 0 — Analiz ve prototip ✅

- Envanter, ekran haritası, risk listesi
- Tıklanabilir modern arayüz (mock veri)
- **Kabul**: yönetim ekranları ve haftalık/aylık takvim çalışıyor.

### Aşama 1 — Veri temeli (2–3 iş günü)

- PostgreSQL kurulumu, şema, migration aracı (Drizzle)
- Auth.js + argon2id, giriş/çıkış, rol kontrolü
- Seed: gerçek salonlar, zamanlamalar, yönetici hesabı
- **Kabul**: yönetici girişi; yetkisiz kullanıcı yönetim sayfasına giremiyor.

### Aşama 2 — Rezervasyon çekirdeği (4–6 iş günü)

- Sunucu tarafı müsaitlik sorgusu, çakışma engeli
- Oluştur / düzenle / iptal, onay akışı
- “Rezervasyonlarım”, katılımcı daveti (P1)
- **Kabul**: eşzamanlı iki kullanıcı aynı saati alamıyor; iptal anında yansıyor.

### Aşama 3 — Yönetim (3–4 iş günü)

- Salon CRUD + görsel yükleme, aktif/pasif
- Kullanıcı CRUD, şifre sıfırlama, gruplar
- Zamanlama ve çalışma saati düzenleme
- **Kabul**: yönetici tüm tanımları arayüzden yönetebiliyor.

### Aşama 4 — Veri taşıma (2–3 iş günü)

- MySQL dökümünden PostgreSQL’e aktarım betiği
- Kullanıcı, salon, rezervasyon, blackout, duyuru, ekler
- Doğrulama raporu (sayılar + örneklem karşılaştırma)
- **Kabul**: son 5 yılın rezervasyonları eksiksiz; rastgele 50 kayıt birebir.

### Aşama 5 — Rapor ve bildirim (3–4 iş günü)

- Salon doluluk, kullanıcı kullanımı, iptal raporları; CSV
- SMTP ile oluşturma/iptal/onay e-postaları
- iCal aboneliği
- **Kabul**: rapor toplamları DB ile tutuyor; e-posta iç ağda ulaşıyor.

### Aşama 6 — Yayın (1–2 iş günü)

- Windows servisi (NSSM), IIS reverse proxy, iç sertifika
- Gece `pg_dump` + uploads yedeği, 30 gün saklama
- Sağlık kontrolü, log döndürme
- Eski sistem read-only, 2 hafta geri dönüş planı

Toplam MVP: **~3 hafta**, P1 dahil **~4–5 hafta** (tek geliştirici, yarı zamanlı).

## 5. Kurulum (özet)

Windows Server üzerinde:

```powershell
# 1) PostgreSQL 16 kur, veritabanı ve kullanıcı oluştur
psql -U postgres -c "CREATE DATABASE toplanti;"
psql -U postgres -c "CREATE USER toplanti_app WITH PASSWORD 'guclu-bir-sifre';"
psql -U postgres -d toplanti -f docs\veri-modeli.sql

# 2) Uygulama
cd D:\toplanti-yeni
npm ci
npm run build

# 3) Windows servisi (NSSM)
nssm install BatikToplanti "C:\Program Files\nodejs\node.exe" `
  "D:\toplanti-yeni\node_modules\next\dist\bin\next start -p 3000"
nssm set BatikToplanti AppDirectory "D:\toplanti-yeni"
nssm set BatikToplanti AppEnvironmentExtra "NODE_ENV=production" "NEXT_TELEMETRY_DISABLED=1"
nssm start BatikToplanti
```

- Güvenlik duvarı: yalnızca intranet alt ağından 3000/443.
- IIS kullanılacaksa uygulama `127.0.0.1:3000` dinlemeli; dışarıya yalnızca IIS.
- `.env`: `DATABASE_URL`, `AUTH_SECRET`, `SMTP_*`, `APP_URL`.

## 6. Yedekleme ve işletim

```powershell
# Gece 02:00 — zamanlanmış görev
pg_dump -U toplanti_app -Fc toplanti > D:\backup\toplanti_$(Get-Date -f yyyyMMdd).dump
robocopy D:\toplanti-yeni\uploads D:\backup\uploads /MIR
```

- 30 günlük döngü, ayda bir offsite kopya.
- Sağlık ucu: `/api/health` (DB bağlantısı + sürüm).
- Loglar: `logs/app-YYYYMMDD.log`, 14 gün.

## 7. Açık kararlar

| Konu | Seçenek | Öneri |
| --- | --- | --- |
| Onay kuralı | Salon bazlı mı, saat/gün bazlı mı? | Salon bazlı (mevcutla aynı) |
| Rezervasyon süresi | 30 dk dilim, min/maks | 30 dk, min 30 dk, maks 4 saat |
| Geçmişe kayıt | Kapalı | Kapalı (mevcut davranış) |
| İptal süresi | Son ana kadar mı? | Başlangıca 1 saat kalana kadar |
| Kullanıcı girişi | Yerel / AD | Yerel ile başla, AD’yi P2’de ekle |
| E-posta | SMTP var mı? | Exchange relay / `smtp.baticim.com.tr` |
| Dil | Sadece Türkçe | Evet |
| Mobil | Responsive web | Yeterli |
| Ödeme/kredi | Kullanılmıyor | Kapsam dışı |

## 8. Riskler ve önlemler

| Risk | Etki | Önlem |
| --- | --- | --- |
| Türkçe karakter bozulması (latin5/utf8) | Veri kaybı görünümü | Döküm `utf8mb4`, aktarımda normalize + örneklem kontrolü |
| Geçmiş tekrarlayan kayıtlar | Eksik/çift kayıt | Series → instance açılımı, tarih aralığı doğrulaması |
| Eşzamanlı rezervasyon | Çift kayıt | DB exclusion constraint |
| Zayıf eski şifreler | Hesap devri | İlk girişte argon2id’e yükseltme, zayıflara uyarı |
| Sunucu tek nokta | Erişim kesintisi | Servis otomatik başlatma, günlük yedek, UPS |
| Kullanıcı alışkanlığı | Direnç | Aynı haftalık ızgara mantığı + kısa eğitim |
| GPL | Hukuki | İç kullanım; dağıtım öncesi hukuk teyidi |

## 9. İlk fırsatlar (prototipte gösterilen)

- Boş saate tıkla → anında rezervasyon (eski sistemde birkaç adım)
- Salon kartlarında kapasite ve donanım etiketleri
- Aylık özet: doluluk, en yoğun salon, onay bekleyen
- Tek ekranda “benim rezervasyonlarım” ve hızlı iptal
- Mobilde okunabilir, dokunmatik uyumlu düzen
