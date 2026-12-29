# Bericht F85 + F86 – Rückblicke als Grafik, Cadens Wochenfeedback

## Eckdaten
- Branch `feature/f85-rueckblick-grafiken` (von origin/main 4fde945), Version 292, Build 20261226072609, relentless-v129. Kein Pull Request, nichts hochgeladen.
- Prüfungen: `tools/check.py --gegen origin/main` ✓ · kompletter Lauf 1.676 Tests ✓ (1.670 im Lauf, die 6 Fehlschläge nach Korrektur einzeln bestätigt: coach-wunsch 112, plan 60) · Finger 62 ✓. Syntaxprüfung über osascript (Node fehlt lokal).

## Umsetzung
**F85 Jahres- und Monatsrückblick** (`src/js/31a-rueckblick-grafiken.js`, `src/js/31-rueckblicke.js`, `src/css/rueckblicke.css`)
- Kopf mit großer Kilometerzahl, Wochen-Grafik „X von Y Wochen im Plan“ (statt Jahreskalender), Strecke als Linie über Städte, Höhenmeter als Berge (Everest, Stilfser Joch), Fitness übers Jahr, Vergleich zum Vorjahr bis zum selben Tag, Bestwerte auf Stufen Untrainiert bis Weltklasse, Alpe d’Huez gegen die Tour-Spitze 2022, Monat für Monat, Alltagsvergleiche (Tage im Sattel, Arbeitstage, Strom, Pizzen, Kurbelumdrehungen).
- Monat: Kalender „Tag für Tag“, Woche für Woche, Fitness, Vergleich zum Vormonat.
- Abschnitte entfallen ohne Daten (Wattmesser, Gewicht, Geschlecht, Vorjahr, FTP zu Jahresbeginn).
- Leistungsprofil (`src/js/27c-leistungsprofil.js`): Stufen linear nach der Tabelle von Allen, Coggan und McGregor; Sprint und 1 Minute waren bis zu 17 % zu streng.
- Bilder: `claude/bilder/f85-jahr-hell.png`, `-dunkel`, `-en`, `f85-monat-hell.png`, `-dunkel`, `-en-dunkel`, `f85-jahr-ohnewatt.png`.

**F86 Cadens Feedback im Wochenrückblick** (`src/js/31b-rueckblick-caden.js`)
- Karte auf der Wochen-Detailseite: Wochenurteil, bis zu zwei Zeilen zur Ausführung mit Tag, Einheit und Zahl, höchstens ein Muster (Schwachstelle, Stärke oder Fortschritt), genau ein nächster Schritt. Regelbasiert im Gerät, 13 Lagen, zwei Tonlagen.
- Neues Feld `S.p.rccW` (nur im Gerät, in der Sicherung, höchstens 12 Wochen).
- Mit Karte zeigt der Kopf nur Zahlen und höchstens einen Satz mit Neuem. Coach aus: alte Ansicht.
- Bilder: `claude/bilder/f86-gut-schwachstelle-hell.png`, `f86-schwach-staerke-dunkel.png`, `f86-krank-hell.png`, `f86-laufende-woche-hell.png`.

Dazu: Hinweise `rgjahr` und `rccwoche` in „Wusstest du schon?“, Suche, Neuigkeiten 292, englische Texte, Coach-Katalog (`netlify/functions/lib/coach-funktionen.mjs`).

## Tests
- Neu: `tests/rueckblick-grafiken.test.js` (19), `tests/rueckblick-caden.test.js` (30), `tests/leistungsprofil.test.js` (+1).
- Fünf Vergleichsstände `plan-*` neu geschrieben: nur Versionszeile und Kopf des Jahresrückblicks (Datum „1. Jan. bis …“, Titel ohne Jahreszahl).
- Zwei Korrekturrunden nach Code-, Fach- und Design-Prüfung sowie Tester; alle blockierenden und wichtigen Befunde erledigt.

## Abweichungen vom Prompt
- Jahreskalender durch Wochen-Grafik ersetzt (mit dem Nutzer abgestimmt).
- Fachlich: „Fitness“ statt „Form“, „Tour-Spitze 2022“ statt „Tour-Sieger“, Bergzeit gerechnet (63 Min. im Beispiel).
- Cadens Karte lässt bewusst aus: Trittfrequenz, Sprints, Ursachen, Essen und Gewicht, Nachholen.

## Offene Fragen und Vorschläge
- Nicht geprüft: echtes iPhone, VoiceOver; die Korrekturen der Runde 2 hat kein Prüfer erneut abgenommen (nur Tests und eigene Sichtung); Fußnoten im Bestwerte-Block bleiben zweizeilig; Alltagskacheln mit anderen Stromvergleichen als „Waschgänge“ nicht im Bild gesehen.
- Bekannt: Wochen eines früheren Plans erscheinen grau („ohne Plan“). Der Ton des zweiten Urteilssatzes einer alten Woche folgt der heutigen Einstellung. Die Monatsüberschrift zählt die laufende Woche mit (war vorher schon so). Ausblick-Satz im Monat aus `rcGoalLine` wirkt in Testdaten unplausibel (nicht untersucht).

## Zum Ansehen und Veröffentlichen
- Vorschau: entsteht mit dem Pull Request.
- Veröffentlichen: „Ja, hochladen“.
