<p align="center">
  <img src="brand/banners/readme-banner.png" alt="SAVIMU — коллектор MTProto-прокси Telegram" width="100%">
</p>

<h1 align="center">SAVIMU</h1>

<p align="center"><b>Коллектор MTProto-прокси Telegram.</b><br>Автоскан · проверка живым рукопожатием · рейтинг по уровням · публикация каждые 30 минут — с живым сайтом, Telegram-ботом и мини-приложением.</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><img alt="живой сайт" src="https://img.shields.io/badge/site-live-2B7574?style=flat-square&labelColor=0E2931"></a>
  <img alt="пайплайн" src="https://img.shields.io/badge/pipeline-every%2030%20min-B3182B?style=flat-square&labelColor=0E2931">
  <img alt="живые прокси" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive&label=alive&color=2B7574&labelColor=0E2931&style=flat-square">
  <img alt="доля живых" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive_rate%25&label=alive%20rate&color=D9A441&labelColor=0E2931&style=flat-square">
  <img alt="источники" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.sources_ok&label=sources%20ok&color=5FC7C0&labelColor=0E2931&style=flat-square">
  <img alt="языки" src="https://img.shields.io/badge/languages-EN%20%C2%B7%20FA%20%C2%B7%20RU%20%C2%B7%20TR%20%C2%B7%20AR%20%C2%B7%20ZH-E2E2E0?style=flat-square&labelColor=0E2931">
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.fa.md">فارسی</a> ·
  <a href="README.ru.md"><b>Русский</b></a> ·
  <a href="README.tr.md">Türkçe</a> ·
  <a href="README.ar.md">العربية</a> ·
  <a href="README.zh.md">中文</a>
</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><b>🌐 Живой сайт</b></a> ·
  <a href="https://epodoniosz.github.io/SAVIMU/miniapp.html"><b>📱 Мини-приложение</b></a> ·
  <a href="https://t.me/SAVIMU_vbot"><b>🤖 @SAVIMU_vbot</b></a> ·
  <a href="https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json"><b>📊 stats.json</b></a>
</p>

<p align="center">
  <img src="brand/readme/01-hero.gif" alt="SAVIMU — один скан, тысячи живых прокси" width="100%">
</p>

---

## Содержание

