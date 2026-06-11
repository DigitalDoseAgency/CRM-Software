import requests

BASE = 'http://127.0.0.1:5000/api'
login = requests.post(f'{BASE}/auth/login', json={'username': 'admin', 'password': 'Admin@1234'})
print('LOGIN', login.status_code)
print(login.text)
login.raise_for_status()
token = login.json()['token']
resp = requests.get(f'{BASE}/accounts', headers={'Authorization': f'Bearer {token}'})
print('ACCOUNTS', resp.status_code)
print(resp.text)
