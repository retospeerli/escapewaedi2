import {T,room,group,block,face,label,table,buzzer,collection,action,mix,canvas} from './raum.js';
import {printTerrain,relief} from './terrain.js';
import {sandColors} from './sandbox.js';
import {matterhorn,creux} from './alpen.js';
export const TITLE='Berge und Höhenlinien';
export const INSTRUCTIONS='Hole die acht Karten vom Tisch an der linken Wand und stecke sie auf die passenden Berge. Norden liegt bei der Tür. Mit Q legst du eine Karte zurück. Prüfe am roten Buzzer und versetze die rot markierten Tafeln.';
const names=['Matterhorn','Dreieckiger Berg','Runder Berg','Ovaler Berg','Berggrat','Vulkan mit Krater','Berg mit Bergsee','Creux du Van'];
const N=256,size=2.12;
function measured(data){
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);
 const g=Float32Array.from({length:(N+1)**2},(_,i)=>view.getUint16(i*2,true));
 let lo=Infinity,hi=-Infinity;
 for(const h of g){lo=Math.min(lo,h);hi=Math.max(hi,h)}
 // Höhen innerhalb eines Ausschnitts einheitlich skalieren.
 return g.map(h=>.115+.855*(h-lo)/(hi-lo))
}
function model(id){
 if(id===0||id===7)return measured(id===0?matterhorn:creux);
 const grid=new Float32Array((N+1)**2);
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
  const x=2*i/N-1,z=2*j/N-1,r=Math.hypot(x,z);
  const oval=(a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
  let h;
  switch(id){
   case 1:h=.84*Math.max(0,1-Math.max(z,-.5*z+.8660254*Math.abs(x))/.45);break;
   case 2:h=.76*Math.max(0,1-r*r/.84)**1.65;break;
   case 3:h=.75*Math.max(0,1-(x/.94)**2-(z/.52)**2)**1.55;break;
   case 4:h=.81*Math.max(0,1-Math.hypot(Math.max(0,Math.abs(x)-.49),z)/.5);break;
   case 5:h=.83*Math.max(0,r<.27?.23+.77*(r/.27)**2:1-(r-.27)/.68);break;
   case 6:h=Math.max(.3,.93*oval(-.24,-.3,.56,.6)+.41*oval(.38,.18,.65,.63)+.16-.78*oval(.22,.22,.31,.19))-.18;break;
  }
  grid[j*(N+1)+i]=.115+h
 }
 return grid
}
function lakeTexture(img,g){
 const c=img.getContext('2d'),w=img.width,h=img.height;
 c.fillStyle='#59bce6';c.strokeStyle='#08689e';c.lineWidth=w*.003;
 // Die Wasserlinie folgt der ebenen Sohle der geschlossenen Mulde.
 c.beginPath();
 for(let k=0;k<=360;k++){
  const a=k*Math.PI/180,dx=Math.cos(a),dz=Math.sin(a);
  let r=0;
  while(r<.55){
   const i=Math.round((1.22+dx*r)*N/2),j=Math.round((1.22+dz*r)*N/2);
   if(g[j*(N+1)+i]>.236)break;
   r+=.002
  }
  c.lineTo((1.22+dx*r)*w/2,(1.22+dz*r)*h/2)
 }
 c.closePath();c.fill();c.stroke()
}
function makeCard(id,grid){
 const colors=[[245,243,226],[185,215,159],[216,231,196],[250,248,234],[242,236,218],[249,249,244]];
 const img=printTerrain(grid,N,N,768,768,.05,colors,t=>t,true,true);
 if(id===6)lakeTexture(img,grid);
 const c=canvas(768,888);
 c.drawImage(img,0,0);c.drawImage(label(names[id],'#143d42',768,120),0,768);
 return c.canvas
}
function baseSides(root,m){
 const pos=m.geometry.attributes.position,points=[];
 for(const edge of [i=>i,i=>i*(N+1),i=>i*(N+1)+N,i=>N*(N+1)+i]){
  for(let i=0;i<N;i++){
   const a=edge(i),b=edge(i+1),v=k=>[pos.getX(k),pos.getY(k),pos.getZ(k)];
   const l=v(a),r=v(b),u=[l[0],.75,l[2]],w=[r[0],.75,r[2]];
   points.push(...l,...r,...u,...u,...r,...w)
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 root.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0x976b45,side:T.DoubleSide})))
}
export function buildLevel(e){
 room(e,[],(_,preview,signal)=>{
  e.sign.draw('BERGE   /   0b');e.roomStatus.draw('LEVEL 0b');
  const models=[],cards=[],frame=group(e.levelRoot);
  e.mainTableHalf={x:4.56,z:2.32};
  block(frame,9.12,.68,4.64,0x76472c,0,.36,0);
  block(frame,9.14,.075,4.66,0xc19769,0,.723,0);
  face(frame,label('NORDEN   ↑'),1.55,.29,0,.48,2.34);
  e.addFurniture(frame,new T.Box3().setFromObject(frame));
  table(e,-7.67,0,9.2,Math.PI/2);
  face(e.levelRoot,label('BERGE   /   HÖHENLINIEN'),4.3,.56,-8.28,2.85,0).rotation.y=Math.PI/2;
  const pins=collection(e,preview,signal,status);
  function status(){
   const count=pins.items.filter(p=>p.placed).length;
   e.setTask(1,pins.held?'Setze die Tafel «'+names[pins.held.id]+'».':e.walk?'Leertaste · Zurück zum Tisch':count===8?'Drücke den roten Buzzer.':count?count+' / 8 Tafeln gesetzt':'Nimm eine Karte am Tisch links.')
  }
  function place(p){
   if(!pins.held)return;
   const m=models.find(m=>Math.abs(m.parent.position.x-p.x)<=size/2+.001&&Math.abs(m.parent.position.z-p.z)<=size/2+.001);
   if(m){pins.held.group.scale.setScalar(.45);pins.place(p,m.userData.id)}
  }
  mix(names.map((_,i)=>i)).forEach((id,j)=>{
   const grid=model(id),root=group(e.levelRoot,(j%4-1.5)*2.24,0,j<4?-1.13:1.13);
   const img=printTerrain(grid,N,N,1024,1024,.05,sandColors,t=>Math.sqrt(t),true);
   if(id===6)lakeTexture(img,grid);
   const m=relief(root,grid,N,N,size,size,id===0?1.1:id===7?.78:.92,img);
   baseSides(root,m);models.push(m);m.userData.id=id;cards[id]=makeCard(id,grid);
   action(e,m,()=>{const hit=e.aimGround();if(hit)place(hit.point)})
  });
  mix(names.map((_,i)=>i)).forEach((id,j)=>{
   const s=pins.add(cards[id],[-7.67,.84,(3.5-j)*1.12],.92,888/768,id);s.group.rotation.y=Math.PI/2
  });
  const all={root:e.levelRoot,meshes:models,size:{width:9.12,depth:4.64,height:2}};
  e.setupTerrain(all,place,on=>{
   const p=e.camera.position;
   const m=models.find(m=>Math.abs(m.parent.position.x-p.x)<=size/2+.001&&Math.abs(m.parent.position.z-p.z)<=size/2+.001);
   e.terrain.relief=on&&m?{root:m.parent,meshes:[m],size:{width:size,depth:size,height:2}}:all;
   status()
  });
  e.terrain.boards=pins.items.map(s=>({group:s.group,plate:s.group}));
  buzzer(e,4.86,2.78,()=>{
   if(pins.held||pins.items.some(s=>!s.placed)){status();return}
   const n=pins.check(s=>s.value===s.id);
   if(n===8)e.completeLevel();else e.setTask(1,n+' / 8 richtig · Versetze die rot markierten Tafeln.')
  });
  e.setUpdate(pins.update);status()
 })
}
