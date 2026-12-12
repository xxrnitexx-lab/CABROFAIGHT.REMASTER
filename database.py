"""SQLite for local play; persistent PostgreSQL when DATABASE_URL is configured."""
import os, re, sqlite3
from pathlib import Path
URL=os.getenv('DATABASE_URL','').strip()
TEMPORARY_HOST=bool(os.getenv('RENDER') and not URL and not os.getenv('CABRO_DB_PERSISTENT'))
class Postgres:
    def __init__(self,url):
        import psycopg
        from psycopg.rows import dict_row
        self.driver=psycopg; self.row_factory=dict_row; self.url=url; self.conn=None
    def connect(self):
        if self.conn is None or self.conn.closed:
            self.conn=self.driver.connect(self.url,autocommit=True,row_factory=self.row_factory,connect_timeout=10,prepare_threshold=None)
        return self.conn
    def execute(self,sql,args=()):
        sql=sql.strip().rstrip(';')
        if sql.upper().startswith('PRAGMA '): return None
        sql=sql.replace(' COLLATE NOCASE','').replace('?', '%s')
        if sql.upper().startswith('INSERT OR IGNORE INTO '):
            sql=re.sub(r'^INSERT OR IGNORE INTO ', 'INSERT INTO ',sql,flags=re.I)+' ON CONFLICT DO NOTHING'
        try: return self.connect().execute(sql,args)
        except (self.driver.OperationalError,self.driver.InterfaceError):
            if self.conn: self.conn.close()
            self.conn=None
            # Do not retry a write with an unknown result.
            raise
    def executescript(self,sql):
        for stmt in sql.split(';'):
            if stmt.strip():self.execute(stmt)
    def commit(self): pass
if URL:
    db=Postgres(URL)
else:
    path=Path(os.environ.get('CABRO_DB','data/cabro.sqlite3'));path.parent.mkdir(parents=True,exist_ok=True)
    db=sqlite3.connect(path);db.row_factory=sqlite3.Row
