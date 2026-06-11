import sys
import json
sys.path.insert(0, r'C:\Users\krsum\OneDrive\Desktop\Digital_Dose\CRM-Software\backend')
from app import app

with app.test_client() as c:
    resp = c.post('/api/auth/login', json={'username':'admin@localhost','password':'Admin@1234'})
    print('STATUS', resp.status_code)
    print(resp.get_data(as_text=True))
