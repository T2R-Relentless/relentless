# Garmin Personal API: noch nicht genutzte Gesundheits-, Erholungs- und Trainingswerte

Stand: 18.12.2026. Nur Recherche, im Repo wurde nichts geändert.

## Quellen

- **[S]** Offizielle OpenAPI-Beschreibung „Garmin Connect Personal API 1.0.0“ (OpenAPI 3.0.1). Die Seite
  https://developer.garmin.com/gc-developer-program/personal/swagger-docs/ lädt keine eigene JSON/YAML-Datei nach.
  Die Beschreibung steckt als `JSON.parse('…')` im Seiten-Skript
  `https://developer.garmin.com/component---src-pages-gc-developer-program-personal-swagger-docs-js-5144a0610f73be36e38c.js`
  (der Dateiname ändert sich mit jeder neuen Fassung der Seite). Daraus ausgelesen: **28 GET-Pfade, 112 Schemas**. Mehr Endpunkte gibt es nicht.
- **[R]** Offizielles Python-Paket von Garmin, README: https://github.com/garmin/connect-personal-api-python. Die Liste der
  Wrapper dort deckt sich mit den 28 Pfaden. Laut README kann sie neuen Endpunkten hinterherhinken; maßgeblich ist die Swagger-Beschreibung.
- **[T]** Echter Testabruf ohne Werte: `/Users/jannik/Documents/Relentless-garmin/claude/garmin-testabruf-ergebnis.txt`
  (Konto ohne Schlaf- und HFV-Daten).
- **[V]** Bisheriger Datenvertrag: `/Users/jannik/Documents/Relentless-garmin/claude/garmin-gesundheit-datenvertrag.md`

Alle Pfade gelten unter `https://personal.connectapi.garmin.com`. Spalte „Test“: **ja** = der Pfad wurde abgerufen und das Feld kam
gefüllt zurück · **leer** = Feld kam vor, war aber leer · **0 Einträge** = Pfad abgerufen, Liste leer · **nicht abgerufen** = Pfad war nicht im Testabruf.

---

## (A) Dokumentiert und abrufbar, noch nicht genutzt

### A1 Body Battery
Schon im Vertrag [V]: `bodyBattery.minValue/maxValue/chargedValue/drainedValue/latestValue/endOfDayValue` aus den Tagesübersichten.
Laut [S] gilt für diesen Block die Skala 5 bis 100. Dort steht auch: `endOfDay` meint den letzten Wert **vor dem Schlaf**, nicht vor Mitternacht.

| Wert | Pfad | Feld(er) | Einheit | Grenze [S] | Aufbau [S] | Test [T] |
|---|---|---|---|---|---|---|
| Tagesverlauf (Kurve) | `/wellness-service/wellness/bodyBattery/reports/daily?startDate=&endDate=[&chunks=]` | `bodyBatteryValuesArray` (Zeilen), Spalten laut `bodyBatteryValueDescriptorDTOList` (`timestamp`, `bodyBatteryLevel`, `bodyBatteryStatus`, `bodyBatteryVersion`) | 0–100 | 31 Tage | klar: Spaltennamen per Index; `chunks` = Zahl der Zeitabschnitte pro Tag mit kleinstem und größtem Wert je Abschnitt | ja: 28 Einträge, Werte-Array 28/28, Spaltenliste 24/28 |
| geladen/entladen | ebenda | `charged`, `drained` | 0–100 | 31 Tage | klar | **leer** (trotz Werte-Array) |
| Einflussfaktoren | ebenda | `bodyBatteryActivityEvent[]`: `eventType` (ACTIVITY, SLEEP, STRESS, RECOVERY, NAP), `eventStartTimeGmt`, `durationInMilliseconds`, `bodyBatteryImpact`, `feedbackType`, `shortFeedback` | Punkte; ms | 31 Tage | Felder klar; die Texte von `feedbackType`/`shortFeedback` sind nicht aufgezählt | kam nicht vor |
| Garmin-Rückmeldung | ebenda, auch Tagesübersichten | `bodyBatteryDynamicFeedbackEvent`, `endOfDayBodyBatteryDynamicFeedbackEvent` (`bodyBatteryLevel`, `feedbackShortType`, `feedbackLongType`) | Text | – | Werte der Typen nicht aufgezählt → eher (B) | kam nicht vor |
| Faktoren in Tagesübersicht | `/usersummary-service/v2/dailysummaries` | `bodyBattery.activityEvents[]` (wie oben, zusätzlich `activityName`, `activityType`, `activityId`), `featureVersion` | – | 1 Jahr | klar | `bodyBattery` **leer** (87/87) |
| Laden im Schlaf, Wert beim Aufwachen | `/usersummary-service/usersummary/daily?calendarDate=` | `bodyBatteryDuringSleep`, `bodyBatteryAtWakeTime`, außerdem `bodyBatteryHighestValue`, `bodyBatteryLowestValue`, `bodyBatteryMostRecentValue`, `bodyBatteryChargedValue`, `bodyBatteryDrainedValue` | 0–100 | **1 Tag pro Abruf** | klar beschrieben | nicht abgerufen |
| Body Battery je Fahrt | `/activitylist-service/activities/search/activities`, `/activity-service/activity/{id}` | `differenceBodyBattery` | Punkte | Seiten zu je höchstens 99 (`limit`) | klar | nicht abgerufen |

