/* 9.3.4: story resource fallback, speaker portraits and distinct move choreography. */
const portrait934=new Map();
function art934(id,costume='main'){const key=id+'-'+costume;if(!portrait934.has(key)){const im=new Image();const path=v4Costumes[id]?.[costume]||v4Costumes[id]?.main||assetMap[id+'-front.png'];if(path)im.src=path;portrait934.set(key,im);}return portrait934.get(key);}
for(const r of roster)art934(r.id);
function drawRemote934(f){g.save();g.beginPath();g.rect(567,105,351,275);g.clip();const im=art934(f.r.id);if(hasImage(im)){let h=315,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,742-w/2,117,w,h);}else{g.translate(742,382);g.scale(1.1,1.1);const x=f.x,y=f.y,px=f.prevX,py=f.prevY;try{f.x=f.prevX=0;f.y=f.prevY=FLOOR;drawFighter(f);}finally{Object.assign(f,{x,y,prevX:px,prevY:py});}}g.restore();}
function drawSpeaker934(f){const im=art934(f.r.id);if(!hasImage(im))return;g.save();rect(846,419,92,85,'#142a49');g.beginPath();g.rect(849,422,86,80);g.clip();let h=245,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,892-w/2,420,w,h);g.restore();}
const atlas934=drawAtlas;drawAtlas=function(f,q){try{if(atlas934(f,q))return true;}catch(e){if(!f.rigWarning934){f.rigWarning934=true;console.warn('Fallback de dibujo',f.r.id,e);}}const im=art934(f.r.id,f.costume||'main');if(hasImage(im)){g.save();g.translate(q.dx||0,-(q.bob||0));if(f.lose||f.down>0)g.rotate(-Math.PI/2);else g.rotate(q.lean*.3||0);let h=fighterHeight(f.r.id),w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,-w/2,-h,w,h);g.restore();return true;}return fallbackSprite(f,q);};
/* Each slot has its own preparation, release and follow-through. Original slot indices stay valid for saved custom fighters. */
const move934={
 matteo:[['electric','arc'],['spin','spin'],['guitarwave934','solo']],
 joaquin:[['paper','notes'],['doublekick','scissors'],['exam934','exam']],
 damian:[['boomerang','coco'],['tropical','tropical'],['cakeburst','cake']],
 robles:[['horn','horn'],['concert934','concert']],
 mati:[['orb','orb'],['hornjump','hornjump'],['scarlet934','scarlet']],
 simio:[['wheel','wheel'],['bicycle','bicycle'],['freestyle934','freestyle']],
 oya:[['quake','quake'],['avalanche','avalanche'],['potstrike','pot']],
 jjc:[['hearts','kiss'],['heartburst','embrace'],['comet934','comet']],
 cofy:[['math','integral'],['mathwave','limit'],['mathstorm','storm']],
 alexis:[['ballroll934','dribble'],['header934','header'],['football','freekick']],
 arce:[['sound934','speaker'],['gum934','gum'],['gumreturn934','gumreturn']],
 chamo:[['joropo934','joropo'],['angelstep934','angelstep'],['arepaburst','arepas']],
 diego:[['bodyguard934','bodyguard'],['viral934','viral'],['flashburst','camera']],
 jaque:[['card934','card'],['bills934','bills'],['coinburst','coins']],
 edgar:[['syllables934','syllables'],['book934','book'],['letters','letters']]
};
const ranged934=new Set(['guitarwave934','exam934','concert934','scarlet934','comet934','ballroll934','sound934','gum934','gumreturn934','card934','bills934','syllables934']);
for(const [id,rows] of Object.entries(move934))rows.forEach(([style,pose],i)=>{const m=techniques[id]?.[i];if(m){m.style=style;m.pose934=pose;if(ranged934.has(style))rangedTech.add(style);}});
// Distinct motions for previously duplicated techniques. Values are skeletal angles, lean, displacement, lift and roll.
const choreography934={
 solo:[[-.8,2.3,1.05,1.6,.12,-8,0,0],[.65,1.3,1.7,1.4,-.16,10,0,0],[.9,1.8,.8,2.4,.12,0,0,0]],
 exam:[[.25,2.8,2.5,2.6,.15,-5,0,0],[1.6,1.6,2.25,1.1,-.32,20,0,0],[.8,2.4,.3,2.7,.05,0,0,0]],
 concert:[[.8,2.4,1.5,2.2,.1,-5,0,0],[1.05,2.42,1.62,2.25,-.12,5,8,0],[.7,2.25,1.5,2.15,-.05,2,0,0]],
 scarlet:[[2.2,2.8,2.3,2.8,.2,-7,0,0],[1.1,1.4,1.1,1.4,-.3,15,32,0],[.4,2.5,.9,2.4,.1,0,4,0]],
 freestyle:[[.3,2.4,-.7,1.2,.18,-7,15,0],[.8,1.6,-.5,1.5,-.3,18,40,1.1],[.4,2.6,.4,2.5,.12,0,0,0]],
 comet:[[1.4,2.4,1.6,2.6,.22,-8,0,0],[2.5,1.5,2.5,1.5,-.24,15,30,0],[.4,2.6,.5,2.5,-.05,0,0,0]],
 dribble:[[.4,2.5,-.6,1.5,.1,-4,0,0],[-.5,1.7,.5,2.1,-.2,12,8,0],[.2,2.4,.4,2.6,0,0,0,0]],
 header:[[.4,2.6,-.5,1.3,.25,-10,0,0],[-.9,1.3,-.8,1.5,-.48,24,40,0],[.2,2.5,.4,2.5,.02,0,0,0]],
 freekick:[[.4,2.4,-1.1,1.7,.25,-12,0,0],[-.7,1.6,1.1,1.7,-.25,16,0,0],[.5,2.4,.6,2.5,.05,0,0,0]],
 speaker:[[-.2,2.8,.2,2.6,.05,-6,0,0],[1.8,1.8,1.8,1.8,-.15,10,0,0],[.6,2.4,.6,2.4,0,0,0,0]],
 gum:[[.4,2.7,1.9,2.8,.17,-7,0,0],[.8,2.2,1.55,1.5,-.1,8,0,0],[.2,2.7,.5,2.6,0,0,0,0]],
 gumreturn:[[-1.1,2.9,.4,2.4,.2,-10,0,0],[2.1,1.8,.2,2.3,-.31,20,0,0],[1.0,2.3,.2,2.7,.08,0,0,0]],
 joropo:[[.9,1.9,-.5,2.4,.13,-8,6,0],[-.8,1.9,1.25,1.9,-.12,18,16,.3],[1.0,2.3,.4,2.4,.05,0,0,0]],
 angelstep:[[-.4,2.7,1.2,2.1,.18,-7,15,0],[1.0,1.5,-.8,1.3,-.28,23,43,-.35],[.35,2.5,.4,2.6,0,0,0,0]],
 arepas:[[.7,2.4,-1.0,2.75,.15,-5,0,0],[.5,2.5,2.0,1.55,-.25,18,0,0],[.7,2.5,.5,2.4,.04,0,0,0]],
 bodyguard:[[.2,2.9,.3,2.9,.16,-8,0,0],[1.7,1.8,.3,2.65,-.24,18,0,0],[.4,2.7,.5,2.7,0,0,0,0]],
 viral:[[.2,2.6,.7,2.8,.22,-9,0,0],[1.25,2.5,1.35,2.4,-.3,20,32,0],[.4,2.5,.4,2.5,0,0,0,0]],
 camera:[[.85,2.65,1.05,2.7,.1,-4,0,0],[1.3,2.5,1.5,2.6,-.08,6,0,0],[.6,2.4,.6,2.5,0,0,0,0]],
 card:[[.6,2.6,-.8,2.7,.2,-8,0,0],[.4,2.5,1.8,1.5,-.12,14,0,0],[.6,2.4,.5,2.6,0,0,0,0]],
 bills:[[1.3,2.9,1.4,2.9,.16,-4,0,0],[2.5,2.2,2.5,2.2,-.1,4,8,0],[.7,2.6,.8,2.6,0,0,0,0]],
 coins:[[.3,2.6,-.7,2.4,.17,-8,0,0],[1.4,1.6,1.3,1.6,-.2,12,0,0],[.5,2.5,.6,2.4,0,0,0,0]],
 syllables:[[1.15,2.55,.4,2.7,.1,-5,0,0],[1.1,1.8,1.8,1.6,-.2,16,0,0],[.4,2.5,.7,2.6,0,0,0,0]],
 book:[[.2,2.8,2.0,2.9,.19,-9,0,0],[1.6,1.6,1.8,1.8,-.37,23,0,0],[.6,2.5,.7,2.4,0,0,0,0]],
 letters:[[2.0,2.8,.7,2.5,.1,-5,0,0],[2.3,1.8,1.1,1.65,-.2,12,0,0],[.5,2.4,.6,2.5,0,0,0,0]]
};
const oldPose934=techPose;techPose=function(f,b){const a=f.attack,m=a&&techniqueFor(f,a.type),k=m?.pose934,c=choreography934[k];if(!c)return oldPose934(f,b);let p=unit(a.t/a.duration),contact=m.times[0],map=v=>poseFrom(b,{0:v[0],1:v[1],2:v[2],3:v[3],8:v[4],9:v[5],10:v[6],11:v[7]});let q=poseTrack(p,[[0,b],[contact*.55,map(c[0])],[contact,map(c[1])],[Math.min(.95,contact+.20),map(c[2])],[1,b]]);if(k==='solo'||k==='concert')q[1]+=.32*Math.sin(p*48)*Math.sin(Math.PI*p);if(k==='dribble'||k==='freekick'){q[6]=1.8*Math.sin(Math.PI*p);q[7]=1.4*Math.sin(Math.PI*p);}if(k==='header'||k==='viral'){q[6]=1.45*Math.sin(Math.PI*p);q[7]=-1.1*Math.sin(Math.PI*p);}if(k==='joropo'){q[4]=.75*Math.sin(p*22);q[6]=-q[4];q[5]=.35;q[7]=-.35;}if(k==='angelstep'||k==='freestyle'){q[4]=-.6*Math.sin(Math.PI*p);q[6]=1.5*Math.sin(Math.PI*p);q[7]=.8*Math.sin(Math.PI*p);}return q;};
const oldShot934=techShot;techShot=function(f,o,m,damage,index){oldShot934(f,o,m,damage,index);const s=shots.at(-1);if(!s)return;switch(m.style){case 'ballroll934':s.y=s.baseY=FLOOR-f.y-31;s.v=f.face*640;break;case 'guitarwave934':s.v=f.face*370;s.life=2.6;break;case 'concert934':s.v=f.face*490;break;case 'gumreturn934':s.v=f.face*380;s.life=2.3;break;case 'exam934':s.v=f.face*420;break;case 'bills934':s.y-=index*20;break;}};
const oldUpdateShot934=updateTechShot;updateTechShot=function(s,dt){if(s.delay<=0){const t=s.age+dt;if(s.style==='guitarwave934')s.y=s.baseY+36*Math.sin(t*7);if(s.style==='exam934')s.y=s.baseY-38*Math.sin(t*4);if(s.style==='gumreturn934'&&t>.75)s.v=-s.dir*430;if(s.style==='bills934')s.y=s.baseY-30+50*t;if(s.style==='ballroll934'){const old=s.x;s.age+=dt;s.life-=dt;s.x+=s.v*dt;const o=s.target;if(Math.min(old,s.x)-35<=o.x&&Math.max(old,s.x)+35>=o.x&&Math.abs(o.y-s.owner.y)<45&&o.hp>0){hit(s.owner,o,s.damage,'special',.8);s.life=0;burst(o.x,s.y,'#d8f8ff',12);}return;}}return oldUpdateShot934(s,dt);};
const oldDrawShot934=drawTechShot;drawTechShot=function(s){if(!ranged934.has(s.style))return oldDrawShot934(s);if(s.delay>0)return;g.save();g.translate(s.x,s.y);g.scale(s.dir||1,1);const t=s.age||0,z=s.style;g.shadowBlur=10;g.shadowColor=s.color;g.lineWidth=3;g.strokeStyle=s.color;g.fillStyle=s.color;
 if(z==='guitarwave934'){for(let i=0;i<6;i++){g.beginPath();g.ellipse(-i*15,Math.sin(t*9+i)*12,16+i*2,25+i*3,0,-1.1,1.1);g.stroke();}text('♫',5,-7,29,'#fff09c');}
 else if(z==='exam934'){g.rotate(t*7);rect(-20,-27,40,54,'#fff5da');text('PRUEBA',0,-17,9,'#19243f');text('?',0,5,26,'#bd334e');}
 else if(z==='concert934'){for(let i=0;i<4;i++){g.beginPath();g.arc(-i*14,0,15+i*9,-1,1);g.stroke();}text('♫',0,-20,20,'#fff1ab');}else if(z==='sound934'){for(let i=0;i<9;i++){let h=8+18*Math.abs(Math.sin(i*1.7+t*18));rect(-i*9,-h,5,h*2,i%2?'#a3ffdf':'#54cbb4');}g.strokeStyle='#ddfff4';g.strokeRect(-88,-27,92,54);}
 else if(z==='scarlet934'){for(let i=0;i<4;i++){g.rotate(.45);g.beginPath();g.moveTo(-20,0);g.lineTo(20,-25);g.lineTo(32,0);g.closePath();g.fill();}}
 else if(z==='comet934'){for(let i=0;i<4;i++)pixelHeart(-18*i,Math.sin(t*10+i)*7,30-i*4,'#ff65ba');}
 else if(z==='ballroll934'){g.rotate(t*12);ellipse(0,0,19,19,'#f5f5ee');for(let i=0;i<5;i++)ellipse(Math.cos(i*1.256)*11,Math.sin(i*1.256)*11,4,4,'#263249');ellipse(0,0,5,5,'#263249');}
 else if(z==='gum934'||z==='gumreturn934'){g.rotate(t*(z==='gum934'?4:13));ellipse(0,0,24,17,'#f18bc1');ellipse(-6,-5,9,5,'#ffd6eb');if(z==='gumreturn934'){g.strokeStyle='#fff0ff';g.beginPath();g.arc(0,0,32,.2,4.6);g.stroke();}}
 else if(z==='card934'){g.rotate(t*5);rect(-25,-15,50,30,'#213961');rect(-18,-8,12,9,'#ffe397');text('CF',13,5,13,'#fff');}
 else if(z==='bills934'){g.rotate(Math.sin(t*10)*.4);rect(-29,-13,58,26,'#72c996');rect(-24,-9,48,18,'#225d4a');text('$',0,0,19,'#b8f3c5');}
 else if(z==='syllables934'){text(['BA','BE','BI','BO','BU'][(s.index||0)%5],0,0,34,'#f6dcff');}
 g.restore();};
