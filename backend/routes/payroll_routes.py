from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from extensions import db
from sqlalchemy import text
from utils.permissions import get_current_user, get_role, ADMIN_ROLES

payroll_bp = Blueprint('payroll', __name__)


@payroll_bp.route('/payroll', methods=['GET'])
@jwt_required()
def get_payroll():
    user, user_id = get_current_user()
    role = get_role(user)

    dept_filter = request.args.get('department')
    emp_filter = request.args.get('employee_id')
    expense_claims = request.args.get('expenseClaims') == 'true'
    timelogs = request.args.get('timelogs') == 'true'
    attendance = request.args.get('attendance') == 'true'

    query_str = """
        SELECT p.*, u.fullname 
        FROM public.payroll p 
        JOIN public.users u ON p.employee_id = u.id
    """

    # Previously these filters were built with raw f-string interpolation
    # directly into the SQL text (e.g. f"p.team_id = '{dept_filter}'"),
    # which is a SQL injection vulnerability - anyone could pass something
    # like `' OR '1'='1` as a query param and manipulate the query.
    # Now using bound parameters throughout.
    params = {}
    filters = []

    if role in ADMIN_ROLES:
        # Admin/HR can filter by department or a specific employee.
        if dept_filter and dept_filter not in ("Department", ""):
            filters.append("p.team_id = :dept_filter")
            params["dept_filter"] = dept_filter
        if emp_filter and emp_filter not in ("Select Employee", ""):
            filters.append("p.employee_id = :emp_filter")
            params["emp_filter"] = emp_filter
    else:
        # Everyone else only ever sees their own payroll records, no
        # matter what department/employee_id filters were passed in.
        filters.append("p.employee_id = :self_id")
        params["self_id"] = str(user_id)

    if filters:
        query_str += " WHERE " + " AND ".join(filters)

    query_str += " ORDER BY p.pay_period_start DESC"

    result = db.session.execute(text(query_str), params).fetchall()

    payroll_data = [
        {
            "id": row.id,
            "name": row.fullname,
            "net_salary": float(row.net_salary),
            "ctc": float(row.ctc),
            "duration": f"{row.pay_period_start} to {row.pay_period_end}",
            "paid_on": str(row.paid_on),
            "status": row.status,
            "meta": {"expense": expense_claims, "timelogs": timelogs, "attendance": attendance}
        } for row in result
    ]
    return jsonify(payroll_data), 200


@payroll_bp.route('/payroll/<int:id>', methods=['GET'])
@jwt_required()
def get_payroll_by_id(id):
    user, user_id = get_current_user()
    role = get_role(user)

    query_str = """
        SELECT p.*, u.fullname 
        FROM public.payroll p 
        JOIN public.users u ON p.employee_id = u.id
        WHERE p.id = :id
    """
    result = db.session.execute(text(query_str), {"id": id}).fetchone()

    if not result:
        return jsonify({"error": "Record not found"}), 404

    # Only admin/hr or the record's own employee can view it.
    if role not in ADMIN_ROLES and str(result.employee_id) != str(user_id):
        return jsonify({"error": "Unauthorized"}), 403

    payroll_data = {
        "id": result.id,
        "employee_id": result.employee_id,
        "name": result.fullname,
        "net_salary": float(result.net_salary),
        "ctc": float(result.ctc),
        "duration": f"{result.pay_period_start} to {result.pay_period_end}",
        "paid_on": str(result.paid_on),
        "status": result.status
    }

    return jsonify(payroll_data), 200


@payroll_bp.route('/payroll/<int:id>', methods=['PUT'])
@jwt_required()
def update_payroll(id):
    # Editing salary/CTC/status is admin/HR only.
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can edit payroll records"}), 403

    data = request.json
    query = text("""
        UPDATE public.payroll 
        SET net_salary = :net_salary, ctc = :ctc, status = :status 
        WHERE id = :id
    """)
    db.session.execute(query, {
        "net_salary": data['net_salary'],
        "ctc": data['ctc'],
        "status": data['status'],
        "id": id
    })
    db.session.commit()
    return jsonify({"message": "Updated successfully"}), 200


@payroll_bp.route('/payroll/<int:id>', methods=['DELETE'])
@jwt_required()
def delete_payroll(id):
    # Deleting payroll records is admin/HR only.
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can delete payroll records"}), 403

    query = text("DELETE FROM public.payroll WHERE id = :id")
    db.session.execute(query, {"id": id})
    db.session.commit()
    return jsonify({"message": "Deleted successfully"}), 200


@payroll_bp.route('/departments', methods=['GET'])
@jwt_required()
def get_departments():
    query = text("SELECT id, name FROM public.teams")
    result = db.session.execute(query).fetchall()
    departments = [{"id": row.id, "name": row.name} for row in result]
    return jsonify(departments), 200


@payroll_bp.route('/employees', methods=['GET'])
@jwt_required()
def get_employees():
    query = text("SELECT id, fullname FROM public.users")
    result = db.session.execute(query).fetchall()
    employees = [{"id": str(row.id), "name": row.fullname} for row in result]
    return jsonify(employees), 200