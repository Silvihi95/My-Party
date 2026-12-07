const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict');
const base=new URL(process.env.PARTY_TEST_URL || 'http://127.0.0.1:3000/').href;
const url=base+'lobby.html?emulator=1';
const waitText=(page,text)=>page.getByText(text,{exact:true}).first().waitFor({timeout:8000});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox']});
 const errors=[];
 const context=await browser.newContext({viewport:{width:1180,height:820}});
 const host=await context.newPage();
 context.on('page',p=>p.on('pageerror',e=>errors.push('Gastgeber: '+e.message)));
 host.on('pageerror',e=>errors.push('Gastgeber: '+e.message));
 await host.goto(url);
 await host.locator('#name').fill('Pat');await host.locator('#create').click({timeout:7000});
 await waitText(host,'Verbunden.');
 const code = new URL(host.url()).searchParams.get('room');
 assert.equal(code.length,12);
 const players=[];
 for(const [index,name] of ['Alex','Bo','Kim'].entries()){
  const profile=await browser.newContext(index===1?devices['Galaxy S9+']:devices['iPhone 13']);
  const p=await profile.newPage();p.on('pageerror',e=>errors.push(name+': '+e.message));
  await p.goto(url+'&room='+code);await p.locator('#name').fill(name);await p.locator('#join').click();await waitText(p,'Verbunden.');
  await p.getByText('Ich bin bereit',{exact:true}).click();await p.getByText('Bereitschaft aufheben',{exact:true}).waitFor();players.push([profile,p]);
 }
 const roster=host.locator('#roster');
 await roster.getByLabel('Team für Alex').selectOption({value:'0'});
 await roster.getByLabel('Team für Bo').selectOption({value:'1'});
 await roster.getByLabel('Team für Kim').selectOption({value:'0'});
 await sleep(350);
 const [p1,p2,p3]=players.map(p=>p[1]), panel=host.locator('#play');
 async function start(game){
   await panel.getByRole('combobox',{name:'Spiel',exact:true}).selectOption(game);
   await panel.getByText('Spiel starten',{exact:true}).click();
   await panel.getByText('Partie abbrechen',{exact:true}).waitFor({timeout:7000});
 }
 async function abort(){
   host.once('dialog',d=>d.accept());
   await panel.getByText('Partie abbrechen',{exact:true}).click();
   await panel.getByText('Spiel starten',{exact:true}).waitFor({timeout:7000});
 }
 async function formValue(p,value) {
   await p.getByRole('textbox',{name:/Deine Schätzung|Deine Antwort|Deine erfundene Antwort|Dein Tipp/}).fill(value);
   await p.getByText('Verdeckt abgeben',{exact:true}).click();
   await waitText(p,'Antwort abgegeben.');
 }
 async function endRound() {
   await panel.getByText('Eingaben schließen',{exact:true}).click();
   await panel.getByText('Auswertung veröffentlichen',{exact:true}).click();
   await panel.getByText('Nächste Runde',{exact:true}).waitFor();
 }
 await start('my-guess');
 await formValue(p1,'0,5');await formValue(p2,'1');await formValue(p3,'-2');
 await players[0][0].setOffline(true);
 await p1.getByText(/Verbindung unterbrochen/).first().waitFor({timeout:8000});
 await players[0][0].setOffline(false);
 await waitText(p1,'Verbunden.');await waitText(p1,'Antwort abgegeben.');
 await p1.reload();await waitText(p1,'Verbunden.');await waitText(p1,'Antwort abgegeben.');
 assert.equal(await p2.locator('#play').getByText('0,5',{exact:true}).count(),0);
 await endRound();await waitText(p2,'Alex · 0,5');await panel.getByText('Nächste Runde',{exact:true}).click();
 await p1.locator('#answer-form').waitFor();
 await abort();console.log('Schätzduell mit Synchronisation, vertraulichen Eingaben und Wiederverbindung');
 for(const game of ['my-quiz','my-higher']){
   await start(game);
   for(const p of [p1,p2,p3]){await p.locator('#answer-form button').first().click();await waitText(p,'Antwort abgegeben.');}
   await endRound(); await panel.getByText('Nächste Runde',{exact:true}).click();await abort();console.log(game);
 }
 await start('match');await formValue(p1,'Zug');await formValue(p2,'zug');await formValue(p3,'Auto');
 await endRound();await panel.getByText('Nächste Runde',{exact:true}).click();await abort();console.log('match');
 await start('top');for(const p of [p1,p2,p3]){
   await p.locator('#answer-form textarea').fill('Sand\nWasser');await p.getByText('Verdeckt abgeben',{exact:true}).click();await waitText(p,'Antwort abgegeben.');}
 await endRound();await panel.getByText('Nächste Runde',{exact:true}).click();await abort();console.log('top');
 await start('my-imposter');
 const roles=await Promise.all([p1,p2,p3].map(p=>p.locator('#private-role p').first().textContent()));
 assert.equal(roles.filter(r=>r.includes('Du bist der Imposter')).length,1);
 await panel.getByText('Geheime Abstimmung eröffnen').click();
 for(const [i,p] of [p1,p2,p3].entries()){
   const buttons=p.locator('#answer-form button');
   const imposter=roles.findIndex(role=>role.includes('Du bist der Imposter'));
   if(i!==imposter)await buttons.getByText(['Alex','Bo','Kim'][imposter],{exact:true}).click();
   else await buttons.first().click();
   await waitText(p,'Antwort abgegeben.');
 }
 await panel.getByText('Eingaben schließen').click();await panel.getByText('Auswertung veröffentlichen').click();
 const imposter=roles.findIndex(role=>role.includes('Du bist der Imposter'));
 await formValue([p1,p2,p3][imposter],'Kein richtiger Tipp');
 await endRound(); await panel.getByText('Nächste Runde',{exact:true}).click();await abort();console.log('Imposter mit Einzelrollen, Wahl und letztem Tipp');
 await start('lie');
 await formValue(p1,'Falsche Antwort A');await formValue(p2,'Falsche Antwort B');await formValue(p3,'Falsche Antwort C');
 await panel.getByText('Eingaben schließen').click();await panel.getByText('Auswertung veröffentlichen').click();
 for(const p of [p1,p2,p3]){await p.locator('#answer-form button:enabled').first().click();await waitText(p,'Antwort abgegeben.');}
 await endRound();await panel.getByText('Nächste Runde',{exact:true}).click();await abort();console.log('Lügenbaron mit zwei verdeckten Phasen');
 await start('city');
 for(const p of [p1,p2,p3]){await p.locator('#answer-form input').first().fill('Test');await p.getByText('Verdeckt abgeben').click();await waitText(p,'Antwort abgegeben.');}
 await panel.getByText('Eingaben schließen').click();await panel.getByText('Wertung veröffentlichen').click();
 await panel.getByText('Nächste Runde',{exact:true}).click();await abort();console.log('Stadt, Land, Chaos');
 for(const game of ['my-words','mime','draw']){
   await start(game);
   const participants=[p1,p2,p3];
   const lead=await Promise.any(participants.map(p=>p.locator('#private-role p').first().waitFor({timeout:2500}).then(()=>p)));
   await panel.getByText('Countdown starten').click();
   if(game==='draw'){
     const pad=lead.locator('canvas');await pad.waitFor();
     const rect=await pad.boundingBox();
     await lead.mouse.move(rect.x+15,rect.y+15);await lead.mouse.down();await lead.mouse.move(rect.x+100,rect.y+80,{steps:10});await lead.mouse.up();
     await host.waitForFunction(()=>{const c=document.querySelector('canvas');return c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x);});
   }
   await panel.getByText('Eingaben schließen').click();await panel.getByText('Mündlich erraten').click();
   await panel.getByText('Nächste Runde',{exact:true}).click();await abort();console.log(game);
 }
 await start('bomb');
 await panel.getByText('Countdown starten').click();
 const carrier=await Promise.any([p1,p2,p3].map(p=>p.locator('#answer-form').waitFor({timeout:3000}).then(()=>p)));
 await formValue(carrier,'Beispielbegriff');
 await panel.getByText('Begriff prüfen').click();await panel.getByText('Begriff akzeptieren').click();
 await panel.getByText(/Schon genannt: Beispielbegriff/).waitFor();await abort();console.log('Bombe mit Zugwechsel');
 await start('my-drinks');
 if(await panel.getByText('Countdown starten').count())await panel.getByText('Countdown starten').click();
 await panel.getByText('Eingaben schließen').click();
 const evaluate=panel.getByText('Auswerten',{exact:true}).or(panel.getByText('Auswertung veröffentlichen',{exact:true})).first();
 const nextChaos=panel.getByText('Nächste Runde',{exact:true});
 await evaluate.or(nextChaos).first().waitFor();
 if(await evaluate.count())await evaluate.click();
 await panel.getByText('Nächste Runde',{exact:true}).click();await abort();console.log('Party-Chaos');
 await start('my-hits');
 const popup=host.waitForEvent('popup');await panel.getByText('Hit-Duell-Fenster öffnen').click();
 const hit=await popup;await hit.route(/open\.spotify\.com/,r=>r.abort());
 await hit.getByText('Offline-Übung mit Hinweisen starten').click();await hit.locator('#startBtn').click();await hit.locator('#drawBtn').click();
 await panel.getByText('Song-Tipps schließen',{exact:true}).waitFor();
 const hitter=await Promise.any([p1,p2,p3].map(p=>p.getByLabel('Zeitstrahl-Lücke').waitFor({timeout:2500}).then(()=>p)));
 await hitter.getByText('Verdeckt abgeben').click();await waitText(hitter,'Antwort abgegeben.');
 await panel.getByText('Song-Tipps schließen',{exact:true}).click();
 await panel.getByText('Smartphone-Tipp übernehmen',{exact:true}).click();
 await panel.getByText('Nächsten Song im Hit-Duell-Fenster starten.',{exact:true}).waitFor();
 await hit.locator('#nextTurnBtn').click();await hit.locator('#drawBtn').click();await panel.getByText('Song-Tipps schließen').waitFor();
 await abort();await hit.close();console.log('Hit-Duell Controller und Hauptgerät mit offline Übungsdeck');
 await panel.getByText('Party-Meisterschaft starten',{exact:true}).first().click();
 await panel.getByRole('combobox',{name:'Format',exact:true}).selectOption('custom');await panel.getByLabel('Blitzduell',{exact:true}).check();
 await panel.getByRole('button',{name:'Meisterschaft starten',exact:true}).click();
 for(let i=0;i<4;i++){
   await panel.getByText('Runde starten',{exact:true}).click();
   await panel.locator('.flash-pads button').first().dispatchEvent('pointerdown',{button:0,pointerId:1});
   await panel.getByText('Rundenergebnis übernehmen',{exact:true}).click();
   await panel.getByText(i===3?'Partie abschließen':'Nächste Runde',{exact:true}).click();
 }
 await panel.getByText('🏆 Team 1 gewinnt die Meisterschaft!',{exact:true}).waitFor();
 await host.reload();await waitText(host,'Verbunden.');await panel.getByText('🏆 Team 1 gewinnt die Meisterschaft!',{exact:true}).waitFor();
 assert.equal(await host.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('partyLog/')).length),2);
 assert.equal(await p1.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),true);
 assert.equal(await p2.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),true);
 assert.deepEqual(errors,[]);
 console.log('Blitzduell am Hauptgerät, Raumturnier, Wiederaufnahme und Statistik ohne Duplikate');
 await browser.close();
})().catch(err=>{console.error(err);process.exit(1)});
