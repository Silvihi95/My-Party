'use strict';
const $=id=>document.getElementById(id), key='my-eclipse-v1';
const newState = () => ({room:0,open:0,items:[],flags:{},log:[],end:''});
let state=newState();try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&Array.isArray(saved.items)&&Array.isArray(saved.log)&&saved.flags&&Number.isInteger(saved.room)&&saved.room>=0&&saved.room<5)state=saved}catch{}let selected='',enabled=false,voice=true,vol=.16,speechVol=.8,ctx,bus,timer,step=0,marks=false;
const rooms=['Sicherheitsschleuse','Forschungsbüro','Technikraum','Versuchslabor','Kontrollzentrum'];const save=()=>{if (online) return;try{localStorage.setItem(key,JSON.stringify(state))}catch{}};
const voiceFiles={"Spind A-12 ist offen. Zwischen einer Jacke und einem Helm liegt eine Zugangskarte.": "voices/7a3766667d8da7a5.mp3", "Zutritt bereits freigegeben.": "voices/cef1abde192f0780.mp3", "Identität bestätigt. Forschungssektor freigegeben.": "voices/5a055503be9c64a1.mp3", "Das Lesegerät verlangt eine Zugangskarte.": "voices/c4af15fc349ce3e5.mp3", "Die Tür ist magnetisch verriegelt.": "voices/24cabff56d31b114.mp3", "Hier ist Voss. Wenn Sie mich hören: Vertrauen Sie nicht der automatischen Abschaltung. Suchen Sie meine Aufzeichnungen.": "voices/2c28ae8b5a57d37d.mp3", "Im Schrank liegt ein tragbares Steuermodul. Auf dem Etikett steht: Hilfsbus.": "voices/9f2978a3359cc755.mp3", "Voss hat notiert: Der Hilfsbus braucht zuerst Kühlung, dann Synchronisation, zuletzt Freigabe. Die Hauptanlage darf dabei nicht neu gestartet werden.": "voices/9fe8158c73b183b7.mp3", "Das Archiv zeigt einen manuell erzwungenen Versuchsbeginn. Voss hatte die Freigabe ausdrücklich verweigert. Der Technikraum ist jetzt zugänglich.": "voices/ae5a124e948f6f57.mp3", "Die Versuchskammer enthält kein gewöhnliches Energieprojekt. Die Bezeichnung ECLIPSE-07 wurde aus dem öffentlichen Bericht entfernt.": "voices/f6b9b74f2855bc47.mp3", "Das Modul ist eingerastet.": "voices/6226a146f8979a37.mp3", "Hilfsbus verfügbar. Die Steuerung kann jetzt konfiguriert werden.": "voices/245428237c4b3b95.mp3", "Ein leerer Schacht für das Hilfsbus-Modul.": "voices/9bc2c3eb995cc8c0.mp3", "Keine Verbindung zum Hilfsbus.": "voices/a341c72c21f6c83c.mp3", "Hilfsbus stabil.": "voices/6194152bbcd1309a.mp3", "Hilfsbus stabil. Versuchslabor entriegelt.": "voices/1ba78cb24751c74f.mp3", "Reihenfolge abgelehnt. Die Schutzschaltung setzt die Eingabe zurück.": "voices/c71ae2f8554364d0.mp3", "Der Kühlkreis ist vom Hauptsystem getrennt. Das erklärt den Hinweis auf dem Schreibtisch.": "voices/45ddd9e7b1a371f9.mp3", "Die Messungen zeigen ein wiederkehrendes Antwortmuster. Das Signal reagiert auf die Versuche, es abzuschalten.": "voices/58a471fd87b93e16.mp3", "Das Licht reagiert auf deine Nähe. Ein tiefer Ton verändert sich. Es wirkt weniger wie eine Maschine als wie eine Antwort.": "voices/5dfda7c3bd0503a1.mp3", "Der Schrank verlangt eine bestätigte Analyse der Kammer.": "voices/ac6a2530505aa506.mp3", "Analyse abgeschlossen. Das Messprotokoll ermöglicht den Zugriff auf das Kontrollzentrum.": "voices/70942619db1cf01f.mp3", "Das Messprotokoll wurde entnommen.": "voices/66c68216e3e6e68f.mp3", "Voss hier. Die Kammer reagiert auf uns. Wenn Sie die Daten sichern, können wir beweisen, was Kern getan hat. Sie müssen die Verbindung aber stabilisieren.": "voices/430fbb3982554e03.mp3", "Messprotokoll geladen. Zwei Schutzprogramme stehen bereit.": "voices/3e6e30d95e8ee396.mp3", "Für die Entscheidung fehlt das Messprotokoll.": "voices/d91da2ccc103c912.mp3", "Zwei Schutzprogramme stehen bereit.": "voices/4859fb76dc82b1a5.mp3", "Stabilisierung nicht freigegeben. Beweissicherung und Funkfreigabe fehlen.": "voices/746c52fbcc46773d.mp3", "Die ursprüngliche Freigabe und Voss’ Widerspruch sind gesichert. Kern hat die Sicherheitssperre bewusst umgangen.": "voices/3d8b5fb7ae2e2833.mp3", "Die Telemetrie zeigt, dass die Reaktion nicht aggressiv ist. Der Ausschlag folgt dem Schutzsignal.": "voices/f011e932e53224f8.mp3", "Sie sind in Sektor eins. Eine kritische Abweichung wurde festgestellt. Die Schleuse bleibt verriegelt.": "voices/717333c0db3a5f96.mp3", "Die Schleuse fällt ins Schloss. Ein schwaches Funksignal dringt durch die Stille.": "voices/b2a68fff0b47a73f.mp3", "Auf dem Schreibtisch liegt eine hastig verlassene Akte.": "voices/ac57299d04639b45.mp3", "Ein dumpfes Brummen erfüllt den Raum. Die Anlage wartet auf ein Steuermodul.": "voices/672eb988bb6c259c.mp3", "Hinter dem Glas pulsiert ein fremdartiges Licht.": "voices/595f804ee8e13b04.mp3", "Die letzte Entscheidung liegt vor dir.": "voices/2af8f23200ec8a47.mp3", "MISSION ERFOLGREICH. Die Kammer ist stabil, die Beweise sind gesichert. Voss antwortet: Wir haben es geschafft. Jetzt wird die Wahrheit ans Licht kommen.": "voices/1066c724a1f10665.mp3", "MISSION BEENDET. Das Experiment ist isoliert. Die Gefahr ist gebannt, doch das Signal verstummt. Was in der Kammer war, bleibt ungewiss.": "voices/6dc720e08a830046.mp3"};let clip=null, voiceToken=0;
function stopVoice(){voiceToken++;if(clip){clip.pause();clip=null}if('speechSynthesis' in window)speechSynthesis.cancel()}
function speak(t,who='Erzählerin'){stopVoice();if(!enabled||!voice)return;const token=voiceToken;const path=voiceFiles[t];if(path){let a=new Audio(path);clip=a;a.volume=speechVol;let failed=false;const fallback=()=>{if(failed||token!==voiceToken)return;failed=true;clip=null;browserSpeak(t,who)};a.addEventListener('error',fallback,{once:true});a.play().catch(fallback);return}browserSpeak(t,who)}
function browserSpeak(t,who='Erzählerin'){if(!enabled||!voice||!('speechSynthesis'in window))return;try{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='de-DE';u.rate=who==='SYSTEM'? .87:.94;u.pitch=who==='SYSTEM'?.65:who==='Dr. Voss'?1.16:.96;u.volume=speechVol;let v=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('de'));if(v.length)u.voice=v[who==='SYSTEM'?Math.min(1,v.length-1):0];speechSynthesis.speak(u)}catch{}}
function tone(f,d=.15,g=.04,type='sine'){if(!enabled||!ctx)return;let o=ctx.createOscillator(),a=ctx.createGain(),t=ctx.currentTime;o.type=type;o.frequency.value=f;a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(Math.max(.0002,g),t+.035);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(bus);o.start();o.stop(t+d+.02)}
function music(){if(!enabled)return;let seq=[55,65.41,58.27,49];tone(seq[Math.floor(step/4)%4],2.7,.12,'sine');if(step%2===0)tone(seq[Math.floor(step/4)%4]*3,1.8,.025,'triangle');if(state.room>=3&&!state.end)tone(110, .4,.028);step++}
async function toggle(){if(enabled){enabled=false;clearInterval(timer);if(ctx)ctx.suspend();stopVoice()}else{try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();bus=bus||ctx.createGain();if(!bus._linked){bus.connect(ctx.destination);bus._linked=true}bus.gain.value=vol;await ctx.resume();enabled=true;music();timer=setInterval(music,2400)}catch{enabled=true}}$('audio').textContent='Audio: '+(enabled?'an':'aus')}
let lastVoice=null;function say(t,who='Erzählerin',record=true){lastVoice=[t,who];$('message').textContent=t;$('actions').replaceChildren();if(record){state.log.push(who+': '+t);state.log=state.log.slice(-60);save()}speak(t,who);renderLog()}
function renderLog(){$('log').replaceChildren(...state.log.map(t=>{let p=document.createElement('p');p.textContent=t;return p}))}
function btn(t,fn){let b=document.createElement('button');b.textContent=t;b.onclick=fn;return b}function action(t,fn){$('actions').append(btn(t,fn))}
function give(i){if(!state.items.includes(i))state.items.push(i);tone(660);save();renderInv()}function use(i){return selected===i&&state.items.includes(i)}function consume(i){state.items=state.items.filter(x=>x!==i);selected='';save();renderInv()}function flag(k){state.flags[k]=true;save()}function unlock(n){state.open=Math.max(state.open,n);save();renderNav();tone(440,.3);tone(660,.5)}
function renderInv(){$('inv').replaceChildren(...state.items.map(i=>{let b=btn(i,()=>{selected=selected===i?'':i;renderInv()});b.setAttribute('aria-pressed',selected===i);return b}));if(!state.items.length)$('inv').textContent='Leer'}
function renderNav(){$('nav').replaceChildren(...rooms.slice(0,state.open+1).map((r,i)=>{let b=btn((i+1)+' · '+r,()=>visit(i));b.setAttribute('aria-pressed',i===state.room);return b}))}
function modal(title,text,choices=[],gameplay=false){$('modal').dataset.gameplay=String(gameplay);$('mt').textContent=title;$('mb').textContent=text;$('ma').replaceChildren(...choices.map(([t,f])=>btn(t,()=>{ $('modal').close();if(gameplay)play(f);else f()})));$('modal').showModal()}
const R=(x,y,w,h,fill='#263b48',extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="#627684" ${extra}/>`;const T=(x,y,t,size=16,c='#a5e8de')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-family="monospace">${t}</text>`;
function consoleBox(x,y,w,h,label,active=false){return R(x,y,w,h,'#182633')+R(x+12,y+12,w-24,h*.5,'#08151e')+T(x+20,y+35,label,14,active?'#88ffe3':'#fca696')+Array.from({length:5},(_,i)=>R(x+15+i*(w-30)/5,y+h-25,12,10,i%2?'#526f7a':'#64c1bc')).join('')}
function sceneArt(i){let s=`<svg viewBox="0 0 960 540" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="wall" x2="0" y2="1"><stop stop-color="#263946"/><stop offset="1" stop-color="#101b26"/></linearGradient><radialGradient id="light"><stop stop-color="#71c3cd" stop-opacity=".24"/><stop offset="1" stop-color="#05090d" stop-opacity="0"/></radialGradient><linearGradient id="glass"><stop stop-color="#0c2638"/><stop offset=".5" stop-color="#4e9a9b"/><stop offset="1" stop-color="#132c3f"/></linearGradient></defs><rect width="960" height="540" fill="url(#wall)"/><path d="M0 0L175 92H785L960 0V540L785 410H175L0 540Z" fill="#142330" stroke="#506575"/><path d="M0 540L175 410H785L960 540" fill="#26333e" stroke="#81949a"/>`;
for(let x=0;x<=960;x+=120)s+=`<path d="M${x} 540 L${480+(x-480)*.38} 410" stroke="#41535d"/>`;for(let y of [435,470,510])s+=`<path d="M0 ${y}H960" stroke="#41535d"/>`;s+=R(285,30,390,12,'#b4dce0')+`<ellipse cx="480" cy="180" rx="450" ry="220" fill="url(#light)"/><circle class="alarm" cx="860" cy="65" r="18" fill="#f04446"/>`+T(30,40,'SEKTOR 0'+(i+1),22);
if(i===0){s+=R(65,145,200,270)+R(80,160,80,240)+R(170,160,80,240)+T(94,187,'A-12')+T(184,187,'A-13')+R(145,260,8,35)+R(235,260,8,35)+consoleBox(320,220,220,155,'ZUTRITT')+R(645,105,205,315,state.open>0?'#142e37':'#344854')+`<path d="M747 110V418" stroke="#9ab4bd" stroke-width="3"/>`+T(665,135,state.open>0?'OFFEN':'GESPERRT')+R(335,130,180,60,'#0c1820')+T(347,164,'FUNK // 02:17');}
if(i===1){s+=R(65,155,190,250)+Array.from({length:4},(_,j)=>R(82,170+j*55,155,42,'#394d59')).join('')+R(335,310,300,32,'#667579')+R(350,342,32,90)+R(588,342,32,90)+consoleBox(390,190,185,120,'ARCHIV')+R(320,279,65,28,'#b2b5a2')+R(665,135,210,270,'#162a35')+T(690,165,'ECLIPSE')+`<path d="M690 230H835M690 260H835M690 290H835" stroke="#81b5be" stroke-width="4"/>`+T(700,365,'VOSS / KERN');}
if(i===2){s+=R(65,125,240,290)+Array.from({length:3},(_,j)=>`<circle cx="${115+j*70}" cy="190" r="21" fill="#263b42" stroke="#c2c9b9"/><path d="M${115+j*70} 190l10 -12" stroke="#ffb36b" stroke-width="3"/>`).join('')+R(90,250,195,120,'#0e1e2b')+T(105,280,'MODUL')+R(150,300,80,40,state.flags.power?'#75d9ba':'#0a1119')+consoleBox(360,190,240,220,'BUS-STEUERUNG',state.flags.power)+R(665,155,195,250)+T(680,185,'KÜHLKREIS')+`<path d="M700 250h115v100H700Z" fill="none" stroke="#7ba6b7" stroke-width="20"/>`+`<circle cx="760" cy="250" r="28" fill="#435863" stroke="#a3c6d0" stroke-width="6"/>`;}
if(i===3){s+=R(60,180,220,200,'#283f4b')+consoleBox(75,200,190,140,'PROBE 07')+R(350,105,250,300,'url(#glass)')+`<ellipse cx="475" cy="255" rx="75" ry="105" fill="#87ffe2" opacity=".19" class="alarm"/><path d="M475 163L520 250 475 337 430 250Z" fill="#72dfd2" opacity=".7"/>`+R(325,390,300,28)+R(680,180,190,200)+T(695,210,'SICHERUNG')+R(710,260,130,70,state.flags.sample?'#34655d':'#111f2c');}
if(i===4){s+=R(65,110,830,180,'#0a1926')+T(95,150,'ECLIPSE / TELEMETRIE',24)+`<path d="M100 245L200 220 260 250 330 180 400 240 470 160 540 235 625 205 710 240 840 190" fill="none" stroke="#6cf9d5" stroke-width="4"/>`+consoleBox(80,320,250,110,'FUNK')+consoleBox(355,310,250,135,'KONTROLLE')+consoleBox(650,320,235,110,'ARCHIV');}
return s+'</svg>'}
const objects=[[[19.2, 10.8, 316.8, 507.6, "Spinde"], [422.4, 156.60000000000002, 172.79999999999998, 199.8, "Zutrittspult"], [633.6, 48.6, 307.2, 464.40000000000003, "Schleusentür"], [585.6, 232.20000000000002, 48.0, 108.0, "Funkgerät"]], [[9.6, 43.2, 163.2, 480.6, "Aktenschrank"], [278.4, 324.0, 144.0, 75.60000000000001, "Notiz"], [403.2, 156.60000000000002, 153.6, 162.0, "Computer"], [720.0, 21.6, 230.39999999999998, 356.40000000000003, "Wandtafel"]], [[76.8, 81.0, 230.39999999999998, 432.0, "Modulschacht"], [451.2, 81.0, 230.39999999999998, 361.8, "Bus-Steuerung"], [710.4, 16.200000000000003, 240.0, 469.8, "Kühlkreis"]], [[76.8, 167.4, 240.0, 178.20000000000002, "Probenterminal"], [384.0, 0.0, 278.4, 486.00000000000006, "Versuchskammer"], [739.1999999999999, 70.2, 211.2, 410.40000000000003, "Sicherungsschrank"]], [[57.599999999999994, 334.8, 192.0, 135.0, "Funk"], [278.4, 286.20000000000005, 336.0, 151.20000000000002, "Kontrollpult"], [768.0, 189.0, 172.79999999999998, 324.0, "Archiv"], [182.4, 5.4, 528.0, 264.6, "Telemetrie"]]];
const difficultyKey='my-eclipse-difficulty';
let difficulty='normal',hinted=-1,hintTimer;
try{const d=localStorage.getItem(difficultyKey);if(['easy','normal','hard'].includes(d))difficulty=d}catch{}
marks=difficulty==='easy';
function clearHint(){clearTimeout(hintTimer);hinted=-1;document.querySelectorAll('.hint-target').forEach(el=>el.classList.remove('hint-target'));}
function updateDifficulty(){
 document.documentElement.dataset.difficulty=difficulty;marks=difficulty==='easy';
 for(const el of document.querySelectorAll('.difficulty-select'))el.value=difficulty;
 $('scene').classList.toggle('show',marks);$('object-list').hidden=!marks;
 $('panorama-objects').hidden=!marks;$('panorama-labels').hidden=!marks;
 $('panorama-hotspots').classList.toggle('labels',marks);$('panorama-labels').setAttribute('aria-pressed',String(marks));
 $('marks').hidden=!marks;$('marks').textContent=marks?'Objekte verbergen':'Objekte anzeigen';
 $('panorama-help').textContent=marks?'Ziehen zum Umsehen · Boden antippen zum Gehen · Markierte Objekte untersuchen':'Ziehen zum Umsehen · Boden antippen zum Gehen · Gegenstände direkt antippen';
}
function changeDifficulty(value){if(!['easy','normal','hard'].includes(value))return;difficulty=value;clearHint();$('panorama-hint-text').textContent='';try{localStorage.setItem(difficultyKey,value)}catch{}updateDifficulty();if(!$('game').hidden)draw();}
let look=50,lookRoom=-1,drag=null,suppressClick=false;
function setLook(v){look=Math.max(0,Math.min(100,v));$('look-range').value=look;const layer=$('scene').querySelector('.room-layer');if(layer)layer.style.transform=`translateX(${-Math.max(0,layer.offsetWidth-$('scene').clientWidth)*look/100}px)`;}
$('look-range').oninput=e=>setLook(+e.target.value);$('look-left').onclick=()=>setLook(look-25);$('look-right').onclick=()=>setLook(look+25);$('look-reset').onclick=()=>setLook(50);
const view=$('scene');view.addEventListener('pointerdown',e=>{if(e.button!==0)return;suppressClick=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:look,moved:false};});view.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.abs(dx)<8)return;if(!drag.moved&&Math.abs(dy)>Math.abs(dx)){drag=null;return}drag.moved=true;suppressClick=true;view.setPointerCapture(e.pointerId);const layer=view.querySelector('.room-layer');setLook(drag.start-dx/Math.max(1,layer.offsetWidth-view.clientWidth)*100);});for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,()=>{drag=null});view.addEventListener('click',e=>{if(suppressClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();suppressClick=false}},true);window.addEventListener('resize',()=>setLook(look));
function draw(){$('panorama-toggle').hidden=false;let sc=$('scene');sc.replaceChildren();if(lookRoom!==state.room){lookRoom=state.room;look=50}let layer=document.createElement('div');layer.className='room-layer';sc.append(layer);let photo=document.createElement("img");photo.className="room-photo";photo.src=`room-${state.room+1}.webp`;photo.alt=rooms[state.room];layer.append(photo);sc.dataset.sector=state.room;sc.dataset.stable=String(!!(state.flags.bus||state.end));sc.classList.toggle('show',marks);objects[state.room].forEach(([x,y,w,h,n],i)=>{let b=btn('',()=>play(()=>interact(state.room,i)));b.className='hot';b.setAttribute('aria-label',n);b.style.cssText=`left:${x/9.6}%;top:${y/5.4}%;width:${w/9.6}%;height:${h/5.4}%`;layer.append(b)});setLook(look);let list=$("object-list");list.hidden=!marks;list.replaceChildren(...objects[state.room].map((o,i)=>btn(o[4],()=>play(()=>interact(state.room,i)))))}
const arrival=['Die Schleuse fällt ins Schloss. Ein schwaches Funksignal dringt durch die Stille.','Auf dem Schreibtisch liegt eine hastig verlassene Akte.','Ein dumpfes Brummen erfüllt den Raum. Die Anlage wartet auf ein Steuermodul.','Hinter dem Glas pulsiert ein fremdartiges Licht.','Die letzte Entscheidung liegt vor dir.'];
function enter(i){clearHint();if($('panorama-dialog').open)$('panorama-dialog').close();state.room=i;save();$('room').textContent=rooms[i];$('progress').textContent=`SEKTOR ${i+1} / 5 · ${state.end?'MISSION BEENDET':'MISSION AKTIV'}`;draw();renderNav();renderInv();say(state.end||arrival[i],'Erzählerin',false)}
function interact(r,i){if(state.end){say(state.end);return}tone(170,.09);if(r===0){if(i===0){say('Spind A-12 ist offen. Zwischen einer Jacke und einem Helm liegt eine Zugangskarte.');if(!state.flags.card){give('Zugangskarte');flag('card')}}if(i===1){if(state.flags.access){say('Zutritt bereits freigegeben.');return}if(use('Zugangskarte')){consume('Zugangskarte');flag('access');unlock(1);draw();say('Identität bestätigt. Forschungssektor freigegeben.','SYSTEM')}else say('Das Lesegerät verlangt eine Zugangskarte.','SYSTEM')}if(i===2){if(state.open>=1)visit(1);else say('Die Tür ist magnetisch verriegelt.')}if(i===3)say('Hier ist Voss. Wenn Sie mich hören: Vertrauen Sie nicht der automatischen Abschaltung. Suchen Sie meine Aufzeichnungen.','Dr. Voss')}
if(r===1){if(i===0){say('Im Schrank liegt ein tragbares Steuermodul. Auf dem Etikett steht: Hilfsbus.');if(!state.flags.module){give('Steuermodul');flag('module')}}if(i===1){flag('note');say('Voss hat notiert: Der Hilfsbus braucht zuerst Kühlung, dann Synchronisation, zuletzt Freigabe. Die Hauptanlage darf dabei nicht neu gestartet werden.','Dr. Voss')}if(i===2){flag('archive');say('Das Archiv zeigt einen manuell erzwungenen Versuchsbeginn. Voss hatte die Freigabe ausdrücklich verweigert. Der Technikraum ist jetzt zugänglich.','SYSTEM');unlock(2)}if(i===3){flag('identity');say('Die Versuchskammer enthält kein gewöhnliches Energieprojekt. Die Bezeichnung ECLIPSE-07 wurde aus dem öffentlichen Bericht entfernt.')}}
if(r===2){if(i===0){if(state.flags.power){say('Das Modul ist eingerastet.');return}if(use('Steuermodul')){consume('Steuermodul');flag('power');draw();say('Hilfsbus verfügbar. Die Steuerung kann jetzt konfiguriert werden.','SYSTEM')}else say('Ein leerer Schacht für das Hilfsbus-Modul.')}if(i===1){if(!state.flags.power){say('Keine Verbindung zum Hilfsbus.');return}if(state.flags.bus){say('Hilfsbus stabil.');return}let order=[];function choose(n){order.push(n);if(order.length===3){if(order.join(',')==='Kühlung,Synchronisation,Freigabe'){flag('bus');unlock(3);draw();say('Hilfsbus stabil. Versuchslabor entriegelt.','SYSTEM')}else say('Reihenfolge abgelehnt. Die Schutzschaltung setzt die Eingabe zurück.','SYSTEM')}else busDialog()}function busDialog(){modal('Bus-Steuerung','Eingabe: '+(order.join(' → ')||'—'),['Freigabe','Kühlung','Synchronisation'].filter(n=>!order.includes(n)).map(n=>[n,()=>choose(n)]),true)}busDialog()}if(i===2)say('Der Kühlkreis ist vom Hauptsystem getrennt. Das erklärt den Hinweis auf dem Schreibtisch.')}
if(r===3){if(i===0){flag('probe');say('Die Messungen zeigen ein wiederkehrendes Antwortmuster. Das Signal reagiert auf die Versuche, es abzuschalten.','SYSTEM')}if(i===1){flag('chamber');say('Das Licht reagiert auf deine Nähe. Ein tiefer Ton verändert sich. Es wirkt weniger wie eine Maschine als wie eine Antwort.')}if(i===2){if(!state.flags.probe||!state.flags.chamber){say('Der Schrank verlangt eine bestätigte Analyse der Kammer.');return}if(!state.flags.sample){flag('sample');give('Messprotokoll');draw();unlock(4);say('Analyse abgeschlossen. Das Messprotokoll ermöglicht den Zugriff auf das Kontrollzentrum.','SYSTEM')}else say('Das Messprotokoll wurde entnommen.')}}
if(r===4){if(i===0){flag('voss');say('Voss hier. Die Kammer reagiert auf uns. Wenn Sie die Daten sichern, können wir beweisen, was Kern getan hat. Sie müssen die Verbindung aber stabilisieren.','Dr. Voss')}if(i===1){if(!state.flags.data){if(use('Messprotokoll')){consume('Messprotokoll');flag('data');say('Messprotokoll geladen. Zwei Schutzprogramme stehen bereit.','SYSTEM')}else {say('Für die Entscheidung fehlt das Messprotokoll.');return}}else say('Zwei Schutzprogramme stehen bereit.','SYSTEM');action('Schutzprogramme ansehen',()=>modal('Letzte Entscheidung','Isolieren beendet den Versuch sofort. Stabilisieren erhält das Signal und benötigt das gesicherte Archiv.',[['Isolieren',()=>finish(false)],['Stabilisieren',()=>{if(state.flags.evidence&&state.flags.voss)finish(true);else say('Stabilisierung nicht freigegeben. Beweissicherung und Funkfreigabe fehlen.','SYSTEM')}]],true))}if(i===2){flag('evidence');say('Die ursprüngliche Freigabe und Voss’ Widerspruch sind gesichert. Kern hat die Sicherheitssperre bewusst umgangen.','SYSTEM')}if(i===3)say('Die Telemetrie zeigt, dass die Reaktion nicht aggressiv ist. Der Ausschlag folgt dem Schutzsignal.')}}
function finish(good){state.end=good?'MISSION ERFOLGREICH. Die Kammer ist stabil, die Beweise sind gesichert. Voss antwortet: Wir haben es geschafft. Jetzt wird die Wahrheit ans Licht kommen.':'MISSION BEENDET. Das Experiment ist isoliert. Die Gefahr ist gebannt, doch das Signal verstummt. Was in der Kammer war, bleibt ungewiss.';save();enter(4);tone(392,.8);tone(523,1.5);modal('ECLIPSE · Ende',state.end,[['Zur Startseite',()=>location.href='../../index.html']])}
function hintInfo(){const f=state.flags;switch(state.room){
 case 0:return f.access?[2,'Gehe durch die Schleusentür.','Der Forschungssektor ist freigegeben.']:f.card?[1,'Wähle die Zugangskarte im Inventar und berühre das Pult.','Die Karte bestätigt deine Identität.']:[0,'Untersuche die Spinde.','Jemand hat persönliche Ausrüstung zurückgelassen.'];
 case 1:return !f.module?[0,'Untersuche den Aktenschrank.','Suche nach tragbarer Ausrüstung.']:!f.note?[1,'Lies die Notiz.','Voss hat ihre Erkenntnisse festgehalten.']:!f.archive?[2,'Untersuche den Computer.','Der erzwungene Versuchsbeginn wurde dokumentiert.']:[3,'Sieh dir die Wandtafel an oder gehe weiter.','Die Forschung enthält ein Geheimnis.'];
 case 2:return !f.power?[0,'Setze das Steuermodul in den Schacht ein.','Die Anlage wartet auf ein fehlendes Bauteil.']:!f.bus?[1,'Die Notiz aus dem Büro beschreibt die Reihenfolge.','Die Hauptanlage darf nicht neu gestartet werden.']:[-1,'Gehe ins Versuchslabor.','Der nächste Sektor ist freigegeben.'];
 case 3:return !f.probe?[0,'Untersuche das Probenterminal.','Die Messungen sind entscheidend.']:!f.chamber?[1,'Untersuche die Versuchskammer.','Beobachte das Signal.']:[2,'Öffne den Sicherungsschrank.','Die Analyse kann jetzt abgeschlossen werden.'];
 default:return !f.data?[1,'Wähle das Messprotokoll und berühre das Kontrollpult.','Die letzte Entscheidung benötigt Messdaten.']:!f.voss?[0,'Untersuche den Funk.','Du bist nicht allein.']:!f.evidence?[2,'Untersuche das Archiv.','Die Beweise sind noch nicht gesichert.']:[1,'Sieh dir die Schutzprogramme an.','Die Entscheidung liegt bei dir.'];}}
