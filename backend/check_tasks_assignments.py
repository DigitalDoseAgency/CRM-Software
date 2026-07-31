"""
Run from project root:
    python check_task_assignments.py

Prints every task's id/title, who created it, who it's "assigned" to
(both the free-text assigned_user and the assigned_user_id column),
and whether assigned_user_id actually matches a real user in the
users table.
"""

from app import create_app
from models.tasks import Task
from models.user import User


def main():
    app = create_app()
    with app.app_context():
        all_user_ids = {u.id for u in User.query.all()}
        users_by_id = {u.id: u.fullname for u in User.query.all()}

        tasks = Task.query.order_by(Task.created_at.desc()).all()

        print(f"{'Task':<25}{'Created by':<20}{'assigned_user (text)':<25}{'assigned_user_id':<40}{'Valid?':<10}")
        print("-" * 120)

        for t in tasks:
            creator_name = users_by_id.get(t.user_id, f"(unknown id: {t.user_id})")
            aid = t.assigned_user_id or ""
            valid = "YES" if aid in all_user_ids else ("EMPTY" if not aid else "NO - not a real user id")
            print(f"{(t.title or '')[:24]:<25}{creator_name[:19]:<20}{(t.assigned_user or '')[:24]:<25}{aid[:39]:<40}{valid:<10}")


if __name__ == "__main__":
    main()