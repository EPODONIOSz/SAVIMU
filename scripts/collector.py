#!/usr/bin/env python3
"""SAVIMU collector v2 — parallel fetch of candidate MTProto proxy links.

Sources (sources.json):
  - channels : public web previews  https://t.me/s/<name>   (no login, no token)
  - repos    : raw.githubusercontent.com aggregated lists
  - apis     : public JSON endpoints (disabled by default in v1)

v2 changes: all sources fetched concurrently (ThreadPoolExecutor), page delays
shrunk to sub-second, and runtime knobs come from the admin panel's pipeline
config (GET /api/pipeline-cfg -> artifacts/pcfg.json -> --pcfg), falling back
to sources.json limits and finally built-in defaults.

Output: JSON object { generated_at, sources_health[], entries[] }
Every entry: { server, port, secret, raw_url, source{type,name,detail}, fetched_at }
Individual source failures never abort the run; they are recorded in sources_health.
"""
import argparse
import html
import json
import os
import random
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from urllib.parse import parse_qs, urlparse

import requests

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")
LINK_RE = re.compile(r"(?:tg://proxy\?|https?://t\.me/proxy\?)[^\"'<>\s\\]+")
POST_ID_RE = re.compile(r'data-post="[^"]+/(\d+)"')


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_proxy_url(raw: str):
    """Return (server, port, secret, normalized_url) or None if not a valid link."""
    url = html.unescape(raw.strip().rstrip("\\"))
    try:
        q = parse_qs(urlparse(url).query, keep_blank_values=True)
    except ValueError:
        return None
    q = {k.lower(): v[-1] for k, v in q.items()}
    server, port, secret = q.get("server"), q.get("port"), q.get("secret")
    if not server or not port or not secret:
        return None
    try:
        port = int(port)
    except ValueError:
        return None
    if not (1 <= port <= 65535) or not server.strip():
        return None
    return server.strip().lower(), port, secret.strip(), url


def health(name, stype, ok, count, error=None):
    return {"name": name, "type": stype, "ok": ok, "links": count,
            "error": error, "fetched_at": now_iso()}


def fetch_url(url, timeout):
    r = requests.get(url, headers={"User-Agent": UA, "Accept-Language": "en,fa;q=0.8"},
                     timeout=timeout)
    r.raise_for_status()
    return r.text


def collect_channel(name, limits, entries, healths):
    delay = (float(limits.get("delay_min", 0.3)), float(limits.get("delay_max", 0.8)))
    timeout = limits.get("http_timeout_s", 15)
    pages = int(limits.get("channel_pages", 2))
    base = f"https://t.me/s/{name}"
    got = 0
    try:
        before = None
        for page in range(pages):
            url = base if before is None else f"{base}?before={before}"
            text = fetch_url(url, timeout)
            found = 0
            for match in LINK_RE.findall(text):
                parsed = parse_proxy_url(match)
                if not parsed:
                    continue
                server, port, secret, raw_url = parsed
                entries.append({"server": server, "port": port, "secret": secret,
                                "raw_url": raw_url,
                                "source": {"type": "channel", "name": name,
                                           "detail": f"page {page + 1}"},
                                "fetched_at": now_iso()})
                found += 1
            ids = [int(m) for m in POST_ID_RE.findall(text)]
            got += found
            if not ids:
                break
            before = min(ids)
            time.sleep(random.uniform(*delay))
    except Exception as exc:  # noqa: BLE001 — record and continue
        healths.append(health(f"@{name}", "channel", got > 0, got, str(exc)[:180]))
        return
    healths.append(health(f"@{name}", "channel", True, got))


def collect_repo(repo, files, branches, limits, entries, healths):
    timeout = limits.get("http_timeout_s", 15)
    got = 0
    try:
        for fname in files:
            text = None
            for branch in branches:
                url = f"https://raw.githubusercontent.com/{repo}/{branch}/{fname}"
                try:
                    text = fetch_url(url, timeout)
                    break
                except Exception:  # noqa: BLE001 — try next branch
                    continue
            if not text:
                continue
            for match in LINK_RE.findall(text):
                parsed = parse_proxy_url(match)
                if not parsed:
                    continue
                server, port, secret, raw_url = parsed
                entries.append({"server": server, "port": port, "secret": secret,
                                "raw_url": raw_url,
                                "source": {"type": "repo", "name": repo,
                                           "detail": fname},
                                "fetched_at": now_iso()})
                got += 1
    except Exception as exc:  # noqa: BLE001
        healths.append(health(repo, "repo", got > 0, got, str(exc)[:180]))
        return
    healths.append(health(repo, "repo", got > 0, got,
                          None if got else "no links found in files"))


