# Bericht – „Fortschritt“ und „Woche“ zeigen dieselben Zahlen, Version 275

- Branch: `feature/f71-sprints-trittfrequenz` (Pull Request 59, zusammen mit F71 und F72), Fehlerkorrektur ohne Eintrag im Neuigkeiten-Fenster
- Meldung: „Das passt nicht zusammen. Ich bin diese Woche erst eine Einheit gefahren.“ (Fortschritt 2/4 und 2:00 von 5:40, Woche 1:00 von 4:00)
- Regeln und Bauplan: `claude/plan-fix-wochenzahlen-2026-12-22.md`
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (JS-Syntaxprüfung erst in der CI) · Browser-Tests: alle 1248 ✓ · `--finger` 5 ✓

## Ursache
1. „Fortschritt“ zählte Haken auf kommenden Tagen mit und rechnete mit dem ursprünglichen statt dem aktuellen Plan.
2. Kommende Tage ließen sich abhaken. Wahrscheinlicher Weg: Nach „heute erledigt“ zeigt die Startkarte die nächste Einheit mit demselben Knopf. Nicht bewiesen.

## Geändert
- Eine gemeinsame Rechnung (`wdZahl`) für Heute, Woche, Fortschritt, Rückblick und Coach. Soll = aktueller Plan.
- Kommende Tage sind nicht abhakbar; vorhandene Haken auf kommenden Tagen ohne Fahrt entfernt die App beim Start (`dnRein`).
- Eine Teilfahrt zählt mit ihrer Zeit, aber nicht als erledigte Einheit, auch auf „Heute“.
- Krank und entfallen bleiben sichtbar, zählen aber nicht zum Soll. Abgeschlossene Wochen behalten ihre Werte (Zusatzfeld `ak`), die Serie ist unverändert.

## Grenzen
- Ein falscher Haken auf einem bereits vergangenen Tag ist nicht erkennbar.
- Mit dem echten Plan des Nutzers nicht geprüft.
- Nach dem Planende hebt die Wochenseite weiter einen Tag der alten Woche hervor (wie bisher).

## Später
- Serie bei Krankheit neutral werten (Empfehlung des Trainingswissenschaftlers).
