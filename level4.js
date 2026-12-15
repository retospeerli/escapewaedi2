import {T,room,group,block,face,label,tile,table,buzzer,collection,action,mix} from './raum.js';
import {points} from './orte.js';
export const TITLE='Karten-Memory';
export const INSTRUCTIONS='Drehe zwei Bretter um. Finde zu jeder Landeskarte das passende Luftbild. Nach 20 Paaren erscheint die grosse Bodenkarte. Hole dann die Luftbilder an beiden Seitenwänden und stecke die Schilder am Bildmittelpunkt ein. Norden liegt bei der Tür.';
const tiles=Array.from({length:12},(_,i)=>'t'+Math.floor(i/4)+i%4);
const W=9.3,D=15.5;
export function buildLevel(e){
 e.pitch=-.6;e.applyView();
 room(e,['karte','luft',...tiles],([map,air,...floor],preview,signal)=>{
  const deck=group(e.levelRoot),cards=[];
  let first=null,second=null,wait=0,pairs=0,phase='choose';
  function status(){e.setTask(1,pairs+' / 20 Paare · '+(first?'Drehe die zweite Karte um.':'Wähle ein Brett auf dem Boden.'))}
  function flip(c){
   if(phase!=='choose'||c.found||c===first)return;
   c.target=1;
   if(!first){first=c;status()}else{second=c;phase='turn'}
  }
  const back=label('?', '#144957',384,384);
  mix(Array.from({length:40},(_,i)=>i)).forEach((i,j)=>{
   const g=group(deck,(j%8-3.5)*1.64,.07,(Math.floor(j/8)-2)*2.28);
   const rim=block(g,1.45,.105,1.45,0xbf965d);
   face(g,tile(i<20?map:air,i%20),1.33,1.33,0,.054,0).rotation.x=-Math.PI/2;
   const cover=face(g,back,1.33,1.33,0,-.054,0);cover.rotation.x=-Math.PI/2;cover.rotation.y=Math.PI;
   g.rotation.z=Math.PI;
   const c={id:i%20,g,rim,t:0,target:0};cards.push(c);action(e,g,()=>flip(c))
  });
  status();
  e.setUpdate(dt=>{
   for(const c of cards)if(c.target!==c.t){
    c.t=T.MathUtils.clamp(c.t+Math.sign(c.target-c.t)*dt*2.3,0,1);
    const a=Math.PI*(1-c.t*c.t*(3-2*c.t));c.g.rotation.z=a;c.g.position.y=.07+.77*Math.sin(a)
   }
   if(phase==='turn'&&second.t===1&&first.t===1){
    if(first.id===second.id){
     for(const c of [first,second]){c.found=true;c.rim.material.color.setHex(0x13ee62);c.rim.material.emissive.setHex(0x036122)}
     pairs++;first=second=null;phase='choose';status();
     if(pairs===20){phase='map';wait=1.6;e.setTask(1,'20 / 20 Paare · Jetzt folgt die Bodenkarte.')}
    }else{phase='wait';wait=1.55;e.setTask(1,'Diese Ausschnitte gehören nicht zusammen.')}
   }else if(phase==='wait'&&(wait-=dt)<=0){first.target=second.target=0;phase='close'}
   else if(phase==='close'&&!first.t&&!second.t){first=second=null;phase='choose';status()}
   else if(phase==='map'&&(wait-=dt)<=0){
    deck.visible=false;phase='done';buildFloor(e,floor,air,preview,signal)
   }
  })
 });e.pitch=-.63;e.applyView()
}
function buildFloor(e,tiles,air,preview,signal){
 const map=group(e.levelRoot);
 // LV95 der kalibrierten PDF-Seite inkl. Papierrand. Norden = negatives Z.
 const lv=p=>[2688348.4+7500*(p.x/W+.5),1235271.9-12500*(p.z/D+.5)];
 const pins=collection(e,preview,signal,status);
 function status(){
  const n=pins.items.filter(s=>s.placed).length;
  e.setTask(1,pins.held?'Stecke das Schild in die Mitte des Bildausschnitts.':n===20?'Drücke den Buzzer rechts neben der Karte.':n+' / 20 Luftbilder · Tafeln an den Seitenwänden')
 }
 tiles.forEach((img,i)=>{
  const m=face(map,img,W/3,D/4,(Math.floor(i/4)-1)*W/3,.012,(i%4-1.5)*D/4);
  m.rotation.x=-Math.PI/2;
  action(e,m,()=>{
   if(!pins.held)return;
   e.setRay();const hit=e.ray.intersectObject(m,false)[0];if(!hit)return;
   const p=hit.point;pins.held.group.scale.setScalar(.31);pins.place(p,lv(p))
  })
 });
 for(const side of [-1,1])table(e,7.67*side,0,13,-side*Math.PI/2);
 mix(points.map((_,i)=>i)).forEach((id,j)=>{
  const side=j<10?-1:1;
  const s=pins.add(tile(air,id),[7.67*side,.84,(j%10-4.5)*1.28],.91,1,id);
  s.group.rotation.y=-side*Math.PI/2
 });
 buzzer(e,5.34,5.6,()=>{
  if(pins.items.some(s=>!s.placed)){status();return}
  const n=pins.check(s=>{
   const [,x,y]=points[s.id];return Math.hypot(x-s.value[0],y-s.value[1])<=150
  });
  if(n>=12)e.completeLevel(n+' / 20 richtig · Gehe durch die offene Tür.');
  else e.setTask(1,n+' / 20 richtig · Versetze die roten Tafeln. Ziel sind 12 Treffer.')
 });
 e.setUpdate(pins.update);e.levelRoot.updateMatrixWorld(true);status()
}
