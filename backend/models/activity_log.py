from extensions import db
from datetime import datetime


class ActivityLog(db.Model):
    """
    One row = one activity event ("Jack Adams updated task X", "priority
    changed Urgent -> Low", "Jack Adams created invoice I-00018 related
    to account Intelacard").

    Any route (projects, project_tasks, leads, opportunities, tasks, ...)
    can write here via utils/activity_logger.py::log_activity(). Stream
    and Global Stream both just read this one table with different
    filters — Stream = scoped to the current user's teams/records,
    Global Stream = everything, unfiltered.
    """
    __tablename__ = "activity_logs"

    id            = db.Column(db.Integer, primary_key=True)

    actor_id      = db.Column(db.String(36), nullable=False)
    actor_name    = db.Column(db.String(150))

    action        = db.Column(db.String(20), nullable=False)   # created | updated | deleted

    entity_type   = db.Column(db.String(50), nullable=False)   # "Project", "ProjectTask", "Lead", ...
    entity_id     = db.Column(db.String(50))
    entity_name   = db.Column(db.String(200))

    # optional secondary/related record, e.g. "created invoice I-00018
    # related to account Intelacard" -> related_type="Account", related_name="Intelacard"
    related_type  = db.Column(db.String(50))
    related_name  = db.Column(db.String(200))

    # populated only for action == "updated" (one row per changed field)
    field         = db.Column(db.String(100))
    old_value     = db.Column(db.String(300))
    new_value     = db.Column(db.String(300))

    # scoping: which team(s) this event should show up in for "my" Stream.
    # Comma-separated team names, kept simple to match how teams are
    # already stored elsewhere in this app (e.g. Lead.team, Task.teams).
    team          = db.Column(db.String(200))

    created_at    = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id":           self.id,
            "actor_id":     self.actor_id,
            "actor_name":   self.actor_name or "Someone",
            "action":       self.action,
            "entity_type":  self.entity_type,
            "entity_id":    self.entity_id,
            "entity_name":  self.entity_name,
            "related_type": self.related_type,
            "related_name": self.related_name,
            "field":        self.field,
            "old_value":    self.old_value,
            "new_value":    self.new_value,
            "team":         self.team,
            "created_at":   self.created_at.isoformat() if self.created_at else None,
        }