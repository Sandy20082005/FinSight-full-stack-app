import re
import uuid
from datetime import datetime
from flask import Blueprint, g, jsonify, request
from routes import login_required
from services.finance_service import get_enriched_budgets
from storage.json_store import delete_item, insert_item, update_item

budgets_bp = Blueprint("budgets", __name__, url_prefix="/api/budgets")
MONTH_REGEX = re.compile(r"^\d{4}-\d{2}$")


def _validate_budget_payload(data: dict) -> tuple[dict | None, str | None]:
    name = (data.get("name") or "").strip()
    category = (data.get("category") or "").strip()
    month = (data.get("month") or datetime.now().strftime("%Y-%m")).strip()

    if not name:
        return None, "Budget name is required."
    if not category:
        return None, "Category is required."
    if not MONTH_REGEX.match(month):
        return None, "Month must be in YYYY-MM format."

    try:
        limit = round(float(data.get("limit")), 2)
        if limit <= 0:
            return None, "Budget limit must be greater than zero."
    except (TypeError, ValueError):
        return None, "Budget limit must be a valid positive number."

    return {"name": name, "category": category, "limit": limit, "month": month}, None


@budgets_bp.get("")
@login_required
def list_budgets():
    month = (request.args.get("month") or "").strip() or None
    budgets = get_enriched_budgets(g.current_user["id"], month_filter=month)
    return jsonify({"success": True, "budgets": budgets})


@budgets_bp.post("")
@login_required
def create_budget():
    data = request.get_json(silent=True) or {}
    cleaned, error = _validate_budget_payload(data)
    if error:
        return jsonify({"success": False, "message": error}), 400

    budget = {
        "id": str(uuid.uuid4()),
        "user_id": g.current_user["id"],
        **cleaned,
        "created_at": datetime.now().isoformat(),
    }
    insert_item("budgets.json", budget)

    enriched = next(
        (b for b in get_enriched_budgets(g.current_user["id"]) if b["id"] == budget["id"]),
        budget,
    )
    return jsonify(
        {"success": True, "message": "Budget created successfully.", "budget": enriched}
    ), 201


@budgets_bp.put("/<budget_id>")
@login_required
def edit_budget(budget_id):
    data = request.get_json(silent=True) or {}
    cleaned, error = _validate_budget_payload(data)
    if error:
        return jsonify({"success": False, "message": error}), 400

    updated = update_item("budgets.json", budget_id, g.current_user["id"], cleaned)
    if not updated:
        return jsonify({"success": False, "message": "Budget not found."}), 404

    enriched = next(
        (b for b in get_enriched_budgets(g.current_user["id"]) if b["id"] == budget_id),
        updated,
    )
    return jsonify(
        {"success": True, "message": "Budget updated successfully.", "budget": enriched}
    )


@budgets_bp.delete("/<budget_id>")
@login_required
def remove_budget(budget_id):
    deleted = delete_item("budgets.json", budget_id, g.current_user["id"])
    if not deleted:
        return jsonify({"success": False, "message": "Budget not found."}), 404

    return jsonify({"success": True, "message": "Budget deleted successfully."})
