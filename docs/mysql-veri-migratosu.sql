-- ============================================================
-- BATIÇİM Toplantı Yönetimi — MySQL'den PostgreSQL'e veri migrasyonu
-- Sadece "son 30 gün + próximo ay" verileri alınır
-- Eski uygulama (D:\toplanti2) değiştirilmez, salt-okuma erişimdir.
-- ============================================================

-- 1. Bağlantı ayarları (BT ile alınacak)
-- SET SESSION sql_mode = 'NO_ENGINE_SUBSTITUTION,STRICT_TRANS_TABLES';

-- 2. Veritabanı ve kullanıcı bilgileri (config dosyasından alınacak)
-- EXAMPLE: & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u booked_user -p booked

-- ------------------------------------------------------------
-- 3. KAYIT SAYISININ ÖlçÜMÜ (çapraz doğrulama için)
-- ------------------------------------------------------------
SELECT 
  'total_reservations' AS metric, 
  COUNT(*) AS value 
FROM reservations;

SELECT 
  'reservations_last_30_days' AS metric, 
  COUNT(*) AS value 
FROM reservation_instances ri
JOIN reservations r ON r.reservation_id = ri.reservation_id
WHERE ri.start_date >= DATE_SUB(NOW(), INTERVAL 30 DAY);

-- ------------------------------------------------------------
-- 4. SON 30 GÜNÜN CSV İÇİN DISA AKTARIMI (Section 4 of veri-aktarim.md)
-- ------------------------------------------------------------
-- Bu sorgu, rezervasyon + salon + kullanıcı bilgisini tek satırda verir.
-- MySQL komut satırıyla çalıştırılacak:

