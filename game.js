import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const root = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d18);
scene.fog = new THREE.Fog(0x080d18, 22, 105);
const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, .1, 180);
const renderer = new THREE.WebGLRenderer({antialias:false, powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9bbbe8,0x20202a,2.0));
const moon = new THREE.DirectionalLight(0x8db8ff,1.3); moon.position.set(-15,25,10); scene.add(moon);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:0x171d27,roughness:1}));
ground.rotation.x=-Math.PI/2; ground.position.y=-.08; scene.add(ground);

function box(w,h,d,color,x,y,z,matOpts={}) {
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.85,...matOpts}));
 m.position.set(x,y,z); scene.add(m); return m;
}
// Roads and sidewalks
box(13,.08,150,0x202630,0,.0,0);
box(150,.08,13,0x202630,0,.01,0);
for(let i=-65;i<=65;i+=10){box(.12,.025,1.7,0xb5b8b8,i,.06,0);box(1.7,.025,.12,0xb5b8b8,0,.06,i)}
// Buildings around the central intersection
const colors=[0x263344,0x303744,0x202c3b,0x39404a,0x252d39];
for(let x=-55;x<=55;x+=14){
 for(let z=-55;z<=55;z+=14){
  if(Math.abs(x)<10||Math.abs(z)<10) continue;
  const h=8+Math.random()*20, w=8+Math.random()*3, d=8+Math.random()*3;
  const b=box(w,h,d,colors[Math.floor(Math.random()*colors.length)],x,h/2,z);
  // Lit window bands on street-facing sides
  const winMat=new THREE.MeshBasicMaterial({color:0x77cfff});
  for(let yy=2;yy<h-1;yy+=3){
   for(let xx=-w/2+1;xx<w/2-0.5;xx+=1.8){
    const win=new THREE.Mesh(new THREE.PlaneGeometry(.8,1.1),winMat);
    win.position.set(x+xx,yy,z-d/2-.012);scene.add(win);
   }
  }
 }
}
// Street lamps
for(let i=-55;i<=55;i+=14){
 for(const side of [-1,1]){
  const x=i, z=side*8.2;
  box(.12,4,.12,0x555d68,x,2,z);
  const lamp=new THREE.PointLight(0x65bfff,1.2,10);lamp.position.set(x,4.1,z);scene.add(lamp);
  box(.7,.12,.35,0x9edfff,x,4,z,{emissive:0x3c9dcc,emissiveIntensity:1});
 }
}
// Player: simple stylized placeholder model
const player=new THREE.Group(); scene.add(player);
const bodyMat=new THREE.MeshStandardMaterial({color:0x263c58,roughness:.8});
const skin=new THREE.MeshStandardMaterial({color:0xc58f70});
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.65,3,6),bodyMat);torso.position.y=1.15;player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),skin);head.position.y=1.85;player.add(head);
const legMat=new THREE.MeshStandardMaterial({color:0x151b26});
for(const x of [-.16,.16]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.55,2,5),legMat);leg.position.set(x,.48,0);player.add(leg)}
player.position.set(0,0,3);

let yaw=0, camYaw=0, moveX=0, moveY=0, dragging=false, lastX=0, lastY=0;
const joy=document.querySelector('#joystick'), stick=document.querySelector('#stick');
let joyId=null;
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);updateJoy(e)});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)updateJoy(e)});
function updateJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=39;const x=Math.max(-max,Math.min(max,dx)),y=Math.max(-max,Math.min(max,dy));stick.style.transform=`translate(${x}px,${y}px)`;moveX=x/max;moveY=y/max}
function resetJoy(){joyId=null;moveX=moveY=0;stick.style.transform='translate(0,0)'}
joy.addEventListener('pointerup',resetJoy);joy.addEventListener('pointercancel',resetJoy);
renderer.domElement.addEventListener('pointerdown',e=>{if(e.clientX>innerWidth*.3){dragging=true;lastX=e.clientX;lastY=e.clientY}});
addEventListener('pointermove',e=>{if(dragging){camYaw-=(e.clientX-lastX)*.006;lastX=e.clientX;lastY=e.clientY}});
addEventListener('pointerup',()=>dragging=false);
document.querySelector('#action').addEventListener('click',()=>toast('Здесь скоро появятся взаимодействия'));
function toast(s){const el=document.querySelector('#toast');el.textContent=s;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1700)}

const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);
 const forward=new THREE.Vector3(Math.sin(camYaw),0,Math.cos(camYaw));
 const right=new THREE.Vector3(forward.z,0,-forward.x);
 const dir=right.multiplyScalar(moveX).add(forward.multiplyScalar(-moveY));
 if(dir.lengthSq()>.02){dir.normalize();player.position.addScaledVector(dir,dt*5);player.rotation.y=Math.atan2(dir.x,dir.z)}
 player.position.x=THREE.MathUtils.clamp(player.position.x,-68,68);
 player.position.z=THREE.MathUtils.clamp(player.position.z,-68,68);
 const target=new THREE.Vector3(player.position.x,1.2,player.position.z);
 const offset=new THREE.Vector3(Math.sin(camYaw)*7,4.1,Math.cos(camYaw)*7);
 camera.position.lerp(target.clone().add(offset),.12);camera.lookAt(target);
 renderer.render(scene,camera);
}
animate();
document.querySelector('#loading').style.opacity=0;
setTimeout(()=>document.querySelector('#loading').remove(),550);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))});
