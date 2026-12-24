import * as THREE from './lib/three.module.js';
import {CFG} from './config.js';
import {BLOCKS,TILES,makeAtlas} from './blocks.js';
const S=CFG.size,H=CFG.height;
// [normal, 4 corners, shade]; corner order: bottom-left, bottom-right, top-left, top-right
const FACES=[
 [[1,0,0],[[1,0,1],[1,0,0],[1,1,1],[1,1,0]],.8],
 [[-1,0,0],[[0,0,0],[0,0,1],[0,1,0],[0,1,1]],.8],
 [[0,1,0],[[0,1,1],[1,1,1],[0,1,0],[1,1,0]],1],
 [[0,-1,0],[[0,0,0],[1,0,0],[0,0,1],[1,0,1]],.5],
 [[0,0,1],[[0,0,1],[1,0,1],[0,1,1],[1,1,1]],.65],
 [[0,0,-1],[[1,0,0],[0,0,0],[1,1,0],[0,1,0]],.65]];
export class World{
  constructor(scene,seed,edits){
    this.scene=scene;this.seed=seed;this.edits=edits;this.data=new Map();this.meshes=new Map();this.dirty=new Set();
    const map=makeAtlas();
    this.solid=new THREE.MeshBasicMaterial({map,vertexColors:true,alphaTest:.5});
    this.water=new THREE.MeshBasicMaterial({map,vertexColors:true,transparent:true,opacity:.7,depthWrite:false});
  }
  rand(x,z){const n=Math.sin(x*127.1+z*311.7+this.seed)*43758.5453;return n-Math.floor(n);}
  ore(x,y,z){const r=this.rand(x*13+y*101,z*7+y*57);return r>.955&&y<28?17:r>.95&&y<16?18:r>.944&&y<12?19:3;}
  noise(x,z){
    const X=Math.floor(x),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(z-Z);
    const a=this.rand(X,Z),b=this.rand(X+1,Z),c=this.rand(X,Z+1),d=this.rand(X+1,Z+1);
    return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
  }
  heightAt(x,z){
    const m=Math.max(0,this.noise(x/90,z/90)-.5);
    return Math.floor(12+this.noise(x/48,z/48)*16+this.noise(x/12,z/12)*4+m*44);
  }
  biome(x,z){const t=this.noise(x/130+40,z/130+40);return t>.62?'desert':t<.33?'snow':'forest';}
  chunk(cx,cz){
    const k=cx+','+cz;let d=this.data.get(k);if(d)return d;
    d=new Uint8Array(S*S*H);
    const set=(x,y,z,id)=>{if(x>=0&&x<S&&z>=0&&z<S&&y>=0&&y<H)d[(y*S+z)*S+x]=id;};
    for(let x=0;x<S;x++)for(let z=0;z<S;z++){
      const wx=cx*S+x,wz=cz*S+z,h=this.heightAt(wx,wz),b=this.biome(wx,wz);
      const top=b==='desert'||h<=CFG.sea+1?4:b==='snow'?9:1;
      for(let y=0;y<=h;y++)set(x,y,z,y===h?top:y>h-4?(top===4?4:2):this.rand(wx*13+y*101,wz*7+y*57)>.97?16:this.ore(wx,y,wz));
      for(let y=h+1;y<=CFG.sea;y++)set(x,y,z,7);
      if(top===1&&this.rand(wx*7+3,wz*11+5)>.99)set(x,h+1,z,11);
    }
    // trees cross chunk borders, so scan a 2-block margin
    for(let x=-2;x<S+2;x++)for(let z=-2;z<S+2;z++){
      const wx=cx*S+x,wz=cz*S+z,h=this.heightAt(wx,wz);
      if(h<=CFG.sea+1||this.biome(wx,wz)==='desert'||this.rand(wx*3+7,wz*5+1)<.985)continue;
      for(let dy=3;dy<=6;dy++){const r=dy>4?1:2;for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++)set(x+a,h+dy,z+c,6);}
      for(let dy=1;dy<=4;dy++)set(x,h+dy,z,5);
    }
    const e=this.edits[k];if(e)for(const i in e)d[i]=e[i];
    this.data.set(k,d);return d;
  }
  get(x,y,z){
    if(y<0)return 3;if(y>=H)return 0;
    const cx=Math.floor(x/S),cz=Math.floor(z/S);
    return this.chunk(cx,cz)[(y*S+(z-cz*S))*S+(x-cx*S)];
  }
  set(x,y,z,id){
    if(y<1||y>=H)return false;
    const cx=Math.floor(x/S),cz=Math.floor(z/S),lx=x-cx*S,lz=z-cz*S,i=(y*S+lz)*S+lx,k=cx+','+cz;
    this.chunk(cx,cz)[i]=id;(this.edits[k]||={})[i]=id;this.dirty.add(k);
    if(lx===0)this.dirty.add((cx-1)+','+cz);if(lx===S-1)this.dirty.add((cx+1)+','+cz);
    if(lz===0)this.dirty.add(cx+','+(cz-1));if(lz===S-1)this.dirty.add(cx+','+(cz+1));
    return true;
  }
  remove(k){const m=this.meshes.get(k);if(!m)return;m.forEach(o=>{this.scene.remove(o);o.geometry.dispose();});this.meshes.delete(k);}
  build(cx,cz){
    const k=cx+','+cz,d=this.chunk(cx,cz),parts=[0,1].map(()=>({p:[],u:[],c:[],i:[]}));
    for(let y=0;y<H;y++)for(let z=0;z<S;z++)for(let x=0;x<S;x++){
      const id=d[(y*S+z)*S+x];if(!id)continue;
      const g=parts[id===7?1:0],wx=cx*S+x,wz=cz*S+z;
      for(const [n,corners,shade] of FACES){
        const nb=this.get(wx+n[0],y+n[1],wz+n[2]);
        if(nb&&(nb!==13||id===13)&&(nb!==7||id===7))continue;
        const tile=BLOCKS[id].t[n[1]>0?0:n[1]<0?2:1],start=g.p.length/3;
        corners.forEach((v,j)=>{
          g.p.push(wx+v[0],y+v[1],wz+v[2]);
          g.u.push((tile+(j%2?.99:.01))/TILES,j>1?.99:.01);
          let l=shade;
          if(this.ao){
            const [a,b]=[0,1,2].filter(i=>!n[i]),o=[wx+n[0],y+n[1],wz+n[2]];
            const hit=(u,w)=>{const c=[...o];c[a]+=u*(v[a]*2-1);c[b]+=w*(v[b]*2-1);const k=this.get(...c);return k&&k!==7&&k!==13?1:0;};
            l*=1-.17*(hit(1,0)+hit(0,1)+hit(1,1));
          }
          g.c.push(l,l,l);
        });
        g.i.push(start,start+1,start+2,start+2,start+1,start+3);
      }
    }
    this.remove(k);
    this.meshes.set(k,parts.map((q,n)=>{
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(q.p,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(q.u,2));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(q.c,3));
      geo.setIndex(q.i);geo.computeBoundingSphere();
      const mesh=new THREE.Mesh(geo,n?this.water:this.solid);this.scene.add(mesh);return mesh;
    }));
    this.dirty.delete(k);
  }
  update(px,pz){
    const cx=Math.floor(px/S),cz=Math.floor(pz/S),R=CFG.radius;
    for(const k of this.dirty)if(this.meshes.has(k))this.build(...k.split(',').map(Number));
    for(const k of this.meshes.keys()){const [a,b]=k.split(',').map(Number);if(Math.max(Math.abs(a-cx),Math.abs(b-cz))>R+1)this.remove(k);}
    for(let r=0;r<=R;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
      if(!this.meshes.has((cx+a)+','+(cz+b))){this.build(cx+a,cz+b);return;}
    }
  }
}