- [Что такое SAVIMU?](#что-такое-savimu)
- [Живая статистика](#живая-статистика)
- [Живой список](#живой-список)
- [Система уровней](#система-уровней)
- [Как это работает — пайплайн](#как-это-работает--пайплайн)
- [Telegram-бот](#telegram-бот)
- [Мини-приложение](#мини-приложение)
- [Подключение за 3 шага](#подключение-за-3-шага)
- [Источники](#источники)
- [Бренд-кит](#бренд-кит)
- [Языки](#языки)
- [Структура репозитория](#структура-репозитория)
- [Дорожная карта](#дорожная-карта)

---

## Что такое SAVIMU?

**SAVIMU** — автоматический пайплайн, который собирает публичные MTProto-конфиги Telegram-прокси из сотен источников, проверяет каждый **реальным MTProto-рукопожатием**, оценивает их с помощью серий успешных проверок и карантина и каждые 30 минут публикует выживших в виде чистого JSON — без ручного вмешательства.

Проект состоит из четырёх частей:

| Часть | Где | Что делает |
|---|---|---|
| **Пайплайн** | GitHub Actions + `scripts/` | Сбор → нормализация → проверка → оценка → публикация в ветку `data` |
| **Живой сайт** | [epodoniosz.github.io/SAVIMU](https://epodoniosz.github.io/SAVIMU/) | Кибер-бруталистская доска: фильтр, поиск, копирование, подключение |
| **Telegram-бот** | [@SAVIMU_vbot](https://t.me/SAVIMU_vbot) | `/best`, инлайн-поиск, голоса, сохранённые прокси, дайджест, полная админ-панель |
| **Мини-приложение** | `/app` или [miniapp.html](https://epodoniosz.github.io/SAVIMU/miniapp.html) | Подиум, личный список и админ-инструменты прямо в Telegram |

<p align="center"><img src="brand/logo/mark-on-dark.png" alt="Знак SAVIMU" width="96"></p>

## Живая статистика

Все цифры берутся из ветки [`data`](../../tree/data), которую пайплайн перезаписывает при каждом запуске. Бейджи вверху читают тот же `stats.json` в реальном времени.

| Показатель | Значение |
|---|---:|
| Уникальных кандидатов проверено | **4 997** |
| Живых прокси (рукопожатие пройдено) | **2 034** |
| Доля живых | **40,7 %** |
| Медианный RTT | **661 мс** |
| Здоровых источников | **580 / 615** |
| Gold · Silver · Bronze | **794 · 1 240 · 0** |
| В карантине | 2 418 |
| Спасено за запуск | 2 |

> Снимок `data/stats.json` на момент написания (16.12.2026). Запуски в минуты **:07** и **:37** каждого часа, поэтому цифры меняются — ориентируйтесь на бейджи и [`stats.json`](https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json).

## Живой список

Сайт — тёмная кибер-бруталистская доска в фирменной палитре: прямые углы, рамки 2 px, жёсткие смещённые тени, моно-подписи. Прокси отсортированы от самых быстрых; фильтры (быстрые / gold / FakeTLS), поиск и копирование в один тап работают без перезагрузки.

<p align="center"><img src="brand/readme/02-live-list.gif" alt="Живой список прокси с фильтрами, поиском и копированием" width="100%"></p>

- 🔎 **Поиск** по имени сервера, фильтры **FASTEST**, **GOLD**, **FAKETLS**
- 📋 **Копирование** готовой ссылки `tg://proxy?...` в один тап
- 🔁 Данные сначала берутся с самого сайта (`data/*.json`), ветка `data` — резерв

## Система уровней

Оценка детерминированная (`scripts/score.py`) — без ручных правок.

| Уровень | Правило | Значение |
|---|---|---|
| 🥇 **Gold** | Живой, **серия ≥ 3** проверок, **RTT ≤ 600 мс** | Доказанно быстрый и стабильный |
| 🥈 **Silver** | Живой, **серия ≥ 1** | Подтверждён в нескольких запусках |
| 🥉 **Bronze** | Живой, **серия = 0** (первый успех) | Новый, ещё не проверен временем |

- **Серии**: растут с каждой успешной проверкой и сбрасываются при ошибке.
- **Карантин**: после 3 неудач подряд прокси скрывается; если снова отвечает — карантин снимается автоматически (**автоспасение**).
- Пороги (RTT для gold, минимум серии, карантин и др.) — живые настройки из админ-панели бота.

<p align="center"><img src="brand/readme/03-tiers.gif" alt="Уровни Gold, Silver и Bronze" width="100%"></p>

## Как это работает — пайплайн

<p align="center"><img src="brand/readme/04-pipeline.gif" alt="Пайплайн: сбор, нормализация, проверка, оценка, публикация" width="100%"></p>

```mermaid
flowchart LR
    S["615 источников<br/>Telegram · GitHub · списки"] --> C["01 Сбор<br/>collector.py"]
    C --> N["02 Нормализация<br/>normalize.py"]
    N --> V["03 Проверка<br/>validate.py"]
    V --> SC["04 Оценка<br/>score.py"]
    SC --> P["05 Публикация<br/>ветка data"]
    P --> W["Сайт · Бот · Мини-приложение"]
```

| Этап | Скрипт | Что происходит |
|---|---|---|
| **01 Сбор** | `scripts/collector.py` | Параллельный обход 615 источников → кандидаты |
| **02 Нормализация** | `scripts/normalize.py` | Разбор, дедупликация и единый формат записи |
| **03 Проверка** | `scripts/validate.py` | **Реальное MTProto-рукопожатие** и замер RTT |
| **04 Оценка** | `scripts/score.py` | Серии, карантин, автоспасение, уровни gold/silver/bronze |
| **05 Публикация** | workflow | Запись `best.json`, `links.json`, `stats.json`, `heartbeat.json`, `sources-health.json` в ветку `data` |

Workflow запускается по крону `7,37 * * * *` ([`pipeline.yml`](.github/workflows/pipeline.yml)) и вручную. Отдельный [`heartbeat.yml`](.github/workflows/heartbeat.yml) следит за зависшими запусками.

## Telegram-бот

**[@SAVIMU_vbot](https://t.me/SAVIMU_vbot)** — Cloudflare Worker (`bot/worker.js`), который обслуживает бота, мини-приложение, веб-админку и публичный API данных.

| Команда | Что делает |
|---|---|
| `/start` | Главное меню |
| `/best [gold\|silver\|bronze]` | Лучшие живые прокси со страницами, 👍/👎 и ⭐ |
| `/my` | Ваши сохранённые прокси — мёртвые удаляются автоматически |
| `/status` | Статус пайплайна: живые, уровни, RTT, карантин, источники, возраст запуска |
| `/subscribe` / `/unsubscribe` | Ежедневный дайджест в 24:00 по Тегерану |
| `/lang fa\|en` | Язык бота |
| `/app` | Открыть мини-приложение |
| `/help` | Помощь |
| `/panel` | Админ-панель — только для ID из `cfg:admin` |
| `/digest` `/post` `/channel` `/broadcast` `/audit` | Только для админов |

**Инлайн-поиск**: `@SAVIMU_vbot gold faketls` (или «نقره», или имя сервера) — до 20 карточек с кнопкой подключения.

**Админ-панель** (`/panel` в боте или веб `/panel`): живая статистика, здоровье источников, подписчики, audit-лог, дайджест и карточка канала, тест уведомлений, очистка кеша, рассылка и полные настройки — параметры пайплайна (13 реальных значений), уведомления, админы, пользователи, KV-браузер только для чтения, экспорт/импорт настроек. Настройки повторяют админ-панель Ariston, чтобы оба бота управлялись одинаково.

## Мини-приложение

Один самодостаточный файл — [`docs/miniapp.html`](docs/miniapp.html) — работает и отдельно на GitHub Pages.

<p align="center"><img src="brand/readme/06-miniapp.gif" alt="Мини-приложение SAVIMU — вкладки список, я и админ" width="100%"></p>

- 🏆 **Список** — подиум самых быстрых прокси, фильтры, поиск, копирование
- 👤 **Я** — сохранённые прокси, успешные подключения, личная статистика
- 🛠️ **Админ** — рассылка всем пользователям, счётчики активных пользователей
- 🌍 Шесть языков с полной поддержкой RTL и офлайн-данными из `docs/data/*.json`

## Подключение за 3 шага

<p align="center"><img src="brand/readme/05-connect.gif" alt="Подключение за три шага: выбрать, скопировать, открыть в Telegram" width="100%"></p>

1. **Выберите прокси** — на сайте, в боте или мини-приложении.
2. **Скопируйте ссылку** — готовую `tg://proxy?server=…&port=…&secret=…`.
3. **Откройте в Telegram** — *Добавить прокси* → *Подключить*. Работает на Android, iOS и Desktop.

Или без копирования: у каждой карточки бота есть кнопка **Подключить** в один тап.

## Источники

`sources.json` — единый реестр источников для коллектора.

| Тип | Количество |
|---|---:|
| Telegram-каналы с текстовой проверкой | 220 |
| Живые Telegram-каналы (button-feed) | 280 |
| GitHub-репозитории / файлы списков | 115 репо · 204 файла |
| **Всего источников** | **615** |

Здоровье каждого источника фиксируется в `sources-health.json`; актуальное число здоровых видно в бейдже сверху.

## Бренд-кит

Палитра (`brand/palette.json`, `brand/tokens.css`):

| Цвет | Название | Hex |
|---|---|---|
| ⬛ | Ink | `#0E2931` |
| 🟩 | Teal deep | `#12484C` |
| 🟦 | Teal | `#2B7574` |
| 🟥 | Crimson deep | `#861211` |
| 🟥 | Crimson | `#B3182B` |
| ⬜ | Mist | `#E2E2E0` |
| 🟨 | Gold | `#D9A441` |

<p>
  <img src="brand/logo/mark-on-dark.png" alt="Знак SAVIMU" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/lockup-on-dark.png" alt="Логотип SAVIMU" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/bot-profile-1024.png" alt="Аватар бота SAVIMU" height="72" style="border-radius:50%">
</p>

- Логотипы и аватар: `brand/logo/` · баннеры: `brand/banners/`
- Правила бренда: [`brand/BRAND.md`](brand/BRAND.md) · шрифты: Montserrat, Vazirmatn, JetBrains Mono
- Анимации для README: `brand/readme/*.gif`

## Языки

Сайт, бот и мини-приложение говорят на шести языках — английском, персидском, русском, турецком, арабском и китайском; для персидского и арабского поддержан RTL.

<p align="center"><img src="brand/readme/07-languages.gif" alt="Шесть языков: EN, RU, TR, AR, ZH, FA" width="100%"></p>

| Язык | Файл |
|---|---|
| English | [README.md](README.md) |
| فارسی | [README.fa.md](README.fa.md) |
| Русский | [README.ru.md](README.ru.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| العربية | [README.ar.md](README.ar.md) |
| 中文 | [README.zh.md](README.zh.md) |

## Структура репозитория

```text
SAVIMU/
├── .github/workflows/      pipeline.yml (крон каждые 30 мин) · heartbeat.yml
├── brand/                  banners/ · gifs/ · logo/ · readme/ · BRAND.md · palette.json · tokens.css
├── bot/                    Cloudflare Worker: бот + мини-приложение + админ-панель
├── docs/                   сайт GitHub Pages (index.html, miniapp.html, data/)
├── scripts/                collector.py · normalize.py · validate.py · score.py · publish_data.sh
├── sources.json            реестр из 615 источников
└── heartbeat.json          последний запуск
```

Ветка `data` хранит опубликованные файлы: `best.json`, `links.json`, `stats.json`, `heartbeat.json`, `sources-health.json`.

## Дорожная карта

- [x] **Фазы 1–4** — коллектор, нормализатор, валидатор с реальным рукопожатием, скорер, публикатор, крон GitHub Actions
- [x] **Фаза 5** — кибер-бруталистский сайт, бренд-кит, шесть языков
- [x] **Фаза 6** — бот `@SAVIMU_vbot`, мини-приложение, веб- и внутриботовая админ-панель, 615 источников
- [ ] **Далее** — голоса сообщества в рейтинге, больше языков, документация публичного API

---

<p align="center">
  <img src="brand/logo/mark-on-dark.png" alt="SAVIMU" width="42"><br>
  <b>SAVIMU</b> — сделано на GitHub Actions, GitHub Pages и Cloudflare Workers.<br>
  <sub>Используйте ответственно и соблюдайте местные законы и правила Telegram.</sub>
</p>
