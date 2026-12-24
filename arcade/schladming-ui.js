import {clamp,dist,geo,grades,liftTypes,mountains} from './schladming-data.js';
import {timeText} from './core.js';
import {miniMap} from './schladming-minimap.js';

const el=(tag,css,text)=>{
  const element=document.createElement(tag);element.className=css||'';
  if(text)element.textContent=text;
  return element;
};
const button=(text,action,css='')=>{
  const b=el('button',css,text);b.type='button';b.onclick=action;return b;
};
const markerColors={hut:'#f9c48a',lift:'#a9eaff',peak:'#f3eefc',town:'#e9f2f7'};
export const attribution=(compact=false)=>{
  const footer=el('p','resort-attribution',compact?'':'Spieldaten ');
  const source=new URL('../assets/schladming/quellen.html',import.meta.url).href;
  const links=compact?[
    ['© OpenStreetMap-Mitwirkende','https://www.openstreetmap.org/copyright'],['Copernicus DEM · Daten',source]
  ]:[
    ['© OpenStreetMap-Mitwirkende','https://www.openstreetmap.org/copyright'],
    ['ODbL','https://opendatacommons.org/licenses/odbl/1-0/'],['Copernicus DEM & Datenhinweise',source]
  ];
  for(const [label,href] of links){
    const link=el('a','',label);link.href=href;link.target='_blank';link.rel='noopener noreferrer';
    if(footer.childElementCount)footer.append(document.createTextNode(' · '));
    footer.append(link);
  }
  return footer;
};

