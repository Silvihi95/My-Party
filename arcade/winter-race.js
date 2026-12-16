import {winterGame,winterSettings,winterShowcase} from './winter.js';
export const music=2;
export const settings=[{name:'equipment',label:'Deine Sportart',values:[['ski','Ski'],['board','Snowboard']]},...winterSettings(false).filter(x=>!['discipline','mode'].includes(x.name))];
export const showcase=winterShowcase(false);
export const help=['Ski und Snowboard treten gleichzeitig auf einer gemeinsamen Abfahrt an. Keine Torstrafen.','Lenke mit Joystick, Neigung oder Pfeilen. Gas für Tempo, Bremse für Kontrolle, Sprung für Hindernisse.','Bei mehreren Personen wechseln sich Ski und Board ab.'];
export const create=options=>winterGame(false,{...options,config:{...options.config,mixed:'1',discipline:'downhill',mode:'duel'}});
