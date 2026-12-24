import * as THREE from './lib/three.module.js';
import {CFG} from './config.js';
import {BLOCKS} from './blocks.js';
import * as I from './items.js';
import {Mobs} from './mobs.js';
import {makeFX} from './fx.js';
import {color} from './blocks.js';
import {Drops,shadow} from './drops.js';
import * as net from './net.js';
import {makeHuman,makeHand} from './model.js';
import {World} from './world.js';
import {Player} from './player.js';
const $=s=>document.querySelector(s);
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('cubix',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=no;});
const store=async(mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>ok(r.result);t.onerror=no;});};
let saved,canSave=true;
try{saved=await store('readonly',s=>s.get('world'));}catch{canSave=false;$('#msg').textContent='Saqlash ishlamayapti, dunyo yo‘qoladi.';}

const renderer=new THREE.WebGLRenderer({canvas:$('#game'),antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1));
const scene=new THREE.Scene();scene.background=new THREE.Color('#8ec5e8');
scene.fog=new THREE.Fog('#8ec5e8',CFG.size*1.8,CFG.size*CFG.radius);
const cam=new THREE.PerspectiveCamera(75,1,.1,200);cam.rotation.order='YXZ';
const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();};
addEventListener('resize',resize);resize();

const room=await net.join();
if(room){saved=null;canSave=false;}
const seed=room?.seed??saved?.seed??Math.floor(Math.random()*10000);
const world=new World(scene,seed,saved?.edits??{});
if(room)for(const e of room.edits)world.set(...e);
const player=new Player(world,saved?.pos??{x:8.5,y:Math.max(world.heightAt(8,8),CFG.sea)+8,z:8.5});
if(saved?.items)saved.items.forEach((v,i)=>I.slots[i]=v);
else for(const [id,n] of Object.entries(saved?.inv??{}))if(n)I.give(+id,n);
saved?.armor?.forEach((v,i)=>I.armor[i]=v);
for(const s of I.slots)if(s?.id===24)s.id=111;
const furnaces=saved?.furnaces??{};
let creative=saved?.creative??false,hp=saved?.hp??20,food=saved?.food??20,time=room?.time??saved?.time??60,tick=0,regen=0,openF=null;
let sel=0,yaw=saved?.yaw??0,pitch=0,playing=false;
scene.add(cam);
const human=makeHuman();scene.add(human);
const hand=makeHand(cam);
let third=false,swing=0,phase=0;
const held=()=>I.slots[sel]?.id??0;
function hud(){
  $('#bar').replaceChildren(...I.slots.slice(0,9).map((v,i)=>{const b=document.createElement('button');b.className='cell'+(i===sel?' on':'');if(v)b.innerHTML=`<img src="${I.pic(v.id)}" alt="">${v.n>1?v.n:''}`;b.onclick=()=>{sel=i;hud();};return b;}));
  const row=(ch,v,c)=>`<span class="${c}">${ch.repeat(Math.ceil(v/2))}<s>${ch.repeat(10-Math.ceil(v/2))}</s></span>`;
  $('#stat').innerHTML=creative?'Creative':`${I.defence()?row('⛨',Math.min(20,I.defence()*2),'ar'):''}<div>${row('♥',Math.max(0,hp),'hp')} ${row('●',food,'fd')}</div><div id="xp"><i style="width:${xp%10*10}%"></i><b>${xp/10|0}</b></div>`;
  $('#mode').textContent=creative?'Rejim: creative':'Rejim: survival';
}
function toggleBag(kind){
  if(!$('#inv').hidden){I.close();openF=null;$('#inv').hidden=true;playing=true;hud();if(fine)$('#game').requestPointerLock?.();return;}
  if(!playing)return;
  playing=false;for(const k in keys)keys[k]=false;openF=kind==='furnace'?arguments[1]:null;
  $('#inv').hidden=false;$('#title').textContent=kind==='table'?'Verstak':kind==='furnace'?'Pechka':'Inventar';
  I.open(kind,openF,creative,hud);document.exitPointerLock?.();
}
const spawn={x:8.5,y:Math.max(world.heightAt(8,8),CFG.sea)+8,z:8.5};
function hurt(n){
  if(creative)return;shake=.4;reflow($('#flash'),'on');hp-=n*(1-Math.min(.8,I.defence()*.045));
  if(hp<=0){Object.assign(player.pos,spawn);player.vy=0;hp=food=20;xp=0;document.body.classList.add('dead');$('#msg').textContent='Halok bo‘ldingiz. Boshlang‘ich joyga qaytdingiz.';pause();}
  hud();
}
const mobs=new Mobs(scene,world);
const fx=makeFX(scene);
const drops3=new Drops(scene,world),mine=shadow(human);
const opt={res:1,radius:3,shadows:true,fog:true,fov:75,sens:1,btn:64};
try{Object.assign(opt,JSON.parse(localStorage.getItem('cubix-set')));}catch{}
function apply(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)*Math.min(1,opt.res)*Math.max(1,opt.res)/(devicePixelRatio>1&&opt.res<=1?Math.min(devicePixelRatio,1.5):1));resize();
  CFG.radius=opt.radius;scene.fog.far=opt.fog?CFG.size*opt.radius:999;scene.fog.near=opt.fog?CFG.size*opt.radius*.6:998;
  if(world.ao!==opt.shadows){world.ao=opt.shadows;for(const k of world.meshes.keys())world.dirty.add(k);}
  cam.fov=opt.fov;cam.updateProjectionMatrix();document.body.style.setProperty('--btn',opt.btn+'px');
  for(const k in opt){const el=$('#'+k);if(el)el[el.type==='checkbox'?'checked':'value']=opt[k];}
  try{localStorage.setItem('cubix-set',JSON.stringify(opt));}catch{}
}
for(const k in opt)$('#'+k).oninput=e=>{opt[k]=e.target.type==='checkbox'?e.target.checked:+e.target.value;$('#preset').value='';apply();};
$('#preset').onchange=e=>{if(e.target.value==='')return;Object.assign(opt,[{res:.5,radius:2,shadows:false,fog:true},{res:.75,radius:3,shadows:true,fog:true},{res:1,radius:4,shadows:true,fog:true}][e.target.value]);apply();};
$('#opt').onclick=()=>$('#set').hidden=false;$('#back').onclick=()=>$('#set').hidden=true;
apply();
function toss(){
  const s=I.slots[sel];if(!playing||!s)return;
  drops3.add(s.id,1,player.pos.x,player.pos.y+1,player.pos.z,-Math.sin(yaw)*5,-Math.cos(yaw)*5);I.use(sel);hud();
}
let xp=saved?.xp??0,shake=0;
const reflow=(el,c)=>{el.classList.remove(c);void el.offsetWidth;el.classList.add(c);};
const rain=new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({length:600},()=>new THREE.Vector3(Math.random()*30-15,Math.random()*20,Math.random()*30-15))),new THREE.PointsMaterial({color:'#cfe4ff',size:.08}));
scene.add(rain);
hud();
const save=()=>{if(canSave)store('readwrite',s=>s.put({seed,edits:world.edits,pos:player.pos,xp,items:I.slots,armor:I.armor,furnaces,creative,hp,food,time,yaw},'world')).catch(()=>{});};
let timer=setInterval(save,5000);
addEventListener('pagehide',save);

