import {chromium,devices,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const base=process.env.PARTY_TEST_URL||'http://127.0.0.1:7356/My-Party/';
const url=new URL('arcade/index.html?game=winterrace',base).href;
const output=process.env.PARTY_SCHLADMING_SCREENSHOTS;
const errors=[];
if(output)await mkdir(output,{recursive:true});
const capture=(page,name)=>output?page.screenshot({path:join(output,name+'.jpg'),quality:88}):undefined;
const open=async(context,options={})=>{
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error'&&message.text().includes('THREE'))errors.push(message.text());});
  page.on('response',response=>{if(response.status()>=400&&response.url().includes('/schladming/'))errors.push(response.status()+' '+response.url());});
  await page.goto(url);await page.locator('#start:enabled').waitFor();
  await page.locator('.winter-advanced summary').click();
  for(const [name,value] of Object.entries({volume:'0',speech:'0',quality:'low',...options})){
    await page.locator('#option-'+name).selectOption(value);
  }
  await page.locator('.winter-advanced summary').click();
  return page;
};
const start=async page=>{
  await page.locator('#start').click();
  await page.locator('#field > canvas').waitFor({timeout:25_000});
  await page.locator('.resort-position strong').waitFor();
};
const noOverflow=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);

async function instrument(context,fast=false){
  if(fast)await context.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window),start=performance.now();
    window.requestAnimationFrame=callback=>request(stamp=>callback(start+(stamp-start)*5.5));
  });
  await context.route('**/arcade/schladming.js',async route=>{
    const response=await route.fetch();
    const source=(await response.text()).replace('const ctrl=input.values(0);',`
      window.resortTest={rider,route,atlas,progress,ride,clock};
      const ctrl=input.values(0);
    `);
    await route.fulfill({response,body:source});
  });
  await context.addInitScript(()=>{
    const pad={
      axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))
    };
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{
      const values=window.testController?.(window.resortTest);
      if(!values)return [];
      pad.axes[0]=values.steer||0;
      pad.buttons[6].value=values.brake||0;
      pad.buttons[7].value=values.gas||0;
      return [pad];
    }});
  });
}
async function followPoint(page,x,z){
  await page.evaluate(([x,z])=>{
    const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
    window.testController=state=>{
      const r=state.rider,d=Math.hypot(x-r.x,z-r.z);
      const bend=Math.atan2(Math.sin(Math.atan2(x-r.x,z-r.z)-r.yaw),Math.cos(Math.atan2(x-r.x,z-r.z)-r.yaw));
      if(d<5)return {brake:1};
      const target=d<24?5.8:11;
      return {steer:clamp(-bend*1.6,-1,1),gas:Math.abs(bend)>1?.28:1,brake:clamp((r.speed-target)*.29,0,1)};
    };
  },[x,z]);
  await page.waitForFunction(([x,z])=>Math.hypot(window.resortTest.rider.x-x,window.resortTest.rider.z-z)<9,[x,z],{timeout:32_000});
  await page.evaluate(()=>{window.testController=()=>({brake:1});});
  await page.waitForFunction(()=>window.resortTest.rider.speed<.5);
}
async function followCourse(page){
  await page.evaluate(async base=>{
    const {nearestLine,clamp}=await import(new URL('arcade/schladming-data.js',base).href);
    const {angle}=await import(new URL('arcade/schladming-physics.js',base).href);
    let distance=1;
    window.testController=({route,rider})=>{
      const p=nearestLine(route,rider.x,rider.z,Math.max(0,distance-38),distance+97);
      distance=p.s;
      const here=route.at(distance),ahead=route.at(distance+clamp(rider.speed*1.03,5.4,22));
      const far=route.at(distance+clamp(rider.speed*1.45,14,39));
      const steer=clamp(-angle(rider.yaw,Math.atan2(ahead.x-rider.x,ahead.z-rider.z))*2.2,-1,1);
      const target=clamp(23.3-Math.abs(angle(here.yaw,far.yaw))*9.5-Math.sqrt(p.dist2)*.44,7.8,25);
      const brake=clamp((rider.speed-target)*.21,0,1);
      return {steer,gas:brake?0:1,brake};
    };
  },base);
}

