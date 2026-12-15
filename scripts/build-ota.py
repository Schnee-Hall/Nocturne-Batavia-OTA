#!/usr/bin/env python3
"""Build ORIGINAL live manifest.json (from patches/) and events.json (from events/) for Nocturne Batavia OTA.
Files inside beta/ are NEVER included in manifest.json or events.json until promoted via mvupdate."""
import hashlib
import json
import os
import re
import sys
import urllib.parse
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATCHES_DIR = os.path.join(ROOT, "patches")
EVENTS_DIR = os.path.join(ROOT, "events")
MANIFEST_PATH = os.path.join(ROOT, "manifest.json")
EVENTS_OUT_PATH = os.path.join(ROOT, "events.json")

RAW_BASE = os.environ.get(
    "OTA_RAW_BASE",
    "https://raw.githubusercontent.com/zhakejs/Nocturne-Batavia-OTA/main/",
).rstrip("/") + "/"

IGNORE_NAMES = {".gitkeep", ".DS_Store", "Thumbs.db", "README.md"}
WIB = timezone(timedelta(hours=7))


def now_wib_iso():
    return datetime.now(WIB).replace(microsecond=0).isoformat()


def load_json_safe(path, default):
    if not os.path.isfile(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def bump_patch_version(ver_str):
    if not isinstance(ver_str, str):
        return "1.0.1"
    m = re.match(r"^(\d+)\.(\d+)\.(\d+)$", ver_str.strip())
    if not m:
        return "1.0.1"
    major, minor, patch = int(m.group(1)), int(m.group(2)), int(m.group(3))
    return f"{major}.{minor}.{patch + 1}"


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def build_manifest():
    old_manifest = load_json_safe(MANIFEST_PATH, {})
    old_version = old_manifest.get("version", "1.0.0")
    old_files = old_manifest.get("files", [])

    new_files = []
    if os.path.isdir(PATCHES_DIR):
        for dirpath, dirnames, filenames in os.walk(PATCHES_DIR):
            dirnames[:] = sorted(d for d in dirnames if not d.startswith("."))
            for fname in sorted(filenames):
                if fname in IGNORE_NAMES or fname.startswith("."):
                    continue
                full = os.path.join(dirpath, fname)
                rel = os.path.relpath(full, PATCHES_DIR).replace(os.sep, "/")
                url_rel = urllib.parse.quote("patches/" + rel, safe="/")
                new_files.append({
                    "path": rel,
                    "url": RAW_BASE + url_rel,
                    "sha256": sha256_file(full),
                    "size": os.path.getsize(full),
                })

    old_sig = [(x.get("path"), x.get("sha256")) for x in old_files if isinstance(x, dict)]
    new_sig = [(x["path"], x["sha256"]) for x in new_files]
    changed = old_sig != new_sig

    version = bump_patch_version(old_version) if changed else old_version
    updated_at = now_wib_iso() if changed else old_manifest.get("updatedAt", now_wib_iso())

    manifest = {
        "channel": "original",
        "version": version,
        "updatedAt": updated_at,
        "notes": f"Original Live OTA manifest ({len(new_files)} patch file).",
        "files": new_files,
    }
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
        f.write("\n")

    return version, len(new_files), changed


def build_events():
    old_events_doc = load_json_safe(EVENTS_OUT_PATH, {})
    old_version = old_events_doc.get("version", "1.0.0")
    old_events = old_events_doc.get("events", [])

    merged = []
    seen_ids = set()
    if os.path.isdir(EVENTS_DIR):
        for fname in sorted(os.listdir(EVENTS_DIR)):
            if not fname.endswith(".json") or fname.startswith("_") or fname.startswith("."):
                continue
            full = os.path.join(EVENTS_DIR, fname)
            if not os.path.isfile(full):
                continue
            with open(full, "r", encoding="utf-8") as f:
                data = json.load(f)
            items = data.get("events", []) if isinstance(data, dict) and "events" in data else [data]
            for ev in items:
                if not isinstance(ev, dict):
                    continue
                ev_id = str(ev.get("id", "")).strip()
                if not ev_id:
                    raise ValueError(f"Event di {fname} tidak punya field 'id'")
                if ev_id in seen_ids:
                    raise ValueError(f"Duplikat event id '{ev_id}' ditemukan di {fname}")
                seen_ids.add(ev_id)
                merged.append(ev)

    changed = merged != old_events
    version = bump_patch_version(old_version) if changed else old_version
    updated_at = now_wib_iso() if changed else old_events_doc.get("updatedAt", now_wib_iso())

    out_doc = {
        "channel": "original",
        "version": version,
        "updatedAt": updated_at,
        "events": merged,
    }
    with open(EVENTS_OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(out_doc, f, indent=2, ensure_ascii=False)
        f.write("\n")

    return version, len(merged), changed


def main():
    m_ver, m_cnt, m_chg = build_manifest()
    e_ver, e_cnt, e_chg = build_events()
    print(f"ORIGINAL manifest.json -> v{m_ver} ({m_cnt} file, changed={m_chg})")
    print(f"ORIGINAL events.json   -> v{e_ver} ({e_cnt} event, changed={e_chg})")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"ERROR build-ota: {exc}", file=sys.stderr)
        sys.exit(1)
