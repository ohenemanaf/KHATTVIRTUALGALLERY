"""Pydantic v2 models matching contracts/artwork/v1/artwork.schema.json (camelCase)."""

from typing import Literal
from pydantic import BaseModel, Field

WeaveRhythm = Literal["alternating", "arabic-over", "english-over"]
InkStyle = Literal["flat", "gold-leaf", "rose-gold", "silver-foil"]
WatermarkStyle = Literal["none", "arabesque", "islamic", "starfield"]
HallId = Literal[
    "entrance",
    "turquoise",
    "royal-gold",
    "typography",
    "ivory-minimalist",
    "night-exhibition",
]


class TitleModel(BaseModel):
    en: str
    ar: str


class SourceTextModel(BaseModel):
    en: str
    ar: str


class CreatorModel(BaseModel):
    name: str
    origin: str


class DimensionsModel(BaseModel):
    width: float = 1000
    height: float = 1000
    aspectRatio: float = 1.0


class PaletteModel(BaseModel):
    background: str = "#12151c"
    arabicFill: str = "#d4af37"
    englishFill: str = "#f4f1ea"
    accent: str | None = "#167c80"


class MetadataModel(BaseModel):
    medium: str
    script: str
    year: str
    dimensionsCm: str
    provenance: str


class ArtworkV1Model(BaseModel):
    contractVersion: Literal["1.0"] = "1.0"
    id: str
    slug: str
    hallId: HallId = "entrance"
    collection: str = "Visitor Creations"
    title: TitleModel
    sourceText: SourceTextModel
    designStyle: str
    styleId: str
    weavingStyle: str
    weavingExplanation: str
    category: str = "Personal Names"
    creator: CreatorModel
    dimensions: DimensionsModel = Field(default_factory=DimensionsModel)
    svg: str
    pngPreviewUrl: str | None = None
    palette: PaletteModel
    curatorialNote: str
    metadata: MetadataModel
    createdAt: str


class WeaveStatsModel(BaseModel):
    engine: str = "harfbuzz+fonttools+shapely"
    arabicGlyphCount: int
    englishGlyphCount: int
    intersectionCount: int
    rawIntersectionArea: float
    wovenIntersectionArea: float
    weaveGap: float
    rhythm: WeaveRhythm


class WeaveRequest(BaseModel):
    arabicText: str = Field(..., min_length=1, max_length=120)
    englishText: str = Field(..., min_length=1, max_length=120)
    weavingStyle: str = "Octagonal Halo Braid"
    designStyle: str = "Geometric Interweaving"
    englishFont: str = "montserrat"
    kashida: int = Field(default=0, ge=0, le=100)
    inkStyle: InkStyle = "flat"
    watermark: WatermarkStyle = "none"
    weaveGap: float = Field(default=7.0, ge=2.0, le=18.0)
    rhythm: WeaveRhythm = "alternating"
    palette: PaletteModel = Field(default_factory=PaletteModel)
    hallId: HallId = "entrance"


class WeaveResponse(BaseModel):
    artwork: ArtworkV1Model
    stats: WeaveStatsModel