-- powershell örneği:
-- $mysql = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
-- & $mysql -u booked_user -p --batch --raw --default-character-set=utf8mb4 booked `
--   -e "
--   SELECT
--     ri.reservation_instance_id   AS legacy_instance_id,
--     r.reservation_id             AS legacy_reservation_id,
--     r.reference_number           AS reference_no,
--     r.title                      AS subject,
--     r.description                AS description,
--     u.email                      AS owner_email,
--     CONCAT(u.fname, ' ', u.lname) AS owner_name,
--     res.name                     AS resource_name,
--     sch.name                     AS schedule_name,
--     DATE(ri.start_date)          AS date,
--     TIME(ri.start_date)          AS start_time,
--     TIME(ri.end_date)            AS end_time,
--     ri.end_date                  AS ends_at,
--     CASE
--       WHEN r.status_id = 1 THEN 'approved'
--       WHEN r.status_id = 2 THEN 'pending'
--       ELSE 'cancelled'
--     END                          AS status
--   FROM reservation_instances ri
--   JOIN reservations r  ON r.reservation_id = ri.reservation_id
--   JOIN resources res   ON res.resource_id = r.resource_id
--   JOIN users u         ON u.user_id = r.user_id
--   JOIN schedules sch   ON sch.schedule_id = res.schedule_id
--   WHERE ri.start_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
--     AND ri.start_date <  DATE_ADD(NOW(), INTERVAL 1 DAY)
--   ORDER BY ri.start_date;
-- " > D:\aktarim\rezervasyonlar_son30.csv

-- ------------------------------------------------------------
-- 5. KULLANICI, SALON ve ZAMANLAMA listelerinin CSV dışa aktarımı
-- ------------------------------------------------------------
-- Kullanıcılar
-- SELECT user_id, username, email, fname, lname, phone, organization, position, is_active
-- FROM users;
-- Satırı: D:\aktarim\users.csv

-- Salonlar
-- SELECT resource_id, name, location, capacity, schedule_id, is_active, description
-- FROM resources;
-- Satırı: D:\aktarim\resources.csv

-- Zamanlamalar
-- SELECT schedule_id, name, weekdaystart, daysvisible, timezone
-- FROM schedules;
-- Satırı: D:\aktarim\schedules.csv

-- ------------------------------------------------------------
-- 6. YENİ POSTGRESQL ŞEMASINA UYGULAMA EŞLEMESİ (Section 6 of veri-aktarim.md)
-- ------------------------------------------------------------
-- MySQL (eski)              → PostgreSQL (yeni) eşlemesi:
-- ------------------------------------------------------------
-- users.user_id           → users.legacy_id (geçici, UUID yerine)
-- users.fname + lname     → users.first_name, users.last_name
-- users.email             → users.email
-- resources.name          → resources.name
-- resources.capacity      → resources.capacity
-- reservation_instances.start_date → reservations.starts_at
-- reservation_instances.end_date   → reservations.ends_at
-- reservations.title      → reservations.subject
-- reservations.description → reservations.notes

-- ÖRNEK: INSERT INTO reservations (id, subject, starts_at, ends_at, resource_id, user_id, status, notes)
-- SELECT
--   gen_random_uuid() AS id,
--   r.title AS subject,
--   ri.start_date AS starts_at,
--   ri.end_date AS ends_at,
--   res.resource_id AS resource_id,
--   r.user_id AS user_id,
--   CASE r.status_id WHEN 1 THEN 'approved' WHEN 2 THEN 'pending' ELSE 'cancelled' END AS status,
--   r.description AS notes
-- FROM reservations r
-- JOIN reservation_instances ri ON ri.reservation_id = r.reservation_id
-- JOIN resources res ON res.resource_id = r.resource_id
-- WHERE ri.start_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
--   AND ri.start_date < DATE_ADD(NOW(), INTERVAL 1 DAY);

-- ------------------------------------------------------------
-- 7. "SON AY + ÖNÜZ AY" veri filtresi için WHERE koşulları
-- ------------------------------------------------------------
-- "Son 30 gün" (yeni sistemde tutulacak):
--   ri.start_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
--   AND ri.start_date < DATE_ADD(NOW(), INTERVAL 1 DAY)

-- "Önümüzdeki ay" (planlama/gelecek rezervasyonlar için):
--   ri.start_date >= DATE_ADD(NOW(), INTERVAL 1 DAY)
--   AND ri.start_date < LAST_DAY(DATE_ADD(NOW(), INTERVAL 1 DAY)) + INTERVAL 1 DAY
--   -- Yani bugenden başlayıp son gün 00:00'e kadar olan ay

-- Veya daha basit olan:
--   MONTH(ri.start_date) = MONTH(DATE_ADD(NOW(), INTERVAL 1 DAY))
--   AND YEAR(ri.start_date) = YEAR(DATE_ADD(NOW(), INTERVAL 1 DAY))
--   -- UYARI: bu, bugün dahil tüm "gelecek ay" kayıtlarını alır;
--   -- eğer sadece boş saatleri görmek isterseniz start_date >= tomorrow kullanılabilir.

-- ------------------------------------------------------------
-- 8. ÇAPRAÇ DOĞRULAMA SORGULARI (Section 6.1 of veri-aktarim.md)
-- ------------------------------------------------------------
-- Yeni sistemde (PostgreSQL) son 30 gün:
-- SELECT COUNT(*) FROM reservations WHERE starts_at >= now() - interval '30 days';

-- Salon bazında karşılaştırma:
-- SELECT r.name, COUNT(*)
-- FROM reservations res JOIN resources r ON r.id = res.resource_id
-- WHERE res.starts_at >= now() - interval '30 days'
-- GROUP BY r.name ORDER BY r.name;

-- CSV satır sayısı = yeni tablo satır sayısı olmalı.
-- İlk/son 10 kaydı gözle karşılaştırın (konu, salon, tarih, saat, sahip).
-- Süre toplamları tutmalı: SUM(ends_at - starts_at).
-- Hatalı/eksik e-posta adreslerini raporlayın, uydurmayın.

-- ------------------------------------------------------------
-- 9. ÖNEMLİ: Sadece "son 30 gün" verileri taşıyın
-- ------------------------------------------------------------
-- **30 günden eski kayıtlar NEW systeme taşınmaz.**
-- Eski uygulamayı (D:\toplanti2) silmeyin, değiştirmeyin.
-- Geçiş tamamlandıktan sonra eski sunucuya salt-okuma erişimi verin.
-- Tam yedek (mysqldump) alın ve arşivleyin; yeni sistemde eski kayıt tutulmaz.

-- ------------------------------------------------------------
-- 10. Görev Zamanlayıcı ile 30 günlük temizlik (PostgreSQL)
-- ------------------------------------------------------------
-- docs/temizlik.sql içeriği (PostgreSQL ile):
-- DELETE FROM reservations WHERE ends_at < now() - interval '30 days';
-- DELETE FROM audit_log    WHERE created_at < now() - interval '90 days';
-- VACUUM (ANALYZE) reservations;
-- VACUUM (ANALYZE) audit_log;
-- VACUUM (ANALYZE) sessions;

-- Saat dilimi kontrolü:
-- Sunucunun saat dilimi Turkey Standard Time (UTC+3) olmalıdır.
-- SELECT NOW(); -- 13:xx veya 14:xx formatında Istanbul saati görünmeli.

-- ============================================================
-- UYGULAMA SıRASI:
-- 1. BT'den MySQL erişimi alın (RDP, kullanıcı/şifre).
-- 2. Yukarıdaki SQL'leri MySQL istemcisi ile çalıştırın.
-- 3. CSV'leri D:\aktarim\ klasörüne kaydedin.
-- 4. CSV'leri PostgreSQL'e import etmek için ayrı bir betik (Node.js/TS veya Python) yazın.
--    Bu betik CSV'yi okur, kullanıcı/salon UUID'lerini eşler ve reservations tablosuna yazar.
-- 5. docs/veri-modeli.sql şemasını PostgreSQL'e uygulayın.
-- 6. Çapraz doğrulama sorgularını (bölüm 8) çalıştırın.
-- 7. Eski sistemde salt-okuma erişimi koruyun; tamamlandıktan sonra yedek alın.
-- ============================================================