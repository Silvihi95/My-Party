# Winterrennen in My-Party

## Lokal spielen

Starte im Projektordner `npm run winter:local`. Der Server braucht nur Node.js und bindet sich an `127.0.0.1`. Das Spiel läuft unter einem statischen Unterpfad wie bei einer GitHub-Projektseite.

- [Ski vs. Snowboard](http://127.0.0.1:7356/My-Party/arcade/index.html?game=winterrace)
- [My-Ski](http://127.0.0.1:7356/My-Party/arcade/index.html?game=ski)
- [My-Snowboard](http://127.0.0.1:7356/My-Party/arcade/index.html?game=snowboard)

## Rennen und Eingabe

| Strecke | Länge | Verlauf |
| --- | ---: | --- |
| Lärchenwiese | 620 m | Breite Waldpiste, Almhütte und eine Einfahrt zur seitlichen Abkürzung |
| Adlergrat | 760 m | Offener Grat, stärkere Bodenwellen und ein schmaler Abschnitt an der Lifttrasse |
| Schwarzer Kessel | 920 m | Steile Kurven, dunkle Felswände und eine enge Abkürzung durch die Kesselflanke |

Ski reagieren direkt auf Kantenwechsel und bremsen stärker. Das Snowboard gleitet länger auf der Geraden und springt höher. Im gemischten Rennen kannst du die Sportart für Person 1 wählen. Beim Splitscreen wechseln sich Ski und Board ab. Es gibt drei KI-Stufen, zwölf Fahrer, drei Schneevarianten, optionale Winterboxen und markierte Boosts in den direkten Abfahrtsrennen. Zeitfahrten, klassische Skidisziplinen, Freestyle, Freeride und der Alpenpokal bleiben über ihre jeweiligen Einstiegspunkte erreichbar.

Auf Touch lenkst du mit dem linken Daumen und bedienst Bremse, Sprung und Items rechts. Unter **Steuerung, Wetter & Grafik** findest du Pfeile als Alternative zum Joystick, Neigungslenkung, Lenkgefühl und Automatikgas für Person 1. Bei Tastatur und Gamepad stehen die Belegungen unter **Steuerung & Regeln**.

## Technik, Assets und Grenzen

- Das Rennen verwendet die mitgelieferte Three.js-Version und WebGL 2. Gelände, Figuren, Liftanlagen, Streckendetails und Effekte werden im Spiel erzeugt. Die drei Streckenbilder und zwölf Fahrerporträts sind Renderings dieser Modelle.
- Das Titelmotiv [winter-alpine.jpg](../assets/arcade/winter-alpine.jpg) entstand für dieses Projekt mit dem integrierten ImageGen-Werkzeug. Der verwendete Prompt lautet „Stylized-concept game menu key art, wide cinematic composition. Original high-end alpine arcade racing game. View from behind and slightly right of human ski racer in paprika-rust technical winter jacket, anthracite pants and ivory helmet and ski goggles, crouching and carving with two poles and two skis, and a second distant mint-jacket snowboard racer. Foreground action in right half. Alpine downhill race piste with windblown snow, muted firs, distant sharp rocky Alps and cable chairlift high left. Golden late-afternoon sunlight through soft icy blue haze, color palette icy blue, deep teal, ivory, warm coral. Art-directed shading like a refined 3D game cinematic with naturalistic fabric, snow and mountain texture. Clean sky upper left for HTML overlay. Wide 3:2. No text, numbers, logos or borders.“
- Wind, Kantengeräusche, Countdown und weitere Wintereffekte entstehen lokal per Web Audio. Die vorhandenen Sprecherdateien werden bei Bedarf geladen. Die [Drittlizenzen](../DRITTLIZENZEN.md) nennen die mitgelieferten Bibliotheken.
- **Hoch** rendert im Solo-Rennen einen dynamischen Lichtschatten. Splitscreen und niedrigere Grafikstufen verwenden weiche Bodenschatten. Die Grafikauflösung passt sich der Bildrate an. Sparsame Qualität reduziert zusätzlich Gelände- und Partikeldetails.
- Online-Lobby und Party-Meisterschaft hatten keinen Anschluss an die Arcade-Winterrennen. Die Winterrennen laufen lokal mit bis zu vier Personen. Alpenpokal und Übergabe der Winterzeit an My-Adventure Race nutzen weiterhin ihre bestehenden Einstiegspunkte. Frühere Einstellungen für Strecke, Abfahrt, Wetter und Steuerung bleiben lesbar. Die neue Fahrerauswahl speichert sich separat.
- Die Assets liegen unter relativen Pfaden und der Service Worker speichert besuchte Ansichten und Grafiken. Browser ohne WebGL 2 zeigen beim Start einen Hinweis zur Grafikunterstützung.

## Prüfung

`npm test` und `node --test arcade/tests/*.mjs` prüfen unter anderem Ski- und Boardphysik, KI, Rennen, Parkelemente, Abkürzungen und Fahrer-Rigs. `npm run test:winter-browser` prüft die Spieloberfläche, Eingaben, Rennabschlüsse und den Cache in Chromium und WebKit. Für den lokalen Host ist die Basisadresse `PARTY_TEST_URL=http://127.0.0.1:7356/My-Party/`. Mit `PARTY_WINTER_SCREENSHOTS` lassen sich die Browserbilder in einem angegebenen Ordner ablegen.

Die visuelle Mobilprüfung verwendet WebKit mit simulierten iPhone- und iPad-Ansichten. Gamepad-Eingaben wurden über die Browser-API simuliert. Physische Mobilgeräte und Controller sind in diesem Prüfaufbau offen.

Auf dem verwendeten Mac erreichte Chromium bei sparsamer Grafik im Vierer-Splitscreen rund 61 Bilder pro Sekunde. Der Browsertest hat zudem den Start aus dem Service-Worker-Cache und den Wechsel von der Winterabfahrt zur nächsten Rätselstation in My-Adventure Race durchgespielt.
