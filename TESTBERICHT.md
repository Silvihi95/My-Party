# Testbericht für My-Party 4.0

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
