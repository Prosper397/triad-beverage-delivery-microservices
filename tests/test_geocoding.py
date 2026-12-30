from unittest.mock import AsyncMock

import pytest

import common.geocoding as geocoding


@pytest.fixture(autouse=True)
def reset_geocoding_state(monkeypatch):
    geocoding._cache.clear()
    geocoding._last_nominatim_call = 0.0

    async def _no_wait():
        return None

    monkeypatch.setattr(geocoding, "_respect_nominatim_rate_limit", _no_wait)
    yield
    geocoding._cache.clear()


def test_geocode_manager(make_client, monkeypatch):
    client, _, _ = make_client("manager")
    mock = AsyncMock(
        return_value=[
            {"lat": "5.3599517", "lon": "-4.0082563", "display_name": "Abidjan, Côte d’Ivoire"}
        ]
    )
    monkeypatch.setattr(geocoding, "_http_get_json", mock)

    response = client.get("/api/v1/geocode", params={"q": "Abidjan"})

    assert response.status_code == 200
    body = response.json()
    assert body["lat"] == pytest.approx(5.3599517)
    assert body["lon"] == pytest.approx(-4.0082563)
    assert "Abidjan" in body["display_name"]
    assert mock.await_count == 1


def test_geocode_empty_result_returns_404(make_client, monkeypatch):
    client, _, _ = make_client("client")
    monkeypatch.setattr(geocoding, "_http_get_json", AsyncMock(return_value=[]))

    response = client.get("/api/v1/geocode", params={"q": "lieu inconnu xyz"})

    assert response.status_code == 404
    assert "introuvable" in response.json()["detail"].lower()


def test_reverse_manager(make_client, monkeypatch):
    client, _, _ = make_client("manager")
    monkeypatch.setattr(
        geocoding,
        "_http_get_json",
        AsyncMock(
            return_value={
                "lat": "5.3600",
                "lon": "-4.0083",
                "display_name": "Abidjan, Côte d’Ivoire",
            }
        ),
    )

    response = client.get("/api/v1/reverse", params={"lat": 5.36, "lon": -4.0083})

    assert response.status_code == 200
    body = response.json()
    assert body["display_name"] == "Abidjan, Côte d’Ivoire"
    assert body["lat"] == pytest.approx(5.36)


def test_route_agent(make_client, monkeypatch):
    client, _, _ = make_client("agent")
    mock = AsyncMock(
        return_value={
            "code": "Ok",
            "routes": [
                {
                    "distance": 245000.4,
                    "duration": 10800.5,
                    "geometry": {
                        "type": "LineString",
                        "coordinates": [[-4.0083, 5.3599], [-3.9400, 5.5000], [-5.2767, 6.8206]],
                    },
                }
            ],
        }
    )
    monkeypatch.setattr(geocoding, "_http_get_json", mock)

    response = client.post(
        "/api/v1/route",
        json={
            "origin": {"lat": 5.3599, "lon": -4.0083},
            "destination": {"lat": 6.8206, "lon": -5.2767},
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["distance"] == pytest.approx(245000.4)
    assert body["duration"] == pytest.approx(10800.5)
    assert body["geometry"]["type"] == "LineString"
    assert len(body["geometry"]["coordinates"]) == 3
    assert mock.await_count == 1


def test_route_osrm_error_returns_404(make_client, monkeypatch):
    client, _, _ = make_client("client")
    monkeypatch.setattr(
        geocoding,
        "_http_get_json",
        AsyncMock(return_value={"code": "NoRoute", "message": "No route found"}),
    )

    response = client.post(
        "/api/v1/route",
        json={
            "origin": {"lat": 0.0, "lon": 0.0},
            "destination": {"lat": 1.0, "lon": 1.0},
        },
    )

    assert response.status_code == 404
    assert "itinéraire" in response.json()["detail"].lower()
