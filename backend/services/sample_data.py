import uuid
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash
from storage.json_store import read_collection, write_collection

DEMO_EMAIL = "demo@finsight.app"


def _month_date(months_ago: int, day: int) -> str:
    now = datetime.now()
    year = now.year
    month = now.month - months_ago
    while month <= 0:
        month += 12
        year -= 1
    safe_day = min(day, 28)
    dt = datetime(year, month, safe_day)
    if dt > now:
        dt = now - timedelta(days=1)
    return dt.strftime("%Y-%m-%d")


def _month_str(months_ago: int) -> str:
    now = datetime.now()
    year = now.year
    month = now.month - months_ago
    while month <= 0:
        month += 12
        year -= 1
    return f"{year:04d}-{month:02d}"


def build_sample_records(user_id: str) -> tuple[list, list, list]:
    now_iso = datetime.now().isoformat()

    sample_tx_defs = [
        # 3 months ago
        ("Monthly Tech Salary", 92000, "income", "Salary", 3, 1, "Bank Transfer", "Primary salary credit"),
        ("Apartment Rent", 22000, "expense", "Housing", 3, 3, "Bank Transfer", "Monthly house rent"),
        ("Supermarket Groceries", 5800, "expense", "Food", 3, 6, "UPI", "Weekly pantry & fresh produce"),
        ("Electricity & Broadband", 2750, "expense", "Utilities", 3, 10, "UPI", "Home power + fiber"),
        ("Metro & Fuel Refill", 2900, "expense", "Transportation", 3, 15, "Debit Card", "Commute expenses"),
        ("Weekend Dining Out", 1750, "expense", "Food", 3, 21, "UPI", "Dinner with friends"),

        # 2 months ago
        ("Monthly Tech Salary", 92000, "income", "Salary", 2, 1, "Bank Transfer", "Primary salary credit"),
        ("UI Design Freelance Project", 18500, "income", "Freelance", 2, 14, "Bank Transfer", "Landing page contract"),
        ("Apartment Rent", 22000, "expense", "Housing", 2, 3, "Bank Transfer", "Monthly house rent"),
        ("Grocery & Staples Order", 6100, "expense", "Food", 2, 7, "UPI", "BigBasket monthly order"),
        ("Utilities & Mobile Postpaid", 2950, "expense", "Utilities", 2, 11, "UPI", "Monthly utility bills"),
        ("Cab & Fuel", 3100, "expense", "Transportation", 2, 16, "UPI", "City travel"),
        ("Medical Checkup & Pharmacy", 2200, "expense", "Healthcare", 2, 19, "Debit Card", "Routine pharmacy"),
        ("Streaming & Cinema", 1450, "expense", "Entertainment", 2, 24, "Credit Card", "Subscriptions & movie"),

        # 1 month ago
        ("Monthly Tech Salary", 95000, "income", "Salary", 1, 1, "Bank Transfer", "Updated salary credit"),
        ("Apartment Rent", 22000, "expense", "Housing", 1, 3, "Bank Transfer", "Monthly house rent"),
        ("Fresh Groceries", 6200, "expense", "Food", 1, 6, "UPI", "Monthly groceries"),
        ("Coffee & Lunches", 1900, "expense", "Food", 1, 12, "UPI", "Workday lunches"),
        ("Electricity & Internet", 3000, "expense", "Utilities", 1, 14, "UPI", "Monthly utility bills"),
        ("Apparel & Footwear", 4800, "expense", "Shopping", 1, 18, "Credit Card", "Seasonal shopping"),
        ("Fuel & Commute Pass", 2650, "expense", "Transportation", 1, 22, "Cash", "Local commute"),
        ("Concert & Weekend Outing", 2900, "expense", "Entertainment", 1, 25, "Credit Card", "Live show tickets"),

        # Current month
        ("Monthly Tech Salary", 95000, "income", "Salary", 0, 1, "Bank Transfer", "Monthly salary credit"),
        ("Quarterly Dividend Payout", 4500, "income", "Investments", 0, 4, "Bank Transfer", "Portfolio dividend"),
        ("Apartment Rent", 22000, "expense", "Housing", 0, 2, "Bank Transfer", "Monthly house rent"),
        ("Organic Groceries", 6700, "expense", "Food", 0, 5, "UPI", "Weekly groceries"),
        ("Family Celebration Dinner", 4900, "expense", "Food", 0, 8, "Credit Card", "Special dinner"),
        ("Power & Water Bill", 3250, "expense", "Utilities", 0, 10, "UPI", "Monthly utility bills"),
        ("Running Shoes & Backpack", 7600, "expense", "Shopping", 0, 12, "Credit Card", "Sports gear"),
        ("Airport Cab & Fuel", 3600, "expense", "Transportation", 0, 14, "UPI", "Travel commute"),
        ("Online Python Course", 1999, "expense", "Education", 0, 16, "Debit Card", "Skill upgrade"),
    ]

    transactions = [
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "description": desc,
            "amount": float(amt),
            "type": tx_type,
            "category": cat,
            "date": _month_date(m_ago, day),
            "payment_method": pm,
            "notes": notes,
            "created_at": now_iso,
            "updated_at": now_iso,
        }
        for desc, amt, tx_type, cat, m_ago, day, pm, notes in sample_tx_defs
    ]

    cur_month = _month_str(0)
    budgets = [
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": "Food & Dining Budget",
            "category": "Food",
            "limit": 13000.0,
            "month": cur_month,
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": "Shopping Cap",
            "category": "Shopping",
            "limit": 7000.0,
            "month": cur_month,
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": "Commute & Fuel",
            "category": "Transportation",
            "limit": 5000.0,
            "month": cur_month,
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": "Utilities & Bills",
            "category": "Utilities",
            "limit": 4500.0,
            "month": cur_month,
            "created_at": now_iso,
        },
    ]

    goals = [
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": "Emergency Fund",
            "target_amount": 150000.0,
            "current_amount": 95000.0,
            "target_date": f"{datetime.now().year + 1}-06-30",
            "notes": "6-month essential living reserve",
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": "New Laptop Upgrade",
            "target_amount": 80000.0,
            "current_amount": 52000.0,
            "target_date": f"{datetime.now().year + 1}-03-15",
            "notes": "Development workstation",
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": "Annual Vacation Fund",
            "target_amount": 35000.0,
            "current_amount": 35000.0,
            "target_date": _month_date(0, 28),
            "notes": "Goal achieved!",
            "created_at": now_iso,
        },
    ]

    return transactions, budgets, goals


