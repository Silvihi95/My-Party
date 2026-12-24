import {T,box,sphere,piece,pathShape} from './world.js';
import {clamp,lerp} from './core.js';
import {designArt} from './winter-gear.js';

const ski=()=>pathShape([[-.055,-.88],[.055,-.88],[.086,.66],[.061,.91],[0,.99],[-.061,.91],[-.086,.66]],.034,.015);
const deck=()=>pathShape([[-.126,-.95],[.126,-.95],[.218,-.84],[.186,-.30],[.169,.28],[.22,.81],[.14,.96],
  [-.14,.96],[-.22,.81],[-.169,.28],[-.186,-.30],[-.218,-.84]],.038,.017);
const cloth=new T.MeshLambertMaterial({vertexColors:true});
const finish=new T.MeshPhongMaterial({vertexColors:true,shininess:47,specular:0x5e7180});
const oval=sphere(),cube=box();
const black=0x203445, rubber=0x172b3e, zipper=0xcedfe4;
const color=value=>new T.Color(value);

function shell(rings,segments=16){
  const vertices=[],indices=[];
  for(const [y,x,z,rx,rz] of rings)for(let sides=0;sides<segments;sides++){
    const a=sides*2*Math.PI/segments;
    vertices.push(x+rx*Math.cos(a),y,z+rz*Math.sin(a));
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){
    const a=i*segments+j,b=i*segments+(j+1)%segments;
    indices.push(a,a+segments,b,a+segments,b+segments,b);
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  mesh.setIndex(indices);mesh.computeVertexNormals();
  return mesh;
}
function seam(points,radius=.008){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return new T.TubeGeometry(path,Math.max(4,points.length*2),radius,5,false);
}
function baked(parent,build,material=cloth){
  const pieces=[];
  const add=(geometry,c,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,angle=0,temporary=false)=>{
    pieces.push({geometry,c,x,y,z,sx,sy,sz,angle,temporary});
  };
  build(add);
  const position=[],normal=[],colors=[],indices=[];
  const transform=new T.Object3D(), matrix=new T.Matrix3(), p=new T.Vector3(),n=new T.Vector3();
  for(const {geometry,c,x,y,z,sx,sy,sz,angle,temporary} of pieces){
    transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.rotation.y=angle;transform.updateMatrix();
    matrix.getNormalMatrix(transform.matrix);
    const start=position.length/3, a=geometry.attributes.position,b=geometry.attributes.normal,tint=color(c);
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(transform.matrix);
      n.fromBufferAttribute(b,i).applyNormalMatrix(matrix);
      position.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);colors.push(tint.r,tint.g,tint.b);
    }
    const idx=geometry.index;
    for(let i=0;i<(idx?idx.count:a.count);i++)indices.push(start+(idx?idx.getX(i):i));
    if(temporary)geometry.dispose();
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices);
  const mesh=new T.Mesh(geometry,material);parent.add(mesh);
  return mesh;
}
function tailoring(add,rings,c){
  add(shell(rings),c,0,0,0,1,1,1,0,true);
}
function stitch(add,points,c,width){
  add(seam(points,width),c,0,0,0,1,1,1,0,true);
}
function attach(parent,x,y,z){
  const joint=new T.Group();joint.position.set(x,y,z);parent.add(joint);return joint;
}

