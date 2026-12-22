import {chromium,devices,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {arcadeGames} from '../arcade/catalog.js';
const base=process.env.PARTY_TEST_URL||'http://127.0.0.1:7356/';
const get=link=>new URL(link,base).href;
const chrome=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-webgl']});
const errors=[];
const setup=async(context)=>{
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(page.url()+" " +e.stack));
  page.on('response',resp=>{if(resp.url().startsWith(get('arcade/'))&&resp.status()>=400)errors.push(`${resp.status()} ${resp.url()}`);});
  return page;
};
const opening=async(page,id,settings={})=>{
  await page.goto(get(`arcade/index.html?game=${id}`));
  await page.locator('#start:enabled').waitFor();
  if(id==='winterrace')await page.locator('#option-experience').selectOption('arcade');
  await page.getByRole('heading',{name:arcadeGames[id].title}).waitFor();
  const advanced=page.locator('.winter-advanced summary');
  if(await advanced.count())await advanced.click();
  await page.locator('#option-volume').selectOption('0');
  for(const [key,value] of Object.entries(settings))await page.locator('#option-'+key).selectOption(String(value));
  await page.getByRole('button',{name:'Starten',exact:true}).click();
  await page.locator('#field canvas').waitFor({timeout:15_000});
};
const malletCenters=async page=>{
  const png=await page.locator('#field canvas').screenshot();
  return page.evaluate(async data=>{
    const img=new Image();img.src=data;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
    const rgba=ctx.getImageData(0,0,img.width,img.height).data;
    const hits=[[0,0,0],[0,0,0]];
    for(let i=0;i<rgba.length;i+=4){
      const x=(i/4)%img.width,y=Math.floor(i/4/img.width);
      if(x<img.width*.15||x>img.width*.85||y<img.height*.12||y>img.height*.88)continue;
      const [r,g,b]=rgba.subarray(i,i+3);
      const key=r>g*1.23&&r>b*1.23&&r>115?0:b>r*1.33&&g>r*1.16&&g<195&&b>104?1:-1;
      if(key>=0){hits[key][0]+=x;hits[key][1]+=y;hits[key][2]++;}
    }
    return hits.map(([x,y,count])=>({x:x/count,y:y/count,count}));
  },'data:image/png;base64,'+png.toString('base64'));
};
const finished=async page=>{
  await page.locator('#results[open]').waitFor({timeout:85_000});
  assert.ok(await page.locator('#result-comment').isVisible());
};
const shot=async(page,name)=>page.getByRole('button',{name,exact:true}).click();
const fps=page=>page.evaluate(()=>new Promise(resolve=>{let start,frames=0;const next=now=>{start??=now;frames++;if(now-start>=1300)resolve(Math.round(1000*frames/(now-start)));else requestAnimationFrame(next);};requestAnimationFrame(next);}));
try{
  const context=await chrome.newContext({viewport:{width:1250,height:800}});
  const desktop=await setup(context);
  const requested=[];desktop.on('request',req=>requested.push(req.url()));
  await desktop.goto(get('index.html'));
  await desktop.locator('#arcade-link').click();
  assert.equal(await desktop.locator('#games .card').count(),Object.keys(arcadeGames).length);
  assert.ok(!requested.some(u=>u.includes('arcade/lib/three')));
  assert.ok(await desktop.getByRole('button',{name:'Arcade & Sport',exact:true}).getAttribute('aria-pressed')==='true');
  const rate={};
  for(const id of Object.keys(arcadeGames)){
    await opening(desktop,id,id==='kart'||id==='ski'||id==='snowboard'?{players:4}:{});
    if(['kart','ski','snowboard'].includes(id))assert.equal(await desktop.locator('.tile').count(),4);
    await desktop.screenshot({path:`/tmp/my-party-arcade-${id}.png`});
    rate[id]=await fps(desktop);
    assert.ok(rate[id]>=20,`${id}: ${rate[id]} FPS`);
    await shot(desktop,'‹ Menü');
  }
  console.log('Chromium, vier Sichtfenster bei Rennsport / Tischspiele',rate);
  await context.close();
  const fast=await chrome.newContext({viewport:{width:1180,height:790}});
  await fast.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window),start=performance.now();
    window.requestAnimationFrame=callback=>request(time=>callback(start+(time-start)*4.15));
  });
  const page=await setup(fast);
  await opening(page,'kart',{mode:'time',track:5,quality:'low'});
  await page.keyboard.down('ArrowUp');await finished(page);await page.keyboard.up('ArrowUp');
  assert.ok(await page.evaluate(()=>localStorage.getItem('my-party.arcade.kart.time.Laguneninsel')));
  console.log('My-Kart: vollständiges Zeitfahren und Bestzeit');
  await page.evaluate(()=>{window.retropad=false;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.retropad?[{
    axes:[0,0,0,0],buttons:Array.from({length:17},(_,index)=>({pressed:index===7,value:index===7?1:0}))
  }]:[]});});
  await shot(page,'Zum Menü');
  await page.getByRole('button',{name:'Starten',exact:true}).click();
  await page.evaluate(()=>window.retropad=true);
  await page.waitForFunction(()=>Number(document.querySelector('.hud')?.textContent.match(/(\d+) km\/h/)?.[1])>25);
  await page.evaluate(()=>window.retropad=false);
  console.log('Standard-Gamepad: Analog-Trigger am Browser-Eingabepfad');
  await opening(page,'ski',{mode:'time',discipline:'slalom',quality:'low'});
  await page.keyboard.down('ArrowUp');await finished(page);await page.keyboard.up('ArrowUp');
  assert.match(await page.locator('#rank').innerText(),/Strafzeit|\d+:\d+\.\d+/);
  console.log('My-Ski: Slalom, Zeit und Wertung');
  await opening(page,'snowboard',{discipline:'park',quality:'low'});
  // Hold a grab during one manually triggered jump, then let the run finish.
  await page.waitForTimeout(1450);await page.keyboard.down('ShiftRight');await page.keyboard.press('Enter');
  await finished(page);await page.keyboard.up('ShiftRight');
  assert.ok(Number((await page.locator('#rank').innerText()).match(/(\d+) Punkte/)?.[1])>0);
  console.log('My-Snowboard: Freestyle-Wertung mit sauberem Trick');
  await opening(page,'minigolf',{course:'practice',hole:2,players:2,quality:'low'});
  for(let i=0;i<22&&!(await page.locator('#results').isVisible());i++){
    await page.evaluate(async()=>{for(let n=0;n<28;n++){document.getElementById('actions').querySelector('button').click();await new Promise(r=>setTimeout(r,65));
      if(document.getElementById('results').open)break;const text=document.querySelector('.score-ui').textContent;if(text.includes('Schläge')&&text.includes('Stärke')&&n>6)break;}});
  }
  await finished(page);assert.equal(await page.locator('#rank li').count(),2);
  console.log('My-Minigolf: abwechselnde Schläge, Bahnabschluss und Wertung');
  await opening(page,'bowling',{players:2,quality:'low'});
  for(let i=0;i<44&&!(await page.locator('#results').isVisible());i++){
    await shot(page,'Werfen');await page.waitForFunction(()=>document.getElementById('results').open||document.querySelector('.score-ui').textContent.includes('Kugel läuft'));
    await page.waitForFunction(()=>document.getElementById('results').open||document.querySelector('.score-ui').textContent.includes('Stärke'));
    await page.waitForTimeout(135);
  }
  await finished(page);assert.equal(await page.locator('#rank li').count(),2);
  console.log('My-Bowling: zwei Personen über zehn Frames bis zur Rangliste');
  await opening(page,'airhockey',{target:5,quality:'low'});
  await page.keyboard.down('ArrowUp');await finished(page);await page.keyboard.up('ArrowUp');
  assert.match(await page.locator('#rank').innerText(),/5 Tore/);
  console.log('My-Airhockey: kompletter Satz bis fünf Tore');
  await fast.close();
  const apple=await webkit.launch();
  try{
    for(const device of ['iPhone 13','iPad Mini landscape']){
      const client=await apple.newContext(devices[device]);const mobile=await setup(client);
      for(const id of Object.keys(arcadeGames)){
        await opening(mobile,id,id==='airhockey'?{mode:'table',quality:'low'}:{quality:'low'});
        assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${device} ${id}`);
        if(id==='airhockey'){
          const box=await mobile.locator('canvas').boundingBox();
          const wide=box.width/box.height>1.17,before=await malletCenters(mobile);
          for(const [pointer,x,y] of (wide?[[11,.25,.5],[12,.75,.5]]:[[11,.5,.75],[12,.5,.25]]))
            await mobile.locator('canvas').dispatchEvent('pointerdown',{pointerId:pointer,pointerType:'touch',clientX:box.x+box.width*x,clientY:box.y+box.height*y});
          for(const [pointer,x,y] of (wide?[[11,.42,.55],[12,.59,.45]]:[[11,.44,.60],[12,.56,.38]]))
            await mobile.locator('canvas').dispatchEvent('pointermove',{pointerId:pointer,pointerType:'touch',clientX:box.x+box.width*x,clientY:box.y+box.height*y});
          await mobile.waitForTimeout(210);
          const after=await malletCenters(mobile);
          for(let index=0;index<2;index++)assert.ok(before[index].count>12&&after[index].count>12&&
            Math.hypot(before[index].x-after[index].x,before[index].y-after[index].y)>4,`${device}, Schläger ${index+1}`);
          for(const pointer of [11,12])await mobile.locator('canvas').dispatchEvent('pointerup',{pointerId:pointer,pointerType:'touch',clientX:box.x+box.width*.5,clientY:box.y+box.height*.48});
        }
      }
      console.log(`${device}: sechs WebKit-Starts und zwei gleichzeitige Touch-Zeiger in My-Airhockey`);await client.close();
    }
  }finally{await apple.close();}
  assert.deepEqual(errors,[]);
}finally{await chrome.close();}
