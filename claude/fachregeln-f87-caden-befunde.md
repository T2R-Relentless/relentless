# F87 Fachregeln: Caden, passgenaue Befunde (Trainingswissenschaftler, Auftrag A, 26.12.2026)

Grundlage: `plan-f87-caden-befunde-2026-12-26.md`, Code Version 291, F55, F59, F63, F75 bis F77, F81, F86.
Belege: K = Konsens, G = gut belegt, D = plausibel, dünn belegt, S = Setzung der App (nach 4 bis 6 Wochen echter Daten prüfen).
Schwere: [B] blockierend, [W] wichtig, [H] Hinweis.

## Festlegung vor der Umsetzung (geht allen Abschnitten vor)
- **Wiederholung:** Der Nutzer hat ausdrücklich „einmal pro Woche: regelmäßiger Zwischenstand, auch ohne große Veränderung“ gewählt und „nur bei Veränderung“ abgelehnt. Es gilt nur W1 (7 Tage) für alle Befunde. W2 und die längeren Sperren (21 oder 28 Tage bei 5, 12, 14) entfallen. W3 (Variante wechseln) und W4 (Warnung, höchstens 3 Tage in Folge) gelten. Prüffall 8: „kein gleicher Zahlenwert in 21 Tagen“ entfällt.
- **Abschnitt 9 (Korrekturrunde 1) geht allen früheren Abschnitten vor**, auch bei Rang, Texten und Tippliste.
- **Datenbedingungen bleiben:** A4, Mindestdaten und Ausschlüsse sind keine Wiederholungsregeln.
- **Nr. 13 Ermüdungsresistenz:** vorerst nicht gebaut. Der Nutzer hatte das Thema gewählt, die Streichung wird ihm im Zwischenstand zur Entscheidung vorgelegt.

## 0. Ergebnis
| Nr. | Kennung | Entscheidung |
|---|---|---|
| 1 | `iv` | bleibt, vier Fälle: im Ziel, darunter, darüber, Abfall |
| 2 | `locker` | bleibt, Schwelle von F86 (4 Fahrten statt 3) |
| 3 | `puls` | bleibt, nur „niedriger“; Schnitt aus 3 Fahrten, nie aus einer |
| 4 | `entk` | nur Entkopplung; **Effizienz-Trend gestrichen** |
| 5 | `ziel` | bleibt, aber nur bei Änderung oder alle 28 Tage |
| 6 | `erf` | bleibt, nur ab 90 % oder unter 60 % |
| 7 | `schl` | bleibt |
| 8 | `lang` | bleibt, Maßstab ist der eigene Plan |
| 9 | `umf` | **anders gerechnet:** gefahren gegen geplant, nicht `coFsUmfang().trend` |
| 10 | `erh` | bleibt, einzige Warnung |
| 11 | `best` | bleibt, mit Mindestabstand |
| 12 | `ftp` | bleibt: alt, oder neu aus dem Fitness-Check |
| 13 | `ermued` | **gestrichen** |
| 14 | `vo2` | nur „gestiegen“, selten; „gesunken“ gestrichen |

**Gründe für Streichungen**
- Effizienz-Trend (`efTrend`): 3 gegen 3 Fahrten. Simulation bei 4 % Streuung je Fahrt: Schwelle 5 % schlägt in 13 % der Fälle falsch an, 3 % in 36 %. Er mischt außerdem verschiedene Wattbereiche (`ekNpAb`). Nr. 3 misst dasselbe sauberer.
- Ermüdungsresistenz (`durab`): Grenze ist 15 kJ je kg. In kontrollierten Versuchen war die 5-Min.-Leistung danach nicht verändert (Arbeit unterhalb der Schwelle, zitiert bei Evans et al. 2025). Ein hoher Wert ist also der Normalfall und keine persönliche Stärke, ein niedriger heißt meist „nicht voll gefahren“ (`duLage`). Seite und Widget bleiben unverändert.
- VO2max gesunken: Hitze, Müdigkeit, Pause und Gewicht erklären das ebenso gut. Einen echten Rückgang deckt Nr. 9 ab.
- `coFsUmfang().trend` [B]: Bei perfekt umgesetztem Rhythmus (0,88 / 0,94 / 1,0 / 0,65) meldet der Vergleich „letzte 2 gegen 2 davor“ in einer von vier Wochen „weniger“ (−21 %) und in einer „mehr“ (+27 %). Ohne Bezug zum Plan wäre das genau der alte Fehler.

## 1. Allgemeine Regeln
**Daten**
- A1 [B] Zeitfenster immer nach dem Fahrttag (`dfxTag(e)`), nie nach `e.at`: `at` ist der Zeitpunkt des Einlesens, ein Nachimport würde sonst alte Fahrten als neu werten.
- A2 [B] Nur gültige Bewertungen: `verdict` vorhanden, nicht `nodata`/`wrong`, nicht `partial`, `teilAus` oder `tg`, `dr ≥ .5`. `wrong` ist „anderes Training“ und zählt weder gut noch schlecht. Test und Rennen nie. Zusammengeführte Fahrten: nur Tageswertung.
- A3 [B] Fahrten an Tagen mit krank, erkältet, Schmerzen und bis 7 Tage danach zählen in Nr. 1 bis 4, 11, 14 nicht (wie `vo2rSick`). Urlaub (`vacOn`) und krank zählen nie als „verpasst“.
- A4 [W] Ein Befund zu Fahrten (1 bis 4) braucht eine beteiligte Fahrt der letzten 3 Tage, sonst ist er keine Nachricht.
- A5 [B] Puls-Medikamente (`vo2rOpt().med`): 2 (Puls-Variante), 3, 4, 14 aus, Ruhepuls und HFV in 10 ebenfalls.
- A6 [W] FTP geschätzt (`hkEst`) oder `noPwr()`: 1, 5, 12, 14 aus, 2 nur über Puls. 3, 4, 11 brauchen Watt, aber keine richtige FTP; 3 bleibt trotzdem aus, wenn sich die FTP im Vergleichszeitraum um mehr als 10 % geändert hat (Abschnittsauswahl kippt).

**Folge und Ton**
- F1 [B] Folge nur aus Abschnitt 3. Nie länger, härter, öfter, nachholen, tauschen. Nie ein Planknopf. Watt- und Minutenangaben immer aus der geplanten Einheit (`S.plan`, nach Anpassung), nie selbst gerechnet.
- F2 [B] `NE` = nächste offene Einheit: heute, wenn nicht erledigt, sonst die nächste in höchstens 4 Tagen (über den Wochenwechsel mit `genWeek`, wie `naechste` in `coPack`). `NH`, `NL`, `NG` = nächste harte, lockere, lange Einheit in höchstens 7 Tagen. Gibt es sie nicht: Satz ohne Tag und Einheit.
- F3 {tag} = „heute“, „morgen“ oder Wochentag; {einheit} = Titel in „…“.
- F4 [W] Höchstens 2 Sätze, Ziel unter 30 Wörter. Ein fehlender Platzhalter verwirft die Variante, nie eine Lücke.
- F5 [B] Verboten: Tadel („nur“, „leider“, „schon wieder“, „du hättest“, „Disziplin“), Diagnose („übertrainiert“, „Infekt“), Vergleich mit anderen, Prognose als Gewissheit, Rohwerte von Fitness/Form (CTL, TSB, TSS), Kalorien, Gewicht, Mittel. Die Liste `CO_BAN` passt hier **nicht** (sperrt „FTP“, „Bestwert“, „Schlaf“): eigene, kleinere Liste verwenden.
- F6 [W] Vermutungen mit „spricht für“, „wahrscheinlich“ oder „kann“. „FTP“ beim ersten Auftreten im Befund als „Schwellenleistung (FTP)“.

**Rundung**: Watt ganze Zahl, wie auf der jeweiligen Seite. Puls ganze Schläge. Prozent ganze Zahl. Dauer „3:05 Std.“ auf 5 Min. Wochenstunden auf 0,5. Schlaf „6:10 Std.“ auf 5 Min. (AU-18). HFV ganze ms. Differenzen immer aus den gezeigten Zahlen, damit die Rechnung aufgeht [B].

