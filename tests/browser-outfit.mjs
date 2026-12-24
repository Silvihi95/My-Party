import {chromium,webkit,devices} from 'playwright';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mkdir} from 'node:fs/promises';

const root=process.env.PARTY_TEST_URL||'http://127.0.0.1:7356/My-Party/';
const url=new URL('arcade/index.html?game=winterrace',root).href;
const output=process.env.PARTY_SCHLADMING_SCREENSHOTS;
if(output)await mkdir(output,{recursive:true});
const errors=[];
async function open(browser,settings={}){
  const context=await browser.newContext({...settings,serviceWorkers:'block'});
  const page=await context.newPage();
  page.on('pageerror',err=>{console.error(err.stack);errors.push(err.message);});
  page.on('response',resp=>{if(resp.status()>=400&&resp.url().includes('winter-'))errors.push(resp.url());});
  await context.route('**/arcade/schladming.js',async route=>{
    const response=await route.fetch();
    const source=(await response.text()).replace('const ctrl=input.values(0);',
      'window.outfitTest={rider,model,waypoint,atlas};const ctrl=input.values(0);');
    await route.fulfill({response,body:source});
  });
  await page.goto(url);await page.locator('#start:enabled').waitFor();
  await page.locator('.winter-edit').click();
  await page.locator('.gear-stage canvas').waitFor();
  return {page,context};
}
async function capture(page,name){
  if(output)await page.screenshot({path:join(output,name+'.jpg'),quality:90});
}
async function editAndRide(browser,options={},label='desktop'){
  const {page,context}=await open(browser,options);
  const editor=page.locator('.gear-editor');
  assert.equal(await editor.locator('.gear-person').count(),12);
  assert.equal(await editor.locator('.gear-design').count(),10);
  await editor.getByRole('button',{name:'Sophie',exact:true}).click();
  await editor.getByRole('button',{name:'Jacke · Rosa'}).click();
  await editor.getByRole('button',{name:'Hose · Schwarz'}).click();
  await editor.getByRole('button',{name:'Helm · Schnee'}).click();
  await editor.getByRole('button',{name:'Skibrille · Bernstein'}).click();
  await editor.locator('.gear-design').filter({hasText:'Kompass'}).click();
  await editor.locator('.gear-model').selectOption({label:'Slalom'});
  await editor.locator('.gear-sport').selectOption('board');
  assert.equal(await editor.locator('.gear-design').count(),15);
  await editor.locator('.gear-design').filter({hasText:'Katzenpfote'}).click();
  await editor.locator('.gear-model').selectOption({label:'Carver'});
  await editor.getByRole('button',{name:'Nach rechts drehen'}).click();
  assert.equal(await editor.getByRole('button',{name:'Drehen',exact:true}).getAttribute('aria-pressed'),'false');
  await editor.getByRole('button',{name:'Drehen',exact:true}).click();
  await page.waitForTimeout(300);
  await capture(page,label+'-editor');
  assert.ok(await editor.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await editor.getByRole('button',{name:'Fertig'}).click();
  await page.reload();await page.locator('#start:enabled').waitFor();
  assert.match(await page.locator('.winter-athlete-profile').innerText(),/Sophie.*Carver.*Katzenpfote/s);
  await page.locator('.winter-edit').click();
  await editor.locator('.gear-sport').selectOption('ski');
  assert.equal(await editor.locator('.gear-model').inputValue(),'2');
  assert.equal(await editor.locator('.gear-design[aria-pressed=true]').textContent(),'Kompass');
  await editor.locator('.gear-sport').selectOption('board');
  await editor.getByRole('button',{name:'Fertig'}).click();
  await page.locator('#start').click();
  await page.waitForFunction(()=>window.outfitTest?.rider);
  const selected=await page.evaluate(()=>{
    const {rider,model}=window.outfitTest;
    const texture=model.equipment.children.find(obj=>obj.material?.map)?.material.map.image;
    const [r,g,b]=texture.getContext('2d').getImageData(12,21,1,1).data;
    const {color,pants,helmet,goggles,design,model:kind,turn}=rider.equipment;
    return {r,g,b,color,pants,helmet,goggles,design,kind,turn,board:rider.board};
  });
  assert.equal(selected.color,0xec82ab);assert.equal(selected.pants,0x161b23);
  assert.equal(selected.helmet,0xecefe9);assert.equal(selected.goggles,0xff951d);
  assert.equal(selected.design,1);assert.equal(selected.kind,2);assert.ok(selected.turn>1);
  assert.ok(selected.r>210&&selected.r>selected.g+40&&selected.board);
  await page.waitForTimeout(850);
  await capture(page,label+'-hochalm');
  await page.locator('.resort-mini').click();
  const dialog=page.locator('.resort-map-dialog');
  for(const name of ['Planai','Silver Jet · Talstation','Hochwurzenhütte']){
    await dialog.getByLabel('Ziel wählen').selectOption({label:name});
    assert.equal(await dialog.locator('h3').innerText(),name);
  }
  await dialog.getByRole('button',{name:'Als Wegpunkt markieren'}).click();
  await page.waitForFunction(()=>document.querySelector('.resort-subtitle').innerText.includes('Hochwurzenhütte'));
  assert.ok(await page.evaluate(()=>window.outfitTest.rider.stopped&&window.outfitTest.rider.speed===0));
  await capture(page,label+'-navigation');
  const yaw=await page.evaluate(()=>window.outfitTest.rider.yaw);
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(()=>window.outfitTest.rider.speed>2);
  await page.keyboard.up('ArrowUp');
  assert.equal(await page.evaluate(()=>window.outfitTest.rider.yaw),yaw);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(start=>window.outfitTest.rider.yaw<start-.2,yaw);
  await page.keyboard.up('ArrowRight');
  await page.locator('.resort-cancel').click();
  await page.waitForFunction(()=>!window.outfitTest.waypoint);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.ok(await page.locator('.resort-mini canvas').getAttribute('aria-label'));
  const fps=await page.evaluate(()=>new Promise(resolve=>{
    let start,count=0;
    function frame(t){start??=t;count++;if(t-start>=1100)resolve(Math.round(1000*count/(t-start)));else requestAnimationFrame(frame);}
    requestAnimationFrame(frame);
  }));
  console.log(label+' · Editor, lokale Speicherung, sichtbares Board, Ziele und Minimap · '+fps+' FPS');
  assert.ok(fps>=20);
  await context.close();
}
const chrome=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-webgl']});
try{await editAndRide(chrome,{viewport:{width:1440,height:940}},'desktop');}finally{await chrome.close();}
const apple=await webkit.launch();
try{
  await editAndRide(apple,devices['iPhone 13'],'iphone');
  await editAndRide(apple,devices['iPad Mini landscape'],'ipad');
}finally{await apple.close();}
assert.deepEqual(errors,[]);
