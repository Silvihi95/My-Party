import {chromium,devices,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const base=process.env.PARTY_TEST_URL||'http://127.0.0.1:7356/';
const output=process.env.PARTY_WINTER_SCREENSHOTS;
const errors=[];
const url=id=>new URL('arcade/index.html?game='+id,base).href;
if(output)await mkdir(output,{recursive:true});
const capture=(page,name)=>output?page.screenshot({path:join(output,name+'.jpg'),quality:88}):undefined;
const open=async(context,id,overrides={})=>{
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error'&&message.text().includes('THREE'))errors.push(message.text());});
  await page.goto(url(id));
  await page.locator('#start:enabled').waitFor();
  if(id==='winterrace')await page.locator('#option-experience').selectOption('arcade');
  await page.locator('.winter-advanced summary').click();
  for(const [name,value] of Object.entries({volume:'0',speech:'0',...overrides})){
    await page.locator('#option-'+name).selectOption(value);
  }
  await page.locator('.winter-advanced summary').click();
  return page;
};
const start=async page=>{
  await page.locator('#start').click();
  await page.locator('#field canvas').waitFor();
  await page.waitForFunction(()=>document.querySelector('.winter-tile .hud')?.textContent.includes('km/h'));
};
const finish=page=>page.locator('#results[open]').waitFor({timeout:45_000});
const progress=page=>page.locator('.winter-progress progress').first().evaluate(element=>element.value);
const above=(page,n)=>page.waitForFunction(n=>document.querySelector('.winter-progress progress')?.value>=n,n);
const noOverflow=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);

const chrome=await chromium.launch({
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-webgl']
});
try{
  const desktop=await chrome.newContext({viewport:{width:1440,height:940},serviceWorkers:'block'});
  const solo=await open(desktop,'winterrace',{quality:'high',chaos:'0',volume:'0.3'});
  for(const track of ['Adlergrat','Schwarzer Kessel','Lärchenwiese']){
    await solo.getByRole('button',{name:new RegExp(track)}).click();
    assert.equal(await solo.locator('.winter-cover-track').textContent(),track);
  }
  await solo.locator('#option-equipment').selectOption('board');
  await solo.locator('#option-athlete').selectOption('2');
  assert.match(await solo.locator('.winter-athlete-profile').innerText(),/Ayla.*Snowboard/s);
  assert.ok(await solo.locator('.winter-track-photo').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth>0)));
  await capture(solo,'winter-menu-chromium');
  await solo.evaluate(()=>{
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop&&this.buffer)window.snowSamples=this.buffer.getChannelData(0).slice(0,2000);
      return start.apply(this,args);
    };
  });
  await start(solo);
  assert.ok(await solo.evaluate(()=>window.snowSamples?.some(sample=>Math.abs(sample)>.2)));
  assert.equal(await progress(solo),0);
  assert.match(await solo.locator('.banner').first().innerText(),/[123]/);
  await solo.evaluate(()=>{
    let throttle=0;
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{
      axes:[0,0],buttons:Array.from({length:17},(_,index)=>({pressed:index===7&&throttle===1,value:index===7?throttle:0}))
    }]});
    window.accelerate=()=>{throttle=1;};
  });
  await solo.evaluate(()=>window.accelerate());
  await above(solo,10);
  assert.match(await solo.locator('.winter-pace').first().innerText(),/Board/);
  assert.ok(await noOverflow(solo));
  await capture(solo,'winter-race-chromium');
  await solo.getByRole('button',{name:'Pause',exact:true}).click();
  const stopped=await progress(solo);
  await solo.waitForTimeout(410);
  assert.equal(await progress(solo),stopped);
  await solo.getByRole('button',{name:'Fortsetzen',exact:true}).click();
  await above(solo,stopped+2);
  await solo.close();

  const split=await open(desktop,'winterrace',{players:'4',quality:'low',chaos:'1'});
  await start(split);
  assert.equal(await split.locator('.winter-tile').count(),4);
  assert.equal(await split.locator('#field canvas').count(),1);
  await split.waitForFunction(()=>document.querySelector('.winter-progress progress')?.value>0);
  const fps=await split.evaluate(()=>new Promise(resolve=>{
    let start,count=0;
    const frame=stamp=>{
      start??=stamp;count++;
      if(stamp-start<1100)requestAnimationFrame(frame);
      else resolve(Math.round(1000*count/(stamp-start)));
    };
    requestAnimationFrame(frame);
  }));
  assert.ok(fps>=20,`Vier Sichtfenster: ${fps} FPS`);
  await capture(split,'winter-splitscreen-chromium');
  console.log(`Chromium: Strecken, Fahrer, Gamepad, Countdown, Pause und vier Sichtfenster (${fps} FPS)`);
  await desktop.close();

  const fast=await chrome.newContext({viewport:{width:1080,height:710},serviceWorkers:'block'});
  await fast.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window),start=performance.now();
    window.requestAnimationFrame=callback=>request(stamp=>callback(start+(stamp-start)*5));
  });
  const race=await open(fast,'winterrace',{quality:'low',chaos:'1',equipment:'ski',level:'2',autoGas:'1'});
  await race.getByRole('button',{name:/Schwarzer Kessel/}).click();
  await start(race);await finish(race);
  assert.equal(await race.locator('#rank li').count(),6);
  assert.match(await race.locator('#rank').innerText(),/Person 1.*Ski/);
  assert.match(await race.locator('#rank').innerText(),/Board.*Computer/);
  await capture(race,'winter-ergebnis-chromium');
  await race.getByRole('button',{name:'Zum Menü'}).click();
  await race.reload();
  await race.locator('#start:enabled').waitFor();
  assert.equal(await race.locator('.winter-cover-track').textContent(),'Schwarzer Kessel');
  await race.close();
  const cup=await open(fast,'ski',{quality:'low',chaos:'0',discipline:'cup',autoGas:'1'});
  await start(cup);
  for(const name of ['Lärchenwiese','Adlergrat','Schwarzer Kessel']){
    assert.match(await cup.locator('#event-title').innerText(),new RegExp(name));
    await finish(cup);
    if(name!=='Schwarzer Kessel')await cup.getByRole('button',{name:'Nächste Disziplin'}).click();
  }
  assert.equal(await cup.locator('#result-title').innerText(),'Alpenpokal entschieden');
  assert.match(await cup.locator('#rank').innerText(),/Gold.*Punkte/);
  await cup.close();

  const expedition=await fast.newPage();
  expedition.on('pageerror',error=>errors.push(error.message));
  await expedition.goto(url('adventure'));
  await expedition.locator('#start:enabled').waitFor();
  for(const [name,value] of Object.entries({quality:'low',volume:'0',speech:'0',autoGas:'1'})){
    await expedition.locator('#option-'+name).selectOption(value);
  }
  await expedition.locator('#start').click();
  const puzzle=expedition.locator('.expedition-question');
  await puzzle.waitFor({timeout:60_000});
  const sequence=(await puzzle.innerText()).match(/\d+/g).map(Number);
  const last=sequence.at(-1), previous=sequence.at(-2);
  await expedition.getByRole('button',{name:String(last+(last-previous)),exact:true}).click();
  await expedition.getByRole('button',{name:/Snowboard/}).click();
  await expedition.locator('.winter-tile').waitFor();
  assert.match(await expedition.locator('#event-title').innerText(),/Lärchenwiese/);
  await expedition.getByText('Rätselstation 2/3',{exact:true}).waitFor({timeout:45_000});
  await fast.close();
  console.log('Chromium: gemischtes Rennen, drei Alpenpokal-Etappen und Übergang zur nächsten Adventure-Etappe');

  const installed=await chrome.newContext();
  const offline=await open(installed,'ski',{quality:'low',chaos:'0'});
  await offline.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await offline.waitForFunction(()=>navigator.serviceWorker.controller);
  await offline.reload();await offline.locator('#start:enabled').waitFor();
  await offline.locator('.winter-athlete-image').evaluate(img=>img.decode());
  await installed.setOffline(true);
  await offline.reload();await offline.locator('#start:enabled').waitFor();
  assert.ok(await offline.locator('.winter-cover-photo').evaluate(img=>img.decode().then(()=>true)));
  await offline.locator('#start').click();
  await offline.locator('#field canvas').waitFor();
  await installed.close();
  console.log('Chromium: erneut geladene Winteransicht aus dem Service-Worker-Cache spielbar');
}finally{await chrome.close();}

