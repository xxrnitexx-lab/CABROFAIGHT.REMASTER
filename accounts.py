"""Persistent account/social API. No client-reported competitive scores are accepted."""
import hashlib, hmac, json, os, re, secrets, sqlite3, time
from pathlib import Path
from aiohttp import web
from database import db, TEMPORARY_HOST
db.executescript('''PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, pass TEXT NOT NULL, recovery TEXT NOT NULL, created INTEGER, seen INTEGER, progress TEXT, revision INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid TEXT REFERENCES users(id), expires INTEGER);
CREATE TABLE IF NOT EXISTS requests(src TEXT REFERENCES users(id), dst TEXT REFERENCES users(id), PRIMARY KEY(src,dst));
CREATE TABLE IF NOT EXISTS friends(a TEXT REFERENCES users(id), b TEXT REFERENCES users(id), PRIMARY KEY(a,b));
CREATE TABLE IF NOT EXISTS blocks(src TEXT REFERENCES users(id), dst TEXT REFERENCES users(id), PRIMARY KEY(src,dst));
CREATE TABLE IF NOT EXISTS invites(id TEXT PRIMARY KEY, src TEXT, dst TEXT, code TEXT, expires INTEGER);
'''); db.execute('CREATE UNIQUE INDEX IF NOT EXISTS users_name_fold ON users(lower(name))'); db.commit()
# Private messages: friends only, bounded message size, durable storage.
db.execute("CREATE TABLE IF NOT EXISTS chat_messages(id TEXT PRIMARY KEY, src TEXT NOT NULL REFERENCES users(id), dst TEXT NOT NULL REFERENCES users(id), body TEXT NOT NULL, sent BIGINT NOT NULL, read_at BIGINT DEFAULT 0)")
db.execute("CREATE INDEX IF NOT EXISTS chat_messages_pair ON chat_messages(src,dst,sent)");db.commit()
from avatars import get_avatar, save_avatar, library
TTL=60*60*24*180; attempts={}; COOKIE='cabro_session'
def digest(s):return hashlib.sha256(s.encode()).hexdigest()
def password(s):
 salt=secrets.token_hex(16); return salt+':'+hashlib.scrypt(s.encode(),salt=bytes.fromhex(salt),n=16384,r=8,p=1).hex()
def verify(s,stored):
 salt,hash_=stored.split(':');return hmac.compare_digest(hash_,hashlib.scrypt(s.encode(),salt=bytes.fromhex(salt),n=16384,r=8,p=1).hex())
def getuser(req):
 if TEMPORARY_HOST: return None
 token=req.cookies.get(COOKIE,''); return db.execute('SELECT u.* FROM users u JOIN sessions s ON u.id=s.uid WHERE s.token=? AND s.expires>?',(digest(token),int(time.time()))).fetchone() if token else None
def profile(u):return {'name':u['name'],'created':u['created'],'status':'Conectado' if time.time()-u['seen']<45 else 'Desconectado','level':1,'rank':'Sin clasificación'}
def result(d={},status=200):return web.json_response(d,status=status,headers={'Cache-Control':'no-store'})
def err(s,status=400):return result({'error':s},status)
def session(req,u,recovery=None):
 token=secrets.token_urlsafe(32); now=int(time.time()); db.execute('DELETE FROM sessions WHERE expires<=?',(now,)); old=req.cookies.get(COOKIE); 
 if old:db.execute('DELETE FROM sessions WHERE token=?',(digest(old),))
 db.execute('INSERT INTO sessions VALUES(?,?,?)',(digest(token),u['id'],now+TTL));db.commit(); r=result({'user':profile(u),**({'recovery':recovery} if recovery else {})});r.set_cookie(COOKIE,token,max_age=TTL,httponly=True,secure=req.secure or req.headers.get('X-Forwarded-Proto')=='https',samesite='Lax',path='/');return r
