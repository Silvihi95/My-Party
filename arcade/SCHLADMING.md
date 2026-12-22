# 4-Berge-Skischaukel Schladming

Starte `npm run winter:local` und öffne [Ski vs. Snowboard](http://127.0.0.1:7356/My-Party/arcade/index.html?game=winterrace). **Frei erkunden** beginnt standardmäßig vor der Hochalm auf der Reiteralm. Von der Terrasse führt die Abfahrt ins Gebiet der Piste 2. Die Schaltfläche **Anhalten** öffnet die Hütteneinkehr. Mit **Weiterfahren** kehrst du jederzeit auf die Piste zurück.

## Fahren und orientieren

- Pfeiltasten oder linker Gamepad-Stick lenken. **↑**, rechter Trigger oder **Tempo** schiebt bei niedriger Geschwindigkeit an und geht bei schneller Fahrt in die Hocke. **↓**, linker Trigger oder **Bremse** bremst bis zum Stillstand. **Eingabe**, **A/Kreuz** oder **Sprung** hebt ab.
- Die Richtung folgt deinen Eingaben. Gefälle, Schnee und Kantendruck verändern Beschleunigung und Seitenhalt. Das Snowboard baut die Kante langsamer auf und gleitet länger. Automatiktempo und die optionale Tempohilfe sind standardmäßig aus.
- **M** öffnet den Pistenplan. Ziehen verschiebt die Karte. **+**, **−** und das Mausrad zoomen. **Ich** zentriert die eigene Position. Tippe auf eine Piste, Hütte oder Station, um sie als Wegpunkt zu markieren.
- Bremse an einer Liftstation und wähle **Einsteigen**. **E** und **X/Quadrat** funktionieren ebenfalls. Berg- und Talfahrt folgen der kartierten Trasse. Wer Schnellreisen im Menü aktiviert, erreicht im Pistenplan bereits besuchte Stationen erneut.
- **Wetter & Licht** im Spiel wechselt zwischen Morgen, Mittag und Abend sowie Sonne, Schneefall und Hartschnee.

## Wettbewerbe

| Abfahrt | Ungefähre Länge | Pisten |
| --- | ---: | --- |
| Hochalm & Finale Grande | 4,0 km | 2, 2a, 4 |
| Gasselhöhe bis Gleiming | 4,6 km | 1, 1a |
| Hochwurzen bis Schladming West | 5,5 km | 33, 37, 38 |
| Planai · WM-Damenstrecke | 4,4 km | 2 |
| Planai · WM-Herrenstrecke | 3,9 km | 1 |
| Hauser Kaibling · Osthang und Prenner | 4,7 km | 9a, 2, 2a |

Einzelrennen und Langstrecke haben drei KI-Gegner. Im Zeitrennen fährst du gegen deine lokal gespeicherte Bestzeit. Der 4-Berge-Wettbewerb summiert vier Abfahrtszeiten. Die angezeigten Kontrollpunkte sichern den Streckenverlauf. Wenn du dich weit von der Route entfernst, setzt **Zum Kontrollpunkt** den Fahrer gegen zehn Sekunden Strafzeit zurück. **Arcade · Splitscreen** öffnet die bisherigen kurzen Rennen. My-Ski, My-Snowboard, Alpenpokal und die Adventure-Winteretappe bleiben über ihre gewohnten Einstiegspunkte erreichbar.

## Kartierung und Vereinfachungen

Die vier Skiberge liegen in einer kontinuierlichen Geländefläche. Der Nordrand enthält das Ennstal, Schladming und das Dachsteinmassiv. Die Wettkampfabfahrten setzen kartierte Pistenabschnitte zusammen. Wo die kartierten Mittellinien an Stationsplätzen auseinanderliegen, ergänzen kurze spielbare Verbindungslinien die Wettkampfstrecke. Die Talverbindungen über Pichl, Planai West und Mitterhausalm sind anhand von Pisten und Liften im Pistenplan auffindbar.

Die OSM-Stichprobe umfasst 369 einzelne Pistenlinien und 58 Lifttrassen im regionalen Ausschnitt. Einzelne Linien teilen eine Pistennummer, manche haben keine Nummer oder Einstufung. Der Ausschnitt kann Anlagen angrenzender Gebiete mit enthalten. Die Pistenbreite wird im Spiel angenähert. Liftstützen, Kabinen, Stationsbauten, Ortsgebäude, Schneelage, Beschneiung und Waldverdichtung sind vereinfachte Spielmodelle. Die Fahrtzeit der Lifte ist gekürzt. Unterkunft, Terrasse und Fasslbar liegen am kartierten Standort der Hochalm. Das Modell interpretiert die öffentlich beschriebene und sichtbare Architektur mit eigenen Formen. Innenräume und Zimmer sind nicht begehbar.

- [OpenStreetMap-Lizenz](https://www.openstreetmap.org/copyright) und [OpenSnowMap-Datenbeschreibung](https://www.opensnowmap.org/iframes/data.html)
- [Hochalm und Unterkunft](https://www.hoch-alm.at/)
- [Betreiberinformationen zur 4-Berge-Skischaukel](https://www.planai.at/de/aktivitaeten/skifahren/4-berge-skischaukel-schladming) und [Verbindung bei Mitterhausalm](https://www.hauser-kaibling.at/de/aktivitaeten/skifahren/skigebiet)
- [Datennachweise, Modellgrenzen und herunterladbare Ableitungen](../assets/schladming/quellen.html)

## Technik

Das Copernicus-Raster enthält auf rund 27,7 × 25,3 km Höhenwerte in einem lokalen Raster mit 36 m Abstand. In der 3D-Ansicht wechseln grobe Fernkacheln zu detaillierten Geländekacheln mit Pisten, Wald und Gebäuden rund um den Fahrer. Eine nahe Kachel wird pro Frame nachgeführt. Unbenutzte Detailmeshes und Beschriftungstexturen werden freigegeben. Die Weltdaten, Höhenwerte und vier Spielvorschauen werden lokal ausgeliefert. Im Spiel werden keine Kartenkacheln oder Geodienste abgefragt.

`scripts/import-schladming.mjs` baut die beiden Datenassets aus einem GeoTIFF und lokal vorliegenden Antworten des OpenStreetMap-Map-Endpunkts. Verwendet wurden 24 überlappende Ausschnitte zwischen 47,331° und 47,422° N sowie 13,540° und 13,861° E. Der optional installierte GeoTIFF-Decoder dient nur zur Datenaufbereitung. GitHub Pages braucht keinen Build-Schritt.

## Prüfen

`npm test` fährt alle sechs Strecken mit beiden Sportarten durch und prüft Geschwindigkeit, Bremsen, Gelände und Stationsanschlüsse. `npm run test:schladming-browser` prüft die Hochalm, Tastatur und Gamepad, den Wechsel von Piste 2 auf Piste 1, Karte, Gondel, Sessellift, Schnellreise und vollständige lange Abfahrten in Chromium. Die mobilen Touch- und Layoutprüfungen laufen in WebKit. Setze `PARTY_TEST_URL=http://127.0.0.1:7356/My-Party/` für den lokalen Host und optional `PARTY_SCHLADMING_SCREENSHOTS` für Bildschirmaufnahmen.

Im Chromium-Browsertest lagen das Zeitrennen bei 3:35 und die Langstrecke bei 5:49. An der Reiteralm wurden auf dem verwendeten Mac bei mittlerer Grafik rund 61 FPS gemessen. Die Touch- und Wetterprüfung lief mit simuliertem iPhone 13 und iPad Mini in WebKit. Der Offline-Start nach einem vorherigen Besuch und die bisherigen Arcade-Browsertests wurden ebenfalls geprüft.