function requestHint(){if(state.end)return;clearHint();const [i,detail,subtle]=hintInfo(),text=difficulty==='hard'?subtle:detail;
 if(panoramaDialog.open){$('panorama-hint-text').textContent=text;speak(text,'Hinweis');}else {const message=$('message');message.textContent=text;lastVoice=[text,'Hinweis'];speak(text,'Hinweis');}
 if(difficulty!=='hard'&&i>=0){hinted=i;const b=$('scene').querySelectorAll('.hot')[i];if(b){b.classList.add('hint-target');const [x,,w]=objects[state.room][i];setLook((x+w/2)/9.6)}if(panoramaDialog.open){panoramaRenderer?.center(i);$('panorama-hotspots').children[i]?.classList.add('hint-target');}hintTimer=setTimeout(clearHint,4000);}}
$('hint').onclick=requestHint;
$('marks').onclick=()=>{if(difficulty!=='easy')return;marks=!marks;draw();$('marks').textContent=marks?'Objekte verbergen':'Objekte anzeigen'};$('audio').onclick=toggle;$('replay').onclick=async()=>{if(!enabled)await toggle();if(lastVoice)speak(...lastVoice)};$('close').onclick=()=>$('modal').close();$('settings').onclick=()=>{modal('Audio & Optionen','');let b=$('mb');b.append(btn('Stimmen '+(voice?'aus':'an'),()=>{voice=!voice;if(!voice)stopVoice();$('modal').close()}));for(let [label,val,fn] of [['Musik & Effekte',vol,v=>{vol=v;if(bus)bus.gain.value=v}],['Stimmen',speechVol,v=>{speechVol=v;if(clip)clip.volume=v}]]){let l=document.createElement('label');l.textContent=label;let a=document.createElement('input');a.type='range';a.min=0;a.max=1;a.step=.05;a.value=val;a.oninput=()=>fn(+a.value);l.append(a);b.append(l)}};
let introRunning=false;
async function playIntro(){const dialog=$('film'),video=$('film-video');video.src='intro-film.mp4';$('film-title').textContent='ECLIPSE // EINGEHENDE ÜBERTRAGUNG';if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;dialog.showModal();video.currentTime=0;const lines=['Eine Nachricht aus einem abgeschotteten Forschungskomplex.','Ein Experiment, das niemals hätte gestartet werden dürfen.','Und eine Tür, die sich hinter dir verriegelt.'];$('film-text').textContent=lines[0];await new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timeout);video.pause();video.onended=video.onerror=video.ontimeupdate=null;dialog.oncancel=null;$('film-skip').onclick=null;if(dialog.open)dialog.close();resolve()};const timeout=setTimeout(finish,18000);video.onended=video.onerror=finish;video.ontimeupdate=()=>{$('film-text').textContent=lines[Math.min(2,Math.floor(video.currentTime/5))]};dialog.oncancel=e=>{e.preventDefault();finish()};$('film-skip').onclick=finish;video.play().catch(finish)});}
async function start(){if(introRunning)return;const session=online;introRunning=true;try{if(!enabled)await toggle();if(!session&&!state.log.length&&!state.end)await playIntro();}finally{introRunning=false}if(online!==session)return;$('intro').hidden=true;$('game').hidden=false;enter(state.room);if(!online&&!state.log.length)say('Sie sind in Sektor eins. Eine kritische Abweichung wurde festgestellt. Die Schleuse bleibt verriegelt.','SYSTEM');if(!state.end&&!online)openPanorama();}$('start').onclick=start;$('new').onclick=()=>modal('Neues Spiel','Der bisherige Fortschritt wird gelöscht.',[['Neu beginnen',()=>{state=newState();panoramaRenderer?.forget();walkMemory.clear();selected='';save();start()}]]);

