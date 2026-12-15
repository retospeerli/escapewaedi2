import {THREE as T, packedImage} from './engine.js';
import {buildHills} from './sandbox.js';

export const TITLE='Kartenmuseum · AR-Sandbox';
export const PLACEHOLDER=false;
export const INSTRUCTIONS='Wähle an den vier Wänden zwölf Antworten. Nimm die neun braunen Karten und setze jede auf das passende Gelände. Norden liegt bei der Tür. Rechtsklick aufs Modell zum Gehen, Leertaste zurück, Q zum Zurücklegen. Prüfe mit dem roten Buzzer und korrigiere rote Kreuze.';
const shuffle=values=>{
 const a=[...values];
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
};
async function raster(name){
 const url='./assets/museum/'+name+'.webp';
 const img=new Image();img.src=packedImage(url)||url;await img.decode();return img;
}
export function buildLevel(engine){
 engine.installWallMap();
 // Die beiden Bildschirme bleiben über den Tafeln und per K und P zugänglich.
 for(const screen of engine.objects.keys())screen.position.y=5.45;
 engine.sign.draw('NORD · KARTENMUSEUM');
 engine.camera.position.set(0,1.7,7.45);engine.pitch=-.19;engine.applyView();
 engine.setMainTableVisible(false);engine.interactionReach=5;
 engine.setTask(1,'Museum wird eingerichtet …');
 const abort=new AbortController();
 const tray=document.createElement('aside');
 tray.style.cssText='position:fixed;top:18%;left:1.5%;width:clamp(128px,18vw,260px);padding:10px;background:#162f39ed;color:white;pointer-events:none;text-align:center;border-radius:10px;z-index:12;font:bold 15px system-ui';
 tray.hidden=true;document.body.append(tray);
 engine.setCleanup(()=>{abort.abort();tray.remove()});
 Promise.all([raster('karte'),raster('sihl')]).then(([img,sihl])=>{
  if(abort.signal.aborted)return;
  const cards=Array.from({length:20},(_,i)=>{
   const c=document.createElement('canvas');c.width=c.height=320;
   c.getContext('2d').drawImage(img,i%5*320,Math.floor(i/5)*320,320,320,0,0,320,320);return c;
  });
  museum(engine,cards,sihl,tray,abort.signal);
 }).catch(e=>{if(!abort.signal.aborted){engine.setTask(1,'Museum konnte nicht geladen werden. Raum zurücksetzen.');console.error(e)}});
}
const questions=[
 [15,48,72,'Welche Fläche ist hellgrün hinterlegt?','Wald','Wiese|See','Hellgrün zeigt Wald. Die braunen Linien darüber zeigen die Höhe.'],
 [8,14,36,'Wie liest du die weisse Fläche?','Offenes Gelände','Wald|Siedlung','Wiesen und Äcker erscheinen häufig weiss. Die weisse Fläche allein verrät dir die Nutzung nicht.'],
 [16,51,52,'Was zeigt die hellblaue Fläche?','See','Wiese|Gletscher','Die blaue Uferlinie begrenzt den See.'],
 [20,50,48,'Was zeigt das breite blaue Band?','Fluss','Autobahn|Höhenlinie','Die Sihl ist hier breit genug, um beide Ufer zu zeichnen.'],
 [14,34,22,'Was bedeutet die feine blaue Linie im Tobel?','Bach','Fussweg|Gemeindegrenze','Der Reidbach erscheint als schmale blaue Linie.'],
 [16,17,77,'Wofür stehen die kurzen blauen Striche am Ufer?','Feuchtgebiet','Parkplatz|Geröll','Kurze blaue Striche kennzeichnen nassen oder sumpfigen Boden.'],
 [10,56,52,'Welcher Verkehrsweg hat getrennte Fahrbahnen?','Autobahn','Feldweg|Eisenbahn','Die A3 erkennst du an den getrennten Fahrbahnen und den Anschlussrampen.'],
 [12,41,32,'Was verläuft in Rot am See entlang?','Eisenbahn','Bach|Wanderweg','Die roten Gleise laufen beim Bahnhof zusammen.'],
 [1,62,49,'Was bedeuten die schwarzen, ausgefüllten Formen?','Gebäude','Parkplätze|Teiche','Die schwarzen Grundrisse zeigen die Form und Ausrichtung der Gebäude.'],
 [14,38,59,'Was bedeuten die unterbrochenen schwarzen Mauerzüge?','Ruine','Bahnhof|Sportplatz','Die Mauerreste gehören zur Burgruine Alt Wädenswil.'],
 [15,53,79,'Was zeigen die eng benachbarten braunen Linien?','Einen steilen Hang','Eine Ebene|Eine Bahnlinie','Höhenlinien verbinden Punkte gleicher Höhe. Je enger sie liegen, desto steiler ist der Hang.'],
 [8,24,58,'Was bedeutet die schwarze Zahl 616 beim Punkt?','Höhe in Metern über Meer','Strassennummer|Distanz zum See','Eine Höhenkote gibt die Höhe eines bestimmten Punktes an.']
];

