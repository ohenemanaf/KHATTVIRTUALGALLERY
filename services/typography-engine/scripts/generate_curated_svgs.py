"""Generates real HarfBuzz + FontTools + Shapely interwoven SVGs for all 10 curated artworks."""

import json
import sys
from pathlib import Path

SERVICE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = SERVICE_ROOT.parents[1]
sys.path.insert(0, str(SERVICE_ROOT))

from app.main import _run_weave_pipeline
from app.schemas import PaletteModel, WeaveRequest

CURATED_SPECS = [
    {
        "id": "art_entrance_01",
        "ar": "ليلى",
        "en": "LAYLA",
        "weavingStyle": "Octagonal Halo Braid",
        "palette": {"background": "#12151c", "arabicFill": "#d4af37", "englishFill": "#f4f1ea", "accent": "#167c80"},
    },
    {
        "id": "art_turquoise_01",
        "ar": "طارق",
        "en": "TARIQ",
        "weavingStyle": "Kufic Lattice Lock",
        "palette": {"background": "#0c282b", "arabicFill": "#5eead4", "englishFill": "#f8fafc", "accent": "#2dd4bf"},
    },
    {
        "id": "art_gold_01",
        "ar": "أمينة",
        "en": "AMINA",
        "weavingStyle": "Concentric Medallion Weave",
        "palette": {"background": "#14120e", "arabicFill": "#eab308", "englishFill": "#fef3c7", "accent": "#ca8a04"},
    },
    {
        "id": "art_typography_01",
        "ar": "زيد",
        "en": "ZAYD",
        "weavingStyle": "Horizon Ribbon Interlock",
        "palette": {"background": "#0f2922", "arabicFill": "#a7f3d0", "englishFill": "#ffffff", "accent": "#34d399"},
    },
    {
        "id": "art_ivory_01",
        "ar": "نور",
        "en": "NOUR",
        "weavingStyle": "Concentric Medallion Weave",
        "palette": {"background": "#f5f1e8", "arabicFill": "#2c2822", "englishFill": "#8c734b", "accent": "#c9a24d"},
    },
    {
        "id": "art_night_01",
        "ar": "عمر",
        "en": "OMAR",
        "weavingStyle": "Astrolabe Arc Cross-Weave",
        "palette": {"background": "#090e1a", "arabicFill": "#7dd3fc", "englishFill": "#e2e8f0", "accent": "#38bdf8"},
    },
    {
        "id": "art_west_02",
        "ar": "سلام",
        "en": "SALAM",
        "weavingStyle": "Horizon Ribbon Interlock",
        "palette": {"background": "#111827", "arabicFill": "#e5e7eb", "englishFill": "#93c5fd", "accent": "#60a5fa"},
    },
    {
        "id": "art_east_02",
        "ar": "يوسف",
        "en": "YUSUF",
        "weavingStyle": "Kufic Lattice Lock",
        "palette": {"background": "#1c1917", "arabicFill": "#f5f5f4", "englishFill": "#d6d3d1", "accent": "#a8a29e"},
    },
    {
        "id": "art_courtyard_01",
        "ar": "مريم",
        "en": "MARIAM",
        "weavingStyle": "Concentric Medallion Weave",
        "palette": {"background": "#142621", "arabicFill": "#d1fae5", "englishFill": "#f8fafc", "accent": "#34d399"},
    },
    {
        "id": "art_courtyard_02",
        "ar": "خالد",
        "en": "KHALID",
        "weavingStyle": "Octagonal Halo Braid",
        "palette": {"background": "#181512", "arabicFill": "#facc15", "englishFill": "#fafaf9", "accent": "#ca8a04"},
    },
]

OUT_PATH = REPO_ROOT / "apps" / "gallery" / "src" / "data" / "curatedWovenSvgs.json"


def main() -> None:
    output: dict[str, dict[str, object]] = {}
    for spec in CURATED_SPECS:
        req = WeaveRequest(
            arabicText=spec["ar"],
            englishText=spec["en"],
            weavingStyle=spec["weavingStyle"],
            weaveGap=7.5,
            rhythm="alternating",
            palette=PaletteModel(**spec["palette"]),
        )
        result, ar_count, en_count = _run_weave_pipeline(req)
        output[spec["id"]] = {
            "svg": result.svg,
            "intersectionCount": result.intersection_count,
        }
        print(
            f"{spec['id']:18s} | {spec['en']:6s} ({en_count}) × {spec['ar']} ({ar_count}) | "
            f"crossings={result.intersection_count:2d} | raw={result.raw_intersection_area:7.1f} -> "
            f"woven={result.woven_intersection_area:4.1f} | svg={len(result.svg):,} B"
        )

    OUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nWrote {OUT_PATH} ({OUT_PATH.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