### A2 Schlaf
Pfade `/sleep-service/sleep/dailySleepSummariesByDate` (31 Tage) und `/sleep-service/sleep/dailySleep?date=` (1 Tag), gleicher Aufbau.
Schon im Vertrag [V]: Dauer, Schlafphasen (tief, leicht, REM, wach), Nickerchen, `averageRespirationValue`, `averageSpO2Value`, `avgSleepStress`, `avgHeartRate`.

| Wert | Feld(er) | Einheit [S] | Aufbau [S] | Test [T] |
|---|---|---|---|---|
| nicht einstufbarer Schlaf | `unmeasurableSleepSeconds` | s | klar | leer |
| Aufwachen | `awakeCount` | Anzahl | klar | kam nicht vor |
| SpO2 im Schlaf, Spanne | `lowestSpO2Value`, `highestSpO2Value`, `averageSpO2HRSleep` | %; Einheit nicht genannt | Namen klar, keine Beschreibung | kam nicht vor |
| Atmung im Schlaf, Spanne | `lowestRespirationValue`, `highestRespirationValue` | Einheit nicht genannt | keine Beschreibung | kam nicht vor |
| Schlafqualität grob | `sleepQualityTypePK` (poor/average/good/excellent), `sleepResultTypePK` (bad/ok/great) | Text | klar | leer |
| Schlafbedarf | `sleepNeed.baseline`, `sleepNeed.actual`, `nextSleepNeed.*`, `recommendedBedtimeStartMins/EndMins` | **Einheit von baseline/actual nicht genannt** (vermutlich Minuten, nicht belegt); Bettzeit in Minuten ab Mitternacht | teils (B) | kam nicht vor |
| Schlafrhythmus | `sleepAlignment.optimalSleepWindowStartMins/EndMins/MidpointMins`, `lastSleepMidpointMins`, `sleepNeedBaselineMins`, `status` | Minuten ab Mitternacht (mit Vorzeichen) | Werte von `status` nicht aufgezählt | kam nicht vor |
| Textbewertungen des Schlafwerts | `sleepScoreFeedback`, `sleepScoreInsight`, `sleepScorePersonalizedInsight` | Text | **vollständig als Aufzählung** (z. B. `NEGATIVE_LATE_STRENUOUS_EXERCISE`) | kam nicht vor |
| Nickerchen einzeln | `dailyNapDTOS[]`: `napTimeSec`, Start, Ende, `napSource` | s | klar | kam nicht vor |

Schlafwert (Sleep Score) selbst → siehe (B).

