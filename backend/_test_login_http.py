import requests
from pathlib import Path
env = Path('.env').read_text().splitlines()
url = next(line.split('=',1)[1] for line in env if line.startswith('DATABASE_URL='))
print('Using DB URL from .env:', url)
resp = requests.post('http://127.0.0.1:5000/api/auth/login', json={'username':'admin','password':'Admin@1234'})
print('Status:', resp.status_code)
print('Response:', resp.text)
