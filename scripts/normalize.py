#!/usr/bin/env python3
"""SAVIMU normalizer — decode, classify and dedupe raw proxy links.

Secret handling (hex = lowercase canonical form):
  plain   : 32 hex chars (16 raw bytes)
  padded  : 'dd' prefix — secure/padded variant
  faketls : 'ee' prefix — FakeTLS, SNI domain rides in the tail bytes
  base64/base64url forms (mtg-style) are decoded to bytes first, then classified.

Dedup key: (server, port, secret_hex). Duplicate sources are merged.
Output: { generated_at, sources_health[], candidates[] }
"""
import argparse
import base64
import json
import os
import re
from datetime import datetime, timezone

HEX_RE = re.compile(r"^[0-9A-Fa-f]+$")
DOMAIN_RE = re.compile(r"^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$")
B64_ALPHABET_RE = re.compile(r"^[A-Za-z0-9+/_-]+$")


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def classify_hex(h: str):
    """(secret_hex, secret_type, faketls_domain) from a canonical hex string."""
    if h.startswith("ee") and len(h) >= 34:
        # 'ee' + 16-byte key; the tail (if any) rides the FakeTLS SNI domain
        domain = None
        tail = h[34:]
        if len(tail) >= 4 and len(tail) % 2 == 0:
            try:
                decoded = bytes.fromhex(tail).decode("ascii", errors="ignore").strip().lower()
                if 3 <= len(decoded) <= 63 and DOMAIN_RE.match(decoded):
                    domain = decoded
            except ValueError:
                pass
        return h, "faketls", domain
    if h.startswith("dd"):
        return h, "padded", None
    if len(h) == 32:
        return h, "plain", None
    return h, "unknown", None


def decode_secret(secret: str):
    """Return canonical hex form of the secret, or None if undecodable."""
    s = secret.strip()
    if HEX_RE.match(s):
        return s.lower()
    if B64_ALPHABET_RE.match(s) and len(s) >= 8:
        padded = s.replace("-", "+").replace("_", "/")
        padded += "=" * (-len(padded) % 4)
        try:
            return base64.b64decode(padded).hex()
        except Exception:  # noqa: BLE001 — malformed base64 falls through
            return None
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="inp", default="artifacts/candidates_raw.json")
    ap.add_argument("--out", default="artifacts/candidates.json")
    args = ap.parse_args()

    raw = json.load(open(args.inp, encoding="utf-8"))
    merged = {}
    skipped = 0
    for e in raw.get("entries", []):
        hexs = decode_secret(e.get("secret", ""))
        if not hexs:
            skipped += 1
            continue
        key = (e["server"], e["port"], hexs)
        if key in merged:
            item = merged[key]
            if e["source"]["name"] not in item["sources"]:
                item["sources"].append(e["source"]["name"])
        else:
            secret_hex, stype, domain = classify_hex(hexs)
            merged[key] = {
                "server": e["server"],
                "port": e["port"],
                "secret": secret_hex,
                "secret_type": stype,
                "faketls_domain": domain,
                "sources": [e["source"]["name"]],
                "first_seen": e.get("fetched_at", now_iso()),
                "last_seen": e.get("fetched_at", now_iso()),
            }

    candidates = sorted(merged.values(), key=lambda c: (c["server"], c["port"], c["secret"]))
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    out = {"generated_at": now_iso(),
           "sources_health": raw.get("sources_health", []),
           "raw_entries": len(raw.get("entries", [])),
           "skipped_invalid": skipped,
           "candidates": candidates}
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)

    types = {}
    for c in candidates:
        types[c["secret_type"]] = types.get(c["secret_type"], 0) + 1
    print(f"[normalize] raw={out['raw_entries']} unique={len(candidates)} "
          f"skipped_invalid={skipped} types={types}")


if __name__ == "__main__":
    main()
