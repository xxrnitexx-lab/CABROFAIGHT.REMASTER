// CABROFAIGHT — original sprite rig, deterministic pose sampling and safe drawing.
const rigs = Object.create(null);
const fighterHeight=id=>({oya:207,simio:207,cofy:252,edgar:252}[id]||230);
const rigSpec={
 jjc:[.23,.77,.15,.85,.12,.88,.36,.64,.30,.72,.20,.80,.23,.39,.55,.49,.72,.94],
 matteo:[.23,.77,.18,.82,.14,.86,.38,.62,.28,.72,.22,.79,.245,.39,.55,.47,.72,.94],
 mati:[.23,.77,.22,.78,.14,.86,.38,.62,.31,.69,.16,.84,.25,.37,.52,.46,.72,.94],
 joaquin:[.23,.77,.19,.81,.17,.83,.38,.62,.31,.69,.23,.77,.27,.39,.55,.50,.74,.94],
 robles:[.23,.77,.22,.78,.18,.82,.38,.62,.30,.70,.20,.80,.25,.40,.55,.48,.73,.94],
 oya:[.21,.79,.20,.80,.17,.83,.39,.61,.32,.68,.25,.75,.28,.40,.55,.51,.73,.94],
 simio:[.23,.77,.18,.82,.13,.87,.38,.62,.28,.72,.18,.82,.25,.40,.55,.49,.74,.94],
 damian:[.35,.65,.27,.73,.25,.75,.44,.56,.37,.63,.31,.69,.58,.67,.76,.70,.84,.97]
};
const finite=(v,d=0)=>Number.isFinite(v)?v:d;
const limit=(v,a,b)=>Math.max(a,Math.min(b,finite(v,a)));
const unit=v=>limit(v,0,1), mix=(a,b,t)=>finite(a)+(finite(b)-finite(a))*unit(t);
const ease=t=>{t=unit(t);return t*t*(3-2*t)};
const angle=(a,b)=>Math.atan2(finite(b?.x)-finite(a?.x),finite(b?.y)-finite(a?.y));
const len=(a,b)=>Math.hypot(finite(b?.x)-finite(a?.x),finite(b?.y)-finite(a?.y));
const at=(a,l,t)=>({x:finite(a?.x)+Math.sin(finite(t))*finite(l),y:finite(a?.y)+Math.cos(finite(t))*finite(l)});
const rot=(a,t)=>({x:a.x*Math.cos(t)-a.y*Math.sin(t),y:a.x*Math.sin(t)+a.y*Math.cos(t)});
const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y});
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
const pt=(x,y)=>({x,y});
const rigStats={built:0,fallbacks:0,frameFaults:0,rigFaults:0};
function hasImage(im){return !!im&&im.complete!==false&&finite(im.naturalWidth??im.width)>0&&finite(im.naturalHeight??im.height)>0;}
function context2d(c){try{return c?.getContext?.('2d')||null}catch{return null}}
// Anatomical masks: each source pixel belongs to exactly one body part.
// Coordinates calibrated to the actual front sprites, not to a generic bounding box.
const anatomy={
 jjc:{s:[.23,.77,.245],e:[.15,.85,.405],w:[.12,.88,.55],h:[.36,.64,.50],k:[.29,.72,.73],a:[.24,.82,.94],waist:.49,hand:.58,edges:[[.205,.31,.69],[.32,.29,.71],[.40,.27,.73],[.48,.24,.76],[.58,.23,.77]]},
 matteo:{s:[.25,.75,.255],e:[.19,.82,.39],w:[.15,.85,.53],h:[.36,.64,.49],k:[.29,.72,.73],a:[.24,.76,.92],waist:.55,hand:.575,edges:[[.21,.34,.66],[.32,.29,.72],[.40,.28,.73],[.48,.25,.76],[.575,.24,.77]]},
 mati:{s:[.25,.72,.25],e:[.18,.79,.38],w:[.12,.84,.53],h:[.35,.62,.48],k:[.29,.71,.73],a:[.25,.81,.92],waist:.55,hand:.568,edges:[[.19,.34,.65],[.32,.29,.69],[.40,.26,.73],[.48,.22,.76],[.568,.19,.75]]},
 robles:{s:[.24,.68,.245],e:[.19,.71,.39],w:[.15,.76,.53],h:[.34,.59,.50],k:[.27,.69,.73],a:[.24,.78,.92],waist:.56,hand:.58,edges:[[.19,.29,.62],[.32,.28,.65],[.40,.26,.68],[.48,.23,.69],[.58,.20,.72]]},
 joaquin:{s:[.26,.74,.28],e:[.21,.79,.42],w:[.18,.82,.55],h:[.37,.63,.52],k:[.30,.70,.75],a:[.26,.74,.92],waist:.59,hand:.59,edges:[[.23,.34,.66],[.35,.28,.72],[.42,.28,.73],[.50,.25,.75],[.59,.24,.76]]},
 oya:{s:[.25,.75,.26],e:[.20,.77,.43],w:[.18,.81,.55],h:[.36,.63,.53],k:[.34,.65,.72],a:[.27,.71,.92],waist:.59,hand:.59,edges:[[.20,.35,.65],[.35,.27,.73],[.42,.27,.74],[.50,.23,.76],[.59,.22,.77]]},
 simio:{s:[.25,.74,.25],e:[.18,.79,.40],w:[.17,.82,.55],h:[.36,.63,.51],k:[.29,.73,.73],a:[.25,.79,.92],waist:.59,hand:.585,edges:[[.20,.33,.67],[.32,.29,.71],[.40,.27,.73],[.50,.24,.75],[.585,.22,.78]]},
 damian:{s:[.34,.55,.586],e:[.25,.63,.674],w:[.21,.66,.748],h:[.39,.49,.712],k:[.34,.54,.845],a:[.29,.59,.965],waist:.743,hand:.785,edges:[[.553,.38,.51],[.61,.34,.54],[.65,.31,.56],[.70,.29,.58],[.75,.28,.59],[.785,.28,.59]]}
};
function makeRig(id){
 const im=typeof v4Poses!=='undefined'&&v4Poses[id]?images[id+'-front']:(hasImage(images[id+'-combat'])?images[id+'-combat']:images[id+'-front']),spec=typeof v4Poses!=='undefined'&&v4Poses[id]?v7Spec(id):anatomy[id];if(!hasImage(im)||!spec)return null;
 try{
 const h=Math.min(im.naturalHeight,260),w=Math.round(im.naturalWidth*h/im.naturalHeight),P=(x,y)=>pt(x*w,y*h),center=(spec.h[0]+spec.h[1])/2;
 const clean=document.createElement('canvas');clean.width=w;clean.height=h;const cc=context2d(clean);if(!cc)return null;cc.imageSmoothingEnabled=true;cc.drawImage(im,0,0,w,h);
 const src=cc.getImageData(0,0,w,h),d=src.data,labels=new Uint8Array(w*h);
 const points=(s,i)=>P(s[i],s[2]);
 const edge=y=>{let es=spec.edges,i=1;while(i<es.length-1&&y>es[i][0])i++;let a=es[i-1],b=es[i],t=unit((y-a[0])/(b[0]-a[0]));return [mix(a[1],b[1],t),mix(a[2],b[2],t)];};
 // IDs: torso 1, left/right upper arm 2/4, forearm 3/5, thighs 6/9, shins 7/10, shoes 8/11.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let j=y*w+x,o=j*4;if(d[o+3]<25)continue;let ny=y/h,nx=x/w,[l,r]=edge(ny),side=nx<center?0:1,arm=ny>=spec.edges[0][0]&&ny<spec.hand&&(nx<l||nx>r);
  // Remove light matte pixels in the narrow negative space between arms and torso, never the shirt itself.
  let lo=Math.min(d[o],d[o+1],d[o+2]),hi=Math.max(d[o],d[o+1],d[o+2]);
  if(!(typeof v4Poses!=='undefined'&&v4Poses[id])&&ny>spec.e[2]-.025&&ny<spec.hand&&Math.min(Math.abs(nx-l),Math.abs(nx-r))<.055&&lo>222&&hi-lo<24){d[o+3]=0;continue;}
  if(arm)labels[j]=2+side*2+(ny>=spec.e[2]?1:0);
  else if(ny>=spec.h[2]+.006)labels[j]=6+side*3+(ny>=spec.a[2]-.022?2:ny>=spec.k[2]?1:0);
  else labels[j]=1;
 }
 // Keep only the dominant connected silhouette of a mask. This strips original matte specks.
 function largest(mask){let seen=new Uint8Array(w*h),queue=new Int32Array(w*h),best=[];for(let j=0;j<mask.length;j++){if(!mask[j]||seen[j])continue;let a=0,b=0;queue[b++]=j;seen[j]=1;while(a<b){let p=queue[a++],x=p%w,y=(p/w)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let X=x+dx,Y=y+dy;if(X<0||X>=w||Y<0||Y>=h)continue;let n=Y*w+X;if(mask[n]&&!seen[n]){seen[n]=1;queue[b++]=n;}}}if(b>best.length)best=Array.from(queue.subarray(0,b));}return new Set(best);}
 const masks={};for(let id=1;id<=11;id++){let mask=Uint8Array.from(labels,v=>v===id?1:0);masks[id]=largest(mask);}
 function texture(ids,join=null,radius=0){let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=context2d(c);if(!ctx)throw Error('No mask context');let out=ctx.createImageData(w,h),minX=w,minY=h,maxX=-1,maxY=-1;for(let j=0;j<labels.length;j++){let x=j%w,y=(j/w)|0,keep=ids.some(i=>masks[i].has(j));if(!keep&&join&&Math.hypot(x-join.x,y-join.y)<radius)keep=!!labels[j]&&ids.some(i=>Math.abs(i-labels[j])===1||labels[j]===1);if(!keep)continue;let o=j*4;out.data.set(d.subarray(o,o+4),o);if(d[o+3]>24){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}}ctx.putImageData(out,0,0);return {im:c,alpha:out.data,bounds:maxX<0?null:[minX,minY,maxX+1,maxY+1]};}
 function closest(part,p){let best=Infinity,result=p;if(!part?.bounds)return result;let [x0,y0,x1,y1]=part.bounds;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){if(part.alpha[(y*w+x)*4+3]<90)continue;let dd=(x-p.x)**2+(y-p.y)**2;if(dd<best){best=dd;result=pt(x,y);}}return result;}
 function colorAt(p,allowed){let vals=[];for(let y=Math.max(0,Math.floor(p.y-4));y<Math.min(h,p.y+5);y++)for(let x=Math.max(0,Math.floor(p.x-4));x<Math.min(w,p.x+5);x++){let j=y*w+x,o=j*4;if(allowed.includes(labels[j])&&d[o+3]>140)vals.push([d[o],d[o+1],d[o+2]]);}vals.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);let v=vals[Math.floor(vals.length*.55)]||[80,76,80];return `rgb(${v.join(',')})`;}
 const arms=[],legs=[],body=texture([1]);
 for(let i=0;i<2;i++){
 let A=points(spec.s,i),B=points(spec.e,i),C=points(spec.w,i),u=2+i*2,l=u+1,rad=Math.max(2,w*(id==='damian'?.029:.065));
 arms.push({a:A,b:B,c:C,u:texture([u],A,rad),l:texture([l],B,rad),radius:rad,join:[colorAt(A,[1,u]),colorAt(B,[u,l])]});
 A=points(spec.h,i);B=points(spec.k,i);C=points(spec.a,i);u=6+i*3;l=u+1;rad=Math.max(2,w*(id==='damian'?.033:.092));
 legs.push({a:A,b:B,c:C,u:texture([u],A,rad),l:texture([l],B,rad),foot:texture([l+1],C,rad*.65),radius:rad,join:[colorAt(A,[1,u]),colorAt(B,[u,l]),colorAt(C,[l,l+1])]});
 }
 for(let l of [...arms,...legs]){l.uA=closest(l.u,l.a);l.uB=closest(l.u,l.b);l.lB=closest(l.l,l.b);l.lC=closest(l.l,l.c);l.bodyA=closest(body,l.a);if(l.foot)l.footC=closest(l.foot,l.c);}
 const r={w,h,body,arms,legs,root:P(center,spec.h[2]),base:fighterHeight(id)};if(!body.bounds||[...arms,...legs].some(l=>!l.u.bounds||!l.l.bounds||len(l.a,l.b)<1||len(l.b,l.c)<1))return null;rigStats.built++;return r;
 }catch{rigStats.rigFaults++;return null;}
}
function getRig(id){if(rigs[id])return rigs[id];if(!hasImage(images[id+'-front']))return null;const r=makeRig(id);if(r)rigs[id]=r;return r;}
// Angles measured from vertical down. Positive points toward the opponent.
const profiles={
 jjc:{a:[-.28,2.72,.53,2.63],l:[-.40,.23,.48,-.25],lean:-.11,rate:6.4,amp:.12,step:76},
 matteo:{a:[-.27,2.55,.48,2.68],l:[-.33,.18,.42,-.14],lean:-.05,rate:5.4,amp:.10,step:69},
 mati:{a:[-.42,2.42,.56,2.36],l:[-.44,.18,.47,-.20],lean:-.04,rate:4.6,amp:.07,step:72},
 joaquin:{a:[-.20,2.72,.43,2.80],l:[-.29,.14,.37,-.17],lean:-.08,rate:5.8,amp:.075,step:72},
 robles:{a:[-.35,2.58,.52,2.42],l:[-.37,.13,.46,-.13],lean:-.10,rate:5.1,amp:.085,step:73},
 oya:{a:[-.13,2.20,.65,2.38],l:[-.47,.24,.52,-.23],lean:-.13,rate:4.3,amp:.075,step:65},
 simio:{a:[-.43,2.62,.62,2.72],l:[-.42,.26,.52,-.28],lean:-.15,rate:7.0,amp:.12,step:84},
 damian:{a:[-.28,2.40,.55,2.50],l:[-.29,.10,.40,-.13],lean:-.045,rate:5.0,amp:.07,step:46}
};