function ray(){
  const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));let prev=null;
  const eye={x:player.pos.x,y:player.pos.y+1.62,z:player.pos.z};
  for(let t=0;t<CFG.reach;t+=.05){
    const c=['x','y','z'].map(a=>Math.floor(eye[a]+dir[a]*t)),id=world.get(...c);
    if(id&&id!==7)return {hit:c,id,prev};
    prev=c;
  }
}
const dig={key:'',n:0};
let holding=0;
const stop=()=>clearInterval(holding),start=()=>{stop();act(false);holding=setInterval(()=>{if(playing)act(false);},250);};
addEventListener('mouseup',stop);
function act(place){
  swing=1;const id=held();
  const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));
  if(!place){
    const m=mobs.aim(new THREE.Vector3(player.pos.x,player.pos.y+1.62,player.pos.z),dir);
    if(m){m.flash=.2;m.body.move('x',dir.x*.6);m.body.move('z',dir.z*.6);const k=I.kind(id);m.hp-=k===1?4+I.tier(id)*2:k===3?3+I.tier(id):2;if(m.hp<=0){if(!m.bad){const q=m.body.pos;drops3.add(21,2,q.x,q.y+.5,q.z);drops3.add(28,2,q.x+.3,q.y+.5,q.z);}m.dead=.6;xp+=3;}hud();return;}
  }else if((id===21||id===22)&&food<20){food=Math.min(20,food+(id===22?8:3));I.use(sel);hud();return;}
  const r=ray();if(!r)return;const key=r.hit.join();
  if(!place){
    if(dig.key!==key){dig.key=key;dig.n=0;}
    const k=I.kind(id),t=k<0?0:I.tier(id),pick=[3,12,15,16,17,18,19].includes(r.id);
    const fits=(k===0&&pick)||(k===2&&[1,2,4,9].includes(r.id))||(k===3&&[5,8,14].includes(r.id));
    const hard=pick?10:r.id===5?5:r.id===6?1:3;
    if(!creative&&++dig.n<Math.ceil(hard/(fits?[2,3,4,6,5][t]:1))){fx.crack(r.hit,dig.n/Math.ceil(hard/(fits?[2,3,4,6,5][t]:1)));return;}
    const drops=!pick||(k===0&&[0,1,2,0,3][t]>=({17:1,18:2,19:2}[r.id]||0));
    if(world.set(...r.hit,0)){dig.key='';fx.burst(r.hit,color(r.id));if(pick&&drops&&r.id>15)xp+=2;reflow($('#bar'),'pop');
      furnaces[key]?.s.forEach(v=>v&&I.give(v.id,v.n));delete furnaces[key];
      if(!creative&&drops)drops3.add({16:20,19:27}[r.id]??r.id,1,r.hit[0]+.5,r.hit[1]+.2,r.hit[2]+.5);
    }
  }else if(r.id===14)return toggleBag('table');
  else if(r.id===15)return toggleBag('furnace',furnaces[key]||={s:[null,null,null],t:0,burn:0});
  else if(r.prev&&BLOCKS[id]){
    const old=world.get(...r.prev);
    if(!world.set(...r.prev,id))return;
    if(player.hits(player.pos.x,player.pos.y,player.pos.z))world.set(...r.prev,old);else if(!creative)I.use(sel);
  }
  hud();
}
const keys={},touch={x:0,z:0,jump:false};
const pause=()=>{playing=false;$('#menu').hidden=false;document.body.classList.add('menu');for(const k in keys)keys[k]=false;save();};
const fine=matchMedia('(pointer:fine)').matches;
$('#play').onclick=()=>{document.body.classList.remove('dead','menu');playing=true;$('#menu').hidden=true;if(fine)$('#game').requestPointerLock?.();};
$('#pause').onclick=pause;
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&playing)pause();});
$('#bag').onclick=$('#close').onclick=()=>toggleBag('bag');
$('#friends').onclick=()=>$('#msg').textContent=room?'Hotspot serveriga ulangansiz.':'Hotspot yoqing, Termux’da node server.js yozing va chiqqan manzilni oching.';
$('#bk').onclick=I.toggleBook;
$('#mode').onclick=()=>{creative=!creative;hud();};
$('#view').onclick=()=>third=!third;
$('#reset').onclick=async()=>{
  if($('#reset').dataset.ok){clearInterval(timer);removeEventListener('pagehide',save);canSave=false;await store('readwrite',s=>s.delete('world')).catch(()=>{});location.reload();}
  else{$('#reset').dataset.ok=1;$('#reset').textContent='Dunyo o‘chadi, yana bosing';}
};
addEventListener('keydown',e=>{keys[e.code]=true;const n=+e.key;if(n>=1&&n<=9){sel=n-1;hud();}if(e.code==='KeyE'&&!e.repeat)toggleBag('bag');if(e.code==='KeyQ'&&!e.repeat)toss();if(e.code==='KeyV'&&!e.repeat)third=!third;});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('contextmenu',e=>e.preventDefault());
const look=(dx,dy,s)=>{s*=opt.sens;yaw-=dx*s;pitch=Math.max(-1.55,Math.min(1.55,pitch-dy*s));};
addEventListener('mousemove',e=>{if(document.pointerLockElement)look(e.movementX,e.movementY,.0025);});
addEventListener('mousedown',e=>{if(playing&&document.pointerLockElement){if(e.button===2)act(true);else start();}});
let lookId=null,lx=0,ly=0;
$('#game').addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){lookId=e.pointerId;lx=e.clientX;ly=e.clientY;}});
$('#game').addEventListener('pointermove',e=>{if(e.pointerId===lookId){look(e.clientX-lx,e.clientY-ly,.006);lx=e.clientX;ly=e.clientY;}});
const stick=$('#stick'),knob=stick.firstChild;
function joy(e){
  const r=stick.getBoundingClientRect(),cl=v=>Math.max(-1,Math.min(1,v/45));
  touch.x=cl(e.clientX-r.x-55);touch.z=cl(e.clientY-r.y-55);
  knob.style.transform=`translate(${touch.x*33}px,${touch.z*33}px)`;
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joy(e);};
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joy(e);};
stick.onpointerup=stick.onpointercancel=()=>{touch.x=touch.z=0;knob.style.transform='';};
for(const b of document.querySelectorAll('#btns button')){
  const a=b.dataset.a;
  b.onpointerdown=()=>{if(a==='jump')touch.jump=true;else if(a==='place')act(true);else if(a==='drop')toss();else start();};
  b.onpointerup=b.onpointercancel=b.onpointerleave=()=>{if(a==='jump')touch.jump=false;if(a==='break')stop();};
}
let last=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=Math.min((now-last)/1000,.05);last=now;
  world.update(player.pos.x,player.pos.z);
  const ox=player.pos.x,oz=player.pos.z;
  if(playing){
    const k=c=>keys[c]?1:0;
    const mx=k('KeyD')-k('KeyA')+touch.x,mz=k('KeyS')-k('KeyW')+touch.z,jump=keys.Space||touch.jump;
    if(creative){player.update(dt,mx,mz,yaw,false,true);player.vy=0;const up=(jump?1:0)-k('ControlLeft');if(up)player.move('y',up*8*dt);else player.move('y',CFG.gravity*dt*dt);}
    else{const fall=player.vy;player.update(dt,mx,mz,yaw,jump,keys.ShiftLeft&&food>6);if(player.ground&&fall<-13)hurt(Math.floor(-fall-12));
      food=Math.max(0,food-dt*(keys.ShiftLeft?.08:.03));regen+=dt;
      if(regen>3){regen=0;if(food>=18&&hp<20)hp++;else if(!food&&hp>1)hp--;hud();}}
    time+=dt;tick+=dt;if(tick>1){tick=0;hud();}
    const night=time%600>360;
    mobs.update(dt,player.pos,night,creative?null:hurt);
    for(const f of Object.values(furnaces))if(I.tickFurnace(f,dt)&&f===openF)I.render();
    if(player.pos.y<-10)player.pos.y=CFG.height;
  }
  cam.position.set(player.pos.x,player.pos.y+1.62,player.pos.z);cam.rotation.set(pitch,yaw,0);
  const moved=Math.hypot(player.pos.x-ox,player.pos.z-oz);phase+=moved*3;swing=Math.max(0,swing-dt*5);
  const step=moved>.001?Math.sin(phase)*.7:0;
  human.visible=third;human.position.copy(player.pos);human.rotation.y=yaw;
  human.userData.limbs.forEach((l,i)=>l.rotation.x=(i===0||i===3?step:-step)+(i===1?swing*1.5:0));
  if(third){
    const back=new THREE.Vector3(0,0,1).applyQuaternion(cam.quaternion),p=cam.position.clone();
    for(let t=0;t<4;t+=.2){p.addScaledVector(back,.2);const id=world.get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));if(id&&id!==7)break;cam.position.copy(p);}
  }
  const t=time%600,light=t<330?1:t<360?1-(t-330)/50:t<570?.4:.4+(t-570)/50,wet=time%240>190;
  world.solid.color.setScalar(light);world.water.color.setScalar(light);
  scene.background.set(wet?'#7d8b99':'#8ec5e8').multiplyScalar(light);scene.fog.color.copy(scene.background);
  rain.visible=wet;rain.position.set(player.pos.x,player.pos.y-4-(now*.012%3),player.pos.z);
  if(!$('#inv').hidden&&openF)for(const f of Object.values(furnaces))if(I.tickFurnace(f,dt))I.render();
  human.userData.wear.forEach((w,k)=>{const s=I.armor[k];w.list.forEach(o=>o.visible=!!s);if(s)w.m.color.set(['#9b5f34','','#e4e6ea','#f6d33c','#4ee6e0'][I.tier(s.id)]);});
  const h=held();hand(BLOCKS[h]?h:0,Math.sin(swing*Math.PI),!third,h,h&&!BLOCKS[h]?I.pic(h):null);
  fx.update(dt);
  if(playing)drops3.update(dt,player.pos,opt.shadows,hud);
  mine.visible=opt.shadows&&player.ground;
  for(const m of mobs.list){let h=m.g.getObjectByName('shadow');h||=shadow(m.g,.4);h.visible=opt.shadows;}
  shake=Math.max(0,shake-dt);cam.rotation.z=Math.sin(shake*30)*shake*.15;
  if(!$('#menu').hidden){cam.position.y+=7;cam.rotation.set(-.3,now*.00008,0);hand(0,0,false);human.visible=false;}
  renderer.render(scene,cam);
});

