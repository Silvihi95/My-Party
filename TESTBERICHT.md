# Testbericht · My-Party 6.2 Animal Racing Update

Stand 9. Dezember 2026.

| Umgebung | Geprüfte Funktionen |
| --- | --- |
| Physischer Mac, Chromium und WebKit | Elf drehbare 3D-Karts mit eigenen Fahrprofilen, vier klassische Karts in der Auswahl, Winterfiguren in beiden Spielen, animierte Modelle, Synthese des Tierlauts im Web-Audio-Pfad, vorhandene Sprachclips, vollständige Arcade-Partien und beide Pokalserien. Die Stichprobe im aktiven Kart-Chaos mit vier Sichtfenstern erreichte rund 61 FPS auf diesem Mac. |
| Emulierte iPhone- und iPad-Profile | Querformat, Größen der Touchflächen, Halten und Loslassen, Bremsen beim automatischen Gas, Sprung, Grab, Items in beiden Richtungen und die Rückfallsteuerung. Beim iPhone wurden Orientierungswerte, Bildschirmausrichtung, iOS-Freigabe, Ablehnung, fehlende Sensordaten, Wiederverbinden, Kalibrierung und manuelles Übersteuern automatisiert simuliert. |
| Physische Smartphones, Tablets und Gamepads | Für diesen Testlauf stand keines dieser Geräte zur Verfügung. Die Prüfung deckt weder den nativen iOS-Freigabedialog noch das Sensorverhalten, das Griffgefühl und die Bildrate auf physischer Mobilhardware ab. Die Gamepad-Eingabe wurde über eine simulierte Browser-Schnittstelle geprüft. |
| Regel- und Regressionstests | Lokale Firebase-Authentifizierung und Datenbankregeln, Mehrgeräte-Abläufe, My-Hits mit simulierter Spotify-Schnittstelle und die Fortsetzung vorhandener Escape-Room-Spielstände im Demo-Projekt. |

33 automatisierte Tests decken unter anderem die Neigungsprojektion für beide Querformate, Totzone, Glättung, Ausrichtungswechsel und die elf Fahrprofile ab. 66 simulierte Zweirundenfahrten mit gleich eingestellter KI ergaben je Strecke 6,3 bis 7,3 Prozent zwischen schnellstem und langsamstem Tier-Kart. Die Stichprobe vergleicht die Fahrprofile unter gleichen Bedingungen. Verschiedene menschliche Fahrstile und Item-Taktiken sind darin nicht enthalten.