const v4RigAliases={alexis:'matteo',arce:'mati',chamo:'simio',diego:'joaquin',jaque:'matteo',edgar:'joaquin',cofy:'mati',angel:'matteo',carasquilla:'matteo',vertex:'mati'};
for(const [id,base] of Object.entries(v4RigAliases)){
 if(!rigSpec[id])rigSpec[id]=rigSpec[base].slice();
 if(!anatomy[id])anatomy[id]=JSON.parse(JSON.stringify(anatomy[base]));
 if(!profiles[id])profiles[id]={...profiles[base]};
}
// Body coordinates calibrated per front texture and outfit, normalized to each sprite.
const v7Joints={
 'alexis-main':[.26,.43,.59,.53,.75,.94], 'alexis-alternate':[.26,.43,.60,.54,.76,.94],
 'arce-main':[.27,.43,.58,.49,.73,.94], 'arce-alternate':[.29,.44,.58,.53,.75,.94],
 'chamo-main':[.25,.41,.58,.51,.75,.94], 'chamo-alternate':[.26,.43,.59,.52,.75,.94],
 'cofy-main':[.21,.39,.56,.54,.76,.94], 'cofy-alternate':[.26,.42,.61,.54,.76,.94],
 'damian-main':[.21,.40,.58,.50,.74,.95], 'damian-alternate':[.22,.40,.58,.51,.74,.95],
 'diego-main':[.27,.43,.58,.51,.74,.94], 'diego-alternate':[.25,.42,.60,.51,.76,.94],
 'edgar-main':[.26,.43,.60,.53,.75,.94], 'edgar-alternate':[.26,.42,.59,.47,.75,.94],
 'jaque-main':[.24,.43,.58,.53,.74,.94],
 'joaquin-main':[.26,.43,.59,.49,.74,.94], 'joaquin-alternate':[.27,.43,.59,.53,.75,.94],
 'mati-main':[.25,.42,.60,.49,.75,.94], 'mati-alternate':[.25,.42,.60,.53,.75,.94],
 'matteo-main':[.25,.43,.60,.50,.75,.94], 'matteo-alternate':[.26,.43,.61,.51,.75,.94],
 'oya-main':[.26,.44,.59,.50,.75,.95], 'oya-alternate':[.29,.45,.63,.56,.77,.94],
 'robles-main':[.25,.42,.59,.52,.75,.94], 'robles-alternate':[.25,.42,.60,.51,.75,.94],
 'simio-main':[.27,.43,.61,.50,.75,.94], 'simio-alternate':[.30,.46,.62,.54,.76,.94],
 'angel-main':[.23,.39,.55,.52,.74,.94], 'carasquilla-main':[.22,.40,.55,.49,.74,.94], 'vertex-main':[.25,.41,.57,.48,.73,.94]
};
function v7Spec(id){let kind=typeof v4CurrentKind==='function'?v4CurrentKind(id):'main',v=v7Joints[id+'-'+kind]||v7Joints[id+'-main'];if(!v)return anatomy[id];let [sy,ey,wy,hy,ky,ay]=v;let slender=['damian','oya','simio','joaquin','mati'].includes(id);let edge=slender?.29:.27;return {s:[.23,.77,sy],e:[.14,.86,ey],w:[.14,.86,wy],h:[.38,.62,hy],k:[.33,.67,ky],a:[.29,.71,ay],waist:hy,hand:wy+.025,edges:[[sy-.018,edge,.99-edge],[sy+.075,edge-.018,1-edge+.018],[ey,edge,1-edge],[wy+.025,edge+.015,1-edge-.015]]};}
const blank=()=>[0,0,0,0,0,0,0,0,0,0,0,0,0,0];
// pose: 4 arm angles, 4 leg angles, torso tilt, horizontal shift, lift, roll, shoe angles.
// Active fighting stance: raised hands, staggered feet, breathing and weight transfer.
function neutral(id,t=0){const z=profiles[id]||profiles.matteo,k=finite(t)*z.rate,b=Math.sin(k),c=Math.cos(k),heavy=['oya','cofy','edgar'].includes(id),a=heavy?.65:1;if(typeof mode!=='undefined'&&mode!=='story')return [.34+.105*b,2.68+.12*c,-.12+.09*c,2.80-.10*b,-.12-.055*b,.07+.05*b,.14+.055*b,-.075-.04*b,-.08+.065*c,3.7*b*a,3.2+3.0*b*a,0,.036,-.036];return [.30+.045*b,2.68+.06*c,-.11+.045*c,2.80-.055*b,-.05-.022*b,.03+.02*b,.055+.022*b,-.035-.02*b,-.08+.03*c,2.1*b*a,2.0+2.0*b*a,0,.036,-.036];}
function poseFrom(base,changes){let q=base.slice();for(const [i,v] of Object.entries(changes||{}))if(Number.isFinite(v))q[+i]=v;return q;}
function blend(a,b,t){return a.map((v,i)=>mix(v,b[i],t));}
function poseTrack(p,keys){if(!Array.isArray(keys)||keys.length<2)return neutral('matteo');p=unit(p);let i=1;while(i<keys.length-1&&p>keys[i][0])i++;let a=keys[i-1],b=keys[i],d=b[0]-a[0];return blend(a[1],b[1],ease(d>0?(p-a[0])/d:1));}
// Strong silhouette keys: coil, snap, contact hold, recoil, return to guard.
function strike(base,hand,target,p,active=.43,style='punch'){
 const k=hand?2:0,other=hand?0:2;
 const prep=poseFrom(base,{[k]:-.88,[k+1]:2.35,[other]:.45,[other+1]:2.72,8:.17,9:-11,4:-.82,5:.39,6:.79,7:-.53});
 const hit=poseFrom(base,{[k]:target,[k+1]:target+.02,[other]:.30,[other+1]:2.80,8:-.32,9:21,4:-.95,5:.12,6:.70,7:-.35,12:.13});
 const recoil=poseFrom(base,{[k]:.45,[k+1]:2.52,8:-.02,9:5});
 if(style==='slap'){prep[k]=-1.24;prep[k+1]=2.3;hit[8]=-.35;hit[9]=24;}
 return poseTrack(p,[[0,base],[active*.38,prep],[active*.68,blend(prep,hit,.38)],[active,hit],[active+(1-active)*.14,hit],[active+(1-active)*.63,recoil],[1,base]]);
}
function kickTrack(base,p,active=.43,target=1.65){
 const high=target>2, prep=poseFrom(base,{6:high?2.03:1.65,7:-.70,8:.15,9:-8,2:.05,3:2.72,4:-.24,5:.14,12:0,13:-.30});
 const hit=poseFrom(base,{6:target,7:target+.035,8:high?.30:.24,9:high?13:18,0:-.65,1:2.13,2:.18,3:2.66,4:-.18,5:.08,12:.05,13:-(target-.12)*.80});
 const follow=poseFrom(hit,{6:target-.07,7:target-.08,9:10,8:.16});
 return poseTrack(p,[[0,base],[active*.48,prep],[active*.76,blend(prep,hit,.36)],[active,hit],[active+(1-active)*.20,hit],[active+(1-active)*.37,follow],[active+(1-active)*.64,prep],[1,base]]);
}
function alternatingKick(b,p,c,i,target=1.65){if(i%2===0)return kickTrack(b,p,c,target);let swapped=b.slice();[swapped[4],swapped[6]]=[b[6],b[4]];[swapped[5],swapped[7]]=[b[7],b[5]];[swapped[12],swapped[13]]=[b[13],b[12]];let q=kickTrack(swapped,p,c,target);[q[4],q[6]]=[q[6],q[4]];[q[5],q[7]]=[q[7],q[5]];[q[12],q[13]]=[q[13],q[12]];return q;}
function timedSeries(base,p,times,make){let i=0;while(i<times.length-1&&p>(times[i]+times[i+1])/2)i++;let start=i?(times[i-1]+times[i])/2:0,end=i===times.length-1?1:(times[i]+times[i+1])/2;return make(unit((p-start)/(end-start)),unit((times[i]-start)/(end-start)),i);}
function kissPose(b,p,active=.48){return poseTrack(p,[[0,b],[active*.52,poseFrom(b,{2:.57,3:2.9,0:.23,1:2.6,8:.10,9:-5})],[active,poseFrom(b,{2:1.93,3:1.96,8:-.20,9:12})],[active+(1-active)*.32,poseFrom(b,{2:1.65,3:1.85,8:-.10})],[1,b]]);}
function clawPose(b,p){return timedSeries(b,p,[.24,.36,.48,.60,.72,.84],(u,c,i)=>{let q=strike(b,i%2,i%2?2.1:1.10,u,c,'slap');q[8]-=.1*Math.sin(u*Math.PI);q[10]=5*Math.sin(u*Math.PI);return q;});}
// Each normal strike has a new phase clock and a specific physical limb.
// Angles are absolute in the two-dimensional rig; no effect substitutes for a limb.
function normalStrikePose(f,b){
 const a=f.attack,p=unit(a.t/a.duration),c=a.contact??.43,side=a.hand?1:0,arm=side*2,other=(1-side)*2;
 const v=a.variant||0,air=!!a.air,heavy=a.type==='combo',kick=a.type==='kick';
 const start=a.startPose?.length===14?a.startPose:b;
 const foot=side?6:4,support=side?4:6;
 let prep,impact,follow,returnPose;
 if(kick){
  const target=a.low?.88:v%4<2?1.66:2.02;
  prep=poseFrom(b,{[foot]:1.30,[foot+1]:-.58,[support]:-.12,[support+1]:.10,0:-.12,1:2.34,2:.36,3:2.48,8:.13,9:-5,10:air?3:0});
  impact=poseFrom(prep,{[foot]:target,[foot+1]:target+.05,[support]:-.08,[support+1]:.06,[12+side]:-(target-.15)*.75,8:.23,9:9,0:-.46,1:2.16,2:.22,3:2.62});
  follow=poseFrom(impact,{[foot]:target-.14,[foot+1]:target-.14,8:.14,9:6});
  returnPose=poseFrom(prep,{[foot]:.65,[foot+1]:-.32,9:0,8:.03});
 }else{
  const hook=heavy&&v%4>=2, target=heavy?(hook?1.42:1.52):(v%4>=2?1.34:1.44);
  prep=poseFrom(b,{[arm]:heavy?-.52:-.16,[arm+1]:2.90,[other]:.18,[other+1]:2.56,4:-.14,5:.10,6:.20,7:-.11,8:heavy?.18:.06,9:heavy?-8:-3,10:0});
  impact=poseFrom(prep,{[arm]:target,[arm+1]:hook?2.18:target+.05,[other]:.10,[other+1]:2.54,4:-.20,5:.12,6:.23,7:-.14,8:heavy?-.22:-.12,9:heavy?14:8,10:0,12:.04,13:-.02});
  follow=poseFrom(impact,{[arm]:target-.10,[arm+1]:hook?2.42:target+.22,8:heavy?-.13:-.06,9:heavy?8:4});
  returnPose=poseFrom(b,{[arm]:.34,[arm+1]:2.52,[other]:.12,[other+1]:2.56,8:-.01,9:2});
 }
 if(a.low){for(let q of [prep,impact,follow,returnPose]){q[support]=.70;q[support+1]=-.63;q[8]=-.25;q[9]=8;q[10]=3;}prep[foot]=.75;prep[foot+1]=-.58;impact[foot]=.94;impact[foot+1]=.98;follow[foot]=.82;follow[foot+1]=.86;}
 if(air){for(let q of [prep,impact,follow,returnPose]){if(!kick){q[4]=-.50;q[5]=.48;q[6]=.72;q[7]=-.44;}else{q[support]=.46;q[support+1]=-.40;}q[10]=0;}}
 return poseTrack(p,[[0,start],[c*.35,prep],[c*.68,blend(prep,impact,.34)],[c,impact],[c+.035,impact],[c+(1-c)*.28,follow],[c+(1-c)*.65,returnPose],[1,b]]);
}
function attackPose(f,base){const a=f.attack,id=combatSource(f,a?.type),p=unit(finite(a?.t)/Math.max(.001,finite(a?.duration,1))),k=a?.type;
 if(isTech(k))return techPose(f,base);
 if(['punch','kick','combo'].includes(k))return normalStrikePose(f,base);
 if(k==='special'){
  if(id==='jjc')return kissPose(base,p,.48);
  if(id==='joaquin')return kickTrack(base,p,.48,2.56);
  if(id==='matteo'){let hold=poseFrom(base,{0:.83,1:1.48,2:1.28,3:1.45,8:-.11});let q=poseTrack(p,[[0,base],[.16,hold],[.81,hold],[1,base]]);q[1]+=.32*Math.sin(p*50)*ease(p/.18)*ease((1-p)/.18);return q;}
  if(id==='damian'||id==='robles'){let cast=id==='damian'?.23:.48,prep=poseFrom(base,{2:-1.05,3:2.85,8:.17,9:-6}),release=poseFrom(base,{2:id==='damian'?2.5:1.86,3:id==='damian'?2.83:1.85,8:-.19,9:12});return poseTrack(p,[[0,base],[cast*.55,prep],[cast,release],[cast+.10,release],[.84,poseFrom(base,{2:.55,3:2.40})],[1,base]]);}
  if(id==='mati'){let prep=poseFrom(base,{8:.24,9:-9,4:-.72,5:.44,6:.78,7:-.42}),hit=poseFrom(base,{8:-.52,9:22,0:-.88,1:1.22,2:-.62,3:1.55,4:-.55,5:.10,6:.70,7:-.12});let q=poseTrack(p,[[0,base],[.22,prep],[.32,hit],[.67,hit],[1,base]]);if(p>.28&&p<.67&&!a.done){let run=Math.sin((p-.28)*48);q[4]=run*.63;q[5]=-.25-Math.max(0,-run)*.65;q[6]=-run*.63;q[7]=-.25-Math.max(0,run)*.65;}return q;}
  if(id==='oya'){let q=strike(base,1,1.3,p,.48);q[0]=q[2]-.12;q[1]=q[3];return q;}
  if(id==='simio'){let q=timedSeries(base,p,[.30,.53,.72],(u,c,i)=>alternatingKick(base,u,c,i,i===0?1.65:1.55));if(p<.29){q[11]=2*Math.PI*ease(p/.29);q[10]=24*Math.sin(Math.PI*p/.29);q[4]=-.75;q[5]=.65;}return q;}
 }
 if(k==='ulti'){
  if(id==='jjc')return clawPose(base,p);
  if(id==='matteo')return timedSeries(base,p,[.14,.30,.46,.62,.82],(u,c,i)=>alternatingKick(base,u,c,i,i===4?2.10:1.65));
  if(id==='joaquin'){let hold=poseFrom(base,{0:.72,1:2.0,2:1.25,3:1.72,8:.06,9:3});return poseTrack(p,[[0,base],[.23,hold],[.75,hold],[1,base]]);}
  if(id==='damian'||id==='oya')return timedSeries(base,p,[.22,.35,.48,.61,.74,.87],(u,c,i)=>strike(base,i%2,id==='oya'?1.08:1.52,u,c));
  if(id==='robles')return strike(base,1,1.28,p,.58,'slap');
  if(id==='mati'){let prep=poseFrom(base,{0:-.7,1:2.1,2:.8,3:2.48,8:.11,9:-8}),beam=poseFrom(base,{0:1.45,1:1.47,2:1.68,3:1.68,8:-.16,9:12});return poseTrack(p,[[0,base],[.18,prep],[.32,beam],[.74,beam],[1,base]]);}
  if(id==='simio')return timedSeries(base,p,[.18,.36,.53,.70,.88],(u,c,i)=>alternatingKick(base,u,c,i,i===4?1.82:1.48));
 }
 if(k==='special'||k==='ulti'){
  const ts=attackTimings(f,a),c=ts[0]||.48;
  if(['diego','alexis','angel','carasquilla','arce'].includes(id)&&!(id==='arce'&&k==='special'))return timedSeries(base,p,ts,(u,ct,i)=>strike(base,i%2,1.62,u,ct));
  if(['chamo','edgar','cofy','jaque','arce','vertex'].includes(id)||f.r.boss){let prep=poseFrom(base,{0:.48,1:2.8,2:-.22,3:2.9,8:.20,9:-9,4:-.3,5:.28,6:.28,7:-.22}),cast=poseFrom(base,{0:1.55,1:1.55,2:1.75,3:1.75,8:-.22,9:18,4:-.22,5:.1,6:.36,7:-.2});return poseTrack(p,[[0,base],[c*.62,prep],[c,cast],[c+.10,cast],[.88,prep],[1,base]]);}
  return strike(base,1,1.65,p,c);
 }return base;
}
// A two-bone inverse-kinematic step, linked to actual traveled distance.
function solveLeg(l,goal){const A=len(l.a,l.b),B=len(l.b,l.c),x=finite(goal.x),y=finite(goal.y),d=limit(Math.hypot(x,y),Math.abs(A-B)+.01,A+B-.01),dir=Math.atan2(x,y),bend=Math.acos(limit((A*A+d*d-B*B)/(2*A*d),-1,1)),a=dir+bend;let k=pt(Math.sin(a)*A,Math.cos(a)*A),t=pt(Math.sin(dir)*d,Math.cos(dir)*d);return [a,angle(k,t)];}
function walkPose(f,base,r){const scale=r.base/r.h,cycle=finite(f.gait),d=finite(f.walkDir,1)||1,run=!!f.run,step=(run?72:60)/scale;let q=base.slice();for(let i=0;i<2;i++){let t=((cycle+i*.5)%1+1)%1,contact=run?.46:.60,stance=t<contact,u=stance?t/contact:(t-contact)/(1-contact),x=stance?mix(step*.5,-step*.5,u):mix(-step*.5,step*.5,ease(u)),lift=stance?0:Math.sin(Math.PI*u)*(run?33:19)/scale,l=r.legs[i];let y=(len(l.a,l.b)+len(l.b,l.c))*(run?.87:.94)-lift;let [a,b]=solveLeg(l,pt(x*d,y));q[4+i*2]=a;q[5+i*2]=b;q[12+i]=stance?0:-.32*Math.sin(Math.PI*u)*d;}
 let sw=Math.sin(cycle*2*Math.PI),cw=Math.cos(cycle*2*Math.PI);if(run){q[0]=.05+.88*sw*d;q[2]=.05-.88*sw*d;q[1]=2.42+.38*sw*d;q[3]=2.42-.38*sw*d;}else{q[0]=base[0]+.19*sw*d;q[2]=base[2]-.19*sw*d;q[1]=2.82+.13*sw*d;q[3]=2.92-.13*sw*d;}q[8]=(run?-.25:-.105)*d+.045*sw;q[9]=(run?4:2)*sw;q[10]=(run?4.5:2.0)*(1-cw*cw);return q;}
