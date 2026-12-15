/* V9.3.3: event-driven soundtrack cues, independent impact effects. */
(()=>{
'use strict';
const music = new Audio('assets/v933/violin.mp3'); // source starts at 00:13
music.preload='auto'; music.volume=.5;
const boom = new Audio('assets/v933/explosion.mp3');boom.preload='auto';boom.volume=.92;
let cue=null, requested=false, attempt=0, lastUltimate=null, waveScene=null;
const originalMusic=startMusic;
function silenceBackground(){song.pause();if(musicBus)musicBus.gain.value=0;}
function allowed(){return musicEnabled&&!muted&&!paused;}
function sync(force=false){if(!cue)return;silenceBackground();music.volume=.5;if(!allowed()){music.pause();requested=false;return;}if(music.paused&&(!requested||force)&&!music.ended){requested=true;let serial=++attempt;music.play().catch(()=>{if(serial===attempt)requested=false;});}}
function begin(kind,offset=0){cue=kind;requested=false;attempt++;music.pause();try{music.currentTime=offset;}catch{}sync(true);}
function stop(){if(!cue)return;cue=null;requested=false;attempt++;music.pause();try{music.currentTime=0;}catch{}if(musicEnabled&&!muted)originalMusic();}
function isCofy(){return mode==='story'&&storyRun?.chapter===6&&phase==='storyscene'&&['pythagoras','mathportal','arrival','wave'].includes(storyScene?.event);}
function isSimio(){return mode==='story'&&storyRun?.chapter===4&&((phase==='storyscene'&&['transform','faceoff'].includes(storyScene?.event)&&storyScene?.actors?.some(f=>f.gorilla))||(['intro','fight'].includes(phase)&&p1?.gorilla));}
function explode(){if(muted)return;boom.pause();boom.currentTime=0;boom.volume=.92;boom.play().catch(()=>{});}
startMusic=function(...args){if(cue){sync(true);return;}return originalMusic(...args);};
const apply=storyApplyLine;storyApplyLine=function(...args){const result=apply(...args);waveScene=null;if(isCofy()){if(cue!=='cofy'||storyScene.event==='pythagoras'){const offsets={pythagoras:0,mathportal:5,arrival:9.8,wave:15.3};begin('cofy',offsets[storyScene.event]);}}else if(isSimio()){if((cue!=='simio'&&cue!=='simio-ulti')||storyScene.event==='transform')begin('simio',storyScene.event==='faceoff'?4.5:0);}else stop();return result;};
const animate=storyAnimateScene;storyAnimateScene=function(dt){const s=storyScene, before=s?.t||0;const result=animate(dt);if(s?.event==='wave'&&before<1.85&&s.t>=1.85&&waveScene!==s){waveScene=s;explode();}return result;};
const oldAttack=attack;attack=function(f,o,k,...args){const result=oldAttack(f,o,k,...args);if(result&&mode==='story'&&storyRun?.chapter===4&&f===p1&&f.gorilla&&k==='ulti'&&f.attack!==lastUltimate){lastUltimate=f.attack;begin('simio-ulti',15);}// source 00:28, accent near landing
return result;};
const oldPause=storyPause;storyPause=function(...args){const result=oldPause(...args);if(cue)sync(true);if(paused)boom.pause();return result;};
const oldExit=storyOnExit;storyOnExit=function(...args){stop();boom.pause();lastUltimate=null;return oldExit(...args);};
const enter=storyEnter;storyEnter=function(...args){const result=enter(...args);if(isCofy()||isSimio()){if(!cue&&isSimio())begin('simio',4.5);}else stop();return result;};
for(const id of ['music','sound'])$(id).addEventListener('click',()=>{if(cue)sync(true);if(muted)boom.pause();});
track.addEventListener('change',()=>{if(cue)sync(true);});
for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>{if(cue&&allowed()&&music.paused)sync(true);},{passive:true});
music.addEventListener('ended',stop);
// Stop on victory/defeat, including a skipped or restarted scene. Also catches gamepad pause.
setInterval(()=>{if(!cue)return;if(cue==='cofy'?!isCofy():!isSimio()){stop();return;}if(!allowed()){music.pause();requested=false;}else{silenceBackground();if(music.paused&&!requested)sync();}},150);
})();
