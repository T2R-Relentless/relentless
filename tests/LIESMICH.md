# Tests für Relentless

Automatische Prüfungen, die im Browser laufen. Es braucht nichts außer Python 3 (auf dem Mac vorhanden).

## Starten

```bash
python3 tests/serve.py
```

Dann im Browser `http://localhost:8765/tests/` öffnen und **Tests starten** klicken. Ein Durchlauf dauert etwa 15 Sekunden.

- `?nur=plan` führt nur Tests aus, deren Datei oder Name zum Suchbegriff passt (z. B. `?nur=storage`, `?nur=Szenario event`).
- `?auto` startet die Tests sofort beim Öffnen.

Ohne Klicken (Terminal, Claude Code, GitHub-CI): `node tools/test.mjs` startet Server und Chrome ohne Fenster selbst.
`--nur=plan` filtert wie `?nur=`, `--neu` schreibt die Vergleichsstände neu. Braucht Node ab 22 und Google Chrome.
Ohne Node: `python3 tools/test.py` mit denselben Optionen (nur Python 3 und Google Chrome).

## Was geprüft wird

| Datei | Inhalt |
|---|---|
| `unit.test.js` | Datum (auch Sommerzeit), Maskierung gegen eingeschleusten Code, TSS, Zonen, Prüfsummen |
| `files.test.js` | Fahrten einlesen (TCX, GPX, ZIP, GZIP) mit von Hand gerechneten Werten, FIT- und ZWO-Export |
| `plan.test.js` | Fünf Planszenarien: Phasen, alle Wochen, Text jeder Seite, Englisch, Wochenwechsel, Saisonende |
| `storage.test.js` | Speichern und Laden, zweiter Tab, voller Speicher, mehrere Pläne, Sicherungsdatei, manipulierte Daten |
| `i18n.test.js` | Englische Übersetzung, Einzahl, Liste der noch fehlenden Übersetzungen |
| `voice.test.js` | Zu jedem gesprochenen Satz gibt es eine abspielbare Datei mit stimmender Dauer |
| `stats.test.js` | Anonyme Statistik: welche Aktion welches Ereignis zählt, jeweils genau einmal |
| `budget.test.js` | B6: Zeitbudget nach Jahreszeit schon in der Planung |
| `form.test.js` | B9: Formkurve bis zum Event, Renntag-Linie, Achsbeschriftung |
| `sequence.test.js` | B10: Ton- und Ansageplan der Kraft-Einheiten, Sprachdateien |
| `hints.test.js` | B7: Aktionen aller Hinweiskarten und Knöpfe der Startseite; Fußnoten: kein Stern ohne Marke und keine Marke ohne Fußnote auf allen Hauptseiten und in der Planung |
| `statusbar.test.js` | B8: Statusleiste in der installierten App |
| `mehrfahrten.test.js` | F30: mehrere Fahrten an einem Tag (Zuordnung, Zusammenführen, Rückfrage, Pendeln, Rückgängig, Altdaten) |
| `events.test.js` | F31: Events bearbeiten (Formular, Vorschlag mit Rückgängig, Löschen, Duplizieren, Karten, Pacing je Art) |
| `tss-historie.test.js` | F32/F33: TSS-Rechnung, TSS im Logbuch, Import älterer Garmin-Fahrten (Seiten, Drosselung, Fortsetzen, FTP damals) |
| `vo2max.test.js` | F27: VO2max (Formeln, Gültigkeit, Auswahl, Trend, Sicherung, Anzeige); F38: Trend aus Fahrten (Rechenbeispiel, Ausschlüsse, Median, Kalibrierung, Sicherung, Plan unverändert); Rampentest am Fitness-Check erkennen (Urteil, erledigt, Vorbelegung, Gegenproben, Englisch) |
| `elog.test.js` | Fehlerprotokoll: Erfassen, Zusammenfassen, Speichern, Anzeige; normale Nutzung erzeugt keine Einträge |
| `uebungen-pilot.test.js` | Übungsfenster: Pilotfiguren (Felder, Bodenkontakt, Englisch), Videos für Pilot- und Kraftübungen, Rückfall auf die gezeichnete Figur mit passender Bildunterschrift |
| `datenschutz.test.js` | F36: Statistik erst nach Zustimmung (keine GoatCounter-Anfrage vorher, Altdaten, Sicherung), Impressum und Datenschutz, Garmin-Daten löschen, Build-Datum getrennt von der Reihenfolge-ID, Installationshinweis ab dem 3. Besuch, einmalige Sicherungs-Erinnerung |
| `uebungssequenz.test.js` | Übungssequenz auf Zeit: Seite je Zeitpunkt und Seitenansage, Spiegelung auf Seite 2 mit Ausnahmen, Ablauf ohne Antippen bis „Geschafft“, „Fertig“ früher weiter, Aussprache englischer Namen, Hinweis-Zeitplan, Satz- und Rumpfpausen, Englisch, Altdaten |
| `paketc.test.js` | F35: Herkunft von FTP und Gewicht (Ableitung, Altdaten, Sicherung), sanfter Einstieg bei geschätztem FTP (Test am 2. Trainingstag, bis 85 %, Einsteiger Woche 3, Rampentest), Gewicht als Pflichtfeld, „geschätzt“ an vier Stellen, Sweet-Spot-Etikett, Eventtag-Abschlag (Ötztaler, Köln) |
| `coach-push.test.js` | Teil 18d: Morgen-Push. Server-Kern im Browser: RFC-8291-Prüfwert, VAPID-JWT, Versand, Auswahl (Zeitzone, Zeitumstellung, Fallback, 7/30 Tage, keine Doppelten), `/api/push` mit Speicher im Arbeitsspeicher, stündlicher Lauf; App: Push-Sätze (Liste, PU-1 bis PU-9), Einstellungen, Anmelden, Abgleich, Ausschalten, Altdaten |
| `coach-ki.test.js` | Teil 18c (Variante B): Spruch von der KI. Paket v3 ohne Namen, Form, Plan, Regel und Gesundheit (`coKiPrep`/`coPackKI`), lokales Prüfpaket, kein Aufruf ohne Spruch-Lage und im ruhigen Modus, Prüfung nur des Spruchs mit Gegenproben (Rückenwind, Kinderspiel, erf7, Datentag), Spruch über dem 18b-Bericht (`coKiZeigen`), Ablauf in der Karte (höchstens 2 Aufrufe, offline, Budget, Team-Code, Kennzeichnung am Spruch), Einstellungen; Server-Kern `lib/coach.mjs` mit nachgebautem fetch (Body exakt mit effort low, Schema nur `spruch`, refusal, max_tokens, Denk-Block, Zeitlimit) und `/api/coach` (Herkunft, Team-Code, Größe, nur v3, feste Felder, Grenzen, Budget) |
| `auto-entlastung.test.js` | F42: kleine Entlastungen automatisch (R4b, VL4, R7, R6 mit zweitem Zeichen, Kürzen nach schwerer Fahrt): Hinweis mit Rückgängig und Warum, Idempotenz, Obergrenzen, Rückgängig bis Tagesende mit Signaturprüfung, kein Wiederauslösen, Schalter aus, Krankheit und ruhiger Modus, Check/Event/Tapering nie, R4a Vorschlag, Sicherung, Englisch, KI-Spruch |
| `ausgleich.test.js` | F46: Ausgleich-Knopf in „Auswirkungen auf deinen Plan“ (höchstens 2 lockere Einheiten, Grenzen je Einheit, Woche ≤ 110 %, keine freien Tage, nichts Hartes; kein Knopf nach Krankheit, ohne Verlust, vor dem Start, < 15 Min.; übersprungene Wochen; Wochenwechsel, Hinweis bei geänderter Einheit, Zurücknehmen, Rückgängig, Englisch, Altdaten), Samstag ohne Pendeln, Zurücksetzen aus „Woche planen“ (Fitness-Check, Sperren), Abschnitt nur ab der übernächsten Woche |
| `wochenbilanz.test.js` | F47: Wochenbilanz (Soll-Ist-Balken: gefahren + offen + fällt aus = Soll, nie über 100 %, aria-label, Legende, Englisch; nur bei Abweichung oder eingeplantem Ausgleich; offen bei möglichem Ausgleich, auch mit alten Fold-Daten; höchstens 3 Punkte; über „Woche planen“), Zusatzfahrt in der Bilanz statt Kasten fx-rd mit Hinweis dykRd, Kopf der Woche in einer Zeile, .fit-Link am Ende, Durchstreichen nur bei echter Änderung, höchstens 2 Etiketten (375 pt, „By feel“), Pendel-Symbol, Rückgängig |
| `krank-kraft.test.js` | F48: Kraft und Mobilität nach Krankmeldung (krank, leicht erkältet, Schmerzen bis „Heute geht es wieder“, höchstens 14 Tage; über die Wochengrenze; „richtig platt“ ohne Pause, auch in coIll), Texte der Heute-Karte DE/EN, nichts gespeichert, Rücknahme, gleiche Zahlen in allen Ansichten, erste Krafteinheit danach mit weniger Sätzen (verbraucht, vererbt, 10 Tage), Kontrast der Coach-Karte hell und dunkel |
| `fit-puls.test.js` | F50: Gesund melden (krank Tag 0/+1/+2/+3, Knopf mit Fieber-Zeile, erkältet ab Tag 0, Plan, Schontage und Kraftpause unverändert, spätere Meldung, sickNext, Rückgängig), „Fit und motiviert“ (Plan unverändert, Neustart, Englisch), Plus-Angebot (Grenzen 2.1, E1, Zeitbudget, Ausführen und Rückgängig genau, nie automatisch), Puls-Hinweis (Mindestdaten, Schwelle %/Schläge, Ausschlüsse, 3-Tage-Pause, Wiederholung, „Heute lockerer“ Stufe 1/2, Tapering), Wortzahl 60–80 aller F50-Varianten |
| `coach-antwort.test.js` | F51: Coach-Erlebnis. Kernsatz höchstens 15 Wörter (alle Regeln, Töne, DE/EN), Sicherheitssätze bei zugeklapptem „Mehr“, eine Kachelgruppe und ein Hauptknopf je Lage mit gleich großen Kacheln ab 44 pt bei 375 pt, Antworten „Wenig Zeit“, „Keine Lust“, „Geht heute nicht“ (Vorschlag, Übernehmen, Rückgängig exakt, ohne Pro-Code, Fitness-Check entfällt nie still), Frage nach Krankheit und bei Erkältung, Fahrt-Rückmeldung je Urteil U0–U14, Z1/Z2 mit Folge, Lob, Vorrang der Sicherheit, „Wie war’s?“ je Einheitstyp, Logbuch-Zeile, Gedächtnis (14 Tage, keine Wiederholung über simulierte Tage, nie in Paket oder Push, alte Sicherung), Häufung „Keine Lust“, positive Zeile (Bedingungen, Häufigkeit, Sperren), Sperrtabelle, Befinden und „krank“ an jedem Tag, Teil 5 der Fachregeln |
| `coach-planaenderung.test.js` | F54 Teil 2: Coach-Planänderungen mit nachgebauter KI. Woche umbauen (gültig, ungültig, alles oder nichts, nächste Woche), Tausch über die Wochengrenze (PU2), Erholungswoche verschieben (PU5), Event verschieben über die Event-Prüfstrecke mit Warnungen und Bestätigung (PU3), Ziel ändern nur als Verweis (PU4), Verbote PU6, unter 18 nur Entlastung, Rückgängig exakt bis Tagesende; Server: akt2 nur in w4/w5, alte Pakete unverändert |
| `garmin-gesundheit.test.js` | F55, Paket 1: Gesundheitswerte aus Garmin. Vermittler mit nachgebautem Garmin (Adressen, Stücke, Verdichten, Teilausfall, 401, Token), Einlesen (Schlafende ms/ISO, Grenzen, Gramm), Normalbereich, Grenzwerte und eine Prüfung je Zeile der Stufentabelle, Abruf (Zustimmung, Stunde, Vortag), voller Speicher, Sicherung, Trennen, Automatik und Coach-Paket unverändert |
| `garmin-gesundheit-abnahme.test.js` | F55, Abnahme gegen Pflichtliste und Fachregeln: Kartentext je Grund wörtlich (Deutsch) und vollständig übersetzt (Englisch, auch Widerspruch, Vorschläge, Krankheitsfrage), höchstens ein Vorschlag pro Tag (schlechtere Werte, Coach- oder Automatik-Änderung, nächster Tag), nie härter oder länger, Rückgängig, Tapering/Aktivierung/Pendeln/Krankheit, ohne Leistungsmesser, kein Abruf ohne Zustimmung und ohne bestätigte Garmin-Bedingungen über den echten fetch-Weg (Werte und Fahrten), Automatik gleich auch mit Handzeichen und KI-Zustimmung, Vermittler und App zusammen aus Garmins Rohantwort, 204/leer/null, Zeitumstellung. Nutzt Helfer aus `garmin-gesundheit.test.js`. |
| `fahrt-auswertung.test.js` | F59 „Deine Fahrt“: Karte nach jeder Fahrt (wann, Pendeltag, mehrere Fahrten, Alter der Fahrt), Sätze der App, KI-Paket f1 mit Zahlenprüfung und verbotenen Kennzahlen (DE/EN), höchstens ein Aufruf je Fahrtag, Vorschlag nur über vorhandene Wege mit Neuprüfung und Rückgängig, Sperren (krank, Taper, Event, Check, ruhiger Modus), Spruch-Verweis, Morgen-Push, Daumen und Kennzahlen nur im Gerät, Altdaten; Korrekturrunde 1: eigene Zustimmung dfOk (Frage, Nein, Widerruf, Neustart, Sicherung), kein KI-Tagesspruch an Tagen mit f1 oder Verweis (mit Gegenprobe), Einklappen (DE/EN), xrHome-Ausblendung, englische Pulsbegriffe |
| `coach-daten.test.js` | F63 „Coach-Daten und Auffälligkeiten“: Serverprüfung von werte, fahrten, notizen (Spruch, w5, f1), Schalter je Datenart (Standard aus, Zeitstempel, Widerruf entfernt das Feld sofort aus Spruch, f1 und w5, Server ohne Zusatzblock), hgWeg/gmOff/Zurücksetzen, ruhiger Modus, unter 16 (Schalter fehlen und wirken nicht, Grenze 16. Geburtstag), Werte nach AU-1 bis AU-5, Prüfung der KI-Texte AU-18a/AU-21 bis AU-24 (verworfener Spruch, w5-Ersatztext, f1), Notizfeld (300/301 Zeichen), Auffälligkeiten AU-7 bis AU-16 und AU-25 mit Rückgängig, alte Sicherung und kaputte Felder, Datenschutz, Englisch |
| `startseite.test.js` | F61 „Startseite anpassen“: Standardreihenfolge, Pfeile hoch/runter (Grenzen, Fokus), Auge mit aria-pressed, Zurücksetzen, alle Karten aus (Knopf bleibt), Warnkarten immer oben, Planwechsel, Neustart, Sicherungsdatei und alte Sicherung, fremde Kennungen, Werte-Reihe 2 Plätze bis 12 Einheiten in Reihen zu 4, Vorbelegung mit und ohne Uhr, „–“-Regeln (W/kg ohne Gewicht, Ruhepuls ohne Schlaf, Fitness/Form ohne Daten, Garmin ohne Zustimmung), Tage bis Event, F42-Entlastung und Krankheitsfrage trotz ausgeblendeter Karte, Tippflächen bei 375 pt, Englisch, Hinweis „Wusstest du schon?“; F66: alte Kennungs-Listen und alte Sicherung (wg:['sl','hv']) laden unverändert, Objekt-Plätze in der Sicherung, höchstens 12 Einheiten (Zähler, Hinzufügen und zu große Darstellung gesperrt), Darstellungs-Knöpfe nur mit den Formen der Fachregeln, Verlauf 7/28 (Band, fehlt nur heute, Ruhepuls nie Tagesminimum), Wochenbalken (kein Ziel), Trainingszeit ohne Doppelzählung, Form-Kurve (Prognose gestrichelt, Event-Marke), Bereitschaft (Wort aus hgTitel, Krankheitsfrage), Aufbau-Effekt einmal am Tag und nie bei „Bewegung reduzieren“, Englisch, 375 pt gemischte Größen |
| `logbook.test.js` | F18 Verlaufsgrafik im Logbuch; F64 Logbuch-Filter: Suche nach Name, Datum, Monat und Wochentag (DE/EN), Jahr und Monat, Zähler, leere Trefferliste, Zurücksetzen, Fokus bleibt beim Tippen (kein render), Kombination mit Art-Chips, nichts gespeichert, Altdaten, Hinweis; F67 Chip-Filter: Stufengrenzen (30/60/100 km, 1/2/3 h, 50/100/150 hm je 10 km ab 10 km, TSS 50/100/150), fehlende Werte (Rolle, TSS ohne Quelle, 0 hm), ODER/UND, Übungseinheiten, Trainingsart mit Markierungen cq/z5 aus exeExtra (Bewertung und Coach unverändert), Bewertung, Bestwert wie mmPr, Sortieren, Chip-Tipp ohne render() und ohne Änderung an S, Englisch, Altdaten, 1200 Fahrten |
| `suche.test.js` | F64 Suche auf „Mehr“: Stichproben DE („ftp“, „puls“, „backup“, „dunkel“, „reifen“, „knie“) und EN („heart rate“, „dark“, „tire“, „knee“, „weight“), jeder Indexeintrag springt fehlerfrei zu einem vorhandenen Ziel (zwei Planlagen, Englisch), Tippen ohne render() mit Fokus im Feld, Suchtext nie in Speicher, S, track(), Fehlerprotokoll oder Netz, unter 18 ohne Gewichts- und Mengenthemen, Vollständigkeit gegenüber „Wusstest du schon?“ (Ausnahmeliste im Test), Anzeigebedingung t[4], Hinweis zur Suche |
| `sprache.test.js` | F65 Spracheingabe: App mit nachgebautem Mikrofon, MediaRecorder, Pegel und fetch (Text korrigierbar im Feld, nie von selbst gesendet; Stopp nach Pause, nach 8 s ohne Sprache und nach 60 s; 15 Minuten am Tag; Fehlerhinweise; Einwilligung vor jedem Zugriff, unter 16 und ohne Pro-Code kein Mikrofon, Widerruf; Vorlesen mit Schalter und Rückfall auf die Systemstimme, bei Warnzeichen nur der feste Text; Notiz-Aktion mit Rückgängig; Befinden per Sprache mit Verneinung; FTP und Gewicht nur vorausgefüllt; Englisch; Sicherung und kaputte Werte); Server `lib/sprache.mjs` mit nachgebautem Groq und Google (Prüfungen, Tagesgrenze, Budget, nur Monatszähler gespeichert); `microphone=(self)` in netlify.toml |
| `fortschritt.test.js` | F68 Fortschritt neu: Saison-Karte (Countdown, Woche, Phase, Einzahl, Renntag), Skyline (ein Balken je Planwoche, Höhe aus planStats.wm, Füllung höchstens 100 %, aktuelle Woche, Legende Entlastung/Tapering/krank), Fallbacks (ohne Event, vor Planstart, nach dem Event, ohne Leistungsmesser, ohne VO2max, ohne Zielzeit kein W/kg-Balken), Zielzeit-Veränderung ab 5 Min./2 %, VO2max-Veränderung ab 8 Wochen, seasonForecast ohne zweiten Parameter wie Version 267 (Vergleichsstand), „Diese Woche“ gleich wie stateCard, Serie = rcStreak, Monatszeile (Vormonat bis zum 7., Fitness ab 42 Tagen, öffnet Rückblick), Meilensteine, Tippflächen 375 pt hell/dunkel, Englisch, Hinweis mit Anker, stilles Update, Aufbau-Effekt einmal am Tag, Altdaten |
| `woche-tage.test.js` | F70 Wochenseite neu: ein Maßstab für alle Tageszeilen (Breite nach Dauer, Höhe nach % FTP; VO2max, 30/15, Long Ride, Pendeltag, Sprints), türkise Linie der Fahrt, Standardtag je Wochenart, Auswahl und mitwandernde Details (nie gespeichert), alle sieben Tage mit ihren Aktionen, Ziehen über data-day, Verschieben wählt den Zieltag mit Rückgängig, „Zuordnung offen“ an nicht gewählten Tagen, Markierung (gleitet nur beim Antippen, steht bei render() und „Bewegung reduzieren“), Aufbau-Animation, wkSvg ohne neue Optionen wie Version 271 (Vergleichsstand), Zahlen wie auf „Heute“, Reihenfolge, Englisch, 375 pt, Vorlesetext, Altdaten, Hinweis |

