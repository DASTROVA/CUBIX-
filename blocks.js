import * as THREE from './lib/three.module.js';
// tiles: [top, side, bottom]
export const BLOCKS={
1:{name:'Chim',t:[0,1,2]},2:{name:'Tuproq',t:[2,2,2]},3:{name:'Tosh',t:[3,3,3]},
4:{name:'Qum',t:[4,4,4]},5:{name:'Yog‘och',t:[6,5,6]},6:{name:'Barg',t:[7,7,7]},
7:{name:'Suv',t:[8,8,8]},8:{name:'Taxta',t:[9,9,9]},9:{name:'Qor',t:[10,10,10]},
10:{name:'Koshin',t:[11,11,11]},11:{name:'Paxta',t:[12,12,12]},
12:{name:'Tosh g‘isht',t:[17,17,17]},13:{name:'Shisha',t:[13,13,13]},14:{name:'Verstak',t:[14,14,9]},15:{name:'Pechka',t:[3,15,3]},16:{name:'Ko‘mir rudasi',t:[16,16,16]},
17:{name:'Temir rudasi',t:[18,18,18]},18:{name:'Oltin rudasi',t:[19,19,19]},19:{name:'Olmos rudasi',t:[20,20,20]}};
BLOCKS[30]={name:'Oq jun',t:[21,21,21]};BLOCKS[38]={name:'Oq sopol',t:[29,29,29]};
BLOCKS[31]={name:'Qizil jun',t:[22,22,22]};BLOCKS[39]={name:'Qizil sopol',t:[30,30,30]};
BLOCKS[32]={name:'To‘q sariq jun',t:[23,23,23]};BLOCKS[40]={name:'To‘q sariq sopol',t:[31,31,31]};
BLOCKS[33]={name:'Sariq jun',t:[24,24,24]};BLOCKS[41]={name:'Sariq sopol',t:[32,32,32]};
BLOCKS[34]={name:'Yashil jun',t:[25,25,25]};BLOCKS[42]={name:'Yashil sopol',t:[33,33,33]};
BLOCKS[35]={name:'Ko‘k jun',t:[26,26,26]};BLOCKS[43]={name:'Ko‘k sopol',t:[34,34,34]};
BLOCKS[36]={name:'Binafsha jun',t:[27,27,27]};BLOCKS[44]={name:'Binafsha sopol',t:[35,35,35]};
BLOCKS[37]={name:'Qora jun',t:[28,28,28]};BLOCKS[45]={name:'Qora sopol',t:[36,36,36]};
BLOCKS[46]={name:'G‘isht',t:[37,37,37]};BLOCKS[47]={name:'Somon',t:[38,38,38]};
export const TILES=39;
let atlas;
const hash=(x,y,s)=>{const r=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return r-Math.floor(r);};
// tileable value noise
function noise(x,y,cell,s){
  const n=32/cell,X=Math.floor(x/cell),Y=Math.floor(y/cell),f=t=>t*t*(3-2*t),u=f(x/cell-X),v=f(y/cell-Y),h=(a,b)=>hash(a%n,b%n,s);
  return (h(X,Y)*(1-u)+h(X+1,Y)*u)*(1-v)+(h(X,Y+1)*(1-u)+h(X+1,Y+1)*u)*v;
}
const tone=(hex,f)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,parseInt(hex.slice(i,i+2),16)*f|0)).toString(16).padStart(2,'0')).join('');
export function makeAtlas(){
  if(atlas)return atlas.tex;
  const c=document.createElement('canvas');c.width=TILES*32;c.height=32;
  const g=c.getContext('2d');
  const base=['#5fae3f','#8a5c3a','#8a5c3a','#84898f','#e2cf8e','#6d4728','#bb9157','#2f6b28','#3a7ed4','#bd9156','#edf3f8','#1763a6','#4f8a35','#bfe6ee','#b0814a','#777b80','#84898f','#8d9096','#84898f','#84898f','#84898f',
  '#e9ecef','#b8322c','#e8791e','#f2c522','#4f8f2f','#2f5fbf','#7b3fb0','#2a2c31','#d8d3cb','#a4483a','#c4713a','#cfa140','#6b8440','#4a6391','#7d5580','#3d3431','#a94e3b','#d3ac3c'];
  base.forEach((col,i)=>{
    const px=(x,y,color,w=1,h=1)=>{g.fillStyle=color;g.fillRect(i*32+x,y,w,h);};
    const grain=(color,amt,y0=0,y1=32)=>{for(let y=y0;y<y1;y++)for(let x=0;x<32;x++){const v=noise(x,y,8,i)*.45+noise(x,y,4,i+9)*.3+hash(x,y,i)*.25-.5;px(x,y,tone(color,1+Math.round(v*6)/6*amt));}};
    const stones=(n,color,rx,ry,seed)=>{for(let k=0;k<n;k++){const x=hash(k,1,seed)*(32-rx)|0,y=hash(k,2,seed)*(32-ry)|0;px(x,y+1,tone(color,.65),rx,ry);px(x,y,color,rx,ry);px(x,y,tone(color,1.3),rx-1,1);}};
    if(i===13){for(const [x,y,w,h] of [[0,0,32,2],[0,30,32,2],[0,0,2,32],[30,0,2,32]])px(x,y,'#d8f4fb',w,h);for(let k=0;k<9;k++){px(5+k,14-k,'#fff',2,1);px(18+k,27-k,'#fff');}return;}
    grain(col,i===8||(i>28&&i<37)?.14:i>20&&i<29?.18:.34);
    if(i===0)for(let k=0;k<60;k++){const x=hash(k,3,1)*31|0,y=hash(k,4,1)*29|0;px(x,y,k%3?'#7cc653':'#468a30',1,3);}
    if(i===1){grain('#5fae3f',.3,0,7);for(let x=0;x<32;x+=2){const h=hash(x,5,2)*6|0;px(x,7,'#55a038',2,h);px(x,7+h,'#3d7829',2,2);}}
    if(i===1||i===2)stones(7,'#a98260',3,2,i+4);
    if(i===3){stones(6,'#979ca2',7,4,31);for(const [x,y] of [[3,9],[17,20],[21,5]])for(let k=0;k<7;k++)px(x+k,y+(k>>1),'#5b6066');}
    if(i===4)for(let y=5;y<32;y+=8)for(let x=0;x<32;x++)px(x,y+Math.round(Math.sin(x*.4)*1.5),'#cdb773');
    if(i===5)for(let x=1;x<32;x+=5)for(let y=0;y<32;y++){const dx=noise(x,y,8,3)>.5?1:0;px(x+dx,y,'#3f2916',2,1);px(x+dx+2,y,'#8a5e37');}
    if(i===6){for(let r=2;r<14;r+=4){g.strokeStyle='#7d5a32';g.lineWidth=2;g.strokeRect(i*32+r+2,r+2,28-2*r,28-2*r);}g.strokeStyle='#5c3b20';g.lineWidth=4;g.strokeRect(i*32+2,2,28,28);}
    if(i===7)for(let k=0;k<70;k++){const x=hash(k,6,7)*28|0,y=hash(k,8,7)*29|0,l=['#3f8a33','#55a843','#79c455'][k%3];px(x+1,y,l,3,1);px(x,y+1,l,4,1);px(x+1,y+2,'#1d4a19',3,1);}
    if(i===8)for(let k=0;k<7;k++){const x=hash(k,1,8)*22|0,y=k*4+2;px(x,y,'#8cc4f5',7,1);px(x+2,y+1,'#2c66b4',8,1);}
    if(i===9||i===14)for(let y=0;y<32;y+=8){px(0,y+7,'#6d4a28',32,1);px(0,y,'#d5ab6e',32,1);px((y*3+5)%30,y,'#6d4a28',1,7);px((y*3+8)%30,y+3,'#55391f',2,2);for(let k=0;k<3;k++)px((k*11+y)%26,y+3+k%2*2,'#a47c47',6,1);}
    if(i===10)for(let k=0;k<12;k++)px(hash(k,2,10)*31|0,hash(k,3,10)*31|0,'#c3d9ea',2,1);
    if(i===11){px(0,0,'#eee6d0',32,2);px(0,0,'#eee6d0',2,32);g.save();g.translate(i*32+17,17);for(const [r,cl] of [[11,'#35c0cc'],[7,'#f4ead0'],[4,'#d07c2c']]){g.fillStyle=cl;for(const a of [0,Math.PI/4]){g.save();g.rotate(a);g.fillRect(-r*.75,-r*.75,r*1.5,r*1.5);g.restore();}}g.restore();}
    if(i===12)for(const [x,y] of [[4,4],[19,3],[11,14],[22,19],[4,22]]){px(x+3,y+6,'#6b4526',2,5);px(x,y+2,'#dfe6ea',9,5);px(x+2,y,'#fff',5,8);px(x+1,y+1,'#fff',4,4);}
    if(i===14){px(2,2,'#5d3c20',28,2);px(2,28,'#5d3c20',28,2);px(2,2,'#5d3c20',2,28);px(28,2,'#5d3c20',2,28);px(11,4,'#5d3c20',1,24);px(20,4,'#5d3c20',1,24);px(4,11,'#5d3c20',24,1);px(4,20,'#5d3c20',24,1);}
    if(i===15){px(2,2,'#575b61',28,6);px(6,14,'#1c1c1e',20,14);px(8,12,'#1c1c1e',16,2);for(let x=8;x<24;x+=2){const h=3+(hash(x,1,15)*6|0);px(x,28-h,'#e8641c',2,h);px(x,28-(h>>1),'#ffc23a',2,h>>1);}}
    if(i===16||(i>17&&i<21)){const gem={16:'#232427',18:'#d9a17a',19:'#f7cf2e',20:'#4fe3df'}[i];for(const [x,y] of [[4,5],[19,4],[11,14],[22,19],[5,22]]){px(x,y+1,'#3f4349',7,5);px(x+1,y,gem,4,5);px(x+4,y+2,tone(gem,.75),3,3);px(x+1,y+1,tone(gem,1.7),2,1);}}
    if(i===17||i===37){const m=i===17?'#53575d':'#dccdb8';for(let y=0;y<32;y+=8){px(0,y+7,m,32,1);px(y%16?8:22,y,m,1,8);px(0,y,tone(col,1.3),32,1);}}
    if(i>20&&i<29)for(let y=0;y<32;y+=4)for(let x=(y%8)/2;x<32;x+=4){px(x,y,tone(col,1.16),2,2);px(x+1,y+2,tone(col,.82),2,1);}
    if(i>28&&i<37){px(0,0,tone(col,1.25),32,2);px(0,30,tone(col,.7),32,2);px(30,0,tone(col,.75),2,32);px(4,4,tone(col,1.35),8,2);px(4,6,tone(col,1.35),2,4);}
    if(i===38){for(let x=0;x<32;x+=3){px(x,0,'#a9821f',1,32);px(x+1,0,'#efd06a',1,32);}px(0,7,'#8a3b22',32,4);px(0,22,'#8a3b22',32,4);}
  });
  const tex=new THREE.CanvasTexture(c);
  tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.colorSpace=THREE.SRGBColorSpace;
  atlas={tex,c};return tex;
}
export function color(id){
  makeAtlas();const d=atlas.c.getContext('2d').getImageData(BLOCKS[id].t[1]*32+9,19,1,1).data;return `rgb(${d[0]},${d[1]},${d[2]})`;
}
export function icon(id){
  makeAtlas();const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),t=BLOCKS[id].t;
  g.imageSmoothingEnabled=false;
  const face=(tile,a,b,cc,d,e,f,dark)=>{g.setTransform(a,b,cc,d,e,f);g.drawImage(atlas.c,tile*32,0,32,32,0,0,32,32);g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(0,0,0,${dark})`;g.fillRect(0,0,32,32);g.globalCompositeOperation='source-over';};
  face(t[1],.875,.44,0,.94,4,16,.18);face(t[1],.875,-.44,0,.94,32,30,.38);face(t[0],.875,.44,-.875,.44,32,2,0);
  return c.toDataURL();
}
