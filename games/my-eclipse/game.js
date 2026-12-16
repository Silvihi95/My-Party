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
function renderNav(){$('nav').replaceChildren(...rooms.slice(0,state.open+1).map((r,i)=>{let b=btn((i+1)+' · '+r,()=>enter(i));b.setAttribute('aria-pressed',i===state.room);return b}))}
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
function draw(){let sc=$('scene');sc.replaceChildren();let photo=document.createElement("img");photo.className="room-photo";photo.src=`room-${state.room+1}.webp`;photo.alt=rooms[state.room];sc.append(photo);sc.dataset.sector=state.room;sc.dataset.stable=String(!!(state.flags.bus||state.end));sc.classList.toggle('show',marks);objects[state.room].forEach(([x,y,w,h,n],i)=>{let b=btn('',()=>play(()=>interact(state.room,i)));b.className='hot';b.setAttribute('aria-label',n);b.style.cssText=`left:${x/9.6}%;top:${y/5.4}%;width:${w/9.6}%;height:${h/5.4}%`;sc.append(b)});let list=$("object-list");list.hidden=!marks;list.replaceChildren(...objects[state.room].map((o,i)=>btn(o[4],()=>play(()=>interact(state.room,i)))))}
const arrival=['Die Schleuse fällt ins Schloss. Ein schwaches Funksignal dringt durch die Stille.','Auf dem Schreibtisch liegt eine hastig verlassene Akte.','Ein dumpfes Brummen erfüllt den Raum. Die Anlage wartet auf ein Steuermodul.','Hinter dem Glas pulsiert ein fremdartiges Licht.','Die letzte Entscheidung liegt vor dir.'];
function enter(i){state.room=i;save();$('room').textContent=rooms[i];$('progress').textContent=`SEKTOR ${i+1} / 5 · ${state.end?'MISSION BEENDET':'MISSION AKTIV'}`;draw();renderNav();renderInv();say(state.end||arrival[i],'Erzählerin',false)}
function interact(r,i){if(state.end){say(state.end);return}tone(170,.09);if(r===0){if(i===0){say('Spind A-12 ist offen. Zwischen einer Jacke und einem Helm liegt eine Zugangskarte.');if(!state.flags.card){give('Zugangskarte');flag('card')}}if(i===1){if(state.flags.access){say('Zutritt bereits freigegeben.');return}if(use('Zugangskarte')){consume('Zugangskarte');flag('access');unlock(1);draw();say('Identität bestätigt. Forschungssektor freigegeben.','SYSTEM')}else say('Das Lesegerät verlangt eine Zugangskarte.','SYSTEM')}if(i===2){if(state.open>=1)enter(1);else say('Die Tür ist magnetisch verriegelt.')}if(i===3)say('Hier ist Voss. Wenn Sie mich hören: Vertrauen Sie nicht der automatischen Abschaltung. Suchen Sie meine Aufzeichnungen.','Dr. Voss')}
if(r===1){if(i===0){say('Im Schrank liegt ein tragbares Steuermodul. Auf dem Etikett steht: Hilfsbus.');if(!state.flags.module){give('Steuermodul');flag('module')}}if(i===1){flag('note');say('Voss hat notiert: Der Hilfsbus braucht zuerst Kühlung, dann Synchronisation, zuletzt Freigabe. Die Hauptanlage darf dabei nicht neu gestartet werden.','Dr. Voss')}if(i===2){flag('archive');say('Das Archiv zeigt einen manuell erzwungenen Versuchsbeginn. Voss hatte die Freigabe ausdrücklich verweigert. Der Technikraum ist jetzt zugänglich.','SYSTEM');unlock(2)}if(i===3){flag('identity');say('Die Versuchskammer enthält kein gewöhnliches Energieprojekt. Die Bezeichnung ECLIPSE-07 wurde aus dem öffentlichen Bericht entfernt.')}}
if(r===2){if(i===0){if(state.flags.power){say('Das Modul ist eingerastet.');return}if(use('Steuermodul')){consume('Steuermodul');flag('power');draw();say('Hilfsbus verfügbar. Die Steuerung kann jetzt konfiguriert werden.','SYSTEM')}else say('Ein leerer Schacht für das Hilfsbus-Modul.')}if(i===1){if(!state.flags.power){say('Keine Verbindung zum Hilfsbus.');return}if(state.flags.bus){say('Hilfsbus stabil.');return}let order=[];function choose(n){order.push(n);if(order.length===3){if(order.join(',')==='Kühlung,Synchronisation,Freigabe'){flag('bus');unlock(3);draw();say('Hilfsbus stabil. Versuchslabor entriegelt.','SYSTEM')}else say('Reihenfolge abgelehnt. Die Schutzschaltung setzt die Eingabe zurück.','SYSTEM')}else busDialog()}function busDialog(){modal('Bus-Steuerung','Eingabe: '+(order.join(' → ')||'—'),['Freigabe','Kühlung','Synchronisation'].filter(n=>!order.includes(n)).map(n=>[n,()=>choose(n)]),true)}busDialog()}if(i===2)say('Der Kühlkreis ist vom Hauptsystem getrennt. Das erklärt den Hinweis auf dem Schreibtisch.')}
if(r===3){if(i===0){flag('probe');say('Die Messungen zeigen ein wiederkehrendes Antwortmuster. Das Signal reagiert auf die Versuche, es abzuschalten.','SYSTEM')}if(i===1){flag('chamber');say('Das Licht reagiert auf deine Nähe. Ein tiefer Ton verändert sich. Es wirkt weniger wie eine Maschine als wie eine Antwort.')}if(i===2){if(!state.flags.probe||!state.flags.chamber){say('Der Schrank verlangt eine bestätigte Analyse der Kammer.');return}if(!state.flags.sample){flag('sample');give('Messprotokoll');draw();unlock(4);say('Analyse abgeschlossen. Das Messprotokoll ermöglicht den Zugriff auf das Kontrollzentrum.','SYSTEM')}else say('Das Messprotokoll wurde entnommen.')}}
if(r===4){if(i===0){flag('voss');say('Voss hier. Die Kammer reagiert auf uns. Wenn Sie die Daten sichern, können wir beweisen, was Kern getan hat. Sie müssen die Verbindung aber stabilisieren.','Dr. Voss')}if(i===1){if(!state.flags.data){if(use('Messprotokoll')){consume('Messprotokoll');flag('data');say('Messprotokoll geladen. Zwei Schutzprogramme stehen bereit.','SYSTEM')}else {say('Für die Entscheidung fehlt das Messprotokoll.');return}}else say('Zwei Schutzprogramme stehen bereit.','SYSTEM');action('Schutzprogramme ansehen',()=>modal('Letzte Entscheidung','Isolieren beendet den Versuch sofort. Stabilisieren erhält das Signal und benötigt das gesicherte Archiv.',[['Isolieren',()=>finish(false)],['Stabilisieren',()=>{if(state.flags.evidence&&state.flags.voss)finish(true);else say('Stabilisierung nicht freigegeben. Beweissicherung und Funkfreigabe fehlen.','SYSTEM')}]],true))}if(i===2){flag('evidence');say('Die ursprüngliche Freigabe und Voss’ Widerspruch sind gesichert. Kern hat die Sicherheitssperre bewusst umgangen.','SYSTEM')}if(i===3)say('Die Telemetrie zeigt, dass die Reaktion nicht aggressiv ist. Der Ausschlag folgt dem Schutzsignal.')}}
function finish(good){state.end=good?'MISSION ERFOLGREICH. Die Kammer ist stabil, die Beweise sind gesichert. Voss antwortet: Wir haben es geschafft. Jetzt wird die Wahrheit ans Licht kommen.':'MISSION BEENDET. Das Experiment ist isoliert. Die Gefahr ist gebannt, doch das Signal verstummt. Was in der Kammer war, bleibt ungewiss.';save();enter(4);tone(392,.8);tone(523,1.5);modal('ECLIPSE · Ende',state.end,[['Zur Startseite',()=>location.href='../../index.html']])}
$('hint').onclick=()=>say([state.flags.access?'Gehe durch die Schleusentür.':state.flags.card?'Wähle die Zugangskarte im Inventar und berühre das Pult.':'Untersuche die Spinde.',state.open>=2?'Der Technikraum ist erreichbar.':'Sieh dir Schrank, Notiz und Computer an.',!state.flags.power?'Setze das Steuermodul in den Schacht ein.':!state.flags.bus?'Die Notiz aus dem Büro beschreibt die Reihenfolge.':'Gehe ins Versuchslabor.',!state.flags.probe||!state.flags.chamber?'Untersuche Terminal und Kammer.':'Öffne den Sicherungsschrank.',!state.flags.data?'Wähle das Messprotokoll und berühre das Kontrollpult.':'Funk und Archiv eröffnen eine weitere Möglichkeit.'][state.room],'Hinweis',false);
$('marks').onclick=()=>{marks=!marks;draw();$('marks').textContent=marks?'Objekte verbergen':'Objekte anzeigen'};$('audio').onclick=toggle;$('replay').onclick=async()=>{if(!enabled)await toggle();if(lastVoice)speak(...lastVoice)};$('close').onclick=()=>$('modal').close();$('settings').onclick=()=>{modal('Audio & Optionen','');let b=$('mb');b.append(btn('Stimmen '+(voice?'aus':'an'),()=>{voice=!voice;if(!voice)stopVoice();$('modal').close()}));for(let [label,val,fn] of [['Musik & Effekte',vol,v=>{vol=v;if(bus)bus.gain.value=v}],['Stimmen',speechVol,v=>{speechVol=v;if(clip)clip.volume=v}]]){let l=document.createElement('label');l.textContent=label;let a=document.createElement('input');a.type='range';a.min=0;a.max=1;a.step=.05;a.value=val;a.oninput=()=>fn(+a.value);l.append(a);b.append(l)}};
async function start(){const session=online;if(!enabled)await toggle();if(online!==session)return;$('intro').hidden=true;$('game').hidden=false;enter(state.room);if(!online&&!state.log.length)say('Sie sind in Sektor eins. Eine kritische Abweichung wurde festgestellt. Die Schleuse bleibt verriegelt.','SYSTEM')}$('start').onclick=start;$('new').onclick=()=>modal('Neues Spiel','Der bisherige Fortschritt wird gelöscht.',[['Neu beginnen',()=>{state=newState();selected='';save();start()}]]);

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