let online = null;
const sharedFields = ['open', 'items', 'flags', 'log', 'end'];

function pack(progress) {
  return JSON.stringify(Object.fromEntries(sharedFields.map(field => [field, progress[field]])));
}

function decode(entry) {
  if (!entry || !Number.isSafeInteger(entry.rev) || entry.rev < 0 || typeof entry.payload !== 'string') {
    throw new Error('Der Raumstand konnte nicht geladen werden.');
  }
  let progress;
  try {
    progress = JSON.parse(entry.payload);
  } catch {
    throw new Error('Der Raumstand ist ungültig.');
  }
  const items = ['Zugangskarte', 'Steuermodul', 'Messprotokoll'];
  const flags = ['card', 'access', 'module', 'note', 'archive', 'identity', 'power', 'bus',
    'probe', 'chamber', 'sample', 'voss', 'data', 'evidence'];
  if (!progress || !Number.isInteger(progress.open) || progress.open < 0 || progress.open >= rooms.length ||
      !Array.isArray(progress.items) || progress.items.length > items.length ||
      !progress.items.every(item => items.includes(item)) ||
      !progress.flags || typeof progress.flags !== 'object' || Array.isArray(progress.flags) ||
      Object.entries(progress.flags).some(([flag, value]) => !flags.includes(flag) || value !== true) ||
      !Array.isArray(progress.log) || progress.log.length > 60 ||
      !progress.log.every(line => typeof line === 'string' && line.length <= 280) ||
      typeof progress.end !== 'string' || progress.end.length > 280 ||
      (progress.end && progress.open !== rooms.length - 1)) {
    throw new Error('Der Raumstand ist ungültig.');
  }
  const {open, log, end} = progress;
  return {rev: entry.rev, progress: {open, items: progress.items, flags: progress.flags, log, end}};
}

