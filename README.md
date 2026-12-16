<p align="center">
  <img src="brand/banners/readme-banner.png" alt="SAVIMU — Telegram MTProto Proxy Collector" width="100%">
</p>

# SAVIMU

> **جمع‌آورندهٔ پروکسی MTProto تلگرام** — پایپ‌لاین خودکار جمع‌آوری، اعتبارسنجی و انتشار پروکسی‌های زنده، همراه با صفحهٔ گیت‌هاب، ربات تلگرام و مینی‌اپ.

**SAVIMU — Telegram MTProto Proxy Collector.** Auto-scan, alive-check and publish, with a GitHub Page, a Telegram bot and a Mini App.

![status](https://img.shields.io/badge/status-live%20site%20%2B%20pipeline-2B7574) ![phase](https://img.shields.io/badge/phase-5%20editorial%20site-2B7574) ![platform](https://img.shields.io/badge/run-GitHub%20Actions%20%2B%20Pages%20%2B%20Workers-0E2931)

---

## روایت اسکرولی (نسخهٔ فعلی سایت)

صفحهٔ سایت به یک روایت ادیتوریال تیره تبدیل شده است — هر فصل یک پنل مجزا با ریویل اسکرولی، تایپ غولپیکر و شمارهٔ فصل:

- **هیرو** — تایپ غولپیکر «MTProto» روی زمینهٔ مرکب با گرین فیلم و نوار پیشرفت خواندن
- **فصل ۰.۰۱ — دستور کار:** چهار گام خط تولید (جمع‌آوری → هندشیک → امتیاز/رده → انتشار روی شاخهٔ `data`)
- **فصل ۰.۰۲ — نمای زنده:** آمار آخرین اسکن + فهرست پروکسی‌های زنده با فیلتر (سریع‌ترین‌ها/طلا/فیک‌تی‌ال‌اس)، جستجو، کپی و اتصال یک‌کلیکی؛ با حالت‌های بارگذاری، خالی و خطا (با دکمهٔ تلاش دوباره)
- **فصل ۰.۰۳ — اتصال:** سه قدم تا اتصال + پیوندهای داده
- **فصل ۰.۰۴ — برند:** پالت رسمی و لوگو از همین کیت
- **پایان:** ممنون که تا آخرِ اسکرول آمدید

طراحی از پالت رسمی برند (`#0E2931`، `#12484C`، `#2B7574`، `#861211`، `#E2E2E0`) و فونت‌های سلف‌هاست (Vazirmatn، Montserrat، JetBrains Mono، Instrument Serif) استفاده می‌کند و داده را مستقیم از شاخهٔ `data` می‌خواند.

---

## نقشهٔ راه (Roadmap)

- [x] **فاز ۱ — برند کیت:** لوگو، پالت رنگی، توکن‌های طراحی، بنرها و فاوآیکون‌ها → [`brand/`](brand/) و [`brand/BRAND.md`](brand/BRAND.md)
- [x] **فاز ۲ — ریسِرچ منابع:** منابع جمع‌آوری، فرمت لینک/سکرت‌ها و موتور اعتبارسنجی → چکیدهٔ کامل در [`docs/PIPELINE.md`](docs/PIPELINE.md)
- [x] **فاز ۳ — پایپ‌لاین:** Collector → Normalizer → Validator (دست‌دادن واقعی MTProto) → Publisher روی شاخهٔ `data`، اجرای هر ۳۰ دقیقه → [`docs/PIPELINE.md`](docs/PIPELINE.md)
- [x] **فاز ۴ — صفحهٔ گیت‌هاب:** لیست زنده با فیلتر لایه/نوع، جستجو، کپی و اتصال یک‌کلیکی → **https://epodoniosz.github.io/SAVIMU/**
- [x] **فاز ۵ — ربات + مینی‌اپ:** [@SAVIMU_vbot](https://t.me/SAVIMU_vbot) — بات (`/best` `/status` `/subscribe`)، مینی‌اپ و پنل ادمین روی Cloudflare Workers (KV) + دایجست روزانه

## معماری هدف (مشابه خط تولید Ariston)

```
[Collector]  منابع عمومی + اسکن  →  raw
[Normalizer] پاک‌سازی + یکسان‌سازی فرمت  →  normalized
[Validator]  تست زنده‌بودن + پینگ  →  validated
[Publisher]  انتشار JSON/YAML روی شاخهٔ data  →  صفحهٔ گیت‌هاب
[Bot + Mini App]  مصرف از شاخهٔ data + KV  →  کاربر نهایی
```

## ساختار مخزن

| مسیر | نقش |
| --- | --- |
| `brand/` | برند کیت رسمی — [راهنمای برند](brand/BRAND.md) |
| `sources.json` | پیکربندی منابع جمع‌آوری (کانال‌ها، ریپوها، APIها) |
| `scripts/` | پایپ‌لاین: collector، normalize، validate، score، publish |
| `.github/workflows/pipeline.yml` | گردش‌کار Actions — cron هر ۳۰ دقیقه + اجرای دستی |
| `docs/` | [`PIPELINE.md`](docs/PIPELINE.md) سند پایپ‌لاین + [سایت زنده](https://epodoniosz.github.io/SAVIMU/) — روایت اسکرولی |
| `bot/` | Worker ربات و مینی‌اپ (فاز ۵) |
| شاخهٔ `data` | خروجی‌های خودکار پایپ‌لاین (links، tiers، stats، heartbeat) |

## برند

لوگو، پالت رنگی و توکن‌های طراحی در [برند کیت](brand/BRAND.md) مستند شده‌اند. پالت اصلی: `#0E2931` (Ink)، `#12484C` (Teal 900)، `#2B7574` (Teal 500)، `#861211` (Crimson)، `#E2E2E0` (Mist) — گرادیان لوگو: `#7F0F49 → #2A0857`.
