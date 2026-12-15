import {T,box,sphere,cylinder,coat,glow,piece,silhouette} from './world.js';

const dark=coat(0x25232c),white=coat(0xfff6e5),boot=coat(0x303641),metal=coat(0x9ca5a3,true);
const torus=new T.TorusGeometry(1,.12,7,24);
const trim=new T.TorusGeometry(1,.055,7,28);
const washer=new T.TorusGeometry(1,.095,6,16).rotateX(-Math.PI/2);
const dome=new T.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2);
const orb=new T.SphereGeometry(1,24,16);
const leafGeo=new T.SphereGeometry(1,11,7);
const cone=new T.ConeGeometry(1,1,16);
const capsule=new T.CapsuleGeometry(.22,.62,5,12);
const glass=new T.MeshPhongMaterial({color:0xb1e5f7,transparent:true,opacity:.23,depthWrite:false,shininess:100,specular:0xffffff});
const labelSkins=new Map();
const latheSkins=new Map();

function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function ellipse(parent,mat,x,y,z,sx,sy,sz){
  return piece(parent,sphere(),mat,x,y,z,sx,sy,sz);
}
function plate(parent,mat,x,y,z,sx,sy,sz){
  return piece(parent,box(),mat,x,y,z,sx,sy,sz);
}
function lathe(profile){
  const key=JSON.stringify(profile);
  if(!latheSkins.has(key))latheSkins.set(key,new T.LatheGeometry(profile.map(point=>new T.Vector2(...point)),24));
  return latheSkins.get(key);
}
function capsuleBetween(parent,material,a,b,radius){
  const from=new T.Vector3(...a),to=new T.Vector3(...b),vector=to.clone().sub(from);
  const center=from.addScaledVector(vector,.5);
  const rod=piece(parent,capsule,material,center.x,center.y,center.z,radius/.22,vector.length()/1.06,radius/.22);
  rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vector.normalize());
  return rod;
}
function curved(parent,material,points,radius=.014){
  const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  return piece(parent,new T.TubeGeometry(curve,Math.max(3,points.length*2),radius,5,false),material,0,0,0);
}
function badge(parent,text,color,x,y,z,width=.54,side=1){
  if(typeof document==='undefined')return;
  const key=text+color;
  if(!labelSkins.has(key)){
    const sheet=document.createElement('canvas');sheet.width=256;sheet.height=96;
    const pen=sheet.getContext('2d');pen.fillStyle=color;pen.fillRect(0,0,256,96);
    pen.strokeStyle='#f8eed6';pen.lineWidth=7;pen.strokeRect(7,7,242,82);
    pen.fillStyle='#fffaee';pen.font='900 48px system-ui';pen.textAlign='center';pen.textBaseline='middle';
    pen.fillText(text,128,50,218);
    const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace;
    labelSkins.set(key,new T.MeshBasicMaterial({map:texture}));
  }
  const sign=piece(parent,box(),labelSkins.get(key),x,y,z,width,width*.36,.012);
  sign.rotation.y=side<0?Math.PI:0;
}

// Consolidate fixed details by material, keeping animated parts as independent groups.
function bake(parent){
  const groups=new Map();
  for(const mesh of parent.children){
    if(!mesh.isMesh||Array.isArray(mesh.material))continue;
    const list=groups.get(mesh.material)||[];
    list.push(mesh);groups.set(mesh.material,list);
  }
  for(const [material,meshes] of groups){
    if(meshes.length<2)continue;
    const position=[],normal=[],uv=[];
    for(const mesh of meshes){
      mesh.updateMatrix();
      const meshData=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      meshData.applyMatrix4(mesh.matrix);
      for(const value of meshData.attributes.position.array)position.push(value);
      for(const value of meshData.attributes.normal.array)normal.push(value);
      for(const value of meshData.attributes.uv.array)uv.push(value);
      meshData.dispose();
      parent.remove(mesh);
    }
    const packed=new T.BufferGeometry();
    packed.setAttribute('position',new T.Float32BufferAttribute(position,3));
    packed.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    packed.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    piece(parent,packed,material,0,0,0);
  }
}

