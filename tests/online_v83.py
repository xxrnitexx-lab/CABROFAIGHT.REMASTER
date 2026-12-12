import asyncio, aiohttp, sys, os, subprocess, tempfile, time
from aiohttp import CookieJar
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
tmp=tempfile.TemporaryDirectory()
BASE='http://127.0.0.1:8877'; env=dict(os.environ,PORT='8877',CABRO_DB=str(Path(tmp.name)/'test.sqlite3'));env.pop('RENDER',None);env.pop('DATABASE_URL',None)
for s in ('','-wal','-shm'):
 try:os.unlink(env['CABRO_DB']+s)
 except:pass
async def wait(s):
 for _ in range(60):
  try:
   async with s.get(BASE) as r:
    if r.status==200:return
  except:pass
  await asyncio.sleep(.15)
 raise Exception('server not ready')
async def receive(w,kind):
 for _ in range(25):
  j=await asyncio.wait_for(w.receive_json(),4)
  if j['type']==kind:return j
 raise Exception(kind)
async def main():
 p=subprocess.Popen([sys.executable,'server.py'],env=env,stdout=subprocess.DEVNULL,stderr=open(Path(tmp.name)/'server.log','w'))
 try:
  async with aiohttp.ClientSession(cookie_jar=CookieJar(unsafe=True)) as a,aiohttp.ClientSession(cookie_jar=CookieJar(unsafe=True)) as b:
   await wait(a)
   for s,n in [(a,'MatteoTest'),(b,'RivalTest')]:
    async with s.post(BASE+'/api/register',json={'name':n,'password':'test-password'}) as r:assert r.status==200,await r.text()
   async with a.post(BASE+'/api/request',json={'name':'RivalTest'}) as r:assert r.status==200
   async with b.post(BASE+'/api/accept',json={'name':'MatteoTest'}) as r:assert r.status==200
   p.terminate();p.wait();p=subprocess.Popen([sys.executable,'server.py'],env=env,stdout=subprocess.DEVNULL,stderr=open(Path(tmp.name)/'server.log','a'));await wait(a)
   for s,n in [(a,'MatteoTest'),(b,'RivalTest')]:
    async with s.get(BASE+'/api/me') as r:assert (await r.json())['user']['name']==n
   async with a.get(BASE+'/api/social') as r:assert (await r.json())['friends'][0]['name']=='RivalTest'
   print('PASS accounts, cookie and friends after full server restart')
   wa=await a.ws_connect(BASE+'/ws');wb=await b.ws_connect(BASE+'/ws')
   await wa.send_json({'type':'preset','code':'SALA07'});assert (await receive(wa,'room'))['seat']==0;await receive(wa,'lobby')
   await wb.send_json({'type':'preset','code':'SALA07'});assert (await receive(wb,'room'))['seat']==1;await receive(wb,'lobby');await receive(wa,'lobby')
   await wa.send_json({'type':'pick','fighter':0,'costume':'alternate'});await receive(wa,'lobby');assert (await receive(wb,'lobby'))['costumes'][0]=='alternate'
   await wb.send_json({'type':'pick','fighter':0,'costume':'main'});assert (await receive(wa,'lobby'))['picks']==[0,0];await receive(wb,'lobby')
   await wa.send_json({'type':'ready','fighter':0,'costume':'alternate'});await receive(wa,'lobby');await receive(wb,'lobby');await wb.send_json({'type':'ready','fighter':0,'costume':'main'});st=await receive(wa,'start');assert st['costumes']==['alternate','main'];assert (await receive(wb,'start'))==st
   await wa.send_json({'type':'state','match':st['match'],'state':{'phase':'fight','x':1}});assert (await receive(wb,'state'))['state']['x']==1
   await wb.close();assert (await receive(wa,'lobby'))['online']==[True,False]
   wb=await b.ws_connect(BASE+'/ws');await wb.send_json({'type':'resume','code':'SALA07','resumeMatch':True});assert (await receive(wb,'room'))['seat']==1;assert (await receive(wb,'lobby'))['started'];assert (await receive(wb,'state'))['state']['x']==1;await receive(wa,'lobby')
   await asyncio.sleep(.03);await wa.send_json({'type':'state','match':st['match'],'state':{'phase':'result'}});await receive(wb,'state');await wb.send_json({'type':'return_lobby'});await receive(wa,'return_lobby');await receive(wb,'return_lobby');assert not (await receive(wa,'lobby'))['started'];assert (await receive(wb,'lobby'))['names']==['MatteoTest','RivalTest']
   await wa.send_json({'type':'ready','fighter':1,'costume':'main'});await receive(wa,'lobby');await receive(wb,'lobby');await wb.send_json({'type':'ready','fighter':8,'costume':'alternate'});assert (await receive(wa,'start'))['match']==2;await receive(wb,'start')
   await wa.send_json({'type':'leave'});await receive(wb,'return_lobby');assert (await receive(wb,'room'))['seat']==0;assert (await receive(wb,'lobby'))['names']==['RivalTest',None];await wb.close()
   print('PASS Sala 7, live picks, independent costumes, disconnect/reconnect, result, rematch, host departure')
 finally:p.terminate();p.wait()
asyncio.run(main())
