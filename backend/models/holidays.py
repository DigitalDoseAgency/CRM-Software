from datetime import datetime
# Import your db instance from wherever it is initialized (e.g., from app import db)
from extensions import db 

class Holiday(db.Model):
    __tablename__ = 'holidays'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    date = db.Column(db.Date, nullable=False)

    def __init__(self, name, date):
        self.name = name
        self.date = date

    def to_dict(self):
        """Helper method to easily convert the object to JSON for your frontend"""
        return {
            "id": self.id,
            "title": self.name,
            # Formats the date as YYYY-MM-DD so React Big Calendar can parse it perfectly
            "date": self.date.strftime('%Y-%m-%d') if self.date else None 
        }

    def __repr__(self):
        return f"<Holiday {self.name} - {self.date}>"