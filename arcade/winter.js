import {T,canvasStage,perspective,spray} from './world.js';
import {athletes,conditions,pistes,riderAI,riderAt,routePosition,winterRoute,winterStep} from './winter-physics.js';
import {fixed,clamp,lerp,record,saved,timeText} from './core.js';
import {itemName,raceItems} from './race-items.js';
import {itemGraphics} from './item-graphics.js';
import {raceEvents,racePlaces} from './race-comments.js';
import {raceCast} from './animals.js';
import {skier} from './winter-rider.js';
import {world,winterTracks} from './winter-course.js';
import {winterHud,winterMenu} from './winter-ui.js';

export {skier,world};

const skiModes=[['slalom','Slalom'],['giant','Riesenslalom'],['downhill','Abfahrt'],['cup','Alpenpokal · 3 Disziplinen']];
const boardModes=[['cross','Snowboardcross'],['downhill','Abfahrt auf Zeit'],['park','Freestyle-Wettbewerb'],['free','Freeride']];
const gear=[{grip:1,pop:1},{grip:.94,pop:1.13},{grip:1.13,pop:.92},{grip:.89,pop:1.04}];
const defaultSki='downhill';
export const winterSettings=(board,mixed=false)=>[
  ...(mixed?[{name:'equipment',label:'Sportart',values:[['ski','Ski'],['board','Snowboard']]}]:[
    {name:'discipline',label:'Disziplin',values:board?boardModes:skiModes,initial:board?'cross':defaultSki},
    {name:'mode',label:'Wettbewerb',values:[['time','Persönliche Bestzeit'],['duel','Direktes Rennen']],initial:'duel',when:c=>!board&&c.discipline!=='cup'}
  ]),
  {name:'piste',label:'Strecke',values:pistes.map((p,i)=>[i,p.name+' · '+p.grade]),when:c=>c.discipline!=='cup'},
  {name:'athlete',label:'Fahrer',values:athletes.map((a,i)=>[i,a.name+' · '+a.suit])},
  {name:'kit',label:mixed?'Abstimmung':board?'Board-Abstimmung':'Ski-Abstimmung',
    values:gear.map((_,i)=>[i,board?['Cruiser','Park','Carver','Twin'][i]:['Allround','Sprung','Kante','Speed'][i]])},
  {name:'players',label:'Personen am Gerät',values:[['1','Solo'],['2','Zwei · Splitscreen'],['3','Drei · Splitscreen'],['4','Vier · Splitscreen']]},
  {name:'level',label:'Computergegner',values:[['0','Einsteiger'],['1','Sport'],['2','Profi']],initial:'1',
    when:c=>mixed||(board?c.discipline==='cross':c.mode==='duel'||c.discipline==='cup')},
  {name:'chaos',label:'Arcade-Chaos',values:[['0','Aus'],['1','Ein · Winter-Items']],initial:'1'},
  {name:'weather',label:'Schnee und Wetter',values:conditions.map((p,i)=>[i,p.name]),initial:'1'}
];
export const winterSetup=id=>elements=>winterMenu(id,elements);
export const winterHelp=[
  'Pfeile lenken, Hoch beschleunigt, Runter bremst, Eingabe springt. Gamepad mit Stick, Triggern und A/Kreuz. Auf Touch stehen Joystick oder Pfeile zur Wahl. Lenkgefühl und Neigungslenkung sind im Rennmenü einstellbar.',
  'Türkise Pfeile geben einen Temposchub. Seitliche Abkürzungen sind mit türkisfarbenen Pfosten markiert. Überspringe Schneeverwehungen und weiche Felsen aus.',
  'Im Arcade-Chaos findest du Winterboxen. Setze das gezogene Item mit Punkt nach vorn oder mit Komma nach hinten ein. Am Gamepad dienen R1/L1 dazu.',
  'Für Person 2 gelten WASD und Leertaste, für Person 3 IJKL und O, für Person 4 TFGH und Y. Im gemischten Rennen wechseln sich Ski und Board im Splitscreen ab.'
];

