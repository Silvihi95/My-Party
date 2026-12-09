import {winterGame,winterSettings} from './winter.js';
export const settings=winterSettings(false);
export const music=1;
export const help=[
 'In Slalom und Riesenslalom fährst du zwischen die gleichfarbigen Torstangen. Ein ausgelassenes Tor kostet drei beziehungsweise vier Sekunden. In der Abfahrt sind die Tore breiter und die Strecken schneller.',
 'Lenke mit Links/Rechts, geh mit Hoch in die Hocke, bremse mit Runter und springe mit Eingabe. Mehrspieler-Tasten sind WASD/Leertaste, IJKL/O und TFGH/Y. Gamepad: Stick, Trigger und A/Kreuz. Touch: Tasten im Bildausschnitt.',
 'Pulver bremst stärker und Hartschnee gibt weniger Halt. Der Alpenpokal kombiniert Slalom, Riesenslalom und Abfahrt. Die Rangliste verteilt Meisterschaftspunkte und Medaillen.'
];
export const create=options=>winterGame(false,options);
