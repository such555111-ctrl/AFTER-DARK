import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const root = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b16);
scene.fog = new THREE.FogExp2(0x080d19, 0.0095);

const camera = new THREE.PerspectiveCamera(61, innerWidth / innerHeight, 0.1, 220);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = false;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9bbbe8, 0x15121d, 1.8));
const moon = new THREE.DirectionalLight(0x8db8ff, 1.15);
moon.position.set(-18, 30, 12); scene.add(moon);
const ambientPink = new THREE.PointLight(0xff3f9c, 1.1, 48);
ambientPink.position.set(-9, 7, -5); scene.add(ambientPink);
const ambientBlue = new THREE.PointLight(0x268fff, 1.1, 55);
ambientBlue.position.set(13, 8, 8); scene.add(ambientBlue);

const mat = (color, roughness=.8, extra={}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const basic = color => new THREE.MeshBasicMaterial({ color });
function addBox(w,h,d,material,x,y,z, parent=scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  mesh.position.set(x,y,z); parent.add(mesh); return mesh;
}
function addGlow(color, intensity, distance, x,y,z) {
  const light = new THREE.PointLight(color,intensity,distance,2);
  light.position.set(x,y,z); scene.add(light); return light;
}

// Asphalt plaza and cross streets
addBox(180,.12,180,mat(0x151b27,1),0,-.12,0);
addBox(15,.08,180,mat(0x242b37,1),0,-.035,0);
addBox(180,.08,15,mat(0x242b37,1),0,-.03,0);
addBox(19,.12,180,mat(0x0c111b,1),0,-.13,0);
addBox(180,.12,19,mat(0x0c111b,1),0,-.13,0);

// Road markings
const lineMat = new THREE.MeshBasicMaterial({color:0xb6c1ca});
for(let n=-80;n<=80;n+=9){
  addBox(.13,.018,3.2,lineMat,n,.025,0);
  addBox(3.2,.018,.13,lineMat,0,.026,n);
}
const curbMat=mat(0x414a58,1);
addBox(1,.22,180,curbMat,-9,.02,0); addBox(1,.22,180,curbMat,9,.02,0);
addBox(180,.22,1,curbMat,0,.02,-9); addBox(180,.22,1,curbMat,0,.02,9);

// Sidewalk slabs
const sidewalk=mat(0x303744,1);
for(const s of [-1,1]){
  addBox(4,.18,180,sidewalk,s*11,.02,0);
  addBox(180,.18,4,sidewalk,0,.02,s*11);
}

// Buildings with lit windows and neon accents
const buildingColors=[0x202c3b,0x293342,0x252b39,0x303746,0x1d2938,0x343543];
const windowMats=[
  new THREE.MeshBasicMaterial({color:0x79d9ff}),
  new THREE.MeshBasicMaterial({color:0xffc66e}),
  new THREE.MeshBasicMaterial({color:0xff68b2}),
  new THREE.MeshBasicMaterial({color:0x6daaff})
];
const neonMats=[
  new THREE.MeshBasicMaterial({color:0x36cfff}),
  new THREE.MeshBasicMaterial({color:0xff399b}),
  new THREE.MeshBasicMaterial({color:0x9b75ff})
];
for(let x=-70;x<=70;x+=17){
 for(let z=-70;z<=70;z+=17){
  if(Math.abs(x)<14 || Math.abs(z)<14) continue;
  const h=10+Math.random()*22, w=8+Math.random()*3, d=8+Math.random()*3;
  const color=buildingColors[Math.floor(Math.random()*buildingColors.length)];
  const building=addBox(w,h,d,mat(color,.92),x,h/2,z);
  // Roof lip and rooftop block
  addBox(w+.25,.22,d+.25,mat(0x111a27),x,h+.1,z);
  if(Math.random()>.48) addBox(w*.38,1.3,d*.38,mat(0x182333),x,h+.8,z);
  // Front windows, spaced for mobile performance
  const sideZ=z-d/2-.012;
  for(let yy=2.2;yy<h-1;yy+=2.8){
   for(let xx=-w/2+1;xx<w/2-.5;xx+=1.75){
    if(Math.random()>.27){
      const wm=windowMats[Math.floor(Math.random()*windowMats.length)];
      const win=new THREE.Mesh(new THREE.PlaneGeometry(.72,1.15),wm);
      win.position.set(x+xx,yy,sideZ); scene.add(win);
    }
   }
  }
  // Neon vertical sign on selected buildings
  if(Math.random()>.55){
    const nm=neonMats[Math.floor(Math.random()*neonMats.length)];
    const sign=addBox(.22,Math.min(5,h*.45),.12,nm,x+w/2+.08,Math.min(h*.65,7),z);
    addGlow(nm.color.getHex(),.8,10,sign.position.x,sign.position.y,sign.position.z);
  }
 }
}

// Street lamps
for(let i=-68;i<=68;i+=17){
 for(const side of [-1,1]){
  const x=i,z=side*8.1;
  addBox(.13,4.2,.13,mat(0x4c5664),x,2.1,z);
  addBox(.9,.13,.35,new THREE.MeshStandardMaterial({color:0x9edfff,emissive:0x3c9dcc,emissiveIntensity:2}),x,4.18,z);
  addGlow(0x62cfff,1.1,13,x,4.2,z);
 }
}

// A few parked cars to make streets feel inhabited
function makeCar(x,z,color,rot=0){
 const car=new THREE.Group(); scene.add(car); car.position.set(x,.18,z); car.rotation.y=rot;
 addBox(2.1,.65,4.1,mat(color,.42,{metalness:.45}),0,.55,0,car);
 addBox(1.65,.65,1.9,mat(0x172b3b,.3,{metalness:.2}),0,1.12,-.15,car);
 const glass=new THREE.MeshStandardMaterial({color:0x172d40,metalness:.3,roughness:.2});
 addBox(1.7,.52,1.65,glass,0,1.12,-.15,car);
 for(const wx of [-.9,.9]) for(const wz of [-1.3,1.3]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.18,10),mat(0x090c12));
  wheel.rotation.z=Math.PI/2; wheel.position.set(wx,.34,wz);car.add(wheel);
 }
 const headlight=new THREE.MeshBasicMaterial({color:0xd9f4ff});
 for(const hx of [-.68,.68]) addBox(.35,.18,.05,headlight,hx,.55,2.08,car);
}
makeCar(-5.8,16,0x263e58,.1); makeCar(5.8,-19,0x4b263d,Math.PI);
makeCar(-16,-5,0x34404c,Math.PI/2); makeCar(19,5,0x252c39,-Math.PI/2);

