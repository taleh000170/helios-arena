'use strict';
let gun,muzzle,barrel,impact,wallBoxes=[],marks=[],sparksPool=[],beamPool=[];
function buildGun(){
  const raw=new T.Group();
  box(raw,0,0,0,.189,.19,.61,coal,.035);
  box(raw,0,.003,.138,.203,.16,.29,steel,.033);
  box(raw,0,.015,.072,.213,.13,.31,pale,.023);
  box(raw,0,.015,.113,.219,.138,.049,orange,.026);
  box(raw,0,.035,.231,.183,.09,.028,coal,.021);
  box(raw,0,.012,.27,.15,.13,.087,steel,.022);
  box(raw,0,.006,.312,.13,.091,.022,coal,.017);
  box(raw,0,-.074,.34,.147,.117,.23,coal,.032);
  box(raw,0,-.092,.482,.169,.145,.12,orange,.03);
  box(raw,0,-.103,-.026,.127,.235,.127,steel,.012).rotation.x=.17;
  box(raw,0,.012,-.232,.177,.169,.284,0xc45c28,.037);
  tube(raw,0,.004,-.442,.063,.17,coal,'z');
  tube(raw,0,.004,-.54,.07,.07,steel,'z');
  tube(raw,0,.004,-.526,.072,.018,orange,'z');
  box(raw,0,.097,-.04,.105,.025,.51,steel,.01);
  for(let i=0;i<13;i++)box(raw,0,.114,.18-.036*i,.093,.017,.024,coal,.005);
  for(let s of [-1,1]){
    box(raw,s*.078,.019,-.235,.028,.112,.28,pale,.01);
    for(let i=0;i<5;i++)box(raw,s*.092,.034,-.164-.038*i,.008,.035,.021,coal).rotation.x=-.3;
    box(raw,s*.064,.161,.082,.016,.099,.063,coal,.006).rotation.z=s*.163;
    box(raw,s*.07,.13,.082,.02,.025,.065,silver,.004);
    box(raw,s*.052,.102,-.326,.024,.096,.043,coal,.006);
    tube(raw,s*.106,-.012,.195,.015,.011,steel,'x');
    tube(raw,s*.106,-.012,-.03,.015,.011,steel,'x');
  }
  box(raw,0,.207,.082,.121,.014,.063,steel,.006);
  gun=group(camera);gun.add(bake(raw));gun.scale.setScalar(.29);
  const led=flat(0x54fafa);
  for(let j=0;j<5;j++)box(gun,(j-2)*.018,.021,.325,.011,.029,.003,led);
  box(gun,-.108,.045,.02,.005,.009,.121,led);
  box(gun,0,.139,-.342,.009,.032,.016,led);
  muzzle=group(gun,0,0,-.592);muzzle.visible=false;
  for(let i=0;i<4;i++){const m=mesh(muzzle,new T.OctahedronGeometry(.096),flat(i%2?0xff9638:0xfff4b4));m.scale.set(.55,1.35,1.65);m.rotation.z=i*.78}
  barrel=new T.Vector3();
  impact=flat(0x352a25);
  for(let i=0;i<50;i++){const mark=mesh(scene,new T.CircleGeometry(.051,7),impact);mark.visible=false;marks.push(mark)}
  for(let i=0;i<66;i++){
    const s=mesh(scene,new T.OctahedronGeometry(.05),flat([0xff9621,0xffdb66,0xe34914][i%3]));
    s.visible=false;s.userData.v=new T.Vector3();sparksPool.push(s);
  }
  for(let i=0;i<16;i++){
    const b=box(scene,0,0,0,.018,.018,1,flat(0xffcc66));b.visible=false;beamPool.push(b);
  }
  for(let s of [-1,1])for(let i=0;i<2;i++){
    const k=i?'z':'x',lo=new T.Vector3(-17,-1,-17),hi=new T.Vector3(17,4,17);
    if(s===1)lo[k]=16;else hi[k]=-16;
    wallBoxes.push(new T.Box3(lo,hi));
  }
}
function cycle(list){const obj=list.shift();list.push(obj);obj.visible=true;return obj}
function tracer(a,b,fromBot=false){
  const beam=cycle(beamPool);beam.position.copy(a).lerp(b,.5);
  beam.scale.z=a.distanceTo(b);beam.lookAt(b);beam.userData.life=fromBot?.115:.052;
  beam.material.color.set(fromBot?(player.shield?0x33ffff:0xff3316):0xffd675);
}
function sparks(v,n){
  for(let i=0;i<n;i++){
    const s=cycle(sparksPool);s.position.copy(v);s.userData.life=.14+Math.random()*.32;
    s.userData.v.set((Math.random()-.5)*6,Math.random()*5,(Math.random()-.5)*6);
  }
}
function reload(){if(player.ammo<30&&!player.reload)player.reload=1.5}
function shoot(){
  const p=player;
  if(mode!=='play'||!p.ammo||p.reload||p.delay>1e-8)return;
  p.ammo--;p.delay=.125;p.kick=.106;
  const ray=new T.Ray(camera.position,camera.getWorldDirection(new T.Vector3()));
  const tmp=new T.Vector3(),end=ray.at(65,new T.Vector3());
  let block=null,target=null;
  for(const b of [...solids,...wallBoxes]){
    if(ray.intersectBox(b,tmp)&&tmp.distanceTo(ray.origin)<end.distanceTo(ray.origin)){end.copy(tmp);block=b}
  }
  if(ray.direction.y<0&&-ray.origin.y/ray.direction.y<end.distanceTo(ray.origin)){
    ray.at(-ray.origin.y/ray.direction.y,end);block='floor';
  }
  for(const bot of bots){
    if(ray.intersectSphere(new T.Sphere(bot.model.position,.64),tmp)&&tmp.distanceTo(ray.origin)<end.distanceTo(ray.origin)){
      end.copy(tmp);target=bot;
    }
  }
  if(target)struck(target);
  else if(block){
    const norm=new T.Vector3(0,1,0);
    if(block!=='floor')for(const k of ['x','y','z']){
      if(Math.abs(block.min[k]-end[k])<.001||Math.abs(block.max[k]-end[k])<.001){
        norm.set(0,0,0);norm[k]=-Math.sign(ray.direction[k]);break;
      }
    }
    const mark=cycle(marks);mark.position.copy(end).addScaledVector(norm,.055);mark.lookAt(tmp.copy(end).add(norm));
  }
  gun.updateWorldMatrix(true,true);muzzle.getWorldPosition(barrel);tracer(barrel,end);
  if(block||target)sparks(end,4);p.pitch=Math.min(1.47,p.pitch+.004);
}
function weapon(dt){
  const p=player;
  if(p.reload>0){p.reload=Math.max(0,p.reload-dt);if(p.reload<1e-8){p.reload=0;p.ammo=30}}
  const r=Math.sin(p.reload/1.5*Math.PI),k=p.kick/.106;
  gun.position.set(.248+p.bob*.4,-.247+p.bob*.65-.23*r,-.555+.066*k).multiplyScalar(.29);
  gun.rotation.set(.052+.092*k+.48*r,.118+.13*r,-.025-.8*r);
  if(trigger||shotQueued)shoot();shotQueued=false;
  muzzle.visible=p.kick>.061;muzzle.rotation.z=elapsed*20;
  for(const s of sparksPool)if(s.visible){
    const u=s.userData;u.life-=dt;s.visible=u.life>0;s.position.addScaledVector(u.v,dt);
    u.v.y-=12*dt;s.scale.setScalar(Math.max(0,u.life*3));
  }
  for(const b of beamPool)if(b.visible)b.visible=(b.userData.life-=dt)>0;
}
function resetWeapon(){
  for(const a of [marks,beamPool,sparksPool])for(const o of a)o.visible=false;
  muzzle.visible=false;gun.visible=true;weapon(0);
}
