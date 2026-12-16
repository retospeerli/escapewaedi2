import {canvas} from './raum.js';
import {printTerrain,relief} from './terrain.js';
import {rects,heights} from './raster.js';
export const width=8.1,depth=width*165/269;
export const sandColors=[[15,93,161],[56,173,212],[138,210,190],[68,147,87],[135,181,90],[203,207,124],[238,198,132],[204,135,84],[155,86,55],[128,84,66],[182,166,151],[255,253,242]];
export function landscape(root){
 const grid=Float32Array.from(heights,z=>z/265);
 const texture=printTerrain(grid,269,165,4096,2512,.05,sandColors,t=>Math.sqrt(t),true);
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
