'use strict';
let lights,pool=[],bots=[],paths=[],prototypeDrone,shadeMat,hero;
let wave,remaining,rest,score,elapsed;
function droneParts(){
  const o=new T.Group();
  box(o,0,0,0,1.05,.82,.81,coal,.19);
  box(o,0,.03,.06,1.11,.7,.76,pale,.17);
  box(o,0,.04,.16,1.15,.42,.67,steel,.14);
  box(o,0,.06,.32,1.05,.32,.38,coal,.11);
  box(o,0,.395,-.03,.82,.13,.69,orange,.045);
  box(o,0,.442,.15,.29,.085,.38,pale,.025);
  box(o,0,-.335,.15,.76,.19,.56,orange,.07);
  tube(o,0,-.46,0,.32,.16,steel);tube(o,0,-.56,0,.26,.055,coal);
  tube(o,0,.065,.51,.27,.15,steel,'z',16);tube(o,0,.065,.585,.215,.066,0x10131c,'z',16);
  tube(o,0,.065,.62,.173,.035,0xaf3619,'z',16);
  for(let i of [-1,1]){
    tube(o,.63*i,0,0,.145,.42,steel,'x');
    const pod=group(o,.81*i,-.015,0);pod.rotation.z=i*.19;
    box(pod,0,0,0,.32,.86,.54,coal,.1);
    box(pod,0,.18,0,.4,.51,.59,orange,.095);
    box(pod,0,.16,.29,.31,.23,.06,pale,.035);
    box(pod,0,.16,.329,.21,.117,.03,coal,.026);
    box(pod,0,-.22,.04,.33,.2,.6,pale,.025);
    tube(pod,0,-.33,0,.19,.15,steel);
    tube(pod,0,-.449,0,.137,.09,orange);
    box(pod,0,.46,-.1,.19,.12,.28,steel,.035);
    tube(o,i*.39,-.23,.37,.11,.39,steel,'z');tube(o,i*.39,-.23,.57,.081,.05,coal,'z');
    box(o,i*.4,.26,.45,.17,.052,.045,orange);
    for(let j=0;j<3;j++)box(o,i*(.33+j*.067),.046,.511,.03,.099,.022,silver);
    const antenna=group(o,.34*i,.37,-.29);antenna.rotation.z=-i*.19;
    box(antenna,0,.15,0,.048,.42,.06,coal);box(antenna,0,.34,0,.05,.058,.063,orange);
  }
  return bake(o);
}
function makeDrone(){
  const model=group(scene),body=prototypeDrone.clone();body.material=prototypeDrone.material.clone();model.add(body);
  const glow=new T.Sprite(new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));glow.scale.set(1,1,1);glow.position.set(0,.065,.71);model.add(glow);
  if(!lights){
  const leds=new T.Group();
  tube(leds,0,.065,.64,.14,.045,0xff3a0c,'z',20);
  tube(leds,0,.065,.665,.079,.014,0xffecc9,'z',16);
  const plume=0x71fbff;tube(leds,0,-.596,0,.224,.082,plume);
  for(let i of [-1,1]){
    tube(leds,.91*i,-.5,0,.103,.08,plume);
    tube(leds,i*.39,-.23,.6,.046,.023,0xff390c,'z');
  }
  lights=bake(leds);lights.material=new T.MeshBasicMaterial({vertexColors:true});
  }
  model.add(lights.clone());
  const shade=mesh(scene,new T.PlaneGeometry(2.4,1.8),shadeMat);shade.rotation.x=-Math.PI/2;
  model.visible=shade.visible=false;
  return {model,body,shade};
}
// Граф углов расширенных ящиков. Прямой путь всегда имеет приоритет.
function clearRoute(a,b){
  for(const s of solids){
    let lo=0,hi=1;
    for(const k of ['x','z']){
      const delta=b[k]-a[k],min=s.min[k]-.64,max=s.max[k]+.64;
      if(Math.abs(delta)<1e-6){if(a[k]<min||a[k]>max){lo=2;break}continue}
      const u=(min-a[k])/delta,v=(max-a[k])/delta;
      lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
    }
    if(lo<=hi)return false;
  }
  return true;
}
const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
let glowMap;
function prepareRobots(){
  glowMap=texture(64,64,c=>{const g=c.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#ffb342ee');g.addColorStop(.31,'#ff4a0aa0');g.addColorStop(1,'#ff350000');c.fillStyle=g;c.fillRect(0,0,64,64)});
  prototypeDrone=droneParts();
  shadeMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(64,64,c=>{
    const g=c.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#1b1524aa');g.addColorStop(1,'#231a2100');c.fillStyle=g;c.fillRect(0,0,64,64);
  })});
  hero=makeDrone();
  for(let i=0;i<12;i++)pool.push(makeDrone());
  for(const b of solids)for(const x of [b.min.x-.79,b.max.x+.79])for(const z of [b.min.z-.79,b.max.z+.79])paths.push({x,z});
  paths.forEach(a=>a.links=paths.filter(b=>a!==b&&clearRoute(a,b)).map(b=>[b,dist(a,b)]));
}
function updateRoutes(){
  let open=[];
  for(const a of paths){a.cost=clearRoute(a,player)?dist(a,player):Infinity;if(isFinite(a.cost))open.push(a)}
  if(!open.length){
    const n=paths.reduce((a,b)=>dist(a,player)<dist(b,player)?a:b);n.cost=0;open.push(n);
  }
  while(open.length){
    const n=open.pop();
    for(const [b,d] of n.links)if(b.cost>n.cost+d){b.cost=n.cost+d;open.push(b)}
  }
}
function targetFor(b){
  if(clearRoute(b,player))return player;
  let best=Infinity,chosen=player;
  for(const n of paths){
    const d=dist(b,n);
    if(d>.14&&n.cost+d<best&&clearRoute(b,n)){best=n.cost+d;chosen=n}
  }
  return chosen;
}
function spawnBot(){
  const b=pool.find(o=>!o.model.visible);if(!b)return;
  let x,z;
  for(let i=0;i<160;i++){
    if(wave===1){[x,z]=[[-7,1],[0,3.8],[7,1]][bots.length]}
    else{x=Math.random()*29-14.5;z=Math.random()*29-14.5}
    if(dist({x,z},player)>8&&!solids.some(s=>overlaps(x,z,1,s))&&!bots.some(a=>dist(a,{x,z})<2))break;
    if(i===159||wave===1)return;
  }
  Object.assign(b,{x,z,y:0,hp:3,charge:0,cool:1.75+Math.random()*1.8,flash:0,seed:Math.random()*TAU,dest:null});
  b.model.visible=b.shade.visible=true;b.body.material.emissive.set(0);
  b.model.position.set(x,1.37,z);b.shade.position.set(x,.012,z);bots.push(b);remaining--;
}
let navClock=0;
function startWave(){
  wave++;remaining=wave*2+1;rest=0;navClock=0;
  const count=Math.min(remaining,12);for(let i=0;i<count;i++)spawnBot()
}
function clearBots(){
  for(const a of pool)a.model.visible=a.shade.visible=false;
  bots=[];remaining=rest=score=wave=elapsed=0;
}
function struck(b){
  b.flash=.1;player.hit=.125;
  if(--b.hp)return;
  score+=100;player.reward=.56;
  sparks(b.model.position,18);bots.splice(bots.indexOf(b),1);b.model.visible=b.shade.visible=false;
  if(score>best){best=score;saveBest()}
  if(!bots.length&&!remaining){rest=5;player.hp=Math.min(100,player.hp+20)}
}
const sight=()=>new T.Ray();
function sees(b){
  const v=b.model.position,d=camera.position.clone().sub(v),len=d.length();
  const ray=sight().set(v,d.normalize()),tmp=new T.Vector3();
  return !solids.some(a=>ray.intersectBox(a,tmp)&&tmp.distanceTo(v)<len);
}
function robots(dt){
  if(rest>0){rest-=dt;if(rest<=0)startWave();return}
  if(remaining&&bots.length<12)spawnBot();
  navClock-=dt;const plan=navClock<=0;
  if(plan){updateRoutes();navClock=.32}
  for(const b of bots){
    if(plan||!b.dest)b.dest=targetFor(b);
    const d=dist(b,player),visible=sees(b);
    let dx=0,dz=0;
    if((d>5||!visible)&&!b.charge){
      const len=Math.max(.01,dist(b,b.dest));
      dx=(b.dest.x-b.x)/len;dz=(b.dest.z-b.z)/len;
    }
    for(const o of bots)if(o!==b){
      const sep=dist(b,o);
      if(sep<2.1){const f=(2.1-sep)/Math.max(sep,.01);dx+=(b.x-o.x)*f;dz+=(b.z-o.z)*f}
    }
    if(d<2.6){dx+=(b.x-player.x);dz+=(b.z-player.z)}
    const m=Math.min(3,1.46+wave*.11)*dt/Math.max(1,Math.hypot(dx,dz));
    slide(b,dx*m,dz*m,.68);
    b.model.position.set(b.x,1.39+.105*Math.sin(elapsed*3+b.seed),b.z);
    b.shade.position.set(b.x+.26,.012,b.z-.15);
    b.model.lookAt(camera.position);b.model.rotation.z+=Math.sin(elapsed*2+b.seed)*.055;
    b.cool-=dt;b.flash-=dt;
    if(b.charge>0){
      b.charge-=dt;
      if(b.charge<=0){
        b.charge=0;b.cool=2.65+Math.random()*1.85;
        if(sees(b)){
          tracer(b.model.position,camera.localToWorld(new T.Vector3(-.26,-.21,-.47)),true);
          if(!player.shield){player.hp=Math.max(0,player.hp-10);player.damage=.4}
          if(!player.hp){finish();return}
        }
      }
    }else if(b.cool<=0&&visible&&d<19)b.charge=.5;
    b.body.material.emissive.set(b.flash>0?0xffb27a:b.charge?0xf32508:0x000000);

  }
}