function chase(camera,p,ahead,d,dt,portrait,reduce){
  const first=!camera.userData.look;
  const yaw=Math.atan2(p.tx,1), sin=Math.sin(yaw),cos=Math.cos(yaw);
  const factor=first?1:1-Math.exp(-dt*5.9);
  const speed=d.speed/43, distance=(portrait?5.95:6.95)+speed*(reduce?0:1.05);
  const height=(portrait?2.75:3.14)+speed*(reduce?0:.49);
  const shift=reduce?0:clamp(d.lateral*.063,-.52,.52);
  const desired=camera.userData.position??=new T.Vector3();
  const aim=camera.userData.aim??=new T.Vector3();
  desired.set(p.x-sin*distance+cos*shift,p.y+height+d.air*.4,p.z-cos*distance-sin*shift);
  camera.position.lerp(desired,factor);
  const look=camera.userData.look??=new T.Vector3();
  aim.set(lerp(p.x,ahead.x,.48)-cos*shift,ahead.y+1.6+d.air*.24,ahead.z+2.9);
  look.lerp(aim,factor);
  camera.up.set(reduce?0:-d.carve*.071,1,0);camera.lookAt(look);
  const fov=(portrait?72:62)+(reduce?0:speed*6);
  if(Math.abs(camera.fov-fov)>.05){camera.fov=lerp(camera.fov,fov,first?1:1-Math.exp(-dt*3.4));camera.updateProjectionMatrix();}
}

