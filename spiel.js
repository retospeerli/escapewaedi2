import {museum} from './museum.js';
import {models} from './terrain.js';
let gallery,forms;
import * as T from './three.js';
const $=id=>document.getElementById(id),home=$('home'),view=$('view'),panel=$('panel'),paper=$('paper'),hud=$('hud'),tray=$('tray'),guide=$('guide');
const mixed=a=>{a=[...a];for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const packed=JSON.parse($('pack')?.textContent||'{}');
async function picture(name){const i=new Image();i.src=packed[name]||'./assets/'+name+'.webp';await i.decode();return i}
const range=n=>Array.from({length:n},(_,i)=>i);
let pts,tiles,titleImage,original,images,sihl,box=[2688348.4,1222771.9,2695848.4,1235271.9],width=30,depth=50;
function cut(img,x,y,w,h,size=320){let c=canvas(size);c.getContext('2d').drawImage(img,x,y,w,h,0,0,size,size);return c}
function hero(){
 const c=$('cover').getContext('2d');
 c.drawImage(titleImage,0,0,900,1250);
 c.save();c.beginPath();c.moveTo(0,1050);c.lineTo(900,230);c.lineTo(900,1250);c.lineTo(0,1250);c.clip();c.drawImage(images[1][12],0,180,1100,1100);c.restore();
 c.strokeStyle='#fff9dc';c.lineWidth=10;c.beginPath();c.moveTo(0,1050);c.lineTo(900,230);c.stroke();
 for(let i=0;i<2;i++){c.save();c.translate(305+i*312,478+i*230);c.rotate(i?.12:-.13);c.shadowColor='#0a201a99';c.shadowBlur=26;c.fillStyle='#fffdf4';c.fillRect(-197,-197,394,394);c.shadowBlur=0;c.drawImage(images[i][11],-180,-180,360,360);c.restore()}
}
async function init(){
 pts=packed.pts||await(await fetch('./orte.json')).json();
 const [map,air,river,...rest]=await Promise.all(['karte','luft','sihl',...range(12).map(i=>'t'+Math.floor(i/4)+i%4)].map(picture));
 titleImage=await picture("titel");sihl=river;tiles=rest;original=images=[map,air].map(img=>pts.map((_,i)=>cut(img,i%5*320,Math.floor(i/5)*320,320,320)));hero();
 $('start').disabled=false;$('start').textContent='Werkstatt betreten   →';
}
init().catch(e=>{$('start').textContent='Ladefehler · Bitte Seite neu laden';console.error(e)});
$('apply').onclick=async()=>{
 const msg=$('msg');let a,b;
 try{
 const bounds=$('bounds').value.split(/[,;\s]+/).map(Number),[w,s,e,n]=bounds;
 if(bounds.length!==4||!bounds.every(Number.isFinite)||!pts.every(([,x,y])=>x>=w+250&&x<=e-250&&y>=s+250&&y<=n-250))throw Error('Die Grenzen müssen alle 20 Quadrate vollständig enthalten.');
 if(!$('mapFile').files.length||!$('airFile').files.length)throw Error('Wähle beide Bilder aus.');
 $('start').disabled=true;msg.textContent='Bilder werden eingelesen …';
 a=await createImageBitmap($('mapFile').files[0]);b=await createImageBitmap($('airFile').files[0]);
 if([a,b].some(i=>Math.abs(i.width/i.height*(n-s)/(e-w)-1)>.012))throw Error('Seitenverhältnis und LV95-Grenzen passen nicht zusammen.');
 const pair=[a,b].map(i=>pts.map(([,x,y])=>cut(i,(x-w-250)/(e-w)*i.width,(n-y-250)/(n-s)*i.height,500/(e-w)*i.width,500/(n-s)*i.height)));
 const grid=range(12).map(j=>{const c=canvas(1440,1680);c.getContext('2d').drawImage(a,Math.floor(j/4)*a.width/3,(j%4)*a.height/4,a.width/3,a.height/4,0,0,1440,1680);return c});
 box=bounds;width=(e-w)/250;depth=(n-s)/250;tiles=grid;images=pair;hero();msg.textContent='Übernommen für Memory und Bodenkarte.';$('source').textContent='Eigenes Bildpaar';
 }catch(e){msg.textContent=e.message}finally{a?.close();b?.close();$('start').disabled=!pts}
};
let level=1,done=false,door,station,scene,camera,renderer,frame,top=false,zoom=1,panX=0,panZ=0,yaw=0,pitch=0,keys=new Set(),drag,markers=[],last=0;
const ray=new T.Raycaster(),player=new T.Vector3(),clamp=T.MathUtils.clamp;
const plane=(x,y,z,w,h,mat,angle=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);return m};
function print(img){const t=new T.CanvasTexture(img);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshBasicMaterial({map:t,side:T.DoubleSide})}
const paint=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
function label(text,bg='#154e49',fg='#fff8dc',w=1024,h=200){
 const c=canvas(w,h),g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.round(h*.5)+'px system-ui';g.fillText(text,w/2,h/2,w*.92);return print(c)
}
const titles=['','Signaturen','Kartenpaare','Bodenkarte'];
function clearScene(){
 scene?.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()});scene=new T.Scene();scene.background=new T.Color('#adc9c3');markers=[];
}
function room(k){
 clearScene();level=k;top=false;done=false;station=null;zoom=1;panX=panZ=yaw=0;pitch=k===3?-.83:0;player.set(0,1.7,k===3?depth/2-2:4);
 if(k===1){player.z=7.52;pitch=-.186}
 const x=k===1?8.5:k===3?width/2+1.6:6,z=k===1?8.5:k===3?depth/2+1.6:6;
 const floor=plane(0,-.012,0,x*2,z*2,paint('#887f6a'));floor.rotation.x=-Math.PI/2;
 for(let sign of [-1,1]){
  plane(0,3,z*sign,2*x,6,paint('#d6ded4'));
  plane(x*sign,3,0,2*z,6,paint('#97b4ad'),Math.PI/2);
  for(let h of [.25,4.4]){
   plane(0,h,(z-.02)*sign,2*x,.42,paint('#1d4c4a'));
   plane((x-.02)*sign,h,0,2*z,.42,paint('#1d4c4a'),Math.PI/2)
  }
  for(let i=-z+1;i<z;i+=2)plane((x-.03)*sign,2.35,i,.06,4,paint('#71958e'),Math.PI/2);
 }
 if(k===1){
  forms??=models();
  gallery=museum({scene,player,questions,original,sihl,models:forms,draw:drawGallery,unlock,shuffle:mixed});
 }else if(k===2){
  for(let i=-5;i<=5;i++)for(let j=0;j<2;j++){const m=plane(j?0:i,-.009,j?i:0,j?12:.012,j?.012:12,paint('#736b58'));m.rotation.x=-Math.PI/2}
  station=plane(-1.3,2,-z+.08,5.9,3.6,paint('#163d39'));
  plane(-1.3,3.31,-z+.12,5.6,.7,label('0'+k+'   /   '+titles[k].toUpperCase()));
  for(let j=0;j<2;j++)plane(-2.52+j*2.44,1.9,-z+.13,2,2,print((k===1?original:images)[j][11]));
  plane(-1.3,.58,-z+.14,4.7,.45,label('AUFGABE ÖFFNEN','#f3bb61','#173b38'));
  for(let j=0;j<4;j++)for(let t of [-1,1])plane(t*5.94,2,j*2.7-4,2.1,2.1,print(images[t===1?1:0][j+5]),-t*Math.PI/2);
 }else{
  tiles.forEach((img,i)=>{let m=plane((Math.floor(i/4)-1)*width/3,0,((i%4)-1.5)*depth/4,width/3,depth/4,print(img));m.rotation.x=-Math.PI/2});
  ['NORD','OST','SÜD','WEST'].forEach((s,i)=>plane([0,x-.1,0,-x+.1][i],3,[-z+.1,0,z-.1,0][i],5,1,label(s),-i*Math.PI/2));
 }
 const dx=k===1?6.68:k===3?5:3.7;
 door=plane(dx,1.5,-z+.15,2.1,3,paint('#24413f'));
 plane(dx,3.35,-z+.16,2.1,.48,label(k===3?'AUSGANG':'TÜR 0'+(k+1)));
 plane(dx+.7,1.4,-z+.18,.14,.46,paint('#ffbd53'));
 camera=new T.PerspectiveCamera(63,innerWidth/innerHeight,.025,400);
 guide.hidden=true;hud.hidden=false;renderHUD();resize();
}
function resize(){if(!renderer)return;renderer.setSize(innerWidth,innerHeight,false);updateView()}
function updateView(){
 if(top){
 const a=innerWidth/innerHeight,h=Math.max((depth+3)*1.19,(width+4)/a)/zoom;
 if(!camera.isOrthographicCamera)camera=new T.OrthographicCamera(-1,1,1,-1,.01,300);
 Object.assign(camera,{left:-h*a/2,right:h*a/2,top:h/2,bottom:-h/2});camera.position.set(panX,90,panZ);camera.rotation.set(-Math.PI/2,0,0);
 }else{
 if(!camera.isPerspectiveCamera)camera=new T.PerspectiveCamera(63,1,.025,400);
 camera.aspect=innerWidth/innerHeight;camera.position.copy(player);camera.rotation.set(pitch,yaw,0,'YXZ');
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 for(const m of markers){m.rotation.y=top?0:yaw;m.rotation.x=top?-Math.PI/2:0;m.rotation.order='YXZ'}
}
function animate(t){
 frame=requestAnimationFrame(animate);const dt=Math.min(.06,(t-last)/1000);last=t;
 if(!panel.hidden)return;
 const hit=(a,b)=>Number(keys.has(a)||keys.has(b)),f=hit('w','arrowup')-hit('s','arrowdown'),r=hit('d','arrowright')-hit('a','arrowleft'),step=dt*(level===1&&gallery.walking ? .44:keys.has('shift')?10:4.8)/Math.max(1,Math.hypot(f,r));
 if(top){panX=clamp(panX+r*step*2,-width/2,width/2);panZ=clamp(panZ-f*step*2,-depth/2,depth/2)}
 else{
 const x=level===1?8:level===3?width/2+1:5.5,z=level===1?8:level===3?depth/2+1:5.5;
 if(level===1){
  const nx=clamp(player.x+step*(r*Math.cos(yaw)-f*Math.sin(yaw)),-x,x);
  const nz=clamp(player.z-step*(f*Math.cos(yaw)+r*Math.sin(yaw)),-z,z);
  gallery.move(nx,nz,yaw);
  if(done&&player.z<-7.55&&Math.abs(player.x-door.position.x)<1)return advance();
 }else{
 player.x=clamp(player.x+step*(r*Math.cos(yaw)-f*Math.sin(yaw)),-x,x);
 player.z=clamp(player.z-step*(f*Math.cos(yaw)+r*Math.sin(yaw)),-z,z);
 if(done&&player.z<-z+.6&&Math.abs(player.x-door.position.x)<1.2)return advance();
 }}
 updateView();renderer.render(scene,camera)
}
function button(title,fn,style=''){
 const el=document.createElement('button');el.textContent=title;el.className=style;el.onclick=fn;return el
}
function modal(html,narrow=false){
 keys.clear();drag=null;paper.className=narrow?'narrow':'';paper.innerHTML=html;panel.hidden=false;panel.scrollTop=0
}
function close(){panel.hidden=true;paper.replaceChildren();keys.clear();renderHUD()}
function intro(){
 if(level===1){close();return}
 const text=['','','Finde zu jeder Karte das passende Luftbild. Die obere Reihe zeigt Karten, die untere Luftbilder. Beide zeigen jeweils 500 × 500 Meter mit Norden oben. Vier Runden mit fünf Paaren. Danach verbindest du Höhenlinien, Schrägansicht und Profil.','Setze die 20 Bildtafeln auf der Bodenkarte. Klicke jeweils dorthin, wo die Bildmitte liegt. Du kannst jede Tafel bis zur Prüfung versetzen. Ab zwölf Treffern mit höchstens 150 m Abstand öffnet sich die Tür.'];
 modal('<div class="tag">Raum 0'+level+' / 03</div><h2>'+titles[level]+'</h2><p>'+text[level]+'</p>'+(level===3?'<p>Gehe mit WASD. Ziehe die Maus zum Umsehen. Mit M wechselst du zur Draufsicht. Das Mausrad zoomt dort.</p>':''),true);
 paper.append(button(level===3?'Zur Bodenkarte':'Aufgabe starten',level===2?memory:close,'dark'))
}
let success=0,errors=0,moves=0;
function textDoor(){
 return plane(0,0,0,1.85,.62,label('WEITER  ↑','#0c7955'),0)
}
function unlock(){
 done=true;door.material.color.set('#119267');
 if(level===1){
  door.position.z-=.015;
  const panel=textDoor();panel.position.set(door.position.x,1.7,-8.25);
 }
 close();guide.hidden=true
}
function advance(){
 if(!done)return;
 if(level<3){document.exitPointerLock?.();room(level+1);intro();return}
 modal('<div class="tag">Wädenswil · Alle drei Türen offen</div><h2>Du bist draussen!</h2><p>Du hast zwölf Kartensignaturen entschlüsselt und alle zwanzig Bildpaare gefunden und neun Geländeformen aus drei Blickwinkeln erkannt.</p><p class="feedback">'+success+' von 20 Tafeln liegen höchstens 150 m vom Ziel entfernt.</p>',true);
 paper.append(button('Ergebnisse ansehen',results),button('Neu spielen',()=>location.reload(),'dark'))
}
let galleryState={};
function drawGallery(state){
 galleryState=state;
 const {held,walking,complete,tip,answered,right}=state;
 $('bar').textContent=complete?'Alle 21 richtig · Gehe durch die grüne Tür im Norden.':tip|| (held?'Karte '+held.letter+' · Klicke auf das passende Gelände.':answered===21?'21 / 21 bearbeitet · Drücke den roten Buzzer.':answered+' / 21 bearbeitet · '+(answered?'Signaturen und Reliefkarten':'Wähle eine Antwort an der Wand.'));
 tray.hidden=!held;
 if(held){tray.replaceChildren();const t=document.createElement('small');t.textContent='Karte '+held.letter+' · Norden oben';tray.append(t,cut(forms[held.id].contour,0,0,512,512));tray.append('Q · Zurücklegen')}
 const a=$('actions');a.replaceChildren();
 const hint=document.createElement('span');hint.style.fontSize='14px';hint.textContent=walking?'WASD · Leertaste zum Abspringen':document.pointerLockElement===view?'WASD · Rechtsklick aufs Modell · H für Hilfe':'Ins Bild klicken · WASD gehen · H für Hilfe';
 a.append(hint,button('Hilfe',()=>guide.hidden=!guide.hidden));
 guide.innerHTML='<b>Museum</b><br>Gehe zu den vier Wänden. Klicke bei grünen Tafeln auf die richtige Antwort. Nimm braune Karten mit und setze sie auf das passende Quadrat im Sand. Norden ist bei der Tür.<br><br>Rechtsklick auf den Sand zum Aufsteigen. Leertaste zum Absteigen. Eine belegte Stelle tauscht die Karten.<br><br>○ bearbeitet · ✓ richtig · × korrigieren<br>Drücke den roten Buzzer an der Südostecke. H schliesst diese Hilfe.'
}
function renderHUD(){
 $('aim').hidden=level!==1;
 if(level===1){drawGallery(galleryState.answered==null?{answered:0}:galleryState);return}
 $('bar').innerHTML='<strong>0'+level+' &nbsp; '+titles[level]+'</strong> '+(done?'Tür offen':level===3?placed.filter(Boolean).length+' / 20 Tafeln gesetzt':bonusStage?'Gelände-Memory':round*5+pairs.size+' / 20 Paare');
 const a=$('actions');a.replaceChildren();tray.hidden=level!==3;
 if(level<3&&!done)a.append(button('Aufgabe öffnen',memory,'accent'));
 if(level===3){
  showTile();
  a.append(button(top?'Begehen':'Draufsicht',toggleView));
  if(top)a.append(button('−',()=>scale(.71)),button('+',()=>scale(1.4)),button('Übersicht',()=>{zoom=1;panX=panZ=0}));
  if(!done)a.append(button(checked?'Auswertung':'Prüfen',checked?results:check,'accent'));
  else a.append(button('Auswertung',results))
 }
 if(done)a.append(button(level===3?'Ausgang':'Durch die Tür',advance,'accent'));
 a.append(button('Hilfe',()=>{guide.hidden=!guide.hidden}));
 guide.innerHTML='WASD oder Pfeiltasten zum Gehen. Ziehe die Maus zum Umsehen. Mit Shift gehst du schneller.'+(level===3?'<br><br>M für die Draufsicht. Ziehen zum Verschieben, Mausrad zum Zoomen. Klicke auf die Karte zum Setzen. Wähle eine Nummer zum Versetzen.':'<br><br>Klicke auf die Tafel oder öffne die Aufgabe unten.')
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
const deck=mixed(range(20));let round=0,pairs=new Set(),cards=[],up=[],open=false,waiting=false,lastName='';
function deal(){const five=deck.slice(round*5,round*5+5);cards=[...mixed(five),...mixed(five)];up=[];pairs.clear();lastName=''}
function memory(){
 if(bonusStage)return triple();
 if(!cards.length)deal();
 modal('<div class="row"><div class="tag">Kartenpaare · Runde '+(round+1)+' / 4</div><div id="options"></div></div><h2>Was gehört zusammen?</h2><p>Oben Karte, unten Luftbild. Wähle je eine Karte pro Reihe.</p><div class="cards" id="cards"></div><div class="row" style="margin-top:16px"><strong id="status"></strong><div id="next"></div></div>');
 $('options').append(button(open?'Verdecken':'Offen üben',()=>{open=!open;memory()}),button('Zum Raum',close));
 cards.forEach((id,i)=>{
  const found=pairs.has(id);
  const b=button('',()=>{
   if(!found)return turn(i);
   modal('<div class="tag">500 × 500 m</div><h2>'+pts[id][0]+'</h2><div id="pair" class="row"></div>');
   for(const sheet of images){const pic=cut(sheet[id],0,0,320,320);pic.style.width='48%';$('pair').append(pic)}
   paper.append(button('Zurück',memory,'dark'))
  });
  if(found||open||up.includes(i))b.append(images[+(i>=5)][id]);else b.textContent=i<5?String.fromCharCode(65+i):i-4;
  if(up.includes(i))b.className='chosen';
  if(found){b.style.borderColor='#429359';b.dataset.pair='1'}b.ariaLabel=(i<5?'Karte ':'Luftbild ')+(i%5+1);$('cards').append(b)
 });
 $('status').textContent=waiting?'Diese Ausschnitte zeigen verschiedene Orte.':lastName||pairs.size+' / 5 Paare';
 if(waiting)$('next').append(button('Noch einmal',()=>{up=[];waiting=false;lastName='';memory()},'dark'));
 if(pairs.size===5)$('next').append(button(round===3?'Gelände-Memory':'Nächste Runde',()=>{if(round===3){bonusStage=true;return triple()}round++;deal();memory()},'dark'))
}
function turn(i){
 if(waiting)return;
 if(!up.length||Math.floor(up[0]/5)===Math.floor(i/5)){up=up[0]===i?[]:[i];lastName='';return memory()}
 up.push(i);moves++;
 if(cards[up[0]]===cards[i]){pairs.add(cards[i]);lastName='✓ '+pts[cards[i]][0];up=[]}else waiting=true;
 memory()
}
let bonusStage=false,stage=0,triples=[],choice=[null,null,null],matched=new Set();
const hills=mixed(range(9));
function triple(){
 if(!triples.length){
  const ids=hills.slice(stage*3,stage*3+3);
  triples=[mixed(ids),mixed(ids),mixed(ids)];choice=[null,null,null];matched.clear()
 }
 modal('<div class="row"><div class="tag">Gelände · '+(stage+1)+' / 3</div><button id="back">Zum Raum</button></div><h2>Welches Gelände passt?</h2><p>Wähle je ein Bild pro Reihe. Das Profil verläuft von West nach Ost durch die Mitte.</p><div id="tri"></div><div class="row"><strong id="report"></strong><div id="next"></div></div>');
 $('back').onclick=close;
 const full=choice.every(v=>v!==null),ok=full&&choice.every(v=>v===choice[0]);
 if(ok)matched.add(choice[0]);
 triples.forEach((ids,row)=>{
  const line=document.createElement('div');line.className='tri';line.innerHTML='<strong>'+['Höhenlinien','Schrägansicht','Höhenprofil'][row]+'</strong>';
  ids.forEach(id=>{
   const b=button('',()=>{choice[row]=id;triple()});b.append(cut(forms[id][['contour','oblique','profile'][row]],0,0,512,512,360));
   b.disabled=matched.has(id)||full;
   if(matched.has(id))b.className='hit';
   else if(choice[row]===id)b.className='chosen';
   line.append(b)
  });$('tri').append(line)
 });
 $('report').textContent=full?(ok?'Das passt!':'Vergleiche Gipfelzahl und Sattelhöhen nochmals.'):'';
 if(full)$('next').append(button(matched.size===3?stage===2?'Tür öffnen':'Nächste Gruppe':ok?'Weiter':'Noch einmal',()=>{
  if(matched.size===3){if(stage===2){bonusStage=false;unlock();return}stage++;triples=[]}
  choice=[null,null,null];triple()
 },'dark'))
}
const sequence=mixed(range(20)),types=mixed(range(20).map(i=>+(i<10))),placed=Array(20).fill(null);
let current=0,checked=false;
const xy=([,e,n])=>new T.Vector3((e-(box[0]+box[2])/2)/250,0,((box[1]+box[3])/2-n)/250);
const target=i=>xy(pts[sequence[i]]),dist=i=>placed[i]?Math.round(placed[i].distanceTo(target(i))*250):Infinity;
function showTile(){
 const i=current,id=sequence[i];
 tray.innerHTML='<div><small>'+(types[i]?'Luftbild':'Karte')+' · '+(i+1)+'/20</small></div>';
 const image=images[types[i]][id];image.onclick=null;
 const pic=cut(image,0,0,320,320);pic.title='Vergrössern';pic.style.cursor='zoom-in';
 pic.onclick=()=>{modal('<h2>500 × 500 m</h2>',true);const c=cut(pic,0,0,320,320);c.style.width='100%';paper.append(c,button('Zurück',close))};
 tray.append(pic);
 const nav=document.createElement('div');
 nav.append(button('‹',()=>pick(i+19)),button('Alle 20',overview),button('›',()=>pick(i+1)));tray.append(nav);
 const note=document.createElement('p');note.style='font-size:14px;margin:10px 0 0';
 note.textContent=checked?pts[id][0]+' · '+dist(i)+' m':placed[i]?'Klick zum Versetzen':'Setze die Bildmitte.';
 tray.append(note);
 if(checked&&!done)tray.append(button('Verbessern',retry))
}
function pick(i){current=i%20;drawSigns();renderHUD()}
function overview(){
 modal('<div class="row"><h2>Tafel auswählen</h2><button id="back">Zurück</button></div><div class="cards" id="cards" style="max-width:min(100%,90vh)"></div>');
 $('back').onclick=close;
 sequence.forEach((id,i)=>{
  const b=button('',()=>{close();pick(i);if(placed[i]&&top){panX=placed[i].x;panZ=placed[i].z}});b.style.position='relative';
  b.append(cut(images[types[i]][id],0,0,320,320));let num=document.createElement('small');num.textContent=(i+1)+(placed[i]?' ✓':'');num.style='position:absolute;left:0;top:0;background:#123b39;color:white;padding:4px';
  b.append(num);if(i===current)b.className='chosen';$('cards').append(b)
 })
}
function drawSigns(){
 markers.forEach(m=>{scene.remove(m);m.geometry.dispose();m.material.map?.dispose();m.material.dispose()});markers=[];
 const add=(x,y,z,w,h,mat)=>{const m=plane(x,y,z,w,h,mat);markers.push(m);return m};
 placed.forEach((p,i)=>{
  if(!p)return;
  const chosen=i===current,c=canvas(384,448),g=c.getContext('2d');
  g.fillStyle=checked?(dist(i)<=150?'#168047':'#bf4325'):chosen?'#ed9d2f':'#173f43';g.fillRect(0,0,384,448);g.drawImage(images[types[i]][sequence[i]],12,12,360,360);g.fillStyle='white';g.textAlign='center';g.font='bold 52px system-ui';g.fillText(String(i+1),192,429);
  if(!top)add(p.x,.23,p.z,.035,.46,paint('#30302d'));
  const size=top?(chosen?1.55:1.1):.76;
  add(p.x,top?.07:.45+size*.58,p.z,size,size*7/6,print(c))
 });
 if(checked){
  const p=target(current),start=placed[current];
  if(start&&dist(current)>50){
   const count=Math.min(90,Math.ceil(start.distanceTo(p)/.26));
   for(let i=0;i<count;i++){
    const dot=start.clone().lerp(p,i/count);
    add(dot.x,.055,dot.z,.095,.095,paint('#993912'))
   }
  }
  add(p.x,top?.13:1.7,p.z,2.3,.54,label('ZIEL · '+dist(current)+' m','#046747'));
  if(!top)add(p.x,.84,p.z,.04,1.68,paint('#0c573e'))
 }
}
function toggleView(){top=!top;drawSigns();renderHUD()}
function scale(f){zoom=clamp(zoom*f,1,20);if(zoom===1)panX=panZ=0}
function put(p){
 if(checked||done)return;
 placed[current]=p.clone();placed[current].y=0;
 const i=placed.findIndex((v,i)=>!v&&i>current);const next=i<0?placed.indexOf(null):i;
 pick(next<0?current:next)
}
function check(){
 if(placed.includes(null)){current=placed.indexOf(null);renderHUD();guide.hidden=false;guide.textContent='Setze zuerst alle 20 Tafeln. Die nächste freie Tafel ist ausgewählt.';return}
 checked=true;success=sequence.filter((_,i)=>dist(i)<=150).length;
 if(success>=12)unlock();
 drawSigns();renderHUD();results()
}
function retry(){checked=false;drawSigns();close()}
function results(){
 modal('<div class="tag">Bodenkarte · Auswertung</div><h2>'+success+' / 20 Treffer</h2><p>'+(done?'Die Tür ist offen.':'Du brauchst zwölf Treffer. Du kannst deine Tafeln noch versetzen.')+' Wähle einen Ort, um sein Ziel auf der Karte zu sehen.</p><div class="row" id="menu"></div><table id="list"></table>');
 $('menu').append(button('Zur Karte',close),button(done?'Zum Ausgang':'Verbessern',done?advance:retry,'dark'));
 sequence.forEach((id,i)=>{
  const row=$('list').insertRow();row.insertCell().textContent=i+1;
  row.insertCell().append(button(pts[id][0],()=>{close();top=true;zoom=1;panX=panZ=0;pick(i)}));
  const t=row.insertCell();t.textContent=(dist(i)<=150?'✓ ':'')+dist(i)+' m';t.style.color=dist(i)<=150?'#076543':'#a03e21'
 })
}
function click(e){
 updateView();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);
 if(level!==1&&done&&ray.intersectObject(door).length)return advance();
 if(level===1){gallery.interact(ray,false);return}
 if(level!==3){if(!done&&ray.intersectObject(station).length)(memory)();return}
 const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
 if(p&&Math.abs(p.x)<=width/2&&Math.abs(p.z)<=depth/2)put(p)
}
function aim(right=false){
 updateView();ray.setFromCamera(new T.Vector2(0,0),camera);

 gallery.interact(ray,right)
}
view.oncontextmenu=e=>e.preventDefault();
document.addEventListener('pointerlockchange',()=>{
 keys.clear();if(level!==1||!gallery)return;
 if(!document.pointerLockElement)gallery.leave();
 renderHUD()
});
document.addEventListener('mousemove',e=>{
 if(level!==1||document.pointerLockElement!==view)return;
 if(Math.abs(e.movementX)>240||Math.abs(e.movementY)>240)return;
 yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0022,-1.545,1.545)
});
let fallback=false;
document.addEventListener('pointerlockerror',()=>{fallback=true});
view.onpointerdown=e=>{
 if(level===1){
  if(document.pointerLockElement===view){if(e.button===0||e.button===2)aim(e.button===2);return}
  if(e.button===2){updateView();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);gallery.interact(ray,true);return}
  if(!fallback&&view.requestPointerLock&&e.pointerType!=='touch'){try{view.requestPointerLock()?.catch(()=>fallback=true)}catch{fallback=true}return}
 }
