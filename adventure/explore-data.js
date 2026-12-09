const note = (id, name, area, pages) => ({id, name, area, kind: 'note', pages});
const stash = (id, name, area, text, item, options = {}) =>
  ({id, name, area, kind: 'stash', text, item, ...options});
const device = (id, name, area, type, settings) => ({id, name, area, kind: 'device', type, ...settings});
const door = (name, area, to, needs, locked) => ({name, area, kind: 'door', to, needs, locked});
const scene = (name, suffix, text, objects) => ({name, suffix, text, objects});

export const expeditions = {
  lab: {
    intro: 'Im aufgegebenen Institut rührt sich die Kühlanlage. Jemand hat den letzten Versuch nicht abgebrochen, sondern verborgen.',
    end: 'Hinter der Sicherheitsscheibe geht das Licht an. Die Anlagen arbeiten wieder getrennt. Das Archiv gibt seinen letzten Datensatz frei.',
    effect: 'machine', sources: [
      scene('Analytiklabor', '', 'Vom Glashaus zieht feuchte Luft durch die Fugen. Auf der Werkbank liegt eine frische Staubspur.', [
        stash('filter', 'Schublade am Labortisch', [43,67,13,16], 'Unter einem ausgeschnittenen Schaumstoff liegt eine Linse.', 'Saphirlinse', {furniture:'drawer'}),
        note('plates', 'Glasplatten am Fenster', [8,38,17,18], [
          'An den Kanten: Kiesel ≡, Flechte ◇, Tautropf ○, Bernstein ⬟. Die echten Aufnahmen sind ausgeblichen.',
          'Kiesel streut mehr als Tautropf, aber weniger als Bernstein. Flechte streut am wenigsten.'
        ]),
        device('case', 'Probenkoffer', [54,52,21,11], 'wheel', {faces:['≡','⬟','◇','○'], count:4, text:'Vier Rastzylinder. Unter dem Griff steht „Spektralreihe ↑“.', item:'Glasstreifen'}),
        note('log', 'Institutsmappe', [25,32,14,13], [
          'Dienstnotiz 06:12. „Die Pflanze ist nicht gefroren. Ich habe sie nur aus der normalen Schleife genommen.“',
          'Für die Nebenstrecke galt Zonenbetrieb. Die optische Linse sitzt vor dem Glasstreifen. Das Relaisgehäuse bekam einen isolierten Griff.'
        ]),
        device('reader', 'Spektralmikroskop', [16,55,14,15], 'socket', {needs:['optic'], use:'optic', item:'Belichtete Folie', text:'Zwei Nuten umfassen einen leeren optischen Rahmen.'}),
        door('Sicherheitsschleuse', [73,46,16,43], 1, 'reader', 'Der Foliensensor an der Wand ist dunkel.'),
        stash('tool', 'Seitenschrank', [91,47,15,23], 'Zwischen leeren Phiolen hängt ein kurzer isolierter Griff.', 'Isoliergriff', {furniture:'cabinet'}),
        stash('archivevial', 'Unteres Kühlfach', [91,72,16,19], 'Das Notarchiv hält einen Chip im Auswurffach bereit.', 'Archivchip', {furniture:'drawer', needs:['matrix']})
      ]),
      scene('Kühlzentrale', '-inner', 'Die große Kammer atmet in ungleichen Abständen. Das Protokoll am Rand hat jemand von Hand ergänzt.', [
        door('Schleuse zum Labor', [55,42,12,24], 0),
        note('pipeplan', 'Leitungsschema', [70,38,10,14], [
          {diagram:'board', cells:['Z','·','·','·','◇','·','·','·','A'], text:'Den Zulauf (Z) und den Ablauf (A) erhalten. Die Prüfzone ◇ muss im Kreis liegen.'},
          'Erst nach Süden. Danach zwischen den Richtungswechseln jeweils nur eine Kachel. Kein Abzweig am Rand.'
        ]),
        device('pipes', 'Ventilfeld', [24,31,29,25], 'route', {size:3, length:5, start:0, goal:8, needs:['reader'], text:'Die Kacheln leiten nur bei einer durchgehenden Spur. ◇ bezeichnet die Prüfzone.'}),
        stash('relay', 'Werkzeugwagen', [67,51,10,13], 'Im untersten Kasten liegt ein leeres Relaisgehäuse.', 'Relaisgehäuse', {furniture:'drawer'}),
        device('coolant', 'Kammerregler', [86,44,21,39], 'socket', {needs:['pipes','insulated'], use:'insulated', text:'Der zweipolige Anschluss steht nach der Inbetriebnahme des Ventilfeldes unter Spannung.', item:'Temperaturchip'}),
        door('Tür zum Glashaus', [53,58,14,11], 2, 'coolant', 'Die Sicherheitsanzeige fordert einen stabilen Nebenkreislauf.')
      ]),
      scene('Versuchsglashaus', '-annex', 'Der Regen trommelt auf das Glas. In einer Glaszelle wächst die einzige lebende Probe.', [
        door('Rückweg zur Kühlzentrale', [20,51,24,55], 1),
        note('memo', 'Laborbuch im Glaskasten', [91,38,16,24], [
          'Die Kollegin legte die Probe hier ab, als das Institut schließen sollte. Im Archiv blieb aus Versehen nur das automatische Abbruchsignal. Das Originalprotokoll braucht die Belichtung und den Archivchip. Der Chip wird erst bei vollständiger Freigabe in das untere Kühlfach im Analytiklabor ausgeworfen.',
          {diagram:'board', cells:['□','✦','□','✦','□','✦','□','✦','□'], text:'Sicherheitsmuster. ✦ bedeutet Freigabe. Die vier Eckzonen sind blind.'}
        ]),
        device('matrix', 'Gewächshaussteuerung', [56,46,26,23], 'panel', {initial:[1,0,1,1,0,0,1,0,1], needs:['coolant'], text:'Ein Druck schaltet das Modul und seine direkten Nachbarn. Diagonalen bleiben stehen.'}),
        device('finish', 'Archivschacht', [76,60,13,16], 'socket', {needs:['matrix','memory'], use:'memory', text:'Im Schacht fehlt der Träger mit dem letzten Temperaturprotokoll.'})
      ])
    ],
    recipes:[
      {id:'optic', item:'Optischer Einsatz', needs:['filter','case']},
      {id:'insulated', item:'Isolierter Relaisgriff', needs:['tool','relay']},
      {id:'memory', item:'Protokollträger', needs:['reader','archivevial']}
    ],
    chapters:[
      ['reader','Die Belichtung zeigt: Der vermeintliche Ausfall war vorbereitet.'],
      ['coolant','Ein zweiter Kreislauf hält die Probe inzwischen stabil. Die Tür zum Glashaus ist frei.'],
      ['finish','Das Originalprotokoll ist gesichert.']
    ]
  },
  tomb: {
    intro: 'Die Grabanlage hat sich hinter dir geschlossen. Am Durchgang wurden zwei Phasen derselben Zeremonie übereinandergemeißelt.',
    end: 'Die Grabkammer lässt dich passieren. Im Morgenlicht zeigen die Stelen zum ersten Mal dieselbe Ordnung.',
    effect:'dust', sources:[
      scene('Vorkammer', '', 'Sand bedeckt Teile des Frieses. Unter einem Krug schimmert eine Kante aus Bronze.', [
        note('frieze', 'Relief am Nordfries', [47,25,48,31], [
          'Der Name von rechts wurde nachträglich in das Band geschnitten. Auf der alten Darstellung trägt die Barke die Leiber vom östlichen zum westlichen Ufer.',
          'Vom Rand der Barke nach innen liegen Feder ✦ und Auge ◉. Der Skarabäus ◈ fährt zwischen Auge und Anker ☉. Am Ufer liegt die Feder zuerst frei.'
        ]),
        stash('clay', 'Krug am Säulenfuß', [64,60,8,18], 'Der Krug steht auf einer gekerbten Tonplatte.', 'Tonplatte', {furniture:'lid'}),
        stash('ring', 'Sockelfach der Statue', [12,61,24,16], 'Die lose Platte gibt einen halben bronzenen Ring frei.', 'Halbring', {furniture:'drawer'}),
        device('chest', 'Grabschrein', [37,62,18,16], 'wheel', {faces:['☉','◈','◉','✦'], count:4, item:'Bronzesiegel', text:'Die beweglichen Zeichen am Schrein bilden eine Prozession von außen nach innen.'}),
        device('gate', 'Zarge des Durchgangs', [78,30,11,30], 'socket', {needs:['chest','stamp'], use:'stamp', text:'Die Reste einer runden Tonplombe sitzen im Rahmen.'}),
        door('Durchgang zur Wasserkammer', [89,43,12,40], 1, 'gate', 'Der Türrahmen wird von einer Plombe gehalten.'),
        stash('foil', 'Steinkassette am Durchgang', [77,70,12,14], 'Hinter der inzwischen gelösten Platte liegt eine dünne Folie für Abdrücke.', 'Abdruckfolie', {furniture:'lid', needs:['altar']})
      ]),
      scene('Wasserkammer', '-inner', 'Die Becken multiplizieren einzelne Sterne. Der eigentliche Schrein steht hinter dem Wasser.', [
        door('Weg in die Vorkammer', [10,41,14,28], 0),
        note('constellation', 'Sternkarte am Becken', [73,76,23,22], [
          {diagram:'board', cells:['♂','□','♃','□','♀','□','☿','□','♄'], text:'Der wandernde Stern beginnt links unten. Nur beim königlichen Stern endet die Reise.'},
          'Zuerst zur Quelle im Norden, dann in Richtung auf den Morgen. Der weibliche Stern muss besucht werden, danach das Feld unmittelbar südlich davon. Der König steht auf ♄.'
        ]),
        device('mirror', 'Vier Spiegelfassungen', [51,57,20,20], 'wheel', {faces:['↑','→','↓','←'], count:4, item:'Spiegelglas', text:'I und III stehen genau gegenüber. II empfängt vom Morgen, IV spiegelt II entgegengesetzt. I schaut zum Polarstern; III zum Gegenpol.'}),
        stash('ink', 'Kästchen am Beckenrand', [18,79,18,14], 'Unter trockenem Flachs liegt eine rote Mineralpaste.', 'Mineralpigment', {furniture:'lid'}),
        device('walk', 'Bodenintarsien', [58,82,18,22], 'route', {size:3, length:5, start:6, goal:8, needs:['mirror'], text:'Die Sternroute muss ohne Sprung über die Fugen führen.'}),
        door('Öffnung hinter dem Schrein', [74,35,22,28], 2, 'walk', 'Die Bodenplatte vor dem Schrein rührt sich nicht.')
      ]),
      scene('Grabheiligtum', '-annex', 'Hier schrieben die Priester eine zweite Fassung. Sie veränderten das Siegel, bevor sie die Kammer versiegelten.', [
        door('Rückweg zur Wasserkammer', [13,49,20,40], 1),
        note('ritual', 'Wandstreifen mit Bildzeichen', [60,27,22,24], [
          'Ein Priester wendet sich in jedem Bild um eine Vierteldrehung. Er beginnt beim Untergang, schaut danach zum Pol, schließt aber mit dem Blick in Richtung der Ahnentür im Süden.',
          'Die Leserichtung führt hier um die Grabkammer herum. Beim Einrasten wird die Steinkassette im ersten Durchgang entriegelt. Auf ihrer Folie wird das neue Bild abgedrückt.'
        ]),
        device('altar', 'Schiebetafeln des Altars', [54,61,23,24], 'swap', {initial:['↓','→','←','↑'], count:4, needs:['ink','walk','medallion'], text:'Die Bronzemedaille sitzt als Achse in der Tafel. Ordne vier bewegliche Bildtafeln. Die Ahnentür ist auf der südlichen Seite eingraviert.', item:'Ritualplatte'}),
        device('finish', 'Siegelmulde der Ausgangsstele', [90,47,19,32], 'socket', {needs:['altar','witness'], use:'witness', text:'Die Mulde nimmt nur ein flaches, eingefärbtes Abbild des ursprünglichen Siegels auf.'})
      ])
    ],
    recipes:[
      {id:'stamp', item:'Tonsiegel', needs:['clay','chest']},
      {id:'witness', item:'Gefärbter Siegelabdruck', needs:['foil','altar']},
      {id:'medallion', item:'Bronzemedaille', needs:['ring','mirror']}
    ],
    chapters:[
      ['gate','Die erste Zeremonie öffnet nur den Weg zum Wasser.'],
      ['altar','Die zweite Fassung berichtigt die abgewandte Figur am Ausgang.'],
      ['finish','Die richtige Version der Prozession ist wiederhergestellt.']
    ]
  },
  light: {
    intro: 'Der Sturm hat das Leuchtfeuer gelöscht. Auf der Funkfrequenz meldet sich ein Schiff, dessen Seekarte nie korrigiert wurde.',
    end: 'Der Lichtkegel findet die Brandung. Ein Signal antwortet von weiter draußen. Das Schiff hält von den Felsen ab.',
    effect:'storm', sources:[
      scene('Kartenstube', '', 'Die Fenster zittern. Ein handschriftlicher Eintrag liegt neben dem neuen Seekartenblatt.', [
        note('chart', 'Seekarte auf dem Tisch', [15,64,28,21], [
          {diagram:'board', cells:['⚑','●','○','○','●','■','◈','○','■'], text:'Die schwarze Kante ■ markiert trockenfallende Felsen. Das Schiff kommt an der Flagge ⚑ in Sicht.'},
          'Der fehlende Kartenstrich führte von der Flagge zuerst östlich zur Boje. Von dort blieb er bis zur unteren Boje in derselben Spalte.'
        ]),
        stash('fuse', 'Schubfach unter der Karte', [14,82,18,15], 'Unter einem Bündel nasser Leinen steckt eine unbenutzte Sicherung.', 'Keramiksicherung', {furniture:'drawer'}),
        stash('holder', 'Ersatzkästchen im Regal', [42,51,11,20], 'Ein Bajonetthalter liegt in einem gepolsterten Fach.', 'Bajonetthalter', {furniture:'cabinet'}),
        device('relay', 'Messingschaltwerk', [56,57,15,39], 'socket', {needs:['fused'], use:'fused', text:'Das Bajonett unter den Anzeigen ist leer.'}),
        door('Wendeltreppe zur Laterne', [72,40,16,36], 1, 'relay', 'Der Treppenverschluss wartet auf die Notversorgung.'),
        stash('wedge', 'Notfach an der Holztür', [88,47,14,34], 'Eine Feder hat den ausgeschnittenen Notkeil in das Fach geschoben.', 'Notkeil', {furniture:'cabinet', needs:['course']})
      ]),
      scene('Laternenraum', '-inner', 'Der Motor summt. Der Laternenwärter hat die Strahlführung mit Kreide auf das Außenglas übertragen.', [
        door('Treppe zur Kartenstube', [13,78,25,29], 0),
        note('logbook', 'Wachbuch an der Fensterbank', [52,46,24,16], [
          'Im Logbuch steht ein nachträglicher Warnsatz. Die alte Karte zeigt nur eine Fahrwasserseite. Das Schiff muss in den Korridor mit den beiden Weißen.',
          {diagram:'board', cells:['□','□','□','□','✦','□','□','□','□'], text:'Prüfbild des Lichtkegels auf Nebelwand. Nur der Mittelkern soll aktiv sein.'}
        ]),
        device('beam', 'Verschlusslamellen', [84,53,24,46], 'panel', {initial:[1,1,0,1,1,1,0,1,0], needs:['relay'], text:'Die Lamellen sind über Kreuz gekoppelt. Beim Schalten bewegen sich die nächsten Lamellen mit.', item:'Linsenkeil'}),
        device('course', 'Kursanzeige', [27,47,15,17], 'route', {size:3,length:4,start:0,goal:7, needs:['beam'], text:'Die Flagge steht in der linken oberen Ecke. Die Landboje steht unten in der Mitte.'}),
        door('Klappe zum Balkon', [63,28,19,27], 2, 'course', 'Bei falscher Kursanzeige bleibt die Außenklappe verriegelt.')
      ]),
      scene('Sturmbalkon', '-annex', 'Jenseits der Gischt blitzt etwas zurück. Das Schiff wartet auf die Wiederholung der neuen Signatur.', [
        door('Stahltür zurück zum Laternenraum', [15,51,23,37], 1),
        stash('flag', 'Gerätelade am Geländer', [35,76,15,24], 'Ein gezahnter Signalkamm steckt unter der Abdeckhaube.', 'Signalkamm', {furniture:'drawer'}),
        note('signal', 'Signaltafel neben der Tür', [26,45,13,18], [
          'Fernfeuer für den neuen Korridor. Die erste einzige volle Phase wird sofort in zwei weiße Halbsignale geteilt. Das Ende bleibt dunkel.',
          'Tastensprache: ● voller Blitz, ◒ Halbsignal, ○ Pause, ◆ Notruf. Der Signalkamm braucht den Notkeil. Das elektrisch gekoppelte Notfach unten in der Kartenstube wirft ihn erst beim bestätigten Kurs aus.'
        ]),
        device('finish', 'Seesignalgeber', [85,42,24,41], 'sequence', {faces:['●','◒','○','◆'], count:4, needs:['beam','signalkey'], text:'Vier Signalfenster. Der Signalkamm übersetzt die neu eingestellten Lichtphasen in Morseimpulse.'})
      ])
    ],
    recipes:[{id:'fused',item:'Sicherungseinsatz',needs:['fuse','holder']},{id:'signalkey',item:'Passender Signalkamm',needs:['wedge','flag']}],
    chapters:[['relay','Die Notversorgung erreicht den Laternenraum.'],['course','Die Kennung stimmt mit dem korrigierten Fahrwasser überein.'],['finish','Das Schiff bestätigt den korrigierten Kurs.']]
  },
  train: {
    intro: 'Der Zug setzt am selben Signal zurück, sobald er den nächsten Kilometerstein erreicht. Auf dem Ticket steht das Datum von gestern.',
    end: 'Der Außenspiegel zeigt endlich einen anderen Bahnhof. Im Wagen fällt die Uhr um eine Minute vorwärts.',
    effect:'rail', sources:[
      scene('Schlafwagen', '', 'Auf dem Tisch liegt eine Fahrkarte, die für diese Strecke nie ausgestellt wurde.', [
        stash('blank', 'Kuvert unter der Leselampe', [52,60,24,16], 'Im offenen Kuvert steckt ein unbeschrifteter Ticketkarton.', 'Unbedruckte Fahrkarte', {furniture:'lid'}),
        note('passengers', 'Leiste mit Gepäckanhängern', [12,26,24,28], [
          'Anhänger Nord ✦ und Stein ◇ bilden das äußere Paar. Nord sitzt am Gang, auf der linken Seite des Verschlusses.',
          'Zwei neue Anhänger: Wasser ○ und Brücke △. Die Reisende mit dem Brückenanhänger hat ihren Platz unmittelbar am Steinsitz.'
        ]),
        device('trunk', 'Handkoffer auf der Ablage', [30,18,16,14], 'wheel', {faces:['△','○','◇','✦'], count:4, item:'Lochschablone', text:'Die vier Felder folgen den Gepäckhaken vom Gang bis zum Fenster.'}),
        stash('strip', 'Schrank neben der Koje', [19,58,14,20], 'Hinter der Sockenblende steckt ein unbeschriebenes Leitband.', 'Wartungsband', {furniture:'cabinet'}),
        note('schedule', 'Aushang hinter der Vorhangkante', [36,41,12,23], [
          'Die planmäßige Sichtung war um 23:37. Die Strecke läuft heute genau sieben Minuten zurück, danach stand die Uhr.',
          'In den Stellwarten wird die tatsächliche letzte Uhrzeit in vier Raststellen erfasst. Eine Viertelstunde wurde niemals addiert.'
        ]),
        device('stamp', 'Fahrkartenleser an der Tür', [77,34,11,15], 'socket', {needs:['ticket'],use:'ticket',text:'Über dem Schlitz leuchtet der Umriss einer gelochten Fahrkarte.'}),
        door('Gang zum Führerstand', [91,47,15,51], 1, 'stamp', 'Der Zugangsleser akzeptiert die Karte aus dem Umschlag noch nicht.')
      ]),
      scene('Führerstand', '-inner', 'Zwischen Lokführerbuch und Druckanzeige klemmt ein Zettel mit einer Änderung für diese Fahrt.', [
        door('Gang zum Schlafwagen', [15,40,16,30], 0),
        note('routebook', 'Fahrdienstbuch an der Seitenablage', [89,70,19,24], [
          {diagram:'board', cells:['A','◈','□','□','□','◆','□','□','Z'], text:'Heute nur Gleis A. Vor der Raute ◆ darf der obere Prüfkontakt ◈ nicht fehlen.'},
          'Die Raute wird direkt vom Gleis im Westen erreicht. Außer A und dem Prüfkontakt darf auf der oberen Kante nichts berührt werden. Nach der Raute geht es direkt nach Süden.'
        ]),
        device('time', 'Registrieruhr', [46,41,16,20], 'wheel', {faces:['0','1','2','3','4','5','6','7','8','9'],count:4,item:'Zeitstreifen',text:'Die Registrieruhr erwartet die tatsächliche letzte Ablesung.'}),
        device('track', 'Weichenpult', [63,55,18,28], 'route', {size:3,length:5,start:0,goal:8,needs:['time'],item:'Weichenmarke',text:'Die Provisorien von heute sind in den Gleisplan geritzt.'}),
        stash('coil', 'Ersatzfach neben der Kurbel', [29,52,15,24], 'Eine kleine Messingspule liegt hinter der Sicherung im doppelt tiefen Fach.', 'Messingspule', {furniture:'drawer', needs:['signals']}),
        device('recorder', 'Fahrtschreiber', [78,62,15,23], 'socket', {needs:['track','recorderkey'],use:'recorderkey',item:'Wendeschlüssel',text:'Die Aufzeichnung beginnt erst, wenn das gewartete Zeitband im Schacht liegt.'}),
        door('Hintertür zum Aussichtswagen', [91,29,14,32], 2, 'recorder', 'Im Schloss fehlt die Freigabe vom Fahrtschreiber.')
      ]),
      scene('Aussichtswagen', '-annex', 'An der hinteren Scheibe fährt die Landschaft rückwärts. Im Zug ist jedoch alles auf Vorwärtsfahrt gestellt.', [
        door('Zurück zum Führerstand', [11,47,21,42], 1),
        note('protocol', 'Diensttafel des Schlusswagens', [43,49,22,21], [
          {diagram:'board', cells:['✦','□','✦','□','✦','□','□','✦','□'],text:'Abweichende Lichtstellung für den Schlusswagen. Nur die angekreideten Kontakte sollen glimmen.'},
          'Nach der Lichtprobe springt das Ersatzfach neben der Kurbel auf. Die dortige Messingspule gehört in das leere Signalrelais für den Wendeschalter. Die Kontrolle beginnt mit der stummen Laterne. Die Warnlampe folgt direkt auf die Gegenmeldung. Das Doppelzeichen liegt zwischen der stummen Laterne und der Gegenmeldung.'
        ]),
        device('signals','Lampenrelais',[58,65,21,15],'panel',{initial:[0,1,1,0,1,1,0,0,1],needs:['recorder'],item:'Signalrelais',text:'Die nächste Lampe am Rand hängt jeweils mit am Kontakt. Diagonalen sind elektrisch getrennt.'}),
        device('reverser','Wendeapparat',[87,57,16,22],'wheel',{faces:['↑','→','↓','←'],count:4,needs:['signals','switchkey'],text:'Nord ist fest. Jede folgende Scheibe steht eine Vierteldrehung weiter. Im Rückwärtsgang läuft diese Reihe gegen den Uhrzeiger.'}),
        device('finish','Schlussbremse',[87,79,16,18],'sequence',{faces:['◑','◆','●','○'],count:4,needs:['reverser'],text:'Wagenlegende: ○ stumm · ◑ Gegenmeldung · ● Warnlampe · ◆ Doppelzeichen. Mit dieser Bremse wird die Meldung gespeichert, bevor der Zug zurücksetzt.'})
      ])
    ],
    recipes:[
      {id:'ticket',item:'Gelochte Fahrkarte',needs:['blank','trunk']},
      {id:'recorderkey',item:'Wartungs-Zeitband',needs:['strip','time']},
      {id:'switchkey',item:'Wendeschalter',needs:['coil','signals']}
    ],
    chapters:[
      ['stamp','Die Fahrkarte trägt die Stempel zweier verschiedener Tage.'],
      ['recorder','Der Fahrtschreiber zeigt eine Strecke, die der Zug in seiner aktuellen Richtung nicht erreichen kann.'],
      ['finish','Das Rücksetzsignal verhallt, ohne dass der Zug die Richtung wechselt.']
    ]
  },
  library: {
    intro: 'Der Leseraum ist seit Mitternacht versiegelt. Die Bibliothekarin hat ihre letzten Anmerkungen zwischen zwei Katalogsystemen verteilt.',
    end: 'Eine fehlende Seite kehrt ins Register zurück. Die Lampe am Ausgang leuchtet wieder in Grün.',
    effect:'paper', sources:[
      scene('Lesesaal', '', 'Das zentrale Gemälde hängt leicht schräg. Am Schreibtisch stehen drei offene Nachschlagewerke.', [
        note('index','Offenes Register am Pult',[16,66,28,21],[
          'Randnotiz in rotem Tintenstrich. Maritime Karten stehen am linken Ende, Pflanzenkunde unmittelbar rechts daneben.',
          'Der Band mit Sternkarten steht rechts vom Herbarium, aber links vom Stadtplan. Vier Messingplättchen zeigen Welle ≈, Blatt ❧, Stern ✦, Turm ▥.'
        ]),
        stash('film','Flache Schublade am Schreibpult',[14,84,21,15],'Zwischen Papier und Holz steckt eine bernsteinfarbene Lesefolie.','Lesefolie',{furniture:'drawer'}),
        device('shelf','Regalschloss am Seitenschrank',[87,43,22,55],'wheel',{faces:['✦','▥','≈','❧'],count:4,item:'Pergamentbogen',text:'Die Bände werden von links nach rechts als Bildzeichen eingestellt.'}),
        device('frame','Halter am Gemälderahmen',[46,33,26,29],'socket',{needs:['overlay'],use:'overlay',item:'Archivzunge',text:'Unter dem Glas des Rahmens sitzt ein schmaler Schlitz für einen Bogen.'}),
        door('Durchgang hinter dem Gemälde',[51,66,21,24],1,'frame','Die Mechanik des Rahmens versperrt den Zugang.'),
        stash('binder','Leihschacht am Kamin',[61,62,12,15],'Neben der ausgelösten Feder gibt der Leihschacht den Signaturrahmen aus.','Signaturrahmen',{furniture:'lid', needs:['glass']})
      ]),
      scene('Geheimes Archiv','-inner','Die Schubladen tragen dieselben Zeichen wie das alte Leihregister. Auf dem Tisch fehlt ein Kartenblatt.',[
        door('Durchgang zurück zum Lesesaal',[8,26,15,28],0),
        stash('card','Unteres Karteifach',[14,57,27,42],'Eine gestanzte Katalogkarte liegt ganz hinten unter einem blinden Karteireiter.','Katalogkarte',{furniture:'drawer'}),
        note('clocknote','Eintrag im Reparaturband',[55,54,24,17],[
          'Beim letzten Schlag zeigte Scheibe II nach Osten. Der Anzeiger am linken Rand stand der rechten Scheibe genau gegenüber.',
          'Die erste Scheibe zeigte gegen Mittag. Die dritte Scheibe stand quer zu I und entgegen II. Die vier Himmelsrichtungen kamen genau einmal vor.'
        ]),
        device('clock','Uhrwerk über der Kartei',[35,27,27,41],'wheel',{faces:['↑','→','↓','←'],count:4,item:'Antriebsfeder',text:'Die vier Anzeiger wurden gegenüber der aktuellen Stunde verdreht.'}),
        device('sorter','Sortiertisch',[55,69,34,16],'socket',{needs:['catalogkey'],use:'catalogkey',item:'Signaturleiste',text:'Im Holz ist eine flache Aufnahme mit einer Ausbuchtung für eine Metallzunge.'}),
        door('Bogen zur Rotunde',[76,42,19,34],2,'sorter','Der Archivbogen öffnet erst, wenn die Signatur registriert ist.')
      ]),
      scene('Versiegelte Rotunde','-annex','Die Signaturleiste gehört in einen alten Buchbindermechanismus. Die letzte Seite wurde zwischen zwei Auflagen versteckt.',[
        door('Zurück ins Archiv',[12,49,21,41],1),
        note('window','Glasplan im Seitenfenster',[92,39,14,27],[
          {diagram:'board',cells:['□','✦','□','✦','□','✦','✦','□','✦'],text:'Lichtordnung zum Finden des Wasserzeichens. Erst danach löst der Leihschacht im Lesesaal den zur Seite gehörigen Signaturrahmen aus.'},
          {diagram:'board',cells:['✦','□','□','□','✿','□','□','□','◇'],text:'Von Stern zu Raute über die Blüte. Der erste Abzweig führt am Kästchen unter dem Stern entlang. Danach bilden zwei östliche Schritte die längste gerade Strecke.'}
        ]),
        device('glass','Lichtpult am Buchbindertisch',[48,76,23,24],'panel',{initial:[1,0,0,1,1,1,0,1,0],needs:['clock','sorter'],item:'Registerseite',text:'Die Energie der Feder schaltet die vier Nachbarfelder und das gewählte Feld. Die Eckscheiben schalten weniger Felder.'}),
        device('watermark','Wasserzeichen-Leser',[61,61,17,15],'route',{size:3,length:5,start:0,goal:8,needs:['glass'],text:'Der Abdruck wird ohne Sprünge über die Platte gezogen.'}),
        device('finish','Ausgabefach der Rotunde',[77,49,16,28],'socket',{needs:['watermark','register'],use:'register',text:'Das Fach ist breit genug für die Seite und ihre zugehörige Signatur.'})
      ])
    ],
    recipes:[
      {id:'overlay',item:'Überlagerter Pergamentbogen',needs:['film','shelf']},
      {id:'catalogkey',item:'Katalogschlüssel',needs:['frame','card']},
      {id:'register',item:'Wiederhergestellte Signaturseite',needs:['binder','glass']}
    ],
    chapters:[['frame','Unter Glas erscheinen Randnotizen, die erst nach der offiziellen Schließung geschrieben wurden.'],['sorter','Das zweite Verzeichnis registriert eine vermisst gemeldete Seite.'],['finish','Die Ausgaben stehen wieder in derselben Ordnung.']]
  }
};

export function objectsOf(episode) {
  return episode.sources.flatMap(scene => scene.objects).filter(object => object.id);
}
