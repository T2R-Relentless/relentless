# F55: Fachregeln Garmin-Gesundheit (Trainingswissenschaftler, 17.12.2026)

Ergänzt Konzept, Abschnitte 4 und 5. Grenzen ohne Quelle sind Annahmen der App, nach 4 bis 6 Wochen an echten Daten prüfen.

## Basis
Je Wert getrennt: Garmin-Nächte der Tage 8 bis 37 zurück, mindestens 14 gültige. Gültig: Schlaf 2 bis 14 Std., HFV 5 bis 250 ms, Ruhepuls 30 bis 120.
Bis dahin Wert ohne Bewertung: „Normalbereich im Aufbau: {n} von 14 Nächten. Die letzten 7 Nächte zählen noch nicht mit.“

## Werte
- **Schlaf** (Minuten, u = Median der Basis): `auff(s) = (s < 360 && s <= u-30) || (s < 420 && s <= u-90)`;
  deutlich = `auff(heute) && (heute < 300 || auff(gestern))`. Gestern = genau der Kalendertag davor, gleiches u; fehlt er: false.
- **HFV** (ln): Mittel aus heute und den 6 Tagen davor, heutiger Wert Pflicht, mindestens 4 Werte. `sd = max(0.05, Stichproben-SD der Basis)`.
  Leicht: unter Mittel − 0,5 sd. Deutlich: unter Mittel − 1 sd. Über Mittel + 1 sd: nie als besonders fit werten, nie steigern;
  bei müde/platt ergänzen: „Hohe HFV heißt nicht automatisch erholt.“ Im Tapering weder auffällig noch auswertbar.
- **Ruhepuls:** auffällig (immer deutlich) ab `round(Mittel) + 5`. `rm:1` (gleich Tagesminimum) gilt als fehlend, auch in der Basis.
  Zählt nur an Tagen mit gültigem Schlaf. Ist er heute auffällig, fehlt er oder ist rm:1: beim Öffnen höchstens stündlich neu holen.
  Stufe ab Fahrtbeginn oder „erledigt“ einfrieren.
- **Auswertbar:** Schlaf von heute (Schlafende = heutiges Datum, eigene Basis) ist Pflicht, dazu HFV oder Ruhepuls.

## Stufen (erste zutreffende Zeile; n = Zahl auffälliger Werte)
Befinden nur selbst gemeldet, Einheiten mit `coSrc` zählen nicht.
1. krank, erkältet, Schmerzen (`coIll`): Erholung zuerst, R0 führt
2. Eventtag, Wettkampf: nur Werte
3. nicht auswertbar: keine Einschätzung
4. n ≥ 2: Erholung zuerst
5. platt, oder müde und n = 1: Erholung zuerst
6. müde, oder letzter Krankheitstag ≤ 2 Tage her (R0g): Eher ruhig
7. n = 1, deutlich, nicht fit (`coFitHeute()`): Eher ruhig
8. sonst: Bereit, bei n = 1 mit Hinweis
Krankheitsfrage bei n = 3 oder Ruhepuls ab `round(Mittel) + 10`, auch bei „fit“.

## Vorschläge (immer mit „Plan so lassen“, kein Knopf bei erledigter oder schon angepasster Einheit)
| Heute | Eher ruhig | Erholung zuerst |
|---|---|---|
| hart oder lang | „Heute etwas leichter“ (`light`) | „Heute locker statt hart“ (`easy`) |
| locker | nur Text „wirklich locker bleiben“ | ab 60 Min.: „Etwas kürzer“ |
| Rekom, Pendeln | nur Text | nur Text „Auslassen ist in Ordnung“ |
| Ruhetag | bleibt | bleibt |
| Fitness-Check | verschieben (`mvtest`) | verschieben |
| Tapering, Aktivierung | nur Text | nur Text |
Wettkampftag: nur Werte und „Eine kurze Nacht vor dem Rennen ist normal.“ Nie härter, nie mehr, nie nachholen.

