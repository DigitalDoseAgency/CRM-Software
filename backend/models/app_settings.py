from extensions import db
from datetime import datetime
import json


class AppSetting(db.Model):
    """
    Simple key-value store for app-wide settings (company name, default
    timezone, date format, nav layout, etc). Deliberately minimal — no
    need for a dedicated column per setting.

    value is TEXT (not VARCHAR) because nav_tab_list / quick_create_list
    store JSON blobs that can exceed 500 chars. Run
    migration_widen_app_settings.sql before deploying this.
    """
    __tablename__ = "app_settings"

    key = db.Column(db.String(100), primary_key=True)
    value = db.Column(db.Text)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "key": self.key,
            "value": self.value,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


# Default flat nav tab list. "group" entries render as section labels
# in the sidebar; "link" entries reference an id in NAV_REGISTRY
# (frontend/src/config/navConfig.js) for icon/color/path — this list
# only controls order + which ids are present (i.e. visibility).
_DEFAULT_NAV_TAB_LIST = [
    {"id": "home", "type": "link"},
    {"id": "grp-crm", "type": "group", "label": "CRM"},
    {"id": "accounts", "type": "link"},
    {"id": "contacts", "type": "link"},
    {"id": "leads", "type": "link"},
    {"id": "opportunities", "type": "link"},
    {"id": "grp-activities", "type": "group", "label": "Activities"},
    {"id": "emails", "type": "link"},
    {"id": "calendar", "type": "link"},
    {"id": "meetings", "type": "link"},
    {"id": "calls", "type": "link"},
    {"id": "tasks", "type": "link"},
    {"id": "grp-support", "type": "group", "label": "Support"},
    {"id": "cases", "type": "link"},
    {"id": "hr", "type": "link"},
    {"id": "knowledge-base", "type": "link"},
    {"id": "administration", "type": "link"},
]

_DEFAULT_QUICK_CREATE_LIST = [
    "account", "contact", "lead", "opportunity",
    "meeting", "call", "task", "case", "email",
]

# Sensible defaults used only when a key has never been saved yet.
DEFAULT_SETTINGS = {
    "company_name": "DigitalDose",
    "tagline": "CRM Platform",
    "support_email": "",
    "website": "",
    "default_timezone": "UTC",
    "date_format": "MM/DD/YYYY",
    "time_format": "HH:mm",
    "first_day_of_week": "Sunday",

    # User Interface > General
    "application_name": "DigitalDose",
    "logo_url": "",
    "records_per_page": "20",
    "records_per_page_select": "10",
    "records_per_page_small": "5",
    "records_per_page_kanban": "5",
    "display_total_count": "true",

    # User Interface > Navbar
    "nav_tab_list": json.dumps(_DEFAULT_NAV_TAB_LIST),
    "quick_create_list": json.dumps(_DEFAULT_QUICK_CREATE_LIST),

}