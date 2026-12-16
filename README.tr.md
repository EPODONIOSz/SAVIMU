<p align="center">
  <img src="brand/banners/readme-banner.png" alt="SAVIMU — Telegram MTProto Proxy Toplayıcı" width="100%">
</p>

<h1 align="center">SAVIMU</h1>

<p align="center"><b>Telegram MTProto proxy toplayıcı.</b><br>Otomatik tarama · gerçek el sıkışma ile canlılık kontrolü · katmanlı puanlama · her 30 dakikada yayın — canlı site, Telegram botu ve Mini App ile birlikte.</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><img alt="canlı site" src="https://img.shields.io/badge/site-live-2B7574?style=flat-square&labelColor=0E2931"></a>
  <img alt="boru hattı" src="https://img.shields.io/badge/pipeline-every%2030%20min-B3182B?style=flat-square&labelColor=0E2931">
  <img alt="canlı proxy" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive&label=alive&color=2B7574&labelColor=0E2931&style=flat-square">
  <img alt="canlılık oranı" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive_rate%25&label=alive%20rate&color=D9A441&labelColor=0E2931&style=flat-square">
  <img alt="kaynaklar" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.sources_ok&label=sources%20ok&color=5FC7C0&labelColor=0E2931&style=flat-square">
  <img alt="diller" src="https://img.shields.io/badge/languages-EN%20%C2%B7%20FA%20%C2%B7%20RU%20%C2%B7%20TR%20%C2%B7%20AR%20%C2%B7%20ZH-E2E2E0?style=flat-square&labelColor=0E2931">
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.fa.md">فارسی</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.tr.md"><b>Türkçe</b></a> ·
  <a href="README.ar.md">العربية</a> ·
  <a href="README.zh.md">中文</a>
</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><b>🌐 Canlı site</b></a> ·
  <a href="https://epodoniosz.github.io/SAVIMU/miniapp.html"><b>📱 Mini App</b></a> ·
  <a href="https://t.me/SAVIMU_vbot"><b>🤖 @SAVIMU_vbot</b></a> ·
  <a href="https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json"><b>📊 stats.json</b></a>
</p>

<p align="center">
  <img src="brand/readme/01-hero.gif" alt="SAVIMU — tek tarama, binlerce canlı proxy" width="100%">
</p>

---

## İçindekiler

