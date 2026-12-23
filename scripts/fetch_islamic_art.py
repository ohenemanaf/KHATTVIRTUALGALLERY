"""
Fetch 50 authentic, CC0 Public-Domain Islamic art & aesthetic design pictures
from the Cleveland Museum of Art Open Access API (Department: Islamic Art, CC0)
and save them locally inside apps/gallery/public/artworks/islamic-collection/.

Generates:
  - apps/gallery/public/artworks/islamic-collection/01.jpg .. 50.jpg
  - apps/gallery/src/data/islamicCollection.json
  - docs/ASSET_PROVENANCE.md
"""

from __future__ import annotations

import json
import pathlib
import re
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMG_DIR = ROOT / "apps" / "gallery" / "public" / "artworks" / "islamic-collection"
JSON_OUT = ROOT / "apps" / "gallery" / "src" / "data" / "islamicCollection.json"
PROV_OUT = ROOT / "docs" / "ASSET_PROVENANCE.md"

TARGET_COUNT = 50
USER_AGENT = "KhattVirtualGallery/1.0 (https://github.com/ohenemanaf/KHATTVIRTUALGALLERY)"

QUERIES = [
    ("tile", "Iznik & Geometric Tiles", 10),
    ("folio", "Illuminated Manuscripts", 10),
    ("calligraphy", "Classical Calligraphy", 8),
    ("carpet", "Textiles & Carpets", 8),
    ("mihrab", "Islamic Architecture & Panels", 6),
    ("arabesque", "Arabesque & Ornament", 6),
    ("geometric", "Geometric Design", 6),
    ("", "Islamic Art Heritage", 50),  # general Department: Islamic Art fallback
]

COLLECTION_AR: dict[str, str] = {
    "Iznik & Geometric Tiles": "بلاط إزنيك والزخارف الهندسية",
    "Islamic Architecture & Panels": "العمارة الإسلامية واللوحات",
    "Arabesque & Ornament": "التوريق والزخرفة الإسلامية",
    "Illuminated Manuscripts": "المخطوطات المذهّبة",
    "Classical Calligraphy": "الخط العربي الكلاسيكي",
    "Geometric Design": "التصميم الهندسي الإسلامي",
    "Textiles & Carpets": "المنسوجات والسجاد الإسلامي",
    "Islamic Art Heritage": "روائع الفن الإسلامي",
}


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:48] or "islamic-art"


def fetch_json(url: str, timeout: int = 20) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_bytes(url: str, timeout: int = 25) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def classify_collection(title: str, technique: str, default_col: str) -> str:
    blob = f"{title} {technique}".lower()
    if any(k in blob for k in ("tile", "iznik", "ceramic", "fritware")):
        return "Iznik & Geometric Tiles"
    if any(k in blob for k in ("quran", "qur'an", "folio", "manuscript", "illuminat", "page")):
        return "Illuminated Manuscripts"
    if any(k in blob for k in ("calligraph", "kufic", "naskh", "inscription")):
        return "Classical Calligraphy"
    if any(k in blob for k in ("carpet", "rug", "textile", "silk", "velvet", "brocade")):
        return "Textiles & Carpets"
    if any(k in blob for k in ("mihrab", "mosque", "panel", "arch", "door", "window")):
        return "Islamic Architecture & Panels"
    if any(k in blob for k in ("arabesque", "floral", "blossom")):
        return "Arabesque & Ornament"
    return default_col


