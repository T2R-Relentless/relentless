# Bericht F78 – Gesamtplan als Zeitstrahl

## Eckdaten
- Branch `feature/f78-gesamtplan-zeitstrahl` (abgeglichen mit `e4bbbb4`, Version 283), Version 284, noch kein Pull Request
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (JS-Syntaxprüfung nur in der CI, kein Node am Mac) · 1409 Tests ✓ (nach dem Abgleich) · 5 Finger-Tests ✓
- Vorlage: Entwurf 2 aus `entwurf-gesamtplan-2026-12-23.html`, „2, aber ohne Rundungen“, „Und animiert“

## Umsetzung
- **Modul** `src/js/46b-gesamtplan.js` (Präfix `gz`), Gestaltung `.gz-*` in `src/css/app.css`; alte Ansicht in `46` entfernt.
- **Kopf:** Woche X von Y, Restwochen bis Event bzw. Planende, Leiste in Phasenfarben, Prozent der abgeschlossenen Wochen, nächstes A-Event.
- **Zeitstrahl:** je Phase eine Karte. Geschaffte knapp mit Haken, aktuelle offen mit „Du bist hier“, Wochenbalken und Knopf, künftige mit Datum und Kurztext. Weitere A-Events stehen als eigene Zeile dazwischen, am Ende das Ziel mit Datum.
- **Wochen:** jede ist ein Knopf (mindestens 44 pt), auch in zugeklappten Phasen; lange Phasen brechen in Reihen um.
- **Erholungswochen** folgen jetzt dem Plan-Generator. Vorher war jede vierte Woche markiert, bei Rhythmus 2:1 oder verschobener Erholung falsch.
- **Stunden je Monat:** darunter aufklappbar, eckig; rechnet nach Urlaub, Reise und anderen Planänderungen neu.
- **Animation:** bei jedem Öffnen, höchstens 1,75 s, nicht beim Aufklappen; bei „Bewegung reduzieren“ sofort das Endbild.
- **Drumherum:** Hinweis in „Wusstest du schon?“, Neuigkeiten-Eintrag, Suche, Englisch.

Bilder: `claude/f78-bilder/f78-app-*.png` (hell, dunkel, en, offen, animation-mitte, saison, vorstart, eventwoche, vorbei)

## Tests
- Neu: `tests/gesamtplan.test.js` (Erreichbarkeit, Erholung gegen den Generator, Sonderfälle, Eventnamen mit HTML, 375 pt, Animation, Zeitumstellung, Urlaub/Reise, Eventwoche).
- Vergleichsstände `plan-*.json`: nur `seite-overview` und die Versionszeile in `seite-settings`.
- `tests/entkopplung.test.js`: Der Test blendet die Bildlaufleiste aus. Mit angeschlossener Maus zeigt macOS sie fest an, dann blieben nur 360 statt 375 px. Kein App-Fehler.

## Abweichungen vom Entwurf
- Prozent zählt abgeschlossene Wochen (der Entwurf zählte die laufende mit).
- Wochenbalken brechen in Reihen um, damit jede Woche antippbar bleibt.
- Phasenfarben und Knopf wie in der App, nicht wie in den Beispieldaten.
- In Wochen mit Event zeigt der Balken das Training ohne den Eventtag, sonst schrumpften alle anderen Balken.
- Ab 9 Phasen steht die Beschreibung künftiger Phasen erst in der aufgeklappten Karte.

## Offene Fragen und Vorschläge
- Eigene Anpassungen einzelner Tage in kommenden Wochen (Tag frei, getauschte Einheit) ändern den Balken nicht, so wie bei der Saison-Karte.
- Saison-Karte auf „Fortschritt“ (`foWochen`): kennt künftige verschobene Erholungswochen nicht und zählt den Eventtag in der laufenden Eventwoche mit. Nicht geändert.
- `_fpC` in `src/js/11-saison-check.js` könnte nach einer angenommenen Reise veralten, nicht geprüft.
- Nicht geprüft: iPhone/Safari, VoiceOver, sichtbarer Fokusrahmen.