## Texte
- Bereit: „Deine Nachtwerte sind unauffällig, der Plan passt.“
- Bereit, Schlaf leicht: „Dein Schlaf war kürzer als üblich, sonst ist nichts auffällig.“
- Bereit, HFV leicht: „Deine HFV liegt im 7-Tage-Schnitt etwas unter deinem Normalbereich, sonst ist nichts auffällig.“
- Bereit, fit und 1 deutlich: „Du fühlst dich fit, aber {Wert} ist heute auffällig. Achte beim Einfahren auf dein Gefühl.“
- Eher ruhig: Messwert „Heute ist {Wert} deutlich auffällig, geh es etwas ruhiger an.“ · müde „Du fühlst dich müde, geh es heute etwas
  ruhiger an.“ · nach Krankheit „Du warst gerade krank, bleib heute noch locker.“
- Erholung zuerst: n ≥ 2 „Mehrere Nachtwerte sind auffällig, heute geht Erholung vor.“ · müde „Du bist müde und {Wert} ist auffällig, heute
  geht Erholung vor.“ · platt „Du fühlst dich platt, heute geht Erholung vor.“ · „Du hast dich krank gemeldet …“, „… erkältet gemeldet …“,
  „Du hast Schmerzen gemeldet, heute geht Erholung vor.“
- Nacht fehlt: „Keine Werte von heute, deshalb keine Einschätzung.“ · zu wenige: „Für eine Einschätzung fehlen heute noch Werte.“
- Krankheitsfrage: „Deine Werte weichen heute deutlich ab: Fühlst du dich krank?“
- Widerspruch mit anderer Regel, Überschrift „Nachtwerte unauffällig“ statt „Bereit“: „Deine Nachtwerte sind unauffällig, aber {Grund},
  deshalb heute lieber locker.“ Ist ein Wert auffällig: nur den Grund der anderen Regel nennen.
{Wert} = „dein Schlaf“, „deine HFV“, „dein Ruhepuls“.

## Übrige Werte, nie in der Stufe
Stress und Body Battery: Garmins Schätzung. Atmung, SpO2: nur Verlauf, „kein Medizinprodukt“, keine Grenze, keine Entwarnung. Schritte: kein Ziel,
keine Wertung. VO2max: Trend, ändert nichts an FTP oder F38. Fitnessalter: Spielwert. Gewicht: Verlauf, ändert nichts an W/kg.
Keine Diagnose, kein „gesund“. „Bereit“ heißt: nichts Auffälliges in den ausgewerteten Nachtwerten. Arzthinweis über `HLTH_T`.
Erklärtext nennt Zyklus, Alkohol, Hitze, Höhe und neue Medikamente als mögliche Einflüsse.

---

# F57: Gesundheitsdaten – weitere Werte (Trainingswissenschaftler, 18.12.2026)

Grundsatz bleibt: Die neuen Werte sind **nur zur Ansicht**. `HG_KERN`, `hgStufe`, Texte der Einschätzung, Vorschläge, `hgOvl` und Plan
bleiben unverändert. Die neuen Werte gehen **nicht** an den KI-Coach (`S.hgKi` deckt nur die Einschätzung). Belegstufen: K = Konsens,
G = gut belegt, D = plausibel, dünn belegt, E = Expertenmeinung bzw. Annahme der App (nach 4 bis 6 Wochen echter Daten prüfen).

## Allgemeine Regeln für alle neuen Werte
- **Nie:** Ampelfarbe, Warnzeichen, „gut/schlecht“, Ziel, „% vom Ziel“, Normwerte anderer, Rangliste, Kopplung an Plan, FTP, W/kg oder Coach.
- **Tageswerte** (Stressdauer, geladen/entladen, Intensitätsminuten, Stockwerke): Es gilt der **letzte vollständige Tag** (gestern),
  nie der laufende Tag. Nachtwerte (Schlaf, Aufwachwert, Laden im Schlaf) stehen wie bisher am Tag des Aufwachens.