// Neon landmark signs
function neonSign(text,x,y,z,color,rotation=0){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,512,128);ctx.font='900 72px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.shadowColor=color;ctx.shadowBlur=28;ctx.fillStyle=color;ctx.fillText(text,256,66);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
 sprite.position.set(x,y,z);sprite.scale.set(8,2,1);sprite.material.rotation=rotation;scene.add(sprite);
}
neonSign('NIGHT CITY',-4,7,-13,'#55d8ff');
neonSign('OPEN 24H',14,5,12,'#ff55ae');

// Player character — stylized low-poly body with animated limbs
const player=new THREE.Group();scene.add(player);
const jacket=mat(0x233d58,.8), pants=mat(0x111925,.9), skin=mat(0xc58f70,.85), shoes=mat(0x080d15,.8);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.62,4,8),jacket);torso.position.y=1.18;player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.245,14,10),skin);head.position.y=1.91;player.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.25,12,7,0,Math.PI*2,0,Math.PI*.52),mat(0x17131a));
hair.position.y=2.02;player.add(hair);
const arms=[],legs=[];
for(const side of [-1,1]){
 const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.48,3,6),jacket);
 arm.position.set(side*.43,1.2,0);arm.rotation.z=side*-.12;player.add(arm);arms.push(arm);
 const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.53,3,6),pants);
 leg.position.set(side*.17,.49,0);player.add(leg);legs.push(leg);
 const shoe=new THREE.Mesh(new THREE.BoxGeometry(.25,.13,.38),shoes);
 shoe.position.set(side*.17,.13,.08);player.add(shoe);
}
player.position.set(0,0,3);


