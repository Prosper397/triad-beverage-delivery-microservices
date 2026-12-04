"""Canal interne signé entre les microservices.

Les événements métier sont envoyés en HTTP au manager avec une signature HMAC
sur ``<timestamp>.<corps brut>``. Le timestamp évite la relecture d'une trame
interceptée.
"""
import hashlib
import hmac
import os
import time

from fastapi import Header, HTTPException, Request, status

INTERNAL_SECRET = os.getenv("INTERNAL_API_SECRET", "").strip()
SIGNATURE_TTL_SECONDS = 300


def _signature(secret: str, timestamp: int, body: bytes) -> str:
    message = str(timestamp).encode("utf-8") + b"." + body
    return hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()


def signed_headers(body: bytes | str, secret: str | None = None) -> dict[str, str]:
    """Construit les en-têtes à joindre à un corps JSON déjà sérialisé."""
    key = secret if secret is not None else INTERNAL_SECRET
    if not key:
        raise RuntimeError("INTERNAL_API_SECRET manquante : copiez .env.example en .env")
    raw = body.encode("utf-8") if isinstance(body, str) else body
    timestamp = int(time.time())
    return {
        "X-Internal-Timestamp": str(timestamp),
        "X-Internal-Signature": _signature(key, timestamp, raw),
    }


async def verify_internal_request(
    request: Request,
    x_internal_timestamp: str | None = Header(default=None, alias="X-Internal-Timestamp"),
    x_internal_signature: str | None = Header(default=None, alias="X-Internal-Signature"),
) -> None:
    """Dépendance FastAPI : refuse toute trame non signée, altérée ou ancienne."""
    if not INTERNAL_SECRET:
        raise HTTPException(status_code=503, detail="Canal interne non configuré")
    if not x_internal_timestamp or not x_internal_signature:
        raise HTTPException(status_code=401, detail="Signature interne absente")

    try:
        timestamp = int(x_internal_timestamp)
    except ValueError:
        raise HTTPException(status_code=401, detail="Horodatage interne invalide")

    if abs(int(time.time()) - timestamp) > SIGNATURE_TTL_SECONDS:
        raise HTTPException(status_code=401, detail="Signature interne expirée")

    expected = _signature(INTERNAL_SECRET, timestamp, await request.body())
    if not hmac.compare_digest(expected, x_internal_signature):
        raise HTTPException(status_code=401, detail="Signature interne invalide")
