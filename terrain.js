import * as T from './three.js';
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
 const graph=sheet();graph.translate(0,105);
 graph.strokeStyle='#c7c9bf';graph.lineWidth=1;
 for(let i=0;i<=14;i++){graph.beginPath();graph.moveTo(24,230-i*14);graph.lineTo(488,230-i*14);graph.stroke()}
 graph.beginPath();for(let i=0;i<=N;i++)graph.lineTo(24+464*i/N,230-h[N/2*(N+1)+i]*1.4);
 graph.lineTo(488,230);graph.lineTo(24,230);graph.fillStyle='#e0bd80';graph.fill();graph.strokeStyle='#663e20';graph.lineWidth=4;graph.stroke();
 graph.fillStyle='#223f40';graph.font='bold 24px system-ui';graph.fillText('W',23,267);graph.fillText('O',464,267);
 graph.font='20px system-ui';graph.fillText('500 m',225,267);
 return {geometry,contour,profile:graph.canvas}
}
export function models(){
 const list=reliefs.map((_,i)=>build(i));
 const gl=new T.WebGLRenderer({antialias:true});gl.setSize(S,S);
 const camera=new T.OrthographicCamera(-1.44,1.44,1.44,-1.44,.01,15);
 camera.position.set(1.6,3,5);camera.lookAt(0,.13,0);
 const scene=new T.Scene();scene.background=new T.Color('#fffdf4');
 const light=new T.DirectionalLight(0xfff7e3,2.4);light.position.set(-4,6,2);scene.add(light,new T.HemisphereLight(0xffffff,0xa68975,1.4));
 for(const m of list){
  const tex=new T.CanvasTexture(m.contour);tex.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshStandardMaterial({map:tex,color:0xe9cb95,roughness:1});
  const mesh=new T.Mesh(m.geometry,mat);scene.add(mesh);gl.render(scene,camera);
  const ctx=sheet();ctx.drawImage(gl.domElement,0,0);m.oblique=ctx.canvas;
  scene.remove(mesh);tex.dispose();mat.dispose()
 }
 gl.dispose();gl.forceContextLoss();return list
}