- **7-Tage-Mittel** nur aus mindestens 4 vorhandenen Werten der letzten 7 Tage, sonst nur der letzte Wert. Fehlendes fehlt, nie 0 einsetzen.
  Ausnahme: 0 ist gültig bei Dauern/Zählern (Stressstufe, Phase, Aufwachen, geladen), wenn derselbe Tag andere Werte der Gruppe hat.
- **Plausibilität** wie `HG_GR` (außerhalb = nicht speichern). Grenzen sind E, wo keine Quelle steht.
- Garmin-Freitext und Rückmeldungscodes (`feedback*`, `shortFeedback`, `sleepScoreFeedback/Insight`, `feedbackPhrase`) **nie** übernehmen.

## Je Wert
| Gruppe | Wert (Feld) | Anzeigen | Darstellung | Einheit | Grenze | Beleg |
|---|---|---|---|---|---|---|
| Body Battery | Aufwachwert (`bodyBatteryAtWakeTime`) | ja | letzter Wert, 7-Tage-Mittel, Verlauf (Linie) | Punkte 5–100 | 5–100 | D |
| | Laden im Schlaf (`bodyBatteryDuringSleep`) | ja | letzter Wert mit Vorzeichen, kein Verlauf | Punkte | −100–100 (E, Vorzeichen beim echten Abruf prüfen) | D |
| | geladen/entladen (`charged`/`drained` bzw. `…ChargedValue/DrainedValue`) | ja | gestern als Zahlenpaar „+x / −y“ | Punkte | 0–200 (E; mehrere Ladephasen möglich) | D |
| | Tageskurve (`bodyBatteryValuesArray`) | ja, schlank | nur letzte 24 Std. (oder `chunks`, je Abschnitt Höchstwert), nicht in den 365-Tage-Speicher | Punkte | 0–100 je Punkt | D |
| | bestehend `bx`/`bn` | bleibt | Bereich „bn bis bx“; kein zweites, fast gleiches Diagramm neben dem Aufwachwert | | | |
| | Rückmeldungen, `bodyBatteryStatus`, je Fahrt | nein | Werteliste undokumentiert | | | |
| Schlaf | Phasen tief/leicht/REM/wach (`…SleepSeconds`) | ja | gestapelter Balken letzte Nacht + Minuten; 7-Tage-Mittel als Text; kein Verlauf je Phase | Std./Min. | je 0–840 Min.; nur zeigen, wenn \|tief+leicht+REM − `sl`\| ≤ 15 Min. | G (Genauigkeit begrenzt) |
| | Schlafwert (`sleepScores.<Gesamt>.value`) | ja, nur Zahl | letzter Wert, 7-Tage-Mittel, Verlauf; Name „Schlafwert (Garmin)“ | 0–100 | 1–100; `qualifierKey` INVALID = fehlt | D |
| | Schlüssel des Gesamtwerts | erst nach echtem Abruf | Schlüssel unbekannt → **nicht raten**, Wert weglassen; Teilwerte (tief/leicht/REM) nie | | | |
| | Aufwachen (`awakeCount`) | ja | Zahl letzte Nacht in der Schlafzeile, kein Verlauf | Anzahl | 0–60 | D |
| | Schlafbedarf (`sleepNeed.actual`) | nur mit bestätigter Einheit | „Schlafbedarf laut Garmin“, letzter Wert; keine Differenz „Schlafdefizit“, keine Bettzeit-Empfehlung | Std. | 240–720 Min.; Einheit erst nach echtem Abruf, sonst weglassen | D |
| Stress und Erholung | Dauer je Stufe (`rest/low/medium/high/activityDurationInMillis`, `uncategorized…`) | ja | gestern als gestapelter Balken (Ruhe, niedrig, mittel, hoch, Aktivität, „keine Messung“ grau) + Minuten; 7-Tage-Mittel der Ruhe-Dauer als Text | Std./Min. | je 0–1500 Min., Summe ≤ 1500 (Zeitumstellung); Tag nur mit `stress.avgLevel` | D |
| | Tageseinstufung (`stress.qualifier`) | **nein** | wertendes Lebensstress-Etikett, Balken trägt die Information | | | E |
| | HFV-Status, `weeklyAvg`, `baseline` | **nein** | Doppel zur eigenen HFV-Regel, widerspricht ihr sichtbar (andere Basis) | | | G für eigene Regel |
| | Ruhepuls-7-Tage-Mittel (`lastSevenDaysAvgRestingHeartRate`) | **nein** | Doppel; enthält Tage, die die App als Tagesminimum verwirft | | | |
| Aktivität und Körper | Intensitätsminuten (`intensityMinutes.moderate/vigorous`) | ja | Summe der letzten 7 vollständigen Tage, mäßig und intensiv getrennt; Verlauf als Balken je Tag; kein Wochenziel, keine Verdopplung „intensiv × 2“ | Min. | je 0–1440, Summe ≤ 1440 | K (WHO-Rahmen, aber ohne Wertung) |
| | Stockwerke (`floorsAscended`) | nur wenn Nutzer es nach Vorlage will | gestern als Zahl, kein Ziel, kein Verlauf | Anzahl | 0–500 | ohne Trainingsnutzen |
| | Kalorien (`calories.*`, `…Kilocalories`) | **Empfehlung: nein** | siehe Wertungsfrage | | | G gegen |
| | Körperzusammensetzung (`bodyFat`, `muscleMass`, `bodyWater`, `boneMass`, `visceralFat`, `metabolicAge`, `physiqueRating`, `bmi`) | **Empfehlung: nein** | siehe Wertungsfrage | | | G gegen |

