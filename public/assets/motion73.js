// CABROFAIGHT Motion 7.3 — pre-baked, costume-specific textured skeletons.
// A production browser never has to read canvas pixels to construct a fighter.
const motion73Cache=new Map();
const motion73Key=(id,costume)=>`${id}-${costume||(typeof v4CurrentKind==='function'&&v4Poses[id]?v4CurrentKind(id):'main')}`;
function motion73Load(id,costume){const key=motion73Key(id,costume),data=MOTION73_DATA[key];if(!data)return null;if(motion73Cache.has(key))return motion73Cache.get(key);const entry={data,im:null,ready:false,failed:false,started:performance.now(),attempt:0};motion73Cache.set(key,entry);function request(){const im=new Image();entry.im=im;let attempt=++entry.attempt;const fail=()=>{if(entry.im!==im||entry.ready||entry.failed)return;if(attempt<2){request();}else{entry.failed=true;console.warn('Rig no disponible, usando sprite:',key);}};im.onload=()=>{if(entry.im!==im)return;entry.ready=true;entry.failed=false;};im.onerror=fail;im.src=data.src+(attempt>1?'?retry=934':'');setTimeout(fail,3500);}request();return entry;}
const old73GetRig=getRig,old73DrawArticulated=drawArticulated;
getRig=function(id,costume){const pack=motion73Load(id,costume);return pack?.data||old73GetRig(id);};
const old73PrepareAtlas=prepareAtlas,old73Pending=atlasesPending;
prepareAtlas=function(a,b){for(const id of new Set([a,b])){if(!motion73Load(id))loadAtlas(id);}};
let motion73LoadNotice='';
atlasesPending=function(){return [p1,p2].some(f=>{if(!f?.r)return false;const pack=motion73Load(f.r.id,f.costume);if(!pack){const a=atlasCache.get(f.r.id);return !!a&&!a.ready&&!a.failed;}return !pack.ready&&!pack.failed&&performance.now()-pack.started<4500;});};
const motion73Stats={draws:0,missing:0,poses:Object.create(null)};
// V7.6: continuous textured skin. No circular joints or independent thigh/shin overlays.
function motion73Layout(f,q,r){const parts=[];
 function piece(part,source,pos,theta,ground=false,scaleX=1,scaleY=1){parts.push({part,source,pos,theta,ground,scaleX,scaleY});}
 function chain(part,start,t1,t2,scaleW=1,scaleH=1,raise=0,kind=''){const [a,b]=part.lengths;const k=at(start,a,t1),end=at(k,b,t2);parts.push({mesh:true,part,start,k,end,t1,t2,scaleW,scaleH,raise,kind});return end;}
 let a=f.attack,normal=a&&['punch','combo','kick'].includes(a.type),frontArm=normal&&a.type!=='kick'?(a.hand?1:0):1,frontLeg=normal&&a.type==='kick'?(a.hand?1:0):1;
 if(a&&a.type==='ulti'&&['matteo','simio'].includes(f.r.id)){let times=attackTimings(f,a),t=unit(a.t/a.duration),i=0;while(i<times.length-1&&t>(times[i]+times[i+1])/2)i++;frontLeg=i%2===0?1:0;}
 const feet=[],hands=[];const fists=!a||normal||(!rangedTech.has(techniqueFor(f,a.type)?.style)&&isTech(a.type))||a.type==='ulti'&&['matteo','simio','oya','damian','jjc'].includes(f.r.id)||a.type==='special'&&['oya','simio','joaquin','mati'].includes(f.r.id);
 // The pelvis stays with the torso, and each trouser leg starts underneath the waistband.
 const kick=!!a&&(['kick'].includes(a.type)||['spin','doublekick','bicycle','wheel','tropical'].includes(techniqueFor(f,a.type)?.style)||a.type==='ulti'&&['matteo','simio'].includes(f.r.id)||a.type==='special'&&['joaquin','simio'].includes(f.r.id));
 const grounded=!f.walk&&!f.crouch&&!f.jumpPrep&&!f.landing&&f.y<2&&!f.lose&&!(f.down>0)&&!kick;
 let legAngles=q.legs.map(pair=>pair.slice());if(grounded){legAngles=legAngles.map(([u,v])=>[limit(u,-.28,.28),limit(v,-.26,.26)]);}if(!kick&&!f.walk&&!f.lose&&!(f.down>0)){let delta=legAngles[1][0]-legAngles[0][0],cap=grounded?.48:.84;if(Math.abs(delta)>cap){let m=(legAngles[1][0]+legAngles[0][0])*.5;legAngles[0][0]=m-Math.sign(delta)*cap*.5;legAngles[1][0]=m+Math.sign(delta)*cap*.5;}}
 const hipBoost=f.r.id==='joaquin'||f.r.id==='edgar'?1.20:1.14;
 for(const i of [1-frontLeg,frontLeg]){const l=r.legs[i],start=rot(sub(l.a,r.root),q.lean),[u,v]=legAngles[i];const footAngle=grounded?limit(q.feet[i],-.10,.10):q.feet[i];feet[i]=chain(l.continuous,start,u,v,hipBoost,1.02,.65,'leg');piece(l.foot,l.c,feet[i],footAngle,true,1,1);}
 if(r.pelvis){const px=f.r.id==='joaquin'||f.r.id==='edgar'?1.18:1.10, py=f.r.id==='joaquin'||f.r.id==='edgar'?1.05:1.02; piece(r.pelvis,r.root,pt(0,0.5),q.lean,false,px,py);}
 function arm(i){const l=r.arms[i],a0=rot(sub(l.a,r.root),q.lean),inner=rot(sub(l.bodyA,r.root),q.lean),[t1,t2]=q.arms[i];const start=pt(mix(a0.x,inner.x,.58),mix(a0.y,inner.y,.58));hands[i]=chain(fists?l.continuousClosed:l.continuousOpen,start,t1-q.lean,t2-q.lean,1.10,1.04,.35,'arm');}
 piece(r.body,r.root,pt(0,0),q.lean,false,1,1);arm(1-frontArm);arm(frontArm);
 const rotated=Math.abs(Math.sin(q.roll))>.05;let bottom=-Infinity;
 for(const p of parts){if(p.mesh){if(rotated){for(const v of [p.start,p.k,p.end])bottom=Math.max(bottom,rot(v,q.roll).y+5);}continue;}if(!rotated&&!p.ground)continue;const [x0,y0,x1,y1]=p.part.bounds;for(const x of [x0,x1])for(const y of [y0,y1])bottom=Math.max(bottom,rot(add(p.pos,rot(sub(pt(x,y),p.source),p.theta)),q.roll).y);}
 return {parts,bottom,hands,feet};
}
// Sample a continuous curve through the joint. The same source texture spans both bones.
function motion76Curve(p,t){const [a,b]=p.part.lengths, d1=pt(Math.sin(p.t1),Math.cos(p.t1)),d2=pt(Math.sin(p.t2),Math.cos(p.t2));const smooth=Math.min(10,a*.22,b*.22);let c,dir; // Negative texture coordinates deliberately extend inside the torso/pelvis.
 t=t;
 if(t<0&&p.kind==='leg'){let u=unit(-t/10);c=add(p.start,pt(d1.x*t*(1-u),mix(d1.y*t,t,u)));dir=pt(d1.x*(1-u),mix(d1.y,1,u));}
 else if(t<a-smooth){c=add(p.start,pt(d1.x*t,d1.y*t));dir=d1;}
 else if(t>a+smooth){c=add(p.k,pt(d2.x*(t-a),d2.y*(t-a)));dir=d2;}
 else{let u=unit((t-a+smooth)/(2*smooth)),v=1-u,A=sub(p.k,pt(d1.x*smooth,d1.y*smooth)),B=p.k,D=add(p.k,pt(d2.x*smooth,d2.y*smooth));c=pt(v*v*A.x+2*u*v*B.x+u*u*D.x,v*v*A.y+2*u*v*B.y+u*u*D.y);dir=pt(v*(B.x-A.x)+u*(D.x-B.x),v*(B.y-A.y)+u*(D.y-B.y));}
 let norm=Math.hypot(dir.x,dir.y);if(norm<.001){dir=d1;norm=1;}return {c,n:pt(dir.y/norm,-dir.x/norm)};
}
function motion76Triangle(im,sx,sy,sw,sh,src,dst,ctx=g){const [a,b,c]=src,[A,B,C]=dst,ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y,det=ux*vy-uy*vx;if(Math.abs(det)<.001)return;const U=sub(B,A),V=sub(C,A);let m00=(U.x*vy-V.x*uy)/det,m01=(V.x*ux-U.x*vx)/det,m10=(U.y*vy-V.y*uy)/det,m11=(V.y*ux-U.y*vx)/det;ctx.save();const mid=pt((A.x+B.x+C.x)/3,(A.y+B.y+C.y)/3);ctx.beginPath();for(let i=0;i<3;i++){let z=dst[i],dx=z.x-mid.x,dy=z.y-mid.y,l=Math.hypot(dx,dy)||1;let x=z.x+dx/l*1.2,y=z.y+dy/l*1.2;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.clip();ctx.transform(m00,m10,m01,m11,A.x-m00*a.x-m01*a.y,A.y-m10*a.x-m11*a.y);ctx.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);ctx.restore();}
function motion76Mesh(im,p,ctx=g){const [sx,sy,sw,sh]=p.part.rect;let [left,top,right,bottom]=p.part.bounds;const wScale=p.scaleW||1,hScale=p.scaleH||1;left*=wScale;right*=wScale;// Keep the longitudinal texture anchors at the actual joint positions.
 const rows=Math.max(8,Math.ceil((bottom-top)/7));const prof=t=>{if(p.kind==='arm'){const u=t/sh;return u<.60?1.10:1.10-(u-.60)/.40*.28;}if(p.kind==='leg'){const u=t/sh;return 1.18-u*.12;}return 1;};let prev=null;for(let j=0;j<=rows;j++){const y=j===rows?sh:Math.round(sh*j/rows),local=prof(y),t=top+(bottom-top)*y/sh,{c,n}=motion76Curve(p,t),a=add(c,pt(n.x*left*local,n.y*left*local)),b=add(c,pt(n.x*right*local,n.y*right*local));if(prev){let h=y-prev.y;if(h>0){const src=[pt(0,prev.y),pt(sw,prev.y),pt(sw,y),pt(0,y)],dst=[prev.a,prev.b,b,a];motion76Triangle(im,sx,sy,sw,sh,[src[0],src[1],src[2]],[dst[0],dst[1],dst[2]],ctx);motion76Triangle(im,sx,sy,sw,sh,[src[0],src[2],src[3]],[dst[0],dst[2],dst[3]],ctx);}}prev={y,a,b};}}
