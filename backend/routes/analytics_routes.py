from flask import Blueprint, Response, g, jsonify, request
from routes import login_required
from services.finance_service import (
    build_analytics_data,
    build_dashboard_data,
    build_insights_data,
    build_report_data,
    generate_report_csv,
)

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api")


@analytics_bp.get("/dashboard")
@login_required
def get_dashboard():
    data = build_dashboard_data(g.current_user["id"])
    return jsonify({"success": True, **data})


@analytics_bp.get("/analytics")
@login_required
def get_analytics():
    month = (request.args.get("month") or "").strip() or None
    start_date = (request.args.get("start_date") or "").strip() or None
    end_date = (request.args.get("end_date") or "").strip() or None
    range_key = (request.args.get("range") or "6m").strip()

    data = build_analytics_data(
        g.current_user["id"],
        month=month,
        start_date=start_date,
        end_date=end_date,
        range_key=range_key,
    )
    return jsonify({"success": True, **data})


@analytics_bp.get("/insights")
@login_required
def get_insights():
    data = build_insights_data(g.current_user["id"])
    return jsonify({"success": True, **data})


@analytics_bp.get("/reports")
@login_required
def get_reports():
    month = (request.args.get("month") or "").strip() or None
    start_date = (request.args.get("start_date") or "").strip() or None
    end_date = (request.args.get("end_date") or "").strip() or None
    fmt = (request.args.get("format") or "json").strip().lower()

    report_data = build_report_data(
        g.current_user["id"],
        month=month,
        start_date=start_date,
        end_date=end_date,
    )

    if fmt == "csv":
        csv_content = generate_report_csv(report_data)
        filename = f"finsight-report-{report_data['slug']}.csv"
        return Response(
            csv_content,
            mimetype="text/csv; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )

    return jsonify({"success": True, **report_data})