## 2. Rang, Auswahl, Wiederholung
**Klassen** (erste zuerst; innerhalb in dieser Reihenfolge)
- W Warnung: `erh−`
- E Neues Ereignis: `ftp neu` > `best` > `lang neu` > `ziel` (Urteil gewechselt) > `erh wieder normal`
- H Handlungsbedarf: `schl−` > `erf−` > `umf−` > `iv darunter` > `locker−` > `iv darüber` > `iv Abfall` > `entk−` > `lang Rückstand` > `ftp alt`
- Z Weg zum Event: `ziel` > `lang Stand` > `schl+` > `erf+`
- D Dauerzustand, höchstens einer am Tag: `puls` > `vo2` > `iv+` > `entk+` > `locker+`

Je Thema höchstens einer (Fahrten 1–4, Event 5–9, Erholung 10, Stärken 11, 12, 14), insgesamt höchstens drei. Höchstens zwei aus H, und dann, wenn vorhanden, ein positiver als dritter [W]. Kein Füllen: Einer reicht.

**Wiederholung**
- W1 [B] Gleiche Kennung und Richtung höchstens einmal in 7 Tagen (Nutzerentscheid).
- W2 [W] Zusätzlich nur, wenn sich etwas geändert hat: anderer gezeigter Zahlenwert **und** mindestens eine neue beteiligte Fahrt, Nacht oder Einheit. Sonst frühestens nach 21 Tagen. Ohne W2 stünde jede Woche derselbe Satz da („stimmt, sagt aber nichts“).
- W3 Letzten Wert je Kennung merken. Textvariante bei jeder Wiederholung wechseln.
- W4 Ausgenommen von W1 und W2 ist **nur** `erh−` mit `hgHeute().st` „ruhig“ oder „erholung“, solange die Werte auffällig sind. Höchstens 3 Tage in Folge, danach übernimmt die vorhandene Ruhepuls-Meldung (AU-7) bzw. R2. Zu harte lockere Fahrten, verpasste Einheiten und alte FTP sind keine Warnungen.

**Sperren** [B]
| Lage | Erlaubt |
|---|---|
| ruhiger Modus, R0 bis R3, VL4, R4p, Eventtag, Aktivierung | nichts, auch kein Tipp |
| Coach rät heute zu weniger (R4a/b/c, R5, R6, R7, `aeHeute`) | nur `erh−` oder ein Befund aus H ohne harte Folge; höchstens einer |
| Tapering, ab 14 Tage vor A-Event | nur `ziel` bei „Auf Kurs“, `lang Stand`, `ftp neu`, `best`, `erh` ohne HFV |
| 7 Tage nach A- oder B-Event | nur `erh`, `best` (vom Event), sonst Tipp |
| Erholungswoche | nicht `erf−`, `schl−`, `umf−`, `lang Rückstand`, `iv` |
| Lücke (`_i.lucke`), 21 Tage nach Wiedereinstieg oder Krankheit | nicht `iv−`, `entk−`, `umf−`, `erf−`, `schl−`, `ziel` |
| Datentage unter 14 | nur `best` (Mindestdaten beachten), `erh`, `lang Stand` |

**Nie zusammen am selben Tag** [B]
- `puls` ↔ `entk` ↔ `vo2` (gleiche Datenquelle); `vo2` zudem nicht in den 21 Tagen nach `puls`.
- `erh−` ↔ `best`, `puls`, `vo2`, `iv+`, `ziel` „Auf Kurs“ (klingt sonst nach Entwarnung).
- `erf−`, `schl−`, `umf−`: genau einer. Keiner davon neben `erf+`, `schl+`, `ziel` „Auf Kurs“.
- `ftp alt` ↔ `ziel`, `iv` (die Zahlen beruhen auf dieser FTP); `ftp alt` hat Vorrang vor `ziel`. `ftp alt` ↔ `ftp neu`.
- `iv darunter` ↔ `iv darüber`: jüngere Einheit entscheidet, bei je einer gar nichts.
- `locker−` ↔ `locker+` ↔ `entk+` derselben Fahrt.
- Vorhandene Meldungen gehen vor (`coDaAuWahl`): `miss` → kein 6, 7, 9 an diesem Tag und 7 Tage danach; `ftp` → kein 12, kein `iv darüber`; `rh` → kein 10. Steht ein Befund, entfällt `coPosUi`. Steht der Wochenrückblick mit derselben Aussage auf der Karte, entfällt sie hier.
- Neben „Deine Fahrt“: nicht Thema Fahrten, und `best` nicht, wenn er aus genau dieser Fahrt stammt (steht dort schon als `pr`).

## 3. Folge nach der nächsten Einheit
| Einheit | Satz (wenn beim Befund nichts Eigenes steht) |
|---|---|
| locker | „{tag} steht „{einheit}“ an: bis {hi} W, nicht mehr.“ Ohne Watt: „… so locker, dass du reden kannst.“ |
| hart | „{tag} kommt „{einheit}“: bleib bei {lo} bis {hi} W.“ |
| lang | „{tag} kommt der Long Ride: gleichmäßig zwischen {lo} und {hi} W.“ |
| Ruhetag oder nichts offen | „{tag} ist frei, der Plan bleibt, wie er ist.“ |

## 4. Befunde
Je Befund: Auslöser · Ausschluss · Texte · Erklärung („Woher die Zahl kommt“) · Beleg.

### 1 `iv` Intervalle
Basis: letzte 3 gültige Einheiten `HARD` mit `iv` in 28 Tagen, Watt, ohne `ivz.z`. Intervalle mit `kz` zählen nicht mit. {lo}/{hi} in Watt aus `ivT` mit der FTP am Fahrttag, in der Folge aus der kommenden Einheit.
- **Im Ziel (gut, D):** zusammen mindestens 6 Intervalle, mindestens 80 % `in`, keine Einheit `under` oder `over`.
  - „{x} von {n} Intervallen deiner letzten drei harten Einheiten lagen im Zielbereich. Fahr „{einheit}“ {tag} genauso: {lo} bis {hi} W.“
  - „Du triffst deine Vorgaben: {x} von {n} Intervallen im Ziel, zuletzt mit {w} W. {tag} gelten wieder {lo} bis {hi} W, mehr braucht es nicht.“
- **Darunter (H):** 2 der letzten 3 `under`, dabei weder `ivz` (nur Zeit fehlte) noch `ivh`.
  - „In {k} deiner letzten drei Intervall-Einheiten lagst du unter dem Ziel, zuletzt bei {w} statt {lo} W. Beginne „{einheit}“ {tag} ganz unten im Zielbereich.“
  - Ab 3 der letzten 5: „{k} deiner letzten fünf Intervall-Einheiten lagen unter dem Ziel. Vielleicht passt deine Schwellenleistung (FTP) nicht mehr, ein Fitness-Check klärt das.“
- **Darüber (H):** 2 der letzten 3 `over`. {pct} = Schnitt der Intervalle in % FTP.
  - „Deine Intervalle lagen in {k} von drei Einheiten über dem Ziel, zuletzt bei {w} statt höchstens {hi} W. Bleib {tag} darunter, das spart Kraft für die Tage danach.“
  - „Zuletzt {w} W statt höchstens {hi} W, zum {k}. Mal in drei Einheiten. Fahr „{einheit}“ {tag} bewusst im Zielbereich.“
- **Abfall (H):** letzte 4 Einheiten sst/thr mit mindestens 3 Intervallen in 42 Tagen; bei mindestens 3 das letzte unter 92 % des ersten (gleiche Grenze wie `exeFb`). Nicht vo2, nicht Pyramiden (`seq`).
  - „In {k} von vier Einheiten wurden deine Intervalle hinten schwächer, zuletzt von {w1} auf {wn} W. Fahr das erste {tag} eher mit {lo} W.“
  - „Deine Intervalle beginnen stark und fallen ab: zuletzt {w1} W, am Ende {wn} W. Starte {tag} unten im Zielbereich.“
- Erklärung: „Verglichen wird die Durchschnittsleistung jedes Intervalls mit dem Zielbereich, der an diesem Tag im Plan stand. Unterbrochene Einheiten zählen nicht.“
- Beleg: Grenzen aus `exeEval`/`exeFb` (S), 2 von 3 passend zu `exeAdapt` (S). Gleichmäßige Intervalle: D.