function softEar(head,outer,inside,x,y,z,width,height,angle){
  const ear=group(head,x,y,z);ear.rotation.z=angle;
  ellipse(ear,outer,0,height*.22,0,width,height,width*.54);
  ellipse(ear,inside,0,height*.26,width*.37,width*.62,height*.70,width*.23);
  return ear;
}
function pointedEar(head,outer,inside,x,y,z,width,height,angle){
  const ear=group(head,x,y,z);ear.rotation.z=angle;
  piece(ear,cone,outer,0,height*.20,0,width,height*1.52,width*.66);
  piece(ear,cone,inside,0,height*.23,width*.36,width*.67,height*1.03,width*.20);
  return ear;
}
function eye(head,x,y,z,look,mask){
  const blink=group(head,x,y,z);
  if(mask)ellipse(head,mask,x,y,z-.045,.146,.119,.047);
  ellipse(blink,coat(0x40505b),0,0,0,.104,.124,.052);
  ellipse(blink,white,0,0,.027,.090,.108,.043);
  ellipse(blink,look,.012,0,.057,.061,.079,.03);
  ellipse(blink,dark,.019,0,.078,.038,.057,.019);
  ellipse(blink,white,.005,.034,.093,.017,.017,.010);
  return blink;
}
function smile(head,corners=.11){
  curved(head,dark,[[-corners,-.13,.377],[-.045,-.168,.408],[0,-.17,.411],[.045,-.168,.408],[corners,-.13,.377]],.0095);
}

