<p align="center">
  <img src="brand/banners/readme-banner.png" alt="SAVIMU — جمع‌آور پروکسی MTProto تلگرام" width="100%">
</p>

<h1 align="center" dir="rtl">SAVIMU</h1>

<p align="center" dir="rtl"><b>جمع‌آور خودکار پروکسی‌های MTProto تلگرام.</b><br>اسکن خودکار · بررسی زنده با هندشیک واقعی · رتبه‌بندی سطح‌بندی‌شده · انتشار هر ۳۰ دقیقه — همراه با سایت زنده، ربات تلگرام و مینی‌اپ.</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><img alt="سایت زنده" src="https://img.shields.io/badge/site-live-2B7574?style=flat-square&labelColor=0E2931"></a>
  <img alt="پایپ‌لاین" src="https://img.shields.io/badge/pipeline-every%2030%20min-B3182B?style=flat-square&labelColor=0E2931">
  <img alt="پروکسی زنده" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive&label=alive&color=2B7574&labelColor=0E2931&style=flat-square">
  <img alt="نرخ زنده" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive_rate%25&label=alive%20rate&color=D9A441&labelColor=0E2931&style=flat-square">
  <img alt="سطح طلا" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.tier_counts.gold&label=gold&color=D9A441&labelColor=0E2931&style=flat-square">
  <img alt="منابع" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.sources_ok&label=sources%20ok&color=5FC7C0&labelColor=0E2931&style=flat-square">
  <img alt="زبان‌ها" src="https://img.shields.io/badge/languages-EN%20%C2%B7%20FA%20%C2%B7%20RU%20%C2%B7%20TR%20%C2%B7%20AR%20%C2%B7%20ZH-E2E2E0?style=flat-square&labelColor=0E2931">
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.fa.md"><b>فارسی</b></a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.tr.md">Türkçe</a> ·
  <a href="README.ar.md">العربية</a> ·
  <a href="README.zh.md">中文</a>
</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><b>🌐 سایت زنده</b></a> ·
  <a href="https://epodoniosz.github.io/SAVIMU/miniapp.html"><b>📱 مینی‌اپ</b></a> ·
  <a href="https://t.me/SAVIMU_vbot"><b>🤖 ‎@SAVIMU_vbot</b></a> ·
  <a href="https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json"><b>📊 stats.json</b></a>
</p>

<p align="center">
  <img src="brand/readme/01-hero.gif" alt="SAVIMU — یک اسکن، هزاران پروکسی زنده" width="100%">
</p>

---

## فهرست

