"""Team battle relay. Each authenticated seat controls one fighter; host simulates combat."""
import asyncio, json, secrets, time
from aiohttp import web
from accounts import getuser, blocked, db
from avatars import get_avatar
ROOMS={}
MOVES={'left','right','jump','down','guard','run'}
ATTACKS={'punch','combo','kick','special','ulti','tech1','tech2'}
ALT=set(range(15))-{7,13}
async def send(w,d):
 if w is not None and not w.closed:
  try: await asyncio.wait_for(w.send_json(d),2)
  except (ConnectionError,RuntimeError,asyncio.TimeoutError): pass
async def broadcast(r,d): await asyncio.gather(*(send(p['ws'],d) for p in r['slots'] if p))
def public(r):
 return {'type':'lobby','code':r['code'],'size':r['size'],'stage':r['stage'],'host':r['host'],'match':r['match'],'started':r['started'],'slots':[{k:v for k,v in p.items() if k not in ('ws','uid','deadline')}|{'online':bool(p['ws'] and not p['ws'].closed)} if p else None for p in r['slots']]}
def startable(r):return all(p and p['ws'] and not p['ws'].closed and p['ready'] for p in r['slots'])
def reset(r):
 r['started']=False;r['state']=None
 for p in r['slots']:
  if p:p['ready']=False
async def leave(r,i,p):
 if ROOMS.get(r['code']) is not r or r['slots'][i] is not p:return
 r['slots'][i]=None
 if not any(r['slots']):ROOMS.pop(r['code'],None);return
 if i==r['host']:r['host']=next(j for j,v in enumerate(r['slots']) if v)
 reset(r);await broadcast(r,{'type':'return','message':'Un jugador salió. El equipo puede preparar otra partida.'});await broadcast(r,public(r))
async def expire(r,i,p,deadline):
 await asyncio.sleep(90)
 if p['ws'] is None and p['deadline']==deadline:await leave(r,i,p)