const safari=await webkit.launch();
try{
  for(const [profile,id] of [['iPhone 13','snowboard'],['iPad Mini landscape','ski']]){
    const context=await safari.newContext({...devices[profile],serviceWorkers:'block'});
    const page=await open(context,id,{quality:'low',autoGas:'1',chaos:'1',touchSensitivity:'1.25'});
    assert.ok(await noOverflow(page),profile+' Menü');
    await capture(page,'winter-menue-'+id+'-webkit');
    await start(page);await above(page,3);
    const joystick=page.getByRole('slider',{name:'Lenkung, Person 1'}), rect=await joystick.boundingBox();
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
    await joystick.dispatchEvent('pointerdown',{pointerId:6,pointerType:'touch',clientX:x,clientY:y});
    await joystick.dispatchEvent('pointermove',{pointerId:6,pointerType:'touch',clientX:x+rect.width*.31,clientY:y});
    assert.ok(Number(await joystick.getAttribute('aria-valuenow'))>65);
    await joystick.dispatchEvent('pointercancel',{pointerId:6,pointerType:'touch',clientX:x,clientY:y});
    assert.equal(await joystick.getAttribute('aria-valuenow'),'0');
    const brake=page.getByRole('button',{name:'Bremsen, Person 1'});
    const before=Number((await page.locator('.hud span').first().innerText()).split(' ')[0]);
    await brake.dispatchEvent('pointerdown',{pointerId:7,pointerType:'touch'});
    await page.waitForFunction(before=>Number(document.querySelector('.hud span')?.textContent.split(' ')[0])<before-8,before);
    await brake.dispatchEvent('pointerup',{pointerId:7,pointerType:'touch'});
    const jump=page.getByRole('button',{name:'Springen, Person 1'});
    await jump.dispatchEvent('pointerdown',{pointerId:8,pointerType:'touch'});
    assert.ok(await jump.getAttribute('data-held')!==null);
    await jump.dispatchEvent('pointerup',{pointerId:8,pointerType:'touch'});
    assert.ok(await noOverflow(page),profile+' Rennen');
    await capture(page,'winter-rennen-'+id+'-webkit');
    await context.close();
    console.log(`WebKit ${profile}: Vorschau, Touch-Lenkung, Bremse, Sprung und Layout`);
  }
}finally{await safari.close();}
assert.deepEqual(errors,[]);
