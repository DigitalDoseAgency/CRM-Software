from extensions import db


def log_activity(
    actor_id,
    actor_name,
    action,
    entity_type,
    entity_id,
    entity_name,
    related_type=None,
    related_name=None,
    field=None,
    old_value=None,
    new_value=None,
    team=None,
):
    from models.activity_log import ActivityLog
    """
    Fire-and-forget activity log write. Never raises — a logging failure
    should never break the actual create/update/delete it's attached to.

    Example (in a route, after creating a Project):
        log_activity(
            actor_id=user_id,
            actor_name=current_user.fullname,
            action="created",
            entity_type="Project",
            entity_id=project.id,
            entity_name=project.name,
            related_type="Account",
            related_name=project.account,
            team=None,   # Project has no team field yet, see note in Stream docs
        )
    """
    try:
        entry = ActivityLog(
            actor_id=str(actor_id) if actor_id is not None else None,
            actor_name=actor_name,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id) if entity_id is not None else None,
            entity_name=entity_name,
            related_type=related_type,
            related_name=related_name,
            field=field,
            old_value=str(old_value) if old_value not in (None, "") else None,
            new_value=str(new_value) if new_value not in (None, "") else None,
            team=team,
        )
        db.session.add(entry)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"[activity_logger] failed to log activity: {e}")


def log_field_changes(
    actor_id,
    actor_name,
    entity_type,
    entity_id,
    entity_name,
    changes,
    team=None,
):
    """
    changes: list of (field_name, old_value, new_value) tuples that have
    already been diffed by the caller. Writes one ActivityLog row per
    changed field, skipping no-op changes automatically.

    Example:
        changes = []
        if data.get("status") and data["status"] != project.status:
            changes.append(("status", project.status, data["status"]))
        ...
        log_field_changes(user_id, actor_name, "Project", project.id, project.name, changes)
    """
    for field, old_value, new_value in changes:
        if str(old_value) == str(new_value):
            continue
        log_activity(
            actor_id, actor_name, "updated", entity_type, entity_id, entity_name,
            field=field, old_value=old_value, new_value=new_value, team=team,
        )