from flask import Blueprint, jsonify, request
from extensions import db
from sqlalchemy import text

payroll_bp = Blueprint('payroll', __name__)

@payroll_bp.route('/payroll', methods=['GET'])
def get_payroll():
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
    
    filters = []
    if dept_filter and dept_filter != "Department" and dept_filter != "":
        filters.append(f"p.team_id = '{dept_filter}'")
    if emp_filter and emp_filter != "Select Employee" and emp_filter != "":
        filters.append(f"p.employee_id = '{emp_filter}'")
        
    if filters:
        query_str += " WHERE " + " AND ".join(filters)
        
    query_str += " ORDER BY p.pay_period_start DESC"
    
    result = db.session.execute(text(query_str)).fetchall()
    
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
def get_payroll_by_id(id):
    query_str = """
        SELECT p.*, u.fullname 
        FROM public.payroll p 
        JOIN public.users u ON p.employee_id = u.id
        WHERE p.id = :id
    """
    result = db.session.execute(text(query_str), {"id": id}).fetchone()
    
    if not result:
        return jsonify({"error": "Record not found"}), 404
        
    payroll_data = {
        "id": result.id,
        "name": result.fullname,
        "net_salary": float(result.net_salary),
        "ctc": float(result.ctc),
        "duration": f"{result.pay_period_start} to {result.pay_period_end}",
        "paid_on": str(result.paid_on),
        "status": result.status
    }
    
    return jsonify(payroll_data), 200

@payroll_bp.route('/payroll/<int:id>', methods=['PUT'])
def update_payroll(id):
    data = request.json
    # Update logic: adjust column names to match your DB schema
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
def delete_payroll(id):
    query = text("DELETE FROM public.payroll WHERE id = :id")
    db.session.execute(query, {"id": id})
    db.session.commit()
    return jsonify({"message": "Deleted successfully"}), 200

@payroll_bp.route('/departments', methods=['GET'])
def get_departments():
    query = text("SELECT id, name FROM public.teams") 
    result = db.session.execute(query).fetchall()
    departments = [{"id": row.id, "name": row.name} for row in result]
    return jsonify(departments), 200

@payroll_bp.route('/employees', methods=['GET'])
def get_employees():
    query = text("SELECT id, fullname FROM public.users")
    result = db.session.execute(query).fetchall()
    employees = [{"id": str(row.id), "name": row.fullname} for row in result]
    return jsonify(employees), 200