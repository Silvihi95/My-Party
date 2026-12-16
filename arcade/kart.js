import {T,box,sphere,cylinder,coat,glow,piece,pathShape,silhouette,canvasStage,perspective,follow,spray} from './world.js';
import {circuits,kartWorld,trackFor} from './kart-track.js';
import {controlsAI,drive,driverAt,karts,raceOrder} from './kart-physics.js';
import {approach,clamp,fixed,hud,mod,record,saved,timeText} from './core.js';
import {itemName,raceItems} from './race-items.js';
import {itemGraphics} from './item-graphics.js';
import {raceEvents,racePlaces} from './race-comments.js';
import {animals,animalById,raceCast} from './animals.js';
import {animalKart} from './animal-models.js';
import {characterShowcase} from './showcase.js';
export const music=0;
export const settings=[
 {name:'mode',label:'Wettbewerb',values:[['race','Einzelrennen'],['time','Zeitfahren'],['cup','Meisterschaft · 6 Rennen']]},
 {name:'track',label:'Strecke',values:circuits.map((c,i)=>[i,`${c.name} · ${c.place}`]),when:c=>c.mode!=='cup'},
 {name:'players',label:'Personen am Gerät',values:[['1','Solo'],['2','Zwei · Splitscreen'],['3','Drei · Splitscreen'],['4','Vier · Splitscreen']],when:c=>c.mode!=='time'},
 {name:'difficulty',label:'Computergegner',values:[['0','Einsteiger'],['1','Sport'],['2','Profi']],initial:'1',when:c=>c.mode!=='time'},
 {name:'kart',label:'Fahrer und Fahrzeug',values:[...animals.map(a=>[a.id,a.name+' · '+a.vehicle]),
  ...karts.map((k,i)=>[i,k.driver+' · '+k.name+' (klassisch)'])],initial:'0'},
 {name:'items',label:'Überraschungsboxen',values:[['regular','Klassisches Rennen'],['chaos','Arcade-Chaos'],['off','Ohne Items']],initial:'regular',when:c=>c.mode!=='time'},
 {name:'assist',label:'Fahrhilfe',values:[['2','Komfort · Kurvenhilfe'],['1','Leichte Lenkhilfe'],['0','Manuell']],initial:'2'},
 {name:'touchStyle',label:'Touch-Lenkung',values:[['stick','Analog-Joystick'],['arrows','Pfeile']]},
 {name:'camera',label:'Rennkamera',values:[['close','Dynamisch'],['wide','Übersicht']]}
];
export const help=[
 'Gas geben, Kurven anbremsen und dabei auf der Strecke bleiben. Mit Drift plus Lenkung lädt sich der Turbo. Beim Loslassen zündet er. In Rennen liefern Überraschungsboxen Turbo, Schild, Wurf- und andere Items. Im Chaos stehen mehr Boxen auf der Strecke. Zeitfahren bleibt ohne Items.',
 'Person 1: Pfeile und rechte Umschalttaste zum Driften. Eingabe oder Punkt setzt ein Item nach vorn ein. Schrägstrich oder Komma wirft es nach hinten. Person 2: WASD, linke Umschalttaste, Leertaste/Z und Q/X. Person 3: IJKL, U, O/N und P/M. Person 4: TFGH, R, Y/B und V/C.',
 'Der analoge Touch-Joystick lässt sich fein dosieren. Mit Neigungslenkung steuert Person 1 durch Kippen des Smartphones. Halte es in Spielposition und tippe bei Bedarf auf Kalibrieren. Automatisches Gas ist separat zuschaltbar und setzt beim Bremsen aus.',
 'Gamepad: Analogstick, rechter Trigger Gas, linker Trigger Bremse, X/Quadrat Drift. A/Kreuz oder R1 wirft nach vorn, B/Kreis oder L1 nach hinten. Auf Touchscreens wählst du Item ↑ oder Item ↓ im eigenen Bildausschnitt. Schild, Turbo und Impuls wirken ohne Wurfrichtung.'
];
const base=pathShape([[-.72,-1.34],[.72,-1.34],[.88,-.77],[.65,.77],[.43,1.52],[-.43,1.52],[-.65,.77],[-.88,-.77]],.15);
const noses=[
 [[-.39,.18],[.39,.18],[.57,.67],[.34,1.47],[-.34,1.47],[-.57,.67]],
 [[-.47,.21],[.47,.21],[.22,1.61],[0,1.72],[-.22,1.61]],
 [[-.54,.14],[.54,.14],[.58,.72],[.5,1.41],[-.5,1.41],[-.58,.72]],
 [[-.41,.12],[.41,.12],[.57,.92],[.33,1.55],[-.33,1.55],[-.57,.92]]
].map(points=>pathShape(points,.16,.12));
const hoop=new T.TorusGeometry(.35,.052,6,13,Math.PI),steering=new T.TorusGeometry(.19,.035,6,11), flare=new T.ConeGeometry(.19,.85,7).rotateX(-Math.PI/2);
const shieldGeo=new T.SphereGeometry(1.7,12,8);
const metal=coat(0x5c6669,true),rubber=coat(0x151d22),rim=coat(0x899aa4,true),ivory=coat(0xf6e8d0,true);
function model(scene,driver,index){
  const root=new T.Group(),body=new T.Group(), paint=coat(driver.kart.color,true),wheels=[];root.add(body);scene.add(root);
  silhouette(root,0,.026,0,1.3,1.66);
  piece(body,base,rubber,0,.47,0);piece(body,noses[index],paint,0,.73,0);
  piece(body,box(),ivory,0,.762,.92,.16,.035,.92);
  for(const sign of [-1,1]){piece(body,sphere(),paint,sign*.72,.57,-.03,.22,.20,.73);piece(body,box(),glow(0xe4f6ff),sign*.33,.79,1.22,.19,.055,.12);piece(body,box(),rubber,sign*.65,.50,-.45,.12,.10,.46);}
  piece(body,box(),paint,0,1.02,-1.30,1.35,.10,.34);
  for(const sign of [-1,1])piece(body,box(),metal,sign*.43,.87,-1.28,.07,.29,.12);
  piece(body,box(),rubber,0,.73,-.6,.64,.5,.56).rotation.x=.20;
  piece(body,box(),paint,0,.81,-1.12,1.13,.14,.40);
  piece(body,box(),metal,0,.37,1.47,1.97,.14,.18);
  piece(body,box(),metal,0,.38,-1.33,1.98,.16,.19);
  for(const s of [-1,1]){
    piece(body,box(),paint,s*.75,.52,-.12,.35,.30,1.15);
    piece(body,box(),ivory,s*.88,.63,-.18,.023,.04,.65);
    piece(body,cylinder(.1,.10),metal,s*.29,.50,-1.2,1,.62,1).rotation.x=Math.PI/2;
    piece(body,cylinder(.076,.076),rubber,s*.29,.50,-1.523,1,.032,1).rotation.x=Math.PI/2;
    piece(body,box(),glow(0xef735b),s*.36,.83,-1.33,.24,.085,.025);
    for(const z of [-.89,1.0]){
      const hub=new T.Group();hub.position.set(s*(z<0?1.03:.98),z<0?.42:.35,z);body.add(hub);
      const radius=z<0?.42:.35,depth=z<0?.44:.34, spinner=new T.Group();spinner.rotation.z=Math.PI/2;hub.add(spinner);
      piece(spinner,cylinder(1,1,16),rubber,0,0,0,radius,depth,radius);
      piece(spinner,cylinder(1,1,12),rim,0,-s*depth*.52,0,radius*.53,.04,radius*.53);
      piece(spinner,cylinder(1,1,8),ivory,0,-s*depth*.58,0,radius*.22,.05,radius*.22);
      wheels.push({hub,spinner,z});
    }
  }
  piece(body,hoop,metal,0,1.02,-.68);
  piece(body,sphere(),coat(0x384651),0,1.06,-.27,.28,.36,.25);
  const head=piece(body,sphere(),coat(driver.kart.helmet,true),0,1.46,-.21,.291,.312,.29);
  piece(body,sphere(),coat(0x263645,true),0,1.47,.006,.252,.114,.126);
  piece(body,steering,metal,0,.97,.45).rotation.x=.42;
  for(const s of [-1,1])piece(body,sphere(),coat(driver.kart.helmet),s*.17,1.01,.44,.073,.069,.073);
  const flash=piece(body,flare,glow(0xff823e),0,.46,-1.87);flash.visible=false;
  const shield=piece(root,shieldGeo,new T.MeshBasicMaterial({color:0x7adcf5,wireframe:true,transparent:true,opacity:.22}),0,1,0);shield.visible=false;
  return {root,body,wheels,flash,shield,head};
}
export const showcase={setting:'kart',mount:(host,select,config)=>characterShowcase(host,select,config,id=>{
  const animal=animalById.get(id), kart=animal||karts[id]||karts[0];
  return {key:id,title:animal?.vehicle||kart.name.split(' · ')[0],subtitle:animal?animal.name+' · '+animal.species+' · '+animal.style:kart.driver+' · Klassisches Kart',
    detail:animal?.detail||'Das vertraute Fahrzeug aus dem klassischen Starterfeld.',
    stats:[45+(kart.power-23)*10,43+(kart.top-52)*4.7,42+(kart.turn-1.72)*98,43+(kart.grip-4.5)*15],
    build:scene=>animal?animalKart(scene,animal):model(scene,{kart},Number(id)||0)};
})};

