/* 9.3.1 — sprite-based articulated story transformations and bosses. */
(()=>{
const specs={"gorilla": {"arms": [[[241, 191], [228, 291], [249, 400]], [[385, 197], [405, 291], [414, 400]]], "legs": [[[279, 365], [265, 441], [250, 525]], [[344, 365], [354, 444], [383, 526]]], "root": [314, 367], "height": 246, "bounds": [183, 74, 443, 552]}, "titan": {"arms": [[[48, 80], [20, 144], [15, 192]], [[135, 86], [172, 137], [199, 99]]], "legs": [[[75, 190], [54, 271], [32, 365]], [[126, 190], [143, 275], [160, 354]]], "root": [99, 192], "height": 266, "bounds": [0, 0, 220, 400]}, "vertex": {"arms": [[[48, 80], [20, 144], [15, 192]], [[135, 86], [172, 137], [199, 99]]], "legs": [[[75, 190], [54, 271], [32, 365]], [[126, 190], [143, 275], [160, 354]]], "root": [99, 192], "height": 246, "bounds": [0, 0, 220, 400]}};
const textures={};
for(const id of Object.keys(specs)){const layers=textures[id]={};for(const key of ['body','arms0u','arms0l','arms1u','arms1l','legs0u','legs0l','legs1u','legs1l']){const im=new Image();im.src='assets/v94/'+id+'-'+key+'.png';layers[key]=im;}}
const full=new Image();full.src='assets/v94/gorilla-reference.png';
const rad=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
const toward=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const point=(a,l,t)=>[a[0]+Math.sin(t)*l,a[1]+Math.cos(t)*l];
function state94(f,q,s){const t=finite(f.animTime),p=f.attack?unit(f.attack.t/Math.max(.01,f.attack.duration)):0,force=Math.sin(Math.PI*p),stride=Math.sin(f.gait*Math.PI*2),gor=f.gorilla||f.storyVariant?.form==='gorilla';let lean=Math.sin(t*4)*.018,shift=0,pose={arms:[],legs:[]};
 for(const kind of ['arms','legs'])for(let i=0;i<2;i++){let [a,b,c]=s[kind][i],u=rad(a,b),l=rad(b,c),v=[u,l],sign=i?1:-1;
 if(f.walk&&!f.attack){if(kind==='legs'){v=[u+stride*sign*.53,l-stride*sign*.35+Math.max(0,-stride*sign)*.38];}else{v=[u-stride*sign*.32,l-stride*sign*.18];}lean=-.08;}
 if(f.guard){v=kind==='arms'?[toward(u,q.arms[i][0],.85),toward(l,q.arms[i][1],.78)]:[u+.16,l-.15];lean=.09;}
 if(f.crouch){if(kind==='legs')v=[u+.65,l-.60];shift=gor?22:25;}
 if(f.y>3&&!f.attack){if(kind==='legs')v=[u+sign*.5,l-sign*.40];else v=[u+.22,l+.28];}
 if(f.attack){let k=f.attack.type,normal=['punch','combo','kick'].includes(k);let w=Math.min(1,force*1.38);let target=q[kind][i];if(kind==='arms'&&!normal){target=[i?.95:.62,i?1.48:1.9];}if(kind==='legs'&&k!=='kick'){target=[u+sign*.20,l-sign*.13];}v=[toward(u,target[0],w),toward(l,target[1],w)];lean=(q.lean||0)*.75;}
 if(f.stun>0&&!f.attack){v=kind==='arms'?[u-.48,l-.28]:[u+.13,l-.13];lean=.22;}
 if(f.win&&kind==='arms')v=[i?2.2:-2.2,i?2.7:-2.7];
 if(!f.walk&&!f.attack&&!f.guard&&!f.crouch&&!f.win&&!f.stun&&f.y<=3&&kind==='arms'){v=[u+Math.sin(t*4+i)*.035,l+Math.sin(t*4+i)*.045];}
 if(gor&&f.attack&&typeof gorillaPose932==='function')v=gorillaPose932(f,kind,i,v,u,l);pose[kind].push(v);
 }return {pose,lean,shift};}
function render94(f,q,id){const s=specs[id],L=textures[id];if(!Object.values(L).every(hasImage))return false;const {pose,lean,shift}=state94(f,q,s),scale=s.height/(s.bounds[3]-s.bounds[1]),root=s.root,down=f.lose||f.down>0;
 const limbs={};const attach=a=>rot(a[0]-root[0],a[1]-root[1],lean);
 for(const kind of ['arms','legs'])limbs[kind]=s[kind].map(([a,b,c],i)=>{let [u,l]=pose[kind][i],A=attach(a),B=point(A,length(a,b),u),C=point(B,length(b,c),l);return {A,B,C,a,b,c,u,l,du:rad(a,b)-u,dl:rad(b,c)-l};});
 const footBase=s.bounds[3]-root[1];let floor=footBase;
 if(!down){floor=Math.max(...limbs.legs.map(z=>{let off=rot(0,s.bounds[3]-z.c[1],z.dl);return z.C[1]+off[1];}));if(f.attack?.type==='kick')floor=Math.max(floor,footBase*.84);}
 g.save();g.translate(q.dx||0,-(q.bob||0)*.45+shift*.08-(id==='gorilla'&&typeof gorillaLift932==='function'?gorillaLift932(f):0));if(down){g.translate(0,-48);g.rotate(-1.44);floor=footBase*.55;}g.scale(scale,scale);g.translate(0,-floor);g.imageSmoothingEnabled=id!=='gorilla';
 function paint(im,P,source,ang){g.save();g.translate(...P);g.rotate(ang);g.drawImage(im,-source[0],-source[1]);g.restore();}
 function limb(kind,i){let z=limbs[kind][i];paint(L[kind+i+'u'],z.A,z.a,z.du);paint(L[kind+i+'l'],z.B,z.b,z.dl);}
 limb('legs',0);limb('legs',1);limb('arms',0);paint(L.body,[0,0],root,lean);limb('arms',1);g.restore();return true;}
const prior=drawAtlas;drawAtlas=function(f,q){if(mode==='story'){const id=f.storyVariant?.form==='gorilla'||f.gorilla?'gorilla':f.r.id==='giant'?'titan':f.r.id==='vertex'?'vertex':null;if(id&&render94(f,q,id))return true;if(id==='gorilla'&&hasImage(full)){g.save();g.translate(q.dx||0,-(q.bob||0));let h=246,w=h*full.naturalWidth/full.naturalHeight;g.imageSmoothingEnabled=false;g.drawImage(full,-w/2,-h,w,h);g.restore();return true;}}return prior(f,q);};
window.CABROFAIGHT_RIG94=()=>Object.fromEntries(Object.entries(textures).map(([id,L])=>[id,Object.values(L).every(hasImage)]));
})();
