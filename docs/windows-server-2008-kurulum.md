# Windows Server 2008 Kurulumu ve Uyumluluk Uyarısı

## 1. Özet

**Windows Server 2008 üzerinde bu uygulama çalıştırılamaz.**

Nedenleri:

- Next.js 16, **Node.js 20.9 veya üzeri** ister.
- Node.js 20+ yalnızca **Windows 10 / Windows Server 2016 ve üzeri** sürümleri
  destekler.
- Windows Server 2008 / 2008 R2, Node.js 20 tarafından desteklenmez; kurulum
  başarısız olur veya çalışma zamanı hataları verir.
- Windows Server 2008 için güvenlik güncellemeleri de sona ermiştir.

Bu nedenle aşağıdaki iki yoldan biri seçilmelidir:

| Seçenek | Açıklama | Öneri |
| --- | --- | --- |
| A | Yeni uygulamayı Windows Server 2019/2022 (veya Linux) üzerinde çalıştırın | ✅ Önerilen |
| B | WS2008'i yalnızca DNS / yönlendirme için kullanın, uygulamayı başka sunucuda barındırın | ✅ Uygulanabilir |
| C | WS2008 üzerinde çalıştırmayı denemek | ❌ Desteklenmez |

---

## 2. Seçenek A — Windows Server 2019/2022 kurulumu

### 2.1. Sunucu gereksinimleri

- 2 vCPU, 4 GB RAM, 40 GB disk (önerilen)
- Windows Server 2019 veya 2022 (Desktop Experience)
- Sabit IP: örn. `192.168.2.70`
- Saat dilimi: **(UTC+03:00) İstanbul**

### 2.2. Node.js kurulumu

1. Sunucuda https://nodejs.org adresinden **LTS 22.x Windows x64** indirin.
2. Kurulumda “Add to PATH” açık kalsın.
3. PowerShell (yönetici):

```powershell
node -v
npm -v
```

### 2.3. Uygulama kurulumu

```powershell
cd D:\
# proje klasörünü kopyalayın: D:\toplanti-yeni
cd D:\toplanti-yeni
npm ci
npm run build
New-Item -ItemType Directory -Force logs
New-Item -ItemType Directory -Force data
```

### 2.4. Servis olarak çalıştırma (NSSM)

```powershell
# NSSM'i C:\tools\nssm\nssm.exe olarak çıkarın
C:\tools\nssm\nssm.exe install ToplantiYeni "C:\Program Files\nodejs\node.exe"
C:\tools\nssm\nssm.exe set ToplantiYeni AppDirectory "D:\toplanti-yeni"
C:\tools\nssm\nssm.exe set ToplantiYeni AppParameters "node_modules\next\dist\bin\next start -H 0.0.0.0 -p 3007"
C:\tools\nssm\nssm.exe set ToplantiYeni AppStdout "D:\toplanti-yeni\logs\app.log"
C:\tools\nssm\nssm.exe set ToplantiYeni AppStderr "D:\toplanti-yeni\logs\app.err.log"
C:\tools\nssm\nssm.exe set ToplantiYeni AppRotateFiles 1
C:\tools\nssm\nssm.exe set ToplantiYeni AppRotateBytes 10485760
C:\tools\nssm\nssm.exe set ToplantiYeni AppEnvironmentExtra "NODE_ENV=production" "NEXT_TELEMETRY_DISABLED=1"
C:\tools\nssm\nssm.exe start ToplantiYeni
```

Kontrol:

```powershell
Get-Service ToplantiYeni
Invoke-WebRequest http://localhost:3007 -UseBasicParsing | Select-Object StatusCode
```

### 2.5. Güvenlik duvarı (yalnızca yerel ağ)

```powershell
New-NetFirewallRule -DisplayName "Toplanti 3007 (LAN)" `
  -Direction Inbound -Protocol TCP -LocalPort 3007 -Action Allow `
  -RemoteAddress 192.168.2.0/24
```

> Modem/router üzerinde port yönlendirme (NAT) **açmayın**.

### 2.6. E-posta