function applyRemote(session, next, restore = false) {
  const visualChange = restore || ['open', 'items', 'flags', 'end'].some(
    field => JSON.stringify(state[field]) !== JSON.stringify(next.progress[field]));
  const showEnd = next.progress.end && (restore || !state.end);
  session.confirmed = next;
  Object.assign(state, structuredClone(next.progress));
  if (!state.items.includes(selected)) selected = '';
  renderLog();
  if (!visualChange) return;
  if ($('modal').dataset.gameplay === 'true' || restore) $('modal').close();
  if (showEnd || restore) {
    enter(showEnd ? rooms.length - 1 : Math.min(state.room, state.open));
  } else {
    draw();
    renderNav();
    renderInv();
    if(panoramaDialog.open)refreshPanoramaInventory();
  }
}

async function play(action) {
  const session = online;
  if (!session) { action(); return; }
  if (session.pending || !session.connected || session.closed) return;
  // Das Originalspiel führt eine Aktion synchron aus. Erst danach wird der gesamte
  // Fortschritt dieser Aktion als eine Revision gespeichert.
  session.retry = '';
  action();
  const payload = pack(state);
  if (payload === pack(session.confirmed.progress)) return;
  const rev = session.confirmed.rev + 1;
  session.pending = true;
  session.seen = null;
  $('connection').textContent = 'Speichert …';
  // Arrays und Flags können von der nächsten Aktion verändert werden.
  const written = decode({rev, payload});
  try {
    await session.room.write(rev, payload);
    if (online !== session) return;
    session.confirmed = written;
    if (session.seen?.rev > rev) applyRemote(session, session.seen);
  } catch {
    if (online !== session) return;
    try {
      const latest = decode(await session.room.read());
      if (online !== session) return;
      applyRemote(session, latest, true);
      session.retry = 'Der Raumstand wurde aktualisiert. Bitte wiederhole deine letzte Aktion.';
    } catch {
      if (online !== session) return;
      applyRemote(session, session.confirmed, true);
      session.retry = 'Änderung konnte nicht gespeichert werden. Bitte prüfe die Verbindung.';
    }
  } finally {
    if (online === session) {
      session.pending = false;
      refreshConnection();
    }
  }
}

