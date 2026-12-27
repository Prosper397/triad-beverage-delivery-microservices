"""Endpoints de géocodage et d'itinéraire basés sur OpenStreetMap.

- Géocodage / géocodage inverse : Nominatim (politique : 1 req/s, User-Agent explicite).
- Itinéraire : OSRM public.

Les résultats Nominatim/OSRM sont mis en cache en mémoire (TTL 1h).
"""

from __future__ import annotations

import asyncio
import os
import time
from typing import Any

import httpx
from fastapi import APIRouter, FastAPI, HTTPException, Query
from pydantic import BaseModel, Field

NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org"
OSRM_BASE_URL = "https://router.project-osrm.org"
USER_AGENT = os.getenv(
    "NOMINATIM_USER_AGENT",
    "TriadBeverageDelivery/1.0 (local development; contact: admin@triad.local)",
)
CACHE_TTL_SECONDS = 3600
NOMINATIM_MIN_INTERVAL_SECONDS = 1.0
REQUEST_TIMEOUT_SECONDS = 10.0

_cache: dict[str, tuple[float, Any]] = {}
_cache_lock = asyncio.Lock()
_nominatim_lock = asyncio.Lock()
_last_nominatim_call = 0.0


class GeoPoint(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)


class RouteRequest(BaseModel):
    origin: GeoPoint
    destination: GeoPoint


def _cache_key(prefix: str, *parts: object) -> str:
    return prefix + ":" + "|".join(str(p).strip().lower() for p in parts)


async def _cache_get(key: str) -> Any | None:
    async with _cache_lock:
        entry = _cache.get(key)
        if not entry:
            return None
        expires_at, value = entry
        if expires_at < time.monotonic():
            del _cache[key]
            return None
        return value


async def _cache_set(key: str, value: Any) -> None:
    async with _cache_lock:
        _cache[key] = (time.monotonic() + CACHE_TTL_SECONDS, value)


async def _respect_nominatim_rate_limit() -> None:
    """Garantit au plus 1 requête/seconde vers Nominatim (politique d'usage)."""
    global _last_nominatim_call
    async with _nominatim_lock:
        now = time.monotonic()
        wait = NOMINATIM_MIN_INTERVAL_SECONDS - (now - _last_nominatim_call)
        if wait > 0:
            await asyncio.sleep(wait)
        _last_nominatim_call = time.monotonic()


async def _http_get_json(url: str, *, params: dict[str, Any], headers: dict[str, str] | None = None) -> Any:
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS, headers=headers or {}) as client:
            response = await client.get(url, params=params)
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="Service de cartographie indisponible (délai dépassé).") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Service de cartographie indisponible.") from exc

    if response.status_code == 429:
        raise HTTPException(status_code=429, detail="Trop de requêtes vers le service de cartographie. Réessayez dans un instant.")
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"Erreur du service de cartographie ({response.status_code}).")

    try:
        return response.json()
    except ValueError as exc:
        raise HTTPException(status_code=502, detail="Réponse invalide du service de cartographie.") from exc


async def geocode_address(query: str) -> dict[str, Any]:
    normalized = query.strip()
    if not normalized:
        raise HTTPException(status_code=400, detail="Le paramètre 'q' est requis.")

    key = _cache_key("geocode", normalized)
    cached = await _cache_get(key)
    if cached is not None:
        return cached

    await _respect_nominatim_rate_limit()
    data = await _http_get_json(
        f"{NOMINATIM_BASE_URL}/search",
        params={"q": normalized, "format": "jsonv2", "limit": 1, "addressdetails": 0},
        headers={"User-Agent": USER_AGENT, "Accept-Language": "fr"},
    )

    if not isinstance(data, list) or not data:
        raise HTTPException(status_code=404, detail="Adresse introuvable.")

    item = data[0]
    try:
        result = {
            "lat": float(item["lat"]),
            "lon": float(item["lon"]),
            "display_name": str(item.get("display_name") or normalized),
        }
    except (KeyError, TypeError, ValueError) as exc:
        raise HTTPException(status_code=502, detail="Réponse de géocodage invalide.") from exc

    await _cache_set(key, result)
    return result


async def reverse_geocode(lat: float, lon: float) -> dict[str, Any]:
    key = _cache_key("reverse", f"{lat:.6f}", f"{lon:.6f}")
    cached = await _cache_get(key)
    if cached is not None:
        return cached

    await _respect_nominatim_rate_limit()
    data = await _http_get_json(
        f"{NOMINATIM_BASE_URL}/reverse",
        params={"lat": lat, "lon": lon, "format": "jsonv2"},
        headers={"User-Agent": USER_AGENT, "Accept-Language": "fr"},
    )

    if not isinstance(data, dict) or not data.get("display_name"):
        raise HTTPException(status_code=404, detail="Adresse introuvable pour ces coordonnées.")

    result = {
        "lat": float(data.get("lat", lat)),
        "lon": float(data.get("lon", lon)),
        "display_name": str(data["display_name"]),
    }
    await _cache_set(key, result)
    return result


async def compute_route(origin: GeoPoint, destination: GeoPoint) -> dict[str, Any]:
    key = _cache_key(
        "route",
        f"{origin.lat:.6f}",
        f"{origin.lon:.6f}",
        f"{destination.lat:.6f}",
        f"{destination.lon:.6f}",
    )
    cached = await _cache_get(key)
    if cached is not None:
        return cached

    coordinates = f"{origin.lon},{origin.lat};{destination.lon},{destination.lat}"
    data = await _http_get_json(
        f"{OSRM_BASE_URL}/route/v1/driving/{coordinates}",
        params={"overview": "full", "geometries": "geojson", "steps": "false"},
        headers={"User-Agent": USER_AGENT},
    )

    if not isinstance(data, dict) or data.get("code") != "Ok":
        message = data.get("message") if isinstance(data, dict) else None
        raise HTTPException(status_code=404, detail=f"Itinéraire introuvable.{f' ({message})' if message else ''}")

    routes = data.get("routes") or []
    if not routes:
        raise HTTPException(status_code=404, detail="Itinéraire introuvable.")

    route = routes[0]
    geometry = route.get("geometry")
    if not isinstance(geometry, dict) or geometry.get("type") != "LineString":
        raise HTTPException(status_code=502, detail="Géométrie d'itinéraire invalide.")

    result = {
        "geometry": geometry,
        "distance": float(route.get("distance", 0.0)),
        "duration": float(route.get("duration", 0.0)),
    }
    await _cache_set(key, result)
    return result


def register_geocoding_routes(app: FastAPI) -> None:
    """Monte les endpoints /api/v1/geocode, /api/v1/reverse, /api/v1/route."""
    router = APIRouter(prefix="/api/v1", tags=["geocodage"])

    @router.get("/geocode")
    async def geocode(q: str = Query(..., min_length=1, description="Adresse à géocoder")):
        return await geocode_address(q)

    @router.get("/reverse")
    async def reverse(
        lat: float = Query(..., ge=-90, le=90),
        lon: float = Query(..., ge=-180, le=180),
    ):
        return await reverse_geocode(lat, lon)

    @router.post("/route")
    async def route(payload: RouteRequest):
        return await compute_route(payload.origin, payload.destination)

    app.include_router(router)
