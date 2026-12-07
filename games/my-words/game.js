'use strict';
const raw=`Alltag|Zahnbürste|Zähne,Pasta,Bad,putzen,Borsten
Alltag|Regenschirm|Regen,nass,Wetter,aufspannen,Schutz
Alltag|Kühlschrank|kalt,Essen,Küche,Gefrierfach,Tür
Alltag|Staubsauger|Boden,Schmutz,saugen,Beutel,putzen
Alltag|Wecker|morgens,schlafen,klingeln,Uhr,aufstehen
Alltag|Schlüssel|Tür,Schloss,öffnen,Metall,Auto
Alltag|Spiegel|Gesicht,Glas,Reflexion,Bad,sehen
Alltag|Waschmaschine|Wäsche,Trommel,sauber,Waschmittel,schleudern
Alltag|Kopfhörer|Musik,Ohren,hören,Kabel,Bluetooth
Alltag|Fernbedienung|Fernseher,Knopf,Kanal,Batterie,umschalten
Alltag|Koffer|Reise,Urlaub,packen,Gepäck,Rollen
Alltag|Kerze|Flamme,Wachs,Docht,Licht,anzünden
Essen|Pizza|Italien,Teig,Käse,Tomate,Ofen
Essen|Pommes|Kartoffel,frittieren,Ketchup,Salz,Stäbchen
Essen|Spaghetti|Nudeln,Italien,lang,Soße,Gabel
Essen|Popcorn|Kino,Mais,platzen,süß,salzig
Essen|Schokolade|Kakao,süß,Tafel,braun,Milch
Essen|Pfannkuchen|Teig,Pfanne,Eier,Mehl,wenden
Essen|Erdbeere|rot,Frucht,Samen,Sahne,Sommer
Essen|Käse|Milch,gelb,Loch,Maus,Schimmel
Essen|Döner|Fladenbrot,Fleisch,Salat,Spieß,Soße
Essen|Gummibärchen|Haribo,süß,Gelatine,bunt,Bär
Essen|Honig|Biene,süß,Glas,golden,Brot
Essen|Zitrone|sauer,gelb,Frucht,Saft,Vitamin
Tiere|Katze|miauen,Schnurren,Maus,Fell,Kater
Tiere|Pinguin|Eis,Vogel,schwarz,weiß,Antarktis
Tiere|Giraffe|Hals,lang,Afrika,Flecken,Blätter
Tiere|Elefant|Rüssel,groß,grau,Stoßzahn,Ohren
Tiere|Igel|Stacheln,Garten,Winterschlaf,rollen,klein
Tiere|Flamingo|rosa,Vogel,Bein,Wasser,stehen
Tiere|Känguru|Australien,Beutel,hüpfen,Junges,Boxen
Tiere|Oktopus|Meer,acht,Arme,Tinte,Saugnapf
Tiere|Faultier|langsam,Baum,schlafen,hängen,Regenwald
Tiere|Eule|Nacht,Vogel,Augen,weise,fliegen
Tiere|Delfin|Meer,springen,Säugetier,Flosse,Schwimmen
Tiere|Zebra|Streifen,schwarz,weiß,Pferd,Afrika
Freizeit|Snowboard|Schnee,Brett,Winter,Piste,Bindung
Freizeit|Fotografie|Kamera,Bild,Objektiv,Auslöser,Licht
Freizeit|Karaoke|singen,Mikrofon,Lied,Text,Bühne
Freizeit|Camping|Zelt,Schlafsack,Natur,Urlaub,Feuer
Freizeit|Bowling|Kugel,Kegel,Bahn,Strike,werfen
Freizeit|Schach|König,Dame,Brett,Figur,matt
Freizeit|Yoga|Matte,Atmung,Dehnung,Entspannung,Übung
Freizeit|Kino|Film,Leinwand,Popcorn,Sitz,Tickets
Freizeit|Puzzle|Teile,Bild,zusammen,legen,Geduld
Freizeit|Achterbahn|Freizeitpark,schnell,Schienen,Looping,Angst
Freizeit|Gitarre|Saiten,Musik,Instrument,zupfen,Akkord
Freizeit|Wandern|Berg,Schuhe,Rucksack,Weg,laufen
Kurioses|Ohrwurm|Lied,Kopf,Melodie,Musik,ständig
Kurioses|Schluckauf|Hicks,Zwerchfell,Trinken,erschrecken,Geräusch
Kurioses|Kater|Alkohol,Kopfschmerzen,Party,morgens,Katze
Kurioses|Gänsehaut|kalt,Haut,Haare,Angst,Musik
Kurioses|Zeitmaschine|Zukunft,Vergangenheit,Reise,Uhr,Science-Fiction
Kurioses|Einhorn|Pferd,Horn,Magie,Regenbogen,Fabelwesen
Kurioses|Schneemann|Winter,Karotte,Schnee,Kugel,schmelzen
Kurioses|Geisterbahn|Grusel,Freizeitpark,Angst,dunkel,erschrecken
Kurioses|Luftgitarre|Musik,spielen,Instrument,unsichtbar,Rock
Kurioses|Wackelpudding|Dessert,gelieren,wackeln,süß,grün
Kurioses|Schlafwandeln|Nacht,Bett,gehen,träumen,Augen
Kurioses|Sockenmonster|Waschmaschine,Socken,verschwinden,Paar,Monster`;
const cards=raw.split('\n').map(l=>{const [category,word,forbidden]=l.split('|');return {category,word,forbidden:forbidden.split(',')}});
const app=document.querySelector('#app');let names=[],scores=[],deck=[],turn=0,total=6,seconds=60,timer=null,deadline=0,card=null,phase='setup',roundScore=0,skips=0,category='Alle',table=false;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function setup(){clearInterval(timer);phase='setup';document.body.classList.remove('table');app.innerHTML=`<h2>Erklären. Raten. Nicht ausrasten.</h2><p class="muted">Nur die erklärende Person und das kontrollierende Gegnerteam dürfen die Karte sehen.</p><form id="setup"><label>Team 1<input name="a" value="Team 1" required maxlength="30"></label><label>Team 2<input name="b" value="Team 2" required maxlength="30"></label><label>Zeit pro Zug<select name="time"><option>30</option><option selected>60</option><option>90</option></select></label><label>Runden pro Team<select name="rounds"><option>2</option><option selected>3</option><option>5</option></select></label><label>Kategorie<select name="category">${['Alle',...new Set(cards.map(c=>c.category))].map(c=>`<option>${c}</option>`).join('')}</select></label><label><input type="checkbox" name="table" style="width:auto;min-height:auto"> Tischmodus (iPad quer, Gerät zur erklärenden Person drehen)</label><button class="wide">Spiel starten</button></form>`;document.querySelector('#setup').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);names=[f.get('a').trim()||'Team 1',f.get('b').trim()||'Team 2'];scores=[0,0];turn=0;total=2*Number(f.get('rounds'));seconds=Number(f.get('time'));category=f.get('category');table=f.has('table');document.body.classList.toggle('table',table);deck=shuffle(cards.filter(c=>category==='Alle'||c.category===category));ready()}}
function score(){return `<div class="score"><strong>${esc(names[0])}: ${scores[0]}</strong><strong>${esc(names[1])}: ${scores[1]}</strong></div>`}
function ready(){phase='ready';app.innerHTML=`${score()}<h2>${esc(names[turn%2])} ist dran!</h2><p>Zug ${turn+1} von ${total}. Gerät an die erklärende Person geben. Das ratende Team schaut weg.</p><p class="muted">Richtig +1 · Tabuwort −1 · Überspringen kostenlos</p><button class="wide" id="start">Bereit? Zeit starten!</button>`;document.querySelector('#start').onclick=start}
function start(){if(phase!=='ready')return;phase='play';roundScore=0;skips=0;deadline=Date.now()+seconds*1000;nextCard();if(phase==='play')timer=setInterval(tick,100)}
function tick(){if(phase!=='play')return;const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));const el=document.querySelector('#timer');if(el)el.textContent=left+' s';if(!left)end('Zeit abgelaufen!')}
function nextCard(){if(!deck.length){end('Alle Karten dieser Kategorie gespielt!');return}card=deck.pop();app.innerHTML=`${score()}<div class="timer" id="timer" role="timer"></div><div class="word"><small>${esc(card.category)} · GESUCHTER BEGRIFF</small><h2>${esc(card.word)}</h2><small>VERBOTENE WÖRTER</small><ul>${card.forbidden.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div><div class="actions"><button class="good" data-p="1">✓ Richtig</button><button class="bad" data-p="-1">✕ Tabuwort</button><button class="skip" data-p="0">↷ Weiter</button></div><p class="muted">Zugpunkte: ${roundScore} · Übersprungen: ${skips}</p>`;app.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{if(phase!=='play')return;if(Date.now()>=deadline){end('Zeit abgelaufen!');return}const p=Number(b.dataset.p);scores[turn%2]+=p;roundScore+=p;if(!p)skips++;nextCard()});tick()}
function end(message){if(phase!=='play')return;phase='result';clearInterval(timer);app.innerHTML=`${score()}<h2>${esc(message)}</h2><p>${esc(names[turn%2])}: ${roundScore} Punkte in diesem Zug.</p><p>${roundScore>0?'Da hat jemand ordentlich geredet!': 'Reden ist Silber, Raten ist Gold!'}</p><button class="wide" id="next">${turn+1>=total||!deck.length?'Ergebnis anzeigen':'Nächstes Team'}</button>`;document.querySelector('#next').onclick=()=>{turn++;if(turn>=total||!deck.length)finish();else ready()}}
function finish(){phase='finished';app.innerHTML=`${score()}<h2>${scores[0]===scores[1]?'Unentschieden!':esc(names[scores[0]>scores[1]?0:1])+' gewinnt!'}</h2><p>Was für ein Wortgefecht! 🎉</p><button class="wide" id="restart">Neues Spiel</button>`;document.querySelector('#restart').onclick=setup}
document.querySelector('#home').onclick=e=>{if(['ready','play','result'].includes(phase)&&!confirm('Spiel wirklich verlassen?'))e.preventDefault()};setup();