### 2 `locker` Lockere Fahrten
Basis: alle gültigen lockeren Einheiten (rec, base, com, long) der letzten 28 Tage, ab 4 Stück; {n} höchstens 6, die jüngsten.
- **Zu hart (H):** mindestens 50 % und mindestens 3 mit `over` (F86 B2). Fahrten mit 3 oder mehr harten Abschnitten (`hbList`) zählen nicht (anderes Training). Puls-Wertung (`hrc.flag`) nicht ab 25 °C und nicht ohne Temperatur bei Tageshöchstwert ab 25 °C. FTP älter als 8 Wochen: aus, dann `ftp alt`.
  - Watt: „{k} deiner letzten {n} lockeren Fahrten waren zu zügig, zuletzt {np} W statt höchstens {hi} W. Stell dir für {tag} einen Alarm bei {hi2} W.“
  - Watt: „Locker gerät dir oft zu schnell: {k} von {n} Fahrten lagen über dem Ziel. Fahr „{einheit}“ {tag} unter {hi2} W, dann bleibt Kraft für {einheitHart}.“
  - Puls: „Bei {k} deiner letzten {n} lockeren Fahrten lag dein Puls oft über {grenze}. Nimm {tag} früher Tempo raus, auch bergauf.“
  - [B] {np} nur zeigen, wenn {np} > {hi}. `over` entsteht auch über den Zeitanteil (mehr als 20 % über dem Limit); dann stünde „178 W statt höchstens 180 W“ da. In dem Fall Variante 2. Sprint-Einheit: `avS` statt `np`.
- **Im Bereich (D):** mindestens 5 Fahrten, keine `over`; oder „aufgelöst“: `locker−` in den letzten 42 Tagen gezeigt und seither 3 Fahrten ohne `over`.
  - „Alle {n} lockeren Fahrten der letzten vier Wochen blieben im lockeren Bereich. So bist du für „{einheitHart}“ {tagHart} ausgeruhter.“
  - Aufgelöst: „Deine letzten drei lockeren Fahrten blieben im Ziel, davor waren {k} von {n} zu schnell. Genau so weiter.“
- Erklärung: „Eine lockere Fahrt gilt als zu zügig, wenn die gewichtete Leistung über dem Ziel liegt oder du länger deutlich darüber fährst. Ohne Wattmesser zählt der Puls, das ist gröber.“
- Beleg: niedriger Anteil harter Tage Seiler 2010, IJSPP 5:276 (G); Schwelle S. Fehlalarm bei einer echten Quote von 10 %: 3 von 4 = 0,4 %, 2 von 3 wären 3 %, bei 20 % Quote schon 10 %. Deshalb mindestens 4 Fahrten.

### 3 `puls` Puls bei gleicher Leistung
- Auslöser: aktuell = letzte 3 Fahrten aus `coHrRides`, gleiche Umgebung (`in`), alle in 21 Tagen. Vergleich = 42 Tage vor der ältesten davon, mindestens 5 Fahrten und 15 Abschnitte, `coHrFit`. Je Fahrt `coHrDev`; Median der drei höchstens −4 Schläge und höchstens −3 %, alle drei unter 0.
- Ausschluss [B]: `coHrSig` aktiv; in den letzten 7 Tagen müde/platt gemeldet; ein Zeichen in `ovlSignals`; Frische unter −20; `erh−`. Ein niedriger Puls bei gleicher Leistung kommt auch bei Überlastung vor, dann wäre Lob falsch.
- Ausschluss [W]: mittlere Temperatur (`rec.t`) der aktuellen Fahrten mehr als 5 °C unter der des Vergleichs. Draußen in weniger als der Hälfte der Fahrten Temperatur bekannt: nur Variante 2.
- „Höher“: kein Befund, das leistet schon der Puls-Hinweis (R4p).
- Texte (D): „Bei gleicher Wattzahl lag dein Puls auf den letzten drei gleichmäßigen Fahrten rund {b} Schläge niedriger als in den Wochen davor. Das spricht für eine bessere Grundlage, die Wattziele bleiben.“
  - „Gleiche Leistung, rund {b} Schläge weniger als in den Wochen davor. Das kann an besserer Form oder kühlerem Wetter liegen, fahr {tag} weiter nach Plan.“
- Erklärung: „Verglichen werden gleichmäßige Abschnitte mit ähnlicher Wattzahl, getrennt nach draußen und Rolle. Hitze, Schlaf und Koffein verschieben den Puls um einige Schläge.“
- Beleg: Tagesstreuung Lamberts et al. 2004, J Strength Cond Res 18:641 (5 ± 2 Schläge bei etwa 90 % HFmax); Messfehler etwa 3 %, niedrigerer Belastungspuls als Zeichen besserer Ausdauer: Buchheit 2014, doi:10.3389/fphys.2014.00073 (G). Niedriger auch bei Überlastung: Le Meur et al. 2013, Med Sci Sports Exerc 45:2061 (G). Schwelle S: Simulation 2 bis 7 % Fehlalarme (Streuung 3 bis 5 Schläge), eine Einzelfahrt käme auf 11 bis 23 %. 5 °C: S.

### 4 `entk` Entkopplung
Basis: `ekAlle().L` (ab 60 Min., unter 25 °C, keine Intervalle), hier zusätzlich ab 90 Min. Fahrten, deren zweite Hälfte um 5 % oder mehr andere Watt hatte (`ekHalb().dw`), zählen nicht: Dann misst der Wert das Tempo. Hälften unbekannt: Fahrt zählt nur für „gut“ nicht, für „hoch“ ebenfalls nicht.
- **Stabil (D):** jüngste Fahrt höchstens 3 Tage alt, `dec` unter 5 %, und sie ist die längste zählende der letzten 56 Tage oder die Fahrt davor lag bei 5 % oder mehr.
  - „Über {dauer} Std. am {wt} hielt dein Puls stabil zur Leistung, die Abweichung lag bei {d} %. Fahr den Long Ride {tag} wieder so gleichmäßig.“
  - „{dauer} Std. und der Puls lief dir nicht davon: {d} % nach {dVor} % auf der langen Fahrt davor. Dieses Tempo passt für lange Tage.“
  - `dec` unter 1: „praktisch keine Abweichung“ statt Zahl, nie eine negative Zahl.
- **Hoch (H):** Median der letzten 3 (mindestens 3 in 56 Tagen) ab 7 % (F86 B3).
  - „Auf deinen letzten drei langen Fahrten stieg der Puls im Verhältnis zur Leistung um rund {d} %. Beginne den Long Ride {tag} näher an {lo} W.“
  - „In der zweiten Hälfte langer Fahrten kostet dich dieselbe Leistung mehr Puls, zuletzt rund {d} %. Fahr {tag} die erste Stunde bewusst ruhig.“
- Erklärung: „Die App teilt die Fahrt nach den ersten 10 Minuten in zwei Hälften und vergleicht Watt je Pulsschlag. Unter 5 % gilt als stabil. Wärme und wenig Trinken erhöhen den Wert.“
- Beleg: 5 % ist eine Faustregel (Friel, Expertenmeinung); Prinzip Maunder et al. 2021, Sports Med 51:1619 (G); 7 % und 90 Min.: S.

### 5 `ziel` Prognose gegen Ziel
- Auslöser: Event ab 15 Tagen, eigene Zielzeit (`pcTgt`), Watt, FTP nicht geschätzt, `c = planCheck(p, true)`, `need = egNeedZ(p)`, `mid = c.base.mid`, Lage `egLage(need, mid, c.verdict)`. „grenz“: kein Befund. Beide Zahlen exakt wie auf der Event-Seite.
- Zeigen (E) bei gewechseltem Urteil, (Z) wenn sich `need − mid` seit der letzten Nennung um mindestens 5 W geändert hat, sonst frühestens nach 28 Tagen [W]. Nicht bei `psAusfall`.
- **Auf Kurs/Puffer:** „Dein Plan führt dich bis zum Event auf geschätzt {mid} W Schwellenleistung (FTP), für {ziel} Std. brauchst du etwa {need} W. Bleib beim Plan, mehr ist nicht nötig.“
  - „Für dein Ziel {ziel} Std. sieht es gut aus: nötig sind etwa {need} W, erwartet {mid} W. Das gilt, wenn du weiter so regelmäßig fährst.“
- **Fehlt:** „Für {ziel} Std. brauchst du geschätzt {need} W Schwellenleistung (FTP), dein Plan führt auf etwa {mid} W. Im Plan-Check siehst du, welche Zielzeit dazu passt.“
  - „Zwischen Ziel und Prognose liegen noch etwa {diff} W. Fahr weiter nach Plan und schau dir im Plan-Check eine passende Zielzeit an.“
- Nie „nicht erreichbar“, nie „mehr trainieren“.
- Erklärung: „Aus Strecke, Gewicht und Zielzeit rechnet die App die nötige Schwellenleistung aus und vergleicht sie mit der Prognose deines Plans. Beides sind Schätzungen, rechne mit einigen Prozent Abweichung.“
- Beleg: Modell der App (Martin et al. 1998, doi:10.1123/jab.14.3.276, G); FTP-Prognose Faustmodell (S). `planCheck` schreibt `p.pcV`: höchstens einmal je Aufbau rufen.

