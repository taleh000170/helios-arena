'use strict';
let player,keys={},trigger=false,shotQueued=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function overlaps(x,z,r,b){
  return x>b.min.x-r && x<b.max.x+r && z>b.min.z-r && z<b.max.z+r;
}
function slide(p,dx,dz,r){
  const limit=HALF-r;
  for(const [k,d] of [['x',dx],['z',dz]]){
    if(!d)continue;
    p[k]=clamp(p[k]+d,-limit,limit);
    for(const b of solids){
      if(p.y>=b.max.y||!overlaps(p.x,p.z,r,b))continue;
      p[k]=d>0?b.min[k]-r:b.max[k]+r;
    }
  }
}
function resetPlayer(){
  player={x:0,z:13,y:0,yaw:0,pitch:0,vy:0,landed:true,hp:100,shield:0,cool:0,
    damage:0,step:0,bob:0,ammo:30,reload:0,delay:0,kick:0,hit:0,reward:0};
  clearKeys();placeCamera();
}
function clearKeys(){keys={};trigger=shotQueued=false}
function placeCamera(){
  let p=player;camera.position.set(p.x,p.y+1.57+p.bob,p.z);
  camera.rotation.set(p.pitch,p.yaw,0,'YXZ');camera.updateMatrixWorld();
}
function move(dt){
  const p=player,x=(+!!keys.KeyD)-(+!!keys.KeyA),z=(+!!keys.KeyS)-(+!!keys.KeyW);
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),m=Math.hypot(x,z);
  const step=(keys.ShiftLeft||keys.ShiftRight?8.2:5.2)*dt/(m||1);
  slide(p,(x*c+z*s)*step,(-x*s+z*c)*step,.35);
  let ground=0;
  for(const b of solids)if(overlaps(p.x,p.z,.35,b)&&p.y>=b.max.y)ground=Math.max(ground,b.max.y);
  p.vy-=20*dt;p.y+=p.vy*dt;p.landed=p.y<=ground;
  if(p.landed){p.y=ground;p.vy=0}
  if(m&&p.landed)p.step+=step*2.35;
  p.bob=m&&p.landed?Math.sin(p.step)*.027:0;
  for(const field of ['damage','shield','cool','kick','hit','reward','delay'])p[field]=Math.max(0,p[field]-dt);
  placeCamera();
}
function bindInput(){
  addEventListener('keydown',e=>{
    if(mode!=='play')return;
    if(e.code==='Escape'){pauseGame();return}
    if(e.repeat)return;keys[e.code]=true;
    if(e.code==='Space'){e.preventDefault();if(player.landed){player.vy=8.15;player.landed=false}}
    if(e.code==='KeyR')reload();
    if(e.code==='KeyE'&&!player.cool){player.shield=3;player.cool=15}
  });
  addEventListener('keyup',e=>{keys[e.code]=false});
  document.addEventListener('mousemove',e=>{
    if(mode!=='play'||!document.pointerLockElement)return;
    const sens=Number(el('sense').value)*.002;
    player.yaw-=e.movementX*sens;player.pitch=clamp(player.pitch-e.movementY*sens,-1.47,1.47);
  });
  el('screen').addEventListener('mousedown',e=>{if(mode==='play'&&e.button===0)trigger=shotQueued=true});
  addEventListener('mouseup',e=>{if(e.button===0)trigger=false});
  document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)pauseGame()});
  addEventListener('blur',pauseGame);document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});
}