// Adult NPCs: stylized, fully clothed characters for the first social-interaction pass.
const npcData = [
  {name:'Мия', line:'Привет. Хорошая ночь, правда?', x:3.2, z:-3.8, outfit:0x7d315d, hair:0x241522, affinity:0},
  {name:'Виктория', line:'Вечер только начинается. Ты здесь впервые?', x:-7.2, z:4.5, outfit:0x263e68, hair:0x9a6030, affinity:0},
  {name:'Кира', line:'Здесь всегда столько огней. Люблю этот район.', x:8.5, z:12.5, outfit:0x345348, hair:0x401c20, affinity:0},
  {name:'Алиса', line:'Музыка из клуба слышна на всю улицу.', x:-14, z:-2, outfit:0x76513b, hair:0x241522, affinity:0},
  {name:'Эмма', line:'Я часто гуляю здесь после работы.', x:17, z:-15, outfit:0x5b426f, hair:0x9a6030, affinity:0}
];
const npcs=[];
function makeNpc(data,index){
 const group=new THREE.Group();scene.add(group);group.position.set(data.x,0,data.z);
 const outfit=mat(data.outfit,.78), hairMat=mat(data.hair,.9), skinMat=mat(0xc99478,.9), dark=mat(0x171b26,.9);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.29,.62,4,8),outfit);body.position.y=1.12;group.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.225,12,9),skinMat);head.position.y=1.83;group.add(head);
 const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.235,12,8,0,Math.PI*2,0,Math.PI*.58),hairMat);hairCap.position.y=1.94;group.add(hairCap);
 const hairBack=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.43,3,6),hairMat);hairBack.position.set(0,1.58,-.17);group.add(hairBack);
 for(const side of [-1,1]){
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.42,3,6),outfit);
  arm.position.set(side*.36,1.16,0);arm.rotation.z=side*-.15;group.add(arm);
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.48,3,6),dark);
  leg.position.set(side*.14,.43,0);group.add(leg);
 }
 // Soft colored marker above each character
 const marker=new THREE.Mesh(new THREE.SphereGeometry(.075,8,8),new THREE.MeshBasicMaterial({color:[0xff69b4,0x68cfff,0xb28aff][index]}));
 marker.position.y=2.35;group.add(marker);
 const glow=addGlow([0xff4eaa,0x3c9fff,0x9b75ff][index],.42,5,data.x,2.1,data.z);
 npcs.push({...data,group,marker,glow,baseY:2.35});
}
npcData.forEach(makeNpc);