### 6 `erf` Planerfüllung
Basis: `coErf()` (laufende und 3 Wochen davor), {n} ab 6. [B] `coErf` rechnet krank und Urlaub **nicht** heraus: enthält eine der Wochen `sick ≥ 1` oder einen Urlaubstag, gibt es nur „gut“, nie „schwach“.
- **Gut (Z), ab 90 %:** „{d} von {n} Einheiten in vier Wochen gefahren. Diese Regelmäßigkeit bringt mehr als jede einzelne harte Fahrt, {tag} geht es mit „{einheit}“ weiter.“
  - „In vier Wochen hast du {d} von {n} Einheiten umgesetzt. Bleib dabei und häng nichts zusätzlich an.“ (Pflichtvariante, wenn `coPosUeber`)
- **Schwach (H), unter 60 %:** „{d} von {n} Einheiten in vier Wochen: Der Plan passt gerade nicht zu deinem Alltag. Unter „Alltag bearbeiten“ kannst du Tage und Zeiten anpassen.“
  - „In vier Wochen waren {d} von {n} Einheiten möglich. Such dir für diese Woche „{einheitSchl}“ {tagSchl} als feste Einheit aus.“
- 60 bis 89 %: kein Befund.
- Erklärung: „Gezählt werden geplante Radeinheiten der laufenden und der drei Wochen davor. Pendeln zählt nicht mit.“
- Beleg: S; kurze Ausfälle kosten wenig: Mujika und Padilla 2000, Sports Med 30:79, doi:10.2165/00007256-200030020-00002 (G).

### 7 `schl` Schlüsseleinheiten (long, sst, thr, vo2)
- **Alle gefahren (Z):** `coPosKonst()` ab 2 Wochen. „In den letzten {wo} vollen Wochen hast du jede Intervalleinheit und jede lange Fahrt gefahren. Als Nächstes: „{einheitSchl}“ {tagSchl}.“
  - „{wo} Wochen ohne ausgelassene Schlüsseleinheit. Wird es diese Woche eng, halte dir {tagSchl} für „{einheitSchl}“ frei.“
- **Verpasst (H):** letzte 14 Tage über `coAt`, Ausschlüsse wie `coDaAuMiss`; mindestens 2 Schlüsseleinheiten fehlen, bei mindestens 3 geplanten. Heute nie als verpasst.
  - „{k} von {n} Schlüsseleinheiten der letzten zwei Wochen sind ausgefallen, zuletzt „{einheitAlt}“. Nachholen musst du nichts, halte dir {tagSchl} für „{einheitSchl}“ frei.“
  - „Zuletzt fehlten vor allem die wichtigen Einheiten, {k} von {n}. Wird die Woche knapp, fahr zuerst „{einheitSchl}“ {tagSchl}, lockere Fahrten dürfen ausfallen.“
