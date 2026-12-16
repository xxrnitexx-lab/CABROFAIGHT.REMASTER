import asyncio, aiohttp, sys, os, subprocess, tempfile
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1]);sys.path.insert(0,os.getcwd())
tmp=tempfile.TemporaryDirectory();os.environ['CABRO_DB']=str(Path(tmp.name)/'definition.sqlite3');os.environ.pop('DATABASE_URL',None);os.environ.pop('RENDER',None)
import accounts
from avatars import DEFAULT, APPEARANCE_KEYS
BASE='http://127.0.0.1:8879';env=dict(os.environ,PORT='8879',CABRO_DB=str(Path(tmp.name)/'test.sqlite3'))
def start():return subprocess.Popen([sys.executable,'server.py'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
async def wait(s):
 for _ in range(100):
  try:
   async with s.get(BASE) as r:
    if r.status==200:return
  except Exception:pass
  await asyncio.sleep(.1)
 raise RuntimeError('server unavailable')
async def post(s,path,d,code=200):
 async with s.post(BASE+'/api/'+path,json=d) as r:
  j=await r.json();assert r.status==code,(r.status,j);return j
async def get(s,path):
 async with s.get(BASE+'/api/'+path) as r:assert r.status==200;return await r.json()
async def main():
 p=start()
 try:
  async with aiohttp.ClientSession(cookie_jar=aiohttp.CookieJar(unsafe=True)) as a,aiohttp.ClientSession(cookie_jar=aiohttp.CookieJar(unsafe=True)) as b:
   await wait(a)
   for s,n in [(a,'EstudioUno'),(b,'EstudioDos')]:await post(s,'register',{'name':n,'password':'test-password'})
   layer={'palette':['#42302b','#987654'],'pixels':'0120'*480,'x':2,'y':-3,'scale':100,'rotation':15,'contrast':115}
   one=dict(DEFAULT,name='Primero',layers={'hair':layer,'shirt':layer},phrases={'ulti':'Mi poder','victory':'Victoria'},voice='deep')
   two=dict(DEFAULT,name='Segundo',phrases={'intro':'Hola'},voice='hero')
   await post(a,'avatar',{'avatar':one})
   piece=(await post(a,'library',{'action':'save','kind':'piece','name':'Cabello','payload':{'part':'hair','layer':layer}}))['id']
   outfit=(await post(a,'library',{'action':'save','kind':'outfit','name':'Conjunto','payload':{k:one[k] for k in APPEARANCE_KEYS}}))['id']
   fid=(await post(a,'library',{'action':'save','kind':'fighter','name':'Primero','payload':one}))['id']
   await post(a,'library',{'action':'save','kind':'fighter','name':'Segundo','payload':two})
   await post(a,'avatar',{'avatar':two})
   await post(b,'library',{'action':'get','id':piece},400);await post(b,'library',{'action':'activate','id':fid},400);await post(b,'library',{'action':'delete','id':fid},400)
   assert (await get(b,'library'))['items']==[]
   await post(a,'avatar',{'avatar':dict(one,phrases={'ulti':'x'*101})},400)
   await post(a,'avatar',{'avatar':dict(one,layers={'hair':dict(layer,pixels='f'*1920)})},400)
   p.terminate();p.wait();p=start();await wait(a)
   assert (await get(a,'avatar'))['avatar']==two
   assert len((await get(a,'library'))['items'])==4
   assert (await post(a,'library',{'action':'get','id':piece}))['item']['payload']['layer']==layer
   assert (await post(a,'library',{'action':'get','id':outfit}))['item']['payload']['layers']==one['layers']
   assert (await post(a,'library',{'action':'activate','id':fid}))['avatar']==one
   assert (await get(a,'avatar'))['avatar']==one
   await post(a,'library',{'action':'delete','id':piece});assert (await get(a,'avatar'))['avatar']==one
   print('PASS private recuts, outfits, fighter snapshots, phrase validation, cross-account isolation, restart, activation and deletion independent of active design')
 finally:p.terminate();p.wait()
asyncio.run(main())
