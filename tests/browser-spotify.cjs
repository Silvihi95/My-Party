const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const URL_BASE=new URL('games/my-hits/index.html',process.env.PARTY_TEST_URL || 'http://127.0.0.1:3000/').href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox']});
 const ctx=await browser.newContext();
 let tokenBody,pageCalls=0,emitTest;
 const authEndpoints=/https:\/\/accounts\.spotify\.com\//;
 await ctx.route(authEndpoints,async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/authorize'){
   assert.equal(url.searchParams.get('redirect_uri'),URL_BASE);
   assert.equal(url.searchParams.get('code_challenge_method'),'S256');
   assert.ok(url.searchParams.get('state').length>40);
   await route.fulfill({status:302,headers:{location:URL_BASE+'?code=mock-code&state='+url.searchParams.get('state')}});
  }else{
   tokenBody=new URLSearchParams(route.request().postData());
   await route.fulfill({json:{access_token:'mock-token',refresh_token:'mock-refresh'}});
  }
 });
 await ctx.route('https://api.spotify.com/**',async route=>{
  assert.equal(route.request().headers().authorization,'Bearer mock-token');
  pageCalls++;
  const tracks=Array.from({length:6},(_,i)=>({id:'TRACK'+i+'P'+pageCalls,name:'Lied '+i+' '+pageCalls,
   type:'track',duration_ms:180000,artists:[{name:'Band '+i}],album:{release_date:String(1960+10*i+pageCalls)}}));
  const next=pageCalls===1?'https://api.spotify.com/v1/playlists/1234567890123456789012/items?offset=6':null;
  await route.fulfill({json:{items:tracks.map(track=>pageCalls===1?{item:track}:{track}),next}});
 });
 await ctx.route('https://open.spotify.com/embed/iframe-api/v1',route=>route.fulfill({contentType:'text/javascript',body:
  `window.onSpotifyIframeApiReady({createController(target,options,callback){
    window.embedUri=options.uri;
    const listeners={};
    window.playerEvent=data=>listeners.playback_update({data});
    window.playerError=()=>listeners.error();
    callback({addListener(name,fn){listeners[name]=fn;},play(){window.playCount=(window.playCount||0)+1;},
      pause(){window.pauseCount=(window.pauseCount||0)+1;},destroy(){window.oldPlayerEvent=window.playerEvent;}});
    listeners.ready();
  }});`}));
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',error=>errors.push(String(error)));
 await p.goto(URL_BASE);
 await p.getByText('Mit Spotify einloggen').click();
 await p.getByText('Verbunden. Füge den Playlist-Link ein.',{exact:true}).waitFor();
 assert.equal(tokenBody.get('code'),'mock-code');
 assert.ok(tokenBody.get('code_verifier').length>=43);
 await p.locator('#playlistInput').fill('https://open.spotify.com/playlist/1234567890123456789012');
 await p.getByText('Lieder importieren').click();
 await p.locator('#startBtn').click();
 assert.equal(pageCalls,2);
 await p.locator('#drawBtn').click();
 await p.waitForFunction(()=>window.embedUri?.startsWith('spotify:track:'));
 const update=(position,isPaused=false,duration=180000,isBuffering=false)=>p.evaluate(data=>window.playerEvent(data),{position,isPaused,duration,isBuffering});
 await update(0,false,180000,true);
 assert.equal(await p.locator('.hit-playing').count(),0);
 await update(31000);
 assert.equal(await p.locator('.hit-playing').count(),1);
 await p.locator('#drawBtn').click();
 assert.equal(await p.evaluate(()=>window.pauseCount),1);
 await update(31000,true);
 assert.doesNotMatch(await p.locator('#playHint').innerText(),/Spotify-Vorschau|Wiedergabe beendet/);
 await p.locator('#drawBtn').click();
 assert.equal(await p.evaluate(()=>window.playCount),2);
 await update(32000);
 await update(180000,true);
 assert.match(await p.locator('#drawBtn').innerText(),/Erneut abspielen/);
 await p.locator('#drawBtn').click();
 await update(1000,false,30000);
 await update(30000,true,30000);
 assert.match(await p.locator('#playHint').innerText(),/Spotify-Vorschau.*Wiedergabe beendet/);
 assert.equal(await p.locator('.hit-playing').count(),0);
 await p.locator('#drawBtn').click();
 await update(29800);
 await update(0,true);
 await update(0,true);
 assert.match(await p.locator('#playHint').innerText(),/Spotify-Vorschau.*Wiedergabe beendet/);
 await p.locator('#drawBtn').click();
 await p.evaluate(()=>window.playerError());
 assert.match(await p.locator('#playHint').innerText(),/Spotify konnte den Titel nicht abspielen/);
 await p.locator('#bonusToggleBtn').click();
 await p.locator('#artistGuessInput').waitFor();
 const hints=await p.evaluate(()=>{let i=pendingSong.year < players[0].timeline[0].year ? 1 : 0;return {artist:pendingSong.artist,title:pendingSong.title,index:i};});
 await p.locator('#artistGuessInput').fill(hints.artist);
 await p.locator('#titleGuessInput').fill(hints.title);
 await p.locator('#timeline .slot').nth(hints.index).click();
 await p.locator('#confirmPlacementBtn').click();
 await p.getByText(/Falsch!.*Interpret & Titel richtig!.*\+1 Token/).waitFor();
 assert.equal(await p.evaluate(()=>players[0].tokens),4);
 await p.locator('#nextTurnBtn').click();await p.locator('#drawBtn').click();
 await p.locator('#swapBtn').click();
 await p.evaluate(()=>window.oldPlayerEvent({position:30000,isPaused:true,duration:30000}));
 assert.doesNotMatch(await p.locator('#playHint').innerText(),/Wiedergabe beendet/);
 assert.equal(await p.evaluate(()=>players[1].tokens),2);
 assert.deepEqual(errors,[]);
 console.log('OK: OAuth-PKCE/State, zweitseitiger Playlist-Import, Player-Schnittstelle, Bonus unabhängig von der Einordnung, Tauschen');
 await browser.close();
})().catch(err=>{console.error(err);process.exit(1)});
