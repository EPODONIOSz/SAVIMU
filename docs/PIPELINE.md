# SAVIMU Pipeline

> **خلاصهٔ فارسی:** این سند، نتیجهٔ فشردهٔ تحقیق فاز ۲ و طراحی پایپ‌لاین فاز ۳ است. پایپ‌لاین هر ۳۰ دقیقه از منابع عمومی کاندیدا جمع می‌کند، سکرت‌ها را در چهار قالب می‌شناسد، با دست‌دادن واقعی MTProto (`req_pq_multi → resPQ`) زنده‌بودن هر نمونه را می‌سنجد و خروجی را روی شاخهٔ `data` منتشر می‌کند. فهرست بعدیِ پرسش‌ها: توکن ربات (فاز ۵) و کانال‌های مورد اعتماد شما.

---

## Flow

```
[cron 7,37 * * * *  |  workflow_dispatch]
        │
[scripts/collector.py]   t.me/s channel previews + GitHub aggregators (+ optional APIs)
        │ raw entries                     → artifacts/candidates_raw.json
[scripts/normalize.py]   decode secrets (plain / ee / dd / base64) + dedupe
        │ unique candidates               → artifacts/candidates.json
[scripts/validate.py]    mtproxychecker: obfuscated2 + req_pq_multi → verified resPQ
        │ alive + rtt                     → artifacts/validated.json
[scripts/score.py]       streaks, quarantine/rescue, gold/silver/bronze tiers
        │ data files                      → publish/  →  data branch (force-pushed)
```

Individual source failures never abort the run — they are recorded in `sources-health.json`.

## Sources (v1 — `sources.json`)

| Type | Source | Notes |
| --- | --- | --- |
| channel | `@ProxyMTProto` | regular proxy posts (DigitalResistance) |
| channel | `@mtpro_xyz` | official mtpro.xyz channel, ~213k members |
| channel | `@TelMTProto` | fa/en high-speed feed |
| channel | `@MTProtoProxies` | tgFans network |
| channel | `@mtp4tg` | public resources + own servers |
| repo | `ALIILAPRO/MTProtoProxy` → `mtproto.txt` | daily aggregated list, no validation |
| repo | `SoliSpirit/mtproto` → `all_proxies.txt`, `verified.txt` | sample-tested, 12 h cadence |
| repo | `Grim1313/mtproto-for-telegram` → `README.md` | fallback probe (health-tracked) |
| api | `mtpro.xyz/api/?type=mtproto` | **disabled** — Cloudflare 403 from some networks; retest from a runner before enabling |

**Adding your own channels:** edit `user_channels` in `sources.json` (or ask the maintainer) — the collector picks them up on the next run automatically. Scraping is polite: 2 pages per channel, 1.5–3 s randomized delay between requests, hard cap 400 links per source.

## Link & secret formats handled

| Kind | Shape | Meaning |
| --- | --- | --- |
| plain | 32 hex chars | classic 16-byte secret |
| padded | `dd` + hex | secure variant with random padding |
| faketls | `ee` + 32 hex + domain-hex tail | DPI-resistant; SNI domain extracted and shown |
| base64 | base64/base64url (mtg-style) | decoded to bytes, then classified as above |

Dedup key: `(server, port, secret_hex)` — the same proxy posted by several channels appears once, with all sources merged.

## Validation engine

[`mtproxychecker`](https://github.com/alimghmi/mtproxychecker) (MIT, typed, 100 % coverage) — installed at run time:

```bash
pip install "git+https://github.com/alimghmi/mtproxychecker.git"
```

```python
from mtproxy_checker import CheckOptions, check_proxy
result = check_proxy(url, CheckOptions(connect_timeout=3.0, response_timeout=4.0))
result.ok, result.rtt_ms, result.mode
```

Fast mode (DC 2) is used. Concurrency: 50 workers. A proxy counts as **alive** only when a valid `resPQ` nonce response comes back — a merely open port is not enough.

## Scoring & tiers

| Rule | Effect |
| --- | --- |
| successful check | streak +1, quarantine lifted (auto-rescue) |
| failed check | dead_streak +1, streak = 0 |
| 3 consecutive failures | quarantined (hidden from lists, kept for rescue) |
| **gold** | alive, streak ≥ 3, rtt ≤ 600 ms |
| **silver** | alive, streak ≥ 1 (not gold) |
| **bronze** | alive, streak = 0 (first success) |

State history lives in `state.json` on the `data` branch and is fetched at the start of every run.

## Data branch contract (`data`)

| File | Content |
| --- | --- |
| `links.json` | every alive proxy: server, port, secret, type, faketls domain, tier, rtt, sources |
| `proxies.txt` | plain `tg://proxy?…` lines (gold → silver → bronze) |
| `best.json` | the three tiers with one-click links |
| `stats.json` | run summary: discovered / checked / alive / alive_rate / median rtt / tier counts |
| `sources-health.json` | per-source last fetch status |
| `heartbeat.json` | run timestamp — freshness signal for the bot (phase 5) |
| `state.json` | streaks / quarantine bookkeeping |

The branch is rebuilt as a single orphan commit per run and force-pushed; runs are serialized by the workflow `concurrency` group.

## Run it

```bash
# schedule: cron "7,37 * * * *" (every 30 min) — GitHub Actions, free for public repos
# manual:   Actions → pipeline → Run workflow

# locally:
pip install requests "git+https://github.com/alimghmi/mtproxychecker.git"
python scripts/collector.py  --sources sources.json --out artifacts/candidates_raw.json
python scripts/normalize.py  --in  artifacts/candidates_raw.json --out artifacts/candidates.json
python scripts/validate.py   --in  artifacts/candidates.json     --out artifacts/validated.json --limit 20
echo '{}' > artifacts/state_prev.json
python scripts/score.py      --in  artifacts/validated.json --state artifacts/state_prev.json --out publish
```

## Ethical boundary

SAVIMU only aggregates **publicly posted** proxy links and validates them with the standard MTProto handshake. No login bypass, no captcha solving, no port scanning. Every published proxy keeps its source attribution.
