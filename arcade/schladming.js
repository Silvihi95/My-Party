import {T,canvasStage,perspective,spray,flat,piece} from './world.js';
import {skier} from './winter-rider.js';
import {athletes} from './winter-physics.js';
import {saved,store,record,timeText,fixed} from './core.js';
import {clamp,dist,grades,loadAtlas,liftTypes,nearestLine} from './schladming-data.js';
import {angle,athleteAt,checkpoints,climates,raceProgress,slide} from './schladming-physics.js';
import {eventsFor,tourIds} from './schladming-routes.js';
import {liftPosition,schladmingScene} from './schladming-world.js';
import {resortHUD} from './schladming-ui.js';
import {customize,getOutfit} from './winter-gear.js';

const travelKey='schladming.entdeckt';
const resortResults={race:'Abfahrt beendet',time:'Zeitlauf abgeschlossen',long:'Langstrecke abgeschlossen',tour:'Bergwertung'};

export function createSchladming(options){
  const progress=document.createElement('p');progress.className='resort-loading';progress.setAttribute('role','status');
  progress.textContent='Gelände und Pistenplan werden geladen …';options.field.append(progress);
  let live,disposed=false,failure,paused=false;
  loadAtlas().then(atlas=>{
    if(disposed)return;
    progress.remove();
    live=play(atlas,options);
    if(paused)live.pause(true);
  }).catch(error=>{
    if(disposed)return;
    failure=error;progress.textContent=error.message||'Die Schladming-Welt konnte nicht geladen werden.';
    if(!progress.isConnected)options.field.append(progress);
  });
  return {frame(dt){if(!failure)live?.frame(dt);},pause(value){paused=value;live?.pause(value);},
    dispose(){disposed=true;live?.dispose();progress.remove();}};
}

