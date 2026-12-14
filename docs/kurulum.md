# Kurulum ve Canlıya Alma Kılavuzu

Bu doküman **BATIÇİM Toplantı Yönetimi** uygulamasını kendi bilgisayarınızda
denemek ve ardından kurum içi sunucuda yayına almak için gereken tüm adımları
içerir.

> **Önemli:** Bu sürüm bir **arayüz + iş akışı prototipidir**. Rezervasyonlar ve
> salonlar tarayıcı belleğinde tutulur; sayfa yenilendiğinde başlangıç verisine
> döner. Bu nedenle prototipi denemek için **PostgreSQL gerekmez**. Kalıcı veri,
> gerçek kullanıcı tablosu ve kalıcı oturum 2. fazda devreye alınacaktır
> (bkz. bölüm 8).

İlgili dokümanlar:

- [Windows 10/11 kurulum](kurulum-windows-10-11.md)
- [Windows Server 2008 kurulum/uyarı](windows-server-2008-kurulum.md)
- [E-posta (SMTP) ayarları](mail-ayarlari.md)
- [Canlı veriyi alma ve 1 aylık saklama](veri-aktarim.md)
- [Performans ve düşük kaynak kullanımı](performans.md)

---

## 1. Bu sürümde neler var?

| Özellik | Durum |
| --- | --- |
| Haftalık salon × saat takvimi | ✅ |
| Aylık takvim (Cmt/Paz gizli) | ✅ |
| Geçmiş tarihli kayıtları gizleme + uyarı | ✅ |
| Yalnızca yönetici rezervasyon oluşturur/iptal eder | ✅ |
| Diğer hesaplar görüntüleme modunda | ✅ |
| Kullanıcı listesi yalnızca `/admin/users` sayfasında | ✅ |
| Salonların ada göre sıralanması (doğal sayı sırası: T1, T2, T9, T10) | ✅ |
| Salon ekleme / düzenleme / silme (çalışan modal) | ✅ |
| Salon renkleri (panel + takvim) | ✅ |
| Koyu / açık tema | ✅ |
| Rezervasyon sahibine otomatik e-posta (SMTP) | ✅ |
| E-posta ayarları sayfası (`/admin/settings`) | ✅ |
| Son 30 gün saklama (eski kayıtlar gizlenir) | ✅ |
| PostgreSQL kalıcı veri | ⏳ 2. faz |
| Tekrarlayan (haftalık/aylık) rezervasyon | ⏳ 2. faz |

### Demo hesapları

| Rol | E-posta | Şifre |
| --- | --- | --- |
| Yönetici (tam yetki) | `gokhansahbaz@baticim.com.tr` | `demo1234` |
| Kullanıcı (görüntüleme) | `mehmet.dasdemir@baticim.com.tr` | `demo1234` |

Giriş ekranında **tek tıkla** yönetici girişi için “Demo yönetici girişi” düğmesi
vardır. Görüntüleme yetkisini denemek için aynı formda kullanıcı e-postasını ve
şifreyi elle girin.

> Giriş ekranında başka kullanıcı adları **listelenmez** (kullanıcı listesi
> kuralı). Kullanıcı listesi yalnızca yöneticinin `/admin/users` sayfasındadır.

---

## 2. Sistem gereksinimleri

| Bileşen | Gereksinim |
| --- | --- |
| İşletim sistemi | Windows 10/11 veya Windows Server 2016+ (2019/2022 önerilir) |
| Node.js | **20.9 veya üzeri** (22 LTS önerilir) |
| npm | Node.js ile birlikte gelir (10+) |
| RAM | 2 GB (sunucuda 4 GB önerilir) |
| Disk | ~400 MB (node_modules + derleme çıktısı) |
| Tarayıcı | Edge / Chrome / Firefox (güncel) |
| PostgreSQL | Yalnızca 2. faz için (16 veya 17) |

