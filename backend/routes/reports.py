from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.report import Report
from models.user import User
from models.call import Call
from models.contact import Contact
from models.lead import Lead
from models.opportunity import Opportunity
from models.tasks import Task
from datetime import datetime, timedelta
from utils.permissions import get_current_user, get_role
import json

reports_bp = Blueprint("reports", __name__)

ADMIN_ROLES = {"admin", "hr", "superadmin"}


# ─────────────────────────────────────────────────────────────
# Entity configuration — the single source of truth for how each
# entity maps into a report (which field owns access, which field
# groups rows, which fields can be used as the time axis).
# Keep this in sync with the field names in each model.
# ─────────────────────────────────────────────────────────────
ENTITY_CONFIG = {
    "Call": {
        "model": Call,
        "name_field": "name",
        "assignee_field": "assigned_user",
        "team_field": "teams",
        "status_field": "status",
        "date_fields": ["created_at", "date_start"],
        "group_by_options": ["status", "direction", "assigned_user", "teams", "parent_type"],
    },
    "Contact": {
        "model": Contact,
        "name_field": "full_name",
        "assignee_field": "assigned_to",
        "team_field": "team",
        "status_field": None,
        "date_fields": ["created_at"],
        "group_by_options": ["assigned_to", "team", "address_city", "address_state", "address_country"],
    },
    "Lead": {
        "model": Lead,
        "name_field": "first_name",
        "assignee_field": "assigned_user",
        "team_field": "team",
        "status_field": "status",
        "date_fields": ["created_at"],
        "group_by_options": ["status", "source", "industry", "assigned_user", "team", "campaign"],
    },
    "Opportunity": {
        "model": Opportunity,
        "name_field": "name",
        "assignee_field": "assigned_user",
        "team_field": "team",
        "status_field": "stage",
        "date_fields": ["created_at", "close_date"],
        "group_by_options": ["stage", "lead_source", "assigned_user", "team"],
    },
    "Task": {
        "model": Task,
        "name_field": "title",
        "assignee_field": "assigned_user",
        "team_field": "teams",
        "status_field": "status",
        "date_fields": ["created_at", "due_date"],
        "group_by_options": ["status", "priority", "assigned_user", "teams", "parent_type"],
    },
}

CHART_TYPES = ["column", "line", "area", "stacked_area", "pie", "donut", "funnel", "waterfall"]


# ─────────────────────────────────────────────────────────────
# Access control — mirrors the per-entity _can_access_X() helpers
# already used in calls.py / leads.py / opportunities.py / contacts.py.
# Applied uniformly here (including Task, which currently has no
# filtering in tasks.py) so a report can never surface rows a user
# couldn't otherwise see through the entity's own page.
# ─────────────────────────────────────────────────────────────
def _can_access_row(row, user_id, user_role, current_user, assignee_field):
    if str(user_role).lower() in ["admin", "hr", "superadmin"]:
        return True
    if str(getattr(row, "user_id", None)) == str(user_id):
        return True
    if assignee_field and current_user:
        assigned = getattr(row, assignee_field, None)
        if assigned:
            assigned_norm = str(assigned).strip().lower()
            candidates = {
                str(getattr(current_user, "username", "")).strip().lower(),
                str(getattr(current_user, "fullname", "")).strip().lower(),
            }
            if assigned_norm in candidates:
                return True
    return False


def _resolve_date_range(date_range):
    now = datetime.utcnow()
    if date_range == "last_30_days":
        return now - timedelta(days=30), now
    if date_range == "last_90_days":
        return now - timedelta(days=90), now
    if date_range == "current_month":
        return datetime(now.year, now.month, 1), now
    if date_range == "current_year":
        return datetime(now.year, 1, 1), now
    return None, None  # all_time


def _parse_row_date(row, field):
    val = getattr(row, field, None)
    if not val:
        return None
    if isinstance(val, datetime):
        return val
    raw = str(val)[:19]
    for fmt in ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
        try:
            return datetime.strptime(raw, fmt)
        except Exception:
            continue
    try:
        return datetime.fromisoformat(str(val))
    except Exception:
        return None


