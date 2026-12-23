"""FastAPI application for the KhattVirtualGallery Computational Typography Engine."""

import os
import re
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import (
    SessionLocal,
    delete_artwork_record,
    get_artwork_model,
    init_db,
    list_artwork_models,
    upsert_artwork,
)
from .engine.exporter import export_png_bytes
from .engine.shaper import apply_kashida, shape_text
from .engine.vectorizer import (
    normalize_and_compose_with_marks,
    vectorize_arabic_separated,
    vectorize_shaped_run,
)
from .engine.weaver import WeaveResult, compose_artwork_svg
from .schemas import (
    ArtworkV1Model,
    CreatorModel,
    DimensionsModel,
    MetadataModel,
    SourceTextModel,
    TitleModel,
    WeaveRequest,
    WeaveResponse,
    WeaveStatsModel,
)
from .security import (
    SlidingWindowRateLimiter,
    parse_allowed_origins,
    validate_safe_svg,
)

FONTS_DIR = Path(__file__).resolve().parents[1] / "assets" / "fonts"
ARABIC_FONT = FONTS_DIR / "amiri-bold.ttf"
ENGLISH_SERIF_FONT = FONTS_DIR / "cormorant-semibold.ttf"
ENGLISH_SANS_FONT = FONTS_DIR / "inter-semibold.ttf"

ENGLISH_FONT_REGISTRY: dict[str, tuple[Path, str]] = {
    "montserrat": (FONTS_DIR / "montserrat-extrabold.ttf", "Montserrat"),
    "bebas-neue": (FONTS_DIR / "bebas-neue.ttf", "Bebas Neue"),
    "playfair-display": (FONTS_DIR / "playfair-black.ttf", "Playfair Display"),
    "cormorant": (ENGLISH_SERIF_FONT, "Cormorant Garamond"),
    "inter": (ENGLISH_SANS_FONT, "Inter"),
}


def _slugify(text: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return cleaned or "khatt-composition"


def _select_english_font(english_font: str | None, weaving_style: str) -> tuple[Path, str]:
    if english_font:
        key = english_font.lower().strip().replace(" ", "-")
        if key in ENGLISH_FONT_REGISTRY:
            path, label = ENGLISH_FONT_REGISTRY[key]
            if path.exists():
                return path, label
    low = weaving_style.lower()
    if "horizon" in low or "kufic" in low or "contemporary" in low:
        fallback = ENGLISH_FONT_REGISTRY["bebas-neue"]
        if fallback[0].exists():
            return fallback
        return ENGLISH_SANS_FONT, "Inter"
    fallback = ENGLISH_FONT_REGISTRY["montserrat"]
    if fallback[0].exists():
        return fallback
    return ENGLISH_SERIF_FONT, "Cormorant Garamond"


def _run_weave_pipeline(req: WeaveRequest) -> tuple[WeaveResult, int, int, str]:
    ar_text = req.arabicText.strip()
    en_text = req.englishText.strip()
    if not ar_text or not en_text:
        raise HTTPException(status_code=422, detail="Both arabicText and englishText must be non-empty.")

    if not ARABIC_FONT.exists():
        raise HTTPException(status_code=503, detail="Typography engine font assets are not prepared.")

    en_font, en_font_label = _select_english_font(req.englishFont, req.weavingStyle)
    if not en_font.exists():
        en_font, en_font_label = ENGLISH_SERIF_FONT, "Cormorant Garamond"

    shaped_ar_text = apply_kashida(ar_text, req.kashida) if req.kashida > 0 else ar_text

    ar_run = shape_text(shaped_ar_text, ARABIC_FONT, direction="rtl", script="Arab", language="ar")
    en_run = shape_text(en_text.upper(), en_font, direction="ltr", script="Latn", language="en")

    ar_body_raw, ar_marks_raw = vectorize_arabic_separated(ar_run, ARABIC_FONT)
    en_raw_geom = vectorize_shaped_run(en_run, en_font)

    style_id = _slugify(req.weavingStyle)
    ar_body, ar_marks, en_comp = normalize_and_compose_with_marks(
        ar_body_raw,
        ar_marks_raw,
        en_raw_geom,
        style_id=style_id,
    )

    result = compose_artwork_svg(
        arabic_geom=ar_body,
        english_geom=en_comp,
        weaving_style=req.weavingStyle,
        background=req.palette.background,
        arabic_fill=req.palette.arabicFill,
        english_fill=req.palette.englishFill,
        accent=req.palette.accent,
        weave_gap=req.weaveGap,
        rhythm=req.rhythm,
        arabic_marks_geom=ar_marks,
        ink_style=req.inkStyle,
        watermark=req.watermark,
    )
    return result, len(ar_run.glyphs), len(en_run.glyphs), en_font_label


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="KhattVirtualGallery Typography Engine",
    version="1.0.0",
    lifespan=lifespan,
)

