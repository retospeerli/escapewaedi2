import {T,canvas,mesh} from './raum.js';
import {rects,heights} from './raster.js';
export const width=8.1,depth=width*165/269;
export function landscape(root,scan){
 const geo=new T.PlaneGeometry(width,depth,269,165);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position;
 const palette=['#0453aa','#18a2df','#42bcdd','#178f59','#87c952','#e4e889','#f6c264','#ef7936','#bf3326','#883334','#ffe9e3'].map(c=>new T.Color(c));
 const c=canvas(2690,1650);
 for(let i=0;i<pos.count;i++){
  const v=heights[i]/53;
  pos.setY(i,.76+v*.158);
  const p=Math.min(9.999,v<1?v*4.0:4.0+(v-1)*1.66),k=Math.floor(p);
  c.fillStyle=palette[k].clone().lerp(palette[k+1],p-k).getStyle();
  c.fillRect(i%270*10-5,Math.floor(i/270)*10-5,10,10)
 }
 geo.computeVertexNormals();
 const light=new T.Vector3(-.45,.82,-.39).normalize(),v=new T.Vector3();
 const tones=new Float32Array(pos.count*3);
 for(let i=0;i<pos.count;i++){
  const brightness=.55+.51*Math.max(0,v.fromBufferAttribute(geo.attributes.normal,i).dot(light));
  tones.fill(brightness,i*3,i*3+3)
 }
 geo.setAttribute('color',new T.BufferAttribute(tones,3));
 // Original-Linien deckungsgleich zum erfassten Höhenraster.
 c.globalCompositeOperation='multiply';c.globalAlpha=.85;
 for(const [x,y,u,v] of rects)c.drawImage(scan,x,y+2,80,43,u*10-5,v*10+15,800,430);
 const map=new T.CanvasTexture(c.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return mesh(root,geo,new T.MeshBasicMaterial({map,vertexColors:true}))
}
export function field(p){
 const x=(p.x/width+.5)*269,z=(p.z/depth+.5)*165;
 return rects.findIndex(([a,b,u,v])=>x>=u&&x<u+78&&z>=v&&z<v+46)
}
export function card(scan,i){
 const [x,y]=rects[i],c=canvas(780,560);
 c.fillStyle='#fff';c.fillRect(0,0,780,560);c.drawImage(scan,x,y+2,80,43,0,18,780,419);
 c.fillStyle='#143d42';c.fillRect(0,460,780,100);c.fillStyle='white';c.font='bold 72px system-ui';c.textAlign='center';c.fillText(String.fromCharCode(65+i),390,535);return c.canvas
}
