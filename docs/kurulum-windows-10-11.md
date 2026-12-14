# Windows 10 / 11 Kurulum Talimatı

Bu doküman uygulamayı bir Windows 10 veya Windows 11 bilgisayarda **denemek**
veya küçük bir ofis sunucusu olarak çalıştırmak için adım adım talimatları
içerir. Sunucu (Windows Server) kurulumu için [`kurulum.md`](kurulum.md)
bölüm 5'e bakın.

---

## 1. Hazırlık kontrol listesi

- [ ] Windows 10 64-bit (21H2+) veya Windows 11
- [ ] En az 2 GB RAM, 2 GB boş disk
- [ ] Yönetici (administrator) yetkisi
- [ ] İnternet erişimi (yalnızca ilk `npm install` için)
- [ ] Proje klasörü: `D:\toplanti-yeni`
- [ ] Sabit IP veya DHCP rezervasyonu (diğer bilgisayarlar erişecekse)

---

## 2. Node.js kurulumu

1. https://nodejs.org/en/download adresinden **LTS 22.x Windows Installer (.msi)**
   indirin.
2. Kurulumda:
   - Lisansı kabul edin.
   - Kurulum klasörü: `C:\Program Files\nodejs` (varsayılan).
   - **Add to PATH** seçeneğini bırakın (varsayılan açık).
   - “Tools for Native Modules” **gerekmez**, işaretsiz bırakabilirsiniz.
3. Kurulumdan sonra **yeni** bir PowerShell penceresi açın:

```powershell
node -v
npm -v
```

Beklenen:

```
v22.x.x
10.x.x
```

> `node` bulunamıyorsa PowerShell'i kapatıp yeniden açın. Kurulum PATH'i yeni
> pencerelere uygular.

---

## 3. Proje dosyalarını yerleştirme

Proje klasörünü örn. `D:\toplanti-yeni` altına kopyalayın. İçinde
`package.json` bulunmalıdır:

```powershell
cd D:\toplanti-yeni
Get-ChildItem package.json
```

Bağımlılıkları kurun:

```powershell
npm ci
```

`package-lock.json` yoksa:

```powershell
npm install
```

> `npm ci`, kilit dosyasına göre temiz ve tekrarlanabilir kurulum yapar.

---

## 4. Uygulamayı deneme

### 4.1. Geliştirme modu (hızlı deneme)

```powershell
npm run dev
```

Tarayıcıda **http://localhost:3000** açın.

- **Demo yönetici girişi** düğmesiyle giriş yapın.
- Görüntüleme modu için: `mehmet.dasdemir@baticim.com.tr` / `demo1234`.
- Durdurmak için `Ctrl + C`.

### 4.2. Üretim modu (gerçek performans)

```powershell
npm run build
npm run start:local
```

- `start:local` → yalnızca bu bilgisayar: http://localhost:3000
- `start:lan` → yerel ağ: http://<bilgisayar-ip>:3007

Bilgisayarın IP adresini öğrenmek için:

```powershell
ipconfig | Select-String "IPv4"
```

---

## 5. Yerel ağdan erişim (isteğe bağlı)

1. Windows Defender Güvenlik Duvarı → Gelişmiş Ayarlar → Gelen Kuralları →
   Yeni Kural.
2. Kural türü: **Port**, TCP, belirli yerel port: `3007`.
3. Eylem: **Bağlantıya izin ver**.
4. Profil: yalnızca **Özel** (Private) ağ.
5. Ad: `Toplanti 3007 (LAN)`.

PowerShell ile:

```powershell
New-NetFirewallRule -DisplayName "Toplanti 3007 (LAN)" `
  -Direction Inbound -Protocol TCP -LocalPort 3007 -Action Allow `
  -Profile Private -RemoteAddress LocalSubnet
```

Diğer bilgisayarlardan: `http://<sunucu-ip>:3007`

> **İnternete açmayın.** Modem/router üzerinde port yönlendirme (NAT) kurmayın.

---

## 6. Bilgisayar açılışında otomatik başlatma (Görev Zamanlayıcı)

NSSM kurmak istemiyorsanız Windows Görev Zamanlayıcı kullanabilirsiniz.

