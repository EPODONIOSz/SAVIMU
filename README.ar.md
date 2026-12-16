<p align="center">
  <img src="brand/banners/readme-banner.png" alt="SAVIMU — جامع بروكسي MTProto لتليجرام" width="100%">
</p>

<h1 align="center">SAVIMU</h1>

<p align="center" dir="rtl"><b>جامع بروكسي MTProto لتليجرام.</b><br>فحص تلقائي · تحقق حي بمصافحة حقيقية · تقييم متدرّج · نشر كل ٣٠ دقيقة — مع موقع حي وبوت تليجرام وتطبيق مصغّر.</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><img alt="الموقع الحي" src="https://img.shields.io/badge/site-live-2B7574?style=flat-square&labelColor=0E2931"></a>
  <img alt="خط الأنابيب" src="https://img.shields.io/badge/pipeline-every%2030%20min-B3182B?style=flat-square&labelColor=0E2931">
  <img alt="بروكسي حي" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive&label=alive&color=2B7574&labelColor=0E2931&style=flat-square">
  <img alt="نسبة الحياة" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive_rate%25&label=alive%20rate&color=D9A441&labelColor=0E2931&style=flat-square">
  <img alt="المصادر" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.sources_ok&label=sources%20ok&color=5FC7C0&labelColor=0E2931&style=flat-square">
  <img alt="اللغات" src="https://img.shields.io/badge/languages-EN%20%C2%B7%20FA%20%C2%B7%20RU%20%C2%B7%20TR%20%C2%B7%20AR%20%C2%B7%20ZH-E2E2E0?style=flat-square&labelColor=0E2931">
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.fa.md">فارسی</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.tr.md">Türkçe</a> ·
  <a href="README.ar.md"><b>العربية</b></a> ·
  <a href="README.zh.md">中文</a>
</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><b>🌐 الموقع الحي</b></a> ·
  <a href="https://epodoniosz.github.io/SAVIMU/miniapp.html"><b>📱 التطبيق المصغّر</b></a> ·
  <a href="https://t.me/SAVIMU_vbot"><b>🤖 @SAVIMU_vbot</b></a> ·
  <a href="https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json"><b>📊 stats.json</b></a>
</p>

<p align="center">
  <img src="brand/readme/01-hero.gif" alt="SAVIMU — فحص واحد وآلاف البروكسيات الحية" width="100%">
</p>

---

## المحتويات

