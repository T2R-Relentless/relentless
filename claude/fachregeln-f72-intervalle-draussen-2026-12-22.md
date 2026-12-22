# F72 – Wertung von Intervallen draußen

## Fachliche Regeln (Auftrag A): Wertung von Intervallen draußen
Grundlage: Code gelesen, dazu eine eigene Simulation mit 18 Fällen, je einmal glatt und 40-mal mit zufällig schwankender Leistung. Keine App-Tests, keine echten Fahrten. **Kern: Stopps und fehlende Zeit getrennt von der Leistung werten, die Leistungsgrenzen bleiben.**

**1. Geltung**
- R1 (B): Für alle Fahrten mit Leistung, ohne Erkennung. `a.in` (12-fahrten-hochladen.js, `summarize`) kennzeichnet die Rolle über fehlendes GPS, Untertyp oder Garmin-Typ, ist aber nicht sicher genug für ein Urteil. Auf der Rolle ändert sich ohne Stopps nichts.
- R2 (B): Neu gerechnet wird nur ein Intervall, das heute „darunter“ oder „verfehlt“ ist, und nur bei `work` ≥ 3 Min. Kürzere Intervalle (30/15, 1 Min., 2 Min., Over-Under) bleiben wie heute.

**2. Stopps**
- R3 (B): Stopp = mindestens 5 Sek. am Stück unter 30 % FTP, auch fehlende Werte. Kein Tempo nötig. Kürzeres Rollen bleibt im Mittel.
- R4 (B): Zuerst Ränder abschneiden, solange das 30-Sek.-Mittel unter 75 % der Untergrenze liegt. Danach Stopps im Inneren herausrechnen, je Intervall zusammen höchstens 15 % der Solldauer und höchstens 120 Sek. (4 Min.: 36 Sek., 12 Min.: 108 Sek., 20 Min.: 120 Sek.).
- R5: Fährt man danach hart weiter, verlängert sich das Fenster um die Stoppzeit. Bei längeren Stopps zählt nur das längste Stück.
- R6: Ampel und Erschöpfung kann die App nicht unterscheiden und behauptet es auch nicht. Schutz bieten Grenze, fehlende Zeit und R9.
- R7 (B): Nie frei nach dem „besten Teilstück“ suchen. In der Simulation wurden damit 80 % statt 88–94 % FTP teils als gelungen gewertet; mit R4 bleibt die Quote praktisch wie heute.

**3. Dauer** (gefahrene Zeit ÷ Soll; Leistung mindestens 97 % der Untergrenze, sonst Status wie heute)

| Anteil | Status | Punkte |
|---|---|---|
| ab 90 % | getroffen | 1 |
| 75 bis unter 90 % | verkürzt (neu, `kurz`) | 0,75 |
| 50 bis unter 75 % | darunter | 0,4 |
| unter 50 % | wie heute | wie heute |

Länger als geplant: wie heute, das stärkste Fenster zählt.
- R8 (B): Der Status eines Intervalls wird nie schlechter als heute.
- R9 (B): „under“ gilt wie heute (ab 30 % verfehlt oder ab der Hälfte darunter/verfehlt), „verkürzt“ zählt dabei nicht mit. Zusätzlich „under“, wenn mindestens die Hälfte „verkürzt“ ist und die gewertete Zeit unter 80 % der geplanten liegt.
- R10 (B): Bleibt das Urteil „under“, bleiben auch die Punkte exakt wie heute.

**4. Schwankende Leistung**
- R11 (B): Mittelwert behalten, 97 %/85 % und 103 % unverändert. Draußen schwankt die Leistung etwa doppelt so stark, der Mittelwert über 20 Min. ist aber gleich [1]. Breitere Grenzen würden zu leichtes Fahren belohnen. NP würde kurze Spitzen überbewerten, „Zeit im Bereich“ das Schwanken bestrafen.

