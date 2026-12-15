// Execute the actual combat functions from game-3.js in a deterministic headless harness.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync(require('path').join(__dirname,'../public/assets/game-3.js'),'utf8');
const a=s.slice(s.indexOf('const normalAttacks=new Set'),s.indexOf('function projectile('));
const b=s.slice(s.indexOf('function resolveAttack('),s.indexOf('function cpuDecision('));
const ctx=vm.createContext({console,assert});
vm.runInContext(`let mode='local',phase='fight',difficulty=1,p1,p2,hitStop=0,flash=0,shake=0,fx=[],sparks=[],shots=[],FLOOR=445,renderScale=1,storyEncounter=null,dummy=false;const finite=(x,d=0)=>Number.isFinite(x)?x:d,clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),rand=(a,b)=>(a+b)/2,combatSource=(f,t)=>f.r.id,neutral=()=>Array(14).fill(0),isTech=()=>false,sound=()=>{},say=()=>{},jjShout=()=>{};`,ctx);
vm.runInContext(a+b,ctx);
vm.runInContext(`function fighter(x){return {r:{id:'matteo',special:'Guitarra',ulti:'ULTI',color:'#fff'},x,y:0,face:1,hp:100,energy:0,cool:0,stun:0,down:0,guard:false,crouch:false,normalLock:0,attack:null,visual:Array(14).fill(0),normalQueue:[]};}
function pair(){p1=fighter(400);p2=fighter(478);p2.face=-1;}
function tick(t){for(let n=0;n<t*120;n++){p2.stun=Math.max(0,p2.stun-1/120);if(p1.attack)advanceAttack(p1,p2,1/120);}}
pair();assert(attack(p1,p2,'punch'));assert(attack(p1,p2,'combo'));tick(.20);assert.equal(p1.attack.type,'combo');assert.equal(p1.attack.flowDepth,2);assert(attack(p1,p2,'kick'));tick(.30);assert.equal(p1.attack.type,'kick');assert.equal(p1.attack.flowDepth,3);tick(.43);assert.equal(p1.hitCount,3);assert(p2.hp<92&&p2.hp>90);console.log('PASS confirmed 3-hit string with damage scaling');
pair();p2.guard=true;assert(attack(p1,p2,'punch'));assert(attack(p1,p2,'combo'));tick(.22);assert.equal(p1.attack.type,'punch');assert.equal(p1.attack.flowHit,false);assert(p2.hp>99);console.log('PASS blocked attack cannot cancel');
pair();p2.guard=true;p1.crouch=true;attack(p1,p2,'kick');assert.equal(p1.attack.low,true);hit(p1,p2,3,'kick');assert.equal(p2.hp,97);pair();p2.guard=true;p2.crouch=true;p1.crouch=true;attack(p1,p2,'kick');hit(p1,p2,3,'kick');assert(p2.hp>99);pair();p2.guard=true;p2.crouch=true;p1.y=40;attack(p1,p2,'kick');hit(p1,p2,3,'kick');assert.equal(p2.hp,97);console.log('PASS low and overhead defense');
pair();p2.x=700;attack(p1,p2,'punch');tick(.4);assert.equal(p2.hp,100);assert(p1.normalLock>.1);console.log('PASS whiff recovery');
pair();mode='story';attack(p1,p2,'punch');attack(p1,p2,'combo');tick(.20);assert.equal(p1.attack.type,'punch');assert.equal(p1.attack.duration,.32);console.log('PASS original story timing');`,ctx);
