import asyncio,aiohttp,os,sys,tempfile,subprocess
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1]);sys.path.insert(0,os.getcwd())
from aiohttp import CookieJar
BASE='http://127.0.0.1:8891'
async def recv(w,t):
 for _ in range(80):
  d=await asyncio.wait_for(w.receive_json(),5)
  if d['type']==t:return d
 raise AssertionError(t)
async def main():
 with tempfile.TemporaryDirectory() as tmp:
  env=dict(os.environ,PORT='8891',CABRO_DB=tmp+'/test.sqlite');env.pop('DATABASE_URL',None);env.pop('RENDER',None)
  p=subprocess.Popen([sys.executable,'server.py'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  clients=[];ws=[]
  try:
   for i in range(8):clients.append(aiohttp.ClientSession(cookie_jar=CookieJar(unsafe=True)))
   for i in range(100):
    try:
     async with clients[0].get(BASE) as r:
      if r.status==200:break
    except Exception:pass
    await asyncio.sleep(.1)
   async def call(i,a,d=None):
    s=clients[i];r=await (s.get(BASE+'/api/'+a) if d is None else s.post(BASE+'/api/'+a,json=d));j=await r.json();assert r.status==200,(a,j);return j
   # Registration rate is 8/minute per IP; eight accounts is the precise maximum needed.
   for i in range(8):await call(i,'register',{'name':f'Player{i}','password':'testpassword'})
   await call(0,'request',{'name':'Player1'});await call(1,'accept',{'name':'Player0'})
   for n in (2,3,4):
    ws=[]
    for i in range(2*n):
     w=await clients[i].ws_connect(BASE+'/teams/ws');ws.append(w)
     await w.send_json({'type':'create','size':n,'stage':7} if i==0 else {'type':'join','code':code,'side':0 if i<n else 1});r=await recv(w,'room');code=r['code'];assert r['seat']==i;await recv(w,'lobby')
     if i==0:
      await call(0,'invite',{'name':'Player1','code':code});inv=(await call(1,'invitations'))['invites'][0];assert (await call(1,'invite-accept',{'id':inv['id']}))['team']
    assert not (await call(1,'invitations'))['invites']
    for i,w in enumerate(ws):await w.send_json({'type':'pick','fighter':i,'ready':True})
    for w in ws:
     d=await recv(w,'start');assert d['lobby']['size']==n and len(d['lobby']['slots'])==2*n and d['lobby']['stage']==7
    await ws[-1].send_json({'type':'input','held':['right','fake'],'actions':['punch'],'match':1});d=await recv(ws[0],'input');assert d['seat']==2*n-1 and d['held']==['right']
    await ws[0].send_json({'type':'state','match':1,'state':{'fighters':[{}]*(n*2),'phase':'fight'}});assert (await recv(ws[-1],'state'))['state']['phase']=='fight'
    await ws[-1].close();w=await clients[2*n-1].ws_connect(BASE+'/teams/ws');ws[-1]=w;await w.send_json({'type':'join','code':code,'resume':True});assert (await recv(w,'room'))['seat']==2*n-1;await recv(w,'start');await recv(w,'state')
    await asyncio.sleep(.04);await ws[0].send_json({'type':'state','match':1,'state':{'fighters':[{}]*(n*2),'phase':'result'}});await recv(ws[-1],'state');await ws[-1].send_json({'type':'return'});await recv(ws[0],'return');
    for w in ws:await w.send_json({'type':'leave'});await w.close()
    print(f'PASS {n}v{n}: authenticated seats, invitation, start, input/state, reconnect, return')
  finally:
   for w in ws:await w.close()
   for c in clients:await c.close()
   p.terminate();p.wait()
asyncio.run(main())