def main() -> None:
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    JSON_OUT.parent.mkdir(parents=True, exist_ok=True)
    PROV_OUT.parent.mkdir(parents=True, exist_ok=True)

    # Clear any old partial files
    for old in IMG_DIR.glob("*.jpg"):
        old.unlink()

    seen_ids: set[int] = set()
    items: list[dict] = []

    print(f"Fetching {TARGET_COUNT} CC0 Islamic art pictures from Cleveland Museum of Art Open Access API...")

    for query, default_col, max_for_query in QUERIES:
        if len(items) >= TARGET_COUNT:
            break
        params = {
            "department": "Islamic Art",
            "cc0": "1",
            "has_image": "1",
            "limit": "40" if query else "80",
        }
        if query:
            params["q"] = query
        url = "https://openaccess-api.clevelandart.org/api/artworks/?" + urllib.parse.urlencode(params)
        try:
            res = fetch_json(url)
        except Exception as exc:
            print(f"  [warn] query '{query}' failed: {exc}")
            continue

        rows = res.get("data") or []
        print(f"  query='{query or '*'}': {len(rows)} CC0 objects")
        picked = 0

        for obj in rows:
            if len(items) >= TARGET_COUNT or picked >= max_for_query:
                break
            oid = obj.get("id")
            if not oid or oid in seen_ids:
                continue

            images = obj.get("images") or {}
            web_img = images.get("web") or {}
            img_url = (web_img.get("url") or "").strip()
            if not img_url:
                continue

            title = (obj.get("title") or "").strip()
            if not title or len(title) < 3:
                continue

            seen_ids.add(oid)
            try:
                img_bytes = download_bytes(img_url)
            except Exception as exc:
                print(f"    [skip] {oid}: {exc}")
                continue

            if len(img_bytes) < 12_000 or img_bytes[:2] != b"\xff\xd8":
                continue

            idx = len(items) + 1
            filename = f"{idx:02d}.jpg"
            (IMG_DIR / filename).write_bytes(img_bytes)

            cultures = obj.get("culture") or []
            culture = ", ".join(cultures) if isinstance(cultures, list) and cultures else "Islamic World"
            date = (obj.get("creation_date") or "Historic").strip()
            medium = (obj.get("technique") or obj.get("type") or "Islamic Art").strip()
            dimensions = (obj.get("measurements") or "").strip()
            credit = (obj.get("creditline") or "Cleveland Museum of Art (CC0)").strip()
            src_url = (obj.get("url") or f"https://www.clevelandart.org/art/{oid}").strip()
            col_name = classify_collection(title, medium, default_col)

            items.append(
                {
                    "index": idx,
                    "id": f"cma_islamic_{idx:02d}",
                    "slug": f"{slugify(title)}-{oid}",
                    "title": title,
                    "arabicCollection": COLLECTION_AR.get(col_name, "روائع الفن الإسلامي"),
                    "culture": culture,
                    "dynasty": "",
                    "period": "",
                    "date": date,
                    "medium": medium,
                    "dimensions": dimensions,
                    "collection": col_name,
                    "imageUrl": f"/artworks/islamic-collection/{filename}",
                    "metObjectId": oid,
                    "sourceUrl": src_url,
                    "creditLine": f"{credit} — Cleveland Museum of Art (CC0)",
                    "license": "CC0 1.0 Universal (Public Domain)",
                }
            )
            picked += 1
            print(f"    [{idx:02d}/{TARGET_COUNT}] {title[:52]} ({len(img_bytes)//1024} KB)")
            time.sleep(0.03)

    JSON_OUT.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")

    lines = [
        "# Asset Provenance — Islamic Art Heritage Collection",
        "",
        f"All {len(items)} images in `apps/gallery/public/artworks/islamic-collection/` are authentic",
        "public-domain museum works licensed under **CC0 1.0 Universal (Public Domain)** via the",
        "**Cleveland Museum of Art Open Access API** (`Department: Islamic Art`, `cc0=1`).",
        "",
        "| # | File | Title | Culture | Date | Collection | Source ID | Source Link |",
        "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    for it in items:
        safe_title = it["title"].replace("|", "/")
        lines.append(
            f"| {it['index']:02d} | `{pathlib.Path(it['imageUrl']).name}` | {safe_title} | "
            f"{it['culture'].replace('|', '/')} | {it['date'].replace('|', '/')} | "
            f"{it['collection']} | `{it['metObjectId']}` | [View]({it['sourceUrl']}) |"
        )
    PROV_OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")

    total_kb = sum(p.stat().st_size for p in IMG_DIR.glob("*.jpg")) // 1024
    print(f"DONE: Saved {len(items)} images ({total_kb} KB total) to {IMG_DIR}")


if __name__ == "__main__":
    main()