## Garmins eigene Bewertungen
- Schlafwert: **nur die Zahl**, Name „Schlafwert (Garmin)“, ohne `qualifierKey`-Text und ohne Färbung. Grund: verbreitet und von
  Garmin-Nutzern erwartet; als Zahl neben den eigenen Schlafminuten nicht wertend. Er kann der Schlafregel widersprechen
  (Garmin 50, App unauffällig): deshalb steht er im Aufklapper „Schlaf“, nicht in der Karte und nicht neben „unauffällig“.
- HFV-Status und Stress-Tageseinstufung: **weiter nicht**. Die App hat für die HFV eine eigene, belegte Regel (7-Tage-Schnitt gegen
  persönliche Basis). Ein zweites Urteil mit anderer Basis erzeugt sichtbare Widersprüche ohne Mehrwert.
- Body-Battery-Rückmeldungen: **nein** (Codes undokumentiert, Texte fehlen).
- Body Battery und Stress sind Firstbeat/Garmin-Schätzungen aus HFV und Bewegung; unabhängige Validierung fehlt weitgehend (D).

## Pflichtsätze (wortgleich)
1. Sichtbar, erste Zeile in jedem der drei Aufklapper („Schlaf“, „Body Battery und Stress“, „Aktivität und Körper“):
   DE „Schätzungen von Garmin, nur zur Ansicht. Sie zählen nicht in die Einschätzung.“
   EN „Estimates from Garmin, for viewing only. They do not count towards the assessment.“
   Ersetzt dort `fnStern('Beide Werte schätzt Garmin …')` und „Nur zur Ansicht, ohne Wertung …“, damit nichts doppelt steht.
   Der Halbsatz „ohne Einfluss auf Plan, FTP oder Watt pro Kilogramm“ bleibt beim Gewicht/VO2max (Aufklapper „Aktivität und Körper“).
