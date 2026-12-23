"""Prepares static TTF fonts for HarfBuzz & FontTools.

1. Instantiates Khatt Studio variable TTFs (Montserrat-VF, PlayfairDisplay-VF)
   to static ExtraBold (800) and Black (900) weights so DecomposingRecordingPen
   extracts full display contours rather than thin defaults.
2. Ensures bebas-neue.ttf exists alongside amiri-bold.ttf, cormorant-semibold.ttf,
   and inter-semibold.ttf.
"""

import shutil
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

REPO_ROOT = Path(__file__).resolve().parents[3]
FONTSOURCE_DIR = REPO_ROOT / "apps" / "gallery" / "node_modules" / "@fontsource"
OUT_DIR = Path(__file__).resolve().parents[1] / "assets" / "fonts"

WOFF_MAP = {
    "cormorant-semibold.ttf": FONTSOURCE_DIR / "cormorant-garamond" / "files" / "cormorant-garamond-latin-600-normal.woff",
    "inter-semibold.ttf": FONTSOURCE_DIR / "inter" / "files" / "inter-latin-600-normal.woff",
}

STATIC_VF_INSTANCES = [
    ("Montserrat-VF.ttf", "montserrat-extrabold.ttf", {"wght": 800}),
    ("PlayfairDisplay-VF.ttf", "playfair-black.ttf", {"wght": 900}),
]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    # Ensure @fontsource WOFF fallbacks exist if not already present
    for out_name, src_path in WOFF_MAP.items():
        dest_path = OUT_DIR / out_name
        if not dest_path.exists() and src_path.exists():
            font = TTFont(str(src_path))
            font.flavor = None
            font.save(str(dest_path))
            print(f"Prepared {dest_path.name} ({dest_path.stat().st_size:,} bytes)")

    # Alias BebasNeue-Regular.ttf -> bebas-neue.ttf
    bebas_src = OUT_DIR / "BebasNeue-Regular.ttf"
    bebas_dst = OUT_DIR / "bebas-neue.ttf"
    if bebas_src.exists():
        shutil.copy2(bebas_src, bebas_dst)
        print(f"Copied {bebas_dst.name} ({bebas_dst.stat().st_size:,} bytes)")

    # Instantiate variable fonts to static display weights
    for vf_name, out_name, axes in STATIC_VF_INSTANCES:
        src_path = OUT_DIR / vf_name
        if not src_path.exists():
            raise FileNotFoundError(f"Variable font not found: {src_path}")
        dest_path = OUT_DIR / out_name
        vf = TTFont(str(src_path))
        static_font = instantiateVariableFont(vf, axes, inplace=False)
        static_font.save(str(dest_path))
        print(f"Instantiated {dest_path.name} ({dest_path.stat().st_size:,} bytes) with {axes}")


if __name__ == "__main__":
    main()
