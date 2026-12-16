# SAVIMU Bot Worker (P5.0)

ربات تلگرام **@SAVIMU_vbot** + مینی‌اپ + پنل ادمین روی Cloudflare Workers.

## معماری

```
Telegram webhook ──▶ Worker (savimu-bot.ariston-vbot.workers.dev)
                       ├── POST /webhook/<secret>   وبهوک بات (secret_token header)
                       ├── GET  /app                مینی‌اپ (RTL فارسی، پالت برند)
                       ├── GET  /panel              پنل ادمین (initData + cfg:admin)
                       ├── GET  /api/data           خروجی پایپ‌لاین (کش KV ۱۰ دقیقه + stale fallback)
                       ├── GET  /api/stats           خلاصهٔ آمار
                       ├── GET  /health              سلامت سرویس
                       ├── POST /api/admin/*         overview / broadcast / cache-clear / test-notify / digest-run
                       ├── cron 30 20 * * * (۲۴:۰۰ تهران) → دایجست روزانه
                       │   ⚠️ سقف ۵ کرونِ پلن رایگان اکانت پر است؛ دایجست فعلاً ادمین‌ترگیگر است
                       │   (/digest یا دکمهٔ پنل) — scheduled در کد خفته و با آزادشدن جا خودکار فعال می‌شود
                       └── KV (savimu-kv): cache:data · cache:data:stale · subs · cfg:admin · digest:last_sent

منبع داده: شاخهٔ data — best.json / stats.json / heartbeat.json / sources-health.json
```

## دستورهای بات

| دستور | کارکرد |
|---|---|
| `/start` | خوش‌آمد + دکمهٔ مینی‌اپ و گیت‌هاب |
| `/best` | ده پروکسی برتر (طلا) با دکمهٔ اتصال `t.me/proxy` |
| `/status` | وضعیت پایپ‌لاین (زنده، رده‌ها، RTT، منابع، آخرین ران) |
| `/subscribe` | عضویت در دایجست روزانه (هر شب ۲۴:۰۰ تهران) |
| `/unsubscribe` | لغو عضویت |
| `/app` | دکمهٔ باز کردن مینی‌اپ |
| `/panel` | پنل مدیریت — فقط ادمین‌های `cfg:admin` (رد شدن، ID فرستنده را نشان می‌دهد) |
| `/digest` | ارسال دستی دایجست روزانه به مشترکین — فقط ادمین (جای کرون تا آزادشدن سقف) |

## ادمین‌ها

`cfg:admin = {"admin_ids":[...]}` در KV + `meta:owner`. احراز پنل با `verifyInitData`
دو-حالته (الگوریتم رسمی شامل فیلد `signature`، سپس الگوریتم قدیمی بدون آن) — درس Ariston D6.0.1.

## دیپلوی

درج در CF با REST API (بدون wrangler):

```bash
# metadata: bindings (KV + secret_text BOT_TOKEN/WEBHOOK_SECRET) + triggers crons
# پارت: worker.js با filename صریح و content-type application/javascript+module
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT/workers/scripts/savimu-bot" \
  -H "Authorization: Bearer $CF_API_TOKEN" \
  -F "metadata=<meta.json;type=application/json" \
  -F "worker.js=@worker.js;type=application/javascript+module;filename=worker.js"
```

نکات (درس‌های دیپلوی Ariston):
- در آپلودهای بعدی `keep_bindings: ["secret_text"]` برای حفظ سکرت‌ها.
- `filename=worker.js` صریح باشد وگرنه «No such module».
- فعال‌سازی workers.dev: `POST /workers/scripts/savimu-bot/subdomain {"enabled":true}`.

## تست‌ها

`node test_worker.mjs` — ۴۵ ادعا: مارکرها، parse اسکریپت inline (تلهٔ escape D8.0.1)،
api/data زنده/قفل + پارس سکرت از داخل link (فرم best.json)، stale fallback،
verify دوگانهٔ initData (رسمی/legacy/دست‌کاری/غیرادمین)،
وبهوک (سکرت غلط/دستور ناشناس)، subscribe/unsubscribe، دایجست (ارسال + idempotent + ادمین‌ترگیگر).

## قرارداد

صفر رول‌بک / صفر حذف / additive / fail-safe — وبهوک هرگز throw نمی‌کند، خطای داده = پاسخ stale یا پیام دوستانه.