function contactShadows(scene,count){
  const size=48,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1);
    data.set([30,52,80,Math.round((1-clamp(r,0,1))**1.25*173)],i);
  }
  const map=new T.DataTexture(data,size,size);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  const shape=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const shadows=Array.from({length:count},()=>{
    const material=new T.MeshBasicMaterial({map,transparent:true,opacity:.84,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    const mesh=new T.Mesh(shape,material);scene.add(mesh);return mesh;
  });
  return {draw(d,p,yaw,slope){
    const shadow=shadows[d.i];shadow.position.set(p.x+.12+d.air*.26,p.y+.043,p.z+.05);
    shadow.rotation.set(slope,yaw,0,'YXZ');
    shadow.scale.set(1.75+d.air*.33,1,2.52+d.air*.22);
    shadow.material.opacity=.83/(1+d.air*1.6);
  },dispose(){map.dispose();}};
}

export function winterGame(board,{config,field,input,audio,comment,end,heading,prompt,interrupted}){
  const mixed=config.mixed==='1', cup=!board&&!mixed&&config.discipline==='cup';
  const players=clamp(Number(config.players)||1,1,4), attempts=cup?3:1;
  const competitive=mixed||(board?config.discipline==='cross':config.mode==='duel'||cup);
  const total=competitive?Math.max(players,mixed||board?6:5):players, scores=Array(total).fill(0);
  const chaos=config.chaos==='1', league=chaos?'.chaos':'';
  const quality=config.quality||'medium', reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arcadePads=competitive&&(mixed||config.discipline==='downhill'||config.discipline==='cross')&&
    (config.expedition!=='1'||chaos);
  const playerOf=rider=>rider?.human?rider.i:null, level=Number(config.level)||0;
  const humanInput=Array(players);
  let race=0,route,weather,environment,stage,riders,plots,cameras,tiles,t,refresh,done,buzzer,particles,effects,power,art,placings,shadows,tracks,best,lastNumber,ranked,humansFinished;
  const name=mixed?'Ski vs. Snowboard':board?'My-Snowboard':'My-Ski';
  const practice=()=>route.discipline==='park'||route.discipline==='free';
  const key=()=>name+'.'+route.name+'.'+route.discipline+'.'+weather.name+league+(arcadePads?'.race':'');
  function discard(){
    art?.dispose();stage?.dispose();environment?.dispose();shadows?.dispose();
    stage=null;environment=null;art=null;shadows=null;
  }
  function boot(){
    discard();field.replaceChildren();
    const discipline=mixed?'downhill':cup?skiModes[race][0]:config.discipline||(board?'cross':defaultSki);
    route=winterRoute(pistes[cup?race:Number(config.piste)||0]||pistes[0],discipline,board||mixed);
    if(mixed){route.parks=route.parks.filter(p=>p.kind==='kicker');}
    route.boosts=arcadePads?route.boostPositions:[];
    weather=conditions[Number(config.weather)]||conditions[1];
    environment=world(route,weather,board,quality);
    const realShadows=players===1&&quality==='high';
    if(realShadows)environment.enableShadows();
    stage=canvasStage(field,environment.scene,quality,interrupted,{shadows:realShadows,far:1720,ratioCap:quality==='low'?1:undefined});
    particles=spray(environment.scene,quality,0xe3f6ff,47+race,{map:environment.sprite,size:.25});
    shadows=contactShadows(environment.scene,total);
    tracks=winterTracks(environment.scene,total,quality);
    best=saved(key(),null);
    const selected=Number(config.athlete??1)%athletes.length, kit=gear[Number(config.kit)]||gear[0];
    const expedition=config.expedition==='1'?raceCast(config.animal,total):null;
    riders=Array.from({length:total},(_,i)=>{
      const base=athletes[(selected+i)%athletes.length]||athletes[i],outfit=expedition?.[i];
      const athlete=outfit?{...base,name:outfit.name,color:outfit.color,pants:outfit.pants,helmet:outfit.accent}:base;
      const gearIndex=i<players?kit:gear[i%gear.length];
      const usesBoard=mixed?i%2===0?config.equipment==='board':config.equipment!=='board':board;
      return riderAt(i,{...athlete,...gearIndex},i<players,usesBoard);
    });
    if(players===1){riders[0].side=-.45;if(total>1)riders[1].side=3.0;}
    power=raceItems({style:'winter',length:route.length,width:route.width,distance:d=>d.s,lane:d=>d.side,
      enabled:chaos,chaos,seed:Math.floor(Math.random()*2**31),onEvent:raceEvents(audio,comment,playerOf)});
    art=chaos?itemGraphics(environment.scene,power,(distance,side)=>routePosition(route,distance,side),'winter'):null;
    placings=racePlaces(comment,playerOf,d=>d.finish);
    plots=riders.map(d=>skier(environment.scene,d,d.board));
    tiles=winterHud(field,players,route);cameras=tiles.map(()=>perspective(65));
    for(let i=0;i<players;i++)input.buttons(tiles[i].element,i,[
      [['links','Links','◀'],['rechts','Rechts','▶']],
      [['bremse','Bremsen','Bremse'],['sprung','Springen','Sprung'],
        ...(riders[i].board?[['extra','Schnelle Drehung','↻'],['aktion','Grab oder Rail','Grab']]:[]),
        ...(chaos?[['item','Item nach vorn','◆↑'],['zurueck','Item nach hinten','◆↓']]:[]),
        ['gas','Beschleunigen','Tempo']]
    ]);
    t=-3.03;refresh=1;done=false;humansFinished=false;buzzer=false;effects=0;lastNumber=4;ranked=riders.slice();
    const mode=mixed?'Gemischte Abfahrt':(board?boardModes:skiModes).find(d=>d[0]===discipline)?.[1];
    heading(`${name} · ${route.name}${cup?` · ${race+1}/3`:''}`);
    prompt(`${mode} · ${weather.name}${chaos?' · Arcade-Chaos':''}`);
    audio.surface?.('snow');
  }
  const rank=(a,b)=>practice()?b.score-a.score||(a.finish||Infinity)-(b.finish||Infinity)||b.s-a.s:
    (a.finish?a.finish+a.penalty:Infinity)-(b.finish?b.finish+b.penalty:Infinity)||b.s-a.s;
  function result(){
    done=true;const list=[...riders].sort(rank);
    let pb=false;
    list.forEach((d,i)=>{
      if(!d.finish)return;
      scores[d.i]+=[12,9,7,5,3,1][i]||0;
      if(d.human)pb=record(key(),practice()?d.score:d.finish+d.penalty,practice())||pb;
    });
    const label=d=>d.human?`Person ${d.i+1} · ${d.kit.name}${mixed?(d.board?' · Board':' · Ski'):''}`:
      d.kit.name+(mixed?(d.board?' · Board':' · Ski'):'')+' (Computer)';
    const next=race+1<attempts?()=>{race++;boot();}:undefined;
    const finalCup=cup&&!next;
    const rows=finalCup?list.sort((a,b)=>scores[b.i]-scores[a.i]).map((d,i)=>
      `${['Gold · ','Silber · ','Bronze · '][i]||''}${label(d)} · ${scores[d.i]} Punkte`):
      list.map(d=>`${label(d)} · ${practice()?d.score+' Punkte':d.finish?
        timeText(d.finish+d.penalty)+(d.penalty?` inkl. ${d.penalty} s Strafzeit`:''):'Noch auf der Piste'}`);
    config.onStageResult?.(riders.slice(0,players).map(d=>(d.finish||t+30)+d.penalty));
    end(finalCup?'Alpenpokal entschieden':route.discipline==='park'?'Freestyle-Wertung':'Im Ziel',rows,{
      label:next?'Zwischenwertung':pb&&!cup?'Persönliche Bestleistung':'Ergebnis',next,button:'Nächste Disziplin',
      won:list[0].human,player:list[0].human?list[0].i:0,outcome:next||total===1?'finish':undefined
    });
  }
  const nudge=(d,dt)=>{d.noticeUntil=t+dt;};
  function eventFor(d,event){
    if(!d.human)return;
    if(event==='shortcut'){d.notice='Abkürzung';nudge(d,1.35);audio.fx('point');}
    if(event==='boost'){d.notice='Temposchub';nudge(d,1.4);audio.fx('boost');}
    if(event==='land')audio.fx('snow-land');
    if(event==='point'||event==='rail'){
      d.notice=d.lastTrick;nudge(d,1.75);audio.fx('point');comment.react(event==='rail'?'rail':'trick',d.i);
    }
    if(event==='jump'){audio.fx('snow-jump');comment.react('jump',d.i);}
    if(event==='gate')comment.react('clean',d.i);
    if(event==='miss'){
      d.notice=route.discipline==='slalom'?'+3 s · Tor verpasst':'+4 s · Tor verpasst';
      nudge(d,1.55);audio.fx('hit');comment.react('miss',d.i);
    }
    if(event==='hit'||event==='badLanding'){
      d.notice=event==='hit'?'Hindernis':'Landung verpatzt';nudge(d,1.55);audio.fx('hit');comment.react('crash',d.i);
    }
  }
  const update=fixed(dt=>{
    if(done)return;
    t+=dt;
    if(t<0){
      const digit=Math.ceil(-t);
      if(digit<lastNumber){lastNumber=digit;audio.fx('snow-count');}
      return;
    }
    if(!buzzer){buzzer=true;audio.fx('start');comment.react('start');}
    for(const d of riders){
      if(d.finish)continue;
      const controls=d.human?{...humanInput[d.i]}:riderAI(d,route,level,t,power.boxLane(d),riders);
      if(d.human&&config.assist==='2'&&Math.abs(controls.steer)<.08){
        controls.steer=clamp(-d.side*.013-d.lateral*.045,-.22,.22);
      }
      d.brake=controls.brake;
      if(chaos){
        if(d.human){
          const forward=Boolean(controls.item),back=Boolean(controls.backItem);
          if(back&&!d.backHeld)power.use(d,-1,riders);
          else if(forward&&!d.itemHeld)power.use(d,1,riders);
          d.itemHeld=forward;d.backHeld=back;
        }else power.aiUse(d,riders,Math.abs(d.carve)*.026,level);
      }
      const wasAir=d.air;
      winterStep(d,controls,route,weather,dt,event=>eventFor(d,event));
      if(wasAir>0&&d.air===0)eventFor(d,'land');
      if(d.s>=route.length){d.s=route.length;d.finish=t;d.speed=0;}
    }
    if(competitive)for(let i=0;i<riders.length;i++)for(let j=i+1;j<riders.length;j++){
      const a=riders[i],b=riders[j],side=a.side-b.side;
      if(a.finish||b.finish||Math.abs(a.s-b.s)>1.70||Math.abs(a.air-b.air)>.58||Math.abs(side)>.84)continue;
      const push=(.84-Math.abs(side))*dt*5*(side>=0?1:-1);
      a.side=clamp(a.side+push,-route.width,route.width);b.side=clamp(b.side-push,-route.width,route.width);
      if(!a.shield)a.speed*=1-dt*.24;
      if(!b.shield)b.speed*=1-dt*.24;
    }
    power.step(dt,riders);
    const users=riders.slice(0,players), first=users.find(d=>d.finish), last=Math.max(...users.map(d=>d.finish));
    humansFinished=users.every(d=>d.finish);
    if(humansFinished){
      if(riders.every(d=>d.finish)||t>last+26)result();
    }else if(first&&t>first.finish+28)result();
  });
  function frame(dt){
    for(let i=0;i<players;i++)humanInput[i]=input.values(i);
    update(dt);
    // Keep the result times from the same simulation while the AI completes its run.
    for(let i=0;i<5&&humansFinished&&!done;i++)update(dt);
    refresh+=dt;effects+=dt;
    const lead=routePosition(route,riders[0].s,riders[0].side);
    const time=Math.max(0,t);
    environment.frame(time,lead);
    for(const d of riders){
      const p=routePosition(route,d.s,d.side),ahead=routePosition(route,d.s+8.5,d.side),m=plots[d.i];
      m.root.position.set(p.x,p.y+d.air+(d.grind>0?.48:0),p.z);
      const yaw=Math.atan2(p.tx-d.lateral/Math.max(14,d.speed*1.65),1);
      const slope=Math.atan2(p.y-ahead.y,8.5);
      const turn=yaw+(d.board?d.spin*Math.PI/180+d.carve*.24:0);
      m.root.rotation.x=d.air>0?0:slope*.87;
      m.body.rotation.y=d.board?turn-Math.PI/2:yaw;
      m.equipment.rotation.y=turn;
      m.body.rotation.z=d.carve*(d.board?.26:.31);
      m.equipment.rotation.z=d.carve*.16;
      m.shield.visible=Boolean(d.shield);
      m.animate(dt,{speed:d.speed,lean:d.carve,hit:d.stun||d.hit,air:d.air,grab:d.air>0&&d.grab,brake:d.brake,countdown:t<0});
      shadows.draw(d,p,yaw,slope);
      tracks(d.i,p,d);
      if(effects>.039&&d.speed>7&&d.air<.2){
        particles.emit(p.x-p.tx*.73,p.y+.11,p.z-.77,p.tx,1,
          Math.abs(d.carve)>.35||d.brake>.1?4:1,d.grind?0xf6c48b:0xffffff);
      }
      if(d.human){
        const {element}=tiles[d.i];
        chase(cameras[d.i],p,ahead,d,dt,element.clientWidth<element.clientHeight,reduced);
      }
    }
    if(refresh>.082){
      refresh=0;ranked=[...riders].sort(rank);
      if(competitive)placings(ranked,t);
      for(let i=0;i<players;i++){
        const d=riders[i], gate=route.gates[d.gate], item=itemName(d.item);
        const direction=gate?(Math.abs(gate.side-d.side)<1?'↑':gate.side>d.side?'→':'←'):'';
        const context=competitive?`${ranked.indexOf(d)+1}. Platz`:practice()?`${d.score} Punkte`:d.penalty?`+${d.penalty} s`:'Zeitfahrt';
        const detail=[item,gate?`Tor ${d.gate+1}/${route.gates.length} ${direction}`:'',
          d.finish&&best!=null?`PB ${practice()?best+' P':timeText(best)}`:'',mixed?(d.board?'Board':'Ski'):''].filter(Boolean).join(' · ');
        tiles[i].show([`${Math.round(d.speed*3.6)} km/h`,context,timeText(d.finish||time)],
          t<-.04?String(Math.min(3,Math.ceil(-t))):t<.53?'Los!':d.finish?'Im Ziel':'');
        tiles[i].telemetry({progress:d.s/route.length,detail,alert:t<d.noticeUntil?d.notice:'',boost:d.boost>0});
      }
      audio.speed(riders[0].speed/43);
      audio.snow?.(riders[0].speed/43,Math.abs(riders[0].carve),riders[0].air>0,weather.flake);
    }
    if(effects>.039)effects=0;
    particles.step(dt);art?.draw(time);stage.draw(cameras,dt);
  }
  try{boot();}catch(error){discard();throw error;}
  return {frame,dispose(){discard();audio.surface?.('');},pause(value){
    if(value)tiles.forEach(tile=>tile.show(['Pause'],'Pause'));
    else refresh=1;
  }};
}
