import re
from flask import Blueprint, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash
from routes import login_required, sanitize_user
from services.sample_data import populate_sample_data_for_user
from storage.json_store import read_collection, write_collection

profile_bp = Blueprint("profile", __name__, url_prefix="/api")
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@profile_bp.get("/profile")
@login_required
def get_profile():
    return jsonify({"success": True, "user": sanitize_user(g.current_user)})


@profile_bp.put("/profile")
@login_required
def update_profile():
    data = request.get_json(silent=True) or {}
    users = read_collection("users.json")
    current_id = g.current_user["id"]

    full_name = (data.get("full_name") or g.current_user.get("full_name", "")).strip()
    email = (data.get("email") or g.current_user.get("email", "")).strip().lower()
    currency = data.get("currency", g.current_user.get("currency", "INR"))
    theme = data.get("theme", g.current_user.get("theme", "light"))

    if len(full_name) < 2:
        return jsonify({"success": False, "message": "Full name must be at least 2 characters."}), 400
    if not EMAIL_REGEX.match(email):
        return jsonify({"success": False, "message": "Please enter a valid email address."}), 400
    if currency not in {"INR", "USD", "EUR", "GBP"}:
        currency = "INR"
    if theme not in {"light", "dark"}:
        theme = "light"

    for u in users:
        if u.get("email") == email and u.get("id") != current_id:
            return jsonify({"success": False, "message": "Email is already used by another account."}), 409

    updated_user = None
    for idx, u in enumerate(users):
        if u.get("id") == current_id:
            users[idx] = {
                **u,
                "full_name": full_name,
                "email": email,
                "currency": currency,
                "theme": theme,
            }
            updated_user = users[idx]
            break

    if not updated_user:
        return jsonify({"success": False, "message": "User not found."}), 404

    write_collection("users.json", users)
    return jsonify(
        {
            "success": True,
            "message": "Profile updated successfully.",
            "user": sanitize_user(updated_user),
        }
    )


@profile_bp.put("/profile/password")
@login_required
def change_password():
    data = request.get_json(silent=True) or {}
    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""
    confirm_password = data.get("confirm_password") or ""

    if not check_password_hash(g.current_user.get("password_hash", ""), current_password):
        return jsonify({"success": False, "message": "Current password is incorrect."}), 400
    if len(new_password) < 6:
        return jsonify({"success": False, "message": "New password must be at least 6 characters."}), 400
    if new_password != confirm_password:
        return jsonify({"success": False, "message": "New passwords do not match."}), 400

    users = read_collection("users.json")
    for idx, u in enumerate(users):
        if u.get("id") == g.current_user["id"]:
            users[idx] = {**u, "password_hash": generate_password_hash(new_password)}
            break

    write_collection("users.json", users)
    return jsonify({"success": True, "message": "Password changed successfully."})


@profile_bp.post("/sample-data")
@login_required
def load_sample_data():
    result = populate_sample_data_for_user(g.current_user["id"])
    return jsonify(
        {
            "success": True,
            "message": "Sample transactions, budgets, and savings goals added to your account.",
            **result,
        }
    ), 201