**5. Gesamtzeit im Zielbereich**
- R12 (W): Ja, als Rettung bei zerstückelten Einheiten. Es zählen Abschnitte mit 60-Sek.-Mittel ab 75 % der Untergrenze (Stopps trennen), Gesamtmittel ab 97 % der Untergrenze, Länge mindestens ein Drittel der Intervalldauer und mindestens 75 Sek. Ergibt die Summe mindestens 85 % der geplanten Zeit, ist das Urteil „ok“ mit Intervallpunkten von mindestens 0,7 (höchstens „Gut“, wenn die Intervalle selbst nicht mehr hergeben). Begründung: Dauer und Intensität wirken zusammen [2]; die Grenzwerte sind Erfahrungswerte. Bei starker Schwankung greift R12 nicht immer, dann bleibt es beim Urteil von heute.

**6. Schutz**
- R13 (B): „Darüber“, `avgPct`, `ftpEst` und „anderes Training“ (`wrong`) rechnen nur mit dem Rohwert über die volle Dauer. Rohwert zusätzlich speichern; auch `dfxAbw` (48o:109) nutzt ihn.
- R14 (B): Entlastung (`aeSoft`), Zählung „zweite Einheit in 14 Tagen“ und FTP-Senkung nur bei „under“. Retten R4 bis R12 die Einheit, wird nichts ausgelöst.
- R15 (W): `st:'in'` zählt weiter nur voll getroffene Intervalle. `kurz` braucht eine eigene Farbe (27-grafiken.js:67) und einen Text; 48k, 48o und 48p zählen nur `in` und können so bleiben.
- R16 (W, bestehender Fehler): Pyramiden (`iv.seq`) werden mit der längsten Stufe als Fensterlänge gesucht (exeEval; ebenso 43d:127). Eine perfekte Pyramide 6-10-14-10-6 wird so „under“. Je Stufe die eigene Länge suchen, längste zuerst.

**Rechenbeispiele** (Dauer der Fahrt passt; Einheit 3×12 = 88–94 %, 2×20 = 95–105 %, 5×4 und 4×4 = 106–120 %)

| Nr. | Einheit, gefahren | Heute (Punkte) | Neu (Punkte) |
|---|---|---|---|
| 1 | 3×12 sauber bei 91 % | ok (100) | ok (100) |
| 2 | 3×12, je 1 Min. Ampel in den 12 Min. | under (61) | ok (100) |
| 3 | 3×12, je nur 10 Min. | under (74) | ok (89) |
| 4 | 3×12, je nur 9 Min. | under (61) | under (61) |
| 5 | 3×12 bei 80 %, ohne Stopps | under (61) | under (61) |
| 6 | 3×12 bei 80 % mit je 1 Min. Ampel | under (35) | under (35) |
| 7 | 3×12 mit Einbruch 91/82/74 % | under (65) | under (65) |
| 8 | 3×12, aber 12/8/7 Min. | under (65) | under (65) |
| 9 | 2×20, zweites nach 12 Min. abgebrochen | under (68) | under (68) |
| 10 | 2×20 als 4×10 mit je 4 Min. Stopp | under (35) | ok (80, R12) |
| 11 | 2×20, je 2 Ampeln à 1 Min. | under (61) | ok (100) |
| 12 | 3×12, je 3 Min. Schranke, Zeit nachgeholt | under (35) | ok (80, R12) |
| 13 | 5×4, je 30 Sek. Stopp | under (61) | ok (84) |
| 14 | 5×4 bei 98 % | under (61) | under (61) |
| 15 | 4×4, zwei nach 2:30 abgebrochen | under (68) | under (68) |
| 16 | 5×4 geplant, Gruppenfahrt mit 6×2 Min. bei 115 % | under (35) | under (35) |
| 17 | 3×12 bei 102 % mit je 1 Min. Ampel | ok (100) | ok (100), kein FTP-Vorschlag |

Nr. 3: Ein Intervall gilt schon heute als „im Ziel“ (Mittel 86 %) und bleibt es nach R8. Als Testwerte ±1 Punkt zulassen. Schwellennahe Fälle zusätzlich mit schwankender Leistung testen.