def collect_api(api, limits, entries, healths):
    timeout = limits.get("http_timeout_s", 15)
    got = 0
    try:
        text = fetch_url(api["url"], timeout)
        items = json.loads(text)
        if not isinstance(items, list):
            raise ValueError("unexpected payload shape")
        for item in items[: int(limits.get("max_per_source", 400))]:
            host, port, secret = item.get("host"), item.get("port"), item.get("secret")
            if not host or not port or not secret:
                continue
            entries.append({"server": str(host).lower(), "port": int(port),
                            "secret": str(secret).strip(), "raw_url": None,
                            "source": {"type": "api", "name": api["name"],
                                       "detail": "api"},
                            "fetched_at": now_iso()})
            got += 1
    except Exception as exc:  # noqa: BLE001
        healths.append(health(api["name"], "api", False, 0, str(exc)[:180]))
        return
    healths.append(health(api["name"], "api", got > 0, got))


def cap_source(entries, max_per_source):
    """Keep at most max_per_source entries per source name."""
    out, counts = [], {}
    for e in entries:
        name = e["source"]["name"]
        if counts.get(name, 0) >= max_per_source:
            continue
        counts[name] = counts.get(name, 0) + 1
        out.append(e)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sources", default="sources.json")
    ap.add_argument("--pcfg", default="", help="pipeline config JSON from the admin panel")
    ap.add_argument("--out", default="artifacts/candidates_raw.json")
    ap.add_argument("--only", help="comma list of source names to collect (tests)")
    args = ap.parse_args()

    cfg = json.load(open(args.sources, encoding="utf-8"))
    limits = dict(cfg.get("limits", {}))
    if args.pcfg and os.path.exists(args.pcfg):
        try:
            pc = json.load(open(args.pcfg, encoding="utf-8"))
            for k in ("channel_pages", "max_per_source", "collect_workers",
                      "http_timeout_s", "delay_min", "delay_max"):
                if pc.get(k) is not None:
                    limits[k] = pc[k]
        except Exception:  # noqa: BLE001 — panel config is best-effort
            pass
    entries, healths = [], []

    only = set(args.only.split(",")) if args.only else None
    channels = [ch for ch in cfg.get("channels", [])
                if ch.get("enabled", True) and (not only or ch["name"] in only or f"@{ch['name']}" in only)]
    repos = [rp for rp in cfg.get("repos", [])
             if rp.get("enabled", True) and (not only or rp["repo"] in only)]
    apis = [a for a in cfg.get("apis", [])
            if a.get("enabled", False) and (not only or a["name"] in only)]

    workers = int(limits.get("collect_workers", 16))
    tasks = []
    for ch in channels:
        tasks.append(("channel", ch["name"], collect_channel, (ch["name"], limits, entries, healths)))
    for rp in repos:
        tasks.append(("repo", rp["repo"], collect_repo,
                      (rp["repo"], rp["files"], rp.get("branches", ["main", "master"]), limits, entries, healths)))
    for api in apis:
        tasks.append(("api", api["name"], collect_api, (api, limits, entries, healths)))

    print(f"[collector v2] sources={len(tasks)} workers={workers}")
    done = 0
    with ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
        futures = {pool.submit(fn, *fx): kind for kind, _n, fn, fx in tasks}
        for fut in as_completed(futures):
            fut.result()
            done += 1
            if done % 100 == 0:
                print(f"  collected {done}/{len(tasks)} entries={len(entries)}", flush=True)

    entries = cap_source(entries, int(limits.get("max_per_source", 400)))
    out = {"generated_at": now_iso(), "sources_health": healths, "entries": entries}
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print(f"[collector] entries={len(entries)} sources_ok="
          f"{sum(1 for h in healths if h['ok'])}/{len(healths)}")


if __name__ == "__main__":
    main()