function refreshConnection() {
  $('connection').textContent = online.closed ? 'Der Raum ist geschlossen oder nicht mehr erreichbar.' :
    online.connected ? (online.pending ? 'Speichert …' : (online.retry || 'Verbunden')) : 'Verbindung unterbrochen. Der Raumstand bleibt gespeichert.';
}

function acceptUpdate(session, entry) {
  if (online !== session) return;
  if (!entry) {
    if (session.closing) return;
    session.closed = true;
    refreshConnection();
    return;
  }
  try {
    const next = decode(entry);
    if (session.pending) {
      session.seen = next;
    } else if (next.rev > session.confirmed.rev) {
      session.retry = '';
      applyRemote(session, next);
      refreshConnection();
    }
  } catch {
    session.closed = true;
    refreshConnection();
  }
}

function beginOnline(room, entry, url) {
  const confirmed = decode(entry);
  const session = {room, confirmed, solo: state, connected: false, pending: false, retry: '', closed: false};
  online = session;
  // Vom bestätigten Stand getrennt halten: Inventar und Flags werden im Spiel mutiert.
  state = {room: 0, ...structuredClone(confirmed.progress)};
  selected = '';
  $('active-code').textContent = room.code;
  $('invite-link').value = url;
  $('invite-link').hidden = true;
  $('close-room').hidden = !room.host;
  $('online-bar').hidden = false;
  history.replaceState(null, '', url);
  $('connection').textContent = 'Verbindung wird aufgebaut …';
  session.unlisten = room.listen(entry => acceptUpdate(session, entry), () => acceptUpdate(session, null));
  session.unmonitor = room.monitor(connected => {
    if (online !== session) return;
    session.connected = connected;
    refreshConnection();
  });
  start();
  renderLog();
}

