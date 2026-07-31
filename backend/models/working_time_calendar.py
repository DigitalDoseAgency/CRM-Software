from extensions import db
import uuid
from datetime import datetime

DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]


class WorkingTimeCalendar(db.Model):
    __tablename__ = "working_time_calendars"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(150), nullable=False)
    time_zone = db.Column(db.String(100), default="UTC")
    is_default = db.Column(db.Boolean, default=False)
    description = db.Column(db.Text)

    # Per-day toggle, e.g. mon_enabled = True
    mon_enabled = db.Column(db.Boolean, default=True)
    tue_enabled = db.Column(db.Boolean, default=True)
    wed_enabled = db.Column(db.Boolean, default=True)
    thu_enabled = db.Column(db.Boolean, default=True)
    fri_enabled = db.Column(db.Boolean, default=True)
    sat_enabled = db.Column(db.Boolean, default=False)
    sun_enabled = db.Column(db.Boolean, default=False)

    # Per-day schedule, stored as a list of {"start": "09:00", "end": "18:00"}
    # so split shifts (like Monday 09-14, 14-20 in the reference) work out of the box.
    mon_schedule = db.Column(db.JSON, default=list)
    tue_schedule = db.Column(db.JSON, default=list)
    wed_schedule = db.Column(db.JSON, default=list)
    thu_schedule = db.Column(db.JSON, default=list)
    fri_schedule = db.Column(db.JSON, default=list)
    sat_schedule = db.Column(db.JSON, default=list)
    sun_schedule = db.Column(db.JSON, default=list)

    # Same pattern as Team.members / Team.positions — plain JSON columns,
    # no separate join table, to match how you've already done many-to-many elsewhere.
    teams = db.Column(db.JSON, default=list)   # list of team id strings
    users = db.Column(db.JSON, default=list)   # list of user id strings

    created_by = db.Column(db.String(100))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, onupdate=datetime.utcnow)

    def to_dict(self, include_exceptions=True):
        data = {
            "id": self.id,
            "name": self.name,
            "time_zone": self.time_zone,
            "is_default": self.is_default,
            "description": self.description,
            "teams": self.teams or [],
            "users": self.users or [],
            "created_by": self.created_by,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        for day in DAYS:
            data[f"{day}_enabled"] = getattr(self, f"{day}_enabled")
            data[f"{day}_schedule"] = getattr(self, f"{day}_schedule") or []

        if include_exceptions:
            data["exceptions"] = [e.to_dict() for e in self.exceptions]

        return data


class WorkingTimeException(db.Model):
    __tablename__ = "working_time_exceptions"

    id = db.Column(db.Integer, primary_key=True)
    calendar_id = db.Column(db.String(36), db.ForeignKey("working_time_calendars.id"), nullable=False)

    type = db.Column(db.String(20), nullable=False)  # "Working" | "Non-working"
    date_start = db.Column(db.Date, nullable=False)
    date_end = db.Column(db.Date, nullable=False)
    name = db.Column(db.String(200))

    calendar = db.relationship(
        "WorkingTimeCalendar",
        backref=db.backref("exceptions", cascade="all, delete-orphan", order_by="WorkingTimeException.date_start"),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "calendar_id": self.calendar_id,
            "type": self.type,
            "date_start": str(self.date_start) if self.date_start else None,
            "date_end": str(self.date_end) if self.date_end else None,
            "name": self.name,
        }