# My-Party 6.2 · Animal Racing Update

My-Party ist eine deutschsprachige Spieleplattform mit 15 klassischen Spielen, sieben weiteren Spielvarianten, sechs Arcade-Sportspielen, fünf digitalen Escape Rooms und einer Vorschau auf die eigenständige My-Mystery-Fallbibliothek.

## Lokal ausprobieren

1. Im Repository `python3 -m http.server 3000 --bind 127.0.0.1` ausführen und [My-Party öffnen](http://127.0.0.1:3000/).
2. Katalog, klassische Spielseiten, neue Pass-and-play-Spiele, persönliche Pakete, Partyabend und lokale Escape Rooms funktionieren ohne Firebase-Anmeldung. Die PDF enthält die neuen und bisherigen Spielregeln.
3. Für Smartphone-Controller und gemeinsame Escape Rooms lokal `npm install` und `npm run emulators` ausführen. Die vorhandene [Lobby im Demo-Modus](http://127.0.0.1:3000/lobby.html?emulator=1) verwendet den Emulator. My-Escape verwendet auf `localhost` und `127.0.0.1` automatisch das Demo-Projekt.
4. Zum Mehrgeräte-Test am Rechner unterschiedliche Browserprofile öffnen. Ein Einladungslink mit `127.0.0.1` verweist auf das Gerät, auf dem er geöffnet wird. Mobilgeräte erreichen den Server über diese Adresse nur auf demselben Rechner bzw. in einer lokalen Testumgebung mit gemeinsamem Host.

Die klassischen Smartphone-Controller, die Zwei-Team-Party-Meisterschaft und Spotify-Integration verwenden ihre vorhandenen Einstiege. Im neuen Partyabend können bis zu vier Teams über mehrere Spiele hinweg antreten und ihre Ergebnisse manuell eintragen. Bilderdetektiv bietet eine eigene automatische Wertung für zwei bis vier Teams.

Die Web-App benötigt keinen Build-Schritt. Alle Pfade sind projektseitenfähig. Service Worker und lokal ausgelieferte Skripte und Inhalte benötigen zuerst einen Online-Aufruf des Hosts. Neu betrachtete Grafiken werden bei der Nutzung separat gecacht. Firebase-Verbindungen, Spotify-Audio und Playlist-Import brauchen ihren jeweiligen Dienst. Die Musik- und Sturmgeräusche in My-Escape werden lokal per Web Audio erzeugt.

## Arcade & Sport

Die Kategorie **Arcade & Sport** führt zu My-Kart, My-Ski, My-Snowboard, Ski vs. Snowboard, My-Adventure Race, My-Minigolf, My-Bowling und My-Airhockey. My-Kart und die Winterrennen unterstützen bis zu vier Personen im Splitscreen. Minigolf und Bowling unterstützen bis zu sechs abwechselnde Personen und Airhockey zwei gleichzeitige Touch-Zeiger. Die QR-Lobby bleibt den bisherigen Mehrgeräte-Spielen vorbehalten.

Mit `npm run winter:local` startest du einen lokalen Host für [Ski vs. Snowboard](http://127.0.0.1:7356/My-Party/arcade/index.html?game=winterrace). Die [4-Berge-Skischaukel](arcade/SCHLADMING.md) umfasst die Hochalm als Einstieg, freie Abfahrten, Lifte und längere Rennen. Die [Arcade-Winterrennen](arcade/WINTERRENNEN.md) bleiben als eigene Variante spielbar.

Die Arcade-Spiele verwenden lokal ausgeliefertes WebGL 2, Web Audio und die Gamepad API. Bestzeiten und Einstellungen werden im verwendeten Browser gespeichert. Streams oder Anmeldungen sind für Arcade-Partien nicht erforderlich. Mit `npm run test:arcade-browser` lässt sich ein laufender lokaler Host prüfen. Der Standard-Port dafür ist `7356`, alternativ setzt `PARTY_TEST_URL` die Basisadresse.

My-Kart bietet Überraschungsboxen in regulären Rennen und im dichteren Arcade-Chaos-Modus. Zeitfahren und die Einstellung **Ohne Items** bleiben dort frei von Boxen. In den Winterrennen lassen sich Winterboxen über **Arcade-Chaos** steuern. Chaos-Ergebnisse haben eigene lokale Bestenlisten.

Für Person 1 setzen Punkt und Komma Items nach vorn bzw. hinten ein. Die weiteren Tastensätze sind Z/X, N/M und B/C. Dazu kommen R1/L1 am Gamepad und ◆↑/◆↓ auf Touch. In My-Kart bleibt Eingabe bzw. A/Kreuz als alternative Taste für den Einsatz nach vorn verfügbar.

Die Arcade-Spiele zeigen kurze Kommentare zum Spielverlauf. Die selbst gehosteten Qwen3-TTS-Clips laden einzeln bei Bedarf. Über **Gesprochene Kommentare** und den Schalter in der Partie lassen sich die Stimmen unabhängig von Text, Musik und Effekten abschalten.

In den Rennspielen kann Person 1 **Smartphone neigen** wählen. Empfindlichkeit und Totzone stehen im Spielmenü. **Kalibrieren** richtet die Lenkung in der aktuellen Halteposition neu aus. Falls der Browser nach der Gerätefreigabe fragt, erscheint sie beim Start. Touch, Tastatur und Gamepad sind auch während der Neigungslenkung bedienbar. Mit **Automatisch · Person 1** beschleunigt das Spiel für die erste Person. Beim Bremsen setzt diese Automatik aus.

My-Kart zeigt elf Tierfiguren und ihre Rennfahrzeuge in der drehbaren 3D-Auswahl. Die klassischen vier Karts bleiben im Auswahlmenü. Für die Winterrennen stehen zwölf menschliche Fahrer mit individuell kombinierbarer Winterausrüstung zur Auswahl.

## My-Escape 5.1

In jedem der fünf Abenteuer sind drei Schauplätze über Türen und Durchgänge verbunden. Gegenstände und Durchgänge lassen sich direkt im Bild öffnen. Dokumente, Fächer, Schalter und Mechanismen haben eigene Nahansichten. Im Inventar können zwei Fundstücke auf einer Arbeitsfläche kombiniert werden. `Klickbereiche` zeigt auf Wunsch die bedienbaren Bildstellen. `Notizen` sammelt bereits geöffnete Dokumente und die bisherige Handlung. Ton und Timer sind optional.

Im gemeinsamen Raum tragen die Beteiligten auf bis zu sechs Geräten zum selben Fortschritt bei und bewegen sich unabhängig voneinander. Der Einladungslink funktioniert nach dem Neuladen weiter. Bereits gestartete Partien aus 5.0 öffnen über ihren alten Einladungslink weiterhin die bisherigen Rätsel. Entsprechende lokale Spielstände lassen sich auf der Startseite des jeweiligen Escape Rooms separat fortsetzen.

Alle bisherigen Hauptbilder bleiben erhalten. Die zusätzlichen Räume, Instrumentenansichten und freigegebenen Bildzustände werden beim Besuch geladen. Die Lösungsprüfung läuft im Browser und bietet keinen Schutz gegen eine technische Analyse des ausgelieferten Spiels. In den gemeinsam gespeicherten Fortschritt gehen Zeitpunkte und freigegebene Ereignisse ein.

## Veröffentlichung

Vor einem Produktionsdeploy die bisherige GitHub-Pages-Revision und die aktuellen Firebase-Regeln sichern. Das Ziel bleibt das bestehende Projekt `my-hits-5dd73`. Die Point-and-Click-Abenteuer verwenden den zusätzlichen Pfad `escapeExpeditions`. Die früheren Escape-Spielstände verbleiben unter `escapeRooms`. Der bestehende Regelbereich `partyRooms` und die Spotify-Redirect-URI müssen beim Rollout funktionsfähig bleiben. Die vorhandenen URLs und den Offline-Cache nach dem Rollout prüfen.

## Dateien

- [FIREBASE.md](FIREBASE.md) beschreibt Einrichtung, Berechtigungen und Umstellung der bisherigen Hit-Duell-Räume.
- [Spielanleitung.pdf](Spielanleitung.pdf) erklärt alle Spiele und die Meisterschaft.
- [AENDERUNGEN.md](AENDERUNGEN.md) beschreibt die Änderungen an der Plattform.
- [INHALTE.md](INHALTE.md) nennt Umfang, Datenstände und Quellen.
- [TESTBERICHT.md](TESTBERICHT.md) listet die durchgeführten Tests und offenen Prüfungen.
- [DRITTLIZENZEN.md](DRITTLIZENZEN.md) enthält Lizenzangaben.

Die Web-App benötigt keinen Build-Schritt. Der Firebase-SDK-Browserbundle und die QR-Bibliothek liegen im Paket. Der Emulator und die Tests benötigen Node.js, die Firebase CLI und Java.

## Grenzen

Die Web-App liefert die für die Rätsel benötigte Logik, Hinweise und Vergleichswerte an den Browser. Die Eingaben werden mit SHA-256-Fingerabdrücken verglichen. Kleine Lösungsräume bleiben für technisch versierte Zugriffe rekonstruierbar, und Browsercode kann manipuliert werden. Vertrauliche Lösungen und manipulationssichere Wertung wären nur mit zusätzlicher serverseitiger Rätselprüfung möglich. Das Repository und der Webhost enthalten keine separate Klartext-Lösungsliste. Alle Escape-Spielstände enthalten lediglich Fortschrittsdaten und keine Eingaben oder Lösungswörter.

Gemeinsame Escape Rooms haben einen Gastgeber und fünf feste Gastplätze. Wer seinen Einladungslink und sein anonymes Browserprofil wiederverwendet, behält den Platz. Freigabe und Bereinigung ungenutzter Räume erfolgen administrativ. Eingeladene Clients können gemeinsam Fortschritt schreiben. Die Firebase-Regeln begrenzen Feldwerte und Übergänge, während der Browser die Rätselantwort bewertet.

Der Gastgeber behält die Verantwortung für Teamzuordnung und Spielleitung. Lokale Bestenlisten bleiben in dem Browser, der die Ergebnisse erfasst hat, und identifizieren Namen anhand ihrer Schreibweise. Private Geräte-Löschung oder der Verlust des anonymen Anmeldeprofils kann die Wiederaufnahme eines Raums verhindern. Ein laufender Raum bleibt beim gleichen Gastgeber. Die Version sieht keine automatische Übertragung der Gastgeberrolle vor.

## Browser-Tests wiederholen

Mit laufendem Demo-Emulator und Webserver zuerst `npx playwright install chromium` und dann `npm run test:browser` aufrufen. `PARTY_TEST_URL` kann die Projektadresse mit abschließendem Schrägstrich überschreiben. Für ein bereits installiertes Chromium unterstützt die Suite `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Die Spotify-Tests simulieren die Antworten von Spotify und benötigen kein Benutzerkonto.

Für WebKit stehen nach `npx playwright install webkit` zusätzliche Checks mit `npm run test:webkit` zur Verfügung. `npm run test:escape-browser` prüft mit laufendem Demo-Emulator Mehrspielerbetrieb und die Kompatibilität mit alten Escape-Partien.
