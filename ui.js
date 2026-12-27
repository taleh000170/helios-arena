'use strict';
const el=id=>document.getElementById(id);
function put(id,v){const n=el(id);if(n.textContent!==String(v))n.textContent=v}
let best=0;
try{const n=Number(localStorage.getItem('helios.best'));if(Number.isSafeInteger(n)&&n>=0)best=n}catch{}
function saveBest(){try{localStorage.setItem('helios.best',String(best))}catch{}}
function menu(title,lead,label){
  el('menu').hidden=false;el('hud').hidden=true;
  put('title',title);put('lead',lead);put('label',label);put('best',best);
  if(document.pointerLockElement)document.exitPointerLock();clearKeys();
}
function pauseGame(){
  if(mode!=='play')return;
  mode='pause';menu('ПАУЗА','Волна '+wave+'   /   Счёт '+score+'   /   Здоровье '+player.hp,'Продолжить');
}
function finish(){
  mode='end';menu('ИТОГ','Волна '+wave+'   /   Сбито дронов '+score/100+'   /   Счёт '+score,'Ещё раз');
}
function drawMap(){
  const g=el('map').getContext('2d');g.clearRect(0,0,208,208);g.save();g.translate(104,104);
  g.beginPath();g.arc(0,0,100,0,TAU);g.fillStyle='#0a1a24c9';g.fill();g.lineWidth=2;g.strokeStyle='#ffffff88';g.stroke();g.clip();
  g.rotate(player.yaw);g.scale(6,6);g.translate(-player.x,-player.z);
  g.strokeStyle='#ffffff88';g.lineWidth=.25;g.strokeRect(-16,-16,32,32);g.fillStyle='#bbc9cd66';
  for(const [x,z,w,d] of cover)g.fillRect(x-w/2,z-d/2,w,d);
  for(const b of bots){g.fillStyle=b.charge?'#ffff77':'#ff652d';g.beginPath();g.arc(b.x,b.z,b.charge?1.12:.8,0,TAU);g.fill()}
  g.restore();g.fillStyle='#70ffee';g.beginPath();g.moveTo(104,91);g.lineTo(114,114);g.lineTo(104,109);g.lineTo(94,114);g.fill();
}
let lastMap=-1;
function hud(){
  const p=player;
  put('hp',p.hp);put('ammo',p.ammo);put('wave',String(wave).padStart(2,'0'));put('score',String(score).padStart(6,'0'));
  put('left','ДРОНЫ   '+(remaining+bots.length));put('hint',p.reload?'Перезарядка   '+p.reload.toFixed(1)+' с':!p.ammo?'R  ·  Перезарядить':'');
  put('notice',rest>0?'Волна '+(wave+1)+' через '+Math.ceil(rest)+' с':'');
  el('life').style.width=p.hp+'%';el('life').style.background=p.hp<=30?'#ff633b':'';
  el('ammo').style.color=p.ammo<=6?'#ff793d':'';
  el('damage').style.opacity=(p.damage*2.35).toFixed(2);el('shieldfx').style.opacity=Math.min(1,p.shield*2).toFixed(2);
  el('hit').style.opacity=Number(p.hit>0);put('reward',p.reward?'+100':'');
  put('shieldText',p.shield?'ЩИТ   '+Math.ceil(p.shield)+' с':p.cool?'ЗАРЯД   '+Math.ceil(p.cool)+' с':'E   /   ЩИТ');
  el('shield').style.color=p.cool&&!p.shield?'#dde1df':'';
  if(elapsed-lastMap>.045||elapsed<lastMap||elapsed===0){drawMap();lastMap=elapsed}
}
