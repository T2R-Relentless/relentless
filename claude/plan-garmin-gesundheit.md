# Plan Garmin-Gesundheitsseite (Planer, 17.12.2026)

Grundlagen: `vorschlag-garmin-gesundheit.md` (Konzept, freigegeben), `garmin-gesundheit-datenvertrag.md` (Felder, ersetzt Abschnitt 8 des Konzepts).

## Pakete, nacheinander
- **P1 Daten und Regeln, nichts sichtbar:** `tools/test.py` (Testläufer ohne Node, `--nur`, `--neu`, `--skript`), Vermittler-Aktion `health`
  (reine Logik in `netlify/functions/lib/garmin-gesundheit.mjs`), neue Datei `src/js/25a-garmin-gesundheit.js` (Präfix `hg`),
  Speicher, Zustimmung, Abruf, `hgBase`, `hgStufe`.
- **P2 Ansicht und Vorschlag:** `src/js/25b-gesundheit-ansicht.js`. Zuerst Bildblatt mit erfundenen Werten für den Nutzer, dann Karte, Seite,
  Verläufe, Eingabefeld-Logik, Knöpfe.
- **P3 Drumherum:** KI-Zustimmung, Löschen, Sicherungshinweis, Datenschutztexte, DYK mit Anker, WN_DATA, Version, Bericht.

## Speicher
`S.hgOk = {at, v:1}`; `S.hg = {v:1, last, tryAt, fa, d:{'JJJJ-MM-TT':{sl, hv, rh, rm, st, bx, bn, re, ox, sp, kg, vo}}}`.
`sl` Schlafminuten, `hv` HFV-Nachtwert, `rh` Ruhepuls, `rm:1` Ruhepuls gleich Tagesminimum, `fa` Fitnessalter. Fehlendes weglassen, nie 0.
Höchstens 365 Tage. Nicht in `PLAN_KEYS`, nicht in `S.gm`, nie in `S.mo`.

## Festlegungen zu Lücken im Konzept
1. `aeRun` rechnet ohne jedes Garmin-Zeichen, auch ohne das Überlastungszeichen.
2. An Tagen mit Garmin-Einschätzung erzeugen alte Handwerte keine Vorschläge; die Automatik selbst wird nicht verändert.
3. Einheiten mit `coSrc` zählen nicht als selbst gemeldetes Befinden.
4. Abruf: bis Nachtwerte da sind höchstens stündlich beim Öffnen, dazu ein Knopf; der Vortag wird immer neu geholt.
5. Karte auf „Heute“ nur, wenn in 14 Tagen mindestens eine Nacht 2 Kernwerte hatte.
6. KI: nur ein optionales Wortfeld im täglichen Bericht; „Frag den Coach“ bleibt ohne Gesundheitswerte.
7. Trennen löscht die Gesundheitswerte mit, die Rückfrage nennt das. Zustimmung widerrufen ebenso.
8. VO2max aus Fahrten (27e) bleibt unverändert; Folge im Bericht nennen.
9. Nur Web-App, nicht die Claude-Erweiterung; dort kurze Erklärung.

## Pflichttests
Automatik gleich ohne, mit normalen und mit extremen Garmin-Werten (R4b, R6, R7, VL4, vorhandenes Überlastungszeichen); KI-Pakete ohne
Zustimmung identisch; Sicherung hin und zurück und alte Datei; 204, leer, `null`, Teilausfall, 13/14 Nächte, 3/4 HFV-Nächte, 1 von 3 Werten,
Zeitumstellung, Schlafende als ms und ISO; Ruhepuls gleich Minimum; Trennen, Zurücksetzen, Tapering, Wettkampftag, Krankheit.

Kein Push. Vor einem Test mit echten Nachtwerten nicht zum Hochladen empfehlen.