export function skier(scene,d,board){
  const kit=d.kit,root=attach(scene,0,0,0),body=attach(root,0,.06,0),equipment=attach(root,0,0,0);
  const jacket=kit.color, pants=kit.pants, helmet=kit.helmet, accent=kit.accent??0xf6e6c6, skin=kit.skin??0xbb7d5f;
  const panel=color(jacket).multiplyScalar(.69), textile=color(jacket).lerp(color(0xd8eff3),.19);
  const goggles=kit.goggles??color(helmet).lerp(color(0x418fae),.7);
  const hair=kit.hair??0x3a2720;
  root.scale.set(kit.build??1,kit.height??1,kit.height??1);
  const rig=attach(body,0,.90,0),torso=attach(rig,0,0,0),head=attach(torso,0,.58,.035);
  const limbs=[],boots=[];
  baked(torso,add=>{
    tailoring(add,[
      [-.085,0,0,.135,.101],[-.052,0,0,.204,.128],[.041,0,.006,.207,.142],[.158,0,.003,.198,.126],
      [.294,0,.014,.235,.141],[.418,0,.019,.249,.15],[.488,0,.026,.186,.121],[.525,0,.036,.10,.079],
      [.559,0,.04,.089,.073],[.56,0,.04,.005,.005]
    ],jacket);
    tailoring(add,[[.436,0,.021,.123,.114],[.49,0,.028,.113,.105],[.554,0,.035,.094,.079],[.567,0,.044,.086,.073]],panel);
    tailoring(add,[[-.064,0,0,.195,.125],[-.047,0,0,.209,.132],[-.021,0,.003,.208,.137]],panel);
    add(oval,rubber,0,.534,.019,.091,.11,.08);
    add(oval,panel,0,.38,-.108,.14,.12,.061);
    add(oval,textile,0,.415,-.143,.119,.052,.025);
    stitch(add,[[0,-.041,.133],[0,.12,.131],[0,.28,.155],[0,.45,.144]],zipper,.0068);
    stitch(add,[[0,.013,-.135],[0,.23,-.119],[0,.365,-.134]],panel,.007);
    for(const dir of [-1,1]){
      stitch(add,[[dir*.15,.04,.095],[dir*.128,.13,.109],[dir*.11,.177,.114]],panel,.011);
      stitch(add,[[dir*.169,.186,-.091],[dir*.163,.32,-.1],[dir*.153,.455,-.089]],textile,.010);
      add(cube,accent,dir*.14,.345,-.116,.037,.068,.017);
    }
  });
  baked(head,add=>{
    if(kit.hairStyle==='braid'||kit.hairStyle==='tail'){
      const braid=kit.hairStyle==='braid';
      for(let i=0;i<5;i++)add(oval,hair,braid?(i%2?.018:-.018):0,.069-i*.049,-.083-i*.024,
        braid?.036:.052,.062,braid?.030:.045);
      add(oval,accent,0,.074,-.084,.055,.021,.044);
    }else if(kit.hairStyle==='curls'){
      for(let i=0;i<7;i++)add(oval,hair,(i-3)*.033,.061+(i%2)*.025,-.054+Math.abs(i-3)*.013,.036,.048,.045);
    }else add(oval,hair,0,.074,-.044,.10,.045,.072);
    add(oval,skin,0,.108,.038,.102,.136,.111);
    add(oval,skin,0,.080,.086,.075,.091,.077);
    add(oval,skin,0,.114,.145,.028,.032,.026);
    add(oval,kit.beard?hair:rubber,0,.034,.078,.092,.069,.083);
    add(oval,rubber,0,.126,.038,.129,.114,.121);
    add(oval,helmet,0,.184,.023,.131,.126,.134);
    add(oval,accent,0,.253,.001,.030,.055,.130);
    add(oval,rubber,0,.145,.045,.134,.034,.124);
    for(const dir of [-1,1]){
      add(oval,helmet,dir*.118,.112,.032,.027,.059,.046);
      add(oval,panel,dir*.122,.164,-.009,.013,.024,.021);
      add(oval,skin,dir*.092,.090,.079,.019,.04,.027);
      if(kit.beard)add(oval,hair,dir*.074,.068,.106,.022,.05,.024);
      add(cube,rubber,dir*.080,.229,.101,.017,.024,.059);
    }
    add(oval,rubber,0,.146,.119,.11,.053,.054);
    add(oval,goggles,0,.150,.142,.103,.044,.039);
    add(oval,goggles,0,.145,-.079,.129,.017,.024);
    add(oval,0xc0eaf8,-.028,.168,.168,.051,.011,.007);
  },finish);
  baked(rig,add=>{
    add(oval,pants,0,-.032,-.009,.196,.146,.134);
    add(oval,rubber,0,.018,.052,.196,.036,.107);
  });
  for(const side of [-1,1]){
    const hip=attach(rig,side*.112,-.055,0),knee=attach(hip,0,-.399,0);
    const shoulder=attach(torso,side*.213,.405,.005),elbow=attach(shoulder,0,-.284,0);
    const boot=attach(equipment,0,.067,0);
    limbs.push({side,hip,knee,shoulder,elbow});boots.push(boot);
    baked(hip,add=>{
      tailoring(add,[[-.411,0,0,.048,.048],[-.388,0,.006,.079,.078],[-.31,0,.018,.09,.092],
        [-.19,side*.005,.008,.102,.096],[-.072,0,0,.105,.106],[.03,0,0,.098,.101],[.085,0,0,.007,.006]],pants);
      add(oval,color(pants).multiplyScalar(.73),0,-.266,.072,.077,.113,.031);
      stitch(add,[[side*.086,-.36,0],[side*.1,-.20,.006],[side*.096,-.068,0]],color(pants).lerp(color(accent),.36),.005);
    });
    baked(knee,add=>{
      tailoring(add,[[-.42,0,0,.05,.058],[-.393,0,0,.071,.071],[-.342,0,-.004,.077,.076],
        [-.221,0,-.011,.078,.082],[-.09,0,0,.077,.083],[.012,0,.009,.08,.08],[.062,0,0,.005,.005]],pants);
      add(oval,color(pants).multiplyScalar(.73),0,-.019,.063,.078,.091,.039);
      stitch(add,[[side*.069,-.378,.015],[side*.079,-.26,.012],[side*.076,-.10,.026]],panel,.006);
    });
    baked(shoulder,add=>{
      tailoring(add,[[-.304,0,.007,.048,.048],[-.285,0,.003,.066,.065],[-.183,0,.005,.074,.077],
        [-.071,0,.012,.09,.096],[.026,0,.006,.088,.084],[.072,0,0,.005,.004]],jacket);
      add(oval,panel,side*.039,-.055,-.015,.064,.094,.089);
      add(oval,accent,side*.092,-.069,-.004,.009,.037,.031);
    });
    baked(elbow,add=>{
      tailoring(add,[[-.252,0,0,.04,.046],[-.236,0,0,.052,.058],[-.155,0,.002,.060,.064],
        [-.05,0,.009,.063,.067],[.023,0,.007,.065,.060],[.059,0,0,.004,.004]],jacket);
      add(oval,panel,0,-.224,.004,.053,.034,.06);
      add(oval,rubber,0,-.281,.012,.052,.073,.053);
      add(oval,black,-side*.042,-.277,.026,.026,.036,.041);
      add(oval,accent,0,-.264,-.037,.035,.019,.009);
      if(!board){
        // Poles are inclined behind the hands in the tucked pose.
        stitch(add,[[0,-.26,.034],[0,-.55,-.094],[side*.012,-.99,-.48]],0xbecdd3,.012);
        add(oval,rubber,side*.012,-.942,-.44,.05,.014,.046);
        add(oval,accent,0,-.352,-.01,.021,.064,.027);
      }
    });
    baked(boot,add=>{
      add(oval,rubber,0,.058,.048,.092,.05,.168);
      add(oval,black,0,.089,.047,.085,.064,.151);
      add(oval,black,0,.157,-.025,.071,.105,.085);
      add(oval,board?panel:helmet,0,.137,.064,.07,.040,.082);
      for(const z of [.02,.089])add(cube,board?zipper:accent,.003,.154,z,.109,.024,.029);
      add(cube,rubber,0,.036,-.007,.143,.047,.165);
    });
  }
  const gear=board?deck():ski();
  baked(equipment,add=>{
    if(board){
      add(gear,accent,0,.057,0);
      add(gear,kit.color,0,.06,0,.924,.83,.98);
    }else for(const side of [-1,1]){
      add(gear,helmet,side*.156,.046,0);
      add(gear,kit.color,side*.156,.065,0,.80,.52,.985);
      add(cube,black,side*.156,.078,0,.093,.051,.282);
    }
  },finish);
  const print=typeof document!=='undefined'?new T.CanvasTexture(designArt(board,kit.design??0)):null;
  if(print){
    print.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshPhongMaterial({map:print,shininess:22,specular:0x33404c});
    const geometry=gear.clone();
    const xyz=geometry.attributes.position,uv=geometry.attributes.uv;
    for(let i=0;i<xyz.count;i++){
      uv.setXY(i,.5+xyz.getX(i)/(board?.47:.19),.5+xyz.getZ(i)/2.07);
    }
    for(const x of board?[0]:[-.156,.156])piece(equipment,geometry,material,x,.071,0);
  }
  const shield=piece(root,new T.SphereGeometry(1,16,12),
    new T.MeshBasicMaterial({color:0x6adbfc,transparent:true,opacity:.22,wireframe:true,depthWrite:false}),0,.93,0,.68,1.1,.68);
  shield.visible=false;
  root.traverse(o=>{if(o.isMesh&&o!==shield)o.castShadow=true;});

  let t=0,tuck=0;
  function animate(dt,{speed=0,lean=0,hit=0,air=0,grab=0,brake=0,countdown=false}={}){
    t+=dt;
    tuck=lerp(tuck,clamp(speed/43,0,1)*(1-brake*.69),1-Math.exp(-dt*9));
    const crouch=.15+tuck*.35+Math.min(.22,air*.08)+(grab?.15:0);
    const rhythm=Math.sin(t*(countdown?3.5:5.8)+d.i*.91);
    rig.position.set(-lean*.054,.99-crouch*.49+rhythm*.012,crouch*.12);
    torso.rotation.x=.12+crouch*(board?.41:1.04)+hit*.14;
    torso.rotation.z=lean*(board?.20:.13);
    torso.rotation.y=board?-.19-lean*.2:lean*.091;
    head.rotation.x=-torso.rotation.x*.59;
    head.rotation.y=(board?.68:0)+lean*.28;
    for(const [i,{side,hip,knee,shoulder,elbow}] of limbs.entries()){
      const ankleZ=0;
      const hipZ=rig.position.z;
      const ankleY=.188;
      const vertical=rig.position.y+hip.position.y-ankleY;
      if(board)hip.position.x=side*.18;
      const distance=clamp(Math.hypot(vertical,ankleZ-hipZ),.28,.808);
      const thigh=.399,shin=.418;
      const angle=Math.atan2(hipZ-ankleZ,vertical);
      hip.rotation.x=angle-Math.acos(clamp((thigh**2+distance**2-shin**2)/(2*thigh*distance),-1,1));
      knee.rotation.x=Math.PI-Math.acos(clamp((thigh**2+shin**2-distance**2)/(2*thigh*shin),-1,1));
      hip.rotation.z=board?side*.17:side*.046;
      shoulder.rotation.x=board?-.28+side*lean*.42:-(.46+tuck*.48)+side*rhythm*.066;
      shoulder.rotation.z=side*(board?.58+Math.min(.4,air*.16):.36+Math.abs(lean)*.26);
      elbow.rotation.x=-(.41+tuck*.51)-(grab?.47:0);
      if(board){
        boots[i].position.set(0,.067,side*.29);boots[i].rotation.y=-Math.PI*.52+side*.22;
      }else boots[i].position.set(side*.156,.066,0);
    }
  }
  animate(1,{});
  return {root,body,equipment,shield,animate,dispose(){print?.dispose();}};
}