function rawPose(f){let id=f.r?.id||'matteo',b=neutral(id,finite(f.animTime)),r=getRig(id,f.costume);if(f.lose||f.down>0){return poseFrom(b,{0:-.9,1:.2,2:.55,3:1.1,4:-.35,5:.4,6:.62,7:-.30,8:.1,9:0,10:0,11:-Math.PI/2,12:0,13:0});}
 if(f.win)return poseFrom(b,{0:-1.65,1:-2.75,2:1.9,3:2.75,8:0,10:Math.abs(Math.sin(finite(f.animTime)*6))*5});
 if(f.stun>0){let z=ease(unit(f.stun/.20));if(typeof mode!=='undefined'&&mode!=='story'){const reactions={block:f.crouch?{0:.82,1:3.05,2:.50,3:3.17,4:1.05,5:-1,6:1.10,7:-1.04,8:.13,9:-5}:{0:.82,1:3.05,2:.50,3:3.17,8:.20,9:-8},low:{0:.48,1:2.25,2:-.34,3:2.16,4:1.02,5:-.89,6:.42,7:-.25,8:-.30,9:-10},kick:{0:-.68,1:1.48,2:.30,3:1.92,4:-.55,5:.20,6:.55,7:-.27,8:.42,9:-16},heavy:{0:-1.03,1:1.35,2:.17,3:1.45,8:.49,9:-24,4:-.83,5:.24,6:.70,7:-.40},light:{0:.03,1:2.25,2:.25,3:2.48,8:.27,9:-11}};return blend(b,poseFrom(b,reactions[f.hitReaction]||reactions.light),z);}return blend(b,poseFrom(b,{0:-1.03,1:1.35,2:.17,3:1.45,8:.43,9:-18,4:-.83,5:.24,6:.70,7:-.40}),z);}
 if(f.attack)return attackPose(f,b);
 if(f.jumpPrep>0||f.landing>0){let z=f.jumpPrep>0?ease(1-f.jumpPrep/.065):ease(f.landing/.13);return blend(b,poseFrom(b,{4:.72,5:-.63,6:.82,7:-.70,8:-.22,9:-3,0:.35,1:2.9,2:.1,3:2.9}),z);}
 if((typeof mode!=='undefined'&&mode==='team'&&typeof teamGrounded==='function')?!teamGrounded(f):f.y>1||f.vy>0){let rise=unit((f.vy+590)/1180),tuck=Math.max(.05,Math.sin(Math.PI*rise));return poseFrom(b,{4:-.36-.40*tuck,5:.20+.64*tuck,6:.25+.87*tuck,7:-.20-.75*tuck,8:-.14+.16*(1-rise),0:.32+.33*tuck,1:2.78,2:.20-.40*tuck,3:2.85,12:.12,13:-.3*tuck});}
 if(f.crouch){let q=poseFrom(b,{4:1.17,5:-1.09,6:1.28,7:-1.17,8:-.25,9:-5,0:.36,1:2.57,2:.88,3:2.78});if(f.guard&&typeof mode!=='undefined'&&mode!=='story')q=poseFrom(q,{0:.82,1:3.05,2:.50,3:3.17,8:.12});return q;}
 if(f.guard)return poseFrom(b,{0:.82,1:3.05,2:.50,3:3.17,4:-.13,5:.10,6:.15,7:-.10,8:.12,9:-6});
 if(f.walk&&r)return walkPose(f,b,r);return b;
}
function animState(f){return f.lose||f.down>0?'down':f.win?'win':f.stun>0?'stun':f.attack?f.attack:f.jumpPrep>0?'jumpPrep':f.landing>0?'landing':((typeof mode!=='undefined'&&mode==='team'&&typeof teamGrounded==='function')?!teamGrounded(f):f.y>1||f.vy>0)?'air':f.crouch?'crouch':f.guard?'guard':f.walk?(f.run?'run':'walk'):'idle';}
function advanceVisual(f,dt){if(!f?.r)return;f.animTime=finite(f.animTime)+dt;let target=rawPose(f),state=animState(f);if(f.visualState!==state){f.poseFrom=f.visual?.slice()||target.slice();f.poseAge=0;f.visualState=state;}f.poseAge=finite(f.poseAge)+dt;let duration=state==='down'?.16:state==='stun'?.045:typeof state==='object'?.052:state==='idle'?.10:.085;let q=f.attack?target:blend(f.poseFrom||target,target,ease(f.poseAge/duration));f.visual=q.map((v,i)=>finite(v,target[i]));}
function motion(f){let b=neutral(f?.r?.id,0),v=f?.visual||rawPose(f);v=v.map((n,i)=>finite(n,b[i]));return {arms:[v.slice(0,2),v.slice(2,4)],legs:[v.slice(4,6),v.slice(6,8)],lean:limit(v[8],-.58,.58),dx:limit(v[9],-32,32),bob:limit(v[10],0,45),roll:limit(v[11],-Math.PI*2,Math.PI*2),feet:[v[12],v[13]]};}
function fallbackSprite(f,q){if(!g||!f?.r)return false;rigStats.fallbacks++;let im=images[f.r.id+'-combat'];if(!hasImage(im))im=images[f.r.id+'-front'];if(!hasImage(im))im=images[f.r.id+'-fight'];let h=fighterHeight(f.r.id);g.save();try{g.translate(finite(q?.dx),-finite(q?.bob));if(hasImage(im)){let w=h*im.naturalWidth/im.naturalHeight;g.imageSmoothingEnabled=true;if(f.down>0||f.lose){g.translate(0,-w/2);g.rotate(-Math.PI/2);g.drawImage(im,-w/2,-h/2,w,h);}else g.drawImage(im,-w/2,-h,w,h);}else{g.fillStyle=f.r.color||'#a8b3c6';g.fillRect(-22,-110,44,110);g.fillStyle='#202634';g.fillRect(-18,-145,36,32);}return true;}catch{return false}finally{g.restore();}}
// Render connected joints under the original texture pieces. No limb may float away.
function drawArticulated(f,q){if(!g||!f?.r)return false;let r=getRig(f.r.id);if(!r||!q)return fallbackSprite(f,q);const pieces=[],scale=r.base/r.h;
 function piece(part,source,pos,theta,ground=false){if(!part?.bounds||!hasImage(part.im)||![source?.x,source?.y,pos?.x,pos?.y,theta].every(Number.isFinite))return;pieces.push({part,source,pos,theta,ground});}
 function joint(p,rad,color){pieces.push({joint:true,pos:p,rad,color});}
 function bridge(a,b,radius,color){if(len(a,b)<.5)return;pieces.push({joint:true,pos:a,to:b,rad:radius,color});}
 function mapped(source,local,theta,pos){return add(pos,rot(sub(local,source),theta));}
 function bone(l,start,t1,t2,torso=0,foot=0){t1=finite(t1);t2=finite(t2);let k=at(start,len(l.a,l.b),t1-torso),ankle=at(k,len(l.b,l.c),t2-torso);let utheta=angle(l.a,l.b)-t1+torso,ltheta=angle(l.b,l.c)-t2+torso;
 bridge(start,rot(sub(l.bodyA,r.root),q.lean),l.radius*.82,l.join[0]);bridge(start,mapped(l.a,l.uA,utheta,start),l.radius*.8,l.join[0]);bridge(k,mapped(l.a,l.uB,utheta,start),l.radius*.68,l.join[1]);joint(start,l.radius*.92,l.join[0]);piece(l.u,l.a,start,utheta);joint(k,l.radius*.80,l.join[1]);bridge(k,mapped(l.b,l.lB,ltheta,k),l.radius*.68,l.join[1]);piece(l.l,l.b,k,ltheta);if(l.foot){bridge(ankle,mapped(l.b,l.lC,ltheta,k),l.radius*.60,l.join[2]);bridge(ankle,mapped(l.c,l.footC,finite(foot),ankle),l.radius*.6,l.join[2]);joint(ankle,l.radius*.62,l.join[2]);piece(l.foot,l.c,ankle,finite(foot),true);}}
 try{const normal=f.attack&&['punch','kick','combo'].includes(f.attack.type),frontArm=normal&&f.attack.type!=='kick'?(f.attack.hand?1:0):1,frontLeg=normal&&f.attack.type==='kick'?(f.attack.hand?1:0):1;for(let i of [1-frontLeg,frontLeg]){let l=r.legs[i];bone(l,sub(l.a,r.root),...q.legs[i],0,q.feet[i]);}const arm=i=>{let l=r.arms[i];bone(l,rot(sub(l.a,r.root),q.lean),...q.arms[i],q.lean);};arm(1-frontArm);piece(r.body,r.root,pt(0,0),q.lean);arm(frontArm);
 const valid=pieces.filter(p=>!p.joint);if(valid.length<5)return fallbackSprite(f,q);let rotating=Math.abs(Math.sin(q.roll))>.05,candidates=rotating?valid:valid.filter(p=>p.ground);if(!candidates.length)candidates=valid;let bottom=-Infinity;for(let p of candidates){let [x0,y0,x1,y1]=p.part.bounds;for(let x of [x0,x1])for(let y of [y0,y1]){let v=rot(add(p.pos,rot(sub(pt(x,y),p.source),p.theta)),q.roll);bottom=Math.max(bottom,v.y);}}
 if(!Number.isFinite(bottom))return fallbackSprite(f,q);
 // Draw at native pixel scale into a private canvas, then remove any residual isolated fragments.
 let layer=r.layer;if(!layer){layer=r.layer=document.createElement('canvas');layer.width=layer.height=2*Math.ceil(r.h*1.25);r.ctx=context2d(layer);if(!r.ctx)return fallbackSprite(f,q);}
 const c=r.ctx,N=layer.width,mid=N/2; c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,N,N);c.imageSmoothingEnabled=true;c.translate(mid,mid);c.rotate(q.roll);
 for(let p of pieces){c.save();c.translate(p.pos.x,p.pos.y);if(p.joint){c.fillStyle=p.color;if(p.to){c.strokeStyle=p.color;c.lineWidth=p.rad*2;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(p.to.x-p.pos.x,p.to.y-p.pos.y);c.stroke();}else{c.beginPath();c.arc(0,0,p.rad,0,Math.PI*2);c.fill();}}else{c.rotate(p.theta);c.drawImage(p.part.im,-p.source.x,-p.source.y);}c.restore();}
 c.setTransform(1,0,0,1,0,0);
 // Connectivity pass: 8-neighbour flood fill within bounding rectangle. No visual scraps survive.
 // The private layer keeps fighter pixels separate from stage and combat effects.
 if((typeof v4Poses!=='undefined'&&v4Poses[f.r.id])||(f.r.id==='jjc'&&f.attack&&['punch','kick','combo'].includes(f.attack.type))){const crown=rot(rot(sub(pt(r.w*.5,r.h*.055),r.root),q.lean),q.roll);f.headAnchor=pt(q.dx+crown.x*scale,-q.bob+(crown.y-bottom)*scale);g.save();g.translate(q.dx,-q.bob);g.scale(scale,scale);g.imageSmoothingEnabled=true;g.drawImage(layer,-mid,-mid-bottom);g.restore();return true;}
 const img=c.getImageData(0,0,N,N),d=img.data;let seen=r.seen??(r.seen=new Uint8Array(N*N)),queue=r.queue??(r.queue=new Int32Array(N*N)),mark=r.mark??(r.mark=new Int32Array(N*N));seen.fill(0);let best=0,bestCount=0,comp=0,total=0;
 for(let j=0;j<N*N;j++){if(seen[j]||d[j*4+3]<35)continue;comp++;let a=0,b=0;queue[b++]=j;seen[j]=1;while(a<b){let z=queue[a++],x=z%N,y=(z/N)|0;mark[z]=comp;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let X=x+dx,Y=y+dy;if(X<0||Y<0||X>=N||Y>=N)continue;let k=Y*N+X;if(!seen[k]&&d[k*4+3]>=35){seen[k]=1;queue[b++]=k;}}}total+=b;if(b>bestCount){bestCount=b;best=comp;}}
 if(!bestCount)return fallbackSprite(f,q);
 // If a large part is missing, use the closest intact source pose rather than an amputated frame.
 if(total-bestCount>total*.09 && !(typeof v4Poses!=='undefined'&&v4Poses[f.r.id])){rigStats.integrityFallbacks=(rigStats.integrityFallbacks||0)+1;return fallbackSprite(f,q);}
 if(total>bestCount && !(typeof v4Poses!=='undefined'&&v4Poses[f.r.id])){rigStats.fragmentsRemoved=(rigStats.fragmentsRemoved||0)+total-bestCount;for(let j=0;j<N*N;j++)if(d[j*4+3]&&(!seen[j]||mark[j]!==best))d[j*4+3]=0;c.putImageData(img,0,0);}
 const crown=rot(rot(sub(pt(r.w*.5,r.h*.055),r.root),q.lean),q.roll);f.headAnchor=pt(q.dx+crown.x*scale,-q.bob+(crown.y-bottom)*scale);g.save();try{g.translate(q.dx,-q.bob);g.scale(scale,scale);g.imageSmoothingEnabled=true;g.drawImage(layer,-mid,-mid-bottom);}finally{g.restore();}return true;
 }catch{rigStats.rigFaults++;return fallbackSprite(f,q);}}
