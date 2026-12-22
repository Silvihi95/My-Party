import {dist,line,nearestLine,mountains} from './schladming-data.js';

export const runs=[
  {id:'finale', mountain:'reiteralm',title:'Hochalm & Finale Grande',refs:'2 · 2a · 4',grade:'intermediate',
    ways:[197541390,455044788,48041441]},
  {id:'gassel',mountain:'reiteralm',title:'Gasselhöhe bis Gleiming',refs:'1 · 1a',grade:'intermediate',
    ways:[197541414,197541351]},
  {id:'golden',mountain:'hochwurzen',title:'Hochwurzen bis Schladming West',refs:'33 · 37 · 38',grade:'intermediate',long:true,
    ways:[91414482,385256120,{id:1442980231,forward:true},1442980230,91486803,
      {id:91486806,forward:true,joinBeforeEnd:true},{id:204981038,forward:true}]},
  {id:'planai',mountain:'planai',title:'Planai · WM-Damenstrecke',refs:'2',grade:'intermediate',
    ways:[996236731,450680028,450680027,134583833]},
  {id:'herren',mountain:'planai',title:'Planai · WM-Herrenstrecke',refs:'1',grade:'advanced',
    ways:[1006302007,32679053,1469740350,32679057]},
  {id:'kaibling',mountain:'kaibling',title:'Hauser Kaibling · Osthang und Prenner',refs:'9a · 2 · 2a',grade:'advanced',
    ways:[198970296,32654807,32654784]}
];
export const tourIds=['finale','golden','planai','kaibling'];

export function eventsFor(atlas){
  const paths=new Map(atlas.pistes.map(p=>[p.id,p]));
  return runs.map(event=>{
    const points=[],connections=[];
    for(const entry of event.ways){
      const {id,forward=false,joinBeforeEnd=false}=typeof entry==='number'?{id:entry}:entry;
      const path=paths.get(id);
      if(!path)throw Error('Fehlender Pistenabschnitt '+id);
      let next=path.points;
      if(points.length){
        if(joinBeforeEnd){
          const track=line(points);
          const join=nearestLine(track,...next[0],track.length-225,track.length);
          if(join.dist2<22**2&&join.s<track.length-8){
            const last=track.marks.findIndex(distance=>distance>=join.s);
            points.splice(last,points.length-last,[join.x,join.z]);
          }
        }
        const prev=points.at(-1),first=next[0],last=next.at(-1);
        if(!forward&&dist(...prev,...last)<dist(...prev,...first))next=[...next].reverse();
        const projected=nearestLine(line(next),...prev);
        if((forward||projected.s<190)&&projected.s>8&&Math.sqrt(projected.dist2)<dist(...prev,...next[0])*.65){
          const track=line(next),p=track.at(projected.s);
          next=[[p.x,p.z],...next.filter((_,i)=>track.marks[i]>projected.s)];
        }
        const gap=dist(...prev,...next[0]);
        if(gap>7)connections.push([prev,next[0]]);
        if(gap<.15)next=next.slice(1);
      }
      points.push(...next);
    }
    const route=line(points);
    return {...event,...route,connections,region:mountains.find(m=>m.id===event.mountain)};
  });
}
