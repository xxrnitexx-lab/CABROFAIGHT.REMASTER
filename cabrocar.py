"""CABROCAR: isolated authenticated, server-authoritative arcade races."""
import asyncio, math, random, secrets, time, json, re
from aiohttp import web
from accounts import getuser, blocked, db
from avatars import get_avatar, FIGHTERS
ROOMS={}; DT=1/30; TRACKS=[('NEON CITY 2000',6000),('DESERT OVERDRIVE',8000),('FROZEN HIGHWAY',7000),('GALACTIC RUSH',5000),('SUNSET COAST',9000),('CABRO ARCADE WORLD',6000)]
CARS=[(78,16,1.0,1.0),(70,18,1.35,.95),(73,13,.83,1.4),(82,21,.88,.80)]
POWERS=['NITRO X','CABROBOMB','MISIL','ESCUDO','FREEZE','ACEITE TÓXICO','PULSO MAGNÉTICO','REPARACIÓN','FANTASMA','EMP','SUPER NITRO','NITRO TRIPLE','CAJA MISTERIOSA']
EVENTS=['TORMENTA','APAGÓN','OBSTÁCULOS','LLUVIA DE CABROBOX','SUPER VELOCIDAD','CORTE DE CARRIL']
MODES=['classic','chaos','team','elimination','prix']; POINTS=[15,12,10,8,6,4,2,1]
db.executescript('CREATE TABLE IF NOT EXISTS car_profiles(uid TEXT PRIMARY KEY, car INTEGER, color TEXT, wins INTEGER DEFAULT 0, races INTEGER DEFAULT 0, points INTEGER DEFAULT 0); CREATE TABLE IF NOT EXISTS car_results(match TEXT, uid TEXT, place INTEGER, points INTEGER, PRIMARY KEY(match,uid));');db.commit()
def clamp(x,a,b):return max(a,min(b,x))
def number(v,default=0):return v if type(v) in (int,float) and math.isfinite(v) else default
def curve(track,seed,z):
 f=[.0031,.0018,.0045,.0038,.0014,.005][track];return math.sin(z*f+seed%19)*.58+math.sin(z*f*2.3+seed%7)*.22
async def send(w,d):
 if w and not w.closed:
  try:await w.send_json(d)
  except (ConnectionError,RuntimeError):pass
async def cast(r,d):await asyncio.gather(*(send(p['ws'],d) for p in list(r['players'].values())))
def garage(uid):
 row=db.execute('SELECT * FROM car_profiles WHERE uid=?',(uid,)).fetchone();return dict(row) if row else {'car':0,'color':'#28e6ff','wins':0,'races':0,'points':0}
def lobby(r):
 return {'type':'lobby','code':r['code'],'host':r['host'],'mode':r['mode'],'laps':r['laps'],'capacity':r['capacity'],'players':[{'id':p['id'],'name':p['name'],'car':p['car'],'color':p['color'],'ready':p['ready'],'vote':p['vote'],'avatar':p.get('avatar'),'pilot':p.get('pilot','matteo')} for p in r['players'].values()]}
def listings(uid):return [{'code':r['code'],'count':len(r['players']),'capacity':r['capacity'],'mode':r['mode']} for r in ROOMS.values() if r['public'] and r['state']=='lobby' and len(r['players'])<r['capacity'] and not any(blocked(uid,p) for p in r['players'])]
def start(r):
 votes=[p['vote'] for p in r['players'].values()];r['track']=random.choice([t for t in range(6) if votes.count(t)==max(map(votes.count,range(6)))]) if not r.get('series') else (r['lasttrack']+1)%6;r['lasttrack']=r['track'];r['seed']=secrets.randbelow(100000);r['rng']=random.Random(r['seed']);r['length']=TRACKS[r['track']][1];r['state']='race';r['match']=secrets.token_hex(12);r['t']=-3.;r['event']='';r['eventat']=18.;r['nextelim']=45.;r['first']=None;r['finishers']=[];r['hazards']=[];r['boxes']=[{'z':z,'x':x,'cd':0} for z in range(160,r['length']-50,210) for x in (-.62,0,.62)];r['oil']=[]
 for i,p in enumerate(r['players'].values()):
  p.update(z=0.,x=(-.60+i%3*.60),v=0.,hp=100.,turbo=0.,item='',boost=0.,shield=0.,slow=0.,ghost=0.,emp=0.,immunity=0.,penalty=0.,checkpoint=0,finish=None,dnf=False,inp={},lastinput=time.monotonic(),seq=-1,fire=False,team=i%2 if r['mode']=='team' else -1,msg='')
