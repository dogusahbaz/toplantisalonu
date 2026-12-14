# Canlı Veriyi Alma ve 1 Aylık Saklama

Bu doküman, **eski PHP/MySQL toplantı uygulamasındaki canlı kayıtların** nasıl
dışa aktarılacağını ve yeni sistemde **yalnızca son 1 ayın** nasıl tutulacağını
anlatır. Eski uygulama **değiştirilmez**; yalnızca salt-okuma erişimi kullanılır.

> Eski uygulama: `D:\toplanti2` (yerel kopya, salt-okuma) — canlı sunucuda
> çalışan sürüm. Yeni uygulama: `D:\toplanti-yeni`.

---

## 1. Neye ihtiyacımız var?

| Veri | Kaynak | Öncelik |
| --- | --- | --- |
| Kullanıcılar (ad, e-posta, kullanıcı adı, rol) | MySQL `users` | Yüksek |
| Salonlar (ad, kapasite, lokasyon, aktiflik) | MySQL `resources` | Yüksek |
| Zamanlamalar (çalışma saatleri, görünür gün) | MySQL `schedules` | Yüksek |
| Son 30 günün rezervasyonları | MySQL `reservations` + `reservation_instances` | Yüksek |
| Salon/rezervasyon görselleri | `Web/uploads/images`, `Web/uploads/reservation`, `Web/uploads/tos` | Orta |
| **30 günden eski rezervasyonlar** | — | **Alınmaz** |

Eski sistemde 50 tablo vardır; hepsini taşımaya gerek yoktur. Yalnızca yukarıdaki
çekirdek tablolar ve son 1 ay yeterlidir.

---

## 2. Sunucuya erişim

1. BT'den **RDP** (Uzak Masaüstü) erişimi ve yerel yönetici hesabı isteyin.
2. Sunucuda eski uygulamanın klasörünü bulun (genellikle `D:\inetpub\wwwroot\...`
   veya `C:\xampp\htdocs\...`).
3. MySQL servisinin çalıştığını doğrulayın:

```powershell
Get-Service *mysql*
Get-NetTCPConnection -LocalPort 3306 -State Listen
```

4. Veritabanı adını ve kullanıcı bilgilerini uygulamanın yapılandırma dosyasından
   okuyun (uygulamayı **değiştirmeyin**):

```powershell
Select-String -Path "D:\inetpub\wwwroot\*\config*.php" -Pattern "dbname|database|db_user|dbpass|password" -SimpleMatch
```

Tipik Booked Scheduler yapılandırması:

```php
$conf['settings']['database']['type'] = 'mysql';
$conf['settings']['database']['hostspec'] = '127.0.0.1';
$conf['settings']['database']['name'] = 'booked';
$conf['settings']['database']['user'] = 'booked_user';
$conf['settings']['database']['password'] = '...';
```

> Bu bilgileri e-posta/sohbet kanalına yazmayın. Parola yöneticisi veya şifreli
> bir nota kaydedin.

---

## 3. Veritabanı yapısını doğrulama

MySQL istemcisi ile bağlanın (sunucuda MySQL kuruluysa):

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u booked_user -p booked
```

```sql
SHOW TABLES;
SHOW CREATE TABLE reservations;
SHOW CREATE TABLE reservation_instances;
SHOW CREATE TABLE resources;
SHOW CREATE TABLE users;
SHOW CREATE TABLE schedules;
```

Tablo adları farklıysa (`booked_` öneki vb.) sorgularda buna göre düzeltin.

### 3.1. Kayıt sayısını ölçme

```sql
SELECT COUNT(*) AS toplam FROM reservations;
SELECT COUNT(*) AS son30gun
FROM reservation_instances
WHERE start_date >= DATE_SUB(NOW(), INTERVAL 30 DAY);
```

Bu sayı, aktarım sonrası **çapraz doğrulama** için not edilmelidir.

---

## 4. Son 30 günü CSV olarak dışa aktarma

Aşağıdaki sorgu, rezervasyon + salon + kullanıcı bilgisini tek satırda verir.
Kolon adları eski şemaya göre gerekirse düzeltin.

```sql
SELECT
  ri.reservation_instance_id   AS legacy_instance_id,
  r.reservation_id             AS legacy_reservation_id,
  r.reference_number           AS reference_no,
  r.title                      AS subject,
  r.description                AS description,
  u.email                      AS owner_email,
  CONCAT(u.fname, ' ', u.lname) AS owner_name,
  res.name                     AS resource_name,
  sch.name                     AS schedule_name,
  DATE(ri.start_date)          AS date,
  TIME(ri.start_date)          AS start_time,
  TIME(ri.end_date)            AS end_time,
  ri.end_date                  AS ends_at,
  CASE
    WHEN r.status_id = 1 THEN 'approved'
    WHEN r.status_id = 2 THEN 'pending'
    ELSE 'cancelled'
  END                          AS status
