#!/usr/bin/env python3
"""SAVIMU collector — fetch candidate MTProto proxy links from public sources.

Sources (sources.json):
  - channels : public web previews  https://t.me/s/<name>   (no login, no token)
  - repos    : raw.githubusercontent.com aggregated lists
  - apis     : public JSON endpoints (disabled by default in v1)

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
    delay = limits.get("request_delay_s", [1.5, 3.0])
    timeout = limits.get("http_timeout_s", 15)
    base = f"https://t.me/s/{name}"
    seen_ids = set()
    got = 0
    try:
        before = None
        for page in range(int(limits.get("channel_pages", 2))):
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
            seen_ids.update(ids)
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
            found = 0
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
                found += 1
            got += found
            time.sleep(random.uniform(0.5, 1.5))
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
    ap.add_argument("--out", default="artifacts/candidates_raw.json")
    ap.add_argument("--only", help="comma list of source names to collect (tests)")
    args = ap.parse_args()

    cfg = json.load(open(args.sources, encoding="utf-8"))
    limits = cfg.get("limits", {})
    entries, healths = [], []

    only = set(args.only.split(",")) if args.only else None
    for ch in cfg.get("channels", []):
        if ch.get("enabled", True) and (not only or ch["name"] in only or f"@{ch['name']}" in only):
            collect_channel(ch["name"], limits, entries, healths)
    for rp in cfg.get("repos", []):
        if rp.get("enabled", True) and (not only or rp["repo"] in only):
            collect_repo(rp["repo"], rp["files"], rp.get("branches", ["main"]),
                         limits, entries, healths)
    for api in cfg.get("apis", []):
        if api.get("enabled", False) and (not only or api["name"] in only):
            collect_api(api, limits, entries, healths)

    entries = cap_source(entries, int(limits.get("max_per_source", 400)))
    out = {"generated_at": now_iso(), "sources_health": healths, "entries": entries}
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print(f"[collector] entries={len(entries)} sources_ok="
          f"{sum(1 for h in healths if h['ok'])}/{len(healths)}")
    for h in healths:
        print(f"  - {h['type']:8s} {h['name']:28s} ok={h['ok']} links={h['links']}"
              + (f" err={h['error']}" if h["error"] else ""))


if __name__ == "__main__":
    main()
