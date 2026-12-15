import * as T from './three.js';
const L=8.5,base=.8;
export function museum({scene,player,questions,original,sihl,models,draw,unlock,shuffle}){
 const targets=[],land=[],stations=[],pins=[],lamps=[];
 let held=null,walking=false,returnTo,complete=false,checked=false,tip='',until=0,pulse=0;
 const status=()=>draw({held,walking,complete,tip,answered:stations.filter(s=>s.value!==null).length,right:stations.filter(s=>s.mark==='✓').length});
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
 const action=(obj,fn)=>{obj.userData.press=fn;targets.push(obj)};
 scene.add(new T.HemisphereLight(0xfff8eb,0xb8cfce,1.68));
 const key=new T.DirectionalLight(0xfff5d9,2);key.position.set(-5,6,2);scene.add(key);
 block(scene,17,.12,17,0x938776,0,-.074,0);
 for(let i=-8;i<=8;i++){block(scene,17,.004,.012,0x746b5d,0,-.01,i);block(scene,.012,.004,17,0x746b5d,i,-.01,0)}
 block(scene,17,.12,17,0xe9e2cf,0,5.65,0);
 const walls=[];
 for(let j=0;j<4;j++){
  const frame=group(scene);frame.rotation.y=-j*Math.PI/2;
  const wall=group(frame);wall.position.z=-L;walls.push(wall);
  block(wall,17,5.6,.12,0xe3e0cd,0,2.8,-.07);
  block(wall,17,.94,.07,0x174549,0,.47,0);
  block(wall,17,.08,.1,0x966b3d,0,.96,.025);
  block(wall,17,.2,.2,0x143839,0,4.7,0);
  text(wall,['N   /   KARTENSAAL','O   /   GEWÄSSER','S   /   VERKEHRSWEGE','W   /   GELÄNDE'][j],6,.54,0,3.96,.09);
  const track=block(wall,14,.09,.3,0x23383b,0,5,1.4);
  add(wall,new T.BoxGeometry(13.8,.05,.23),material(0xfff5cf,false),0,4.94,1.4)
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
   const [id,x,y,title]=q;g.drawImage(id===20?sihl:original[0][id],168,117,384,384);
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
   const x=w===0?-6.8+i*2.78:(i-(amount-1)/2)*(amount===6?2.68:3.1);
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
 block(scene,6.2,.66,6.2,0x26494a,0,.36,0);
 block(scene,6.22,.13,6.22,0xb78851,0,.733,0);
 for(let d=0;d<4;d++){
  const g=group(scene);g.rotation.y=-d*Math.PI/2;
  text(g,['NORD   ↑','OST','SÜD','WEST'][d],1.6,.29,0,.48,-3.115).rotation.y=Math.PI;
  text(g,['N','O','S','W'][d],.26,.25,0,base+.003,-3.04).rotation.x=-Math.PI/2
 }
 const fields=shuffle([...Array(9).keys()]);
 for(let i=0;i<9;i++){
  const x=(i%3-1)*2,z=(Math.floor(i/3)-1)*2,model=models[fields[i]];
  const tx=new T.CanvasTexture(model.contour);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
  const m=add(scene,model.geometry,new T.MeshStandardMaterial({map:tx,color:0xf2d39b,roughness:1}),x,base,z);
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
 action(cap,check);action(lbl,check);
 function check(){
  if(complete)return;
  held=null;checked=true;pulse=performance.now()+200;
  for(const s of stations){
   const good=s.hill?fields[s.value]===s.id:s.value===s.q[4];
   s.mark=s.value===null?'':good?'✓':'×';repaint(s)
  }
  drawPins();const right=stations.filter(s=>s.mark==='✓').length;
  if(right===21){complete=true;tip='';unlock();status()}else say(right+' / 21 richtig · Ergänze leere Felder und korrigiere die roten Kreuze.')
 }
 const down=new T.Raycaster(),axis=new T.Vector3(0,-1,0);
 function height(x,z){down.set(new T.Vector3(x,3,z),axis);return down.intersectObjects(land,false)[0]?.point.y??base}
 function leave(){if(!walking)return;player.copy(returnTo);walking=false;tip='';status()}
 scene.updateMatrixWorld(true);
 return {leave,drop(){if(held)take(held)},get walking(){return walking},
  interact(ray,right){
   scene.updateMatrixWorld(true);
   const h=ray.intersectObjects(right?land:targets,false).find(h=>h.object.parent.visible&&h.object.visible);
   if(!h||h.distance>5)return say('Geh etwas näher heran.');
   if(right){if(walking)return leave();returnTo=player.clone();walking=true;player.copy(h.point);player.y+=.14;tip='';status()}
   else h.object.userData.press(h)
  },
  move(x,z,yaw){
   if(walking){player.x=T.MathUtils.clamp(x,-2.99,2.99);player.z=T.MathUtils.clamp(z,-2.99,2.99);player.y=height(player.x,player.z)+.14}
   else{
    const free=(x,z)=>!(Math.abs(x)<3.34&&Math.abs(z)<3.34)&&Math.hypot(x-3.2,z-3.62)>.66;
    if(free(x,player.z))player.x=x;if(free(player.x,z))player.z=z
   }
   for(const {pin} of pins)pin.rotation.y=yaw;
   if(tip&&performance.now()>until){tip='';status()}
   cap.position.y=performance.now()<pulse?1.1:1.17;lbl.position.y=cap.position.y+.094
  }
 }
}
