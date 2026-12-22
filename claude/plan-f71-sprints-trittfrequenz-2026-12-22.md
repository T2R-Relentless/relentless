# Bauplan F71 (Planer, 22.12.2026)

## Weg für: F71 Sprints und Trittfrequenz als Abschnitte
**Ziel, prüfbar:** Grafik (Tag, Woche) und Export zeigen dieselben Abschnitte. Ihre Summe ist exakt m×60, `x.m`, `tss(x)` und Einheitstyp bleiben gleich. Müde, reduziert, unter 45 Min. und Hin-/Rückweg haben keine Sprints. Eine richtig gefahrene Sprint-Einheit gilt nicht als „zu schnell“. **Subjektiv (Nutzer):** Aussehen von Sprint-Strichen und Streifen.
**Ursache:** Der Ablauf steht nur in `st`/`cad`. `wkBlocks` (27a:44) und `fitSteps`/`zwoXml` (17:8, 17:46) zeichnen einen Block. Alles gelesen, nichts ausgeführt.

### 1. Zentrale Stelle: `src/js/27a-einheit-grafik.js`, vor `wkBlocks`
- **`wkAbl(x)`** → `'spr' | 'tf' | null`. Erkennung über den Namen am Zeilenende: `/^Grundlage mit Sprints$/`, `/^Grundlage mit Trittfrequenz$|, mit Trittfrequenz$/`. Zusätzlich: `t` base oder long, m ≥ 45, kein `iv`/`parts`/`fin`, hi ≤ 76, nicht `wkNb(x)`.
- Funktioniert ohne neues Feld in gespeicherten Plänen. „(kürzer)“, „(reduziert)“, „(gekürzt)“, „(kurz)“ und „A + B“ fallen durch den Zeilenanker heraus.
- Nicht über `vk` oder `cad`: `lbUnit` (36:18) speichert `vk` nicht und kürzt `cad` auf 30 Zeichen.
- **`wkAblBl(x)`** → Blöcke nach Fachregel 2/3. Neue Arten: `k:'spr'` (a=b=150, lo/hi=150, `max:1`) und `k:'tf'` (`tfm:'hoch'`). Nicht `k:'work'`, sonst sagen `wkSay`/`wkTip` „bei 150 Prozent“.
- **`wkIvTf(x, blöcke)`** ergänzt nur `cad`/`tfm` an Intervallblöcken: Kraftausdauer (`cad` beginnt „60–70 U/min in“, deckt `sst-cad`) = niedrig; Trittwechsel (Name) je Block normal/niedrig/hoch; Antritte (`cad` beginnt „Antritte 100–110“) 100–110, `under` 85–95, ohne Streifen.
- **`wkAblWeg(x)`** → macht aus einer erkannten Einheit „Grundlage Z2“ (Long Ride: „Long Ride“) mit neutralem Text und 85–95 U/min; sonst `x` unverändert. Immer **vor** dem Anhängen von Zusatz und Text aufrufen.

| Aufrufer | Bekommt |
|---|---|
| `wkBlocks` (damit wkSvg, wtProfil, wtMax, wkSum, Logbuch 36:140, Varianten 39:173) | Abschnitte |
| `fitSteps`, `zwoXml` (damit Einzel- und Sammelexport 30:121/146) | `wkAblBl`, nur ohne `part` |
| `mfZoneSim` (43d:113) | ausdrücklich nicht: `wkBlocks(x, 1)` = gleichmäßig (R11) |
| `tssSegs`, `vaSegs`, `dist`, `findIv` | nicht anfassen (R1, R3, R9) |

### 2. Schritte (entwickler; erst nach Ende des Gesamttests, gleicher Arbeitsordner)
Branch `feature/f71-sprints-trittfrequenz` ab d73fa14, dann ist die CSS-Korrektur im selben PR.
1. **27a:** Funktionen oben, Weiche in `wkBlocks` vor `else steady`. `wkTgt`, `wkSay`, `wkTip` um beide Arten ergänzen (R4, R8; ohne Leistungsmesser Hinweise nach Abschnitt 5).
2. **27a `wkSvg`:** Mindestbreite: bei `minW:0` und Sprints `wkScale` mit etwa 2 Einheiten aufrufen (viewBox 300 breit, ergibt rund 1,5 px). Streifen als Rechtecke an der Oberkante, „langsam“ gestrichelt. CSS bei `app.css:578`. Legende **außerhalb** von `wkSum`, denn die Tageskarte nutzt `noSum:true` (17:177). Wochenlegende in `wtHero` (46a, `wt-leg`), nur wenn ein Streifen vorkommt.
3. **Zwischenstand-Bild** (Punkt 4). Währenddessen weiter mit 4–7.
4. **Export (17):** Sprint `{name:'Sprint maximal', tt:2, lo:0, hi:0, dv:10000}`, Zone 2 „TF 85-95“, Blöcke „TF 105-115“; .zwo `FreeRide Duration="10"`. Namen höchstens 15 Zeichen. Trittwechsel muss die Wiederholungsschleife auflösen, sonst heißen alle Blöcke gleich. Kein zweites Garmin-Ziel, kein Cadence-Attribut in .zwo.
5. **Wegfall über `wkAblWeg`:** 22:125 (deckt 25b, 48g:785, 48j), 13:171, 14:206, 30:443, 48k:567. Nur bei Ergebnis unter 45 Min.: 05:351 `capS`, 16:83 `cutDay`, 48g:765, 15:250. Pendeln: 05:215 Zweig ohne `iv`, nur `y` ändern, `unsplit:x` behalten; so kommen die Sprints beim Ausschalten des Pendelns zurück.
6. **Bewertung (13:127–133):** bei `wkAbl(x)==='spr'` nur Zeitanteil > 20 % und Durchschnitt ohne Sekunden über 120 % FTP werten, beide Meldungen entsprechend formulieren. **Zusätzlich 13:376:** Der Tipp „Du hattest n Leistungsspitzen … meist an Anstiegen“ greift ab 5 Spitzen und würde 6 richtige Sprints tadeln (Verstoß gegen R13), für diese Einheit aus.
7. **Texte:** 05:344, 347, 349 nach Abschnitt 7; 39:83 `cad` angleichen. Neue `en.json`-Einträge, alte behalten.

