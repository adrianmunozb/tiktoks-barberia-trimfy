import * as T from '/deps/three/build/three.module.js';
const timeline = await (await fetch('./timeline.json')).json();
const W=1440,H=2560;
const scale=Number(new URLSearchParams(location.search).get('scale') || 1);
const canvas=document.createElement('canvas');
canvas.width=Math.round(W*scale); canvas.height=Math.round(H*scale);
document.body.append(canvas);
const g=canvas.getContext('2d',{alpha:false});
const web=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
web.setSize(canvas.width,canvas.height,false);
web.setClearColor(0x9ed5ff);
web.outputColorSpace=T.SRGBColorSpace;
web.toneMapping=T.NoToneMapping;
const camera=new T.PerspectiveCamera(37,9/16,.08,100);
const ink='#2e1938', navy='#263453', cream='#fff0cc';
const boxGeo=new T.BoxGeometry(1,1,1);
const edgeGeo=new T.EdgesGeometry(boxGeo);
const edgeMat=new T.LineBasicMaterial({color:0x372740,transparent:true,opacity:.56});
const materials=new Map();
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const mat=(color)=>{if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));return materials.get(color)};
function shape(p,geo,c,x,y,z){
  const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);p.add(m);return m;
}
function box(p,c,x,y,z,w,h,d,line=false){
  const m=shape(p,boxGeo,c,x,y,z);m.scale.set(w,h,d);
  if(line)m.add(new T.LineSegments(edgeGeo,edgeMat));
  return m;
}
function cylinder(p,c,x,y,z,r,h,rTop=r){
  return shape(p,new T.CylinderGeometry(rTop,r,h,20),c,x,y,z);
}
function ball(p,c,x,y,z,sx,sy,sz){
  const m=shape(p,new T.SphereGeometry(1,18,12),c,x,y,z);m.scale.set(sx,sy,sz);return m;
}
function group(p,x=0,y=0,z=0){const a=new T.Group();a.position.set(x,y,z);p.add(a);return a}
function mapCanvas(w,h,draw){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  draw(cv.getContext('2d'),w,h);
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx;
}
function plane(p,tx,x,y,z,w,h){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.04}));
  m.position.set(x,y,z);p.add(m);return m;
}
function sign(p,copy,x,y,z,w,h,bg,fg){
  const tx=mapCanvas(1024,256,(c)=>{
    c.fillStyle=bg;c.fillRect(0,0,1024,256);
    c.lineWidth=6;c.strokeStyle=fg;c.strokeRect(25,25,974,206);
    c.fillStyle=fg;c.font='900 104px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(copy,512,130,915);
    for(const xx of [67,957]) {c.beginPath();c.arc(xx,128,8,0,7);c.fill();}
  });return plane(p,tx,x,y,z,w,h);
}
const wallTexture=mapCanvas(512,512,(c,w,h)=>{
  c.fillStyle='#ffffff';c.fillRect(0,0,w,h);
  let seed=21;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
  for(let i=0;i<3700;i++){
    const k=rand();c.fillStyle=k>.54?'rgba(154,98,113,.09)':'rgba(235,163,120,.15)';
    c.fillRect(rand()*w,rand()*h,3+12*rand(),1+4*rand());
  }
});
const sidewalkTexture=mapCanvas(1024,1024,(c,w,h)=>{
  c.fillStyle='#d7ab93';c.fillRect(0,0,w,h);
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    c.fillStyle=['#e5bca2','#ecc9aa','#dfb39f','#e0b999'][(j*3+i*5)%4];
    c.fillRect(i*128+2,j*128+2,124,124);
    c.fillStyle='#f7d3b6';c.fillRect(i*128+2,j*128+3,124,2);
  }
});
function base(sky=0x9bd6fb,golden=false){
  const s=new T.Scene();s.background=new T.Color(sky);s.fog=new T.Fog(sky,19,54);
  s.add(new T.HemisphereLight(0xfff0da,0xc9b0ec,2.12));
  const sun=new T.DirectionalLight(golden?0xffc174:0xffedd2,2.3);
  sun.position.set(-4,8,7);s.add(sun);
  return s;
}
function pavement(s){
  box(s,'#513c5d',0,-.18,3,64,.19,40);
  const asphalt=box(s,'#bc8d99',0,-.105,9,68,.15,9);
  for(let i=-6;i<=6;i++)box(s,'#f3d6a6',i*3,-.024,9,.98,.01,.06);
  const pavingMat=new T.MeshLambertMaterial({map:sidewalkTexture});
  const tiled=new T.Mesh(new T.PlaneGeometry(18,7),pavingMat);tiled.rotation.x=-Math.PI/2;tiled.position.set(0,.004,2.2);s.add(tiled);
  box(s,'#bd8590',0,-.011,5.72,18,.16,.28,true);
  for(let i=0;i<8;i++)box(s,'#f9dfb4',-9+i*.57,-.02,8,.31,.02,5);
  return asphalt;
}
function streetDetails(s){
  for(let i=0;i<8;i++){
    const x=(i-3.5)*2.9;
    const color=['#d39ae1','#f2a488','#f6b959','#79baa8'][i%4];
    box(s,color,x,2.55,-5.5,2.79,5.1,2.4,true);
    box(s,'#634064',x,5.2,-5.45,2.98,.25,2.58,true);
    box(s,'#835467',x,4.0,-4.25,1.1,1.45,.13);
    box(s,'#e6c9af',x,4.0,-4.15,.91,1.22,.13);
    box(s,'#72648b',x,4.0,-4.07,.70,1.06,.06);
    box(s,'#f3d6b1',x,4.0,-4.02,.05,1.06,.05);
    box(s,'#f3d6b1',x,4.0,-4.02,.70,.05,.05);
  }
  for(let i=0;i<5;i++){
    const x=-7+i*3.8,y=7.2+(i%2)*.5,z=-13+(i%3)*.8;
    ball(s,'#f8f3f5',x,y,z,1.32,.33,.45);ball(s,'#fdf7f3',x-.25,y+.24,z,.71,.42,.42);ball(s,'#fff6dd',x+.48,y+.13,z,.43,.35,.41);
  }
}
function plant(s,x,z){
  cylinder(s,'#bd5e48',x,.22,z,.26,.44,.36);
  cylinder(s,'#e99b59',x,.45,z,.37,.085);
  for(let i=0;i<7;i++){
    const a=i*2.4;const leaf=ball(s,i%3===0?'#88ad47':'#347c69',x+Math.cos(a)*.24,.67+i*.085,z+Math.sin(a)*.24,.13,.35,.08);leaf.rotation.z=Math.sin(a)*.70;
  }
}
function shadow(s,x,z,w,d){
  const texture=shadow.texture??=mapCanvas(128,128,(c)=>{
    const a=c.createRadialGradient(64,64,2,64,64,60);
    a.addColorStop(0,'rgba(59,34,69,.38)');a.addColorStop(.65,'rgba(59,34,69,.21)');a.addColorStop(1,'rgba(59,34,69,0)');
    c.fillStyle=a;c.fillRect(0,0,128,128);
  });
  const o=plane(s,texture,x,.018,z,w,d);o.rotation.x=-Math.PI/2;return o;
}
function shutter(p,x,z,h){
  const shutter=group(p,x,0,z);
  box(shutter,'#847497',0,h/2,0,1.50,h,.14,true);
  for(let i=0;i<18;i++)box(shutter,i%2?'#b6aac0':'#a493af',0,.05+i*(h-.1)/18,.084,1.48,.018,.028);
  box(shutter,'#4a385b',0,.055,.09,1.53,.105,.12,true);
  return shutter;
}
function station(s,c,x,z){
  const ch=group(s,x,0,z);
  cylinder(ch,'#64485d',0,.10,0,.58,.19,.46);
  cylinder(ch,'#d9a787',0,.44,0,.12,.62);
  box(ch,c,0,.79,0,.94,.23,.73,true);
  box(ch,c,0,1.13,-.30,.90,.71,.24,true);
  for(const side of [-1,1])box(ch,'#c78c6f',side*.55,1.01,-.04,.19,.11,.67,true);
  box(ch,'#5b3e52',0,.44,.47,.52,.09,.28,true);
  return ch;
}
function facade(s,x,colors,lettering){
  const p=group(s,x,0,0);
  const [wall,trim,accent]=colors;
  box(p,'#6f4c63',0,.065,-1.0,5.8,.12,2.4,true);
  box(p,'#f1c5ac',0,1.55,-2.1,5.7,3.1,.21,true);
  box(p,wall,-2.79,2.03,-.28,.49,4.06,3.9,true);
  box(p,wall,2.79,2.03,-.28,.49,4.06,3.9,true);
  box(p,wall,0,3.65,.02,5.75,1.30,.46,true);
  const top=box(p,wall,0,4.88,-.91,5.8,1.49,2.7,true);
  const stucco=plane(p,wallTexture,0,4.86,.45,5.75,1.41);
  stucco.material.opacity=.16;
  stucco.material.transparent=true;
  box(p,trim,0,4.20,.34,5.95,.16,.38,true);
  box(p,accent,0,5.57,.18,5.96,.19,.64,true);
  const band=sign(p,lettering,0,3.63,.36,4.69,.74,trim,cream);
  box(p,trim,-1.99,1.44,.19,.17,2.88,.23,true);
  box(p,trim,.78,1.44,.19,.15,2.88,.23,true);
  box(p,trim,2.50,1.44,.19,.15,2.88,.23,true);
  box(p,trim,-.58,.20,.19,2.92,.41,.23,true);
  box(p,trim,.26,1.47,.19,.08,2.82,.18);
  box(p,accent,-.63,.43,.25,2.8,.10,.26,true);
  const glass=new T.Mesh(new T.PlaneGeometry(2.74,2.38),new T.MeshBasicMaterial({color:0xaedcea,transparent:true,opacity:.12,depthWrite:false}));
  glass.position.set(-.56,1.63,.27);p.add(glass);
  const stripe=box(p,'#e1f8ed',-.44,1.69,.283,.035,1.79,.009);
  stripe.rotation.z=-.55;stripe.material=new T.MeshBasicMaterial({color:0xe3fffa,transparent:true,opacity:.45,depthWrite:false});
  const stripe2=stripe.clone();stripe2.position.x=-.69;stripe2.scale.x=.016;p.add(stripe2);
  const door=group(p,.86,0,.13);
  box(door,trim,.78,1.41,0,1.53,2.82,.16,true);
  box(door,'#96bfb9',.78,1.80,.092,1.20,1.62,.031,true);
  box(door,accent,.78,.57,.10,1.22,.86,.05,true);
  box(door,'#443049',1.34,1.20,.17,.13,.20,.11,true);
  const roller=shutter(p,1.64,.32,2.80);
  box(p,trim,1.64,2.87,.38,1.65,.23,.39,true);
  box(p,'#c07c71',1.65,.07,.59,1.89,.14,.58,true);
  const pole=group(p,-2.43,2.03,.50);
  cylinder(pole,'#35b9b1',0,0,0,.115,.66);
  for(let i=0;i<4;i++){const r=shape(pole,new T.TorusGeometry(.117,.033,8,24),'#fff0d5',0,-.23+i*.15,0);r.rotation.x=1.11;}
  ball(pole,accent,0,.41,0,.15,.12,.15);ball(pole,accent,0,-.39,0,.14,.10,.14);
  station(p,'#b85e59',-.85,-1.46);
  for(let j=0;j<3;j++)box(p,'#89596e',-1.18,1.59+j*.26,-1.94,1.38,.06,.25,true);
  plant(p,2.74,.79);
  return {p,door,roller,band,top};
}
function key(p,ring='#eeb944'){
  const k=group(p);
  const tor=shape(k,new T.TorusGeometry(.29,.058,12,36),ring,0,.31,0);tor.scale.set(1,1,1.05);
  const head=shape(k,new T.TorusGeometry(.145,.076,12,30),'#f0bd59',0,.015,.015);
  box(k,'#f0bd59',0,-.26,.015,.17,.49,.085,true);
  box(k,'#f0bd59',.123,-.42,.015,.19,.088,.085,true);
  box(k,'#f0bd59',.09,-.28,.015,.13,.065,.085,true);
  const f=box(k,'#2f8f89',.29,.16,.025,.22,.34,.09,true);f.rotation.z=.33;
  box(k,'#9fe1c3',.29,.16,.077,.12,.16,.006);
  return k;
}
function keyDrawer(s,x,y,z){
  const p=group(s,x,y,z);
  box(p,'#a96056',0,-.40,-.30,1.86,.89,.88,true);
  box(p,'#f1a36a',0,.08,-.28,1.98,.11,.92,true);
  box(p,'#774967',0,-.114,.03,1.68,.18,.42,true);
  const drawer=group(p,0,-.107,.37);
  box(drawer,'#c47c67',0,-.07,.10,1.48,.05,.64,true);
  box(drawer,'#e6ac88',0,-.056,.43,1.62,.19,.08,true);
  box(drawer,'#573754',0,-.058,.49,.29,.04,.055,true);
  for(const i of [-1,1])box(drawer,'#df9f79',i*.74,.02,.10,.07,.12,.65,true);
  const k=key(drawer);k.position.set(.12,.015,.12);k.rotation.set(-1.29,.12,-.50);k.scale.setScalar(.43);
  return {drawer,k,p};
}
const cast=[
  {name:'Bruno',skin:'#d78e63',shade:'#ba633f',hair:'#34243c',shirt:'#e4a04a',apron:'#315a66',trouser:'#3c3152'},
  {name:'Leo',skin:'#b97454',shade:'#92553f',hair:'#251b35',shirt:'#92c89a',apron:'#27677b',trouser:'#37446a'},
  {name:'Iñaki',skin:'#eead7e',shade:'#d38b64',hair:'#713748',shirt:'#ba6592',apron:'#ac5c86',trouser:'#4f3f66'},
  {name:'Saúl',skin:'#a0604d',shade:'#83443a',hair:'#281f37',shirt:'#778dca',apron:'#5b76b1',trouser:'#473c61'},
  {name:'Héctor',skin:'#e8b090',shade:'#cb8d69',hair:'#432848',shirt:'#d98566',apron:'#bd6c62',trouser:'#493652'}
];
function path(c,commands,fill,stroke=ink,lw=13){
  c.beginPath();
  for(const a of commands){
    const [k,...v]=a;
    if(k==='M')c.moveTo(...v);if(k==='L')c.lineTo(...v);
    if(k==='C')c.bezierCurveTo(...v);if(k==='Q')c.quadraticCurveTo(...v);
    if(k==='Z')c.closePath();
  }
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';c.stroke();}
}
function ellipse(c,x,y,rx,ry,color,stroke=ink,lw=10){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
}
function stick(c,points,width,color){
  const cmd=points.map((r,i)=>[i?'L':'M',...r]);path(c,cmd,null,ink,width+13);path(c,cmd,null,color,width);
}
function drawCharacter(c,costume,pose,t,flip){
  c.clearRect(0,0,600,900);
  c.save();c.translate(300,864);c.scale(flip,1);c.translate(-300,-864);
  const walk=pose==='walk'||pose==='run', wav=walk?Math.sin(t*(pose==='run'?14:9)):0;
  const reach=pose==='reach', phone=pose==='phone', hands=pose==='pockets', ask=pose==='ask', hello=pose==='hello';
  const bodyY=walk?-12*Math.abs(wav):Math.sin(t*3)*2;
  const flick=pose==='pass';
  const feet=[[228-wav*51,850-Math.max(0,wav)*38],[362+wav*56,850-Math.max(0,-wav)*38]];
  for(const [i,x] of [254,341].entries()){
    stick(c,[[x,636],[x+(i?15:-13)+wav*29,743],[...feet[i]]],36,costume.trouser);
    const [fx,fy]=feet[i];ellipse(c,fx+16,fy+7,43,17,'#553755',ink,10);path(c,[['M',fx+17,fy+2],['L',fx+37,fy+2]],null,'#fcddaa',5);
  }
  c.save();c.translate(0,bodyY);
  path(c,[['M',210,440],['Q',283,403,377,450],['Q',397,475,391,526],['L',366,651],['Q',288,674,217,648],['L',190,512],['Q',183,474,210,440],['Z']],costume.shirt);
  if(costume.name==='HÃ©ctor'||costume.name==='SaÃºl'){
    path(c,[['M',215,557],['Q',288,577,379,553]],null,costume.shade,24);
    path(c,[['M',215,561],['Q',288,580,379,557]],null,'#f1cdac',7);
  } else {
  path(c,[['M',213,488],['L',242,477],['L',251,542],['L',334,542],['L',354,477],['L',382,496],['L',363,646],['Q',289,662,221,646],['Z']],costume.apron,ink,9);
  path(c,[['M',252,574],['L',329,574],['L',324,612],['Q',289,627,257,612],['Z']],costume.shade,ink,7);
  path(c,[['M',271,566],['L',272,585]],null,'#fadb9a',7);
  }
  const l=hands?[[208,490],[173,565],[225,628]]:ask?[[208,490],[140,539],[95,508]]:[[208,490],[166-wav*31,558],[209-wav*53,622]];
  const r=reach||flick?[[375,491],[439,509],[504,466]]:phone?[[375,491],[429,452],[410,375]]:hands?[[375,491],[413,561],[367,625]]:hello?[[375,490],[439,455],[464,383]]:[[375,491],[425+wav*23,558],[393+wav*52,616]];
  for(const a of [l,r]){
    stick(c,a.slice(0,2),28,costume.shirt);
    stick(c,a.slice(1),22,costume.skin);
    ellipse(c,...a[2],18,17,costume.skin,ink,8);
  }
  if(phone){c.save();c.translate(409,369);c.rotate(.24);c.fillStyle=ink;c.beginPath();c.roundRect(-17,-37,36,63,8);c.fill();c.fillStyle='#b2eee0';c.fillRect(-11,-28,23,38);c.restore();}
  c.translate(292,297);c.rotate((hands?-.07:reach?.06:ask?-.04:0)+Math.sin(t*2.1)*.018);c.translate(-292,-297);
  ellipse(c,166,335,36,42,costume.shade);
  path(c,[['M',151,284],['C',145,218,181,154,265,146],['C',367,133,421,200,438,281],['C',445,308,428,326,444,351],['Q',453,369,426,377],['C',416,430,367,459,276,458],['C',193,458,151,411,151,284],['Z']],costume.skin,ink,15);
  path(c,[['M',166,360],['C',183,427,272,446,350,423],['Q',318,446,275,448],['C',207,447,171,410,166,360],['Z']],costume.shade,null);
  const hair=costume.name==='Bruno'
    ?[['M',151,315],['C',123,247,148,201,182,174],['Q',145,164,179,144],['Q',224,119,267,139],['Q',303,86,330,130],['Q',376,96,399,145],['C',444,158,458,216,431,252],['Q',393,218,374,218],['Q',346,269,317,223],['Q',275,262,250,221],['Q',229,255,188,251],['L',181,325],['Z']]
    :[['M',155,324],['C',102,264,140,188,191,150],['C',254,103,345,114,392,142],['C',434,166,454,207,431,250],['Q',407,207,368,216],['Q',302,249,221,225],['Q',211,251,184,257],['L',178,323],['Z']];
  path(c,hair,costume.hair,ink,14);
  path(c,[['M',178,206],['Q',240,151,324,156],['Q',364,154,392,174]],null,'#a05f7a',9);
  path(c,[['M',203,194],['Q',252,163,286,170]],null,'#c07a80',5);
  ellipse(c,170,333,29,38,costume.skin,ink,10);
  path(c,[['M',159,333],['Q',176,313,183,338]],null,costume.shade,7);
  const wink=(t+.61)%2.18<.10;
  for(const [i,x] of [278,371].entries()){
    path(c,[['M',x-17,267-(ask?8*i:0)],['Q',x+1,256-(ask?8*i:0),x+19,263]],null,ink,9);
    ellipse(c,x,299,10,wink?2:17,ink,null);
  }
  path(c,[['M',346,318],['Q',353,337,373,341],['Q',370,352,350,350]],null,ink,7);
  const mouth=pose==='pockets'||pose==='ask'? [['M',311,382],['Q',337,369,363,377]] : [['M',313,378],['Q',342,406,371,375]];
  path(c,mouth,null,ink,8);
  c.restore();c.restore();
}
function actor(s,index,x,z,height=2.16){
  const cv=document.createElement('canvas');cv.width=600;cv.height=900;
  const c=cv.getContext('2d');const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
  const root=group(s,x,0,z);
  const p=plane(root,tx,0,height*.52,0,height*2/3,height*1.08);
  const sh=shadow(s,x,z,height*.63,height*.34);
  return {root,p,sh,draw(pose,t,flip=1,offset=0){
    const old=this.state;
    const tick=Math.floor(t*15);
    this.root.position.x=x+offset;this.sh.position.x=x+offset;
    if(old===tick+pose+flip)return;
    this.state=tick+pose+flip;drawCharacter(c,cast[index],pose,t,flip);tx.needsUpdate=true;
  }};
}
function march(p,id,x,z){return actor(p,id,x,z,2.16);}
function street(gold){
  const scene=base(gold?0xf9cbad:0x9ccff8,gold);
  pavement(scene);streetDetails(scene);
  const warm=facade(scene,-3.3,['#d98068','#602f63','#f6b46f'],'BARBERÍA BRUNO');
  const cool=facade(scene,3.3,['#75b29d','#245e75','#edc268'],'BARBERÍA LEO');
  warm.roller.visible=false;cool.roller.visible=false;
  const drawer=keyDrawer(warm.p,-.66,1.05,-.45);drawer.p.rotation.y=-.08;
  plant(scene,-6,1.36);plant(scene,.04,.35);
  return {scene,warm,cool,drawer};
}
function room(gold=false){
  const scene=base(gold?0xf2c0a5:0xa1cde7,gold);
  box(scene,'#ceb09b',0,-.14,0,18,.27,13,true);
  for(let i=-8;i<9;i++)for(let j=-3;j<3;j++){
    const c=(i+j)%2===0?'#f5d5b4':'#e1b9a1';box(scene,c,i*.66,-.005,j*.66,.648,.019,.645);
  }
  box(scene,'#d68b76',0,2.5,-1.9,14,5,.23,true);
  box(scene,'#a15067',0,.22,-1.73,14,.30,.12,true);
  for(let i=-2;i<=2;i++){
    const x=i*2.57;
    box(scene,'#784263',x,2.15,-1.72,1.59,2.48,.15,true);
    box(scene,'#efad80',x,2.15,-1.61,1.43,2.32,.15,true);
    box(scene,'#b6d7d3',x,2.15,-1.52,1.27,2.12,.06,true);
    const sheen=box(scene,'#e2eee2',x+.13,2.14,-1.48,.05,1.52,.01);sheen.rotation.z=-.43;
    box(scene,'#8a4a58',x,1.12,-1.24,1.88,.14,.60,true);
    for(let j=0;j<3;j++){cylinder(scene,['#d78a49','#3c8a87','#de7f86'][j],x+.44+j*.14,1.30,-1.20,.06,.25);cylinder(scene,'#633c57',x+.44+j*.14,1.45,-1.2,.05,.06);}
    const stand=station(scene,i%2?'#5ba095':'#ad575f',x,-.85);
    stand.rotation.y=.28;
    cylinder(scene,'#fff0a9',x,3.72,-.77,.30,.22,.17);
    cylinder(scene,'#523655',x,4.17,-.77,.017,.82);
  }
  plant(scene,1.22,-.73);return scene;
}
function insert(){
  const scene=base(0xb5d2d9,true);
  box(scene,'#476482',0,-.12,-1,20,.2,14);
  box(scene,'#7895a4',0,2.0,-2.3,20,7,.24);
  return scene;
}
function phone(p,x,y,z){
  const phone=group(p,x,y,z);
  box(phone,'#38263e',0,0,0,.73,1.35,.125,true);
  const tx=mapCanvas(560,1024,(c)=>{
    c.fillStyle='#e3eddd';c.fillRect(0,0,560,1024);c.fillStyle='#315467';c.fillRect(0,0,560,176);
    ellipse(c,83,108,39,37,'#eac277',null);c.font='bold 52px Arial';c.fillStyle='#fff';c.fillText('Iñaki',142,127);
    c.fillStyle='#fff9e7';c.beginPath();c.roundRect(34,233,413,160,34);c.fill();c.fillStyle='#46314b';c.font='bold 44px Arial';
    c.fillText('¿Todo bien?',66,327);c.fillStyle='#9ddabd';c.beginPath();c.roundRect(127,452,386,203,31);c.fill();
    c.fillStyle='#323b53';c.fillText('¿Tienes la',162,531);c.fillText('llave?',162,594);
    c.fillStyle='#faf8ed';c.beginPath();c.roundRect(38,906,480,70,32);c.fill();c.fillStyle='#4d9087';c.beginPath();c.arc(478,940,22,0,7);c.fill();
  });
  plane(phone,tx,0,.012,.066,.66,1.22);return phone;
}
const scenes={};
function shot(id,factory){scenes[id]=factory();}
shot('hook',()=>{
  const {scene}=street(false);const b=march(scene,0,-3.04,1.30), c=march(scene,3,-4.44,1.52), d=march(scene,4,-1.78,1.06);
  return {scene,cam:[[-3.30,2.67,10.37],[-3.10,1.96,.32],[-3.02,2.51,9.22],[-3.11,1.84,.42]],animate:(t,p)=>{b.draw(p<.53?'pockets':'ask',t);c.draw('rest',t,1,.04);d.draw('rest',t,-1);}};
});
shot('friday',()=>{
  const scene=room(true);const b=march(scene,0,-.81,.44), c=march(scene,2,.61,.31);const k=key(scene);k.scale.setScalar(.25);
  return {scene,cam:[[-.22,2.23,5.37],[0,1.22,.13],[.18,2.12,4.98],[0,1.19,.26]],animate:(t,p)=>{b.draw('pass',t);c.draw('pass',t,-1);k.position.set(-.29+ease(p)*.54,.99+.10*Math.sin(p*Math.PI),.55);k.rotation.z=.24-p*.7;}};
});
shot('drawer',()=>{
  const scene=room(true);const d=keyDrawer(scene,0,1.27,.52);
  return {scene,cam:[[-.66,2.79,3.0],[.02,1.01,.78],[.15,2.40,2.67],[.05,1.04,.82]],animate:(t,p)=>{d.drawer.position.z=.17+ease(p)*.31;d.k.rotation.z=-.47+.09*Math.sin(t*2);}};
});
shot('pockets',()=>{
  const {scene}=street(false);const b=march(scene,0,-2.43,.96),c=march(scene,3,-3.62,1.16);
  return {scene,cam:[[-3.22,1.95,4.90],[-2.98,1.24,.78],[-2.77,1.83,4.39],[-2.87,1.16,.83]],animate:(t,p)=>{b.draw(p<.68?'pockets':'ask',t);c.draw('rest',t,1);}};
});
shot('glass',()=>{
  const {scene,drawer}=street(false);const b=march(scene,0,-3.28,.91);
  drawer.drawer.position.z=.58;
  return {scene,cam:[[-3.38,2.23,3.79],[-3.73,1.00,.14],[-3.75,2.04,2.83],[-3.88,.98,.22]],animate:(t)=>b.draw('ask',t,-1)};
});
shot('locked',()=>{
  const {scene}=street(false);const b=march(scene,0,-2.19,.99);
  return {scene,cam:[[-2.49,1.83,4.02],[-2.04,1.22,.34],[-2.00,1.83,3.64],[-1.97,1.18,.38]],animate:(t,p)=>b.draw(p>.47?'pockets':'reach',t)};
});
shot('opposite',()=>{
  const {scene}=street(true);const l=march(scene,1,3.80,1.06),c=march(scene,2,4.96,.54);
  return {scene,cam:[[3.39,2.51,8.21],[4.08,1.95,.27],[3.98,2.44,7.43],[4.15,1.85,.35]],animate:(t,p)=>{l.draw('rest',t,1,.20*ease(p));c.draw('walk',t,-1,-.46*ease(p));}};
});
shot('relay',()=>{
  const scene=base(0xf4c2b4,true);
  box(scene,'#a2b781',0,-.1,-2,35,.2,20);
  box(scene,'#c66f69',0,-.013,.25,30,.025,3.6);
  for(const z of [-1.41,-.39,.62,1.64])box(scene,'#fbdfaa',0,.003,z,30,.012,.06);
  streetDetails(scene);
  const a=march(scene,2,-.78,.21),b=march(scene,1,.69,.28);
  const baton=cylinder(scene,'#ebb744',0,1.12,.40,.06,.58);
  const tape=cylinder(baton,'#f7db8d',0,.23,0,.062,.08);
  return {scene,cam:[[-.12,2.19,5.38],[0,1.19,.11],[.32,2.02,4.77],[.08,1.17,.14]],animate:(t,p)=>{a.draw('pass',t,1,-.23+.43*ease(p));b.draw('pass',t,-1,.24*ease(p));baton.position.x=-.29+.74*ease(p);baton.position.y=1.03+Math.sin(p*Math.PI)*.21;baton.rotation.z=-.40+p*.80;},graphic:'relay'};
});
shot('test',()=>{
  const scene=insert();const d=group(scene,0,0,0);
  box(d,'#307a77',.52,1.65,.04,.94,3.14,.3,true);
  box(d,'#72b1a0',.64,1.72,.21,.55,2.78,.05,true);
  box(d,'#e7b568',.12,1.35,.23,.29,.39,.065,true);
  cylinder(d,'#392a4a',.12,1.35,.276,.039,.013).rotation.x=Math.PI/2;
  box(d,'#392a4a',.12,1.305,.276,.027,.081,.021);
  box(d,'#d38746',.12,1.247,.270,.055,.017,.012);
  const k=key(scene);k.scale.setScalar(.70);
  return {scene,cam:[[-.65,1.91,3.36],[-.23,1.40,.19],[-.43,1.77,3.00],[-.04,1.41,.25]],animate:(t,p)=>{k.position.set(-.61+.44*ease(p*1.65),1.344,.52-.232*ease(p*1.55));k.rotation.set(.12+.95*ease((p-.67)*3),.04,1.55);}};
});
shot('two',()=>{
  const scene=room(true);const a=march(scene,2,-.72,.52),b=march(scene,1,.58,.51);
  const k1=key(scene),k2=key(scene,'#fdcf75');k1.scale.setScalar(.26);k2.scale.setScalar(.26);
  return {scene,cam:[[-.13,2.04,5.37],[0,1.20,.50],[.14,1.97,4.88],[.02,1.15,.54]],animate:(t,p)=>{a.draw('pass',t,1,-.21*ease(p));b.draw('pass',t,-1,.23*ease(p));k1.position.set(-.23-.21*ease(p),1.10,.69);k2.position.set(.12+.23*ease(p),1.16,.68);k1.rotation.z=-.38+Math.sin(t*4)*.15;k2.rotation.z=.49+Math.sin(t*4+1)*.13;}};
});
shot('open',()=>{
  const {scene,cool}=street(false);cool.roller.visible=true;
  const l=march(scene,1,4.83,.04),c=march(scene,4,3.77,1.02);
  return {scene,cam:[[4.34,2.30,6.80],[4.37,1.63,.29],[4.59,2.23,6.08],[4.52,1.54,.33]],animate:(t,p)=>{cool.roller.position.y=2.52*ease(Math.max(0,p-.35)*2.0);cool.roller.scale.y=1-cool.roller.position.y/2.80;cool.door.rotation.y=1.16*ease((p-.65)*4);l.draw('hello',t,-1);c.draw('hello',t,1,.23*ease(p));}};
});
shot('chat',()=>{
  const scene=insert();const ph=phone(scene,0,1.35,.27);
  const k=key(scene);k.scale.setScalar(.44);k.position.set(-.60,.78,-.26);
  return {scene,cam:[[-.43,1.79,2.49],[0,1.28,.20],[-.15,1.68,2.19],[0,1.31,.26]],animate:(t,p)=>{ph.rotation.set(-.16,.10-.21*ease(p),-.18+.13*ease(p));}};
});
shot('bruno',()=>{
  const {scene}=street(false);const b=march(scene,0,-2.29,.92),c=march(scene,3,-3.43,.88);
  return {scene,cam:[[-2.98,2.00,4.91],[-2.74,1.16,.55],[-2.44,1.88,4.48],[-2.66,1.15,.62]],animate:(t,p)=>{b.draw('phone',t);c.draw('rest',t,1,-.12*ease(p));}};
});
shot('cta',()=>{
  const {scene}=street(true);const l=march(scene,1,4.45,.60),c=march(scene,4,3.42,.97);
  return {scene,cam:[[3.72,2.19,5.59],[4.05,1.20,.29],[3.99,2.13,5.05],[4.06,1.18,.36]],animate:(t,p)=>{l.draw('hello',t,-1);c.draw('walk',t,1,.54*ease(p));}};
});
function lettering(copy,x,y,size,color='#fff',outline='#000',weight=900,width=13,font='Arial Black'){
  g.textAlign='center';g.textBaseline='middle';g.font=weight+' '+size+'px "'+font+'",Arial,sans-serif';
  g.lineWidth=width;g.lineJoin='round';g.strokeStyle=outline;if(width)g.strokeText(copy,x,y);
  g.fillStyle=color;g.fillText(copy,x,y);
}
function border(){
  const h=g.createLinearGradient(0,0,0,H);
  h.addColorStop(0,'#281c3529');h.addColorStop(.15,'#281c3500');h.addColorStop(.82,'#281c3500');h.addColorStop(1,'#281c353b');
  g.fillStyle=h;g.fillRect(0,0,W,H);
}
function thumb(){
  const h=g.createLinearGradient(0,900,0,2180);h.addColorStop(0,'#33203a00');h.addColorStop(.6,'#2d1938d6');h.addColorStop(1,'#221730ee');
  g.fillStyle=h;g.fillRect(0,800,W,1760);

  g.save();
  g.translate(1108,1190);
  g.rotate(.48);
  g.scale(1.14,1.14);
  const metal=g.createLinearGradient(-85,-160,95,235);
  metal.addColorStop(0,'#fff2bc');
  metal.addColorStop(.42,'#ffd572');
  metal.addColorStop(1,'#eaa24a');
  g.lineCap='round';
  g.strokeStyle='#36203d';g.lineWidth=55;
  g.beginPath();g.arc(0,-91,82,0,Math.PI*2);g.stroke();
  g.strokeStyle=metal;g.lineWidth=31;
  g.beginPath();g.arc(0,-91,82,0,Math.PI*2);g.stroke();
  g.beginPath();g.moveTo(-30,-5);g.lineTo(27,-5);g.lineTo(27,152);g.lineTo(61,152);g.lineTo(61,195);
  g.lineTo(21,195);g.lineTo(21,236);g.lineTo(-29,236);g.closePath();
  g.fillStyle=metal;g.fill();g.strokeStyle='#36203d';g.lineWidth=15;g.stroke();
  g.strokeStyle='#fff2bd';g.lineWidth=9;g.beginPath();g.moveTo(-12,27);g.lineTo(-12,180);g.stroke();
  g.restore();
  g.save();g.translate(W/2,1729);g.rotate(-.035);
  lettering('LA LLAVE',0,0,163,'#ffe7aa','#3a213c',900,24);
  lettering('DEL LUNES',0,179,151,'#fff3d9','#3a213c',900,24);
  g.restore();
  g.strokeStyle='#ffe2af';g.lineWidth=5;g.beginPath();g.roundRect(68,65,1304,2430,45);g.stroke();
}
const vec=new T.Vector3(), tgt=new T.Vector3();
function view(a,t,p,f){
  const {cam,scene,animate}=a;
  const q=ease(p*.87+.04);
  vec.set(...cam[0]).lerp(tgt.set(...cam[2]),q);
  const pulse=Math.max(0,1-f/7);
  camera.position.copy(vec);
  camera.position.x+=Math.sin(t*2.5)*.012+(f%2?1:-1)*pulse*.013;
  vec.set(...cam[1]).lerp(tgt.set(...cam[3]),q);
  camera.lookAt(vec);
  camera.rotateZ(.016*Math.sin(p*2.3-1));
  animate(t,p);
  web.render(scene,camera);
  g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  g.drawImage(web.domElement,0,0,W,H);
  border();
}
window.timeline=timeline;
window.renderFrame=(frame)=>{
  const s=timeline.shots;
  if(frame<3){view(scenes.hook,0,.18,0);thumb();return canvas;}
  let i=s.findLastIndex(q=>q.frame<=frame);i=Math.max(0,i);
  const start=s[i].frame,end=s[i+1]?.frame??timeline.frames;
  view(scenes[s[i].id],frame/30,(frame-start)/(end-start),frame-start);
  const caption=timeline.captions.find(q=>q.a<=frame && frame<q.b);
  if(caption){
    const center=H*.64, size=80;
    g.save();
    g.shadowColor='#0009';g.shadowBlur=8*scale;g.shadowOffsetY=4*scale;
    caption.lines.forEach((line,j)=>lettering(line,W*.5,center+(j-(caption.lines.length-1)/2)*88,size,'#fff','#000',900,15));
    g.restore();
  }
  return canvas;
};
window.renderFrame(0);