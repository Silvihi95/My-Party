# Firebase für My-Party 4.0

Das öffentliche Webprofil steht in `js/firebase-config.js` und verwendet `my-hits-5dd73`. Die Firebase-Web-API-ID ist ein Client-Bezeichner. Zugriffsschutz entsteht durch Authentifizierung und Datenbankregeln. Dienstkontoschlüssel, Spotify-Client-Secret und Datenbank-Admin-Schlüssel gehören weder in die Webdateien noch in ein öffentliches Repository.

## 1. Lokal prüfen

1. Java 21 und eine aktuelle Node.js-Version installieren.
2. Im entpackten Ordner `npm install` aufrufen. Die Abhängigkeiten dienen der Prüfung. Die Website benötigt sie nicht.
3. In einem Terminal `npm run emulators` ausführen. Die CLI verwendet das Demo-Projekt `demo-my-party`, die Datenbank auf Port 9000 und Auth auf Port 9099.
4. In einem zweiten Terminal einen Webserver mit `python3 -m http.server 3000 --bind 127.0.0.1` starten. `http://127.0.0.1:3000/lobby.html?emulator=1` öffnen. Den Einladungslink in einem getrennten Browserprofil aufrufen, damit zwei anonyme Identitäten entstehen.
5. Mit laufendem Emulator `npm run test:rules` ausführen. Die Tests verwenden ausschließlich die lokale Datenbank.

## 2. Bestehendes Projekt vorbereiten

1. In der Firebase Console das Projekt **my-hits-5dd73** auswählen.
2. Unter **Authentication → Sign-in method** prüfen, dass **Anonym** aktiviert ist.
3. Unter **Authentication → Settings → Authorized domains** die endgültige Site-Domain prüfen oder ergänzen. Bei GitHub Pages ist das beispielsweise `nutzername.github.io`, ohne Repository-Pfad. Bei eigener Domain den tatsächlichen Host eintragen.
4. Unter **Project settings → General → Your apps** die bestehende Web-App auswählen. `projectId`, `authDomain`, `apiKey`, `appId` und `databaseURL` mit `js/firebase-config.js` vergleichen. Die Datenbank-URL für die vorhandene Instanz lautet `https://my-hits-5dd73-default-rtdb.europe-west1.firebasedatabase.app`. Bei einem abweichenden Dashboard-Wert den überprüften Wert übernehmen.
5. Unter **Realtime Database → Data** gegebenenfalls einen Export der eigenen Daten anfertigen. Unter **Rules** auch die bisherigen Regeln sichern. Falls in der Instanz weitere Apps eigene Bereiche verwenden, deren ausdrücklich benötigte Regeln beim Zusammenführen berücksichtigen. Keine allgemeinen Freigaben an der Wurzel setzen.

## 3. Regeln und Website im selben Wartungsfenster umstellen

1. Alte Hit-Duell-Partien abschließen. Die vierstelligen Einladungen der Version 3.2 verwenden `rooms` mit bisher öffentlichem Zugriff, einschließlich Spielzustand und Steueranfragen. Das neue Hit-Duell synchronisiert Controller über `partyRooms`.
2. Im Projekt die richtige Realtime-Database-Instanz öffnen und den Tab **Rules** wählen.
3. Den Inhalt von `database.rules.json` einsetzen. Wenn weitere produktive Pfade existieren, die geprüften Pfadregeln anwenden und Wurzelfreigaben ausschließen.
4. **Publish** in der Firebase Console wählen. Die neuen Regeln sperren `rooms` und ersetzen das öffentlich zugängliche Altsystem. Alte Datensätze bleiben vorhanden. Laufende Alträume lassen sich wegen der fehlenden verifizierten Gastgeberidentität und des abweichenden Formats nicht sicher fortsetzen.
5. Die neue Website veröffentlichen und eine neue Einladung erzeugen. Prüfen, ob ein Gast beitreten, seinen Namen und Status ändern sowie eine Runde spielen kann. Die lokalen Spiele brauchen keine Änderung im Spotify-Client, sofern die URL gleich bleibt.
6. Bei einer neuen URL die genaue Spotify-Redirect-URI ergänzen. Beispiel `https://nutzername.github.io/my-party/games/my-hits/index.html`. Spotify kann im Entwicklungsmodus Zugriffsbeschränkungen für Nutzer, Client und Playlist anwenden. Mit einer Playlist testen, für die das verwendete Konto Zugriff hat. Import und Wiedergabe getrennt prüfen.

Vorhandene Spotify-Playlistlisten, Browser-Token und lokale Statistiken bleiben am gleichen Ursprung im Browser. Bei einem Origin-Wechsel gelten die Speichergrenzen des Browsers. Altdaten aus den Prototyp-Lobbys haben kein neues Raumformat. Die neuen Regeln erlauben den Zugriff über neu erzeugte zwölfstellige Codes.

## 4. Berechtigungen und Betrieb