Die App läuft dabei in einem abgeschotteten Rahmen: eigener Speicher (deine echten Daten bleiben unberührt), angehaltene
Uhr (Mittwoch, 11.11.2026, 9:30), reproduzierbarer Zufall, keine Aufrufe ins Internet, Downloads werden nur mitgeschrieben.

## Vergleichsstände (Snapshots)

Viele Tests vergleichen mit gespeicherten Ständen in `tests/snapshots/`, z. B. den Text jeder Seite. Ändert sich etwas,
zeigt der Test die erste Abweichung.

- **Ungewollte Abweichung:** Fehler im Code, beheben.
- **Gewollte Änderung** (z. B. neuer Text): **Vergleichsstände neu schreiben** klicken und mit `git diff tests/snapshots`
  prüfen, dass sich genau das Gewollte geändert hat. Die Änderung zusammen mit dem Code committen.

## Probetexte des Coach-Berichts (Teil 18c)

`tests/coach-probe.html` (über `python3 tests/serve.py`) erzeugt 9 Pakete nach `claude/probe/pakete.json` und wertet
die Antworten von `python3 tools/coach-probe.py` zu `claude/probe/probetexte.md` aus. Kein Test, läuft nicht in der CI.

## Bildschirmfotos für Berichte

In der Konsole der Testseite: `const a = await boot(); …; await shot(a, 'name')` legt `claude/bilder/name.png` ab
(375 pt breit, doppelte Auflösung). Funktioniert, weil die App alle Styles und Schriften eingebettet hat.
