const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict');
const base=new URL(process.env.PARTY_TEST_URL || 'http://127.0.0.1:3000/').href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox']});
 const ctx=await browser.newContext({...devices['iPad Pro 11 landscape']});
 await ctx.route(/http[s]?:\/\/open\.spotify\.com\//,r=>r.abort());
 const page=await ctx.newPage(),error=[];
 page.on('pageerror',err=>error.push(err.message));
 const text=name=>page.getByText(name,{exact:true}).first();
 const go=async game=>{await page.goto(base+'games/'+game+'/index.html');await text('Los geht’s').click();};
 const count=async game=>page.evaluate(game=>Object.keys(localStorage).filter(k=>k.startsWith('partyLog/')&&JSON.parse(localStorage[k]).game===game).length,game);
 await go('top');
 for(let i=0;i<5;i++){
   for(let j=0;j<10;j++){await page.getByLabel('Euer Tipp').fill('Antwort '+j);await text('Antwort prüfen').click();}
   await text('Weiter').click();
 }
 assert.equal(await count('top'),1);
 await go('match');
 for(let i=0;i<10;i++){
   await page.getByLabel('Team 1',{exact:true}).fill('Zug');await page.getByLabel('Team 2',{exact:true}).fill('Zug');
   await text('Auflösen').click();await text('Gleichwertig · beide +1').click();
 }
 assert.equal(await count('match'),1);
 await go('lie');
 for(let i=0;i<10;i++){
   await page.getByLabel('Deine erfundene Antwort').fill('Lüge A');await text('Verbergen').click();
   await page.getByLabel('Deine erfundene Antwort').fill('Lüge B');await text('Verbergen').click();
   for(let j=0;j<2;j++)await page.locator('#play button').first().click();
   await text('Weiter').click();
 }
 assert.equal(await count('lie'),1);
 await go('mime');
 for(let i=0;i<10;i++){
   await text('Begriff anzeigen').click();await text('Runde starten').click();await text('Erraten!').click();
 }
 assert.equal(await count('mime'),1);
 await page.clock.install();
 await go('bomb');
 for(let i=0;i<10;i++){
   await text('Bombe starten').click();await page.clock.fastForward(31000);await text('Team 2').click();
 }
 assert.equal(await count('bomb'),1);
 await go('city');
 for(let i=0;i<10;i++){
   await text('60 Sekunden starten').click();await page.clock.fastForward(61000);
   await page.getByLabel('Team 1 Punkte').fill('25');await page.getByLabel('Team 2 Punkte').fill('20');
   await text('Punkte übernehmen').click();
 }
 assert.equal(await count('city'),1);
 await page.goto(base+'games/my-imposter/index.html');await text('Spiel starten').click();
 for(let i=0;i<4;i++){await text('Meine Rolle ansehen').click();await text('Verbergen & weiter').click();}
 await text('Abstimmung starten').click();
 for(let i=0;i<4;i++){await text('Jetzt abstimmen').click();await page.locator('#screen button').first().click();}
 const finish=text('Auflösung').or(text('Keine Ahnung'));
 await finish.first().click();
 await text('Partie speichern und beenden').click();
 assert.equal(await count('my-imposter'),1);
 await page.goto(base+'games/my-drinks/index.html');
 await page.locator('#mode').selectOption({label:'Regelchaos'});
 await page.locator('#start').click();
 await text('Regel aktivieren').click();await text('Weiter →').click();await text('Regel aktivieren').click();
 const ruleItems=await page.locator('#rules > p').count();assert.equal(ruleItems,2);
 await text('Regelverstoß erfassen').click();await text('+1 Strafpunkt').click();
 page.once('dialog',d=>d.accept());await text('Runde beenden').click();
 await page.getByText('Das war die Runde!',{exact:true}).waitFor();assert.equal(await count('my-drinks'),1);
 assert.deepEqual(error,[]);
 console.log('OK: vollständige lokale Partien in Top 10, Gleich gedacht!, Lügenbaron, Ohne Worte, Tickende Bombe, Stadt Land Chaos, Imposter und Party-Chaos');
 await browser.close();
})().catch(err=>{console.error(err);process.exit(1)});