// 0.4: enterable interiors placed in a separate block beyond the city limits.
const interiors = [];
function makeInterior(name, x, accent, type) {
 const group = new THREE.Group(); group.position.set(x,0,120); scene.add(group);
 const wall=mat(type==='club'?0x171326:0x202a38,.92), floor=mat(type==='club'?0x24152c:0x303744,.9);
 addBox(18,.35,16,floor,0,-.18,0,group);
 addBox(18,5,.35,wall,0,2.5,-8,group); addBox(.35,5,16,wall,-9,2.5,0,group); addBox(.35,5,16,wall,9,2.5,0,group);
 addBox(6,5,.35,wall,-6,2.5,8,group); addBox(6,5,.35,wall,6,2.5,8,group);
 const accentMat=new THREE.MeshStandardMaterial({color:accent,emissive:accent,emissiveIntensity:2.1});
 addBox(10,.12,.18,accentMat,0,4.2,-7.7,group);
 const light=new THREE.PointLight(accent,2.2,24);light.position.set(0,3.8,0);group.add(light);
 if(type==='club'){
  addBox(7,.5,2.2,mat(0x171c2b,.4,{metalness:.4}),0,1.05,-4);
  for(let i=0;i<5;i++){const beam=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,3,6),new THREE.MeshBasicMaterial({color:accent}));beam.position.set(-5+i*2.5,2.9,-1);group.add(beam);}
  for(let i=0;i<4;i++) addBox(1.5,.9,1.1,mat(0x42213f),-6+i*4,.45,4);
 } else {
  addBox(5,.55,3.4,mat(0x533b42),0,.45,-2);addBox(5,.35,3.4,mat(0x9b7b82),0,.88,-2);
  addBox(2.2,1.1,1.1,mat(0x3c4658),-5,.55,4);addBox(2.2,1.1,1.1,mat(0x3c4658),5,.55,4);
  addBox(1.2,2,.12,accentMat,0,2.1,-7.7);
 }
 const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:(()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.font='bold 62px Arial';ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.shadowColor='#'+accent.toString(16).padStart(6,'0');ctx.shadowBlur=22;ctx.fillText(name,256,82);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})(),transparent:true}));
 sign.position.set(0,4.8,-7.7);sign.scale.set(7,1.8,1);group.add(sign);
 group.visible=false; interiors.push({name,x,group,type});
}
makeInterior('NEON CLUB',120,0xff3f9c,'club');
makeInterior('HOTEL 24',150,0x55cfff,'hotel');
const portals=[
 {name:'NEON CLUB',x:-4,z:-13,interior:interiors[0],entry:{x:120,z:126},exit:{x:-4,z:-13}},
 {name:'HOTEL 24',x:14,z:12,interior:interiors[1],entry:{x:150,z:126},exit:{x:14,z:12}}
];
for(const portal of portals){
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.09,8,24),new THREE.MeshBasicMaterial({color:portal.name==='NEON CLUB'?0xff4eaa:0x62d8ff}));
 ring.position.set(portal.x,1.25,portal.z);scene.add(ring);
 const beacon=new THREE.PointLight(portal.name==='NEON CLUB'?0xff4eaa:0x62d8ff,.8,8);beacon.position.set(portal.x,2,portal.z);scene.add(beacon);portal.ring=ring;
}
// Animated club spotlights and a glowing dance floor.
const clubLights=[];
for(const color of [0xff3f9c,0x55cfff,0x9b75ff]){const l=new THREE.PointLight(color,2.4,18);l.position.set(0,4,0);interiors[0].group.add(l);clubLights.push(l);}
for(let i=0;i<8;i++){const c=[0x351b42,0x172b45,0x3c1b35][i%3];addBox(1.8,.08,1.8,mat(c,.5,{emissive:c,emissiveIntensity:.7}),-5.4+(i%4)*3.6,.04,1.2+Math.floor(i/4)*2.5,interiors[0].group);}
let currentInterior=null;
const saved=(()=>{try{return JSON.parse(localStorage.getItem('afterDarkSave')||'{}')}catch{return {}}})();
let cash=Number.isFinite(saved.cash)?saved.cash:1250;
let messages=Array.isArray(saved.messages)?saved.messages:[];
let visitedClub=!!saved.visitedClub,visitedHotel=!!saved.visitedHotel;
if(Array.isArray(saved.affinities)) npcs.forEach((n,i)=>n.affinity=Math.max(0,Math.min(100,Number(saved.affinities[i])||0)));
function saveGame(){try{localStorage.setItem('afterDarkSave',JSON.stringify({cash,visitedClub,visitedHotel,affinities:npcs.map(n=>n.affinity),messages}));}catch{}}
function updateMission(){
 const title=document.querySelector('#mission-title'),desc=document.querySelector('#mission-desc');
 if(!visitedClub){title.textContent='Ночная жизнь';desc.textContent='Найди вход в NEON CLUB';}
 else if(!visitedHotel){title.textContent='Передышка';desc.textContent='Загляни в HOTEL 24';}
 else {title.textContent='Город открыт';desc.textContent='Знакомься, исследуй и выбирай свой путь';}
 document.querySelector('.wallet strong').textContent='$ '+cash.toLocaleString('ru-RU');
}
updateMission();
function nearbyPortal(){
 let best=null,dist=Infinity;
 for(const portal of portals){const d=Math.hypot(player.position.x-portal.x,player.position.z-portal.z);if(d<dist){dist=d;best=portal;}}
 if(currentInterior){const d=Math.hypot(player.position.x-currentInterior.entry.x,player.position.z-currentInterior.entry.z);return d<5?{exit:true,dist:d}:null;}
 return dist<4.2?{portal:best,dist}:null;
}
function usePortal(){
 if(currentInterior){
  currentInterior.group.visible=false;player.position.set(currentInterior.exit.x,0,currentInterior.exit.z);currentInterior=null;toast('Ты снова на улицах города');document.querySelector('#location-tag').textContent='ЦЕНТР ГОРОДА';return;
 }
 const found=nearbyPortal();if(!found?.portal)return false;
 const portal=found.portal;currentInterior=portal.interior;currentInterior.entry=portal.entry;currentInterior.exit=portal.exit;currentInterior.group.visible=true;player.position.set(portal.entry.x,0,portal.entry.z);
 if(portal.name==='NEON CLUB'){visitedClub=true;cash+=100;toast('Добро пожаловать в клуб · бонус $100');}
 else {visitedHotel=true;toast('Ты вошёл в гостиницу · место для отдыха');}
 updateMission();saveGame();document.querySelector('#location-tag').textContent=portal.name;return true;
}
let activeNpc=null;
const dialogPanel=document.querySelector('#dialog-panel');
const nearbyLabel=document.querySelector('#nearby');
const actionButton=document.querySelector('#action');
const npcLine=document.querySelector('#npc-line');
const affinityText=document.querySelector('#affinity');
function nearestNpc(){
 let nearest=null,dist=Infinity;
 for(const npc of npcs){
  const d=Math.hypot(player.position.x-npc.group.position.x,player.position.z-npc.group.position.z);
  if(d<dist){dist=d;nearest=npc;}
 }
 return dist<4.8?nearest:null;
}
function openNpc(npc){
 activeNpc=npc;
 document.querySelector('#npc-name').textContent=npc.name;
 npcLine.textContent=npc.line;
 affinityText.textContent=npc.affinity;
 dialogPanel.classList.add('open');
}
document.querySelector('#close-dialog').addEventListener('click',()=>dialogPanel.classList.remove('open'));
document.querySelectorAll('.dialog-actions button').forEach(button=>{
 button.addEventListener('click',()=>{
  if(!activeNpc)return;
  const type=button.dataset.talk;
  if(type==='hello'){
   activeNpc.affinity=Math.min(100,activeNpc.affinity+3);
   activeNpc.line='Рада познакомиться. Как тебе наш город?';
  }else if(type==='flirt'){
   activeNpc.affinity=Math.min(100,activeNpc.affinity+7);
   activeNpc.line='Ха, умеешь делать комплименты. Может, ещё поговорим?';
  }else{
   if(activeNpc.affinity>=10){dialogPanel.classList.remove('open');document.querySelector('#meeting-panel').classList.add('open');document.querySelector('#meeting-who').textContent=activeNpc.name;activeNpc.line='Звучит неплохо. Выбери место для нашей встречи.';}
   else{activeNpc.line='Мы только познакомились. Давай сначала немного пообщаемся.';}
  }
  affinityText.textContent=activeNpc.affinity;
  npcLine.textContent=activeNpc.line;saveGame();
 });
});

