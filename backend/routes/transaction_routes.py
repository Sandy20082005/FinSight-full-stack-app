import uuid
from datetime import datetime
from flask import Blueprint, g, jsonify, request
from routes import login_required
from services.finance_service import get_user_transactions
from storage.json_store import delete_item, insert_item, update_item

transactions_bp = Blueprint("transactions", __name__, url_prefix="/api/transactions")

VALID_TYPES = {"income", "expense"}
VALID_PAYMENT_METHODS = {"UPI", "Cash", "Debit Card", "Credit Card", "Bank Transfer", "Other"}


def _validate_transaction_payload(data: dict) -> tuple[dict | None, str | None]:
    description = (data.get("description") or "").strip()
    tx_type = (data.get("type") or "").strip().lower()
    category = (data.get("category") or "").strip()
    date_str = (data.get("date") or "").strip()
    payment_method = (data.get("payment_method") or "UPI").strip()
    notes = (data.get("notes") or "").strip()

    if not description:
        return None, "Transaction description is required."
    if tx_type not in VALID_TYPES:
        return None, "Transaction type must be 'income' or 'expense'."
    if not category:
        return None, "Category is required."

    try:
        amount = round(float(data.get("amount")), 2)
        if amount <= 0:
            return None, "Amount must be greater than zero."
    except (TypeError, ValueError):
        return None, "Amount must be a valid positive number."

    try:
        datetime.strptime(date_str, "%Y-%m-%d")
    except ValueError:
        return None, "Date must be in YYYY-MM-DD format."

    if payment_method not in VALID_PAYMENT_METHODS:
        payment_method = "Other"

    return {
        "description": description,
        "amount": amount,
        "type": tx_type,
        "category": category,
        "date": date_str,
        "payment_method": payment_method,
        "notes": notes,
    }, None


@transactions_bp.get("")
@login_required
def list_transactions():
    items = get_user_transactions(g.current_user["id"])

    search = (request.args.get("search") or "").strip().lower()
    tx_type = (request.args.get("type") or "").strip().lower()
    category = (request.args.get("category") or "").strip()
    start_date = (request.args.get("start_date") or "").strip()
    end_date = (request.args.get("end_date") or "").strip()
    sort_by = request.args.get("sort_by", "date")
    sort_order = request.args.get("sort_order", "desc")

    if search:
        items = [
            t
            for t in items
            if search in t.get("description", "").lower()
            or search in t.get("category", "").lower()
            or search in t.get("notes", "").lower()
        ]
    if tx_type in VALID_TYPES:
        items = [t for t in items if t.get("type") == tx_type]
    if category:
        items = [t for t in items if t.get("category") == category]
    if start_date:
        items = [t for t in items if t.get("date", "") >= start_date]
    if end_date:
        items = [t for t in items if t.get("date", "") <= end_date]

    reverse = sort_order != "asc"
    if sort_by == "amount":
        items.sort(key=lambda t: float(t.get("amount", 0)), reverse=reverse)
    else:
        items.sort(key=lambda t: (t.get("date", ""), t.get("created_at", "")), reverse=reverse)

    return jsonify({"success": True, "transactions": items})


@transactions_bp.post("")
@login_required
def create_transaction():
    data = request.get_json(silent=True) or {}
    cleaned, error = _validate_transaction_payload(data)
    if error:
        return jsonify({"success": False, "message": error}), 400

    now_iso = datetime.now().isoformat()
    tx = {
        "id": str(uuid.uuid4()),
        "user_id": g.current_user["id"],
        **cleaned,
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    insert_item("transactions.json", tx)

    return jsonify(
        {
            "success": True,
            "message": "Transaction added successfully.",
            "transaction": tx,
        }
    ), 201


@transactions_bp.put("/<tx_id>")
@login_required
def edit_transaction(tx_id):
    data = request.get_json(silent=True) or {}
    cleaned, error = _validate_transaction_payload(data)
    if error:
        return jsonify({"success": False, "message": error}), 400

    updated = update_item(
        "transactions.json",
        tx_id,
        g.current_user["id"],
        {**cleaned, "updated_at": datetime.now().isoformat()},
    )
    if not updated:
        return jsonify({"success": False, "message": "Transaction not found."}), 404

    return jsonify(
        {
            "success": True,
            "message": "Transaction updated successfully.",
            "transaction": updated,
        }
    )


@transactions_bp.delete("/<tx_id>")
@login_required
def remove_transaction(tx_id):
    deleted = delete_item("transactions.json", tx_id, g.current_user["id"])
    if not deleted:
        return jsonify({"success": False, "message": "Transaction not found."}), 404

    return jsonify({"success": True, "message": "Transaction deleted successfully."})
