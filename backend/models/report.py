from extensions import db
import uuid
import json
from datetime import datetime


class Report(db.Model):
    __tablename__ = "reports"
    __table_args__ = {"extend_existing": True}

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), nullable=False)  # creator

    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)

    entity_type = db.Column(db.String(50), nullable=False)   # Call | Contact | Lead | Opportunity | Task
    report_type = db.Column(db.String(20), nullable=False, default="Grid")  # Grid | List

    group_by = db.Column(db.String(50))    # field used to group rows for Grid reports
    date_field = db.Column(db.String(50))  # field used for the time axis / range filtering
    date_range = db.Column(db.String(50), default="current_year")  # current_year | current_month | last_30_days | last_90_days | all_time
    interval = db.Column(db.String(20), default="month")  # bucket interval (month supported)

    # Which graphic the ReportView renders under the details table.
    # column | line | area | stacked_area | pie | donut | funnel | waterfall
    chart_type = db.Column(db.String(20), default="column")

    filters = db.Column(db.Text)   # JSON string: simple {"field": "value"} equality filters
    columns = db.Column(db.Text)   # JSON string list — reserved for future custom List columns

    assigned_user = db.Column(db.String(100))
    team = db.Column(db.String(100))
    starred = db.Column(db.Boolean, default=False)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "name": self.name,
            "description": self.description,
            "entity_type": self.entity_type,
            "report_type": self.report_type,
            "group_by": self.group_by,
            "date_field": self.date_field,
            "date_range": self.date_range,
            "interval": self.interval,
            "chart_type": self.chart_type or "column",
            "filters": json.loads(self.filters) if self.filters else {},
            "columns": json.loads(self.columns) if self.columns else [],
            "assigned_user": self.assigned_user,
            "team": self.team,
            "starred": bool(self.starred),
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }








