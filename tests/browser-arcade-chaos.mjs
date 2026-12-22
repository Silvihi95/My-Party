import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import {voiced} from '../arcade/comment-lines.js';

const base=process.env.PARTY_TEST_URL||'http://127.0.0.1:7356/';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-webgl']});
const errors=[];
async function open(page,id,settings={}){
  await page.goto(new URL('arcade/index.html?game='+id,base).href);
  await page.locator('#start:enabled').waitFor();
  const advanced=page.locator('.winter-advanced summary');
  if(await advanced.count())await advanced.click();
  for(const [key,value] of Object.entries(settings))await page.locator('#option-'+key).selectOption(value);
  await page.getByRole('button',{name:'Starten',exact:true}).click();
  await page.locator('#field canvas').waitFor();
}
function watch(page){page.on('pageerror',error=>errors.push(error.message));}
async function watchRaces(context){
  // Use the real game and graphics with repeatable racing positions for keyboard and touch delivery.
  await context.route('**/arcade/race-items.js',async route=>{
    const response=await route.fetch(),source=await response.text();
    await route.fulfill({response,body:source.replace('export function raceItems(', 'function buildRaceItems(')+`
      export function raceItems(options){
        const test={events:[],options,shots:[]};
        const system=buildRaceItems({...options,onEvent(event,data){
          test.events.push({event,kind:data.kind,player:data.driver?.human||data.driver?.player===0});
          options.onEvent?.(event,data);
        }});
        window.chaosTest=test;test.system=system;
        const step=system.step;
        system.step=(time,racers)=>{test.racers=racers;return step(time,racers);};
        const use=system.use;
        system.use=(driver,direction,racers)=>{
          const used=use(driver,direction,racers);
          if(used&&driver===racers[0]){
            test.shots.push({direction,velocity:system.projectiles.at(-1)?.velocity});
          }
          return used;
        };
        return system;
      }`});
  });
}
async function equip(page,item,atBox=false){
  await page.waitForFunction(()=>window.chaosTest?.racers?.[0]);
  await page.evaluate(({item,atBox})=>{
    const {system,racers,options}=window.chaosTest;
    const driver=racers[0],box=system.boxes.find(entry=>entry.at<=system.time);
    driver.item=item;
    if(atBox){
      driver.itemReady=0;
      if(options.style==='winter'){driver.s=box.s;driver.side=box.x;driver.air=0;}
      else {driver.progress=box.s;driver.offset=box.x;}
      driver.speed=3;
    }
  },{item,atBox});
}
const waitShot=(page,direction,number)=>page.waitForFunction(({direction,number})=>{
  const shots=window.chaosTest?.shots;
  return shots?.length===number&&shots.at(-1).direction===direction&&Math.sign(shots.at(-1).velocity)===direction;
},{direction,number});
async function holdTouch(page,button){
  const session=await page.context().newCDPSession(page),{x,y,width,height}=await button.boundingBox();
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]});
  await page.waitForTimeout(140);
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await session.detach();
}