**Entfällt:** neues Datenfeld, Datenumstellung, Eingriff in 08-belastung, eigene Zeichenfunktion.
**Abweichungen von den Fachregeln, offen:**
- Wiedereinstieg (Abschnitt 5, W) und base-split (Abschnitt 6, „Ja“) bleiben laut deinem Umfang draußen. Beides, dazu Aktivierung, in die Entscheidungsvorlage.
- „(gekürzt)“ aus 30:443 fehlt in den Regeln. Grund ist zu viel Belastung, daher Vorschlag: wie „reduziert“ behandeln. Fachabnahme bestätigt.
- Rollen-Export eines Pendeltags nutzt `unsplit` (17:70) und enthält dann Sprints. Fachlich vertretbar (kein Verkehr), bestätigen lassen.

### 3. Tests
- **Vergleichsstände:** `plan-event-saison`, `plan-event-basis`, `plan-ftp-pendeln-kraft`, `plan-fitness-tage` enthalten die Einheiten und ändern sich (Texte, Namen an Pendeltagen). Mit `--neu` nur nach Durchsicht: `m`, TSS, `t` müssen gleich bleiben. `wksvg-271` und `files.json` müssen **unverändert** bleiben. Vergleich mit `altbestand-v223.json` prüfen, er enthält Namen.
- **Anpassen:** `wtMass` (woche-tage.test.js:44) erwartet ein SVG-Element je Block und Breite streng nach Dauer. Streifen ausnehmen, Mindestbreite nur für `spr` zulassen.
- **Neu, `tests/abschnitte.test.js`:**
- Summen und Reste bei 45/60/90/120/180; `m`/`tss`/`t` gleich, kein `iv`.
- Namen mit Zusatz, 44 Min., Pendeltag: gleichmäßig. Pendeln aus: Sprints zurück.
- Alle Wege aus Schritt 5: Name und Text ohne „Sprint“.
- Logbuch-Rundlauf über `lbUnit`; Kraftausdauer, Trittwechsel, Antritte.
- .fit: Zieltyp 2, 10 s, Prüfsumme; .zwo: 6 FreeRide, Summe = Dauer.
- `exeEval` mit Sprints bei 400 % (45/60/90 Min.): „ok“, kein Spitzen-Tipp. Gegenproben: insgesamt zu schnell bleibt „over“; normale Grundlage unverändert.
- `mfZoneSim` vorher = nachher; Vorlesetext und Englisch.
- Zwischendurch `--nur=abschnitte`, `--nur=grafik`, `--nur=woche-tage`, `--nur=files`; Gesamttest einmal am Ende (laut Doku etwa 3 Min.).

### 4. Prüfer und Zwischenstand
- **Bild für den Nutzer: ja,** nach Schritt 2. Ein Blatt bei 375 pt: Tageskarte Sprints, Tageskarte Trittfrequenz, Kraftausdauer, Wochenübersicht mit allen dreien. Frage: „Striche und Streifen so?“ Vorher sieht design-pruefer es an. Bei Änderungswunsch ist nur Schritt 2 betroffen.
- **trainingswissenschaftler (blockiert):** Abnahme gegen R1–R15 mit Bild, FIT-/ZWO-Schrittliste, `exeEval`-Werten.
- **code-pruefer (blockiert):** Diff, Schwerpunkt Wegfall-Wege und Export.
- **design-pruefer (blockiert):** hell/dunkel/Englisch, Streifen auf jeder Zonenfarbe, Legende, Sprint in der Woche sichtbar; ganze Seite, nicht nur die Grafik.
- **Weglassen:** bewegungs-pruefer. Release-manager erst nach „Ja, hochladen“.

### 5. Version und Hinweise
- `python3 tools/version.py neu` → 274 mit neuer Build-ID. 273 bleibt als nicht veröffentlichte Zwischenstufe.
- `WN_DATA["274"]`: ein Eintrag DE/EN zu Grafik und Export. Die CSS-Korrektur bekommt keinen.
- Neuer `DYK`-Hinweis `wkabl` mit Englisch. Knopf öffnet in der Woche den ersten Tag mit Abschnitten, Fokus auf der Grafik (Muster `wtDykAkt`, 46a:117); nur anzeigen, wenn es so einen Tag gibt.

### 6. Risiken und Grenzen
- Edge und Rolle beim offenen 10-Sek.-Schritt sind ungetestet. Das kann nur ein echtes Gerät zeigen, dem Nutzer offen sagen.
- Die laufende Woche ist gespeichert: neue Grafik, aber alter Text bis Wochenende. Inhaltlich passt beides.
- Bereits verteilte Pendeltage der laufenden Woche behalten den alten Namen, gezeichnet wird gleichmäßig. Nicht nachträglich ändern.
- Ältere Logbuch-Einträge zeigen im Soll nun ebenfalls Sprints; das entspricht dem damaligen Text.
- Höchstens 2 Korrekturrunden und 2 Prüfdurchgänge, Folgerunde nur auf Geändertes. Danach neu planen.
- **Nicht tun:** `iv` setzen, TSS ändern, „x von 6 Sprints“ bewerten, Generator-Auswahl ändern, pushen.
