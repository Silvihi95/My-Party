MY-KART – Steuerungs- und Grafikupdate (Testversion)
Basis: dein hochgeladenes Repository My-Party 6.2.0.

Installation:
1. ZIP entpacken. In GitHub im Repository My-Party den bestehenden Ordner arcade öffnen.
2. Die sechs Dateien aus arcade/ dieser ZIP dort hochladen und die gleichnamigen Dateien ersetzen. Nicht den gesamten Ordner löschen.
3. Optional tests/kart-comfort.test.mjs im bestehenden tests-Ordner ergänzen.
4. Commit: Improve My-Kart driving and mobile controls
5. Nach dem GitHub-Pages-Deployment die Spielseite neu laden.

Neue Einstellungen: Touch-Lenkung (Analog-Joystick oder Pfeile), Rennkamera (Dynamisch oder Übersicht), Fahrhilfe (Komfort, leicht oder manuell). Automatisches Gas ist bei neuen Touch-Einstellungen voreingestellt. Bereits gespeicherte Einstellungen bleiben erhalten. Smartphone neigen ist weiterhin separat auswählbar. Der Joystick übersteuert die Neigungslenkung während der Berührung. Die Komfort-Fahrhilfe folgt der Strecke auch ohne Lenkeingabe; für einen anspruchsvolleren Wettbewerb leichte oder manuelle Fahrhilfe wählen.

Neu: geglättete Kamera, unterschiedliche Bildwinkel in Hoch-/Querformat, Streckenübersicht im Solo-Modus, Fahrbahnrandlinien und farbige Streckenmarkierungen. Keine neuen Tiermodelle oder Strecken. Bestehende Spiele, Firebase und Spotify nicht gezielt verändert; core.js, main.js und CSS sind gemeinsam genutzte Dateien, die neuen Bedienfunktionen sind auf My-Kart begrenzt.

Tests: npm test, 35/35 bestanden (33 bisherige + 2 neue Tests). JavaScript-Syntaxprüfung der fünf geänderten JS-Dateien bestanden. Die neue Komfort-Fahrhilfe wurde auf allen sechs Kursen simuliert, die sechs Szenen wurden in Three.js konstruiert. Chromium-Browsertest durch ERR_BLOCKED_BY_ADMINISTRATOR verhindert. Kein realer Grafik-, Touch-, iOS-, Android- oder Multiplayer-Browsertest. Vor produktiver Nutzung auf Geräten prüfen; keine Veröffentlichung vorgenommen. Bei Problemen die sechs vorherigen Dateien aus deiner Original-ZIP wiederherstellen.
