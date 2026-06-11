from pathlib import Path
import psycopg2

env = Path('.env').read_text(encoding='utf-8').splitlines()
url = next(line.split('=',1)[1] for line in env if line.startswith('DATABASE_URL='))
print('URL:', url)
try:
    conn = psycopg2.connect(url, connect_timeout=10)
    print('CONNECTED')
    conn.close()
except Exception as e:
    print(type(e).__name__, e)
