import uuid
from datetime import datetime
from flask import Blueprint, g, jsonify, request
from routes import login_required
from storage.json_store import delete_item, find_one, insert_item, read_collection, update_item

goals_bp = Blueprint("goals", __name__, url_prefix="/api/goals")


def _format_goal(goal: dict) -> dict:
    target = round(float(goal.get("target_amount", 0)), 2)
    current = round(float(goal.get("current_amount", 0)), 2)
    remaining = round(max(0.0, target - current), 2)
    percentage = round(min(100.0, (current / target) * 100), 1) if target > 0 else 0.0
    return {
        **goal,
        "target_amount": target,
        "current_amount": current,
        "remaining_amount": remaining,
        "percentage": percentage,
        "achieved": current >= target and target > 0,
    }


def _validate_goal_payload(data: dict) -> tuple[dict | None, str | None]:
    name = (data.get("name") or "").strip()
    target_date = (data.get("target_date") or "").strip()
    notes = (data.get("notes") or "").strip()

    if not name:
        return None, "Goal name is required."

    try:
        target_amount = round(float(data.get("target_amount")), 2)
        if target_amount <= 0:
            return None, "Target amount must be greater than zero."
    except (TypeError, ValueError):
        return None, "Target amount must be a valid positive number."

    try:
        current_amount = round(float(data.get("current_amount", 0) or 0), 2)
        if current_amount < 0:
            return None, "Current saved amount cannot be negative."
    except (TypeError, ValueError):
        return None, "Current saved amount must be a valid number."

    if target_date:
        try:
            datetime.strptime(target_date, "%Y-%m-%d")
        except ValueError:
            return None, "Target date must be in YYYY-MM-DD format."

    return {
        "name": name,
        "target_amount": target_amount,
        "current_amount": current_amount,
        "target_date": target_date,
        "notes": notes,
    }, None


@goals_bp.get("")
@login_required
def list_goals():
    goals = [
        _format_goal(item)
        for item in read_collection("goals.json")
        if item.get("user_id") == g.current_user["id"]
    ]
    goals.sort(key=lambda x: (x.get("achieved", False), x.get("target_date", "9999-12-31")))
    return jsonify({"success": True, "goals": goals})


@goals_bp.post("")
@login_required
def create_goal():
    data = request.get_json(silent=True) or {}
    cleaned, error = _validate_goal_payload(data)
    if error:
        return jsonify({"success": False, "message": error}), 400

    goal = {
        "id": str(uuid.uuid4()),
        "user_id": g.current_user["id"],
        **cleaned,
        "created_at": datetime.now().isoformat(),
    }
    insert_item("goals.json", goal)
    return jsonify(
        {
            "success": True,
            "message": "Savings goal created successfully.",
            "goal": _format_goal(goal),
        }
    ), 201


@goals_bp.put("/<goal_id>")
@login_required
def edit_goal(goal_id):
    data = request.get_json(silent=True) or {}
    existing = find_one(
        "goals.json", lambda x: x.get("id") == goal_id and x.get("user_id") == g.current_user["id"]
    )
    if not existing:
        return jsonify({"success": False, "message": "Savings goal not found."}), 404

    # Allow quick progress deposit via add_amount OR full goal edit
    if "add_amount" in data:
        try:
            add_val = round(float(data.get("add_amount")), 2)
            if add_val <= 0:
                return jsonify({"success": False, "message": "Deposit must be positive."}), 400
        except (TypeError, ValueError):
            return jsonify({"success": False, "message": "Invalid deposit amount."}), 400

        new_amount = round(float(existing.get("current_amount", 0)) + add_val, 2)
        updated = update_item(
            "goals.json", goal_id, g.current_user["id"], {"current_amount": new_amount}
        )
        return jsonify(
            {
                "success": True,
                "message": "Savings progress updated!",
                "goal": _format_goal(updated),
            }
        )

    cleaned, error = _validate_goal_payload(data)
    if error:
        return jsonify({"success": False, "message": error}), 400

    updated = update_item("goals.json", goal_id, g.current_user["id"], cleaned)
    return jsonify(
        {
            "success": True,
            "message": "Savings goal updated successfully.",
            "goal": _format_goal(updated),
        }
    )


@goals_bp.delete("/<goal_id>")
@login_required
def remove_goal(goal_id):
    deleted = delete_item("goals.json", goal_id, g.current_user["id"])
    if not deleted:
        return jsonify({"success": False, "message": "Savings goal not found."}), 404

    return jsonify({"success": True, "message": "Savings goal deleted successfully."})
