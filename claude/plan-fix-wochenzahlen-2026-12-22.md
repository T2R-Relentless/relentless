# Korrektur: „Fortschritt“ und „Woche“ zeigen dieselben Zahlen

Bei Widerspruch gehen die fachlichen Regeln vor.

## Fachliche Regeln (Wochenzahlen „Fortschritt“ = „Woche“)
Nur Code gelesen, nichts ausgeführt. Grundlage ist Trainingslogik und Einheitlichkeit; Studien gibt es dazu nicht (Expertenmeinung).
- **W1 Soll (blockierend):** Stunden und Anzahl folgen dem **aktuellen Plan** (`S.plan[i].m > 0`), aus einer gemeinsamen Funktion für beide Seiten. Eine bewusst geänderte Einheit ist keine Schuld. Bsp.: Pendeln aus, 5:40 → 4:00 Std.: beide zeigen „1:00 von 4:00“.
- **W2 Ist (blockierend):** Stunden wie `hsTz`: bis heute alle Fahrten des Tages, sonst bei Haken die geplanten Minuten. Als Einheit erledigt zählt nur `S.done` bei `i <= heute` und Soll > 0, nicht schon `S.actual`. Bsp.: 0:20 von 2:00 gefahren: +0:20 Std., 0 Einheiten (heute meldet Fortschritt „erledigt“).
- **W3 Fälle (blockierend):**
  - Verkürzt, „müde“, Entlastung: neuer Wert (1:30 → 1:00 = 1:00). Tausch oder Verschieben: Summe gleich.
  - Pendeln an am Ruhetag: +1 Einheit samt Minuten. Pendeln aus: Ersatzfahrt zählt, wird der Tag wieder Ruhetag, −1.
  - Krank, Schmerzen oder gesperrt ohne Ersatz: raus aus dem Soll (5:00 mit 1:00 krank = 4:00). Verlegte Einheit zählt nur am Zieltag.
  - Vergangen und nicht gefahren: bleibt im Soll. Zusatzfahrt am Ruhetag 0:50: +0:50 Std., +0 Einheiten; Balken endet bei 100 %.
  - Zwei Einheiten oder Hin-/Rückweg an einem Tag: 1 Einheit, Minuten summiert (0:30 + 0:30 = 1:00). Beschriftung daher „Einheiten“ mit genau dieser Zählung auf beiden Seiten.
- **W4 Sichtbarkeit (wichtig):** `pOrig` nur noch für Tagesleiste und Satz. „Krank“: `feel === 'sick'`, `pOrig.m > 0`, aktuell 0 Min., bis heute. „Nicht erledigt“: `i < heute`, aktuelles Soll > 0, kein Haken. Gesperrt oder Schmerzen: neutral „entfallen“, nicht „nicht erledigt“. Bsp.: „1:00 von 4:00 Std., 1 Einheit ist wegen Krankheit entfallen. Nachholen musst du sie nicht.“
- **W5 Status (wichtig):** Bezug auf den aktuellen Plan umstellen, Grenze 90 % behalten. **Nur Tage vor heute**, in Soll und Ist (heute verdeckt sonst die Fahrt von heute einen Rückstand). Reihenfolge: kein Training (Soll 0, nichts krank) · Krankheitspause (krank ≥ 1, verpasst 0) · Im Plan (verpasst 0, Ist ≥ 90 %) · Leicht im Rückstand (verpasst ≤ 1) · Im Rückstand. Bsp.: Mo 1:00 gefahren, Di Pendeln aus und Ruhetag, heute Mi offen: 1:00/1:00 = „Im Plan“. Di 1:00 ausgelassen: „Leicht im Rückstand“.
- **W6 Künftige Haken (blockierend):** Einverstanden: zählen nirgends, `tick(i)` setzt bei `i > heute` nicht, Knopf fehlt dort. Keine Ausnahme: Fahrten werden ohnehin nur der Einheit des Fahrtags zugeordnet (`mfUnits`). Vorgezogen heißt: erst auf heute verschieben oder tauschen; statt des Knopfs diesen Hinweis zeigen. Vorhandene künftige Haken der laufenden Woche beim Laden entfernen, sonst gilt der Tag später ungefahren als erledigt und bleibt als Verschiebeziel gesperrt (`mvTargets`). Beim Fitness-Check auch den Eintrag in `p.testDone` entfernen, falls die Woche keinen erledigten Check hat. Bsp.: Haken Mo und Sa, heute Di: 1 Einheit; am Sa ist die Einheit offen.
- **W7 Laufende Woche überall (wichtig):** `whSum` speist sie auch in `20-startseite-mehr.js:198`, `31-rueckblicke.js:37` (damit Saisonbalken und Summe in `30a:15/152`) und `48a-coach-paket.js:93`. Dort die Werte aus W1/W2 nehmen, sonst bleibt der Widerspruch auf derselben Seite.
- **W8 Abgeschlossene Wochen (wichtig):** `n/nd/pm/dm` in `p.wh` mit `pOrig` unverändert lassen: Serie und Coach (`48a:28`, `48k:897`, „volle Woche“) hängen daran, ein kleineres Soll würde zu früh „alles erledigt“ melden. Beim Wochenwechsel **zusätzliche Felder** mit den Werten aus W1/W2 speichern und in Rückblick und Saison anzeigen (ohne Feld: alte Werte), sonst springt die Zahl am Montag von 4:00 auf 5:40. Neuberechnung in `25-garmin-connect.js:230` muss die Felder erhalten bzw. mitrechnen. Alte Wochen nicht umrechnen.
## Entscheidungen für den Nutzer
- **Serie (nicht nötig für diese Korrektur):** Soll sie bei Krankheit, Sperre oder Pendeln aus reißen? A) wie heute, unter 80 % des ursprünglichen Plans reißt sie. B) krank = neutral, Rest wie heute. C) aktueller Plan; dann hält auch „alles sperren, eine fahren“ die Serie. **Empfehlung: jetzt A, später B als eigene Aufgabe**, damit niemand krank für die Serie fährt.
## Offene Risiken
- Der Unterschied 5:40/4:00 ist nicht am echten Plan geprüft. Pendeln aus kürzt laut Code (`lrcComLim`), gesperrte Tage und Krankheit wirken aber ebenso. Bitte je einen Test für alle drei. Tests, die künftige Haken setzen, müssen angepasst werden.

