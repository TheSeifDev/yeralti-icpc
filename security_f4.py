import csv
import hashlib
import hmac
import io
import json
import os
import time
from typing import Any, Dict, Iterable, List, Optional, Tuple

CSV_DANGEROUS_PREFIXES = ("=", "+", "-", "@", "\t", "\r")
DEFAULT_MAX_SKEW_SEC = 300


def sanitize_csv_cell(value: Any) -> str:
    text = "" if value is None else str(value)
    if text.startswith(CSV_DANGEROUS_PREFIXES):
        return "'" + text
    return text


def build_safe_csv(headers: List[str], rows: Iterable[Iterable[Any]]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow([sanitize_csv_cell(h) for h in headers])
    for row in rows:
        writer.writerow([sanitize_csv_cell(cell) for cell in row])
    return buf.getvalue()


def extract_id_only_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    allowed_keys = ("chat_id", "submission_id", "problem_id", "user_id", "event_id", "run_id")
    cleaned: Dict[str, Any] = {}
    for key in allowed_keys:
        val = payload.get(key)
        if val is not None and str(val).strip() != "":
            cleaned[key] = str(val).strip()
    if "chat_id" not in cleaned and payload.get("id") is not None and str(payload.get("id")).strip() != "":
        cleaned["chat_id"] = str(payload.get("id")).strip()
    return cleaned


def sign_webhook_body(body_bytes: bytes, secret: str, timestamp: Optional[int] = None) -> Dict[str, str]:
    ts = int(time.time()) if timestamp is None else int(timestamp)
    signing_input = f"{ts}.".encode("utf-8") + body_bytes
    sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).hexdigest()
    return {
        "Content-Type": "application/json",
        "X-Yeralti-Timestamp": str(ts),
        "X-Yeralti-Signature": f"sha256={sig}",
    }


def verify_webhook_signature(
    body_bytes: bytes,
    secret: str,
    timestamp_header: Optional[str],
    signature_header: Optional[str],
    now: Optional[int] = None,
    max_skew_sec: int = DEFAULT_MAX_SKEW_SEC,
) -> Tuple[bool, str]:
    if not secret:
        return False, "Missing webhook secret"
    if not timestamp_header or not signature_header:
        return False, "Missing signature or timestamp headers"
    try:
        ts = int(timestamp_header.strip())
    except ValueError:
        return False, "Invalid timestamp header"

    current_ts = int(time.time()) if now is None else int(now)
    if abs(current_ts - ts) > max_skew_sec:
        return False, "Timestamp outside allowed window"

    signing_input = f"{ts}.".encode("utf-8") + body_bytes
    expected_hex = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).hexdigest()
    provided = signature_header.strip()
    if provided.startswith("sha256="):
        provided = provided[len("sha256="):]

    if not hmac.compare_digest(expected_hex, provided):
        return False, "Invalid HMAC signature"
    return True, "Valid signature"


def build_signed_n8n_request(raw_payload: Dict[str, Any], secret: Optional[str] = None) -> Tuple[str, Dict[str, str]]:
    key = secret if secret is not None else os.environ.get("N8N_WEBHOOK_SECRET", "")
    safe_payload = extract_id_only_payload(raw_payload or {})
    body_str = json.dumps(safe_payload, separators=(",", ":"), sort_keys=True)
    body_bytes = body_str.encode("utf-8")
    headers = sign_webhook_body(body_bytes, key) if key else {"Content-Type": "application/json"}
    return body_str, headers


def apply_security_headers(response):
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault(
        "Content-Security-Policy",
        "default-src 'self'; frame-ancestors 'none'; object-src 'none'",
    )
    return response