def _execute_report(report):
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    user_role = str(getattr(current_user, "role", "employee")).lower()

    config = ENTITY_CONFIG.get(report.entity_type)
    if not config:
        return jsonify({"error": "Unknown entity type"}), 400

    model = config["model"]
    all_rows = model.query.all()

    accessible = [
        r for r in all_rows
        if _can_access_row(r, user_id, user_role, current_user, config["assignee_field"])
    ]

    # equality filters
    filters = json.loads(report.filters) if report.filters else {}
    for field, value in filters.items():
        if value in (None, ""):
            continue
        accessible = [r for r in accessible if str(getattr(r, field, "")).lower() == str(value).lower()]

    # date range filtering
    date_field = report.date_field or (config["date_fields"][0] if config["date_fields"] else None)
    start, end = _resolve_date_range(report.date_range)
    if date_field and start:
        windowed = []
        for r in accessible:
            dt = _parse_row_date(r, date_field)
            if dt and start <= dt <= end:
                windowed.append(r)
        accessible = windowed

    # ── Grouping field used to drive BOTH the Grid table and every chart.
    #    Falls back to the entity's status field, then its first
    #    group_by option, so List reports (which have no explicit
    #    group_by) still produce a proper chart instead of nothing. ──
    group_field = report.group_by or config.get("status_field") or (
        config["group_by_options"][0] if config["group_by_options"] else None
    )

    buckets = {}          # group_val -> { bucket_label: count }
    label_sort_map = {}   # bucket_label -> sortable key
    group_order = []

    for r in accessible:
        group_val = (getattr(r, group_field, None) if group_field else None) or "--"
        if group_val not in group_order:
            group_order.append(group_val)

        dt = _parse_row_date(r, date_field) if date_field else None
        if dt:
            label = dt.strftime("%b %Y")
            sort_key = dt.strftime("%Y-%m")
        else:
            label = "Unknown"
            sort_key = "0000-00"
        label_sort_map[label] = sort_key

        buckets.setdefault(group_val, {})
        buckets[group_val][label] = buckets[group_val].get(label, 0) + 1

    all_labels = sorted(label_sort_map.keys(), key=lambda l: label_sort_map[l])

    # time-series shape — feeds line / area / stacked-area / column charts
    chart_series = [
        {"name": str(g), "data": [buckets.get(g, {}).get(label, 0) for label in all_labels]}
        for g in group_order
    ]
    trend_chart = {"labels": all_labels, "series": chart_series}

    # group-totals shape — feeds pie / donut / funnel / waterfall charts
    group_totals = []
    for g in group_order:
        total = sum(buckets.get(g, {}).get(label, 0) for label in all_labels)
        group_totals.append({"label": str(g), "value": total})
    group_totals.sort(key=lambda x: x["value"], reverse=True)
    totals_chart = {
        "labels": [g["label"] for g in group_totals],
        "values": [g["value"] for g in group_totals],
    }

    if report.report_type == "List":
        rows = [r.to_dict() for r in accessible]
        rows.sort(key=lambda d: d.get("created_at") or "", reverse=True)
        return jsonify({
            "report_type": "List",
            "entity_type": report.entity_type,
            "count": len(rows),
            "rows": rows,
            "chart": trend_chart,
            "chart_totals": totals_chart,
        }), 200

    # ── Grid: group_by x date bucket counts ──
    grid_rows = []
    for g in group_order:
        row = {"group": g}
        total = 0
        for label in all_labels:
            c = buckets.get(g, {}).get(label, 0)
            row[label] = c
            total += c
        row["total"] = total
        grid_rows.append(row)

    totals_row = {"group": "Total"}
    grand_total = 0
    for label in all_labels:
        col_total = sum(buckets.get(g, {}).get(label, 0) for g in group_order)
        totals_row[label] = col_total
        grand_total += col_total
    totals_row["total"] = grand_total

    return jsonify({
        "report_type": "Grid",
        "entity_type": report.entity_type,
        "columns": all_labels,
        "rows": grid_rows,
        "totals": totals_row,
        "chart": trend_chart,
        "chart_totals": totals_chart,
        "count": len(accessible),
    }), 200


# ─────────────────────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────────────────────

@reports_bp.route("/meta", methods=["GET"])
@jwt_required()
def get_meta():
    meta = {
        k: {
            "group_by_options": v["group_by_options"],
            "date_fields": v["date_fields"],
            "status_field": v["status_field"],
        }
        for k, v in ENTITY_CONFIG.items()
    }
    return jsonify(meta), 200


@reports_bp.route("", methods=["GET"])
@jwt_required()
def list_reports():
    try:
        reports = Report.query.order_by(Report.created_at.desc()).all()
        return jsonify([r.to_dict() for r in reports]), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch reports: {str(e)}"}), 500


@reports_bp.route("/<report_id>", methods=["GET"])
@jwt_required()
def get_report(report_id):
    try:
        report = Report.query.get_or_404(report_id)
        return jsonify(report.to_dict()), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch report: {str(e)}"}), 500


