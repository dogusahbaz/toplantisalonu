# Performans ve Düşük Kaynak Kullanımı

Amaç: Uygulamanın **tek sunucuda, düşük RAM ve CPU** ile intranet ortamında
stabil çalışması. Bu doküman hem uygulama tarafında yapılan iyileştirmeleri hem
de Windows tarafında önerilen ayarları içerir.

---

## 1. Uygulama tarafında yapılan iyileştirmeler

| Konu | Yapılan |
| --- | --- |
| Üretim derlemesi | `npm run build` + `next start` (dev mode asla canlıda kullanılmaz) |
| Kaynak haritaları | `productionBrowserSourceMaps: false` — tarayıcıya ek dosya gitmez |
| Sıkıştırma | `compress: true` — HTML/JS/CSS gzip ile küçültülür |
| Sunucu kimliği | `poweredByHeader: false` |
| Telemetri | `NEXT_TELEMETRY_DISABLED=1` (servis ortam değişkeni) |
| Gereksiz yeniden hesaplama | Liste/oda/tarih hesapları `useMemo` ile önbelleklenir |
| Ağ trafiği | Prototipte polling/yoklama yok; veri istemci belleğinde |
| Saklama | Son 30 gün; liste tarama maliyeti sınırlı |
| Görsel yük | Gradyan/ikon tabanlı arayüz; büyük arka plan görseli yok |
| Bağımlılık | Yalnızca gerekli paketler (next, react, date-fns, lucide, nodemailer) |

> Prototip tarayıcı belleğinde çalıştığı için sunucu tarafında veritabanı sorgusu
> yoktur; bu nedenle CPU kullanımı çok düşüktür. PostgreSQL 2. fazda eklenecek
> indeksler [`veri-modeli.sql`](veri-modeli.sql) içinde hazırdır.

---

## 2. Sunucu boyutlandırma

| Kullanım | CPU | RAM | Disk | Not |
| --- | --- | --- | --- | --- |
| 1–20 eşzamanlı kullanıcı | 2 vCPU | 2 GB | 20 GB | Prototip için yeterli |
| 20–100 eşzamanlı | 2–4 vCPU | 4 GB | 40 GB | Önerilen |
| 100+ / PostgreSQL + raporlama | 4 vCPU | 8 GB | 80 GB | 2. faz |

Windows Server'ın kendisi 1.5–2 GB RAM kullanabilir. 2 GB'lık sunucuda yalnızca
bu uygulama çalışsın; başka ağır servisleri aynı makineye koymayın.

---

## 3. Servis (NSSM) ortam değişkenleri

NSSM ile çalıştırırken üretim ve telemetri ayarlarını verin:

```powershell
C:\tools\nssm\nssm.exe set ToplantiYeni AppEnvironmentExtra `
  NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
```

Yeniden başlatın:

```powershell
Restart-Service ToplantiYeni
```

### 3.1. Node bellek sınırı (isteğe bağlı)

Sunucuda RAM darsa Node'un heap'ini sınırlayabilirsiniz:

```powershell
C:\tools\nssm\nssm.exe set ToplantiYeni AppParameters `
  "--max-old-space-size=512 node_modules\next\dist\bin\next start -H 0.0.0.0 -p 3007"
```

> 512 MB çok darsa uygulama yeniden başlar. 2 GB sunucuda **768–1024 MB**
> güvenli aralıktır. Önce ölçüm yapın (bölüm 6).

---

## 4. Windows tarafı öneriler

### 4.1. Güç planı

Sunucuda **Yüksek performans**:

```powershell
powercfg /setactive SCHEME_MIN
```

### 4.2. Windows Defender istisnaları

Gerçek zamanlı tarama `node_modules` ve `.next` üzerinde CPU tüketebilir.
Kurumsal politikaya uyuyorsa yalnızca bu klasörleri hariç tutun:

