from app import create_app
from extensions import db, bcrypt
from models.user import User


def create_or_update_admin(email='admin@localhost', username='admin', password='Admin@1234'):
    app = create_app()
    with app.app_context():
        # find existing by email or username
        user = User.query.filter((User.email == email) | (User.username == username)).first()
        hashed = bcrypt.generate_password_hash(password).decode('utf-8')
        if user:
            user.email = email
            user.username = username
            user.password = hashed
            user.is_active = True
            user.fullname = getattr(user, 'fullname', 'Administrator') or 'Administrator'
            user.phone = getattr(user, 'phone', '0000000000') or '0000000000'
            user.role = 'admin'
            db.session.commit()
            print('Updated existing admin user:', user.id)
        else:
            new_user = User(
                fullname='Administrator',
                phone='0000000000',
                email=email,
                username=username,
                password=hashed,
                role='admin',
                is_active=True
            )
            db.session.add(new_user)
            db.session.commit()
            print('Created new admin user:', new_user.id)


if __name__ == '__main__':
    create_or_update_admin()