def populate_sample_data_for_user(user_id: str) -> dict:
    """Appends sample transactions, budgets, and goals for a specific user."""
    new_tx, new_budgets, new_goals = build_sample_records(user_id)

    transactions = read_collection("transactions.json")
    transactions.extend(new_tx)
    write_collection("transactions.json", transactions)

    budgets = read_collection("budgets.json")
    budgets.extend(new_budgets)
    write_collection("budgets.json", budgets)

    goals = read_collection("goals.json")
    goals.extend(new_goals)
    write_collection("goals.json", goals)

    return {
        "transactions_added": len(new_tx),
        "budgets_added": len(new_budgets),
        "goals_added": len(new_goals),
    }


def ensure_demo_account_seeded() -> None:
    """Ensures a ready-to-use demo@finsight.app account exists with realistic sample data."""
    users = read_collection("users.json")
    demo_user = next((u for u in users if u.get("email") == DEMO_EMAIL), None)

    if demo_user is None:
        demo_user = {
            "id": str(uuid.uuid4()),
            "full_name": "Aarav Sharma (Demo)",
            "email": DEMO_EMAIL,
            "password_hash": generate_password_hash("Demo@1234"),
            "currency": "INR",
            "created_at": datetime.now().isoformat(),
        }
        users.append(demo_user)
        write_collection("users.json", users)
        populate_sample_data_for_user(demo_user["id"])
    else:
        transactions = read_collection("transactions.json")
        has_tx = any(t.get("user_id") == demo_user["id"] for t in transactions)
        if not has_tx:
            populate_sample_data_for_user(demo_user["id"])
