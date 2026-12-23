"""SQLAlchemy 2.0 persistence layer backed by SQLite."""

import json
import os
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import DateTime, String, Text, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker
from sqlalchemy.pool import StaticPool

from .schemas import ArtworkV1Model

SERVICE_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DB_PATH = SERVICE_ROOT / "khatt.db"


class Base(DeclarativeBase):
    pass


class ArtworkRecord(Base):
    __tablename__ = "artworks"

    id: Mapped[str] = mapped_column(String(128), primary_key=True)
    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    hall_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    payload_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


def build_engine(db_url: str | None = None):
    url = (
        db_url
        or os.environ.get("DATABASE_URL")
        or os.environ.get("KHATT_DB_URL")
        or f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"
    )
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    if url in ("sqlite:///:memory:", "sqlite://"):
        return create_engine(url, connect_args=connect_args, poolclass=StaticPool)
    return create_engine(url, connect_args=connect_args)


engine = build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def init_db(target_engine=None) -> None:
    Base.metadata.create_all(bind=target_engine or engine)


def upsert_artwork(session: Session, artwork: ArtworkV1Model) -> ArtworkV1Model:
    existing = session.get(ArtworkRecord, artwork.id)
    serialized = artwork.model_dump_json()
    if existing:
        existing.slug = artwork.slug
        existing.hall_id = artwork.hallId
        existing.payload_json = serialized
    else:
        record = ArtworkRecord(
            id=artwork.id,
            slug=artwork.slug,
            hall_id=artwork.hallId,
            payload_json=serialized,
        )
        session.add(record)
    session.commit()
    return artwork


def list_artwork_models(session: Session) -> list[ArtworkV1Model]:
    rows = session.execute(select(ArtworkRecord).order_by(ArtworkRecord.created_at.desc())).scalars().all()
    return [ArtworkV1Model.model_validate(json.loads(r.payload_json)) for r in rows]


def get_artwork_model(session: Session, artwork_id: str) -> ArtworkV1Model | None:
    row = session.get(ArtworkRecord, artwork_id)
    if not row:
        return None
    return ArtworkV1Model.model_validate(json.loads(row.payload_json))


def delete_artwork_record(session: Session, artwork_id: str) -> bool:
    row = session.get(ArtworkRecord, artwork_id)
    if not row:
        return False
    session.delete(row)
    session.commit()
    return True