FROM reservation_instances ri
JOIN reservations r  ON r.reservation_id = ri.reservation_id
JOIN resources res   ON res.resource_id = r.resource_id
JOIN users u         ON u.user_id = r.user_id
JOIN schedules sch   ON sch.schedule_id = res.schedule_id
WHERE ri.start_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
  AND ri.start_date <  DATE_ADD(NOW(), INTERVAL 1 DAY)
ORDER BY ri.start_date;
```

### 4.1. Komut satırından CSV

```powershell
$mysql = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
& $mysql -u booked_user -p --batch --raw --default-character-set=utf8mb4 booked `
  -e "SELECT ... FROM reservation_instances ri ... WHERE ri.start_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)" `
  > D:\aktarim\rezervasyonlar_son30.csv
```

> Sorguyu tek satıra sığdırın veya `-e` yerine bir `.sql` dosyası kullanın:
> `& $mysql ... booked < D:\aktarim\sorgu.sql > D:\aktarim\rezervasyonlar_son30.csv`

### 4.2. MySQL Workbench ile

1. Workbench → bağlantı → **Query** sekmesi.
2. Sorguyu çalıştırın.
3. Sonuç ızgarasında sağ üst → **Export/Import** → **Export Resultset**.
4. Format: **CSV**, UTF-8, başlık satırı dahil.
5. Dosyayı `D:\aktarim\` altına kaydedin.

### 4.3. Kullanıcı ve salon listeleri

```sql
-- Kullanıcılar
SELECT user_id, username, email, fname, lname, phone, organization, position, is_active
FROM users;

-- Salonlar
SELECT resource_id, name, location, capacity, schedule_id, is_active, description
FROM resources;

-- Zamanlamalar
SELECT schedule_id, name, weekdaystart, daysvisible, timezone
FROM schedules;
```

Bunları ayrı CSV dosyaları olarak dışa aktarın.

---

## 5. Dosya ve görseller

Eski uygulamanın yükleme klasörlerini **salt okunur** kopyalayın:

```powershell
robocopy "D:\inetpub\wwwroot\Web\uploads\images"      "D:\aktarim\uploads\images"      /E /R:1 /W:1
robocopy "D:\inetpub\wwwroot\Web\uploads\reservation" "D:\aktarim\uploads\reservation" /E /R:1 /W:1
robocopy "D:\inetpub\wwwroot\Web\uploads\tos"         "D:\aktarim\uploads\tos"         /E /R:1 /W:1
```

- Klasör yolları sunucudaki kuruluma göre değişebilir; `Get-ChildItem -Recurse -Directory -Filter uploads` ile bulun.
- Toplam boyut büyükse yalnızca son 30 gündeki rezervasyonlara bağlı dosyaları
  alın. Eşleme için `reservation_attachments` benzeri tabloyu kontrol edin.
- Kopyalama sonrası dosya sayısını karşılaştırın (çapraz doğrulama).

---

## 6. Yeni veritabanına aktarım (2. faz)

Yeni şema: [`veri-modeli.sql`](veri-modeli.sql). Örnek eşleme:

| Eski (MySQL) | Yeni (PostgreSQL) |
| --- | --- |
| `users.user_id` | `users.legacy_hash` alanına ek olarak geçici `legacy_id` |
| `users.fname` + `lname` | `users.first_name`, `users.last_name` |
| `users.email` | `users.email` |
| `resources.name` | `resources.name` |
| `resources.capacity` | `resources.capacity` |
| `reservation_instances.start_date` | `reservations.starts_at` |
| `reservation_instances.end_date` | `reservations.ends_at` |
| `reservations.title` | `reservations.subject` |
| `reservations.description` | `reservations.notes` |

Aktarım betiği (Node.js/TypeScript veya Python) CSV'yi okur, kullanıcı ve salon
kimliklerini yeni UUID'lere eşler, `reservations` tablosuna yazar. Betik
`docs/` altında ayrı bir dosya olarak eklenecektir.

### 6.1. Çapraz doğrulama (zorunlu)

Aktarım sonrası:

```sql
-- Yeni sistemde son 30 gün
SELECT COUNT(*) FROM reservations
WHERE starts_at >= now() - interval '30 days';

