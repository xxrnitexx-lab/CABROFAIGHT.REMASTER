/* V9.0 mobile combat layout. Fullscreen/rotation are best-effort browser APIs. */
(()=>{
 const game=$('game'), bar=game.querySelector('.gamebar'), arena=$('arena'), touchRoot=$('touch');
 game.insertBefore(bar,arena);
 const rotate=document.createElement('button');rotate.id='mobileRotate';rotate.type='button';rotate.textContent='⛶ Horizontal';rotate.title='Pantalla completa y orientación horizontal';bar.append(rotate);
 const notice=document.createElement('div');notice.id='rotateNotice';notice.setAttribute('role','status');notice.textContent='Gira tu celular para jugar en horizontal. Si no gira, toca Horizontal.';game.insertBefore(notice,arena);
 const mobile=()=>matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<=1100;
 let ownFull=false, locked=false, requesting=false;
 async function landscape(gesture=false){if(!mobile()||requesting)return;requesting=true;try{
  if(gesture&&!document.fullscreenElement&&document.documentElement.requestFullscreen){try{await document.documentElement.requestFullscreen({navigationUI:'hide'});ownFull=true;}catch{}}
  if(screen.orientation?.lock){try{await screen.orientation.lock('landscape');locked=true;}catch{}}
 }finally{requesting=false;if(game.classList.contains('hidden')&&!netDialog.open&&!teamDialog.open&&!avatarDialog.open)release();}}
 function release(){if(locked){try{screen.orientation?.unlock?.();}catch{}locked=false;}if(ownFull){ownFull=false;if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});}}
 function sync(){const active=!game.classList.contains('hidden');document.body.classList.toggle('mobile-combat',active&&mobile());game.classList.toggle('mobile-local',mode==='local');if(active){if(mobile()&&innerHeight>innerWidth)landscape(false);}else if(!netStarted&&!teamActive&&!netDialog.open&&!teamDialog.open){release();}}
 rotate.onclick=()=>landscape(true);
 // Request fullscreen on a genuine gesture, including the online Ready action.
 document.addEventListener('click',e=>{if(!mobile())return;let b=e.target.closest('button');if(!b)return;let t=b.textContent.trim();if((b.id==='next'&&(pick||mode==='story'||mode==='tournament'))||b.id==='onlineReady'&&!netLobby?.ready?.[netSeat]||b.id==='resumeStory'||b.id==='resumeTour'||(b.closest('#teamDialog')&&/^(Estoy listo|¡?Pelear|¡A COMBATIR!|Iniciar combate|Comenzar|Jugar)/i.test(t))||/^(Entrenar con mi luchador|Combate vs CPU)$/i.test(t))landscape(true);},true);
 // On multi-touch, each pointer owns only its own action; release all on interrupted gestures.
 function clearHeld(){touch.forEach(x=>x.clear());keys.clear();physicalKeys.clear();netKeys.clear();if(netStarted&&netSeat===1)netInput();}
 window.addEventListener('blur',clearHeld);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearHeld()});window.addEventListener('orientationchange',clearHeld);window.addEventListener('resize',sync);
 new MutationObserver(sync).observe(game,{attributes:true,attributeFilter:['class']});for(const d of [netDialog,teamDialog])new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['open']});document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)ownFull=false;});
 // Label all existing action buttons for accessibility, including dynamic team controls.
 function tag(){[...touchRoot.querySelectorAll('.touchgroup')].forEach((d,i)=>{d.classList.toggle('move-pad',i%2===0&&i<4);d.classList.toggle('attack-pad',i%2===1&&i<4);for(const b of d.querySelectorAll('button')){const a=b.dataset.act;if(a)b.setAttribute('aria-label',({left:'Izquierda',right:'Derecha',jump:'Saltar',down:'Agacharse',guard:'Defensa',run:'Correr',punch:'Puño',combo:'Cruzado',kick:'Patada',special:'Especial',ulti:'Ultimate',tech1:'Técnica A',tech2:'Técnica B'})[a]||b.textContent);}});}
 new MutationObserver(tag).observe(touchRoot,{childList:true});tag();sync();
})();