- Erklärung: „Schlüsseleinheiten sind Intervalle und die lange Fahrt. Sie geben den wichtigsten Trainingsreiz. Krankheit und Urlaub zählen nicht als verpasst.“
- Beleg: S (F86 #9). Vorrang der Intensität bei wenig Zeit: Hickson et al. 1985, J Appl Physiol 58:492 (G).

### 8 `lang` Längste Fahrt
- Werte: L = längste Einzelfahrt (`rideAll`, 56 Tage, nicht zusammengezählt); T = geschätzte Eventdauer `evProfile().tev`; M = längster noch geplanter Long Ride bis zum Tapering; P = längster in den letzten 56 Tagen geplanter Long Ride. Ab 84 Tage vor dem Event, T ab 2 Std.
- **Neu (E):** Fahrt der letzten 3 Tage ist die längste in 56 Tagen, mindestens 10 % und 15 Min. länger als die bisher längste, mindestens 3 Fahrten ab 90 Min. zum Vergleich, höchstens 130 % der geplanten Dauer (sonst kein Lob).
  - „{L} Std. am {wt}: deine längste Fahrt seit acht Wochen. Dein Event dauert geschätzt {T} Std., dein Plan steigert dich noch bis {M} Std.“
- **Stand (Z):** „Deine längste Fahrt der letzten acht Wochen dauerte {L} Std., das Event geschätzt {T} Std. {tag} stehen {m} Std. im Plan.“
  - M höchstens L: „Mit {L} Std. hast du die längste geplante Fahrt schon erreicht, das Event dauert geschätzt {T} Std. Länger musst du vorher nicht fahren.“
- **Rückstand (H):** L unter 80 % von P und mindestens 30 Min. darunter.
  - „Deine längste Fahrt seit acht Wochen war {L} Std., geplant waren bis {P} Std. Halte dir {tag} für den Long Ride frei: {m} Std., gleichmäßig.“
- [B] Nie eine längere Fahrt als geplant nahelegen; ist der Plan selbst kurz, bleibt das Sache des Plan-Checks (`gapC`). [W] Rückstand nicht, wenn M danach mehr als 30 Min. über L liegt und der nächste Long Ride länger als L × 1,3 ist: dann Zusatz „Fahr ihn kürzer, wenn es zu viel wird.“
- Erklärung: „Die Eventdauer schätzt die App aus Strecke, Höhenmetern und deiner Leistung oder Zielzeit. Du musst sie im Training nicht voll fahren.“
- Beleg: Empfehlung 70 % der Eventdauer im Plan-Check: S/Expertenmeinung; 80 %: S. Steigerungen klein halten: K.

### 9 `umf` Weniger gefahren
- Auslöser (H), alle drei: (a) die letzten 2 abgeschlossenen Planwochen zusammen unter 75 % der geplanten Minuten (Plan `wh.pm`, gefahren `wh.ak.dm`, wie `psAusfall`); (b) Grundfitness heute mindestens 3 Punkte **und** 10 % unter dem Stand vor 28 Tagen; (c) ab 126 Datentagen.
- Ausschluss: krank, Urlaub oder Pause in diesen Wochen; eine Woche ohne `wh`-Eintrag; `noData`. Vom Plan gewollter Rückgang: kein Befund.
- „Du bist zuletzt {ist} statt {soll} Std. pro Woche gefahren, deine Grundfitness liegt {x} % unter dem Stand vor vier Wochen. Steig {tag} mit „{einheit}“ normal ein, ohne Extra-Minuten.“
- „{ist} statt {soll} Std. pro Woche haben deine Grundfitness um {x} % gesenkt. Der Plan läuft normal weiter, nächster Schritt: „{einheit}“ {tag}.“
- „Gestiegen“: kein Befund (steht schon in `coPosForm`). Gefühl in den Beinen nie behaupten.
- Erklärung: „Grundfitness ist die durchschnittliche Trainingsbelastung der letzten sechs Wochen. Sie zeigt, wie viel du trainiert hast, nicht wie schnell du bist.“
- Beleg: Mujika und Padilla 2000 (G); 75 %, 10 %: S.

### 10 `erh` Erholung (nur lokal, nie KI, nie Push)
Quelle `hgHeute()`, nur mit Zustimmung; sonst `morStat()` mit mindestens 7 Grundwerten. Wert und „üblich“: Ruhepuls `w.rh.v`/`m`, Schlaf `w.sl.v`/`u`, HFV `w.hv.s`/`m`. Mehrere auffällig: Ruhepuls vor Schlaf vor HFV, weitere nur zählen.
- **Auffällig (W):** `st` „ruhig“ oder „erholung“ mit mindestens einem Wert in `auf` (`z` 4, 5, 7). Folge folgt der Stufe, nie strenger oder milder [B].
  - „Dein Ruhepuls lag heute Nacht bei {v}, üblich sind etwa {m}. {folge}“
  - „Du hast {v} Std. geschlafen, üblich sind etwa {u} Std. {folge}“
  - „Deine Herzfrequenzvariabilität (HFV) liegt im Wochenschnitt bei {s} ms, üblich sind etwa {m} ms. {folge}“
  - {folge}, „ruhig“: hart oder lang „Geh „{einheit}“ heute etwas ruhiger an.“ · locker „Bleib heute wirklich locker.“ · frei „Gut, dass heute Ruhetag ist.“
  - {folge}, „erholung“: hart oder lang „Heute geht Erholung vor, „{einheit}“ kann warten.“ · locker „Fahr kurz und ganz locker oder lass es heute aus.“ · frei „Nutz den Ruhetag wirklich.“
  - Handwerte (`morStat`): nur Ruhepuls und HFV, Folge immer „ruhig“ und „ein einzelner Wert ist kein Beweis“ in der Erklärung.
- **Leicht auffällig, sonst Bereit (`z` 8):** kein Befund, steht in der Erholungskarte.
- **Wieder normal (E):** Ruhepuls an mindestens 3 der Tage −2 bis −8 auffällig, heute und gestern nicht, `st` „bereit“.
  - „Dein Ruhepuls ist wieder bei {v}, in den Tagen davor waren es bis zu {max}, üblich sind etwa {m}. Fahr „{einheit}“ {tag} wie geplant und nach Gefühl.“
- Eine hohe HFV nie als Lob oder Anlass für mehr (AU-3). Kein „gesund“, keine Ursache, keine Entwarnung. Fühlt sich die Person krank (`kf`): nur die vorhandene Krankheitsfrage, kein Befund.
- Erklärung: „Verglichen wird mit deinen eigenen Nächten der letzten fünf Wochen, ohne die jüngste. Das ist keine Diagnose, dein Gefühl zählt mit.“
- Beleg: F55; Plews et al. 2013, doi:10.1007/s40279-013-0071-8 (G); Buchheit 2014 (G). Grenzen unverändert aus `hgStufe`.

### 11 `best` Neuer Bestwert
- Auslöser (E): `mmPr(id)` für eine Fahrt der letzten 3 Tage, Dauer 1, 5, 20 oder 60 Min., Zuwachs mindestens 2 % **und** 5 W. Mindestens 10 frühere Fahrten mit Wert über mindestens 42 Tage. Mehrere: größter prozentualer Zuwachs, bei weniger als 1 Punkt Abstand die längere Dauer.
- Ausschluss [B]: Zuwachs über 20 %, m20 über 1,3 × FTP oder m5 über 1,6 × FTP (wahrscheinlich Messfehler, wie `coFsPlausi`); früherer Wert `der` (abgeleitet). FTP geschätzt: Plausibilität gegen den früheren Wert reicht.
- „Neuer Bestwert über {t} Min.: {w} W am {wt}, {d} W mehr als in deinen {n} Fahrten davor. Die Ziele für „{einheit}“ {tag} bleiben gleich.“
- „{w} W über {t} Min. bist du in der App noch nie gefahren, bisher waren es {alt} W. {tag} darf es dafür locker sein.“ (nur wenn `NE` locker oder frei)
- [B] Keine FTP daraus ableiten (AU-11). Nie „Allzeit“, immer „in der App“ oder Zahl der Fahrten.
- Erklärung: „Die App vergleicht deine besten Minuten mit allen Fahrten, die sie kennt. Ein anderer Wattmesser kann einige Prozent anders anzeigen.“
- Beleg: Wiederholgenauigkeit im Mittel 1,2 %, Abweichung zwischen Geräten −0,9 ± 3,2 %: Maier et al. 2017, doi:10.1055/s-0043-102945 (G); 2 % und 5 W: S.

### 12 `ftp`
- **Alt (H):** `psFtpAlt(p)` (über 56 Tage), kein Fitness-Check in den nächsten 14 Tagen (`testWeeks`), nicht ab 21 Tage vor A-Event, höchstens alle 28 Tage.
  - „Deine Schwellenleistung (FTP) von {v} W ist {wo} Wochen alt, und deine Wattziele hängen daran. Der nächste Fitness-Check steht in Woche {w}.“
  - Ohne geplanten Check: „Deine Schwellenleistung (FTP) von {v} W ist {wo} Wochen alt. Ein Fitness-Check nach zwei lockeren Tagen zeigt, ob deine Wattziele noch passen.“
- **Neu (E):** in den letzten 7 Tagen übernommener Fitness-Check (`p.res[w].adopted`), Änderung ab 3 %. Von Hand eingetragene Werte: kein Befund (kann eine Korrektur sein).
  - Höher: „Dein Fitness-Check ergab {neu} W statt {alt} W vom {datum}. „{einheit}“ {tag} läuft jetzt mit {lo} bis {hi} W.“
  - Niedriger: „Dein Fitness-Check ergab {neu} W, vorher standen {alt} W im Plan. Die neuen Ziele passen besser zu dir, {tag} sind es {lo} bis {hi} W.“
  - Unter 3 %: kein Befund (Messgenauigkeit).
- Erklärung: „Die FTP ist die Leistung, die du etwa eine Stunde halten kannst. Aus ihr rechnet die App alle Wattziele aus, deshalb sollte sie nicht älter als etwa acht Wochen sein.“
- Beleg: 8 Wochen S (Rhythmus der App); 3 %: Currell und Jeukendrup 2008, Sports Med 38:297, doi:10.2165/00007256-200838040-00003 (G).

### 13 `ermued`: entfällt (Abschnitt 0)

### 14 `vo2` VO2max-Trend
- Auslöser (D): `vo2rChg(L).sig` und `d > 0`, gerundeter Unterschied mindestens 3. Zusätzlich je Zeitpunkt mindestens 5 Fahrten (nicht 3), davon mindestens 3 neue in den letzten 28 Tagen, eingetragene HFmax, Ruhepuls nicht angenommen (`!ctx.rhr.ass`), Gewicht in 28 Tagen um höchstens 2 % verändert, `vo2rInOut` leer. Ausschlüsse wie Nr. 3. Höchstens alle 28 Tage.
- „Deine geschätzte maximale Sauerstoffaufnahme (VO2max) ist in vier Wochen von etwa {a} auf {b} gestiegen. Das spricht für bessere Ausdauer, dein Plan bleibt, wie er ist.“
- „VO2max, also wie viel Sauerstoff du höchstens nutzt: geschätzt {b} statt {a} vor vier Wochen. Wie sicher das ist, siehst du auf der VO2max-Seite.“
- Erklärung: „Geschätzt aus Watt und Puls gleichmäßiger Fahrten, in Milliliter pro Kilogramm und Minute. Der Trend ist aussagekräftiger als die Zahl selbst.“
- Beleg: Schwellen F38 (S).

## 5. Tage ohne Befund: Tipp
- T1 Nur Trainingswissen, Auswahl über `tipFit` aus dieser Freigabeliste. Nicht: Material, Sicherheit, Wetter, Reise.
| Lage | Tipps |
|---|---|
| Basis, Allgemeine Vorbereitung | t01 t02 t04 t06 t07 t10 t15 t16 t17 t18 t22 t23 · k01 k03 k10 k11 k20 · e01 e14 · p04 p07 |
| Aufbau, Wiederaufbau | t01 t02 t03 t04 t05 t07 t09 t16 t23 · k19 k20 · p01 p03 p07 · e01 e11 e14 · n04 n12 |
| Spitze, Form halten | t03 t04 t07 t11 t23 t25 · v15 · k05 k06 k07 · p04 p09 · n04 n12 |
| Tapering, 7 Tage vor Event | t12 t13 · v01 v03 v07 v08 v11 · p05 |
| Erholungswoche | t06 · e01 e08 e10 e14 · p07; keine Tipps mit `d:int` |
| Nach Event, Regeneration | e12 · v10 v14 · p12 |
| Fitnessziel ohne Event | wie Phase, ohne evt |
- T2 [B] Nie: t14 (nennt CTL), t24, e07, e13, e15, e16, e18 (Gesundheit), alle n außer n04 und n12 (Mengen, Mittel, Gewicht). [H] k02 („Ferse hochziehen“) weglassen: aktives Ziehen verbessert die Effizienz nicht (Korff et al. 2007, Med Sci Sports Exerc 39:991).
- T3 [W] Tipps mit Bezug zum Tag (`d:`) vor allgemeinen. Gemeinsames Gedächtnis `S.tips.seen` mit „Tipp zu heute“, nie derselbe an einem Tag. Sperrzeit 60 Tage; ist die Liste leer, der am längsten nicht gezeigte ab 30 Tagen, sonst nichts.
- T4 [W] Als Tipp erkennbar („Tipp für die Aufbauphase“), nie wie ein Befund über die Person. Tipp nie neben Befund, nie neben „Deine Fahrt“.
- T5 Widerspruch vermeiden: t21 (Fitness-Check alle 6 bis 8 Wochen) nur, wenn die FTP älter als 6 Wochen ist und kein Check in 14 Tagen ansteht.

## 6. Prüffälle für die Abnahme (Auftrag B)
1. Perfekte Umsetzung über 8 Wochen mit Erholungswochen: nie `umf−`, `erf−`, `schl−`, `lang Rückstand`.
2. Nachimport von 20 alten Fahrten: kein Befund aus `at`.
3. Krankwoche: 7 Tage kein Vorwurf, kein Befund aus Krankfahrten.
4. Lockere Fahrt mit {np} unter {hi}, aber `over`: kein widersprüchlicher Satz.
5. Hitzewoche, dann 15 °C: kein `puls`-Lob.
6. R4b am Intervalltag: kein Lob, keine Wattvorgabe für hart.
7. Ohne Wattmesser: nur 2 (Puls), 6, 7, 8, 9, 10 und Tipps.
8. 28 Tage normaler Verlauf: Befund an etwa 3 bis 5 Tagen je Woche, kein Satz zweimal in 7 Tagen, kein gleicher Zahlenwert zweimal in 21 Tagen (außer Warnung).
9. Alle Zahlen stimmen mit Event-Seite, Plan-Check, Fahrt-Karte, Seite „Effizienz und Entkopplung“ und Erholungskarte überein.

## 7. Offene Wertungsfragen
1. *(entschieden: jede Woche, siehe 9.2)* **Unveränderte Befunde (W2):** (a) erst nach 21 Tagen wieder, (b) jede Woche. Empfehlung a: hält die Wochenregel ein und vermeidet Wiederholung ohne Neuigkeit.
2. **Ermüdungsresistenz:** (a) aus Cadens Befunden streichen, Seite bleibt, (b) behalten mit Hinweis „unsicher“. Empfehlung a.
3. **Warnung zur Erholung mehrere Tage:** (a) höchstens 3 Tage in Folge, (b) jeden Tag, solange auffällig. Empfehlung a.

## 8. Offene Risiken
- Fast alle Schwellen sind Setzungen; die Fehlalarmraten stammen aus vereinfachter Simulation (unabhängige, normalverteilte Tagesstreuung), nicht aus Nutzerdaten.
- Die Sätze zur Wirkung („spricht für bessere Grundlage“) bleiben Vermutungen, auch bei drei Fahrten.
- Quellen teils nur über Abstract und Suchtreffer geprüft, nicht im Volltext: Lamberts 2004, Le Meur 2013, Maunder 2021, Maier 2017, Evans et al. 2025 (Eur J Sport Sci 25:e70039). Aus dem Gedächtnis zitiert und nicht neu geprüft: Hickson 1985, Korff 2007, Currell und Jeukendrup 2008.

## 9. Korrekturrunde 1
Geht den Abschnitten 2, 4 und 5 vor. Alle neuen Schwellen sind Setzungen der App (S), nach 4 bis 6 Wochen echter Daten prüfen.
Platzhalter wie in `48s`. Neu: {vor} = „vor einer Woche“ (5 bis 10 Tage), sonst „vor {n} Wochen“ (gerundet), unter 5 Tagen „vor {n} Tagen“.

### 9.1 Neuer Befund `vgl`: heute gegen das letzte Mal
Thema Fahrten. Schlüssel `vgl.iv`, `vgl.locker` (dort auch lange Fahrten). Jeder höchstens einmal in 7 Tagen, nie beide am selben Tag.

**Datenlage:** `S.p.exe` behält Bewertungen über den ganzen Plan, die 42 Tage von `S.man` spielen keine Rolle. Vorhanden: `iv[].w/gw/st/s/d`, `ivT`, `x`, `ftp`, `ah.hrW` (Pulsverteilung ohne die ersten 10 Min.), `ah.tAvg`, `rpe`. Der Puls je Intervall ist nicht gespeichert, lässt sich aber aus `ser.h` mit `iv[].s/d` rechnen. `ser` haben nur die jüngsten rund 40 Fahrten; fehlt sie bei einer der beiden, entfällt der Pulsteil.

**Gemeinsame Bedingungen** [B]
- Neue Fahrt höchstens 3 Tage alt, Vergleichsfahrt 5 bis 56 Tage älter. Genommen wird die **jüngste** passende, nie die günstigste.
- A1 bis A3 und A5 gelten für beide Fahrten. Nicht bei zusammengeführten Tagen, Pendeln, Test, Rennen, `ivz`, `ivh`.
- FTP geschätzt (`hkEst`): Wattvergleich erlaubt (gemessene Watt), aber kein Zielbereich im Text.

**a) Intervalle (`vgl.iv`)**
- Vergleichbar: gleiche Art `x.t`, gleiche Intervalldauer, gleiche Anzahl, Zielbereich unten und oben je ±2 Prozentpunkte FTP, kein `seq`, mindestens 80 % der Intervalle gefahren.
- ~~Stufe 2 (ähnliches, aber anderes Format)~~ **gestrichen** (Entscheidung nach dem Zwischenstand): Verglichen wird nur bei gleicher Intervallzahl und gleicher Intervalldauer, sonst kein Befund.
- {w}, {wA} = Mittel aus `gw || w` ohne `miss` und `kz`.
- **Anders** ab 3 % **und** 5 W. Darunter **gleich geblieben**. Grund: Wiederholstreuung eines Wattmessers rund 1,2 % (Maier 2017), im Vergleich zweier Einheiten also rund 1,7 %.
- **Mehr Watt ist kein Lob an sich:** Liegt {w} über dem eigenen Ziel, gilt nur Text D. Ist die FTP dazwischen gestiegen, ist das der Grund und wird genannt (B).
- Pulsteil nur in Stufe 1, Intervalle ab 8 Min., Watt höchstens ±3 % auseinander, beide unter 25 °C und höchstens 5 °C auseinander (Temperatur bei beiden bekannt), beide ohne Kraftausdauer oder Bergtempo im Titel. Wert: Mittel von `ser.h` in den letzten zwei Dritteln jedes Intervalls. Schwellen wie bei b.

