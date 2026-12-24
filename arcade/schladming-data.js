export const area={lat:47.389,lon:13.681,mx:75430,mz:111170,x:-13824,z:-14976,step:36,cols:769,rows:705};
export const terrainTile=1152;
export const mountains=[
  {id:'reiteralm',name:'Reiteralm',x:-6500,z:3340},
  {id:'hochwurzen',name:'Hochwurzen',x:-3150,z:3200},
  {id:'planai',name:'Planai',x:3270,z:1790},
  {id:'kaibling',name:'Hauser Kaibling',x:7345,z:1690}
];
export const grades={
  novice:{name:'Übung',color:'#73e5b4',width:10},
  easy:{name:'Blau',color:'#49bdff',width:14},
  intermediate:{name:'Rot',color:'#fc795d',width:14},
  advanced:{name:'Schwarz',color:'#a698ed',width:11},
  expert:{name:'Schwarz',color:'#a698ed',width:11},
  freeride:{name:'Skiroute',color:'#efa353',width:9},
  unknown:{name:'Ohne Einstufung',color:'#d2dbe4',width:10}
};
export const liftTypes={gondola:'Gondelbahn',cable_car:'Seilbahn',chair_lift:'Sessellift',mixed_lift:'Kombibahn',
  drag_lift:'Schlepplift','t-bar':'Schlepplift',platter:'Tellerlift',rope_tow:'Seillift',magic_carpet:'Förderband'};

export const geo=(lat,lon)=>[(lon-area.lon)*area.mx,(area.lat-lat)*area.mz];
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
export function heightSampler(grid){
  return (x,z)=>{
    const u=clamp((x-area.x)/area.step,0,area.cols-1.00001);
    const v=clamp((z-area.z)/area.step,0,area.rows-1.00001);
    const a=Math.floor(u),b=Math.floor(v),t=u-a,s=v-b,i=b*area.cols+a;
    if(t+s<=1)return grid[i]*(1-t-s)+grid[i+1]*t+grid[i+area.cols]*s;
    return grid[i+area.cols+1]*(t+s-1)+grid[i+area.cols]*(1-t)+grid[i+1]*(1-s);
  };
}

export function line(points){
  const marks=[0];
  for(let i=1;i<points.length;i++)marks.push(marks[i-1]+dist(...points[i-1],...points[i]));
  const length=marks.at(-1);
  function at(s){
    const target=clamp(s,0,length);
    let low=1,high=marks.length-1;
    while(low<high){const mid=(low+high)>>1;if(marks[mid]<target)low=mid+1;else high=mid;}
    const [x,z]=points[low-1], [xx,zz]=points[low], leg=marks[low]-marks[low-1];
    const t=(target-marks[low-1])/Math.max(.001,leg);
    return {x:x+(xx-x)*t,z:z+(zz-z)*t,yaw:Math.atan2(xx-x,zz-z)};
  }
  return {points,marks,length,at};
}

export function project(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1], square=dx*dx+dz*dz;
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/Math.max(.0001,square),0,1);
  const px=a[0]+dx*t,pz=a[1]+dz*t;
  return {x:px,z:pz,t,dist2:(px-x)**2+(pz-z)**2};
}

export function nearestLine(route,x,z,withinFrom=0,withinTo=Infinity){
  let best={dist2:Infinity,s:0};
  for(let i=1;i<route.points.length;i++){
    if(route.marks[i]<withinFrom||route.marks[i-1]>withinTo)continue;
    const match=project(x,z,route.points[i-1],route.points[i]);
    if(match.dist2<best.dist2)best={...match,s:route.marks[i-1]+match.t*(route.marks[i]-route.marks[i-1])};
  }
  return best;
}

function pisteIndex(pistes){
  const width=150,cells=new Map(),key=(x,z)=>Math.floor(x/width)+':'+Math.floor(z/width);
  for(const piste of pistes){
    for(let i=1;i<piste.points.length;i++){
      const a=piste.points[i-1],b=piste.points[i],border=(grades[piste.grade]||grades.unknown).width+14;
      for(let x=Math.floor((Math.min(a[0],b[0])-border)/width);x<=Math.floor((Math.max(a[0],b[0])+border)/width);x++){
        for(let z=Math.floor((Math.min(a[1],b[1])-border)/width);z<=Math.floor((Math.max(a[1],b[1])+border)/width);z++){
          const cell=x+':'+z;
          if(!cells.has(cell))cells.set(cell,[]);
          cells.get(cell).push({a,b,piste});
        }
      }
    }
  }
  const nearest=(x,z)=>{
    let best=null, nearest=Infinity;
    for(const {a,b,piste} of cells.get(key(x,z))||[]){
      const dx=b[0]-a[0],dz=b[1]-a[1], t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
      const d=(x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2;
      if(d<nearest){nearest=d;best=piste;}
    }
    return best?{piste:best,distance:Math.sqrt(nearest)}:null;
  };
  const around=(x,z)=>[...new Set((cells.get(key(x,z))||[]).map(segment=>segment.piste))];
  return {nearest,around};
}

export function makeAtlas(raw,grid){
  const height=heightSampler(grid), {nearest:nearPiste,around:pistesAround}=pisteIndex(raw.pistes);
  const stations=[];
  const lifts=raw.lifts.map(feature=>{
    const points=feature.points,first=points[0],last=points.at(-1);
    const path=line(height(...first)<height(...last)?points:[...points].reverse());
    const lift={...feature,path,stops:[0,path.length]};
    for(const [end,index] of [['tal',0],['berg',1]]){
      const p=path.at(lift.stops[index]);
      stations.push({...p,id:lift.id+'-'+end,lift,index,name:lift.name+' · '+(index?'Bergstation':'Talstation')});
    }
    return lift;
  });
  const starts=raw.starts;
  const region=(x,z)=>mountains.reduce((best,m)=>dist(m.x,m.z,x,z)<dist(best.x,best.z,x,z)?m:best,mountains[0]);
  const surface=(x,z)=>{
    const piste=nearPiste(x,z);
    if(piste&&piste.distance<(grades[piste.piste.grade]||grades.unknown).width)return 'piste';
    if(height(x,z)<825)return 'tal';
    return height(x,z)<1450?'wald':'pulver';
  };
  return {...raw,lifts,stations,starts,height,surface,nearPiste,pistesAround,region};
}

let pending;
export function loadAtlas(){
  if(!pending){
    const root=new URL('../assets/schladming/',import.meta.url);
    const read=async(name,type)=>{
      const response=await fetch(new URL(name,root));
      if(!response.ok)throw Error('Fehlende Schladming-Spieldaten');
      return response[type]();
    };
    pending=Promise.all([read('geografie.json','json'),read('hoehen.bin','arrayBuffer')]).then(([raw,buffer])=>{
      if(buffer.byteLength!==area.cols*area.rows*2)throw Error('Unvollständiges Höhenraster');
      return makeAtlas(raw,new Uint16Array(buffer));
    }).catch(error=>{pending=null;throw error;});
  }
  return pending;
}
