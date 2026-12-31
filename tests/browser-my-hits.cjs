const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
const url=new URL('games/my-hits/index.html',process.env.PARTY_TEST_URL||'http://127.0.0.1:3000/').href;
const errors=[];
async function setup(context,mode,count=2){
  const page=await context.newPage();
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(url);
  await page.getByText('Offline-Übung mit Hinweisen starten').click();
  await page.locator('#playMode').selectOption(mode);
  if(mode==='teams')await page.locator('#teamCount').selectOption(String(count));
  assert.equal(await page.locator('#playerInputs input').count(),mode==='solo'?1:count);
  assert.equal(await page.locator('input[type=file]').count(),0);
  return page;
}
const slotIndex=page=>page.evaluate(()=>players[currentTurn].timeline.filter(c=>c.year<pendingSong.year).length);
const side=(p,direction)=>p.locator('.tableSide[data-seat='+direction+']');
const action=(seat,id)=>seat.locator('[data-action='+id+']');
async function solo(context){
  const p=await setup(context,'solo');
  await p.locator('#playerInputs input').fill('Alex');
  await p.locator('#winTarget').fill('3');
  await p.locator('#startBtn').click();
  assert.equal(await p.locator('#tableBoard').count(),0);
  for(let turn=0;turn<2;turn++){
    await p.locator('#drawBtn').click();
    await p.locator('#timeline .slot').nth(await slotIndex(p)).click();
    await p.locator('#confirmPlacementBtn').click();
    if(!turn)await p.locator('#nextTurnBtn').click();
  }
  assert.match(await p.locator('#winnerText').innerText(),/Alex gewinnt mit 3 Karten/);
  await p.close();
}
async function teams(context,n){
  const p=await setup(context,'teams',n);
  await p.locator('#playerInputs input').first().fill('Nacht');
  await p.locator('#playerInputs select').first().selectOption('1');
  await p.locator('#startBtn').click();
  assert.equal(await p.locator('.playerBadge').count(),n);
  assert.equal(await p.locator('.playerBadge').evaluateAll(nodes=>new Set(nodes.map(x=>x.style.getPropertyValue('--team'))).size),n);
  for(let i=0;i<n;i++){
    await p.locator('#drawBtn').click();
    await p.locator('#timeline .slot').nth(await slotIndex(p)).click();
    await p.locator('#confirmPlacementBtn').click();
    await p.locator('#nextTurnBtn').click();
  }
  assert.deepEqual(await p.evaluate(()=>players.map(t=>t.timeline.length)),Array(n).fill(2));
  assert.equal(await p.evaluate(()=>currentTurn),0);
  await p.close();
}
async function table(context,n,assignments){
  const p=await setup(context,'teams',n);
  await p.locator('#tableToggle').check();
  await p.locator('#winTarget').fill('30');
  for(const [seat,team] of Object.entries(assignments))await p.locator('#seat-'+seat).selectOption(String(team));
  if(n===3){
    await p.locator('#seat-bottom').selectOption('-1');
    await p.locator('#startBtn').click();
    assert.match(await p.locator('#setupError').innerText(),/mindestens eine Seite/);
    await p.locator('#seat-bottom').selectOption('2');
  }
  await p.locator('#startBtn').click();
  const first=Object.keys(assignments).find(key=>assignments[key]===0);
  const a=side(p,first);
  await a.waitFor();
  assert.equal(await p.locator('.tableSide').count(),Object.values(assignments).filter(v=>v>=0).length);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(await p.locator('.tableSide.active').count(),Object.values(assignments).filter(v=>v===0).length);
  await action(a,'play').tap();
  assert.equal(await p.locator('#tableBoard .card.pending').count(),1);
  assert.equal(await p.locator('.tableSide:not(.active) .slot:not(:disabled)').count(),0);
  const index=await slotIndex(p);
  await a.locator('.slot').nth(index).tap();
  assert.equal(await p.locator('.tableSide.active .chosen').count(),await p.locator('.tableSide.active').count());
  if(process.env.HITS_SHOTS)await p.screenshot({path:process.env.HITS_SHOTS+'/hits-'+n+'.jpg'});
  if(n===2){
    const b=side(p,'bottom');
    await a.locator('summary').click();
    await a.locator('[aria-label=Interpret]').fill(await p.evaluate(()=>pendingSong.artist));
    assert.equal(await b.locator('[aria-label=Interpret]').inputValue(),await p.evaluate(()=>pendingSong.artist));
    await b.locator('summary').click();
    await b.locator('[aria-label=Songtitel]').fill(await p.evaluate(()=>pendingSong.title));
    assert.equal(await a.locator('[aria-label=Songtitel]').inputValue(),await p.evaluate(()=>pendingSong.title));
    await p.evaluate(()=>document.querySelectorAll('.tableSide.active [data-action=confirmPlacementBtn]').forEach(x=>x.click()));
    assert.equal(await p.evaluate(()=>players[0].tokens),4);
    assert.equal(await p.evaluate(()=>players[0].timeline.length),2);
    assert.equal(await p.locator('.tableSide.active .card').count(),4);
    await side(p,'right').and(p.locator('.active')).waitFor({timeout:9000});
    await action(side(p,'right'),'play').click();
    await side(p,'left').locator('.slot').first().click();
    assert.equal(await p.locator('.tableCenter').getAttribute('data-facing'),'left');
    await action(side(p,'left'),'confirmPlacementBtn').click();
    assert.equal(await p.evaluate(()=>pendingSong),null);
  }else{
    await action(a,'confirmPlacementBtn').click();
    await p.locator('.tableSide[data-team="1"].active').waitFor({timeout:9000});
    await p.locator('.tableCenter [data-action=play]').click();
    await p.evaluate(()=>{
      players[currentTurn].timeline=Array.from({length:18},(_,i)=>({year:1990+i,title:'Test',artist:'Band'}));
      renderTimeline();
    });
    const tl=p.locator('.tableSide.active .tableScroll');
    await tl.locator('.slot').last().click();
    assert.ok(await tl.evaluate(el=>el.scrollWidth>el.clientWidth&&el.scrollLeft>0));
    assert.equal(await p.evaluate(()=>draftPlacementIndex),18);
    await p.locator('.tableCenter [data-action=confirmPlacementBtn]').click();
    for(let i=2;i<n;i++){
      const current=p.locator('.tableSide[data-team="'+i+'"].active');
      await current.waitFor({timeout:9000});
      await action(current,'play').tap();
      await current.locator('.slot').nth(await slotIndex(p)).tap();
      await action(current,'confirmPlacementBtn').tap();
      assert.equal(await p.evaluate(()=>players[currentTurn].timeline.length),2);
    }
    await p.locator('.tableSide[data-team="0"].active').waitFor({timeout:9000});
  }
  await p.close();
}
(async()=>{
  const chrome=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
  try{
    const desktop=await chrome.newContext({viewport:{width:1280,height:900}});
    await solo(desktop);
    for(const n of [2,3,4])await teams(desktop,n);
    console.log('Desktop: Solo und 2–4 Teams');
  }finally{await chrome.close();}
  const safari=await webkit.launch();
  try{
    const phone=await safari.newContext(devices['iPhone 13']);
    await solo(phone);
    await teams(phone,3);
    const ipad=await safari.newContext(devices['iPad Mini landscape']);
    await table(ipad,2,{top:0,right:1,bottom:0,left:1});
    await table(ipad,3,{top:0,right:1,bottom:2,left:-1});
    await table(ipad,4,{top:0,right:1,bottom:2,left:3});
    console.log('WebKit: Smartphone, iPad, freie Seiten, doppelte Belegung, Bonus, lange Timelines');
  }finally{await safari.close();}
  assert.deepEqual(errors,[]);
})().catch(err=>{console.error(err);process.exitCode=1;});
