"""
Shared role/ownership scoping helpers.

Put this at: utils/permissions.py  (or wherever your other shared
helpers like activity_logger.py live)

How the model works:
  - admin / hr / superadmin  -> see everything, no filtering
  - manager                  -> see records owned by anyone who shares
                                 a team with them (via Team.members)
  - everyone else (employee) -> see only records they own

"Owner" for a record = whatever column links it back to models.user.User.id
(e.g. Lead.user_id, Deal.owner_id, etc). You pass that column name in.
"""

from flask_jwt_extended import get_jwt_identity

ADMIN_ROLES = {"admin", "hr", "superadmin"}


def get_current_user():
    """Returns (user, user_id) for the JWT identity making the request."""
    from models.user import User
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    return user, user_id


def get_role(user):
    return str(getattr(user, "role", "employee")).lower()


def get_team_member_ids(user_id):
    """
    All user ids that share ANY team with this user, across every team
    they're a member of. Used to give a manager visibility into their
    team's records without needing a separate manager_id/team_id column
    on every table.
    """
    from models.team import Team
    user_id = str(user_id)
    teams = Team.query.all()
    member_ids = set()
    for t in teams:
        members = {str(m) for m in (t.members or [])}
        if user_id in members:
            member_ids.update(members)
    return member_ids


def can_access_record(owner_id, user_id, user_role):
    """Row-level check for GET-one / PUT / DELETE on a single record."""
    if user_role in ADMIN_ROLES:
        return True
    if str(owner_id) == str(user_id):
        return True
    if user_role == "manager":
        return str(owner_id) in get_team_member_ids(user_id)
    return False


def can_view_employee_profile(target_user_id, user_id, user_role):
    """
    Stricter than can_access_record: only admin/hr, or the employee
    themself, can view profile-level personal data (attendance, leave
    history, documents, task lists keyed by employee id). Managers are
    NOT included here, unlike the team-based leads/cases/accounts scope -
    this is specifically for the Employees section's private tabs.
    """
    if user_role in ADMIN_ROLES:
        return True
    return str(target_user_id) == str(user_id)


def apply_owner_scope(query, model, owner_field, user, user_id):
    """
    Filters a SQLAlchemy query for a list endpoint (GET /whatever).
    `owner_field` is the string name of the column on `model` that
    stores the owning user's id, e.g. "user_id" or "owner_id".

    Usage in a route:
        query = Lead.query.order_by(Lead.created_at.desc())
        query = apply_owner_scope(query, Lead, "user_id", user, user_id)
    """
    role = get_role(user)
    column = getattr(model, owner_field)

    if role in ADMIN_ROLES:
        return query  # no filtering

    if role == "manager":
        allowed_ids = get_team_member_ids(user_id) | {str(user_id)}
        return query.filter(column.in_(allowed_ids))

    return query.filter(column == str(user_id))


def apply_owner_scope_any(query, model, owner_fields, user, user_id):
    """
    Same as apply_owner_scope, but for models where MORE THAN ONE column
    can make a record "yours" - e.g. Task has both `user_id` (creator)
    and `assigned_user_id` (assignee). A record counts as accessible if
    ANY of the given columns matches.

    Usage:
        query = Task.query.order_by(Task.created_at.desc())
        query = apply_owner_scope_any(query, Task, ["user_id", "assigned_user_id"], user, user_id)
    """
    from sqlalchemy import or_

    role = get_role(user)
    columns = [getattr(model, f) for f in owner_fields]

    if role in ADMIN_ROLES:
        return query  # no filtering

    if role == "manager":
        allowed_ids = get_team_member_ids(user_id) | {str(user_id)}
        return query.filter(or_(*[col.in_(allowed_ids) for col in columns]))

    return query.filter(or_(*[col == str(user_id) for col in columns]))


def can_access_record_any(owner_ids, user_id, user_role):
    """
    Same as can_access_record, but takes a list of ids that could each
    make a record "yours" (e.g. [task.user_id, task.assigned_user_id]).
    Falsy entries in owner_ids are ignored.
    """
    if user_role in ADMIN_ROLES:
        return True

    owner_ids = [str(o) for o in owner_ids if o]
    if str(user_id) in owner_ids:
        return True

    if user_role == "manager":
        team_ids = get_team_member_ids(user_id)
        return any(o in team_ids for o in owner_ids)

    return False