function play(atlas,{config,field,input,audio,comment,end,heading,prompt,interrupted}){
  const quality=config.quality||'medium', mode=config.experience||'explore';
  const racing=mode!=='explore', board=config.equipment==='board';
  const routes=eventsFor(atlas);
  const eventList=mode==='tour'?tourIds.map(id=>routes.find(r=>r.id===id)):
    racing?[routes.find(r=>r.id===(mode==='long'?'golden':config.alpineRun))||routes[0]]:[];
  let route=eventList[0], raceIndex=0, gates=route?checkpoints(route):[];
  let day=config.alpineDay||'noon', climate=climates[config.alpineWeather]||climates.sun;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const areaScene=schladmingScene(atlas,quality);
  areaScene.weather(day,climate);
  let stage;
  try{
    stage=canvasStage(field,areaScene.scene,quality,interrupted,
      {shadows:areaScene.shadows,far:30000,ratioCap:quality==='low'?1:matchMedia('(pointer:coarse)').matches?1.2:undefined});
  }catch(error){areaScene.dispose();throw error;}
  const camera=perspective(68);
  const profile=getOutfit(config);
  const actorKit=customize(athletes[profile.athlete],profile,board);
  const model=skier(areaScene.scene,{i:0,kit:actorKit},board);
  const opponents=(mode==='race'||mode==='long'||mode==='tour')?[1,2,3].map((id,i)=>{
    const kit=athletes[(profile.athlete+id)%athletes.length];
    const snowboard=i%2===0?!board:board;
    return {kit,model:skier(areaScene.scene,{i:id,kit},snowboard),board:snowboard,speed:0,s:0,finish:0,id};
  }):[];
  const puffs=spray(areaScene.scene,quality,0xe3f6ff,617,{map:areaScene.sprite,size:.31});
  const shadow=piece(areaScene.scene,flat(),new T.MeshBasicMaterial({map:areaScene.sprite,color:0x254058,transparent:true,opacity:.39,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),0,0,0,1.05,1,1.48);
  const trail=makeTracks(areaScene.scene);
  const discovered=new Set(saved(travelKey,[]));
  const splitTimes=[];
  const controlsListeners=new AbortController();
  const hud=resortHUD(field,atlas,{input,openMap,interact,weather:racing?null:changeWeather,travel:warpTo,
    initialDay:day,initialWeather:config.alpineWeather||'sun',
    selectWaypoint:point=>{waypoint=point;refresh=1;},closeMap:focusBoard});

  let rider, ride=null, resting=false, waypoint=null, nearby=null, nearbyLifts=[],lastArrival=null,startAt,clock,t=0,refresh=.2,sprayAt=0,
    progress={current:0,s:0,finished:false},done=false,sampled={},pressed=false,previous=[0,0],startSound=false,
    playerTime=0,rank=1,timeoutAt=Infinity,offCourse=false;
  const target=new T.Vector3(),cameraTarget=new T.Vector3(),look=new T.Vector3();
  const hut=atlas.features.find(p=>p.id==='w197541353');
  const startPositions=[
    {id:'hochalm',x:hut.x+13,z:hut.z+50,yaw:-2.96},
    {id:'hochwurzen',...routeStart('golden')},
    {id:'planai',...routeStart('planai')},
    {id:'kaibling',...routeStart('kaibling')}
  ];

  function routeStart(id){return routes.find(r=>r.id===id).at(5);}
  function focusBoard(){
    input.reset();stage.canvas.focus({preventScroll:true});
  }
  function placeAt(position){rider=athleteAt(position,board,actorKit);previous=[rider.x,rider.z];trail.reset();}
  function startRound(){
    route=eventList[raceIndex];
    gates=route?checkpoints(route):[];
    startAt=route?route.at(1):startPositions.find(s=>s.id===config.alpineStart)||startPositions[0];
    placeAt(startAt);areaScene.stream(rider.x,rider.z,true);
    progress={current:0,s:0,finished:false};clock=racing?-3.1:0;playerTime=0;timeoutAt=Infinity;
    ride=null;nearby=null;nearbyLifts=[];lastArrival=null;resting=false;waypoint=null;done=false;startSound=false;offCourse=false;refresh=1;
    for(const bot of opponents)Object.assign(bot,{s:0,speed:0,finish:0});
    areaScene.raceMarkers(route,gates,0);
    heading('4-Berge-Skischaukel · '+(route?route.region.name:startAt.id==='hochalm'?'Hochalm':atlas.region(rider.x,rider.z).name));
    prompt(route?route.title+(mode==='tour'?' · Etappe '+(raceIndex+1)+'/4':''):'Frei erkunden · '+(board?'Snowboard':'Ski'));
    focusBoard();camera.userData.ready=false;
  }
  function openMap(){
    if(done)return;
    input.reset();
    hud.map.open({rider,course:route,waypoint,discovered,travel:!racing&&config.alpineTravel==='1'&&!ride});
  }
  function changeWeather(newDay,newClimate){
    if(newDay)day=newDay;
    if(newClimate)climate=climates[newClimate]||climate;
    areaScene.weather(day,climate);refresh=1;
  }
  function warpTo(p){
    if(ride||racing||config.alpineTravel!=='1'||!discovered.has(p.id))return;
    const dest=p.lift.path.at(p.index?p.lift.path.length-5:5);
    placeAt({...dest,yaw:dest.yaw+(p.index?Math.PI:0)});
    lastArrival=p.id;
    areaScene.stream(rider.x,rider.z,true);camera.userData.ready=false;refresh=1;
  }
  function nearbyObject(){
    nearbyLifts=[];
    if(racing||ride)return null;
    const stations=[];
    for(const p of atlas.stations){
      const near=dist(rider.x,rider.z,p.x,p.z);
      if(near<38)stations.push({p,near});
      if(near<40&&!discovered.has(p.id)){
        discovered.add(p.id);store(travelKey,[...discovered]);
      }
    }
    stations.sort((a,b)=>a.near-b.near);
    nearbyLifts=stations.map(({p})=>p);
    const station=nearbyLifts.find(p=>p.id===waypoint?.id)||
      nearbyLifts.find(p=>p.id===lastArrival)||nearbyLifts[0];
    if(station)return station;
    return atlas.features.find(p=>p.kind==='hut'&&atlas.height(p.x,p.z)>970&&
      dist(rider.x,rider.z,p.x,p.z)<(p.id===hut.id?59:27));
  }
  function interact(chosen){
    if(hud.map.visible||done)return;
    if(offCourse&&racing&&!playerTime){
      const gate=progress.current?gates[progress.current-1]:route.at(0);
      placeAt(gate);clock+=10;camera.userData.ready=false;areaScene.stream(rider.x,rider.z,true);return;
    }
    const active=chosen?.lift?nearbyLifts.find(p=>p.id===chosen.id):nearby;
    if(ride||racing||!active||rider.speed>4.4)return;
    input.reset();
    if(active.lift){
      const lift=active.lift, s=active.index?lift.path.length:0;
      ride={lift,start:s,direction:active.index?-1:1,elapsed:0,duration:clamp(lift.path.length/34,13,72),pose:liftPosition(atlas,lift,s)};
      rider.speed=0;rider.vx=rider.vz=0;rider.air=0;rider.carve=0;trail.reset();audio.fx('start');
    }else{
      resting=true;rider.speed=0;rider.vx=rider.vz=0;rider.stopped=true;trail.reset();
      hud.rest(active.name,()=>{resting=false;hud.rest();focusBoard();});
    }
    refresh=1;
  }
  addEventListener('keydown',event=>{
    if(event.repeat||event.target?.matches('button,select,input,textarea')||hud.map.visible)return;
    if(event.code==='KeyM'){event.preventDefault();openMap();}
    else if(event.code==='KeyE'||(racing&&event.code==='KeyR')){event.preventDefault();interact();}
  },{signal:controlsListeners.signal});

  function updateRide(dt){
    ride.elapsed=Math.min(ride.duration,ride.elapsed+dt);
    const s=ride.start+ride.direction*ride.lift.path.length*ride.elapsed/ride.duration;
    ride.pose={...liftPosition(atlas,ride.lift,s),lift:ride.lift};
    rider.x=ride.pose.x;rider.z=ride.pose.z;rider.yaw=ride.pose.yaw+(ride.direction<0?Math.PI:0);
    if(ride.elapsed<ride.duration)return;
    const exit=atlas.stations.find(s=>s.lift===ride.lift&&s.index===(ride.direction>0?1:0));
    const angleOfExit=exit.yaw+(exit.index?Math.PI:0);
    placeAt({x:exit.x+Math.sin(angleOfExit)*7,z:exit.z+Math.cos(angleOfExit)*7,yaw:angleOfExit});
    lastArrival=exit.id;
    if(!discovered.has(exit.id)){discovered.add(exit.id);store(travelKey,[...discovered]);}
    ride=null;refresh=1;audio.fx('point');
  }

  function result(){
    if(done)return;
    done=true;splitTimes.push(playerTime);
    const key='schladming.'+mode+'.'+route.id+'.'+(board?'board':'ski')+'.'+climate.name;
    const pb=record(key,playerTime);
    const totalTime=splitTimes.reduce((sum,value)=>sum+value,0);
    const more=mode==='tour'&&raceIndex<eventList.length-1;
    const rows=[{name:actorKit.name+' · Du',time:playerTime},...opponents.map(bot=>({name:bot.kit.name,time:bot.finish}))];
    rows.sort((a,b)=>(a.time||Infinity)-(b.time||Infinity));
    const final=mode==='tour'&&!more;
    const report=final?[...splitTimes.map((value,i)=>eventList[i].region.name+' · '+timeText(value)),
      'Gesamtzeit · '+timeText(totalTime)]:
      rows.map(row=>row.name+' · '+(row.time?timeText(row.time):'Noch auf der Piste'));
    end(final?'4-Berge-Wertung':resortResults[mode],report,{
      label:more?'Etappe '+(raceIndex+1)+' von '+eventList.length:pb&&mode!=='tour'?'Persönliche Bestzeit':'Ergebnis',
      next:more?()=>{raceIndex++;startRound();}:undefined,button:'Nächster Berg',won:rows[0].name.includes(' · Du')
    });
  }

  function driveBot(bot,dt){
    if(bot.finish)return;
    const p=route.at(bot.s),q=route.at(bot.s+13), ahead=route.at(bot.s+28);
    const gradient=(atlas.height(p.x,p.z)-atlas.height(ahead.x,ahead.z))/28;
    const bend=Math.abs(angle(p.yaw,q.yaw));
    const base=([.88,1,1.13][Number(config.level)]||1)*(14.8+bot.id*.71+(bot.board?.5:0));
    const targetSpeed=clamp(base+clamp(gradient,-.20,.7)*18-bend*9.5+Math.sin(bot.s*.018+bot.id)*1.4,6.6,29);
    bot.speed+=(targetSpeed-bot.speed)*(1-Math.exp(-dt*1.14));
    bot.s=Math.min(route.length,bot.s+bot.speed*dt);
    if(bot.s>=route.length){bot.finish=Math.max(.001,clock);bot.speed=0;}
  }
  const update=fixed(dt=>{
    if(done||resting||hud.map.visible)return;
    clock+=dt;t+=dt;
    if(ride){updateRide(dt);return;}
    if(clock<0)return;
    if(racing&&!startSound){startSound=true;audio.fx('start');comment.react('start');}
    previous=[rider.x,rider.z];
    if(!playerTime)slide(rider,sampled,atlas,climate,dt,config.alpineAssist==='1');
    if(!racing&&hut){
      const within=dist(rider.x,rider.z,hut.x,hut.z);
      if(within<21&&dist(...previous,hut.x,hut.z)>=21){
        [rider.x,rider.z]=previous;rider.speed=rider.vx=rider.vz=0;rider.stopped=true;
      }
    }
    if(!racing)return;
    for(const bot of opponents)driveBot(bot,dt);
    if(!playerTime){
      const next=raceProgress(route,gates,progress.current,rider.x,rider.z,previous);
      if(next.current!==progress.current){
        areaScene.raceMarkers(route,gates,next.current);
        if(next.current%4===0)audio.fx('point');
      }
      progress=next;
      if(progress.finished){
        playerTime=clock;timeoutAt=clock+14;rider.speed=rider.vx=rider.vz=0;audio.fx('finish');
      }
    }
    if(playerTime&&(!opponents.length||opponents.every(bot=>bot.finish)||clock>=timeoutAt))result();
  });

  function showModel(mesh,d,dt,y,pose){
    const deckYaw=d.yaw;
    mesh.root.position.set(d.x,y,d.z);
    const ux=Math.sin(deckYaw),uz=Math.cos(deckYaw);
    mesh.root.rotation.x=pose?0:Math.atan2(
      atlas.height(d.x-ux*2.7,d.z-uz*2.7)-atlas.height(d.x+ux*2.7,d.z+uz*2.7),5.4)*Math.cos(deckYaw)*.87;
    mesh.root.rotation.z=pose?0:-Math.atan2(
      atlas.height(d.x-ux*2.7,d.z-uz*2.7)-atlas.height(d.x+ux*2.7,d.z+uz*2.7),5.4)*Math.sin(deckYaw)*.87;
    mesh.equipment.rotation.y=deckYaw;mesh.body.rotation.y=d.board?deckYaw-Math.PI/2:deckYaw;
    mesh.body.rotation.z=d.carve*(d.board?.24:.32);mesh.equipment.rotation.z=d.carve*.15;
    mesh.animate(dt,{speed:d.speed,lean:d.carve,air:d.air,brake:d.brake});
  }

  function lookAtRider(p,height,dt){
    const width=field.clientWidth,heightPx=field.clientHeight, portrait=width<heightPx;
    const factor=camera.userData.ready?1-Math.exp(-dt*6.2):1;
    const ux=Math.sin(p.yaw),uz=Math.cos(p.yaw);
    const distance=(portrait?6.25:7.15)+(reduced?0:rider.speed*.065)+(ride?2.45:0);
    const x=p.x-ux*distance,z=p.z-uz*distance;
    target.set(x,Math.max(height+3.54+Math.min(1.35,rider.speed*.043),atlas.height(x,z)+1.85),z);
    camera.position.lerp(target,factor);
    const ahead=atlas.height(p.x+ux*9,p.z+uz*9);
    cameraTarget.set(p.x+ux*8.6,height+1.20+(ride?0:clamp((ahead-height)*.46,-1.7,1.3)),p.z+uz*8.6);
    look.lerp(cameraTarget,factor);camera.up.set(0,1,0);camera.lookAt(look);
    const fov=(portrait?73:64)+(reduced?0:Math.min(8,rider.speed*.24));
    if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*factor;camera.updateProjectionMatrix();}
    camera.userData.ready=true;
  }
  function status(){
    nearby=nearbyObject();
    const relative=atlas.nearPiste(rider.x,rider.z),g=gates[progress.current];
    offCourse=Boolean(g&&!playerTime&&dist(rider.x,rider.z,g.x,g.z)>265&&
      nearestLine(route,rider.x,rider.z,Math.max(0,progress.s-170),Math.min(route.length,g.s+40)).dist2>8100);
    let subtitle='';
    if(nearby?.lift)subtitle=nearby.lift.name+' · '+(liftTypes[nearby.lift.type]||'Lift');
    else if(nearby)subtitle=nearby.name+' · '+(nearby.id===hut?.id?'Unterkunft & Sonnenterrasse':'Skihütte');
    if(waypoint){
      const delta=angle(rider.yaw,Math.atan2(waypoint.x-rider.x,waypoint.z-rider.z));
      const meters=Math.round(dist(rider.x,rider.z,waypoint.x,waypoint.z));
      subtitle=waypoint.name+' · '+(meters<25?'Ziel erreicht':meters+' m '+arrow(delta));
    }
    if(g){
      const delta=angle(rider.yaw,Math.atan2(g.x-rider.x,g.z-rider.z));
      subtitle='Kontrollpunkt '+(progress.current+1)+'/'+gates.length+' · '+Math.round(dist(rider.x,rider.z,g.x,g.z))+' m '+arrow(delta);
    }
    const pct=racing?Math.min(100,100*progress.s/route.length):null;
    const announcement=ride?(ride.direction>0?'Bergfahrt':'Talfahrt')+' · '+Math.round(100*ride.elapsed/ride.duration)+' %':
      clock<0?String(Math.min(3,Math.ceil(-clock))):racing&&clock<.8?'Los!':playerTime?'Im Ziel':'';
    if(ride)subtitle=ride.lift.name;
    rank=1+opponents.filter(bot=>bot.finish&&!playerTime||bot.finish&&bot.finish<playerTime||!playerTime&&bot.s>progress.s).length;
    const town=atlas.features.find(f=>f.kind==='town'&&dist(f.x,f.z,rider.x,rider.z)<240);
    hud.show({rider,course:route,target:g||waypoint,navigation:!!waypoint&&!ride,
      time:racing?Math.max(0,playerTime||clock):null,speed:rider.speed,position:town?.name||atlas.region(rider.x,rider.z).name,
      altitude:ride?ride.pose.y:atlas.height(rider.x,rider.z),trail:!ride&&relative&&
        relative.distance<((grades[relative.piste.grade]||grades.unknown).width+11)?relative.piste:null,
      rank:opponents.length?rank:null,progress:pct,announcement,subtitle,
      transfers:!ride&&!resting&&rider.speed<4.4?nearbyLifts.filter(lift=>lift!==nearby):[],
      action:offCourse?'Zum Kontrollpunkt (+10 s)':!ride&&!resting&&nearby&&rider.speed<4.4?
        (nearby.lift?'Einsteigen · '+nearby.lift.name:'Anhalten · '+nearby.name):null});
    audio.snow?.(ride?0:rider.speed/31,Math.abs(rider.carve),rider.air>0,climate.snow);
  }
  const arrow=yaw=>['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(yaw/(Math.PI/4))%8+8)%8];

  function frame(dt){
    const ctrl=input.values(0);
    if(!resting&&!hud.map.visible&&!done){
      if(ctrl.action&&!pressed)interact();
      pressed=Boolean(ctrl.action);
    }
    sampled=ctrl;update(dt);
    if(playerTime&&!done)for(let i=0;i<5&&!done;i++)update(dt);
    refresh+=dt;sprayAt+=dt;
    const pose=ride?.pose;
    const y=pose?pose.y-2.55:atlas.height(rider.x,rider.z)+rider.air+.15;
    areaScene.frame(t,rider.x,y,rider.z,climate,pose);
    showModel(model,rider,dt,y,pose);
    shadow.visible=!pose;
    shadow.position.set(rider.x+.14,atlas.height(rider.x,rider.z)+.16,rider.z+.07);
    shadow.rotation.set(model.root.rotation.x,0,model.root.rotation.z);
    if(!pose&&rider.air<.2)trail.draw(rider,y);
    else trail.reset();
    if(!pose&&rider.speed>5&&rider.air<.3&&sprayAt>.037){
      sprayAt=0;puffs.emit(rider.x,y+.12,rider.z,Math.sin(rider.yaw),Math.cos(rider.yaw),2+Math.floor(Math.abs(rider.carve)*5));
    }
    for(const bot of opponents){
      const p=route.at(bot.s), side=(bot.id-2)*1.75+Math.sin(bot.s*.016+bot.id)*2.1;
      p.x+=Math.cos(p.yaw)*side;p.z-=Math.sin(p.yaw)*side;
      bot.model.root.visible=dist(rider.x,rider.z,p.x,p.z)<460;
      if(bot.model.root.visible)showModel(bot.model,{...p,board:bot.board,speed:bot.speed,carve:0,air:0,brake:0},dt,atlas.height(p.x,p.z));
    }
    puffs.step(dt);lookAtRider(rider,y,dt);stage.draw([camera],dt);
    if(refresh>.11){refresh=0;status();}
  }
  startRound();audio.surface?.('snow');status();frame(.001);
  return {frame,pause(value){if(value)input.reset();else refresh=1;},dispose(){
    controlsListeners.abort();hud.dispose();model.dispose();opponents.forEach(bot=>bot.model.dispose());
    stage.dispose();areaScene.dispose();audio.surface?.('');
  }};
}

function makeTracks(scene){
  const count=140, data=new Float32Array(count*36);
  const geometry=new T.BufferGeometry(), attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',attr);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x799bb1,transparent:true,opacity:.28,
    depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
  mesh.frustumCulled=false;scene.add(mesh);
  let prev=null,cursor=0;
  return {reset(){prev=null;},draw(d,y){
    if(d.speed<2){prev=null;return;}
    const p=[d.x,y+.15,d.z], old=prev;
    if(old&&dist(p[0],p[2],old[0],old[2])<.56)return;
    prev=p;
    if(!old||dist(p[0],p[2],old[0],old[2])>5)return;
    const dx=Math.cos(d.yaw),dz=-Math.sin(d.yaw),width=d.board?.17:.047;
    const stripe=(side,index)=>{
      const offset=(point,n)=>[point[0]+n*dx,point[1],point[2]+n*dz];
      const a=offset(old,side-width),b=offset(old,side+width),c=offset(p,side-width),q=offset(p,side+width);
      data.set([...a,...b,...c,...c,...b,...q],cursor*36+index*18);
    };
    if(d.board)stripe(0,0);else{stripe(-.17,0);stripe(.17,1);}
    cursor=(cursor+1)%count;attr.needsUpdate=true;
  }};
}
