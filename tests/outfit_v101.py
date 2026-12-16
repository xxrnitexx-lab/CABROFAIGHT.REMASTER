import asyncio, aiohttp, sys, os, subprocess, tempfile
from pathlib import Path
from aiohttp import CookieJar
os.chdir(Path(__file__).resolve().parents[1]); sys.path.insert(0,os.getcwd())
tmp=tempfile.TemporaryDirectory();os.environ['CABRO_DB']=str(Path(tmp.name)/'definition.sqlite3');os.environ.pop('DATABASE_URL',None);os.environ.pop('RENDER',None)
# Do not import avatars before users schema exists.
from accounts import get_avatar
from avatars import DEFAULT, validate, SKILL_DEFAULTS
assert validate({k:v for k,v in DEFAULT.items() if k not in SKILL_DEFAULTS})==DEFAULT
BASE='http://127.0.0.1:8878';env=dict(os.environ,PORT='8878',CABRO_DB=str(Path(tmp.name)/'test.sqlite3'))
async def wait(s):
 for _ in range(80):
  try:
   async with s.get(BASE) as r:
    if r.status==200:return
  except Exception:pass
  await asyncio.sleep(.1)
 raise RuntimeError('server not ready')
async def recv(w,kind):
 for _ in range(20):
  j=await asyncio.wait_for(w.receive_json(),4)
  if j['type']==kind:return j
 raise RuntimeError(kind)
def start():return subprocess.Popen([sys.executable,'server.py'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
async def main():
 p=start(); a1=dict(DEFAULT,name='Luchador Uno',faceScan={'palette':['#f0c199','#49352b'],'pixels':'21'*960},height=190,hair='quiff',shirt='cofy',techA='robles:1',techB='edgar:2',specialSource='chamo',ultiSource='simio');a2=dict(DEFAULT,name='Luchador Dos',faceScan={'palette':['#ad8865','#29202a'],'pixels':'12'*960},skin='deep',pants='damian',hair='locs',techA='cofy:1',techB='mati:0',specialSource='jaque',ultiSource='edgar')
 a1['outfitScan']={'shirt':{'palette':['#aabbcc','#223344'],'pixels':'12'*768},'pants':{'palette':['#334455'],'pixels':'1'*1536}};a2['outfitScan']={'shoes':{'palette':['#111111'],'pixels':'1'*1536}}
 try:
  async with aiohttp.ClientSession(cookie_jar=CookieJar(unsafe=True)) as a,aiohttp.ClientSession(cookie_jar=CookieJar(unsafe=True)) as b,aiohttp.ClientSession() as guest:
   await wait(a)
   async with guest.get(BASE+'/api/avatar') as r:assert r.status==401
   for s,n,d in [(a,'JugadorUno',a1),(b,'JugadorDos',a2)]:
    async with s.post(BASE+'/api/register',json={'name':n,'password':'test-password'}) as r:assert r.status==200
    async with s.get(BASE+'/api/avatar') as r:assert (await r.json())['avatar'] is None
    async with s.post(BASE+'/api/avatar',json={'avatar':dict(d,outfitScan={'shirt':{'palette':['#000000'],'pixels':'f'*1536}})}) as r:assert r.status==400
    async with s.post(BASE+'/api/avatar',json={'avatar':dict(d,height=500)}) as r:assert r.status==400
    async with s.post(BASE+'/api/avatar',json={'avatar':dict(d,techA='cofy:0',techB='cofy:1')}) as r:assert r.status==400
    async with s.post(BASE+'/api/avatar',json={'avatar':dict(d,techA='robles:2')}) as r:assert r.status==400
    async with s.post(BASE+'/api/avatar',json={'avatar':dict(d,ultiSource='vertex')}) as r:assert r.status==400
    async with s.post(BASE+'/api/avatar',json={'avatar':d}) as r:assert (await r.json())['avatar']==d
   p.terminate();p.wait();p=start();await wait(a)
   for s,d in [(a,a1),(b,a2)]:
    async with s.get(BASE+'/api/avatar') as r:assert (await r.json())['avatar']==d
   wa=await a.ws_connect(BASE+'/ws');wb=await b.ws_connect(BASE+'/ws')
   await wa.send_json({'type':'preset','code':'SALA07'});await recv(wa,'room');await recv(wa,'lobby')
   await wb.send_json({'type':'preset','code':'SALA07'});await recv(wb,'room');await recv(wb,'lobby');await recv(wa,'lobby')
   await wa.send_json({'type':'pick','fighter':15,'costume':'main','avatar':a2});await recv(wa,'lobby');assert (await recv(wb,'lobby'))['avatars']==[a1,None]
   await wb.send_json({'type':'pick','fighter':15,'costume':'main'});assert (await recv(wa,'lobby'))['avatars']==[a1,a2];await recv(wb,'lobby')
   await wa.send_json({'type':'ready','fighter':15,'costume':'main'});await recv(wa,'lobby');await recv(wb,'lobby');await wb.send_json({'type':'ready','fighter':15,'costume':'main'});st=await recv(wa,'start');assert st['avatars']==[a1,a2] and st['fighters']==[15,15];assert (await recv(wb,'start'))==st
   await wa.close();await wb.close();print('PASS loadout validation, old avatar migration, two distinct loadouts after restart, authoritative room selection and match start')
 finally:p.terminate();p.wait()
asyncio.run(main())
