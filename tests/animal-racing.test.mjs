import test from 'node:test';
import assert from 'node:assert/strict';
import {animals,raceCast} from '../arcade/animals.js';
import {screenTilt,steerForTilt,motionSteering} from '../arcade/motion.js';
import {driverAt,drive,controlsAI,karts} from '../arcade/kart-physics.js';
import {circuits,trackFor} from '../arcade/kart-track.js';
import {animalKart} from '../arcade/animal-models.js';
import {T} from '../arcade/world.js';
import {commentaryDeck} from '../arcade/commentary.js';

const approx=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} vs. ${b}`);
test('Neigung relativ zur Anzeige in Hochformat und beiden Querformaten',()=>{
  approx(screenTilt(0,20,0),20);
  approx(screenTilt(0,20,180),-20);
  approx(screenTilt(-20,0,90),20);
  approx(screenTilt(20,0,270),20);
  approx(screenTilt(20,0,90),-20);
  approx(screenTilt(0,30,270),0);
  assert.ok(screenTilt(72,40,0)>10);
  assert.equal(screenTilt(null,6,0),null);
  assert.equal(screenTilt(0,undefined,90),null);
});

test('Totzone, Kalibrierung, Empfindlichkeit, gleichmäßige Lenkung und Kappung',()=>{
  assert.equal(steerForTilt(9,8,1,4),0);
  approx(steerForTilt(80,0,1,4),1);
  approx(steerForTilt(-58,0,1,4),-1);
  assert.ok(steerForTilt(14,0,1.5,4)>steerForTilt(14,0,.65,4));
  assert.ok(steerForTilt(14,0,1,4)>steerForTilt(14,0,1,10));
  assert.ok(steerForTilt(11,0,1,4)>steerForTilt(10,0,1,4));
});

test('Berechtigungsablehnung, fehlende Sensorwerte und verspätete Freigabe bleiben bedienbar',async()=>{
  for(const scenario of ['denied','missing','closed','unsupported']){
    const env=new EventTarget(),orientation=new EventTarget(),states=[];
    Object.assign(orientation,{angle:0});
    let resolve,timer;
    Object.assign(env,{screen:{orientation},isSecureContext:true,
      DeviceOrientationEvent:scenario==='unsupported'?undefined:{requestPermission:()=>new Promise(r=>resolve=r)},
      setTimeout:fn=>{timer=fn;return 1;},clearTimeout:()=>{timer=null;}});
    const motion=motionSteering({sensitivity:1,deadzone:4,announce:s=>states.push(s),env});
    const enable=motion.enable();
    if(scenario==='closed')motion.close();
    if(resolve)resolve(scenario==='denied'?'denied':'granted');
    await enable;
    if(scenario==='missing')timer();
    assert.equal(states.at(-1),scenario==='closed'?'permission':scenario);
    assert.equal(motion.steer(.1),0);
    motion.close();
  }
});

test('Kalibriert beim ersten Sensorwert und nach Bildschirmausrichtung ohne Lenksprung',async()=>{
  const env=new EventTarget(),orientation=Object.assign(new EventTarget(),{angle:90});
  Object.assign(env,{isSecureContext:true,DeviceOrientationEvent:{},screen:{orientation},setTimeout,clearTimeout});
  const states=[],motion=motionSteering({sensitivity:1,deadzone:4,announce:s=>states.push(s),env});
  const send=(beta,gamma)=>env.dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma}));
  await motion.enable();
  try{
    send(-8,0);assert.equal(motion.steer(.06),0);
    send(-24,0);
    const movement=motion.steer(.016);
    assert.ok(movement>0&&movement<.18);
    assert.ok(motion.steer(.2)>movement);
    assert.ok(motion.center());assert.equal(motion.steer(.016),0);
    orientation.angle=270;orientation.dispatchEvent(new Event('change'));
    assert.equal(motion.steer(.1),0);
    send(13,0);assert.equal(motion.steer(.1),0);
    send(29,0);assert.ok(motion.steer(.06)>0);
    assert.deepEqual(states,['permission','waiting','ready','waiting','ready']);
  }finally{motion.close();}
});

test('Elf Figuren haben eigene Fahrzeugmodelle und klassische Karts bleiben wählbar',()=>{
  assert.equal(new Set(animals.map(a=>a.id)).size,11);
  assert.ok(animals.some(a=>a.name==='Mario')&&animals.some(a=>a.name==='Luigi'));
  for(const animal of animals){
    const scene=new T.Scene(),view=animalKart(scene,animal);
    let meshCount=0;
    view.root.traverse(object=>{if(object.isMesh)meshCount++;});
    assert.ok(meshCount>20&&meshCount<100,animal.name+': '+meshCount);
    assert.ok(view.head.position.y>0);
    const before=view.head.rotation.y;
    view.animate(.4,{speed:20,lean:.8,hit:.5});
    assert.notEqual(view.head.rotation.y,before);
    assert.equal(raceCast(animal.id,6,karts)[0],animal);
    assert.equal(new Set(raceCast(animal.id,6,karts)).size,6);
  }
  for(let i=0;i<4;i++)assert.equal(raceCast(String(i),6,karts)[0],karts[i]);
});

test('Tierkarts bleiben über alle sechs Kurse vergleichbar und die Fahrprofile sind individuell',()=>{
  const dt=1/120,timings=[];
  for(const circuit of circuits){
    const track=trackFor(circuit);
    const runs=animals.map(animal=>{
      const driver=driverAt(0,animal,null);
      let clock=0;
      while(driver.progress<track.length*2&&clock<100){drive(driver,controlsAI(driver,track,1,clock),track,dt);clock+=dt;}
      assert.ok(driver.progress>=track.length*2,circuit.name+' · '+animal.name);
      return clock;
    });
    const slow=Math.max(...runs),fast=Math.min(...runs);
    assert.ok(slow/fast<=1.23,circuit.name+': '+slow/fast);
    timings.push(slow/fast);
  }
  assert.ok(new Set(animals.map(a=>[a.power,a.top,a.turn,a.grip].join('/'))).size===animals.length);
  assert.ok(Math.max(...timings)>1.03);
});

test('Die Tieransagen nennen die tatsächliche Figur und lassen die vorhandenen Sprachdateien erreichbar',()=>{
  const deck=commentaryDeck('kart',()=>.01);
  const animal=animals.find(a=>a.id==='pixel');
  assert.match(deck('animalLap',animal).text,/Pixel/);
  assert.equal(deck('start').file,'kart-start.mp3');
});