function trailMap(parent,atlas,{teleport,waypoint,closed}){
  const dialog=el('dialog','resort-map-dialog');dialog.setAttribute('aria-label','Interaktiver Pistenplan');
  const top=el('header','resort-map-header');
  top.append(el('div','',null),button('Schließen',()=>dialog.close()));
  top.firstChild.append(el('p','category','4-Berge-Skischaukel'),el('h2','','Pistenplan'));
  const wrap=el('div','resort-map-body');
  const sheet=el('div','resort-map-sheet');
  const canvas=el('canvas','resort-map-canvas');
  canvas.setAttribute('aria-label','Pistenplan mit aktueller Position und Liftstationen');canvas.tabIndex=0;
  const zoom=el('div','resort-map-zoom'), info=el('div','resort-map-info');
  sheet.append(canvas,zoom);wrap.append(sheet,info);
  const legend=el('div','resort-map-legend');
  for(const [label,color] of [['Blaue Piste',grades.easy.color],['Rote Piste',grades.intermediate.color],['Schwarze Piste',grades.advanced.color],['Lift','#e3edf6'],['Hütte',markerColors.hut]]){
    const entry=el('span','',label);entry.style.setProperty('--swatch',color);legend.append(entry);
  }
  dialog.append(top,wrap,legend,attribution());parent.append(dialog);

  const ctx=canvas.getContext('2d'), background=document.createElement('canvas'),paint=background.getContext('2d');
  const snapshot=document.createElement('canvas'),terrain=snapshot.getContext('2d');
  snapshot.width=272;snapshot.height=160;
  const bounds=[-8190,-10450,9230,4480], width=bounds[2]-bounds[0],height=bounds[3]-bounds[1];
  const colors=terrain.createImageData(snapshot.width,snapshot.height);
  for(let y=0;y<snapshot.height;y++)for(let x=0;x<snapshot.width;x++){
    const u=bounds[0]+width*x/snapshot.width,v=bounds[1]+height*y/snapshot.height,h=atlas.height(u,v);
    const shadow=clamp((atlas.height(u+80,v+70)-atlas.height(u-80,v-70))*.38,-40,42);
    const altitude=clamp((h-770)/26,0,62);
    const band=(Math.floor(h/200)%2)*2, i=(y*snapshot.width+x)*4;
    colors.data.set([25+altitude+shadow+band,50+altitude+shadow,66+altitude+shadow,255],i);
  }
  terrain.putImageData(colors,0,0);
  let state=null,selected=null, scale=1,shiftX=0,shiftY=0,view=null,dirty=true,drag=null;
  const [dachsteinX,dachsteinZ]=geo(47.47519,13.60567);
  const locations=[
    ...atlas.stations.map(s=>({...s,kind:'lift'})),
    ...atlas.features.filter(f=>f.kind==='town'||f.kind==='hut'&&atlas.height(f.x,f.z)>1020),
    {kind:'peak',name:'Hoher Dachstein',x:dachsteinX,z:dachsteinZ}
  ];
  const destinations=[
    ['Skiberge',mountains],
    ['Hütten',locations.filter(p=>p.kind==='hut')],
    ['Liftstationen',locations.filter(p=>p.lift)]
  ];
  function interpolate(x,z){
    return [(x-bounds[0])*view.factor+view.x,(z-bounds[1])*view.factor+view.y];
  }
  function paths(context,points){
    points.forEach(([x,z],i)=>{
      const [a,b]=interpolate(x,z);
      if(i)context.lineTo(a,b);else context.moveTo(a,b);
    });
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||!state)return;
    const dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=background.width=Math.round(w*dpr);canvas.height=background.height=Math.round(h*dpr);
      dirty=true;
    }
    const factor=Math.min(w/width,h/height)*scale;
    view={factor,x:(w-width*factor)/2+shiftX,y:(h-height*factor)/2+shiftY};
    if(dirty){
      paint.setTransform(dpr,0,0,dpr,0,0);paint.fillStyle='#122a37';paint.fillRect(0,0,w,h);
      paint.drawImage(snapshot,view.x,view.y,width*factor,height*factor);
      paint.lineCap='round';paint.lineJoin='round';
      for(const river of atlas.water){
        paint.strokeStyle='#65a0bf';paint.lineWidth=1.6;paint.beginPath();paths(paint,river);paint.stroke();
      }
      for(const piste of atlas.pistes){
        paint.strokeStyle=(grades[piste.grade]||grades.unknown).color;paint.lineWidth=scale>2?1.7:1.04;
        paint.beginPath();paths(paint,piste.points);paint.stroke();
      }
      for(const lift of atlas.lifts){
        paint.strokeStyle='#d5eff6d3';paint.lineWidth=1;paint.setLineDash([3,3]);
        paint.beginPath();paths(paint,lift.path.points);paint.stroke();paint.setLineDash([]);
      }
      if(state.course){
        paint.strokeStyle='#ffe199';paint.lineWidth=2.5;
        paint.beginPath();paths(paint,state.course.points);paint.stroke();
      }
      for(const p of locations){
        if(p.kind==='hut'&&scale<1.6&&p.name!=='Hochalm')continue;
        const [x,z]=interpolate(p.x,p.z);
        paint.fillStyle=markerColors[p.kind];paint.beginPath();paint.arc(x,z,p.kind==='town'?2.8:1.75,0,Math.PI*2);paint.fill();
        if(p.kind==='town'||p.kind==='peak'||p.name==='Hochalm'||(scale>2.35&&p.kind==='hut')){
          paint.font='700 10px system-ui';paint.strokeStyle='#0c2434';paint.lineWidth=3.3;
          paint.strokeText(p.name,x+5,z+3);paint.fillText(p.name,x+5,z+3);
        }
      }
      for(const mountain of mountains){
        const [x,z]=interpolate(mountain.x,mountain.z);
        paint.font='800 11px system-ui';paint.fillStyle='#eff6fa';paint.strokeStyle='#09222f';paint.lineWidth=4;
        paint.strokeText(mountain.name,x+3,z);paint.fillText(mountain.name,x+3,z);
      }
      dirty=false;
    }
    ctx.resetTransform();ctx.drawImage(background,0,0);ctx.setTransform(dpr,0,0,dpr,0,0);
    if(selected){
      const [x,z]=interpolate(selected.x,selected.z);
      ctx.strokeStyle='#f9c17b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,z,7,0,Math.PI*2);ctx.stroke();
    }
    const [x,z]=interpolate(state.rider.x,state.rider.z);
    ctx.save();ctx.translate(x,z);ctx.rotate(-state.rider.yaw);
    ctx.fillStyle='#fff0a7';ctx.strokeStyle='#162e3e';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,10);ctx.lineTo(-5,-6);ctx.lineTo(0,-3);ctx.lineTo(5,-6);ctx.closePath();
    ctx.fill();ctx.stroke();ctx.restore();
  }
  function details(){
    info.replaceChildren();
    if(!state.course){
      const label=el('label','setting','Ziel wählen'),choose=el('select','resort-target-select');
      choose.setAttribute('aria-label','Ziel wählen');
      const initial=el('option','','Hütte, Lift oder Berg');initial.value='';choose.append(initial);
      for(const [group,points] of destinations){
        const options=el('optgroup');options.label=group;
        for(const point of [...points].sort((a,b)=>a.name.localeCompare(b.name))){
          const option=el('option','',point.name);option.value=point.id;options.append(option);
        }
        choose.append(options);
      }
      choose.value=selected?.id||'';
      choose.onchange=()=>{
        selected=destinations.flatMap(([,points])=>points).find(p=>p.id===choose.value)||null;
        if(selected){
          shiftX=(bounds[0]+width/2-selected.x)*view.factor;
          shiftY=(bounds[1]+height/2-selected.z)*view.factor;
          dirty=true;
        }
        details();draw();
      };
      label.append(choose);info.append(label);
    }
    if(!selected){
      info.append(el('h3','','Dein Standort'),el('p','','Wähle eine Piste, eine Hütte oder eine Station auf dem Plan.'));
      if(state.travel&&state.discovered.size){
        const label=el('label','setting','Entdeckte Stationen'),choose=el('select','');
        choose.append(el('option','','Station wählen'));
        for(const station of locations.filter(s=>s.lift&&state.discovered.has(s.id)).sort((a,b)=>a.name.localeCompare(b.name))){
          const option=el('option','',station.name);option.value=station.id;choose.append(option);
        }
        choose.onchange=()=>{
          selected=locations.find(s=>s.id===choose.value)||null;
          if(selected){
            const factor=view.factor;
            shiftX=(bounds[0]+width/2-selected.x)*factor;
            shiftY=(bounds[1]+height/2-selected.z)*factor;dirty=true;
          }
          details();draw();
        };
        label.append(choose);info.append(label);
      }
      return;
    }
    const detail=selected.lift?liftTypes[selected.lift.type]:selected.piste?
      (grades[selected.piste.grade]||grades.unknown).name:selected.kind==='hut'?'Skihütte':'';
    info.append(el('h3','',selected.name),el('p','',(detail?detail+' · ':'')+Math.round(atlas.height(selected.x,selected.z))+' m'));
    if(!state.course)info.append(button('Als Wegpunkt markieren',()=>{waypoint(selected);dialog.close();}));
    if(selected.lift&&state.discovered.has(selected.id)&&state.travel){
      info.append(button('Hierher reisen',()=>{teleport(selected);dialog.close();},'primary'));
    }else if(selected.lift&&state.travel)info.append(el('p','','Für die Schnellreise zuerst vor Ort entdecken.'));
  }
  function recenter(zoomIn=true){
    if(zoomIn)scale=2.65;
    const w=canvas.clientWidth,h=canvas.clientHeight, factor=Math.min(w/width,h/height)*scale;
    shiftX=(bounds[0]+width/2-state.rider.x)*factor;
    shiftY=(bounds[1]+height/2-state.rider.z)*factor;dirty=true;draw();
  }
  function zoomBy(factor){
    scale=clamp(scale*factor,1,7.5);dirty=true;draw();
  }
  zoom.append(button('−',()=>zoomBy(.76)),button('+',()=>zoomBy(1.34)),button('Ich',()=>recenter()),
    button('Gesamt',()=>{scale=1;shiftX=shiftY=0;dirty=true;draw();}));
  canvas.addEventListener('pointerdown',e=>{
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};if(e.isTrusted)canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    shiftX+=dx;shiftY+=dy;drag.moved||=Math.abs(dx)+Math.abs(dy)>2;
    drag.x=e.clientX;drag.y=e.clientY;dirty=true;draw();
  });
  canvas.addEventListener('pointerup',e=>{
    const moved=drag?.moved;drag=null;
    if(moved||!view)return;
    const rect=canvas.getBoundingClientRect();
    const x=(e.clientX-rect.x-view.x)/view.factor+bounds[0],z=(e.clientY-rect.y-view.y)/view.factor+bounds[1];
    let best=null, nearest=18/view.factor;
    for(const p of [...locations,...mountains]){
      const d=dist(x,z,p.x,p.z);
      if(d<nearest&&(p.kind!=='hut'||scale>=1.6||p.name==='Hochalm')){nearest=d;best=p;}
    }
    if(!best){
      const p=atlas.nearPiste(x,z);
      if(p&&p.distance<Math.max(33,18/view.factor)){
        best={x,z,piste:p.piste,name:[p.piste.ref,p.piste.name].filter(Boolean).join(' · ')||'Pistenabschnitt'};
      }
    }
    selected=best;details();draw();
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(e.deltaY<0?1.13:.89);},{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(e.key==='+'||e.key==='-'||e.key==='Home'||e.key.startsWith('Arrow')){
      e.preventDefault();e.stopPropagation();
      if(e.key==='Home'){recenter();return;}
      if(e.key==='+'||e.key==='-'){zoomBy(e.key==='+'?1.24:.8);return;}
      shiftX+=e.key==='ArrowLeft'?28:e.key==='ArrowRight'?-28:0;
      shiftY+=e.key==='ArrowUp'?28:e.key==='ArrowDown'?-28:0;
      dirty=true;draw();
    }
  });
  dialog.addEventListener('close',closed);
  const resize=new ResizeObserver(()=>{if(dialog.open)draw();});resize.observe(canvas);
  return {open(stateNow){
    state=stateNow;selected=state.waypoint||null;dirty=true;dialog.showModal();details();draw();
  },get visible(){return dialog.open;},dispose(){resize.disconnect();dialog.close();dialog.remove();}};
}