| Fall | Text |
|---|---|
| A mehr | „{einheitX}: {w} W im Schnitt, {vor} waren es {wA} W bei gleichen Intervallen. Das Ziel bleibt trotzdem {loX} bis {hiX} W.“ |
| B mehr, FTP neu | „{einheitX}: {w} W statt {wA} W {vor}. Deine Ziele sind mit der neuen Schwellenleistung (FTP) gestiegen, und du hast sie gehalten.“ |
| C gleich | „{einheitX}: {w} W im Schnitt, {vor} {wA} W. Gleiches Niveau, die Einheit sitzt. {TagH} kommt {einheitH}.“ |
| C + Puls tiefer | „{einheitX}: wieder rund {w} W, der Puls lag aber bei {h} statt {hA} {vor}. Ein gutes Zeichen, die Ziele bleiben gleich.“ |
| D über Ziel | „{einheitX}: {w} W, {vor} {wA} W. Das lag über deinem Ziel von {loX} bis {hiX} W, im Zielbereich bleibt mehr Kraft für die Folgetage.“ |
| E weniger, im Ziel | „{einheitX}: {w} W, {vor} {wA} W. Beides passt zum Ziel, solche Unterschiede sind normal. {TagH} kommt {einheitH}.“ |
| F weniger, unter Ziel | „{einheitX}: {w} W, {vor} {wA} W, Ziel waren {loX} bis {hiX} W. Beginn beim nächsten Mal ganz unten im Zielbereich.“ |

{einheitX}, {loX}, {hiX} = Name und Zielbereich **der verglichenen Einheit** (Watt mit der FTP dieses Tages). F nicht neben `iv.unter`, D nicht neben `iv.ueber` (gleiche Aussage, `iv.*` geht vor).

**b) Locker und lang (`vgl.locker`), mit Wattmesser**
- Vergleichbar: beide `rec`/`base` oder beide `long`, je mindestens 45 Min., Dauer ±20 %, Watt (`avS || np`) ±4 % (höchstens 8 W), beide drinnen oder beide draußen (unbekannt: kein Vergleich), Temperatur bei beiden bekannt, unter 25 °C und höchstens 5 °C auseinander. Drinnen genügt „beide Rolle“, wenn die Temperatur fehlt.
- Puls = Mittel aus `ah.hrW`, bei beiden mindestens 80 % der Zeit mit Puls.
- Bis 3 Schläge: **gleich geblieben**. 4 bis 7: **Tagesschwankung**, Zahl nennen, nicht deuten. **Ab 8: erwähnenswert.** Grund: Ein Vergleich zweier einzelner Fahrten streut bei 3 bis 4 Schlägen Tagesstreuung um 4 bis 6 Schläge; ab 8 schlägt er in etwa 6 bis 16 % zufällig an, ab 5 in 24 bis 38 % (Tagesstreuung nach Lamberts 2004, eigene Rechnung, Normalverteilung).
- „Bessere Form“ sagt nur `puls.tief` (3 Fahrten). Niedriger **und** Ausschluss `cbfPulsAus`: kein Befund. Höher nur neutral, nie neben R4p oder `erh.auf`.

