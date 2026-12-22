import {winterGame,winterSettings,winterSetup,winterHelp} from './winter.js';
export const settings=winterSettings(true);
export const setupMenu=winterSetup('snowboard');
export const music=2;
export const help=[
  'Snowboardcross ist ein Rennen gegen das Feld. Das Board setzt die Kante langsamer und gleitet auf der Geraden länger. Bremse vor engen Linien und gib früh Gegendruck.',
  'Im Freestyle und Freeride hältst du rechts Shift für Grabs und Rails. Lenken dreht das Board in der Luft, / beschleunigt die Drehung. Möglichst gerade landen, um die Kombo zu halten.',
  ...winterHelp
];
export const create=options=>winterGame(true,options);
