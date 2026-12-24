import {hud,clamp} from './core.js';
import {athletes,pistes,routePosition} from './winter-physics.js';
import {runs} from './schladming-routes.js';
import {winterEditor} from './winter-editor.js';

const asset=name=>new URL('../assets/arcade/winter-'+name+'.jpg',import.meta.url).href;
const alpineAsset=name=>new URL('../assets/schladming/'+name+'.jpg',import.meta.url).href;
const peaks=[
  {id:'reiteralm',start:'hochalm',label:'Reiteralm',caption:'Hochalm · Silver Jet',art:'hochalm',run:'finale'},
  {id:'hochwurzen',start:'hochwurzen',label:'Hochwurzen',caption:'Hochwurzenhütte · Ostabfahrt',art:'hochwurzen',run:'golden'},
  {id:'planai',start:'planai',label:'Planai',caption:'WM-Strecken · Schladming',art:'planai',run:'planai'},
  {id:'kaibling',start:'kaibling',label:'Hauser Kaibling',caption:'Osthang · Prenner',art:'kaibling',run:'kaibling'}
];
const names={ski:'My-Ski',snowboard:'My-Snowboard',winterrace:'Ski vs. Snowboard'};
function node(tag,className,text){
  const element=document.createElement(tag);element.className=className;
  if(text)element.textContent=text;
  return element;
}

export function winterMenu(id,{art,menu,form,options,values}){
  document.body.classList.add('winter-event');
  menu.setAttribute('aria-label',names[id]+' · Rennmenü');
  const setup=menu.querySelector('.setup');
  const start=setup.querySelector('#start');
  const primary=node('div','winter-primary');
  const hint=node('p','winter-start-hint');
  primary.append(start,hint);
  form.after(primary);
  const chooser=node('div','winter-track-list');
  chooser.setAttribute('role','group');chooser.setAttribute('aria-label','Rennstrecke wählen');
  const feature=node('div','winter-cover-image');
  const photo=node('img','winter-cover-photo');
  photo.src=asset('alpine');photo.alt='';photo.decoding='async';photo.fetchPriority='high';
  const label=node('div','winter-cover-label');
  const track=node('strong','winter-cover-track');
  const meta=node('p','winter-cover-meta');
  const description=node('p','winter-cover-description');
  label.append(meta,track,description);feature.append(photo,label);
  const gallery=node('section','winter-gallery');
  const galleryTitle=node('h2','winter-section-title','Strecken');
  gallery.append(galleryTitle,chooser);
  art.replaceChildren(feature,gallery);
  const cards=pistes.map((p,i)=>{
    const button=node('button','winter-track-card');button.type='button';
    button.dataset.grade=p.grade;
    const image=node('img','winter-track-photo');
    image.src=asset(p.id);image.alt='';image.decoding='async';
    const copy=node('span','winter-track-copy');
    copy.append(node('strong','winter-track-name',p.name),node('span','winter-track-info',p.grade+' · '+p.length+' m'));
    button.append(image,copy);
    button.onclick=()=>{
      options.piste.select.value=String(i);
      options.piste.select.dispatchEvent(new Event('change',{bubbles:true}));
    };
    chooser.append(button);return button;
  });
  const peakChooser=node('div','winter-track-list resort-peaks');
  peakChooser.setAttribute('role','group');peakChooser.setAttribute('aria-label','Skiberg wählen');
  gallery.append(peakChooser);
  const worldEnabled=Boolean(options.experience);
  const peakCards=worldEnabled?peaks.map(peak=>{
    const b=node('button','winter-track-card');b.type='button';
    const img=node('img','winter-track-photo');img.src=alpineAsset(peak.art);img.alt='';img.decoding='async';
    const copy=node('span','winter-track-copy');
    copy.append(node('strong','winter-track-name',peak.label),node('span','winter-track-info',peak.caption));
    b.append(img,copy);peakChooser.append(b);
    b.onclick=()=>{
      const explore=values().experience==='explore';
      const select=options[explore?'alpineStart':'alpineRun'].select;
      select.value=explore?peak.start:peak.run;select.dispatchEvent(new Event('change',{bubbles:true}));
    };
    return b;
  }):[];
  const featured=node('div','winter-athlete');
  const image=node('img','winter-athlete-image');
  image.alt='';image.decoding='async';
  const profile=node('div','winter-athlete-profile'), athleteName=node('strong','winter-athlete-name'), specialty=node('p','winter-athlete-specialty');
  profile.append(athleteName,specialty);featured.append(image,profile);
  form.before(featured);
  const editor=winterEditor(id,featured,options,values);
  const advanced=node('details','winter-advanced');
  const advancedContent=node('div','winter-advanced-content');
  advanced.append(node('summary','','Steuerung, Wetter & Grafik'),advancedContent);
  const overview=node('div','winter-menu-options');
  form.append(overview,advanced);
  const prominent=['experience','discipline','mode','equipment','athlete','alpineStart','alpineRun','kit','players','level','chaos'];
  for(const name of prominent){if(options[name])overview.append(options[name].container);}
  for(const [name,{container}] of Object.entries(options)){
    if(name==='piste')container.classList.add('winter-native-track');
    else if(!prominent.includes(name))advancedContent.append(container);
  }
  if(!worldEnabled){
    const link=node('a','resort-entry','Zur 4-Berge-Skischaukel Schladming');
    link.href='?game=winterrace';primary.after(link);
  }
  const category=setup.querySelector('#category'),title=setup.querySelector('#title'),tag=setup.querySelector('#tagline');
  const original=[category.textContent,title.textContent,tag.textContent];
  function update(){
    const config=values(), cup=config.discipline==='cup',index=cup?0:Number(config.piste)||0;
    const piste=pistes[index], athlete=athletes[Number(config.athlete)]||athletes[0];
    const board=id==='snowboard'||config.equipment==='board';
    const gearLabel=editor.update();
    image.src=asset('athlete-'+athlete.id);
    athleteName.textContent=athlete.name;
    specialty.textContent=(board?'Snowboard':'Ski')+' · '+gearLabel;
    track.textContent=cup?'Alpenpokal':piste.name;
    meta.textContent=cup?'3 Abfahrten':piste.grade+' · '+piste.length+' m · '+Math.round(piste.length*piste.gain)+' m Gefälle';
    description.textContent=cup?'Slalom, Riesenslalom und Abfahrt mit gemeinsamer Wertung.':piste.description;
    for(const [i,card] of cards.entries()){
      card.disabled=cup;card.setAttribute('aria-pressed',String(!cup&&i===index));
    }
    const world=worldEnabled&&config.experience!=='arcade';
    chooser.hidden=world;peakChooser.hidden=!world;
    menu.classList.toggle('resort-menu',world);
    if(world){
      const explore=config.experience==='explore',tour=config.experience==='tour',long=config.experience==='long';
      const route=runs.find(r=>r.id===(long?'golden':config.alpineRun))||runs[0];
      const peak=explore?peaks.find(p=>p.start===config.alpineStart):peaks.find(p=>p.id===route.mountain);
      category.textContent='Schladming · Ski & Snowboard';
      title.textContent='4-Berge-Skischaukel';
      tag.textContent='Von der Hochalm bis zum Hauser Kaibling. Erkunde das Gebiet oder fahre auf echten Pisten gegen die Zeit.';
      photo.src=alpineAsset((tour?peaks[0]:peak||peaks[0]).art);
      track.textContent=tour?'4-Berge-Wettbewerb':explore?(peak?.start==='hochalm'?'Hochalm':peak?.label):route.title;
      meta.textContent=tour?'Vier Wertungsläufe':explore?'Freies Erkunden':(long?'Langstrecke':'Abfahrt')+' · Piste '+route.refs;
      description.textContent=explore?(peak?.start==='hochalm'?'Starte an der Unterkunft auf der Reiteralm.':peak?.caption):
        tour?'Vier Berge. Vier Abfahrten. Eine Gesamtzeit.':'Die Kontrollpunkte markieren den Verlauf bis ins Tal.';
      galleryTitle.textContent=explore?'Einstiegsorte':'Skiberge';
      for(const [i,card] of peakCards.entries()){
        card.disabled=tour||long;card.setAttribute('aria-pressed',String(!tour&&peak===peaks[i]));
      }
      start.textContent=explore?'Erkundung starten':'Rennen starten';
    }else{
      [category.textContent,title.textContent,tag.textContent]=original;
      photo.src=asset('alpine');galleryTitle.textContent='Strecken';start.textContent='Starten';
    }
    hint.textContent=!world&&Number(config.players)>1?config.players+' Personen im Splitscreen':
      config.steering==='tilt'?'Neigungslenkung · Kalibrierung im Rennen':
      matchMedia('(pointer:coarse)').matches?'Touch · '+(config.autoGas==='1'?'Automatisches Tempo':'Manuelles Tempo'):
      'Pfeiltasten oder Gamepad';
  }
  update();return {update,open:update,close(){}};
}

