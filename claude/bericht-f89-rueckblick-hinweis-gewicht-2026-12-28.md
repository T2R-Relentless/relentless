# Bericht F89 – Hinweis auf Rückblicke, Gewicht je Bestwert

## Eckdaten
- Branch `feature/f89-rueckblick-hinweis-gewicht`, Version 297, Build 20261225230908 (unverändert, stilles Update), noch kein Pull Request
- Prüfungen: `tools/check.py --gegen origin/main` ✓ · alle Tests ✓ (1.756 Tests, 62 Finger-Tests) · Syntax ✓
- main (Version 296, PR 77) ist eingemischt

## Umsetzung

### A – Hinweis ganz oben auf der Startseite
- Erste Zeile der Startseite, über allen Karten, unabhängig von Kartenreihenfolge und ausgeblendeter Rückblick-Karte (`rcHinweis`, `rcHinweisAkt` in `src/js/32-uebersicht-saison.js`, eingehängt in `src/js/20-startseite-mehr.js`).
- Texte: „Dein Jahresrückblick 2026“, „Dein Rückblick Dezember“, „Dein Wochenrückblick“ (Englisch entsprechend).
- Jahres-Hinweis mit Pokal-Zeichen, Monat und Woche mit Kalender-Zeichen. Eckig, Navy mit türkiser Kante, Zeile 44 pt, × 44 × 44 pt.
- Höchstens ein Hinweis: Jahr vor Monat vor Woche. Fenster: Jahr 26.12. bis 31.1. (ab 5 Fahrten), Monat Tag 1 bis 10 (ab 2 Fahrten), Woche die Folgewoche und nur, wenn die Wochenkarte nicht ohnehin sichtbar ist.
- Bleibt bis zum Wegtippen (×), auch nach dem Öffnen. Zustand `S.rcWeg`.
- Konfetti (`rcKonfetti`, `rcKonfNach`): einmalig beim ersten Erscheinen des Jahres-Hinweises über die ganze Seite (Merker `S.rcKonf`), leichter bei jedem Öffnen des Jahresrückblicks. Eckige Schnipsel in Türkis und Blau, kein Gelb, kein Rot. Nicht bei „Bewegung reduzieren“, nicht vor einem offenen Fenster.
- Die alte Jahr-/Monatskarte in der Rückblick-Karte entfällt (wäre doppelt).
- Hinweis in „Wusstest du schon?“ (`rchinweis`).
- Bilder: `claude/bilder/f89r-start-hell.png`, `f89r-start-dunkel.png`, `f89p-jahr-en.png`, `f89p-auftakt-hell.png`

### B – Gewicht zum Zeitpunkt jedes Bestwerts
- Jeder Bestwert (`S.mm`, `S.pb`, `e.pr`) trägt das Gewicht seines Tages (`kg`), geschätzte mit Kennzeichen `ke`.
- Regel (`mmKgInfo`, `mmKgTag` in `src/js/27c-leistungsprofil.js`): letzter echter Gewichtseintrag am oder vor dem Tag der Fahrt. Belegte Gewichte sind eingefroren; geschätzte werden bei jedem Lesen mit dem besten bekannten Gewicht neu aufgelöst. Ein nie eingegebenes Standardgewicht (75 kg) zählt nicht.
- Jede Gewichtsänderung landet im Verlauf, auch aus Onboarding und „Plan anpassen“ (`wfSyncKg` in `src/js/38-gewicht-ftp.js`).
- Gewicht am selben Tag nach dem Einlesen korrigiert: Bestwerte dieses Tages rechnen mit dem neuen Wert (`mmKgHeute`).
- W/kg und Stufen rechnen überall mit diesem Gewicht: Jahres- und Monatsrückblick, Leistungsprofil, „Deine Bestwerte“, Fahrertyp.
- Fußnote bei geschätztem Gewicht: „Gewicht zu einzelnen Bestwerten nicht bekannt, gerechnet mit X kg.“ Sie hat im Rückblick Vorrang vor anderen Hinweisen.
- Altbestand wird beim Laden einmalig nachgetragen (`mmMig`), nichts wird gelöscht, ein zweiter Lauf ändert nichts.
- Bild: `claude/bilder/f89p-sprof-hell.png`

## Tests
- Neu: `tests/rueckblick-hinweis.test.js`, `tests/gewicht-bestwert.test.js` (zusammen rund 40 Tests): Fenstergrenzen, Reihenfolge, Wegtippen, Konfetti einmalig, Sicherung und Wiederherstellung, Gewichtswechsel 80 → 70 kg, Migration zweimal, Standardgewicht, Fußnote.
- Angepasst: `rgF88` in `tests/rueckblick-grafiken.test.js` (Gewicht jetzt mit Beleg im Verlauf).
- Fünf Plan-Vergleichsstände: nur die Versionszeile.
- Die Tests haben vier echte Fehler aufgedeckt, alle behoben (Standardgewicht gewann zweimal auf verschiedenen Wegen, Gewichtsänderung ohne angelegten Verlauf ging verloren, der Abgleich veränderte die FTP-Herkunft).

## Abweichungen vom Prompt
- Stilles Update ohne Pop-up (wie F85 bis F88); der Hinweis macht sich selbst bemerkbar.
- Der Wochen-Hinweis erscheint nur, wenn die Wochenkarte nicht sichtbar ist.

## Offene Fragen und Vorschläge
- Auftakt-Konfetti im Jahresrückblick fällt bei jedem Öffnen, auch bei älteren Jahren.
- Gewichte vor diesem Update sind nur so gut wie der bisherige Verlauf; wer sein Gewicht nie gepflegt hat, sieht die Fußnote.
- Alt-Einträge mit genau 75 kg ohne Zeitstempel gelten als Standard und zählen nicht.
- Kein Höchstalter für Gewichtsbelege (Fachvorschlag: älter als 12 Monate als geschätzt werten).
- Keine Rückfrage bei Gewichtssprung über 5 %.
- „4 W/kg“ statt „4,0“ in „Deine Bestwerte“ (Altbestand, nicht aus F89).
- Nicht geprüft: echtes iPhone, App im Hintergrund während des Konfettis.

## Zum Ansehen und Veröffentlichen
- Vorschau: entsteht mit dem Pull Request
- Veröffentlichen: „Ja, hochladen“
