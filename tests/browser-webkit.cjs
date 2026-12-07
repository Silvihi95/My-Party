const {webkit, devices}=require('playwright');
const assert=require('node:assert/strict');

const base=new URL(process.env.PARTY_TEST_URL || 'http://127.0.0.1:3000/').href;
(async()=>{
  const browser=await webkit.launch();
  const context=await browser.newContext(devices['iPad Pro 11 landscape']);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base);
  const links=await page.locator('.game a').evaluateAll(nodes=>nodes.map(link=>link.href));
  assert.equal(links.length,15);
  for(const link of links){
    await page.goto(link);
    await page.getByText('Wie funktioniert’s?',{exact:true}).click();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,link);
  }
  await page.goto(base+'games/my-hits/index.html');
  await page.getByText('Offline-Übung mit Hinweisen starten').click();
  await page.locator('#tableToggle').check();
  await page.locator('#startBtn').click();
  await page.locator('#tableBoard [data-team="0"] [data-action="drawBtn"]').click();
  await page.locator('#tableBoard [data-team="0"] .slot').first().click();
  await page.locator('#tableBoard [data-team="0"] [data-action="confirmPlacementBtn"]').click();
  await page.locator('#tableBoard [data-team="1"].active').waitFor({timeout:8000});
  await page.goto(base+'lobby.html?emulator=1');
  await page.locator('#name').fill('WebKit');
  await page.locator('#create').click();
  await page.getByText('Verbunden.',{exact:true}).first().waitFor();
  assert.ok(await page.locator('img.qr').getAttribute('src'));
  assert.deepEqual(errors,[]);
  console.log('OK: WebKit mit 15 lokalen Einstiegen, iPad-Tischmodus, Firebase-Lobby und QR-Bild');
  await browser.close();
})().catch(error=>{console.error(error);process.exit(1)});