// Props in the hands, not copies of the projectile effect.
const oldProp934=techProp;techProp=function(f,a,p,q){const m=techniqueFor(f,a.type),k=m?.pose934;if(p>.12&&p<.87){g.save();g.translate(28,-135);if(k==='solo'){g.rotate(-.35+Math.sin(p*40)*.08);ellipse(-10,5,25,32,'#a93d8f');ellipse(-4,4,9,9,'#251637');rect(7,-3,67,10,'#ae8754');for(let j=0;j<4;j++)line(5,j*2-2,74,j*2-2,'#fff1c8',1);}else if(k==='camera'){rect(-12,-14,35,26,'#292c45');ellipse(20,-1,12,12,'#a2d9f1');rect(-4,-22,13,8,'#fff6ca');}else if(k==='book'){g.rotate(-.8+2*p);rect(-18,-24,39,48,'#704495');rect(-13,-19,29,38,'#e3d9b0');text('ABC',2,-4,11,'#302747');}else if(k==='freekick'||k==='dribble'){g.translate(18,112);ellipse(0,0,16,16,'#fafafa');ellipse(0,0,6,6,'#222');}g.restore();}return oldProp934(f,a,p,q);};
window.CF934_MOVES=()=>Object.fromEntries(Object.entries(techniques).map(([id,m])=>[id,m.map(x=>({name:x.name,style:x.style,pose:x.pose934,damage:x.damage}))]));
// Distinct release choreography for the four requested fighters' special and ultimate attacks.
const finisherPose934=attackPose;attackPose=function(f,b){const a=f.attack,id=combatSource(f,a?.type),k=a?.type,p=a?unit(a.t/a.duration):0;if(f.gorilla||!['special','ulti'].includes(k))return finisherPose934(f,b);const track=(frames)=>poseTrack(p,[[0,b],...frames.map(([t,x])=>[t,poseFrom(b,x)]),[1,b]]);
 if(id==='alexis'&&k==='special')return track([[.20,{2:-.95,3:2.75,8:.18,6:-.5,7:.35}],[.48,{2:1.72,3:1.65,8:-.28,6:.75,7:-.45,9:16}],[.75,{2:.65,3:2.55}]]);
 if(id==='alexis'&&k==='ulti')return track([[.18,{0:-.8,1:1.6,2:-.6,3:1.8,6:-.85,7:.9,8:.23}],[.53,{0:-.5,1:1.4,2:.8,3:1.6,6:2.1,7:1.9,8:-.27,10:25,9:22}],[.8,{6:.4,7:.2,10:8}]]);
 if(id==='diego'&&k==='special')return track([[.21,{0:.6,1:2.5,2:.7,3:2.5,8:.15}],[.48,{0:1.65,1:1.5,2:1.5,3:1.4,8:-.22,9:20}],[.74,{0:1.05,1:2.5,2:1.05,3:2.5,8:.24,9:-5}]]);
 if(id==='diego'&&k==='ulti')return track([[.16,{0:-.7,1:2.5,2:2.2,3:2.2,8:.12}],[.53,{0:2.5,1:2.0,2:.35,3:1.5,8:-.2,10:22}],[.77,{0:1.1,1:2.8,2:1.8,3:2.7}]]);
 if(id==='chamo'&&k==='special')return track([[.2,{0:1.5,1:2.8,2:.6,3:2.4,8:.16}],[.48,{0:1.9,1:1.65,2:.7,3:2.3,8:-.16,9:12}],[.72,{0:.8,1:2.6,2:.5,3:2.7}]]);
 if(id==='chamo'&&k==='ulti')return track([[.2,{0:2.3,1:2.7,2:2.3,3:2.7,8:.2}],[.53,{0:2.65,1:2.55,2:2.45,3:2.7,8:-.1,10:35}],[.76,{0:1.3,1:1.4,2:1.5,3:1.4,8:-.35,9:18}]]);
 return finisherPose934(f,b);};
