import * as T from 'three';
// Jedem Feld entsprechen 500 Meter. A–I sind neun didaktische Modelle.
// Gipfel: Ostverschiebung, Halbachsen, Höhe, Formexponent, optional Ost-/Westflanke.
const reliefs=[
 [[-57,170,130,100,1.45,268]],
 [[-110,113,123,117,1.65],[101,109,95,84,1.8],[0,212,103,34,2]],
 [[-140,79,86,61,2],[0,93,100,111,1.5],[139,81,73,51,2],[0,230,120,32,2]],
 [[0,209,138,91,3.2]],
 [[-115,93,95,69,1.35],[96,137,118,115,2.2],[0,224,100,46,2]],
 [[-108,118,125,100,2,57],[138,84,88,123,1.25]],
 [[-154,67,68,78,2],[-15,112,108,130,1.5],[151,68,71,86,1.6],[0,231,97,28,2]],
 [[-130,85,71,80,2],[0,64,66,59,1.3],[124,95,100,113,2.7],[0,229,138,47,2]],
 [[-130,88,113,74,3],[-5,90,98,72,3],[-72,155,110,58,3],[150,80,83,125,1.6]]
];
const N=128,S=512;
function sample(id,x,z){
 let h=0;
 for(const [cx,r,d,a,b,right=r] of reliefs[id]){
  const u=(x-cx)/(x>cx?right:r),v=z/d;
  h=Math.max(h,a*(1-Math.pow(Math.hypot(u,v),b)));
 }
 return h;
}
function sheet(){
 const c=document.createElement('canvas');c.width=c.height=S;
 const g=c.getContext('2d');g.fillStyle='#fffdf4';g.fillRect(0,0,S,S);return g
}
function build(id){
 const geometry=new T.PlaneGeometry(2,2,N,N);geometry.rotateX(-Math.PI/2);
 const a=geometry.attributes.position,h=new Float32Array(a.count);
 for(let i=0;i<a.count;i++){h[i]=sample(id,a.getX(i)*250,a.getZ(i)*250);a.setY(i,h[i]/250)}
 geometry.computeVertexNormals();
 const g=sheet(),idx=geometry.index.array;
 // Exakte Schnitte der gerenderten Dreiecke mit horizontalen Ebenen.
 for(let level=10;level<=130;level+=10){
  g.beginPath();g.lineWidth=level%50===0?2.9:1.7;g.strokeStyle='#925625';
  for(let k=0;k<idx.length;k+=3){
   let first=true;
   for(let j=0;j<3;j++){
    const p=idx[k+j],q=idx[k+(j+1)%3];
    if((h[p]<level)===(h[q]<level))continue;
    const t=(level-h[p])/(h[q]-h[p]);
    const x=(1+a.getX(p)+(a.getX(q)-a.getX(p))*t)*S/2,z=(1+a.getZ(p)+(a.getZ(q)-a.getZ(p))*t)*S/2;
    if(first)g.moveTo(x,z);else g.lineTo(x,z);first=false
   }
  }
  g.stroke()
 }
 // Felsstriche in Fallrichtung an besonders steilen Flanken
 g.strokeStyle='#423e39';g.lineWidth=1.65;
 for(let j=2;j<N-2;j+=2)for(let i=2;i<N-2;i+=2){
  const k=j*(N+1)+i;
  const dx=(h[k-1]-h[k+1])*N/1000,dz=(h[k-N-1]-h[k+N+1])*N/1000;
  const slope=Math.hypot(dx,dz);if(slope<1.52)continue;
  const x=i*4+Math.sin(k)*2,y=j*4+Math.cos(k)*2,u=dx/slope,v=dz/slope,l=5+2*Math.sin(2*k);
  g.beginPath();g.moveTo(x-u*3-v*2,y-v*3+u*2);g.lineTo(x-u*3,y-v*3);g.lineTo(x+u*l,y+v*l);g.stroke()
 }
 const contour=g.canvas;
 return {geometry,contour};
}
export function buildHills(){return reliefs.map((_,i)=>build(i))}