Der Browser fordert die Sensorfreigabe beim Startklick an, wenn **Smartphone neigen** gewählt ist. Die Spiellogik verwendet nach der Freigabe die zur aktuellen Bildschirmausrichtung passenden Werte. [MDN zur Gerätefreigabe](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static) · [W3C zur Geräteausrichtung](https://www.w3.org/TR/orientation-event/)

# Spoilerfreier Testbericht · Point-and-Click-Update 5.1

Stand 9. Dezember 2026.

- Alle fünf Abenteuer wurden über die tatsächliche Spieloberfläche vollständig abgeschlossen. Der vollständige Durchlauf wurde in Chrome und in WebKit bei 320 CSS-Pixeln Breite wiederholt. Insgesamt wurden 15 Schauplätze und 80 Fortschrittsereignisse erreicht. Die Nachprüfung lag unter dem GitHub-Pages-Unterpfad.
- Die Durchläufe prüften Bild-Hotspots ohne Standardmarkierung, optionale Klickbereiche, interaktive Fächer und Dokumente, Inventarkombinationen, Rückwege, freigeschaltete Bildzustände, gespeicherte Positionen und das Wiederaufnehmen nach dem Neuladen.
- Zwei getrennte Browserprofile prüften QR-Einladung, gleichzeitigen Zugriff, gemeinsamen Fortschritt und Wiederaufnahme nach Offline-Unterbrechung gegen den Firebase-Emulator. Eine Einladung aus 5.0 sowie ein lokaler 5.0-Spielstand wurden mit der bisherigen Logik geöffnet.
- Die Engine- und Firebase-Regeltests sowie die vorhandene Browser-Suite für Katalog, klassische Spiele, Lobby und simuliertes Spotify liefen erfolgreich. Die Regeländerung ergänzt die Expeditionen als neuen Datenpfad.
- Die zehn bisherigen Schauplatzbilder bleiben erhalten. Die 15 mit integriertem ImageGen erzeugten JPEGs belegen rund 4,72 MB und werden beim Besuch geladen. Für jedes Abenteuer entstanden ein neuer Schauplatz, eine Nahaufnahme und eine Variante des freigegebenen Raums im Stil der bisherigen Grafik. Die PDF-Spielanleitung hat 19 Seiten mit aktualisierten Einstiegsseiten.

Die genannten Spielzeiten bleiben Richtwerte. Die Browserdurchläufe belegen die Lösbarkeit, enthalten aber keine unabhängigen Zeitmessungen mit neuen Spielergruppen. Spotify wurde über die bestehende simulierte Integration geprüft. Die Rätsel werden im Browser ausgewertet. Sie lassen sich technisch anhand der ausgelieferten Daten analysieren. Der Rollback-Tag für den vorherigen Stand heißt `my-party-pre-5.1`.

## Veröffentlichung von 5.1

Das Update ist seit dem 9. Dezember 2026 auf GitHub Pages verfügbar. Auf der öffentlichen Website wurden die Einstiege aller fünf Abenteuer, alle 15 neuen JPEGs, der Katalog, der aktuelle Service Worker und die klassische Lobby geprüft. In zwei getrennten Browserprofilen funktionierten Einladung und Fortsetzung im produktiven Firebase-Projekt. Auf beiden Geräten erschienen die gemeinsam aufgenommenen Gegenstände. Der Vergleich der produktiven Regeln vor und nach dem Deploy bestätigt, dass ausschließlich `escapeExpeditions` hinzugefügt wurde. [GitHub-Pages-Build](https://github.com/Silvihi95/My-Party/actions/runs/48304130884)

## Vorherige Prüfung von 5.0

# Testbericht · My-Party 5.0

Stand 9. Dezember 2026. Die Tests verwendeten einen lokalen HTTP-Server, Chrome, WebKit und das Demo-Projekt `demo-my-party`.

| Prüfung | Ergebnis |
| --- | --- |
| Bestehende Spiele | Alle 15 Einstiege mit Spielanleitung und die vorhandenen lokalen Spielabläufe, Tischmodus, Online-Controller, Turnier, geheime Rollen, Wiederverbindung und Statistik geprüft. Die Lobby-Tests berücksichtigen die automatische Auswertung neuerer Versionen. |
| Neue Spiele | Sieben spielfähige Varianten im iPhone-Browserprofil getestet, inklusive Rollenübergabe, verdeckter Eingaben, eigener Fragepakete und Bildsuche. |
| Startseite | 28 Karten und die Verknüpfung von Filtern geprüft. Die My-Mystery-Vorschau enthält zwölf öffentliche Fallnamen, drei Modi und einen Link zur separaten Fallbibliothek. |
| My-Escape, lokal | Alle fünf Räume über ihre tatsächlichen Browseroberflächen bis zum Abschluss gespielt. Zusammen 33 Mechanismen. Beide Szenen jedes Raums, Stufenhinweise, Inventarfunde, Kombinationen, Timer, Ton, Speichern, Neuladen und Neustart geprüft. Prüfwerte liegen außerhalb der Website. |
| My-Escape, online | Zwei getrennte anonyme Browserprofile im Firebase-Emulator. Einladung per Link und QR-Grafik, zusammengeführte gleichzeitige Funde, Fortschritt, Refresh und Rückkehr nach einer Verbindungsunterbrechung geprüft. |
| Firebase-Regeln | Zwei Testsuiten mit zugelassenen und abgewiesenen Zugriffen. Bestehende Rollenregeln unverändert. Separate Escape-Tests prüfen fremde Zugriffe, Schreibstruktur, höchstens fünf Gastplätze und unzulässige Fortschrittssprünge. |
| Teamwertung | Partyabend mit vier Teams, gemeinsamer Zwischenwertung, Wiederaufnahme und Siegerehrung. Bilderdetektiv mit bis zu vier Teams und eigener Wertung. |
| WebKit | Klassische Spieleinstiege, iPad-Tischmodus, Lobby und QR-Grafik. Alle fünf Escape Rooms zusätzlich bei 320 CSS-Pixeln und unter dem GitHub-Pages-Unterpfad durchgespielt. Chrome-Prüfung mit mehreren Viewports und emulierten Mobilgeräten. |
| Spotify | OAuth/PKCE, simulierte Playlist-Seiten, Player-Schnittstelle und Hit-Duell-Bonus bestanden. |
| PWA und PDF | Aktualisierte Cache-Version, Entfernung des Alt-Caches, lokales Zeichnen im Offlinebetrieb und PDF-Abruf. Die Spielanleitung enthält 19 Seiten, darunter zwei neue Seiten für Version 5.0. |
| Datenmengen | 39 JPEGs mit zusammen rund 4,41 MB. Davon rund 1,05 MB für 28 Vorschaubilder und 3,36 MB für Szenen und My-Mystery. Die Bilder werden bei Bedarf geladen. Neue Skripte und Seiten benötigen zusammen rund 101 KB. Die Spielanleitung liegt bei rund 201 KB. |

## Grenzen der Prüfung

- Die vorgesehenen Escape-Spielzeiten sind Richtwerte. Vollständige Browserdurchläufe belegen die Lösbarkeit. Unabhängige Zeitmessungen mit Testgruppen stehen aus.
- Die Karten- und Spielprüfungen liefen in emulierten Mobilprofilen. Physische iPhones und iPads sowie das Scannen eines QR-Codes mit einer Kamera gehörten nicht zur Prüfung.
- Der Spotify-Ablauf verwendet simulierte Dienstantworten. Ein echtes Konto mit Live-Audio und Playlistberechtigungen fehlt in den Messungen.
- Mengen, Formate, normalisierte Duplikate und Antwortoptionen wurden automatisiert geprüft. Eine redaktionelle Einzelabnahme des gesamten Altbestands steht aus.
- Escape-Hinweise und Prüflogik werden vom Browser benötigt. Der statische Host kann diese Daten nicht vor einer Analyse schützen. Die Grenzen der Raumrechte und der clientseitigen Auswertung stehen in der [README](README.md) und in [FIREBASE.md](FIREBASE.md).
- Der Ausgangsstand auf GitHub war `3084e1d`. Der Rollback-Tag lautet `my-party-pre-5.0`. Die live ausgelesenen Firebase-Regeln entsprachen dem Ausgangsstand und die Regeländerung für 5.0 fügt nur den getrennten Escape-Pfad hinzu.

## Wiederholung

`npm test` startet die Engine- und Inhaltsprüfungen. Mit lokalem Webserver startet `npm run test:browser` die Chrome-Suites. `npm run test:webkit` startet die WebKit-Suite. `npm run test:rules` benötigt die lokalen Firebase-Emulatoren. Die [README](README.md) enthält Start und URLs.

## Historische Prüfung von My-Party 4.0

Stand 7. Dezember 2026. Geprüft wurde der statische Paketinhalt an einem lokalen Webserver unter dem Unterpfad `/my-party/`. Die vollständige Browser-Suite lief automatisiert in Chromium 156. Zusätzliche Einstiegs- und iPad-Tests liefen in WebKit 26.5. Firebase Auth und Realtime Database liefen in einem lokalen Demo-Projekt mit Java 21.

| Prüfung | Beobachtung |
| --- | --- |
| JavaScript, Startseite und Routen | JavaScript-Syntax einschließlich eingebetteter Skripte und interne Ressourcen geprüft. Alle 15 Spielrouten öffneten sich mit dem jeweiligen „Wie funktioniert’s?“-Abschnitt. |
| Lokale Spiele | Durchgespielte Partien unter anderem in Top 10, Gleich gedacht!, Lügenbaron, Ohne Worte, Tickende Bombe, Stadt, Land, Chaos, Imposter und Party-Chaos. Teilabläufe in Schätzduell, Quiz-Arena, Höher oder tiefer?, Sag’s nicht!, Kritzel-Duell und Hit-Duell. Blitzduell als vollständige lokale Turnierpartie ausgeführt. |
| Lobby | Ein Gastgeber und drei getrennte anonyme Controller-Profile mit Teamzuweisung. Für alle 15 Spiele die jeweiligen Abläufe am Emulator durchlaufen. Hit-Duell mit Offline-Hinweisen und Smartphone-Zeitstrahl, Blitzduell am Hauptgerät. |
| Geheime Spielphasen | Fremde Rollen und Rohantworten im Emulator gesperrt. Gastgeberzugriff auf Rohantworten nach dem Schließen des zugehörigen Eingabeschritts beobachtet. Imposter-Wahl, letzter Tipp und Lügenbaron-Abstimmung im Browser geprüft. |
| Firebase-Regeln | Automatisierte erlaubte und verweigerte Lese- und Schreibvorgänge für Gast, Gastgeber, Raumfremde und anonyme Besucher. Sperre des Altpfads, doppelte Eingaben, veraltete Schritte, abgelaufene Frist, Zeichenberechtigung, Sperren, Ausschluss und Schließen verifiziert. |
| Wiederverbindung | Ein Controller ging offline, verband sich erneut und behielt seine Eingabe. Gast und Gastgeber konnten ihren Raum nach einem Seitenneuladen erneut betreten. Die Rollen und der Raumcode blieben unverändert. |
| Meisterschaft und Statistik | Automatische Spielübernahme und Siegerehrung in einer lokalen Meisterschaft und einem Raumturnier mit Blitzduell. 2/1-Punkte und Entscheidungsduell zusätzlich als Engine-Tests. Browser-Reload erzeugte keine doppelte Erfassung. Statistik-Export erzeugte die erwartete JSON-Datei. |
| Responsive Bedienung | Chromium bei 390 × 844, 768 × 1024, 1180 × 820 und 1440 × 900. Separate emulierte iPhone-, Android- und iPad-Profile für Spielabläufe. Lokale Zeichenfläche und Multiplayer-Zeichnung mit Pointer Events geprüft. In WebKit zusätzlich alle Spieleinstiege, der automatische Teamwechsel im iPad-Tischmodus, Raumerstellung und QR-Bild geprüft. |
| PWA | Installation, Entfernung des Alt-Caches und Offline-Start unter einem Unterpfad. Kritzel-Duell konnte offline gestartet und die PDF aus dem Cache geöffnet werden. |
| Spotify | Autorisierungsablauf mit simuliertem OAuth-Code, PKCE und Zustandsprüfung. Zweitseitiger Import mit den Antwortformen `item` und `track`, Einbettungsschnittstelle, Tauschen und Bonus trotz falscher zeitlicher Position geprüft. |
| Inhalte und PDF | Mengen, Normalisierung und Duplikate maschinell geprüft. Quizfragen haben vier unterschiedliche Optionen, Tabukarten je fünf Tabuwörter. PDF mit 17 Seiten und Inhalt für alle 15 Spiele und das Turnier geöffnet und per Textextraktion geprüft. |

## Verbleibende Einschränkungen

- Das Produktionsprojekt, ein echter Spotify-Account, Live-Playlistberechtigungen und tatsächliche Spotify-Audiowiedergabe wurden nicht genutzt. Der bereits eingerichtete Client muss auf der späteren öffentlichen URL mit dem Nutzerkonto zusammenpassen.
- Tests liefen in emulierten iPhone-, iPad- und Android-Profilen. Echte Hardware, Apple Pencil am iPad und das Scannen eines QR-Codes per echter Smartphone-Kamera stehen als praktische Freigabeprüfung aus.
- Die Top-10-Listen verwenden redaktionelle Kriterien. Die Inhalte beziehen sich unter anderem auf dokumentierte Datenstände. Redaktionelle und übernommene Fragen wurden stichprobenartig und formell geprüft. Eine unabhängige Einzelprüfung jeder Frage war nicht Teil des Tests.
- Die fortsetzbare Raumsitzung hängt am anonymen Konto im ursprünglichen Browser. Die Lobby überträgt die Gastgeberrolle nicht an ein anderes Gerät. Datenbankadministratoren können Räume nach Bedarf manuell aus der Instanz löschen.
- Wertungen für mündliche Hinweise, Zeichnungen, Plausibilität und sprachliche Doppeldeutigkeiten können Gastgeber entscheiden. Das Hauptgerät kennt die von ihm erzeugten Lösungen und Rollen.

## Wiederholung

`npm test` startet Inhalts- und Engine-Tests. Mit laufendem Demo-Emulator prüft `npm run test:rules` die Datenbankregeln. `npm run test:browser` führt lokale Spiele, verbundene Controller und den simulierten Spotify-Browserablauf aus. `npm run test:webkit` prüft die WebKit-Einstiege. Die README beschreibt den dazu benötigten Webserver.

## Veröffentlichungsstatus

Am 9. Dezember 2026 wurden die getesteten Realtime-Database-Regeln in `my-hits-5dd73` veröffentlicht und anschließend aus der Produktion zurückgelesen. Der Vergleich mit der Sicherung bestätigt, dass der neue Pfad `escapeRooms` die einzige Ergänzung ist und alle bisherigen Regeln identisch sind.

Der Rollback-Tag `my-party-pre-5.0` zeigt auf `3084e1d`. Dieser Stand enthält auch die bisherigen Firebase-Regeln. Der Release verwendet GitHub Pages im Repository `Silvihi95/My-Party`.

Der GitHub-Pages-Build für `cfaa96d` wurde erfolgreich abgeschlossen. Auf der öffentlichen Website wurden 28 Spielkarten und ihre Zielseiten, der Escape-Filter, die PDF-Anleitung, die Aktivierung des neuen Service Workers, der My-Mystery-Link und die Verbindung der klassischen Lobby geprüft. In zwei getrennten Browserprofilen wurden im produktiven Firebase-Projekt eine Escape-Einladung erzeugt, der QR-Code angezeigt, der Beitritt per Link getestet und die Synchronisierung von Funden in beide Richtungen sowie nach dem Neuladen bestätigt. [GitHub-Pages-Build](https://github.com/Silvihi95/My-Party/actions/runs/48298681661)
