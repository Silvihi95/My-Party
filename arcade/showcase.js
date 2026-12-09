import {T,cylinder,coat,glow,piece,lighting,canvasStage} from './world.js';

const make=(tag,cls,text='')=>{
  const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;
};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

export function characterShowcase(host,select,settings,asset){
  host.classList.add('character-showcase');
  const panel=make('div','showcase-panel'),stageBox=make('div','showcase-stage'),copy=make('div','showcase-copy');
  const title=make('h2','showcase-name'),species=make('p','showcase-species'),detail=make('p','showcase-detail');
  const stats=make('dl','showcase-stats'),nav=make('div','showcase-nav');
  const previous=make('button','showcase-arrow','‹'),next=make('button','showcase-arrow','›');
  previous.type=next.type='button';
  previous.setAttribute('aria-label','Vorherige Figur');next.setAttribute('aria-label','Nächste Figur');
  const status=make('span','showcase-position');
  status.setAttribute('aria-live','polite');
  const rotate=make('button','showcase-turn','Drehen');rotate.type='button';rotate.setAttribute('aria-label','3D-Modell drehen');
  const measures=['Antritt','Tempo','Lenkung','Halt'];
  const bars=measures.map(label=>{
    const term=make('dt','',label),cell=make('dd',''),meter=document.createElement('meter');
    meter.min=0;meter.max=100;meter.setAttribute('aria-label',label);
    cell.append(meter);stats.append(term,cell);return meter;
  });
  const control=make('div','showcase-controls');control.append(rotate);
  nav.append(previous,status,next);
  copy.append(species,title,detail,stats,nav);panel.append(stageBox,control,copy);host.replaceChildren(panel);

  let scene,stage,preview,frame=0,last=0,turn=.35,elevation=.20,drag=null,active=false,current;
  const camera=new T.PerspectiveCamera(36,1,.1,65);
  const position=(direction)=>{
    select.selectedIndex=(select.selectedIndex+direction+select.options.length)%select.options.length;
    select.dispatchEvent(new Event('change',{bubbles:true}));
  };
  previous.onclick=()=>position(-1);next.onclick=()=>position(1);
  rotate.onclick=()=>{turn+=Math.PI/4;preview?.root.rotation.set(0,turn,0);draw(0);};
  function begin(event){
    drag={x:event.clientX,y:event.clientY};
    if(event.isTrusted)stageBox.setPointerCapture(event.pointerId);
  }
  function move(event){
    if(!drag)return;
    turn+=(event.clientX-drag.x)*.011;
    elevation=Math.max(-.05,Math.min(.48,elevation+(event.clientY-drag.y)*.0023));
    drag={x:event.clientX,y:event.clientY};
    draw(0);
  }
  stageBox.addEventListener('pointerdown',begin);
  stageBox.addEventListener('pointermove',move);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stageBox.addEventListener(name,()=>{drag=null;});
  function destroyPreview(){
    if(!preview)return;
    preview.root.traverse(object=>{if(object.isMesh)object.geometry.dispose();});
    preview.root.removeFromParent();preview=null;
  }
  function draw(dt){
    if(!stage||!preview)return;
    if(!reduced()&&!drag)turn+=dt*.25;
    preview.root.rotation.y=turn;
    preview.animate?.(reduced()?0:dt,{speed:.29,lean:Math.sin(turn)*.12});
    camera.position.set(3.21,2.52+elevation*2.9,5.08);
    camera.lookAt(0,1.14,0);
    stage.draw([camera],0);
  }
  function tick(stamp){
    if(!active)return;
    if(stamp-last>=31){draw(Math.min(.07,(stamp-last)/1000));last=stamp;}
    frame=requestAnimationFrame(tick);
  }
  function update(){
    const config=settings(),data=asset(select.value,config);
    if(!data)return;
    title.textContent=data.title;species.textContent=data.subtitle;detail.textContent=data.detail;
    status.textContent=`${select.selectedIndex+1} von ${select.options.length}`;
    stats.hidden=!data.stats;
    if(data.stats)bars.forEach((meter,i)=>{meter.value=data.stats[i];});
    if(!active||!stage||current===data.key)return;
    current=data.key;
    destroyPreview();
    preview=data.build(scene);
    draw(0);
  }
  const close=()=>{
    active=false;cancelAnimationFrame(frame);current=null;
    stage?.dispose();scene=null;stage=null;preview=null;drag=null;
  };
  return {update,close,open(){
    if(active)return;
    active=true;current=null;
    try{
      scene=lighting(0x263b45,0x405759,80);
      const key=new T.DirectionalLight(0xffe6c6,1.52);key.position.set(1.7,4.2,5.8);scene.add(key);
      const rim=new T.DirectionalLight(0x91cfe5,.87);rim.position.set(-5.3,1.4,2.1);scene.add(rim);
      piece(scene,cylinder(.92,1,44),coat(0x956854,true),0,-.22,0,2.72,.44,2.72);
      piece(scene,cylinder(1,1,46),coat(0xbca68c),0,-.027,0,2.46,.06,2.46);
      piece(scene,cylinder(1,1,40),glow(0xe8a95f),0,-.38,0,2.73,.027,2.73);
      stage=canvasStage(stageBox,scene,'high',close);
      stage.canvas.setAttribute('aria-label','Interaktive 3D-Vorschau');
      last=performance.now();frame=requestAnimationFrame(tick);
    }catch{stage=null;stageBox.textContent='3D-Vorschau auf diesem Gerät nicht verfügbar.';}
    update();
  }};
}