rate_limiter = SlidingWindowRateLimiter(
    max_requests=int(os.environ.get("KHATT_RATE_LIMIT_PER_MIN", "60")),
    window_seconds=60,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=parse_allowed_origins(os.environ.get("KHATT_ALLOWED_ORIGINS")),
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("X-Frame-Options", "DENY")
    return response


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/api/v1/health")
def health():
    fonts_loaded = ARABIC_FONT.exists() and ENGLISH_SERIF_FONT.exists() and ENGLISH_SANS_FONT.exists()
    return {
        "status": "ok",
        "engine": "harfbuzz+fonttools+shapely",
        "fontsLoaded": fonts_loaded,
    }


@app.post("/api/v1/weave", response_model=WeaveResponse)
def weave_artwork(req: WeaveRequest, request: Request):
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check(client_ip)
    result, ar_count, en_count, en_font_label = _run_weave_pipeline(req)
    en_clean = req.englishText.strip()
    ar_clean = req.arabicText.strip()
    now = datetime.now(timezone.utc)
    stamp = int(time.time() * 1000)
    artwork_id = f"art_engine_{stamp}"
    slug = f"{_slugify(en_clean)}-{stamp % 100000}"

    artwork = ArtworkV1Model(
        contractVersion="1.0",
        id=artwork_id,
        slug=slug,
        hallId=req.hallId,
        collection="Visitor Creations",
        title=TitleModel(en=en_clean, ar=ar_clean),
        sourceText=SourceTextModel(en=en_clean.upper(), ar=ar_clean),
        designStyle=req.designStyle,
        styleId=_slugify(req.weavingStyle),
        weavingStyle=req.weavingStyle,
        weavingExplanation=(
            f"Shaped via HarfBuzz (RTL/LTR) and woven via Shapely boolean knockouts at "
            f"{result.intersection_count} geometric crossings ({req.rhythm}, {req.weaveGap:.1f}px gap)."
        ),
        category="Personal Names",
        creator=CreatorModel(name="Khatt Typography Engine", origin="HarfBuzz + Shapely"),
        dimensions=DimensionsModel(width=1000, height=1000, aspectRatio=1.0),
        svg=result.svg,
        palette=req.palette,
        curatorialNote=(
            f'Computationally interwoven Arabic–English artwork pairing "{en_clean}" with '
            f'"{ar_clean}" across {result.intersection_count} real vector crossings.'
        ),
        metadata=MetadataModel(
            medium="Computational Interwoven Vector (SVG)",
            script=f"Amiri Naskh / {en_font_label}",
            year=str(now.year),
            dimensionsCm="130 × 130 cm",
            provenance="Generated by KhattVirtualGallery Typography Engine",
        ),
        createdAt=now.isoformat().replace("+00:00", "Z"),
    )

    stats = WeaveStatsModel(
        arabicGlyphCount=ar_count,
        englishGlyphCount=en_count,
        intersectionCount=result.intersection_count,
        rawIntersectionArea=round(result.raw_intersection_area, 2),
        wovenIntersectionArea=round(result.woven_intersection_area, 2),
        weaveGap=req.weaveGap,
        rhythm=req.rhythm,
    )
    return WeaveResponse(artwork=artwork, stats=stats)


@app.get("/api/v1/artworks", response_model=list[ArtworkV1Model])
def list_artworks(db: Session = Depends(get_db)):
    return list_artwork_models(db)


@app.get("/api/v1/artworks/{artwork_id}", response_model=ArtworkV1Model)
def get_artwork(artwork_id: str, db: Session = Depends(get_db)):
    art = get_artwork_model(db, artwork_id)
    if not art:
        raise HTTPException(status_code=404, detail="Artwork not found")
    return art


@app.post("/api/v1/artworks", response_model=ArtworkV1Model, status_code=201)
def create_artwork(artwork: ArtworkV1Model, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check(client_ip)
    validate_safe_svg(artwork.svg)
    return upsert_artwork(db, artwork)


@app.delete("/api/v1/artworks/{artwork_id}", status_code=204)
def delete_artwork(artwork_id: str, db: Session = Depends(get_db)):
    if not delete_artwork_record(db, artwork_id):
        raise HTTPException(status_code=404, detail="Artwork not found")
    return Response(status_code=204)


@app.post("/api/v1/artworks/{artwork_id}/export")
def export_artwork(
    artwork_id: str,
    format: Literal["svg", "png"] = Query(default="svg"),
    db: Session = Depends(get_db),
):
    art = get_artwork_model(db, artwork_id)
    if not art:
        raise HTTPException(status_code=404, detail="Artwork not found")

    if format == "svg":
        return Response(
            content=art.svg.encode("utf-8"),
            media_type="image/svg+xml",
            headers={"Content-Disposition": f'attachment; filename="{art.slug}.svg"'},
        )

    # Regenerate crisp supersampled PNG from engine geometry
    req = WeaveRequest(
        arabicText=art.sourceText.ar,
        englishText=art.sourceText.en,
        weavingStyle=art.weavingStyle,
        designStyle=art.designStyle,
        palette=art.palette,
        hallId=art.hallId,
    )
    result, _, _, _ = _run_weave_pipeline(req)
    png_bytes = export_png_bytes(
        result.arabic_geom,
        result.english_geom,
        background=art.palette.background,
        arabic_fill=art.palette.arabicFill,
        english_fill=art.palette.englishFill,
        size=1000,
    )
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={"Content-Disposition": f'attachment; filename="{art.slug}.png"'},
    )