> **Windows Server 2008 uyarısı:** Next.js 16, Node.js 20.9+ ister; Node.js 20
> Windows Server 2008'i **desteklemez**. Ayrıntı ve alternatifler:
> [`windows-server-2008-kurulum.md`](windows-server-2008-kurulum.md).

---

## 3. Lokal PC'de deneme (önerilen ilk adım)

### 3.1. Node.js kurulumu

1. https://nodejs.org adresinden **LTS (22.x)** Windows x64 kurulumunu indirin.
2. Kurulumda “Add to PATH” seçeneğini işaretleyin.
3. PowerShell açıp doğrulayın:

```powershell
node -v    # v22.x.x görünmeli (en az v20.9)
npm -v
```

### 3.2. Projeyi açma ve bağımlılıklar

Proje klasörünü örn. `D:\toplanti-yeni` olarak kopyalayın, sonra:

```powershell
cd D:\toplanti-yeni
npm install
```

`npm install` internet erişimi gerektirir (bir kez). Kurum ağında proxy varsa:

```powershell
npm config set proxy http://kullanici:sifre@proxy:8080
npm config set https-proxy http://kullanici:sifre@proxy:8080
```

### 3.3. Geliştirme sunucusunu başlatma

```powershell
npm run dev
```

Tarayıcıda açın: **http://localhost:3000**

- Yönetici olarak denemek için giriş ekranındaki **Demo yönetici girişi**
  düğmesine basın.
- Haftalık takvimde boş bir saat aralığına tıklayarak rezervasyon oluşturun.
- Sağ üstteki **ay/güneş** düğmesiyle koyu temaya geçin.
- Durdurmak için terminalde `Ctrl + C`.

Farklı port:

```powershell
npm run dev -- -p 3007
```

### 3.4. Üretim derlemesini lokal deneme

```powershell
npm run build
npm start -- -p 3007
```

Aç: **http://localhost:3007**

Kısayol scriptleri:

```powershell
npm run start:local   # yalnızca 127.0.0.1:3000
npm run start:lan     # 0.0.0.0:3007 (intranet)
```

Yalnızca kendi bilgisayarınızdan erişmek için:

```powershell
npx next start -H 127.0.0.1 -p 3007
```

### 3.5. Sık karşılaşılan lokal sorunlar

| Belirti | Çözüm |
| --- | --- |
| `Port 3000 is in use` | `npm run dev -- -p 3001` gibi başka port seçin. |
| `node: command not found` | Node.js kurulumu PATH'e eklenmemiş; PowerShell'i kapatıp açın. |
| `You are using Node.js 18` | Node.js 20.9+ kurun. `node -v` ile kontrol edin. |
| Sayfa boş / derleme hatası | `.next` klasörünü silip yeniden derleyin. |
| `Cannot find module ...` | `npm install` (veya `npm ci`) tekrar çalıştırın. |

```powershell
Remove-Item -Recurse -Force .next
npm run build
```

---

## 4. Sadece yerel ağda yayınlama (intranet)

Amaç: uygulama kurum içinden erişilebilsin, **internete kapalı** kalsın.

1. Sunucuya sabit IP verin (örn. `192.168.2.70`) veya DNS kaydı oluşturun
   (`toplanti.baticim.local`).
2. Uygulamayı tüm iç arayüzlerde dinletin:

```powershell
npm run start:lan
# eşdeğeri: npx next start -H 0.0.0.0 -p 3007
```

3. Windows Güvenlik Duvarı'nda **yalnızca yerel alt ağa** izin veren kural ekleyin:

```powershell
New-NetFirewallRule -DisplayName "Toplanti 3007 (LAN)" `
  -Direction Inbound -Protocol TCP -LocalPort 3007 -Action Allow `
  -RemoteAddress 192.168.2.0/24
```

4. Router/modem üzerinde **port yönlendirme (NAT) açmayın**.

Erişim: `http://192.168.2.70:3007` veya `http://toplanti.baticim.local:3007`

---

## 5. Windows sunucuda servis olarak çalıştırma (NSSM)