@reports_bp.route("", methods=["POST"])
@jwt_required()
def create_report():
    try:
        user, user_id = get_current_user()

        # Only admin/hr can create reports — everyone else is view-only.
        if get_role(user) not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can create reports"}), 403

        data = request.get_json() or {}

        if not data.get("name", "").strip():
            return jsonify({"error": "Name is required"}), 400
        if data.get("entity_type") not in ENTITY_CONFIG:
            return jsonify({"error": "Invalid entity_type"}), 400

        chart_type = data.get("chart_type", "column")
        if chart_type not in CHART_TYPES:
            chart_type = "column"

        report = Report(
            user_id=user_id,
            name=data.get("name", "").strip(),
            description=data.get("description", ""),
            entity_type=data.get("entity_type"),
            report_type=data.get("report_type", "Grid"),
            group_by=data.get("group_by", ""),
            date_field=data.get("date_field", ""),
            date_range=data.get("date_range", "current_year"),
            interval=data.get("interval", "month"),
            chart_type=chart_type,
            filters=json.dumps(data.get("filters") or {}),
            columns=json.dumps(data.get("columns") or []),
            assigned_user=data.get("assigned_user", ""),
            team=data.get("team", ""),
        )
        db.session.add(report)
        db.session.commit()
        return jsonify(report.to_dict()), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@reports_bp.route("/<report_id>", methods=["PUT"])
@jwt_required()
def update_report(report_id):
    try:
        user, user_id = get_current_user()

        # Only admin/hr can edit reports — everyone else is view-only.
        if get_role(user) not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can edit reports"}), 403

        report = Report.query.get_or_404(report_id)
        data = request.get_json() or {}

        if "chart_type" in data and data["chart_type"] not in CHART_TYPES:
            data["chart_type"] = "column"

        for field in [
            "name", "description", "entity_type", "report_type", "group_by",
            "date_field", "date_range", "interval", "chart_type",
            "assigned_user", "team", "starred",
        ]:
            if field in data:
                setattr(report, field, data[field])

        if "filters" in data:
            report.filters = json.dumps(data["filters"] or {})
        if "columns" in data:
            report.columns = json.dumps(data["columns"] or [])

        db.session.commit()
        return jsonify(report.to_dict()), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@reports_bp.route("/<report_id>", methods=["DELETE"])
@jwt_required()
def delete_report(report_id):
    try:
        user, user_id = get_current_user()

        # Only admin/hr can delete reports — everyone else is view-only.
        if get_role(user) not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can delete reports"}), 403

        report = Report.query.get_or_404(report_id)
        db.session.delete(report)
        db.session.commit()
        return jsonify({"message": "Report deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to delete report: {str(e)}"}), 500


@reports_bp.route("/bulk-delete", methods=["POST"])
@jwt_required()
def bulk_delete_reports():
    try:
        user, user_id = get_current_user()

        if get_role(user) not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can delete reports"}), 403

        data = request.get_json() or {}
        ids = [i for i in data.get("ids", []) if i]

        if not ids:
            return jsonify({"error": "No IDs provided"}), 400

        matches = Report.query.filter(Report.id.in_(ids)).all()
        if not matches:
            return jsonify({"error": "No matching reports found"}), 404

        for r in matches:
            db.session.delete(r)
        db.session.commit()

        return jsonify({"message": f"{len(matches)} report(s) deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to delete reports: {str(e)}"}), 500


@reports_bp.route("/<report_id>/run", methods=["POST"])
@jwt_required()
def run_report(report_id):
    report = Report.query.get_or_404(report_id)
    try:
        return _execute_report(report)
    except Exception as e:
        return jsonify({"error": f"Failed to run report: {str(e)}"}), 500


@reports_bp.route("/preview", methods=["POST"])
@jwt_required()
def preview_report():
    """Run a report config without persisting it — used by the drawer to preview before Save."""
    data = request.get_json() or {}
    if data.get("entity_type") not in ENTITY_CONFIG:
        return jsonify({"error": "Invalid entity_type"}), 400

    temp = Report(
        entity_type=data.get("entity_type"),
        report_type=data.get("report_type", "Grid"),
        group_by=data.get("group_by", ""),
        date_field=data.get("date_field", ""),
        date_range=data.get("date_range", "current_year"),
        interval=data.get("interval", "month"),
        chart_type=data.get("chart_type", "column"),
        filters=json.dumps(data.get("filters") or {}),
    )
    try:
        return _execute_report(temp)
    except Exception as e:
        return jsonify({"error": f"Failed to preview report: {str(e)}"}), 500