**7. Texte**
- Stopp: „Kurze Stopps in {n} Intervallen, zusammen {x} Min., zählen nicht mit. Gewertet ist die Leistung beim Fahren.“
- Verkürzt: „{n} von {N} Intervallen waren etwas kürzer als geplant, die Leistung passte. Sie zählen anteilig.“
- Zerstückelt: „Die Intervalle waren unterbrochen. Zusammen bist du {x} von {y} Min. im Zielbereich gefahren, der Trainingsreiz ist damit weitgehend da.“
- „Under“ mit passender Leistung, statt des Satzes zu Müdigkeit und FTP: „Die Leistung passte, aber es fehlte Zeit im Zielbereich: {x} von {y} Min. Warum, kann die App nicht erkennen.“
- Tipp bei Stopps: „Draußen hilft eine Strecke mit wenig Ampeln, zum Beispiel ein gleichmäßiger Anstieg.“

**8. Puls und Bestand**
- R17: Fahrten nur mit Puls so lassen. Der Puls hinkt nach, Stopps sind darin nicht sauber erkennbar.
- R18 (B): Gespeicherte Bewertungen bleiben unverändert. Neu gerechnet wird nur, wenn die Fahrt ohnehin neu bewertet wird (erneuter Upload, geänderte Zuordnung).

**Quellen und Beleglage**
[1] Jeffries 2019, IJSPP 14(9):1273–1279, 10.1123/ijspp.2018-0539 (20 Fahrer; Streuung etwa 69 gegen 33 W, Mittel ähnlich) – gut belegt für R11.
[2] Seiler 2013, Scand J Med Sci Sports 23(1):74–83, 10.1111/j.1600-0838.2011.01351.x – stützt R12 allgemein, nicht die Grenzwerte.
[3] Bogdanis 1995, pubmed 7714837 – Kreatinphosphat halb erholt nach rund 57 Sek.; stützt nur grob, dass Pausen bei kurzen Intervallen stärker zählen (R4).
Alle Prozent- und Sekundengrenzen sind Erfahrungswerte, eine Studie zu Ampelstopps habe ich nicht gefunden. Nur Zusammenfassungen gelesen.

## Entscheidungen für den Nutzer
1. **Zerstückelte Einheit mit fast voller Zielzeit:** A) gilt als „gut umgesetzt“, keine Entlastung (**Empfehlung**, R12). B) Weglassen: einfacher, aber lange Stopps bleiben „nicht geschafft“.
2. **Alte Fahrten:** A) unverändert lassen (**Empfehlung**, frühere Planänderungen bleiben nachvollziehbar). B) Knopf „neu bewerten“ als eigene Aufgabe.

## Offene Risiken
- Auto-Pause: `streamOf` lässt Lücken über 30 Sek. weg, auch eine lange Kaffeepause mitten im Intervall bleibt unsichtbar. Heute schon so; später Lücken über 2 Min. als Grenze wie `a.brk` behandeln (H).
- Echte Überforderung mit nur leicht verkürzten Intervallen (3×10 statt 12 Min.) löst keine Entlastung mehr aus. Das ist gewollt, die Leistung stimmte.
- Vor Freigabe mit 3 bis 5 echten Draußen-Fahrten vergleichen, falls vorhanden.

## Nachtrag: bestätigte Änderungen (gehen den Regeln oben vor)
1. R12: 60-Sek.-Mittel **zentriert** (30 Sek. davor und danach). Nur Sekunden zählen, deren eigenes Mittel die Grenze erreicht; Stopps trennen Abschnitte.
2. R5 Satz 1 entfällt (Fenster nicht verlängern). Vergleiche mit 90/80/50 % mit 0,5 Prozentpunkten Toleranz.
3. „Verkürzt“ = 80 bis unter 90 %, „darunter“ = 50 bis unter 80 %. Der Zusatz in R9 entfällt. R10 bleibt.
4. R12 darf auch „wrong“ aufheben, wenn R12 voll erfüllt ist und das zeitgewichtete Mittel der Abschnitte höchstens 103 % der Obergrenze beträgt. Prüfung vor dem `wrong`-Zweig: Urteil „ok“, `mis` falsch, Intervallpunkte mindestens 0,7, kein `ftpEst`, Text „zerstückelt“. Sonst bleibt „wrong“ wie heute.