| Fall | Text |
|---|---|
| gleich | „{einheitX}: {w} W bei Puls {h}, {vor} {wA} W bei {hA}. Das ist praktisch gleich, {tagL} darf es genauso ruhig bleiben.“ |
| Schwankung | „{einheitX}: Puls {h} bei {w} W, {vor} {hA} bei {wA} W. Das ist normale Tagesschwankung, fahr weiter nach Watt.“ |
| tiefer ab 8 | „{einheitX}: Puls {h} bei {w} W, {vor} waren es {hA}. Eine Fahrt beweist noch nichts, bestätigt sich das, melde ich mich.“ |
| höher ab 8 | „{einheitX}: Puls {h} bei {w} W, {vor} waren es {hA}. Wärme, wenig Schlaf oder Müdigkeit können das erklären. Bleib {tagL} im unteren Bereich.“ |

**c) Ohne Wattmesser** siehe 9.6.

**d) Platz neben „Deine Fahrt“:** Heute sperrt die Karte alle Fahrtenbefunde. Wer an drei oder vier Tagen nacheinander fährt, sähe `vgl` deshalb selten. Empfehlung: `vgl` als den **einen** Befund neben „Deine Fahrt“ zulassen, wenn die Karte denselben Vergleich nicht schon nennt. Das ändert die Regel „anderes Thema“ und braucht das Ja des Nutzers. Bis dahin: neue Fahrt darf 4 statt 3 Tage alt sein, Anzeige an Tagen ohne Fahrtkarte. **Entschieden nach dem Zwischenstand: erlaubt.** `vgl` darf der eine Befund neben „Deine Fahrt“ sein, außer er wiederholt die Auswertung darunter (über oder unter dem Ziel, zu hoher Puls). Übrige Fahrtbefunde bleiben dort gesperrt.

**e) Prognose (`ziel.kurs`):** ersetzt durch 9.8 Nr. 1.

### 9.2 Bestätigungen: Rang und Entwicklung
**Neuer Rang:** W > E > H (`ziel.fehlt` hier, als letzter) > **F Fahrten und Werte** (`vgl.iv` > `vgl.locker` > `puls` > `vo2` > `iv.gut` > `entk.stabil` > `locker.gut`, höchstens zwei, verschiedene Themen) > **B Bestätigung** (`ziel.kurs` > `lang.stand` > `konst`).
- B1 [W] Höchstens eine Bestätigung am Tag, und nur, wenn W, E, H, F leer sind. Ausnahme: Kam seit 7 Tagen keine Bestätigung, darf eine als letzte dazu. So bleibt der wöchentliche Zwischenstand sicher.
- B2 [W] Mindestens 2 Tage zwischen zwei Bestätigungen, jede für sich weiter höchstens alle 7 Tage. Die am längsten nicht gezeigte zuerst.
- B3 [B] `erf.gut` und `schl.alle` werden **eine** Bestätigung `konst`, zusammen höchstens einmal in 7 Tagen (gemeinsamer Zeitstempel).
- B4 [B] Je Schlüssel den gezeigten Stand mit Datum merken: `ziel` {mid, need}, `lang` {L, M}, `konst` {d, n}. Der Text nennt immer die Entwicklung seitdem. Liegt der Stand über 21 Tage zurück oder hat sich das Ziel geändert (Zielzeit, Strecke, Event): Ersttext.
- B5 Verändert: `ziel` nach 9.8 Nr. 1, `lang` ab 10 Min., `konst` bei anderem d oder n. Sonst „unverändert“ **plus etwas Neues**: Wochen bis zum Event, nächster Meilenstein (Fitness-Check, nächste Phase, längste geplante Fahrt; nicht zweimal derselbe).

| Schlüssel | Text |
|---|---|
| ziel.kurs, neue FTP | „Mit deiner neuen Schwellenleistung (FTP) liegt die Prognose zum Event bei {mid} statt {midA} W. Für {ziel} Std. brauchst du etwa {need} W, bleib beim Plan.“ |
| gestiegen, Fitness-Check seitdem | „Nach deinem Fitness-Check steigt die Prognose zum Event von {midA} auf {mid} W Schwellenleistung (FTP). Für {ziel} Std. reichen etwa {need} W.“ |
| gesunken, weiter auf Kurs | „Deine Prognose zum Event liegt bei {mid} W Schwellenleistung (FTP), {vor} waren es {midA} W. Für {ziel} Std. reicht das weiter, nötig sind etwa {need} W.“ |
| unverändert | „Weiter auf Kurs für {ziel} Std.: {mid} W erwartet, etwa {need} W nötig. Noch {wo} Wochen, als Nächstes: {meilenstein}.“ |
| lang.stand, länger | „Deine längste Fahrt wächst: {vor} {LA} Std., jetzt {L} Std. Das Event dauert geschätzt {T} Std., {tagG} stehen {mG} Std. im Plan.“ |
| unverändert | „Deine längste Fahrt bleibt bei {L} Std. Bis zum Event kommen noch {k} lange Fahrten, die längste mit {M} Std.“ |
| kürzer (alte fiel aus den acht Wochen) | Ersttext, ohne Vergleich |
| konst, beides erfüllt | „{d} von {n} Einheiten in vier Wochen, darunter alle Intervalle und langen Fahrten. {Vor} waren es {dA} von {nA}. Als Nächstes: {einheitS} {tagS}.“ |
| nur `erf` | „{d} von {n} Einheiten in vier Wochen, {vor} {dA} von {nA}. Bleib dabei und häng nichts zusätzlich an.“ |
| nur `schl` | „Alle Intervalle und langen Fahrten der letzten {wo} Wochen gefahren, letzte Woche {ist} von {soll} Std. Als Nächstes: {einheitS} {tagS}.“ |
| konst unverändert | „Wieder {d} von {n} Einheiten in vier Wochen, letzte Woche {ist} von {soll} Std. Nächste Schlüsseleinheit: {einheitS} {tagS}.“ |

„darunter alle“ nur, wenn `coPosKonst` mindestens vier Wochen abdeckt. {ist}/{soll} aus `wh[wk-1].dm/pm`; {ist} über {soll}: Satzteil weglassen, Mehr ist kein Erfolg. Fehlt ein Wert: Satz ohne Vergleich, nie geschätzt.

### 9.3 Zahlen, die nicht zusammenpassen
- Z1 [B] Istwert und Vergleichsziel stammen immer aus **derselben** Einheit.
- Z2 [B] Steht im Satz ein zweiter Zielwert, muss die zweite Einheit beim Namen stehen. Gleicher Typ **und** gleicher Zielbereich (±2 Punkte): Zahl ohne Namen erlaubt.
- Z3 [W] Anderer Zielbereich: Der erste Satz nennt **keine** Wattzahl, sondern die Trefferquote. So steht je Befund höchstens ein Zielbereich da.
- Z4 `locker`: Bei `long` und `base` gelten verschiedene Obergrenzen. Vor dem Alarm-Satz den Titel nennen.

| Schlüssel | Text |
|---|---|
| iv.gut, anderer Zielbereich | „Du triffst deine Vorgaben: {x} von {n} Intervallen im Ziel. Für {einheitH} {tagH} gelten {loH} bis {hiH} W, mehr braucht es nicht.“ |
| iv.gut, gleicher Zielbereich | „{x} von {n} Intervallen im Ziel, zuletzt {w} W bei {einheitX}. {TagH} gilt derselbe Bereich: {loH} bis {hiH} W.“ |
| locker.hart, andere Grenze | „{k} deiner letzten {n} lockeren Fahrten waren zu zügig. Für {einheitL} {tagL} liegt die Grenze bei {hiL} W, stell dir dort einen Alarm.“ |
| locker.hart, gleiche Grenze | bisheriger Text mit {np} und {hi} |
| iv.unter, iv.ueber, iv.abfall, anderer Zielbereich | {w}, {lo}, {hi} mit „bei {einheitX}“, der Folgesatz nennt {einheitH} ohne Wattzahl |

