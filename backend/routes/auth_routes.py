import re
import uuid
from datetime import datetime
from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash
from routes import create_auth_token, login_required, sanitize_user
from services.sample_data import DEMO_EMAIL, ensure_demo_account_seeded
from storage.json_store import find_one, insert_item

auth_bp = Blueprint("auth", __name__, url_prefix="/api")

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    confirm_password = data.get("confirm_password") or ""

    if len(full_name) < 2:
        return jsonify({"success": False, "message": "Full name must be at least 2 characters."}), 400
    if not EMAIL_REGEX.match(email):
        return jsonify({"success": False, "message": "Please enter a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"success": False, "message": "Password must be at least 6 characters."}), 400
    if password != confirm_password:
        return jsonify({"success": False, "message": "Passwords do not match."}), 400

    existing = find_one("users.json", lambda u: u.get("email") == email)
    if existing:
        return jsonify({"success": False, "message": "An account with this email already exists."}), 409

    user = {
        "id": str(uuid.uuid4()),
        "full_name": full_name,
        "email": email,
        "password_hash": generate_password_hash(password),
        "currency": "INR",
        "theme": "light",
        "created_at": datetime.now().isoformat(),
    }
    insert_item("users.json", user)

    session.clear()
    session["user_id"] = user["id"]
    session.permanent = False

    return jsonify(
        {
            "success": True,
            "message": "Account registered successfully.",
            "user": sanitize_user(user),
            "token": create_auth_token(user["id"]),
        }
    ), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    remember_me = bool(data.get("remember_me", False))

    if not email or not password:
        return jsonify({"success": False, "message": "Email and password are required."}), 400

    user = find_one("users.json", lambda u: u.get("email") == email)
    if not user or not check_password_hash(user.get("password_hash", ""), password):
        return jsonify({"success": False, "message": "Invalid email or password."}), 401

    session.clear()
    session["user_id"] = user["id"]
    session.permanent = remember_me

    return jsonify(
        {
            "success": True,
            "message": "Logged in successfully.",
            "user": sanitize_user(user),
            "token": create_auth_token(user["id"]),
        }
    )


@auth_bp.post("/demo-login")
def demo_login():
    """Logs into the pre-populated demo account for quick evaluation."""
    ensure_demo_account_seeded()
    demo_user = find_one("users.json", lambda u: u.get("email") == DEMO_EMAIL)
    if not demo_user:
        return jsonify({"success": False, "message": "Demo account unavailable."}), 500

    session.clear()
    session["user_id"] = demo_user["id"]
    session.permanent = False

    return jsonify(
        {
            "success": True,
            "message": "Signed in with Demo Account.",
            "user": sanitize_user(demo_user),
            "token": create_auth_token(demo_user["id"]),
        }
    )


@auth_bp.post("/logout")
def logout():
    session.clear()
    return jsonify({"success": True, "message": "Logged out successfully."})


@auth_bp.get("/me")
@login_required
def me():
    from flask import g

    return jsonify({"success": True, "user": sanitize_user(g.current_user)})