2. Medizinprodukt: der bestehende Satz „Das ist keine Diagnose und kein Medizinprodukt.“ an der Stufe bleibt, wortgleich, normale Schrift.
   Der bestehende Satz zu Atmung und SpO2 („kein Medizinprodukt, keine Grenze, keine Entwarnung“) wandert mit diesen Werten in „Schlaf“,
   sichtbar. Für die neuen Werte kein weiterer Medizinprodukt-Satz.
3. Fußnote (`fnStern`) nur an den Schlafphasen:
   DE „Schlafphasen kann die Uhr nur ungefähr erkennen.“ EN „Your watch can only roughly detect sleep stages.“
4. Tageswerte: Beschriftung „gestern“ (EN „yesterday“) am Wert genügt, kein eigener Satz.
5. `hgErkl` „Grenzen“: Satzteil „Stress und Body Battery sind Schätzungen von Garmin und zählen nicht in die Stufe.“ ersetzen durch
   „Alle Werte außer Schlaf, HFV und Ruhepuls sind nur zur Ansicht und zählen nicht in die Stufe.“
   EN „All values other than sleep, HRV and resting heart rate are for viewing only and do not count towards the level.“

## Ergänzung der Einschätzung (nur Empfehlung für später)
Keiner der neuen Werte soll die Stufe ergänzen. Body Battery und Stress beruhen vor allem auf der HFV (Doppelzählung), Schlafphasen
und Schlafwert sind am Handgelenk ungenau bzw. proprietär. Sinnvoll für später ist nur Datenqualität: das echte `restingHeartRate`
aus `usersummary/daily` könnte das Ersatzkennzeichen `rm` ablösen (nach echtem Abruf prüfen).

## Bedenkliche Werte
- **Kalorien:** Energieumsatz am Handgelenk weicht um rund 27 bis 93 % ab (Shcherbina 2017); die App gibt grundsätzlich keine
  Kalorienziele, der Coach sperrt das Thema (`CO_FN_NIE`). Zielfelder (`consumedGoal/Remaining`) und Ernährungsprotokoll nie.
  Für den Trainingsumfang ist kJ aus dem Wattmesser der bessere Wert.
- **Körperzusammensetzung (Waage, Bioimpedanz):** einzeln ungenau und stark von Wasserhaushalt, Tageszeit und Training abhängig (Ward 2019);
  „metabolisches Alter“ und `physiqueRating` sind unvalidierte Herstellerwerte. In einem gewichtssensiblen Sport erhöhen Körperfettanzeigen
  das Risiko für Unterversorgung (REDs; Mountjoy 2023). Wenn doch: nur Körperfett und Muskelmasse als Verlauf, ohne BMI, viszerales Fett,
  metabolisches Alter, `physiqueRating`, ohne Ziel und mit Satz „Waagen schätzen das nur grob.“ / „Scales only estimate this roughly.“
- **Stockwerke:** ohne Trainingsnutzen für Rennradfahrer, unbedenklich.

## Quellen
- Chinoy ED et al. (2021): Performance of seven consumer sleep-tracking devices compared with polysomnography. Sleep 44(5):zsaa291. https://doi.org/10.1093/sleep/zsaa291
- de Zambotti M et al. (2019): Wearable sleep technology in clinical and research settings. Med Sci Sports Exerc 51(7):1538–1557. https://doi.org/10.1249/MSS.0000000000001947
- Shcherbina A et al. (2017): Accuracy in wrist-worn, sensor-based measurements of heart rate and energy expenditure. J Pers Med 7(2):3. https://doi.org/10.3390/jpm7020003
- Ward LC (2019): Bioelectrical impedance analysis for body composition assessment. Eur J Clin Nutr 73:194–199. https://doi.org/10.1038/s41430-018-0335-3
- Mountjoy M et al. (2023): IOC consensus statement on Relative Energy Deficiency in Sport (REDs). Br J Sports Med 57:1073–1097. https://doi.org/10.1136/bjsports-2023-106994
- Bull FC et al. (2020): WHO guidelines on physical activity and sedentary behaviour. Br J Sports Med 54:1451–1462. https://doi.org/10.1136/bjsports-2020-102955
- Eigene HFV-Regel: Manresa-Rocamora 2021, Buchheit 2014 (siehe F55).

