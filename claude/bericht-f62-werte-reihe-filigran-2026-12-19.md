# Bericht F62 – Werte-Reihe filigran

## Eckdaten
- Branch `feature/f62-werte-reihe-filigran`, Version 255, baut auf F61 (Version 254) auf
- Prüfungen: `tools/check.py --gegen origin/main` ✓ · `tools/test.py` ✓ (994 Tests; ohne Node, Syntaxprüfung holt die CI nach)

## Umsetzung
- Neue Werte-Reihe nach dem freigegebenen Entwurf (`claude/widget-entwurf/`):
  - Dünne Ringe mit Zahl in der Mitte für Schlaf, Body Battery und Woche.
  - Feine 7-Tage-Linie mit Punkt auf dem heutigen Wert für HFV, Ruhepuls und Form.
  - Alle anderen Werte als reine Zahl.
- Ohne Wert: gestrichelt und blass, „–“ mit Grund darunter („kein Wert“, „ohne Schlaf“, „nicht verbunden“).
- Farbe nur auf Linie, Punkt, Ring und Namenspunkt, fest je Messgröße. HFV und Ruhepuls haben ein leicht getöntes Normalband, Form eine Nulllinie.
- Zusatzwörter:
  - HFV: normal, niedrig, hoch
  - Ruhepuls: normal, erhöht, niedrig
  - Form: Wort aus `vzWord`
  - „Auffällig“ zeigt sich als Hohlpunkt.
- Einlaufen 0,4 s, aus bei „Bewegung reduzieren“.
- Code:
  - `hgRing` neu aufgebaut, neu `hgSpark`, `hgSparkSr` und `hgReihe7` (`src/js/25b-gesundheit-ansicht.js`).
  - Form-Linie in `src/js/20a-startseite-anpassen.js`.
  - CSS nur unter `.hs-wz`.
  - Die Gesundheitsseite ist bytegleich unverändert.
- Pflichtteile: DYK-Hinweis `hsl` mit Sprung zur Werte-Reihe, `WN_DATA` 255, neue Build-ID, Englisch vollständig.

## Tests
- Angepasst: `garmin-gesundheit`, `garmin-gesundheit-grafik`, `startseite`, `hints`, `week-edit`.
- Neu:
  - Lücke, weniger als 3 Punkte, Leer-Regel mit Grund
  - Mindestspanne bei sehr stabiler HFV, Hohlpunkt
  - Englisch, 375 pt mit 4 je Reihe
  - Gesundheitsseite unverändert
- Vergleichsstände: nur die Versionszeile und „erledigt“ unter der Woche sind neu.

## Abweichungen vom Entwurf
- Beim Schlaf steht „letzte Nacht“ statt „90 % von 8 h“, weil 8 h kein Ziel ist (Fachregel F58). Die Auswahl erklärt: „voller Ring = 8 Std., kein Ziel“.
- Bei 4 je Reihe steht sichtbar „HFV“ statt „HFV · 7 Tage“. Der volle Name bleibt im Vorlesetext und in der Auswahl.
- Ruhepuls mit „/min“ statt „bpm“, Body Battery als „Battery*“.

## Offene Fragen
- Ruhepuls „ohne Schlaf“ erscheint nicht, wenn nur ein Tagesminimum vorliegt, weil ein ungültiger Wert schon beim Speichern verworfen wird (F57).
