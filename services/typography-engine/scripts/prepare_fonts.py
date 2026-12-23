"""Converts self-hosted @fontsource WOFF fonts into TTFs for HarfBuzz & FontTools."""

from pathlib import Path
from fontTools.ttLib import TTFont

REPO_ROOT = Path(__file__).resolve().parents[3]
FONTSOURCE_DIR = REPO_ROOT / "apps" / "gallery" / "node_modules" / "@fontsource"
OUT_DIR = Path(__file__).resolve().parents[1] / "assets" / "fonts"

FONT_MAP = {
    "amiri-bold.ttf": FONTSOURCE_DIR / "amiri" / "files" / "amiri-arabic-700-normal.woff",
    "cormorant-semibold.ttf": FONTSOURCE_DIR / "cormorant-garamond" / "files" / "cormorant-garamond-latin-600-normal.woff",
    "inter-semibold.ttf": FONTSOURCE_DIR / "inter" / "files" / "inter-latin-600-normal.woff",
}


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for out_name, src_path in FONT_MAP.items():
        if not src_path.exists():
            raise FileNotFoundError(f"Source font not found: {src_path}")
        dest_path = OUT_DIR / out_name
        font = TTFont(str(src_path))
        font.flavor = None
        font.save(str(dest_path))
        print(f"Prepared {dest_path.name} ({dest_path.stat().st_size:,} bytes) — tables: {sorted(font.keys())}")


if __name__ == "__main__":
    main()
