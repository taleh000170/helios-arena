'use strict';
let mode='menu',last=0,frames=0,stamp=0,scale=1,menuTime=0;
function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  const q=Number(el('quality').value)||scale;
  renderer.setSize(Math.round(innerWidth*q),Math.round(innerHeight*q),false);
  if(mode==='pause'||mode==='end')renderer.render(scene,camera);
}
function begin(){
  if(mode!=='pause'){
    clearBots();resetPlayer();resetWeapon();startWave();
  }
  if(mode==='menu'&&!Number(el('quality').value)){scale=Math.min(scale,Math.sqrt(510000/(innerWidth*innerHeight)));resize()}
  hero.model.visible=false;mode='play';el('menu').hidden=true;el('hud').hidden=false;
  put('error','');last=stamp=performance.now();frames=0;hud();
}
async function requestPlay(){
  try{
    await el('screen').requestPointerLock();
    if(document.pointerLockElement===el('screen'))begin();
    else document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)begin()},{once:true});
  }catch{put('error','Браузер не захватил мышь. Нажмите ещё раз или откройте игру в отдельной вкладке.')}
}
function tick(dt){
  if(mode!=='play')return;
  dt=Math.min(.1,Math.max(0,dt));
  elapsed+=dt;rotor.rotation.z+=dt*.09;
  move(dt);weapon(dt);robots(dt);hud();
}
function frame(t){
  requestAnimationFrame(frame);
  const dt=Math.max(0,Math.min(.1,(t-last)/1000));last=t;
  if(mode==='menu'){
    menuTime+=dt;rotor.rotation.z+=dt*.09;
    camera.position.set(0,1.35,12.5);camera.rotation.set(.102,-.1,0,'YXZ');
    const o=hero.model;
    o.visible=true;o.position.copy(camera.position);o.quaternion.copy(camera.quaternion);
    o.translateZ(-3.28);o.translateX(Math.min(camera.aspect,2.1)*.91);o.translateY(.07+Math.sin(menuTime*1.6)*.085);
    o.rotation.set(.15,-.43+Math.cos(menuTime*.61)*.1,-.16+Math.sin(menuTime)*.047);
    o.scale.setScalar(Math.min(1.24,camera.aspect*.73));
  }else if(mode==='play'){
    tick(dt);
    frames++;
    if(t-stamp>=1000){
      const fps=1000*frames/(t-stamp);frames=0;stamp=t;
      put('fps',el('showFPS').checked?Math.round(fps)+' FPS':'');
      if(!Number(el('quality').value)){
        const n=fps<34?Math.min(scale,Math.max(.48,scale-.13)):fps>56&&scale<.98?Math.min(1,scale+.05):scale;
        if(scale!==n){scale=n;resize()}
      }
    }
  }else return;
  renderer.render(scene,camera);
}
function init(three){
  T=three;
  try{
    renderer=new T.WebGLRenderer({canvas:el('screen'),antialias:false,powerPreference:'high-performance'});
    scene=new T.Scene();camera=new T.PerspectiveCamera(67,1,.025,135);scene.add(camera);
    scale=Math.min(1,Math.sqrt(910000/(innerWidth*innerHeight)));resize();
    makeArena();prepareRobots();buildGun();gun.visible=false;bindInput();
    // Прогрев программ материалов до появления противников и первого трассера.
    renderer.compile(scene,camera);
    // Первое появление следа пули не должно останавливать кадр для загрузки геометрии.
    const warm=[...marks,...sparksPool,...beamPool];
    for(const obj of warm){obj.visible=true;obj.position.set(0,0,-2)}
    renderer.render(scene,camera);
    for(const obj of warm)obj.visible=false;
    el('start').onclick=requestPlay;el('settings').onclick=()=>el('options').showModal();
    el('quality').onchange=resize;addEventListener('resize',resize);
    put('best',best);el('start').disabled=false;put('label','Начать игру');requestAnimationFrame(frame);
  }catch(err){
    console.error(err);put('label','Недоступно');put('error','Не удалось запустить 3D. Включите аппаратное ускорение и WebGL в браузере.');
  }
}
async function loadGame(){
  if(matchMedia('(pointer:coarse) and (hover:none)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent)){
    put('lead','Для игры нужны компьютер, клавиатура и мышь. Откройте эту ссылку на компьютере.');
    el('controls').hidden=document.querySelector('.actions').hidden=true;put('status','');return;
  }
  if(location.protocol!=='file:'&&!['127.0.0.1','localhost'].includes(location.hostname)){
    try{
      const lib=await Promise.race([import('three'),new Promise((_,fail)=>setTimeout(fail,1900))]);
      init(lib);return;
    }catch{/* При недоступности CDN загружаем ту же версию из комплекта. */}
  }
  const s=document.createElement('script');s.src='three.min.js';s.onload=()=>init(window.THREE);
  s.onerror=()=>put('error','Не найден three.min.js. Распакуйте всю папку игры.');document.head.append(s);
}
loadGame();