// Small ambient decorative particles
const dustGeo=new THREE.BufferGeometry(), dustCount=90, dustPositions=[];
for(let i=0;i<dustCount;i++) dustPositions.push((Math.random()-.5)*100,Math.random()*12,(Math.random()-.5)*100);
dustGeo.setAttribute('position',new THREE.Float32BufferAttribute(dustPositions,3));
scene.add(new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0x9bcfff,size:.055,transparent:true,opacity:.5})));

let camYaw=0, moveX=0, moveY=0, dragging=false, lastX=0, lastY=0;
let running=false, jumpVelocity=0, vertical=0, walkTime=0;
const joy=document.querySelector('#joystick'),stick=document.querySelector('#stick');
let joyId=null;
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);updateJoy(e)});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)updateJoy(e)});
function updateJoy(e){
 const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=35;
 const x=Math.max(-max,Math.min(max,dx)),y=Math.max(-max,Math.min(max,dy));
 stick.style.transform=`translate(${x}px,${y}px)`;moveX=x/max;moveY=y/max;
}
function resetJoy(){joyId=null;moveX=moveY=0;stick.style.transform='translate(0,0)'}
joy.addEventListener('pointerup',resetJoy);joy.addEventListener('pointercancel',resetJoy);

renderer.domElement.addEventListener('pointerdown',e=>{
 if(e.clientX>innerWidth*.28){dragging=true;lastX=e.clientX;lastY=e.clientY;}
});
addEventListener('pointermove',e=>{
 if(dragging){camYaw-=(e.clientX-lastX)*.006;lastX=e.clientX;lastY=e.clientY;}
});
addEventListener('pointerup',()=>dragging=false);
addEventListener('pointercancel',()=>dragging=false);