def damage(p,n,t):
 if p['shield']>t or p['immunity']>t or p['finish'] is not None or p['dnf']:return
 p['hp']-=n/CARS[p['car']][3];p['v']*=.72;p['immunity']=t+1.5

def use(r,p):
 t=r['t'];item=p['item'];p['item']='';rng=r['rng'];others=[q for q in r['players'].values() if q is not p and not q['dnf'] and q['finish'] is None and (p['team']==-1 or q['team']!=p['team'])];near=sorted(others,key=lambda q:abs(q['z']-p['z']));p['msg']=item
 if item=='CAJA MISTERIOSA':p['item']=rng.choice(POWERS[:-1]);return
 if item=='NITRO TRIPLE':
  p['triples']=(p.get('triples',0) or 3)-1;p['boost']=t+1.9
  if p['triples']:p['item']=item
 elif item in ('NITRO X','SUPER NITRO'):p['boost']=t+(4 if item=='NITRO X' else 5)
 elif item=='ESCUDO':p['shield']=t+5
 elif item=='FANTASMA':p['ghost']=t+5
 elif item=='REPARACIÓN':p['hp']=min(100,p['hp']+45)
 elif item=='ACEITE TÓXICO':r['oil'].append({'z':p['z']-12,'x':p['x'],'owner':p['id'],'team':p['team'],'until':t+12})
 elif item=='MISIL':
  candidates=[q for q in near if 0<q['z']-p['z']<240];
  if candidates:r['hazards'].append({'owner':p['id'],'target':candidates[0]['id'],'at':t+1.1})
 elif item in ('CABROBOMB','FREEZE','PULSO MAGNÉTICO','EMP'):
  for q in near:
   if abs(q['z']-p['z'])>(65 if item=='CABROBOMB' else 140) or q['shield']>t:continue
   if item=='CABROBOMB':damage(q,25,t)
   elif item=='FREEZE':q['slow']=t+2.5
   elif item=='EMP':q['emp']=t+4;q['boost']=0
   else:q['x']=clamp(q['x']+.28*(1 if q['x']<0 else -1),-1.15,1.15)

