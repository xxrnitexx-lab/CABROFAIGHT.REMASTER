"""One private editable fighter per account; only validated appearance is shared in rooms."""
import json, re
from database import db
OUTFITS=('base','alexis','arce','chamo','cofy','damian','diego','edgar','joaquin','mati','matteo','oya','robles','simio')
FIGHTERS=('matteo','joaquin','damian','robles','mati','simio','oya','jjc','cofy','alexis','arce','chamo','diego','jaque','edgar')
TECHNIQUES=tuple(f'{fid}:{slot}' for fid in FIGHTERS for slot in range(2 if fid=='robles' else 3))
SKILL_DEFAULTS={'techA':'matteo:0','techB':'joaquin:1','specialSource':'matteo','ultiSource':'matteo'}
CHOICES={**{'techA':TECHNIQUES,'techB':TECHNIQUES,'specialSource':FIGHTERS,'ultiSource':FIGHTERS},'eyes':('none','normal','wide','narrow','round','almond','sleepy'),'nose':('none','small','straight','wide','round','pointed'),'hair':('short','curly','waves','spikes','fade','long','bald','sidepart','buzz','frenchcrop','texturedcrop','middlepart','mullet','slickback','quiff','afro','tightcurly','braids','locs','bun','ponytail','undercut'),'hairColor':('black','brown','blond','red','gray','blue'),'skin':('ivory','light','warm','tan','brown','deep'),'eyeColor':('brown','black','green','blue','hazel','gray'),'ears':('small','normal','large','pointed'),'brows':('none','straight','thick','arched','thin','angled'),'mouth':('none','neutral','smile','serious','grin','smirk'),'shirt':OUTFITS+('street_black','street_white','street_graphic','street_hoodie','street_varsity'), 'pants':OUTFITS+('baggy_blue','baggy_black','baggy_light','cargo_olive'), 'shoes':OUTFITS+('street_sneakers','street_slides','street_sandals'), 'hat':('none','straw','pot','cap_black','cap_red','beanie_black','beanie_gray'), 'chain':('none','gold','silver','pendant')}
DEFAULT={'name':'Mi luchador','height':175,'weight':70,'muscle':45,**{k:v[0] for k,v in CHOICES.items()},'shirt':'base','pants':'base','shoes':'base','skin':'light','hair':'bald','mouth':'none','faceScan':None,'outfitScan':None,'layers':{},'phrases':{},'voice':'natural',**SKILL_DEFAULTS}
db.execute('CREATE TABLE IF NOT EXISTS custom_fighters(uid TEXT PRIMARY KEY REFERENCES users(id), appearance TEXT NOT NULL)');db.commit()
LAYER_TYPES=('face','hair','eyes','brows','nose','mouth','ears','hat','chain','shirt','pants','shoes')
PHRASE_TYPES=('intro','special','ulti','victory','defeat')
def validate_layer(v):
 if not isinstance(v,dict) or set(v)!={'palette','pixels','x','y','scale','rotation','contrast'}:raise ValueError('Recorte inválido.')
 pal,pix=v['palette'],v['pixels']
 if not isinstance(pal,list) or not 1<=len(pal)<=15 or any(not isinstance(c,str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',c) for c in pal):raise ValueError('Paleta inválida.')
 if not isinstance(pix,str) or not re.fullmatch(r'[0-9a-f]{1920}',pix) or not any(c!='0' for c in pix) or any(int(c,16)>len(pal) for c in pix):raise ValueError('Píxeles inválidos.')
 for k,lo,hi in [('x',-100,100),('y',-100,100),('scale',30,200),('rotation',-180,180),('contrast',50,180)]:
  if type(v[k]) is not int or not lo<=v[k]<=hi:raise ValueError('Ajuste inválido: '+k)
 return v
def validate(d):
 if not isinstance(d,dict):raise ValueError('Diseño incompleto o inválido.')
 d={**SKILL_DEFAULTS,'chain':'none','faceScan':None,'outfitScan':None,'layers':{},'phrases':{},'voice':'natural',**d}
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
   if not isinstance(pix,str) or not re.fullmatch(r'[0-9a-f]{1536}',pix) or any(int(c,16)>len(pal) for c in pix):raise ValueError('Píxeles de ropa inválidos.')
 layers=d['layers']
 if not isinstance(layers,dict) or not set(layers)<=set(LAYER_TYPES):raise ValueError('Capas inválidas.')
 for k,v in layers.items():validate_layer(v)
 phrases=d['phrases']
 if not isinstance(phrases,dict) or not set(phrases)<=set(PHRASE_TYPES):raise ValueError('Frases inválidas.')
 for v in phrases.values():
  if not isinstance(v,str) or len(v)>100 or any(ord(c)<32 or ord(c)==127 for c in v):raise ValueError('Frase inválida (máximo 100 caracteres).')
 if d['voice'] not in ('natural','deep','hero','young','robot','mystery'):raise ValueError('Voz inválida.')
 return dict(d)
def get_avatar(uid):
 row=db.execute('SELECT appearance FROM custom_fighters WHERE uid=?',(uid,)).fetchone()
 if not row:return None
 d=json.loads(row['appearance']);d.setdefault('mouth','neutral') # compatibility with v8.4
 return validate(d)
def save_avatar(uid,d):
 d=validate(d);db.execute('INSERT INTO custom_fighters(uid,appearance) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET appearance=excluded.appearance',(uid,json.dumps(d,ensure_ascii=False)));db.commit();return d

# Private named snapshots; active fighter remains backward-compatible with all game modes.
import secrets,time
APPEARANCE_KEYS=tuple(k for k in DEFAULT if k not in ('name','phrases','voice',*SKILL_DEFAULTS))
LIMITS={'piece':60,'outfit':16,'fighter':16}
db.execute('CREATE TABLE IF NOT EXISTS creative_library(uid TEXT NOT NULL REFERENCES users(id), id TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, payload TEXT NOT NULL, updated BIGINT NOT NULL, PRIMARY KEY(uid,id))');db.commit()
def library(uid,action='list',d=None):
 d=d or {}
 if action=='list':
  return {'items':[dict(r) for r in db.execute('SELECT id,kind,name,updated FROM creative_library WHERE uid=? ORDER BY updated DESC,id',(uid,)).fetchall()]}
 ident=d.get('id')
 if ident is not None and (not isinstance(ident,str) or not re.fullmatch(r'[0-9a-f]{32}',ident)):raise ValueError('Identificador inválido.')
 row=db.execute('SELECT * FROM creative_library WHERE uid=? AND id=?',(uid,ident)).fetchone() if ident else None
 if action=='get':
  if not row:raise ValueError('Elemento no encontrado.')
  return {'item':{k:row[k] for k in ('id','kind','name','updated')}|{'payload':json.loads(row['payload'])}}
 if action=='delete':
  if not row:raise ValueError('Elemento no encontrado.')
  db.execute('DELETE FROM creative_library WHERE uid=? AND id=?',(uid,ident));db.commit();return {'ok':True}
 if action=='activate':
  if not row or row['kind']!='fighter':raise ValueError('Luchador no encontrado.')
  return {'avatar':save_avatar(uid,json.loads(row['payload']))}
 if action!='save':raise ValueError('Acción inválida.')
 kind,name,payload=d.get('kind'),d.get('name'),d.get('payload')
 if not isinstance(kind,str) or kind not in LIMITS or not isinstance(name,str) or not 1<=len(name.strip())<=40 or any(ord(c)<32 or ord(c)==127 for c in name):raise ValueError('Nombre o categoría inválidos.')
 if ident and (not row or row['kind']!=kind):raise ValueError('Elemento no encontrado.')
 if kind=='piece':
  if not isinstance(payload,dict) or set(payload)!={'part','layer'} or payload['part'] not in LAYER_TYPES:raise ValueError('Pieza inválida.')
  validate_layer(payload['layer'])
 elif kind=='fighter':payload=validate(payload)
 else:
  if not isinstance(payload,dict) or set(payload)!=set(APPEARANCE_KEYS):raise ValueError('Conjunto inválido.')
  v=validate(dict(DEFAULT,**payload));payload={k:v[k] for k in APPEARANCE_KEYS}
 if not ident:
  count=db.execute('SELECT COUNT(*) AS n FROM creative_library WHERE uid=? AND kind=?',(uid,kind)).fetchone()['n']
  if count>=LIMITS[kind]:raise ValueError('Biblioteca llena. Elimina un elemento antes de guardar otro.')
  ident=secrets.token_hex(16)
 db.execute('INSERT INTO creative_library(uid,id,kind,name,payload,updated) VALUES(?,?,?,?,?,?) ON CONFLICT(uid,id) DO UPDATE SET name=excluded.name,payload=excluded.payload,updated=excluded.updated',(uid,ident,kind,name.strip(),json.dumps(payload,ensure_ascii=False),int(time.time()*1000)));db.commit();return {'id':ident}
