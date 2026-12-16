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
 [15,53,79,'Was zeigen die eng benachbarten braunen Linien?','Steiler Hang','Eine Ebene|Eine Bahnlinie','Höhenlinien verbinden Punkte gleicher Höhe. Je enger sie liegen, desto steiler ist der Hang.'],
 [8,24,58,'Was bedeutet die schwarze Zahl 616 beim Punkt?','Höhe in Metern über Meer','Strassennummer|Distanz zum See','Eine Höhenkote gibt die Höhe eines bestimmten Punktes an.']
];
import {T,room,group,block,face,label,canvas,tile,table,buzzer,action,mix} from './raum.js';
export const TITLE='Kartenzeichen';
export const INSTRUCTIONS='Nimm ein Begriffsschild von der Tischinsel. Auf jeder Seite stehen sechs Schilder. Hänge es mit einem Klick an das passende Wandbild. Du kannst Schilder tauschen oder mit Q zurücklegen. Prüfe am roten Buzzer auf der Tischinsel.';
export function buildLevel(e){
 e.installWallMap();
 room(e,['karte','sihl'],([map,sihl],preview,signal)=>{
  const slots=[],signs=[];
  let held=null;
  const status=()=>e.setTask(1,held?'Ordne «'+held.name+'» einem Bild zu.':signs.every(s=>s.slot)?'Drücke den roten Buzzer.':signs.filter(s=>s.slot).length+' / 12 Schilder zugeordnet');
  function paint(s,mark=s.sign?'○':''){
   const c=s.ctx;c.fillStyle='#fffdf4';c.fillRect(0,0,600,700);
   const [id,x,y,title]=questions[s.id];
   c.drawImage(id===20?sihl:tile(map,id),50,86,500,500);
   for(const [color,w] of [['white',10],['#c53220',5]]){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(50+x*5,86+y*5,47,0,Math.PI*2);c.stroke()
   }
   c.fillStyle='#144346';c.fillRect(0,0,600,74);c.fillStyle='white';c.font='bold 34px system-ui';c.fillText('SIGNATUR   /   '+(s.id+1),28,49);
   c.fillRect(526,8,56,56);c.fillStyle=mark==='✓'?'#067c39':mark==='×'?'#ce291d':'#124653';c.font='bold 58px system-ui';c.fillText(mark,529,56);
   c.fillStyle='#152f39';c.font='bold 25px system-ui';c.fillText(title,18,644,565);s.image.material.map.needsUpdate=true
  }
  function take(sign){
   if(held)held.g.visible=true;
   held=sign;preview(held?.img);if(held)held.g.visible=false;status()
  }
  function mount(sign,slot){
   sign.slot=slot;
   if(slot){slot.sign=sign;paint(slot);sign.g.position.copy(slot.mount);sign.g.rotation.y=slot.angle}
   else{sign.g.position.copy(sign.home);sign.g.rotation.y=sign.homeYaw}
  }
  function assign(slot){
   if(!held){if(slot.sign)take(slot.sign);return}
   const old=held.slot,other=slot.sign;
   if(old){old.sign=null;paint(old)}
   if(other&&other!==held)mount(other,old);
   mount(held,slot);take(null)
  }
  window.addEventListener('keydown',ev=>{if(ev.code==='KeyQ')take(null)},{signal});
  for(let i=0;i<12;i++){
   // West, Süd, Ost. Der Norden bleibt den Wandstationen und der Tür vorbehalten.
   const angle=[Math.PI/2,Math.PI,-Math.PI/2][Math.floor(i/4)];
   const wall=group(e.levelRoot);wall.rotation.y=angle;
   const g=group(wall,(i%4-1.5)*3.8,2.1,-8.34);
   block(g,1.92,2.24,.09,0x764928);
   block(g,1.94,.39,.09,0x162f37,0,-1.34,0);
   const ctx=canvas(600,700),image=face(g,ctx.canvas,1.84,2.15,0,0,.05);
   const s={id:i,angle,ctx,image,mount:g.localToWorld(new T.Vector3(0,-1.34,.11))};
   slots.push(s);paint(s);action(e,g,()=>assign(s))
  }
  // Zwei bündige Tische. Der Prüftaster liegt innerhalb des Tischgrundrisses.
  for(const side of [-1,1])table(e,0,side*.46,7);
  mix(questions.map((_,i)=>i)).forEach((id,j)=>{
   const side=j<6?1:-1,front=j%6<3;
   const x=(j%3-1)*2.05-.35,z=side*(front?.77:.2),y=front?1.06:1.52;
   const g=group(e.levelRoot,x,y,z),name=questions[id][4],img=label(name);
   g.rotation.y=side===1?0:Math.PI;
   block(g,1.85,.37,.055,0xbe9159);face(g,img,1.8,.33,0,0,.03);
   block(e.levelRoot,.04,y-.84,.04,0x735033,x,(y+.84)/2,z);
   const s={id,g,img,name,home:g.position.clone(),homeYaw:g.rotation.y};signs.push(s);
   action(e,g,()=>held&&s.slot?assign(s.slot):take(s))
  });
  const button=buzzer(e,3.06,0,()=>{
   take(null);let n=0;
   for(const s of slots){const ok=s.sign?.id===s.id;if(ok)n++;paint(s,!s.sign?'':ok?'✓':'×')}
   if(n===12)e.completeLevel();else e.setTask(1,n+' / 12 richtig · Ergänze oder tausche Schilder.')
  });
  button.rotation.y=Math.PI/2;
  status()
 })
}
