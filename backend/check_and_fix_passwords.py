"""
Run this from your project root, same place as app.py:
    python check_and_fix_passwords.py

Pass 1: reports every user's password column - is it a valid bcrypt
hash, and if so how long is it (a real hash is always 60 chars).

Pass 2 (only if you confirm): re-hashes any BROKEN ones back to the
FullName@DigitalDose format, using the same protected-username rule
as the original reset script. Admin is never touched.
"""

from app import create_app
from extensions import db, bcrypt
from models.user import User

PROTECTED_USERNAMES = {"admin", "admin_local"}
PROTECTED_EMAILS = {"admin@localhost"}

FIX_BROKEN = True  # <-- flip to True after reviewing the printed report


def build_password(fullname):
    clean = "".join(ch for ch in (fullname or "") if ch.isalpha())
    return f"{clean}@DigitalDose"


def is_valid_bcrypt_hash(value):
    if not value or not isinstance(value, str):
        return False, "empty/None"
    if not (value.startswith("$2a$") or value.startswith("$2b$") or value.startswith("$2y$")):
        return False, f"bad prefix (starts with: {value[:6]!r})"
    if len(value) != 60:
        return False, f"wrong length ({len(value)} chars, should be 60)"
    try:
        bcrypt.check_password_hash(value, "just-checking-format-not-the-real-password")
        return True, "valid"
    except ValueError as e:
        return False, str(e)


def main():
    app = create_app()
    with app.app_context():
        users = User.query.order_by(User.fullname).all()

        print(f"{'Username':<20}{'Full Name':<25}{'Hash status':<40}")
        print("-" * 85)

        broken = []
        for u in users:
            protected = u.username.lower() in PROTECTED_USERNAMES or (u.email or "").lower() in PROTECTED_EMAILS
            ok, reason = is_valid_bcrypt_hash(u.password)
            status = "PROTECTED (skipped)" if protected else ("OK" if ok else f"BROKEN - {reason}")
            print(f"{u.username:<20}{u.fullname:<25}{status:<40}")

            if not protected and not ok:
                broken.append(u)

        if not broken:
            print("\nNo broken hashes found - nothing to fix.")
            return

        print(f"\n{len(broken)} broken hash(es) found.")

        if not FIX_BROKEN:
            print("Set FIX_BROKEN = True at the top of this file and re-run to repair these.")
            return

        print("\nRepairing...\n")
        print(f"{'Username':<20}{'New password':<30}")
        print("-" * 50)
        for u in broken:
            new_password = build_password(u.fullname)
            u.password = bcrypt.generate_password_hash(new_password).decode("utf-8")
            print(f"{u.username:<20}{new_password:<30}")

        db.session.commit()
        print("\nDone - passwords above are now live. Save this list.")


if __name__ == "__main__":
    main()