def tick(r):
 r['t']+=DT;t=r['t'];L=r['length'];ps=list(r['players'].values());rng=r['rng']
 if t<0:return
 if t>=r['eventat']:
  if not r['event']:r['event']=rng.choice(EVENTS);r['eventstart']=t+4;r['eventend']=t+14;r['eventat']=t+14
  else:r['event']='';r['eventat']=t+(10 if r['mode']=='chaos' else 20)
 active=r['event'] if r['event'] and t>=r['eventstart'] else ''
 for h in r['hazards'][:]:
  if t>=h['at']:
   q=r['players'].get(h['target']);p=r['players'].get(h['owner']);
   if q and p and abs(q['z']-p['z'])<300:damage(q,22,t)
   r['hazards'].remove(h)
 r['oil']=[o for o in r['oil'] if o['until']>t]
 for p in ps:
  if p['dnf'] or p['finish'] is not None:continue
  if p['ws'] is None and time.monotonic()-p.get('gone',0)>30:p['dnf']=True;continue
  if p['penalty']>t:continue
  i=p['inp'] if p['ws'] and time.monotonic()-p['lastinput']<.65 else {};vmax,acc,handling,_=CARS[p['car']];th=i.get('a',0);br=i.get('b',0);steer=i.get('s',0);drift=i.get('d',False);boost=p['boost']>t
  if i.get('n') and p['turbo']>0 and p['emp']<=t:boost=True;p['turbo']=max(0,p['turbo']-26*DT)
  grip=.65 if r['track']==2 or active=='TORMENTA' else 1.;off=abs(p['x'])>.94
  speedcap=(vmax+(24 if boost else 0))*(.64 if p['slow']>t else 1)*(.54 if off else 1)
  p['v']=clamp(p['v']+(th*acc-br*32-(1.7 if th else 8))*DT,-8,speedcap)
  if p['v']>3:
   p['x']+=DT*(steer*handling*(1.9 if drift else 1.25)*grip-curve(r['track'],r['seed'],p['z']%L)*p['v']/105)
  if drift and abs(steer)>.25 and p['v']>18:p['turbo']=min(100,p['turbo']+DT*13);p['v']*=1-.045*DT
  if abs(p['x'])>1.16:p['x']=clamp(p['x'],-1.16,1.16);damage(p,5,t)
  old=p['z'];p['z']=clamp(old+p['v']*DT,0,L*r['laps']);pos=p['z']%L;p['checkpoint']=max(p['checkpoint'],int(p['z']//(L/8)))
  for box in r['boxes']:
   if not p['item'] and box['cd']<=t and abs(pos-box['z'])<7 and abs(p['x']-box['x'])<.24:
    rank=sum(q['z']>p['z'] for q in ps);p['item']=rng.choice(POWERS+(['NITRO TRIPLE','SUPER NITRO'] if rank>=3 else []));box['cd']=t+(4 if r['mode']=='chaos' or active=='LLUVIA DE CABROBOX' else 8);break
  if p['fire'] and p['item']:use(r,p)
  p['fire']=False
  for o in r['oil']:
   if o['owner']!=p['id'] and (p['team']==-1 or o['team']!=p['team']) and abs(p['z']-o['z'])<5 and abs(p['x']-o['x'])<.24:p['slow']=t+1.6
  if active=='SUPER VELOCIDAD' and abs(p['x'])<.25:p['boost']=max(p['boost'],t+.35)
  if active in ('OBSTÁCULOS','CORTE DE CARRIL') and abs(pos%420-210)<5 and p['x']>.25:damage(p,18,t)
  if p['hp']<=0:p['z']=max(0,p['checkpoint']*(L/8)-2);p['hp']=100;p['x']=0;p['v']=0;p['penalty']=t+3;p['shield']=t+5
  if p['z']>=L*r['laps']:
   p['finish']=round(t,2);r['finishers'].append(p['id']);r['first']=t if r['first'] is None else r['first']
 for ix,p in enumerate(ps):
  for q in ps[ix+1:]:
   if (p['team']==-1 or p['team']!=q['team']) and p['finish'] is None and q['finish'] is None and not(p['dnf'] or q['dnf']) and min(p['ghost'],q['ghost'])<=t and max(p['ghost'],q['ghost'])<=t and abs(p['z']-q['z'])<3 and abs(p['x']-q['x'])<.15 and abs(p['v']-q['v'])>4:
    damage(p,4,t);damage(q,4,t);q['x']=clamp(q['x']+.12,-1.16,1.16)
 if r['mode']=='elimination' and t>=r['nextelim']:
  live=[p for p in ps if not p['dnf'] and p['finish'] is None];r['nextelim']+=45
  if len(live)>1:min(live,key=lambda p:p['z'])['dnf']=True
  if len(live)==2:
   q=max(live,key=lambda p:p['z']);q['finish']=round(t,2);r['finishers'].append(q['id'])
 if all(p['dnf'] or p['finish'] is not None for p in ps) or t>=600 or (r['first'] is not None and t-r['first']>45):
  for p in ps:
   if p['finish'] is None:p['dnf']=True
  r['state']='result';order=[r['players'][i] for i in r['finishers']]+sorted([p for p in ps if p['dnf']],key=lambda p:-p['z']);result=[]
  for idx,p in enumerate(order):
   points=0 if p['dnf'] else POINTS[idx];r['scores'][p['id']]=r['scores'].get(p['id'],0)+points;result.append({'name':p['name'],'id':p['id'],'time':p['finish'],'dnf':p['dnf'],'points':points,'total':r['scores'][p['id']],'team':p['team']})
   cur=db.execute('INSERT OR IGNORE INTO car_results VALUES(?,?,?,?)',(r['match'],p['id'],idx+1,points));
   if cur.rowcount:db.execute('INSERT INTO car_profiles(uid,car,color,wins,races,points) VALUES(?,?,?,?,1,?) ON CONFLICT(uid) DO UPDATE SET wins=wins+excluded.wins,races=races+1,points=points+excluded.points',(p['id'],p['car'],p['color'],int(idx==0 and not p['dnf']),points))
  db.commit();r['result']=result;r['series']+=1

def snapshot(r):
 return {'type':'snapshot','code':r['code'],'track':r['track'],'length':r['length'],'laps':r['laps'],'seed':r['seed'],'t':round(r['t'],3),'mode':r['mode'],'event':r['event'],'eventstart':r.get('eventstart',0),'nextelim':r['nextelim'],'players':[{**{k:p[k] for k in ['id','name','car','color','z','x','v','hp','turbo','item','boost','shield','slow','penalty','finish','dnf','team','seq','msg']},'pilot':p.get('pilot','matteo'),'avatar':p.get('avatar') if p.get('pilot')=='custom' else None,'impact':p.get('immunity',0)-.75} for p in r['players'].values()],'boxes':[b for b in r['boxes'] if b['cd']<=r['t']],'oil':r['oil']}
async def loop(app):
 while True:
  await asyncio.sleep(DT)
  for code,r in list(ROOMS.items()):
   if not any(p['ws'] for p in r['players'].values()) and time.monotonic()-r.get('empty',time.monotonic())>35:ROOMS.pop(code,None);continue
   if r['state']=='race':
    tick(r);r['ticks']+=1
    if r['state']=='result':await cast(r,{'type':'results','rows':r['result'],'series':r['series'],'more':r['mode']=='prix' and r['series']<3,'host':r['host']})
    elif r['ticks']%3==0:await cast(r,snapshot(r))
async def startup(app):app['car_loop']=asyncio.create_task(loop(app))
async def cleanup(app):app['car_loop'].cancel();await asyncio.gather(app['car_loop'],return_exceptions=True)
async def handler(request):
 u=getuser(request)
 if not u:return web.Response(status=401)
 uid=u['id'];ws=web.WebSocketResponse(heartbeat=15,max_msg_size=8192);await ws.prepare(request);r=None;await send(ws,{'type':'hello','id':uid,'profile':garage(uid),'rooms':listings(uid)});times=[]
 try:
  async for msg in ws:
   if msg.type!=web.WSMsgType.TEXT:continue
   now=time.monotonic();times=[x for x in times if now-x<1];times.append(now)
   if len(times)>65:continue
   try:d=json.loads(msg.data)
   except ValueError:continue
   if not isinstance(d,dict):continue
   t=d.get('type')
   if t=='list':await send(ws,{'type':'rooms','rooms':listings(uid)});continue
   if t in ('create','join') and r is None:
    code=str(d.get('code','')).upper();candidate=ROOMS.get(code)
    if t=='create':
     if len(ROOMS)>=80:await send(ws,{'type':'error','message':'Servidor lleno'});continue
     code=secrets.token_hex(3).upper()
     while code in ROOMS:code=secrets.token_hex(3).upper()
     candidate={'code':code,'public':bool(d.get('public',True)),'state':'lobby','host':uid,'players':{},'capacity':8,'mode':'classic','laps':1,'ticks':0,'scores':{},'series':0};ROOMS[code]=candidate
    if not candidate:await send(ws,{'type':'error','message':'Sala no encontrada'});continue
    old=candidate['players'].get(uid)
    if old and old['ws'] is None and candidate['state']=='race' and now-old.get('gone',0)<30:old['ws']=ws;r=candidate;await send(ws,snapshot(r));continue
    if candidate['state']!='lobby' or old or len(candidate['players'])>=candidate['capacity'] or any(blocked(uid,other) for other in candidate['players']):await send(ws,{'type':'error','message':'Sala no disponible'});continue
    r=candidate;g=garage(uid);r['players'][uid]={'id':uid,'name':u['name'],'ws':ws,'car':g['car'],'color':g['color'],'ready':False,'vote':0,'avatar':get_avatar(uid),'pilot':'matteo'};await cast(r,lobby(r));continue
   if r is None:continue
   p=r['players'][uid]
   if t=='leave':break
   if r['state']=='lobby':
    if t=='config' and uid==r['host']:
     m=d.get('mode');cap=int(clamp(number(d.get('capacity'),8),2,8));r['mode']=m if m in MODES else 'classic';r['capacity']=max(len(r['players']),cap);r['laps']=int(clamp(number(d.get('laps'),1),1,5));
     for q in r['players'].values():q['ready']=False
    elif t=='garage':
     p['car']=int(clamp(number(d.get('car')),0,3));color=d.get('color');p['color']=color if isinstance(color,str) and re.fullmatch(r'#[0-9a-fA-F]{6}',color) else '#28e6ff';pilot=d.get('pilot');p['pilot']=pilot if pilot in FIGHTERS or pilot=='custom' and p.get('avatar') else 'matteo';p['vote']=int(clamp(number(d.get('vote')),0,5));p['ready']=False;db.execute('INSERT INTO car_profiles(uid,car,color) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET car=excluded.car,color=excluded.color',(uid,p['car'],p['color']));db.commit()
    elif t=='ready':p['ready']=bool(d.get('ready',True))
    elif t=='start' and uid==r['host']:
     n=len(r['players']);valid=n>=2 and all(q['ready'] for q in r['players'].values()) and (r['mode']!='team' or n in (4,6,8));
     if valid:start(r);await cast(r,snapshot(r));continue
     await send(ws,{'type':'error','message':'Se necesitan 2 jugadores listos (equipos: 4, 6 u 8).'});
    await cast(r,lobby(r))
   elif r['state']=='race' and t=='input':
    seq=d.get('seq');
    if type(seq) is not int or seq<=p['seq']:continue
    p['seq']=seq;p['lastinput']=now;p['inp']={'a':clamp(number(d.get('a')),0,1),'b':clamp(number(d.get('b')),0,1),'s':clamp(number(d.get('s')),-1,1),'d':bool(d.get('d')),'n':bool(d.get('n'))};p['fire']=p['fire'] or bool(d.get('fire'))
   elif r['state']=='result' and t=='next' and uid==r['host'] and r['mode']=='prix' and r['series']<3 and sum(q['ws'] is not None for q in r['players'].values())>=2:
    r['players']={i:q for i,q in r['players'].items() if q['ws']};start(r);await cast(r,snapshot(r))
 finally:
  if r and uid in r['players']:
   if r['state']=='race':
    r['players'][uid]['ws']=None;r['players'][uid]['gone']=time.monotonic()
    if r['host']==uid:r['host']=next((q['id'] for q in r['players'].values() if q['ws']),uid)
   else:
    r['players'].pop(uid,None)
    if r['players']:
     if r['host']==uid:r['host']=next(iter(r['players']))
     if r['state']=='lobby':await cast(r,lobby(r))
   if not any(q['ws'] for q in r['players'].values()):r['empty']=time.monotonic()
 return ws

def install(app):app.router.add_get('/cabrocar/ws',handler);app.on_startup.append(startup);app.on_cleanup.append(cleanup)