if(e.button!==0)return;view.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,s:0}};
view.onpointermove=e=>{
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.s+=Math.abs(dx)+Math.abs(dy);
 if(top){const unit=Math.max((depth+3)*1.19,(width+4)*innerHeight/innerWidth)/zoom/innerHeight;panX=clamp(panX-dx*unit,-width/2,width/2);panZ=clamp(panZ-dy*unit,-depth/2,depth/2)}
 else{yaw-=dx*.005;pitch=clamp(pitch-dy*.005,-1.55,1.34)}
};
view.onpointerup=e=>{if(drag&&drag.s<6)click(e);drag=null};view.onpointercancel=()=>drag=null;
view.onwheel=e=>{if(top){e.preventDefault();scale(e.deltaY<0?1.22:.82)}};
window.onkeydown=e=>{
 if(!home.hidden||!panel.hidden)return;
 const k=e.key.toLowerCase();keys.add(k);
 if(level===1){
  if(k==='h'&&!e.repeat)guide.hidden=!guide.hidden;
  if(k==='q')gallery.drop();
  if([' ','r','escape'].includes(k)){e.preventDefault();gallery.leave()}
 }
 if(k.startsWith('arrow'))e.preventDefault();
 if(!e.repeat&&level===3&&k==='m')toggleView();
};
window.onkeyup=e=>keys.delete(e.key.toLowerCase());window.onblur=()=>keys.clear();window.onresize=resize;
$('start').onclick=()=>{
 try{
 renderer=new T.WebGLRenderer({canvas:view,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 home.hidden=true;room(1);intro();frame=requestAnimationFrame(animate)
 }catch(e){home.hidden=false;$('start').textContent='WebGL 2 prüfen und neu starten';console.error(e)}
};
