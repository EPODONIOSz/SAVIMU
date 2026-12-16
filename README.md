<p align="center">
  <img src="brand/banners/readme-banner.png" alt="SAVIMU — Telegram MTProto Proxy Collector" width="100%">
</p>

<h1 align="center">SAVIMU</h1>

<p align="center"><b>Telegram MTProto proxy collector.</b><br>Auto-scan · real-handshake alive check · tiered scoring · published every 30 minutes — with a live site, a Telegram bot and a Mini App.</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><img alt="live site" src="https://img.shields.io/badge/site-live-2B7574?style=flat-square&labelColor=0E2931"></a>
  <img alt="pipeline" src="https://img.shields.io/badge/pipeline-every%2030%20min-B3182B?style=flat-square&labelColor=0E2931">
  <img alt="alive proxies" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive&label=alive&color=2B7574&labelColor=0E2931&style=flat-square">
  <img alt="alive rate" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive_rate%25&label=alive%20rate&color=D9A441&labelColor=0E2931&style=flat-square">
  <img alt="gold tier" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.tier_counts.gold&label=gold&color=D9A441&labelColor=0E2931&style=flat-square">
  <img alt="sources" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.sources_ok&label=sources%20ok&color=5FC7C0&labelColor=0E2931&style=flat-square">
  <img alt="languages" src="https://img.shields.io/badge/languages-EN%20%C2%B7%20FA%20%C2%B7%20RU%20%C2%B7%20TR%20%C2%B7%20AR%20%C2%B7%20ZH-E2E2E0?style=flat-square&labelColor=0E2931">
</p>

<p align="center">
  <a href="README.md"><b>English</b></a> ·
  <a href="README.fa.md">فارسی</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.tr.md">Türkçe</a> ·
  <a href="README.ar.md">العربية</a> ·
  <a href="README.zh.md">中文</a>
</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><b>🌐 Live site</b></a> ·
  <a href="https://epodoniosz.github.io/SAVIMU/miniapp.html"><b>📱 Mini App</b></a> ·
  <a href="https://t.me/SAVIMU_vbot"><b>🤖 @SAVIMU_vbot</b></a> ·
  <a href="https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json"><b>📊 stats.json</b></a>
</p>

<p align="center">
  <img src="brand/readme/01-hero.gif" alt="SAVIMU — one scan, thousands of live proxies" width="100%">
</p>

---

## Contents

