## Weg für: F72 Intervalle draußen (nach d0e849a, Version bleibt 275)
**Fertig, prüfbar:** Alle 17 Beispiele liefern das Urteil „Neu“. Einheiten ohne „darunter/verfehlt“ liefern exakt das heutige Ergebnis. `ftpEst` ist nie höher als heute, Entlastung kommt nur bei `under`. **Subjektiv:** Wortlaut und Farbe „verkürzt“.
**Gemessen** (eigener Prototyp im Scratchpad mit dem echten `findIv`, kein App-Test): 17 von 17 Urteilen treffen zu. `findIv` braucht bei 6 Std. 8–91 ms, die neue Rechnung etwa 3 ms. Laufzeit ist kein Problem.
**Falle, blockierend:** R12 muss das 60-Sek.-Mittel **zentriert** nehmen. Zählt man das ganze 60-Sek.-Fenster, wachsen die Abschnitte an beiden Rändern, und Nr. 4, 8 und 9 werden fälschlich „ok“.

### 1. Kürzester Weg (alles in `13-fahrt-bewertung.js`)
- **`exeIvW(q)`**: Liste der Intervalllängen in Sekunden (bei `seq` je Stufe, sonst N-mal `work`). `findIv` nimmt Zahl oder Liste, längste zuerst, und gibt `d` je Fund zurück.
- **`exeIvStk(v, s, d, lo, ftp)`**: R3/R4, Ränder abschneiden, Stopps abziehen → gefahrene Sek., Mittel, Stopp-Sek.
- **`exeIvZeit(v, …)`**: R12, Zeit in brauchbaren Abschnitten. Läuft nur, wenn das Urteil sonst `under` bliebe. `a.brk` trennt Abschnitte.
- **`exeIvSt(f)`** = `f.kz ? 'kurz' : f.st` für alle Anzeigen.
- **Zeilen 113–129:** zuerst die heutige Rechnung unverändert (roh: Status, `avgPct`, `over`, `wrong`, `ftpEst`). Danach nur bei `work ≥ 3` und mindestens einem `under`/`miss` die neue Rechnung darüberlegen. Bleibt `under`, gilt der heutige `sInt`.

**Felder, nur zusätzlich:**
- `iv[]`: `w`, `pct`, `s`, `d` bleiben Rohwerte und Solldauer. Neu nur an neu gerechneten Intervallen: `gw` (gewertete Watt), `gs` (gefahrene Sek.), `sp` (Stopp-Sek.), `kz:1`.
- **`st` nie auf `kurz` setzen**, sondern `st:'under'` plus `kz:1`. Sonst stürzt 13:450 (`ST[f.st][2]`) in älteren App-Ständen mit einer neuen Sicherung ab.
- Bewertung: `ivz:{x, y, z:1}` (Min. im Ziel, geplant, R12 gegriffen), nur wenn benutzt.

### 2. Vereinfachung (fachliche Abweichung, vorab bestätigen lassen)
- **R5 Satz 1 streichen** (Fenster um Stoppzeit verlängern). Der Prototyp lief ohne ihn und trifft alle 17. Verlust: 4-Min.-Intervalle mit mehr als 24 Sek. Stopp zählen 0,75 statt 1. Satz 2 (längstes Stück) bleibt.
- **R9-Zusatz ersetzen:** „verkürzt“ erst ab **80 %** statt 75 %, dafür entfällt die Zusatzregel. Alle 17 gleich, im Rauschtest meist gleich oder etwas strenger (Nr. 13 milder). Unter 80 % gilt „darunter“.
- **R4 und R12 bleiben getrennt.** Nur R12 ergäbe bei Nr. 2 „Gut“ (rund 80) statt 100, nur R4 rettet Nr. 10 und 12 nicht. Gemeinsam ist nur die Stopp-Erkennung.
- **Lücke R12/R13:** Bei noch längeren Stopps fällt der Rohwert unter 80 % der Untergrenze, das Urteil wird `wrong` („kein harter Abschnitt“), obwohl R12 erfüllt wäre. Vorschlag: R12 darf auch `wrong` aufheben. Entscheidet der Trainingswissenschaftler.

### 3. R16 Pyramiden: mit hinein
Gleiche Funktion, kleiner Zusatz (`exeIvW`), zwei Aufrufer (13:114, 43d:127). Getrennt wäre es riskanter: Die neue Rechnung würde eine 6-Min.-Stufe gegen 14 Min. messen. Eigener Commit, damit er einzeln rücknehmbar ist.

