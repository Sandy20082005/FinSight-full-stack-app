from functools import wraps
from flask import current_app, g, jsonify, request, session
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from storage.json_store import find_one


def sanitize_user(user: dict) -> dict:
    return {
        "id": user.get("id"),
        "full_name": user.get("full_name"),
        "email": user.get("email"),
        "currency": user.get("currency", "INR"),
        "theme": user.get("theme", "light"),
        "created_at": user.get("created_at"),
    }


def create_auth_token(user_id: str) -> str:
    serializer = URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="finsight-auth")
    return serializer.dumps({"uid": user_id})


def verify_auth_token(token: str, max_age_seconds: int = 30 * 24 * 3600) -> str | None:
    serializer = URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="finsight-auth")
    try:
        payload = serializer.loads(token, max_age=max_age_seconds)
        return payload.get("uid")
    except (BadSignature, SignatureExpired):
        return None


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user_id = session.get("user_id")

        # Cross-origin fallback when third-party cookies are blocked in production browsers
        if not user_id:
            auth_header = request.headers.get("Authorization", "")
            if auth_header.startswith("Bearer "):
                token = auth_header[7:].strip()
                user_id = verify_auth_token(token)

        if not user_id:
            return jsonify({"success": False, "message": "Authentication required. Please log in."}), 401

        user = find_one("users.json", lambda u: u.get("id") == user_id)
        if not user:
            session.clear()
            return jsonify({"success": False, "message": "Session expired. Please log in again."}), 401

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