-- Salon bazında karşılaştırma
SELECT r.name, COUNT(*)
FROM reservations res JOIN resources r ON r.id = res.resource_id
WHERE res.starts_at >= now() - interval '30 days'
GROUP BY r.name ORDER BY r.name;
```

- CSV satır sayısı = yeni tablo satır sayısı olmalı.
- İlk/son 10 kaydı gözle karşılaştırın (konu, salon, tarih, saat, sahip).
- Süre toplamları tutmalı: `SUM(ends_at - starts_at)`.
- Hatalı/eksik e-posta adreslerini raporlayın, uydurmayın.

---

## 7. 1 aylık saklama (retention) ve "gelecek ay" verileri

### 7.1. Uygulama tarafı

- `src/lib/date.ts` → `RETENTION_DAYS = 30`.
- Takvimler, pano ve "Rezervasyonlarım" listeleri 30 günden eski kayıtları göstermez.
- Mock veride 30 günden eski bir örnek kayıt vardır; filtrenin çalıştığını
  doğrular.

### 7.2. "Son 30 Gün + Gelecek Ay" verileri

Uygulamaya migration yapıldıktan sonra veriler iki gruba ayrılır:

**A) Son 30 gün (geçmiş/aktif, yeni sistemde tutulur)**
- Filtre: `ri.start_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)`
- Bu veriler PostgreSQL `reservations` tablosuna yazılır.
- Uygulama içinde `RETENTION_DAYS = 30` ile listelerde filtrelenir.
- CSV: `D:\aktarim\rezervasyonlar_son30.csv`

**B) Gelecek Ay (planlama/ileri rezervasyonlar, yeni sistemde saklanmaz)**
- Filtre: `ri.start_date >= DATE_ADD(NOW(), INTERVAL 1 DAY)`
- `ri.start_date < LAST_DAY(DATE_ADD(NOW(), INTERVAL 1 DAY)) + INTERVAL 1 DAY`
- Yani bugün 2026-12-14 ise, "gelecek ay" = 2026-12-15 ile 2027-01-14 aralığındaki kayıtlardır.
- Bu veriler yalnızca geçici raporlama/planlama için dışa aktarılır; yeni sistemde kalıcı olarak tutulmaz.
- CSV: `D:\aktarim\rezervasyonlar_gelecek_ay.csv`

### 7.3. PostgreSQL temizlik görevi

Günlük çalışacak SQL:

```sql
-- Süresi geçmiş ve 30 günden eski kayıtlar
DELETE FROM reservations
WHERE ends_at < now() - interval '30 days';
```

Bunu bir `.sql` dosyasına koyup Görev Zamanlayıcı ile çalıştırın:

```powershell
$env:PGPASSWORD = "GUCLU_BIR_SIFRE"
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U toplanti_app -d toplanti `
  -f D:\toplanti-yeni\docs\temizlik.sql
```

`temizlik.sql`:

```sql
DELETE FROM reservations WHERE ends_at < now() - interval '30 days';
DELETE FROM audit_log    WHERE created_at < now() - interval '90 days';
VACUUM (ANALYZE) reservations;
VACUUM (ANALYZE) audit_log;
VACUUM (ANALYZE) sessions;
```

Görev Zamanlayıcı:

```powershell
$action = New-ScheduledTaskAction -Execute "C:\Program Files\PostgreSQL\16\bin\psql.exe`"
  -Argument "-U toplanti_app -d toplanti -f D:\toplanti-yeni\docs\temizlik.sql"
$trigger = New-ScheduledTaskTrigger -Daily -At 03:00
Register-ScheduledTask -TaskName "Toplanti Temizlik" -Action $action -Trigger $trigger -RunLevel Highest
```

> `pg_cron` eklentisi kullanılıyorsa aynı SQL zamanlanabilir. Windows'ta Görev
> Zamanlayıcı en kolay yöntemdir.

### 7.4. Eski MySQL sisteminde ne yapılmalı?

- **Eski uygulamayı silmeyin, değiştirmeyin.** Geçiş tamamlanana kadar salt-okuma
  çalışmaya devam etsin.
- Eski sistemde otomatik silme **açmayın**; yalnızca yeni sisteme son 30 günü
  aktarın.
- Geçiş sonrası eski sunucu kapatılacaksa tam yedek (`mysqldump`) alın ve
  arşivleyin; yeni sistemde eski kayıt tutulmaz.

---

## 8. Aktarım güvenliği ve temizlik

- Dışa aktarımı **salt-okuma** kullanıcı ile yapın:

```sql
CREATE USER 'export_ro'@'localhost' IDENTIFIED BY 'GUCLU_SIFRE';
GRANT SELECT, LOCK TABLES ON booked.* TO 'export_ro'@'localhost';
```

- CSV dosyalarını şifreli bir klasörde tutun; aktarım sonrası silin:

```powershell
Remove-Item D:\aktarim\*.csv -Force
```

- RDP oturumunu kapattıktan sonra geçici hesapları devre dışı bırakın.
- Kişisel veri içeren CSV'leri e-posta ile göndermeyin.

---

## 9. Sık sorunlar

| Belirti | Çözüm |
| --- | --- |
| `Access denied` | Kullanıcı/şifre veya `host` kısıtı; BT'den doğrulayın. |
| Türkçe karakter bozuk | `--default-character-set=utf8mb4` ve CSV'yi UTF-8 açın. |
| Tablo bulunamadı | `SHOW TABLES` ile gerçek adları kontrol edin (önek olabilir). |
| `secure_file_priv` hatası | `INTO OUTFILE` yerine `mysql --batch` çıktısını kullanın. |
| Satır sayısı uyuşmuyor | Tarih filtresi ve iptal durumlarını kontrol edin; saat dilimi farkı olabilir. |
| Görseller eksik | Farklı `uploads` yolu; `Get-ChildItem -Recurse -Directory -Filter uploads`. |

---

İlgili: [`kurulum.md`](kurulum.md) · [`veri-modeli.sql`](veri-modeli.sql) ·
[`performans.md`](performans.md)