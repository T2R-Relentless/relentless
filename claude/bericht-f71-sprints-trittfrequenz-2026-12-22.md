# Bericht F71 – Sprints und Trittfrequenz in Grafik und Trainingsdatei, Version 275

- Branch: `feature/f71-sprints-trittfrequenz` (enthält auch die Korrektur der rutschenden Zahl in den großen Startseiten-Widgets)
- Grundlagen: `claude/fachregeln-f71-…` (Trainingswissenschaftler), `claude/plan-f71-…` (Planer)
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (JS-Syntaxprüfung erst in der CI) · Browser-Tests: alle 1223 ✓ · `--finger` 5 ✓

## Neu
- **Grafik:** 2 × 3 Sprints als rote Striche, Trittfrequenz-Blöcke mit Streifen (durchgehend = schnell, gestrichelt = langsam) in Tageskarte, Woche, „Heute“ und Logbuch. Dauer, TSS und Art der Einheit unverändert (`wkAbl`, `wkAblBl`, `wkIvTf` in `27a-einheit-grafik.js`).
- **Trainingsdateien (.fit, .zwo):** dieselben Abschnitte; Sprints 10 Sek. ohne Wattziel.
- **Entfällt:** bei „müde“/„reduziert“, unter 45 Min., auf Hin- und Rückweg, bei zwei Einheiten an einem Tag. Die Fahrt heißt dann „Grundlage Z2“; der frühere Name bleibt gemerkt (`abn`), damit gespeicherte Änderungen kommender Wochen gültig bleiben.
- **Bewertung:** Eine richtig gefahrene Sprint-Einheit gilt nicht mehr als „zu schnell“.
- **Startseite:** Die hochzählende Zahl in großen Widgets lag 4 px zu hoch und sprang am Ende nach unten (`.hs-zc`).

## Nicht geprüft
- Offener 10-Sekunden-Schritt auf Garmin Edge und Rolle (ERG-Modus), `FreeRide` in Zwift.
- Laufende, gespeicherte Woche behält Namen und Text bis Wochenende.

## Offen für den Nutzer
1. Aktivierung vor dem Event (3 × 1 Min.) ebenfalls darstellen? Empfehlung: ja.
2. Sprints in Wiedereinstiegswochen weglassen? Empfehlung: ja.
