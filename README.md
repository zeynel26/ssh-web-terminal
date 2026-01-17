#  Web Tabanlı SSH Terminali

Bu proje, modern web teknolojileri kullanılarak geliştirilmiş, tarayıcı tabanlı bir SSH istemcisidir. Kullanıcılar sunucu bilgilerini kaydedebilir ve tek tıkla tarayıcı üzerinden sunucularına bağlanarak komut çalıştırabilirler.

##  Mimari ve Teknolojiler

Bu proje **Full Stack** mimari ile geliştirilmiştir:

* **Backend (Arka Uç):** Go (Golang) dili kullanıldı.
    * **Framework:** Gin Gonic (Hızlı HTTP sunucusu için).
    * **Veritabanı:** SQLite (Kullanıcı ve bağlantı bilgilerini saklamak için).
    * **Protokoller:** SSH (Uzak sunucu bağlantısı) ve WebSocket (Tarayıcı ile gerçek zamanlı veri akışı).
    * **Güvenlik:** Şifreler `bcrypt` ile hashlenerek saklanmaktadır. JWT (JSON Web Token) ile oturum yönetimi sağlanmıştır.

* **Frontend (Ön Yüz):** React.js kullanıldı.
    * **Terminal:** `xterm.js` kütüphanesi ile tarayıcıda gerçek bir terminal deneyimi sunuldu.
    * **Stil:** Modern ve karanlık (Dark Mode) bir arayüz tasarlandı.
    * **İletişim:** Axios ile REST API çağrıları yapıldı.

##  Nasıl Çalışır? (Teknik Akış)

1.  **Bağlantı:** Kullanıcı "Bağlan" butonuna bastığında Frontend, Backend'e WebSocket isteği gönderir.
2.  **SSH Tüneli:** Backend, gelen isteği alır ve Go'nun `crypto/ssh` kütüphanesi ile hedef sunucuya gerçek bir SSH bağlantısı başlatır.
3.  **Köprü (Bridge):** Backend, SSH kanalından gelen veriyi (stdout/stderr) WebSocket üzerinden Frontend'e; Frontend'den gelen tuş vuruşlarını (stdin) SSH kanalına iletir.
4.  **Görüntüleme:** `xterm.js`, gelen veriyi yorumlayarak (renk kodları, imleç hareketleri) ekrana çizer.

##  Yapılandırma (Google OAuth Ayarları)

Projenin **Google ile Giriş** özelliğinin çalışabilmesi için Google Cloud Console üzerinden kendi API anahtarlarınızı oluşturmanız gerekmektedir.

1.  [Google Cloud Console](https://console.cloud.google.com/) adresine gidin.
2.  Yeni bir proje oluşturun ve **"Credentials"** bölümünden **"OAuth Client ID"** oluşturun.
3.  **Authorized Redirect URIs** kısmına şu adresi ekleyin:
    `http://localhost:8080/auth/google/callback`
4.  Size verilen **Client ID** ve **Client Secret** anahtarlarını `backend/main.go` dosyasındaki ilgili satırlara yapıştırın:

```go
// backend/main.go
var googleClientID = "BURAYA_KENDI_CLIENT_ID_NIZI_YAZIN"
var googleClientSecret = "BURAYA_KENDI_CLIENT_SECRET_INIZI_YAZIN" 


## 🤖 Yapay Zeka Kullanımı Hakkında

Bu projenin geliştirilme sürecinde Yapay Zeka (AI) asistanı aktif bir **"Pair Programmer" (Eş Programcı)** olarak kullanılmıştır:

* **Mimari Kararlar:** Go ve React arasındaki WebSocket iletişim yapısının kurgulanmasında destek alındı.
* **Hata Ayıklama (Debugging):** Karşılaşılan `import` hataları ve kütüphane uyumsuzlukları AI desteği ile hızlıca çözüldü.
* **Kod Üretimi:** Tekrarlayan kod blokları (boilerplate) ve CSS tasarımları AI ile hızlandırıldı.

## ▶️ Kurulum ve Çalıştırma

**Backend:**
```bash
cd backend
go run main.go