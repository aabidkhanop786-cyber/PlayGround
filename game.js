import * as THREE from 'three';

const canvas = document.querySelector('#world');
const loading = document.querySelector('#loading');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9b8580);
scene.fog = new THREE.FogExp2(0x9c8981, 0.0085);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 420);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const mat=(color,roughness=.9,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});
const mats={earth:mat(0x76664e),earth2:mat(0x887457),mesa:mat(0x66544a),rock:mat(0x82766a),darkRock:mat(0x504840),wood:mat(0x593d2e),wood2:mat(0x8c6543),roof:mat(0x383435),gold:mat(0xe5bd73,.4,{metalness:.45}),grass:mat(0x657044),sage:mat(0x85865c),green:mat(0x455b3b),black:mat(0x28272a),coat:mat(0x44332f),shirt:mat(0xb59a70),skin:mat(0xc08d68),horse:mat(0x67432f),horseLight:mat(0x91674a),leather:mat(0x33231d),blue:mat(0x364950),glow:mat(0xf8d78e,.25,{emissive:0xd98b30,emissiveIntensity:2}),cyan:mat(0x8ae4e2,.25,{emissive:0x2aadaa,emissiveIntensity:2})};
scene.add(new THREE.HemisphereLight(0xffddbb,0x444539,2.0));
const sun=new THREE.DirectionalLight(0xffd0a1,3.0);sun.position.set(-45,65,-30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-80;sun.shadow.camera.right=80;sun.shadow.camera.top=80;sun.shadow.camera.bottom=-80;sun.shadow.bias=-.0003;scene.add(sun);
const fill=new THREE.DirectionalLight(0x9eb6bd,.75);fill.position.set(45,28,30);scene.add(fill);
const world=new THREE.Group();scene.add(world);
const sphereGeo=new THREE.SphereGeometry(1,12,10);
function addMesh(parent,geometry,material,x,y,z,sx=1,sy=1,sz=1,rotY=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=rotY;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function box(parent,x,y,z,sx,sy,sz,material,ry=0){return addMesh(parent,new THREE.BoxGeometry(sx,sy,sz),material,x,y,z,1,1,1,ry)}
function cylinder(parent,x,y,z,rt,rb,h,material,segments=8){return addMesh(parent,new THREE.CylinderGeometry(rt,rb,h,segments),material,x,y,z)}
function makeTerrain(){
  const n=125,size=250,positions=[],colors=[],indices=[];
  for(let iz=0;iz<=n;iz++)for(let ix=0;ix<=n;ix++){
    const x=(ix/n-.5)*size,z=(iz/n-.5)*size;
    const rolling=Math.sin(x*.047+z*.018)*1.8+Math.cos(z*.051-x*.022)*1.4+Math.sin((x+z)*.12)*.55;
    const y=rolling+Math.max(0,Math.sin(x*.09)*Math.cos(z*.07))*.75;
    positions.push(x,y,z);const patch=.5+.5*Math.sin(x*.21+Math.cos(z*.16))*Math.cos(z*.22);
    colors.push(.37+patch*.12,.34+patch*.09,.24+patch*.045);
  }
  for(let iz=0;iz<n;iz++)for(let ix=0;ix<n;ix++){const a=iz*(n+1)+ix,b=a+n+1;indices.push(a,b,a+1,b,b+1,a+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  const ground=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.receiveShadow=true;world.add(ground);
  // Distant buttes and sawtooth ridges
  for(let i=0;i<18;i++){
    const angle=i/18*Math.PI*2,r=112+(i%3)*12,x=Math.cos(angle)*r,z=Math.sin(angle)*r;
    const h=14+(i*17%19),w=12+(i*9%14);
    const mound=addMesh(world,new THREE.CylinderGeometry(w*.65,w,h,7,1),i%3?mats.mesa:mats.darkRock,x,h*.28,z,1,1,1,angle*.3);
    mound.rotation.z=(i%2?.1:-.09);
    addMesh(world,new THREE.ConeGeometry(w*.7,h*.52,7),mats.rock,x,h*.81,z,1,.42,1,angle*.1);
  }
  // winding pale trail segments
  const trailMat=new THREE.MeshStandardMaterial({color:0xb39a73,roughness:1});
  for(let i=0;i<42;i++){let z=48-i*3.1,x=4+Math.sin(i*.22)*7;const q=addMesh(world,new THREE.CircleGeometry(1,8),trailMat,x,.07,z,3.7,.12,1.8);q.rotation.x=-Math.PI/2;q.rotation.z=Math.sin(i*.22)*.16;q.receiveShadow=false}
}
makeTerrain();
function makeTree(x,z,scale=1){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);cylinder(g,0,1.35*scale,0,.2*scale,.3*scale,2.7*scale,mats.wood,7);for(let i=0;i<3;i++){let y=(2.3+i*.55)*scale;addMesh(g,new THREE.ConeGeometry((1.1-i*.17)*scale,1.85*scale,7),i===1?mats.green:mats.grass,0,y,0,1,1,1,i*.3)}return g}
function makeCactus(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);cylinder(g,0,1.4*s,0,.27*s,.35*s,2.8*s,mats.green,7);for(let i of [-1,1]){cylinder(g,i*.43*s,1.65*s,0,.15*s,.18*s,1.35*s,mats.green,7).rotation.z=i*.55;cylinder(g,i*.7*s,1.35*s,0,.15*s,.16*s,.65*s,mats.green,7).rotation.z=-i*.2}return g}
function makeBush(x,z,s=1){let g=new THREE.Group();g.position.set(x,.35,z);world.add(g);for(let i=0;i<5;i++){let a=i*2.4;addMesh(g,sphereGeo,mats.sage,Math.cos(a)*.35*s,Math.sin(a*.8)*.16*s,Math.sin(a)*.32*s,.42*s,.35*s,.43*s)}return g}
// Roadsides, scrub and cacti, kept away from the trail center
for(let i=0;i<66;i++){let x=Math.sin(i*12.7)*72,z=Math.cos(i*8.13)*69;if(Math.abs(x)<10&&z>-55&&z<55){x+=x<0?-14:14}if(i%3===0)makeCactus(x,z,.65+(i%5)*.11);else if(i%3===1)makeTree(x,z,.55+(i%4)*.13);else makeBush(x,z,.55+(i%3)*.2)}
// Small waystation on the prairie
function buildTown(){
  const town=new THREE.Group();town.position.set(-18,0,-12);world.add(town);
  // Main saloon and porches
  box(town,0,2.1,0,8.5,4.2,6,mats.wood);box(town,0,4.25,0,9.2,.35,6.6,mats.roof);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(5.5,2.6,4),mats.roof);roof.position.set(0,5.55,0);roof.rotation.y=Math.PI/4;roof.scale.set(1,1,.72);roof.castShadow=true;town.add(roof);
  box(town,0,1.75,3.35,10,.26,1.2,mats.wood2);for(let x of [-4.3,-1.45,1.45,4.3])box(town,x,1,3.45,.16,2,.16,mats.wood2);
  box(town,0,1.45,3.09,1.5,2.9,.13,mats.leather);box(town,-2.8,2.7,3.08,1.15,.85,.14,mats.gold);box(town,2.8,2.7,3.08,1.15,.85,.14,mats.gold);
  box(town,0,4.62,-.4,2.5,.75,.22,mats.wood2); // sign
  const sign=document.createElement('canvas');sign.width=512;sign.height=128;const c=sign.getContext('2d');c.fillStyle='#59402c';c.fillRect(0,0,512,128);c.strokeStyle='#d5ad6c';c.lineWidth=7;c.strokeRect(7,7,498,114);c.fillStyle='#f0d39a';c.font='bold 54px Georgia';c.textAlign='center';c.fillText('WAYSTATION',256,81);
  const tex=new THREE.CanvasTexture(sign);tex.colorSpace=THREE.SRGBColorSpace;const sm=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.6),new THREE.MeshBasicMaterial({map:tex}));sm.position.set(0,4.62,3.15);town.add(sm);
  // Wells, hitching rail, lamps and neighbouring cabins
  cylinder(town,8,.35,1,.8,.9,.7,mats.rock,9);cylinder(town,8,.75,1,.55,.55,.16,mats.wood2,9);box(town,8,2.2,1,.13,2.8,.13,mats.wood);box(town,8,3.55,1,.13,.15,2,mats.wood);
  for(let i=0;i<4;i++){let x=-9+i*1.1;box(town,x,.55,6,.12,1.1,.12,mats.wood2);if(i<3)box(town,x+.55,.7,6,.95,.13,.11,mats.wood2)}
  for(let [x,z] of [[-8,-4],[9,-5],[11,8]]){box(town,x,1.35,z,5,2.7,4,mats.wood2);box(town,x,2.8,z,5.4,.25,4.4,mats.roof);const r=addMesh(town,new THREE.ConeGeometry(3.2,1.5,4),mats.roof,x,3.6,z,1,1,.8,.8);r.rotation.y=Math.PI/4;box(town,x,1.2,z+2.03,.8,1.5,.12,mats.leather)}
  // water tower and telegraph pole
  cylinder(town,14,4,-10,1.25,1.3,2.7,mats.wood2,10);cylinder(town,14,5.4,-10,1.5,1.5,.3,mats.roof,10);cylinder(town,14,2,-10,.16,.2,4,mats.wood,8);
  for(let x of [-7,6,16,24]){cylinder(town,x,4,-12,.12,.17,8,mats.wood,7);box(town,x,7.8,-12,2,.15,.15,mats.wood2);}
  // warm windows
  const windowMat=new THREE.MeshBasicMaterial({color:0xffbd66});
  for(let x of [-2.8,2.8]){const win=new THREE.Mesh(new THREE.PlaneGeometry(.72,.58),windowMat);win.position.set(x,2.75,3.16);town.add(win)}
  // lampposts
  for(let x of [-6,6]){cylinder(town,x,1.9,5.3,.09,.11,3.8,mats.black,7);const orb=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),new THREE.MeshBasicMaterial({color:0xffca73}));orb.position.set(x,3.9,5.3);town.add(orb);const light=new THREE.PointLight(0xffae56,7,9,2);light.position.set(x,3.8,5.2);town.add(light)}
}
buildTown();
// Distant occult observatory on mesa
function buildObservatory(){const g=new THREE.Group();g.position.set(27,0,-40);world.add(g);const base=cylinder(g,0,4,0,5.2,7,8,mats.darkRock,9);base.position.y=4;const tower=cylinder(g,0,11,0,2.3,3.5,7,mats.rock,8);tower.position.y=11;const cap=addMesh(g,new THREE.ConeGeometry(4.5,3.6,8),mats.roof,0,16,0);const crown=cylinder(g,0,14.4,0,3.6,3.1,1,mats.gold,8);crown.material=mat(0xb38a51,.6,{emissive:0x4c2911,emissiveIntensity:.3});
 for(let i=0;i<6;i++){let a=i*Math.PI/3;let win=addMesh(g,new THREE.SphereGeometry(.22,8,6),mats.cyan,Math.cos(a)*2.65,11.4,Math.sin(a)*2.65);const pl=new THREE.PointLight(0x71e9e9,1.1,8);pl.position.copy(win.position);g.add(pl)}
 const rune=new THREE.Mesh(new THREE.TorusGeometry(4.2,.055,8,80),new THREE.MeshBasicMaterial({color:0x9ff5f0}));rune.position.y=18;rune.rotation.x=Math.PI/2;g.add(rune);
}
buildObservatory();
// Fireflies and star flecks in the dusky air
const fireflyMat=new THREE.MeshBasicMaterial({color:0xffd88a});const fireflies=[];
for(let i=0;i<75;i++){let m=new THREE.Mesh(new THREE.SphereGeometry(.055+(i%4)*.015,6,5),fireflyMat);m.position.set(Math.sin(i*4.13)*45,.8+(i%8)*.48,Math.cos(i*3.71)*48);world.add(m);fireflies.push({mesh:m,phase:i*.8,origin:m.position.clone()})}
// player silhouette and tack
const player=new THREE.Group();world.add(player);
const rider=new THREE.Group();player.add(rider);
const body=addMesh(rider,new THREE.CapsuleGeometry(.35,.8,4,8),mats.coat,0,1.25,0);body.rotation.z=-.08;
addMesh(rider,sphereGeo,mats.shirt,0,1.55,.22,.24,.31,.16);
addMesh(rider,sphereGeo,mats.skin,0,2.03,0,.25,.3,.23);
// broad-brim trail hat
cylinder(rider,0,2.31,0,.28,.29,.12,mats.black,12);addMesh(rider,new THREE.CylinderGeometry(.13,.2,.3,10),mats.black,0,2.49,0);
box(rider,0,2.34,.04,.5,.055,.34,mats.black);
// bandana and arms
addMesh(rider,sphereGeo,mats.gold,0,1.83,.08,.19,.09,.2);
for(let side of [-1,1]){const arm=addMesh(rider,new THREE.CapsuleGeometry(.11,.48,3,6),mats.coat,side*.37,1.38,.05);arm.rotation.z=side*-.38;addMesh(rider,sphereGeo,mats.leather,side*.42,1.08,.24,.12,.12,.12);const leg=addMesh(rider,new THREE.CapsuleGeometry(.12,.48,3,6),mats.black,side*.2,.52,0);leg.rotation.z=side*.16;}
// holster & satchel
box(rider,-.3,.88,.18,.18,.42,.18,mats.leather);box(rider,.43,1.15,-.15,.31,.39,.2,mats.wood2);
// rideable conjured mustang
const horse=new THREE.Group();world.add(horse);
addMesh(horse,new THREE.CapsuleGeometry(.44,.95,4,9),mats.horse,0,1.15,0,1,.82,1).rotation.z=Math.PI/2;
addMesh(horse,sphereGeo,mats.horseLight,0,1.18,.56,.34,.54,.35);
addMesh(horse,sphereGeo,mats.horse,0,1.83,.7,.25,.32,.28);
addMesh(horse,new THREE.ConeGeometry(.27,.75,8),mats.horse,0,2.16,.83,1,1,1,-.28);
for(let side of [-1,1]){let ear=addMesh(horse,new THREE.ConeGeometry(.08,.35,6),mats.horse,side*.17,2.08,.69);ear.rotation.z=side*.25;let eye=addMesh(horse,sphereGeo,mats.black,side*.22,1.88,.89,.05,.05,.05);}
// mane
for(let i=0;i<5;i++)addMesh(horse,sphereGeo,mats.black,0,1.98-i*.17,.58+i*.1,.13,.22,.18);
for(let x of [-.3,.3])for(let z of [-.32,.42]){const leg=addMesh(horse,new THREE.CapsuleGeometry(.09,.64,3,6),mats.horse, x,.47,z);leg.name='horse-leg';}
// Saddle, reins, magical saddle blanket
box(horse,0,1.63,-.03,.86,.2,.8,mats.leather);box(horse,0,1.5,-.03,.94,.13,.87,mats.blue);box(horse,0,1.54,-.03,.8,.04,.75,mats.gold);
for(let side of [-1,1]){const rein=new THREE.Mesh(new THREE.TorusGeometry(.44,.035,6,20,Math.PI),mats.leather);rein.position.set(side*.24,1.68,.45);rein.rotation.x=1.1;horse.add(rein)}
// Sigil sites + hovering articulated runes
const sigilPositions=[[-13,0,16],[18,0,18],[36,0,-16],[-34,0,-28],[7,0,-59]];
const sigils=[];
for(let i=0;i<sigilPositions.length;i++){
 const [x,y,z]=sigilPositions[i],g=new THREE.Group();g.position.set(x,y,z);world.add(g);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.02,.6,3.7,20,1,true),new THREE.MeshBasicMaterial({color:0x69d5d4,transparent:true,opacity:.08,side:THREE.DoubleSide}));beam.position.y=1.8;g.add(beam);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.7,.045,8,48),mats.cyan);ring.position.y=1.42;ring.rotation.x=Math.PI/2;g.add(ring);
 const core=addMesh(g,new THREE.OctahedronGeometry(.42,0),mats.cyan,0,1.55,0);core.material=mat(0x9ce7de,.25,{emissive:0x38c6c1,emissiveIntensity:2.5});
 const halo=new THREE.Mesh(new THREE.TorusGeometry(.38,.025,6,36),mats.gold);halo.position.y=1.55;halo.rotation.x=Math.PI/2;g.add(halo);
 const light=new THREE.PointLight(0x5ce8e0,1.8,9,2);light.position.y=1.6;g.add(light);
 for(let k=0;k<4;k++){const shard=addMesh(g,new THREE.OctahedronGeometry(.09),mats.gold,Math.cos(k*Math.PI/2)*.82,1.5+Math.sin(k*2)*.22,Math.sin(k*Math.PI/2)*.82);shard.userData.phase=k*1.5}
 sigils.push({group:g,core,ring,light,collected:false,position:new THREE.Vector3(x,0,z)});
}
// Shadow riders as floating wisp guardians
const enemies=[];
for(let i=0;i<3;i++){let g=new THREE.Group();world.add(g);let cloak=addMesh(g,new THREE.ConeGeometry(.65,1.55,7),mat(0x252638,.7,{emissive:0x080c21,emissiveIntensity:.7}),0,.9,0);addMesh(g,sphereGeo,mat(0xb4e6ed,.2,{emissive:0x59d0e7,emissiveIntensity:2}),0,1.55,0,.2,.16,.17);for(let s of [-1,1]){let w=addMesh(g,new THREE.ConeGeometry(.19,.62,5),mat(0x30364a),s*.32,.55,0);w.rotation.z=s*.65}let glow=new THREE.PointLight(0x56b5d0,1,6);glow.position.y=1.2;g.add(glow);g.position.set(20+i*9,.25,8-i*18);enemies.push({group:g,hp:2,alive:true,cooldown:0,phase:i*2})}
// Spell particles and bolts
const bolts=[];const bursts=[];
const controls={};let started=false,mounted=false,horseNear=false,health=100,sigilsFound=0,gameComplete=false;
let yaw=0,velocity=new THREE.Vector3(),cameraTarget=new THREE.Vector3();
const keys=new Set();
window.addEventListener('keydown',e=>{keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='KeyE'&&started)toggleMount();if(e.code==='KeyF'&&started)castSpell();if(e.code==='KeyQ')yaw+=.12;if(e.code==='KeyR'&&gameComplete)location.reload()});
window.addEventListener('keyup',e=>keys.delete(e.code));
canvas.addEventListener('pointerdown',()=>{if(started&&document.pointerLockElement!==canvas&&innerWidth>700)canvas.requestPointerLock?.();if(started)castSpell()});
window.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)yaw-=e.movementX*.0022});
document.querySelector('#start-button').addEventListener('click',()=>{started=true;document.querySelector('#intro').classList.add('hidden');document.querySelector('#center-message').classList.add('visible');setTimeout(()=>document.querySelector('#center-message').classList.remove('visible'),3200)});
document.querySelector('#mobile-spell').addEventListener('click',()=>castSpell());
document.querySelector('#continue-button').addEventListener('click',()=>document.querySelector('#completion').classList.add('hidden'));
let audioOn=false,audioCtx=null;
document.querySelector('#sound-toggle').addEventListener('click',()=>{audioOn=!audioOn;document.querySelector('#sound-toggle').innerHTML=audioOn?'♫ <span> ON</span>':'♫ <span> SOUND</span>';if(audioOn&&!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type='sine';osc.frequency.value=55;gain.gain.value=.018;osc.connect(gain);gain.connect(audioCtx.destination);osc.start()}});
function toggleMount(){if(!mounted){if(player.position.distanceTo(horse.position)<4){mounted=true;horseNear=false;document.querySelector('.controls-hint').innerHTML=`<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> RIDE</span><span><kbd>SHIFT</kbd> GALLOP</span><span><kbd>E</kbd> DISMOUNT</span><span><kbd>F</kbd> SPELL</span>`;showToast('THE MUSTANG TRUSTS YOU')}else showToast('YOUR MUSTANG IS NEARBY');}else{mounted=false;player.position.x+=Math.sin(yaw)*1.3;player.position.z+=Math.cos(yaw)*1.3;showToast('BACK ON YOUR FEET');document.querySelector('.controls-hint').innerHTML=`<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> MOVE</span><span><kbd>SHIFT</kbd> GALLOP</span><span><kbd>E</kbd> MOUNT</span><span><kbd>F</kbd> SPELL</span>`}}
function showToast(text){const el=document.querySelector('#spell-toast');el.textContent=text;el.classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>el.classList.remove('show'),1600)}
function castSpell(){if(!started)return;const origin=player.position.clone().add(new THREE.Vector3(0,1.65,0));const direction=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));let target=null,best=34;for(const e of enemies){if(!e.alive)continue;const d=origin.distanceTo(e.group.position);if(d<best){const toward=e.group.position.clone().sub(origin).normalize();if(toward.dot(direction)>.4){best=d;target=e}}}
 const end=target?target.group.position.clone().add(new THREE.Vector3(0,1,0)):origin.clone().add(direction.multiplyScalar(24));const geom=new THREE.SphereGeometry(.15,10,8);const orb=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({color:0xffdd8a}));orb.position.copy(origin);scene.add(orb);const glow=new THREE.PointLight(0xffb653,2,4);orb.add(glow);bolts.push({mesh:orb,start:origin,end,target,t:0});
 for(let j=0;j<5;j++)spawnBurst(origin.clone().add(new THREE.Vector3((Math.random()-.5)*.3,(Math.random()-.5)*.3,(Math.random()-.5)*.3)),0xffd07b,.22);
 document.querySelector('#reticle').style.opacity='1';setTimeout(()=>document.querySelector('#reticle').style.opacity='0',150);showToast('✦  STARFIRE');
}
function spawnBurst(pos,color,size=1){for(let i=0;i<11;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.055,6,5),new THREE.MeshBasicMaterial({color,transparent:true}));m.position.copy(pos);scene.add(m);bursts.push({mesh:m,vel:new THREE.Vector3((Math.random()-.5)*size,(Math.random()*.8)*size,(Math.random()-.5)*size),life:.55+Math.random()*.4})}}
function collectSigil(s){s.collected=true;sigilsFound++;world.remove(s.group);spawnBurst(s.position.clone().add(new THREE.Vector3(0,1.5,0)),0x70e7dc,1.8);document.querySelector('#sigil-count').innerHTML=`${sigilsFound} <small>/ 5 SIGILS</small>`;document.querySelector('#progress-fill').style.width=`${sigilsFound*20}%`;showToast(['THE FIRST PROMISE','A MEMORY RETURNS','THE SKY OPENS','THE OLD ROAD KNOWS','THE FINAL SIGIL'][sigilsFound-1]);document.querySelector('#center-message b').textContent='SIGIL RESTORED';document.querySelector('#center-message small').textContent=`${sigilsFound} OF 5 — THE FRONTIER REMEMBERS`;document.querySelector('#center-message').classList.add('visible');setTimeout(()=>document.querySelector('#center-message').classList.remove('visible'),1900);if(sigilsFound===5){gameComplete=true;setTimeout(()=>document.querySelector('#completion').classList.remove('hidden'),1200)}}
function updatePlayer(dt){let inputX=0,inputZ=0;if(keys.has('KeyW')||keys.has('ArrowUp'))inputZ+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))inputZ-=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))inputX-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))inputX+=1;
 const input=new THREE.Vector3(inputX,0,inputZ);if(input.lengthSq()>0)input.normalize();const fast=keys.has('ShiftLeft')||keys.has('ShiftRight');const speed=mounted?(fast?13:7.8):(fast?5.8:3.7);const moveX=(input.x*Math.cos(yaw)+input.z*Math.sin(yaw))*speed;const moveZ=(input.z*Math.cos(yaw)-input.x*Math.sin(yaw))*speed;
 velocity.x+=(moveX-velocity.x)*Math.min(1,dt*7);velocity.z+=(moveZ-velocity.z)*Math.min(1,dt*7);player.position.x+=velocity.x*dt;player.position.z+=velocity.z*dt;player.position.x=THREE.MathUtils.clamp(player.position.x,-88,88);player.position.z=THREE.MathUtils.clamp(player.position.z,-92,82);
 const moving=input.lengthSq()>.01;if(moving){const targetAngle=Math.atan2(velocity.x,velocity.z);player.rotation.y=THREE.MathUtils.euclideanModulo(targetAngle+Math.PI,Math.PI*2)-Math.PI;rider.position.y=Math.sin(performance.now()*.012)*(mounted?.025:.065);}
 if(mounted){horse.position.copy(player.position);horse.position.y=0;horse.rotation.y=player.rotation.y;player.position.y=0;horse.visible=true;rider.visible=false;horse.children.filter(c=>c.name==='horse-leg').forEach((leg,i)=>leg.rotation.x=moving?Math.sin(performance.now()*.016+i*Math.PI)*.52:0)}else{rider.visible=true;horse.visible=true;horse.position.y=0;}
 horseNear=!mounted&&player.position.distanceTo(horse.position)<4.2;
 if(horseNear){document.querySelector('.controls-hint').style.color='#f1d395'}else document.querySelector('.controls-hint').style.color='';
 const desired=new THREE.Vector3(player.position.x-Math.sin(yaw)*9,player.position.y+(mounted?5.2:4.5),player.position.z-Math.cos(yaw)*9);camera.position.lerp(desired,1-Math.exp(-dt*3.5));cameraTarget.set(player.position.x,player.position.y+1.15,player.position.z);camera.lookAt(cameraTarget);
 // Landmark label follows exploration
 const d=player.position.distanceTo(new THREE.Vector3(-18,0,-12));const dTower=player.position.distanceTo(new THREE.Vector3(27,0,-40));document.querySelector('#location-name').textContent=d<25?'THE LAST WAYSTATION':dTower<25?'THE STARWATCH':player.position.z>27?'SUNDOWN FLATS':player.position.x<-40?'CROW’S PASS':'THE GILDED PRAIRIE';
}
function updateWorld(dt,t){for(const f of fireflies){f.mesh.position.y=f.origin.y+Math.sin(t*1.4+f.phase)*.45;f.mesh.material.opacity=.45+Math.sin(t*2+f.phase)*.4;f.mesh.material.transparent=true}
 for(const s of sigils){if(s.collected)continue;s.group.position.y=Math.sin(t*1.4+s.position.x)*.14;s.core.rotation.y=t*.7;s.ring.rotation.z=t*.45;s.light.intensity=1.5+Math.sin(t*3)*.55;s.group.children.forEach(c=>{if(c.geometry?.type==='OctahedronGeometry'&&c!==s.core){c.rotation.y=t*1.5+c.userData.phase;c.position.y=1.5+Math.sin(t*2+c.userData.phase)*.15}});if(player.position.distanceTo(s.position)<2.7)collectSigil(s)}
 for(const e of enemies){if(!e.alive)continue;e.cooldown=Math.max(0,e.cooldown-dt);const ep=e.group.position;const to=player.position.clone().sub(ep);const dist=to.length();if(dist<20){to.y=0;to.normalize();ep.addScaledVector(to,dt*(dist<3?1.3:2.2));e.group.rotation.y=Math.atan2(to.x,to.z)}ep.y=.2+Math.sin(t*2+e.phase)*.35;e.group.rotation.z=Math.sin(t*1.8+e.phase)*.08;if(dist<2&&e.cooldown===0){health=Math.max(0,health-15);e.cooldown=1.5;document.querySelector('#health-fill').style.width=health+'%';if(health===0){health=100;player.position.set(0,0,24);document.querySelector('#health-fill').style.width='100%';showToast('THE FRONTIER SPARES YOU')}}}
 for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.t+=dt*2.9;const t1=Math.min(b.t,1);b.mesh.position.lerpVectors(b.start,b.end,t1);if(t1>=1){if(b.target?.alive){b.target.hp--;spawnBurst(b.target.group.position.clone().add(new THREE.Vector3(0,1,0)),0x72d9ed,.8);if(b.target.hp<=0){b.target.alive=false;world.remove(b.target.group);showToast('HOLLOW RIDER DISPELLED')}}scene.remove(b.mesh);bolts.splice(i,1)}}
 for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.life-=dt;b.mesh.position.addScaledVector(b.vel,dt);b.vel.y-=dt*.7;b.mesh.material.opacity=Math.max(0,b.life);b.mesh.scale.setScalar(Math.max(.01,b.life));if(b.life<=0){scene.remove(b.mesh);bursts.splice(i,1)}}
}
let last=performance.now();function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000);last=now;const t=now/1000;if(started&&!gameComplete)updatePlayer(dt);else{camera.position.lerp(new THREE.Vector3(0,8,15),1-Math.exp(-dt*.5));camera.lookAt(0,1,0)}updateWorld(dt,t);renderer.render(scene,camera)}
requestAnimationFrame(animate);
setTimeout(()=>{loading.classList.add('done')},900);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});
