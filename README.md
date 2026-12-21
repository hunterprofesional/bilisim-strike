# Bilişim Strike

Tarayıcıda çalışan, CS2 esintili taktiksel FPS. Tamamen statik dosyalardan oluşur; derleme adımı yoktur.

## Özellikler

- **6 çalışır harita:** Dust II, Mirage, Inferno, Nuke, Ofis Baskını, Train Yard. Her haritada A/B bomba alanları, CT/T doğuş noktaları, çarpışma ve bot yol bulma (BFS) vardır.
- **Oyun modları:** C4 Bomba (5v5 CT/T), Serbest Atış, Zombi Dalgası, Bıçak Kapışması, Keskin Nişancı, Takım Savaşı.
- **C4 sistemi:** `E` ile bomba kurma/çözme, 35 saniyelik fitil, 8 raunda kadar maç, ölümde raundu bekleme.
- **Silahlar ve kaplamalar:** 6 ana silah, 3 tabanca, 3 bıçak, 8 kaplama; hepsinin ana menüde 2D önizlemesi.
- **Ana menü:** Sekmeli harita/silah/kaplama/operatör kartları, büyük önizleme tuvali, seviye/XP ve kalıcı ilerleme.
- **Çoklu oyuncu:** PeerJS ile 2 haneli oda kurma/katılma, pozisyon ve atış senkronizasyonu.
- **Yönetim konsolu:** `F8` veya Ayarlar → gelişmiş seçenekler. Can, ölümsüzlük, hız, hasar, duvar görüşü (`V`), otomatik nişan (`B`), efsane kaplama, oyuncu atma/banlama.
- **Performans:** Tek `WebGLRenderer`, `MeshLambertMaterial`, tek animasyon döngüsü, FPS sınırı ve 3 kademeli grafik kalitesi. Önizlemeler ek WebGL bağlamı açmaz; 2D canvas kullanır.
- **Ses:** WebAudio ile üretilen efektler; kullanıcı müziği IndexedDB'de saklanır.

## Kontroller

| Tuş | İşlev |
| --- | --- |
| `WASD` | Hareket |
| `Shift` | Koşu |
| `Space` | Zıplama |
| `C` / `Ctrl` | Eğilme |
| Sol tık / Sağ tık | Ateş / Nişan |
| `R` / `G` | Yeniden doldur / Bomba at |
| `1` `2` `3` | Ana silah / tabanca / bıçak |
| `E` | C4 kur veya çöz |
| `P` / `Esc` | Duraklat |
| `F8` | Yönetim konsolu |
| `N` / `J` | Sonraki şarkı / müzik aç-kapat |

Dokunmatik cihazlarda sanal joystick ve ateş/nişan/zıplama düğmeleri otomatik görünür.

## Yerel çalıştırma

Depoyu klonlayıp `bilisim-strike` klasörüne girin ve herhangi bir statik sunucuyla açın:

```bash
# Python varsa
python -m http.server 8080

# veya Node.js varsa
npx serve .
```

Ardından `http://localhost:8080` adresine gidin. `index.html` dosyasını doğrudan çift tıklayarak da açabilirsiniz; PeerJS odaları için http(s) önerilir.

## Vercel dağıtımı

1. Depoyu GitHub'a push edin.
2. Vercel → **Add New → Project** → depoyu seçin.
3. **Root Directory** alanını `bilisim-strike` olarak ayarlayın.
4. Framework preset: **Other** (veya boş bırakın). Build command boş, output directory `.` olmalı.
5. **Deploy**. Derleme gerektirmediği için birkaç saniyede yayına alınır.

`vercel.json` dosyası temiz URL ve önbellek başlıklarını ayarlar.

## Yönetim girişi hakkında önemli not

Kullanıcı adı ve parola kaynak kodunda **düz metin tutulmaz**; salt'lanmış FNV-1a özetleri saklanır. Ancak bu **istemci tarafı** bir doğrulamadır ve gerçek güvenlik sağlamaz: kaynak kodu okuyan biri özetleri görüp erişim deneyebilir ya da yerel kodu değiştirebilir. Yönetim yetkilerini gerçekten korumak için giriş ve yetki kontrolünün bir sunucuda (örneğin Vercel Function + veritabanı) yapılması gerekir. Mevcut yapı yalnızca "düz metin şifre göstermeme" ve hafif erişim kontrolü içindir.

## Dosya yapısı

```
bilisim-strike/
├── index.html          Tüm ekranlar, modallar, HUD
├── css/style.css       Tema, menü, HUD, mobil kontroller
├── js/
│   ├── data.js         Silah, skin, karakter, harita ve mod verileri
│   ├── maps.js         Harita oluşturma, çarpışma, görüş kontrolü
│   ├── preview.js      2D menü önizlemeleri
│   ├── audio.js        WebAudio efektleri + müzik yöneticisi
│   ├── game.js         FPS motoru, AI, silah modelleri, efektler
│   ├── bomb.js         C4 modu, bot taktiği, raunt sistemi
│   ├── net.js          PeerJS odaları ve senkronizasyon
│   ├── admin.js        Hash'li yönetim konsolu
│   ├── ui.js           Menü, kartlar, ayarlar, dokunmatik
│   └── main.js         Başlatma
├── vendor/             three.min.js, peerjs.min.js (yerel kopya)
└── assets/logo.png
```
