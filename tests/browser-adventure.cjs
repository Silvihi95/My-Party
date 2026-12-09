const assert = require('node:assert/strict');
const {chromium,devices} = require('playwright');
const base = new URL(process.env.PARTY_TEST_URL || 'http://127.0.0.1:3000/');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox']});
  try {
    const context = await browser.newContext(devices['iPhone 13']);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const visit = url => page.goto(new URL(url,base).href);
    const button = name => page.getByRole('button',{name,exact:true});
    const text = value => page.getByText(value,{exact:true});
    const start = () => button('Erste Runde').click();
    const handoff = () => button('Bereit').click();
    const answer = async value => {
      await page.locator('#stage input').fill(value);
      await button('Bestätigen').click();
    };
    await visit('');
    await text('28 Spiele').waitFor();
    assert.equal(await page.locator('.card img').count(),28);
    await button('Escape Rooms').click();
    await text('5 Spiele').waitFor();
    await page.getByLabel('Spieldauer').selectOption('30');
    await text('1 Spiel').waitFor();
    await text('Der letzte Leuchtturm').waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1));
    await visit('adventure/mystery.html');
    assert.equal(await page.locator('.case-list li').count(),12);
    assert.ok(await page.getByRole('link',{name:/Fall auf My-Mystery/}).getAttribute('href'));

    await visit('adventure/play.html?game=ranking');
    await start();
    for(let i=0;i<5;i++) await button('Hier einordnen').first().click();
    await text('Deine Rangliste steht').waitFor();

    await visit('adventure/play.html?game=know');
    await page.getByText('Eigenes Fragen- oder Aufgabenpaket',{exact:true}).click();
    await page.getByLabel('Paketname').fill('Browserprüfung');
    await page.getByLabel('Eine Frage oder Aufgabe pro Zeile').fill('Was wäre dein Reiseziel?');
    await button('Paket speichern').click();
    await text('Paket gespeichert. Es gilt ab der nächsten Runde.').waitFor();
    await page.reload();
    await page.getByText('Eigenes Fragen- oder Aufgabenpaket',{exact:true}).click();
    await page.getByLabel('Aktives Paket').selectOption('Browserprüfung');
    await start(); await handoff();
    await text('Was wäre dein Reiseziel?').waitFor();
    await answer('Berge'); await handoff(); await answer('Berge');
    await text('Treffer!').waitFor();

    await visit('adventure/play.html?game=thought');
    await start(); await handoff(); await answer('Mond');
    await handoff(); await answer('Sonne');
    await text('Mond + Sonne').waitFor();
    await button('Damit weiterspielen').click();
    await handoff(); await answer('Himmel');
    await handoff(); await answer('Himmel');
    await text('Gleich gedacht!').waitFor();

    await visit('adventure/play.html?game=alibi');
    await start(); await button('Verhöre beginnen').click();
    for(let person=0;person<2;person++) {
      await handoff();
      for(let question=0;question<4;question++) await answer('Antwort ' + person + ' / ' + question);
    }
    await button('4').click();
    await text('Ermittlungen abgeschlossen').waitFor();

    await visit('adventure/play.html?game=writer');
    await start(); await handoff(); await answer('Zeilenprobe A');
    await handoff(); await answer('Zeilenprobe B');
    for(let i=0;i<2;i++) {
      const shown = await page.locator('#stage p').first().textContent();
      await button(shown.includes('Zeilenprobe A') ? 'Person 2' : 'Person 3').click();
    }
    await text('2 von 2 richtig').waitFor();

    await visit('adventure/play.html?game=stories');
    await start(); await button('Auflösung für Spielleitung').click();
    await page.getByRole('dialog').waitFor();
    await button('Schließen').click(); await button('Fall auflösen').click();
    await text('Fall abgeschlossen').waitFor();

    const findPicture = async () => {
      for (let i=0;i<18 && await page.locator('.scene button:enabled').count();i++) {
        await page.locator('.scene button:enabled').first().click();
      }
    };
    await visit('adventure/play.html?game=picture');
    await start();
    await page.locator('.scene img').evaluate(image=>image.decode());
    await findPicture();
    await text('Detail gefunden!').waitFor();
    await visit('adventure/play.html?game=picture');
    await page.getByLabel('Modus',{exact:true}).selectOption('4');
    await start();
    for(let i=0;i<12;i++){
      await text('Team ' + (i % 4 + 1) + ' ist an der Reihe.').waitFor();
      await findPicture();
      if (i<11) await button('Nächste Runde').click();
    }
    await text('Siegerehrung').waitFor();
    assert.match(await page.locator('#score').textContent(),/Team 4: [1-9]/);

    await visit('adventure/night.html');
    await page.getByLabel('Teamnamen, durch Kommas getrennt').fill('A, B, C, D');
    await button('Hinzufügen').click(); await button('Hinzufügen').click();
    await button('Partyabend starten').click();
    await page.getByLabel('D',{exact:true}).check();
    await button('Ergebnis werten').click();
    await page.reload();
    await text('D · 2 Punkte').waitFor();
    await page.getByLabel('A',{exact:true}).check();
    await page.getByLabel('D',{exact:true}).check();
    await button('Ergebnis werten').click();
    await text('Gewinnerteam · D').waitFor();
    await text('D · 3 Punkte').waitFor();
    assert.deepEqual(errors,[]);
    console.log('OK: 28 Karten, Filter, My-Mystery-Vorschau, sieben Spiele, eigene Pakete und Vier-Team-Partyabend');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