### A3 Stress
| Wert | Pfad | Feld(er) | Einheit | Grenze [S] | Aufbau [S] | Test [T] |
|---|---|---|---|---|---|---|
| Stressdauer je Stufe | `/usersummary-service/v2/dailysummaries` | `stress.restDurationInMillis`, `lowStressDurationInMillis`, `mediumStressDurationInMillis`, `highStressDurationInMillis`, `activityDurationInMillis`, `uncategorizedDurationInMillis`, `totalDurationInMillis` | ms | 1 Jahr | klar | Felder kamen nicht vor, nur die Anteile |
| Tageseinstufung | ebenda | `stress.qualifier` (calm, balanced, stressful, very_stressful, jeweils auch `_awake`, unknown) | Text | 1 Jahr | klar | kam nicht vor |
| Aktivitäts-/unkategorisierter Anteil | ebenda | `activityProportion`, `uncategorizedProportion` | Anteil | 1 Jahr | klar | ja (87/87, auch ohne Messung gefüllt) |
| Stress-Statistik | `/usersummary-service/stats/stress/daily/{von}/{bis}` | `values`: Map mit `overallStressLevel`, `highStressDuration`, `mediumStressDuration`, `lowStressDuration`, `restStressDuration` | Dauer in s | 28 Tage | Schlüssel in der Beschreibung genannt | **0 Einträge** (28 und 7 Tage) |
| Einzeltag mit Prozent | `/usersummary-service/usersummary/daily` | `stressPercentage`, `rest/low/medium/high/activity/uncategorizedStressPercentage`, `…StressDuration`, `stressQualifier` | %, s | 1 Tag | klar | nicht abgerufen |
| Stress je Fahrt | Aktivitäten | `avgStress`, `maxStress`, `startStress`, `endStress`, `differenceStress` | Einheit nicht genannt | – | Namen klar | nicht abgerufen |

### A4 Intensitätsminuten
Schon im Vertrag [V]: `intensityMinutes.moderate`, `vigorous`, `goal` (Wochenziel) aus den Tagesübersichten; im Test 86/87 gefüllt.
Zusätzlich abrufbar: `moderateIntensityMinutes`, `vigorousIntensityMinutes` je Aktivität (Minuten) und im Einzeltag (`usersummary/daily`).
Laut [S] ist `intensityMinutes.goal` ein **Wochen**ziel, die Minuten gelten je Tag.

### A5 HFV (über das Genutzte hinaus)
| Wert | Pfad | Feld(er) | Einheit | Grenze | Aufbau [S] | Test [T] |
|---|---|---|---|---|---|---|
| HFV-Status und Spannen | `/hrv-service/hrv/daily/{von}/{bis}` | `status` (NONE, POOR, LOW, UNBALANCED, BALANCED, INVALID), `weeklyAvg`, `lastNight5MinHigh`, `baseline.lowUpper/balancedLow/balancedUpper/markerValue` | ms (Einheit in [S] nicht genannt) | nicht genannt | klar; `feedbackPhrase` ist nur eine Aufzählung ohne Text | **204** |
| Einzelmessungen der Nacht | `/hrv-service/hrv/{datum}` | `hrvReadings[]` (`hrvValue`, Zeit) | – | 1 Tag | klar | **204** |

Der Vertrag [V] schließt `status`/`baseline` bewusst für eigene Bewertungen aus. Sie wären nur als Garmin-Angabe anzeigbar.

### A6 Ruhepuls und Herzfrequenz
| Wert | Pfad | Feld(er) | Grenze | Aufbau [S] | Test [T] |
|---|---|---|---|---|---|
| Ruhepuls-7-Tage-Mittel | `/wellness-service/wellness/dailyHeartRate?date=` und `usersummary/daily` | `lastSevenDaysAvgRestingHeartRate` | 1 Tag | klar | leer |
| echter Ruhepuls (ohne Minimum-Ersatz) | ebenda | `restingHeartRate` | 1 Tag | klar | leer |
| Tagesverlauf | `dailyHeartRate` | `heartRateValues` + `heartRateValueDescriptors` (timestamp, heartrate) | 1 Tag | klar | leer |
| Auffällige Herzfrequenz | Tagesübersichten `heartRate.alertCount`; `dailyHeartRate`: `abnormalHRValuesArray`, Schwellen | 1 Jahr / 1 Tag | klar | kam nicht vor |

