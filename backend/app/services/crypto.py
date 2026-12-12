import base64
import json
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey

from app.config import KEYS_DIR, settings


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


class IssuerKeyManager:
    """Server-side Ed25519 signing key manager with JWKS discovery & key-rotation support."""

    def __init__(self, keys_dir: Path = KEYS_DIR):
        self.keys_dir = keys_dir
        self.keys_dir.mkdir(parents=True, exist_ok=True)
        self._private_keys: Dict[str, Ed25519PrivateKey] = {}
        self._public_keys: Dict[str, Ed25519PublicKey] = {}
        self._ensure_active_key()

    def _key_path(self, key_id: str) -> Path:
        return self.keys_dir / f"{key_id}.pem"

    def _ensure_active_key(self) -> None:
        # Load any existing keys so rotated keys remain verifiable
        for pem_file in self.keys_dir.glob("*.pem"):
            kid = pem_file.stem
            priv = serialization.load_pem_private_key(pem_file.read_bytes(), password=None)
            if isinstance(priv, Ed25519PrivateKey):
                self._private_keys[kid] = priv
                self._public_keys[kid] = priv.public_key()

        active_kid = settings.issuer_key_id
        if active_kid not in self._private_keys and settings.issuer_private_key_pem.strip():
            raw_pem = settings.issuer_private_key_pem.replace("\\n", "\n").encode("utf-8")
            priv = serialization.load_pem_private_key(raw_pem, password=None)
            if isinstance(priv, Ed25519PrivateKey):
                self._private_keys[active_kid] = priv
                self._public_keys[active_kid] = priv.public_key()

        if active_kid not in self._private_keys:
            priv = Ed25519PrivateKey.generate()
            pem = priv.private_bytes(
                encoding=serialization.Encoding.PEM,
                format=serialization.PrivateFormat.PKCS8,
                encryption_algorithm=serialization.NoEncryption(),
            )
            self._key_path(active_kid).write_bytes(pem)
            self._private_keys[active_kid] = priv
            self._public_keys[active_kid] = priv.public_key()

    def get_active_key(self) -> Tuple[str, Ed25519PrivateKey]:
        kid = settings.issuer_key_id
        if kid not in self._private_keys:
            self._ensure_active_key()
        return kid, self._private_keys[kid]

    def get_public_key(self, key_id: str) -> Optional[Ed25519PublicKey]:
        return self._public_keys.get(key_id)

    def get_jwks(self) -> Dict[str, Any]:
        keys = []
        for kid, pub in sorted(self._public_keys.items()):
            raw = pub.public_bytes(
                encoding=serialization.Encoding.Raw,
                format=serialization.PublicFormat.Raw,
            )
            keys.append(
                {
                    "kty": "OKP",
                    "crv": "Ed25519",
                    "alg": "EdDSA",
                    "use": "sig",
                    "kid": kid,
                    "x": _b64url(raw),
                }
            )
        return {"keys": keys}


key_manager = IssuerKeyManager()


def generate_credential_id() -> str:
    return f"cred_{secrets.token_hex(6)}"


def build_open_badge_credential(
    *,
    credential_id: str,
    recipient_public_slug: str,
    recipient_display_name: str,
    badge_slug: str,
    badge_name: str,
    badge_description: str,
    criteria_narrative: str,
    criteria_version: str,
    evidence_summary: Dict[str, Any],
    issued_at: datetime,
    expires_at: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Build an Open Badges 3.0 / W3C Verifiable Credentials Data Model 2.0 aligned JSON-LD payload."""
    verify_url = f"{settings.credential_verify_base_url.rstrip('/')}/{credential_id}"
    vc: Dict[str, Any] = {
        "@context": [
            "https://www.w3.org/ns/credentials/v2",
            "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json",
        ],
        "id": verify_url,
        "type": ["VerifiableCredential", "OpenBadgeCredential"],
        "name": badge_name,
        "issuer": {
            "id": settings.issuer_did_or_id,
            "type": ["Profile"],
            "name": settings.issuer_name,
            "url": settings.public_base_url,
        },
        "validFrom": issued_at.astimezone(timezone.utc).isoformat().replace("+00:00", "Z"),
        "credentialSubject": {
            "id": f"{settings.public_base_url.rstrip('/')}/v/{recipient_public_slug}",
            "type": ["AchievementSubject"],
            "name": recipient_display_name,
            "achievement": {
                "id": f"{settings.public_base_url.rstrip('/')}/badges/{badge_slug}@{criteria_version}",
                "type": ["Achievement"],
                "achievementType": "Badge",
                "name": badge_name,
                "description": badge_description,
                "criteria": {
                    "narrative": criteria_narrative,
                    "version": criteria_version,
                },
            },
        },
        "credentialStatus": {
            "id": f"{settings.api_base_url.rstrip('/')}/api/v1/verify/{credential_id}",
            "type": "PasheAchiStatusCheck",
        },
        "evidence": [
            {
                "type": ["Evidence"],
                "name": "Aggregate Verified Contribution Summary",
                "description": json.dumps(evidence_summary, sort_keys=True),
            }
        ],
    }
    if expires_at is not None:
        vc["validUntil"] = expires_at.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
    return vc


def sign_credential(credential_payload: Dict[str, Any]) -> Tuple[str, str]:
    """Sign a W3C VC 2.0 / OB 3.0 payload as a compact EdDSA JWS using server-side Ed25519 key."""
    kid, priv_key = key_manager.get_active_key()
    headers = {
        "alg": "EdDSA",
        "typ": "vc+jwt",
        "kid": kid,
    }
    token = jwt.encode(credential_payload, priv_key, algorithm="EdDSA", headers=headers)
    return token, kid


def verify_signed_credential(signed_jws: str) -> Dict[str, Any]:
    """
    Fail-closed cryptographic verification of an EdDSA JWS credential.
    Returns dict with proof_valid, key_id, payload, error.
    """
    try:
        unverified_header = jwt.get_unverified_header(signed_jws)
    except Exception as exc:
        return {"proof_valid": False, "key_id": None, "payload": None, "error": f"Malformed JWS header: {exc}"}

    alg = unverified_header.get("alg")
    kid = unverified_header.get("kid")
    if alg != "EdDSA":
        return {"proof_valid": False, "key_id": kid, "payload": None, "error": f"Unsupported algorithm: {alg}"}

    if not kid:
        return {"proof_valid": False, "key_id": None, "payload": None, "error": "Missing issuer key ID (kid)"}

    pub_key = key_manager.get_public_key(kid)
    if pub_key is None:
        return {"proof_valid": False, "key_id": kid, "payload": None, "error": f"Unknown issuer key ID: {kid}"}

    try:
        payload = jwt.decode(
            signed_jws,
            pub_key,
            algorithms=["EdDSA"],
            options={"verify_aud": False, "verify_exp": False},
        )
    except jwt.InvalidSignatureError:
        return {"proof_valid": False, "key_id": kid, "payload": None, "error": "Cryptographic signature verification failed (payload or signature altered)"}
    except Exception as exc:
        return {"proof_valid": False, "key_id": kid, "payload": None, "error": f"Verification failed: {exc}"}

    issuer = payload.get("issuer", {})
    if issuer.get("id") != settings.issuer_did_or_id:
        return {"proof_valid": False, "key_id": kid, "payload": payload, "error": "Untrusted issuer identity"}

    return {"proof_valid": True, "key_id": kid, "payload": payload, "error": None}