function toast(message){
 const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');
 clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),1900);
}

// 0.6 immersive display and iPhone Add to Home Screen helper.
const installPanel = document.querySelector('#install-panel');
const fullscreenButton = document.querySelector('#fullscreen-button');
const closeInstall = document.querySelector('#close-install');
const installAction = document.querySelector('#install-action');
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;

function showInstallHelp() {
  const title = document.querySelector('#install-title');
  const copy = document.querySelector('#install-copy');
  const steps = document.querySelector('#install-steps');
  if (isStandalone()) {
    title.textContent = 'Полноэкранный режим включён';
    copy.textContent = 'Игра уже запущена как отдельное приложение. Браузерные панели скрыты.';
    steps.innerHTML = '<li>Нажми «Продолжить», чтобы вернуться в игру.</li>';
    installAction.textContent = 'ПРОДОЛЖИТЬ';
  } else if (window.matchMedia('(display-mode: fullscreen)').matches || document.fullscreenElement) {
    title.textContent = 'Полноэкранный режим';
    copy.textContent = 'Чтобы выйти из полноэкранного режима, используй системный жест или клавишу Esc.';
    steps.innerHTML = '<li>На iPhone Safari надёжнее всего запускать игру с иконки на экране «Домой».</li>';
    installAction.textContent = 'ПОНЯТНО';
  } else {
    title.textContent = 'Играть без браузерных панелей';
    copy.textContent = 'На iPhone Safari обычная страница не может надёжно скрыть все панели. Добавь игру на экран «Домой» и запускай её отдельным приложением.';
    steps.innerHTML = '<li>Открой эту страницу в Safari.</li><li>Нажми «Поделиться» (квадрат со стрелкой вверх).</li><li>Прокрути меню и выбери «На экран Домой».</li><li>Нажми «Добавить», затем запускай игру с новой иконки.</li>';
    installAction.textContent = 'ПОНЯТНО';
  }
  installPanel.classList.add('open');
}
fullscreenButton.addEventListener('click', async () => {
  if (isStandalone()) {
    toast('Режим приложения активен · панели браузера скрыты');
    return;
  }
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
      try { await screen.orientation?.lock?.('landscape'); } catch {}
    } else {
      showInstallHelp();
      return;
    }
  } catch {
    showInstallHelp();
    return;
  }
});
closeInstall.addEventListener('click', () => installPanel.classList.remove('open'));
installAction.addEventListener('click', () => installPanel.classList.remove('open'));
window.addEventListener('beforeinstallprompt', event => {
  // Keep the native install prompt available on supported Chromium browsers.
  event.preventDefault();
  window.afterDarkInstallPrompt = event;
  document.querySelector('#install-copy').textContent = 'Можно установить игру как приложение. Нажми «УСТАНОВИТЬ», чтобы продолжить.';
  installAction.textContent = 'УСТАНОВИТЬ';
  installAction.onclick = async () => {
    installPanel.classList.remove('open');
    await window.afterDarkInstallPrompt.prompt();
    window.afterDarkInstallPrompt = null;
  };
});
window.addEventListener('appinstalled', () => toast('AFTER DARK установлена'));
document.querySelector('#action').addEventListener('click',()=>{
 if(nearbyPortal()){usePortal();return;}
 const npc=nearestNpc();
 if(npc) openNpc(npc); else toast('Подойди к персонажу или к входу в заведение');
});
document.querySelector('#run').addEventListener('click',e=>{
 running=!running;e.currentTarget.classList.toggle('active',running);
 toast(running?'Бег включён':'Обычная скорость');
});
document.querySelector('#jump').addEventListener('click',()=>{
 if(vertical<=.001) jumpVelocity=5.2;
});
const phonePanel=document.querySelector('#phone-panel');
document.querySelector('#phone').addEventListener('click',()=>phonePanel.classList.add('open'));
document.querySelector('#close-phone').addEventListener('click',()=>phonePanel.classList.remove('open'));
let alternateOutfit=false;document.querySelector('#outfit-toggle').addEventListener('click',()=>{alternateOutfit=!alternateOutfit;jacket.color.setHex(alternateOutfit?0x54284d:0x233d58);toast(alternateOutfit?'Новый образ выбран':'Исходный образ');});
function renderContacts(){const el=document.querySelector('#contacts-list');el.innerHTML='';npcs.forEach(n=>{const b=document.createElement('button');b.className='contact-row';b.innerHTML=`<b>${n.name}</b><span>Симпатия: ${n.affinity}/100</span>`;b.addEventListener('click',()=>{phonePanel.classList.remove('open');openNpc(n);});el.appendChild(b);});}
function renderMessages(){const el=document.querySelector('#messages-list');el.innerHTML='';if(!messages.length){el.textContent='Пока нет сообщений. Познакомься с кем-нибудь в городе.';return;}messages.slice().reverse().forEach(m=>{const row=document.createElement('div');row.className='message-row';row.textContent=`${m.name}: ${m.text}`;el.appendChild(row);});}
document.querySelectorAll('.phone-grid button').forEach(b=>b.addEventListener('click',()=>{const page=b.dataset.page;if(page){document.querySelector('.phone-grid').style.display='none';document.querySelectorAll('.phone-page').forEach(x=>x.classList.remove('active'));document.querySelector(`#${page}`).classList.add('active');if(page==='contacts-page')renderContacts();if(page==='messages-page')renderMessages();}else toast(b.dataset.message||'');}));
document.querySelectorAll('[data-back-phone]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.phone-page').forEach(x=>x.classList.remove('active'));document.querySelector('#phone-home').classList.add('active');document.querySelector('.phone-grid').style.display='grid';}));
function finishMeeting(place){if(!activeNpc)return;if(cash<50){toast('Для встречи нужно $50');return;}cash-=50;messages.push({name:activeNpc.name,text:`Договорились встретиться: ${place}.`});activeNpc.line=`Отлично! Увидимся в месте «${place}».`;activeNpc.affinity=Math.min(100,activeNpc.affinity+5);affinityText.textContent=activeNpc.affinity;npcLine.textContent=activeNpc.line;document.querySelector('#meeting-panel').classList.remove('open');dialogPanel.classList.remove('open');updateMission();saveGame();toast('Встреча назначена · −$50');}
document.querySelectorAll('[data-meet]').forEach(b=>b.addEventListener('click',()=>finishMeeting(b.dataset.meet)));
document.querySelector('#close-meeting').addEventListener('click',()=>document.querySelector('#meeting-panel').classList.remove('open'));