---

# F58: Ringe auf „Heute“, Farben, Verläufe, VO2max-Grafik (Trainingswissenschaftler, 18.12.2026)

Grundsatz: Nur die Darstellung ändert sich. `hgStufe`, Grenzen, Texte, Vorschläge und Plan bleiben wie F55/F57. Die Ringe zeigen dieselben
Werte, die die Stufe nutzt. Sie dürfen ihr nie widersprechen. Belegstufen wie F57 (K, G, D, E).

## Ringe (Reihenfolge: Schlaf, HFV, Ruhepuls, Body Battery; Body Battery mit etwas Abstand, weil es nicht in die Stufe zählt)
| Ring | Zahl in der Mitte | Darunter | Füllung | Beleg |
|---|---|---|---|---|
| Schlaf | heutige Nacht „7:12“ (Std.:Min.) | „Schlaf“ | `min(sl/480, 1)`; voll ab 8 Std., darüber kein Zusatz | K: Erwachsene ≥ 7 Std. (Watson 2015), Sportler 7–9 Std. (Walsh 2021) |
| HFV | 7-Tage-Schnitt in ms (`exp` des ln-Mittels, wie in der Regel) | „HFV · 7 Tage“ | **keine Füllung**, sondern Skala: Normalbereich als Bogenstück, Wert als Punkt (siehe unten) | G (Regel F55) |
| Ruhepuls | heutiger Wert, Einheit „/min“ | „Ruhepuls“ | wie HFV: Bogenstück + Punkt | G (Regel F55) |
| Body Battery | Aufwachwert | „Body Battery*“ | `bw/100` (Garmins eigene Skala) | D |

- **Schlaf:** 8 Std. ist als **Skalenende** vertretbar (Mitte der Empfehlung 7–9 Std., auch für Masters; ab 65 gelten 7–8 Std., Hirshkowitz 2015).
  Nie „Ziel“, „% vom Ziel“, „geschafft“ oder Häkchen. Die Stufe misst weiter gegen den persönlichen Median, nicht gegen 8 Std.
- **HFV/Ruhepuls, Skala (E):** Bogen 270°, ohne Füllung. HFV: Skala Mittel ± 3 sd (ln), Bogenstück von Mittel − 0,5 sd bis Mittel + 1 sd.
  Ruhepuls: Skala Mittel ± 15/min, Bogenstück von Mittel − 5 bis `round(Mittel) + 4`. Punkt außerhalb der Skala am Rand.
  Grund: Höher ist bei der HFV nicht besser (über + 1 sd nie „fit“), niedriger beim Ruhepuls nicht besser. Eine Füllung würde „mehr = besser“ sagen.
- **Nie** Farbwechsel nach Wert, kein Leuchten oder Effekt bei vollem Ring, keine Gesamtpunktzahl aus den Ringen.
- **Auffälliger Wert:** unter dem Ring zusätzlich das Wort „auffällig“ (EN „unusual“) in normaler Textfarbe. Sonst kein Zusatz.
- **Widerspruch zur Stufe:** Die Stufe steht groß darüber, die Ringe sind kleiner (Entscheidung Nutzer). Volle Ringe bei „Erholung zuerst“
  (krank, platt) sind möglich und richtig, weil die Stufe das Befinden enthält. Kein Satz nötig; der Grund steht im Stufentext.

## Sonderfälle
- **Fehlt** (keine Nacht von heute, Schlafende ≠ heute, außerhalb der Plausibilität, Ruhepuls `rm:1` oder ohne gültigen Schlaf): leerer
  Ring, Zahl „–“, nie den Tagesmindestpuls oder einen älteren Wert.
