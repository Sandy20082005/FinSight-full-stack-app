import csv
import io
from collections import defaultdict
from datetime import datetime
from storage.json_store import read_collection

CATEGORY_COLORS = {
    "Food": "#0D9488",
    "Shopping": "#3B82F6",
    "Transportation": "#06B6D4",
    "Housing": "#1E3A8A",
    "Utilities": "#6366F1",
    "Healthcare": "#EF4444",
    "Entertainment": "#F59E0B",
    "Education": "#8B5CF6",
    "Other": "#64748B",
    "Salary": "#16A34A",
    "Freelance": "#0EA5E9",
    "Investments": "#14B8A6",
    "Business": "#2563EB",
    "Gifts": "#F59E0B",
    "Other Income": "#64748B",
}


def _to_float(val) -> float:
    try:
        return round(float(val or 0), 2)
    except (TypeError, ValueError):
        return 0.0


def _month_key(date_str: str) -> str:
    return (date_str or "")[:7]


def _month_label(month_key: str) -> str:
    try:
        dt = datetime.strptime(month_key, "%Y-%m")
        return dt.strftime("%b %Y")
    except ValueError:
        return month_key


def _last_n_months(n: int = 6, ref: datetime | None = None) -> list[str]:
    now = ref or datetime.now()
    keys = []
    year = now.year
    month = now.month
    for _ in range(n):
        keys.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            month = 12
            year -= 1
    keys.reverse()
    return keys


def _previous_month_key(month_key: str) -> str:
    year, month = map(int, month_key.split("-"))
    month -= 1
    if month == 0:
        month = 12
        year -= 1
    return f"{year:04d}-{month:02d}"


def get_user_transactions(user_id: str) -> list[dict]:
    all_tx = read_collection("transactions.json")
    user_tx = [t for t in all_tx if t.get("user_id") == user_id]
    user_tx.sort(key=lambda x: (x.get("date", ""), x.get("created_at", "")), reverse=True)
    return user_tx


def get_enriched_budgets(user_id: str, month_filter: str | None = None) -> list[dict]:
    budgets = [b for b in read_collection("budgets.json") if b.get("user_id") == user_id]
    if month_filter:
        budgets = [b for b in budgets if b.get("month") == month_filter]

    transactions = get_user_transactions(user_id)
    expenses = [t for t in transactions if t.get("type") == "expense"]

    enriched = []
    for b in budgets:
        b_month = b.get("month", "")
        b_cat = b.get("category", "")
        allocated = _to_float(b.get("limit"))

        spent = round(
            sum(
                _to_float(t.get("amount"))
                for t in expenses
                if _month_key(t.get("date", "")) == b_month
                and (b_cat == "All Categories" or t.get("category") == b_cat)
            ),
            2,
        )
        remaining = round(allocated - spent, 2)
        percentage = round((spent / allocated) * 100, 1) if allocated > 0 else 0.0

        if percentage >= 100:
            status = "exceeded"
        elif percentage >= 75:
            status = "warning"
        else:
            status = "normal"

        enriched.append(
            {
                **b,
                "allocated": allocated,
                "spent": spent,
                "remaining": remaining,
                "percentage": percentage,
                "status": status,
            }
        )

    enriched.sort(key=lambda x: (x.get("month", ""), x.get("category", "")), reverse=True)
    return enriched


