import {T,box} from './world.js';
import {flightHeight} from './race-items.js';
const palette={kart:0xb496f5,winter:0x8fe0f9};
function face(style){
  const sheet=document.createElement('canvas');sheet.width=64;sheet.height=64;
  const ink=sheet.getContext('2d');const colors=style==='winter'?['#5599e7','#313cac']:['#a174ea','#433289'];
  const grad=ink.createLinearGradient(0,0,64,64);grad.addColorStop(0,colors[0]);grad.addColorStop(1,colors[1]);
  ink.fillStyle=grad;ink.fillRect(0,0,64,64);
  ink.lineWidth=4;ink.strokeStyle=style==='winter'?'#9cf8f5':'#ffd78d';ink.strokeRect(3,3,58,58);
  ink.fillStyle='#fffae5';ink.font='900 48px Arial';ink.textAlign='center';ink.textBaseline='middle';ink.fillText('?',32,35);
  const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace;return texture;
}

export function itemGraphics(scene,system,at,style){
  const texture=face(style),shape=new T.Object3D(),color=new T.Color(),boxes=system.boxes;
  const sizes=[.27,.17,.12,.079,.047];
  const skin=new T.MeshLambertMaterial({map:texture,emissive:palette[style],emissiveIntensity:.19});
  const crates=new T.InstancedMesh(box(),skin,Math.max(1,boxes.length));crates.frustumCulled=false;scene.add(crates);
  crates.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const bullets=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xffffff}),24*sizes.length);
  bullets.instanceMatrix.setUsage(T.DynamicDrawUsage);bullets.frustumCulled=false;scene.add(bullets);
  const rings=new T.InstancedMesh(new T.TorusGeometry(1,.071,6,16).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff}),24);
  rings.instanceMatrix.setUsage(T.DynamicDrawUsage);rings.frustumCulled=false;scene.add(rings);
  function set(mesh,index,{x,y,z},radius,tint,flat=1,yaw=0){
    shape.rotation.set(0,yaw,0);shape.position.set(x,y,z);shape.scale.set(radius,radius*flat,radius);shape.updateMatrix();
    mesh.setMatrixAt(index,shape.matrix);if(tint)mesh.setColorAt(index,color.setHex(tint));
  }
  function flightPosition(shot,tail=0){
    const offset=Math.min(tail,shot.age);
    const point=at(shot.s-shot.velocity*offset,shot.x);
    point.y+=flightHeight(shot,shot.age-offset);
    return point;
  }
  return {
    draw(t){
      crates.count=boxes.length;
      boxes.forEach((box,i)=>{
        const p=at(box.s,box.x);p.y+=1.02+Math.sin(t*4.4+i*.7)*.21;
        set(crates,i,p,box.at>system.time?0:.93,null,1,t*1.7+i*.55);
      });
      let index=0;
      for(const shot of system.projectiles){
        if(shot.trap){set(bullets,index++,flightPosition(shot),1.08,shot.color,.067);continue;}
        sizes.forEach((size,i)=>set(bullets,index++,flightPosition(shot,i*.058),size,shot.color,.97));
      }
      bullets.count=index;rings.count=system.effects.length;
      system.effects.forEach((event,i)=>{const p=at(event.s,event.x);p.y+=event.kind==='block'?.52:.16;
        const tint=color.setHex(event.color).multiplyScalar(Math.max(.30,1-event.age*1.33)).getHex();
        set(rings,i,p,.36+event.age*(event.kind==='hit'?10:6.5),tint,1);});
      for(const mesh of [crates,bullets,rings]){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
    },dispose(){texture.dispose();}
  };
}
