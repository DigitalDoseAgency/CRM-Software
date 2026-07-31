from extensions import db
from datetime import datetime


class ProjectTask(db.Model):
    __tablename__ = "project_tasks"

    id               = db.Column(db.Integer, primary_key=True)
    user_id          = db.Column(db.String, nullable=False)
    project_id       = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=False)
    name             = db.Column(db.String(200), nullable=False)
    stage            = db.Column(db.String(50), default="To Do")
    group_name       = db.Column(db.String(100))
    priority         = db.Column(db.String(50), default="Normal")
    team_id          = db.Column(db.String(36), db.ForeignKey("teams.id"))
    date_start       = db.Column(db.Date)
    date_end         = db.Column(db.Date)
    dependent_on_id  = db.Column(db.Integer, db.ForeignKey("project_tasks.id"))
    hours            = db.Column(db.Float)
    assignee         = db.Column(db.String(150))
    owner            = db.Column(db.String(150))
    collaborators    = db.Column(db.Text)  # comma-separated names, e.g. "Vikram, Neha"
    description      = db.Column(db.Text)
    created_by       = db.Column(db.String(100))
    created_at       = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at       = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    project = db.relationship("Project", foreign_keys=[project_id])
    dependent_on = db.relationship(
        "ProjectTask", remote_side=[id], foreign_keys=[dependent_on_id]
    )
    team = db.relationship("Team", foreign_keys=[team_id])

    def to_dict(self):
        return {
            "id":                self.id,
            "project_id":        self.project_id,
            "project_name":      self.project.name if self.project else None,
            "name":              self.name,
            "stage":             self.stage,
            "group_name":        self.group_name,
            "priority":          self.priority,
            "team_id":           self.team_id,
            "team_name":         self.team.name if self.team else None,
            "date_start":        str(self.date_start) if self.date_start else None,
            "date_end":          str(self.date_end) if self.date_end else None,
            "dependent_on_id":   self.dependent_on_id,
            "dependent_on_name": self.dependent_on.name if self.dependent_on else None,
            "hours":             self.hours,
            "assignee":          self.assignee,
            "owner":             self.owner,
            "collaborators":     [c.strip() for c in self.collaborators.split(",")] if self.collaborators else [],
            "description":       self.description,
            "created_by":        self.created_by,
            "created_at":        self.created_at.isoformat() if self.created_at else None,
            "updated_at":        self.updated_at.isoformat() if self.updated_at else None,
        }