Yönetici girişi → **Yönetim → Ayarlar** → SMTP bilgileri → **Test e-postası
gönder**. Ayrıntı: [`mail-ayarlari.md`](mail-ayarlari.md).

---

## 3. Seçenek B — WS2008'i yalnızca DNS/yönlendirme için kullanma

WS2008 makinesi eski PHP uygulamasını veya DNS'i çalıştırmaya devam edebilir.
Yeni uygulama ayrı bir sunucuda/VM'de çalışır.

### 3.1. DNS kaydı

WS2008 DNS Manager'da:

1. **Forward Lookup Zones** → ilgili bölge → **New Host (A or AAAA)**.
2. Name: `toplanti`
3. IP: yeni uygulama sunucusunun IP'si (örn. `192.168.2.70`)
4. Erişim: `http://toplanti.baticim.local:3007`

### 3.2. Basit yönlendirme (isteğe bağlı)

WS2008 üzerinde IIS varsa HTTP yönlendirme ile `http://toplanti/` adresini yeni
sunucuya yönlendirebilirsiniz. Ancak IIS 7/7.5 ve eski TLS sürümleri güvenlik
riski taşır; mümkünse DNS yöntemini tercih edin.

### 3.3. Eski uygulama

- Eski PHP uygulaması geçiş tamamlanana kadar çalışmaya devam eder.
- **Değiştirilmez.** Yalnızca veri dışa aktarımı için salt-okuma erişim verilir
  (bkz. [`veri-aktarim.md`](veri-aktarim.md)).
- Geçiş sonrası eski uygulama kapatılır; tam yedek arşivlenir.

---

## 4. Seçenek C — Neden denenmemeli?

- Node.js 20+ kurulumu WS2008'de desteklenmez; `node.exe` çalışsa bile
  Next.js'in kullandığı modern Windows API'leri eksik olabilir.
- TLS 1.2/1.3 ve modern şifreleme paketleri varsayılan olarak yoktur; SMTP ve
  HTTPS bağlantıları başarısız olur.
- Güvenlik yamaları gelmediği için kurum ağı için risk oluşturur.
- Desteklenmeyen bir kurulumda sorun giderme ve güncelleme mümkün değildir.

---

## 5. Geçiş kontrol listesi (WS2008 → yeni sunucu)

- [ ] Yeni sunucu (2019/2022) kuruldu, güncellemeler yapıldı.
- [ ] Sabit IP ve DNS kaydı (`toplanti.baticim.local`) hazır.
- [ ] Node.js 22 LTS kuruldu, `node -v` doğrulandı.
- [ ] Proje `D:\toplanti-yeni` altına kopyalandı, `npm ci` + `npm run build` başarılı.
- [ ] NSSM servisi kuruldu ve açılışta başlıyor.
- [ ] Firewall yalnızca yerel ağa izin veriyor.
- [ ] SMTP ayarları girildi, test e-postası gitti.
- [ ] Son 30 günün verisi aktarıldı, çapraz doğrulama yapıldı.
- [ ] Eski uygulama salt-okuma moduna alındı.
- [ ] Kullanıcılara yeni adres duyuruldu.
- [ ] Eski sunucu kapatılmadan tam yedek alındı.

---

## 6. Sık sorunlar

| Belirti | Çözüm |
| --- | --- |
| WS2008'de `node` çalışmıyor | Desteklenmiyor; Seçenek A/B'ye geçin. |
| Yeni sunucuda 3007 kapalı | Firewall kuralı ve `-H 0.0.0.0` parametresi. |
| DNS çözülmüyor | İstemcide `ipconfig /flushdns`; A kaydını kontrol edin. |
| Servis başlamıyor | `logs\app.err.log`, `AppDirectory`, Node yolu. |
| Saatler kayık | Sunucu saat dilimi İstanbul olmalı. |

---

İlgili: [`kurulum.md`](kurulum.md) · [`kurulum-windows-10-11.md`](kurulum-windows-10-11.md) ·
[`performans.md`](performans.md) · [`veri-aktarim.md`](veri-aktarim.md)