if(room){
  const set=world.set.bind(world),others={};
  world.set=(x,y,z,id)=>{const ok=set(x,y,z,id);if(ok)net.send({t:'b',x,y,z,id});return ok;};
  net.listen(room.id,m=>{
    if(m.t==='b')return void set(m.x,m.y,m.z,m.id);
    if(m.t==='left'){if(others[m.from])scene.remove(others[m.from]);delete others[m.from];return;}
    let o=others[m.from];if(!o){o=others[m.from]=makeHuman();o.userData.wear.forEach(w=>w.list.forEach(a=>a.visible=false));scene.add(o);}
    o.position.set(m.x,m.y,m.z);o.rotation.y=m.yaw;
  });
  setInterval(()=>net.send({t:'p',...player.pos,yaw}),100);
}

// GUI teksturalari
for(const [key,col,amt] of [['--stone','#cfc8ba',14],['--slot','#938c80',18],['--btnbg','#77706a',30],['--wood','#8a4a32',34]]){
  const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,16,16);
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){const v=Math.random()-.5;g.fillStyle=v>0?`rgba(255,255,255,${v*amt/100})`:`rgba(0,0,0,${-v*amt/100})`;g.fillRect(x,y,1,1);}
  document.documentElement.style.setProperty(key,`url(${c.toDataURL()})`);
}
