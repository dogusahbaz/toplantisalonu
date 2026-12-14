<#
.SYNOPSIS
PowerShell migration script for Windows Server 2008 + XAMPP MySQL -> PostgreSQL
TARGET: BATIÇİM Toplantı Yönetimi veri aktarımı
#>

# ------------------------------------------------------------
# 0. CONFIGURATION (BT ile alınacak/set edilecek)
# ------------------------------------------------------------

# XAMPP MySQL bağlantı bilgileri (config dosyasından alınacak)
$mysqlHost      = "127.0.0.1"        # XAMPP localhost
$mysqlPort      = 3306                # XAMPP default MySQL port
$mysqlUser      = "root"              # XAMPP default user
$mysqlPassword  = ""                  # XAMPP default password boş
$mysqlDatabase  = "booked"            # Eski uygulama veritabanı adı

# Klasör yolları (Windows Server 2008)
$exportDir      = "D:\aktarim"        # Dışa aktarılacak CSV'ler buraya yazılacak
$oldAppDir      = "D:\toplanti2"      # Eski PHP uygulaması klasörü (salt-okuma)
$newProjDir     = "D:\toplanti-yeni" # Yeni Next.js projesi klasörü

# ------------------------------------------------------------
# 1. BAĞLANTI ve KONTROL
# ------------------------------------------------------------

Write-Host "=== BATIÇİM Veri Migrasyonu === " -ForegroundColor Cyan
Write-Host "Tarih: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor White

# MySQL erişilebilirlik kontrolü
try {
    $testConn = & "C:\xampp\mysql\bin\mysql.exe" -h $mysqlHost -P $mysqlPort -u $mysqlUser -p$mysqlPassword -e "SELECT 1;" $mysqlDatabase 2>&1
    Write-Host "✓ MySQL bağlantısı başarılı" -ForegroundColor Green
} catch {
    Write-Error "✗ MySQL bağlantısı başarısız: $_"
    Write-Host "    XAMPP MySQL çalıştırılıyor mu? Port 3306 açık mı?" -ForegroundColor Red
    exit 1
}

# Export klasörünü oluştur
if (-not (Test-Path $exportDir)) {
    New-Item -ItemType Directory -Path $exportDir -Force | Out-Null
    Write-Host "✓ Export klasörü oluşturuldu: $exportDir" -ForegroundColor Green
}

# Eski uygulama klasörü kontrolü
if (-not (Test-Path $oldAppDir)) {
    Write-Warning "⚠ Eski uygulama klasörü bulunamadı: $oldAppDir"
    Write-Host "    (Bu seçenekli; salt-okuma erişimi varsayılır)" -ForegroundColor Yellow
}

# ------------------------------------------------------------
# 2. KAYIT SAYISININ ÖlçÜMÜ (çapraz doğrulama)
# ------------------------------------------------------------

Write-Host "`n--- Adım 2: Kayıt sayısı ölçülüyor ---" -ForegroundColor Cyan

$totalReservations = & "C:\xampp\mysql\bin\mysql.exe" -h $mysqlHost -P $mysqlPort -u $mysqlUser -p$mysqlPassword $mysqlDatabase -N -B -e "SELECT COUNT(*) AS total FROM reservations;" 2>&1
$last30Days = & "C:\xampp\mysql\bin\mysql.exe" -h $mysqlHost -P $mysqlPort -u $mysqlUser -p$mysqlPassword $mysqlDatabase -N -B -e "
    SELECT COUNT(*) AS son30gun
    FROM reservation_instances ri
    JOIN reservations r ON r.reservation_id = ri.reservation_id
    WHERE ri.start_date >= DATE_SUB(NOW(), INTERVAL 30 DAY);
" 2>&1

Write-Host "Toplam reservation sayısı: $totalReservations" -ForegroundColor White
Write-Host "Son 30 gün içindeki reservation sayısı: $last30Days" -ForegroundColor White

# ------------------------------------------------------------
# 3. CSV DIŞA AKTARIMI
# ------------------------------------------------------------

Write-Host "`n--- Adım 3: CSV dosyaları dışa aktarılıyor ---" -ForegroundColor Cyan

# A) Son 30 gün rezervasyonları CSV'ye dışa aktar
Write-Host "  -> rezervasyonlar_son30.csv oluşturuyor..." -ForegroundColor Gray
$querySon30 = "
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
"

& "C:\xampp\mysql\bin\mysql.exe" -h $mysqlHost -P $mysqlPort -u $mysqlUser -p$mysqlPassword $mysqlDatabase -N -B --default-character-set=utf8mb4 -e "$querySon30" > "$exportDir\rezervasyonlar_son30.csv"

Write-Host "    ✓ $exportDir\rezervasyonlar_son30.csv kaydedildi" -ForegroundColor Green

# B) Kullanıcı listesini CSV'ye dışa aktar
Write-Host "  -> users.csv oluşturuyor..." -ForegroundColor Gray
& "C:\xampp\mysql\bin\mysql.exe" -h $mysqlHost -P $mysqlPort -u $mysqlUser -p$mysqlPassword $mysqlDatabase -N -B --default-character-set=utf8mb4 -e "
    SELECT user_id, username, email, fname, lname, phone, organization, position, is_active
    FROM users;
" > "$exportDir\users.csv"
Write-Host "    ✓ $exportDir\users.csv kaydedildi" -ForegroundColor Green

# C) Salon listesi CSV'ye dışa aktar
Write-Host "  -> resources.csv oluşturuyor..." -ForegroundColor Gray
& "C:\xampp\mysql\bin\mysql.exe" -h $mysqlHost -P $mysqlPort -u $mysqlUser -p$mysqlPassword $mysqlDatabase -N -B --default-character-set=utf8mb4 -e "
    SELECT resource_id, name, location, capacity, schedule_id, is_active, description
    FROM resources;