- [SAVIMU nedir?](#savimu-nedir)
- [Şu an canlı](#şu-an-canlı)
- [Canlı görünüm](#canlı-görünüm)
- [Katman sistemi](#katman-sistemi)
- [Nasıl çalışır — boru hattı](#nasıl-çalışır--boru-hattı)
- [Telegram botu](#telegram-botu)
- [Mini App](#mini-app)
- [3 adımda bağlan](#3-adımda-bağlan)
- [Kaynaklar](#kaynaklar)
- [Marka kiti](#marka-kiti)
- [Diller](#diller)
- [Depo yapısı](#depo-yapısı)
- [Yol haritası](#yol-haritası)

---

## SAVIMU nedir?

**SAVIMU**, yüzlerce kaynaktan herkese açık Telegram MTProto proxy yapılandırmalarını toplayan, her birini **gerçek MTProto el sıkışması** ile doğrulayan, kalıcı seriler ve karantina ile puanlayan ve hayatta kalanları her 30 dakikada temiz JSON olarak yayınlayan otomatik bir boru hattıdır — kimsenin dokunmasına gerek kalmadan.

Dört yüzü vardır:

| Yüz | Nerede | Ne yapar |
|---|---|---|
| **Boru hattı** | GitHub Actions + `scripts/` | Topla → normalize et → doğrula → puanla → `data` dalına yayınla |
| **Canlı site** | [epodoniosz.github.io/SAVIMU](https://epodoniosz.github.io/SAVIMU/) | Siber-brutalist canlı pano: filtre, arama, kopyala, bağlan |
| **Telegram botu** | [@SAVIMU_vbot](https://t.me/SAVIMU_vbot) | `/best`, satır içi arama, oylar, kaydedilenler, özet, tam yönetici paneli |
| **Mini App** | `/app` veya [miniapp.html](https://epodoniosz.github.io/SAVIMU/miniapp.html) | Podyum, kişisel liste ve yönetici araçları Telegram içinde |

<p align="center"><img src="brand/logo/mark-on-dark.png" alt="SAVIMU işareti" width="96"></p>

## Şu an canlı

Aşağıdaki tüm sayılar doğrudan boru hattının her çalışmada yeniden yazdığı [`data`](../../tree/data) dalından gelir. Sayfanın üstündeki rozetler aynı `stats.json` dosyasını canlı okur.

| Ölçüt | Değer |
|---|---:|
| Kontrol edilen benzersiz aday | **4.997** |
| Canlı proxy (el sıkışma başarılı) | **2.034** |
| Canlılık oranı | **%40,7** |
| Medyan RTT | **661 ms** |
| Sağlıklı kaynak | **580 / 615** |
| Gold · Silver · Bronze | **794 · 1.240 · 0** |
| Karantinada | 2.418 |
| Bu çalışmada kurtarılan | 2 |

> Yazım sırasındaki `data/stats.json` anlık görüntüsü (2026-12-16). Çalışmalar her saatin **:07** ve **:37** dakikalarında olur; canlı sayılar değişir — rozetlere ve [`stats.json`](https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json) dosyasına güvenin.

## Canlı görünüm

Site, marka paletiyle kurulmuş koyu bir siber-brutalist panodur: keskin köşeler, 2 px çerçeveler, sert gölgeler, mono etiketler. Proxyler en hızlıdan başlayarak sıralanır; filtre çipleri (en hızlı / gold / FakeTLS), arama ve tek dokunuşla kopyalama sayfa yenilenmeden çalışır.

<p align="center"><img src="brand/readme/02-live-list.gif" alt="Filtre, arama ve kopyalama ile canlı proxy listesi" width="100%"></p>

- 🔎 Sunucu adına göre **arama**, **FASTEST**, **GOLD**, **FAKETLS** filtreleri
- 📋 Hazır `tg://proxy?...` bağlantısını tek dokunuşla **kopyalama**
- 🔁 Veriler önce sitenin kendisinden (`data/*.json`) okunur, `data` dalı yedektir

## Katman sistemi

Puanlama deterministiktir (`scripts/score.py`) — elle düzenleme yoktur.

| Katman | Kural | Anlamı |
|---|---|---|
| 🥇 **Gold** | Canlı, **seri ≥ 3** ardışık kontrol, **RTT ≤ 600 ms** | Kanıtlanmış hızlı ve kararlı |
| 🥈 **Silver** | Canlı, **seri ≥ 1** | Birden çok çalışmada onaylanmış |
| 🥉 **Bronze** | Canlı, **seri = 0** (ilk başarı) | Yeni keşfedildi, henüz kanıtlanmadı |

- **Seriler**: her başarılı kontrolle artar, başarısızlıkta sıfırlanır.
- **Karantina**: 3 ardışık başarısızlıktan sonra proxy karantinaya alınır ve yayından çıkar — yeniden yanıt verirse karantina otomatik kalkar (**otomatik kurtarma**).
- Eşikler (gold RTT, en az seri, karantina vb.) botun yönetici panelinden düzenlenebilen canlı ayarlardır.

<p align="center"><img src="brand/readme/03-tiers.gif" alt="Gold, Silver ve Bronze katmanları" width="100%"></p>

## Nasıl çalışır — boru hattı

<p align="center"><img src="brand/readme/04-pipeline.gif" alt="Boru hattı: topla, normalize et, doğrula, puanla, yayınla" width="100%"></p>

```mermaid
flowchart LR
    S["615 kaynak<br/>Telegram · GitHub · listeler"] --> C["01 Topla<br/>collector.py"]
    C --> N["02 Normalize<br/>normalize.py"]
    N --> V["03 Doğrula<br/>validate.py"]
    V --> SC["04 Puanla<br/>score.py"]
    SC --> P["05 Yayınla<br/>data dalı"]
    P --> W["Canlı site · Bot · Mini App"]
```

| Aşama | Betik | Ne olur |
|---|---|---|
| **01 Topla** | `scripts/collector.py` | 615 kaynağı paralel tarar → adaylar |
| **02 Normalize** | `scripts/normalize.py` | Ayrıştır, tekrarları at, tek standart kayda dönüştür |
| **03 Doğrula** | `scripts/validate.py` | Her adaya **gerçek MTProto el sıkışması**, RTT ölçümü |
| **04 Puanla** | `scripts/score.py` | Seriler, karantina, otomatik kurtarma, katman (gold/silver/bronze) |
| **05 Yayınla** | iş akışı | `best.json`, `links.json`, `stats.json`, `heartbeat.json`, `sources-health.json` → `data` dalı |

İş akışı `7,37 * * * *` cron ile ([`pipeline.yml`](.github/workflows/pipeline.yml)) her 30 dakikada çalışır ve elle de tetiklenebilir. Ayrı [`heartbeat.yml`](.github/workflows/heartbeat.yml) takılan çalışmaları izler.

## Telegram botu

**[@SAVIMU_vbot](https://t.me/SAVIMU_vbot)** tek bir Cloudflare Worker'dır (`bot/worker.js`): bot, Mini App, web yönetici paneli ve genel veri API'si buradan sunulur.

| Komut | Ne yapar |
|---|---|
| `/start` | Ana menü |
| `/best [gold\|silver\|bronze]` | Sayfalı en iyi canlı proxyler, 👍/👎 oy ve ⭐ kaydet |
| `/my` | Kaydedilen proxyler — ölüler otomatik temizlenir |
| `/status` | Boru hattı durumu: canlı, katmanlar, RTT, karantina/kurtarma, kaynaklar, çalışma yaşı |
| `/subscribe` / `/unsubscribe` | Her gün Tahran saatiyle 24:00'te özet |
| `/lang fa\|en` | Bot dilini değiştir |
| `/app` | Mini App'i aç |
| `/help` | Yardım |
| `/panel` | Yönetici paneli — yalnızca `cfg:admin` kimlikleri |
| `/digest` `/post` `/channel` `/broadcast` `/audit` | Yalnızca yönetici |

**Satır içi arama**: `@SAVIMU_vbot gold faketls` (veya «نقره» ya da sunucu adı) — tek dokunuşla bağlan butonlu en fazla 20 kart.

**Yönetici paneli** (`/panel` bot içinde veya web `/panel`): canlı istatistik, kaynak sağlığı, aboneler, audit kaydı, özet ve kanal kartı, bildirim testi, önbellek temizleme, mesaj tabanlı yayın ve tam ayarlar — boru hattı ayarları (13 gerçek değer), bildirimler, yöneticiler, kullanıcılar, salt okunur KV tarayıcı, ayar dışa/içe aktarma. Ayarlar Ariston yönetici paneliyle birebir aynıdır; iki bot da aynı şekilde yönetilir.

## Mini App

Tek ve kendi kendine yeten bir dosya — [`docs/miniapp.html`](docs/miniapp.html) — GitHub Pages'te bağımsız da çalışır.

<p align="center"><img src="brand/readme/06-miniapp.gif" alt="SAVIMU Mini App — liste, ben ve yönetici sekmeleri" width="100%"></p>

- 🏆 **Liste** — en hızlı proxylerin podyumu, filtre çipleri, arama, kopyalama
- 👤 **Ben** — kaydedilen proxyler, başarılı bağlantılar, kişisel istatistikler
- 🛠️ **Yönetici** — tüm kullanıcılara duyuru, aktif kullanıcı sayacı
- 🌍 Altı dil, tam RTL desteği ve `docs/data/*.json` çevrimdışı yedeği

## 3 adımda bağlan

<p align="center"><img src="brand/readme/05-connect.gif" alt="Üç adımda bağlan: seç, kopyala, Telegram'da aç" width="100%"></p>

1. **Bir proxy seçin** — siteden, bottan veya Mini App'ten.
2. **Bağlantıyı kopyalayın** — hazır `tg://proxy?server=…&port=…&secret=…` bağlantısı.
3. **Telegram'da açın** — *Proxy ekle* → *Bağlan*. Android, iOS ve Masaüstünde çalışır.

Kopyalamadan da olur: bot kartlarındaki tek dokunuşluk **Bağlan** butonu.

## Kaynaklar

`sources.json`, toplayıcının okuduğu tek kaynak kaydıdır.

| Tür | Sayı |
|---|---:|
| Metin doğrulamalı Telegram kanalları | 220 |
| Canlı button-feed Telegram kanalları | 280 |
| GitHub depoları / liste dosyaları | 115 depo · 204 dosya |
| **Toplam kaynak** | **615** |

Her kaynağın sağlığı `sources-health.json` dosyasında izlenir; en güncel sağlıklı sayı üstteki rozette görünür.

## Marka kiti

Palet (`brand/palette.json`, `brand/tokens.css`):

| Renk | Ad | Hex |
|---|---|---|
| ⬛ | Ink | `#0E2931` |
| 🟩 | Teal deep | `#12484C` |
| 🟦 | Teal | `#2B7574` |
| 🟥 | Crimson deep | `#861211` |
| 🟥 | Crimson | `#B3182B` |
| ⬜ | Mist | `#E2E2E0` |
| 🟨 | Gold | `#D9A441` |

<p>
  <img src="brand/logo/mark-on-dark.png" alt="SAVIMU işareti" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/lockup-on-dark.png" alt="SAVIMU logosu" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/bot-profile-1024.png" alt="SAVIMU bot profili" height="72" style="border-radius:50%">
</p>

- Logolar ve profil görselleri: `brand/logo/` · bannerlar: `brand/banners/`
- Marka kuralları: [`brand/BRAND.md`](brand/BRAND.md) · yazı tipleri: Montserrat, Vazirmatn, JetBrains Mono
- Bu README için animasyonlar: `brand/readme/*.gif`

## Diller

Site, bot ve Mini App altı dil konuşur — İngilizce, Farsça, Rusça, Türkçe, Arapça ve Çince; Farsça ve Arapça için RTL desteklenir.

<p align="center"><img src="brand/readme/07-languages.gif" alt="Altı dil: EN, RU, TR, AR, ZH, FA" width="100%"></p>

| Dil | Dosya |
|---|---|
| English | [README.md](README.md) |
| فارسی | [README.fa.md](README.fa.md) |
| Русский | [README.ru.md](README.ru.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| العربية | [README.ar.md](README.ar.md) |
| 中文 | [README.zh.md](README.zh.md) |

## Depo yapısı

```text
SAVIMU/
├── .github/workflows/      pipeline.yml (her 30 dk cron) · heartbeat.yml
├── brand/                  banners/ · gifs/ · logo/ · readme/ · BRAND.md · palette.json · tokens.css
├── bot/                    Cloudflare Worker: bot + Mini App + yönetici paneli
├── docs/                   GitHub Pages sitesi (index.html, miniapp.html, data/)
├── scripts/                collector.py · normalize.py · validate.py · score.py · publish_data.sh
├── sources.json            615 kaynaklık kayıt
└── heartbeat.json          son çalışma sinyali
```

`data` dalı yayınlanan çıktıyı tutar: `best.json`, `links.json`, `stats.json`, `heartbeat.json`, `sources-health.json`.

## Yol haritası

- [x] **Aşama 1–4** — toplayıcı, normalleştirici, gerçek el sıkışmalı doğrulayıcı, puanlayıcı, yayıncı, GitHub Actions cron
- [x] **Aşama 5** — siber-brutalist canlı site, marka kiti, altı dil
- [x] **Aşama 6** — `@SAVIMU_vbot` botu, Mini App, web ve bot içi yönetici paneli, 615 kaynak
- [ ] **Sıradaki** — sıralamada topluluk oyları, daha fazla dil, genel API belgeleri

---

<p align="center">
  <img src="brand/logo/mark-on-dark.png" alt="SAVIMU" width="42"><br>
  <b>SAVIMU</b> — GitHub Actions, GitHub Pages ve Cloudflare Workers ile yapıldı.<br>
  <sub>Sorumlu kullanın; yerel yasalarınıza ve Telegram kurallarına uyun.</sub>
</p>
