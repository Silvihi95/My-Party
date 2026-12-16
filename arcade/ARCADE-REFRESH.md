# Arcade-Refresh

Nur Dateien unter `arcade/` wurden bearbeitet. Die ursprüngliche Projektstruktur bleibt vollständig erhalten.

- My-Ski, My-Snowboard, Ski vs. Snowboard: menschliche, prozedural modellierte Athleten, neue Bergkulissen, Startmarkierungen, Kamerawinkel, Board-Ausrichtung und feinere Carving-Physik.
- My-Kart: klassisches Kart als Standard für neue Einstellungen, zusätzliches Karosseriedetail, Streckenmarkierungen und kompakteres HUD; Tierkarts weiterhin verfügbar.
- My-Adventure Race: Sportler für Wasser- und Radetappen; Sportartenwechsel und drei Rätselstationen erhalten.
- My-Minigolf, My-Bowling, My-Airhockey: zusätzliche Beleuchtung/Umgebungsdetails, zuverlässigere Gesten-Endpunkte bzw. Schlägerreaktion, gemeinsame Touch-Verbesserungen.
- Rennspiele: fein dosierter Joystick mit Totzone und relativem Startpunkt, einstellbare Lenkempfindlichkeit, kompaktere Touch-Buttons, bei Automatik ausgeblendetes Gas für Person 1.
- Vorhandene Musik, Sprachdateien, Strecken, Modi, Splitscreen, Rätsel und übrige Spiele wurden nicht entfernt.

## Prüfung
`npm test`: 36 bestanden. `node --test arcade/tests/*.mjs`: 5 bestanden (einschließlich neuer Tests für Wintermodelle, Gelände und Steuerung). Ein fehlerhafter relativer Import im mitgelieferten Kart-Test wurde korrigiert.

Browserprüfung nicht erfolgreich ausführbar: Chromium blockiert die Navigation in der Arbeitsumgebung mit ERR_BLOCKED_BY_ADMINISTRATOR. Keine visuelle Abnahme, kein echtes iPhone-/Gamepad-Testing. Die Grafik verwendet weiterhin prozedurale Three.js-Modelle, keine externen professionellen 3D-Assets. Kein Commit, Push oder Deployment.
