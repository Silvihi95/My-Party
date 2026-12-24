import {saved,store} from './core.js';
import {athletes} from './winter-physics.js';

export const types={
  ski:[
    ['Allround','Ausgewogenes Kurvenverhalten',1,1,1,1],
    ['Freestyle','Höhere Sprünge, weniger Kantenhalt',.94,1.14,1.04,1.04],
    ['Slalom','Schnelle Kantenwechsel, engere Schwünge',1.14,.91,1.18,1.09],
    ['Abfahrt','Weniger Luftwiderstand, längere Schwünge',.89,1,.86,.81]
  ],
  board:[
    ['All Mountain','Ausgewogen für wechselnden Schnee',1,1,1,1],
    ['Twin Tip','Höhere Sprünge, leichter zu drehen',.94,1.15,1.10,1.07],
    ['Carver','Mehr Kantenhalt, direkter Schwungeinstieg',1.16,.90,1.17,1.08],
    ['Freeride','Weniger Widerstand im Tiefschnee, weitere Bögen',.95,1.03,.86,.86]
  ]
};
export const apparel={
  color:['Jacke',[['Ozean',0x127c9b],['Kirschrot',0xc7354e],['Sonnenblume',0xffb52e],['Rosa',0xec82ab],['Tanne',0x188560],['Violett',0x7842ac],['Eis',0xf3f4ed],['Nacht',0x182940]]],
  pants:['Hose',[['Marine',0x243450],['Schwarz',0x161b23],['Kiesel',0x637284],['Frost',0xe8f2f6],['Bordeaux',0x922640],['Ocker',0xcd8832],['Petrol',0x167778],['Lavendel',0x9186c7]]],
  helmet:['Helm',[['Schnee',0xecefe9],['Kohle',0x263344],['Koralle',0xf06651],['Hellblau',0x7ad4f5],['Pistazie',0xafd279],['Gold',0xe5a63d],['Rosé',0xf792b9],['Violett',0x7355a6]]],
  goggles:['Skibrille',[['Eisblau',0x51b8e3],['Bernstein',0xff951d],['Polarlicht',0x61d6ac],['Rubin',0xdf4659],['Flieder',0xbb79d2],['Graphit',0x3c4659],['Silber',0xb7ccd9],['Pink',0xfb77b1]]]
};
const prints=[
  ['Polarlicht','#12495e','#70f5bd','aurora'],['Katzenpfote','#ff8ec0','#fff3f7','cat'],
  ['Gipfelwind','#315e8b','#e6fbff','peaks'],['Glut','#8c2339','#ffb04e','sun'],
  ['Koi','#183552','#fe6248','waves'],['Fjord','#167981','#aef6fe','cross'],
  ['Waldlinie','#18483e','#aed58a','fir'],['Nordstern','#182038','#f9d068','star'],
  ['Gletscher','#5590c2','#f1faff','crystal'],['Mohn','#ad284e','#f4e3ba','petals'],
  ['Tiefschnee','#55608d','#e3c4f7','circles'],['Hochspannung','#252932','#fcdf45','bolt'],
  ['Morgenrot','#ed8768','#fff3cf','peaks'],['Komet','#66378e','#fac6ed','star'],
  ['Eisvogel','#062947','#59d9dd','wings']
];
export const designs={board:prints, ski:[
  ['Spurwechsel','#132938','#60ddee','wings'],['Schuss','#d34835','#f8e394','bolt'],
  ['Kompass','#1f3850','#f5c46e','star'],['Alpenglühen','#dc6565','#ffdbb0','sun'],
  ['Gipfel','#30547c','#eafaff','peaks'],['Smaragd','#207055','#c9eda3','fir'],
  ['Kristall','#7263a6','#eef7ff','crystal'],['Schneeblume','#8a4060','#ffd6e5','petals'],
  ['Nordsee','#185f75','#87ecf3','waves'],['Zebra','#202938','#ede8da','cross']
]};
export const sportFor=board=>board?'board':'ski';
const validIndex=(value,count)=>Number.isInteger(+value)&&+value>=0&&+value<count?+value:0;
export function getOutfit(config={}){
  const old=saved('winter.outfit',{}),outfit={athlete:validIndex(old.athlete??config.athlete,athletes.length),
    sport:old.sport==='board'||old.sport==='ski'?old.sport:config.equipment||'ski'};
  for(const key of ['board','ski']){
    outfit[key]={model:validIndex(old[key]?.model??config.kit,types[key].length),
      design:validIndex(old[key]?.design,designs[key].length)};
  }
  for(const [key,[,choices]] of Object.entries(apparel)){
    if(choices.some(([,color])=>color===old[key]))outfit[key]=old[key];
  }
  return outfit;
}
export function saveOutfit(outfit){store('winter.outfit',outfit);}
export function customize(athlete,outfit,board){
  const sport=sportFor(board),{model,design}=outfit[sport];
  const [, , grip,pop,turn,drag]=types[sport][model];
  const kit={...athlete,grip,pop,turn,drag,model,design};
  for(const key of Object.keys(apparel))kit[key]=outfit[key]??athlete[key];
  return kit;
}
export function designArt(board,index){
  const set=designs[sportFor(board)], [name,base,accent,pattern]=set[index]||set[0];
  const canvas=document.createElement('canvas');
  canvas.width=board?160:72;canvas.height=640;
  const ctx=canvas.getContext('2d'),w=canvas.width;
  const grad=ctx.createLinearGradient(0,0,w,640);
  grad.addColorStop(0,base);grad.addColorStop(.63,base);grad.addColorStop(1,accent);
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,640);
  ctx.scale(w/160,1);
  function polygon(points,color){
    ctx.fillStyle=color;ctx.beginPath();
    for(const [i,[x,y]] of points.entries())i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    ctx.closePath();ctx.fill();
  }
  function dot(x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle=accent;ctx.lineWidth=4;
  for(let i=0;i<8;i++){
    const y=26+i*78;
    ctx.globalAlpha=.35;
    polygon([[0,y-18],[160,y+26],[160,y+34],[0,y-10]],accent);
    ctx.globalAlpha=1;
  }
  if(pattern==='cat'){
    const ink='#542446';
    for(const y of [55,565]){
      dot(85,y,13,accent);
      for(const [x,dy] of [[63,-14],[76,-24],[94,-24],[107,-14]])dot(x,y+dy,6,accent);
    }
    for(const y of [118,432]){
      ctx.save();ctx.translate(80,y);
      polygon([[-56,-19],[-52,-62],[-15,-37],[13,-37],[52,-62],[56,-19]],accent);
      for(const side of [-1,1])polygon([[side*45,-47],[side*26,-31],[side*44,-23]],'#eb729d');
      ctx.fillStyle=accent;ctx.beginPath();ctx.ellipse(0,1,57,44,0,0,Math.PI*2);ctx.fill();
      for(const side of [-1,1]){
        dot(side*23,-6,6,ink);dot(side*23-2,-8,2,'white');dot(side*38,9,7,'#ffb4bc');
        for(let i=0;i<2;i++)polygon([[side*34,14+i*6],[side*70,8+i*12],[side*34,16+i*6]],ink);
      }
      polygon([[-6,7],[6,7],[0,13]],ink);
      ctx.strokeStyle=ink;ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(-12,15);
      ctx.quadraticCurveTo(-7,24,0,13);ctx.quadraticCurveTo(7,24,12,15);ctx.stroke();ctx.restore();
    }
  }else{
    for(const y of [65,208,372,515]){
      ctx.save();ctx.translate(80,y);
      if(pattern==='peaks'||pattern==='fir'){
        const count=pattern==='fir'?4:2;
        for(let k=0;k<count;k++)polygon([[-76+k*9,55-k*13],[-12+k*5,-45-k*7],[75-k*7,55-k*13]],accent);
        polygon([[-6,-30],[3,12],[23,20],[9,39],[70,55]],base);
      }else if(pattern==='sun'||pattern==='circles'){
        dot(0,0,55,accent);dot(0,0,40,base);
        if(pattern==='sun')dot(0,0,29,accent);
        else{dot(-20,12,15,accent);dot(20,-12,15,accent);}
      }else if(pattern==='star'||pattern==='crystal'||pattern==='petals'){
        for(let n=0;n<8;n++){
          ctx.rotate(Math.PI/4);
          if(pattern==='petals'){ctx.fillStyle=accent;ctx.beginPath();ctx.ellipse(0,31,9,26,0,0,Math.PI*2);ctx.fill();}
          else polygon([[0,56],[8,12],[0,-3],[-8,12]],accent);
        }
        dot(0,0,8,base);
      }else if(pattern==='bolt')polygon([[19,-65],[-41,10],[-3,5],[-22,63],[43,-17],[7,-10]],accent);
      else if(pattern==='cross'||pattern==='wings'){
        for(const s of [-1,1])polygon([[0,0],[s*59,-53],[s*56,-21],[s*16,16],[s*59,53],[s*37,54]],accent);
      }else{
        for(let n=0;n<5;n++){
          ctx.beginPath();ctx.moveTo(-80,-47+n*18);ctx.bezierCurveTo(-18,10+n*18,16,-103+n*19,81,-31+n*18);ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  ctx.fillStyle=accent;ctx.font='bold 14px system-ui';ctx.textAlign='center';
  ctx.fillText(name.toUpperCase(),80,330,132);
  return canvas;
}
