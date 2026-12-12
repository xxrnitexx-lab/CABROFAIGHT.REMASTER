"""Authenticated rooms: stable seats, live selections, reconnect and rematches."""
import asyncio, json, os, secrets, time
from pathlib import Path
from aiohttp import web
from accounts import api, getuser, blocked, db
from avatars import get_avatar
ROOT=Path(__file__).resolve().parent/'public'
ROOMS={}; PRESETS=[f'SALA{i:02d}' for i in range(1,13)]; ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
ACTIONS={'run','left','right','jump','down','guard','punch','kick','combo','special','ulti','tech1','tech2'}
ROSTER=['matteo','joaquin','damian','robles','mati','simio','oya','jjc','cofy','alexis','arce','chamo','diego','jaque','edgar']
ALTERNATES={i for i,n in enumerate(ROSTER) if n not in ('jjc','jaque')}
CUSTOM=len(ROSTER)
GRACE=90
async def send(ws,data):
    if ws and not ws.closed:
        try: await asyncio.wait_for(ws.send_json(data),3)
        except (ConnectionError,RuntimeError,asyncio.TimeoutError): pass
async def broadcast(r,data):await asyncio.gather(*(send(w,data) for w in r['players']))
def online(r):return [bool(w and not w.closed) for w in r['players']]
def lobby(r):return {'type':'lobby','connected':sum(online(r)),'online':online(r),'picks':r['picks'],'costumes':r['costumes'],'avatars':r['avatars'],'ready':r['ready'],'names':r['names'],'started':r['started'],'match':r['match']}
def reset(r):r.update(started=False,ready=[False,False],state=None)
async def remove(code,r,uid,ws=None):
    if ROOMS.get(code) is not r or uid not in r['uids']:return
    i=r['uids'].index(uid)
    if ws is not None and r['players'][i] is not ws:return
    for key in ('players','uids','names','picks','gone','avatars'):r[key][i]=None
    r['costumes'][i]='main';reset(r)
    if not any(r['uids']):ROOMS.pop(code,None);return
    if not r['uids'][0]:
        for key in ('players','uids','names','picks','gone','costumes','avatars'):
            r[key].reverse()
    await broadcast(r,{'type':'return_lobby','reason':'El otro jugador salió. La sala sigue abierta.'})
    for i,w in enumerate(r['players']):await send(w,{'type':'room','code':code,'seat':i})
    await broadcast(r,lobby(r))
async def expire(code,r,uid,deadline):
    await asyncio.sleep(GRACE)
    if ROOMS.get(code) is r and uid in r['uids']:
        i=r['uids'].index(uid)
        if r['players'][i] is None and r['gone'][i]==deadline:await remove(code,r,uid)
