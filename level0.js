import {T,room,group,block,face,label,table,buzzer,collection,action,mix} from './raum.js';
import {width,depth,landscape,field,card} from './sandbox.js';
export const TITLE='AR-Sandbox';
export const INSTRUCTIONS='Gehe auf der Sandbox umher und springe wieder ab. Hole die neun Bildtafeln am Tisch an der linken Wand. Stecke jede in die passende Hügelform. Die Tür liegt im Norden. Prüfe am roten Buzzer.';
export function buildLevel(e){
 room(e,['linien'],([scan],preview,signal)=>{
  e.pitch=-.16;e.applyView();const root=group(e.levelRoot),land=landscape(root,scan);
  const frame=group(e.levelRoot);block(frame,width+.12,.7,depth+.12,0x875738,0,.38,0);
  for(let sign of [-1,1]){
   block(frame,width+.2,.17,.1,0xcb945b,0,.76,sign*(depth/2+.05));
   block(frame,.1,.17,depth,0xcb945b,sign*(width/2+.05),.76,0)
  }
  face(frame,label('NORDEN   ↑'),1.55,.29,0,.48,depth/2+.11);
  e.addFurniture(frame,new T.Box3().setFromObject(frame));
  e.mainTableHalf={x:width/2,z:depth/2};
  table(e,-7.67,0,9,Math.PI/2);
  face(e.levelRoot,label('HÖHENLINIEN   /   A – I'),4,.55,-8.28,2.65,0).rotation.y=Math.PI/2;
  let walked=false;const origin=e.camera.position.clone(),yaw=e.yaw;
  let stage=0;
  const pins=collection(e,preview,signal,status);
  mix([...Array(9).keys()]).forEach((id,j)=>{
   const s=pins.add(card(scan,id),[-7.67,.84,(4-j)*.96],.83,56/78,id);s.group.rotation.y=Math.PI/2
  });
  function status(){
   const n=pins.items.filter(s=>s.placed).length;
   e.setTask(1,e.walk?(walked?'Springe mit der Leertaste zurück.':'Gehe mit WASD oder den Pfeiltasten über die Hügel.'):
    stage===0?'Gehe mit WASD oder den Pfeiltasten und sieh dich mit der Maus um.':
    !walked?'Rechtsklick auf die Sandbox zum Aufsteigen.':pins.held?'Stecke Tafel '+String.fromCharCode(65+pins.held.id)+' in das passende Gelände.':
    n===9?'Drücke den roten Buzzer rechts an der Sandbox.':n?n+' / 9 Tafeln gesetzt':'Nimm eine Bildtafel vom Tisch an der linken Wand.')
  }
  function place(p){if(pins.held){pins.held.group.scale.setScalar(.5);pins.place(p,field(p))}}
  action(e,land,()=>{const hit=e.aimGround();if(hit)place(hit.point)});
  e.setupTerrain({root,meshes:[land],size:{width,depth,height:2}},place,(on,key,travel)=>{if(on)stage=1;if(travel>.025)walked=true;status()});
  e.terrain.boards=pins.items.map(s=>({group:s.group,plate:s.group}));
  buzzer(e,4.47,2.87,()=>{
   if(!walked||pins.items.some(s=>!s.placed)){status();return}
   const n=pins.check(s=>s.value===s.id);
   if(n===9)e.completeLevel();else e.setTask(1,n+' / 9 richtig · Versetze die rot umrandeten Tafeln.')
  });
  e.setUpdate(()=>{
   pins.update();
   if(!stage&&origin.distanceTo(e.camera.position)>.3&&(Math.abs(e.yaw-yaw)>.06||Math.abs(e.pitch+.16)>.06)){stage=1;status()}
   if(!walked&&e.walk?.travel>.025){walked=true;status()}
  });status()
 })
}
