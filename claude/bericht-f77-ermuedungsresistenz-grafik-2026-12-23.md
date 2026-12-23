# Bericht F77: Grafik für „Ermüdungsresistenz“ (Version 281)

Branch `feature/f77-ermuedungsresistenz-grafik` · noch nicht hochgeladen

## Neu
- **Kurve der langen Fahrt:** Watt (Schnitt der nächsten 5 Minuten) über der geleisteten Arbeit, mit Bestwert-Linie, Bereich ab 15 kJ je kg und dem besten Wert danach samt Abstand. Darunter die Rechnung und woher der Bestwert stammt.
- **Ohne passende Aufzeichnung:** zwei Balken in gleicher Höhe.
- **Liste** der langen Fahrten der letzten 6 Wochen. Aufgeklappt: Hinweis auf volle Anstrengung, Puls, eigene Kurve, Weg ins Logbuch.
- Anleitung zu einem aussagekräftigen Wert, Rechenweg mit Quelle.
- **Aufbau-Effekt** für alle Grafiken auf „Ermüdungsresistenz“ und „Effizienz und Entkopplung“: bei jedem Öffnen der Seite, sobald die Grafik sichtbar ist, etwa 2 Sekunden. Aus bei „Bewegung reduzieren“ und beim Drucken (`ekAnim` in `19a-entkopplung.js`).
- Hinweis in „Wusstest du schon?“, Neuigkeiten, Suche, Englisch.

## Geändert
- Ohne Hinweis auf volle Anstrengung und unter 88 % ist die Sicherheit immer „gering“ (Seite, Zeile, Vorlesetext der Kachel).
- Die kJ-Grenze richtet sich nach dem Gewicht beim Einlesen der Fahrt, nicht nach dem heutigen.
- „Sehr gut“, „Solide“ und „Hier liegt Potenzial“ entfallen.

## Tests
- Neu: `tests/ermuedungsresistenz.test.js` (18 Tests, darunter die 5 Prüffälle der Fachregeln, freie Plätze für alle Beschriftungen und der Aufbau-Effekt).
- Angepasst: `analyse-widgets.test.js` (Sicherheit, Wortlaut), Vergleichsstände `plan-*.json` (neue Texte der Seite, Version).
- Voller Lauf vor dem Aufbau-Effekt bestanden (1321 und 5 Fingertests), danach nur die betroffenen Dateien.

## Abweichungen
- Die oberste Fahrt der Liste zeigt aufgeklappt keine zweite, gleiche Kurve, sondern verweist auf die Grafik oben.
- Lage „frisch fehlt“: Kurve ohne Bestwert-Linie, ohne Aufzeichnung keine Grafik.
- Ergänzte Texte: „Balken: 0 bis 369 W.“, Rat zum erneuten Hochladen bzw. zum Nachladen von Garmin, wenn die Aufzeichnung fehlt.

## Nicht geprüft
- Echtes iPhone (auch der Aufbau-Effekt in Safari), VoiceOver, eigene Fahrten. Ob deine Fahrt eine passende Aufzeichnung hat, zeigt erst dein Gerät.
- 5 %, 3 %, 80 %, 88 % und 95 % sind Annahmen der App.

Bilder: `claude/f77-bilder/f77-app-*.png` (Beispieldaten; `aufbau-30` und `aufbau-70` sind angehaltene Zwischenbilder)
