# Fachvorgaben F95: gefahrene Zwift-Rennen erkennen und Wochenvorschlag

Stand 02.01.2027, Auftrag A (vorab). Grundlage: Version 306, `claude/plan-f95-zwift-erkennung-2027-01-02.md`. Am Code wurde nichts geändert.

**Belegstufen:** [K] gesicherter Konsens · [B] gut belegt · [D] plausibel, dünn belegt · [P] Praxiswert, keine Studie.
**Herkunft der Zahlen:** Die Grenzen in Abschnitt 2 sind Praxiswerte. Geprüft wurden sie mit den echten Funktionen `perfExt` und `rmpDetect` an künstlichen Fahrten (je Rennart und Gruppenfahrt 200 Zufallsverläufe, FTP 250 W). Echte Zwift-Rennen mit Sekundendaten lagen nicht vor.

## Das muss gegenüber dem Plan geändert werden

| Nr. | Punkt | Schwere |
|---|---|---|
| Ä1 | Zwift schreibt die Art an den Namensanfang: „Zwift - Race: …“, „Zwift - Group Ride: …“. Diese Kennung muss **vor** der Ausschlussliste geprüft werden. Sonst fällt „Race: Category Enforcement Race // Zwift Test Event (B) on …“ wegen „Test“ heraus. | blockierend |
| Ä2 | „Crit“ als ganzes Wort trifft auch Orte: „Crit City“ (Welt), „Glasgow Crit Circuit“, „Neokyo Crit Course“ (Strecken). Eine Gruppenfahrt dort würde still als Rennen markiert. | blockierend |
| Ä3 | „Race“ als ganzes Wort trifft „ZRacing“, „Crit Club“, „Epic Club“ und „TT Club“ nicht. Das sind die aktuellen Zwift-Serien. | wichtig |
| Ä4 | Hat ein Rennen eine ausgefallene harte Einheit ersetzt, darf F90 sie nicht mehr als Ausfall zählen (`ppErsatz`, `ak`, „mehrere Ausfälle“). Sonst schlägt die App eine Woche später das Nachholen vor. | blockierend |
| Ä5 | `ekHart` (`19a`) liest nur `p.exe`/`p.exeP`. Ein Rennen als Zusatzfahrt ab 60 Min. bliebe in der Entkopplung. Auch `hrFtp` (`19`, Feld `pb`) schließt Rennen nicht aus. | wichtig |
| Ä6 | Rennen am Sonntag, harte Einheit am Montag: „Suche bis Sonntag“ findet nichts, und `zwfSperrt` schaltet zugleich Cadens R7 ab. Dann warnt niemand (Regel 7). | wichtig |
| Ä7 | Rennen am Tag von Long Ride oder Fitness-Check: Die Einheit darf nicht abgehakt werden. `exeEval` gegen `zwrSession` setzt über `exeStore` sonst den Haken, `14:191` zusätzlich über die Dauer. | blockierend |

## Bedeutung der vorhandenen Messgrößen

| Feld | Bedeutung | Folge für die Erkennung |
|---|---|---|
| `sec`, `IF`, `np` | Ganze Datei samt Ein- und Ausfahren; Pausen über 30 Sek. fehlen. Bei `est:1` ist IF geschätzt. | IF nur als Untergrenze, nie bei `est` |
| `vi` | Normalized Power ÷ Durchschnitt, ganze Datei | **Ungeeignet:** Einfahren hebt ein Rennen von etwa 1,03 auf 1,12, Intervalle liegen bei 1,08 bis 1,24 |
| `m1`, `m5`, `m20` | Beste 1, 5 und 20 Min. in Watt | Unabhängig vom Ein- und Ausfahren, daher Hauptgrößen |
| `c20` | Anteil der Sekunden im besten 20-Min.-Fenster unter 70 % seines Mittels | Trennt Intervalle mit Pausen (20 bis 43) von durchgehender Fahrt (0 bis 14) |
| `hb` | Dauer jedes Blocks über 95 % FTP (60-Sek.-Mittel, ab 2,5 Min.), in Sekunden | Ein Block ab 900 Sek. heißt gleichmäßige Schwelle oder Test |
| `rmp` | Rampentest erkannt (beste Minute) | Ausschluss |
| `m20h`, `h20` | Puls im besten 20-Min.-Leistungsfenster bzw. höchster 20-Min.-Puls | Nur als Gegenbeweis |
| `cls` (`xrClass`) | „hart“: IF ab 0,88, oder 5 Min. ab Zone 5, oder 15 Min. ab Zone 4 | Mindestbelastung für den Vorschlag |