## Weg für: Wochenzahlen „Fortschritt“ und „Woche“ gleich
**Fertig:** Beide Seiten zeigen gleiche Zeit, gleiches Soll und gleiche Haken. Kein kommender Tag lässt sich abhaken. Alles gelesen, nichts ausgeführt.

### 1. Woher kam der Haken auf Mittwoch?
**Mit hoher Wahrscheinlichkeit ein Tipp auf der Startkarte.** Sobald heute erledigt ist (Haken oder Garmin-Fahrt), springt `heroDay` (45:131) auf die nächste Einheit. Dort steht derselbe große Knopf „Als erledigt markieren“ (45:151). Di und Mi heißen beide „Grundlage Z2“, 1:00. Doppeltipp oder „noch schnell abhaken“ trifft dann Mittwoch. Bild 2 passt dazu: Haken ohne gefahrene Linie. Beweisen lässt sich der Tipp nicht.

| Weg | Haken auf Mi? |
|---|---|
| `tick` über Startkarte (45:151) oder Tageskarte (17:145) | **möglich**, keine Datumsprüfung |
| `exeUpload` (13:272) an der Mi-Karte | möglich, hier nicht: Die Fahrt bekäme das Datum Mi, Mi hätte eine Bewertung und Di verlöre die Fahrt (gleiche ID) |
| `exeAuto`, `mfEvalStore` (43d:198), Garmin | nein, nur Einheiten am Tag der Fahrt. Di und Mi zugleich aus einer Fahrt geht nicht |
| `analyze` (14:180) | nein, läuft nur bis heute |
| `saveTest`/`npSaveHr` (06:244, 24:53) | nur bei Fitness-Check, hier nicht |
| Garmin 25:229 | nein, nur Vorwoche |
| Tauschen, Verschieben, Pendeln | nein. Der Haken bleibt am Wochentag, erledigte Tage sind aber gesperrt (37:18, 46a:72, 16a:181) |
| Wochenwechsel (49:18) | nein, leert `S.done` |
| Laden, Sicherung, Rückgängig | übernimmt nur einen vorhandenen Haken |

### 2. Kürzester Weg
**Grundsatz:** Kein Haken auf kommenden Tagen, an der Quelle gesichert. Dann bleiben fast alle Leser unverändert.
1. **`tick` (14:244):** Setzen bei `i > todayIdx()` ablehnen, Entfernen immer erlauben. Knopf in 17:145 und 45:151 an kommenden Tagen weglassen. In der Tageskarte ein kurzer Satz: „Abhaken geht am Tag selbst.“ 20a:265 betrifft nur heute, bleibt.
2. **`exeUpload`:** bei laufendem Plan für kommende Tage sperren, Knopf in `exeBlock` (13:552) und Startkarte ausblenden. Sonst wird eine heutige Fahrt auf morgen umdatiert. Hochladen vor Planstart bleibt.
3. **Bereinigen statt nur nicht zählen:** `dnRein()` löscht Haken auf kommenden Tagen ohne `S.actual`, `exe` und `exeP`. Ausnahme: Fitness-Check mit eingetragenem Ergebnis. Aufruf einmal beim Start (49, vor dem ersten `render`) und in `applySnap`, nicht in `render`. Nur Ignorieren reicht nicht, denn morgen gälte der alte Haken als gefahren.
4. **`wdZahl()`** als gemeinsame Wochenrechnung: Zeit und Soll aus `hsTz()`, erledigt nur bis heute, dazu ausgefallen, krank, nächste Einheit. Nutzer: `foWoche`, `stateCard`, `wsZahl`. „Im Plan“ rechnet weiter nur mit Planeinheiten, sonst gleichen Zusatzfahrten eine verpasste Einheit aus.

