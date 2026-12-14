# BATIÇİM Toplantı Yönetimi — Yeni Sürüm (Prototip)

Eski PHP/Booked Scheduler uygulamasının modern, düşük kaynak tüketen yeniden
yazımı. Bu depo **çalışan arayüz + iş akışı prototipini** içerir; kalıcı
veritabanı ve gerçek kimlik doğrulama 2. fazda bağlanacaktır.

## Hızlı başlangıç

```powershell
cd D:\toplanti-yeni
npm install
npm run dev
```

Aç: http://localhost:3000 → **Demo yönetici girişi** düğmesi.

> Adım adım lokal deneme, sunucu kurulumu ve canlıya alma prosedürü:
> **[`docs/kurulum.md`](docs/kurulum.md)**

Üretim derlemesi:

```powershell
npm run build
npm run start:local   # yalnızca bu bilgisayar (127.0.0.1:3000)
npm run start:lan     # yerel ağ (0.0.0.0:3007)
```

> `start:lan` tüm iç arayüzleri dinler. İntranette
> `http://<sunucu-ip>:3007` adresinden erişilir. Dışarıya açmak için
> firewall/NAT kuralı **eklenmemelidir**.

## Ekranlar

| Yol | Açıklama |
| --- | --- |
| `/login` | Yönetici girişi (tek tıkla demo yönetici) |
| `/dashboard` | Genel bakış, bugünün programı, doluluk, salon kullanımı |
| `/schedule` | Haftalık salon × saat ızgarası (ada göre sıralı salonlar) |
| `/calendar` | Aylık görünüm (Cmt/Paz gizli) ve ay özeti |
| `/my-reservations` | Kullanıcının rezervasyonları, iptal (giriş gerekir) |
| `/admin/resources` | Salon ekleme / düzenleme / silme (yalnızca yönetici) |
| `/admin/users` | Kullanıcı yönetimi — **tek kullanıcı listesi burada** |
| `/admin/schedules` | Zamanlama / çalışma saati yönetimi (yalnızca yönetici) |
| `/admin/settings` | SMTP e-posta ayarları ve test gönderimi (yalnızca yönetici) |
| `/help` | Kullanım kuralları |

### Yetkilendirme (prototip)

- **Yönetici** (`gokhansahbaz@baticim.com.tr`) rezervasyon oluşturabilir ve iptal edebilir.
- **Kullanıcı** (`mehmet.dasdemir@baticim.com.tr`) yalnızca görüntüler; rezervasyon
  butonları gizlenir ve sunucu tarafında da engellenir.
- Demo şifresi: `demo1234`
- Oturum `httpOnly` çerez (`toplanti_session`) ile tutulur; `/admin/*` yolları
  Next.js proxy (middleware) katmanı ile korunur.
- Giriş ekranında kullanıcı listesi gösterilmez; görüntüleme hesabı forma elle
  girilir.

> Gerçek üretimde bu demo kimlik doğrulaması Auth.js + PostgreSQL + argon2id ile
> değiştirilecektir.

### İş kuralları

- Rezervasyon yetkisi yalnızca yöneticide; diğer hesaplar görüntüleme modunda.
- Cumartesi/Pazar takvimlerde gösterilmez, hafta sonu rezervasyonu engellenir.
- Geçmiş tarihli kayıtlar gizlenir; geçmiş tarihe yeni kayıt açılamaz.
- Yalnızca **son 30 gün** tutulur (`RETENTION_DAYS`), eski kayıtlar listelenmez.
- Salonlar her yerde **ada göre doğal sıralanır**: Türkçe alfabetik düzen + rakam
  farkındalığı (örn. `T1, T2, T3, T9, T10, T11`; `T10` yanlışlıkla `T2`’den önce
  gelmez).
- Rezervasyon oluşturulunca sahibine **otomatik e-posta** gider (SMTP).

## Dokümanlar

| Doküman | İçerik |
| --- | --- |
| [`docs/kurulum.md`](docs/kurulum.md) | Lokal + sunucu kurulumu, NSSM/PM2, PostgreSQL |
| [`docs/kurulum-windows-10-11.md`](docs/kurulum-windows-10-11.md) | Windows 10/11 adım adım kurulum |
| [`docs/windows-server-2008-kurulum.md`](docs/windows-server-2008-kurulum.md) | WS2008 uyumluluk uyarısı ve geçiş |
| [`docs/mail-ayarlari.md`](docs/mail-ayarlari.md) | SMTP ayarları, Gmail/Exchange örnekleri |
| [`docs/veri-aktarim.md`](docs/veri-aktarim.md) | Canlı MySQL verisini alma, 30 gün filtresi |
| [`docs/performans.md`](docs/performans.md) | Düşük RAM/CPU, ölçüm ve izleme |
| [`docs/degisiklikler.md`](docs/degisiklikler.md) | Yapılan değişikliklerin günlüğü |
| [`docs/analiz.md`](docs/analiz.md) | Eski uygulama analizi |
| [`docs/yol-haritasi.md`](docs/yol-haritasi.md) | Faz planı |
| [`docs/veri-modeli.sql`](docs/veri-modeli.sql) | PostgreSQL hedef şeması |

Ekran görüntüleri: `docs/screen-*.png`

## Teknoloji

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- date-fns (Türkçe yerelleştirme)
- lucide-react ikonlar
- nodemailer (SMTP)
- Planlanan: PostgreSQL 16 + Prisma/Drizzle, Auth.js, argon2id

Dış CDN, harici font veya telemetri yoktur; tamamen kapalı ağda çalışabilir.

## Klasör yapısı

```
src/
  app/            sayfalar (route grupları) + API uçları
  components/     ekran ve diyalog bileşenleri
  lib/            tipler, mock veri, tarih/saat, mail yardımcıları
docs/             analiz, kurulum, mail, veri aktarımı, ekran görüntüleri
scripts/          ekran görüntüsü / etkileşim testi (Playwright)
data/             çalışma zamanında oluşur (mail-settings.json)
```

## Test

Sunucu çalışırken:

```powershell
npm run verify   # işlevsel testler
npm run shot     # ekran görüntüleri
npm run mail-test # geçici SMTP sunucusuyla uçtan uca mail testi
```

## Prototip sınırları

- Veriler `src/lib/mock-data.ts` içinde; sayfa yenilenince sıfırlanır.
- Giriş doğrulaması demo amaçlıdır (tek şifre), gerçek kullanıcı tablosuna bağlı değildir.
- Oturum çerezi imzasızdır; üretimde Auth.js ile değiştirilecektir.
- Rezervasyon çakışma kontrolü istemci tarafında çalışır.
- SMTP şifresi `data/mail-settings.json` içinde düz metindir; dosya izinleri
  kısıtlanmalıdır.
- Gerçek oda fotoğrafları ve canlı veri, eski sunucudan alınacak dökümle eklenecek.