- [SAVIMU چیست؟](#savimu-چیست)
- [همین حالا زنده](#همین-حالا-زنده)
- [نمای زنده](#نمای-زنده)
- [سیستم سطح‌بندی](#سیستم-سطح‌بندی)
- [نحوهٔ کار — پایپ‌لاین](#نحوهٔ-کار--پایپ‌لاین)
- [ربات تلگرام](#ربات-تلگرام)
- [مینی‌اپ](#مینی‌اپ)
- [اتصال در ۳ مرحله](#اتصال-در-۳-مرحله)
- [منابع](#منابع)
- [کیت برند](#کیت-برند)
- [زبان‌ها](#زبان‌ها)
- [ساختار مخزن](#ساختار-مخزن)
- [نقشهٔ راه](#نقشهٔ-راه)

---

## SAVIMU چیست؟

**SAVIMU** یک پایپ‌لاین خودکار است که کانفیگ‌های عمومی پروکسی MTProto تلگرام را از صدها منبع جمع می‌کند، تک‌تک آن‌ها را با **هندشیک واقعی MTProto** آزمایش می‌کند، با استریک‌های پیوسته و قرنطینه امتیاز می‌دهد و بازمانده‌ها را هر ۳۰ دقیقه به‌صورت JSON تمیز منتشر می‌کند — بدون دخالت دستی.

این پروژه چهار چهره دارد:

| چهره | کجا | چه می‌کند |
|---|---|---|
| **پایپ‌لاین** | GitHub Actions + `scripts/` | جمع‌آوری ← نرمال‌سازی ← اعتبارسنجی ← امتیازدهی ← انتشار در شاخهٔ `data` |
| **سایت زنده** | [epodoniosz.github.io/SAVIMU](https://epodoniosz.github.io/SAVIMU/) | تابلوی زندهٔ سایبر-بروتالیسم: فیلتر، جست‌وجو، کپی، اتصال |
| **ربات تلگرام** | [@SAVIMU_vbot](https://t.me/SAVIMU_vbot) | ‎`/best`، جست‌وجوی اینلاین، رأی، ذخیره‌شده‌ها، دایجست و پنل کامل ادمین |
| **مینی‌اپ** | ‎`/app` یا [miniapp.html](https://epodoniosz.github.io/SAVIMU/miniapp.html) | سکوی برترین‌ها، لیست شخصی و ابزارهای ادمین داخل تلگرام |

<p align="center"><img src="brand/logo/mark-on-dark.png" alt="نشان SAVIMU" width="96"></p>

## همین حالا زنده

همهٔ اعداد زیر مستقیماً از شاخهٔ [`data`](../../tree/data) می‌آیند که پایپ‌لاین در هر اجرا بازنویسی می‌کند. نشان‌های بالای صفحه همین `stats.json` را به‌صورت زنده می‌خوانند.

| شاخص | مقدار |
|---|---:|
| کاندیداهای یکتای بررسی‌شده | **۴٬۹۹۷** |
| پروکسی‌های زنده (هندشیک موفق) | **۲٬۰۳۴** |
| نرخ زنده‌بودن | **۴۰٫۷٪** |
| میانهٔ RTT | **۶۶۱ میلی‌ثانیه** |
| منابع سالم | **۵۸۰ از ۶۱۵** |
| طلا · نقره · برنز | **۷۹۴ · ۱٬۲۴۰ · ۰** |
| قرنطینه‌شده (شکست‌های پی‌درپی) | ۲٬۴۱۸ |
| نجات‌یافته در این اجرا | ۲ |

> عکس لحظه‌ای از `data/stats.json` در زمان نگارش (۲۰۲۶-۱۲-۱۶). اجراها هر ساعت در دقیقه‌های **:۰۷** و **:۳۷** انجام می‌شوند؛ پس اعداد زنده تغییر می‌کنند — به نشان‌ها و [`stats.json`](https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json) اعتماد کنید.

## نمای زنده

سایت یک تابلوی تیرهٔ سایبر-بروتالیسم بر پالت برند است: گوشه‌های تیز، قاب‌های ۲ پیکسلی، سایه‌های سخت، برچسب‌های مونو. پروکسی‌ها از سریع‌ترین مرتب می‌شوند؛ چیپ‌های فیلتر (سریع‌ترین / طلا / FakeTLS)، جست‌وجو و کپی تک‌ضربه‌ای بدون بارگذاری مجدد کار می‌کنند.

<p align="center"><img src="brand/readme/02-live-list.gif" alt="لیست زندهٔ پروکسی‌ها با فیلتر، جست‌وجو و کپی" width="100%"></p>

- 🔎 **جست‌وجو** بر اساس نام سرور، فیلتر بر اساس **سریع‌ترین**، **طلا** یا **FAKETLS**
- 📋 **کپی** پیوند آمادهٔ `tg://proxy?...` با یک ضربه
- 🔁 داده اول از خود سایت (`data/*.json`) خوانده می‌شود و شاخهٔ `data` در گیت‌هاب پشتیبان است

## سیستم سطح‌بندی

امتیازدهی قطعی و الگوریتمی است (`scripts/score.py`) — بدون ویرایش دستی و بدون پارتی‌بازی.

| سطح | قانون | معنا |
|---|---|---|
| 🥇 **طلا** | زنده، **استریک ≥ ۳** بررسی پیوسته، **RTT ≤ ۶۰۰ میلی‌ثانیه** | سریع و پایدارِ اثبات‌شده |
| 🥈 **نقره** | زنده، **استریک ≥ ۱** | در اجراهای متعدد تأیید شده |
| 🥉 **برنز** | زنده، **استریک = ۰** (اولین موفقیت) | تازه کشف‌شده، هنوز اثبات‌نشده |

- **استریک پیوسته**: با هر بررسی موفق زیاد و با هر شکست صفر می‌شود.
- **قرنطینه**: پس از ۳ شکست پی‌درپی، پروکسی قرنطینه می‌شود و دیگر منتشر نمی‌شود — اگر باز هم پاسخ دهد، قرنطینه خودکار برداشته می‌شود (**نجات خودکار**).
- آستانه‌ها (RTT طلا، حداقل استریک، قرنطینه و…) تنظیمات زنده‌ای هستند که از پنل ادمین ربات قابل تغییرند.

<p align="center"><img src="brand/readme/03-tiers.gif" alt="سطح‌های طلا، نقره و برنز" width="100%"></p>

## نحوهٔ کار — پایپ‌لاین

<p align="center"><img src="brand/readme/04-pipeline.gif" alt="پایپ‌لاین: جمع‌آوری، نرمال‌سازی، اعتبارسنجی، امتیازدهی، انتشار" width="100%"></p>

```mermaid
flowchart LR
    S["۶۱۵ منبع<br/>تلگرام · گیت‌هاب · لیست‌ها"] --> C["۰۱ جمع‌آوری<br/>collector.py"]
    C --> N["۰۲ نرمال‌سازی<br/>normalize.py"]
    N --> V["۰۳ اعتبارسنجی<br/>validate.py"]
    V --> SC["۰۴ امتیازدهی<br/>score.py"]
    SC --> P["۰۵ انتشار<br/>شاخهٔ data"]
    P --> W["سایت زنده · ربات · مینی‌اپ"]
```

| مرحله | اسکریپت | چه اتفاقی می‌افتد |
|---|---|---|
| **۰۱ جمع‌آوری** | `scripts/collector.py` | خزش موازی ۶۱۵ منبع (کانال‌ها، مخازن، لیست‌ها) ← کاندیداها |
| **۰۲ نرمال‌سازی** | `scripts/normalize.py` | تجزیه، حذف تکراری و تبدیل هر کانفیگ به یک رکورد استاندارد |
| **۰۳ اعتبارسنجی** | `scripts/validate.py` | **هندشیک واقعی MTProto** با هر کاندیدا و اندازه‌گیری RTT |
| **۰۴ امتیازدهی** | `scripts/score.py` | استریک، قرنطینه، نجات خودکار و تعیین سطح (طلا / نقره / برنز) |
| **۰۵ انتشار** | ورک‌فلو | نوشتن `best.json`، `links.json`، `stats.json`، `heartbeat.json` و `sources-health.json` در شاخهٔ `data` |

ورک‌فلو با کرون `7,37 * * * *` هر ۳۰ دقیقه اجرا می‌شود ([`pipeline.yml`](.github/workflows/pipeline.yml)) و دستی هم قابل اجراست. ورک‌فلوی جداگانهٔ [`heartbeat.yml`](.github/workflows/heartbeat.yml) مراقب اجراهای متوقف‌شده است.

## ربات تلگرام

**[@SAVIMU_vbot](https://t.me/SAVIMU_vbot)** یک Cloudflare Worker است (`bot/worker.js`) که ربات، مینی‌اپ، پنل وب ادمین و API عمومی داده را یک‌جا سرو می‌کند.

| دستور | کارکرد |
|---|---|
| `/start` | منوی اصلی (دکمه‌های کال‌بکی) |
| `/best [gold\|silver\|bronze]` | برترین پروکسی‌های زنده با صفحه‌بندی، رأی 👍/👎 و ذخیرهٔ ⭐ |
| `/my` | پروکسی‌های ذخیره‌شدهٔ شما — مرده‌ها خودکار پاک می‌شوند |
| `/status` | وضعیت پایپ‌لاین: زنده‌ها، سطح‌ها، RTT، قرنطینه/نجات، منابع، سن اجرا |
| `/subscribe` / `/unsubscribe` | دایجست روزانه ساعت ۲۴:۰۰ به وقت تهران |
| `/lang fa\|en` | تغییر زبان ربات |
| `/app` | باز کردن مینی‌اپ |
| `/help` | راهنما |
| `/panel` | پنل ادمین — فقط برای شناسه‌های داخل `cfg:admin` |
| `/digest` `/post` `/channel` `/broadcast` `/audit` | فقط ادمین |

**جست‌وجوی اینلاین** در همه‌جای تلگرام: `@SAVIMU_vbot gold faketls` (یا «نقره» یا نام سرور) تا ۲۰ کارت با دکمهٔ اتصال یک‌ضربه‌ای.

**پنل ادمین** (`/panel` در ربات یا `/panel` وب): آمار زنده، سلامت منابع، مشترکین، لاگ Audit، دایجست و کارت کانال، تست اعلان، پاک‌سازی کش، برودکست پیام‌محور و تنظیمات کامل — تنظیمات پایپ‌لاین (۱۳ مقدار واقعی که در اجرای بعدی اعمال می‌شود)، اعلان‌ها، مدیرها، کاربران، مرورگر فقط‌خواندنی KV و خروجی/بازیابی تنظیمات. تنظیمات دقیقاً مثل پنل ادمین اریستون است تا مدیریت هر دو ربات یکسان باشد.

## مینی‌اپ

یک فایل تک‌تکه و خودبسنده — [`docs/miniapp.html`](docs/miniapp.html) — که به‌تنهایی روی GitHub Pages هم اجرا می‌شود.

<p align="center"><img src="brand/readme/06-miniapp.gif" alt="مینی‌اپ SAVIMU — تب‌های لیست، من و ادمین" width="100%"></p>

- 🏆 **لیست** — سکوی سریع‌ترین پروکسی‌ها، چیپ‌های فیلتر، جست‌وجو و کپی
- 👤 **من** — پروکسی‌های ذخیره‌شده، اتصال‌های موفق و آمار شخصی
- 🛠️ **ادمین** — پیام همگانی به همهٔ کاربران و شمارندهٔ کاربران فعال
- 🌍 شش زبان با پشتیبانی کامل RTL و دادهٔ جایگزین آفلاین از `docs/data/*.json`

## اتصال در ۳ مرحله

<p align="center"><img src="brand/readme/05-connect.gif" alt="اتصال در سه مرحله: انتخاب، کپی، باز کردن در تلگرام" width="100%"></p>

1. **انتخاب پروکسی** — از سایت، ربات یا مینی‌اپ.
2. **کپی پیوند** — یک پیوند آمادهٔ `tg://proxy?server=…&port=…&secret=…`.
3. **باز کردن در تلگرام** — *افزودن پروکسی* ← *اتصال*. روی اندروید، iOS و دسکتاپ کار می‌کند.

یا کپی را رد کنید: هر کارت ربات دکمهٔ **اتصال** یک‌ضربه‌ای دارد.

## منابع

`sources.json` تنها دفتر ثبت منابعی است که جمع‌آور می‌خواند.

| نوع | تعداد |
|---|---:|
| کانال‌های تلگرامی متن‌تأییدشده | ۲۲۰ |
| کانال‌های تلگرامی زندهٔ button-feed | ۲۸۰ |
| مخازن گیت‌هاب / فایل‌های لیست | ۱۱۵ مخزن · ۲۰۴ فایل |
| **مجموع منابع** | **۶۱۵** |

سلامت هر منبع در هر اجرا در `sources-health.json` ثبت می‌شود؛ آخرین تعداد سالم در نشان بالای صفحه به‌صورت زنده دیده می‌شود.

## کیت برند

پالت (`brand/palette.json`، `brand/tokens.css`):

| رنگ | نام | کد |
|---|---|---|
| ⬛ | Ink | `#0E2931` |
| 🟩 | Teal deep | `#12484C` |
| 🟦 | Teal | `#2B7574` |
| 🟥 | Crimson deep | `#861211` |
| 🟥 | Crimson | `#B3182B` |
| ⬜ | Mist | `#E2E2E0` |
| 🟨 | Gold | `#D9A441` |

<p>
  <img src="brand/logo/mark-on-dark.png" alt="نشان SAVIMU روی پس‌زمینهٔ تیره" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/lockup-on-dark.png" alt="لوگوتایپ SAVIMU" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/bot-profile-1024.png" alt="پروفایل ربات SAVIMU" height="72" style="border-radius:50%">
</p>

- لوگوها و تصویر پروفایل: `brand/logo/` (نشان، لاک‌آپ‌ها، پروفایل ربات ۵۱۲/۱۰۲۴/۲۰۴۸ و چهار ایدهٔ پروفایل)
- بنرها: `brand/banners/` (شبکه‌های اجتماعی گیت‌هاب، OG و بنر README)
- قواعد برند: [`brand/BRAND.md`](brand/BRAND.md) · فونت‌ها: Montserrat، Vazirmatn، JetBrains Mono (میزبانی‌شده در `docs/assets/fonts/`)
- دارایی‌های متحرک این README: `brand/readme/*.gif`

## زبان‌ها

سایت، ربات و مینی‌اپ شش زبان دارند — انگلیسی، فارسی، روسی، ترکی، عربی و چینی — و RTL برای فارسی و عربی پشتیبانی می‌شود.

<p align="center"><img src="brand/readme/07-languages.gif" alt="شش زبان: EN, RU, TR, AR, ZH, FA" width="100%"></p>

این README به هر شش زبان موجود است:

| زبان | فایل |
|---|---|
| English | [README.md](README.md) |
| فارسی | [README.fa.md](README.fa.md) |
| Русский | [README.ru.md](README.ru.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| العربية | [README.ar.md](README.ar.md) |
| 中文 | [README.zh.md](README.zh.md) |

## ساختار مخزن

```text
SAVIMU/
├── .github/workflows/      pipeline.yml (کرون هر ۳۰ دقیقه) · heartbeat.yml
├── brand/
│   ├── banners/            بنرهای شبکه‌های اجتماعی، OG و README
│   ├── gifs/               گیف‌های خوش‌آمدگویی
│   ├── logo/               نشان، لاک‌آپ‌ها، پروفایل ربات
│   ├── readme/             گیف‌های بخش‌های همین README
│   ├── BRAND.md · palette.json · tokens.css
├── bot/                    Cloudflare Worker: ربات + مینی‌اپ + پنل ادمین
├── docs/                   سایت GitHub Pages (index.html، miniapp.html، data/)
├── scripts/                collector.py · normalize.py · validate.py · score.py · publish_data.sh
├── sources.json            دفتر ۶۱۵ منبع
└── heartbeat.json          آخرین ضربان اجرا
```

شاخهٔ `data` خروجی منتشرشده را نگه می‌دارد: `best.json`، `links.json`، `stats.json`، `heartbeat.json`، `sources-health.json`.

## نقشهٔ راه

- [x] **فاز ۱–۴** — جمع‌آور، نرمال‌ساز، اعتبارسنج با هندشیک واقعی، امتیازدهنده، ناشر و کرون GitHub Actions
- [x] **فاز ۵** — سایت زندهٔ سایبر-بروتالیسم، کیت برند، شش زبان
- [x] **فاز ۶** — ربات تلگرام `@SAVIMU_vbot`، مینی‌اپ، پنل ادمین وب و درون‌ربات، ۶۱۵ منبع
- [ ] **بعدی** — رأی کاربران در رتبه‌بندی، زبان‌های بیشتر، مستندات API عمومی

---

<p align="center">
  <img src="brand/logo/mark-on-dark.png" alt="SAVIMU" width="42"><br>
  <b>SAVIMU</b> — ساخته‌شده با GitHub Actions، GitHub Pages و Cloudflare Workers.<br>
  <sub>مسئولانه استفاده کنید و قوانین محلی و شرایط تلگرام را رعایت کنید.</sub>
</p>
