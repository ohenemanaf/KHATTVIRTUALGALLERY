"""Unit tests for HarfBuzz shaping, FontTools vectorization, and Shapely over/under weaving."""

from pathlib import Path
from shapely.geometry import Polygon

from app.engine.shaper import apply_kashida, shape_text
from app.engine.vectorizer import (
    normalize_and_compose,
    normalize_and_compose_with_marks,
    vectorize_arabic_separated,
    vectorize_shaped_run,
)
from app.engine.weaver import compose_artwork_svg, weave_geometries

FONTS_DIR = Path(__file__).resolve().parents[1] / "assets" / "fonts"
AR_FONT = FONTS_DIR / "amiri-bold.ttf"
EN_FONT = FONTS_DIR / "cormorant-semibold.ttf"


def test_harfbuzz_arabic_rtl_shaping_and_ligature():
    run = shape_text("سلام", AR_FONT, direction="rtl", script="Arab", language="ar")
    assert len(run.glyphs) >= 2
    assert run.total_advance > 0
    assert run.units_per_em > 0

    # Arabic RTL shaping reorders glyphs right-to-left (cluster 1 precedes cluster 0)
    la_run = shape_text("لا", AR_FONT, direction="rtl", script="Arab", language="ar")
    assert len(la_run.glyphs) in (1, 2)
    assert la_run.glyphs[0].cluster >= la_run.glyphs[-1].cluster
    assert la_run.total_advance > 0


def test_vectorizer_preserves_counter_holes():
    run = shape_text("O", EN_FONT, direction="ltr", script="Latn", language="en")
    geom = vectorize_shaped_run(run, EN_FONT)
    assert not geom.is_empty
    polys = [geom] if isinstance(geom, Polygon) else list(geom.geoms)
    assert any(len(p.interiors) >= 1 for p in polys)


def test_shapely_weaving_reduces_overlap_area():
    ar_run = shape_text("ليلى", AR_FONT, direction="rtl", script="Arab", language="ar")
    en_run = shape_text("LAYLA", EN_FONT, direction="ltr", script="Latn", language="en")

    ar_geom = vectorize_shaped_run(ar_run, AR_FONT)
    en_geom = vectorize_shaped_run(en_run, EN_FONT)
    ar_comp, en_comp = normalize_and_compose(ar_geom, en_geom, style_id="octagonal-halo-braid")

    ar_woven, en_woven, count, raw_area, woven_area = weave_geometries(
        ar_comp,
        en_comp,
        weave_gap=7.0,
        rhythm="alternating",
    )
    assert count >= 1
    assert raw_area > 0.0
    assert woven_area < raw_area * 0.5
    assert not ar_woven.is_empty
    assert not en_woven.is_empty


def test_canonical_svg_layers_and_paths():
    ar_run = shape_text("نور", AR_FONT, direction="rtl", script="Arab", language="ar")
    en_run = shape_text("NOUR", EN_FONT, direction="ltr", script="Latn", language="en")
    ar_comp, en_comp = normalize_and_compose(
        vectorize_shaped_run(ar_run, AR_FONT),
        vectorize_shaped_run(en_run, EN_FONT),
        style_id="horizon-ribbon-interlock",
    )
    result = compose_artwork_svg(
        ar_comp,
        en_comp,
        weaving_style="Horizon Ribbon Interlock",
        background="#0f2922",
        arabic_fill="#a7f3d0",
        english_fill="#ffffff",
    )
    assert "<svg" in result.svg
    assert 'id="arabic-layer"' in result.svg
    assert 'id="english-layer"' in result.svg
    assert "<path" in result.svg


def test_apply_kashida_inserts_tatweel_at_valid_joints():
    stretched = apply_kashida("نور", 60)
    assert "ـ" in stretched
    assert stretched.startswith("نـ")
    # Non-joining trailing letters should not have tatweel after them
    assert not stretched.endswith("ـ")
    # Zero percent strips existing tatweels
    assert apply_kashida("نـوـر", 0) == "نور"


def test_detached_arabic_marks_layer_emitted():
    ar_run = shape_text("طارق", AR_FONT, direction="rtl", script="Arab", language="ar")
    en_run = shape_text("TARIQ", EN_FONT, direction="ltr", script="Latn", language="en")
    ar_body, ar_marks = vectorize_arabic_separated(ar_run, AR_FONT)
    en_geom = vectorize_shaped_run(en_run, EN_FONT)
    assert not ar_body.is_empty
    assert not ar_marks.is_empty

    b_comp, m_comp, en_comp = normalize_and_compose_with_marks(
        ar_body, ar_marks, en_geom, style_id="clean-wallpaper"
    )
    result = compose_artwork_svg(
        b_comp,
        en_comp,
        weaving_style="Clean Wallpaper",
        background="#C4DFCE",
        arabic_fill="#149E72",
        english_fill="#111111",
        arabic_marks_geom=m_comp,
    )
    assert 'id="arabic-dots-and-marks"' in result.svg
    assert result.woven_intersection_area < 1.0
