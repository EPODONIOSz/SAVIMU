#!/usr/bin/env python3
"""SAVIMU scorer & publisher — persistence streaks, quarantine, tiers, data files.

Rules (documented in docs/PIPELINE.md):
  alive       : streak += 1, dead_streak = 0, quarantine lifted (auto-rescue)
  dead        : dead_streak += 1, streak = 0; dead_streak >= 3 -> quarantined
  gold        : alive, streak >= 3, rtt <= 600 ms
  silver      : alive, streak >= 1 (not gold)
  bronze      : alive, streak == 0 (first success)
Quarantined proxies are excluded from published lists but kept in state.json
so a later successful check can rescue them.

Outputs (publish/): links.json proxies.txt best.json stats.json
                    sources-health.json heartbeat.json state.json
"""
import argparse
import json
import statistics
from datetime import datetime, timezone

GOLD_RTT_MS = 600
QUARANTINE_AFTER = 3


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def key_of(c):
    return f"{c['server']}|{c['port']}|{c['secret']}"


def link_of(c):
    return f"tg://proxy?server={c['server']}&port={c['port']}&secret={c['secret']}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="inp", default="artifacts/validated.json")
    ap.add_argument("--state", default="artifacts/state_prev.json")
    ap.add_argument("--out", default="publish")
    ap.add_argument("--run-id", default="")
    ap.add_argument("--pcfg", default="", help="pipeline config JSON from the admin panel")
    args = ap.parse_args()

    gold_rtt_ms = GOLD_RTT_MS
    gold_streak_min = 3
    quarantine_after = QUARANTINE_AFTER
    if args.pcfg:
        try:
            pc = json.load(open(args.pcfg, encoding="utf-8"))
            if pc.get("gold_rtt_ms") is not None:
                gold_rtt_ms = int(pc["gold_rtt_ms"])
            if pc.get("gold_streak_min") is not None:
                gold_streak_min = int(pc["gold_streak_min"])
            if pc.get("quarantine_after") is not None:
                quarantine_after = int(pc["quarantine_after"])
        except Exception:  # noqa: BLE001 — panel config is best-effort
            pass

    data = json.load(open(args.inp, encoding="utf-8"))
    try:
        state = json.load(open(args.state, encoding="utf-8"))
    except Exception:  # noqa: BLE001 — first run has no state
        state = {}
    proxies = state.get("proxies", {})

    rescued, quarantined_now = [], 0
    published = []
    for r in data.get("results", []):
        k = key_of(r)
        rec = proxies.get(k, {"streak": 0, "dead_streak": 0, "alive_total": 0,
                              "dead_total": 0, "quarantined": False,
                              "first_seen": r.get("first_seen")})
        was_quarantined = rec.get("quarantined", False)
        if r["alive"]:
            rec["streak"] = int(rec.get("streak", 0)) + 1
            rec["dead_streak"] = 0
            rec["alive_total"] = int(rec.get("alive_total", 0)) + 1
            rec["last_alive"] = r.get("last_seen") or now_iso()
            if was_quarantined:
                rec["quarantined"] = False
                rescued.append(k)
            streak, rtt = rec["streak"], r.get("rtt_ms")
            if streak >= gold_streak_min and rtt is not None and rtt <= gold_rtt_ms:
                r["tier"] = "gold"
            elif streak >= 1:
                r["tier"] = "silver"
            else:
                r["tier"] = "bronze"
            published.append(r)
        else:
            rec["dead_streak"] = int(rec.get("dead_streak", 0)) + 1
            rec["dead_total"] = int(rec.get("dead_total", 0)) + 1
            rec["streak"] = 0
            if rec["dead_streak"] >= quarantine_after:
                rec["quarantined"] = True
        rec["first_seen"] = rec.get("first_seen") or r.get("first_seen")
        proxies[k] = rec
    quarantined_now = sum(1 for rec in proxies.values() if rec.get("quarantined"))

    order = {"gold": 0, "silver": 1, "bronze": 2}
    published.sort(key=lambda r: (order[r["tier"]], r.get("rtt_ms") or 9999, r["server"]))

    tiers = {t: [r for r in published if r["tier"] == t] for t in ("gold", "silver", "bronze")}
    rtts = [r["rtt_ms"] for r in published if r.get("rtt_ms") is not None]
    checked = data.get("checked", len(data.get("results", [])))
    alive = len(published)

    out_files = {
        "links.json": {"generated_at": now_iso(), "run_id": args.run_id,
                       "count": len(published),
                       "links": [{**r, "link": link_of(r)} for r in published]},
        "proxies.txt": "\n".join(link_of(r) for r in published) + "\n",
        "best.json": {"generated_at": now_iso(), "run_id": args.run_id,
                      "tiers": {t: [{"link": link_of(r), "server": r["server"],
                                     "port": r["port"], "rtt_ms": r.get("rtt_ms"),
                                     "streak": proxies[key_of(r)]["streak"],
                                     "secret_type": r["secret_type"]}
                                    for r in tiers[t]]
                                for t in ("gold", "silver", "bronze")}},
        "stats.json": {"generated_at": now_iso(), "run_id": args.run_id,
                       "unique_candidates": len(data.get("results", [])),
                       "checked": checked, "alive": alive,
                       "alive_rate": round(100 * alive / checked, 1) if checked else 0,
                       "median_rtt_ms": statistics.median(rtts) if rtts else None,
                       "tier_counts": {t: len(tiers[t]) for t in tiers},
                       "quarantined_total": quarantined_now,
                       "rescued_this_run": len(rescued),
                       "sources_ok": sum(1 for h in data.get("sources_health", []) if h["ok"]),
                       "sources_total": len(data.get("sources_health", []))},
        "sources-health.json": {"generated_at": now_iso(),
                                "sources": data.get("sources_health", [])},
        "heartbeat.json": {"last_run_utc": now_iso(), "run_id": args.run_id, "ok": True},
        "state.json": {"updated_at": now_iso(), "proxies": proxies},
    }
    import os
    os.makedirs(args.out, exist_ok=True)
    for name, payload in out_files.items():
        path = f"{args.out}/{name}"
        if name.endswith(".txt"):
            open(path, "w", encoding="utf-8").write(payload)
        else:
            json.dump(payload, open(path, "w", encoding="utf-8"),
                      ensure_ascii=False, indent=1)

    print(f"[score] published={alive} tiers={{gold: {len(tiers['gold'])}, "
          f"silver: {len(tiers['silver'])}, bronze: {len(tiers['bronze'])}}} "
          f"rescued={len(rescued)} quarantined={quarantined_now}")


if __name__ == "__main__":
    main()
