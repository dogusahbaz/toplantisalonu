# BATIANADOLU Toplantı Salonu Rezervasyon Sistemi

Eski `phpScheduleIt v2.0.2` (Windows Server 2008 / PHP / MySQL) uygulamasının düşük CPU ve düşük RAM tüketecek şekilde yeniden tasarlanmış, **React + Vite + Express** tabanlı tam çalışan sürümüdür.

## Öne Çıkan Özellikler ve Kurallar

- **Yalnızca 3 Yetkili Yönetici Giriş Yapabilir:**
  - `gokhansahbaz@baticim.com.tr`
  - `nobetcimemur@baticim.com.tr`
  - `dilerkaplanseren@baticim.com.tr`
  - Başka hiçbir kullanıcı hesabı oluşturulamaz ve diğer hiçbir e-posta adresi giriş yapamaz.
  - Diğer kullanıcılar takvimi giriş yapmadan **salt-okunur** görüntüleyebilir.
- **Active Directory (LDAP) + Otomatik SMTP E-posta:**
  - `/admin/settings` ekranından Active Directory (LDAP / LDAPS) bağlantısı yapılandırılır, test edilir ve AD rehberi yerel önbelleğe eşitlenir.
  - Yönetici yeni rezervasyon oluştururken AD/LDAP rehberinden toplantı sahibini (e-postasını) seçer; kayıt anında seçilen kişinin kurumsal e-postasına otomatik SMTP bildirimi gönderilir.
- **Veri Aktarımı Ekranı (`/admin/import`):**
  - Eski `phpScheduleIt v2.0.2` `.sql` yedeği veya `.csv` çıktısı doğrudan arayüzden yüklenir.
  - **Yalnızca bugün ve sonraki günlerin rezervasyonları** içeri alınır; geçmiş günler otomatik elenir ve aktarım öncesi/sonrası **çapraz doğrulama** (oda bazlı sayı ve toplam süre) gösterilir.
- **30 Günlük Otomatik Saklama:**
  - 30 günden eski kayıtlar açılışta ve günlük periyodik temizlikle otomatik silinir.
- **Minimum CPU ve RAM Kullanımı:**
  - Harici veritabanı servisi gerektirmeyen bellek içi indeksli + atomik disk kalıcılığı (`data/toplanti-db.json`), lazy ekran yükleme, dış CDN/telemetri olmaması sayesinde üretim modunda ~50–70 MB RAM ile çalışır.
- **Oturum Açılmadan Otomatik Çalışma:**
  - Windows 11 ve Windows Server üzerinde PC/sunucu açıldığı anda (`SYSTEM` hesabı ile, Windows kullanıcısı login olmasa bile) otomatik başlar.

## Hızlı Başlangıç (Geliştirme / Lokal)

```bash
npm install
npm run dev
```

Üretim derlemesi ve LAN üzerinde çalıştırma:

```bash
npm run build
npm run start:lan
```

## Dokümantasyon

| Doküman | İçerik |
| --- | --- |
| [`docs/xampp-ve-canli-gecis.md`](docs/xampp-ve-canli-gecis.md) | **XAMPP (`192.168.2.70/toplanti/web/`) canlı test ve adım adım geçiş rehberi** |
| [`docs/calisma-mantigi.md`](docs/calisma-mantigi.md) | Mimari, yetkilendirme, LDAP/SMTP ve düşük kaynak tasarımı |
| [`docs/kurulum-windows-11.md`](docs/kurulum-windows-11.md) | Windows 11 kurulum ve oturum açmadan otomatik başlatma |
| [`docs/kurulum-windows-server.md`](docs/kurulum-windows-server.md) | Windows Server NSSM servis kurulumu ve WS2008 geçiş notu |
| [`docs/ldap-ve-mail-ayarlari.md`](docs/ldap-ve-mail-ayarlari.md) | Active Directory LDAP ve SMTP yapılandırma kılavuzu |
| [`docs/veri-aktarim.md`](docs/veri-aktarim.md) | phpScheduleIt v2.0.2 bugün+sonrası veri aktarımı ve çapraz doğrulama |