const lastResolve934=resolveAttack;resolveAttack=function(f,o,a){let id=combatSource(f,a.type);if(id==='chamo'&&['special','ulti'].includes(a.type)&&!f.gorilla){let n=a.type==='ulti'?6:1;for(let k=0;k<n;k++){techShot(f,o,{style:a.type==='ulti'?'areparain934':'arepaheavy934'},a.damage/n,k);let s=shots.at(-1);s.delay=k*.11;if(a.type==='ulti'){s.x=o.x+(k-2.5)*24;s.y=-25-k*15;s.baseY=s.y;s.v=0;s.vy=200+k*25;s.life=2.3;}else{s.v=f.face*430;s.life=2.2;}}return;}return lastResolve934(f,o,a);};
const arepa934=new Image();arepa934.src='assets/v93/arepa.png';const lastShotUpdate934=updateTechShot;updateTechShot=function(s,dt){if(s.style!=='areparain934')return lastShotUpdate934(s,dt);if(s.delay>0){s.delay-=dt;return;}s.age+=dt;s.life-=dt;s.vy+=650*dt;s.y+=s.vy*dt;let o=s.target,y=FLOOR-o.y;if(o.hp>0&&Math.abs(s.x-o.x)<48&&s.y>y-200&&s.y<y){hit(s.owner,o,s.damage,'special',.42);s.life=0;burst(s.x,s.y,'#f4d590',12);}if(s.y>FLOOR+40)s.life=0;};
const lastShotDraw934=drawTechShot;drawTechShot=function(s){if(!['areparain934','arepaheavy934'].includes(s.style))return lastShotDraw934(s);if(s.delay>0)return;g.save();g.translate(s.x,s.y);g.rotate(s.age*(s.style==='areparain934'?3:6));let r=s.style==='arepaheavy934'?44:24;if(hasImage(arepa934))g.drawImage(arepa934,-r,-r,r*2,r*2);else ellipse(0,0,r,r*.8,'#f4ce7a');g.restore();};
