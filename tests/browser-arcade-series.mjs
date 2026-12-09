import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.PARTY_TEST_URL||'http://127.0.0.1:7356/';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-webgl']});
async function advance(id,settings,rounds,button,rank){
  const context=await browser.newContext({viewport:{width:950,height:620}});
  try{
    await context.addInitScript(()=>{
      let now=performance.now();
      window.requestAnimationFrame=callback=>setTimeout(()=>{now+=74;callback(now);},4);
      window.cancelAnimationFrame=handle=>clearTimeout(handle);
    });
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL('arcade/index.html?game='+id,base).href);
    await page.locator('#option-quality').selectOption('low');await page.locator('#option-volume').selectOption('0');
    for(const [key,value] of Object.entries(settings))await page.locator('#option-'+key).selectOption(value);
    await page.getByRole('button',{name:'Starten',exact:true}).click();
    const results=page.locator('#results[open]');
    for(let i=0;i<rounds;i++){
      await page.keyboard.down('ArrowUp');await results.waitFor({timeout:80_000});await page.keyboard.up('ArrowUp');
      if(i+1<rounds){assert.equal(await page.locator('#result-label').textContent(),'Zwischenwertung');await page.getByRole('button',{name:button,exact:true}).click();}
    }
    assert.match(await page.locator('#rank').innerText(),rank);assert.deepEqual(errors,[]);
    console.log(id,rounds,'Runden bis zur Pokalwertung · bestanden');
  }finally{await context.close();}
}
try{
  await Promise.all([advance('kart',{mode:'cup',difficulty:'0'},6,'Nächstes Rennen',/Punkte/),
    advance('ski',{discipline:'cup',level:'0'},3,'Nächste Disziplin',/Gold/)]);
}finally{await browser.close();}
