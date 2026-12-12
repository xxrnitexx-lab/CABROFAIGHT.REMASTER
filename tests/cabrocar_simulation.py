import os, tempfile
os.environ["CABRO_DB"]=str(__import__("pathlib").Path(tempfile.mkdtemp()) / "test.sqlite3")
import sys, time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import cabrocar as c
for mode,n in [('classic',2),('team',4),('chaos',8),('elimination',2),('prix',2)]:
 r={'players':{str(i):{'id':f'{mode}{i}','name':f'P{i}','car':i%4,'color':'#25ffff','vote':i%6,'ws':True} for i in range(n)},'mode':mode,'laps':1,'series':0,'scores':{},'state':'lobby'}
 # keys must be actual player ids
 r['players']={p['id']:p for p in r['players'].values()};c.start(r)
 for step in range(20000):
  for p in r['players'].values():
   p['lastinput']=time.monotonic();p['inp']={'a':1,'s':c.clamp(c.curve(r['track'],r['seed'],p['z']%r['length'])*p['v']/105/1.25-p['x']*.4,-1,1)};p['fire']=bool(p['item'])
  c.tick(r)
  if r['state']=='result':break
 assert r['state']=='result',mode;assert len(r['result'])==n;assert sum(x['points'] for x in r['result'])>0,mode
 print(mode, n, 'finish simulation', round(r['t'],1),[(x['dnf'],x['points']) for x in r['result']])
print('PASS')
