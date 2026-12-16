import {T,group,block,face,label,action,buzzer} from './raum.js';
import {printTerrain,relief} from './terrain.js';
export const TITLE='Sechs Landschaften';
export const PLACEHOLDER=false;
export const INSTRUCTIONS='Nimm mit einem Klick eine Karte vom Ausgabetisch. Klicke auf das freie Pult neben dem passenden Gelände. Drehe die Karte mit E oder Q. Um sie zu versetzen, klicke die ausgewählte Karte nochmals an. Jeder rote Buzzer prüft alle sechs Stationen.';
function mountainGrid(n,id){
 const seed=400*Math.random(),shift=.09*(Math.random()-.5);
 const peaks=[
 [[.2,.2,.8,.15,.2],[.39,.34,.51,.13,.13],[.8,.68,.32,.17,.21]],
 [[.2,.74,.7,.15,.16],[.77,.18,.75,.18,.16],[.79,.79,.41,.14,.14]],
 [[.25,.51,.78,.17,.32],[.76,.56,.67,.16,.31],[.82,.14,.24,.09,.09]],
 [[.44,.24,.78,.27,.14],[.72,.36,.49,.17,.17],[.13,.76,.28,.1,.1]],
 [[.25,.28,.49,.16,.18],[.7,.74,.8,.22,.16],[.79,.3,.4,.14,.15]],
 [[.5,.5,.8,.2,.21],[.26,.62,.46,.12,.16],[.78,.36,.25,.11,.11]]
 ][id].map(([x,z,h,w,d])=>[x+shift,z+.08*(Math.random()-.5),h,w,d]);
 const grid=new Float32Array((n+1)**2);
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),smooth=t=>t*t*(3-2*t);
  const sample=(a,b)=>{const r=Math.sin(a*127.1+b*311.7)*43758.5453;return r-Math.floor(r)};
  const u=smooth(x-i),v=smooth(y-j);
  return (1-v)*((1-u)*sample(i,j)+u*sample(i+1,j))+v*((1-u)*sample(i,j+1)+u*sample(i+1,j+1))
 }
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=i/n,z=j/n;
  let detail=0;
  for(let f=5;f<=160;f*=2)detail+=(noise(x*f+seed,z*f+seed)-.5)/f;
  const peak=(a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
  let mountains=0;
  for(const [a,b,h,w,d] of peaks)mountains+=h*peak(a,b,w,d);
  const land=.13+.07*(1-z)+mountains+.15*peak(.14,.44,.09,.1)+.13*peak(.68,.14,.12,.07)+detail*(.48+mountains*1.45);
  const sin=Math.sin;
  const path=[x-.57-.14*sin(6*z),x-.16-.67*z-.06*sin(10*z),x-.51-.046*sin(12*z),
    z-.6-.105*sin(7*x),z-.15-.74*x-.13*sin(6*x),x-.31-.19*sin(5*z+2.4)][id];
  const channel=Math.abs(path-shift-.16*detail);
  const lake=id===1?peak(.54,.52,.14,.1):id===3?peak(.47,.55,.23,.13):id===5?peak(.15,.37,.1,.15):0;
  const bed=.012+.02*(1-z);
  grid[j*(n+1)+i]=Math.min(1,bed+Math.max(0,land-bed)*(1-Math.exp(-Math.max(0,channel-.009)*17))*Math.max(0,1-1.6*lake))
 }
 return grid
}
function hall(e){
 const p=e.levelRoot,R=15;
 e.doorShiftZ=e.roomHalf-R;e.roomHalf=R;
 for(const wall of e.roomShell)wall.visible=false;
 for(const part of e.portalParts)part.object.position.z=part.z+e.doorShiftZ;
 const floor=block(p,30,.17,30,0xffffff,0,-.085,0);
 floor.material=e.roomShell[0].material.clone();
 if(floor.material.map){floor.material.map=floor.material.map.clone();floor.material.map.repeat.multiplyScalar(30/17);floor.material.map.needsUpdate=true}
 block(p,30,.18,30,0x566d7b,0,7.58,0);
 block(p,30,7.5,.2,0x617686,0,3.75,R);
 const gap=1.475;
 for(const s of [-1,1]){
  block(p,.2,7.5,30,0x617686,s*R,3.75,0);
  block(p,R-gap,7.5,.2,0x617686,s*(R+gap)/2,3.75,-R);
  for(const z of [-9,-1.65,5.7]){
   const strip=block(p,6,.09,.35,0xffffff,s*7,7.32,z);
   strip.material.emissive.setHex(0xd9faff)
  }
 }
 block(p,2*gap,3.6,.2,0x617686,0,5.7,-R);
 face(p,label('KARTENAUSGABE'),6,.65,0,3.2,14.86).rotation.y=Math.PI
}
function shuffle(){
 const a=[0,1,2,3,4,5];
 for(let i=5;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a
}
export function buildLevel(e){
 e.setMainTableVisible(false);e.interactionReach=4.8;hall(e);
 e.camera.position.set(0,1.7,13.85);e.pitch=-.34;e.applyView();
 const n=192,size=4,cards=[],stations=[],lands=[],step=Math.PI/12;
 const swiss=[[39,142,207],[90,183,224],[251,250,239],[247,248,235],[161,211,144],[132,198,111],[175,219,159],[244,244,227],[251,249,240],[239,235,225],[242,240,230],[254,253,249]];
 let selected=null,hand=null;
 const credit=Array.from(document.querySelectorAll("small")).find(t=>t.textContent.trim()==="Karten © swisstopo");
 if(credit)credit.hidden=true;
 const preview=document.createElement('canvas');preview.width=preview.height=400;
 preview.style.cssText='position:fixed;bottom:3%;left:2%;width:min(22vw,260px);border:5px solid ivory;pointer-events:none;z-index:15';
 preview.hidden=true;document.body.append(preview);
 function desk(x,w,y,z,dz=w){
  const d=group(e.levelRoot,x,0,z);
  block(d,w,.13,dz,0xb8814b,0,y-.065,0);
  for(const a of [-1,1])for(const b of [-1,1])block(d,.12,y-.13,.12,0x26343d,a*(w/2-.18),(y-.13)/2,b*(dz/2-.18));
  e.addFurniture(d,new T.Box3().setFromObject(d));return d
 }
 for(const side of [-1,1])desk(side*5.65,9,.82,10.55,2.4);
 const order=shuffle(),variants=shuffle();
 for(let i=0;i<6;i++){
  const x=i%2?5:-9,z=-9+Math.floor(i/2)*7.35;
  const root=group(e.levelRoot,x,0,z),grid=mountainGrid(n,variants[i]);
 const colors=[[15,93,161],[56,173,212],[138,210,190],[68,147,87],[135,181,90],[203,207,124],[238,198,132],[204,135,84],[155,86,55],[128,84,66],[182,166,151],[255,253,242]];
 const print=printTerrain(grid,n,n,1280,1280,.05,colors,t=>Math.sqrt(t),true);
 const land=relief(root,grid,n,n,size,size,.94,print);
 const sand=desk(x,4.16,.759,z);
 for(const side of [-1,1]){
  block(sand,4.16,.11,.08,0xbd8b55,0,.755,side*2.04);
  block(sand,.08,.11,4,0xbd8b55,side*2.04,.755,0)
 }
 // Seitenflächen folgen der äusseren Vertex-Reihe bis zur Tischplatte.
 const pos=land.geometry.attributes.position;
 for(const start of [0,1,2,3]){
  const edge=[],indices=[];
  for(let i=0;i<=n;i++){
   const id=[i,n+i*(n+1),n*(n+1)+i,i*(n+1)][start];
   const x=pos.getX(id),z=pos.getZ(id);
   edge.push(x,.758,z,x,pos.getY(id),z);
   if(i){const j=2*i;indices.push(j-2,j-1,j,j,j-1,j+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(edge,3));g.setIndex(indices);
  root.add(new T.Mesh(g,new T.MeshBasicMaterial({color:0xa47950,side:T.DoubleSide})))
 }
  lands.push(land);
  const board=desk(x+4.12,3.12,.82,z);
  const pad=block(board,2.96,.015,2.96,0x243d46,0,.824,0);
  face(board,label('KARTE  '+(i+1)+'     ·     1 : 2'),2,.34,0,.84,0).rotation.x=-Math.PI/2;
  face(sand,label('RELIEF   '+(i+1)),1.7,.31,0,.58,2.09);
  const slot={i,board,pad,point:new T.Vector3(x+4.12,.864,z)};
  stations.push(slot);action(e,board,()=>drop(slot));
  buzzer(e,x+2.46,z+1.93,check);
  const image=printTerrain(grid,n,n,1536,1536,.04,swiss,t=>Math.min(1,t*1.12+.055),true,true);
  const j=order[i],home=new T.Vector3((j%3-1)*3+(j<3?-5.65:5.65),.855,10.55);
  const paper=group(e.levelRoot);paper.position.copy(home);
  const rim=block(paper,2.07,.048,2.07,0xfff4da);
  face(paper,image,2,2,0,.026,0).rotation.x=-Math.PI/2;
  const card={i,home,paper,image,rim,turn:1+Math.floor(Math.random()*23),slot:null};
  cards.push(card);action(e,paper,()=>pick(card))
 }
 function status(){
  const count=cards.filter(c=>c.slot).length;
  e.setTask(1,e.walk?'Leertaste · Zum Tisch zurück':hand?'Karte auf ein Pult legen · R zurück':selected?'Q ↶  15°  ↷ E   ·   Nochmals anklicken zum Versetzen':count===6?'Prüfe mit einem roten Buzzer.':count+' / 6 Karten · Nimm eine Karte am Ausgabetisch.')
 }
 function highlight(c){
  if(selected)selected.rim.material.color.setHex(0xfff4da);
  selected=c;if(c)c.rim.material.color.setHex(0x25dfbc);
  status()
 }
 function pick(c){
  if(hand){if(c.slot)drop(c.slot);else cancel();return}
  if(c.slot&&selected!==c){highlight(c);return}
  hand=c;c.paper.visible=false;preview.hidden=false;
  preview.getContext('2d').drawImage(c.image,0,0,400,400);
  preview.style.transform='rotate('+(-c.paper.rotation.y)+'rad)';
  highlight(null)
 }
 function cancel(){
  if(hand)hand.paper.visible=true;
  hand=null;preview.hidden=true;highlight(null)
 }
 function mount(c,s){
  c.slot=s;c.paper.position.copy(s?s.point:c.home);
  if(s){s.card=c;s.pad.material.color.setHex(0x243d46)}
  else{c.paper.rotation.y=0;c.rim.material.color.setHex(0xfff4da)}
 }
 function drop(s){
  if(!hand){if(s.card)pick(s.card);else e.setTask(1,'Hole eine Karte am Ausgabetisch.');return}
  const c=hand,old=c.slot,other=s.card;
  if(old){old.card=null;old.pad.material.color.setHex(0x243d46)}
  if(other&&other!==c)mount(other,old);
  mount(c,s);c.paper.rotation.y=c.turn*step;c.paper.visible=true;
  hand=null;preview.hidden=true;highlight(c)
 }
 function check(){
  if(hand||cards.some(c=>!c.slot)){e.setTask(1,'Ordne zuerst alle sechs Karten zu.');return}
  if(cards.some(c=>Math.abs(c.turn*step-c.paper.rotation.y)>.001))return;
  highlight(null);
  let right=0;
  for(const c of cards){
   const ok=c.slot.i===c.i,done=ok&&c.turn%24===0;
   if(done)right++;
   c.slot.pad.material.color.setHex(done?0x159456:ok?0xe29417:0xca382a)
  }
  if(right===6)e.completeLevel();else e.setTask(1,right+' / 6 richtig · Rot tauschen, Orange drehen.')
 }
 function key(ev){
  if(!e.locked||e.walk||e.state!=='playing'||e.dialogOpen)return;
  if(ev.code==='KeyR'){cancel();return}
  if(!selected||!['KeyE','KeyQ'].includes(ev.code))return;
  ev.preventDefault();ev.stopImmediatePropagation();
  if(ev.repeat)return;
  if(!e.withinReach(selected.paper)){highlight(null);return}
  selected.turn+=ev.code==='KeyE'?-1:1;selected.slot.pad.material.color.setHex(0x243d46);e.audio.play('click')
 }
 window.addEventListener('keydown',key,true);
 e.setCleanup(()=>{window.removeEventListener('keydown',key,true);preview.remove();if(credit)credit.hidden=false});
 e.setUpdate(dt=>{
  for(const c of cards)if(c.slot){
   const delta=c.turn*step-c.paper.rotation.y;
   c.paper.rotation.y+=Math.max(-dt*2.6,Math.min(dt*2.6,delta))
  }
 });
 // Erster Strahl über alle Tische, danach auf die betretene Sandbox begrenzen.
 const all={root:e.levelRoot,meshes:lands,size:{width:30,depth:30,height:2}};
 e.setupTerrain(all,()=>{},on=>{
  if(on){
   const p=e.camera.position;
   const m=lands.find(a=>Math.abs(a.parent.position.x-p.x)<=2.001&&Math.abs(a.parent.position.z-p.z)<=2.001);
   if(m)e.terrain.relief={root:m.parent,meshes:[m],size:{width:4,depth:4,height:2}}
  }else e.terrain.relief=all;
  status()
 });
 e.levelRoot.updateMatrixWorld(true);status()
}
