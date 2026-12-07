const {chromium, devices} = require('playwright');
const assert=require('node:assert/strict');
const base=new URL(process.env.PARTY_TEST_URL || 'http://127.0.0.1:3000/').href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1024,height:768}});
 await ctx.route(/open\.spotify\.com/,route=>route.abort());
 const page=await ctx.newPage(), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.status()+' '+r.url());});
 await page.goto(base+'manifest.json');
 await page.evaluate(async () => { const legacy=await caches.open('my-party-v32'); await legacy.put(new Request(location.href),new Response('alt')); });
 await page.goto(base); await page.getByRole('heading',{name:'Wer ist bereit für eine Runde?'}).waitFor();
 await page.waitForFunction(()=>navigator.serviceWorker.controller);
 assert.equal(await page.evaluate(async ()=>(await caches.keys()).includes('my-party-v32')),false);
 const links=await page.locator('.game a').evaluateAll(as=>as.map(a=>a.href));
 assert.equal(links.length,15);
 for(const link of links){
   await page.goto(link);
   await page.getByText('Wie funktioniert’s?',{exact:true}).click();
   await page.waitForTimeout(100);
   console.log('Lokaler Einstieg',new URL(link).pathname);
 }
 await page.goto(base+'games/my-hits/index.html');
 await page.getByText('Offline-Übung mit Hinweisen starten').click();
 await page.locator('#tableToggle').check();await page.locator('#startBtn').click();
 await page.locator('#tableBoard [data-team="0"] [data-action="drawBtn"]').click();
 await page.locator('#tableBoard [data-team="0"] [data-action="swapBtn"]').click();
 await page.getByText(/2 🪙|🪙 2/).first().waitFor();
 await page.locator('#tableBoard [data-team="0"] .slot').first().click();
 await page.locator('#tableBoard [data-team="0"] [data-action="confirmPlacementBtn"]').click();
 await page.locator('#tableBoard [data-team="1"].active').waitFor({timeout:8000});
 await page.goto(base+'games/draw/index.html');
 await page.getByText('Los geht’s').click();await page.getByText('Begriff anzeigen').click();await page.getByText('Runde starten').click();
 await page.locator('canvas').waitFor();
 const box=await page.locator('canvas').boundingBox();
 await page.mouse.move(box.x+20,box.y+20);await page.mouse.down();await page.mouse.move(box.x+100,box.y+100,{steps:10});await page.mouse.up();
 await page.getByText('Erraten!',{exact:true}).click();
 await page.goto(base+'games/my-guess/index.html');await page.locator('#start').click();
 assert.equal(await page.locator('input[type=password]').count(),2);
 for(let i=0;i<5;i++){
  if(await page.locator('input[type=password]').count()===0)break;
  await page.locator('input[type=password]').first().fill('-123');
  await page.getByText('Schätzung abgeben',{exact:true}).first().click();
  await page.locator('input[type=password]').fill('123,5');
  await page.getByText('Schätzung abgeben',{exact:true}).click();
  const next=page.getByText('Nächste Runde',{exact:true}).first();
  if(await next.count())await next.click();else break;
 }
 await page.goto(base+'games/my-quiz/index.html');await page.getByText('Spiel starten',{exact:true}).click();
 await page.getByText('100',{exact:true}).first().click();await page.locator('button[data-answer]').first().click();await page.getByText('Weiter',{exact:true}).click();
 await page.goto(base+'games/my-higher/index.html');await page.getByText('Spiel starten',{exact:true}).click();await page.getByText('Gleich',{exact:true}).first().click();await page.getByText('Weiter',{exact:true}).click();
 await page.goto(base+'games/my-words/index.html');await page.getByText('Spiel starten',{exact:true}).click();await page.getByText('Bereit? Zeit starten!').click();assert.equal(await page.locator('.word li').count(),5);
 await page.goto(base+'games/my-imposter/index.html');await page.getByText('Spiel starten',{exact:true}).click();await page.getByText('Meine Rolle ansehen').click();await page.getByText('Verbergen & weiter').click();
 await page.goto(base+'games/my-drinks/index.html');await page.locator('#mode').selectOption({label:'5-Sekunden-Challenge'});await page.locator('#start').click();await page.getByText('Countdown starten').click();
 await page.getByText(/Spieler 1: 1/).waitFor({timeout:8000});
 await page.goto(base+'tournament.html');
 await page.getByText('Individuelle Spielauswahl').click();
 await page.getByLabel('Gleich gedacht!').count().then(n=>assert.equal(n,0));
 await page.getByLabel('Blitzduell',{exact:true}).check();
 await page.getByText('Auswahl starten').click();await page.getByText('Spiel öffnen').click();await page.getByText('Los geht’s').click();
 for(let i=0;i<10;i++){
   await page.locator('.flash-pads button').first().dispatchEvent('pointerdown',{button:0,pointerId:1});
   await page.getByText('Weiter',{exact:true}).click();
 }
 await page.getByText('Zur Meisterschaft und Zwischenwertung').click();
 await page.getByText(/gewinnt die Meisterschaft/).waitFor();
 await page.goto(base+'stats.html');
 await page.getByRole('heading',{name:'Team-Bestenliste'}).waitFor();
 assert.equal(await page.getByText(/Team 1/).count()>0,true);
 const download=page.waitForEvent('download');await page.getByText('Verlauf als JSON exportieren').click();assert.equal((await download).suggestedFilename(),'my-party-statistiken.json');
 await page.goto(base);await page.waitForFunction(()=>navigator.serviceWorker.controller);
 await ctx.setOffline(true);
 await page.goto(base+'games/draw/index.html');
 await page.getByText('Los geht’s').click();await page.getByText('Begriff anzeigen').click();await page.getByText('Runde starten').click();await page.locator('canvas').waitFor();
 const pdf=await page.goto(base+'Spielanleitung.pdf');
 assert.match(pdf.headers()['content-type'],/application\/pdf/); 
 await ctx.setOffline(false);
 for(const dims of [[390,844],[768,1024],[1180,820],[1440,900]]){
   await page.setViewportSize({width:dims[0],height:dims[1]});
   await page.goto(base);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),true);
 }
 assert.deepEqual(errors,[]);
 console.log('OK: 15 Einstiege, Teilabläufe, Tischmodus, Turnier, Export, vier Viewports, Offline-Zeichnen und PDF');
 await browser.close();
})().catch(err=>{console.error(err);process.exit(1)});