const chrome=await chromium.launch({
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-webgl']
});
try{
  const desktop=await chrome.newContext({viewport:{width:1440,height:940},serviceWorkers:'block'});
  await instrument(desktop);
  const page=await open(desktop,{quality:'medium',equipment:'board'});
  assert.equal(await page.locator('#option-experience').inputValue(),'explore');
  assert.equal(await page.locator('#option-autoGas').inputValue(),'0');
  assert.equal(await page.locator('#option-alpineAssist').inputValue(),'0');
  assert.match(await page.locator('.winter-cover-track').innerText(),/Hochalm/);
  assert.ok(await page.locator('.resort-peaks img').evaluateAll(imgs=>imgs.every(img=>img.complete&&img.naturalWidth)));
  await capture(page,'schladming-menue');
  await start(page);await capture(page,'hochalm-chromium');
  await page.getByRole('button',{name:'Anhalten · Hochalm'}).click();
  await page.getByRole('heading',{name:'Hochalm',exact:true}).waitFor();
  await page.getByRole('button',{name:'Weiterfahren'}).click();
  const origin=await page.evaluate(()=>[window.resortTest.rider.x,window.resortTest.rider.z]);
  await page.waitForTimeout(600);
  assert.deepEqual(await page.evaluate(()=>[window.resortTest.rider.x,window.resortTest.rider.z]),origin);
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(()=>window.resortTest.rider.speed>2);
  await page.keyboard.up('ArrowUp');
  const yaw=await page.evaluate(()=>window.resortTest.rider.yaw);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(yaw=>Math.abs(window.resortTest.rider.yaw-yaw)>.25,yaw);
  await page.keyboard.up('ArrowRight');
  await followPoint(page,-6295,2506);
  assert.match(await page.locator('.resort-trail').innerText(),/Reiteralm-Abfahrt/);
  await capture(page,'schladming-abfahrt');
  await followPoint(page,-6394,2519);
  assert.match(await page.locator('.resort-trail').innerText(),/Gasselhöhe/);
  await capture(page,'schladming-gabelung');
  await page.keyboard.press('m');
  await page.getByRole('dialog',{name:'Interaktiver Pistenplan'}).waitFor();
  await page.getByRole('button',{name:'Ich',exact:true}).click();
  await capture(page,'schladming-pistenplan');
  await page.getByRole('button',{name:'Schließen',exact:true}).click();
  assert.ok(await noOverflow(page));
  const fps=await page.evaluate(()=>new Promise(resolve=>{
    let start,count=0;
    function frame(stamp){
      start??=stamp;count++;
      if(stamp-start<1200)requestAnimationFrame(frame);
      else resolve(Math.round(1000*count/(stamp-start)));
    }
    requestAnimationFrame(frame);
  }));
  assert.ok(fps>=26,'Chromium mittlere Grafik: '+fps+' FPS');
  await desktop.close();
  console.log(`Chromium: Hochalm, Manuellstart, Piste 2 → Piste 1, Karte und bei mittlerer Grafik ${fps} FPS`);

  const fast=await chrome.newContext({viewport:{width:1100,height:740},serviceWorkers:'block'});
  await instrument(fast,true);
  const lift=await open(fast,{alpineStart:'planai',alpineTravel:'1'});
  await start(lift);
  await lift.getByRole('button',{name:/Einsteigen.*Planaibahn II/}).click();
  await lift.getByText(/^Talfahrt/).waitFor();
  await lift.waitForFunction(()=>!window.resortTest.ride&&window.resortTest.atlas.height(window.resortTest.rider.x,window.resortTest.rider.z)<1400);
  await lift.getByRole('button',{name:/Einsteigen.*Planaibahn II/}).click();
  await lift.getByText(/^Bergfahrt/).waitFor();
  await lift.waitForFunction(()=>window.resortTest.ride?.elapsed>11);
  await capture(lift,'schladming-lift');
  await lift.waitForFunction(()=>!window.resortTest.ride&&window.resortTest.atlas.height(window.resortTest.rider.x,window.resortTest.rider.z)>1780);
  await lift.getByRole('button',{name:'Pistenplan'}).click();
  await lift.getByLabel('Entdeckte Stationen').selectOption({label:'Planaibahn II · Talstation'});
  await lift.getByRole('button',{name:'Hierher reisen'}).click();
  await lift.waitForFunction(()=>window.resortTest.atlas.height(window.resortTest.rider.x,window.resortTest.rider.z)<1400);
  await lift.close();
  const chair=await open(fast,{alpineStart:'kaibling'});
  await start(chair);
  await chair.getByRole('button',{name:/Einsteigen.*Gipfelbahn/}).click();
  await chair.getByText(/^Talfahrt/).waitFor();
  await chair.waitForFunction(()=>!window.resortTest.ride&&window.resortTest.atlas.height(window.resortTest.rider.x,window.resortTest.rider.z)<1900);
  await chair.close();
  console.log('Chromium: Gondel, Sessellift, Berg- und Talfahrt sowie Schnellreise zur entdeckten Station');

  for(const [mode,equipment] of [['time','board'],['long','ski']]){
    const page=await open(fast,{experience:mode,equipment});
    await start(page);await followCourse(page);
    await page.locator('#results[open]').waitFor({timeout:155_000});
    const result=await page.locator('#rank li').filter({hasText:' · Du'}).innerText();
    const match=result.match(/(\d+):(\d+\.\d+)/);
    const seconds=Number(match?.[1])*60+Number(match?.[2]);
    assert.ok(seconds>=180&&seconds<=480,result);
    if(mode==='long')assert.equal(await page.locator('#rank li').count(),4);
    await capture(page,'schladming-'+mode+'-ergebnis');
    console.log(`Chromium ${mode}: ${result}`);
    await page.close();
  }
  await fast.close();
}finally{await chrome.close();}

