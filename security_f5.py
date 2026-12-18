import os
from typing import Dict, Iterable, List, Optional, Tuple
from urllib.parse import urlparse


def is_truthy_env(name: str, default: str = "0") -> bool:
    val = os.environ.get(name, default).strip().lower()
    return val in ("1", "true", "yes", "on")


def is_safe_same_origin(
    origin: Optional[str],
    referer: Optional[str],
    host_url: str,
    allowed_origins: Optional[Iterable[str]] = None,
) -> bool:
    parsed_host = urlparse(host_url)
    expected_scheme = (parsed_host.scheme or "").lower()
    expected_netloc = (parsed_host.netloc or "").lower()
    allowed_set = {o.strip().lower().rstrip("/") for o in (allowed_origins or []) if o.strip()}

    candidate = (origin or "").strip()
    if not candidate and referer:
        p_ref = urlparse(referer.strip())
        if p_ref.scheme and p_ref.netloc:
            candidate = f"{p_ref.scheme}://{p_ref.netloc}"

    if not candidate:
        # في بيئات الاختبار أو الطلبات المباشرة بدون Origin/Referer نسمح فقط إذا لم يُرفض صراحة
        return True

    norm_cand = candidate.lower().rstrip("/")
    if norm_cand in allowed_set:
        return True
    p_cand = urlparse(norm_cand)
    return bool(
        expected_netloc
        and p_cand.netloc == expected_netloc
        and (not expected_scheme or (p_cand.scheme or "").lower() == expected_scheme)
    )


def check_csrf_protection(req, allowed_origins: Optional[Iterable[str]] = None) -> Tuple[bool, str]:
    if req.method in ("GET", "HEAD", "OPTIONS"):
        return True, "Safe HTTP method"
    origin = req.headers.get("Origin")
    referer = req.headers.get("Referer")
    if is_safe_same_origin(origin, referer, req.host_url, allowed_origins=allowed_origins):
        return True, "Origin check passed"
    return False, "Untrusted request Origin"


def validate_production_flags(is_production: bool) -> Tuple[bool, List[str]]:
    issues: List[str] = []
    if is_production:
        if is_truthy_env("FAKE_SANDBOX", "0"):
            issues.append("FAKE_SANDBOX must not be enabled in production")
        if not os.environ.get("FLASK_SECRET_KEY", "").strip():
            issues.append("FLASK_SECRET_KEY must be set in production")
        if not is_truthy_env("SESSION_COOKIE_SECURE", "0"):
            issues.append("SESSION_COOKIE_SECURE must be enabled in production")
    return len(issues) == 0, issues


def collect_readiness_report() -> Dict[str, object]:
    is_prod = os.environ.get("FLASK_ENV", "").strip().lower() == "production" or is_truthy_env("PRODUCTION", "0")
    ok_flags, flag_issues = validate_production_flags(is_prod)
    missing_secrets = [
        k for k in ("N8N_WEBHOOK_SECRET",) if not os.environ.get(k, "").strip()
    ]
    return {
        "production_mode": is_prod,
        "sandbox_flags_ok": ok_flags,
        "flag_issues": flag_issues,
        "missing_optional_secrets": missing_secrets,
    }