def build_dashboard_data(user_id: str) -> dict:
    transactions = get_user_transactions(user_id)
    goals = [g for g in read_collection("goals.json") if g.get("user_id") == user_id]
    current_month = datetime.now().strftime("%Y-%m")

    total_income = round(
        sum(_to_float(t.get("amount")) for t in transactions if t.get("type") == "income"), 2
    )
    total_expenses = round(
        sum(_to_float(t.get("amount")) for t in transactions if t.get("type") == "expense"), 2
    )
    total_balance = round(total_income - total_expenses, 2)

    cur_tx = [t for t in transactions if _month_key(t.get("date", "")) == current_month]
    cur_income = round(
        sum(_to_float(t.get("amount")) for t in cur_tx if t.get("type") == "income"), 2
    )
    cur_expenses = round(
        sum(_to_float(t.get("amount")) for t in cur_tx if t.get("type") == "expense"), 2
    )
    monthly_savings = round(cur_income - cur_expenses, 2)
    savings_rate = round((monthly_savings / cur_income) * 100, 1) if cur_income > 0 else 0.0

    # Last 6 months comparison for bar & line charts
    months = _last_n_months(6)
    monthly_map = {
        m: {"month": m, "label": _month_label(m), "income": 0.0, "expenses": 0.0, "savings": 0.0}
        for m in months
    }

    for t in transactions:
        mk = _month_key(t.get("date", ""))
        if mk in monthly_map:
            amt = _to_float(t.get("amount"))
            if t.get("type") == "income":
                monthly_map[mk]["income"] = round(monthly_map[mk]["income"] + amt, 2)
            else:
                monthly_map[mk]["expenses"] = round(monthly_map[mk]["expenses"] + amt, 2)

    for mk in months:
        monthly_map[mk]["savings"] = round(
            monthly_map[mk]["income"] - monthly_map[mk]["expenses"], 2
        )

    # Expense distribution pie chart (current month if available, else all expenses)
    pie_source = [t for t in cur_tx if t.get("type") == "expense"] or [
        t for t in transactions if t.get("type") == "expense"
    ]
    cat_totals = defaultdict(float)
    for t in pie_source:
        cat_totals[t.get("category", "Other")] += _to_float(t.get("amount"))

    pie_total = sum(cat_totals.values())
    expense_distribution = [
        {
            "category": cat,
            "amount": round(val, 2),
            "percentage": round((val / pie_total) * 100, 1) if pie_total > 0 else 0.0,
            "color": CATEGORY_COLORS.get(cat, "#64748B"),
        }
        for cat, val in sorted(cat_totals.items(), key=lambda x: x[1], reverse=True)
    ]

    budget_indicators = get_enriched_budgets(user_id, current_month)
    if not budget_indicators:
        budget_indicators = get_enriched_budgets(user_id)[:4]

    total_goal_saved = round(sum(_to_float(g.get("current_amount")) for g in goals), 2)

    return {
        "summary": {
            "total_balance": total_balance,
            "total_income": total_income,
            "total_expenses": total_expenses,
            "monthly_savings": monthly_savings,
            "current_month_income": cur_income,
            "current_month_expenses": cur_expenses,
            "savings_rate": savings_rate,
            "total_goal_saved": total_goal_saved,
            "current_month": current_month,
            "current_month_label": _month_label(current_month),
            "transaction_count": len(transactions),
        },
        "monthly_comparison": [monthly_map[m] for m in months],
        "expense_distribution": expense_distribution,
        "recent_transactions": transactions[:6],
        "budget_indicators": budget_indicators,
    }


