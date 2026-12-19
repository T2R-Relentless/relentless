# Coach mächtig machen – Plan · 18.12.2026 (Stand origin/main, Version 250)

## Entscheidungen des Nutzers (Grill-Runden)
- Priorität: Insights vor „alles bedienen“ und „mehr Daten“.
- Selbst tun und danach melden: Ansicht öffnen, Einstellungen, kleine Tagesänderung (immer selbst, nie mehr Belastung, Rückgängig). Größeres nur nach Bestätigung.
- Mehr an die KI, je Datenart eigener Schalter (Standard aus): Schlaf/HRV/Ruhepuls, Fahrtverläufe, Notizen (vollständig, auch mit Gesundheitswörtern, nie Diagnose). Alter/Gewicht nicht.
- Zielgruppe Team mit Pro-Code, bis ca. 1 $ pro Person und Monat.
- Coach meldet sich: nach jeder Fahrt, bei Auffälligkeiten, vor dem Event. Kein Wochenrückblick.
- Erfolg: lokale Kennzahlen (Daumen, angenommene Vorschläge, Fragen ohne Antwort) in der Statistik.

## Bestand (wird wiederverwendet)
- Soll/Ist-Auswertung `exeEval`, Entkopplung, Intervallsuche (`13-fahrt-bewertung.js`), läuft nach jedem Garmin-Abgleich.
- Fahrtdaten an die KI schon im Paket w5 (`w5Fahrt`), Zustimmung `S.coach.fitOk`.
- 90 Tage Schlaf/HRV/Ruhepuls in `S.hg`; KI bekommt bisher nur ein Wort (`S.hgKi`).
- Gedächtnis `S.coach.gd` (10 Einträge, 90 Tage); eigene Notizen fehlen.
- Automatische Entlastung F42 (`48i`), Schalter `S.coach.auto`, Standard an.
- Modell schon Opus 5.5; Spruch ca. 0,63 $ pro Person und Monat.

## PR1 – Auswertung nach jeder Fahrt + Daumen-Kennzahlen
- Karte „Deine Fahrt“ nach `exeAuto`: App rechnet, KI erklärt (neue Anfrageart `f1`). Vorschläge über `exeAdapt`/`coWuPruef`.
- Zähler `S.coach.kz`, Anzeige in der Statistik. DE/EN, DYK, WN_DATA, Version `neu`.
- Vorab: Kosten mit `tools/coach-probe.py` an 3 echten Fahrten messen; Zwischenstand: 3 Beispieltexte + Kartenbild hell/dunkel.

## PR2 – Mehr Daten mit Einwilligung je Datenart, Auffälligkeiten
- Schalter Schlaf, HRV, Ruhepuls, Fahrtverläufe, Notizen; `S.hgKi` wird übernommen.
- KI bekommt Trends und Abweichung vom Normalbereich; Intervalltreue aus `findIv`.
- Notizfeld im Logbuch; Auffälligkeiten (Ruhepuls hoch, verpasste Einheiten, FTP-Anstieg) im Gerät erkannt.
- Datenschutzerklärung Abschnitt 6a (Rechtsgrundlage ist noch Platzhalter), Datenschutz-Tests; Code-Prüfer mit Datenschutz-Prüfliste.

## PR3 – Selbst handeln + Event-Begleitung
- Regeländerung in `claude/coach-anforderungen.md:16` und A-E-Regeln.
- Neue Auslöser in F42 (z. B. schlechtes Befinden), Ansicht öffnen (`CO_FN`/`dykRun`), Einstellungen aus fester Liste mit Rückgängig.
- Event-Begleitung letzte 10 Tage: Pacing, Verpflegung, Taper. Zwischenstand: Liste „darf selbst“.

## Risiken
- Kosten ca. 1,10–1,40 $ pro Person; Gesamtgrenze 3 Mio. Tokens reicht ab ca. 15 Personen nicht.
- Haftung Tagesänderung: nur kürzer/leichter, nie an Fitness-Check, Event, Taper.
- Nachtdaten nie echt getestet.
- Sofort-Push nach Fahrt unmöglich ohne Garmin-Schlüssel auf dem Server.

## Team und Grenzen
Planer, Trainingswissenschaftler (Fachregeln vorab je PR), Entwickler, Tester, Code- und Design-Prüfer. Je PR höchstens 2 Korrekturrunden.

## Restfragen – entschieden 18.12.2026
1. Budget: Am Tag nach einer Fahrt ersetzt die Fahrt-Auswertung den Tagesspruch (alles bleibt auf Opus).
2. Zeitpunkt: Auswertung beim nächsten Öffnen der App, Morgen-Push „Auswertung wartet“. Garmin-Schlüssel bleibt im Gerät.
3. Schalter `S.coach.auto` bleibt, Standard an.
4. Notizen: im Logbuch, eine je Fahrt oder Tag, höchstens 300 Zeichen.

Nächster Schritt: PR1 über `/aufgabe` (Branch `feature/f59-coach-fahrt-auswertung`, von origin/main).