**Soll:** Empfehlung **aktueller Plan**. Er entspricht den sichtbaren Zeilen (1:00 + 1:00 + 0:45 + 1:15 = 4:00) und ändert nur `wdZahl`. Beim ursprünglichen Plan müssten auch `hsTz`, `wtHero` und das TSS-Soll umgestellt werden, und die Summe passte nicht zu den Zeilen. Ausgefallene Einheiten zählen in beiden Fällen in der Anzahl mit.

**Sofort für den Nutzer:** Woche → Mi → „✓ Erledigt“ antippen. Kommt das Update erst am Mittwoch oder später an, kann die App den falschen Haken nicht mehr erkennen.

### 3. Leser
| Stelle | Entscheidung |
|---|---|
| `foWoche` 30a:162, `stateCard` 18:9 (nur Reserve), `wsZahl` 20:60 | **ändern**, über `wdZahl` |
| `weekStrip` 20:67, `heroDay` 45:126–134, `dayCard` 17:154, `wtDone` 46a:48 | bleibt, nach 1–3 sauber |
| `hsTz`, `wtIst` | bleibt, ist die Vorlage |
| `whSum` (20:198, 31:37, 48a:93), Serie `rcStreak` | bleibt; Serie zählt nur vergangene Wochen |
| `vzDaily` 27:165, `impBal` 16:273, 31:70, 28-vergleich:48 | bleibt; ein Zukunftshaken verfälschte sie bisher, die Bereinigung behebt es |
| Zwift-Export 30:103/114/180 | bleibt; Mittwoch ist danach wieder enthalten |
| Coach 48a:14/27, 48g:140, 48i, 48k:890, 48n; Plan-Sperren 05, 15, 16a, 22, 32, 37, 41, 43e | bleibt; Mittwoch ist danach wieder änderbar |

**Offen, nicht mit ändern:** Fahrt ohne Haken (z. B. nur Hinweg) zählt in Fortschritt als erledigt, in Woche ohne Haken. Das ist dieselbe Art Widerspruch. Der Trainingswissenschaftler soll es mitentscheiden; Empfehlung: Teilfahrt zählt Zeit, aber keine Einheit (Regel wie 45:126).

### 4. Tests
- **Nutzerfall:** Di gefahren, Mi-Haken, Pendeln aus. Nach Neustart zeigen Heute, Woche und Fortschritt 1:00 von 4:00, 1 Einheit, nächste ist Mittwoch.
- `tick` für morgen wirkungslos, Entfernen geht; kein Knopf auf Startkarte und Tageskarte; Doppeltipp nach „heute erledigt“ hakt nichts weiter ab.
- `dnRein`: über `applySnap` und Sicherung; Haken bis heute, Tage mit Fahrt und Test mit Ergebnis bleiben.
- Krank und ausgefallen bleiben „nicht erledigt“; Zusatzfahrt am Ruhetag: gleiche Zeit, aber kein „Im Plan“ trotz verpasster Einheit.
- `exeUpload` für morgen ändert nichts; vor Planstart wie bisher.
- **Anpassen:** `fortschritt.test.js:180` vergleicht mit `stateCard`. `plan.test.js:96`, `stats.test.js:30`, `krank-kraft.test.js:111` und `woche-tage.test.js:153/175` auf kommende Tage prüfen. Tests, die `S.done` direkt setzen, bleiben gültig, weil `render` nicht bereinigt.

### 5. Rahmen
**Kein Einwand gegen PR #59, Version 275:** Nichts davon ist veröffentlicht. Eigener Commit, kein `version.py`, kein `WN_DATA`, kein `DYK`, nur `build.py`. PR-Text ergänzen. Nachteil: Der PR wird größer; ein neuer Push löst CI und eine neue Vorschau aus, darum erst pushen, wenn alles fertig ist. Den PR-Stand konnte ich nicht abfragen (`gh` fehlt); `origin` steht auf f54ad6b wie lokal.
**Ablauf:** Soll-Regel → entwickler → tester (`--nur=fortschritt`, `woche-tage`, `startseite`, dann einmal alles) → code-pruefer und kurzer Blick des design-pruefers auf die Startkarte ohne Hauptknopf (beide blockierend). Kein Zwischenstand nötig. Höchstens 2 Korrekturrunden.
**Risiko:** Wer die Einheit von morgen vorzieht, konnte sie bisher abhaken. Der richtige Weg ist „Andere Einheit heute fahren“ oder Verschieben, solange heute noch nicht erledigt ist.
