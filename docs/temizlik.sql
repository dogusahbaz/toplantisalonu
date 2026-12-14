-- BATIÇİM Toplantı Yönetimi — günlük bakım / saklama temizliği
-- Kullanım:
--   psql -U toplanti_app -d toplanti -f temizlik.sql
-- Windows Görev Zamanlayıcı ile günde bir kez çalıştırın.

-- 30 günden eski rezervasyonları sil (süre bitişine göre)
DELETE FROM reservations
WHERE ends_at < now() - interval '30 days';

-- 90 günden eski denetim kayıtlarını sil
DELETE FROM audit_log
WHERE created_at < now() - interval '90 days';

-- Süresi geçmiş oturumlar
DELETE FROM sessions
WHERE expires_at < now();

-- İstatistikleri güncelle
VACUUM (ANALYZE) reservations;
VACUUM (ANALYZE) audit_log;
VACUUM (ANALYZE) sessions;