### 4. Leser
| Stelle | Änderung |
|---|---|
| 13:362–369 Lob/Tipps | `gw \|\| w` statt `w`; Tipp „wenig Ampeln“ bei Stopps |
| 13:372 Tipp Schlaf/Essen, 13:429 „zu schwach“ | bei passender Leistung nicht; stattdessen „Zeit fehlte“ |
| 13:449/450 Intervall-Kästchen | `exeIvSt`, `gw`, Eintrag `kurz` in `ST` |
| 27:67/75/90 Verlauf | `exeIvSt`, Farbe, „n verkürzt“ getrennt von „darunter“ |
| 27:127 Zielzeit | Summe aller `d` statt `iv[0].d × N` (Pyramide) |
| 43d:127 Zuordnung | nur Längenliste; keine Stopp-Wertung, damit Zuordnungen stabil bleiben |
| 48k Text U5, 48o „verfehlt“ | lesen: Behauptet der Satz zu wenig Leistung? Nur dann eine neutrale Fassung |
| 48o:113/114 `dfxAbw` | bleibt (Rohwert, R13) |
| 48k:277, 48o:227, 48p:99 | bleiben (zählen `in`) |
| 06:17, 13:179–186 und 288, 43d:201, 48a, 48i, 48m, 36a:77, 31 | bleiben (lesen nur `verdict`/`ftpEst`) |
| `exeCombine` 13:232, Garmin 25, Puls-Neubewertung 13:330 | bleiben (gleicher `exeEval`; Letztere nur ohne Watt) |

### 5. Was der Nutzer sieht
- Texte nach Abschnitt 7 der Regeln, DE/EN. Höchstens **ein** neuer Satz je Fall. Der Satz „Müdigkeit … FTP zu hoch“ entfällt, wenn die Leistung passte.
- „Verkürzt“: eigenes Zeichen (Uhr oder „◔“ als SVG) und Blauton, nicht nur Farbe. Die Legende ist der Satz unter dem Verlauf.
- `DYK` neu `ivstopp`, Knopf `dykRides()` (öffnet die letzte bewertete Fahrt). `WN_DATA["275"]`: zweiter Eintrag. Build-ID bleibt, kein `version.py`, nur `build.py`.

### 6. Tests: `tests/intervalle-draussen.test.js`
- 17 Beispiele als Tabelle (Urteil exakt, Punkte neu ±1). „Heute“-Punkte nicht fest prüfen: Sie hängen von Pausenleistung ab, im Prototyp z. B. Nr. 9: 81 statt 68.
- **Gleichheitstest:** Die Rohrechnung als Referenzkopie im Test. Für Rolle ohne Stopps, 30/15, 1–2 Min. und „over“ muss alles außer `at` gleich sein.
- **Schutz:** Leistung 70–86 % mit und ohne Stopps nie besser als heute; `ftpEst` nie höher; `aeSoft` nur bei `under`; R8 je Intervall; R10; Nr. 4, 8, 9 gegen die 60-Sek.-Falle.
- Schwankende Leistung mit **festem Startwert**: nur Schutzregeln prüfen. Nr. 10–12 gelingen bei starkem Rauschen nur teilweise (10 bis 25 von 40), das deckt die Regel ab.
- Pyramide 6-10-14-10-6 = ok; zusammengeführte Fahrt mit `brk`; fehlende Werte.
- Alte Bewertung ohne neue Felder: Anzeige und gespeicherte Daten unverändert.
- F71-Schutz: `abschnitte.test.js` unverändert grün. Vergleichsstände sollten sich nicht ändern; jede Abweichung prüfen, nicht mit `--neu` überschreiben.

**Echte Fahrten:** keine im Repo (kein FIT/TCX/GPX, Tests erzeugen Fahrten künstlich). In der App liegen nur gemittelte Verläufe, zu grob für 5-Sek.-Stopps. Bitte den Nutzer in der Endvorlage um 3–5 Dateien, nur lokal und nicht einchecken. Kein Hindernis für den Bau, aber der wichtigste offene Beleg.

### 7. Reihenfolge, Prüfer, Grenzen
1. trainingswissenschaftler: drei Punkte aus Abschnitt 2, dazu „zentriert“, kurz bestätigen (blockiert).
2. entwickler: Commit A `findIv`/Pyramide, Commit B Wertung, Commit C Anzeige und Texte. Dazwischen `--nur=draussen`, `--nur=mehrfahrten`, `--nur=fahrt-auswertung`.
3. tester: neue Tests, dann einmal Gesamttest.
4. Parallel: code-pruefer (Gleichheit, Altdaten, Leserliste), design-pruefer (nur Bewertungskarte: ok mit Stopp, verkürzt, under aus Zeitmangel; hell/dunkel/Englisch), Fachabnahme mit Ergebnistabelle. Alle drei blockieren.

**Zwischenstand:** nicht nötig, die Karte bleibt im Aufbau gleich. Drei Bilder in die Endvorlage. **Weglassen:** bewegungs-pruefer.
**Grenzen:** 2 Korrekturrunden, 2 Prüfdurchgänge. Fällt ein Schutztest zweimal, R12 herausnehmen und F72 ohne R12 liefern.
**Nicht tun:** Schwellen 97/85/103 % ändern, alte Bewertungen neu rechnen, `a.in` auswerten, `streamOf` anfassen.
**Risiken:** Auto-Pause über 30 Sek. bleibt unsichtbar (heute schon so). Schwankt die Leistung stark, bleiben einzelne Draußen-Fahrten „under“. F71 und F72 im selben PR lassen sich nur über getrennte Commits einzeln zurücknehmen, nach „Squash and merge“ nicht mehr.