export function animalFace(parent,animal,x=0,y=0,z=0){
  const head=group(parent,x,y,z),fur=coat(animal.fur),cream=coat(animal.cream),inner=coat(animal.ear),ears=[];
  const cat=['mario','luigi'].includes(animal.id),fox=animal.id==='rost',rabbit=animal.id==='flitz';
  const hamster=animal.id==='knusper',dog=animal.id==='motte',bear=animal.id==='bruno',raccoon=animal.id==='pixel';
  const penguin=animal.id==='pio',duck=animal.id==='dotty',turtle=animal.id==='tilda',bird=penguin||duck;
  const pointed=cat||fox||raccoon;
  const radius=turtle?.36:hamster?.47:.41,height=(fox||rabbit)?.40:.36;
  const patch=coat(animal.id==='luigi'?0x655066:animal.id==='mario'?0x9d523d:0x343b47);
  ellipse(head,fur,0,0,0,radius,height,.345);
  if(penguin){
    for(const side of [-1,1])ellipse(head,cream,side*.132,-.016,.266,.183,.249,.119).rotation.z=side*.19;
  }else if(!duck){
    ellipse(head,cream,0,-.108,.239,turtle?.31:.265,.182,.153);
    if(hamster)for(const side of [-1,1])ellipse(head,cream,side*.251,-.11,.256,.19,.16,.135);
  }
  if(animal.id==='mario'){
    ellipse(head,patch,-.186,.145,.257,.197,.16,.082).rotation.z=.34;
    ellipse(head,cream,.118,.185,.273,.126,.159,.059).rotation.z=-.49;
    ellipse(head,coat(0xc36849),.268,-.001,.23,.112,.13,.073);
  }
  if(animal.id==='luigi'){
    ellipse(head,patch,0,-.026,.321,.267,.233,.091);
    ellipse(head,cream,0,-.164,.331,.174,.107,.099);
  }
  if(fox){
    for(const side of [-1,1]){
      const cheek=ellipse(head,cream,side*.26,-.103,.196,.185,.106,.126);cheek.rotation.z=side*.42;
      piece(head,cone,cream,side*.335,-.112,.205,.068,.13,.065).rotation.z=-side*1.19;
    }
  }
  if(turtle){
    ellipse(head,cream,0,-.12,.296,.278,.148,.156);
    for(const side of [-1,1])ellipse(head,coat(0x567d58),side*.216,.176,.223,.071,.036,.027);
  }
  if(dog)ellipse(head,cream,-.13,.08,.297,.175,.20,.08).rotation.z=.22;

  const eyes=[];
  for(const side of [-1,1]){
    if(pointed)ears.push(pointedEar(head,animal.id==='luigi'?patch:fur,inner,side*.263,.241,-.037,
      animal.id==='luigi'?.124:.142,animal.id==='luigi'?.326:fox?.30:.256,side*-.30));
    if(rabbit)ears.push(softEar(head,fur,inner,side*.188,.435,-.015,.113,.296,side*-.24));
    if(dog)ears.push(softEar(head,coat(0x704739),inner,side*.345,.073,-.074,.136,.253,side*-2.5));
    if(bear||hamster)ears.push(softEar(head,fur,inner,side*.267,.273,-.062,hamster?.108:.134,hamster?.102:.138,side*-.53));
    const eyex=side*(hamster?.177:.147),eyeY=duck?.031:.06;
    if(raccoon)ellipse(head,patch,side*.171,.047,.277,.189,.112,.105).rotation.z=side*.22;
    eyes.push(eye(head,eyex,eyeY,.319,coat(animal.id==='luigi'?0x71aeca:animal.id==='mario'?0x94a95f:0x92654c),null));
    if(!bird)curved(head,dog?dark:patch,[[eyex-.065,.188,.291],[eyex,.202,.308],[eyex+.066,.18,.291]],.012);
  }
  if(bird){
    const bill=coat(penguin?0xefaa58:0xf88747,true);
    if(duck){
      ellipse(head,bill,0,-.108,.374,.219,.073,.207);
      ellipse(head,coat(0xce613e),0,-.152,.415,.183,.039,.159);
      for(const side of [-1,1])ellipse(head,coat(0x9d4c35),side*.073,-.056,.464,.025,.010,.017);
    }else{
      const beak=piece(head,cone,bill,0,-.093,.393,.111,.233,.065);beak.rotation.x=Math.PI/2;
    }
  }else if(turtle){
    for(const side of [-1,1])ellipse(head,dark,side*.077,-.059,.432,.018,.017,.011);
    smile(head,.176);
  }else{
    if(dog||bear)ellipse(head,cream,0,-.068,.344,.191,.129,.15);
    else for(const side of [-1,1])ellipse(head,cream,side*.077,-.093,.354,.112,.075,.081);
    ellipse(head,cat||rabbit||hamster?coat(0xab6164):dark,0,-.045,dog||bear?.476:.437,dog||bear?.088:.057,.046,.039);
    smile(head);
    if(hamster||rabbit)for(const side of [-1,1])plate(head,white,side*.022,-.159,.418,.04,.055,.029);
    if(dog)ellipse(head,coat(0xe88788),.042,-.16,.403,.052,.059,.044);
    if(cat||hamster||fox)for(const side of [-1,1])for(let i=0;i<3;i++){
      curved(head,coat(animal.id==='luigi'?0xf5dfc2:0x704b47),
        [[side*.166,-.077-i*.032,.395],[side*.295,-.062-i*.045,.384],[side*.442,-.05-i*.055,.323]],.006);
    }
  }
  ears.forEach(bake);eyes.forEach(bake);bake(head);
  const angles=ears.map(ear=>ear.rotation.z);
  return {head,animate(time,lean=0,reaction=0){
    head.rotation.z=lean*.23;
    head.rotation.y=Math.sin(time*1.7)*.09-lean*.29;
    head.rotation.x=Math.sin(time*2.9)*.055+reaction*.34;
    const blink=(time+animal.name.length*.49)%4.7;
    for(const eye of eyes)eye.scale.y=blink<.13?Math.max(.09,Math.abs(blink-.061)*15):1;
    ears.forEach((ear,i)=>{ear.rotation.z=angles[i]+Math.sin(time*4.4+i*.7)*(.055+Math.abs(lean)*.18)+reaction*.11;});
  }};
}

