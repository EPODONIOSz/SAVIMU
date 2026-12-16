#!/usr/bin/env python3
"""SAVIMU validator — real-protocol alive check for every candidate.

Engine: mtproxychecker (MIT) — TCP connect, obfuscated2 handshake,
unauthenticated req_pq_multi and verified resPQ response.
Library usage per its README:
    from mtproxy_checker import CheckOptions, check_proxy
    result = check_proxy(url, CheckOptions(connect_timeout=..., response_timeout=...))
    result.ok / result.rtt_ms / result.mode / result.error_code

Output: { generated_at, sources_health[], results[] } — results = candidates + check info.
"""
import argparse
import concurrent.futures as cf
import json
import os
import statistics
from datetime import datetime, timezone

from mtproxy_checker import CheckOptions, check_proxy


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def check_one(cand, opts):
    url = (f"https://t.me/proxy?server={cand['server']}"
           f"&port={cand['port']}&secret={cand['secret']}")
    try:
        r = check_proxy(url, opts)
        return {**cand, "alive": bool(r.ok),
                "rtt_ms": r.rtt_ms if r.ok else None,
                "mode": r.mode if r.ok else None,
                "error_code": None if r.ok else getattr(r, "error_code", None)}
    except Exception as exc:  # noqa: BLE001 — never let one check abort the run
        return {**cand, "alive": False, "rtt_ms": None, "mode": None,
                "error_code": f"EXC:{type(exc).__name__}"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="inp", default="artifacts/candidates.json")
    ap.add_argument("--out", default="artifacts/validated.json")
    ap.add_argument("--workers", type=int, default=50)
    ap.add_argument("--connect-timeout", type=float, default=3.0)
    ap.add_argument("--response-timeout", type=float, default=4.0)
    ap.add_argument("--limit", type=int, help="check only first N candidates (tests)")
    ap.add_argument("--pcfg", default="", help="pipeline config JSON from the admin panel")
    args = ap.parse_args()

    workers = args.workers
    connect_t = args.connect_timeout
    response_t = args.response_timeout
    if args.pcfg:
        try:
            pc = json.load(open(args.pcfg, encoding="utf-8"))
            if pc.get("validate_workers") is not None:
                workers = max(1, int(pc["validate_workers"]))
            if pc.get("connect_timeout") is not None:
                connect_t = float(pc["connect_timeout"])
            if pc.get("response_timeout") is not None:
                response_t = float(pc["response_timeout"])
            if pc.get("validate_limit") is not None:
                args.limit = int(pc["validate_limit"])
        except Exception:  # noqa: BLE001 — panel config is best-effort
            pass

    data = json.load(open(args.inp, encoding="utf-8"))
    candidates = data["candidates"]
    if args.limit:
        candidates = candidates[: args.limit]

    opts = CheckOptions(connect_timeout=connect_t,
                        response_timeout=response_t)
    results = []
    with cf.ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(check_one, c, opts): c for c in candidates}
        for fut in cf.as_completed(futures):
            results.append(fut.result(timeout=30))

    alive = [r for r in results if r["alive"]]
    rtts = sorted(r["rtt_ms"] for r in alive if r["rtt_ms"] is not None)
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    out = {"generated_at": now_iso(),
           "sources_health": data.get("sources_health", []),
           "checked": len(results),
           "alive": len(alive),
           "median_rtt_ms": statistics.median(rtts) if rtts else None,
           "results": results}
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)

    rate = (100 * len(alive) / len(results)) if results else 0
    print(f"[validate] checked={len(results)} alive={len(alive)} "
          f"alive_rate={rate:.1f}% median_rtt={out['median_rtt_ms']}ms")


if __name__ == "__main__":
    main()