function notice(message) {
  $('online-notice').textContent = message;
  $('online-notice').hidden = !message;
}

async function openOnline(create) {
  const input = $('room-code').value;
  const controls = ['create-room', 'join-button', 'start', 'new'].map($);
  controls.forEach(control => { control.disabled = true; });
  notice(create ? 'Raum wird erstellt …' : 'Raum wird geladen …');
  try {
    const transport = await import('./online.js');
    const room = create ? await transport.createRoom(pack(newState())) : await transport.joinRoom(input);
    const entry = await room.read();
    beginOnline(room, entry, transport.roomURL(room.code));
    notice('');
  } catch (error) {
    notice(error.code ? 'Der Raum konnte nicht geöffnet werden. Prüfe Raumcode und Verbindung.' : error.message);
  } finally {
    controls.forEach(control => { control.disabled = false; });
  }
}

function leaveOnline(message = '') {
  if ($('panorama-dialog').open) $('panorama-dialog').close();
  online.unlisten();
  online.unmonitor();
  state = online.solo;
  online = null;
  selected = '';
  lastVoice = null;
  stopVoice();
  $('game').hidden = true;
  $('online-bar').hidden = true;
  $('intro').hidden = false;
  const url = new URL(location.href);
  url.searchParams.delete('raum');
  history.replaceState(null, '', url);
  notice(message);
}

$('create-room').onclick = () => openOnline(true);
$('join-room').onsubmit = event => {
  event.preventDefault();
  openOnline(false);
};
$('leave-room').onclick = () => leaveOnline();
$('close-room').onclick = () => modal('Online-Raum schließen?', 'Der gemeinsame Spielstand wird gelöscht.', [
  ['Raum schließen', async () => {
    const session = online;
    if (!session?.connected || session.closing) return;
    session.closing = true;
    try {
      await session.room.close();
      if (online === session) leaveOnline('Der Online-Raum wurde geschlossen.');
    } catch {
      if (online !== session) return;
      session.closing = false;
      session.retry = 'Der Raum konnte gerade nicht geschlossen werden.';
      refreshConnection();
    }
  }]
]);
$('copy-invite').onclick = async () => {
  const field = $('invite-link');
  try {
    await navigator.clipboard.writeText(field.value);
    $('connection').textContent = 'Einladungslink kopiert.';
  } catch {
    field.hidden = false;
    field.focus();
    field.select();
  }
};
const invite = new URLSearchParams(location.search).get('raum');
if (invite) {
  $('online-menu').open = true;
  $('room-code').value = invite.slice(0, 24);
  notice('Du wurdest zu einem Online-Raum eingeladen.');
}

// Spherical room exploration. The original puzzle artwork remains available.
const panoramaDialog=$('panorama-dialog'), panoramaCanvas=$('panorama-canvas');
let panoramaRenderer=null, panoramaRoom=-1, transitionRunning=false;
const seenChapters=new Set(),walkMemory=new Map();
// Approximate room geometry: reproject the existing panoramic photograph onto a
// closed room shell. A bounded moving camera gives positional parallax without
// changing the original puzzle data. It is not a reconstructed 3D scan.
const WALK_LIMIT=1.65, WALK_STEP=.65, ROOM_HALF=4, FLOOR=-1.6, CEILING=2.4;
const clampWalk=v=>Math.max(-WALK_LIMIT,Math.min(WALK_LIMIT,v));
function shellPoint(origin,d){
 const bounds=[[-ROOM_HALF,ROOM_HALF],[FLOOR,CEILING],[-ROOM_HALF,ROOM_HALF]];
 let t=Infinity;
 for(let k=0;k<3;k++){if(Math.abs(d[k])>1e-8)t=Math.min(t,(bounds[k][d[k]>0?1:0]-origin[k])/d[k]);}
 return {p:origin.map((v,k)=>v+t*d[k]),floor:d[1]<0&&Math.abs(origin[1]+t*d[1]-FLOOR)<1e-5};
}
function worldFor(r,i){const [a,b]=pointFor(r,i);return shellPoint([0,0,0],[Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)]).p;}
function viewRay(x,y,yaw,pitch){const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw),yy=cp*y+sp,zz=-sp*y+cp;return [cy*x+sy*zz,yy,-sy*x+cy*zz];}
function projectWorld(p,origin,yaw,pitch,aspect,zoom){const [dx,y,dz]=p.map((v,k)=>v-origin[k]),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),x=cy*dx-sy*dz,z=sy*dx+cy*dz,ly=cp*y-sp*z,lz=sp*y+cp*z;return {x:x/lz/(aspect*zoom),y:ly/lz/zoom,z:lz};}