function mapData(route){
  const canvas=document.createElement('canvas');
  canvas.width=164;canvas.height=92;
  const ctx=canvas.getContext('2d'), samples=Array.from({length:51},(_,i)=>routePosition(route,route.length*i/50));
  const min=Math.min(...samples.map(p=>p.x)),max=Math.max(...samples.map(p=>p.x));
  const screen=p=>[12+140*(p.z/route.length+.5),10+72*(1-(p.x-min)/Math.max(1,max-min))];
  ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
  samples.forEach((p,i)=>{const [x,y]=screen(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
  ctx.strokeStyle='#92bfd263';ctx.lineWidth=7;ctx.stroke();
  ctx.strokeStyle='#c9e6efbd';ctx.lineWidth=2;ctx.stroke();
  return {image:canvas.toDataURL(),screen};
}
export function winterHud(field,count,route){
  const layers=hud(field,count), map=mapData(route);
  return layers.map((tile,i)=>{
    const {element}=tile;
    element.classList.add('winter-tile');
    const gauge=node('div','winter-progress');
    const bar=document.createElement('progress');bar.max=100;bar.value=0;
    bar.setAttribute('aria-label','Streckenfortschritt, Person '+(i+1));
    const readout=node('span','winter-progress-value','0 %');
    gauge.append(bar,readout);element.append(gauge);
    const pace=node('p','winter-pace'), notice=node('p','winter-notice');notice.hidden=true;
    const mini=node('div','winter-map'),marker=node('span','winter-map-marker');
    mini.setAttribute('aria-hidden','true');mini.style.backgroundImage='url('+map.image+')';mini.append(marker);
    element.append(pace,notice,mini);
    return {...tile,telemetry({progress,detail,alert,boost}){
      const percent=Math.round(clamp(progress,0,1)*100);
      bar.value=percent;
      readout.textContent=percent+' %';
      const [x,y]=map.screen(routePosition(route,clamp(progress,0,1)*route.length));
      marker.style.left=100*x/164+'%';marker.style.top=100*y/92+'%';
      pace.textContent=detail||'';
      notice.hidden=!alert;notice.textContent=alert||'';
      element.classList.toggle('winter-boosting',boost);
    }};
  });
}
