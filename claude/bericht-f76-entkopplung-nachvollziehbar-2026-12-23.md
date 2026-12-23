# Bericht F76: „Effizienz und Entkopplung“ nachvollziehbar (Version 280)

Branch `feature/f76-entkopplung-nachvollziehbar` · Entwurf vom Nutzer am Bild freigegeben

## Neu
- **Entkopplung:** Verlauf mit Achse, die gezählten Fahrten einzeln, die Rechnung zum Schnitt. Aufgeklappt je Fahrt: Watt und Puls beider Hälften, Rechenweg, Verlauf, Weg ins Logbuch.
- **Nicht gezählt:** jede Fahrt ab 1 Stunde mit einem Grund.
- **Effizienz:** erste gegen letzte Fahrten mit Leistung, Puls und Zeitraum, dazu alle Fahrten einzeln.
- Hinweis in „Wusstest du schon?“, Neuigkeiten, Suche, Englisch.

## Geändert
- Die Effizienz zählt dieselben Fahrten wie die Entkopplung, also keine erkannten Intervallfahrten. Der Wert kann sich ändern oder unter 4 Fahrten entfallen.
- „Sinkt … Achte auf Erholung“ entfällt. Unter 5 % Änderung steht „Kaum verändert“.
- Neue Fahrten speichern Watt und Puls beider Hälften. Ältere werden aus der gespeicherten Strecke genähert, höchstens 1 Prozentpunkt Abweichung, sonst steht nur das Ergebnis da.
- Kachel Entkopplung: echter Zeitraum statt immer „8 Wochen“.

## Geprüft
- Gesamtlauf: alle 1310 Tests und 5 Fingertests bestanden.
- `tools/check.py` ohne Fehler (JS-Syntaxprüfung nur in der CI), Code-, Design- und Fachprüfung ohne blockierende Befunde.

## Nicht geprüft
- Echtes iPhone, VoiceOver, eigene Fahrten. Wie viele ältere Fahrten sich nähern lassen, ist nur mit künstlichen Fahrten gemessen.
- Die Grenzen (5 %, 1 Prozentpunkt) sind Annahmen der App.

Bilder: `claude/f76-bilder/f76-app-*.png` (Beispieldaten)
