# Eski Sistem Analizi — D:\toplanti2

Tarih: 12.12.2026 · İnceleme: kaynak kod + canlı ekran görüntüleri
Canlı adres: `http://192.168.2.70/toplanti/web/`

## 1. Özet

| Alan | Bulgu |
| --- | --- |
| Ürün | **Booked Scheduler 2.7.7** (eski adı phpScheduleIt) |
| Sürüm tarihi | 2019 (son 2.x sürümü) |
| Dil / çatı | PHP 7.x uyumlu, Smarty şablonları, jQuery 3.3, Bootstrap 3 |
| Veritabanı | MySQL/MariaDB, şema adı `phpscheduleit2` |
| Kod boyutu | 1.603 PHP dosyası, ~9,6 MB |
| Şema | 50 tablo (`database_schema/create-schema.sql`) |
| Diller | 59 dil dosyası; Türkçe `lang/tr_tr.php` (ISO-8859-9) |
| Özelleştirme | BATIÇİM logosu, Türkçe çeviri, 3 zamanlama, 14 salon |
| Lisans | **GPLv3** (Booked Scheduler) |

Kod büyük ölçüde **stok 2.7.7**; iş mantığı özel yazılmamış. Kuruma özel olan
kısımlar marka/logo, Türkçe çeviri ve veri. Bu, yeniden yazımı kolaylaştırır:
tüm Booked özelliklerini değil, gerçekten kullanılan toplantı odası akışını
hedeflemek yeterli.

## 2. Ekran görüntülerinden çıkan kullanım

- **Haftalık takvim** (`/web/schedule.php`): günler alt alta, salonlar satır,
  08:00–18:00 arası 30 dk dilimler. 00:00–08:00 ve 18:00–24:00 “kapalı”
  (taranmış) alanlar. Renk açıklamaları: rezerv edilebilir, rezerv edilemez,
  rezerv edildi, benim rezervasyonlarım, askıda, geçmiş, kısıtlı.
- **Aylık takvim** (`/web/calendar.php`): gün hücrelerinde saat + salon + kişi.
- **Yönetim**:
  - `manage_schedules.php`: BATIÇİM (varsayılan), BORNOVA BETON, BATISÖKE;
    hafta Pazartesi başlıyor, 7/7 ve 5/5 gün görünüm, Europe/Istanbul.
  - `manage_resources.php`: salon adı, lokasyon, kapasite, görsel, aktif/pasif,
    onay gereksinimi, min/maks süre, çok günlük rezervasyon.
  - `manage_users.php`: kullanıcı, e-posta, organizasyon, saat dilimi, durum,
    haklar, rezervasyon arama, şifre sıfırlama.
  - `manage_groups.php`: Application Administrators / Group Administrators.
- **Hesap**: profil, şifre değiştirme, bildirim tercihleri (e-posta / uygulama içi).

## 3. Teknik bulgular

### 3.1 Çalışma ortamı

- Uygulama IIS/Apache altında `192.168.2.70/toplanti/web` yolunda.
- MySQL 3306 portu ağdan erişilebilir, ancak `schedule_user` hesabı bu makineden
  **reddediliyor** (`Access denied ... @172.16.210.6`) → kullanıcı yalnızca
  sunucu/localhost için yetkili. Veri dökümü sunucuda alınmalı.
- `config.php` içinde veritabanı şifresi düz metin ve varsayılan (`password`).
- `script.url` yanlış: `http://localhost/Web` (canlı URL değil).

### 3.2 Kimlik doğrulama

- Parola özeti: `sha1(parola + salt)`, 8 karakterlik rastgele salt.
- Eski kayıtlar için `md5(parola)` desteği var; ilk başarılı girişte SHA1’e taşınıyor.
- Self-registration **açık** (`allow.self.registration = true`).
- E-posta gönderimi açık görünüyor ancak SMTP sunucusu boş.
- Oturum zaman aşımı 30 dakika.

**Yeni sürümde:** argon2id + sunucu tarafı oturum; ilk girişte eski SHA1 doğrulanıp
şifre sessizce yeniden özetlenecek (kullanıcıya hissettirmeden).

