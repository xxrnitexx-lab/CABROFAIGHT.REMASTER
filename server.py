"""CABROFAIGHT: authenticated two-player rooms and static site."""
import asyncio, json, os, secrets, time
from pathlib import Path
from aiohttp import web
from accounts import api, getuser, blocked
ROOT=Path(__file__).resolve().parent/'public'
ROOMS={}; PRESETS=[f'SALA{i:02d}' for i in range(1,13)]; ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; ACTIONS={'run','left','right','jump','down','guard','punch','kick','combo','special','ulti','tech1','tech2'}
async def send(ws,data):
    if ws and not ws.closed:
        try: await ws.send_json(data)
        except (ConnectionError, RuntimeError): pass
async def broadcast(room,data):
    await asyncio.gather(*(send(w,data) for w in room['players']))
async def ws_handler(request):
    user=getuser(request)
    if not user: return web.Response(status=401)
    uid=user["id"]
    ws=web.WebSocketResponse(heartbeat=20,max_msg_size=131072); await ws.prepare(request)
    room=None; code=None; seat=None; last=0; rate=0; second=time.monotonic()
    try:
        async for msg in ws:
            if msg.type!=web.WSMsgType.TEXT: continue
            now=time.monotonic()
            if now-second>=1: second=now;rate=0
            rate+=1
            if rate>100: continue
            try: d=json.loads(msg.data)
            except (ValueError,TypeError): continue
            if not isinstance(d,dict): continue
            t=d.get('type')
            if t in ('create','join','preset') and room is None:
                if t=='preset':
                    code=str(d.get('code','')).strip().upper()
                    if code not in PRESETS:
                        await send(ws,{'type':'error','message':'Sala no válida.'});continue
                if t=='create' or (t=='preset' and code not in ROOMS):
                    if len(ROOMS)>=100: await send(ws,{'type':'error','message':'Servidor lleno.'});continue
                    if t=='create':
                        code=''.join(secrets.choice(ALPHABET) for _ in range(6))
                        while code in ROOMS or code in PRESETS: code=''.join(secrets.choice(ALPHABET) for _ in range(6))
                    room={'players':[ws,None],'picks':[None,None],'started':False,'public':t=='preset' or bool(d.get('public',False)),'uids':[uid,None],'names':[user['name'],None]};ROOMS[code]=room;seat=0
                else:
                    code=str(d.get('code','')).strip().upper();r=ROOMS.get(code)
                    if not r or r['players'][1] is not None or r['started'] or uid in r['uids'] or blocked(uid,r['uids'][0]):
                        await send(ws,{'type':'error','message':'Sala inexistente, llena o ya iniciada.'});continue
                    room=r;room['players'][1]=ws;room['uids'][1]=uid;room['names'][1]=user['name'];seat=1
                await send(ws,{'type':'room','code':code,'seat':seat});await broadcast(room,{'type':'lobby','connected':sum(x is not None for x in room['players']),'picks':room['picks'],'names':room['names']})
            elif room is not None:
                if t=='ready' and not room['started']:
                    i=d.get('fighter');
                    if type(i) is not int or not 0<=i<15: continue
                    room['picks'][seat]=i
                    await broadcast(room,{'type':'lobby','connected':sum(x is not None for x in room['players']),'picks':room['picks'],'names':room['names']})
                    if all(x is not None for x in room['players']) and all(x is not None for x in room['picks']):
                        room['started']=True;await broadcast(room,{'type':'start','fighters':room['picks']})
                elif t=='input' and seat==1 and room['started']:
                    held=d.get('held',[]); actions=d.get('actions',[])
                    if not isinstance(held,list) or not isinstance(actions,list):continue
                    await send(room['players'][0],{'type':'input','held':[a for a in held[:12] if isinstance(a,str) and a in ACTIONS],'actions':[a for a in actions[:7] if isinstance(a,str) and a in ACTIONS-{'run','left','right','jump','down','guard'}]})
                elif t=='state' and seat==0 and room['started'] and now-last>=.019:
                    state=d.get('state')
                    if isinstance(state,dict):last=now;await send(room['players'][1],{'type':'state','state':state})
                elif t=='ping':await send(ws,{'type':'pong','sent':d.get('sent')})
    finally:
        if room is not None and ROOMS.get(code) is room:
            ROOMS.pop(code,None);other=room['players'][1-seat]
            if other: await send(other,{'type':'peer_left'});await other.close()
    return ws
async def index(request):return web.FileResponse(ROOT/'index.html',headers={'Cache-Control':'no-cache'})
app=web.Application(client_max_size=131072);app['rooms']=ROOMS;app['presets']=PRESETS;app.router.add_get('/api/{action}',api);app.router.add_post('/api/{action}',api);app.router.add_get('/',index);app.router.add_get('/index.html',index);app.router.add_get('/ws',ws_handler);app.router.add_static('/assets/',ROOT/'assets')
from cabrocar import install as install_cabrocar
install_cabrocar(app)
if __name__=='__main__':web.run_app(app,host=os.getenv('HOST','0.0.0.0'),port=int(os.getenv('PORT','8000')))