const L=8.34,base=.80;
function museum(engine,cards,sihl,tray,signal){
 const scene=engine.levelRoot,models=buildHills(),land=[],stations=[],pins=[];
 let held=null,complete=false,tip='',until=0,pulse=0;
 function status(){
  tray.hidden=!held;
  if(held){
   const pic=models[held.id].contour;pic.style.cssText='display:block;width:100%;margin:7px 0';
   tray.replaceChildren('Karte '+held.letter+' · Norden oben',pic,'Q · Zurücklegen');
  }else tray.replaceChildren();
  if(complete)return;
  const count=stations.filter(s=>s.value!==null).length;
  engine.setTask(1,tip||(engine.walk?'WASD zum Gehen · Leertaste zurück':held?'Setze Karte '+held.letter+' auf das passende Gelände.':count===21?'21 / 21 bearbeitet · Drücke den roten Buzzer.':count+' / 21 bearbeitet · '+(count?'Tafeln an allen vier Wänden':'Wähle eine Antwort an der Wand.')));
 }
 function say(s){tip=s;until=performance.now()+2900;status()}
 const material=(color,lit=true)=>lit?new T.MeshStandardMaterial({color,roughness:.78}):new T.MeshBasicMaterial({color});
 function add(parent,geometry,mat,x,y,z){
  const obj=new T.Mesh(geometry,mat);obj.position.set(x,y,z);parent.add(obj);return obj
 }
 const block=(p,w,h,d,color,x,y,z)=>add(p,new T.BoxGeometry(w,h,d),material(color),x,y,z);
 function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
 function board(p,image,w,h,x,y,z){
  const t=new T.CanvasTexture(image);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  return add(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}),x,y,z)
 }
 function text(p,title,w,h,x,y,z,bg='#143c3e',fg='#fff9ee'){
  const c=canvas(1024,Math.max(50,Math.round(1024*h/w)));c.fillStyle=bg;c.fillRect(0,0,1024,c.canvas.height);
  c.fillStyle=fg;c.font='bold '+Math.floor(c.canvas.height*.64)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(title,512,c.canvas.height*.48,970);
  return board(p,c.canvas,w,h,x,y,z)
 }
 const group=p=>{const g=new T.Group();p.add(g);return g};

 function action(obj,press){
  engine.register(obj,{interactive:true,solid:false,onClick(){
   engine.setRay();const hit=engine.ray.intersectObject(obj,false)[0];
   if(hit)press(hit);
  }});
 }
 const walls=[];
 for(let j=0;j<4;j++){
  const frame=group(scene);frame.rotation.y=-j*Math.PI/2;
  const wall=group(frame);wall.position.z=-L;walls.push(wall);
  if(j)text(wall,['','OST   /   GEWÄSSER','SÜD   /   VERKEHRSWEGE','WEST   /   GELÄNDE'][j],6,.52,0,4,.09);
 }
 const mix=shuffle([...Array(9).keys()]);
 let count=0;
 function repaint(s){
  const g=s.ctx,q=s.q;
  g.fillStyle='#faf7ec';g.fillRect(0,0,720,928);
  g.fillStyle=s.hill?'#99582e':'#135751';g.fillRect(0,0,720,104);
  g.font='bold 36px system-ui';g.fillStyle='#fff';g.fillText(s.hill?'RELIEF   /   '+s.letter:'SIGNATUR   /   '+String(s.index+1).padStart(2,'0'),34,64);
  g.fillStyle='#fff';g.fillRect(617,15,74,74);g.lineWidth=4;g.strokeStyle='#163e3f';g.strokeRect(617,15,74,74);
  g.fillStyle=s.mark==='✓'?'#078139':s.mark==='×'?'#c32426':'#183c3b';
  g.textAlign='center';g.font='bold 72px system-ui';g.fillText(s.mark,654,78);
  if(s.hill){
   g.drawImage(models[s.id].contour,55,125,610,610);
   g.fillStyle='#58381e';g.font='bold 27px system-ui';g.fillText('Norden oben   ·   10 m pro Höhenlinie',360,768);
   g.fillStyle=s===held?'#e7ab42':'#e2cfad';g.fillRect(26,796,668,104);g.fillStyle='#312b1d';g.font='bold 38px system-ui';
   g.fillText(s===held?'In der Hand':s.value===null?'Karte mitnehmen':'Karte versetzen',360,862);
  }else{
   const [id,x,y,title]=q;g.drawImage(id===20?sihl:cards[id],168,117,384,384);
   for(const [color,w] of [['white',8],['#d3422e',5]]){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(168+x*3.84,117+y*3.84,41,0,7);g.stroke()}
   g.fillStyle='#173938';g.font='bold 34px system-ui';g.fillText(title,360,557,680);
   s.options.forEach((o,i)=>{g.fillStyle=s.value===o?'#f4be5a':'#dce8e4';g.fillRect(24,589+i*106,672,96);g.fillStyle='#163834';g.font='bold 40px system-ui';g.fillText(o,360,650+i*106,650)})
  }
  g.textAlign='left';s.mesh.material.map.needsUpdate=true
 }
 function setMark(s){s.mark=s.value===null?'':'○';repaint(s)}
 function take(s){
  if(complete)return;
  const before=held;held=s===held?null:s;
  if(before)repaint(before);repaint(s);tip='';status()
 }
 for(let w=0;w<4;w++){
  const wall=walls[w],amount=w===2?6:5;
  const order=[[0,1,11],[2,3,4],[6,7,8],[5,9,10]][w];
  for(let i=0;i<amount;i++){
   const x=w===0?[-7.06,-4.83,-2.60,3.12,6.04][i]:(i-(amount-1)/2)*(amount===6?2.68:3.1);
   const hill=i===1||i===3||i===5,index=hill?count++:order.shift(),q=hill?null:questions[index];
   const s={index,hill,q,letter:String.fromCharCode(65+index),id:hill?mix[index]:null,ctx:canvas(720,928),options:hill?[]:shuffle([q[4],...q[5].split('|')]),value:null,mark:''};
   block(wall,2.13,2.71,.12,0x493b2a,x,1.91,.11);
   s.mesh=board(wall,s.ctx.canvas,2,2*928/720,x,1.91,.185);
   repaint(s);stations.push(s);
   action(s.mesh,hit=>{
    if(complete)return;
    if(hill)return take(s);
    const row=Math.floor(((1-hit.uv.y)*928-589)/106);
    if(row<0||row>2)return say('Wähle eine der drei Antworten unter dem Bild.');
    s.value=s.options[row];setMark(s);tip='';status()
   })
  }
 }
 // Neun feste Quadrate mit der gleichen Nordrichtung wie die Wandkarten.
 const table=block(scene,6.2,.66,6.2,0x26494a,0,.36,0);
 engine.addFurniture(table,new T.Box3(new T.Vector3(-3.11,0,-3.11),new T.Vector3(3.11,base,3.11)));
 block(scene,6.22,.13,6.22,0xb78851,0,.733,0);
 for(let d=0;d<4;d++){
  const g=group(scene);g.rotation.y=-d*Math.PI/2;
  text(g,['NORD   ↑','OST','SÜD','WEST'][d],1.6,.29,0,.48,-3.115).rotation.y=Math.PI;
  text(g,['N','O','S','W'][d],.26,.25,0,base+.003,-3.04).rotation.x=-Math.PI/2
 }
 const root=group(scene);
 const fields=shuffle([...Array(9).keys()]);
 for(let i=0;i<9;i++){
  const x=(i%3-1)*2,z=(Math.floor(i/3)-1)*2,model=models[fields[i]];
  const tx=new T.CanvasTexture(model.contour);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
  const m=add(root,model.geometry,new T.MeshStandardMaterial({map:tx,color:0xf2d39b,roughness:1}),x,base,z);
  m.userData.field=i;land.push(m);action(m,()=>place(i));
  const pin=group(scene);pin.position.set(x-.77,base,z+.77);pin.visible=false;
  block(pin,.025,.44,.025,0x473124,0,.22,0);const c=canvas(384,444);
  const face=board(pin,c.canvas,.41,.475,0,.59,0);pins.push({pin,face,c});
  action(face,()=>{const s=stations.find(t=>t.hill&&t.value===i);if(s)take(s)})
 }
 for(let j=-3;j<=3;j+=2){block(scene,6,.004,.011,0x745638,0,base+.002,j);block(scene,.011,.004,6,0x745638,j,base+.002,0)}
 function drawPins(){
  pins.forEach(({pin,c,face},i)=>{
   const s=stations.find(t=>t.hill&&t.value===i);pin.visible=!!s;if(!s)return;
   c.fillStyle=s.mark==='✓'?'#11834b':s.mark==='×'?'#b52b25':'#185253';c.fillRect(0,0,384,444);
   c.drawImage(models[s.id].contour,10,10,364,364);c.fillStyle='white';c.font='bold 48px system-ui';c.textAlign='center';c.fillText(s.letter+'   '+s.mark,192,425);face.material.map.needsUpdate=true
  })
 }
 function place(i){
  if(complete)return;
  const old=stations.find(s=>s.hill&&s.value===i);
  if(!held)return old?take(old):say('Nimm zuerst eine braune Reliefkarte von der Wand.');
  if(old&&old!==held){old.value=held.value;setMark(old)}
  const s=held;held=null;s.value=i;setMark(s);drawPins();tip='';status()
 }
 const buz=group(scene);buz.position.set(3.2,0,3.62);
 function cylinder(r,h,y,color){return add(buz,new T.CylinderGeometry(r,r,h,48),material(color),0,y,0)}
 cylinder(.45,.09,.05,0x172e31);cylinder(.21,.86,.49,0x315452);cylinder(.52,.18,.97,0x203637);cylinder(.48,.04,1.07,0xf2eadd);
 const sign=text(buz,'PRÜFEN',1.03,.24,0,.64,.285,'#143d3e');action(sign,check);
 const cap=cylinder(.39,.18,1.17,0xeb362b);const lbl=text(buz,'PRÜFEN',.57,.16,0,1.264,0,'#c62f24');lbl.rotation.x=-Math.PI/2;
 action(cap,check);action(lbl,check);engine.addFurniture(buz,new T.Box3().setFromObject(buz));
 function check(){
  if(complete)return;
  held=null;pulse=performance.now()+200;
  for(const s of stations){
   const good=s.hill?fields[s.value]===s.id:s.value===s.q[4];
   s.mark=s.value===null?'':good?'✓':'×';repaint(s)
  }
  drawPins();const right=stations.filter(s=>s.mark==='✓').length;
  if(right===21){complete=true;tip='';status();engine.completeLevel()}else say(right+' / 21 richtig · Ergänze leere Felder und korrigiere die roten Kreuze.')
 }

 scene.updateMatrixWorld(true);
 engine.setupTerrain({root,meshes:land,size:{width:6,depth:6,height:1.4}},point=>{
  const col=T.MathUtils.clamp(Math.floor((point.x+3)/2),0,2);
  const row=T.MathUtils.clamp(Math.floor((point.z+3)/2),0,2);
  place(row*3+col);
 },()=>{tip='';status()});
 window.addEventListener('keydown',e=>{
  if(e.code==='KeyQ'&&held&&engine.locked&&!engine.dialogOpen&&!e.repeat)take(held);
 },{signal});
 engine.setUpdate(()=>{
  for(const {pin} of pins)pin.rotation.y=engine.yaw;
  if(tip&&performance.now()>until){tip='';status()}
  cap.position.y=performance.now()<pulse?1.1:1.17;lbl.position.y=cap.position.y+.094;
 });
 status();
}