def blocked(a,b):return db.execute('SELECT 1 FROM blocks WHERE (src=? AND dst=?) OR (src=? AND dst=?)',(a,b,b,a)).fetchone()
def friend(a,b):return db.execute('SELECT 1 FROM friends WHERE a=? AND b=?',tuple(sorted([a,b]))).fetchone()
async def api(req):
 if TEMPORARY_HOST:return err('Falta configurar DATABASE_URL en Render. Las cuentas necesitan almacenamiento permanente.',503)
 action=req.match_info['action'];method=req.method
 if method=='POST':
  origin=req.headers.get('Origin'); expected=('https' if req.secure or req.headers.get('X-Forwarded-Proto')=='https' else 'http')+'://'+req.host
  if origin and origin!=expected:return err('Origen no permitido.',403)
  try:d=await req.json(); assert isinstance(d,dict)
  except Exception:return err('Datos inválidos.')
 else:d={}
 u=getuser(req); now=int(time.time())
 if action in ('register','login','recover') and method=='POST':
  key=(req.remote or '',action); recent=[t for t in attempts.get(key,[]) if now-t<60];attempts[key]=recent
  if len(recent)>=8:return err('Demasiados intentos. Intenta en un minuto.',429)
  recent.append(now); name=d.get('name',''); pw=d.get('password','');
  if not isinstance(name,str) or not re.fullmatch(r'[\w ]{3,24}',name,flags=re.UNICODE) or name!=name.strip() or not isinstance(pw,str) or not 4<=len(pw)<=128:return err('Usuario: 3–24 letras, números, espacios o guion bajo. Contraseña: 4–128 caracteres.')
  row=db.execute('SELECT * FROM users WHERE lower(name)=lower(?)',(name,)).fetchone()
  if action=='register':
   if row:return err('Nombre no disponible.',409)
   if d.get('confirm',pw)!=pw:return err('Las contraseñas no coinciden.')
   rec=secrets.token_urlsafe(24); uid=secrets.token_hex(16);db.execute('INSERT INTO users(id,name,pass,recovery,created,seen) VALUES(?,?,?,?,?,?)',(uid,name,password(pw),digest(rec),now,now));db.commit();return session(req,db.execute('SELECT * FROM users WHERE id=?',(uid,)).fetchone(),rec)
  if action=='recover':
   code=d.get('recovery','');
   if not row or not isinstance(code,str) or not hmac.compare_digest(row['recovery'],digest(code)):return err('Datos incorrectos.',401)
   rec=secrets.token_urlsafe(24);db.execute('UPDATE users SET pass=?,recovery=? WHERE id=?',(password(pw),digest(rec),row['id']));db.execute('DELETE FROM sessions WHERE uid=?',(row['id'],));db.commit();return session(req,row,rec)
  if not row or not verify(pw,row['pass']):return err('Credenciales incorrectas.',401)
  return session(req,row)
 if not u:return err('Inicia sesión.',401)
 uid=u['id'];db.execute('UPDATE users SET seen=? WHERE id=?',(now,uid));db.commit()
 if action=='me' and method=='GET':
  token=req.cookies[COOKIE];db.execute('UPDATE sessions SET expires=? WHERE token=?',(now+TTL,digest(token)));db.commit()
  r=result({'user':profile(dict(u)|{'seen':now}),'progress':json.loads(u['progress']) if u['progress'] else None,'revision':u['revision']});r.set_cookie(COOKIE,token,max_age=TTL,httponly=True,secure=req.secure or req.headers.get('X-Forwarded-Proto')=='https',samesite='Lax',path='/');return r
 if action=='avatar' and method=='GET':return result({'avatar':get_avatar(uid)})
 if action=='avatar' and method=='POST':
  try:return result({'avatar':save_avatar(uid,d.get('avatar'))})
  except ValueError as e:return err(str(e))
 if action=='library':
  try:return result(library(uid,'list' if method=='GET' else d.get('action'),d))
  except ValueError as e:return err(str(e))
 if action=='logout' and method=='POST':
  db.execute('DELETE FROM sessions WHERE token=?',(digest(req.cookies.get(COOKIE,'')),));db.commit();r=result({'ok':True});r.del_cookie(COOKIE,path='/');return r
 if action=='progress' and method=='POST':
  p=d.get('progress'); rev=d.get('revision');
  if not isinstance(p,dict) or p.get('schema')!=1 or len(json.dumps(p))>45000:return err('Progreso inválido.')
  # Unverified client statistics never become competitive stats.
  if type(rev) is not int or rev!=u['revision']:return err('Hay una versión más reciente en otra sesión.',409)
  db.execute('UPDATE users SET progress=?,revision=revision+1 WHERE id=?',(json.dumps(p),uid));db.commit();return result({'revision':rev+1})
 if action=='social' and method=='GET':
  rows=db.execute('SELECT u.* FROM users u JOIN friends f ON (f.a=u.id AND f.b=?) OR (f.b=u.id AND f.a=?)',(uid,uid)).fetchall()
  incoming=db.execute('SELECT u.name FROM users u JOIN requests r ON r.src=u.id WHERE r.dst=?',(uid,)).fetchall(); outgoing=db.execute('SELECT u.name FROM users u JOIN requests r ON r.dst=u.id WHERE r.src=?',(uid,)).fetchall(); blocks=db.execute('SELECT u.name FROM users u JOIN blocks b ON b.dst=u.id WHERE b.src=?',(uid,)).fetchall(); inv=db.execute('SELECT i.id,i.code,u.name FROM invites i JOIN users u ON u.id=i.src WHERE i.dst=? AND i.expires>?',(uid,now)).fetchall()
  return result({'friends':[profile(r) for r in rows],'incoming':[r['name'] for r in incoming],'outgoing':[r['name'] for r in outgoing],'blocked':[r['name'] for r in blocks],'invites':[dict(r) for r in inv]})
 if action=='invitations' and method=='GET':
  inv=db.execute('SELECT i.id,i.code,u.name FROM invites i JOIN users u ON u.id=i.src WHERE i.dst=? AND i.expires>?',(uid,now)).fetchall()
  return result({'invites':[dict(r) for r in inv]})
 if action=='chat-unread' and method=='GET':
  rows=db.execute('SELECT u.id,u.name, COUNT(*) AS count FROM chat_messages m JOIN users u ON u.id=m.src WHERE m.dst=? AND m.read_at=0 GROUP BY u.id,u.name',(uid,)).fetchall()
  return result({'unread':[{'name':r['name'],'count':r['count']} for r in rows if friend(uid,r['id']) and not blocked(uid,r['id'])]})
 if action in ('chat-read','chat-send') and method=='POST':
  name=d.get('name'); other=db.execute('SELECT id,name FROM users WHERE lower(name)=lower(?)',(name,)).fetchone() if isinstance(name,str) else None
  if not other or other['id']==uid or blocked(uid,other['id']) or not friend(uid,other['id']):return err('Chat disponible solo entre amigos.',403)
  oid=other['id']; stamp=int(time.time()*1000)
  if action=='chat-send':
   body=d.get('body'); body=body.strip() if isinstance(body,str) else ''
   if not body or len(body)>500:return err('Escribe entre 1 y 500 caracteres.')
   rate=db.execute('SELECT COUNT(*) AS n FROM chat_messages WHERE src=? AND sent>?',(uid,stamp-10000)).fetchone()['n']
   if rate>=8:return err('Espera antes de enviar más mensajes.',429)
   mid=secrets.token_hex(16);db.execute('INSERT INTO chat_messages(id,src,dst,body,sent) VALUES(?,?,?,?,?)',(mid,uid,oid,body,stamp));db.commit()
  db.execute('UPDATE chat_messages SET read_at=? WHERE src=? AND dst=? AND read_at=0',(stamp,oid,uid));db.commit()
  rows=db.execute('SELECT id,src,body,sent FROM chat_messages WHERE (src=? AND dst=?) OR (src=? AND dst=?) ORDER BY sent DESC,id DESC LIMIT 100',(uid,oid,oid,uid)).fetchall()
  return result({'messages':[{'id':r['id'],'mine':r['src']==uid,'body':r['body'],'sent':r['sent']} for r in reversed(rows)]})
 if action=='rooms' and method=='GET':
  rooms=req.app['rooms']; presets=[]
  for i,code in enumerate(req.app['presets'],1):
   r=rooms.get(code);count=sum(x is not None for x in r['uids']) if r else 0
   presets.append({'code':code,'number':i,'count':count,'started':bool(r and r['started']),'available':not r or uid in r['uids'] or (r['uids'][1] is None and not r['started'] and not blocked(uid,r['uids'][0]))})
  return result({'presets':presets,'rooms':[{'code':c,'host':r['names'][0]} for c,r in rooms.items() if c not in req.app['presets'] and r.get('public') and not r['started'] and r['uids'][1] is None and uid not in r['uids'] and not blocked(uid,r['uids'][0])]})
 if action=='invite-accept' and method=='POST':
  inv=db.execute('SELECT * FROM invites WHERE id=? AND dst=? AND expires>?',(str(d.get('id','')),uid,now)).fetchone()
  if not inv:return err('La invitación expiró o ya no existe.',404)
  tr=req.app.get('team_rooms',{}).get(inv['code'])
  if tr:
   members=[p for p in tr['slots'] if p]; host=tr['slots'][tr['host']]
   if host and host['uid']==inv['src'] and not tr['started'] and (len(members)<len(tr['slots']) or any(p['uid']==uid for p in members)) and friend(uid,inv['src']) and not any(blocked(uid,p['uid']) for p in members):return result({'code':inv['code'],'team':True})
   db.execute('DELETE FROM invites WHERE id=? AND dst=?',(inv['id'],uid));db.commit();return err('La sala de equipos ya no está disponible.',409)
  r=req.app['rooms'].get(inv['code'])
  if not r or r['uids'][0]!=inv['src'] or r['started'] or (r['uids'][1] is not None and r['uids'][1]!=uid) or blocked(uid,inv['src']) or not friend(uid,inv['src']):
   db.execute('DELETE FROM invites WHERE id=? AND dst=?',(inv['id'],uid));db.commit();return err('La sala ya no está disponible.',409)
  return result({'code':inv['code']})
 if action=='invite-dismiss' and method=='POST':db.execute('DELETE FROM invites WHERE id=? AND dst=?',(str(d.get('id','')),uid));db.commit();return result({'ok':True})
 if method!='POST':return err('Ruta inválida.',404)
 name=d.get('name',''); other=db.execute('SELECT * FROM users WHERE lower(name)=lower(?)',(name,)).fetchone() if isinstance(name,str) else None
 if not other or other['id']==uid:return err('Jugador no encontrado o no válido.',404)
 oid=other['id']; pair=tuple(sorted([uid,oid]))
 if action=='search':return result({'user':profile(other)}) if not blocked(uid,oid) else err('Jugador no disponible.',404)
 if action=='block':
  db.execute('INSERT OR IGNORE INTO blocks VALUES(?,?)',(uid,oid));db.execute('DELETE FROM friends WHERE a=? AND b=?',pair);db.execute('DELETE FROM requests WHERE (src=? AND dst=?) OR (src=? AND dst=?)',(uid,oid,oid,uid));db.execute('DELETE FROM invites WHERE (src=? AND dst=?) OR (src=? AND dst=?)',(uid,oid,oid,uid))
 elif action=='unblock':db.execute('DELETE FROM blocks WHERE src=? AND dst=?',(uid,oid))
 elif action=='remove':db.execute('DELETE FROM friends WHERE a=? AND b=?',pair)
 elif action=='cancel':db.execute('DELETE FROM requests WHERE src=? AND dst=?',(uid,oid))
 elif action=='reject':db.execute('DELETE FROM requests WHERE src=? AND dst=?',(oid,uid))
 elif blocked(uid,oid):return err('Jugador no disponible.',403)
 elif action=='request':
  if friend(uid,oid):return err('Ya son amigos.')
  if db.execute('SELECT 1 FROM requests WHERE src=? AND dst=?',(oid,uid)).fetchone():return err('Acepta la solicitud recibida.')
  db.execute('INSERT OR IGNORE INTO requests VALUES(?,?)',(uid,oid))
 elif action=='accept':
  if not db.execute('SELECT 1 FROM requests WHERE src=? AND dst=?',(oid,uid)).fetchone():return err('Solicitud inexistente.')
  db.execute('INSERT OR IGNORE INTO friends VALUES(?,?)',pair);db.execute('DELETE FROM requests WHERE src=? AND dst=?',(oid,uid))
 elif action=='invite':
  code=str(d.get('code',''));r=req.app['rooms'].get(code)
  tr=req.app.get('team_rooms',{}).get(code)
  if tr:
   host=tr['slots'][tr['host']];allowed=host and host['uid']==uid and not tr['started'] and any(p is None for p in tr['slots']) and not any(p and p['uid']==oid for p in tr['slots']) and not any(p and blocked(oid,p['uid']) for p in tr['slots'])
  else:allowed=r and r['uids'][0]==uid and not r['started'] and r['uids'][1] is None
  if not friend(uid,oid) or not allowed:return err('Crea una sala disponible primero.')
  db.execute('DELETE FROM invites WHERE src=? AND dst=?',(uid,oid));db.execute('INSERT INTO invites VALUES(?,?,?,?,?)',(secrets.token_hex(12),uid,oid,code,now+300))
 else:return err('Ruta inválida.',404)
 db.commit();return result({'ok':True})