const panoramaPoints=[[[.25,.51],[.50,.49],[.72,.49],[.835,.44]],[[.327,.53],[.50,.60],[.63,.47],[.49,.43]]];
function pointFor(r,i){
 if(r<2){const [u,v]=panoramaPoints[r][i];return [(u-.5)*Math.PI*2,(.5-v)*Math.PI];}
 const [x,y,w,h]=objects[r][i];const a=(2*(x+w/2)/960-1)*1.65,b=(1-2*(y+h/2)/540)*1.65*307/830;
 return [Math.atan2(a,1),Math.atan2(b,Math.hypot(a,1))];
}
// Hit areas follow the actual objects, not just the marker centers.
const panoramaAreas=[[[.16,.35,.35,.67],[.39,.38,.61,.65],[.655,.32,.80,.68],[.81,.39,.86,.54]],[[.235,.34,.385,.70],[.435,.55,.57,.65],[.59,.40,.705,.57],[.41,.34,.575,.53]]];
function panoramaHit(r,a,b){
 if(r<2){const u=((.5+a/(2*Math.PI))%1+1)%1,v=.5-b/Math.PI;return panoramaAreas[r].findIndex(([l,t,rr,bb])=>u>=l&&u<=rr&&v>=t&&v<=bb);}
 if(Math.abs(a)>=Math.PI/2)return -1;const x=(Math.tan(a)/1.65+1)*480,y=(1-Math.tan(b)/Math.cos(a)/(1.65*307/830))*270;
 return objects[r].findIndex(([l,t,w,h])=>x>=l&&x<=l+w&&y>=t&&y<=t+h);
}
function inspectPanorama(i){if(i<0||!panoramaDialog.open||state.room!==panoramaRoom)return;const r=panoramaRoom;clearHint();panoramaDialog.close();play(()=>interact(r,i));}
function refreshPanoramaInventory(){const node=$('panorama-inventory');node.replaceChildren(...state.items.map(i=>{let b=btn(i,()=>{selected=selected===i?'':i;renderInv();refreshPanoramaInventory()});b.setAttribute('aria-pressed',selected===i);return b}));if(!state.items.length)node.textContent='Leer';}
function openPanorama(){
 if(panoramaDialog.open||state.end||$('modal').open||$('film').open)return;
 const r=state.room;panoramaRoom=r;clearHint();$('panorama-hint-text').textContent='';const inspect=i=>inspectPanorama(i);
 $('panorama-title').textContent=rooms[r]+' · Erkundung';
 $('panorama-objects').replaceChildren(...objects[r].map((o,i)=>btn(o[4],()=>inspect(i))));
 $('panorama-hotspots').replaceChildren(...objects[r].map((o,i)=>{const b=btn('◎',()=>inspect(i));b.className='pano-hot';b.setAttribute('aria-label',o[4]);const label=document.createElement('span');label.textContent=o[4];b.append(label);return b}));
 refreshPanoramaInventory();updateDifficulty();panoramaDialog.showModal();
 try{if(!panoramaRenderer)panoramaRenderer=makePanorama(panoramaCanvas);panoramaRenderer.load(r);panoramaCanvas.focus();}
 catch(e){panoramaDialog.close();say('Die Rundumsicht wird auf diesem Gerät nicht unterstützt. Die Rätselansicht bleibt verfügbar.','SYSTEM',false);}
}
$('panorama-toggle').onclick=openPanorama;
$('panorama-close').onclick=()=>panoramaDialog.close();
$('panorama-reset').onclick=()=>panoramaRenderer?.reset();
for(const el of document.querySelectorAll('[data-walk]'))el.onclick=()=>{panoramaRenderer?.walk(el.dataset.walk);panoramaCanvas.focus({preventScroll:true});};
panoramaDialog.addEventListener('close',()=>{if(!panoramaDialog.open)panoramaRenderer?.stop();});
$('panorama-labels').onclick=()=>{if(difficulty!=='easy')return;const on=$('panorama-labels').getAttribute('aria-pressed')!=='true';$('panorama-labels').setAttribute('aria-pressed',String(on));$('panorama-hotspots').classList.toggle('labels',on);};
async function visit(i){
 if(transitionRunning||i>state.open||state.end)return;
 if(i===state.room){openPanorama();return;}
 const session=online;transitionRunning=true;const first=!seenChapters.has(i);seenChapters.add(i);
 try{if(first&&!session)await chapterFilm(i);}finally{transitionRunning=false;}
 if(session!==online||state.end||i>state.open)return;enter(i);openPanorama();
}
async function chapterFilm(i){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const d=$('film'),v=$('film-video');if(d.open)return;
 $('film-title').textContent=`ECLIPSE // SEKTOR ${i+1} · ${rooms[i]}`;$('film-text').textContent=arrival[i];v.src=`chapter-${i+1}.mp4`;d.showModal();
 await new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timeout);v.pause();v.onended=v.onerror=v.ontimeupdate=null;d.oncancel=null;$('film-skip').onclick=null;if(d.open)d.close();resolve()};const timeout=setTimeout(finish,8500);v.onended=v.onerror=finish;d.oncancel=e=>{e.preventDefault();finish()};$('film-skip').onclick=finish;v.play().catch(finish);});
}
function makePanorama(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false});if(!gl)throw Error('WebGL unavailable');
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){uv=p;gl_Position=vec4(p,0.,1.);}'));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision highp float; varying vec2 uv; uniform sampler2D photo; uniform vec4 camera; uniform vec2 position;
 void main(){vec3 d=normalize(vec3(uv.x*camera.z*camera.w,uv.y*camera.w,1.));float cp=cos(camera.y),sp=sin(camera.y),cy=cos(camera.x),sy=sin(camera.x);d=vec3(d.x,cp*d.y+sp*d.z,-sp*d.y+cp*d.z);d=vec3(cy*d.x+sy*d.z,d.y,-sy*d.x+cy*d.z);vec3 o=vec3(position.x,0.,position.y);vec3 bound=mix(vec3(-4.,-1.6,-4.),vec3(4.,2.4,4.),step(vec3(0.),d));vec3 dist=(bound-o)/(mix(vec3(-1.),vec3(1.),step(vec3(0.),d))*max(abs(d),vec3(.000001)));float t=min(dist.x,min(dist.y,dist.z));vec3 p=o+t*d;float a=atan(p.x,p.z);float b=atan(p.y,length(p.xz));gl_FragColor=texture2D(photo,vec2(fract(.5+a/6.2831853),.5-b/3.14159265));}`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const attr=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 let yaw=0,pitch=0,zoom=.85,px=0,pz=0,held=null,token=0,ready=false,frame=0,tx=0,tz=0,loadedRoom=-1;
 const camera=gl.getUniformLocation(program,'camera'),position=gl.getUniformLocation(program,'position');
 const origin=()=>[px,0,pz];
 function remember(){if(loadedRoom>=0)walkMemory.set(loadedRoom,{yaw,pitch,zoom,px,pz});}
 function render(){if(!panoramaDialog.open||!ready)return;const scale=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const pw=Math.round(w*scale),ph=Math.round(h*scale);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}const aspect=w/h;gl.viewport(0,0,pw,ph);gl.uniform4f(camera,yaw,pitch,aspect,zoom);gl.uniform2f(position,px,pz);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 [...$('panorama-hotspots').children].forEach((el,i)=>{const q=projectWorld(worldFor(panoramaRoom,i),origin(),yaw,pitch,aspect,zoom);const visible=q.z>0&&Math.abs(q.x)<.93&&Math.abs(q.y)<.88;el.hidden=!visible;if(visible){el.style.left=`${(q.x+1)*50}%`;el.style.top=`${(1-q.y)*50}%`;}});
 $('panorama-compass').textContent=`${Math.round((yaw*180/Math.PI+3600)%360)}° · ${rooms[panoramaRoom]}`;
 $('walk-position').textContent=Math.hypot(px,pz)<.12?'Raummitte':'Im Raum unterwegs';canvas.dataset.position=`${px.toFixed(3)},${pz.toFixed(3)}`;
 }
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;tx=px;tz=pz;held=null;remember();}
 function move(x,z){if(!ready||!panoramaDialog.open)return;const fromX=px,fromZ=pz;tx=clampWalk(x);tz=clampWalk(z);if(frame)cancelAnimationFrame(frame);frame=0;const endX=tx,endZ=tz,dist=Math.hypot(endX-px,endZ-pz);if(dist<.035)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){px=endX;pz=endZ;remember();render();return;}
 const start=performance.now(),duration=Math.max(230,dist*380);function tick(now){if(!panoramaDialog.open){stop();return;}const t=Math.min(1,(now-start)/duration),ease=t*t*(3-2*t);px=fromX+(endX-fromX)*ease;pz=fromZ+(endZ-fromZ)*ease;render();if(t<1)frame=requestAnimationFrame(tick);else{frame=0;remember();}}frame=requestAnimationFrame(tick);
 }
 function walk(dir){const f=dir==='forward'?1:dir==='back'?-1:0,r=dir==='right'?1:dir==='left'?-1:0;move(tx+WALK_STEP*(f*Math.sin(yaw)+r*Math.cos(yaw)),tz+WALK_STEP*(f*Math.cos(yaw)-r*Math.sin(yaw)));}
 function load(r){stop();loadedRoom=r;const t=++token;ready=false;({yaw,pitch,zoom,px,pz}=walkMemory.get(r)||{yaw:0,pitch:0,zoom:.85,px:0,pz:0});tx=px;tz=pz;gl.clearColor(.03,.06,.09,1);gl.clear(gl.COLOR_BUFFER_BIT);for(const b of $('panorama-hotspots').children)b.hidden=true;$('panorama-compass').textContent='Raum wird geladen …';const img=new Image();img.onload=()=>{if(t!==token)return;gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);ready=true;render()};img.onerror=()=>{if(t!==token)return;if(panoramaDialog.open)panoramaDialog.close();say('Panoramabild konnte nicht geladen werden.','SYSTEM',false);};img.src=`panorama-${r+1}.webp`;}
 const clampPitch=()=>{pitch=Math.max(-1.35,Math.min(1.35,pitch));yaw=((yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;};
 function targetAt(e){if(!ready)return {i:-1,floor:false};const rect=canvas.getBoundingClientRect();const x=(2*(e.clientX-rect.left)/rect.width-1)*(rect.width/rect.height)*zoom,y=(1-2*(e.clientY-rect.top)/rect.height)*zoom;const hit=shellPoint(origin(),viewRay(x,y,yaw,pitch)),[hx,hy,hz]=hit.p;return {i:panoramaHit(panoramaRoom,Math.atan2(hx,hz),Math.atan2(hy,Math.hypot(hx,hz))),floor:hit.floor,p:hit.p};}
 canvas.addEventListener('pointerdown',e=>{if(held||e.button!==0)return;held={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!held){if(e.pointerType==='mouse'){const h=targetAt(e);canvas.style.cursor=h.i>=0?'pointer':h.floor?'crosshair':'grab';}return;}if(held.id!==e.pointerId)return;if(!held.moved&&Math.hypot(e.clientX-held.startX,e.clientY-held.startY)<8)return;held.moved=true;const k=2*zoom/Math.max(180,canvas.clientHeight);yaw-=(e.clientX-held.x)*k;pitch+=(e.clientY-held.y)*k;clampPitch();held.x=e.clientX;held.y=e.clientY;render();});
 canvas.addEventListener('pointerup',e=>{if(held?.id!==e.pointerId)return;const tap=!held.moved&&Math.hypot(e.clientX-held.startX,e.clientY-held.startY)<8;held=null;if(tap){const h=targetAt(e);if(h.i>=0)inspectPanorama(h.i);else if(h.floor)move(h.p[0]*.85,h.p[2]*.85);}remember();});
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(held?.id===e.pointerId)held=null;});
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.45,Math.min(1.25,zoom+e.deltaY*.001));render();remember()},{passive:false});
 canvas.addEventListener('keydown',e=>{const k=e.key.toLowerCase(),dirs={w:'forward',s:'back',a:'left',d:'right'};if(dirs[k]){e.preventDefault();walk(dirs[k]);return;}if(!['arrowleft','arrowright','arrowup','arrowdown','+','-'].includes(k))return;e.preventDefault();if(k==='arrowleft')yaw-=.15;if(k==='arrowright')yaw+=.15;if(k==='arrowup')pitch+=.15;if(k==='arrowdown')pitch-=.15;if(k==='+')zoom=Math.max(.45,zoom-.1);if(k==='-')zoom=Math.min(1.25,zoom+.1);clampPitch();render();remember();});
 window.addEventListener('resize',render);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();panoramaDialog.close();panoramaRenderer=null;});return {load,render,walk,stop,forget(){stop();loadedRoom=-1},center(i){const [x,y,z]=worldFor(panoramaRoom,i).map((v,k)=>v-origin()[k]);yaw=Math.atan2(x,z);pitch=Math.atan2(y,Math.hypot(x,z));clampPitch();render();remember()},reset(){stop();yaw=0;pitch=0;zoom=.85;px=pz=tx=tz=0;render();remember()}};
}

for(const el of document.querySelectorAll(".difficulty-select"))el.addEventListener("change",()=>changeDifficulty(el.value));
$("panorama-hint").onclick=requestHint;updateDifficulty();