export function animalTail(parent,animal,x=0,y=.77,z=-.35){
  if(['knusper','tilda'].includes(animal.id))return null;
  const tail=group(parent,x,y,z);
  const fur=coat(animal.fur),cream=coat(animal.cream);
  if(['dotty','pio','flitz','bruno'].includes(animal.id)){
    ellipse(tail,animal.id==='flitz'?cream:fur,0,0,-.12,.18,.13,.22).rotation.x=.26;
  }else{
    const bushy=['rost','pixel'].includes(animal.id),raccoon=animal.id==='pixel';
    const length=bushy?1.06:.71;
    for(let i=0;i<5;i++){
      const progress=i/5,skin=raccoon&&i%2===1?dark:i===4?cream:fur;
      const segment=ellipse(tail,skin,.18*progress,progress*progress*.35,-.18-progress*length,
        (bushy?.157:.085)*(1-progress*.52),(bushy?.174:.092)*(1-progress*.52),bushy?.242:.155);
      segment.rotation.x=progress*.4;
    }
    bake(tail);
  }
  return tail;
}

function kartAnimal(body,a,y,z){
  const root=group(body,0,y,z),fur=coat(a.fur),cream=coat(a.cream),jacket=coat(a.pants),cap=coat(a.accent,true);
  ellipse(root,jacket,0,-.17,0,.328,.405,.272);
  ellipse(root,cream,0,-.19,.175,.24,.31,.123);
  const scarf=piece(root,washer,cap,0,.066,.005,.293,.8,.268);scarf.rotation.z=-.12;
  const arms=[];
  for(const side of [-1,1]){
    const arm=group(root,side*.25,-.13,.06);
    ellipse(arm,jacket,0,-.074,.095,.123,.145,.211).rotation.x=.61;
    ellipse(arm,fur,0,-.058,.253,.107,.098,.098);arms.push(arm);
  }
  bake(root);
  const face=animalFace(root,a,0,.36,.065),tail=animalTail(root,a,0,-.23,-.27);
  return {head:face.head,animate(t,lean,impact){
    root.position.y=y+Math.sin(t*7)*.025;
    arms.forEach((arm,i)=>{arm.rotation.x=lean*.27*(i===0?1:-1);});
    if(tail)tail.rotation.y=Math.sin(t*5)*.24+lean*.7;
    face.animate(t,lean,impact);
  }};
}