### A7 Atmung und SpO2 (Tag und Nacht)
| Wert | Pfad | Feld(er) | Einheit | Grenze | Aufbau [S] | Test [T] |
|---|---|---|---|---|---|---|
| SpO2 im Schlaf | `/wellness-service/wellness/daily/spo2acclimation/{datum}` | `avgSleepSpO2`, `avgTomorrowSleepSpO2` | % | 1 Tag | **ohne Beschreibung**, nur der Name | leer |
| SpO2 7-Tage-Mittel, Tiefstwert | ebenda | `lastSevenDaysAvgSpO2`, `lowestSpO2`, `averageSpO2`, `spO2HourlyAverages` (Spalten: timestamp, spo2Level, monitoringEnvironmentLevel) | % | 1 Tag | klar | leer |
| Höhe (Akklimatisierung) | ebenda und Tagesübersichten `pulseOx.avgAltitudeInMeters` | `monitoringEnvironmentValues` | m | 1 Tag / 1 Jahr | klar | leer |
| Atmung wach, zuletzt | Tagesübersichten `respiration.latestValue`; `usersummary/daily`: `avgWakingRespirationValue`, `latestRespirationValue` | Atemzüge/min | 1 Jahr / 1 Tag | klar | `respiration` leer |
| Atmung je Fahrt | Aktivitäten | `avg/min/maxRespirationRate` | Atemzüge/min | – | klar | nicht abgerufen |

### A8 Fitnessalter (über das Genutzte hinaus)
`/fitnessage-service/fitnessage/v2/{datum}`, Grenze: Standard `fullHistoryScan=true`. Nur bei `false` gelten die letzten 28 Tage.
Der Vertrag [V] nennt 28 Tage. Laut [S] stimmt das nur mit `fullHistoryScan=false`.
- `chronologicalAge` (Jahre) – klar; Test: ja
- `previousFitnessAge` – klar; Test: kam nicht vor
- `invalidReason` (USER_EMPTY_AGE, USER_UNDER_AGE, USER_OVER_AGE, USER_PREGNANT) – klar; Test: kam nicht vor
- `components` → (B)

### A9 Hydration
- Tagesübersichten: `hydration.consumedInFractionalMl`, `goalInFractionalMl`, `goalInMl` (ml), 1 Jahr. Test: 20/87 gefüllt.
- `/usersummary-service/stats/hydration/daily/{von}/{bis}`: `valueInML`, `goalInML` (ml), **31 Tage**. Test: nicht abgerufen.
- Je Fahrt: `waterEstimated` (Schweißverlust-Schätzung), `waterConsumed` (ml). Test: nicht abgerufen.

### A10 Kalorien
- Tagesübersichten `calories.burnedTotal`, `burnedActive`, `burnedResting` (BMR), `consumedGoal`, `consumedValue`, `consumedRemaining`. Einheit laut [S] nur bei `usersummary/daily` genannt (kcal). Test: 87/87 gefüllt (`consumedValue` kam nicht vor).
- `usersummary/daily`: `totalKilocalories`, `activeKilocalories`, `bmrKilocalories` (kcal).
- Je Fahrt: `calories`, `bmrCalories` (kcal). **Widerspruch in [S]:** `caloriesEstimated` und `caloriesConsumed` sind in der Aktivitätsliste mit **Kilojoule** beschrieben, in der Einzelaktivität mit **Kilokalorien**.
- Ernährung: `/nutrition-service/food/logs/{datum}` – `dailyNutritionContent.calories/carbs/protein/fat` (kcal, g), 1 Tag. Test: nicht abgerufen.

### A11 Stockwerke
- Tagesübersichten `movement.floorsAscended.value/goal`, `floorsDescended.value`. Nachkommastellen werden laut [S] abgeschnitten. Test: nur `goal` gefüllt, `value` kam nicht vor, `floorsDescended` leer.
- `usersummary/daily`: `floorsAscended`, `floorsDescended` (Anzahl), `floorsAscendedInMeters`, `floorsDescendedInMeters` (m).

