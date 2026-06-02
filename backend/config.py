import os
from dotenv import load_dotenv
from datetime import timedelta

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"), override=True)

class Config:
    # Resolve SQLite paths relative to the backend package so the running
    # server always uses the same file regardless of the current working dir.
    _env_db = os.getenv("DATABASE_URL")
    _base_dir = BASE_DIR
    _default_db = f"sqlite:///{os.path.join(_base_dir, 'instance', 'crm.db').replace('\\', '/')}"

    if _env_db:
        # If user provided a sqlite URI with a relative path (e.g. sqlite:///crm.db)
        # make it absolute relative to the backend folder. If it's already an
        # absolute URI, keep it.
        if _env_db.startswith('sqlite:///'):
            _path = _env_db[len('sqlite:///'):]
            if not os.path.isabs(_path):
                SQLALCHEMY_DATABASE_URI = f"sqlite:///{os.path.join(_base_dir, _path).replace('\\', '/')}"
            else:
                SQLALCHEMY_DATABASE_URI = _env_db
        else:
            SQLALCHEMY_DATABASE_URI = _env_db
    else:
        SQLALCHEMY_DATABASE_URI = _default_db
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_SECRET_KEY               = os.getenv("JWT_SECRET_KEY")
    JWT_ACCESS_TOKEN_EXPIRES     = timedelta(hours=8)