async def handler(req):
 u=getuser(req)
 if not u:return web.Response(status=401)
 origin=req.headers.get('Origin');scheme='https' if req.secure or req.headers.get('X-Forwarded-Proto')=='https' else 'http'
 if origin and origin!=scheme+'://'+req.host:return web.Response(status=403)
 uid=u['id'];ws=web.WebSocketResponse(heartbeat=25,max_msg_size=262144);await ws.prepare(req)
 r=None;p=None;i=None;last=0;rate=0;second=time.monotonic()
 async def error(m):await send(ws,{'type':'error','message':m})
 try:
  async for msg in ws:
   if msg.type!=web.WSMsgType.TEXT:continue
   now=time.monotonic()
   if now-second>=1:rate=0;second=now
   rate+=1
   if rate>100:continue
   try:d=json.loads(msg.data)
   except (ValueError,TypeError):continue
   if not isinstance(d,dict):continue
   t=d.get('type')
   if r is None:
    if t not in ('create','join'):continue
    code=str(d.get('code','')).upper().strip(); rr=ROOMS.get(code)
    if t=='create':
     n=d.get('size');st=d.get('stage',7)
     if type(n) is not int or n not in (2,3,4) or type(st) is not int or not 0<=st<=7:await error('Configuración inválida.');continue
     if len(ROOMS)>=50:await error('Servidor lleno.');continue
     code='T'+''.join(secrets.choice('ABCDEFGHJKLMNPQRSTUVWXYZ23456789') for _ in range(5))
     while code in ROOMS:code='T'+''.join(secrets.choice('ABCDEFGHJKLMNPQRSTUVWXYZ23456789') for _ in range(5))
     rr={'code':code,'size':n,'stage':st,'host':0,'slots':[None]*(n*2),'started':False,'match':0,'state':None};ROOMS[code]=rr
    if not rr:await error('Sala de equipos inexistente.');continue
    existing=next((j for j,v in enumerate(rr['slots']) if v and v['uid']==uid),None)
    if existing is not None:
     r=rr;i=existing;p=r['slots'][i];old=p['ws'];p['ws']=ws;p['deadline']=None
     if old and old is not ws:await old.close()
     if r['started'] and (i==r['host'] and not d.get('resume')):reset(r);await broadcast(r,{'type':'return','message':'El anfitrión recargó. Preparen otra partida.'})
    else:
     if rr['started'] or all(rr['slots']) or any(v and blocked(uid,v['uid']) for v in rr['slots']):await error('Sala llena, en combate o no disponible.');continue
     n=rr['size'];side=d.get('side');counts=[sum(bool(v) for v in rr['slots'][:n]),sum(bool(v) for v in rr['slots'][n:])];side=side if type(side) is int and side in (0,1) else int(counts[1]<counts[0]);free=[j for j in range(side*n,(side+1)*n) if rr['slots'][j] is None]
     if not free:await error('Ese equipo está lleno. Elige el otro.');continue
     r=rr;i=free[0];p={'uid':uid,'name':u['name'],'ws':ws,'deadline':None,'fighter':0,'costume':'main','avatar':None,'ready':False};r['slots'][i]=p
    db.execute('DELETE FROM invites WHERE dst=? AND code=?',(uid,r['code']));db.commit()
    await send(ws,{'type':'room','seat':i,'code':r['code']});await broadcast(r,public(r))
    if r['started']:
     await send(ws,{'type':'start','lobby':public(r),'resume':True});
     if r['state']:await send(ws,{'type':'state','state':r['state']})
    continue
   if r['slots'][i] is not p or p['ws'] is not ws:continue
   if t=='leave':await leave(r,i,p);r=None;break
   if t=='pick' and not r['started']:
    pick=d.get('fighter');cost=d.get('costume','main')
    if type(pick) is not int or not 0<=pick<=15 or cost not in ('main','alternate') or cost=='alternate' and pick not in ALT:await error('Luchador o traje no válido.');continue
    a=get_avatar(uid) if pick==15 else None
    if pick==15 and not a:await error('Guarda tu luchador primero.');continue
    p.update(fighter=pick,costume=cost,avatar=a,ready=d.get('ready') is True)
    if not r['started'] and startable(r):
     r['started']=True;r['match']+=1;r['state']=None;await broadcast(r,{'type':'start','lobby':public(r)})
    else:await broadcast(r,public(r))
   elif t=='stage' and not r['started'] and i==r['host'] and type(d.get('stage')) is int and 0<=d['stage']<=7:r['stage']=d['stage'];await broadcast(r,public(r))
   elif t=='input' and r['started'] and d.get('match')==r['match'] and i!=r['host']:
    h=d.get('held',[]);a=d.get('actions',[])
    if isinstance(h,list) and isinstance(a,list):await send(r['slots'][r['host']]['ws'],{'type':'input','seat':i,'held':[x for x in h[:6] if isinstance(x,str) and x in MOVES],'actions':[x for x in a[:7] if isinstance(x,str) and x in ATTACKS]})
   elif t=='state' and r['started'] and i==r['host'] and d.get('match')==r['match'] and now-last>=.025:
    s=d.get('state')
    if isinstance(s,dict) and isinstance(s.get('fighters'),list) and len(s['fighters'])==2*r['size']:
     last=now;r['state']=s;await asyncio.gather(*(send(v['ws'],{'type':'state','state':s}) for j,v in enumerate(r['slots']) if v and j!=i))
   elif t=='return' and r['started'] and (r['state'] or {}).get('phase')=='result':reset(r);await broadcast(r,{'type':'return','message':'Revancha: seleccionen sus luchadores.'});await broadcast(r,public(r))
 finally:
  if r and r['slots'][i] is p and p['ws'] is ws:
   p['ws']=None;p['ready']=False;deadline=time.monotonic()+90;p['deadline']=deadline;await broadcast(r,public(r));asyncio.create_task(expire(r,i,p,deadline))
 return ws

def install(app):
 app['team_rooms']=ROOMS;app.router.add_get('/teams/ws',handler)
