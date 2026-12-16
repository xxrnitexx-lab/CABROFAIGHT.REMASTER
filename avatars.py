"""One private editable fighter per account; only validated appearance is shared in rooms."""
import json, re
from database import db
OUTFITS=('base','alexis','arce','chamo','cofy','damian','diego','edgar','joaquin','mati','matteo','oya','robles','simio')
FIGHTERS=('matteo','joaquin','damian','robles','mati','simio','oya','jjc','cofy','alexis','arce','chamo','diego','jaque','edgar')
TECHNIQUES=tuple(f'{fid}:{slot}' for fid in FIGHTERS for slot in range(2 if fid=='robles' else 3))
SKILL_DEFAULTS={'techA':'matteo:0','techB':'joaquin:1','specialSource':'matteo','ultiSource':'matteo'}
CHOICES={**{'techA':TECHNIQUES,'techB':TECHNIQUES,'specialSource':FIGHTERS,'ultiSource':FIGHTERS},'eyes':('none','normal','wide','narrow','round','almond','sleepy'),'nose':('none','small','straight','wide','round','pointed'),'hair':('short','curly','waves','spikes','fade','long','bald','sidepart','buzz','frenchcrop','texturedcrop','middlepart','mullet','slickback','quiff','afro','tightcurly','braids','locs','bun','ponytail','undercut'),'hairColor':('black','brown','blond','red','gray','blue'),'skin':('ivory','light','warm','tan','brown','deep'),'eyeColor':('brown','black','green','blue','hazel','gray'),'ears':('small','normal','large','pointed'),'brows':('none','straight','thick','arched','thin','angled'),'mouth':('none','neutral','smile','serious','grin','smirk'),'shirt':OUTFITS+('street_black','street_white','street_graphic','street_hoodie','street_varsity'), 'pants':OUTFITS+('baggy_blue','baggy_black','baggy_light','cargo_olive'), 'shoes':OUTFITS+('street_sneakers','street_slides','street_sandals'), 'hat':('none','straw','pot','cap_black','cap_red','beanie_black','beanie_gray'), 'chain':('none','gold','silver','pendant')}
DEFAULT={'name':'Mi luchador','height':175,'weight':70,'muscle':45,**{k:v[0] for k,v in CHOICES.items()},'shirt':'base','pants':'base','shoes':'base','skin':'light','hair':'bald','mouth':'none','faceScan':None,'outfitScan':None,**SKILL_DEFAULTS}
db.execute('CREATE TABLE IF NOT EXISTS custom_fighters(uid TEXT PRIMARY KEY REFERENCES users(id), appearance TEXT NOT NULL)');db.commit()
def validate(d):
 if not isinstance(d,dict):raise ValueError('Diseño incompleto o inválido.')
 d={**SKILL_DEFAULTS,'chain':'none','faceScan':None,'outfitScan':None,**d}
 if set(d)!=set(DEFAULT):raise ValueError('Diseño incompleto o inválido.')
 name=d['name']
 if not isinstance(name,str) or not re.fullmatch(r'[\w .-]{2,24}',name,flags=re.UNICODE) or name!=name.strip():raise ValueError('Nombre de luchador: 2–24 letras, números o espacios.')
 for k,v in CHOICES.items():
  if d[k] not in v:raise ValueError('Opción no válida: '+k)
 if d['techA'].split(':')[0]==d['techB'].split(':')[0]:raise ValueError('Las dos técnicas deben pertenecer a personajes diferentes.')
 for k,lo,hi in [('height',140,205),('weight',40,120),('muscle',0,100)]:
  if type(d[k]) is not int or not lo<=d[k]<=hi:raise ValueError('Proporción no válida: '+k)
 f=d['faceScan']
 if f is not None:
  if not isinstance(f,dict) or set(f)!={'palette','pixels'}:raise ValueError('Sprite facial inválido.')
  pal=f['palette'];pix=f['pixels']
  if not isinstance(pal,list) or not 1<=len(pal)<=15 or any(not isinstance(c,str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',c) for c in pal):raise ValueError('Paleta facial inválida.')
  if not isinstance(pix,str) or not re.fullmatch(r'[0-9a-f]{1920}',pix) or any(int(c,16)>len(pal) for c in pix):raise ValueError('Píxeles faciales inválidos.')
 outfit=d['outfitScan']
 if outfit is not None:
  if not isinstance(outfit,dict) or not outfit or not set(outfit)<= {'shirt','pants','shoes'}:raise ValueError('Ropa escaneada inválida.')
  for piece,v in outfit.items():
   if not isinstance(v,dict) or set(v)!={'palette','pixels'}:raise ValueError('Textura de ropa inválida.')
   pal,pix=v['palette'],v['pixels']
   if not isinstance(pal,list) or not 1<=len(pal)<=15 or any(not isinstance(c,str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',c) for c in pal):raise ValueError('Paleta de ropa inválida.')
   if not isinstance(pix,str) or not re.fullmatch(r'[1-9a-f]{1536}',pix) or any(int(c,16)>len(pal) for c in pix):raise ValueError('Píxeles de ropa inválidos.')
 return dict(d)
def get_avatar(uid):
 row=db.execute('SELECT appearance FROM custom_fighters WHERE uid=?',(uid,)).fetchone()
 if not row:return None
 d=json.loads(row['appearance']);d.setdefault('mouth','neutral') # compatibility with v8.4
 return validate(d)
def save_avatar(uid,d):
 d=validate(d);db.execute('INSERT INTO custom_fighters(uid,appearance) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET appearance=excluded.appearance',(uid,json.dumps(d,ensure_ascii=False)));db.commit();return d
