const assert = require('node:assert/strict');
const {chromium,devices} = require('playwright');
const base = new URL(process.env.PARTY_TEST_URL || 'http://127.0.0.1:3000/');
const url = suffix => new URL('adventure/' + suffix,base).href;
const room = url('escape.html?room=lab');
const classic = url('escape-classic.html?room=lab');

(async () => {
  const {expeditions} = await import('../adventure/explore-data.js');
  const stashes = expeditions.lab.sources[0].objects.filter(object=>object.kind==='stash' && !object.needs);
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined});
  const contexts = await Promise.all([browser.newContext(),browser.newContext(devices['iPhone 13'])]);
  const [host,guest] = await Promise.all(contexts.map(profile=>profile.newPage()));
  const errors = [];
  for (const page of [host,guest]) {
    page.setDefaultTimeout(10000);
    page.on('pageerror',error=>errors.push(error.message));
  }
  async function take(page,stash) {
    await page.locator('#stage').getByRole('button',{name:stash.name,exact:true}).click();
    const detail = page.locator('#inspect');
    await detail.getByRole('button',{name:'Fach öffnen',exact:true}).click();
    await detail.getByRole('button',{name:stash.item+' aufnehmen',exact:true}).click();
    await page.locator('#items').getByRole('button',{name:stash.item,exact:true}).waitFor();
    await detail.getByRole('button',{name:'Schließen',exact:true}).click();
  }
  async function shared(page) {
    for (const stash of stashes) await page.locator('#items').getByRole('button',{name:stash.item,exact:true}).waitFor();
  }
  try {
    await host.goto(room);
    await host.locator('#create').click();
    await host.locator('#invite').waitFor();
    await host.locator('#invite').click();
    await host.locator('#inspect svg').waitFor();
    const online = await host.locator('#inspect input').inputValue();
    await host.locator('#inspect').getByRole('button',{name:'Schließen',exact:true}).click();
    await guest.goto(online);
    await guest.locator('#expedition-play').waitFor();
    assert.equal(await guest.locator('.expedition-scene').getAttribute('data-scan'),null);
    await guest.locator('#scan').click();
    await guest.locator('.expedition-scene[data-scan]').waitFor();
    await contexts[1].setOffline(true);
    await take(host,stashes[0]);
    await contexts[1].setOffline(false);
    await guest.locator('#items').getByRole('button',{name:stashes[0].item,exact:true}).waitFor();
    await take(guest,stashes[1]);
    await shared(host);
    await guest.reload();
    await shared(guest);
    assert.ok(await guest.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));

    await host.goto(classic);
    await host.locator('#create').click();
    await host.locator('#link').waitFor();
    const old = new URL(await host.locator('#link').inputValue());
    await guest.goto(room + '&code=' + old.searchParams.get('code'));
    await guest.waitForURL(/escape-classic\.html/);
    await guest.locator('#world .scene').waitFor();

    await host.evaluate(() => localStorage.setItem('partyEscape/v1/lab',
      JSON.stringify({id:'lab',version:1,step:1,seen:1,hints:0,started:1000,finished:0})));
    await host.goto(room);
    await host.locator('#classic').click();
    await host.locator('#solo').click();
    assert.match(await host.locator('#world').innerText(),/Mechanismus 2 von/);
    assert.deepEqual(errors,[]);
    console.log('Expedition ONLINE: zwei getrennte Profile, gemeinsam gesammelte Gegenstände, QR, Offline-Rückkehr und Wiederaufnahme; Alteinladung und lokaler 5.0-Spielstand weiter nutzbar.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