const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);
 const forward=new THREE.Vector3(Math.sin(camYaw),0,Math.cos(camYaw));
 const right=new THREE.Vector3(forward.z,0,-forward.x);
 const dir=right.multiplyScalar(moveX).add(forward.multiplyScalar(-moveY));
 const moving=dir.lengthSq()>.025;
 for(let i=0;i<npcs.length;i++){
  const npc=npcs[i];
  npc.group.position.y=Math.sin(clock.elapsedTime*1.7+i)*.025;
  npc.marker.position.y=npc.baseY+Math.sin(clock.elapsedTime*2+i)*.08;
  npc.group.rotation.y+=Math.sin(clock.elapsedTime*.7+i)*dt*.025;
 }
 const nearby=nearestNpc();
 const portalNear=nearbyPortal();
 nearbyLabel.classList.toggle('visible',!!nearby||!!portalNear);
 if(portalNear) nearbyLabel.textContent=portalNear.exit?'ВЫХОД НА УЛИЦУ':`ВХОД: ${portalNear.portal.name}`;
 else nearbyLabel.textContent=nearby?`РЯДОМ: ${nearby.name}`:'РЯДОМ ЕСТЬ ПЕРСОНАЖ';
 actionButton.innerHTML=portalNear?'<span>↗</span> ВОЙТИ / ВЫЙТИ':nearby?'<span>✦</span> ПОЗНАКОМИТЬСЯ':'<span>✦</span> ВЗАИМОДЕЙСТВИЕ';
 for(const portal of portals) portal.ring.rotation.z=clock.elapsedTime*.55;
 clubLights.forEach((l,i)=>{l.position.x=Math.sin(clock.elapsedTime*1.3+i*2)*5;l.position.z=Math.cos(clock.elapsedTime*1.1+i*2)*4;l.intensity=1.8+Math.sin(clock.elapsedTime*3+i)*.7;});
 const mapDot=document.querySelector('.map-player');mapDot.style.left=`${THREE.MathUtils.clamp(55+player.position.x*.48,3,106)}px`;mapDot.style.top=`${THREE.MathUtils.clamp(25+player.position.z*.24,3,48)}px`;
 const gameMinutes=Math.floor(clock.elapsedTime/8)%60;document.querySelector('.top-center').innerHTML=`<span class="live-dot"></span> НОЧНОЙ ГОРОД <i>•</i> 23:${String(gameMinutes).padStart(2,'0')}`;
 document.querySelector('#location-tag').classList.toggle('visible',!!currentInterior);

 if(moving){
  dir.normalize();player.position.addScaledVector(dir,dt*(running?8:4.7));
  player.rotation.y=Math.atan2(dir.x,dir.z);
  walkTime+=dt*(running?12:8);
 }else walkTime*=.88;
 legs[0].rotation.x=Math.sin(walkTime)*.55*(moving?1:0);
 legs[1].rotation.x=-Math.sin(walkTime)*.55*(moving?1:0);
 arms[0].rotation.x=-Math.sin(walkTime)*.4*(moving?1:0);
 arms[1].rotation.x=Math.sin(walkTime)*.4*(moving?1:0);

 jumpVelocity-=13*dt;vertical=Math.max(0,vertical+jumpVelocity*dt);
 if(vertical===0)jumpVelocity=0;
 player.position.y=vertical;
 if(currentInterior){player.position.x=THREE.MathUtils.clamp(player.position.x,currentInterior.entry.x-8,currentInterior.entry.x+8);player.position.z=THREE.MathUtils.clamp(player.position.z,112,128);}
 else {player.position.x=THREE.MathUtils.clamp(player.position.x,-78,78);player.position.z=THREE.MathUtils.clamp(player.position.z,-78,78);}

 const target=new THREE.Vector3(player.position.x,1.25+vertical,player.position.z);
 const distance=running?7.8:7.2;
 const offset=new THREE.Vector3(Math.sin(camYaw)*distance,3.7,Math.cos(camYaw)*distance);
 camera.position.lerp(target.clone().add(offset),.095);
 camera.lookAt(target);

 renderer.render(scene,camera);
}
animate();

const loading=document.querySelector('#loading');
loading.style.opacity=0;setTimeout(()=>loading.remove(),650);
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));
}
addEventListener('resize',resize);
addEventListener('orientationchange',()=>setTimeout(resize,150));

addEventListener('keydown',e=>{if(e.key==='Escape'){phonePanel.classList.remove('open');dialogPanel.classList.remove('open')}});