const honey=coat(0xe6a348,true),brass=coat(0xc99a5c,true);
const wood=coat(0x976243),grain=coat(0x67452f);
function tyres(body,a,style){
  const wheels=[],rubber=coat(0x2a2933),rim=coat(a.accent,true);
  if(style==='ball')return wheels;
  const width=style==='tub'?1.02:style==='root'?.79:.98;
  for(const z of [-.90,.92]){
    const rear=z<0,radius=(rear?.40:.33)*(style==='honey'?1.12:1);
    const axle=piece(body,cylinder(.096,.096,10),metal,0,radius,z,1,2*width,1);
    axle.rotation.z=Math.PI/2;
    plate(body,rubber,0,radius+.049,z,1.30,.19,.41);
  }
  for(const side of [-1,1])for(const z of [-.90,.92]){
    const rear=z<0,radius=(rear?.40:.33)*(style==='honey'?1.12:1),tireDepth=rear?.37:.32;
    const hub=group(body,side*(width+(rear?.055:0)),radius,z);
    const spinner=group(hub);spinner.rotation.z=Math.PI/2;
    piece(spinner,cylinder(1,1,16),rubber,0,0,0,radius,tireDepth,radius);
    piece(spinner,washer,coat(0x454451),0,-side*tireDepth*.36,0,radius*.81,1,radius*.81);
    piece(spinner,cylinder(1,1,12),rim,0,-side*tireDepth*.51,0,radius*.57,.035,radius*.57);
    piece(spinner,cylinder(1,1,8),metal,0,-side*tireDepth*.59,0,radius*.24,.035,radius*.24);
    for(let i=0;i<4;i++){
      const angle=Math.PI*i/2;
      ellipse(spinner,boot,Math.sin(angle)*radius*.405,-side*tireDepth*.59,Math.cos(angle)*radius*.405,.032,.016,.031);
    }
    bake(spinner);wheels.push({hub,spinner,z});
  }
  return wheels;
}
const makers={
  carton(chassis,a){
    const color=coat(a.color),crease=coat(a.id==='luigi'?0x524c78:0x97613a),tape=coat(a.id==='luigi'?0x5baea4:0xf4c888);
    plate(chassis,crease,0,.47,0,1.66,.19,2.41);
    for(const side of [-1,1]){
      plate(chassis,color,side*.774,.716,-.02,.105,.52,2.26).rotation.z=side*-.06;
      plate(chassis,tape,side*.833,.681,.18,.018,.35,.17);
      plate(chassis,color,side*.77,.978,.59,.56,.056,.93).rotation.z=side*.31;
      plate(chassis,crease,side*.76,.478,-.934,.19,.25,.25);
      // Folded corrugation, parcel straps and paw-print details.
      for(let k=0;k<8;k++)plate(chassis,crease,side*.832,.49,-.82+k*.23,.012,.035,.11);
      for(const z of [-.65,.62])plate(chassis,tape,side*.838,.715,z,.016,.43,.085);
      ellipse(chassis,crease,side*.85,.68,-.46,.014,.085,.092);
      for(const [dy,dz] of [[.10,-.09],[.135,0],[.10,.09]])ellipse(chassis,crease,side*.85,.68+dy,-.46+dz,.014,.032,.033);
    }
    for(const end of [-1,1]){
      plate(chassis,color,0,.702,end*1.102,1.56,.52,.085);
      plate(chassis,tape,.23,.76,end*1.153,.155,.38,.012).rotation.z=-.1;
      badge(chassis,a.id==='luigi'?'MOND':'EXPRESS',a.id==='luigi'?'#52436b':'#9e5633',-.23,.73,end*1.158,.62,end);
      plate(chassis,metal,0,.41,end*1.27,1.48,.105,.13);
      for(let k=0;k<5;k++)plate(chassis,crease,.48+k*.035,.57,end*1.151,.014,.11,.015);
    }
    return {seat:.99,z:-.22,style:'carton'};
  },
  kennel(chassis,a){
    const roof=coat(a.color),pale=coat(0xd79c67);
    plate(chassis,grain,0,.48,-.17,1.88,.18,2.62);
    for(const side of [-1,1]){
      plate(chassis,wood,side*.78,.94,-.46,.11,.80,1.59);
      for(let i=0;i<3;i++)plate(chassis,pale,side*.836,.63+i*.23,-.41,.03,.19,1.51);
      plate(chassis,roof,side*.44,1.52,-.65,1.11,.110,1.55).rotation.z=-side*.41;
      for(let i=0;i<3;i++)plate(chassis,pale,side*.41,1.562,-1.23+i*.51,1.06,.023,.032).rotation.z=-side*.42;
    }
    plate(chassis,wood,0,.94,-1.212,1.55,.76,.10);
    const door=piece(chassis,washer,grain,0,.9,.21,.53,.85,.58);door.rotation.x=Math.PI/2;
    plate(chassis,roof,0,.51,1.06,1.49,.12,.58);
    plate(chassis,pale,0,.91,-1.28,.45,.115,.056);
    for(const side of [-1,1])for(const height of [-1,1])ellipse(chassis,white,side*.213,.91+height*.065,-1.32,.076,.061,.035);
    badge(chassis,'WAU','#603e35',0,.615,-1.29,.49,-1);
    return {seat:1.015,z:.48,style:'kennel'};
  },
  ball(chassis,a){
    const roller=group(chassis,0,1.19,0),rim=coat(a.color,true),accent=coat(a.accent,true);
    piece(chassis,orb,glass,0,1.19,0,1.185);
    piece(roller,trim,rim,0,0,0,1.17);
    piece(roller,trim,rim,0,0,0,1.17).rotation.y=Math.PI/2;
    piece(roller,trim,rim,0,0,0,1.176).rotation.x=Math.PI/2;
    for(const side of [-1,1]){
      const cap=piece(roller,washer,accent,side*1.162,0,0,.24,.8,.24);cap.rotation.z=Math.PI/2;
      for(let i=0;i<7;i++){
        const angle=i*Math.PI*2/7;
        ellipse(roller,accent,side*1.035,Math.sin(angle)*.49,Math.cos(angle)*.49,.064,.043,.039);
      }
    }
    bake(roller);
    ellipse(chassis,boot,0,.47,0,.64,.15,.65);
    return {seat:.9,z:-.17,style:'ball',roller};
  },
  tub(chassis,a){
    const enamel=coat(a.color,true),lip=coat(0xfaf1db,true);
    const oval=lathe([[0,0],[.57,0],[.77,.14],[.88,.31],[.92,.56],[.90,.68],[.79,.67],[.76,.50],[.66,.28],[.49,.19],[0,.18]]);
    piece(chassis,oval,enamel,0,.39,0,1,.96,1.44);
    piece(chassis,washer,lip,0,1.025,0,.88,.71,1.267);
    piece(chassis,washer,lip,0,.71,0,.85,.32,1.22);
    curved(chassis,brass,[[0,.99,1.10],[0,1.26,1.12],[0,1.345,.97],[0,1.23,.81]],.075);
    capsuleBetween(chassis,metal,[-.17,1.17,1.145],[.17,1.17,1.145],.037);
    for(const side of [-1,1])ellipse(chassis,brass,side*.169,1.175,1.14,.056);
    for(let i=0;i<6;i++)piece(chassis,trim,metal,.17,.97-i*.078,-1.27-i*.017,.041).rotation.y=i%2?1.4:0;
    badge(chassis,'PLOPP','#306d75',-.36,.695,-1.173,.51,-1);
    return {seat:.94,z:-.25,style:'tub'};
  },
  float(chassis,a){
    const yellow=coat(a.color,true),stripe=coat(a.accent),plug=coat(0xfff0cc);
    const tube=new T.TorusGeometry(1,.257,10,32).rotateX(-Math.PI/2);
    piece(chassis,tube,yellow,0,.73,0,.86,.96,1.06);
    piece(chassis,washer,stripe,0,.75,0,1.05,.78,1.32);
    for(let i=0;i<12;i++){
      const angle=i*Math.PI*2/12;
      ellipse(chassis,i%2?plug:stripe,Math.sin(angle)*.84,.981,Math.cos(angle)*1.04,.082,.029,.075);
    }
    for(const side of [-1,1]){
      capsuleBetween(chassis,wood,[side*.5,.515,-.45],[side*1.12,.94,-1.23],.038);
      ellipse(chassis,stripe,side*1.17,.948,-1.324,.17,.076,.237).rotation.y=side*-.4;
    }
    ellipse(chassis,plug,.47,.964,.74,.071,.05,.083);
    ellipse(chassis,boot,0,.46,0,.72,.15,.85);
    return {seat:.94,z:-.18,style:'float'};
  },
  root(chassis,a){
    const orange=coat(a.color,true),fringe=coat(0xc16b48),green=coat(a.accent);
    const outline=lathe([[0,-1.53],[.44,-1.39],[.71,-1.03],[.77,-.61],[.70,-.12],[.50,.62],[.25,1.19],[.075,1.55],[0,1.65]]);
    piece(chassis,outline,orange,0,.69,0,1,.88,.75).rotation.x=Math.PI/2;
    ellipse(chassis,fringe,0,.968,-.211,.44,.062,.61);
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const z=-.94+i*.59, x=side*(.66-i*.135);
      curved(chassis,fringe,[[x,.84,z],[x*.87,.965,z+.115],[x*.58,1.025-i*.071,z+.178]],.019);
    }
    for(let i=0;i<5;i++){
      const leaf=piece(chassis,leafGeo,green,(i-2)*.155,.91+Math.sin(i)*.07,-1.37,.151,.068,.55);
      leaf.rotation.y=(i-2)*.31;leaf.rotation.x=.39+(i%2)*.34;
    }
    return {seat:1.05,z:-.21,style:'root'};
  },
  shell(chassis,a){
    const green=coat(a.color,true),hex=coat(0x7b9b62),edge=coat(0x345f53);
    piece(chassis,dome,green,0,.49,-.13,1.01,.71,1.37);
    piece(chassis,washer,edge,0,.57,-.13,.99,1.05,1.36);
    for(let band=-1;band<=1;band++)for(let row=-1;row<=1;row++){
      const x=band*.48+(row%2)*.14,z=row*.53-.08;
      const h=.55+.65*Math.sqrt(Math.max(.05,1-(x/.99)**2-(z/1.35)**2));
      const scale=row===0?.261:.224;
      const tile=piece(chassis,cylinder(1,.92,6),hex,x,h,z,scale,.045,scale);tile.rotation.z=-x*.68;tile.rotation.x=z*.47;
    }
    const nose=ellipse(chassis,edge,0,.59,1.05,.48,.21,.46);nose.rotation.x=.09;
    for(const side of [-1,1]){
      piece(chassis,cylinder(1,1,12),metal,side*.61,.59,-1.21,.17,.56,.17).rotation.x=Math.PI/2;
      piece(chassis,trim,coat(a.accent,true),side*.61,.59,-1.497,.17);
      piece(chassis,cylinder(1,1,9),dark,side*.61,.59,-1.50,.114,.035,.114).rotation.x=Math.PI/2;
    }
    badge(chassis,'TURBO','#306b50',0,.67,1.418,.51);
    return {seat:1.21,z:.18,style:'shell'};
  },
  log(chassis,a){
    const bark=coat(a.color),heart=coat(0xd19b67),ring=coat(0xa67246);
    const core=piece(chassis,cylinder(1,1,19),bark,0,.685,0,.77,2.49,.486);core.rotation.x=Math.PI/2;
    for(const end of [-1,1]){
      ellipse(chassis,heart,0,.685,end*1.254,.75,.465,.038);
      for(const radius of [.18,.37,.56,.69])piece(chassis,trim,ring,-.032,.68,end*1.282,radius,radius*.62,radius);
    }
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const line=i*.14-.21,x=side*.743*(1-i*.039);
      curved(chassis,grain,[[x,.69+line,-1.20],[x*1.02,.74+line,-.68],[x,.67+line,.27],[x*.94,.68+line,1.175]],.022);
    }
    capsuleBetween(chassis,bark,[.64,.73,-.60],[.93,1.04,-.95],.106);
    ellipse(chassis,heart,.92,1.045,-.94,.127,.066,.062);
    for(let i=0;i<3;i++)ellipse(chassis,coat(a.accent),.84+i*.12,1.00,-.88-i*.12,.16,.034,.087).rotation.y=-.3;
    return {seat:1.11,z:-.23,style:'log'};
  },
  honey(chassis,a){
    const clay=coat(a.color,true),glaze=coat(0x836768,true),band=coat(0xaf6b50,true);
    const pot=lathe([[0,0],[.49,0],[.59,.07],[.82,.38],[.90,.61],[.89,.77],[.76,.96],[.68,1.03],[.79,1.08],[.79,1.17],[.62,1.17],[.60,.91],[.67,.67],[.61,.3],[0,.2]]);
    piece(chassis,pot,clay,0,.32,0,1.03,.82,1.18);
    piece(chassis,washer,glaze,0,1.26,0,.776,.84,.891);
    piece(chassis,washer,band,0,.92,0,.906,.43,1.048);
    for(let i=0;i<5;i++){
      const z=-.881+i*.31,x=(i%2===0?1:-1)*.79;
      ellipse(chassis,honey,x,1.08+(i%2)*.045,z,.078,.18-(i%3)*.035,.13);
    }
    ellipse(chassis,honey,0,1.18,0,.62,.045,.71);
    badge(chassis,'HONIG','#8f593b',0,.79,1.032,.59);
    badge(chassis,'HONIG','#8f593b',0,.79,-1.032,.59,-1);
    for(const side of [-1,1])ellipse(chassis,white,side*.085,1.075,1.038,.088,.048,.03).rotation.z=side*.26;
    ellipse(chassis,honey,0,1.03,1.061,.12,.062,.039);
    for(const x of [-.041,.034])plate(chassis,dark,x,1.027,1.101,.022,.079,.012);
    return {seat:1.23,z:-.22,style:'honey'};
  },
  bin(chassis,a){
    const steel=coat(a.color,true),rib=coat(0x527675,true),accent=coat(a.accent,true);
    const can=lathe([[0,0],[.62,0],[.70,.07],[.72,.19],[.86,.75],[.89,.84],[.86,.91],[.78,.91],[.74,.65],[.60,.13],[0,.12]]);
    piece(chassis,can,steel,0,.36,0,.99,.96,1.24);
    piece(chassis,washer,metal,0,1.19,0,.855,.7,1.071);
    for(let i=0;i<14;i++){
      const angle=i*2*Math.PI/14, x=Math.sin(angle),z=Math.cos(angle);
      capsuleBetween(chassis,rib,[x*.699,.49,z*.875],[x*.829,1.119,z*1.031],.025);
    }
    const lid=group(chassis,0,1.22,-.62);lid.rotation.x=-.44;
    piece(lid,dome,steel,0,0,0,.839,.191,.61);
    piece(lid,washer,accent,0,.01,0,.81,.8,.62);
    curved(lid,metal,[[-.18,.19,-.12],[-.145,.27,-.11],[.145,.27,-.11],[.18,.19,-.12]],.037);
    bake(lid);
    badge(chassis,'KLAPP!','#426568',0,.83,1.013,.65);
    badge(chassis,'KLAPP!','#426568',0,.83,-1.013,.65,-1);
    for(const s of [-1,1])plate(chassis,accent,s*.54,.76,-1.02,.105,.26,.02).rotation.z=.32;
    return {seat:1.17,z:.02,style:'bin'};
  }
};
const vehicleFor={mario:'carton',luigi:'carton',motte:'kennel',knusper:'ball',pio:'tub',dotty:'float',flitz:'root',tilda:'shell',rost:'log',bruno:'honey',pixel:'bin'};
const steering=new T.TorusGeometry(.20,.03,7,17);
const flame=new T.ConeGeometry(.19,.85,9).rotateX(-Math.PI/2);
const shieldGeo=new T.SphereGeometry(1.7,14,9);
const shieldMaterial=new T.MeshBasicMaterial({color:0x79d9ff,wireframe:true,transparent:true,opacity:.33});