- [ما هو SAVIMU؟](#ما-هو-savimu)
- [حي الآن](#حي-الآن)
- [العرض الحي](#العرض-الحي)
- [نظام الفئات](#نظام-الفئات)
- [كيف يعمل — خط الأنابيب](#كيف-يعمل--خط-الأنابيب)
- [بوت تليجرام](#بوت-تليجرام)
- [التطبيق المصغّر](#التطبيق-المصغّر)
- [الاتصال في ٣ خطوات](#الاتصال-في-٣-خطوات)
- [المصادر](#المصادر)
- [هوية العلامة](#هوية-العلامة)
- [اللغات](#اللغات)
- [بنية المستودع](#بنية-المستودع)
- [خارطة الطريق](#خارطة-الطريق)

---

## ما هو SAVIMU؟

**SAVIMU** خط أنابيب آلي يجمع إعدادات بروكسي MTProto العامة لتليجرام من مئات المصادر، ويتحقق من كل واحد منها بـ**مصافحة MTProto حقيقية**، ويقيّمها بسلاسل نجاح متتالية وحَجْر صحي، ثم ينشر الناجين بصيغة JSON نظيفة كل ٣٠ دقيقة — دون تدخل يدوي.

يقدّم المشروع أربعة أوجه:

| الوجه | المكان | الوظيفة |
|---|---|---|
| **خط الأنابيب** | GitHub Actions + `scripts/` | جمع ← تطبيع ← تحقق ← تقييم ← نشر إلى فرع `data` |
| **الموقع الحي** | [epodoniosz.github.io/SAVIMU](https://epodoniosz.github.io/SAVIMU/) | لوحة سايبر-بروتالية: تصفية، بحث، نسخ، اتصال |
| **بوت تليجرام** | [@SAVIMU_vbot](https://t.me/SAVIMU_vbot) | ‏`/best`، بحث مضمّن، تصويت، المحفوظات، ملخص يومي، ولوحة إدارة كاملة |
| **التطبيق المصغّر** | ‏`/app` أو [miniapp.html](https://epodoniosz.github.io/SAVIMU/miniapp.html) | منصة الصدارة وقائمتك الشخصية وأدوات الإدارة داخل تليجرام |

<p align="center"><img src="brand/logo/mark-on-dark.png" alt="شعار SAVIMU" width="96"></p>

## حي الآن

كل الأرقام أدناه تأتي مباشرة من فرع [`data`](../../tree/data) الذي يعيد خط الأنابيب كتابته في كل تشغيل. الشارات أعلى الصفحة تقرأ ملف `stats.json` نفسه مباشرة.

| المؤشر | القيمة |
|---|---:|
| مرشحون فريدون تم فحصهم | **٤٬٩٩٧** |
| بروكسيات حية (نجحت المصافحة) | **٢٬٠٣٤** |
| نسبة الحياة | **٤٠٫٧٪** |
| وسيط زمن الاستجابة | **٦٦١ مللي ثانية** |
| مصادر سليمة | **٥٨٠ من ٦١٥** |
| ذهبي · فضي · برونزي | **٧٩٤ · ١٬٢٤٠ · ٠** |
| قيد الحجر (فشل متكرر) | ٢٬٤١٨ |
| أُنقذ في هذا التشغيل | ٢ |

> لقطة من `data/stats.json` وقت الكتابة (٢٠٢٦-١٢-١٦). التشغيلات في الدقيقتين **:٠٧** و**:٣٧** من كل ساعة، لذا تتغير الأرقام الحية — اعتمد على الشارات و[`stats.json`](https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json).

## العرض الحي

الموقع لوحة داكنة بأسلوب السايبر-بروتالية على لوحة ألوان العلامة: زوايا حادة، إطارات ٢ بكسل، ظلال صلبة، تسميات أحادية. تُرتَّب البروكسيات من الأسرع؛ رقاقات التصفية (الأسرع / ذهبي / FakeTLS) والبحث والنسخ بلمسة واحدة تعمل دون إعادة تحميل.

<p align="center"><img src="brand/readme/02-live-list.gif" alt="قائمة البروكسيات الحية مع التصفية والبحث والنسخ" width="100%"></p>

- 🔎 **بحث** باسم الخادم، وتصفية حسب **الأسرع** أو **ذهبي** أو **FAKETLS**
- 📋 **نسخ** رابط `tg://proxy?...` جاهز بلمسة واحدة
- 🔁 تُقرأ البيانات أولًا من الموقع نفسه (`data/*.json`) وفرع `data` احتياطي

## نظام الفئات

التقييم حتمي (`scripts/score.py`) — بلا تعديل يدوي.

| الفئة | القاعدة | المعنى |
|---|---|---|
| 🥇 **ذهبي** | حي، **سلسلة ≥ ٣** فحوصات متتالية، **RTT ≤ ٦٠٠ مللي ثانية** | سريع ومستقر بإثبات |
| 🥈 **فضي** | حي، **سلسلة ≥ ١** | مؤكَّد عبر عدة تشغيلات |
| 🥉 **برونزي** | حي، **سلسلة = ٠** (أول نجاح) | مكتشف حديثًا ولم يُثبَت بعد |

- **السلاسل**: تزداد مع كل فحص ناجح وتُصفَّر عند أي فشل.
- **الحجر الصحي**: بعد ٣ إخفاقات متتالية يُحجَب البروكسي من النشر — وإذا استجاب مجددًا يُرفع الحجر تلقائيًا (**إنقاذ تلقائي**).
- العتبات (RTT الذهبي، الحد الأدنى للسلسلة، الحجر…) إعدادات حية تُعدَّل من لوحة إدارة البوت.

<p align="center"><img src="brand/readme/03-tiers.gif" alt="فئات ذهبي وفضي وبرونزي" width="100%"></p>

## كيف يعمل — خط الأنابيب

<p align="center"><img src="brand/readme/04-pipeline.gif" alt="خط الأنابيب: جمع، تطبيع، تحقق، تقييم، نشر" width="100%"></p>

```mermaid
flowchart LR
    S["٦١٥ مصدرًا<br/>تليجرام · GitHub · قوائم"] --> C["٠١ جمع<br/>collector.py"]
    C --> N["٠٢ تطبيع<br/>normalize.py"]
    N --> V["٠٣ تحقق<br/>validate.py"]
    V --> SC["٠٤ تقييم<br/>score.py"]
    SC --> P["٠٥ نشر<br/>فرع data"]
    P --> W["الموقع · البوت · التطبيق"]
```

| المرحلة | السكربت | ما يحدث |
|---|---|---|
| **٠١ جمع** | `scripts/collector.py` | زحف متوازٍ لـ ٦١٥ مصدرًا → مرشحون |
| **٠٢ تطبيع** | `scripts/normalize.py` | تحليل وإزالة التكرار وتوحيد كل إعداد في سجل قياسي |
| **٠٣ تحقق** | `scripts/validate.py` | **مصافحة MTProto حقيقية** لكل مرشح وقياس RTT |
| **٠٤ تقييم** | `scripts/score.py` | سلاسل، حجر صحي، إنقاذ تلقائي، تحديد الفئة (ذهبي/فضي/برونزي) |
| **٠٥ نشر** | سير العمل | كتابة `best.json` و`links.json` و`stats.json` و`heartbeat.json` و`sources-health.json` في فرع `data` |

يعمل سير العمل بجدولة `7,37 * * * *` كل ٣٠ دقيقة ([`pipeline.yml`](.github/workflows/pipeline.yml)) ويمكن تشغيله يدويًا. ويراقب [`heartbeat.yml`](.github/workflows/heartbeat.yml) التشغيلات المتوقفة.

## بوت تليجرام

**[@SAVIMU_vbot](https://t.me/SAVIMU_vbot)** عامل Cloudflare واحد (`bot/worker.js`) يقدّم البوت والتطبيق المصغّر ولوحة الإدارة وواجهة البيانات العامة.

| الأمر | الوظيفة |
|---|---|
| `/start` | القائمة الرئيسية |
| `/best [gold\|silver\|bronze]` | أفضل البروكسيات الحية مع صفحات وتصويت 👍/👎 وحفظ ⭐ |
| `/my` | بروكسياتك المحفوظة — يُحذف الميت تلقائيًا |
| `/status` | حالة خط الأنابيب: الحي، الفئات، RTT، الحجر/الإنقاذ، المصادر، عمر التشغيل |
| `/subscribe` / `/unsubscribe` | ملخص يومي الساعة ٢٤:٠٠ بتوقيت طهران |
| `/lang fa\|en` | تغيير لغة البوت |
| `/app` | فتح التطبيق المصغّر |
| `/help` | المساعدة |
| `/panel` | لوحة الإدارة — لمعرّفات `cfg:admin` فقط |
| `/digest` `/post` `/channel` `/broadcast` `/audit` | للمشرفين فقط |

**البحث المضمّن**: اكتب `@SAVIMU_vbot gold faketls` (أو «نقره» أو اسم خادم) لتحصل على حتى ٢٠ بطاقة بأزرار اتصال بلمسة.

**لوحة الإدارة** (`/panel` داخل البوت أو الويب): إحصاءات حية، صحة المصادر، المشتركون، سجل التدقيق، الملخص وبطاقة القناة، اختبار الإشعارات، تفريغ الذاكرة المؤقتة، بثّ رسالة، وإعدادات كاملة — مقابض خط الأنابيب (١٣ قيمة فعلية تُطبَّق في التشغيل التالي)، الإشعارات، المشرفون، المستخدمون، مستعرض KV للقراءة فقط، وتصدير/استيراد الإعدادات. الإعدادات مطابقة للوحة أريستون لتُدار البوتات بالطريقة نفسها.

## التطبيق المصغّر

ملف واحد قائم بذاته — [`docs/miniapp.html`](docs/miniapp.html) — يعمل أيضًا مستقلًا على GitHub Pages.

<p align="center"><img src="brand/readme/06-miniapp.gif" alt="تطبيق SAVIMU المصغّر — تبويبات القائمة وأنا والإدارة" width="100%"></p>

- 🏆 **القائمة** — منصة أسرع البروكسيات، رقاقات تصفية، بحث، نسخ
- 👤 **أنا** — المحفوظات، الاتصالات الناجحة، إحصاءاتك
- 🛠️ **الإدارة** — رسالة جماعية لكل المستخدمين وعدّاد المستخدمين النشطين
- 🌍 ست لغات بدعم كامل لاتجاه RTL وبيانات احتياطية دون اتصال من `docs/data/*.json`

## الاتصال في ٣ خطوات

<p align="center"><img src="brand/readme/05-connect.gif" alt="الاتصال في ثلاث خطوات: اختر، انسخ، افتح في تليجرام" width="100%"></p>

1. **اختر بروكسيًا** — من الموقع أو البوت أو التطبيق.
2. **انسخ الرابط** — رابط `tg://proxy?server=…&port=…&secret=…` جاهز.
3. **افتحه في تليجرام** — *إضافة بروكسي* ← *اتصال*. يعمل على أندرويد وiOS وسطح المكتب.

أو تجاوز النسخ: كل بطاقة في البوت فيها زر **اتصال** بلمسة واحدة.

## المصادر

`sources.json` هو سجل المصادر الوحيد الذي يقرأه الجامع.

| النوع | العدد |
|---|---:|
| قنوات تليجرام موثّقة نصيًا | ٢٢٠ |
| قنوات تليجرام حية (button-feed) | ٢٨٠ |
| مستودعات GitHub / ملفات قوائم | ١١٥ مستودعًا · ٢٠٤ ملفات |
| **إجمالي المصادر** | **٦١٥** |

تُسجَّل صحة كل مصدر في `sources-health.json`، ويظهر أحدث عدد سليم في الشارة أعلى الصفحة.

## هوية العلامة

الألوان (`brand/palette.json`، `brand/tokens.css`):

| اللون | الاسم | Hex |
|---|---|---|
| ⬛ | Ink | `#0E2931` |
| 🟩 | Teal deep | `#12484C` |
| 🟦 | Teal | `#2B7574` |
| 🟥 | Crimson deep | `#861211` |
| 🟥 | Crimson | `#B3182B` |
| ⬜ | Mist | `#E2E2E0` |
| 🟨 | Gold | `#D9A441` |

<p>
  <img src="brand/logo/mark-on-dark.png" alt="شعار SAVIMU" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/lockup-on-dark.png" alt="شعار SAVIMU الكامل" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/bot-profile-1024.png" alt="صورة البوت" height="72" style="border-radius:50%">
</p>

- الشعارات وصورة البوت: `brand/logo/` · البانرات: `brand/banners/`
- قواعد العلامة: [`brand/BRAND.md`](brand/BRAND.md) · الخطوط: Montserrat وVazirmatn وJetBrains Mono
- الرسوم المتحركة لهذا الملف: `brand/readme/*.gif`

## اللغات

الموقع والبوت والتطبيق يتحدثون ست لغات — الإنجليزية والفارسية والروسية والتركية والعربية والصينية — مع دعم RTL للفارسية والعربية.

<p align="center"><img src="brand/readme/07-languages.gif" alt="ست لغات: EN, RU, TR, AR, ZH, FA" width="100%"></p>

| اللغة | الملف |
|---|---|
| English | [README.md](README.md) |
| فارسی | [README.fa.md](README.fa.md) |
| Русский | [README.ru.md](README.ru.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| العربية | [README.ar.md](README.ar.md) |
| 中文 | [README.zh.md](README.zh.md) |

## بنية المستودع

```text
SAVIMU/
├── .github/workflows/      pipeline.yml (كل ٣٠ دقيقة) · heartbeat.yml
├── brand/                  banners/ · gifs/ · logo/ · readme/ · BRAND.md · palette.json · tokens.css
├── bot/                    Cloudflare Worker: البوت + التطبيق المصغّر + لوحة الإدارة
├── docs/                   موقع GitHub Pages (index.html، miniapp.html، data/)
├── scripts/                collector.py · normalize.py · validate.py · score.py · publish_data.sh
├── sources.json            سجل ٦١٥ مصدرًا
└── heartbeat.json          نبضة آخر تشغيل
```

فرع `data` يحتفظ بالمخرجات المنشورة: `best.json` و`links.json` و`stats.json` و`heartbeat.json` و`sources-health.json`.

## خارطة الطريق

- [x] **المراحل ١–٤** — الجامع، المطبِّع، المتحقق بمصافحة حقيقية، المقيِّم، الناشر، وجدولة GitHub Actions
- [x] **المرحلة ٥** — الموقع الحي بأسلوب السايبر-بروتالية، هوية العلامة، ست لغات
- [x] **المرحلة ٦** — بوت `@SAVIMU_vbot`، التطبيق المصغّر، لوحة الإدارة في الويب وداخل البوت، ٦١٥ مصدرًا
- [ ] **التالي** — تصويت المجتمع في الترتيب، مزيد من اللغات، توثيق API العامة

---

<p align="center">
  <img src="brand/logo/mark-on-dark.png" alt="SAVIMU" width="42"><br>
  <b>SAVIMU</b> — مبنيّ على GitHub Actions وGitHub Pages وCloudflare Workers.<br>
  <sub>استخدمه بمسؤولية والتزم بالقوانين المحلية وشروط تليجرام.</sub>
</p>
