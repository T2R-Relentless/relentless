# Bericht F61 – Personalisierte Startseite

## Eckdaten
- Branch `feature/f61-startseite-personalisiert`, Version 254, Build 20261219170226, relentless-v91, baut auf F60 (Version 253) auf
- Prüfungen: `tools/check.py --gegen origin/main` ✓ · `tools/test.py` ✓ (990 Tests, 0 fehlgeschlagen; ohne Node, Syntaxprüfung holt die CI nach)
- Pull Request: noch keiner (erst nach „Ja, hochladen“)

## Umsetzung
- **Karten ordnen und ausblenden:** `homePage()` (`src/js/20-startseite-mehr.js`) baut die festen Karten aus `HS_KARTEN`. Es sind zehn: Coach, Einschätzung, Werte, Einheit des Tages, Diese Woche, Wochenrückblick, Tipp, Wusstest du schon?, Dein Ziel, Plan-Check/Gesamtplan. Die Warnkarten stehen unverändert fest oben.
- **Bearbeiten-Modus „Startseite anpassen“** (`src/js/20a-startseite-anpassen.js`, Präfix `hs`):
  - Je Karte Pfeil hoch, Pfeil runter und ein Auge mit `aria-pressed`. Alle Tippflächen sind mindestens 44 pt groß.
  - Karten, die gerade nicht erscheinen, haben eine Zusatzzeile, z. B. „erscheint mit Gesundheitsdaten“.
  - Dazu „Zurücksetzen“ und „Fertig“. Beim Verlassen von Heute endet der Modus.
- **Werte-Reihe:** 2 bis 8 Plätze, in Reihen zu 4, mit 17 wählbaren Werten nach den Fachregeln.
  - Füllring nur bei Schlaf, Body Battery und Woche.
  - Skala bei HFV, Ruhepuls und Form; Form mit Teilstrichen und ohne Zielbereich.
  - Alle anderen Werte als reine Zahl. Die Farbe ist je Wert fest, es gibt keine Ampel.
  - Fehlen gültige Daten, steht „–“.
  - Vorbelegung mit Uhr: Schlaf, HFV, Ruhepuls, Body Battery. Ohne Uhr: Woche, Form, Fitness, Tage bis Event.
  - `hgRinge` ist in `hgRingK` aufgeteilt (`src/js/25b-gesundheit-ansicht.js`), die Werte sind also dieselben wie in der Einschätzung.
- **Einschätzung** ist eine eigene Karte (`hgKarte`, `#fx-hgk`), die Werte-Reihe steht in `hsWidgets` (`#hg-wz`).
- **Sicherheit bei ausgeblendeten Karten:**
  - Hitze, Pause, Überlastung und Morgenwerte erscheinen weiter (`coHide`).
  - An Tagen mit Krankheit, Verletzung, Gewitter oder Puls-Hinweis zeigt eine schmale Coach-Zeile oben die Sicherheitssätze und die Gesundmeldung (`#fx-cohs`).
  - Ist die Einheit des Tages ausgeblendet, zeigt eine Pflichtzeile oben Befinden, „Erledigt“, Krankheitspause und Ruhetag mit Arzt-Satz (`#fx-hshe`).
  - `t0Fix` und `tdFix` laufen in jedem Fall.
  - Die automatische Entlastung mit Rückgängig (F42) bleibt sichtbar.
- **Speicher:** `S.hs = {ord, aus, wg}` im Gerät. Er gilt für alle Pläne und kommt mit in die Datensicherung. Beim Laden wird er geprüft: unbekannte Kennungen fallen weg, höchstens 8 Plätze.
- **Pflichtteile:** DYK-Hinweis `hs` mit Sprung zu „Startseite anpassen“, `WN_DATA` 254, neue Build-ID, `hs` im Coach-Katalog `KI_WU_FN_AUS`, alle Texte auf Englisch.
- **Bilder:** `claude/f61-bilder/` (nicht committet). Sieben Lagen, jeweils Deutsch und Englisch, hell und dunkel, 375 pt.

## Tests
- Neu: `tests/startseite.test.js`. Abgedeckt sind:
  - Reihenfolge, Pfeile, Auge, Zurücksetzen, alle Karten aus
  - Warnkarten oben, Planwechsel, Sicherung
  - 2 bis 8 Plätze, Vorbelegung, „–“-Regeln
  - F42, Krankheitsfrage, Sicherheitszeile, Pflichtzeile
  - Höchstens ein Vorschlag pro Tag, 44 pt, Englisch
- Angepasst wurden `garmin-gesundheit`, `garmin-gesundheit-grafik`, `hints` und `week-edit`. Grund: Die Ringe stehen jetzt in `#hg-wz`, jeder Wert ist ein eigener Knopf, und auf Platz 4 steht ohne Body Battery „Woche“.
- Neue Vergleichsstände für `plan-*`: Neu sind die Werte-Reihe, der Knopf „Startseite anpassen“ und Version 254.

## Abweichungen vom Prompt
- „Einheit des Tages“ ist wie gewünscht ausblendbar. Damit keine Sicherheitsfunktion verloren geht, erscheint dann oben eine schmale Pflichtzeile.
- Ein ausgeblendeter Coach erscheint an Tagen mit Sicherheitsregel trotzdem, als kurze Zeile.
- Die Vorstart-Karte bleibt unten, und die Werte-Reihe erscheint erst ab Planstart, wie bisher.

## Offene Fragen und Vorschläge
- Umgesetzt mit Empfehlung des Trainingswissenschaftlers, änderbar:
  - FTP und W/kg sind getrennte Werte.
  - W/kg rechnet nur mit eingetragenem Gewicht, sonst steht „–“.
  - Garmin-Gewicht ist nur auf Wunsch wählbar.
  - VO2max ist der Wert der App.
  - Fitness ist eine Zahl mit der Änderung über 4 Wochen.
- Klein und unverändert:
  - Werte ohne Skala (FTP, Fitness, Event) zeigen einen leeren grauen Bogen.
  - Der Entlastungshinweis hat bei ausgeblendetem Coach einen doppelten Rahmen (stammt aus F42).

## Zum Ansehen und Veröffentlichen
- Vorschau: folgt mit dem Pull Request
- Veröffentlichen: „Ja, hochladen“ bzw. `/freigabe <PR>`
