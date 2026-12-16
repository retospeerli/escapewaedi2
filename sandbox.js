import {canvas} from './raum.js';
import {printTerrain,relief} from './terrain.js';
import {rects,heights} from './raster.js';
export const width=8.1,depth=width*165/269;
export function landscape(root){
 const grid=Float32Array.from(heights,z=>z/265);
 const palette=[[4,69,153],[17,141,215],[65,196,218],[20,140,79],[132,196,78],[231,228,134],[247,184,94],[232,104,49],[185,50,35],[133,45,47],[255,244,229]];
 const texture=printTerrain(grid,269,165,4096,2512,.2,palette,t=>t<.2?2*t:.4+(t-.2)*.75,false);
 return relief(root,grid,269,165,width,depth,.79,texture)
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