export function resortHUD(field,atlas,{input,openMap,interact,weather,travel,selectWaypoint,closeMap,initialDay,initialWeather}){
  const overlay=el('div','resort-overlay'),tile=el('div','resort-tile');
  const metrics=el('header','resort-metrics');
  const pace=el('div','resort-pace'),speed=el('strong','','0'),unit=el('span','','km/h');
  pace.append(speed,unit);
  const position=el('div','resort-position');
  const place=el('strong','','Reiteralm'), altitude=el('span','','');
  position.append(place,altitude);
  const trail=el('div','resort-trail'),grade=el('span','resort-grade'),trailName=el('strong','','');
  trail.append(grade,trailName);
  const clock=el('strong','resort-clock');
  metrics.append(pace,position,trail,clock);
  const topButtons=el('div','resort-quick');
  const mini=miniMap(atlas,openMap);
  const settings=el('details','resort-settings');
  settings.append(el('summary','','Wetter & Licht'));
  const selectors=el('div','');
  for(const [label,choices,initial,apply] of [
    ['Tageszeit',[['morning','Morgen'],['noon','Mittag'],['dusk','Abend']],initialDay,value=>weather(value,null)],
    ['Wetter',[['sun','Sonne'],['snow','Schneefall'],['ice','Hartschnee']],initialWeather,value=>weather(null,value)]
  ]){
    const option=el('label','setting',label), select=el('select','');
    select.setAttribute('aria-label',label);
    for(const [key,name] of choices){const value=el('option','',name);value.value=key;select.append(value);}
    select.value=initial;
    select.onchange=()=>apply(select.value);
    option.append(select);selectors.append(option);
  }
  settings.append(selectors);
  if(weather)topButtons.append(settings);
  topButtons.append(button('Pistenplan',openMap,'resort-map-button'));
  const action=button('Einsteigen',interact,'resort-interact');action.hidden=true;
  const transfers=el('details','resort-transfers');
  const transferList=el('div','');
  transfers.append(el('summary','','Weitere Lifte'),transferList);transfers.hidden=true;
  let lastTransfers='';
  const announcement=el('div','resort-announce'),subtitle=el('p','resort-subtitle');
  const cancel=button('Navigation beenden',()=>selectWaypoint(null),'resort-cancel');
  cancel.hidden=true;
  const progress=el('progress','resort-progress');progress.max=100;progress.setAttribute('aria-label','Streckenfortschritt');progress.hidden=true;
  const panel=el('div','resort-rest');panel.hidden=true;panel.setAttribute('role','status');
  const foot=el('div','resort-bottom');foot.append(attribution(true));
  tile.append(metrics,topButtons,mini.button,progress,announcement,subtitle,cancel,action,transfers,panel,foot);overlay.append(tile);field.append(overlay);
  input.buttons(tile,0,[
    [['links','Links','◀'],['rechts','Rechts','▶']],
    [['bremse','Bremsen','Bremse'],['sprung','Springen','Sprung'],['gas','Anschieben oder Hocke','Tempo']]
  ]);
  const map=trailMap(field,atlas,{teleport:travel,waypoint:selectWaypoint,closed:closeMap});
  return {map,action,panel,show(v){
    mini.show(v.rider,v.course,v.target);
    cancel.hidden=!v.navigation;
    speed.textContent=Math.round(v.speed*3.6);
    place.textContent=v.position;altitude.textContent=Math.round(v.altitude)+' m';
    trail.hidden=!v.trail;
    if(v.trail){
      const g=grades[v.trail.grade]||grades.unknown;
      grade.textContent=v.trail.ref||g.name;
      grade.title=g.name;grade.style.background=g.color;
      trailName.textContent=v.trail.name||g.name;
    }
    clock.textContent=v.time===null?'':timeText(v.time)+(v.rank?' · '+v.rank+'.':'');
    clock.hidden=v.time===null;
    progress.hidden=v.progress===null;
    if(v.progress!==null)progress.value=v.progress;
    announcement.textContent=v.announcement||'';
    subtitle.textContent=v.subtitle||'';
    action.hidden=!v.action;action.textContent=v.action||'';
    const options=v.transfers.map(p=>p.id).join(',');
    if(options!==lastTransfers){
      lastTransfers=options;
      transferList.replaceChildren(...v.transfers.map(station=>button(station.name,()=>{
        transfers.open=false;interact(station);
      })));
    }
    transfers.hidden=v.transfers.length===0;
    if(transfers.hidden)transfers.open=false;
  },rest(name,finish){
    panel.hidden=!name;panel.replaceChildren();
    if(name)panel.append(el('h2','',name),el('p','','Du hast angehalten. Deine Abfahrt geht weiter, sobald du bereit bist.'),button('Weiterfahren',finish,'primary'));
  },dispose(){map.dispose();overlay.remove();}};
}
