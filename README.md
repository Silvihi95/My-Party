# My-Party 4.0

My-Party ist eine deutschsprachige Spieleplattform mit 15 lokalen Spielen, einer gemeinsamen Smartphone-Lobby und einer Party-Meisterschaft. In der ZIP liegen die Dateien zum Betrieb eines statischen Webservers oder für GitHub Pages.

## Start

1. ZIP entpacken und im entpackten Ordner `python3 -m http.server 3000 --bind 127.0.0.1` ausführen.
2. `http://127.0.0.1:3000/index.html` aufrufen. Für den Einsatz auf mehreren Geräten die eigene GitHub-Pages-Adresse mit HTTPS verwenden.
3. Lokal direkt auf eine Spielkarte tippen. Online zuerst die [Firebase-Einrichtung](FIREBASE.md) durchführen. Ein iPad öffnet die Lobby als Gastgeber, Smartphones treten per Einladungslink, QR-Code oder zwölfstelligem Raumcode bei und markieren sich als bereit.
4. Die PDF öffnen oder im Spiel auf „Wie funktioniert’s?“ tippen. Die globale Lautstärke steht unter „Statistiken & Ton“.

Dateipfade sind relativ, damit Projektseiten unter `/repository/` funktionieren. Der erste Besuch braucht Netz. Nach der Installation des Service Workers stehen die lokalen Spielseiten und ihre Inhalte offline zur Verfügung. Lobby, echtes Spotify-Audio und Playlist-Import brauchen Netz.

## Veröffentlichung

- Die entpackten Webdateien an die Wurzel des eigenen GitHub-Pages-Verzeichnisses übernehmen. Bei einer `docs/`-Konfiguration die Dateien dort ablegen.
- Den bestehenden Spotify-Client verwenden oder im Hit-Duell eine eigene öffentliche Client-ID eintragen. Im Spotify-Dashboard die exakte Redirect-URI der veröffentlichten Hit-Duell-Seite ergänzen. Der Import ist von den Zugriffsrechten für die Playlist und den aktuellen Spotify-API-Beschränkungen des jeweiligen Clients abhängig.
- Die Firebase-Regeln selbst veröffentlichen. Die Version im Paket ist lokal geprüft. Eine Veröffentlichung könnte alte vierstellige Hit-Duell-Räume abschalten. Die Umstellung mit [FIREBASE.md](FIREBASE.md) koordinieren.

## Dateien

- [FIREBASE.md](FIREBASE.md) beschreibt Einrichtung, Berechtigungen und Umstellung der bisherigen Hit-Duell-Räume.
- [Spielanleitung.pdf](Spielanleitung.pdf) erklärt alle Spiele und die Meisterschaft.
- [AENDERUNGEN.md](AENDERUNGEN.md) beschreibt die Änderungen gegenüber Version 3.2.
- [INHALTE.md](INHALTE.md) nennt Umfang, Datenstände und Quellen.
- [TESTBERICHT.md](TESTBERICHT.md) listet die durchgeführten Tests und offenen Prüfungen.
- [DRITTLIZENZEN.md](DRITTLIZENZEN.md) enthält Lizenzangaben.

Die Web-App benötigt keinen Build-Schritt. Der Firebase-SDK-Browserbundle und die QR-Bibliothek liegen im Paket. Der Emulator und die Tests benötigen Node.js, die Firebase CLI und Java.

## Grenzen

Der Gastgeber behält die Verantwortung für Teamzuordnung und Spielleitung. Lokale Bestenlisten bleiben in dem Browser, der die Ergebnisse erfasst hat, und identifizieren Namen anhand ihrer Schreibweise. Private Geräte-Löschung oder der Verlust des anonymen Anmeldeprofils kann die Wiederaufnahme eines Raums verhindern. Ein laufender Raum bleibt beim gleichen Gastgeber. Die Version sieht keine automatische Übertragung der Gastgeberrolle vor.

## Browser-Tests wiederholen

Mit laufendem Demo-Emulator und Webserver zuerst `npx playwright install chromium` und dann `npm run test:browser` aufrufen. `PARTY_TEST_URL` kann die Projektadresse mit abschließendem Schrägstrich überschreiben. Für ein bereits installiertes Chromium unterstützt die Suite `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Die Spotify-Tests simulieren die Antworten von Spotify und benötigen kein Benutzerkonto.

Für WebKit stehen nach `npx playwright install webkit` zusätzliche Checks mit `npm run test:webkit` zur Verfügung.