export function animalKart(scene,animal){
  const root=group(scene),body=group(root),chassis=group(body);
  const {seat,z,style,roller}=makers[vehicleFor[animal.id]](chassis,animal);
  silhouette(root,0,.022,0,1.31,1.61);
  if(style!=='ball'){
    for(const side of [-1,1]){
      ellipse(chassis,glow(0xffb36e),side*.57,.58,1.243,.116,.080,.057);
      ellipse(chassis,glow(0xe37569),side*.54,.61,-1.28,.12,.061,.039);
    }
  }
  piece(chassis,steering,boot,0,seat-.08,z+.55).rotation.x=.56;
  capsuleBetween(chassis,metal,[0,seat-.2,z+.43],[0,seat-.45,z+.68],.036);
  const figure=kartAnimal(body,animal,seat,z);
  const wheels=tyres(body,animal,style),flash=piece(body,flame,glow(0xff8e47),0,.46,-1.75);
  const shield=piece(root,shieldGeo,shieldMaterial,0,1.0,0);
  flash.visible=shield.visible=false;
  bake(chassis);
  let t=0;
  return {root,body,head:figure.head,flash,shield,wheels,animate(dt,{speed=0,lean=0,hit=0}={}){
    t+=dt;
    figure.animate(t,lean,hit>0?Math.min(.6,hit):0);
    if(roller){roller.rotation.x+=dt*speed*.8;roller.rotation.y=lean*.25;}
  }};
}
