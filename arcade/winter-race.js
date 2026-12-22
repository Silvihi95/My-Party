import {winterGame,winterSettings,winterSetup,winterHelp} from './winter.js';
import {createSchladming} from './schladming.js';
import {runs} from './schladming-routes.js';

const isArcade=c=>c.experience==='arcade';
export const settings=[
  {name:'experience',label:'Spielmodus',values:[
    ['explore','Frei erkunden'],['race','Einzelrennen'],['time','Zeitrennen'],
    ['long','Langstrecke'],['tour','4-Berge-Wettbewerb'],['arcade','Arcade · Splitscreen']
  ]},
  ...winterSettings(false,true).map(setting=>{
    if(['piste','kit','players','chaos','weather'].includes(setting.name))return {...setting,when:isArcade};
    if(setting.name==='level')return {...setting,when:c=>isArcade(c)||['race','long','tour'].includes(c.experience)};
    return setting;
  }),
  {name:'alpineStart',label:'Einstieg',values:[
    ['hochalm','Hochalm · Reiteralm'],['hochwurzen','Hochwurzenhütte'],['planai','Planai-Bergstation'],['kaibling','Hauser Kaibling']
  ],when:c=>c.experience==='explore'},
  {name:'alpineRun',label:'Rennstrecke',values:runs.map(r=>[r.id,r.title]),when:c=>['race','time'].includes(c.experience)},
  {name:'alpineDay',label:'Tageszeit',values:[['morning','Morgen'],['noon','Mittag'],['dusk','Abend']],initial:'noon',when:c=>!isArcade(c)},
  {name:'alpineWeather',label:'Wetter',values:[['sun','Sonne'],['snow','Schneefall'],['ice','Hartschnee']],when:c=>!isArcade(c)},
  {name:'alpineAssist',label:'Tempo-Hilfe',values:[['0','Aus'],['1','Sanftes Abbremsen']],when:c=>!isArcade(c)},
  {name:'alpineTravel',label:'Schnellreise',values:[['0','Aus'],['1','Zu entdeckten Stationen']],when:c=>c.experience==='explore'}
];
export const setupMenu=winterSetup('winterrace');
export const music=2;
export const help=[
  'Frei erkunden startet an der Hochalm. Mit ↑ oder rechtem Trigger schiebst du dich an oder gehst in die Hocke. Mit Links/Rechts wechselst du selbst die Kante. Mit ↓ oder linkem Trigger kannst du vollständig anhalten.',
  'M öffnet den Pistenplan. E oder die Grab-Taste steigt an der Station ein oder öffnet den Aufenthalt an einer Hütte. Auf Touch erscheinen passende Schaltflächen, sobald du langsam genug bist.',
  'In Zeit- und Einzelrennen weisen Kontrollpunkte zur Ziellinie. Unter Arcade · Splitscreen spielst du die kurzen Rennen mit bis zu vier Personen.',
  ...winterHelp
];
export const create=options=>options.config.experience==='arcade'?
  winterGame(false,{...options,config:{...options.config,mixed:'1',discipline:'downhill',mode:'duel'}}):createSchladming(options);
