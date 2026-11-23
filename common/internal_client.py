"""Publication des événements métier vers le microservice manager."""
import json
import logging
import os

import httpx

from .internal import signed_headers

MANAGER_URL = os.getenv("MANAGER_URL", "http://127.0.0.1:8000").rstrip("/")
logger = logging.getLogger(__name__)


async def publish_event(event: dict) -> bool:
    """Diffuse un événement ; une panne du manager ne bloque pas l'action locale."""
    body = json.dumps(event, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            response = await client.post(
                f"{MANAGER_URL}/internal/events",
                content=body,
                headers={"Content-Type": "application/json", **signed_headers(body)},
            )
            response.raise_for_status()
    except Exception as exc:  # canal best-effort : l'événement métier est déjà commité
        logger.warning("Événement non diffusé au manager : %s", exc)
        return False
    return True
