import * as THREE from './lib/three.module.js';
import {Player} from './player.js';
let skin;
function grainMap(){
  if(skin)return skin;const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');
  for(let x=0;x<8;x++)for(let y=0;y<8;y++){const v=200+Math.random()*55|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,1,1);}
  skin=new THREE.CanvasTexture(c);skin.magFilter=THREE.NearestFilter;return skin;
}
const box=(g,w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:c,map:grainMap()}));m.position.set(x,y,z);g.add(m);};
function model(bad){
  const g=new THREE.Group(),body=bad?'#2a1b3d':'#f1ead9',leg=bad?'#1a1028':'#5b4636';
  box(g,.6,bad?1:.55,bad?.35:.9,body,0,bad?1:.7,0);box(g,.42,.42,.42,bad?body:'#6e5442',0,bad?1.72:1,bad?0:-.6);
  for(const x of [-.2,.2])for(const z of bad?[0]:[-.3,.3])box(g,.16,.5,.16,leg,x,.25,z);
  for(const x of [-.1,.1])box(g,.08,.06,.02,bad?'#ffb020':'#111',x,bad?1.76:1.05,bad?-.22:-.82);
  return g;
}
export class Mobs{
  constructor(scene,world){this.scene=scene;this.w=world;this.list=[];this.wait=0;}
  remove(m){this.scene.remove(m.g);this.list.splice(this.list.indexOf(m),1);}
  update(dt,p,night,hurt){
    this.wait-=dt;
    if(this.wait<0){
      this.wait=3;const bad=night&&Math.random()<.7,a=Math.random()*6.28,x=p.x+Math.cos(a)*18,z=p.z+Math.sin(a)*18;
      const y=this.w.heightAt(Math.floor(x),Math.floor(z))+1;
      if(y>21&&this.list.filter(m=>m.bad===bad).length<(bad?4:6)){const g=model(bad);this.scene.add(g);this.list.push({bad,g,hp:bad?12:8,body:new Player(this.w,{x,y:y+.1,z}),yaw:a,t:0,cool:0});}
    }
    for(const m of [...this.list]){
      m.flash-=dt;m.g.children.forEach(c=>{c.userData.base||=c.material.color.clone();c.material.color.copy(c.userData.base);if(m.flash>0||m.dead)c.material.color.lerp(new THREE.Color('#f00'),.6);});
      if(m.dead){m.dead-=dt;m.g.rotation.z=Math.min(1.57,(.6-m.dead)*4);if(m.dead<0)this.remove(m);continue;}
      const q=m.body.pos,dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
      if(d>45||(m.bad&&!night)){this.remove(m);continue;}
      if(!m.g.parent)continue;
      m.t-=dt;m.cool-=dt;
      if(m.bad&&hurt&&d<16)m.yaw=Math.atan2(-dx,-dz);else if(m.t<0){m.t=2+Math.random()*4;m.yaw=Math.random()*6.28;m.go=Math.random()<.6;}
      const go=m.bad&&d<16?d>1:m.go,ox=q.x,oz=q.z;
      m.body.update(dt,0,go?(m.bad?-.6:-.25):0,m.yaw,m.blocked,false);
      m.blocked=go&&Math.hypot(q.x-ox,q.z-oz)<.001;
      if(m.bad&&hurt&&d<1.3&&Math.abs(p.y-q.y)<1.5&&m.cool<0){m.cool=1;hurt(3);}
      m.g.position.copy(q);m.g.rotation.y=m.yaw;
    }
  }
  aim(eye,dir){
    return this.list.find(m=>{if(m.dead)return false;const v=new THREE.Vector3().copy(m.body.pos);v.y+=m.bad?1.2:.7;v.sub(eye);const t=v.dot(dir);return t>0&&t<4&&v.addScaledVector(dir,-t).length()<.6;});
  }
}