### 9.4 Tipps
- **Erholungswoche neu:** t06 · e01 e02 e04 e05 e08 e09 e10 e11 e14 e17 · p04 p07 p08 · k01 k03 k04 k08 k09 k10 k11 k12 k18 k20. Elf davon haben kein Tagesmerkmal und passen damit auch am Tag der langen Fahrt. Weiter keine Tipps mit nur `d:int`; e17 (`long,int`) nur am langen Tag. Nicht: t02 (80/20 hilft hier nicht), p11 („trotzdem fahren“ passt nicht zur Entlastung).
- **Basis zusätzlich:** k04 k08 k09 k12 k18 e02 e05 p08.
- **Nie leer:** Sperrzeit 60, dann 30, dann **14 Tage** (am längsten nicht gezeigter zuerst). Der Filter „enthält `int`“ gilt nur, wenn `int` das einzige Tagesmerkmal ist.
- [W] t18 („kürzere Einheiten reichen“) nur an Tagen ohne lange Fahrt, sonst widerspricht er dem Plan.

### 9.5 Entscheidungen des Entwicklers
| Entscheidung | Urteil |
|---|---|
| Warnfolge zählt Lücken bis 2 Tage mit | angenommen. **Zusatz [W]:** Steigt die Stufe von „ruhig“ auf „erholung“, darf die Warnung einmal trotz Sperre erscheinen |
| „wieder normal“ nur, wenn auch gestern „bereit“ | angenommen, eine einzelne gute Nacht ist kein Beleg |
| lang.stand nicht binnen 7 Tagen nach lang.neu | angenommen, `lang.neu` gilt als letzter Stand für 9.2 |
| neben Erholungswarnung keine harte Folge | angenommen, gilt auch für `vgl` und alle Bestätigungen |
| Tage mit Rat „Erholung“ zählen nicht als verpasst | angenommen, **ausweiten [B]** auf `erf.schwach` und `umf.weniger`: Läge der Wert ohne diese Tage über der Grenze, kein Befund. Sonst rät Caden zur Pause und rügt sie danach |
| erf erst mit vier bekannten Wochen | angenommen. In Woche 1 bis 3 nichts, keine Ersatzzahl |
| schl.miss nennt die bekannten Tage | angenommen, erst ab 7 bekannten Tagen |

### 9.6 Ohne Wattmesser: was seriös dazukommt
Puls beschreibt hier die Belastung, nie „bessere Form“. Nichts mit Puls bei Geschwindigkeit (Wind, Höhenmeter, Gruppe). Bei Puls-Medikamenten entfallen 1, 2 und 4.
1. **`vgl.locker` über Puls:** gleiche Art, Dauer ±20 %, Temperatur wie 9.1 b, beide mit mindestens 80 % Pulsdaten. Ab 8 Schlägen Unterschied, bis 3 gleich, dazwischen nichts.
   - „{einheitX}: Puls {h} im Schnitt, {vor} {hA} bei ähnlicher Dauer. Der Puls blieb diesmal niedriger und im lockeren Bereich, genau so ist es gedacht.“
   - „{einheitX}: Puls {h} im Schnitt, {vor} {hA} bei ähnlicher Dauer. Bleib {tagL} unter {grenze}, auch bergauf.“ (nur wenn {h} über der Grenze liegt)
   - gleich: „{einheitX}: Puls {h}, {vor} {hA}. Du triffst dein lockeres Tempo zuverlässig.“ (nur unter der Grenze)
2. **`anteil` ruhige Zeit:** Anteil der Zeit aller lockeren Fahrten unter der Pulsgrenze (`hr`, `hrc.ceil`), letzte 28 gegen die 28 Tage davor, je mindestens 4 Fahrten und 4 Std., gleiche Grenze, ohne Fahrten ab 25 °C. Ab 10 Prozentpunkten. Klasse F.
   - „{a} % deiner lockeren Zeit lagen unter Puls {grenze}, in den vier Wochen davor {aA} %. So bleibt Kraft für {einheitH} {tagH}.“
   - weniger: „{a} % deiner lockeren Zeit lagen unter Puls {grenze}, davor {aA} %. Nimm {tagL} früher Tempo raus.“ (nicht binnen 7 Tagen nach `locker.hart`)
3. **`gefuehl`:** nur mit eingetragenem Empfinden bei zwei Einheiten, die nach 9.1 a (Art, Dauer, Anzahl laut Plan `x.iv`) gleich sind, beide mit Urteil `ok`, Unterschied mindestens 2 von 10. Klasse F, Thema Fahrten. Auch mit Wattmesser erlaubt.
   - „{einheitX} fühlte sich diesmal wie {r} von 10 an, {vor} wie {rA}. Dieselbe Einheit fällt dir leichter, die Vorgabe bleibt.“
   - schwerer: „{einheitX} war diesmal {r} von 10, {vor} {rA}. Achte vor {einheitH} {tagH} auf Schlaf und Essen.“
4. **`hf.neu` Schwellenpuls-Test:** neuer Wert höchstens 7 Tage alt, übernommen, Unterschied mindestens 3 Schläge. Klasse E. „Dein Fitness-Check ergab {neu} Schläge Schwellenpuls statt {alt}. Für lockere Fahrten gilt jetzt höchstens {grenze}.“ Nie als besser oder schlechter deuten: Der Schwellenpuls ist kein Fitnessmaß. Voraussetzung: Der alte Wert ist gespeichert, sonst nicht bauen.
5. Schon vorhanden und ohne Watt gültig: `lang`, `umf` (sofern die Belastung aus Puls bekannt ist), `erh`, `konst`.

Nicht bauen: geschätzte Watt, Tempo-Rekorde, VO2max ohne Watt, Puls in Intervallen ohne Watt (Lage der Intervalle unbekannt, Puls hinkt nach).

### 9.7 Prüffälle zusätzlich
10. Gleiche Einheit, 2 % mehr Watt: „gleiches Niveau“, kein Lob. Über Ziel: Text D, kein Lob.
11. `vgl` mit 28 °C gegen 15 °C: kein Pulsvergleich.
12. Kein Satz mit zwei Zielbereichen ohne beide Namen (alle 28 Tage, alle drei Personen).
13. Je Woche höchstens eine `konst`, nie zwei Bestätigungen an einem Tag, mindestens eine Bestätigung in 9 Tagen (außer bei Sperren).
14. Erholungswoche ohne leeren Tag, wenn weder Befund noch Fahrtkarte steht.
15. Caden rät am Donnerstag zur Erholung, die Einheit entfällt: 14 Tage kein `schl.miss`, `erf.schwach`, `umf.weniger`, der darauf beruht.

### 9.8 Korrekturrunde 2 (geht den Abschnitten davor vor)
1. **Prognose:** Eine andere Zahl nennt Caden nur, wenn sich die FTP seit der letzten Nennung geändert hat (`w.ftp`) **und** die Prognose um mindestens 3 % abweicht, sonst „Weiter auf Kurs“. Gesunken höchstens alle 28 Tage (`w.s`). Steigt sie nach einem übernommenen Fitness-Check, bleibt „Nach deinem Fitness-Check steigt …“. Grund: Die Prognose sinkt auch ohne neue Daten von Woche zu Woche leicht (Rechenartefakt).
2. **`vgl.iv` schwächer:** „Beides passt zum Ziel“ nur, wenn auch die ältere Einheit im Ziel lag. Lag sie über 103 %: „Diesmal lagst du im Zielbereich, genau so ist es gedacht.“ Lag sie darunter oder ist die FTP geschätzt: kein Befund.
3. **Ohne Wattmesser** kein Lob bei `hrc.flag` oder Müdigkeit.
4. **Heute schon gefahren** (auch frei): Ausblick ab morgen, `erh.auf` entfällt.
5. **`gefuehl`:** Schlaf und Essen nur über der Obergrenze von `RPEX`, sonst „Für diese Einheit ist das normal.“
6. **„Alle locker“ nach Puls** erst ab 85 % der Zeit unter der Grenze.
7. **Vergangene Planwerte** nur gespeichert: laufende und vorige Woche, Plan an gewerteten Fahrten, Wochenrückblick. Nie `genWeek` mit heutigen Einstellungen. Ältere Wochen zählen bei „alle Intervalle und langen Fahrten“ nur, wenn jede Einheit gefahren ist.
8. **Tipp vom Morgen** weicht einer Fahrt vom selben Tag. `t01` nicht an Tagen mit lockerer Einheit.
9. **Warnung zur Erholung** ohne Folgesatz, solange „Gesundheitsdaten“ auf Heute steht.
