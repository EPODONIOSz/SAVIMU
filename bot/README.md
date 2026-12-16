# SAVIMU Bot Worker (P6.2)

ربات تلگرام **@SAVIMU_vbot** + سرچ اینلاین + رأی/ذخیره + کارت کانال + مینی‌اپ + **پنل ادمین کامل مثل اریستون** روی Cloudflare Workers.
معماری پورت‌شده از ربات اریستون (D8–D12) با انطباق به دامنهٔ پروکسی SAVIMU.

## معماری

```
Telegram webhook ──▶ Worker (savimu-bot.ariston-vbot.workers.dev)
                       ├── POST /webhook/<secret>   وبهوک (message + callback_query + inline_query)
                       ├── GET  /app                مینی‌اپ (تب فهرست/مال من، رأی، ذخیره، فیلترها)
                       ├── GET  /panel              پنل وب ادمین (تایل‌ها + Audit + کارت کانال + ⚙️ فرم تنظیمات)
                       ├── GET  /api/data           خروجی پایپ‌لاین (کش KV ۱۰ دقیقه + stale fallback + hash هر ردیف)
                       ├── GET  /api/votes?h=…      شمارش رأی به‌صورت batch (عمومی)
                       ├── GET  /api/profile        پروفایل کاربر (initData) — رأی‌ها و ذخیره‌ها
                       ├── GET  /api/favs           فهرست ذخیره‌شده‌ها (با پاک‌سازی مرده‌ها)
                       ├── POST /api/vote          ثبت رأی 👍/👎 (initData)
                       ├── POST /api/fav           toggle ذخیره ⭐ (initData، سقف ۵۰)
                       ├── POST /api/admin/*       overview / broadcast / cache-clear / test-notify / digest-run /
                       │                            channel-card / settings (cfg:bot)
                       ├── cron 30 20 * * * (۲۴:۰۰ تهران) → دایجست + کارت کانال + favDeathScan + lateRunCheck
                       │   ⚠️ سقف ۵ کرونِ پلن رایگان اکانت پر است؛ فعلاً ادمین‌ترگیگر
                       │   (/digest و /post یا دکمه‌های پنل) — scheduled در کد خفته و با آزادشدن جا خودکار فعال می‌شود
                       └── KV (savimu-kv): cache:data(:stale) · subs · user:<id> · fb:<hash> · cfg:bot · cfg:admin ·
                           idx:users · audit:log · pbc:<id> (پیش‌نویس برودکست) · digest:last_sent · ch:card:lastday ·
                           fs:lastday · lr:lastalert

منبع داده: شاخهٔ data — best.json / stats.json / heartbeat.json / sources-health.json
```

## قابلیت‌های P6.0+P6.1 (DNA اریستون)

- **منوی اصلی** با دکمه‌های کال‌بکی (برترین‌ها / وضعیت / مال من / گزارش روزانه / مینی‌اپ / راهنما / زبان)
- **سرچ اینلاین**: `@SAVIMU_vbot gold faketls` یا `نقره` یا متن آزاد سرور — تا ۲۰ کارت با دکمهٔ اتصال، `is_personal`
- **صفحه‌بندی /best** (۳ پروکسی در صفحه، ناوبری ◀️▶️) + هر کارت: دکمهٔ اتصال، **رأی 👍/👎** (زیر هر کارت، به‌روزرسانی زنده) و **⭐ ذخیره**
- **/my** — ذخیره‌شده‌های کاربر؛ هش‌های مرده خودکار حذف و اعلام می‌شوند
- **i18n fa/en** — `/lang en` یا دکمهٔ زبان؛ پیش‌فرض فارسی
- **کارت روزانهٔ کانال** — `/channel @name` (ادمین) + `/post` یا دکمهٔ پنل؛ گارد یک‌بار-در-روز
- **favDeathScan** — هر شب اسکن ذخیره‌شده‌های همهٔ کاربران؛ منقضی‌ها حذف و به کاربر اطلاع داده می‌شود (الگوی Ariston)
- **lateRunCheck** — آستانهٔ قابل تنظیم (`cfg:bot.late_min`، پیش‌فرض ۱۲۰ دقیقه)؛ ادمین‌ها هشدار می‌گیرند (گارد هر ۶ ساعت)
- **Audit log** — شروع/عضویت/رأی/ذخیره/برودکست/کانال/تنظیمات… (سقف ۶۰، TTL ۹۰ روز)
- **P6.1 — پنل ادمین درون‌باتی** (`/panel`): منوی کال‌بکی [📊 آمار زنده][🩺 منابع][👥 مشترکین][🧾 Audit][🌙 دایجست][📺 کارت کانال][🔔 تست اعلان][🧹 کش][📢 برودکست][⚙️ تنظیمات] — هر کال‌بک edit-in-place با دکمهٔ بازگشت
- **P6.1 — فلوی برودکست پیام‌محور**: `📢 برودکست` → بات متن می‌خواهد (`pbc:<id>` TTL ۱۰ دقیقه) → پیام ادمین = پیش‌نمایش + دکمهٔ «✅ ارسال به N مشترکین» → تأیید → ارسال
- **P6.1 — تنظیمات از پنل وب**: فرم ⚙️ (کانال، ساعات سکوت، آستانهٔ ران عقب) → `POST /api/admin/settings` → merge در `cfg:bot`
- **P6.2 — پنل ادمین کامل = اریستون**: مکانیزم `set`/`set_multi` تایپ‌دار (bool/int-محدوده/time/url) با clamp و audit، + endpointهای جدید:
  - `⚙️ تنظیمات پایپ‌لاین` — ۱۳ knob واقعی (سقف RTT طلا، حداقل streak، قرنطینه، ورکرها/تایم‌اوت‌های تست و جمع‌آوری، سقف کاندید…) در `cfg:pipeline`؛ ورکر آن را از `GET /api/pipeline-cfg` (عمومی) به Action می‌دهد و ران بعدی اِعمال می‌کند
  - `🔔 اعلان‌ها` — کلیدهای دایجست/کارت/دیده‌بان (gates واقعی روی dailyDigest/dailyChannelCard/favDeathScan)، سقف اعلان، زمان روزانه، `every_hours`، **وب‌هوک ران جدید** (با هر اسنپ‌شات تازه POST می‌شود، یک‌بار-در-اسنپ‌شات)
  - `👥 مدیرها` — افزودن/حذف admin id (مالک دست‌نشدنی) · `👤 کاربران` — مرور idx:users با جستجو و صفحه‌بندی
  - `🗄 مرورگر KV` (فقط‌خواندنی، prefix-based) · `💾 خروجی/بازیابی تنظیمات` (JSON: bot + pipeline با اعتبارسنجی همنوع)