- **Basis unter 14 Nächten:** Zahl zeigen, kein Bogenstück, darunter „im Aufbau“ (EN „building up“). Schlaf zeigt die Füllung trotzdem.
- **HFV unter 4 Werten in 7 Tagen** oder heute fehlt: „–“, darunter „zu wenige Werte“ (EN „too few values“).
- **Tapering:** HFV-Zahl ja, kein Bogenstück und kein „auffällig“, darunter „Tapering“.
- **Eventtag:** Ringe wie immer, ohne „auffällig“ (F55: nur Werte).
- **Keine Zustimmung oder kein Garmin:** keine Ringe.

## Farben (je Wert fest, hell und dunkel; nie Rot, Grün, Gelb/Orange, kein Koralle)
Schlaf Indigo, HFV Türkis, Ruhepuls Beere/Magenta, Body Battery Himmelblau. Koralle beim Ruhepuls nicht verwenden: liegt am roten Ende,
beim Puls liest man das als Warnung (E). Kontrast der Bögen mindestens 3:1 zum Hintergrund (WCAG 2.1, 1.4.11); die Beschriftung trägt
die Bedeutung, nicht die Farbe. Dieselbe Farbe in Ring und Verlauf.

## Verläufe auf der Seite Gesundheitsdaten
- Glatte Linie nur ohne Überschwingen (monoton, z. B. Fritsch-Carlson); die Linie darf nie über oder unter die Punkte hinausschießen.
- Lücke ab 2 fehlenden Tagen: Linie unterbrechen, nicht überbrücken.
- HFV: Punkte = einzelne Nächte, Linie = 7-Tage-Schnitt (das wertet die Regel); Fläche wie das Bogenstück. Ruhepuls: Fläche wie das Bogenstück.
  Schlaf und Garmin-Werte: keine Normalbereichsfläche.

## VO2max-Grafik (`27d-vo2max.js`)
- Fehlerbalken der Tests und das Band des Fahrten-Trends bleiben sichtbar (Band mindestens so deutlich wie heute); nie nur die Linie.
- Formen je Methode bleiben (Quadrat, Kreis, Raute, Dreieck, Kreuz); Garmin bleibt Kreuz mit eigener, schwächerer Linie.
- Garmins Linie gerade bzw. stufig lassen (Wert gilt fort), nicht glätten: Glätten erfindet Zwischenwerte. Testtrend nur glätten, wenn er
  nicht überschwingt; keine Verlängerung über den letzten Wert.
- Keine Fläche unter der Linie (wirkt wie eine Menge); einzige Fläche ist die Unsicherheit. y-Achse nicht stärker zoomen als heute.
- Blass = ungültig und Ausreißer am Rand bleiben.

## Pflichtsatz (einziger neuer)
Fußnote an „Body Battery*“ unter den Ringen: DE „* Schätzung von Garmin, zählt nicht in die Einschätzung.“
EN „* Garmin estimate, does not count towards the assessment.“

## Quellen
- Watson NF et al. (2015): Recommended amount of sleep for a healthy adult. Sleep 38(6):843–844. https://doi.org/10.5665/sleep.4716
- Hirshkowitz M et al. (2015): National Sleep Foundation's sleep time duration recommendations. Sleep Health 1(1):40–43. https://doi.org/10.1016/j.sleh.2014.12.010
- Walsh NP et al. (2021): Sleep and the athlete: narrative review and 2021 expert consensus recommendations. Br J Sports Med 55:356–368. https://doi.org/10.1136/bjsports-2020-102025
- W3C (2018): WCAG 2.1, 1.4.11 Non-text Contrast. https://www.w3.org/TR/WCAG21/#non-text-contrast

## Nutzerentscheidung 18.12.2026
Lücken gepunktet überbrückt (wie F56); VO2max ohne Fehlerbalken, Unsicherheit als Band + Spanne in „Zuletzt“; Entlastungswochen,
FTP- und Event-Marken entfallen in der VO2max-Grafik.