def build_analytics_data(
    user_id: str,
    month: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    range_key: str = "6m",
) -> dict:
    all_tx = get_user_transactions(user_id)

    # Filter transactions by requested window
    if month:
        scoped_tx = [t for t in all_tx if _month_key(t.get("date", "")) == month]
        month_keys = [month]
    elif start_date or end_date:
        scoped_tx = [
            t
            for t in all_tx
            if (not start_date or t.get("date", "") >= start_date)
            and (not end_date or t.get("date", "") <= end_date)
        ]
        found_months = sorted({_month_key(t.get("date", "")) for t in scoped_tx if t.get("date")})
        month_keys = found_months or [datetime.now().strftime("%Y-%m")]
    else:
        if range_key == "3m":
            month_keys = _last_n_months(3)
        elif range_key == "12m":
            month_keys = _last_n_months(12)
        elif range_key == "all":
            found_months = sorted({_month_key(t.get("date", "")) for t in all_tx if t.get("date")})
            month_keys = found_months or _last_n_months(6)
        else:
            month_keys = _last_n_months(6)
        allowed = set(month_keys)
        scoped_tx = [t for t in all_tx if _month_key(t.get("date", "")) in allowed]

    monthly_map = {
        m: {"month": m, "label": _month_label(m), "income": 0.0, "expenses": 0.0, "savings": 0.0}
        for m in month_keys
    }
    expense_cat_totals = defaultdict(float)
    income_cat_totals = defaultdict(float)

    total_income = 0.0
    total_expenses = 0.0

    for t in scoped_tx:
        amt = _to_float(t.get("amount"))
        mk = _month_key(t.get("date", ""))
        cat = t.get("category", "Other")

        if t.get("type") == "income":
            total_income = round(total_income + amt, 2)
            income_cat_totals[cat] += amt
            if mk in monthly_map:
                monthly_map[mk]["income"] = round(monthly_map[mk]["income"] + amt, 2)
        else:
            total_expenses = round(total_expenses + amt, 2)
            expense_cat_totals[cat] += amt
            if mk in monthly_map:
                monthly_map[mk]["expenses"] = round(monthly_map[mk]["expenses"] + amt, 2)

    for mk in month_keys:
        monthly_map[mk]["savings"] = round(
            monthly_map[mk]["income"] - monthly_map[mk]["expenses"], 2
        )

    category_distribution = [
        {
            "category": cat,
            "amount": round(val, 2),
            "percentage": round((val / total_expenses) * 100, 1) if total_expenses > 0 else 0.0,
            "color": CATEGORY_COLORS.get(cat, "#64748B"),
        }
        for cat, val in sorted(expense_cat_totals.items(), key=lambda x: x[1], reverse=True)
    ]

    net_savings = round(total_income - total_expenses, 2)
    savings_rate = round((net_savings / total_income) * 100, 1) if total_income > 0 else 0.0

    return {
        "metrics": {
            "total_income": total_income,
            "total_expenses": total_expenses,
            "net_savings": net_savings,
            "savings_rate": savings_rate,
            "top_category": category_distribution[0] if category_distribution else None,
            "transaction_count": len(scoped_tx),
        },
        "monthly_income_vs_expenses": [monthly_map[m] for m in month_keys],
        "monthly_savings_trends": [
            {"month": monthly_map[m]["label"], "savings": monthly_map[m]["savings"]}
            for m in month_keys
        ],
        "category_distribution": category_distribution,
        "highest_spending_categories": category_distribution[:5],
        "income_vs_expense_breakdown": [
            {"name": "Income", "amount": total_income, "color": "#16A34A"},
            {"name": "Expenses", "amount": total_expenses, "color": "#EF4444"},
        ],
    }


