import {winterGame,winterSettings,winterShowcase} from './winter.js';
export const settings=winterSettings(true);
export const showcase=winterShowcase(true);
export const music=2;
export const help=[
 'Das Board baut die Kante langsamer auf als Ski. Gib vor der Kurve Gegendruck, bevor du zu weit rutschst. Snowboardcross führt gegen ein Feld. Bei Abfahrt zählt die Zeit, im Freestyle die Punkte, im Freeride übst du ohne Gegner.',
 'Pfeile lenken, bremsen und beschleunigen. Eingabe springt. Lenken in der Luft dreht das Board, / beschleunigt Drehungen. Halte die rechte Umschalttaste für einen Grab oder auf einem Rail. Lande möglichst gerade, um die Kombo fortzusetzen.',
 'Mitspieler: WASD mit Leertaste, Shift und Q, IJKL mit O, U und P, TFGH mit Y, R und V. Gamepad: Stick, Trigger, A/Kreuz für Sprung, X/Quadrat für Grab, B/Kreis für schnelle Drehung. Touch: Tasten im eigenen Bildausschnitt.',
 'Optionaler Arcade-Chaos-Modus: Winterboxen einsammeln. Person 1 wirft mit Punkt nach vorn und mit Komma nach hinten. Weitere Tastensätze sind Z/X, N/M und B/C. Am Gamepad R1/L1, auf Touch ◆↑ und ◆↓.',
 'Mit Neigungslenkung steuert Person 1 durch Kippen des Smartphones. Halte es in Spielposition und tippe bei Bedarf auf Kalibrieren. Die Tasten für Sprünge, Tricks und Items bleiben bedienbar.'
];
export const create=options=>winterGame(true,options);