// V7.9 — unified ink pass, drawn after the textured character is assembled.
const ink79Scale=2, ink79Size=760, ink79X=380, ink79Y=575;
const ink79Layer=document.createElement('canvas'),ink79Mask=document.createElement('canvas');
for(const c of [ink79Layer,ink79Mask])c.width=c.height=ink79Size;
const ink79Ctx=ink79Layer.getContext('2d'),ink79M=ink79Mask.getContext('2d');
const ink79Stats={frames:0};
drawArticulated=function(f,q){if(!g||!f?.r||!q)return false;const pack=motion73Load(f.r.id,f.costume);if(!pack)return old73DrawArticulated(f,q);if(!pack.ready){motion73Stats.missing++;return false;}
 const r=pack.data,layout=motion73Layout(f,q,r),s=r.base/r.h;const texture=typeof v92Potless==='function'?v92Potless(f,pack.im):pack.im;if(!Number.isFinite(layout.bottom))throw Error('Anclaje inválido '+f.r.id);
 const c=ink79Ctx;c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,ink79Size,ink79Size);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.save();try{c.translate(ink79X,ink79Y);c.scale(ink79Scale,ink79Scale);c.translate(q.dx,-q.bob-layout.bottom*s);c.scale(s,s);c.rotate(q.roll);
 for(const p of layout.parts){if(p.mesh){motion76Mesh(pack.im,p,c);continue;}c.save();c.translate(p.pos.x,p.pos.y);c.rotate(p.theta);c.scale(p.scaleX||1,p.scaleY||1);const [sx,sy,sw,sh]=p.part.rect,[bx,by]=p.part.bounds;c.drawImage(p.part===r.body?texture:pack.im,sx,sy,sw,sh,bx-p.source.x,by-p.source.y,p.part.bounds[2]-bx,p.part.bounds[3]-by);c.restore();}
 }finally{c.restore();}
 const m=ink79M;m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='source-over';m.clearRect(0,0,ink79Size,ink79Size);m.drawImage(ink79Layer,0,0);m.globalCompositeOperation='source-in';m.fillStyle='#1a1722';m.fillRect(0,0,ink79Size,ink79Size);m.globalCompositeOperation='source-over';
 const x=-ink79X/ink79Scale,y=-ink79Y/ink79Scale,size=ink79Size/ink79Scale;
 g.save();try{for(let i=0;i<8;i++){let a=i*Math.PI/4;g.drawImage(ink79Mask,x+Math.cos(a)*1.15,y+Math.sin(a)*1.15,size,size);}g.drawImage(ink79Layer,x,y,size,size);}finally{g.restore();}
 const crown=rot(rot(sub(pt(r.w*.5,r.h*.045),r.root),q.lean),q.roll);f.headAnchor=pt(q.dx+crown.x*s,-q.bob+(crown.y-layout.bottom)*s);motion73Stats.draws++;motion73Stats.poses[f.r.id]=animState(f);ink79Stats.frames++;return true;
};
window.CABROFAIGHT_INK79=()=>({...ink79Stats,designs:Object.keys(MOTION73_DATA).length});
const old73DrawAtlas=drawAtlas;
drawAtlas=function(f,q){if(MOTION73_DATA[motion73Key(f.r.id,f.costume)])return drawArticulated(f,q);return old73DrawAtlas(f,q);};
const old73AdvanceAtlas=advanceAtlas;
advanceAtlas=function(f,dt){if(MOTION73_DATA[motion73Key(f.r.id,f.costume)])return advanceVisual(f,dt);return old73AdvanceAtlas(f,dt);};
// New HUD: same neon cyan / magenta visual identity as the main menu.
function neonPath(x,y,w,h,flip=false){g.beginPath();if(!flip){g.moveTo(x+8,y);g.lineTo(x+w,y);g.lineTo(x+w-8,y+h);g.lineTo(x,y+h);}else{g.moveTo(x,y);g.lineTo(x+w-8,y);g.lineTo(x+w,y+h);g.lineTo(x+8,y+h);}g.closePath();}
function neonFill(x,y,w,h,color,flip=false){neonPath(x,y,w,h,flip);g.fillStyle=color;g.fill();}
function neonFrame(x,y,w,h,color,flip=false){neonPath(x,y,w,h,flip);g.strokeStyle=color;g.lineWidth=1.5;g.stroke();}
bar=function(f,x,y,w,flip){const accent=flip?'#ff44cb':'#2df4ff',fill=flip?'#da35a9':'#086fdd',dark='#101530',hp=unit(f.hp/100),trail=unit(finite(f.displayHP,f.hp)/100),energy=unit(f.energy/100);
 neonFill(x-3,y-3,w+6,27,'#070a1e',flip);g.save();neonPath(x,y,w,21,flip);g.clip();rect(x,y,w,21,dark);rect(flip?x+w-w*trail:x,y,w*trail,21,'#ef4968');rect(flip?x+w-w*hp:x,y,w*hp,21,gradient(x,y,x,y+21,accent,fill));rect(flip?x+w-w*hp:x,y+1,w*hp,2,'#d9fbff');for(let i=1;i<10;i++)rect(x+w*i/10,y+2,1,17,'#10152e33');g.restore();neonFrame(x,y,w,21,accent,flip);
 text(Math.ceil(f.hp)+'%',flip?x+w-11:x+11,y+10,13,'#051027',flip?'right':'left');neonFill(x,y+29,w,7,'#222c4d',flip);if(energy>.001)neonFill(flip?x+w-w*energy:x,y+29,w*energy,7,energy>=1?'#baff35':accent,flip);
 text(f.energy>=100?'ULTI LISTA':'ULTI '+Math.floor(f.energy)+'%',flip?x+w:x,y+47,11,energy>=1?'#baff35':accent,flip?'right':'left');text(f.attack?'ATACANDO':f.normalQueue?.length?'COMBO '+f.normalQueue.length:'GUARDIA',x+w/2,y+47,10,'#c0c9e7');text(f.cool<=0?'ESP LISTO':'ESP '+f.cool.toFixed(1)+'s',flip?x:x+w,y+47,10,f.cool<=0?'#baff35':'#a7adc5',flip?'left':'right');
};
hud=function(){rect(0,0,W,99,gradient(0,0,0,99,'#080b23f5','#121b45e8'));line(0,98,W,98,'#31dfff',1);rect(0,0,5,99,'#24f3ff');rect(W-5,0,5,99,'#ff3cbf');text(p1.r.name.toUpperCase(),27,17,19,'#e7faff','left');text(p2.r.name.toUpperCase(),933,17,19,'#fff0fb','right');bar(p1,27,30,370,false);bar(p2,563,30,370,true);neonFill(443,8,74,59,'#0b1029');neonFrame(443,8,74,59,'#655bfa');text(mode==='training'||mode==='story'?'∞':Math.max(0,Math.ceil(time)),480,35,33,'#eafbff');text(mode==='story'?'CAP. '+(storyRun.chapter+1):'RONDA '+round,480,78,12,'#baff35');for(let i=0;i<2;i++){ellipse(416+i*16,38,5,5,wins[0]>i?'#24f3ff':'#354064');ellipse(528+i*16,38,5,5,wins[1]>i?'#ff3cbf':'#354064');}for(const [f,x,accent] of [[p1,27,'#2df4ff'],[p2,563,'#ff44cb']]){fighterTechniques(f).forEach((m,i)=>{const xx=x+i*118,cd=finite(f.techCD?.[i]);rect(xx,86,111,9,'#26314c');rect(xx,86,111*(1-unit(cd/m.cool)),9,cd>0?'#7752bd':accent);text((i?'B':'A')+' '+(cd>0?cd.toFixed(1)+'s':'LISTA'),xx+55,90.5,8,cd>0?'#fff':'#090b22');});}};
function neonAnnouncement(label,sub=''){g.save();const ko=/K\.O|DERROTA/i.test(label),accent=ko?'#ff3cbf':'#24f3ff';rect(0,211,W,108,'#080c2be8');line(0,211,W,211,accent,3);line(0,319,W,319,accent,3);g.font='900 italic 62px Impact, Arial Black, system-ui';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#0c0e26';g.lineWidth=10;g.strokeText(label,480,260);g.shadowColor=accent;g.shadowBlur=14;g.fillStyle=gradient(0,231,0,289,'#f1ffff',accent);g.fillText(label,480,260);g.shadowBlur=0;if(sub)text(sub,480,302,16,'#e2f8ff');g.restore();}
const old73Overlay=overlay;overlay=function(title,sub,buttons){old73Overlay(title,sub,buttons);$('overlayContent').dataset.result=/DERROTA|ERROR/i.test(title)?'loss':/VICTORIA|CAMPEÓN|GANA/i.test(title)?'win':'neutral';};
// Diagnostics report actual draws rather than mere mathematical pose changes.
window.CABROFAIGHT_MOTION73=()=>({draws:motion73Stats.draws,missing:motion73Stats.missing,ready:[...motion73Cache].filter(([,v])=>v.ready).map(([k])=>k),failed:[...motion73Cache].filter(([,v])=>v.failed).map(([k])=>k),frameFaults:rigStats.frameFaults,rigFaults:rigStats.rigFaults,fallbacks:rigStats.fallbacks});
