import {THREE as T,packedImage} from './engine.js';
export {T};
export function mix(list){
 const a=[...list];
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export function canvas(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
export function tile(img,i){
 const c=canvas(320);c.drawImage(img,i%5*320,Math.floor(i/5)*320,320,320,0,0,320,320);return c.canvas
}
export function room(e,names,build){
 e.setMainTableVisible(false);e.interactionReach=5;
 e.camera.position.set(0,1.7,7.45);e.pitch=-.32;e.applyView();
 const ac=new AbortController(),hand=document.createElement('aside');
 hand.style.cssText='position:fixed;bottom:4%;left:2%;width:min(19vw,220px);padding:9px;background:#132d36;color:white;pointer-events:none;text-align:center;border-radius:8px;z-index:12;font:bold 14px system-ui';
 document.body.append(hand);hand.hidden=true;
 e.setCleanup(()=>{ac.abort();hand.remove()});
 function preview(img){
  hand.hidden=!img;
  if(img){const c=canvas(400,Math.round(400*img.height/img.width));c.drawImage(img,0,0,400,c.canvas.height);c.canvas.style.width='100%';hand.replaceChildren(c.canvas,'Q · Zurücklegen')}
 }
 e.setTask(1,'Bilder laden …');
 Promise.all(names.map(async name=>{
  const im=new Image(),url='./assets/museum/'+name+'.webp';im.src=packedImage(url)||url;await im.decode();return im
 })).then(images=>{
  if(ac.signal.aborted)return;
  build(images,preview,ac.signal);e.levelRoot.updateMatrixWorld(true)
 }).catch(err=>{if(!ac.signal.aborted){console.error(err);e.setTask(1,'Ladefehler · Raum zurücksetzen')}})
}
export function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
export function mesh(p,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);p.add(m);return m}
export const block=(p,w,h,d,color,...xyz)=>mesh(p,new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}),...xyz);
export function face(p,img,w,h,...xyz){
 const map=new T.Texture(img);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.needsUpdate=true;
 return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}),...xyz)
}
export function label(str,color='#16434b',w=768,h=160){
 const c=canvas(w,h);c.fillStyle=color;c.fillRect(0,0,w,h);c.fillStyle='white';c.font='bold '+Math.round(h*.54)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(str,w/2,h*.46,w*.91);return c.canvas
}
export function action(e,obj,fn){e.register(obj,{interactive:true,solid:false,onClick:fn})}
export function table(e,x,z,w,angle=0){
 const g=group(e.levelRoot,x,0,z);g.rotation.y=angle;
 block(g,w,.12,.92,0xad7545,0,.78,0);
 for(const a of [-1,1])for(const b of [-1,1])block(g,.1,.72,.1,0x263542,a*(w/2-.16),.36,b*.32);
 e.addFurniture(g,new T.Box3().setFromObject(g));return g
}
export function buzzer(e,x,z,press){
 const g=group(e.levelRoot,x,0,z);g.name='Prüfen';
 const cyl=(r,h,y,color)=>mesh(g,new T.CylinderGeometry(r,r,h,40),new T.MeshStandardMaterial({color}),0,y,0);
 cyl(.28,.09,.05,0x122531);cyl(.115,.88,.48,0xb0b9c2);cyl(.29,.13,.96,0x122531);cyl(.27,.035,1.04,0xffffff);
 const cap=mesh(g,new T.SphereGeometry(.235,36,16),new T.MeshStandardMaterial({color:0xff2518,emissive:0x850000}),0,1.05,0);cap.scale.y=.55;
 face(g,label('PRÜFEN'),.62,.15,0,.92,.295).rotation.x=-.42;
 e.addFurniture(g,new T.Box3().setFromObject(g));action(e,g,()=>{cap.scale.y=.22;setTimeout(()=>cap.scale.y=.55,170);press()});return g
}
// Karten bleiben bis zur Abgabe versetzbar. Q lässt den alten Standort bestehen.
export function collection(e,preview,signal,status){
 const items=[];let held=null;
 function take(s){if(held)held.group.visible=true;held=held===s?null:s;if(held)held.group.visible=false;preview(held?.img);status()}
 window.addEventListener('keydown',ev=>{if(ev.code==='KeyQ'&&held)take(null)},{signal});
 function add(img,pos,w,ratio,id){
  const g=group(e.levelRoot,...pos);g.name='Tafel '+id;
  const h=w*ratio;
  block(g,.027,.38,.027,0x624128,0,.18,0);
  const panel=group(g,0,.36+h/2,0);
  const rim=block(panel,w+.045,h+.045,.036,0x173946,0,0,0);
  const plate=face(panel,img,w,h,0,0,.02);
  const s={group:g,panel,img,plate,id,rim,placed:false};items.push(s);action(e,g,()=>take(s));return s
 }
 function place(p,value){
  if(!held)return;
  held.group.position.copy(p);held.placed=true;held.value=value;held.rim.material.color.setHex(0x173946);
  held.group.visible=true;held=null;preview(null);status()
 }
 function update(){for(const s of items)if(s.placed){s.group.rotation.y=e.yaw;s.panel.rotation.x=Math.min(0,e.pitch*.68)}}
 function check(ok){
  if(held)take(null);
  let n=0;for(const s of items)if(s.placed){const good=ok(s);if(good)n++;s.rim.material.color.setHex(good?0x10e572:0xff2014)}
  return n
 }
 return {get held(){return held},items,place,add,update,check,take}
}
