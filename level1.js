import {T,group,block,face,label,action,buzzer} from './raum.js';
import {printTerrain,relief} from './terrain.js';
export const TITLE='Karte ausrichten';
export const PLACEHOLDER=false;
export const INSTRUCTIONS='Vergleiche die Schlucht, die Gipfel und die Hügel mit der Karte auf dem Nebentisch. Die Karte ist halb so gross wie die Sandbox. Klicke sie an und drehe sie mit E oder Q, bis beides gleich ausgerichtet ist. Prüfe mit dem roten Buzzer.';

// Festes Modell einer Berglandschaft mit Flussschlucht und Seitental.
function mountainGrid(n){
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
  for(let f=5;f<=160;f*=2)detail+=(noise(x*f,z*f)-.5)/f;
  const peak=(a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
  const spine=z-.27-.115*Math.sin(x*8)-detail*.44;
  const ridge=.32*Math.exp(-((spine/.13)**2))*peak(.31,.27,.38,.65);
  const mountains=.53*peak(.2,.36,.15,.17)+.43*peak(.43,.19,.1,.145)+ridge;
  const hills=.38*peak(.78,.66,.14,.12)+.22*peak(.87,.43,.1,.1)+.24*peak(.31,.8,.105,.085);
  const land=.14+.09*(1-z)+mountains+hills+detail*(.43+mountains*1.55);
  const channel=Math.abs(x-(.55+.115*Math.sin(z*6.4+.65)+.044*Math.sin(z*16)+.12*detail));
  const branch=x<.53?Math.abs(z-(.52+.08*Math.sin(9*x)+.32*detail))+.85*Math.max(0,x-.46):1;
  const dist=Math.min(channel,branch+.012);
  const bed=.012+.032*(1-z);
  grid[j*(n+1)+i]=Math.min(1,bed+Math.max(0,land-bed)*(1-Math.exp(-Math.max(0,dist-.008)*19)))
 }
 return grid
}
export function buildLevel(e){
 e.setMainTableVisible(false);e.interactionReach=4.6;
 e.camera.position.set(0,1.7,4.75);e.pitch=-.32;e.applyView();
 const n=320,size=4,root=group(e.levelRoot,-1.7,0,0),grid=mountainGrid(n);
 const colors=[[15,93,161],[56,173,212],[138,210,190],[68,147,87],[135,181,90],[203,207,124],[238,198,132],[204,135,84],[155,86,55],[128,84,66],[182,166,151],[255,253,242]];
 const print=printTerrain(grid,n,n,2560,2560,.05,colors,t=>Math.sqrt(t),true);
 const land=relief(root,grid,n,n,size,size,.94,print);
 function desk(x,w,y){
  const d=group(e.levelRoot,x,0,0);
  block(d,w,.13,w,0xb8814b,0,y-.065,0);
  for(const a of [-1,1])for(const b of [-1,1])block(d,.12,y-.13,.12,0x26343d,a*(w/2-.18),(y-.13)/2,b*(w/2-.18));
  e.addFurniture(d,new T.Box3().setFromObject(d));return d
 }
 const sand=desk(-1.7,4.16,.759);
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
 e.setupTerrain({root,meshes:[land],size:{width:size,depth:size,height:1.8}},()=>{},()=>status());
 const board=desk(2.65,3.15,.82),paper=group(board,0,.853,0);
 const rim=block(paper,2.065,.048,2.065,0xfff4da);
 const sheet=face(paper,print,size/2,size/2,0,.025,0);
 sheet.rotation.x=-Math.PI/2;
 face(board,label('KARTE    1 : 2     ·     Q  ↶       ↷  E'),2.4,.2,0,.823,1.445).rotation.x=-Math.PI/2;
 const step=Math.PI/12;
 let turns=1+Math.floor(Math.random()*23),selected=false,angle=turns*step;
 paper.rotation.y=angle;
 function status(){
  e.setTask(1,e.walk?'Leertaste · Zurück zum Tisch':selected?'Q ↶   15°   ↷ E    ·    Am Buzzer prüfen':'Klicke die Karte auf dem rechten Tisch an.')
 }
 action(e,paper,()=>{selected=true;rim.material.color.setHex(0x29dec4);status()});
 const keys=ev=>{
  if(!selected||!e.locked||e.walk||e.state!=='playing'||e.dialogOpen||!['KeyE','KeyQ'].includes(ev.code))return;
  ev.preventDefault();ev.stopImmediatePropagation();
  if(ev.repeat)return;
  turns+=ev.code==='KeyE'?-1:1;status();e.audio.play('click')
 };
 window.addEventListener('keydown',keys,true);
 e.setCleanup(()=>window.removeEventListener('keydown',keys,true));
 e.setUpdate(dt=>{
  const target=turns*step;
  angle+=Math.max(-dt*2.6,Math.min(dt*2.6,target-angle));paper.rotation.y=angle
 });
 buzzer(e,.68,1.96,()=>{
  if(!selected)return status();
  if(Math.abs(turns*step-angle)>.001){e.setTask(1,'Warte bis die Karte stillsteht und prüfe nochmals.');return}
  if(turns%24===0)e.completeLevel();
  else e.setTask(1,'Vergleiche den Flusslauf und die höchsten Gipfel. Drehe weiter mit Q oder E.')
 });
 status()
}
