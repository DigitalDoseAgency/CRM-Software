# -*- mode: python ; coding: utf-8 -*-

import os
import sys
from PyInstaller.utils.hooks import collect_all, collect_submodules

block_cipher = None

# Base path for backend source files
backend_dir = os.path.abspath('backend')

# Collect all hidden imports for Flask, SQLAlchemy, Supabase, JWT, etc.
hidden_imports = [
    'flask',
    'flask_cors',
    'flask_jwt_extended',
    'flask_sqlalchemy',
    'sqlalchemy',
    'sqlalchemy.engine.pkey',
    'sqlalchemy.ext.baked',
    'psycopg2',
    'supabase',
    'postgrest',
    'gotrue',
    'realtime',
    'storage3',
    'httpx',
    'httpcore',
    'dotenv',
    'werkzeug',
    'werkzeug.security',
    'werkzeug.utils',
    'email_validator',
]

# Recursively collect submodules for internal packages
hidden_imports += collect_submodules('models')
hidden_imports += collect_submodules('routes')
hidden_imports += collect_submodules('utils')

# Data files / extra directories to include in the bundle
datas = [
    (os.path.join(backend_dir, 'models'), 'models'),
    (os.path.join(backend_dir, 'routes'), 'routes'),
    (os.path.join(backend_dir, 'utils'), 'utils'),
    (os.path.join(backend_dir, 'config.py'), '.'),
    (os.path.join(backend_dir, 'extensions.py'), '.'),
]

# Collect third-party package data & binaries automatically
tmp_datas, tmp_binaries, tmp_hidden = collect_all('supabase')
datas += tmp_datas
hidden_imports += tmp_hidden

a = Analysis(
    [os.path.join(backend_dir, 'app.py')],
    pathex=[backend_dir, os.path.abspath('.')],
    binaries=tmp_binaries,
    datas=datas,
    hiddenimports=hidden_imports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['tkinter', 'matplotlib', 'notebook', 'scipy'],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='flask_backend',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=True,  # Set to False in production to hide terminal window
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='flask_backend',
)
