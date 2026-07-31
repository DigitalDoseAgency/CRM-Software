"""
One-off password reset script.

Run this ONCE from your project root (same place you run app.py):
    python reset_passwords.py

What it does:
    - Loads every user from the `users` table
    - Skips anyone in PROTECTED_USERNAMES (admin stays untouched)
    - Sets everyone else's password to:  <FullNameNoSpaces>@DigitalDose
      e.g. "Annanya Rao" -> "AnnanyaRao@DigitalDose"
    - Hashes it with the same bcrypt instance your app already uses,
      so login (bcrypt.check_password_hash) works exactly as before
    - Prints a table of username -> new plaintext password so you can
      save it somewhere BEFORE the plaintext is gone forever

Set DRY_RUN = True first to preview without touching the database.
"""

from app import create_app
from extensions import db, bcrypt
from models.user import User

# Never touch these usernames/emails no matter what.
PROTECTED_USERNAMES = {"admin", "admin_local"}
PROTECTED_EMAILS = {"admin@localhost"}

DRY_RUN = True  # <-- flip to False once the printed preview looks right


def build_password(fullname):
    """'Annanya Rao' -> 'AnnanyaRao@DigitalDose'. Strips anything that
    isn't a letter so punctuation in names (e.g. 'Dr. Aris Thorne (Client)')
    doesn't leak into the password."""
    clean = "".join(ch for ch in (fullname or "") if ch.isalpha())
    return f"{clean}@DigitalDose"


def main():
    app = create_app()
    with app.app_context():
        users = User.query.order_by(User.fullname).all()

        results = []
        for u in users:
            if u.username.lower() in PROTECTED_USERNAMES or (u.email or "").lower() in PROTECTED_EMAILS:
                results.append((u.username, u.fullname, "SKIPPED (protected)"))
                continue

            new_password = build_password(u.fullname)
            results.append((u.username, u.fullname, new_password))

            if not DRY_RUN:
                u.password = bcrypt.generate_password_hash(new_password).decode("utf-8")

        if not DRY_RUN:
            db.session.commit()

        print(f"\n{'DRY RUN - nothing saved' if DRY_RUN else 'PASSWORDS UPDATED'}")
        print(f"{'Username':<20}{'Full Name':<25}{'Password':<30}")
        print("-" * 75)
        for username, fullname, pw in results:
            print(f"{username:<20}{fullname:<25}{pw:<30}")
        print()

        if DRY_RUN:
            print("Set DRY_RUN = False at the top of this file and re-run to actually save these.")


if __name__ == "__main__":
    main()