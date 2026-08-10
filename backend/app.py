import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, request, Response
from flask_cors import CORS
from config import Config
from extensions import db, bcrypt, jwt, migrate
from routes.auth import auth_bp
from routes.dashboard import dashboard_bp
from routes.accounts import accounts_bp
from models import *
from routes.tasks import tasks_bp
from routes.contacts import contacts_bp
from routes.leads import leads_bp
from routes.opportunities import opportunities_bp
from routes.users import users_bp
from routes.teams import teams_bp
from routes.calls import calls_bp
from routes.calendar import calendar_bp
from routes.meetings import meetings_bp
from routes.knowledge_base import kb_bp
from routes.campaigns import campaigns_bp
from routes.cases import cases_bp
from routes.leaves import leaves_bp
from routes.attendance import attendance_bp
from routes.documents import documents_bp
from routes.holidays import holiday_bp
from routes.emails import emails_bp
from routes.search import search_bp
from routes.designations import designations_bp
from routes.shifts import shifts_bp
from routes.appreciations import appreciations_bp 
from routes.performance_routes import performance_bp
from routes.payroll_routes import payroll_bp
from routes.recruitment_routes import recruitment_bp
from routes.analytics import analytics_bp
from routes.sales_targets import sales_targets_bp
from routes.projects import projects_bp
from routes.project_tasks import project_tasks_bp
from routes.reports import reports_bp
from routes.activity import activity_bp
from routes.working_time_calendars import working_time_calendars_bp
from routes.sales_purchases import sales_purchases_bp
from routes.admin import admin_bp

ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
]

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, supports_credentials=True, origins=ALLOWED_ORIGINS)

    @app.after_request
    def add_cors_headers(response):
        origin = request.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
        return response

    @app.before_request
    def handle_preflight():
        if request.method == "OPTIONS":
            origin = request.headers.get("Origin")
            res = Response()
            if origin in ALLOWED_ORIGINS:
                res.headers["Access-Control-Allow-Origin"] = origin
            res.headers["Access-Control-Allow-Credentials"] = "true"
            res.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
            res.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            return res, 200

    db.init_app(app)
    bcrypt.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)

    with app.app_context():
        db.create_all()

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(dashboard_bp, url_prefix="/api")
    app.register_blueprint(tasks_bp, url_prefix="/api")
    app.register_blueprint(accounts_bp, url_prefix="/api")
    app.register_blueprint(contacts_bp, url_prefix="/api")
    app.register_blueprint(leads_bp, url_prefix="/api")
    app.register_blueprint(opportunities_bp, url_prefix="/api")
    app.register_blueprint(users_bp, url_prefix="/api")
    app.register_blueprint(teams_bp, url_prefix="/api")
    app.register_blueprint(calls_bp, url_prefix="/api")
    app.register_blueprint(calendar_bp, url_prefix="/api")
    app.register_blueprint(meetings_bp, url_prefix="/api")
    app.register_blueprint(kb_bp, url_prefix="/api/kb")
    app.register_blueprint(campaigns_bp, url_prefix="/api/campaigns")
    app.register_blueprint(cases_bp, url_prefix="/api")
    app.register_blueprint(leaves_bp, url_prefix="/api")
    app.register_blueprint(attendance_bp, url_prefix="/api")
    app.register_blueprint(documents_bp, url_prefix="/api")
    app.register_blueprint(holiday_bp, url_prefix="/api")
    app.register_blueprint(emails_bp, url_prefix="/api/emails")
    app.register_blueprint(search_bp, url_prefix="/api")
    app.register_blueprint(designations_bp, url_prefix="/api")
    app.register_blueprint(shifts_bp, url_prefix='/api')
    app.register_blueprint(appreciations_bp, url_prefix='/api/appreciations')
    app.register_blueprint(performance_bp, url_prefix="/api")
    app.register_blueprint(payroll_bp, url_prefix='/api')
    app.register_blueprint(recruitment_bp, url_prefix='/api')
    app.register_blueprint(analytics_bp, url_prefix='/api')
    app.register_blueprint(sales_targets_bp, url_prefix='/api')
    app.register_blueprint(projects_bp, url_prefix='/api')
    app.register_blueprint(project_tasks_bp, url_prefix='/api')
    app.register_blueprint(reports_bp, url_prefix='/api/reports')
    app.register_blueprint(activity_bp, url_prefix='/api')
    app.register_blueprint(working_time_calendars_bp, url_prefix='/api')
    app.register_blueprint(sales_purchases_bp, url_prefix='/api/sales')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')

    @app.route("/")
    def home():
        return {"message": "Backend API is running successfully"}

    return app

app = create_app()

if __name__ == "__main__":
    app.run(debug=True)