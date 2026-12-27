'use strict';
let T,scene,camera,renderer,rotor,sunLight;
const HALF=16, TAU=2*Math.PI;
const cover=[
  [-5,9,3,2,1.3],[5,9,3,2,1.3],[-10,5,2,4,2.7],[10,5,2,4,2.7],
  [-3.6,2,3.8,2,2.65],[3.6,2,3.8,2,2.65],[0,-4,3.1,2.3,1.25],
  [-8,-6,2.5,4,2.65],[8,-6,2.5,4,2.65],[-4,-11,2,2,1.25],[4,-11,2,2,1.25],
  [-13,11,2,2,1.25],[13,11,2,2,1.25],[-13,-11,2,2,1.25],[13,-11,2,2,1.25]
];
const steel=0x323d48,coal=0x192331,pale=0xf4eee0,orange=0xf65b23,silver=0x8b9ba3;
const solids=[];
function mesh(p,g,c,x=0,y=0,z=0){
  const m=new T.Mesh(g,c.isMaterial?c:new T.MeshLambertMaterial({color:c}));
  m.position.set(x,y,z);p.add(m);return m;
}
function box(p,x,y,z,w,h,d,c,bevel=0){
  if(!bevel)return mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
  const a=w/2,b=h/2,e=Math.min(bevel,a*.8,b*.8);
  const s=new T.Shape();
  s.moveTo(-a+e,-b);s.lineTo(a-e,-b);s.lineTo(a,-b+e);s.lineTo(a,b-e);s.lineTo(a-e,b);
  s.lineTo(-a+e,b);s.lineTo(-a,b-e);s.lineTo(-a,-b+e);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);
  return mesh(p,g,c,x,y,z);
}
function tube(p,x,y,z,r,h,c,axis='y',n=12){
  const m=mesh(p,new T.CylinderGeometry(r,r,h,n),c,x,y,z);
  if(axis==='z')m.rotation.x=Math.PI/2;if(axis==='x')m.rotation.z=Math.PI/2;return m;
}
function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function flat(c){return new T.MeshBasicMaterial({color:c})}
// Склеиваем неподвижные детали в один меш с цветами вершин.
function bake(g){
  const pos=[],nor=[],col=[];
  g.updateMatrixWorld(true);
  g.traverse(o=>{
    if(!o.isMesh)return;
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
    geo.applyMatrix4(o.matrixWorld);
    pos.push(...geo.attributes.position.array);nor.push(...geo.attributes.normal.array);
    const c=o.material.color;
    for(let i=0;i<geo.attributes.position.count;i++)col.push(c.r,c.g,c.b);
    geo.dispose();o.geometry.dispose();o.material.dispose();
  });
  const a=new T.BufferGeometry();
  for(const [k,v] of [['position',pos],['normal',nor],['color',col]])a.setAttribute(k,new T.Float32BufferAttribute(v,3));
  return new T.Mesh(a,new T.MeshLambertMaterial({vertexColors:true}));
}
function texture(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function floorMap(){
  return texture(2048,2048,(c,w)=>{
    c.scale(64,64);c.translate(16,16);
    c.fillStyle='#817e78';c.fillRect(-16,-16,32,32);
    for(let i=-16;i<16;i+=2)for(let j=-16;j<16;j+=2){
      c.fillStyle=['#d1b99d','#d5bda2','#d7c0a5','#cbb69f'][Math.floor(Math.random()*4)];c.fillRect(i+.014,j+.014,1.972,1.972);
      c.fillStyle='#826c5d77';for(let a of [.09,1.87])for(let b of [.09,1.87])c.fillRect(i+a,j+b,.042,.042);
    }
    for(let i=0;i<50000;i++){c.fillStyle=i%2?'#ffffff24':'#542b1519';c.fillRect(Math.random()*32-16,Math.random()*32-16,Math.random()*.09,.02)}
    c.lineWidth=.09;
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);
      c.fillStyle='#605850';c.fillRect(-1.36,5,2.72,11);c.fillStyle='#887f72';c.fillRect(-1.21,5,2.42,11);
      c.fillStyle='#e77829';c.fillRect(-1.34,5,.12,11);c.fillRect(1.22,5,.12,11);
      c.fillStyle='#fae8c9';for(let n=5;n<16;n+=.55)c.fillRect(-1.12,n,.2,.08);
      for(let j=0;j<3;j++){c.beginPath();c.moveTo(-.52,6+j*.4);c.lineTo(0,5.75+j*.4);c.lineTo(.52,6+j*.4);c.strokeStyle='#ffdb9c';c.stroke()}
      c.strokeStyle='#f9ebc8';c.strokeRect(-14.8,-14.8,29.6,29.6);
    }
    for(let r of [2.4,2.65]){c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle='#f9e8ca';c.stroke()}
    for(const [x,z,b,d] of cover){c.strokeStyle='#fff3c9';c.strokeRect(x-b/2-.23,z-d/2-.23,b+.46,d+.46)}
    c.fillStyle='#24293450';c.fillRect(-16,-16,3.8,32);c.fillRect(-12.2,12.85,28.2,3.15);
    for(const [x,z,b,d,h] of cover){
      const l=x-b/2,t=z-d/2,r=x+b/2,u=z+d/2,dx=.95*h,dz=-.78*h;
      c.beginPath();c.moveTo(l,t);for(const [a,f] of [[l+dx,t+dz],[r+dx,t+dz],[r+dx,u+dz],[r,u],[l,u]])c.lineTo(a,f);
      c.closePath();c.fillStyle='#22233769';c.fill();
      c.shadowColor='#362613ac';c.shadowBlur=22;c.fillStyle='#62584b';c.fillRect(l,t,b,d);c.shadowBlur=0;
    }
  });
}
function makeArena(){
  scene.background=new T.Color(0xffdbad);scene.fog=new T.FogExp2(0xffd5a5,.019);
  const sky=new T.Mesh(new T.SphereGeometry(102,40,36),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 dir;void main(){vec3 v=normalize(dir);float s=distance(v,normalize(vec3(.26,.46,-1.)));vec3 a=mix(vec3(1.,.844,.63),vec3(.17,.53,.73),smoothstep(.0,.56,v.y));a+=vec3(1.,.64,.26)*(.08/(s+.09)+1.-smoothstep(.056,.06,s));gl_FragColor=vec4(a,1.);}'
  }));scene.add(sky);
  scene.add(new T.HemisphereLight(0xfff9f0,0xd4bac0,1.85));
  sunLight=new T.DirectionalLight(0xffeed6,2.45);sunLight.position.set(-9.5,10,7.8);scene.add(sunLight);
  const floor=mesh(scene,new T.PlaneGeometry(32,32),new T.MeshBasicMaterial({map:floorMap()}));floor.rotation.x=-Math.PI/2;
  const station=new T.Group();
  for(const [x,z,w,d,h] of cover){
    solids.push(new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2)));
    const big=h>2, color=big?0xe8dfce:0xe6782e;
    box(station,x,h/2,z,w-.04,h-.03,d-.04,steel,.12);
    for(const side of [-1,1]){
      const f=group(station,x,0,z);f.rotation.y=side<0?Math.PI:0;
      box(f,0,h*.5,d/2-.04,w-.23,h-.28,.08,color,.14);
      box(f,0,h*.5,d/2,w-.56,h*.47,.025,big?0xb5b3aa:0xcc5419,.12);
      box(f,0,h*.53,d/2+.02,w-.77,h*.34,.02,color,.075);
      box(f,0,h*.23,d/2+.02,w*.46,.09,.04,coal);
      for(let j=0;j<5;j++)box(f,(j-2)*.12,h*.23,d/2+.042,.066,.085,.02,0xffcb61).rotation.z=-.42;
      box(f,w*.5-.19,h*.5,0,.15,h,d,coal);
      box(f,w*.5-.125,h*.5,0,.08,h*.6,d,steel);
      box(f,w*.5-.047,h*.5,0,.1,h-.34,d-.55,color);
      box(f,w*.5-.03,h*.55,0,.08,.19,d-.54,big?orange:steel);
      for(let a of [-1,1])box(f,a*(w*.5-.2),h*.82,d*.5,.1,.095,.03,0xffdb82);
    }
    box(station,x,h-.025,z,w-.63,.05,d-.4,silver);
  }
  const badge=texture(512,256,(c,w,h)=>{
    c.fillStyle='#ed622b';c.fillRect(0,0,w,h);c.fillStyle='#ffeccc';
    c.font='900 170px Arial';c.fillText('07',22,185);
    c.font='bold 46px Arial';c.fillText('SOLAR',240,107);c.fillText('ARRAY',240,160);c.fillRect(24,213,455,8)
  });
  for(let n=0;n<4;n++){
    const wall=group(station);wall.rotation.y=n*Math.PI/2;
    const s=mesh(scene,new T.PlaneGeometry(4,2),new T.MeshLambertMaterial({map:badge}),0,2.42,-15.86);
    s.position.applyAxisAngle(new T.Vector3(0,1,0),wall.rotation.y);s.rotation.y=wall.rotation.y;
    for(let k=-14;k<=14;k+=4){
      box(wall,k,2,-16.3,3.98,4,.6,0xc0ad98);
      box(wall,k,.46,-16.01,3.98,.65,.1,steel);
      box(wall,k,1,-16.01,3.98,.12,.1,orange);
      box(wall,k,3.94,-16.1,4,.2,.5,coal);
      box(wall,k,3.72,-16,3.88,.18,.1,0xf5ebd0);
      if(Math.abs(k)>3){
        box(wall,k,2.38,-16.03,3.6,1.95,.16,0xac9987);
        box(wall,k,2.39,-16.01,3.38,1.78,.2,0xe3d1ba);
        for(let l=0;l<4;l++)box(wall,k+.9,1.78+.12*l,-15.9,.86,.06,.02,steel);
      }
      box(wall,k-2,2.15,-16.08,.22,4.3,.46,steel);
    }
    for(let j of [-1,1]){
      box(wall,3*j,2.6,-16.3,.7,5.2,.95,coal);box(wall,3*j,2.9,-15.9,.53,4.2,.16,orange);
      box(wall,3*j,3.8,-15.78,.32,1.34,.1,pale);
      const tower=group(wall,j*10,0,-20);
      tube(tower,0,3.3,0,1.5,6.6,pale);tube(tower,0,5.6,0,1.55,1,orange);tube(tower,0,6.65,0,1.64,.4,steel);
      tube(tower,0,7.8,0,.12,2.2,coal);tube(tower,0,9.3,0,.05,1.2,coal);
      for(let k=0;k<4;k++)box(tower,.66*j,7.1+k*.45,0,1.65,.055,.09,coal);
      for(let k=0;k<3;k++){
        const panel=group(wall,j*(5+4*k),6.2,-26);panel.rotation.x=-.57;panel.rotation.y=j*.19;
        box(panel,0,0,0,3.93,4.8,.18,0x243b53);
        for(let u=-2;u<=2;u++)box(panel,u*.94,0,.1,.045,4.8,.045,silver);
        for(let v=-3;v<=3;v++)box(panel,0,v*.76,.1,3.92,.045,.045,silver);
        box(wall,j*(5+4*k),3,-26,.35,6,.45,steel);
      }
    }
    box(wall,0,4.8,-16.3,6,.73,1,steel);box(wall,0,4.82,-15.78,4.6,.12,.1,0xffce68);
  }
  // Дальний план и гелиостат.
  for(let i=0;i<72;i++){
    const a=TAU*i/72,r=40+Math.random()*16,h=7+Math.random()*16;
    const m=mesh(station,new T.CylinderGeometry(3+Math.random()*4,8,h,7),[0xb16547,0xd48a57,0xa35e45][i%3],Math.sin(a)*r,h/2-2,Math.cos(a)*r);
    m.rotation.z=Math.sin(i)*.19;
  }
  const tor=new T.Group();
  mesh(tor,new T.TorusGeometry(6,.38,8,56),steel);
  mesh(tor,new T.TorusGeometry(5.5,.1,6,56),orange);
  for(let i=0;i<24;i++){
    const g=group(tor);g.rotation.z=i*TAU/24;
    box(g,0,6,0,1.15,.85,.85,i%4?0xf9eed6:orange);
    if(!(i%4))box(g,0,6.65,0,.32,1.5,.5,coal);
  }
  rotor=bake(tor);scene.add(rotor);rotor.position.set(1,11,-31);
  for(const i of [-1,1])box(station,1+i*3,3,-31,1.2,8,1.2,steel);
  scene.add(bake(station));
}