1. Başlat → **Görev Zamanlayıcı** → **Temel Görev Oluştur**.
2. Ad: `BATIÇİM Toplantı`.
3. Tetikleyici: **Bilgisayar başlatıldığında**.
4. Eylem: **Program başlat**
   - Program: `C:\Program Files\nodejs\node.exe`
   - Bağımsız değişken:
     `node_modules\next\dist\bin\next start -H 0.0.0.0 -p 3007`
   - Başlangıç klasörü: `D:\toplanti-yeni`
5. “Özellikler” → **Genel** → “Kullanıcı oturum açmış olsun olmasın çalıştır”
   ve “En yüksek ayrıcalıklarla çalıştır”.
6. Koşullar → “AC gücüne bağlıyken başlat” işaretini kaldırın (dizüstü için).

PowerShell ile eşdeğeri:

```powershell
$action = New-ScheduledTaskAction -Execute "C:\Program Files\nodejs\node.exe" `
  -Argument "node_modules\next\dist\bin\next start -H 0.0.0.0 -p 3007" `
  -WorkingDirectory "D:\toplanti-yeni"
$trigger = New-ScheduledTaskTrigger -AtStartup
Register-ScheduledTask -TaskName "BATICIM Toplanti" -Action $action -Trigger $trigger `
  -RunLevel Highest -User "SYSTEM"
```

---

## 7. E-posta ayarları

1. Yönetici girişi → **Yönetim → Ayarlar**.
2. SMTP bilgilerini girin (kurum içi relay genellikle kullanıcı/şifre istemez).
3. “E-posta bildirimleri”ni açın, **Ayarları kaydet**, **Test e-postası gönder**.

Ayrıntı: [`mail-ayarlari.md`](mail-ayarlari.md).

---

## 8. Güncelleme

```powershell
# Önce yedek
Copy-Item D:\toplanti-yeni D:\yedek\toplanti-yeni-$(Get-Date -Format yyyyMMdd) -Recurse

# Uygulamayı durdur (görev zamanlayıcı veya Ctrl+C)
cd D:\toplanti-yeni
npm ci
npm run build
npm run start:lan
```

`data\mail-settings.json` dosyasını güncelleme sırasında **silmeyin**.

---

## 9. Doğrulama testi

```powershell
# Sunucu ayakta mı?
Invoke-WebRequest http://localhost:3007 -UseBasicParsing | Select-Object StatusCode

# Otomatik arayüz testi (sunucu çalışırken)
npm run verify
```

Otomatik test şunları kontrol eder:

- Yönetici girişi, rezervasyon oluşturma/iptal
- Geçmiş tarih ve hafta sonu engeli
- Salon sıralaması, salon düzenleme/ekleme/silme
- 30 gün saklama filtresi
- E-posta isteğinin tetiklenmesi
- Görüntüleme hesabının yetki sınırı
- Koyu tema

---

## 10. Sorun giderme

| Belirti | Çözüm |
| --- | --- |
| `npm` tanınmıyor | Node.js PATH'e eklenmemiş; yeni PowerShell açın veya Node.js'i onarın. |
| `EADDRINUSE` | `Get-NetTCPConnection -LocalPort 3007` → `Stop-Process -Id <PID> -Force`. |
| `EBUSY ... .next\server.log` | Sunucu açıkken `npm run build` yapılmış. Sunucuyu durdurun, `.next`’i silip yeniden derleyin. |
| `npm ci` hata veriyor | `package-lock.json` bozulmuş olabilir; `npm install` deneyin. |
| Sayfa boş | `npm run build` çıktısında hata var mı? `.next` silip tekrar derleyin. |
| Antivirüs yavaşlatıyor | `D:\toplanti-yeni\.next` ve `node_modules` için istisna tanımlayın. |
| E-posta gitmiyor | Ayarlar açık mı? Test e-postası hata mesajını okuyun. |
| Tarih kayık | Windows saat dilimi: **(UTC+03:00) İstanbul**. |

---

## 11. Kaldırma

```powershell
# Zamanlanmış görevi sil
Unregister-ScheduledTask -TaskName "BATICIM Toplanti" -Confirm:$false

# Proje klasörünü sil (istediğiniz yedeği aldıktan sonra)
Remove-Item -Recurse -Force D:\toplanti-yeni
```

Node.js'i Denetim Masası → Programlar → Program Kaldır üzerinden kaldırabilirsiniz.