## Fachliche Regeln

### 0. Namensregel
Nur bei Rollenfahrt (`a.in`), Dauer 10 bis 150 Min., Groß- und Kleinschreibung egal. Die erste zutreffende Zeile gilt.

Vorbereitung: „Zwift - “ vorn abtrennen. Den Anhang „ on [Strecke] in [Welt]“ bzw. „ in [Welt]“ abtrennen, denn Zwift hängt ihn auch an Trainings an. Erst danach mit eigenen Einheiten vergleichen.

| Reihenfolge | Treffer | Ergebnis |
|---|---|---|
| 1 | Eigene Einheit (`W09 Di …`, `relentless-…`, Name einer geplanten Einheit) | nichts, auch kein Verdacht |
| 2 | Beginnt mit `Race:` | **markiert**, Ausschlussliste wird übersprungen |
| 3 | Beginnt mit `Group Ride:`, `Group Workout:`, `Pace Partner Ride:`, `RoboPacer` | nichts, auch kein Verdacht |
| 4 | Ausschlussliste (unten) | nichts, auch kein Verdacht |
| 5 | Ganzes Wort: `Race`, `Races`, `Rennen`, `ZRL`, `WTRL`, `TTT`, `ZRacing`; Wortfolge: `Zwift Racing League`, `Team Time Trial`, `Crit Club`, `Epic Club`, `TT Club`, `Crit Race` | **markiert** |
| 6 | `Crit` (ohne folgendes City, Circuit, Course, Cross), `Criterium`, `Time Trial`, `Zeitfahren`, `Racing` | **Frage**, bei vorhandener Leistung nur ab IF 0,85 |
| 7 | sonst | weiter mit Abschnitt 1 |

**Ausschlussliste:**
- aus dem Plan: Pre-Race, Race Prep, Race Simulation, Race Day, Race Pace, Race Opener, Race Warm-up, Recon, Practice, Workout, Test, Ramp, Group Ride, Pace Partner
- neu: Racing 101, RoboPacer, Pacer, Meetup, Fondo, Warmup, Warm-up, Cooldown, Cool-down, Openers, Intervals, Training, Post-Race, After Race, „vor dem Rennen“, „nach dem Rennen“, Rennsimulation

