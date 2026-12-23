"""Integration tests for FastAPI typography engine endpoints with in-memory SQLite."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.database import build_engine, init_db
from app.main import app, get_db


@pytest.fixture()
def client():
    test_engine = build_engine("sqlite:///:memory:")
    init_db(test_engine)
    TestingSession = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as tc:
        yield tc
    app.dependency_overrides.clear()


def test_health(client: TestClient):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["fontsLoaded"] is True


def test_weave_and_persist_roundtrip(client: TestClient):
    weave_res = client.post(
        "/api/v1/weave",
        json={
            "arabicText": "ليلى",
            "englishText": "LAYLA",
            "weavingStyle": "Octagonal Halo Braid",
            "weaveGap": 7.0,
            "rhythm": "alternating",
        },
    )
    assert weave_res.status_code == 200
    payload = weave_res.json()
    art = payload["artwork"]
    stats = payload["stats"]

    assert art["contractVersion"] == "1.0"
    assert "<svg" in art["svg"]
    assert stats["intersectionCount"] >= 1
    assert stats["wovenIntersectionArea"] < stats["rawIntersectionArea"]

    # Persist artwork
    save_res = client.post("/api/v1/artworks", json=art)
    assert save_res.status_code == 201

    # List & fetch back
    list_res = client.get("/api/v1/artworks")
    assert list_res.status_code == 200
    ids = [item["id"] for item in list_res.json()]
    assert art["id"] in ids

    get_res = client.get(f"/api/v1/artworks/{art['id']}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == art["id"]

    # Export SVG
    svg_res = client.post(f"/api/v1/artworks/{art['id']}/export?format=svg")
    assert svg_res.status_code == 200
    assert "image/svg+xml" in svg_res.headers["content-type"]
    assert "<svg" in svg_res.text


def test_weave_rejects_empty_text(client: TestClient):
    res = client.post("/api/v1/weave", json={"arabicText": "", "englishText": "LAYLA"})
    assert res.status_code == 422


def test_delete_artwork_roundtrip(client: TestClient):
    # Deleting non-existent ID returns 404
    missing = client.delete("/api/v1/artworks/non_existent_id")
    assert missing.status_code == 404

    # Create then delete an artwork
    weave_res = client.post(
        "/api/v1/weave",
        json={"arabicText": "نور", "englishText": "NOUR"},
    )
    assert weave_res.status_code == 200
    art = weave_res.json()["artwork"]
    assert client.post("/api/v1/artworks", json=art).status_code == 201

    del_res = client.delete(f"/api/v1/artworks/{art['id']}")
    assert del_res.status_code == 204
    assert client.get(f"/api/v1/artworks/{art['id']}").status_code == 404


@pytest.mark.parametrize("font_id", ["montserrat", "bebas-neue", "playfair-display"])
def test_weave_supports_khatt_studio_fonts_and_kashida(client: TestClient, font_id: str):
    res = client.post(
        "/api/v1/weave",
        json={
            "arabicText": "نور",
            "englishText": "NOOR",
            "englishFont": font_id,
            "kashida": 55,
            "weavingStyle": "Clean Wallpaper",
            "weaveGap": 7.0,
            "rhythm": "alternating",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["stats"]["wovenIntersectionArea"] < 1.0
    assert 'id="arabic-dots-and-marks"' in body["artwork"]["svg"]


def test_weave_supports_metallic_ink_watermark_and_mihrab(client: TestClient):
    res = client.post(
        "/api/v1/weave",
        json={
            "arabicText": "نور",
            "englishText": "NOOR",
            "weavingStyle": "Mihrab Arch",
            "inkStyle": "gold-leaf",
            "watermark": "arabesque",
            "weaveGap": 7.0,
            "rhythm": "alternating",
        },
    )
    assert res.status_code == 200
    body = res.json()
    svg = body["artwork"]["svg"]
    assert 'id="arabic-ink-grad"' in svg
    assert 'id="bg-watermark"' in svg
    assert body["stats"]["wovenIntersectionArea"] < 1.0