### 3.3 Veri modeli (özet)

Ana tablolar: `users`, `groups`, `user_groups`, `schedules`, `layouts`,
`time_blocks`, `resources`, `reservation_series`, `reservation_instances`,
`reservation_resources`, `reservation_users`, `blackout_series`,
`blackout_instances`, `announcements`, `custom_attributes`,
`custom_attribute_values`, `quotas`, `accessories`, `reservation_files`,
`resource_images`, `saved_reports`, `user_session`.

- Rezervasyon iki katmanlı: **series** (tekrarlayan üst kayıt) + **instances**
  (gerçekleşen her tarih). Kaynaklar series’e bağlı.
- Zaman dilimleri `time_blocks` + `layouts` üzerinden; availability kodu ile
  “rezerve edilebilir / kapalı” ayrımı yapılıyor.
- Türkçe karakterler veritabanında utf8; dil dosyası ayrıca ISO-8859-9.

### 3.4 Güvenlik / bakım riskleri

1. Zayıf/varsayılan DB parolası ve düz metin config.
2. SHA1 parola özeti (2019 standardı; bugün yetersiz).
3. Açık self-registration + captcha bağımlılığı (GD).
4. HTTP üzerinden erişim; oturum çerezi `Secure` değil.
5. PHP 7.x ve 2019 tarihli bağımlılıklar (jQuery, Bootstrap 3, Smarty) — yama yok.
6. Eski dosya yükleme/ek dosya alanları ve `uploads/` dizinleri.
7. Yedekleme ve denetim kaydı görünür değil.

## 4. Kapsam önerisi

### MVP (ilk çalışan sürüm)

- Yerel kullanıcı girişi, yönetici/kullanıcı rolleri
- Haftalık ızgara + aylık görünüm
- Rezervasyon oluştur / düzenle / iptal, çakışma engeli
- Rezervasyonlarım
- Salon, kullanıcı, zamanlama yönetimi
- Türkçe arayüz, yerel saat dilimi
- PostgreSQL şeması + eski verinin aktarımı

### P1

- Onay akışı (salon bazlı), “askıda” durumu
- Tatil/blackout günleri
- Tekrarlayan rezervasyonlar
- Raporlar (salon kullanımı, kullanıcı yoğunluğu, CSV)
- E-posta bildirimleri (SMTP), hatırlatma
- iCal aboneliği / dışa aktarma

### P2

- Grup ve salon bazlı izinler
- Özel alanlar (custom attributes)
- Ekipman (accessories), kota, kredi/payment
- Active Directory / LDAP (SSO)
- Monitör ekranı, QR ile salon panosu
- Denetim kaydı ve yedekleme otomasyonu

### Kapsam dışı bırakılabilir

- Çoklu dil (yalnızca Türkçe yeterli)
- PayPal/Stripe ödeme, kredi sistemi
- Quartzy/ICS içe aktarma
- Mobil uygulama (responsive web yeterli)

## 5. Veri erişimi için gerekenler

1. **MySQL dökümü** (sunucuda çalıştırılacak):

   ```bash
   mysqldump -u schedule_user -p --single-transaction --default-character-set=utf8mb4 \
     phpscheduleit2 > booked_2026.sql
   ```

   Alternatif: `schedule_user` hesabına bu makinenin IP’sinden SELECT yetkisi verin.

2. **Görseller**: sunucudaki `Web/uploads/images`, `uploads/reservation`,
   `Web/uploads/tos` klasörlerinin kopyası (salon fotoğrafları ve ekler).

3. **Mail/AD bilgisi** (P1 için): SMTP sunucusu, gönderen adresi; AD entegrasyonu
   isteniyorsa LDAP yolu ve servis hesabı.

## 6. Lisans notu

Booked Scheduler GPLv3’tür. Kodu kopyalayıp dağıtmadığımız sürece (yalnızca iç
kullanım) yükümlülük doğmaz. Yeni uygulama sıfırdan yazıldığı için GPL kodu
taşımıyor; yine de eski kurulumun lisans dosyası korunmalı ve dışarıya dağıtım
planlanırsa hukuk/bt ile teyit edilmelidir.
