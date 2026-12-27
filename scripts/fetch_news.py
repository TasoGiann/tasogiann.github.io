#!/usr/bin/env python3
"""Fetch cybersecurity RSS/Atom feeds and write data/news.json.

Standard library only, so the GitHub Action needs no pip install.
Only titles, links, source and date are stored (no article text).
"""
import json
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

GNEWS_GR = ("https://news.google.com/rss/search?q=%CE%BA%CF%85%CE%B2%CE%B5%CF%81%CE%BD%CE%BF%CE%B1%CF%83%CF%86%CE%AC%CE%BB%CE%B5%CE%B9%CE%B1"
            "+OR+%CE%BA%CF%85%CE%B2%CE%B5%CF%81%CE%BD%CE%BF%CE%B5%CF%80%CE%AF%CE%B8%CE%B5%CF%83%CE%B7"
            "+OR+%CE%BA%CF%85%CE%B2%CE%B5%CF%81%CE%BD%CE%BF%CE%AD%CE%B3%CE%BA%CE%BB%CE%B7%CE%BC%CE%B1"
            "&hl=el&gl=GR&ceid=GR:el")  # κυβερνοασφάλεια OR κυβερνοεπίθεση OR κυβερνοέγκλημα

FEEDS = [
    # (display name, tag, feed URL, language)
    ("The Hacker News", "news", "https://feeds.feedburner.com/TheHackersNews", "en"),
    ("BleepingComputer", "news", "https://www.bleepingcomputer.com/feed/", "en"),
    ("Krebs on Security", "news", "https://krebsonsecurity.com/feed/", "en"),
    ("Dark Reading", "news", "https://www.darkreading.com/rss.xml", "en"),
    ("SANS ISC", "threat-intel", "https://isc.sans.edu/rssfeed.xml", "en"),
    ("The DFIR Report", "dfir", "https://thedfirreport.com/feed/", "en"),
    ("CISA Advisories", "advisory", "https://www.cisa.gov/cybersecurity-advisories/all.xml", "en"),
    # Greek
    ("SecNews", "security", "https://www.secnews.gr/category/security/feed/", "el"),
    ("Google News GR", "news", GNEWS_GR, "el"),
]

PER_SOURCE = {"en": 10, "el": 25}   # newest items kept per source
TOTAL = {"en": 60, "el": 40}        # items kept per language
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


def fetch(name, tag, url, lang):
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
        if dt and dt > datetime.now(timezone.utc) + timedelta(hours=2):
            continue  # skip future-dated items (event announcements etc.)
        title = " ".join(title.split())
        source = name
        publisher = text(e, "source")  # Google News names the real outlet here
        if publisher:
            source = publisher
            if title.endswith(" - " + publisher):
                title = title[: -len(" - " + publisher)]
        items.append({
            "title": title,
            "link": link,
            "source": source,
            "tag": tag,
            "lang": lang,
            "published": dt.isoformat() if dt else None,
        })
    items.sort(key=lambda i: i["published"] or "", reverse=True)
    return items[:PER_SOURCE[lang]]


def main():
    all_items, errors = [], []
    for name, tag, url, lang in FEEDS:
        try:
            got = fetch(name, tag, url, lang)
            all_items.extend(got)
            print(f"[ok]   {name}: {len(got)} items")
        except Exception as exc:  # one broken feed must not break the page
            errors.append(name)
            print(f"[fail] {name}: {exc}", file=sys.stderr)

    if not all_items:
        print("No items fetched; keeping previous news.json", file=sys.stderr)
        return 1

    all_items.sort(key=lambda i: i["published"] or "", reverse=True)
    # drop duplicate links, then cap each language separately
    seen, kept, count = set(), [], {"en": 0, "el": 0}
    for i in all_items:
        if i["link"] in seen or count[i["lang"]] >= TOTAL[i["lang"]]:
            continue
        seen.add(i["link"]); count[i["lang"]] += 1; kept.append(i)
    all_items = kept
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "failed_sources": errors,
        "items": all_items,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {count['en']} English + {count['el']} Greek items to {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
