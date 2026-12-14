# E-posta (SMTP) Ayarları

Rezervasyon oluşturulduğunda rezervasyon sahibine **otomatik e-posta** gönderilir.
Gönderim, uygulamanın içindeki yönetici ayarlarından yapılandırılır.

---

## 1. Ayarlar sayfası

1. Yönetici olarak giriş yapın.
2. Sol menüden **Yönetim → Ayarlar** (`/admin/settings`).
3. Alanları doldurun:

| Alan | Açıklama | Örnek |
| --- | --- | --- |
| E-posta bildirimleri | Ana anahtar. Kapalıyken hiçbir mail gönderilmez. | Açık |
| SMTP sunucu | Relay / mail sunucusu adı veya IP | `mail.baticim.com.tr` |
| Port | 587 (STARTTLS) veya 465 (SSL) | `587` |
| Kullanıcı adı | SMTP kimlik doğrulaması gerekiyorsa | `toplanti@baticim.com.tr` |
| Şifre | Uygulama şifresi / SMTP şifresi | `••••••••` |
| SSL/TLS | Port 465 için işaretleyin | Kapalı |
| Gönderen adı | Alıcıda görünen ad | `BATIÇİM Toplantı Yönetimi` |
| Gönderen e-posta | From adresi | `toplanti@baticim.com.tr` |

4. **Ayarları kaydet**.
5. **Test e-postası gönder** — giriş yaptığınız yönetici adresine test maili
   gider. Hata varsa kırmızı kutuda SMTP hata mesajı görünür.

---

## 2. Ayarlar nerede saklanır?

```
D:\toplanti-yeni\data\mail-settings.json
```

Örnek içerik:

```json
{
  "enabled": true,
  "host": "mail.baticim.com.tr",
  "port": 587,
  "secure": false,
  "user": "toplanti@baticim.com.tr",
  "password": "UYGULAMA_SIFRESI",
  "fromName": "BATIÇİM Toplantı Yönetimi",
  "fromEmail": "toplanti@baticim.com.tr"
}
```

- Dosya yoksa uygulama varsayılan (kapalı) ayarlarla çalışır.
- `MAIL_SETTINGS_FILE` ortam değişkeni ile farklı bir yol verilebilir.
- **Şifre düz metindir.** `data` klasörünün NTFS izinlerini kısıtlayın:

```powershell
icacls D:\toplanti-yeni\data /inheritance:r
icacls D:\toplanti-yeni\data /grant "SYSTEM:(OI)(CI)F"
icacls D:\toplanti-yeni\data /grant "Administrators:(OI)(CI)F"
```

> Gerçek kurulumda uygulamaya özel bir hesap ve **app password** kullanın.
> Şifreyi kaynak koduna veya git deposuna koymayın.

---

## 3. Gönderim akışı

```
Yönetici rezervasyon oluşturur
        │
        ├─ Rezervasyon anında listeye eklenir (kullanıcıyı beklemez)
        │
        └─ POST /api/mail/reservation (arka plan)
                 │
                 ├─ Ayarlar kapalı → sessizce atlanır (200 skipped)
                 └─ Açık → nodemailer ile SMTP'ye gönderir
```

- Gönderim **fire-and-forget** çalışır; SMTP yavaşsa veya hata verirse
  rezervasyon kaydı bozulmaz.
- Alıcı, rezervasyon sahibinin kullanıcı kaydındaki e-posta adresidir.
- API yalnızca **yönetici** oturumunu kabul eder (`role === "admin"`).

API uçları:

| Yöntem | Yol | Açıklama |
| --- | --- | --- |
| GET | `/api/admin/mail` | Ayarları okur (şifre maskeli) |
| POST | `/api/admin/mail` | Ayarları kaydeder |
| POST | `/api/admin/mail/test` | Test e-postası gönderir |
| POST | `/api/mail/reservation` | Rezervasyon bildirimi gönderir |

---

## 4. Kurum içi mail relay örneği

Çoğu kurumda kimlik doğrulaması gerekmeyen bir SMTP relay bulunur:

```
SMTP sunucu : 192.168.2.25
Port        : 25
Kullanıcı   : (boş)
Şifre       : (boş)
SSL/TLS     : kapalı
```

Relay yalnızca kurum IP'lerinden gönderime izin veriyorsa sunucunun IP'sini
mail sunucusu yöneticisine bildirin.

### 4.1. Lokal test SMTP'si (geliştirici bilgisayarı)

Gerçek mail göndermeden akışı denemek için yerel bir SMTP yakalayıcı kullanın:

