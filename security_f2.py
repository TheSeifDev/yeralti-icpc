import os
import time
from collections import defaultdict
from functools import wraps
from flask import session, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash

# مستخدمون افتراضيون للتجربة والربط (يُفضّل ضبطهم عبر متغيرات البيئة في الإنتاج)
USERS = {
    os.environ.get("JUDGE_ADMIN_USER", "admin"): {
        "password_hash": generate_password_hash(os.environ.get("JUDGE_ADMIN_PASS", "admin123")),
        "role": "admin",
    },
    os.environ.get("JUDGE_ORG_USER", "organizer"): {
        "password_hash": generate_password_hash(os.environ.get("JUDGE_ORG_PASS", "org123")),
        "role": "organizer",
    },
    os.environ.get("JUDGE_USER", "user"): {
        "password_hash": generate_password_hash(os.environ.get("JUDGE_PASS", "user123")),
        "role": "user",
    },
}

_RATE_BUCKETS = defaultdict(list)


def verify_credentials(username: str, password: str):
    u = (username or "").strip()
    record = USERS.get(u)
    if not record or not password:
        return None
    if check_password_hash(record["password_hash"], password):
        return {"username": u, "role": record["role"]}
    return None


def current_user():
    user = session.get("user")
    if isinstance(user, dict) and user.get("username") and user.get("role"):
        return user
    return None


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not current_user():
            return jsonify({"error": "Authentication required", "code": "AUTH_REQUIRED"}), 401
        return fn(*args, **kwargs)
    return wrapper


def requireRole(*allowed_roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = current_user()
            if not user:
                return jsonify({"error": "Authentication required", "code": "AUTH_REQUIRED"}), 401
            if user.get("role") not in allowed_roles:
                return jsonify({"error": "Forbidden: insufficient role", "code": "FORBIDDEN"}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def rate_limit(limit: int = 10, window_sec: int = 60, scope: str = "global"):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            ip = request.remote_addr or "unknown"
            key = f"{scope}:{ip}"
            now = time.time()
            timestamps = [t for t in _RATE_BUCKETS[key] if now - t < window_sec]
            if len(timestamps) >= limit:
                _RATE_BUCKETS[key] = timestamps
                return jsonify({"error": "Too many requests", "code": "RATE_LIMITED"}), 429
            timestamps.append(now)
            _RATE_BUCKETS[key] = timestamps
            return fn(*args, **kwargs)
        return wrapper
    return decorator