const apple=await webkit.launch();
try{
  for(const profile of ['iPhone 13','iPad Mini landscape']){
    const context=await apple.newContext({...devices[profile],serviceWorkers:'block'});
    const page=await open(context,{equipment:'board'});
    assert.ok(await noOverflow(page));
    await start(page);
    const joystick=page.getByRole('slider',{name:'Lenkung, Person 1'}), rect=await joystick.boundingBox();
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
    await joystick.dispatchEvent('pointerdown',{pointerId:6,pointerType:'touch',clientX:x,clientY:y});
    await joystick.dispatchEvent('pointermove',{pointerId:6,pointerType:'touch',clientX:x+rect.width*.31,clientY:y});
    assert.ok(Number(await joystick.getAttribute('aria-valuenow'))>65);
    const gas=page.getByRole('button',{name:'Anschieben oder Hocke, Person 1'});
    await gas.dispatchEvent('pointerdown',{pointerId:7,pointerType:'touch'});
    await page.waitForFunction(()=>Number(document.querySelector('.resort-pace strong')?.textContent)>7);
    await gas.dispatchEvent('pointerup',{pointerId:7,pointerType:'touch'});
    await joystick.dispatchEvent('pointercancel',{pointerId:6,pointerType:'touch'});
    assert.equal(await joystick.getAttribute('aria-valuenow'),'0');
    const brake=page.getByRole('button',{name:'Bremsen, Person 1'});
    await brake.dispatchEvent('pointerdown',{pointerId:9,pointerType:'touch'});
    await page.waitForFunction(()=>document.querySelector('.resort-pace strong')?.textContent==='0');
    await brake.dispatchEvent('pointerup',{pointerId:9,pointerType:'touch'});
    await page.getByText('Wetter & Licht',{exact:true}).click();
    const lighting=page.locator('.resort-settings');
    await lighting.getByLabel('Tageszeit',{exact:true}).selectOption('dusk');
    await lighting.getByLabel('Wetter',{exact:true}).selectOption('snow');
    assert.ok(await noOverflow(page));
    await capture(page,profile.includes('iPad')?'schladming-ipad':'schladming-iphone');
    await context.close();
    console.log('WebKit '+profile+': Touch, Wetterwechsel und Seitenlayout');
  }
}finally{await apple.close();}
assert.deepEqual(errors,[]);
