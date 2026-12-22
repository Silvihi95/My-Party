import {chromium,devices,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {animals} from '../arcade/animals.js';
import {athletes} from '../arcade/winter-physics.js';

const base=process.env.PARTY_TEST_URL||'http://127.0.0.1:7356/';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-webgl']});
const errors=[];
const phone=devices['iPhone 13 landscape'];
const gameUrl=id=>new URL('arcade/index.html?game='+id,base).href;
const frames=page=>page.evaluate(()=>new Promise(resolve=>{
  let start,count=0;
  function tick(now){start??=now;count++;if(now-start>=1200)resolve(Math.round(1000*count/(now-start)));else requestAnimationFrame(tick);}
  requestAnimationFrame(tick);
}));
async function setup(context,id,settings={}){
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
  await page.goto(gameUrl(id));
  await page.locator('#start:enabled').waitFor();
  const advanced=page.locator('.winter-advanced summary');
  if(await advanced.count())await advanced.click();
  await page.locator('#option-volume').selectOption('0');
  for(const [key,value] of Object.entries(settings))await page.locator('#option-'+key).selectOption(value);
  return page;
}
const sendTilt=(page,beta,gamma=0)=>page.evaluate(([b,g])=>{
  window.dispatchEvent(Object.assign(new Event('deviceorientation'),{beta:b,gamma:g}));
},[beta,gamma]);
const readControl=page=>page.evaluate(()=>window.raceInputs?.[0]);
async function mockSensors(context,decision='granted'){
  await context.addInitScript(permission=>{
    window.motionAngle=90;window.motionChecks=[];
    if(screen.orientation)Object.defineProperty(screen.orientation,'angle',{configurable:true,get:()=>window.motionAngle});
    Object.defineProperty(window,'orientation',{configurable:true,get:()=>window.motionAngle});
    const sensor=window.DeviceOrientationEvent||class extends Event {};
    Object.defineProperty(sensor,'requestPermission',{configurable:true,value:async()=>{
      window.motionChecks.push(navigator.userActivation?.isActive??null);return permission;
    }});
    window.DeviceOrientationEvent=sensor;
  },decision);
}
async function inspectControls(context){
  await context.route('**/arcade/core.js',async route=>{
    const response=await route.fetch();
    const source=(await response.text()).replace('export function controls(', 'function buildControls(');
    await route.fulfill({response,body:source+`
      export function controls(options){
        const controller=buildControls(options),values=controller.values;
        window.raceInputs={};
        controller.values=player=>{const current=values(player);window.raceInputs[player]=current;return current;};
        return controller;
      }`});
  });
}
async function start(page){
  await page.getByRole('button',{name:'Starten',exact:true}).click();
  await page.locator('#field canvas').waitFor();
}
async function touch(page,selector,check){
  const cdp=await page.context().newCDPSession(page),button=page.locator(selector),rect=await button.boundingBox();
  assert.ok(rect.width>=42&&rect.height>=42,selector+' '+JSON.stringify(rect));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
  try{await page.waitForFunction(check);}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
}

try{
  const desktop=await browser.newContext({viewport:{width:1250,height:800},serviceWorkers:'block'});
  await desktop.addInitScript(()=>{
    window.animalFrequencies=[];
    const set=AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime=function(value,...args){
      if([473,467,450].includes(value))window.animalFrequencies.push(value);
      return set.call(this,value,...args);
    };
  });
  const kart=await setup(desktop,'kart');
  await kart.locator('.showcase-stage canvas').waitFor();
  for(const animal of animals){
    await kart.locator('#option-kart').selectOption(animal.id);
    assert.equal(await kart.locator('.showcase-name').textContent(),animal.vehicle);
    assert.match(await kart.locator('.showcase-species').textContent(),new RegExp(animal.name));
    assert.equal(await kart.locator('meter').count(),4);
  }
  await kart.getByRole('button',{name:'Nächste Figur'}).click();
  assert.equal(await kart.locator('#option-kart').inputValue(),'0');
  await kart.getByRole('button',{name:'Vorherige Figur'}).click();
  assert.equal(await kart.locator('#option-kart').inputValue(),'pixel');
  await kart.getByRole('button',{name:'3D-Modell drehen'}).click();
  await kart.locator('#option-volume').selectOption('0.3');
  await kart.locator('#option-players').selectOption('4');
  await kart.locator('#option-items').selectOption('chaos');
  await start(kart);
  assert.equal(await kart.locator('.tile').count(),4);
  await kart.keyboard.down('ArrowUp');
  for(const key of ['KeyW','KeyI','KeyT'])await kart.keyboard.down(key);
  await kart.waitForFunction(()=>Number(document.querySelector('.hud')?.textContent.match(/(\d+) km\/h/)?.[1])>25);
  await kart.waitForFunction(()=>[473,467,450].every(value=>window.animalFrequencies.includes(value)));
  const fps=await frames(kart);
  assert.ok(fps>=26,'FPS im Kart-Splitscreen: '+fps);
  await desktop.close();
  console.log('Chromium auf dem Mac: elf 3D-Karts, klassische Auswahl, Web-Audio-Tierruf, 4 Splitscreen-Felder im Chaos, '+fps+' FPS');

  const mobile=await browser.newContext({...phone,serviceWorkers:'block'});
  await mockSensors(mobile);await inspectControls(mobile);
  for(const id of ['kart','ski','snowboard']){
    const general={quality:'low',steering:'tilt',sensitivity:'1.22',deadzone:'4'};
    const game=id==='kart'?{items:'chaos',autoGas:'1',players:'2'}:{chaos:'1',athlete:id==='ski'?'2':'3'};
    const page=await setup(mobile,id,{...general,...game});
    if(id!=='kart'){
      for(const [index,athlete] of athletes.entries()){
        await page.locator('#option-athlete').selectOption(String(index));
        assert.equal(await page.locator('.winter-athlete-name').textContent(),athlete.name);
      }
    }
    assert.equal(await page.evaluate(()=>window.motionChecks.length),0);
    await start(page);
    await page.locator('#game[data-tilt="waiting"]').waitFor();
    assert.deepEqual(await page.evaluate(()=>window.motionChecks),[true]);
    await sendTilt(page,-9);
    await page.locator('#game[data-tilt="ready"]').waitFor();
    const box=await page.locator('#field').boundingBox();
    assert.ok(box.height/phone.viewport.height>.82,id+': zu kleines Querformat-Spielfeld');
    await page.waitForFunction(()=>window.raceInputs?.[0]);
    assert.ok(Math.abs((await readControl(page)).steer)<.01);
    await sendTilt(page,-25);
    await page.waitForFunction(()=>window.raceInputs?.[0]?.steer>.35);
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(()=>window.raceInputs?.[0]?.steer===-1);
    await page.keyboard.up('ArrowLeft');
    await page.getByRole('button',{name:'Neigungslenkung kalibrieren'}).click();
    await page.waitForFunction(()=>Math.abs(window.raceInputs?.[0]?.steer)<.01);
    await page.evaluate(()=>{window.motionAngle=270;window.dispatchEvent(new Event('orientationchange'));});
    await page.locator('#game[data-tilt="waiting"]').waitFor();
    await sendTilt(page,6);
    await page.locator('#game[data-tilt="ready"]').waitFor();
    await sendTilt(page,21);
    await page.waitForFunction(()=>window.raceInputs?.[0]?.steer>.31);
    if(id==='kart'){
      await page.waitForFunction(()=>window.raceInputs?.[0]?.gas===1&&window.raceInputs?.[1]?.gas===0);
      await touch(page,'[data-command="bremse"][data-player="0"]',()=>window.raceInputs?.[0]?.brake===1&&window.raceInputs?.[0]?.gas===0);
      await page.waitForFunction(()=>window.raceInputs?.[0]?.gas===1);
    }else{
      await touch(page,'[data-command="sprung"][data-player="0"]',()=>window.raceInputs?.[0]?.jump===1);
      if(id==='snowboard')await touch(page,'[data-command="aktion"][data-player="0"]',()=>window.raceInputs?.[0]?.action===1);
    }
    await touch(page,'[data-command="item"][data-player="0"]',()=>window.raceInputs?.[0]?.item===1);
    await page.close();
    console.log(id+' · iPhone-Querformat simuliert: Freigabe per Startklick, Sensorwerte, Kalibrierung, Rotation und Touch');
  }
  await mobile.close();

  const denied=await browser.newContext({...phone,serviceWorkers:'block'});
  await mockSensors(denied,'denied');await inspectControls(denied);
  const fallback=await setup(denied,'kart',{steering:'tilt',autoGas:'1',mode:'time',quality:'low'});
  await start(fallback);await fallback.locator('#game[data-tilt="denied"]').waitFor();
  assert.match(await fallback.locator('#motion-status').textContent(),/Touch/);
  await fallback.waitForFunction(()=>window.raceInputs?.[0]?.gas===1);
  const stick=fallback.getByRole('slider',{name:'Lenkung, Person 1'}),rect=await stick.boundingBox();
  const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  await stick.dispatchEvent('pointerdown',{pointerId:6,pointerType:'touch',clientX:x,clientY:y});
  await stick.dispatchEvent('pointermove',{pointerId:6,pointerType:'touch',clientX:x+rect.width*.4,clientY:y});
  await fallback.waitForFunction(()=>window.raceInputs?.[0]?.steer===1);
  await stick.dispatchEvent('pointerup',{pointerId:6,pointerType:'touch'});
  await denied.close();

  const engine=await webkit.launch();
  try{
    const safari=await engine.newContext({...phone,serviceWorkers:'block'});
    await mockSensors(safari);
    const page=await setup(safari,'snowboard',{steering:'tilt',chaos:'1',quality:'low',touchStyle:'arrows'});
    await start(page);await page.locator('#game[data-tilt="missing"]').waitFor();
    assert.ok(await page.getByRole('button',{name:'Links, Person 1'}).isVisible());
    await page.getByRole('button',{name:'Bewegungssensor erneut prüfen'}).click();
    await page.locator('#game[data-tilt="waiting"]').waitFor();
    await sendTilt(page,-7);
    await page.locator('#game[data-tilt="ready"]').waitFor();
    assert.ok(await page.getByRole('button',{name:'Neigungslenkung kalibrieren'}).isVisible());
    console.log('WebKit mit simulierten iPhone-Sensoren: keine Werte, Touch-Rückfall und Wiederverbinden');
  }finally{await engine.close();}
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
