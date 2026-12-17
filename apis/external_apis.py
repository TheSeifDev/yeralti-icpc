"""Minimal HTTPS API clients. Secrets are read only from process environment."""
from __future__ import annotations

import json
import os
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ABLITERATOR_URL = "https://abliterator.ai/v1/models"
SERPAPI_URL = "https://serpapi.com/search.json"
TIMEOUT_SECONDS = 8


def _request(url: str, *, headers: dict[str, str] | None = None) -> tuple[int, dict[str, Any]]:
    request = Request(url, headers={"Accept": "application/json", **(headers or {})})
    try:
        with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            body = response.read(1_000_001)
            if len(body) > 1_000_000:
                return response.status, {"error": "response too large"}
            try:
                return response.status, json.loads(body.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                return response.status, {"error": "non-JSON response"}
    except HTTPError as exc:
        # Never return response bodies: providers may echo request data.
        return exc.code, {"error": "http_error"}
    except (URLError, TimeoutError, OSError):
        return 0, {"error": "network_error"}


def check_abliterator() -> dict[str, Any]:
    key = os.environ.get("ABLITERATOR_API_KEY", "")
    if not key:
        return {"service": "abliterator", "ok": False, "reason": "missing_key"}
    status, payload = _request(ABLITERATOR_URL, headers={"Authorization": f"Bearer {key}"})
    return {"service": "abliterator", "ok": 200 <= status < 300 and "error" not in payload,
            "http_status": status or None,
            "reason": None if 200 <= status < 300 and "error" not in payload else payload.get("error", "http_error")}


def check_serpapi() -> dict[str, Any]:
    key = os.environ.get("SERPAPI_API_KEY", "")
    if not key:
        return {"service": "serpapi", "ok": False, "reason": "missing_key"}
    # SerpApi's documented interface accepts api_key as a query parameter; HTTPS is mandatory.
    # Keep key out of logs/results and never persist the URL or response.
    url = SERPAPI_URL + "?" + urlencode({"engine": "google", "q": "Yeraltı Judge API connectivity test", "api_key": key})
    status, payload = _request(url)
    error = payload.get("error")
    ok = 200 <= status < 300 and not error
    return {"service": "serpapi", "ok": ok, "http_status": status or None,
            "reason": None if ok else ("provider_error" if error else "http_error")}


def check_all() -> list[dict[str, Any]]:
    """Connectivity/auth smoke test. Emits only provider status, never credentials or bodies."""
    return [check_abliterator(), check_serpapi()]
