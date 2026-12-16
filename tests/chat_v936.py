import asyncio, os, sys, tempfile
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1]);sys.path.insert(0,os.getcwd())
from aiohttp import CookieJar,ClientSession
from aiohttp.test_utils import TestServer
async def main():
 with tempfile.TemporaryDirectory() as temp:
  os.environ['CABRO_DB']=str(Path(temp)/'test.sqlite');os.environ.pop('DATABASE_URL',None);os.environ.pop('RENDER',None)
  from server import app
  async with TestServer(app) as srv, ClientSession(cookie_jar=CookieJar(unsafe=True)) as a, ClientSession(cookie_jar=CookieJar(unsafe=True)) as b, ClientSession(cookie_jar=CookieJar(unsafe=True)) as c:
   async def call(s,act,d=None,status=200):
    u=srv.make_url('/api/'+act)
    async with (s.get(u) if d is None else s.post(u,json=d)) as r:
     j=await r.json();assert r.status==status,(act,r.status,j);return j
   for sess,n in [(a,'PlayerUno'),(b,'PlayerDos'),(c,'PlayerTres')]:await call(sess,'register',{'name':n,'password':'test-password'})
   await call(a,'chat-send',{'name':'PlayerDos','body':'No autorizado'},403)
   await call(a,'request',{'name':'PlayerDos'});await call(b,'accept',{'name':'PlayerUno'})
   await call(a,'chat-send',{'name':'PlayerDos','body':'<script>hola</script>'});assert (await call(b,'chat-unread'))['unread'][0]['count']==1
   assert (await call(b,'chat-read',{'name':'PlayerUno'}))['messages'][0]['body']=='<script>hola</script>'
   assert not (await call(b,'chat-unread'))['unread'];await call(b,'chat-send',{'name':'PlayerUno','body':'Hola!'})
   assert len((await call(a,'chat-read',{'name':'PlayerDos'}))['messages'])==2
   await call(c,'chat-read',{'name':'PlayerUno'},403);await call(a,'chat-send',{'name':'PlayerDos','body':'x'*501},400)
   await call(b,'block',{'name':'PlayerUno'});await call(a,'chat-send',{'name':'PlayerDos','body':'No'},403)
   print('PASS chat: friend-only, unread, read, reply, 500 char cap, blocking, third-party denial')
asyncio.run(main())