try{
  const desktop=await browser.newContext({serviceWorkers:'block',viewport:{width:1180,height:760}});
  const media=await desktop.newPage();watch(media);
  await desktop.addInitScript(()=>{
    Math.random=()=>.01;
    window.spokenClips=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      window.spokenClips.push({duration:this.buffer.duration,ended:false});
      const clip=window.spokenClips.at(-1);this.addEventListener('ended',()=>{clip.ended=true;},{once:true});
      return start.apply(this,args);
    };
  });
  const downloaded=[];
  media.on('request',req=>{if(req.url().includes('/assets/arcade-voices/'))downloaded.push(req.url());});
  await open(media,'kart',{quality:'low',items:'chaos'});
  await media.locator('.arcade-comment').waitFor();
  await media.waitForFunction(()=>window.spokenClips[0]?.duration>1);
  assert.match(downloaded[0],/kart-start\.mp3$/);
  await media.waitForFunction(()=>window.spokenClips[0]?.ended);
  await media.locator('#voice').click();
  await media.getByRole('button',{name:'‹ Menü'}).click();
  assert.equal(await media.locator('#option-speech').inputValue(),'0');
  downloaded.length=0;
  await media.getByRole('button',{name:'Starten',exact:true}).click();
  await media.locator('.arcade-comment').waitFor();
  assert.equal(await media.locator('#voice').getAttribute('aria-pressed'),'false');
  assert.deepEqual(downloaded,[]);
  assert.equal(await media.evaluate(()=>window.spokenClips.length),1);
  const files=Object.entries(voiced).flatMap(([game,events])=>events.map(event=>game+'-'+event+'.mp3'));
  const manifest=await media.evaluate(async paths=>{
    const decoder=new OfflineAudioContext(1,24000,24000),result=[];
    for(const path of paths){
      const response=await fetch('../assets/arcade-voices/'+path);
      if(!response.ok)throw Error(path+' '+response.status);
      const clip=await decoder.decodeAudioData(await response.arrayBuffer());
      const samples=clip.getChannelData(0);
      result.push({seconds:clip.duration,peak:samples.reduce((peak,sample)=>Math.max(peak,Math.abs(sample)),0)});
    }
    return result;
  },files);
  assert.equal(manifest.length,36);
  assert.ok(manifest.every(clip=>clip.seconds>1&&clip.seconds<7&&clip.peak>.025));
  await desktop.close();
  console.log('36 MP3-Dateien vollständig decodiert, echte Web-Audio-Wiedergabe und unabhängige Stummschaltung');

  const keyboard=await browser.newContext({serviceWorkers:'block',viewport:{width:1100,height:690}});
  await watchRaces(keyboard);
  const page=await keyboard.newPage();watch(page);
  await open(page,'kart',{items:'chaos',quality:'low',speech:'0',volume:'0'});
  await equip(page,null,true);
  await page.waitForFunction(()=>window.chaosTest.events.some(result=>result.event==='box'&&result.player));
  await equip(page,'ball');
  await page.keyboard.down('Period');await waitShot(page,1,1);await page.keyboard.up('Period');
  await equip(page,'ball');
  await page.keyboard.down('Comma');await waitShot(page,-1,2);await page.keyboard.up('Comma');
  await page.getByRole('button',{name:'‹ Menü'}).click();
  await page.locator('#option-mode').selectOption('time');
  await page.getByRole('button',{name:'Starten',exact:true}).click();
  assert.equal(await page.locator('[data-command="item"]').count(),0);
  assert.equal(await page.evaluate(()=>window.chaosTest.system.boxes.length),0);
  await keyboard.close();
  console.log('My-Kart: Box im Spielszenario, beide Wurftasten und klassisches Zeitfahren');

  for(const [id,profile,settings] of [['ski','iPhone 13',{mode:'time'}],['snowboard','iPad (gen 7)',{discipline:'cross',players:'4'}]]){
    const touch=await browser.newContext({...devices[profile],serviceWorkers:'block'});
    await watchRaces(touch);
    const page=await touch.newPage();watch(page);
    await open(page,id,{...settings,chaos:'1',quality:'low',speech:'0',volume:'0'});
    await equip(page,null,true);
    await page.waitForFunction(()=>window.chaosTest.events.some(result=>result.event==='box'&&result.player));
    const forward=page.getByRole('button',{name:'Item nach vorn, Person 1',exact:true}),back=page.getByRole('button',{name:'Item nach hinten, Person 1',exact:true});
    await equip(page,'snowball');await holdTouch(page,forward);await waitShot(page,1,1);
    await equip(page,'snowball');await holdTouch(page,back);await waitShot(page,-1,2);
    assert.ok(await page.getByRole('button',{name:'Springen, Person 1',exact:true}).isVisible());
    await page.getByRole('button',{name:'‹ Menü'}).click();
    await page.locator('#option-chaos').selectOption('0');
    await page.getByRole('button',{name:'Starten',exact:true}).click();
    assert.equal(await page.locator('[data-command="item"]').count(),0);
    assert.equal(await page.evaluate(()=>window.chaosTest.system.boxes.length),0);
    await touch.close();
    console.log(id,profile,'· Winterbox, Touchwürfe in beiden Richtungen, klassischer Modus');
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
