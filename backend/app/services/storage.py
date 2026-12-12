import hashlib
import hmac
import secrets
import time
from pathlib import Path
from typing import Tuple

from fastapi import HTTPException, status

from app.config import PRIVATE_STORAGE_DIR, settings


ALLOWED_MIME_SIGNATURES = {
    "application/pdf": [b"%PDF-"],
    "image/png": [b"\x89PNG\r\n\x1a\n"],
    "image/jpeg": [b"\xff\xd8\xff"],
    "text/plain": [],  # validated as UTF-8 text
    "text/markdown": [],
    "application/json": [],
}

# EICAR test string and common executable/script signatures for basic malware screening
BLOCKED_SIGNATURES = [
    b"X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*",
    b"MZ\x90\x00",  # Windows PE executable
    b"\x7fELF",    # Linux ELF executable
    b"<script",    # Embedded active script in text upload
]


def sniff_and_validate_upload(content: bytes, declared_mime: str, filename: str) -> Tuple[str, str]:
    """
    Validate file size, sniff magic bytes against declared MIME type,
    and run basic malware/executable screening.
    Returns (checksum_sha256, scan_status).
    """
    if len(content) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty")
    if len(content) > settings.upload_max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.upload_max_bytes} bytes",
        )

    if declared_mime not in ALLOWED_MIME_SIGNATURES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type: {declared_mime}",
        )

    # Check malware / executable signatures
    lower_sample = content[:4096].lower()
    for sig in BLOCKED_SIGNATURES:
        if sig.lower() in lower_sample or sig in content:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File rejected by security scanner (blocked signature detected)",
            )

    # Verify magic bytes for binary formats (prevent MIME spoofing)
    expected_prefixes = ALLOWED_MIME_SIGNATURES[declared_mime]
    if expected_prefixes:
        if not any(content.startswith(prefix) for prefix in expected_prefixes):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File content does not match declared MIME type '{declared_mime}' (spoofed MIME rejected)",
            )
    else:
        # Text-based formats must decode as valid UTF-8 and must not contain binary headers
        if content.startswith((b"%PDF-", b"\x89PNG", b"\xff\xd8\xff", b"PK\x03\x04")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Binary content uploaded with text MIME type '{declared_mime}'",
            )
        try:
            content.decode("utf-8")
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Text evidence file must be valid UTF-8",
            )

    checksum = hashlib.sha256(content).hexdigest()
    return checksum, "CLEAN"


def _use_s3() -> bool:
    return settings.storage_backend.lower() == "s3" or bool(settings.aws_s3_bucket.strip())


def _get_s3_client():
    import boto3

    kwargs = {"region_name": settings.aws_region}
    if settings.aws_s3_endpoint_url.strip():
        kwargs["endpoint_url"] = settings.aws_s3_endpoint_url.strip()
    return boto3.client("s3", **kwargs)


def _s3_bucket() -> str:
    return settings.aws_s3_bucket.strip() or settings.private_storage_bucket


def save_private_evidence(content: bytes, extension: str = ".bin") -> str:
    """Save file bytes under a random opaque object key in private storage (local disk or AWS S3)."""
    safe_ext = "".join(c for c in extension if c.isalnum() or c == ".")[:10] or ".bin"
    object_key = f"ev_{secrets.token_hex(12)}{safe_ext}"
    if _use_s3():
        client = _get_s3_client()
        client.put_object(
            Bucket=_s3_bucket(),
            Key=f"private_evidence/{object_key}",
            Body=content,
            ServerSideEncryption="AES256",
        )
        return object_key
    dest = PRIVATE_STORAGE_DIR / object_key
    dest.write_bytes(content)
    return object_key


def read_private_evidence(object_key: str) -> bytes:
    if _use_s3():
        from botocore.exceptions import ClientError

        client = _get_s3_client()
        try:
            resp = client.get_object(Bucket=_s3_bucket(), Key=f"private_evidence/{object_key}")
            return resp["Body"].read()
        except ClientError as exc:
            code = exc.response.get("Error", {}).get("Code", "")
            if code in ("NoSuchKey", "404", "NotFound"):
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evidence object not found")
            raise
    path = (PRIVATE_STORAGE_DIR / object_key).resolve()
    if not str(path).startswith(str(PRIVATE_STORAGE_DIR.resolve())) or not path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evidence object not found")
    return path.read_bytes()


def extract_text_with_textract(content: bytes, mime_type: str) -> str:
    """Optionally extract OCR text from uploaded PNG/JPEG/PDF evidence using Amazon Textract."""
    if not settings.aws_enable_textract:
        return ""
    if mime_type not in ("image/png", "image/jpeg", "application/pdf"):
        return ""
    try:
        import boto3

        client = boto3.client("textract", region_name=settings.aws_region)
        resp = client.detect_document_text(Document={"Bytes": content})
        lines = [
            block["Text"]
            for block in resp.get("Blocks", [])
            if block.get("BlockType") == "LINE" and block.get("Text")
        ]
        return "\n".join(lines)[:4000]
    except Exception:
        return ""


def create_signed_evidence_token(evidence_id: str, viewer_user_id: str, ttl_seconds: int = 300) -> Tuple[str, int]:
    """Create a short-lived HMAC-signed token for owner/reviewer-only evidence preview."""
    exp = int(time.time()) + ttl_seconds
    msg = f"{evidence_id}:{viewer_user_id}:{exp}".encode("utf-8")
    sig = hmac.new(settings.signed_url_secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()
    return f"{exp}.{sig}", exp


def verify_signed_evidence_token(evidence_id: str, viewer_user_id: str, token: str) -> bool:
    try:
        exp_str, sig = token.split(".", 1)
        exp = int(exp_str)
        if exp < int(time.time()):
            return False
        msg = f"{evidence_id}:{viewer_user_id}:{exp}".encode("utf-8")
        expected = hmac.new(settings.signed_url_secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()
        return hmac.compare_digest(sig, expected)
    except Exception:
        return False