**Quellen:**
- Kennungen „Race:“, „Group Ride:“, „Pace Partner Ride:“ und Namensaufbau: [Forum 578470](https://forums.zwift.com/t/new-activities-naming-convention-on-companion-app/578470), [Forum 578727](https://forums.zwift.com/t/automatic-ride-naming-validation/578727). Jüngeres Beispiel: „Zwift - Race: SZR After Work Party (E) on Downtown Dolphin in Crit City“ ([Coach Watts](https://coachwatts.com/share/workouts/0a0b6d29-49a3-4f88-a5c4-413111f4239f)).
- Anhang bei Trainings, z. B. „Zwift - Zone 2 on Innsbruckring in New York“: [Forum 594295](https://forums.zwift.com/t/incorrect-route-names-in-activity-titles-november-2022-solved/594295).
- Serien: [zwift.com](https://www.zwift.com/racing-individual) nennt ZRacing 20–40 Min., Crit Club 15–25, TT Club 20–45, Epic Club 45–90.
- „Racing 101“ ist eine Gruppenfahrt: [Zwift Insider](https://zwiftinsider.com/halo-series-2026/).
- Strecken: [Glasgow Crit Circuit](https://zwiftinsider.com/route/glasgow-crit-circuit/), [Crit City](https://zwiftinsider.com/crit-city/).
- Nicht belegt: „Time Trial:“, „Team Time Trial:“ und „Group Workout:“ als Kennung am Namensanfang. „Group Workout:“ steht vorsorglich im Ausschluss.

Oft kommt der Name nur als „Zwift - Watopia“ an. Dann bleibt nur Abschnitt 1.

**Dauer für `zwrSession({min})`:** gesamte Fahrtdauer, begrenzt auf 15 bis 90 Min. Damit passt die Dauerprüfung in `exeEval`. Nie als „Rennen 65 Min.“ anzeigen, denn die Datei kann Ein- und Ausfahren enthalten. Belastung immer aus der Fahrt, nie aus dem Rennprofil.

### 1. Verdacht ohne eindeutigen Namen: **alle** Bedingungen müssen gelten

| Bedingung | Grenze | Zweck |
|---|---|---|
| Rollenfahrt, echte Leistung und FTP | `in`, `np > 0`, nicht `est`, nicht `noPwr()` | |
| Dauer | 20 bis 100 Min. | Rennen plus Ein- und Ausfahren |
| IF der ganzen Datei | ≥ 0,85 | lange lockere Fahrten heraus |
| Beste 20 Min. | 95 bis 130 % FTP | Gruppenfahrt heraus, über 130 % unglaubwürdig |
| Durchgehend | `c20` vorhanden und ≤ 15 | Intervalle mit Pausen heraus (gleiche Grenze wie im Fitness-Check) |
| Spitzen | `m1 ÷ m20` ≥ 1,25 | gleichmäßige Schwelle, Test, Over-Under heraus |
| Kein langer gleichmäßiger Block | größter Wert in `hb` < 900 Sek. | 2×20 oder 20-Min.-Test mit Schlusssprint heraus |
| Kein Rampentest | `rmp` leer | |
| Puls als Gegenbeweis | `m20h` (sonst `h20`) **und** HFmax vorhanden und unter 80 % HFmax: kein Verdacht | falsche FTP, fehlerhafte Wattwerte |
| Kein markiertes Rennen am selben Tag | | Doppelaufzeichnung, zweite Datei |

Fehlender Puls verhindert die Frage nicht. Hoher Puls allein löst sie nie aus.

**Begründung**
- Bei der Zwift-WM 2023 lag die mittlere Leistung in Rennen 1 und 2 je nach Gruppe bei 89 bis 104 % der Critical Power, der Puls bei 84 bis 90 % HFmax. Das waren Spitzenfahrer in kurzen Rennen. [B] Varesco et al. 2025, J Sci Cycling 14(1):10, [doi 10.28985/1425.jsc.10](http://doi.org/10.28985/1425.jsc.10)
- Start: 1 bis 3 Min. hart ([Zwift Insider](https://zwiftinsider.com/zwift-vs-outdoors-race/), Erfahrungsbericht). [D]
- Einzelne Hobbyrennen: IF 0,92 und 0,95, Variabilität 1,03 bis 1,10. Nur vier Einzelfälle. [D]
- Einfahren und Rennen landen bei Zwift meist in zwei Dateien, aber nicht immer. Deshalb zählen nur Größen, die davon unabhängig sind. [D]

**Ergebnis der Vorprüfung**

| Künstliche Fahrt | Frage gestellt |
|---|---|
| Rennen 25 bis 40 Min., Mittel 94 bis 97 % FTP, auch mit Ein- und Ausfahren | 87 bis 91 % |
| Dasselbe, sehr gleichmäßig gefahren | 60 % |
| Rennen 60 Min., Mittel 90 % FTP | 44 % |
| Rennen, bei dem man nur mitrollt (Mittel 88 %) | 10 % |
| Gruppenfahrt, Mittel 70 bis 78 % | 0 % |
| Sehr harte Gruppenfahrt, Mittel 85 % | 1 % |

Das entspricht dem Auftrag „lieber übersehen“.

### 2. Ausschlüsse

| Fall | Trennung |
|---|---|
| Rampentest | `rmp` > 0; zusätzlich `c20` um 30. Sicher. |
| 30/15, 40/20 | `c20` um 42. Sicher. |
| 4×4, 5×4, 3×3 | `c20` 38 bis 43. Sicher. |
| 4×8 | `c20` um 20 und `m1 ÷ m20` um 1,12. Gut. |
| Schwelle 2×20, Sweet Spot 2×30, langer Anstieg | `m1 ÷ m20` um 1,0; mit Schlusssprint greift `hb` ≥ 900. Gut. |
| FTP-Test 20 Min. | wie oben, auch mit Schlusssprint |
| Over-Under mit Pausen | `c20` um 25. Gut. |
| Over-Under ohne Pause | Übliche Form (118/90 %) fällt knapp heraus (`m1 ÷ m20` 1,19). Harte Form (ab etwa 135/85 %) ist **nicht sicher trennbar**, dann kommt eine Frage. |
| Flotte Gruppenfahrt | nur über beste 20 Min. ≥ 95 % FTP. Darüber ist sie **nicht trennbar**. Die Frage ist dann vertretbar, weil die Belastung einem Rennen gleicht. |
| Einzel- und Mannschaftszeitfahren | sieht aus wie Schwelle, **aus dem Verlauf nicht erkennbar**. Nur über den Namen. |

**Passende geplante Einheit:** keine Frage, wenn eines zutrifft:
- Die Fahrt ist einer harten Einheit zugeordnet und `exeEval` ergibt `ok`.
- Ein Fitness-Check ist geplant und das Urteil ist nicht `wrong`.
- Ein Zwift-Rennen ist am selben Tag geplant.

Das Urteil zuerst ohne Speichern berechnen.

### 3. Ohne Wattmesser oder FTP
- **Kein Verdacht, keine Frage aus dem Verlauf.** Puls unterscheidet Rennen, Schwelle und harte Gruppenfahrt nicht. [D]
- Der Name wirkt trotzdem: Zeile 5 markiert, Zeile 6 fragt.
- Virtuelle Leistung ohne Wattmesser ist in der Datei nicht erkennbar. Darum nie aus dem Verlauf still markieren.

### 4. Was gilt am Renntag als erledigt?

| Geplant am Renntag | Erledigt? | Weiter |
|---|---|---|
| Harte Einheit | ja | Rennen ist der Ersatz, kein Vorschlag |
| Zwift-Rennen | ja | wie bisher |
| Grundlage, Rekom | ja ab 60 % der geplanten Minuten (bestehende Regel, alle Rollenfahrten des Tages zusammen), sonst offen ohne Nachholen | Vorschlag nach Regel 5. Nie „zu schnell gefahren“. |
| Long Ride, Wochenend-Block | **nein** | Rennen wird Zusatzfahrt. Keine automatische Verlegung, kein „verpasst, weil“. Vorschlag nach Regel 5. |
| Fitness-Check | **nein** | Ein Rennen ist kein Test (Windschatten, Spitzen). Check frühestens nach 2 lockeren Tagen nachholen. Zählt als harter Tag, daher kein Ersatzvorschlag. |
| Ruhetag | Zusatzfahrt | Vorschlag nach Regel 5 |
| Pendeln | Pendelteile bleiben eigenständig, Rennen ist Zusatzfahrt | Vorschlag nach Regel 5 |

**Kraft am selben Tag:** bleibt unverändert und wird durch das Rennen nie abgehakt oder gestrichen. Der vorhandene Satz „erst Rad, dann Kraft“ genügt. Kraft zählt nicht als harte Radeinheit. [P]

**Mehrere Dateien:** Einfahren, Rennen und Ausfahren sind ein Renntag. Die Markierung hängt an der Rennfahrt, ein Tag löst höchstens einen Vorschlag aus.

### 5. Ausgefallene harte Einheit zählt als ersetzt
Ja. Das Rennen ersetzt zuerst eine bereits ausgefallene harte Einheit derselben Woche. Sie zählt, wenn alles gilt:
- liegt vor dem Renntag, Art `HARD`, im aktuellen Plan noch hart (nicht `adapted`)
- nicht erledigt, keine Fahrt zugeordnet
- kein Ausnahmetag (krank, Urlaub, gesperrt)
- nicht schon durch ein anderes Rennen ersetzt

Folgen:
- Kein Vorschlag, solange der Abstand aus Regel 6 stimmt.
- F90 zählt diese Einheit nicht mehr als Ausfall (Ä4). Beim Zurücknehmen der Markierung zählt sie wieder.
- Wurde eine Einheit wegen Müdigkeit locker gestellt, zählt sie **nicht** als ersetzt. Die Entlastung war gewollt.
- Long Ride und Fitness-Check werden nie durch ein Rennen ersetzt.

Begründung: Maßstab ist die Zahl harter Tage je Woche, wie in F91 (`zwrLast`, Grund „mehr“). [P]

### 6. Vorschlag „nächste harte Einheit wird Zone 2“

**Auslöser A, Anzahl:** Das Rennen ist ein harter Tag mehr als geplant (Renntag war nicht hart, kein Ersatz nach Regel 5). Dann gilt der Vorschlag für die nächste offene harte Einheit der Woche, **auch wenn sie erst in 2, 3, 4 oder 5 Tagen liegt**. Nach 48 Stunden wäre die Erholung meist da. Es geht hier um die Regel „ersetzt, kommt nie dazu“.

**Auslöser B, Abstand:** Die Zahl stimmt, aber die nächste harte Einheit liegt zu nah:
- unter 50 Jahren am Folgetag
- ab 50 Jahren am Folgetag oder übermorgen (`zwrGap`/`gapOf`, eigene Einstellung hat Vorrang)

**Begründung**
- Die vollständige Erholung der Herzsteuerung dauert nach lockerem Training bis 24, nach Schwelle 24 bis 48 und nach hoher Intensität mindestens 48 Stunden, mit großen Unterschieden. [B] Stanley, Peake, Buchheit 2013, Sports Med, [doi 10.1007/s40279-013-0083-4](https://link.springer.com/doi/10.1007/s40279-013-0083-4)
- Masters: Die gefühlte Erholung ist verzögert, die Leistung erholt sich ähnlich schnell; die Studienlage ist gemischt und die Gruppen sind klein. Zwei lockere Tage sind eine vorsichtige Wahl. [D] Borges et al. 2018, Exp Aging Res 44(4):338–349, [doi 10.1080/0361073X.2018.1477361](https://doi.org/10.1080/0361073X.2018.1477361)

**Dauer:** kürzerer Wert aus geplanter Dauer und 75 Min., 56 bis 72 % FTP (`mvEasy`, gleich wie F91), für alle Altersgruppen. Nie länger als die ersetzte Einheit. [P]

**Mindestbelastung:** Fahrt ab 15 Min. **und** `cls === 'hard'`. Ohne Leistung und ohne Puls: ab 20 Min. Darunter wird nur markiert. Beispiel: nach 6 Min. ausgestiegen oder locker mitgerollt. [P]

**Kein Vorschlag**, wenn die nächste harte Einheit schon entschärft (`adapted`), gesperrt oder erledigt ist. Dann nicht zur übernächsten springen. Je Renntag höchstens ein Vorschlag, gültig bis zum Ende des Tages der betroffenen Einheit, nach „Nein“ nie erneut.

**Long Ride am Folgetag:** bleibt. Hat er ein hartes Finale, genügt ein Satz: „Fahr den Long Ride morgen ohne hartes Finale.“ Keine zweite Änderung.

### 7. Rennen am Wochenende, harte Einheit Montag oder Dienstag
- Die Ersatzregel (Auslöser A) endet am Sonntag. Ein Rennen kostet nie eine Einheit der Folgewoche, nur weil die alte Woche voll war.
- Der Abstand (Auslöser B) gilt über die Wochengrenze:

| Rennen | unter 50 Jahren | ab 50 Jahren |
|---|---|---|
| Samstag | kein Vorschlag | Vorschlag für Montag |
| Sonntag | Vorschlag für Montag | Vorschlag für Montag, sonst Dienstag |

- Umsetzung: Die Prüfung läuft beim ersten Öffnen in der neuen Woche. Dann liegt die Einheit in der laufenden Woche und `S.ov` wird nicht gebraucht.
- Cadens Automatik (`aeCand`) darf wegen dieser Fahrt nichts selbst ändern. Gibt es keinen Rennvorschlag, muss R7 als Hinweis mit Knopf möglich bleiben. Es darf nie beides geben, aber auch nie nichts.

### 8. Ungeplantes Rennen, ein geplantes folgt in derselben Woche
- Das geplante Rennen wird nie automatisch verändert oder abgesagt, `race` ist kein Ziel des Vorschlags.
- Ist noch eine harte Einheit offen, gilt der Vorschlag für diese Einheit.
- Ist nur noch das geplante Rennen offen, gibt es keinen Planvorschlag. Der vorhandene Rat „zweites Rennen der Woche“ (`zwrGrund`) muss das gefahrene Rennen mitzählen; dort steht schon „Rennen auslassen“.
- Liegt das geplante Rennen innerhalb des Abstands aus Regel 6, den Rat ab sofort zeigen, nicht erst am Renntag.
- Folgt ein Straßenevent in derselben Woche, gilt die F90-Ausnahme „Eventwoche“: nur Text.

### 9. Auswertungen

| Auswertung | Rennen | Stelle |
|---|---|---|
| Entkopplung | heraus | `19a` `ekHart`, auch Zusatzfahrten |
| VO2max-Trend aus Fahrten | heraus | `vo2rRace` über Logbuch `t:'race'` |
| Pulsvergleich, lockerer Puls | heraus | `coHrRides`, `exeHrCheck` |
| FTP-Hochrechnung aus Puls | heraus | `hrFtp` (Feld `pb`) |
| „Unter Soll“, FTP −3 %, Erholungswoche wegen verfehlter Intervalle | heraus | `exeAdapt` |
| Belastung, Fitness- und Formkurve, Wochenzeit | bleibt, aus der Fahrt berechnet | `rideTss` |
| Bestwerte, Leistungskurve, 5-Min.-Bestwert | bleibt | `mmKeep`, `vo2FromRide` |
| Höchster Puls, Schwellenpuls | bleibt, nur als Vorschlag | `hrMaxEst`, `lthrEst` |
| FTP | nur als Vorschlag mit Zustimmung; ein Rennen darf FTP **nie senken** | `maxEvid`, auch für Zusatzfahrten |
| Erledigte Schlüsseleinheiten (F90) | zählt als eine, wenn es eine ersetzt | `ppTage`, `ppWocheStand` |

Begründung: Pulsauswertungen setzen gleichmäßige Belastung voraus. Im Rennen schwankt die Leistung und der Puls hinkt hinterher. [K]

Die Ausschlüsse beim Lesen prüfen und nicht fest in `S.vo2r[id].x` schreiben. Sonst ist die Markierung nicht sauber zurücknehmbar.

### 10. Besondere Wochen

| Lage | Nach einem gefahrenen Rennen |
|---|---|
| Woche mit Wochenend-Block | Nächste harte Einheit vor dem Block: Vorschlag nach Regel 6. Der Block selbst wird nie geändert. Keine harte Einheit offen: kein Vorschlag. |
| Entlastungswoche im Rhythmus | Vorschlag ausdrücklich ja: Die Auffrischung wird Zone 2. Keine harte Einheit offen: nur Text „Rest der Woche locker“. |
| Regeneration nach Event, Wiedereinstieg | F90-Ausnahme: markieren, kein Vorschlag, Text „bis zum Wochenende nur locker“. |
| Tapering | Kein Vorschlag (F90-Ausnahme). Text: „Das Rennen zählt als Auffrischung. Liegt die nächste harte Einheit in den nächsten 2 Tagen, lass sie aus.“ In den letzten 6 Tagen vor dem Hauptevent: „Bis zum Event nur noch locker.“ |
| Krank eingetragen | Markieren, kein Lob, kein Vorschlag, vorhandener Krankheitstext hat Vorrang. Kein Urteil über die Gesundheit. Wird „krank“ nach dem Rennen eingetragen, verfällt ein offener Vorschlag. |
| Tag 3 bis 7 nach „krank“ | Vorschlag erlaubt, weil er nur entlastet. |
| Urlaub, Reise | Nur markieren. |

Tapering: Umfang um 41 bis 60 % senken, Intensität und Häufigkeit halten. Ein zusätzliches Rennen passt dazu nur als Ersatz. [B] Bosquet et al. 2007, MSSE 39(8):1358–1365, [doi 10.1249/mss.0b013e31806010e0](https://doi.org/10.1249/mss.0b013e31806010e0)

## Was die App nie tun darf
- Bei Verdacht still markieren oder den Plan ohne Zustimmung ändern.
- Zwei Knöpfe zur Planänderung wegen derselben Fahrt zeigen.
- Long Ride, Fitness-Check, Grundlage oder Kraft wegen eines Rennens streichen.
- Ein Rennen als misslungene Einheit werten oder FTP daraus senken.
- Zum Nachholen der ersetzten Einheit raten.
- Abkürzungen wie IF, VI oder c20 in der Frage zeigen. Die Frage heißt nur „War das ein Rennen?“.

## Beispielfahrten für die Tests
FTP 250 W, HFmax 185, unter 50 Jahren, Rollenfahrt, sofern nicht anders angegeben. „20 Min.“ und „1 Min.“ sind Bestwerte in % FTP, `hb` ist der längste Block in Sekunden.

| Nr. | Fahrt | Werte | Lage im Plan | Erkennung | Vorschlag |
|---|---|---|---|---|---|
| 1 | „Zwift - Race: Stage 1 (C) on Volcano Circuit in Watopia“, 38 Min. | IF 0,98 | Di Grundlage, Do VO2max | markiert | ja, Do wird Zone 2 |
| 2 | „Zwift - Race: Category Enforcement Race // Zwift Test Event (B)“, 30 Min. | IF 1,00 | Mi Schwelle geplant | markiert (trotz „Test“) | nein |
| 3 | „Zwift - Group Ride: Club Ride (D) on Downtown Dolphin in Crit City“, 60 Min. | IF 0,78 | Ruhetag | nichts | nein |
| 4 | „Zwift - Watopia“, 65 Min. mit Ein- und Ausfahren | IF 0,91; 20 Min. 98; 1 Min. 133; c20 5; hb 400 | Mi Grundlage, Sa Sweet Spot | Frage | nach „Ja“: ja, Sa (3 Tage später) |
| 5 | „Zwift - W09 Di 29.12. VO2max 30/15 on Tempus Fugit in Watopia“, 63 Min. | IF 0,84; c20 43 | passende Einheit | nichts | nein |
| 6 | „Zwift - Watopia“, 4×4 frei gefahren, 53 Min. | IF 0,85; 20 Min. 89; 1 Min. 114; c20 38 | Ruhetag | nichts | nein (sonst wie bisher) |
| 7 | „Zwift - FTP Ramp Test“, 32 Min. | IF 0,91; rmp 356 W | Fitness-Check | nichts | nein |
| 8 | „Zwift - London“, 20-Min.-Test mit Schlusssprint, 45 Min. | IF 0,87; 20 Min. 103; 1 Min. 135; c20 0; hb 1200 | Ruhetag | nichts | nein |
| 9 | „Zwift - Watopia“, flotte Gruppenfahrt, 60 Min. | IF 0,82; 20 Min. 82; 1 Min. 114; c20 4 | Grundlage | nichts | nein |
| 10 | „Zwift - ZRacing Halo“, ohne Wattmesser, 35 Min., Puls 160 | IF geschätzt | Fr Ruhetag, So Long Ride, keine harte Einheit offen | markiert | nein |
| 11 | „Zwift - Watopia“, ohne Wattmesser, 40 Min., Puls 165 | IF geschätzt | Grundlage | nichts | nein |
| 12 | „Zwift - Race: Crit Club (B)“, 24 Min. | IF 1,03 | Di VO2max ausgefallen, Rennen Mi, Sa Sweet Spot | markiert | nein, Di gilt als ersetzt |
| 13 | wie 12, aber Sweet Spot schon am Do | IF 1,03 | Folgetag hart | markiert | ja, Do (Abstand) |
| 14 | „Zwift - Race: Epic Club (C)“, 80 Min., Fahrer 56 Jahre | IF 0,90 | Sa Long Ride, Mo Schwelle | markiert, Long Ride bleibt offen | Sa nein, ab Mo ja für Mo (Abstand) |
| 15 | „Zwift - Race: ZRL (D)“, nach 6 Min. ausgestiegen, 12 Min. | IF 0,80, nicht „hart“ | Di Ruhetag, Do VO2max | markiert | nein (unter Mindestbelastung) |

## Entscheidungen für den Nutzer

**1. Unklare Namen wie „Crit“, „Time Trial“ oder „Racing“**
- a) **Empfehlung:** nachfragen. Kaum falsche Markierungen, selten eine Frage mehr.
- b) Direkt markieren. Bequemer, markiert aber auch Trainings und Strecken falsch.
- c) Ignorieren. Zeitfahren werden dann fast nie erkannt.

**2. Wie streng soll die App ohne Namen sein?**
- a) **Empfehlung:** streng (beste 20 Min. ab 95 % FTP). Fast keine falschen Fragen, ruhigere oder lange Rennen werden übersehen. Nachtragen geht über „Als Rennen werten“.
- b) Lockerer (ab 92 %). Lange Rennen werden etwa doppelt so oft erkannt, dafür fragt die App auch nach sehr harten Gruppenfahrten (etwa 10 %) und nach langen Anstiegen mit Schlusssprint.

**3. Rennen am Ruhetag: Was wird aus der ersetzten harten Einheit?**
- a) **Empfehlung:** Zone 2, wie vorgegeben. Einfach und einheitlich, die Woche hat aber einen Ruhetag weniger.
- b) Ruhetag, wie bei geplanten Rennen in Version 306. Die Zahl der Ruhetage bleibt, der Vorschlag hat aber zwei Varianten.

## Offene Risiken
- **Alle Verlaufsgrenzen sind Praxiswerte.** Vor einer Lockerung an mindestens 10 echten Rennen und 10 harten Gruppenfahrten prüfen.
- **Eine zu niedrig eingetragene FTP** macht aus flotten Gruppenfahrten scheinbare Rennen. Der Puls fängt das nur mit Pulsgurt und HFmax ab.
- **Die Namenskennungen stammen aus Forumsbeiträgen** von 2022 und einzelnen neueren Beispielen, nicht aus einer Zwift-Dokumentation. Ob sie über Garmin unverändert ankommen, ist für „Race:“ nicht geprüft.
- **Zeitfahren und gleichmäßige Rennen** bleiben ohne Namen unerkannt.
- **Doppelaufzeichnung** (Zwift und Radcomputer) kann ein Rennen zweimal zählen. Die Regel „kein Verdacht bei schon markiertem Rennen am Tag“ verhindert nur die zweite Frage, nicht die doppelte Belastung.
