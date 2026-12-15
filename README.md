<p align="center">
  <img src="brand/banners/readme-banner.png" alt="SAVIMU — Telegram MTProto Proxy Collector" width="100%">
</p>

# SAVIMU

> **جمع‌آورندهٔ پروکسی MTProto تلگرام** — پایپ‌لاین خودکار جمع‌آوری، اعتبارسنجی و انتشار پروکسی‌های زنده، همراه با صفحهٔ گیت‌هاب، ربات تلگرام و مینی‌اپ.

**SAVIMU — Telegram MTProto Proxy Collector.** Auto-scan, alive-check and publish, with a GitHub Page, a Telegram bot and a Mini App.

![status](https://img.shields.io/badge/status-building-7F0F49) ![phase](https://img.shields.io/badge/phase-1%2F5%20brand%20kit-2B7574) ![platform](https://img.shields.io/badge/run-GitHub%20Pages%20%2B%20Cloudflare%20Workers-0E2931)

---

## نقشهٔ راه (Roadmap)

- [x] **فاز ۱ — برند کیت:** لوگو، پالت رنگی، توکن‌های طراحی، بنرها و فاوآیکون‌ها → [`brand/`](brand/) و [`brand/BRAND.md`](brand/BRAND.md)
- [ ] **فاز ۲ — ریسِرچ منابع:** شناسایی منابع جمع‌آوری/اسکن پروکسی MTProto (لیست‌های عمومی، کانال‌ها، ریپوهای متن‌باز، اسکن رنج IP)
- [ ] **فاز ۳ — پایپ‌لاین:** Collector → Normalizer → Validator (پینگ/تست زنده بودن) → Publisher روی شاخهٔ `data`
- [ ] **فاز ۴ — صفحهٔ گیت‌هاب:** لیست پروکسی‌های زنده با فیلتر و کپی سریع (`/docs`)
- [ ] **فاز ۵ — ربات + مینی‌اپ:** ربات تلگرام و مینی‌اپ روی Cloudflare Workers (KV) با پنل ادمین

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
| `.github/workflows/` | پایپ‌لاین‌های Actions (فاز ۳) |
| `docs/` | صفحهٔ گیت‌هاب (فاز ۴) |
| `bot/` | Worker ربات و مینی‌اپ (فاز ۵) |
| شاخهٔ `data` | خروجی‌های خودکار پایپ‌لاین |

## برند

لوگو، پالت رنگی و توکن‌های طراحی در [برند کیت](brand/BRAND.md) مستند شده‌اند. پالت اصلی: `#0E2931` (Ink)، `#12484C` (Teal 900)، `#2B7574` (Teal 500)، `#861211` (Crimson)، `#E2E2E0` (Mist) — گرادیان لوگو: `#7F0F49 → #2A0857`.