| Araç | Varsayılan port | Not |
| --- | --- | --- |
| Papercut SMTP | 25 | Windows, arayüzde gelen mailleri gösterir |
| MailHog | 1025 | Tek dosya, web arayüzü 8025 |
| hMailServer | 25 | Kurulum gerektirir |

Ayarlar:

```
SMTP sunucu : 127.0.0.1
Port        : 25        (MailHog kullanıyorsanız 1025)
Kullanıcı   : (boş)
Şifre       : (boş)
SSL/TLS     : kapalı
```

Kaydettikten sonra **Test e-postası gönder** ile mailin yakalayıcıya düştüğünü
görün. Bu yöntem yalnızca deneme içindir; canlıda kurum SMTP'sini kullanın.

---

## 5. Gmail / Google Workspace örneği

Gmail normal hesap şifresiyle SMTP'ye izin vermez; **uygulama şifresi** gerekir.

1. Google Hesabı → Güvenlik → 2 Adımlı Doğrulama'yı açın.
2. “Uygulama şifreleri” → yeni şifre oluşturun.
3. Ayarlar:

```
SMTP sunucu : smtp.gmail.com
Port        : 587
Kullanıcı   : ad.soyad@gmail.com
Şifre       : 16 haneli uygulama şifresi
SSL/TLS     : kapalı (587 STARTTLS)
Gönderen    : ad.soyad@gmail.com
```

> Kurumsal politika dışına çıkmayın; mümkünse kurum SMTP'sini kullanın.

---

## 6. Office 365 / Exchange Online örneği

```
SMTP sunucu : smtp.office365.com
Port        : 587
Kullanıcı   : toplanti@baticim.com.tr
Şifre       : uygulama şifresi veya OAuth gerekiyorsa BT'ye danışın
SSL/TLS     : kapalı (STARTTLS)
```

Exchange Online çoğu tenant'ta SMTP AUTH kapalıdır. BT ekibinden ilgili posta
kutusu için **SMTP AUTH**'u açmasını isteyin veya kurum içi relay kullanın.

---

## 7. Sorun giderme

| Belirti | Olası neden | Çözüm |
| --- | --- | --- |
| “E-posta gönderimi kapalı” | Ana anahtar kapalı veya host boş | Ayarları açın, kaydedin |
| `EAUTH` / `Invalid login` | Kullanıcı/şifre hatalı veya app password gerekli | Şifreyi yenileyin |
| `ETIMEDOUT` / `ECONNREFUSED` | Sunucu/port kapalı, firewall | `Test-NetConnection mail.sunucu -Port 587` |
| `self signed certificate` | İç sunucu sertifikası | BT'den geçerli sertifika veya relay |
| Mail gitti ama gelmedi | Spam filtresi | Gönderen adresini güvenli listeye ekleyin |
| Türkçe karakter bozuk | Eski relay kodlaması | Relay'i UTF-8'e ayarlayın |
| 502 hatası | SMTP reddetti | Hata metnini BT'ye iletin |

PowerShell ile port testi:

```powershell
Test-NetConnection mail.baticim.com.tr -Port 587
```

Sunucu logları:

```powershell
Get-Content D:\toplanti-yeni\logs\app.log -Tail 100
```

---

## 8. Uçtan uca SMTP testi (geliştirici)

Sunucu çalışırken, gerçek bir SMTP sunucusu olmadan da mail zincirini test
edebilirsiniz. `npm run mail-test`:

- 127.0.0.1:2525 üzerinde geçici bir SMTP sunucusu açar,
- `data/mail-settings.json` dosyasını test için yazar,
- yönetici oturumu ile `/api/admin/mail/test` ve `/api/mail/reservation`
  uçlarını çağırır,
- gelen 2 e-postayı doğrular,
- ayar dosyasını siler.

```powershell
npm run mail-test
```

Beklenen çıktı: `received mails: 2`.

## 9. Güvenlik önerileri

- Üretimde `data/mail-settings.json` dosyasını yalnızca servis hesabı okuyabilsin.
- Mümkünse gönderim için ayrı bir posta kutusu (`toplanti@...`) kullanın.
- Şifreyi düzenli olarak döndürün; eski şifreyi mail sunucusunda iptal edin.
- Uygulamayı internete açmayın; SMTP relay'i yalnızca sunucu IP'sine izinli tutun.
- 2. fazda şifrenin Windows Credential Manager veya DPAPI ile saklanması
  planlanmaktadır.
