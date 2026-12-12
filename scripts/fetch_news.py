#!/usr/bin/env python3
"""Fetch cybersecurity RSS/Atom feeds and write data/news.json.

Standard library only, so the GitHub Action needs no pip install.
Only titles, links, source and date are stored (no article text).
"""
import json
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

FEEDS = [
    # (display name, tag, feed URL)
    ("The Hacker News", "news", "https://feeds.feedburner.com/TheHackersNews"),
    ("BleepingComputer", "news", "https://www.bleepingcomputer.com/feed/"),
    ("Krebs on Security", "news", "https://krebsonsecurity.com/feed/"),
    ("Dark Reading", "news", "https://www.darkreading.com/rss.xml"),
    ("SANS ISC", "threat-intel", "https://isc.sans.edu/rssfeed.xml"),
    ("The DFIR Report", "dfir", "https://thedfirreport.com/feed/"),
    ("CISA Advisories", "advisory", "https://www.cisa.gov/cybersecurity-advisories/all.xml"),
]

PER_SOURCE = 10      # newest items kept per source
TOTAL = 60           # total items written to the page
OUT = Path(__file__).resolve().parent.parent / "data" / "news.json"
UA = "Mozilla/5.0 (personal portfolio news fetcher)"


def text(el, *names):
    """Return stripped text of the first matching child (namespace-agnostic)."""
    for child in el:
        tag = child.tag.split("}")[-1]
        if tag in names and (child.text or "").strip():
            return child.text.strip()
    return ""


def link_of(el):
    for child in el:
        tag = child.tag.split("}")[-1]
        if tag == "link":
            href = child.get("href")
            if href and child.get("rel", "alternate") == "alternate":
                return href.strip()
            if child.text and child.text.strip():
                return child.text.strip()
    return ""


def parse_date(raw):
    if not raw:
        return None
    try:
        dt = parsedate_to_datetime(raw)          # RSS (RFC 822)
    except (TypeError, ValueError):
        try:
            dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))  # Atom (ISO 8601)
        except ValueError:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def fetch(name, tag, url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as resp:
        root = ET.fromstring(resp.read())
    entries = [e for e in root.iter() if e.tag.split("}")[-1] in ("item", "entry")]
    items = []
    for e in entries:
        title = text(e, "title")
        link = link_of(e)
        dt = parse_date(text(e, "pubDate", "published", "updated", "date"))
        if not title or not link:
            continue
        items.append({
            "title": " ".join(title.split()),
            "link": link,
            "source": name,
            "tag": tag,
            "published": dt.isoformat() if dt else None,
        })
    items.sort(key=lambda i: i["published"] or "", reverse=True)
    return items[:PER_SOURCE]


def main():
    all_items, errors = [], []
    for name, tag, url in FEEDS:
        try:
            got = fetch(name, tag, url)
            all_items.extend(got)
            print(f"[ok]   {name}: {len(got)} items")
        except Exception as exc:  # one broken feed must not break the page
            errors.append(name)
            print(f"[fail] {name}: {exc}", file=sys.stderr)

    if not all_items:
        print("No items fetched; keeping previous news.json", file=sys.stderr)
        return 1

    all_items.sort(key=lambda i: i["published"] or "", reverse=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "failed_sources": errors,
        "items": all_items[:TOTAL],
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {min(len(all_items), TOTAL)} items to {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