" > "$exportDir\resources.csv"
Write-Host "    ✓ $exportDir\resources.csv kaydedildi" -ForegroundColor Green

# D) Zamanlama listesi CSV'ye dışa aktar
Write-Host "  -> schedules.csv oluşturuyor..." -ForegroundColor Gray
& "C:\xampp\mysql\bin\mysql.exe" -h $mysqlHost -P $mysqlPort -u $mysqlUser -p$mysqlPassword $mysqlDatabase -N -B --default-character-set=utf8mb4 -e "
    SELECT schedule_id, name, weekdaystart, daysvisible, timezone
    FROM schedules;
" > "$exportDir\schedules.csv"
Write-Host "    ✓ $exportDir\schedules.csv kaydedildi" -ForegroundColor Green

# ------------------------------------------------------------
# 4. "GELECEK AY" VERİSİ (Rapor/planlama için)
# ------------------------------------------------------------

Write-Host "`n--- Adım 4: Gelecek Ay verileri ayrıştırılıyor ---" -ForegroundColor Cyan

# Gelecek ay tanımı: bugünden başlayıp son gün 00:00'e kadar
$today = Get-Date
$tomorrow = $today.AddDays(1)
$firstOfNextMonth = Get-Date ((Get-Date).AddMonths(1)).DayToString("yyyy-MM-01")  # Yukarı düzeltilmeli
# MySQL ile daha kolay:
$queryGelecekAy = "
    SELECT
      ri.reservation_instance_id   AS legacy_instance_id,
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
    WHERE ri.start_date >= DATE_ADD(NOW(), INTERVAL 1 DAY)
      AND ri.start_date < LAST_DAY(DATE_ADD(NOW(), INTERVAL 1 DAY)) + INTERVAL 1 DAY
    ORDER BY ri.start_date;
"

& "C:\xampp\mysql\bin\mysql.exe" -h $mysqlHost -P $mysqlPort -u $mysqlUser -p$mysqlPassword $mysqlDatabase -N -B --default-character-set=utf8mb4 -e "$queryGelecekAy" > "$exportDir\rezervasyonlar_gelecek_ay.csv"

Write-Host "    ✓ $exportDir\rezervasyonlar_gelecek_ay.csv kaydedildi (sadece rapor/planlama)" -ForegroundColor Green

Write-Host "`n    Not: Gelecek ay verileri yeni sistemde kalıcı olarak tutulmaz;`n    (2. faz PostgreSQL ile yönetilir.)" -ForegroundColor White

# ------------------------------------------------------------
# 5. ÇAPRAÇ DOĞRULAMA (Cross-Verification)
# ------------------------------------------------------------

Write-Host "`n--- Adım 5: Çapraz doğrulama ---" -ForegroundColor Cyan

$csvRowCount = (Get-Content "$exportDir\rezervasyonlar_son30.csv" | Measure-Object).Lines
Write-Host "  CSV satır sayısı (son 30 gün): $csvRowCount" -ForegroundColor White

$mysqlTotal = & "C:\xampp\mysql\bin\mysql.exe" -h $mysqlHost -P $mysqlPort -u $mysqlUser -p$mysqlPassword $mysqlDatabase -N -B -e "SELECT COUNT(*) FROM reservations;" 2>&1
Write-Host "  MySQL toplam reservation sayısı: $mysqlTotal" -ForegroundColor White

if ($csvRowCount -eq $mysqlTotal) {
    Write-Host "  ✓ CSV sayısı MySQL ile uyuşuyor" -ForegroundColor Green
} else {
    Write-Warning "  ! UYARI: CSV satırı MySQL toplamından farklı"
    Write-Warning "    CSV: $csvRowCount  |  MySQL: $mysqlTotal"
}

# ------------------------------------------------------------
# 6. ÖZET ve SONRAKİ ADİMLER
# ------------------------------------------------------------

Write-Host "`n=== MIGRASYON TAMAMLANDI === " -ForegroundColor Cyan
Write-Host ""
Write-Host "Oluşturulan CSV dosyaları:" -ForegroundColor White
Get-ChildItem "$exportDir\*.csv" | ForEach-Object { Write-Host "  - $(Split-Path $_.Path -Leaf)" }
Write-Host ""
Write-Host "Sonraki adımlar:" -ForegroundColor White
Write-Host "  1. CSV'leri gözden geçirin (ilk/son 10 kaydı kontrol edin)." -ForegroundColor Gray
Write-Host "  2. docs/veri-modeli.sql şemasını PostgreSQL'e uygulayın." -ForegroundColor Gray
Write-Host "  3. CSV'yi PostgreSQL'e import etmek için ayrı betik yazın." -ForegroundColor Gray
Write-Host "     (Kullanıcı/salon UUID'lerini yeni sistem-ID'lerine eşleyin.)" -ForegroundColor Gray
Write-Host "  4. Çapraz doğrulama sorgularını (docs/veri-aktarim.md §8) çalıştırın." -ForegroundColor Gray
Write-Host "  5. Eski sistemde salt-okuma erişimini koruyun; tam yedek alın." -Foreground Gray
Write-Host "  6. Görev Zamanlayıcı ile 30 günlük temizlik başlatın (docs/temizlik.sql)." -ForegroundColor Gray
Write-Host ""
Write-Host "Windows Server 2008 özel not:" -ForegroundColor Yellow
Write-Host "  - XAMPP MySQL servisi 'net start mysql' ile başlatılabilir." -ForegroundColor Gray
Write-Host "  - Firewall ayarlarında port 3306 yerel ağa açık olmalı." -ForegroundColor Gray
Write-Host "  - Saat dilimi: Turkey Standard Time (UTC+3) olmalı." -ForegroundColor Gray
