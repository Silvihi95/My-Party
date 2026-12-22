import {winterGame,winterSettings,winterSetup,winterHelp} from './winter.js';
export const settings=winterSettings(false);
export const setupMenu=winterSetup('ski');
export const music=1;
export const help=[
  'Im Slalom und Riesenslalom musst du zwischen beiden Torstangen hindurch. Verpasste Tore geben drei beziehungsweise vier Sekunden Strafzeit. Der Alpenpokal kombiniert drei Disziplinen.',
  ...winterHelp
];
export const create=options=>winterGame(false,options);