### A12 Trainingswerte je Aktivität (keine Tageswerte)
Pfade `/activitylist-service/activities/search/activities` (Seiten, `limit` Standard 99, Filter `startDate`/`endDate`/`activityType`) und `/activity-service/activity/{id}`.
Test: nicht abgerufen. Alle Felder sind laut [S] beschrieben. Die Einheit fehlt nur dort, wo vermerkt.
- `activityTrainingLoad`: Trainingsbelastung der Aktivität, **Einheit nicht genannt**
- `aerobicTrainingEffect`, `anaerobicTrainingEffect` (in der Einzelaktivität heißt das aerobe Feld `trainingEffect`), `trainingEffectLabel`, `aerobicTrainingEffectMessage`/`anaerobicTrainingEffectMessage` (vollständige Aufzählung, z. B. `IMPROVING_VO2_MAX_15`)
- `trainingStressScore`, `intensityFactor`
- `recoveryHeartRate` (bpm) – Erholungspuls, **nicht** Garmins Erholungszeit
- `lactateThresholdBpm` bzw. `lactateThresholdHeartRate` (bpm), `lactateThresholdSpeed` (m/s; in der Liste als `getlactateThresholdSpeed` in „cm/ms“)
- `vO2MaxValue`, `moderateIntensityMinutes`, `vigorousIntensityMinutes`, `differenceBodyBattery`, `avgSpo2/minSpo2/maxSpo2`, Stamina-Felder
- `eventType`-Filter kennt `race` (Wettkampfkennzeichen, keine Prognose)

### A13 Laktatschwelle und Zonen
`/biometric-service/heartRateZones/v2`: `lactateThresholdHeartRateUsed`, `maxHeartRateUsed`, `restingHeartRateUsed`, `zone1Floor…zone5Floor`, `trainingMethod`, `sport` (u. a. CYCLING). Einheit bpm (nicht ausdrücklich genannt). Keine Grenze, nur der aktuelle Stand, kein Verlauf. Test: nicht abgerufen.

### A14 Gesundheits-Schnappschuss
`/wellnessactivity-service/activity/summary/range/{von}/{bis}`: `wellnessActivityType` (HEALTH_MONITORING), `summaryTypeDataList[]` mit `summaryType` (HEART_RATE, STRESS, RESPIRATION, SPO2, **RMSSD_HRV**, **SDRR_HRV**) und `min/max/avgValue`. Einheiten nicht genannt, Grenze nicht genannt. Test: nicht abgerufen.

### A15 Körperzusammensetzung (Ergänzung zum Gewicht)
`/weight-service/weight/range/…` und `/weight-service/weight/all/{von}/{bis}` (364 Tage): `bmi`, `bodyFat`, `bodyWater`, `boneMass`, `muscleMass`, `visceralFat`, `metabolicAge`, `physiqueRating`. **Einheiten nur teils genannt** (bodyFat/bodyWater nur im Mittelwert als „percentage“, boneMass/muscleMass ohne Einheit). Test: im `totalAverage` vorhanden, alle leer.

---

## (B) Erwähnt, Aufbau unklar