// A compact overview of the actual course, including the live racer positions.
function raceMap(tile,track,drivers){
  const ns='http://www.w3.org/2000/svg', make=(name,attrs)=>{const el=document.createElementNS(ns,name);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);return el;};
  const samples=Array.from({length:120},(_,i)=>track.at(track.length*i/120));
  const minX=Math.min(...samples.map(p=>p.x)),maxX=Math.max(...samples.map(p=>p.x)),minZ=Math.min(...samples.map(p=>p.z)),maxZ=Math.max(...samples.map(p=>p.z));
  const scale=76/Math.max(maxX-minX,maxZ-minZ,1),pos=p=>[48+(p.x-(minX+maxX)/2)*scale,48+(p.z-(minZ+maxZ)/2)*scale];
  const svg=make('svg',{viewBox:'0 0 96 96',class:'kart-map','aria-hidden':'true'}),path=make('path',{d:samples.map((p,i)=>(i?'L':'M')+pos(p).join(' ')).join(' ')+'Z',fill:'none',stroke:'#dbe9eb','stroke-width':3,'stroke-linejoin':'round'});
  svg.append(path);const start=pos(samples[0]);svg.append(make('rect',{x:start[0]-3,y:start[1]-3,width:6,height:6,fill:'#fff',stroke:'#13232e','stroke-width':1}));
  const dots=drivers.map(d=>make('circle',{r:d.player==null?2.3:4,fill:d.player==null?'#ed9f71':'#76f7bc',stroke:'#10232b','stroke-width':1}));
  svg.append(...dots.slice(1),dots[0]);tile.append(svg);
  return ()=>drivers.forEach((d,i)=>{const [x,y]=pos(track.at(d.progress,d.offset));dots[i].setAttribute('cx',x);dots[i].setAttribute('cy',y);});
}
export function create({config,field,input,audio,comment,end,heading,prompt,interrupted}){
  const mode=config.mode, people=mode==='time'?1:+config.players, rounds=mode==='cup'?circuits.length:1, lapLimit=config.expedition==='1'?1:mode==='race'?3:2;
  const points=new Array(mode==='time'?1:Math.max(6,people)).fill(0);
  const enabled=mode!=='time'&&config.items!=='off',chaos=enabled&&config.items==='chaos';
  const league=chaos?'.chaos':config.items==='off'&&mode!=='time'?'.no-items':'';
  const playerOf=racer=>racer?.player;
  let scene,stage,track,cameras,modelList,drivers,power,art,placings,tiles,maps,event,stageNumber=0,elapsed,updates,finished,buzzer,particles,effects;
  function boot(){
    art?.dispose();stage?.dispose();field.replaceChildren();
    const index=mode==='cup'?stageNumber:+config.track;
    event=circuits[index];track=trackFor(event);scene=kartWorld(event,track,config.quality,index);
    stage=canvasStage(field,scene,config.quality,interrupted);
    elapsed=-3.1;updates=0;finished=false;buzzer=false;effects=0;particles=spray(scene,config.quality,0xf5caaa,430+index);
    const roster=raceCast(config.kart,points.length,karts);
    drivers=roster.map((kit,i)=>driverAt(i,kit,i<people?i:null));
    modelList=drivers.map(driver=>driver.kart.id?animalKart(scene,driver.kart):model(scene,driver,karts.indexOf(driver.kart)));
    cameras=Array.from({length:people},()=>perspective(65));tiles=hud(field,people);
    for(let i=0;i<people;i++)input.buttons(tiles[i].element,i,[[['links','Links','◀'],['rechts','Rechts','▶'],['bremse','Bremse','Bremse']],[
      ['aktion','Drift','Drift'],...(enabled?[['item','Item nach vorn','◆↑'],['zurueck','Item nach hinten','◆↓']]:[]),['gas','Gas','Gas']]]);
    maps=people===1?[raceMap(tiles[0].element,track,drivers)]:[];
    power=raceItems({style:'kart',length:track.length,width:s=>track.at(s).width,distance:r=>r.progress,lane:r=>r.offset,
      enabled,chaos,seed:Math.floor(Math.random()*2**31),onEvent:raceEvents(audio,comment,playerOf)});
    art=enabled?itemGraphics(scene,power,track.at,'kart'):null;
    placings=racePlaces(comment,playerOf,d=>d.finished);
    heading(`My-Kart · ${event.name}${rounds>1?` · ${stageNumber+1}/${rounds}`:''}${chaos?' · Chaos':''}`);
    prompt(enabled?'◆↑ setzt ein Item vorn ein, ◆↓ hinten. Halte den Drift für den Kurven-Turbo.':'Zeit nehmen, Kurven anbremsen und den Drift für den Turbo halten.');
  }
  function result(){
    if(finished)return;
    finished=true;
    const order=[...drivers].sort(raceOrder), pointsByPlace=[12,9,7,5,3,1];
    for(const [rank,driver] of order.entries()){
      if(driver.finished){points[driver.index]+=pointsByPlace[rank]||0;if(driver.player!=null&&driver.laps.length){
        record('kart.lap.'+event.name+league,Math.min(...driver.laps));
        if(mode==='time')record('kart.time.'+event.name,driver.finished);
      }}
    }
    const name=driver=>driver.player==null?driver.kart.driver+' (Computer)':`Person ${driver.player+1} · ${driver.kart.driver}`;
    const rows=mode==='cup'&&stageNumber===rounds-1?order.sort((a,b)=>points[b.index]-points[a.index]||raceOrder(a,b)).map(d=>`${name(d)} · ${points[d.index]} Punkte`):
      order.map(d=>`${name(d)} · ${d.finished?timeText(d.finished)+' · beste Runde '+timeText(Math.min(...d.laps)):'Noch auf der Strecke'}`);
    const next=stageNumber+1<rounds?()=>{stageNumber++;boot();}:undefined;
    config.onStageResult?.(drivers.slice(0,people).map(d=>d.finished||elapsed+30));
    end(mode==='time'?'Zeit im Ziel':mode==='cup'&&!next?'Meisterschaft entschieden':'Zielflagge!',rows,{label:next?'Zwischenwertung':mode==='time'?'Zeitfahren':'Siegerehrung',next,button:'Nächstes Rennen',won:order[0].player!=null,player:order[0].player??0,outcome:mode==='time'||next?'finish':undefined});
  }
  function tick(dt){
    if(finished)return;
    elapsed+=dt;
    if(elapsed<0)return;
    if(!buzzer){
      buzzer=true;audio.fx('start');comment.react('start');
      if(drivers[0].kart.id)audio.animal(drivers[0].kart.id);
    }
    for(const d of drivers){
      if(d.finished)continue;
      const human=d.player!=null;
      const c=human?input.values(d.player):controlsAI(d,track,+config.difficulty,elapsed,power.boxLane(d));
      if(human){
        const forward=Boolean(c.jump||c.item),back=Boolean(c.extra||c.backItem);
        if(back&&!d.backHeld)power.use(d,-1,drivers);else if(forward&&!d.itemHeld)power.use(d,1,drivers);
        d.itemHeld=forward;d.backHeld=back;
      }else power.aiUse(d,drivers,track.at(d.progress+8).turn,+config.difficulty);
      const wasDrifting=d.drift;
      const wall=drive(d,c,track,dt,human?config.assist:'0');
      if(human&&wall&&elapsed>(d.wallAt||0)){d.wallAt=elapsed+1.1;audio.fx('hit');comment.react('crash',d.player);}
      if(wasDrifting&&!d.drift&&d.boost>0&&human){
        audio.fx('boost');
        if(d.kart.id&&elapsed>(d.animalCue||0)){d.animalCue=elapsed+22;audio.animal(d.kart.id);comment.react('animalBoost',d.player,d.kart);}
        else comment.react('boost',d.player);
      }
      if(d.progress>=(d.lap+1)*track.length){
        d.lap++;d.laps.push(elapsed-d.lapStart);d.lapStart=elapsed;
        if(d.lap>=lapLimit){d.finished=elapsed;d.speed=0;if(d.player!=null)audio.fx('point');}
        else if(human&&d.kart.id){
          audio.animal(d.kart.id);comment.react('animalLap',d.player,d.kart);
        }
      }
    }
    power.step(dt,drivers);
    for(let i=0;i<drivers.length;i++)for(let j=i+1;j<drivers.length;j++){
      const a=drivers[i],b=drivers[j];if(a.finished||b.finished)continue;
      const delta=mod(a.progress-b.progress+track.length*.5,track.length)-track.length*.5,side=a.offset-b.offset;
      if(Math.abs(delta)>2.24||Math.abs(side)>1.64)continue;
      const force=(1.64-Math.abs(side))*.45*dt*14, dir=side>=0?1:-1;
      a.offset+=dir*force;b.offset-=dir*force;
      const human=a.player!=null?a:b.player!=null?b:null;
      if(human&&Math.abs(a.speed-b.speed)>6&&elapsed>(human.bumpAt||0)){human.bumpAt=elapsed+2;audio.fx('hit');comment.react('clash',human.player);}
      if(!a.shield)a.speed*=1-dt*.42;if(!b.shield)b.speed*=1-dt*.42;
    }
    const humans=drivers.slice(0,people), first=humans.find(d=>d.finished);
    if(humans.every(d=>d.finished)&&elapsed>(first?.finished||0)+.7 || first&&elapsed>first.finished+24)result();
  }
  const update=fixed(tick);
  function frame(dt){
    update(dt);effects+=dt;
    for(const d of drivers){
      const p=track.at(d.progress,d.offset), m=modelList[d.index];
      m.root.position.set(p.x,p.y,p.z);m.root.rotation.y=Math.atan2(p.tx,p.tz)-d.heading;
      m.body.rotation.z=clamp(d.slip*.008,-.15,.15);
      if(m.animate)m.animate(dt,{speed:d.speed,lean:clamp(d.slip*.069,-1,1),hit:d.hit});
      else m.head.rotation.z=m.body.rotation.z*.4;
      if(effects>.035){
        const off=Math.abs(d.offset)>p.width-.5;
        if(d.drift||d.boost>0||off&&d.speed>9){
          const tint=d.boost>0?0x72dbff:d.drift?(d.charge>.65?0xffb34c:0xffe3ab):event.snow?0xe5f8ff:event.land==='lava'?0xb29c92:0xd9bd86;
          particles.emit(p.x-p.tx*1.6,p.y+.28,p.z-p.tz*1.6,p.tx,p.tz,d.boost>0?4:3,tint);
          if(config.quality!=='low'&&d.drift)for(const side of [-1,1])particles.emit(p.x-p.tx*.9+p.nx*side*.8,p.y+.12,p.z-p.tz*.9+p.nz*side*.8,p.tx,p.tz,1,tint);
        }
      }
      m.flash.visible=d.boost>0;m.flash.scale.setScalar(.85+Math.sin(elapsed*48)*.24);m.shield.visible=d.shield>0;
      for(const wheel of m.wheels){wheel.spinner.rotation.y+=d.speed*dt*2.7;if(wheel.z>0)wheel.hub.rotation.y=-d.heading*.27;}
      if(d.player!=null){const camera=cameras[d.player],portrait=tiles[d.player].element.clientWidth<tiles[d.player].element.clientHeight;
        const wide=config.camera==='wide', speed=d.speed/d.kart.top;
        const fov=(portrait?78:60)+(wide?7:0)+Math.min(8,speed*7)+(d.boost>0?3:0);
        camera.fov=approach(camera.fov,fov,4,dt);camera.updateProjectionMatrix();
        const ahead=track.at(d.progress+Math.max(4,d.speed*.22));
        const direction=new T.Vector3(p.tx*.8+ahead.tx*.2,0,p.tz*.8+ahead.tz*.2).normalize();
        const target=new T.Vector3(p.x-direction.x*(wide?12:9.4),p.y+(wide?6.6:4.8)+(portrait?1.2:0),p.z-direction.z*(wide?12:9.4));
        const look=new T.Vector3(p.x+direction.x*9,p.y+1.15,p.z+direction.z*9);
        if(!camera.userData.target){camera.position.copy(target);camera.userData.target=look.clone();}
        else{camera.position.lerp(target,1-Math.exp(-dt*9));camera.userData.target.lerp(look,1-Math.exp(-dt*10));}
        camera.lookAt(camera.userData.target);}
    }
    art?.draw(elapsed);
    updates+=dt;
    if(updates>.075){
      updates=0;const order=[...drivers].sort(raceOrder),best=saved('kart.lap.'+event.name+league,null);
      placings(order,elapsed);maps.forEach(map=>map());
      tiles.forEach((tile,i)=>{const d=drivers[i], item=itemName(d.item)|| (d.drift?'Drift '+Math.round(d.charge*100)+' %':d.boost>0?'TURBO':'');
        tile.show([`${mode==='time'?'Zeit':`${order.indexOf(d)+1}. Platz`} · Runde ${Math.min(lapLimit,d.lap+1)}/${lapLimit}`,
          `${Math.round(d.speed*3.6)} km/h${item?' · '+item:''}`,`${timeText(Math.max(0,elapsed))}${best?' · PB '+timeText(best):''}`],
        elapsed<0?String(Math.ceil(-elapsed)):elapsed<.65?'Los!':d.finished?'Im Ziel':'');});
      audio.speed(Math.min(1.25,drivers[0].speed/drivers[0].kart.top));
    }
    if(effects>.035)effects=0;particles.step(dt);stage.draw(cameras,dt);
  }
  boot();return {frame,dispose(){art?.dispose();stage.dispose();},pause(value){if(value)tiles.forEach(tile=>tile.show(['Pause'],'Pause'));}};
}