async def ws_handler(request):
    user=getuser(request)
    if not user:return web.Response(status=401)
    origin=request.headers.get('Origin');scheme='https' if request.secure or request.headers.get('X-Forwarded-Proto')=='https' else 'http'
    if origin and origin!=scheme+'://'+request.host:return web.Response(status=403)
    uid=user['id'];ws=web.WebSocketResponse(heartbeat=25,max_msg_size=262144);await ws.prepare(request)
    room=None;code=None;last=0;rate=0;second=time.monotonic()
    try:
        async for msg in ws:
            if msg.type!=web.WSMsgType.TEXT:continue
            now=time.monotonic()
            if now-second>=1:second=now;rate=0
            rate+=1
            if rate>120:continue
            try:d=json.loads(msg.data)
            except (ValueError,TypeError):continue
            if not isinstance(d,dict):continue
            t=d.get('type')
            if t=='ping':await send(ws,{'type':'pong','sent':d.get('sent')});continue
            if t in ('create','join','preset','resume') and room is None:
                code=str(d.get('code','')).strip().upper()
                r=ROOMS.get(code)
                if t=='preset' and code not in PRESETS:
                    await send(ws,{'type':'error','message':'Sala no válida.'});continue
                # A new tab or network reconnect may reclaim only its authenticated seat.
                if r and uid in r['uids'] and t!='create':
                    room=r;i=r['uids'].index(uid);old=r['players'][i];r['players'][i]=ws;r['gone'][i]=None
                    if old and old is not ws:await old.close()
                    if r['started'] and not d.get('resumeMatch'):
                        reset(r);await broadcast(r,{'type':'return_lobby','reason':'Un jugador recargó la página. Pueden iniciar otra partida.'})
                    await send(ws,{'type':'room','code':code,'seat':i});await broadcast(r,lobby(r))
                    if r['started'] and i==1 and r['state']:await send(ws,{'type':'state','state':r['state']})
                    continue
                if t=='resume':await send(ws,{'type':'error','message':'La reserva de sala terminó. Elige otra sala.','expired':True});continue
                if t=='create' or (t=='preset' and not r):
                    if len(ROOMS)>=100:await send(ws,{'type':'error','message':'Servidor lleno.'});continue
                    if t=='create':
                        code=''.join(secrets.choice(ALPHABET) for _ in range(6))
                        while code in ROOMS or code in PRESETS:code=''.join(secrets.choice(ALPHABET) for _ in range(6))
                    room={'players':[ws,None],'picks':[0,None],'costumes':['main','main'],'avatars':[None,None],'ready':[False,False],'started':False,'public':t=='preset' or bool(d.get('public')),'uids':[uid,None],'names':[user['name'],None],'gone':[None,None],'match':0,'state':None};ROOMS[code]=room;i=0
                else:
                    if not r or r['uids'][1] is not None or r['started'] or blocked(uid,r['uids'][0]):
                        await send(ws,{'type':'error','message':'Sala inexistente, llena o no disponible.'});continue
                    room=r;i=1;r['players'][1]=ws;r['uids'][1]=uid;r['names'][1]=user['name'];r['picks'][1]=0;r['avatars'][1]=None;r['costumes'][1]='main';r['ready'][1]=False
                db.execute('DELETE FROM invites WHERE dst=? AND code=? AND src=?',(uid,code,room['uids'][0]));db.commit();await send(ws,{'type':'room','code':code,'seat':i});await broadcast(room,lobby(room));continue
            if room is None or ROOMS.get(code) is not room or uid not in room['uids']:continue
            i=room['uids'].index(uid)
            if room['players'][i] is not ws:continue
            if t=='leave':await remove(code,room,uid,ws);room=None;break
            if t in ('pick','ready') and not room['started']:
                pick=d.get('fighter');cost=d.get('costume','main')
                if type(pick) is not int or not 0<=pick<=CUSTOM or cost not in ('main','alternate') or (cost=='alternate' and pick not in ALTERNATES):continue
                avatar=get_avatar(uid) if pick==CUSTOM else None
                if pick==CUSTOM and not avatar:
                    await send(ws,{'type':'error','message':'Primero guarda tu luchador personalizado.'});continue
                room['avatars'][i]=avatar
                room['picks'][i]=pick;room['costumes'][i]=cost;room['ready'][i]=t=='ready' and d.get('ready',True) is True
                if all(online(room)) and all(room['ready']):
                    room['started']=True;room['match']+=1;room['state']=None
                    await broadcast(room,{'type':'start','fighters':room['picks'],'costumes':room['costumes'],'avatars':room['avatars'],'match':room['match']})
                else:await broadcast(room,lobby(room))
            elif t=='return_lobby' and room['started']:
                if (room['state'] or {}).get('phase')=='result':
                    reset(room);await broadcast(room,{'type':'return_lobby','reason':'Elige tu personaje para la siguiente partida.'});await broadcast(room,lobby(room))
            elif t=='input' and i==1 and room['started'] and all(online(room)):
                held=d.get('held',[]);actions=d.get('actions',[])
                if isinstance(held,list) and isinstance(actions,list):await send(room['players'][0],{'type':'input','held':[a for a in held[:12] if isinstance(a,str) and a in ACTIONS],'actions':[a for a in actions[:7] if isinstance(a,str) and a in ACTIONS-{'run','left','right','jump','down','guard'}]})
            elif t=='state' and i==0 and room['started'] and now-last>=.019:
                state=d.get('state')
                if isinstance(state,dict) and d.get('match')==room['match']:
                    last=now;room['state']=state;await send(room['players'][1],{'type':'state','state':state})
    finally:
        if room is not None and ROOMS.get(code) is room and uid in room['uids']:
            i=room['uids'].index(uid)
            if room['players'][i] is ws:
                room['players'][i]=None;deadline=time.monotonic()+GRACE;room['gone'][i]=deadline
                if not room['started']:room['ready'][i]=False
                await broadcast(room,lobby(room));asyncio.create_task(expire(code,room,uid,deadline))
    return ws
async def index(request):return web.FileResponse(ROOT/'index.html',headers={'Cache-Control':'no-cache'})
app=web.Application(client_max_size=262144);app['rooms']=ROOMS;app['presets']=PRESETS;app.router.add_get('/api/{action}',api);app.router.add_post('/api/{action}',api);app.router.add_get('/',index);app.router.add_get('/index.html',index);app.router.add_get('/ws',ws_handler);app.router.add_static('/assets/',ROOT/'assets')
from cabrocar import install as install_cabrocar
install_cabrocar(app)
from teams import install as install_teams
install_teams(app)
if __name__=='__main__':web.run_app(app,host=os.getenv('HOST','0.0.0.0'),port=int(os.getenv('PORT','8000')))
