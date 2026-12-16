/* V9.3.6: one music bus per context. Story overrides holiday mode. */
(()=>{'use strict';
const violin=new Audio('assets/v933/violin.mp3'), epic=new Audio('assets/v936/m3.mp3'), xmas=new Audio('assets/v936/m4.mp3'),boom=new Audio('assets/v933/explosion.mp3');
for(const a of [violin,epic,xmas]){a.loop=true;a.preload='metadata';}boom.volume=.92;
let active=null, context='', waveScene=null, lastCue=null, lastBase=track.value, unlocked=false, volume=50;
try{volume=Math.min(100,Math.max(0,Number(localStorage.getItem('cf936-xmas-volume')??50)));}catch{}
window.cf936Volume=()=>volume;window.cf936SetVolume=v=>{volume=Math.min(100,Math.max(0,+v||0));try{localStorage.setItem('cf936-xmas-volume',volume);}catch{}xmas.volume=volume/100;};
const original=startMusic;
function stopCustom(){for(const a of [violin,epic,xmas])a.pause();active=null;}
function storyActive(){return mode==='story'&&!!storyRun;}
function wanted(){return storyActive()?([4,6].includes(storyRun.chapter)?'violin':'story'):document.body.classList.contains('cf936-christmas')?'christmas':'normal';}
function lockTrack(k){if(k==='normal'){if(track.disabled){track.disabled=false;track.value=lastBase;}return;}if(!track.disabled)lastBase=track.value;track.disabled=true;track.value=k==='christmas'?'4':k==='violin'?'5':'3';}
for(const [v,label] of [['3','CABROFAIGHT M3 · HISTORIA'],['4','CABROFAIGHT M4 · NAVIDAD'],['5','VIOLÍN · CAPÍTULOS 5 Y 7']]){const o=new Option(label,v);o.disabled=true;track.add(o);}
function silence(){song.pause();if(musicBus)musicBus.gain.value=0;}
function sync(force=false){const k=wanted(),changed=k!==context;lockTrack(k);if(changed){stopCustom();context=k;lastCue=null;if(k==='normal'){if(musicEnabled&&!muted&&unlocked)original();return;}}if(k==='normal')return;silence();const a=k==='story'?epic:k==='christmas'?xmas:violin;if(active!==a){active=a;try{a.currentTime=0;}catch{}}a.volume=k==='story'?.35:k==='christmas'?volume/100:.5;if(!musicEnabled||muted||paused){a.pause();return;}if((force||changed||a.paused)&&unlocked&&!a._pending){a._pending=true;a.play().catch(()=>{}).finally(()=>{a._pending=false;});}}
function cue(offset){if(wanted()!=='violin')return;sync();try{violin.currentTime=offset;}catch{}sync(true);}
function explode(){if(muted)return;boom.pause();boom.currentTime=0;boom.volume=.92;boom.play().catch(()=>{});}
startMusic=function(...args){unlocked=true;if(wanted()==='normal'){if(context!=='normal')sync();return original(...args);}sync(true);};
const apply=storyApplyLine;storyApplyLine=function(...args){let r=apply(...args);sync();let e=storyScene?.event;if(storyActive()&&((storyRun.chapter===6&&e==='pythagoras')||(storyRun.chapter===4&&e==='transform'))&&lastCue!==storyScene){lastCue=storyScene;cue(0);}return r;};
const animate=storyAnimateScene;storyAnimateScene=function(dt){let s=storyScene,before=s?.t||0,r=animate(dt);if(s?.event==='wave'&&before<1.85&&s.t>=1.85&&waveScene!==s){waveScene=s;explode();}return r;};
const enter=storyEnter;storyEnter=function(...args){let r=enter(...args);sync(true);return r;};
const oldExit=storyOnExit;storyOnExit=function(...args){stopCustom();boom.pause();let r=oldExit(...args);sync();return r;};
const oldPause=storyPause;storyPause=function(...args){let r=oldPause(...args);sync(true);if(paused)boom.pause();return r;};
// Remove legacy M1/M2 handlers while the soundtrack is locked. The existing toggle buttons keep their settings.
const oldChange=track.onchange;track.onchange=function(e){if(wanted()==='normal'&&['0','1','2'].includes(track.value)){oldChange.call(this,e);}else sync(true);};
for(const id of ['music','sound'])$(id).addEventListener('click',()=>sync(true));
for(const e of ['pointerdown','keydown'])document.addEventListener(e,()=>{unlocked=true;sync(true);},{passive:true});
setInterval(()=>sync(),150);window.cf936SyncAudio=()=>sync(true);
})();