```powershell
Add-MpPreference -ExclusionPath "D:\toplanti-yeni\node_modules"
Add-MpPreference -ExclusionPath "D:\toplanti-yeni\.next"
```

> Bu ayar güvenlik riskini artırabilir; BT onayı olmadan uygulamayın.

### 4.3. Sayfa dosyası

Windows'un sayfa dosyasını **sistem tarafından yönetilen** bırakın. Fiziksel
RAM'in %100'ü kadar boş disk bırakın.

### 4.4. Gereksiz servisler

Sunucuda kullanılmayan yazıcı, Bluetooth, Xbox, Windows Search gibi servisleri
kapatmak RAM/CPU tasarrufu sağlar. Sunucu rolüne göre BT ile birlikte yapın.

### 4.5. Otomatik güncelleme zamanı

Windows Update'i mesai dışına alın; güncelleme sırasında uygulama yeniden
başlayabilir. NSSM servisi açılışta otomatik başlar.

---

## 5. Veritabanı (2. faz) performansı

- `reservations` tablosunda `(resource_id, starts_at)` ve `(user_id, starts_at)`
  indeksleri hazırdır.
- 30 günlük saklama, tablo boyutunu sabit tutar.
- Günlük `VACUUM (ANALYZE)` (bkz. [`veri-aktarim.md`](veri-aktarim.md) bölüm 7).
- Sorgularda `SELECT *` yerine gerekli kolonları seçin.
- Bağlantı havuzu: tek Node süreci için 5–10 bağlantı yeterlidir.
- Raporlama sorgularını mesai dışı çalıştırın.

---

## 6. Ölçüm ve izleme

### 6.1. Süreç bazında kaynak

```powershell
Get-Process node | Select-Object Id, CPU, @{n="RAM (MB)";e={[math]::Round($_.WorkingSet64/1MB)}}
```

### 6.2. Sürekli izleme

```powershell
Get-Counter '\Process(node)\% Processor Time','\Process(node)\Working Set' -SampleInterval 5 -MaxSamples 12
```

### 6.3. HTTP yanıt süresi

```powershell
Measure-Command { Invoke-WebRequest http://localhost:3007 -UseBasicParsing | Out-Null }
```

Beklenen: yerel ağda **< 300 ms** (ilk istek), sonrasında **< 100 ms**.

### 6.4. Log boyutu

NSSM log rotasyonu 10 MB olarak ayarlanmıştır. Büyük log disk dolduruyorsa
`AppRotateBytes` değerini düşürün.

---

## 7. Sorun giderme

| Belirti | Olası neden | Çözüm |
| --- | --- | --- |
| Sayfa yavaş açılıyor | Dev mode çalışıyor | `npm run build` + `next start` kullanın |
| RAM sürekli artıyor | Bellek sızıntısı / eski derleme | Servisi yeniden başlatın, güncel derleme yapın |
| CPU %100 | Antivirüs taraması | İstisna tanımlayın (BT onayıyla) |
| İlk istek 5+ saniye | Soğuk başlangıç | Normaldir; ısındıktan sonra hızlanır |
| Servis açılışta başlamıyor | NSSM yapılandırması | `logs\app.err.log`, `AppDirectory` |
| `JavaScript heap out of memory` | Bellek sınırı düşük | `--max-old-space-size` artırın |

---

## 8. Kapasite notları

- Uygulama statik dosyaları `next start` üzerinden sunar; ayrı IIS/Nginx gerekmez.
- 100 eşzamanlı kullanıcıya kadar tek Node süreci yeterlidir.
- Yük artarsa:
  1. IIS ARR / Nginx reverse proxy + önbellek,
  2. 2. fazda PostgreSQL indeks optimizasyonu,
  3. gerekirse ikinci bir Node süreci (port 3008) ve reverse proxy yük dağıtımı.

---

İlgili: [`kurulum.md`](kurulum.md) · [`kurulum-windows-10-11.md`](kurulum-windows-10-11.md) ·
[`veri-aktarim.md`](veri-aktarim.md)
