import {T,canvas,mesh} from './raum.js';

// Die Projektion interpoliert dieselben Dreiecke wie PlaneGeometry.
// Dadurch stimmen Gelände, Schummerung und Höhenlinien bis an den Kartenrand überein.
export function printTerrain(grid,nx,ny,w,h,step,colors,scale,shade,chart=false){
 const ctx=canvas(w,h),image=ctx.createImageData(w,h),data=image.data;
 const ink=chart?[129,66,24]:[51,37,26],lut=new Uint8ClampedArray(4096*3);
 for(let i=0;i<4096;i++){
  const t=scale(i/4095)* (colors.length-1),j=Math.min(colors.length-2,Math.floor(t));
  for(let k=0;k<3;k++)lut[i*3+k]=colors[j][k]+(t-j)*(colors[j+1][k]-colors[j][k])
 }
 let seed=23415,p=0;
 const dx=nx/w,dy=ny/h,stride=nx+1;
 for(let y=0;y<h;y++){
  const v=(y+.5)*dy,row=Math.floor(v),b=v-row;
  for(let x=0;x<w;x++){
   const u=(x+.5)*dx,col=Math.floor(u),a=u-col,i=row*stride+col;
   const l=grid[i],r=grid[i+1],s=grid[i+stride],q=grid[i+stride+1],first=a+b<=1;
   const gx=first?r-l:q-s,gy=first?s-l:q-r;
   const z=first?l+a*gx+b*gy:q+(a-1)*gx+(b-1)*gy;
   const band=Math.round(z/step),dist=Math.abs(z-step*band);
   const grad=Math.sqrt((gx*dx)**2+(gy*dy)**2);
   const radius=chart?(band%5===0?2.6:1.43):nx===269?(band%4===0?3:1.1):band%5===0?2.05:1.05;
   const line=chart&&z<.046?0:band>0&&grad>1e-6?(chart?.94:.79)*Math.max(0,Math.min(1,radius+.5-dist/grad)):0;
   const idx=Math.min(4095,Math.max(0,Math.round(z*4095)))*3;
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const grit=(seed/4294967296-.5)*12;
   const light=shade?1+Math.max(-.31,Math.min(.17,(gx+gy)*(chart?8:10))):1;
   for(let k=0;k<3;k++)data[p++]=(lut[idx+k]*light+grit)*(1-line)+ink[k]*line;
   data[p++]=255
  }
 }
 ctx.putImageData(image,0,0);return ctx.canvas
}
export function relief(root,grid,nx,ny,width,depth,rise,print){
 const geo=new T.PlaneGeometry(width,depth,nx,ny);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,.76+grid[i]*rise);
 geo.computeVertexNormals();
 const sun=new T.Vector3(-.45,.82,-.39).normalize(),v=new T.Vector3(),tones=new Float32Array(pos.count*3);
 for(let i=0;i<pos.count;i++){
  const value=.55+.51*Math.max(0,v.fromBufferAttribute(geo.attributes.normal,i).dot(sun));
  tones.fill(value,i*3,i*3+3)
 }
 geo.setAttribute('color',new T.BufferAttribute(tones,3));
 const map=new T.CanvasTexture(print);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return mesh(root,geo,new T.MeshBasicMaterial({map,vertexColors:true}))
}