def build_insights_data(user_id: str) -> dict:
    transactions = get_user_transactions(user_id)
    current_month = datetime.now().strftime("%Y-%m")
    prev_month = _previous_month_key(current_month)
    budgets = get_enriched_budgets(user_id, current_month)

    if not transactions:
        return {
            "summary": {
                "current_month": _month_label(current_month),
                "savings_rate": 0.0,
                "income_spent_pct": 0.0,
                "highest_category": None,
            },
            "insights": [
                {
                    "id": "empty-1",
                    "type": "info",
                    "title": "Add transactions to unlock financial insights",
                    "message": "Record income and expense transactions or load the sample dataset to analyze spending patterns and savings rates.",
                }
            ],
        }

    cur_tx = [t for t in transactions if _month_key(t.get("date", "")) == current_month]
    prev_tx = [t for t in transactions if _month_key(t.get("date", "")) == prev_month]

    # Fallback to all transactions if current month has no entries yet
    analysis_tx = cur_tx if cur_tx else transactions

    cur_income = sum(_to_float(t.get("amount")) for t in analysis_tx if t.get("type") == "income")
    cur_expenses = sum(_to_float(t.get("amount")) for t in analysis_tx if t.get("type") == "expense")
    prev_expenses = sum(_to_float(t.get("amount")) for t in prev_tx if t.get("type") == "expense")

    cur_cat = defaultdict(float)
    for t in analysis_tx:
        if t.get("type") == "expense":
            cur_cat[t.get("category", "Other")] += _to_float(t.get("amount"))

    prev_cat = defaultdict(float)
    for t in prev_tx:
        if t.get("type") == "expense":
            prev_cat[t.get("category", "Other")] += _to_float(t.get("amount"))

    insights = []

    # 1. Highest spending category
    sorted_cats = sorted(cur_cat.items(), key=lambda x: x[1], reverse=True)
    highest_category = None
    if sorted_cats and cur_expenses > 0:
        top_cat, top_amt = sorted_cats[0]
        share = round((top_amt / cur_expenses) * 100, 1)
        highest_category = {"category": top_cat, "amount": round(top_amt, 2), "share": share}
        insights.append(
            {
                "id": "top-category",
                "type": "info",
                "title": f"{top_cat} is your highest spending category",
                "message": f"{top_cat} is your highest spending category at ₹{top_amt:,.2f} ({share}% of total expenses).",
            }
        )

    # 2. Percentage of income spent & savings rate
    savings_rate = 0.0
    income_spent_pct = 0.0
    if cur_income > 0:
        income_spent_pct = round((cur_expenses / cur_income) * 100, 1)
        savings_rate = round(((cur_income - cur_expenses) / cur_income) * 100, 1)

        insights.append(
            {
                "id": "income-spent",
                "type": "warning" if income_spent_pct > 85 else "info",
                "title": "Income Utilization",
                "message": f"You have spent {income_spent_pct}% of your income this period (₹{cur_expenses:,.2f} out of ₹{cur_income:,.2f}).",
            }
        )
        insights.append(
            {
                "id": "savings-rate",
                "type": "positive" if savings_rate >= 20 else "warning",
                "title": "Monthly Savings Rate",
                "message": f"Your savings rate this month is {savings_rate}%."
                + (
                    " Great job retaining a healthy surplus!"
                    if savings_rate >= 20
                    else " Consider aiming for at least 20% to build your financial cushion."
                ),
            }
        )

    # 3. Monthly spending comparison
    if cur_tx and prev_expenses > 0:
        diff_pct = round(((cur_expenses - prev_expenses) / prev_expenses) * 100, 1)
        if diff_pct > 0:
            insights.append(
                {
                    "id": "mom-total",
                    "type": "warning",
                    "title": "Monthly Spending Comparison",
                    "message": f"Your overall expenses increased by {diff_pct}% compared to last month (₹{cur_expenses:,.2f} vs ₹{prev_expenses:,.2f}).",
                }
            )
        elif diff_pct < 0:
            insights.append(
                {
                    "id": "mom-total",
                    "type": "positive",
                    "title": "Monthly Spending Comparison",
                    "message": f"Your overall expenses decreased by {abs(diff_pct)}% compared to last month.",
                }
            )

    # 4. Categories with increased or decreased spending vs previous month
    if cur_tx and prev_tx:
        for cat, cur_val in sorted_cats:
            prev_val = prev_cat.get(cat, 0.0)
            if prev_val > 0 and cur_val > 0:
                cat_diff = round(((cur_val - prev_val) / prev_val) * 100, 1)
                if cat_diff >= 15:
                    insights.append(
                        {
                            "id": f"inc-{cat}",
                            "type": "warning",
                            "title": f"Higher {cat} Spending",
                            "message": f"You spent {cat_diff}% more on {cat} this month compared to the previous month.",
                        }
                    )
                elif cat_diff <= -15:
                    insights.append(
                        {
                            "id": f"dec-{cat}",
                            "type": "positive",
                            "title": f"Lower {cat} Spending",
                            "message": f"You spent {abs(cat_diff)}% less on {cat} this month compared to the previous month.",
                        }
                    )

    # 5. Potential areas to reduce expenses & budget alerts
    for b in budgets:
        if b["status"] == "exceeded":
            insights.append(
                {
                    "id": f"bud-{b['id']}",
                    "type": "alert",
                    "title": f"Budget Exceeded: {b['category']}",
                    "message": f"Your {b['name']} budget is at {b['percentage']}% (₹{b['spent']:,.2f} / ₹{b['allocated']:,.2f}). Reducing {b['category']} expenses can bring you back on track.",
                }
            )
        elif b["status"] == "warning":
            insights.append(
                {
                    "id": f"bud-{b['id']}",
                    "type": "warning",
                    "title": f"Budget Warning: {b['category']}",
                    "message": f"You have used {b['percentage']}% of your {b['name']} budget with ₹{b['remaining']:,.2f} left.",
                }
            )

    discretionary_spend = cur_cat.get("Shopping", 0.0) + cur_cat.get("Entertainment", 0.0)
    if cur_expenses > 0 and (discretionary_spend / cur_expenses) >= 0.22:
        disc_pct = round((discretionary_spend / cur_expenses) * 100, 1)
        insights.append(
            {
                "id": "reduce-discretionary",
                "type": "info",
                "title": "Potential Area to Reduce Expenses",
                "message": f"Shopping and Entertainment make up {disc_pct}% (₹{discretionary_spend:,.2f}) of your expenses. Trimming discretionary purchases by 15% could save ₹{discretionary_spend * 0.15:,.2f}.",
            }
        )

    return {
        "summary": {
            "current_month": _month_label(current_month),
            "savings_rate": savings_rate,
            "income_spent_pct": income_spent_pct,
            "highest_category": highest_category,
        },
        "insights": insights,
    }


