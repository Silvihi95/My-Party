export const animals=[
  {id:'mario',name:'Mario',species:'Glückskatze',vehicle:'Schnurrkarton',style:'Ausgewogen',detail:'Dreifarbiges Fell, Klebeband und ein Karton mit Expressaufkleber.',
    fur:0xe79559,cream:0xffe6c6,ear:0xe4a496,color:0xdfa550,accent:0xe9655e,pants:0x564350,power:25.7,top:55.3,turn:1.99,grip:5.7},
  {id:'luigi',name:'Luigi',species:'Maskenkatze',vehicle:'Mondpaket',style:'Wendig',detail:'Lange Ohren, dunkle Pfoten und ein violetter Karton mit Mondmarke.',
    fur:0xc2aca3,cream:0xf9dfc5,ear:0xb180a3,color:0x8072b0,accent:0x8ddacb,pants:0x3f3c62,power:26.3,top:53.7,turn:2.13,grip:5.4},
  {id:'motte',name:'Motte',species:'Hund',vehicle:'Hütte auf Rädern',style:'Sicher in der Kurve',detail:'Schlappohren, Bretterdach und ein Knochen als Nummernschild.',
    fur:0x926043,cream:0xf0c69d,ear:0xbe8a70,color:0xb15b3e,accent:0xffbd76,pants:0x594047,power:25.8,top:54,turn:1.87,grip:6.7},
  {id:'knusper',name:'Knusper',species:'Hamster',vehicle:'Kugelblitz',style:'Schnelle Gerade',detail:'Eine transparente Rennkugel mit Lüftung, roten Bügeln und sehr vollen Backen.',
    fur:0xcf8d50,cream:0xffdead,ear:0xf3b5a4,color:0x56b5ce,accent:0xec7769,pants:0x2a667e,power:24,top:57.6,turn:1.89,grip:5.25},
  {id:'pio',name:'Pio',species:'Pinguin',vehicle:'Wannenflitzer',style:'Ruhiges Fahrwerk',detail:'Eine Emaillewanne mit Messinghahn und einer Stöpselkette am Heck.',
    fur:0x344351,cream:0xf7ebd8,ear:0xefa971,color:0x55a69f,accent:0xffae6b,pants:0x394b69,power:24.6,top:55.8,turn:1.93,grip:6.1},
  {id:'dotty',name:'Dotty',species:'Ente',vehicle:'Planschkreisel',style:'Leicht und flink',detail:'Gelber Schnabel, gepunkteter Schwimmring und zwei Paddel als Spoiler.',
    fur:0xffd36b,cream:0xffedb5,ear:0xf08963,color:0xe9a33c,accent:0x55bdb7,pants:0x466787,power:27,top:53.3,turn:2.08,grip:5.08},
  {id:'flitz',name:'Flitz',species:'Hase',vehicle:'Rennkarotte',style:'Kräftiger Antritt',detail:'Wippende Löffel, eine gerillte Karotte und ein Blattfächer am Heck.',
    fur:0xc6a48c,cream:0xf6decb,ear:0xe8a9b0,color:0xe47a44,accent:0x80b45d,pants:0x444f68,power:27.2,top:54,turn:2.04,grip:4.85},
  {id:'tilda',name:'Tilda',species:'Schildkröte',vehicle:'Panzer-Turbo',style:'Hohe Bodenhaftung',detail:'Ein getunter Panzer mit sechseckigen Schuppen und zwei blitzenden Auspuffrohren.',
    fur:0x7baa6c,cream:0xd9d498,ear:0xacca79,color:0x54876a,accent:0xe1bb58,pants:0x466649,power:24.5,top:55.2,turn:1.79,grip:7.05},
  {id:'rost',name:'Rost',species:'Fuchs',vehicle:'Waldexpress',style:'Gut im Drift',detail:'Ein ausgehöhlter Stamm mit Jahresringen, einem Astknubbel und flatternder Schwanzspitze.',
    fur:0xdc7850,cream:0xfce2bd,ear:0xefa797,color:0x986346,accent:0x8dbc74,pants:0x4c5860,power:25.3,top:55.5,turn:2.18,grip:4.72},
  {id:'bruno',name:'Bruno',species:'Bär',vehicle:'Honigtopf RS',style:'Stabil und gleichmäßig',detail:'Ein glasierter Topf mit Honigtropfen, Bienenplakette und dicken Gummireifen.',
    fur:0x966347,cream:0xedc795,ear:0xb68773,color:0xbe8a56,accent:0xe9a747,pants:0x535271,power:25.1,top:55.4,turn:1.83,grip:6.55},
  {id:'pixel',name:'Pixel',species:'Waschbär',vehicle:'Tonnen-Tuning',style:'Hohes Spitzentempo',detail:'Eine geriffelte Mülltonne mit schrägem Deckel, Rennstreifen und Ringelschwanz.',
    fur:0x8d959f,cream:0xe1ddd3,ear:0xb3a7af,color:0x839d9d,accent:0xf0ad71,pants:0x4a5368,power:24.2,top:57.8,turn:1.95,grip:4.95}
].map(animal=>({...animal,driver:animal.name,helmet:animal.accent}));

export const animalById=new Map(animals.map(animal=>[animal.id,animal]));
export const animalOptions=animals.map(animal=>[animal.id,animal.name+' · '+animal.species]);

export function raceCast(selected,count,classic=[]){
  const first=animalById.get(selected)||classic[selected]||animals[0];
  const index=animals.indexOf(first);
  const rest=animals.filter(animal=>animal!==first);
  const offset=index<0?0:index%rest.length;
  return [first,...rest.slice(offset),...rest.slice(0,offset)].slice(0,count);
}
