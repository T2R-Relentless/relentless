# Bericht F70 – Wochenseite neu (Entwurf A2) und Animation der Logbuch-Grafik

## Eckdaten
- Branch `feature/f70-woche-logbuch`, Version 272 (271 ist von der Sitzung „Spracheingabe“ belegt), noch kein Pull Request
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (JS-Syntaxprüfung erst in der CI, Node fehlt lokal) · Browser-Tests: alle 1180 ✓

## Umsetzung
- **Logbuch-Grafik:** Balken bauen sich bei jedem Aufruf und beim Wechsel der Ansicht auf (`src/js/36-logbuch.js`).
- **Wochenfläche:** sieben Tageszeilen auf Navy, Belastungsprofile unverzerrt in einem Maßstab je Woche (Breite = Dauer, Höhe = % FTP ab 0, Farbe = Zone); türkise Linie = gefahren (`src/js/46a-woche-tage.js`).
- **Tageskarte:** eine Karte für den gewählten Tag, Details der Einheit unten aufklappbar; offen bleibt offen beim Tageswechsel.
- **Markierung:** gleitet zum angetippten Tag, auch bei schnellem Tippen ab der aktuellen Position; bei „Bewegung reduzieren“ springt sie.
- **Zahlen oben:** alle Fahrten des Tages, auch Zusatzfahrten und Historie; ohne Fahrt zählt „Erledigt“ wie geplant. „Heute“ nutzt dieselbe Funktion (`hsTagIst`).
- **Ziehen** einer Einheit geht jetzt auch auf freie Tage. Hinweise „Verschieben“ und „Andere Variante“ öffnen direkt den passenden Tag.
- Bilder: `claude/f70-bilder/f70k1-*.png`

## Tests
- Neu: `tests/woche-tage.test.js` (30 Tests), dazu ein Test der Logbuch-Animation.
- Angepasst, weil der Umbau gewollt ist: `wochenbilanz` (5), `mehrfahrten` (3), `reise` (1), Vergleichsstände `plan` (nur Wochenansichten und Versionszeile).
- Nicht geprüft: echtes iPhone (Ziehen, Scrollen, flüssiges Gleiten), VoiceOver.

## Abweichungen vom Entwurf
- Vergangene Tage sind in der Karte nicht mehr abgeblendet, gefahrene Einheiten nicht mehr durchgestrichen.
- In Eventwochen sind kurze Einheiten sehr schmal. Das ist die Folge des gemeinsamen Maßstabs.

## Offene Fragen und Vorschläge
Ältere Punkte, die beim Prüfen auffielen und nicht geändert wurden:
- Nach dem Löschen einer Fahrt bleibt der automatisch gesetzte Haken „Erledigt“ stehen, die geplante Zeit zählt dann weiter. „Gefahren: …“ zeigt gelöschte Fahrten ebenfalls weiter.
- Die Wochenbilanz zeigt an einem halben Pendeltag die ganze Woche als „Offen“, solange der Abgleich nicht gelaufen ist.
- Vergangene Wochen bieten „Woche … im Voraus planen“ an.
- Einzelne Sätze bleiben im Englischen deutsch („zuerst Rad, Kraft …“, Gründe der Zuordnung).

## Zum Ansehen und Veröffentlichen
- Veröffentlichen: „Ja, hochladen“
