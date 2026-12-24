import {T,canvasStage,lighting,perspective,piece,flat} from './world.js';
import {skier} from './winter-rider.js';
import {athletes} from './winter-physics.js';
import {apparel,customize,designArt,designs,getOutfit,saveOutfit,types} from './winter-gear.js';

function element(tag,css='',text=''){
  const node=document.createElement(tag);node.className=css;node.textContent=text;return node;
}
function button(label,click,css=''){
  const b=element('button',css,label);b.type='button';b.onclick=click;return b;
}
const portrait=athlete=>new URL('../assets/arcade/winter-athlete-'+athlete.id+'.jpg',import.meta.url).href;
const color=value=>'#'+value.toString(16).padStart(6,'0');

export function winterEditor(id,featured,options,values){
  const profile=getOutfit(values());
  const sport=()=>id==='snowboard'?'board':id==='ski'?'ski':options.equipment.select.value;
  const actor=options.athlete.select,gear=options.kit.select;
  actor.value=String(profile.athlete);
  if(options.equipment)options.equipment.select.value=profile.sport;
  gear.value=String(profile[sport()].model);
  const edit=button('Ausrüstung bearbeiten',open,'winter-edit');
  featured.append(edit);
  const dialog=element('dialog','gear-editor');
  dialog.setAttribute('aria-label','Fahrer und Ausrüstung');
  const top=element('header','gear-header');
  top.append(element('h2','','Fahrer & Ausrüstung'),button('Fertig',()=>dialog.close(),'primary'));
  const content=element('div','gear-layout'),preview=element('div','gear-preview');
  const stageEl=element('div','gear-stage');
  const controls=element('div','gear-turn');
  const rotate=button('Drehen',()=>{spinning=!spinning;rotate.setAttribute('aria-pressed',String(spinning));});
  rotate.setAttribute('aria-pressed','true');
  controls.append(button('‹',()=>turn(-.48)),rotate,button('›',()=>turn(.48)));
  controls.firstChild.setAttribute('aria-label','Nach links drehen');
  controls.lastChild.setAttribute('aria-label','Nach rechts drehen');
  const label=element('strong','gear-name'), description=element('p','gear-features');
  preview.append(stageEl,controls,label,description);
  const list=element('div','gear-options');
  const cosmetics=element('div','gear-apparel'),roster=element('div','gear-roster');
  const modelSelect=element('select','gear-model'),designList=element('div','gear-designs');
  const modelLabel=element('label','setting','Fahrtyp');modelLabel.append(modelSelect);
  const designTitle=element('h3','','Design');
  const sportSelect=element('select','gear-sport');
  for(const [key,name] of [['ski','Ski'],['board','Snowboard']]){
    const option=element('option','',name);option.value=key;sportSelect.append(option);
  }
  const sports=element('label','setting','Sportart');sports.append(sportSelect);
  const choices=element('div','gear-types');choices.append(sports,modelLabel);
  list.append(element('h3','','Fahrer'),roster,cosmetics,choices,designTitle,designList);
  content.append(preview,list);dialog.append(top,content);document.body.append(dialog);

  let stage,scene,model,focus,frame=0,last=0,spinning=true,rotation=-.65,drag=null,activeSport=sport();
  function turn(amount){rotation+=amount;spinning=false;rotate.setAttribute('aria-pressed','false');}
  stageEl.addEventListener('pointerdown',event=>{
    if(event.isTrusted)stageEl.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:event.clientX};
  });
  stageEl.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    turn((event.clientX-drag.x)*.012);drag.x=event.clientX;
  });
  stageEl.addEventListener('pointerup',()=>{drag=null;});
  stageEl.addEventListener('pointercancel',()=>{drag=null;});

  const select=(control,value)=>{
    control.value=String(value);control.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const portraits=athletes.map((person,i)=>{
    const choice=button('',()=>select(actor,i),'gear-person');
    const img=element('img');img.src=portrait(person);img.alt='';img.loading='lazy';
    choice.append(img,element('span','',person.name));choice.title=person.gender;roster.append(choice);return choice;
  });
  const swatches=[];
  const thumbnails=new Map();
  for(const [key,[title,choices]] of Object.entries(apparel)){
    const row=element('fieldset','gear-colors');row.append(element('legend','',title));
    for(const [name,value] of choices){
      const choice=button('',()=>{
        profile[key]=value;saveOutfit(profile);refresh();
      },'gear-swatch');
      choice.title=title+' · '+name;choice.setAttribute('aria-label',choice.title);choice.style.backgroundColor=color(value);
      row.append(choice);swatches.push({choice,key,value});
    }
    cosmetics.append(row);
  }
  const reset=button('Farben zurücksetzen',()=>{
    for(const key of Object.keys(apparel))delete profile[key];
    saveOutfit(profile);refresh();
  },'gear-reset');
  cosmetics.append(reset);
  sports.hidden=!options.equipment;
  sportSelect.onchange=()=>select(options.equipment.select,sportSelect.value);
  modelSelect.onchange=()=>select(gear,modelSelect.value);

  function chooseSport(){
    const current=sport();activeSport=current;
    sportSelect.value=current;
    const items=types[current].map(([name],i)=>{
      const option=element('option','',name);option.value=i;return option;
    });
    modelSelect.replaceChildren(...items);
    gear.replaceChildren(...items.map(item=>item.cloneNode(true)));
    gear.value=String(profile[current].model);
    const cards=designs[current].map(([name],index)=>{
      const b=button('',()=>{
        profile[current].design=index;saveOutfit(profile);refresh();
      },'gear-design');
      const img=element('img');img.alt='';
      if(!thumbnails.has(name))thumbnails.set(name,designArt(current==='board',index).toDataURL());
      img.src=thumbnails.get(name);
      b.append(img,element('span','',name));return b;
    });
    designList.replaceChildren(...cards);
    designTitle.textContent=current==='board'?'Snowboarddesign':'Skidesign';
  }
  function update(){
    if(sport()!==activeSport||!modelSelect.options.length)chooseSport();
    profile.athlete=Number(actor.value);
    profile[activeSport].model=Number(gear.value);
    if(options.equipment)profile.sport=activeSport;
    saveOutfit(profile);
    if(dialog.open)refresh();
    const kit=customize(athletes[profile.athlete],profile,activeSport==='board');
    featured.style.setProperty('--suit',color(kit.color));
    return types[activeSport][kit.model][0]+' · '+designs[activeSport][kit.design][0];
  }
  function clearModel(){
    if(!model)return;
    model.root.removeFromParent();
    model.root.traverse(node=>{
      if(node.geometry)node.geometry.dispose();
      if(node.material?.map||node===model.shield)node.material.dispose();
    });
    model.dispose();model=null;
  }
  function refresh(){
    const board=activeSport==='board',kit=customize(athletes[profile.athlete],profile,board);
    for(const [i,choice] of portraits.entries())choice.setAttribute('aria-pressed',String(i===profile.athlete));
    for(const {choice,key,value} of swatches)choice.setAttribute('aria-pressed',String(kit[key]===value));
    modelSelect.value=String(kit.model);
    for(const [index,choice] of [...designList.children].entries())choice.setAttribute('aria-pressed',String(index===kit.design));
    label.textContent=kit.name+' · '+designs[activeSport][kit.design][0];
    description.textContent=types[activeSport][kit.model][1];
    if(!stage)return;
    clearModel();model=skier(scene,{kit,i:0},board);model.body.rotation.y=board?-Math.PI/2:0;
    stage.canvas.setAttribute('aria-label',kit.name+' mit '+designs[activeSport][kit.design][0]);
  }
  function draw(now){
    const dt=Math.min(.06,(now-last)/1000);last=now;
    if(spinning)rotation+=dt*.48;
    model.root.rotation.y=rotation;
    model.animate(dt,{speed:6,lean:.2*Math.sin(now*.0018)});
    stage.draw([focus],dt);frame=requestAnimationFrame(draw);
  }
  function open(){
    dialog.showModal();
    scene=lighting(0x25445b,0x93afbc);focus=perspective(40);
    focus.position.set(0,2.1,3.54);focus.lookAt(0,.82,0);
    piece(scene,flat(),new T.MeshLambertMaterial({color:0x9dbbd0}),0,-.055,0,1.52,1,1.52);
    try{stage=canvasStage(stageEl,scene,'medium',undefined,{ratioCap:1.55});}
    catch{stageEl.textContent='Die 3D-Vorschau benötigt WebGL 2.';}
    refresh();last=performance.now();
    if(stage)frame=requestAnimationFrame(draw);
  }
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(frame);model?.dispose();stage?.dispose();model=null;stage=null;scene=null;drag=null;
    actor.dispatchEvent(new Event('change',{bubbles:true}));
  });
  return {update};
}