Uygulamanın oturum açmadan, sunucu açılışında kendiliğinden başlaması için
[NSSM](https://nssm.cc/download) kullanın.

### 5.1. Hazırlık

```powershell
cd D:\toplanti-yeni
npm ci
npm run build
New-Item -ItemType Directory -Force D:\toplanti-yeni\logs
New-Item -ItemType Directory -Force D:\toplanti-yeni\data
```

### 5.2. Servisi kurma

NSSM'i `C:\tools\nssm\nssm.exe` olarak çıkardıktan sonra (yönetici PowerShell):

```powershell
C:\tools\nssm\nssm.exe install ToplantiYeni "C:\Program Files\nodejs\node.exe"
C:\tools\nssm\nssm.exe set ToplantiYeni AppDirectory "D:\toplanti-yeni"
C:\tools\nssm\nssm.exe set ToplantiYeni AppParameters "node_modules\next\dist\bin\next start -H 0.0.0.0 -p 3007"
C:\tools\nssm\nssm.exe set ToplantiYeni AppStdout "D:\toplanti-yeni\logs\app.log"
C:\tools\nssm\nssm.exe set ToplantiYeni AppStderr "D:\toplanti-yeni\logs\app.err.log"
C:\tools\nssm\nssm.exe set ToplantiYeni AppRotateFiles 1
C:\tools\nssm\nssm.exe set ToplantiYeni AppRotateBytes 10485760
C:\tools\nssm\nssm.exe start ToplantiYeni
```

Kontrol:

```powershell
Get-Service ToplantiYeni
Invoke-WebRequest http://localhost:3007 -UseBasicParsing | Select-Object StatusCode
```

### 5.3. Güncelleme

```powershell
Stop-Service ToplantiYeni
Copy-Item D:\toplanti-yeni D:\yedek\toplanti-yeni-$(Get-Date -Format yyyyMMdd) -Recurse
# yeni dosyaları kopyalayın (data\mail-settings.json'u koruyun)
cd D:\toplanti-yeni
npm ci
npm run build
Start-Service ToplantiYeni
```

### 5.4. PM2 alternatifi

```powershell
npm install -g pm2 pm2-windows-startup
pm2 start "node_modules\next\dist\bin\next" --name toplanti -- start -p 3007 -H 0.0.0.0
pm2 save
pm2-startup install
```

---

## 6. E-posta bildirimleri (SMTP)

Rezervasyon oluşturulduğunda sahibine otomatik e-posta gönderilir. Ayarlar
uygulama içinden yapılır:

1. Yönetici olarak giriş yapın.
2. **Yönetim → Ayarlar** (`/admin/settings`) sayfasını açın.
3. SMTP sunucu, port, kullanıcı, şifre ve gönderen adresini girin.
4. **E-posta bildirimleri** anahtarını açın ve **Ayarları kaydet**'e basın.
5. **Test e-postası gönder** ile doğrulayın.

Ayarlar `D:\toplanti-yeni\data\mail-settings.json` dosyasında saklanır.
E-posta kapalıyken rezervasyon akışı etkilenmez; gönderim sessizce atlanır.

Ayrıntılı örnekler (kurum içi relay, Gmail, Office 365) ve sorun giderme:
[`mail-ayarlari.md`](mail-ayarlari.md).

Sunucu çalışırken uçtan uca test (geçici SMTP sunucusu):

```powershell
npm run mail-test
```

> **Güvenlik:** Prototipte SMTP şifresi düz metin saklanır. `data` klasörünün
> NTFS izinlerini yalnızca servis hesabına verin; gerçek kurulumda uygulamaya
> özel şifre (app password) kullanın.

---

## 7. Kayıt saklama süresi (1 ay)

- Uygulama yalnızca **son 30 gün** içindeki rezervasyonları listeler.
- Daha eski kayıtlar takvimlerde, “Rezervasyonlarım” ve panolarda gösterilmez.
- Mock veride 30 günden eski bir örnek kayıt bulunur; filtrenin çalıştığını
  doğrular.
- PostgreSQL'e geçildiğinde günlük temizlik görevi ile 30 günden eski satırlar
  silinir. SQL ve zamanlanmış görev örneği:
  [`veri-aktarim.md`](veri-aktarim.md).

Saklama süresini değiştirmek için `src/lib/date.ts` içindeki `RETENTION_DAYS`
değerini güncelleyip yeniden derleyin.

---

## 8. PostgreSQL'e geçiş (2. faz)

Prototip mock veriyle çalışır. Kalıcı veri için:

### 8.1. PostgreSQL kurulumu

1. https://www.postgresql.org/download/windows/ adresinden **16.x** kurun.
2. Kurulumda port `5432`, `postgres` için güçlü şifre belirleyin.
3. Servisin çalıştığını doğrulayın:

```powershell
Get-Service postgresql*
```

### 8.2. Veritabanı ve kullanıcı oluşturma

```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres
```

```sql
CREATE ROLE toplanti_app LOGIN PASSWORD 'GUCLU_BIR_SIFRE';
CREATE DATABASE toplanti OWNER toplanti_app ENCODING 'UTF8' TEMPLATE template0;
\q
```

Şemayı yükleyin:

```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U toplanti_app -d toplanti -f D:\toplanti-yeni\docs\veri-modeli.sql
```

### 8.3. Ortam değişkenleri

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

```ini
APP_URL=http://192.168.2.70:3007
DATABASE_URL=postgresql://toplanti_app:GUCLU_BIR_SIFRE@127.0.0.1:5432/toplanti
AUTH_SECRET=<rastgele-64-karakter>
```

Rastgele anahtar:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Ardından yeniden derleyip servisi başlatın:

```powershell
npm run build
Restart-Service ToplantiYeni
```

### 8.4. Veri taşıma

Eski PHP/MySQL verisini taşımak için canlı sunucudan MySQL dökümü ve yükleme
klasörleri gerekir. Adım adım prosedür: [`veri-aktarim.md`](veri-aktarim.md).

Özet:

1. Canlı sunucuda `mysqldump` ile yalnızca gerekli tabloları alın.
2. `Web/uploads/images`, `Web/uploads/reservation`, `Web/uploads/tos` klasörlerini
   kopyalayın.
3. Son 30 günü kapsayan kayıtları aktarın; eski kayıtları taşımayın.

---

## 9. Canlıya almadan önce kontrol listesi

- [ ] `npm run build` hatasız tamamlanıyor.
- [ ] Yönetici girişi ve rezervasyon oluşturma/iptal çalışıyor.
- [ ] Salonlar ada göre sıralı; **Düzenle** ve **Yeni salon** çalışıyor.
- [ ] Kullanıcı hesabı rezervasyon oluşturamıyor, `/admin/*` adreslerine giremiyor.
- [ ] Giriş ekranında kullanıcı listesi yok; liste yalnızca `/admin/users`'ta.
- [ ] Hafta sonu ve geçmiş tarih rezervasyonları takvimde görünmüyor.
- [ ] Geçmiş tarih ve hafta sonu için uyarı mesajı çıkıyor.
- [ ] 30 günden eski kayıtlar listelerde görünmüyor.
- [ ] SMTP ayarları kaydediliyor, test e-postası gidiyor, rezervasyon maili gidiyor.
- [ ] Koyu tema açılıp kapanıyor, tercih kalıcı.
- [ ] Uygulama yalnızca iç ağdan erişilebiliyor; dış port açık değil.
- [ ] Sunucu saat dilimi **Turkey Standard Time**.
- [ ] Demo hesaplar canlıya alınmadan gerçek kullanıcı tablosuyla değiştirilecek.
- [ ] Yedekleme planı: PostgreSQL günlük `pg_dump` + proje klasörü + `data`.

---

## 10. Sorun giderme

| Belirti | Olası neden / çözüm |
| --- | --- |
| `EADDRINUSE :::3007` | Port başka süreçte. `Get-NetTCPConnection -LocalPort 3007` ile bulup kapatın veya port değiştirin (bkz. bölüm 10.1). |
| `EBUSY: resource busy or locked .next\server.log` | Sunucu çalışırken `npm run build` yapılmış. Önce sunucuyu durdurun, sonra derleyin (bkz. bölüm 10.1). |
| Derleme sonrası `Internal Server Error` | Build `.next` klasörünü yarım silmiş olabilir. Sunucuyu durdurup `.next`’i silin ve yeniden derleyin. |
| `next: command not found` | `npm install` yapılmamış; proje klasöründe olduğunuzdan emin olun. |
| Build `Type error` | Hata satırını düzeltin; `.next` temizleyip tekrar deneyin. |
| Sayfa açılıyor ama boş | Dev/prod sunucusu kapalı olabilir; terminal çıktısını kontrol edin. |
| Tarihler bir gün kayık | Sunucu saat dilimini `Turkey Standard Time` yapın. |
| Koyu tema seçili kalmıyor | Tarayıcı `localStorage` engelliyor olabilir; gizli mod yerine normal pencere kullanın. |
| E-posta gitmiyor | `/admin/settings` → anahtar açık mı, test e-postası hata veriyor mu? [`mail-ayarlari.md`](mail-ayarlari.md). |
| NSSM servisi başlamıyor | `logs\app.err.log` dosyasına bakın; `AppDirectory` ve Node.js yolunu kontrol edin. |

### 10.1. Port ve kilit sorunları (EADDRINUSE / EBUSY)

Aynı portta çalışan bir sunucu varken ikinci kez `npm start` çalıştırmak
`EADDRINUSE`, çalışan sunucunun açık dosyaları varken `npm run build` çalıştırmak
`EBUSY` hatası verir. Doğru sıra:

```powershell
# 1) 3007'yi dinleyen süreci bul ve durdur
$pid3007 = (Get-NetTCPConnection -LocalPort 3007 -State Listen -ErrorAction SilentlyContinue).OwningProcess
if ($pid3007) { Stop-Process -Id $pid3007 -Force }

# 2) Yarım kalan derlemeyi temizle
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

# 3) Yeniden derle
npm run build

# 4) Sunucuyu başlat (log dosyasını .next DIŞINA yazın)
New-Item -ItemType Directory -Force logs | Out-Null
Start-Process cmd.exe -ArgumentList '/c','npm start -- -p 3007 > logs\server.log 2>&1' -WindowStyle Hidden
```

> **Kural:** `npm run build` öncesinde sunucuyu durdurun. Günlük dosyasını
> `.next\server.log` gibi derlemenin sildiği bir klasöre yazmayın; `logs\` kullanın.
> Aksi hâlde build sırasında dosya kilidi (`EBUSY`) oluşur ve `.next` yarım kalır.

---

## 11. Faydalı komutlar

```powershell
# Dinlenen portlar
Get-NetTCPConnection -State Listen | Where-Object LocalPort -in 3000,3007

# Süreç durdurma (PID ile)
Stop-Process -Id <PID> -Force

# Derleme çıktısını temizleme
Remove-Item -Recurse -Force .next

# Servis günlükleri
Get-Content D:\toplanti-yeni\logs\app.log -Tail 50 -Wait

# PostgreSQL yedeği
& "C:\Program Files\PostgreSQL\16\bin\pg_dump.exe" -U toplanti_app -d toplanti -f D:\yedek\toplanti_$(Get-Date -Format yyyyMMdd).sql
```

---

İlgili dokümanlar: [`analiz.md`](analiz.md) · [`yol-haritasi.md`](yol-haritasi.md) ·
[`veri-modeli.sql`](veri-modeli.sql) · [`performans.md`](performans.md) ·
[`degisiklikler.md`](degisiklikler.md)