| Wert | Pfad | Was [S] sagt | Was fehlt | Test [T] |
|---|---|---|---|---|
| **Schlafwert (Sleep Score)** | beide Schlaf-Pfade, `sleepScores` | `sleepScores` ist ein Objekt mit `additionalProperties` vom Typ `SleepScoreItem`: `value` (0–100), `qualifierKey` (EXCELLENT, GOOD, FAIR, POOR, INVALID), `optimalStart`, `optimalEnd`, `idealStartInSeconds`, `idealEndInSeconds` (Letztere „nur für light, deep und REM“) | **Die Schlüsselnamen der Map sind nicht aufgezählt.** Wie der Gesamtwert heißt (z. B. `overall`), steht nirgends. Aus der Beschreibung folgt nur, dass es Bestandteile für leicht, tief und REM gibt. Erst ein Abruf mit echten Schlafdaten zeigt die Schlüssel. | `sleepScores` kam im Test **nicht vor** (Konto ohne Schlaf) |
| Schlafbedarf-Gründe | `sleepNeed.feedback`, `trainingFeedback`, `hrvAdjustment`, `sleepHistoryAdjustment`, `napAdjustment` | „Numeric code describing …“ | Code-Tabelle fehlt; Einheit von `baseline`/`actual` fehlt | kam nicht vor |
| Fitnessalter-Bestandteile | `fitnessage…`, `components` | „Vigorous Days, Vigorous Minutes, Resting Heart Rate, BMI/Body Fat Percentage“ | kein Schema | Test zeigt `bmi.value/stale/lastMeasurementDate`, `rhr`, `vigorousDaysAvg`, `vigorousMinutesAvg` mit `stale`/`staleInputs` |
| Body-Battery-Rückmeldung | `feedbackShortType`, `feedbackLongType`, `feedbackType` | Text | Werteliste fehlt | kam nicht vor |
| `bodyBatteryStatus` in der Kurve | Body-Battery-Bericht | Spaltenname | Bedeutung der Werte fehlt | Spaltenliste da |
| Hauttemperatur | nur `isSkinTempMct` im Zyklus-Pfad | „skin temperature data influenced … MCT“ (ja/nein) | **kein Temperaturwert** | nicht abgerufen |
| HFV-Rückmeldung | `feedbackPhrase` | Aufzählung (`HRV_LOW_3` …) | Texte fehlen | 204 |

---

## (C) In der Personal API nicht vorhanden

Gesucht in allen 28 Pfaden und 112 Schemas [S] nach readiness, training status, acute, load focus, endurance, hill, recovery time, skin temperature, race predictor und ähnlichen Namen: **keine Treffer** außer den unter (A) und (B) genannten.

| Wert | Ergebnis in [S] | Nächstliegender Ersatz in der Personal API |
|---|---|---|
| Training Readiness | fehlt | – (Bausteine: Schlaf, HFV, Body Battery) |
| Training Status | fehlt | – |
| Acute Load / Load Focus (Belastungsfokus) | fehlt | `activityTrainingLoad` je Aktivität (A12). Eine Summe daraus ist **nicht** Garmins Acute Load. |
| Recovery Time (Erholungszeit) | fehlt | nur `recoveryHeartRate` je Aktivität (anderer Wert) |
| Endurance Score | fehlt | – |
| Hill Score | fehlt | – |
| Hauttemperatur (Wert) | fehlt | nur Kennzeichen `isSkinTempMct` (B) |
| Race Predictor (Wettkampfprognose) | fehlt | – |
| Laktatschwelle als Tagesverlauf | fehlt | aktueller Wert in den Herzfrequenzzonen (A13), je Aktivität (A12) |

Ob diese Werte in der inoffiziellen Connect-Web-API (connect.garmin.com, z. B. über die Bibliothek garminconnect) abrufbar sind, wurde hier **nicht geprüft**. Belegt ist nur, dass sie in der Personal API fehlen.

---

## Auffälligkeiten aus dem Testabruf

- Body Battery: Die Kurve (`bodyBatteryValuesArray`) ist gefüllt, aber `charged`/`drained` im Bericht und der ganze `bodyBattery`-Block der Tagesübersichten sind leer. Für dieses Konto liefert nur die Kurve Werte.
- Die Stress-Statistik liefert 0 Einträge, die Anteile in den Tagesübersichten sind aber gefüllt (laut [V] auch ohne Messung).
- `pulseOx`, `respiration`, Schlaf und HFV sind in diesem Konto leer. Ob die Felder aus (A2), (A5), (A7) und `sleepScores` bei echten Daten so kommen wie beschrieben, ist ungeprüft.
- `usersummary/daily`, die Hydration-Statistik, Aktivitäten, Herzfrequenzzonen und Schnappschüsse waren nicht im Testabruf.
