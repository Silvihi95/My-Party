import {T,box,sphere,cylinder,coat,glow,piece,pathShape,silhouette,canvasStage,perspective,follow,lighting,landscapeRing,scenery,bulk,spray} from './world.js';
import {athletes,conditions,pistes,riderAI,riderAt,routePosition,winterRoute,winterStep} from './winter-physics.js';
import {fixed,hud,lerp,random,record,saved,timeText} from './core.js';
import {itemName,raceItems} from './race-items.js';
import {itemGraphics} from './item-graphics.js';
import {raceEvents,racePlaces} from './race-comments.js';
import {animals,animalById,animalOptions,raceCast} from './animals.js';
import {characterShowcase} from './showcase.js';

const skiModes=[['slalom','Slalom'],['giant','Riesenslalom'],['downhill','Abfahrt'],['cup','Alpenpokal · 3 Disziplinen']];
const boardModes=[['cross','Snowboardcross'],['downhill','Abfahrt auf Zeit'],['park','Freestyle-Wettbewerb'],['free','Freeride']];
export const winterSettings=board=>[
  {name:'discipline',label:'Disziplin',values:board?boardModes:skiModes},
  {name:'mode',label:'Wettbewerb',values:[['time','Persönliche Bestzeit'],['duel','Direktes Rennen']],initial:'duel',when:c=>!board&&c.discipline!=='cup'},
  {name:'piste',label:'Piste',values:pistes.map((p,i)=>[i,p.name+' · '+p.grade]),when:c=>c.discipline!=='cup'},
  {name:'chaos',label:'Arcade-Chaos',values:[['0','Aus · Klassischer Sport'],['1','Ein · Winter-Items']],initial:'0'},
  {name:'weather',label:'Schnee und Wetter',values:conditions.map((p,i)=>[i,p.name]),initial:'1'},
  {name:'players',label:'Personen am Gerät',values:[['1','Solo'],['2','Zwei · Splitscreen'],['3','Drei · Splitscreen'],['4','Vier · Splitscreen']]},
  {name:'level',label:'Computergegner',values:[['0','Einsteiger'],['1','Sport'],['2','Profi']],initial:'1',when:c=>board?c.discipline==='cross':c.mode==='duel'||c.discipline==='cup'},
  {name:'animal',label:'Fahrer · Outfit',values:animals.map(a=>[a.id,a.name+' · Winteroutfit']),initial:'mario'},
  {name:'kit',label:board?'Board-Abstimmung':'Ski-Abstimmung',values:athletes.map((p,i)=>[i,board?['Cruiser','Park','Carver','Twin'][i]:['Allround','Sprung','Slalom','Speed'][i]])}
];
const skis=pathShape([[-.064,-.82],[.064,-.82],[.076,.64],[.027,.89],[-.027,.89],[-.076,.64]],.049,.022);
const deck=pathShape([[-.11,-.92],[.11,-.92],[.23,-.76],[.21,-.33],[.185,.29],[.22,.74],[.11,.94],[-.11,.94],[-.22,.74],[-.185,.29],[-.21,-.33],[-.23,-.76]],.052,.035);
const winterNames={
  mario:'Klebeband-Streifen',luigi:'Mondmarke',motte:'Knochenzeichen',knusper:'Kugelringe',
  pio:'Emailleflossen',dotty:'Schwimmring-Punkte',flitz:'Karottenspitzen',tilda:'Panzerschuppen',
  rost:'Waldblätter',bruno:'Honigwaben',pixel:'Tresor-Streifen'
};
const ring=new T.TorusGeometry(1,.17,6,16).rotateX(-Math.PI/2);
function winterMark(equipment,animal,x,z,r){
  const skin=coat(animal.cream,true),edge=coat(animal.accent,true),y=.132;
  switch(animal.id){
    case 'mario':case 'pixel':
      for(const side of [-1,1])piece(equipment,box(),skin,x+side*r*.35,y,z,.35*r,.012,.22).rotation.y=side*.19;
      break;
    case 'luigi':
      piece(equipment,sphere(),skin,x,y,z,r,.016,r);
      piece(equipment,sphere(),edge,x+r*.35,y+.012,z+r*.33,r*.75,.018,r*.79);
      break;
    case 'motte':
      piece(equipment,box(),skin,x,y,z,.088*r/.1,.012,.21);
      for(const a of [-1,1])for(const b of [-1,1])piece(equipment,sphere(),skin,x+a*r*.45,y,z+b*.087,r*.51,.012,.046);
      break;
    case 'knusper':
      piece(equipment,ring,skin,x,y,z,r,1,r);
      break;
    case 'pio':case 'rost':
      for(const side of [-1,1])piece(equipment,sphere(),skin,x+side*r*.42,y,z,r*.48,.019,.106).rotation.y=side*.39;
      break;
    case 'dotty':
      for(const end of [-1,1])piece(equipment,sphere(),skin,x+end*r*.33,y,z+end*.06,r*.53,.018,.041);
      break;
    case 'flitz':
      piece(equipment,cylinder(1,1,3),skin,x,y,z,r,.015,.096);
      piece(equipment,sphere(),coat(0x659553),x,y+.012,z+.083,r*.73,.018,.035);
      break;
    case 'tilda':case 'bruno':
      piece(equipment,cylinder(1,1,6),skin,x,y,z,r,.015,.105);
      piece(equipment,cylinder(1,1,6),edge,x,y+.012,z,r*.47,.012,.05);
      break;
  }
}
export function skier(scene,d,board){
  const root=new T.Group(),body=new T.Group(),equipment=new T.Group();scene.add(root);root.add(equipment,body);
  silhouette(root,0,.026,0,.65,.85);
  const animal=d.kit.animal,jacket=coat(animal.color,true),pants=coat(animal.pants),helmet=coat(animal.accent,true);
  const boot=coat(0x243945),lens=coat(0x244454,true),goggle=coat(0xefd8ba),fur=coat(animal.fur);
  const paws=coat(animal.cream),wax=coat(d.kit.helmet,true);
  if(board){
    piece(equipment,deck,helmet,0,.08,0);
    piece(equipment,box(),jacket,0,.099,.15,.25,.025,.85);
    for(const z of [-.74,.79]){
      piece(equipment,box(),wax,0,.104,z,.24,.013,.106).rotation.y=.22;
      winterMark(equipment,animal,0,z,.095);
    }
  }else for(const side of [-1,1]){
    piece(equipment,skis,helmet,side*.19,.067,0);
    piece(equipment,box(),jacket,side*.19,.089,.37,.122,.025,.52);
    piece(equipment,box(),wax,side*.19,.104,-.46,.092,.019,.19);
    winterMark(equipment,animal,side*.19,.64,.041);
  }
  // Helmeted human athlete: articulated limbs, boots and a fitted jacket.
  const dark=coat(0x172b3a),trim=coat(0xe4edf0),skin=coat(0xc89170),visor=coat(0x153b54,true);
  const limb=(parent,mat,a,b,r)=>{const v=new T.Vector3(...a),w=new T.Vector3(...b),dir=w.clone().sub(v);const m=piece(parent,cylinder(.88,1,16),mat,...v.clone().add(w).multiplyScalar(.5).toArray(),r,dir.length(),r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m;};
  piece(body,sphere(),pants,0,.91,-.06,.245,.19,.175);
  piece(body,sphere(),jacket,0,1.25,.04,.275,.365,.19).rotation.x=.20;
  piece(body,sphere(),dark,0,1.48,-.04,.24,.13,.19);
  piece(body,sphere(),helmet,0,1.71,.075,.197,.224,.205);
  piece(body,sphere(),skin,0,1.65,.20,.146,.13,.095);
  piece(body,sphere(),visor,0,1.72,.23,.184,.087,.092);
  piece(body,sphere(),coat(0x6cb9d3,true),-.045,1.746,.303,.105,.018,.012);
  piece(body,box(),dark,0,1.21,-.153,.29,.34,.075);
  piece(body,box(),trim,0,1.32,-.196,.22,.035,.012);
  piece(body,box(),dark,0,1.24,.226,.025,.39,.015);
  const arms=[];
  for(const sign of [-1,1]){
    const hip=[sign*.14,.91,-.06], knee=[sign*.20,.52,.13], ankle=[sign*.20,.22,-.03];
    limb(body,pants,hip,knee,.125);limb(body,pants,knee,ankle,.105);
    piece(body,sphere(),pants,...knee,.12,.13,.12);
    piece(body,box(),boot,sign*.20,.18,.035,.18,.22,.30);
    piece(body,box(),trim,sign*.20,.235,.12,.17,.035,.16);
    const arm=new T.Group();arm.position.set(sign*.25,1.39,.01);body.add(arm);arms.push(arm);
    const elbow=[sign*.20,-.23,.04],hand=[sign*.31,-.34,.22];
    limb(arm,jacket,[0,0,0],elbow,.092);limb(arm,jacket,elbow,hand,.078);
    piece(arm,sphere(),dark,...hand,.082,.09,.08);
    if(!board){limb(arm,coat(0x71899a,true),hand,[sign*.38,-1.18,-.04],.018);piece(arm,sphere(),dark,sign*.38,-1.13,-.04,.065,.022,.065);}
  }
  if(board){body.rotation.y=-Math.PI/2;}
  const shield=piece(root,new T.SphereGeometry(1.45,12,8),new T.MeshBasicMaterial({color:0x9fe5ff,wireframe:true,transparent:true,opacity:.32}),0,.99,0);
  shield.visible=false;
  let time=0;
  return {root,body,equipment,shield,animate(dt,{speed=0,lean=0,hit=0,air=0}={}){
    time+=dt;
    arms.forEach((arm,i)=>{arm.rotation.z=(i?1:-1)*(air>0?.30:.10)+lean*.20;arm.rotation.x=air>0?-.35:Math.sin(time*4+i*Math.PI)*.07;});

  }};
}
export const winterShowcase=board=>({setting:'animal',mount:(host,select,config)=>characterShowcase(host,select,config,(id,c)=>{
  const animal=animalById.get(id)||animals[0], kit=athletes[Number(c.kit)||0], isBoard=c.equipment?c.equipment==='board':board;
  return {key:id+':'+c.kit+':'+isBoard,title:animal.name,subtitle:'Athlet · '+(isBoard?'Snowboard':'Ski'),
    detail:winterNames[animal.id]+' auf '+(isBoard?'dem Board':'den Ski')+' mit passender Winterjacke und Gletscherbrille.',
    build:scene=>skier(scene,{kit:{...kit,animal}},isBoard)};
})});
function surface(route,weather,quality){
  const vertices=[], colors=[],cols=quality==='low'?18:36,rows=Math.ceil(route.length/4.2),start=-16,end=route.length+40;
  const sides=Array.from({length:cols+1},(_,x)=>(x-cols/2)*route.width*6/cols);
  function spot(distance,x){
    const side=sides[x],b=routePosition(route,distance,side);
    const off=Math.max(0,Math.abs(side)-route.width);b.y+=Math.sin(distance/27+side/11)*off*.09-off*.30;
    return b;
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const s=lerp(start,end,i/rows),t=lerp(start,end,(i+1)/rows),a=spot(s,j),b=spot(s,j+1),c=spot(t,j),d=spot(t,j+1);
    const color=new T.Color(Math.abs(sides[j])>route.width?0xa9d2e7:weather.flake>0.8?0xe0edf7:0xf2f9ff);
    color.multiplyScalar(.94+Math.cos(i*.58+j*.69)*.045+Math.sin(j*.37)*.035);
    for(const p of [a,b,c,c,b,d]){vertices.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
}
function arch(scene,pos,width,color,finish=false){
  for(const sign of [-1,1])piece(scene,box(),coat(color,true),pos.x+width*sign,pos.y+2.2,pos.z,.35,4.4,.48);
  piece(scene,box(),coat(color,true),pos.x,pos.y+4.4,pos.z,width*2+.6,.35,.59);
  if(finish)for(let i=0;i<16;i++)piece(scene,box(),glow(i%2?0x12304e:0xf9fcf7),pos.x+(i-7.5)*width/8,pos.y+4.4,pos.z-.305,width/8,.285,.025);
}
export function world(route,weather,board,quality){
  const scene=lighting(weather.sky,0x537fa0,weather.flake>0.8?255:420);
  // Mountains follow the altitude of the downhill course, within the fog range.
  const ridgeRandom=random(154);const mountains=[],caps=[];
  for(let d=-70;d<route.length+160;d+=45)for(const side of [-1,1]){
    const p=routePosition(route,d,side*(70+ridgeRandom()*75)),h=40+ridgeRandom()*80,w=32+ridgeRandom()*36;
    mountains.push([p.x,p.y+h*.10,p.z,w,h,w*.85,ridgeRandom()*6]);
    caps.push([p.x,p.y+h*.31,p.z,w*.56,h*.58,w*.48,mountains.at(-1)[6]]);
  }
  bulk(scene,new T.ConeGeometry(1,1,7),coat(0x728da4),mountains);bulk(scene,new T.ConeGeometry(1,1,7),coat(0xe9f6fc),caps);
  scene.add(surface(route,weather,quality));
  // Start markers rather than an overhead beam blocking the chase camera.
  for(const side of [-1,1]){const p=routePosition(route,1,side*route.width*.85);piece(scene,box(),coat(0x247f9e,true),p.x,p.y+1.6,p.z,.32,3.2,.32);}
  arch(scene,routePosition(route,route.length),route.width*.82,0xe26657,true);
  const pines=[],flags=[],mats=[],burst=[],metal=[],groom=[],fences=[];const rnd=random(42+route.length);
  for(let s=20;s<route.length+15;s+=quality==='low'?19:12)for(const side of [-1,1]){
    const range=route.width+3.1+rnd()*10.5,position=routePosition(route,s,side*range);
    position.y-=Math.max(0,range-route.width)*.30;
    pines.push({...position,size:2.4+rnd()*3.8,kind:rnd()>.94?'hut':'pine',rotation:rnd()*6.28});
  }
  for(let s=5;s<route.length;s+=5){const p=routePosition(route,s);for(const side of [-1,1]){const q=routePosition(route,s,side*(route.width+.45));fences.push([q.x,q.y+.62,q.z,.085,1.25,.085,0]);if(quality!=='low')for(let k=1;k<=5;k++){const a=routePosition(route,s,side*k*route.width/6);groom.push([a.x,a.y+.025,a.z,.027,.02,3.8,Math.atan2(p.tx,1)]);}}}
  bulk(scene,box(),coat(0xa6c8d8),groom);bulk(scene,cylinder(),coat(0xe56b45,true),fences);
  for(const {s,side,radius} of route.obstacles)pines.push({...routePosition(route,s,side),size:radius*1.35,kind:'rock',rotation:s});
  scenery(scene,pines,{snow:0xf4fbff,forest:0x315e5c,rock:0x597789,building:0x774941,roof:0x584550});
  for(const [idx,gate] of route.gates.entries())for(const sign of [-1,1]){
    const pos=routePosition(route,gate.s,gate.side+sign*gate.half), color=idx%2?0x2d83c7:0xe45050;
    flags.push([pos.x,pos.y+.93,pos.z,.065,1.90,.065,0,color]);
    mats.push([pos.x+sign*.285,pos.y+1.49,pos.z,.61,.61,.035,0,color]);
  }
  for(const park of route.parks){
    const a=routePosition(route,park.start,park.side), b=routePosition(route,park.end,park.side);
    if(park.kind==='kicker'){
      const p=routePosition(route,park.start,park.side);const shape=new T.BufferGeometry();
      shape.setAttribute('position',new T.Float32BufferAttribute([-3,0,-4,3,0,-4,-3,1,1,-3,1,1,3,0,-4,3,1,1,-3,1,1,3,1,1,3,0,1,-3,1,1,3,0,1,-3,0,1],3));
      shape.computeVertexNormals();piece(scene,shape,new T.MeshLambertMaterial({color:0xe7fbff,side:T.DoubleSide}),p.x,p.y-.10,p.z);
      burst.push([p.x,p.y+.97,p.z+1,6,.092,.23,0,0x67bccb]);
    }else if(park.kind==='rail'){
      const middle=new T.Vector3((a.x+b.x)/2,(a.y+b.y)/2+.53,(a.z+b.z)/2);
      const bar=piece(scene,box(),coat(0xeab356,true),middle.x,middle.y,middle.z,.19,.16,Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z));
      bar.lookAt(b.x,b.y+.53,b.z);
      for(let s=park.start;s<=park.end;s+=5){const p=routePosition(route,s,park.side);metal.push([p.x,p.y+.26,p.z,.12,.55,.13]);}
    }else{
      for(let s=park.start;s<park.end;s+=4)for(const side of [-1,1]){const p=routePosition(route,s,side*route.width*.86);burst.push([p.x,p.y+.095,p.z,.24,.055,3.8,0,0x9567b8]);}
    }
  }
  bulk(scene,cylinder(),coat(0xffffff),flags);bulk(scene,box(),coat(0xffffff),mats);bulk(scene,box(),glow(0xffffff),burst);bulk(scene,box(),coat(0x788f98,true),metal);
  // Towers, cable and chairs keep the lift visible above the racing line.
  const lift=[], liftChairs=[];
  const endpoint=route.length*.84;
  for(let s=route.length*.08;s<endpoint;s+=67){const p=routePosition(route,s,-route.width-8);lift.push([p.x,p.y+5,p.z,.36,9.5,.4]);}
  const cable=new T.CatmullRomCurve3(Array.from({length:7},(_,i)=>{const p=routePosition(route,route.length*(.08+i*.128),-route.width-8);return new T.Vector3(p.x,p.y+9.7,p.z);}));
  piece(scene,new T.TubeGeometry(cable,60,.045,4,false),coat(0x476170),0,0,0);
  for(let i=0;i<8;i++){const p=cable.getPointAt(i/8);liftChairs.push([p.x,p.y-.53,p.z,.046,1,.047],[p.x,p.y-1.11,p.z,1.02,.16,.41]);}
  bulk(scene,box(),coat(0x4d7182,true),lift);bulk(scene,box(),coat(0xb6744c,true),liftChairs);
  let flakes;
  if(weather.flake){
    const points=Array.from({length:quality==='low'?145:450},()=>[rnd()*90-45,rnd()*36,rnd()*115-55]).flat();
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    flakes=new T.Points(g,new T.PointsMaterial({color:0xf5fbff,size:.23,transparent:true,opacity:.61,depthWrite:false}));scene.add(flakes);
  }
  return {scene,flakes};
}
export function winterGame(board,{config,field,input,audio,comment,end,heading,prompt,interrupted}){
  const mixed=config.mixed==='1';
  const cup=!board&&config.discipline==='cup', players=+config.players, attempts=cup?3:1;
  const competitive=mixed|| (board?config.discipline==='cross':config.mode==='duel'||cup);
  const total=competitive?Math.max(players,board?6:5):players, scores=Array(total).fill(0);
  const chaos=config.chaos==='1',league=chaos?'.chaos':'';
  const playerOf=rider=>rider?.human?rider.i:null;
  let race=0,route,weather,stage,riders,plots,cameras,tiles,t,refresh,done,buzzer,snow,particles,effects,power,art,placings;
  const name=mixed?'Ski vs. Snowboard':board?'My-Snowboard':'My-Ski';
  function boot(){
    art?.dispose();stage?.dispose();field.replaceChildren();
    const discipline=cup?skiModes[race][0]:config.discipline;
    route=winterRoute(pistes[cup?race:+config.piste],discipline,board);weather=conditions[+config.weather];
    if(mixed){route.gates=[];route.discipline='downhill';}
    const scenery=world(route,weather,board,config.quality);snow=scenery.flakes;
    stage=canvasStage(field,scenery.scene,config.quality,interrupted);particles=spray(scenery.scene,config.quality,0xe3f6ff,47+race);effects=0;
    riders=raceCast(config.animal,total).map((animal,i)=>{
      const kit=athletes[(+config.kit+i)%athletes.length];
      return riderAt(i,{...kit,name:animal.name,animal},i<players,mixed?(i===0?config.equipment==='board':i%2===0?config.equipment==='board':config.equipment!=='board'):board);
    });
    power=raceItems({style:'winter',length:route.length,width:route.width,distance:d=>d.s,lane:d=>d.side,
      enabled:chaos,chaos,seed:Math.floor(Math.random()*2**31),onEvent:raceEvents(audio,comment,playerOf)});
    art=chaos?itemGraphics(scenery.scene,power,(distance,side)=>routePosition(route,distance,side),'winter'):null;
    placings=racePlaces(comment,playerOf,d=>d.finish);
    plots=riders.map(d=>skier(scenery.scene,d,d.board));tiles=hud(field,players);cameras=tiles.map(()=>perspective(65));
    for(let i=0;i<players;i++)input.buttons(tiles[i].element,i,[[['links','Links','◀'],['rechts','Rechts','▶'],['bremse','Bremsen','Bremse']],[
      ...((board||mixed)?[['extra','Schnelle Drehung','↻'],['aktion','Grab oder Rail','Grab']]:[]),['sprung','Springen','Sprung'],...(chaos?[['item','Item nach vorn','◆↑'],['zurueck','Item nach hinten','◆↓']]:[]),['gas','Tempo','Tempo']]]);
    t=-3.05;refresh=0;done=false;buzzer=false;
    const mode=mixed?'Ski gegen Snowboard · freie Abfahrt':(board?boardModes:skiModes).find(d=>d[0]===discipline)[1];
    heading(`${name} · ${route.name}${cup?` · ${race+1}/3`:''}`);
    prompt(`${mode} · ${weather.name}${chaos?' · Arcade-Chaos':''}`);
  }
  const rank=(a,b)=>route.discipline==='park'||route.discipline==='free'?b.score-a.score||(a.finish||Infinity)-(b.finish||Infinity):
    (a.finish?a.finish+a.penalty:Infinity)-(b.finish?b.finish+b.penalty:Infinity)||b.s-a.s;
  function result(){
    done=true;const list=[...riders].sort(rank), key=name+'.'+route.name+'.'+route.discipline+'.'+weather.name+league;
    list.forEach((d,i)=>{if(d.finish){scores[d.i]+=[12,9,7,5,3,1][i]||0;if(d.human)record(key,board&&['park','free'].includes(route.discipline)?d.score:d.finish+d.penalty,board&&['park','free'].includes(route.discipline));}});
    const label=d=>d.human?`Person ${d.i+1} · ${d.kit.name}${mixed?(d.board?' · Board':' · Ski'):''}`:d.kit.name+(mixed?(d.board?' · Board':' · Ski'):'')+' (Computer)';
    const next=race+1<attempts?()=>{race++;boot();}:undefined;
    const rows=cup&&!next?list.sort((a,b)=>scores[b.i]-scores[a.i]).map((d,i)=>`${['Gold · ','Silber · ','Bronze · '][i]||''}${label(d)} · ${scores[d.i]} Punkte`):
      list.map(d=>`${label(d)} · ${board&&['park','free'].includes(route.discipline)?d.score+' Punkte':d.finish?timeText(d.finish+d.penalty)+(d.penalty?` inkl. ${d.penalty} s Strafzeit`:''):'Noch auf der Piste'}`);
    config.onStageResult?.(riders.slice(0,players).map(d=>(d.finish||t+30)+d.penalty));
    end(cup&&!next?'Alpenpokal entschieden':board&&route.discipline==='park'?'Freestyle-Wertung':'Im Ziel',rows,{label:next?'Zwischenwertung':'Ergebnis',next,button:'Nächste Disziplin',won:list[0].human,player:list[0].human?list[0].i:0,outcome:next||total===1?'finish':undefined});
  }
  const update=fixed(dt=>{
    if(done)return;t+=dt;if(t<0)return;
    if(!buzzer){buzzer=true;audio.fx('start');comment.react('start');}
    for(const d of riders){if(d.finish)continue;
      const controls=d.human?input.values(d.i):riderAI(d,route,+config.level,t,power.boxLane(d));
      if(d.human&&config.assist!=='0'&&Math.abs(controls.steer)<.08)controls.steer=Math.max(-.35,Math.min(.35,-d.side*.028-d.lateral*.06));
      if(chaos){
        if(d.human){
          const forward=Boolean(controls.item),back=Boolean(controls.backItem);
          if(back&&!d.backHeld)power.use(d,-1,riders);else if(forward&&!d.itemHeld)power.use(d,1,riders);
          d.itemHeld=forward;d.backHeld=back;
        }else power.aiUse(d,riders,Math.abs(d.carve)*.026,+config.level);
      }
      winterStep(d,controls,route,weather,dt,event=>{
        if(!d.human)return;
        if(event==='point'){
          audio.fx('point');
          if(t>(d.animalCue||0)){d.animalCue=t+18;audio.animal(d.kit.animal.id);comment.react('animalTrick',d.i,d.kit.animal);}
          else comment.react('trick',d.i);
        }
        if(event==='rail'){audio.fx('point');comment.react('rail',d.i);}
        if(event==='jump'){
          audio.fx('boost');
          if(!board&&t>(d.animalJump||0)){d.animalJump=t+20;comment.react('animalJump',d.i,d.kit.animal);}
          else comment.react('jump',d.i);
        }
        if(event==='gate'){
          if(d.gate%4===0&&t>(d.animalCue||0)){
            d.animalCue=t+18;audio.animal(d.kit.animal.id);comment.react('animalGate',d.i,d.kit.animal);
          }else comment.react('clean',d.i);
        }
        if(event==='miss'){audio.fx('hit');comment.react('miss',d.i);}
        if(event==='hit'||event==='badLanding'){audio.fx('hit');comment.react(board&&event==='hit'?'fall':'crash',d.i);}
      });
      if(d.s>=route.length){d.s=route.length;d.finish=t;d.speed=0;}
    }
    if(competitive)for(let i=0;i<riders.length;i++)for(let j=i+1;j<riders.length;j++){
      const a=riders[i],b=riders[j],side=a.side-b.side;
      if(a.finish||b.finish||Math.abs(a.s-b.s)>1.70||Math.abs(a.air-b.air)>.58||Math.abs(side)>.84)continue;
      const push=(.84-Math.abs(side))*dt*5*(side>=0?1:-1);
      a.side=Math.max(-route.width,Math.min(route.width,a.side+push));b.side=Math.max(-route.width,Math.min(route.width,b.side-push));
      if(!a.shield)a.speed*=1-dt*.24;if(!b.shield)b.speed*=1-dt*.24;
      const human=a.human?a:b.human?b:null;
      if(human&&Math.abs(a.speed-b.speed)>5&&t>(human.bumpAt||0)){
        human.bumpAt=t+2;audio.fx('hit');comment.react('clash',human.i);
      }
    }
    power.step(dt,riders);
    if(competitive)placings([...riders].sort(rank),t);
    const users=riders.slice(0,players),first=users.find(d=>d.finish);
    if(users.every(d=>d.finish)||first&&t>first.finish+28)result();
  });
  function frame(dt){
    update(dt);refresh+=dt;effects+=dt;
    for(const d of riders){
      const p=routePosition(route,d.s,d.side),m=plots[d.i];m.root.position.set(p.x,p.y+d.air+(d.grind>0?.48:0),p.z);
      const angle=Math.atan2(p.tx-.17*d.lateral,1);const boardYaw=angle+d.carve*.35+d.spin*Math.PI/180;m.body.rotation.y=d.board?boardYaw-Math.PI/2:angle;
      m.equipment.rotation.y=d.board?boardYaw:angle;m.body.rotation.z=d.carve*.27;
      m.shield.visible=Boolean(d.shield);m.equipment.rotation.z=d.carve*.23;m.body.rotation.x=d.stun>0||d.hit>0?.31:d.air>0?-.16:.18;
      m.animate(dt,{speed:d.speed,lean:d.carve,hit:d.stun||d.hit,air:d.air});
      if(effects>.046&&d.speed>9&&d.air<.2)particles.emit(p.x-p.tx*.9,p.y+.14,p.z-.73,p.tx,1,2,d.grind?0xf6c48b:0xffffff);
      if(d.human){const camera=cameras[d.i],portrait=tiles[d.i].element.clientWidth<tiles[d.i].element.clientHeight;
        camera.fov+=( (portrait?68:59)+d.speed*.14-camera.fov)*Math.min(1,dt*4);camera.updateProjectionMatrix();
        follow(camera,p.x,p.y+d.air*.35,p.z,p.tx,1,dt,{height:portrait?4.1:3.4,distance:portrait?6.8:7.7,look:8,slope:-route.gain});}
    }
    if(snow){const p=routePosition(route,riders[0].s);snow.position.set(p.x+Math.sin(t*.38)*7,p.y-4-(Math.max(0,t)*2.6)%13,p.z+27);}
    if(refresh>.09){
      refresh=0;for(let i=0;i<players;i++){
        const d=riders[i],cupKey=name+'.'+route.name+'.'+route.discipline+'.'+weather.name+league;
        const item=itemName(d.item);
        tiles[i].show([`${Math.round(d.speed*3.6)} km/h${item?' · '+item:''}`,mixed?`${d.board?'Board':'Ski'} · ${[...riders].sort(rank).indexOf(d)+1}. Platz`:board?(competitive?`${[...riders].sort(rank).indexOf(d)+1}. Platz · ${d.score} P`:`${d.score} P · ${d.lastTrick||'keine Kombo'}`):
          `Tor ${Math.min(d.gate+1,route.gates.length)}/${route.gates.length}${!d.finish&&route.gates[d.gate]?Math.abs(route.gates[d.gate].side-d.side)<1?' ↑':route.gates[d.gate].side>d.side?' →':' ←':''} · +${d.penalty} s`,`${timeText(Math.max(0,t))}${saved(cupKey,null)!=null?' · PB':''}`],
        t<0?String(Math.ceil(-t)):t<.55?'Los!':d.finish?'Im Ziel':'');
      }
      audio.speed(riders[0].speed*.006);
    }
    if(effects>.046)effects=0;particles.step(dt);art?.draw(Math.max(0,t));stage.draw(cameras,dt);
  }
  boot();return {frame,dispose(){art?.dispose();stage.dispose();},pause(value){if(value)tiles.forEach(tile=>tile.show(['Pause'],'Pause'));}};
}