- [What is SAVIMU](#what-is-savimu)
- [Live right now](#live-right-now)
- [Live view](#live-view)
- [Tier system](#tier-system)
- [How it works — the pipeline](#how-it-works--the-pipeline)
- [Telegram bot](#telegram-bot)
- [Mini App](#mini-app)
- [Connect in 3 steps](#connect-in-3-steps)
- [Sources](#sources)
- [Brand kit](#brand-kit)
- [Languages](#languages)
- [Repository structure](#repository-structure)
- [Roadmap](#roadmap)

---

## What is SAVIMU?

**SAVIMU** is an automated pipeline that collects public Telegram MTProto proxy configs from hundreds of sources, verifies every single one with a **real MTProto handshake**, scores them with persistent streaks and quarantine, and publishes the survivors as clean JSON — every 30 minutes, without anyone touching it.

It ships as one project with four faces:

| Face | Where | What it does |
|---|---|---|
| **Pipeline** | GitHub Actions + `scripts/` | Collect → normalize → validate → score → publish to the `data` branch |
| **Live site** | [epodoniosz.github.io/SAVIMU](https://epodoniosz.github.io/SAVIMU/) | Cyber-brutalist live board: filter, search, copy, connect |
| **Telegram bot** | [@SAVIMU_vbot](https://t.me/SAVIMU_vbot) | `/best`, inline search, votes, saved proxies, digest, full admin panel |
| **Mini App** | `/app` or [miniapp.html](https://epodoniosz.github.io/SAVIMU/miniapp.html) | Podium, personal list and admin tools inside Telegram |

<p align="center"><img src="brand/logo/mark-on-dark.png" alt="SAVIMU mark" width="96"></p>

## Live right now

Every number below comes straight from the [`data`](../../tree/data) branch, which the pipeline rewrites on each run. The badges at the top of this page read the same `stats.json` live.

| Metric | Value |
|---|---:|
| Unique candidates checked | **4,997** |
| Alive proxies (real handshake passed) | **2,034** |
| Alive rate | **40.7 %** |
| Median RTT | **661 ms** |
| Sources healthy | **580 / 615** |
| Gold · Silver · Bronze | **794 · 1,240 · 0** |
| Quarantined (repeated failures) | 2,418 |
| Rescued this run | 2 |

> Snapshot from `data/stats.json` at the time of writing (2026-12-16). Runs happen at minutes **:07** and **:37** of every hour, so the live numbers move — trust the badges and [`stats.json`](https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json).

## Live view

The site is a dark, cyber-brutalist board built on the brand palette: square corners, 2 px frames, hard offset shadows, mono micro-labels. Proxies arrive sorted fastest-first; filter chips (fastest / gold / FakeTLS), search and one-tap copy work without a page reload.

<p align="center"><img src="brand/readme/02-live-list.gif" alt="Live proxy list with filters, search and copy" width="100%"></p>

- 🔎 **Search** by server name, filter by **FASTEST**, **GOLD** or **FAKETLS**
- 📋 **Copy** a ready-to-use `tg://proxy?...` link in one tap
- 🔁 Data is served from the site's own origin first (`data/*.json`), with the raw `data` branch as a fallback

## Tier system

Scoring is deterministic (`scripts/score.py`) — no manual edits, no favourites.

| Tier | Rule | Meaning |
|---|---|---|
| 🥇 **Gold** | Alive, **streak ≥ 3** consecutive checks, **RTT ≤ 600 ms** | Proven fast and stable |
| 🥈 **Silver** | Alive, **streak ≥ 1** | Confirmed working across runs |
| 🥉 **Bronze** | Alive, **streak = 0** (first success) | Just discovered, not yet proven |

- **Persistence streaks**: a proxy's streak grows with every successful check and resets on a failure.
- **Quarantine**: after 3 consecutive failures a proxy is quarantined and stops being published — if it ever answers again, the quarantine is lifted automatically (**auto-rescue**).
- Thresholds (gold RTT, minimum streak, quarantine after…) are live knobs editable from the bot's admin panel.

<p align="center"><img src="brand/readme/03-tiers.gif" alt="Gold, Silver and Bronze tiers" width="100%"></p>

## How it works — the pipeline

<p align="center"><img src="brand/readme/04-pipeline.gif" alt="Pipeline: collect, normalize, validate, score, publish" width="100%"></p>

```mermaid
flowchart LR
    S["615 sources<br/>Telegram · GitHub · lists"] --> C["01 Collect<br/>collector.py"]
    C --> N["02 Normalize<br/>normalize.py"]
    N --> V["03 Validate<br/>validate.py"]
    V --> SC["04 Score<br/>score.py"]
    SC --> P["05 Publish<br/>data branch"]
    P --> W["Live site · Bot · Mini App"]
```

| Stage | Script | What happens |
|---|---|---|
| **01 Collect** | `scripts/collector.py` | Parallel crawl of 615 sources (channels, repos, raw lists) → candidate configs |
| **02 Normalize** | `scripts/normalize.py` | Parse, dedupe and shape every config into one standard record |
| **03 Validate** | `scripts/validate.py` | **Real MTProto handshake** against every candidate, measures RTT |
| **04 Score** | `scripts/score.py` | Streaks, quarantine, auto-rescue, tier assignment (gold / silver / bronze) |
| **05 Publish** | workflow | Writes `best.json`, `links.json`, `stats.json`, `heartbeat.json`, `sources-health.json` to the `data` branch |

The workflow runs on a `7,37 * * * *` cron (every 30 minutes, [`pipeline.yml`](.github/workflows/pipeline.yml)) and can be triggered manually. A separate [`heartbeat.yml`](.github/workflows/heartbeat.yml) watches for stale runs.

## Telegram bot

**[@SAVIMU_vbot](https://t.me/SAVIMU_vbot)** is a Cloudflare Worker (`bot/worker.js`) that serves the bot, the Mini App, the web admin panel and the public data API from one place.

| Command | What it does |
|---|---|
| `/start` | Main menu (callback buttons) |
| `/best [gold\|silver\|bronze]` | Top live proxies, paginated, with 👍/👎 vote and ⭐ save |
| `/my` | Your saved proxies — dead ones are pruned automatically |
| `/status` | Pipeline status: alive, tiers, RTT, quarantine/rescue, sources, run age |
| `/subscribe` / `/unsubscribe` | Daily digest at 24:00 Tehran time |
| `/lang fa\|en` | Switch bot language |
| `/app` | Open the Mini App |
| `/help` | Help |
| `/panel` | Admin panel — admin IDs in `cfg:admin` only |
| `/digest` `/post` `/channel` `/broadcast` `/audit` | Admin only |

**Inline search** works anywhere on Telegram: type `@SAVIMU_vbot gold faketls` (or `نقره`, or a server name) to get up to 20 cards with one-tap connect buttons.

**Admin panel** (`/panel` or the web panel at `/panel`): live stats, source health, subscribers, audit log, digest and channel card, test notifications, cache clear, message-based broadcast, and full settings — pipeline knobs (13 real values, applied on the next run), notifications, admins, users, read-only KV browser, settings export/import. Settings mirror the Ariston admin panel so both bots are managed the same way.

## Mini App

A single self-contained file — [`docs/miniapp.html`](docs/miniapp.html) — that also runs standalone on GitHub Pages.

<p align="center"><img src="brand/readme/06-miniapp.gif" alt="SAVIMU Mini App — list, me and admin tabs" width="100%"></p>

- 🏆 **List** — podium of the fastest proxies, filter chips, search, copy
- 👤 **Me** — saved proxies, successful connections, personal stats
- 🛠️ **Admin** — broadcast message to all users, active-user counters
- 🌍 Six locales with full RTL support, offline-first fallback to `docs/data/*.json`

## Connect in 3 steps

<p align="center"><img src="brand/readme/05-connect.gif" alt="Connect in three steps: pick, copy, open in Telegram" width="100%"></p>

1. **Pick a proxy** — from the site, the bot or the Mini App.
2. **Copy the link** — it is a ready `tg://proxy?server=…&port=…&secret=…` link.
3. **Open in Telegram** — confirm *Add proxy* → *Connect*. Works on Android, iOS and Desktop.

Or skip the copy: every bot card has a one-tap **Connect** button.

## Sources

`sources.json` is the single source registry the collector reads.

| Kind | Count |
|---|---:|
| Text-verified Telegram channels | 220 |
| Live button-feed Telegram channels | 280 |
| GitHub repos / list files | 115 repos · 204 files |
| **Total sources** | **615** |

Health of each source is tracked per run in `sources-health.json`; the latest healthy count is shown live in the badge at the top.

## Brand kit

Palette (`brand/palette.json`, `brand/tokens.css`):

| Swatch | Name | Hex |
|---|---|---|
| ⬛ | Ink | `#0E2931` |
| 🟩 | Teal deep | `#12484C` |
| 🟦 | Teal | `#2B7574` |
| 🟥 | Crimson deep | `#861211` |
| 🟥 | Crimson | `#B3182B` |
| ⬜ | Mist | `#E2E2E0` |
| 🟨 | Gold | `#D9A441` |

<p>
  <img src="brand/logo/mark-on-dark.png" alt="SAVIMU mark on dark" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/lockup-on-dark.png" alt="SAVIMU lockup" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/bot-profile-1024.png" alt="SAVIMU bot profile" height="72" style="border-radius:50%">
</p>

- Logos & profile art: `brand/logo/` (mark, lockups, bot profile 512/1024/2048, four profile directions)
- Banners: `brand/banners/` (GitHub social, OG image, README banner)
- Brand rules: [`brand/BRAND.md`](brand/BRAND.md) · fonts: Montserrat, Vazirmatn, JetBrains Mono (self-hosted in `docs/assets/fonts/`)
- Animated assets for this README: `brand/readme/*.gif`

## Languages

The site, the bot and the Mini App speak six languages — English, Persian, Russian, Turkish, Arabic and Chinese — with RTL handled for Persian and Arabic.

<p align="center"><img src="brand/readme/07-languages.gif" alt="Six languages: EN, RU, TR, AR, ZH, FA" width="100%"></p>

This README is available in all six:

| Language | File |
|---|---|
| English | [README.md](README.md) |
| فارسی (Persian) | [README.fa.md](README.fa.md) |
| Русский (Russian) | [README.ru.md](README.ru.md) |
| Türkçe (Turkish) | [README.tr.md](README.tr.md) |
| العربية (Arabic) | [README.ar.md](README.ar.md) |
| 中文 (Chinese) | [README.zh.md](README.zh.md) |

## Repository structure

```text
SAVIMU/
├── .github/workflows/      pipeline.yml (cron every 30 min) · heartbeat.yml
├── brand/
│   ├── banners/            social, OG and README banners
│   ├── gifs/               welcome GIFs
│   ├── logo/               mark, lockups, bot profile art
│   ├── readme/             section GIFs used in this README
│   ├── BRAND.md · palette.json · tokens.css
├── bot/                    Cloudflare Worker: bot + Mini App + admin panel
├── docs/                   GitHub Pages site (index.html, miniapp.html, data/)
├── scripts/                collector.py · normalize.py · validate.py · score.py · publish_data.sh
├── sources.json            615 sources registry
└── heartbeat.json          latest run heartbeat
```

Branch `data` holds the published output: `best.json`, `links.json`, `stats.json`, `heartbeat.json`, `sources-health.json`.

## Roadmap

- [x] **Phase 1–4** — collector, normalizer, real-handshake validator, scorer, publisher, GitHub Actions cron
- [x] **Phase 5** — cyber-brutalist live site, brand kit, six locales
- [x] **Phase 6** — Telegram bot `@SAVIMU_vbot`, Mini App, web + in-bot admin panel, 615 sources
- [ ] **Next** — community votes in ranking, more locales, public API docs

---

<p align="center">
  <img src="brand/logo/mark-on-dark.png" alt="SAVIMU" width="42"><br>
  <b>SAVIMU</b> — built with GitHub Actions, GitHub Pages and Cloudflare Workers.<br>
  <sub>Use responsibly and follow your local laws and Telegram's terms.</sub>
</p>
