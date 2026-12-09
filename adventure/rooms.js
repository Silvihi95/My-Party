export const rooms = {
  "lab": {
    "zones": [
      "Analytiklabor",
      "Kühlzentrale"
    ],
    "intro": "Beim letzten Versuch blieb die Kühlung des Observatoriums im Testbetrieb hängen. Die Anlage lässt sich nur von innen wieder herunterfahren.",
    "end": "Die Messkurven glätten sich. Hinter der Tür leuchtet zum ersten Mal seit Jahren wieder ein grüner Fluchtpfeil.",
    "steps": [
      {
        "name": "Probenkoffer",
        "type": "symbol",
        "options": [
          "☾",
          "☀",
          "◆",
          "▲"
        ],
        "length": 4,
        "hash": "5057db5f57e7aaa37eddea3d8963a74e9dddb6eff928d79817b904706b8d685e",
        "hints": [
          "Vergleiche die beiden Beschriftungen.",
          "Beginne mit Probe 1."
        ],
        "reward": "Glasfilter",
        "zone": 0,
        "evidence": [
          {
            "title": "Probenzettel",
            "text": "Die Proben sind mit Symbolen versehen. Auf dem Zettel: ☀ = 4, ◆ = 1, ▲ = 3, ☾ = 2.",
            "x": 29,
            "y": 40
          },
          {
            "title": "Einlegefach",
            "text": "Auf dem Koffer steht: Von der kleinsten zur größten Probennummer.",
            "x": 12,
            "y": 61
          }
        ],
        "point": [
          47,
          51
        ]
      },
      {
        "name": "Mikroskop",
        "type": "combine",
        "options": [],
        "length": 0,
        "hash": "f6fccc1cfa4228bce0d8ca1e7aee5918a60024e9a337c088dad9b17ed58e04f7",
        "hints": [
          "Sieh im Mikroskopkasten nach.",
          "Kombiniere die beiden optischen Teile."
        ],
        "reward": "Belichtete Markierung",
        "zone": 0,
        "evidence": [
          {
            "title": "Mikroskopkasten",
            "text": "Der Filter fehlt im Strahlengang. Der Objektträger liegt noch in seinem Schutzkarton.",
            "item": "Objektträger",
            "x": 23,
            "y": 55
          },
          {
            "title": "Justierkarte",
            "text": "Der Objektträger zeigt lesbare Markierungen, sobald er zusammen mit dem Filter eingelegt wird.",
            "x": 42,
            "y": 71
          }
        ],
        "point": [
          9,
          46
        ]
      },
      {
        "name": "Schrank mit Zahlenschloss",
        "type": "number",
        "options": [],
        "length": 0,
        "hash": "a816b6935895b3c5107180b59d12b76837aa403b2ae01d9d57439f06ad819740",
        "hints": [
          "Behandle die Ziffern einzeln.",
          "Lies die vier Felder von rechts nach links und subtrahiere jeweils eins."
        ],
        "reward": "Zugang zur Kühlzentrale",
        "zone": 0,
        "evidence": [
          {
            "title": "Messprotokoll",
            "text": "Auf der belichteten Markierung steht 8 · 2 · 6 · 4. Auf dem Protokoll: Spiegelung lesen, dann jede Ziffer um eins absenken.",
            "x": 46,
            "y": 38
          },
          {
            "title": "Warnaufkleber",
            "text": "„Spiegelung“ meint hier die Reihenfolge der vier Felder. Einzelne Ziffern bleiben lesbar.",
            "x": 91,
            "y": 39
          }
        ],
        "point": [
          85,
          60
        ]
      },
      {
        "name": "Ventilverteiler",
        "type": "panel",
        "options": [],
        "length": 9,
        "hash": "43468323be15ef8dbb052efcc22ee3b88df303195d05e417fa4c0a6e913fcdc0",
        "hints": [
          "Ein Schalter kann zweimal betätigt werden. Damit machst du seine Wirkung rückgängig.",
          "Weil jede Ecke zwei direkte Nachbarn hat, lohnt sich ein Versuch mit Schaltern zwischen zwei Ecken."
        ],
        "reward": "Ventilschlüssel",
        "zone": 1,
        "evidence": [
          {
            "title": "Fließbild",
            "text": "Der Kreislauf ist symmetrisch. In Betrieb leuchten die vier Eckventile und das zentrale Ventil. Die vier Ventile zwischen den Ecken bleiben dunkel.",
            "x": 31,
            "y": 37
          },
          {
            "title": "Wartungstafel",
            "text": "Jeder Schalter dreht seinen eigenen Zustand und die Zustände seiner direkten horizontalen und vertikalen Nachbarn um. Diagonal benachbarte Leuchten reagieren nicht.",
            "x": 77,
            "y": 24
          }
        ],
        "point": [
          36,
          59
        ],
        "initial": [
          1,
          1,
          0,
          1,
          0,
          0,
          1,
          1,
          0
        ]
      },
      {
        "name": "Kühlregler",
        "type": "combine",
        "options": [],
        "length": 0,
        "hash": "657aba8405c62809c7ae0b17e9cd570d593bc1b14057f2c811bebcb69a3c7635",
        "hints": [
          "Was hast du bereits am Verteiler bekommen?",
          "Kombiniere Metallwerkzeug und Stellring."
        ],
        "reward": "Reglergriff",
        "zone": 1,
        "evidence": [
          {
            "title": "Werkzeugschublade",
            "text": "Ein Stellring passt auf den Schlüssel, aber nicht direkt auf die Reglerachse.",
            "item": "Stellring",
            "x": 17,
            "y": 78
          },
          {
            "title": "Schauluke",
            "text": "Der Schlüssel allein rutscht von der Achse. Nur mit breiterem Griff ist die Kalibrierung mechanisch möglich.",
            "x": 82,
            "y": 40
          }
        ],
        "point": [
          23,
          53
        ]
      },
      {
        "name": "Abschaltpult",
        "type": "word",
        "options": [],
        "length": 0,
        "hash": "bcb5a9357157d723f62212330d8681b243bb19fc881a790e3fb9d6c10ec4e774",
        "hints": [
          "Der Versatz wirkt auf jeden Buchstaben gleich.",
          "Behalte die Reihenfolge bei und gehe für jeden Buchstaben einen Schritt zurück."
        ],
        "reward": "Abschaltfreigabe",
        "zone": 1,
        "evidence": [
          {
            "title": "Regleranzeige",
            "text": "Bei montiertem Regler bleibt eine Wortfolge stehen: S V I F. Der mechanische Zähler war um eine Position zu weit.",
            "x": 66,
            "y": 43
          },
          {
            "title": "Kalibrierkarte",
            "text": "Stell jeden Buchstaben einen Platz im Alphabet zurück. A folgt nach Z, Z steht vor A.",
            "x": 83,
            "y": 27
          }
        ],
        "point": [
          17,
          49
        ]
      }
    ]
  },
  "tomb": {
    "zones": [
      "Vorkammer",
      "Inneres Heiligtum"
    ],
    "intro": "Ein Sandstoß hat den Eingang verschüttet. Auf mehreren Reliefs ist eine Zeremonie eingemeißelt, die einst den Weg aus der Anlage öffnete.",
    "end": "Die letzten Sandkörner rieseln von der Tür. Abendlicht fällt auf den Weg ins Tal.",
    "steps": [
      {
        "name": "Reliefsockel",
        "type": "symbol",
        "options": [
          "☀",
          "☾",
          "◈",
          "✦"
        ],
        "length": 4,
        "hash": "5e1aa65c3f061dc90cbe6c28e1db0402e609d5f9b9fd6ac39be4ab1124275c84",
        "hints": [
          "Lies die Zeremonie als Abfolge.",
          "Übertrage die vier beschriebenen Stationen in Symbole."
        ],
        "reward": "Skarabäushälfte",
        "zone": 0,
        "evidence": [
          {
            "title": "Wandfries",
            "text": "Vor dem Sonnenaufgang: Mond. Danach schreitet der Skarabäus aus der Erde. Der Morgenstern erscheint als drittes Zeichen.",
            "x": 41,
            "y": 36
          },
          {
            "title": "Sockelkante",
            "text": "Legende: ☾ Mond · ☀ Sonne · ◈ Skarabäus · ✦ Morgenstern. Die Sonne schließt die Reihe.",
            "x": 17,
            "y": 61
          }
        ],
        "point": [
          12,
          39
        ]
      },
      {
        "name": "Alabasterschatulle",
        "type": "combine",
        "options": [],
        "length": 0,
        "hash": "d6012c466ccff99501a53689d571d0aa457a4a043609963b28b5da5a1ae10561",
        "hints": [
          "Sammle die passende zweite Hälfte.",
          "Setze im Inventar beide Teile zu einem Siegel zusammen."
        ],
        "reward": "Zylindersiegel",
        "zone": 0,
        "evidence": [
          {
            "title": "Geröll",
            "text": "Zwischen den Steinen liegt ein Gewicht in Form eines halben Skarabäus.",
            "item": "Gegengewicht",
            "x": 66,
            "y": 66
          },
          {
            "title": "Schatullendeckel",
            "text": "Die Mulde zeigt die Kontur eines ganzen Skarabäus. An beiden Hälften müssten sich die Kanten berühren.",
            "x": 32,
            "y": 64
          }
        ],
        "point": [
          38,
          43
        ]
      },
      {
        "name": "Steintür",
        "type": "route",
        "options": [
          "A",
          "B",
          "C",
          "D",
          "E",
          "F",
          "G",
          "H",
          "I"
        ],
        "length": 5,
        "hash": "44444e1304aa3f91d2ff13bae10a2a564c2ad427c010c39647ebde1b35025222",
        "hints": [
          "Das Muster ist ein Weg über benachbarte Felder.",
          "Beginne in der linken unteren Ecke. Norden zeigt im Raster nach oben."
        ],
        "reward": "Zugang zum Heiligtum",
        "zone": 0,
        "evidence": [
          {
            "title": "Bodenmosaik",
            "text": "Oben: A B C. Mitte: D E F. Unten: G H I. Eine Pilgerfigur steht auf G und blickt nach Norden.",
            "x": 46,
            "y": 82
          },
          {
            "title": "Türrahmen",
            "text": "Folge vom Pilger aus: ein Schritt nach Norden, einer nach Osten, einer nach Norden und einer nach Osten. Die Figur zählt als erstes Feld.",
            "x": 83,
            "y": 30
          }
        ],
        "point": [
          88,
          56
        ]
      },
      {
        "name": "Spiegelschale",
        "type": "dials",
        "options": [],
        "length": 4,
        "hash": "5a3f9c81c0227abdd633a7b66ab7e4f27886a8dc135f29b65bfebabc86a25962",
        "hints": [
          "Die Scheiben drehen sich einzeln im Uhrzeigersinn. Notiere zuerst die absoluten Richtungen, die du sicher kennst.",
          "Stelle dir die vier Richtungen auf einem Kompass vor. „Gegenüber“ bedeutet zwei Drehungen."
        ],
        "reward": "Lichtkegel",
        "zone": 1,
        "evidence": [
          {
            "title": "Wasserbecken",
            "text": "Auf dem Grund der Schale sind vier Halter nummeriert. Halter 2 richtet sich zum Sonnenaufgang. Halter 4 zeigt ihm genau gegenüber.",
            "x": 22,
            "y": 68
          },
          {
            "title": "Schalenrand",
            "text": "Halter 1 steht eine Vierteldrehung gegen den Uhrzeigersinn vor Halter 2. Halter 3 steht eine Vierteldrehung im Uhrzeigersinn hinter Halter 2. Der Sonnenaufgang liegt im Osten.",
            "x": 70,
            "y": 74
          }
        ],
        "point": [
          57,
          55
        ],
        "initial": [
          0,
          0,
          0,
          0
        ]
      },
      {
        "name": "Sternennische",
        "type": "word",
        "options": [],
        "length": 0,
        "hash": "8c980a82b0c8c528b6ff1140b80e3edacdde08309ffe77a9a76ef9880b4f6b42",
        "hints": [
          "Verwende nur die Zeichen im Lichtkegel.",
          "Ersetze jedes Symbol einzeln durch den Buchstaben auf der Palette."
        ],
        "reward": "Namenskartusche",
        "zone": 1,
        "evidence": [
          {
            "title": "Sternenkarte",
            "text": "Der Lichtkegel trifft vier Zeichen: △ ≋ ≋ ⊕. Darunter sind unbeleuchtete Sterne ohne Verbindung.",
            "x": 70,
            "y": 33
          },
          {
            "title": "Schreiberpalette",
            "text": "Zeichentafel: ◇=R  ≋=A  △=M  ⊕=T  ☉=I  ●=S.",
            "x": 19,
            "y": 36
          }
        ],
        "point": [
          65,
          55
        ]
      },
      {
        "name": "Tor der Waage",
        "type": "symbol",
        "options": [
          "△",
          "≋",
          "⊕",
          "●",
          "◇"
        ],
        "length": 4,
        "hash": "c78e510fefb888d434b87e2404106da4cdcdab1bc19cf273dc761e572094fdd6",
        "hints": [
          "Der gesuchte Name stammt aus der Sternennische.",
          "Übertrage den Namen diesmal von Buchstaben zurück in Zeichen."
        ],
        "reward": "Torsiegel",
        "zone": 1,
        "evidence": [
          {
            "title": "Türwaage",
            "text": "Über der Waage: „Wiederhole den Namen in der Sprache des Steins. Jedes Zeichen zählt, auch wenn es schon einmal erschien.“",
            "x": 77,
            "y": 59
          },
          {
            "title": "Torbogen",
            "text": "Die Namenskartusche verweist zurück auf die Schreiberpalette: ◇=R  ≋=A  △=M  ⊕=T  ☉=I  ●=S.",
            "x": 86,
            "y": 26
          }
        ],
        "point": [
          72,
          37
        ]
      }
    ]
  },
  "light": {
    "zones": [
      "Kartenstube",
      "Laternenraum"
    ],
    "intro": "Der Sturm hat das Leuchtfeuer gelöscht. Auf der Karte treibt ein Schiff auf das äußere Riff zu. Die Notanlage ist vom Netz getrennt.",
    "end": "Ein breiter Lichtstreifen fährt über die See. Aus der Dunkelheit antwortet ein Schiff mit einem langen Hornstoß.",
    "steps": [
      {
        "name": "Signalpult",
        "type": "sequence",
        "options": [
          "Rot",
          "Weiß",
          "Grün",
          "Blau"
        ],
        "length": 4,
        "hash": "ceebb9482e3683cd913dacceca0f989a018a07340553eda1d801b595270b1249",
        "hints": [
          "Verfolge den Kurs vom Einlauf zur Bake.",
          "Auch zwei gleichfarbige Pfähle werden einzeln übertragen."
        ],
        "reward": "Schalthebel",
        "zone": 0,
        "evidence": [
          {
            "title": "Seekarte",
            "text": "Der sichere Kurs führt zuerst an der grünen Tonne vorbei, dann an zwei weißen Pfählen, zuletzt an der roten Bake.",
            "x": 14,
            "y": 65
          },
          {
            "title": "Bedienplakette",
            "text": "Die Farben des sicheren Kurses als Signale wiedergeben. Jeder Pfahl bekommt einen eigenen Impuls.",
            "x": 45,
            "y": 42
          }
        ],
        "point": [
          59,
          51
        ]
      },
      {
        "name": "Ersatzkasten",
        "type": "combine",
        "options": [],
        "length": 0,
        "hash": "803ef7b9e68f76d43cdc2d6d0c69571cd01a0d09f6821e27d1f9242788d130fe",
        "hints": [
          "Suche in der Nähe der Seekarten.",
          "Füge den roten Griff und den ausgebauten Hebel im Inventar zusammen."
        ],
        "reward": "Isolierter Schalter",
        "zone": 0,
        "evidence": [
          {
            "title": "Kartenlade",
            "text": "Die Lade ist verklemmt, aber der große rote Griff sitzt lose im Halter.",
            "item": "Isoliergriff",
            "x": 12,
            "y": 77
          },
          {
            "title": "Wandtafel",
            "text": "Der einzelne Hebel ist zu dünn und darf ohne Isoliergriff nicht in die Notanlage gesteckt werden.",
            "x": 47,
            "y": 30
          }
        ],
        "point": [
          46,
          58
        ]
      },
      {
        "name": "Treppenriegel",
        "type": "number",
        "options": [],
        "length": 0,
        "hash": "1510971c55337cf6e347da022fc37ba3dcf29a3f55f5e054d5e11ff232a25b89",
        "hints": [
          "Ordne die drei Spannungen zuerst.",
          "Halbiere jeden Wert separat und schreibe die Ergebnisse nebeneinander."
        ],
        "reward": "Zugang zum Laternenraum",
        "zone": 0,
        "evidence": [
          {
            "title": "Tafel am Riegel",
            "text": "Drei Batterien speisen die Nottreppe. Für das Schloss zählt je Batterie die Hälfte der Spannung, in Sortierung von klein nach groß.",
            "x": 71,
            "y": 31
          },
          {
            "title": "Batterieständer",
            "text": "Die Schilder tragen 12 V, 4 V und 8 V.",
            "x": 49,
            "y": 58
          }
        ],
        "point": [
          68,
          54
        ]
      },
      {
        "name": "Prismenring",
        "type": "panel",
        "options": [],
        "length": 9,
        "hash": "7d898781f9e97c7ee7802df6ec103764a1cc9cf05650192261b8831756b336db",
        "hints": [
          "Ein Schalter kann zweimal betätigt werden. Damit machst du seine Wirkung rückgängig.",
          "Eine Betätigung am oberen linken Rand verändert drei Leuchten. Beobachte, wie deren Änderung die zentrale Betätigung ergänzt."
        ],
        "reward": "Kalibrierte Linse",
        "zone": 1,
        "evidence": [
          {
            "title": "Blick nach draußen",
            "text": "Für die Kalibrierung muss nur die mittlere Lampe leuchten. Bei korrekter Ausrichtung bleiben alle acht äußeren Segmente dunkel.",
            "x": 12,
            "y": 27
          },
          {
            "title": "Glaslegende",
            "text": "Jeder Schalter dreht seinen eigenen Zustand und die Zustände seiner direkten horizontalen und vertikalen Nachbarn um. Diagonal benachbarte Leuchten reagieren nicht.",
            "x": 86,
            "y": 37
          }
        ],
        "point": [
          81,
          61
        ],
        "initial": [
          1,
          0,
          0,
          0,
          0,
          1,
          0,
          1,
          0
        ]
      },
      {
        "name": "Notsender",
        "type": "route",
        "options": [
          "A",
          "B",
          "C",
          "D",
          "E",
          "F",
          "G",
          "H",
          "I"
        ],
        "length": 5,
        "hash": "ce8dc6179c645d5151350fff796256edc3bc133a10bdcd43c91e4a27130350f5",
        "hints": [
          "Das Schaltbild ist ein Raster.",
          "Beginne oben links und bewege dich abwechselnd nach rechts und nach unten."
        ],
        "reward": "Leuchtfeuer-Freigabe",
        "zone": 1,
        "evidence": [
          {
            "title": "Schaltbild",
            "text": "Oben: A B C. Mitte: D E F. Unten: G H I. Die Einspeisung ist A, der Ausgang I.",
            "x": 21,
            "y": 46
          },
          {
            "title": "Funknotiz",
            "text": "Fahre vom Eingang aus jeweils einen Anschluss weiter: rechts, unten, rechts, unten. Wähle auch den Eingang.",
            "x": 49,
            "y": 47
          }
        ],
        "point": [
          35,
          37
        ]
      }
    ]
  },
  "train": {
    "zones": [
      "Schlafwagen",
      "Führerstand"
    ],
    "intro": "Der Zug steht vor keinem Bahnhof. Ein Fahrschein zeigt das gestrige Datum, und aus dem Nachbarabteil ertönt dieselbe Durchsage wie vor einer Stunde.",
    "end": "Der Zug rollt erstmals über die Weiche. Als er hält, stimmt die Uhr auf dem Bahnsteig mit eurer Uhr überein.",
    "steps": [
      {
        "name": "Gepäckverschluss",
        "type": "symbol",
        "options": [
          "✦",
          "◈",
          "☾",
          "▲"
        ],
        "length": 4,
        "hash": "66815fb187f6a3b73d1c40262d82157f0ba92b5b92baef936033bb7e8efffb0c",
        "hints": [
          "Alle vier Karten bilden eine einzige Reihenfolge.",
          "Suche die zwei Personen, die direkt hintereinander stehen."
        ],
        "reward": "Messingschablone",
        "zone": 0,
        "evidence": [
          {
            "title": "Kofferanhänger",
            "text": "Die vier Reisenden tragen Mond, Dreieck, Stern und Raute auf ihren Fahrkarten.",
            "x": 14,
            "y": 16
          },
          {
            "title": "Abteilliste",
            "text": "Dreieck kommt direkt nach Mond. Stern kommt nach Dreieck. Raute ist die letzte Haltestelle.",
            "x": 52,
            "y": 56
          }
        ],
        "point": [
          28,
          25
        ]
      },
      {
        "name": "Fahrkartenpresse",
        "type": "combine",
        "options": [],
        "length": 0,
        "hash": "a40ca03545fba96980492986d60c8ae98cce7c6e80ca8689e1f02d089cc6e512",
        "hints": [
          "Nimm eine unbedruckte Karte mit.",
          "Kombiniere sie mit dem Fund aus dem Gepäck."
        ],
        "reward": "Lochkarte",
        "zone": 0,
        "evidence": [
          {
            "title": "Tischkante",
            "text": "Unter der Schreibunterlage steckt ein leerer Fahrschein aus dickem Karton.",
            "item": "Blankofahrschein",
            "x": 45,
            "y": 66
          },
          {
            "title": "Kontrollpresse",
            "text": "Eine Messingschablone muss auf einen leeren Fahrschein gelegt werden, um eine gültige Lochkarte zu erzeugen.",
            "x": 61,
            "y": 56
          }
        ],
        "point": [
          58,
          79
        ]
      },
      {
        "name": "Durchsagegerät",
        "type": "word",
        "options": [],
        "length": 0,
        "hash": "db6e6af5327947afeef8c693a32950ce16b223e8cec971a45bdac6b34b615614",
        "hints": [
          "Hier hilft das gewöhnliche Alphabet.",
          "Der Buchstabe unmittelbar vor X ist W. Verfahre mit dem Rest genauso."
        ],
        "reward": "Signalvermerk",
        "zone": 0,
        "evidence": [
          {
            "title": "Empfangsprotokoll",
            "text": "Bei eingelegter Karte zeigt die Anzeige X F O E F. Der Codegeber lief einen Buchstaben zu weit.",
            "x": 22,
            "y": 41
          },
          {
            "title": "Aufkleber",
            "text": "Die Lochkarte ist von links nach rechts zu lesen. Schiebe jeden Buchstaben unabhängig von den anderen zurück.",
            "x": 80,
            "y": 40
          }
        ],
        "point": [
          81,
          17
        ]
      },
      {
        "name": "Abteilverriegelung",
        "type": "number",
        "options": [],
        "length": 0,
        "hash": "986ac2b22359735f5cb24b3a2cad8749d4ca7c6f40455c48d933c0e7757a12ed",
        "hints": [
          "Die beiden Abendzeiten liefern nur einen Minutenabstand.",
          "Addiere 33 Minuten zur Startzeit und lass den Doppelpunkt weg."
        ],
        "reward": "Zugang zum Führerstand",
        "zone": 0,
        "evidence": [
          {
            "title": "Routenplan",
            "text": "Fahrten mit Vermerk „Wende“ nutzen die beiden Umsteigezeiten 21:00 und 21:33. Der Nachtzug hat 15:09 als Startzeit.",
            "x": 45,
            "y": 43
          },
          {
            "title": "Dienstanweisung",
            "text": "Das Schloss nutzt die Startzeit plus den Abstand zwischen den Umsteigezeiten. Schreibe Stunde und Minute als vier Ziffern.",
            "x": 10,
            "y": 32
          }
        ],
        "point": [
          95,
          50
        ]
      },
      {
        "name": "Weichenbrett",
        "type": "panel",
        "options": [],
        "length": 9,
        "hash": "cd6722727ab9491668567728317b1848e1273b52ae446cea3a459d7429bd6374",
        "hints": [
          "Ein Schalter kann zweimal betätigt werden. Damit machst du seine Wirkung rückgängig.",
          "Eine Bewegung an der Mitte verändert keine Ecke. Plane erst, wie die vier Ecken umgeschaltet werden müssen."
        ],
        "reward": "Streckenfreigabe",
        "zone": 1,
        "evidence": [
          {
            "title": "Streckenkarte",
            "text": "Der sichere Streckenverlauf beginnt oben links und fährt zuerst ganz nach Osten. Danach macht er halt an den zwei verbliebenen Bahnsteigen direkt südlich in derselben Spalte. Nur seine fünf Bahnsteige dürfen leuchten.",
            "x": 76,
            "y": 31
          },
          {
            "title": "Weichenprotokoll",
            "text": "Jeder Schalter dreht seinen eigenen Zustand und die Zustände seiner direkten horizontalen und vertikalen Nachbarn um. Diagonal benachbarte Leuchten reagieren nicht.",
            "x": 87,
            "y": 57
          }
        ],
        "point": [
          68,
          60
        ],
        "initial": [
          0,
          0,
          0,
          1,
          1,
          0,
          1,
          1,
          0
        ]
      },
      {
        "name": "Fahrtenrecorder",
        "type": "sequence",
        "options": [
          "Nord",
          "Tal",
          "Brücke",
          "Depot"
        ],
        "length": 4,
        "hash": "8fff0bd37b21c129f877d171773530e649a073645ca211e1ba91b0299dd9529c",
        "hints": [
          "Die direkte Nachbarschaft ist der Anker.",
          "Sortiere die übrigen Namen relativ zu diesem Paar."
        ],
        "reward": "Recorderstreifen",
        "zone": 1,
        "evidence": [
          {
            "title": "Fahrtenlog",
            "text": "Depot liegt unmittelbar nach Brücke. Tal ist vor der Brücke. Nord kommt nach Depot.",
            "x": 45,
            "y": 66
          },
          {
            "title": "Zeitlineal",
            "text": "Das Log umfasst genau vier Stationen. Eine darf weder ausgelassen noch doppelt gewählt werden.",
            "x": 64,
            "y": 78
          }
        ],
        "point": [
          53,
          46
        ]
      },
      {
        "name": "Stellwerk",
        "type": "combine",
        "options": [],
        "length": 0,
        "hash": "0d4f99814c491d91c64e2f18c3f1ed18d324b9526cc567d4676fef988442c96e",
        "hints": [
          "Sieh im Sicherungskasten nach einem Steckteil.",
          "Verwende Streifen und Relais zusammen."
        ],
        "reward": "Taktsignal",
        "zone": 1,
        "evidence": [
          {
            "title": "Sicherungskasten",
            "text": "Das Ersatzrelais steckt lose in einem mit Filz ausgekleideten Fach.",
            "item": "Relais",
            "x": 38,
            "y": 58
          },
          {
            "title": "Handbuch",
            "text": "Der Recorderstreifen muss mit dem Relais gekoppelt werden. Aus der Prüföffnung springt danach die Kalibriermarke.",
            "x": 72,
            "y": 74
          }
        ],
        "point": [
          60,
          59
        ]
      },
      {
        "name": "Zeittafel",
        "type": "symbol",
        "options": [
          "☾",
          "✦",
          "◇",
          "☀"
        ],
        "length": 4,
        "hash": "ab305f2fbc574c94d7a6fc345770af7eb4e3122cc47b95919e47fc2ae5161380",
        "hints": [
          "Die vier Ziffern sind Reihenfolge, keine Eingabe.",
          "Beginne an der Uhr mit der 1."
        ],
        "reward": "Synchronisierte Zugzeit",
        "zone": 1,
        "evidence": [
          {
            "title": "Uhrenwand",
            "text": "Die alten Uhren zeigen Mond 4, Stern 3, Raute 2 und Sonne 1.",
            "x": 51,
            "y": 40
          },
          {
            "title": "Taktsignal",
            "text": "„Der Zeiger beginnt bei der kleinsten Zahl. Betätige jeden markierten Schalter in aufsteigender Zeitfolge.“",
            "x": 61,
            "y": 58
          }
        ],
        "point": [
          38,
          52
        ]
      },
      {
        "name": "Fahrhebel",
        "type": "sequence",
        "options": [
          "Prüfen",
          "Halten",
          "Lösen",
          "Fahren"
        ],
        "length": 4,
        "hash": "ebf2e62adf504f599c0846c2b3607278caeef7961a2f8d2caccfb8b0cf5cfc39",
        "hints": [
          "Das entscheidende Paar ist Prüfung vor Bremslösung.",
          "Setze die Haltestellung vor dieses Paar."
        ],
        "reward": "Ausfahrt genehmigt",
        "zone": 1,
        "evidence": [
          {
            "title": "Fahrdienstbuch",
            "text": "Prüfen kommt nach dem Haltesignal. Die Bremse darf erst nach der Prüfung gelöst werden.",
            "x": 17,
            "y": 53
          },
          {
            "title": "Hebelstellung",
            "text": "Fahrt wird als Letztes freigegeben. Notiere jede der vier Stellungen genau einmal.",
            "x": 83,
            "y": 47
          }
        ],
        "point": [
          68,
          54
        ]
      }
    ]
  },
  "library": {
    "zones": [
      "Lesesaal",
      "Verborgener Archivraum"
    ],
    "intro": "Die Bibliothekarin hat euch einen ungültig gestempelten Leserausweis hinterlassen. Seit gestern steht ihr Schreibtisch leer.",
    "end": "Der letzte Schieber gleitet frei. Hinter euch fällt die geheime Tür ins Schloss, während im Lesesaal die Glocke zur Öffnung läutet.",
    "steps": [
      {
        "name": "Bücherpult",
        "type": "sequence",
        "options": [
          "Atlas",
          "Florarium",
          "Gedichte",
          "Register"
        ],
        "length": 4,
        "hash": "01db136144ef5b6c64f624b3618f5b0b265358d1567e3bdd564effbd78c27a32",
        "hints": [
          "Übersetze zuerst die beiden Umschreibungen.",
          "Nutze das Paar Pflanzenkunde und Kartenwerk als Anfang."
        ],
        "reward": "Lesefolie",
        "zone": 0,
        "evidence": [
          {
            "title": "Ausleihzettel",
            "text": "Nach der Pflanzenkunde kommt unmittelbar das Kartenwerk. Das Register folgt auf das Kartenwerk.",
            "x": 13,
            "y": 65
          },
          {
            "title": "Widmung im Buch",
            "text": "Die Gedichte sollen erst ganz am Ende gelesen werden. Pflanzenkunde = Florarium, Kartenwerk = Atlas.",
            "x": 32,
            "y": 61
          }
        ],
        "point": [
          24,
          81
        ]
      },
      {
        "name": "Bilderrahmen",
        "type": "combine",
        "options": [],
        "length": 0,
        "hash": "5308261f3a7b20e2ed785ef4d98d8a3c9e54736ce3d1a5b35766bbd675f9f479",
        "hints": [
          "Suche ein Blatt, das alleine unverständlich ist.",
          "Kombiniere dieses Blatt mit dem Fund aus dem Bücherpult."
        ],
        "reward": "Palimpsest",
        "zone": 0,
        "evidence": [
          {
            "title": "Schreibtisch",
            "text": "Im doppelten Boden steckt ein Pergament mit unregelmäßigen Strichen.",
            "item": "Pergament",
            "x": 12,
            "y": 73
          },
          {
            "title": "Rahmenbeschreibung",
            "text": "Die rötliche Lesefolie wird auf das Pergament gelegt. Beide Kanten müssen bündig sein.",
            "x": 55,
            "y": 32
          }
        ],
        "point": [
          44,
          48
        ]
      },
      {
        "name": "Regalmechanismus",
        "type": "word",
        "options": [],
        "length": 0,
        "hash": "e986cd846c49ba684e8e3158f04e6eb332c320e83e4092ff17c00cdcff5a44aa",
        "hints": [
          "Jeder Buchstabe bleibt an seiner Position im Wort.",
          "Gehe für V zweimal rückwärts, dann verfahre mit den anderen Buchstaben ebenso."
        ],
        "reward": "Zugang zum Archivraum",
        "zone": 0,
        "evidence": [
          {
            "title": "Pergamentzeile",
            "text": "Das Palimpsest zeigt V K P V G. Unter der Zeile: „Zwei Schritte zurück.“",
            "x": 39,
            "y": 60
          },
          {
            "title": "Randglosse",
            "text": "Jeder Buchstabe wurde um genau zwei Stellen vorwärtsgeschoben. Das Alphabet läuft kreisförmig.",
            "x": 65,
            "y": 56
          }
        ],
        "point": [
          86,
          46
        ]
      },
      {
        "name": "Archivfächer",
        "type": "route",
        "options": [
          "A",
          "B",
          "C",
          "D",
          "E",
          "F",
          "G",
          "H",
          "I"
        ],
        "length": 5,
        "hash": "248efbef1dbf2f574aa6ec959b0a1dca87d2628304c7006bcd66da5d412abebc",
        "hints": [
          "Auch das Fach zwischen den beiden Linksschritten zählt.",
          "Beginne bei I und verwende ausschließlich Bewegung zwischen Nachbarfeldern."
        ],
        "reward": "Kataloglasche",
        "zone": 0,
        "evidence": [
          {
            "title": "Fachregister",
            "text": "Oben: A B C. Mitte: D E F. Unten: G H I. Die Archivarinnen begannen beim untersten rechten Fach.",
            "x": 15,
            "y": 71
          },
          {
            "title": "Vermerk",
            "text": "Beginne beim Ausgangsfach. Geh ein Fach hinauf, zwei nach links und schließlich eines hinauf. Markiere jedes besuchte Fach.",
            "x": 35,
            "y": 54
          }
        ],
        "point": [
          16,
          48
        ]
      },
      {
        "name": "Archivschatulle",
        "type": "number",
        "options": [],
        "length": 0,
        "hash": "1b40d8380c9a66cac23e6f00b21ba39709705dfb0f9f8048151c6b954727ec6b",
        "hints": [
          "Der Fehler ist bei allen Einträgen gleich.",
          "Teile jede Zahl durch zwei und setze die Ergebnisse hintereinander."
        ],
        "reward": "Zeigerwerk",
        "zone": 1,
        "evidence": [
          {
            "title": "Kataloglasche",
            "text": "Die Regalnummern lauten 8, 12 und 6. Jede Zahl wurde versehentlich doppelt so groß eingetragen.",
            "x": 52,
            "y": 63
          },
          {
            "title": "Schatullenrand",
            "text": "Behalte die Reihenfolge der drei Einträge bei und verwende die korrigierten einstelligen Zahlen.",
            "x": 35,
            "y": 76
          }
        ],
        "point": [
          22,
          43
        ]
      },
      {
        "name": "Große Archiv-Uhr",
        "type": "dials",
        "options": [],
        "length": 4,
        "hash": "7cd2ccc023e96077dcc8d58b4dbd4ea4dcd8bd60d1584800fcc27f9863a9e591",
        "hints": [
          "Die Scheiben drehen sich einzeln im Uhrzeigersinn. Notiere zuerst die absoluten Richtungen, die du sicher kennst.",
          "Stelle dir die vier Richtungen auf einem Kompass vor. „Gegenüber“ bedeutet zwei Drehungen."
        ],
        "reward": "Archivsignal",
        "zone": 1,
        "evidence": [
          {
            "title": "Schlagwerk",
            "text": "Das Schlagwerk zeigt vier beschädigte Markierungen. Scheibe 3 zeigt zur Eingangstür im Westen. Scheibe 2 weist genau in die Gegenrichtung.",
            "x": 42,
            "y": 28
          },
          {
            "title": "Zeigerwerk",
            "text": "Aus dem Wartungsbuch: Scheibe 1 zeigt eine Vierteldrehung im Uhrzeigersinn nach Scheibe 2. Scheibe 4 zeigt genau gegenüber von Scheibe 1.",
            "x": 58,
            "y": 48
          }
        ],
        "point": [
          36,
          49
        ],
        "initial": [
          0,
          0,
          0,
          0
        ]
      },
      {
        "name": "Geheime Ausgangstür",
        "type": "sequence",
        "options": [
          "Rückgabe",
          "Siegel",
          "Öffnen"
        ],
        "length": 3,
        "hash": "a1bff68274268a3208c825bf077ee79458077311e2950c3e9745efca42e97d40",
        "hints": [
          "Die Hände müssen zuerst frei sein.",
          "Ordne Rückgabe und Siegel vor der Öffnung an."
        ],
        "reward": "Rückkehrfreigabe",
        "zone": 1,
        "evidence": [
          {
            "title": "Siegelkasten",
            "text": "Der Mechanismus verlangt zuerst die Rückgabe des Ausweises. Das Archivsignal bestätigt danach das Siegel.",
            "x": 12,
            "y": 37
          },
          {
            "title": "Türschild",
            "text": "Die Tür lässt sich erst nach dem Siegel öffnen. Alle drei Hebel sind erforderlich.",
            "x": 78,
            "y": 59
          }
        ],
        "point": [
          80,
          36
        ]
      }
    ]
  }
};