- **P6.2 — منابع ۶۱۵تایی**: ۲۲۰ کانال متن-وریفای + ۲۸۰ کانال زندهٔ button-feed + ۱۱۵ ریپو/۲۰۴ فایل لیست؛ collector v2 موازی (۱۶ ورکر) و knobها از پنل
- **دستورهای ادمین**: `/digest` `/post` `/channel` `/broadcast <متن>` `/audit` `/panel`

## دستورهای بات

| دستور | کارکرد |
|---|---|
| `/start` | منوی اصلی |
| `/best [gold\|silver\|bronze]` | برترین‌های زنده با رأی/ذخیره و صفحه‌بندی |
| `/my` | پروکسی‌های ذخیره‌شدهٔ من |
| `/status` | وضعیت پایپ‌لاین (زنده، رده‌ها، RTT، قرنطینه/نجات، منابع، سن ران) |
| `/subscribe` / `/unsubscribe` | دایجست روزانه (۲۴:۰۰ تهران) |
| `/lang fa\|en` | زبان |
| `/app` | مینی‌اپ |
| `/help` | راهنما |
| `/panel` | پنل مدیریت — فقط ادمین‌های `cfg:admin` |
| `/digest` `/post` `/channel` `/broadcast` `/audit` | فقط ادمین |

## ادمین‌ها

`cfg:admin = {"admin_ids":[...]}` در KV + `meta:owner`. احراز پنل با `verifyInitData`
دو-حالته (الگوریتم رسمی شامل فیلد `signature`، سپس الگوریتم قدیمی بدون آن) — درس Ariston D6.0.1.

## دیپلوی

درج در CF با REST API (بدون wrangler):

```bash
# metadata: bindings (KV + secret_text BOT_TOKEN/WEBHOOK_SECRET)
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
- وبهوک: `allowed_updates=["message","callback_query","inline_query"]`.

## تست‌ها

`node test_worker.mjs` — ۱۰۷ ادعا: مارکرها و نسخه‌ها، parse اسکریپت inline (تلهٔ escape D8.0.1)،
api/data زنده/قفل + پارس سکرت از داخل link + hash ردیف‌ها، stale fallback،
verify دوگانهٔ initData، وبهوک، subscribe/unsubscribe، دایجست (idempotent + ادمین‌ترگیگر)،
صفحه‌بندی best، رأی/ذخیره با کال‌بک، سرچ اینلاین (fa/en/خالی)، /my + پاک‌سازی مرده‌ها،
APIهای کاربر (profile/fav/vote/votes-batch + auth)، زبان، audit، کارت کانال، تایم‌کویی تهران،
**پنل درون‌باتی** (منو/دنیای ادمین، آمار/مشترکین/کش/تست اعلان، فلوی برودکست پیام‌محور)،
**تنظیمات** (اعتبارسنجی کانال، merge در cfg:bot، wire به lateRunCheck و overview).

## قرارداد

صفر رول‌بک / صفر حذف / additive / fail-safe — وبهوک هرگز throw نمی‌کند، خطای داده = پاسخ stale یا پیام دوستانه.