def build_report_data(
    user_id: str,
    month: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
) -> dict:
    transactions = get_user_transactions(user_id)

    if start_date or end_date:
        filtered = [
            t
            for t in transactions
            if (not start_date or t.get("date", "") >= start_date)
            and (not end_date or t.get("date", "") <= end_date)
        ]
        period_label = f"{start_date or 'Start'} to {end_date or 'Present'}"
        slug = f"{start_date or 'start'}_to_{end_date or 'end'}"
    else:
        target_month = month or datetime.now().strftime("%Y-%m")
        filtered = [t for t in transactions if _month_key(t.get("date", "")) == target_month]
        period_label = _month_label(target_month)
        slug = target_month

    total_income = round(
        sum(_to_float(t.get("amount")) for t in filtered if t.get("type") == "income"), 2
    )
    total_expenses = round(
        sum(_to_float(t.get("amount")) for t in filtered if t.get("type") == "expense"), 2
    )
    total_savings = round(total_income - total_expenses, 2)

    cat_map = defaultdict(lambda: {"amount": 0.0, "count": 0})
    for t in filtered:
        if t.get("type") == "expense":
            cat = t.get("category", "Other")
            cat_map[cat]["amount"] = round(cat_map[cat]["amount"] + _to_float(t.get("amount")), 2)
            cat_map[cat]["count"] += 1

    category_summary = [
        {
            "category": cat,
            "amount": data["amount"],
            "count": data["count"],
            "percentage": round((data["amount"] / total_expenses) * 100, 1)
            if total_expenses > 0
            else 0.0,
            "color": CATEGORY_COLORS.get(cat, "#64748B"),
        }
        for cat, data in sorted(cat_map.items(), key=lambda x: x[1]["amount"], reverse=True)
    ]

    return {
        "period_label": period_label,
        "slug": slug,
        "summary": {
            "total_income": total_income,
            "total_expenses": total_expenses,
            "total_savings": total_savings,
            "transaction_count": len(filtered),
        },
        "category_summary": category_summary,
        "transactions": filtered,
    }


def generate_report_csv(report_data: dict) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        ["Transaction ID", "Date", "Description", "Type", "Category", "Payment Method", "Amount", "Notes"]
    )
    for t in report_data["transactions"]:
        writer.writerow(
            [
                t.get("id", ""),
                t.get("date", ""),
                t.get("description", ""),
                t.get("type", "").capitalize(),
                t.get("category", ""),
                t.get("payment_method", ""),
                f"{_to_float(t.get('amount')):.2f}",
                t.get("notes", ""),
            ]
        )
    return "\ufeff" + output.getvalue()