- Listen der Raumcodes, vollständige Raum-Snapshots und der alte Pfad `rooms` sind von außen gesperrt. Der zufällige zwölfstellige Raumcode berechtigt zum Beitritt in einen geöffneten Raum. Der Gastgeber kann Beitritt sperren, Gäste entfernen, sie wieder zulassen oder den Raum schließen.
- Authentifizierte Gäste ändern ihren eigenen Namen, Bereitschaftsstatus und ihre Verbindungskennung. Nur der Gastgeber schreibt Ablauf, Teamzuordnung und veröffentlichte Wertung. Eine Runde übernimmt Teams und Teilnehmer vom Runden- beziehungsweise Partiestart.
- Geheime Rollen werden pro Empfänger gespeichert. Ein Controller kann nur seine aktuelle Rolle abrufen. Eigene Eingaben bleiben bis zur Auswertung für andere gesperrt. Auch der Gastgeber erhält gesammelt erst nach dem Schließen des betreffenden Eingabeschritts Zugriff auf Eingaben. Das Hauptgerät erzeugt Rollen und Lösungen und kennt diese dadurch. Öffentliche Inhalte der lokalen Spiele enthalten naturgemäß auch Antwortschlüssel.
- Das Hauptgerät ist die Spielleitung. Es kann anwendungsbedingt den Auswertungszeitpunkt wählen und Ergebnisse moderieren. Dieses reine Client-System verifiziert keine Fairness gegen einen absichtlich manipulierenden Gastgeber.
- Anonyme Identitäten bleiben im ursprünglichen Browserprofil. Firebase setzt den Status bei Verbindungsverlust zurück, sobald der Server den Abbruch feststellt. Derselbe Browser setzt den Raum danach fort. Das Schließen sperrt Raumzugriffe; es erfolgt keine automatische Löschung. Alte Daten können Projektadmins nach entsprechender Entscheidung in der Firebase Console löschen. Bestandsdaten aus `rooms` nur löschen, wenn sie nicht mehr benötigt werden.

Alle Tests dieser Lieferung wurden mit lokalen Diensten ausgeführt. Änderungen in der Firebase Console erfordern Zugriff des Projekteigentümers.

## My-Escape in Version 5.0

Die Regeln ergänzen den Pfad `escapeRooms/<Raumcode>` im vorhandenen Realtime-Database-Projekt. Die bestehenden Spielbereiche und Regeln für private Lobby-Rollen gehen unverändert in das Regelpaket ein.

- Ein signierter anonymer Browser erstellt den Raum mit einem kryptografisch zufälligen zwölfstelligen Code. Inhaber des Links können nach Anmeldung den Raumtyp und nach Aufnahme auf einen festen Gastplatz den gemeinsamen Spielstand lesen. Auflistung von Räumen, Gastplätzen und Gast-IDs ist gesperrt.
- Der gemeinsame Spielstand enthält eine Versionsnummer, die Raumkennung, den Mechanismusindex, erkundete Objekte, die Hinweisstufe und zwei Zeitwerte. Die Regeln prüfen erlaubte Felder, Raumgrenzen und fortlaufende Übergänge. Anonyme Fremde können keine Spielstände verändern. Eingeladene Gruppenmitglieder arbeiten im selben Stand, daher ist die serverseitige Integrität auf Struktur und Übergänge begrenzt.
- Änderungen verwenden Transaktionen. Gleichzeitige Objektfunde führen beim Wiederholen der Transaktion ihre Fundmarkierungen zusammen. Fortschritt und Timer überdauern Verbindungsabbrüche. Der Raumcode und das anonyme Browserprofil sind für die Wiederaufnahme des bisherigen Platzes erforderlich.
- Beim Testen auf `localhost` oder `127.0.0.1` verbindet sich My-Escape mit den lokalen Auth- und Datenbankemulatoren. Die reale Firebase-Konfiguration gilt für die veröffentlichte Website.
- Eine automatische Bereinigung der Räume ist ohne Backend nicht eingerichtet. Ein Administrator kann inaktive Escape-Daten bei Bedarf entfernen. Die Regeltests für Zugriffe und Datenstruktur laufen mit `npm run test:rules`.


## Point-and-Click-Abenteuer in 5.1

`escapeExpeditions/<Raumcode>` ergänzt die bestehenden Regelpfade. Der vorhandene Bereich `escapeRooms` bedient Einladungen und Spielstände der ersten Escape-Fassung weiter. Der lokale Schlüssel dieser Fassung bleibt ebenfalls erhalten.

Eine Expedition hat einen Gastgeber und fünf feste Gastplätze. Nur die zugelassenen Browser dürfen den Fortschritt lesen. Jede Aktion speichert einen eigenen serverseitigen Zeitstempel. Dadurch überschreiben sich gleichzeitige Funde nicht. Die Regeln erlauben ausschließlich die definierten Ereignisnamen und prüfen ihre Voraussetzungen anhand des vorhandenen Fortschritts. Die Browser können unterschiedliche Schauplätze und Nahansichten geöffnet haben. Die Inventarstücke und Freigaben werden gemeinsam gespeichert. Die eigentliche Lösungsprüfung bleibt im Browser.

`node scripts/sync-escape-rules.mjs` gleicht den neuen Regelzweig mit den Ereignissen aus `adventure/explore-data.js` ab. Die bisherigen Regelzweige bleiben dabei erhalten. Vor einem Deploy werden die produktiven Regeln für den Rollback gesichert und mit der geplanten Änderung verglichen.
