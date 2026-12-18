# Garmin Personal API: Felder für die Gesundheitsseite

Quelle: offizielle OpenAPI-Beschreibung „Garmin Connect Personal API 1.0.0“
(https://developer.garmin.com/gc-developer-program/personal/swagger-docs/), gelesen am 17.12.2026.
Echter Aufbau ohne Werte: `claude/garmin-testabruf-ergebnis.txt` (Konto ohne Schlaf und HFV).
Alle Adressen sind GET unter `https://personal.connectapi.garmin.com`. Jedes Feld kann fehlen oder `null` sein.

| Zweck | Adresse | Grenze laut Garmin |
|---|---|---|
| Tagesübersichten | `/usersummary-service/v2/dailysummaries?startDate=&endDate=` | 1 Jahr |
| Schlaf | `/sleep-service/sleep/dailySleepSummariesByDate?startDate=&endDate=` | 31 Tage |
| HFV | `/hrv-service/hrv/daily/{von}/{bis}` | nicht genannt; 90 Tage gaben 204 |
| VO2max | `/metrics-service/metrics/maxmet/daily/{von}/{bis}` | nicht genannt; 90 Tage gingen |
| Gewicht | `/weight-service/weight/range/{von}/{bis}?includeAll=false` | nicht genannt; 90 Tage gingen |
| Fitnessalter | `/fitnessage-service/fitnessage/v2/{datum}` | letzte 28 Tage vor dem Datum |

## Tagesübersichten: `{data:[…]}`, je Tag
- `calendarDate`, `wellnessChronology.endTimestampLocal` (letzte Wellness-Daten)
- `heartRate.restingValue`: „Resting heart rate for the day, or the absolute minimum if no resting value is available“.
  **Achtung:** Ohne echten Ruhepuls steht hier das Tagesminimum. Ist `restingValue` gleich `heartRate.minValue`, ist die Herkunft unklar.
- `stress.avgLevel`, `stress.maxLevel`, `restProportion`, `lowStressProportion`, `mediumStressProportion`, `highStressProportion`.
  Im Testkonto sind die Anteile auch ohne Messung gefüllt, `avgLevel` fehlt dann. Nur `avgLevel` als Beleg für Daten nehmen.
- `bodyBattery.minValue`, `maxValue`, `chargedValue`, `drainedValue`, `latestValue`, `endOfDayValue`
- `respiration.avgValue`, `minValue`, `maxValue` (Atemzüge, ganzer Tag)
- `pulseOx.avgValue`, `minValue`, `latestValue`
- `movement.steps.value`, `goal`, `distanceInMeters`
- `intensityMinutes.moderate`, `vigorous`, `goal` (Wochenziel)

## Schlaf: Liste `[…]`, je Nacht
- `calendarDate`: „Calendar date the sleep is associated with“. Ob das der Aufwachtag ist, sagt Garmin nicht ausdrücklich.
  Deshalb mit `sleepEndTimestampLocal` (laut Beschreibung „in ms“, Typ als Text angegeben) abgleichen: Millisekunden und ISO-Text annehmen.
- `sleepTimeSeconds` (ohne Nickerchen), `napTimeSeconds`, `deepSleepSeconds`, `lightSleepSeconds`, `remSleepSeconds`, `awakeSleepSeconds`
- `averageRespirationValue`, `averageSpO2Value`, `avgSleepStress`, `avgHeartRate`
- `sleepScores` ist ein Objekt ohne beschriebenen Aufbau: nicht verwenden.
- Nächte mit leerem `sleepTimeSeconds` gelten als fehlend.
- Nicht übernehmen: `userNote`, `kidSleepNote`, `numberOfEventsBelowThreshold`, `breathingDisruptionSeverity`.

## HFV: `{hrvSummaries:[…]}`, ohne Daten Status 204 mit leerem Körper
- `calendarDate`, `lastNightAvg` („average overnight HRV value“) = Nachtwert für die Berechnung
- `weeklyAvg`, `baseline`, `status`, `feedbackPhrase`: nicht zum Bewerten verwenden (eigene Regeln).

## Weitere
- VO2max: Liste, je Eintrag `cycling`/`generic` mit `calendarDate`, `vo2MaxPreciseValue`, `vo2MaxValue`. Für Relentless `cycling`.
- Gewicht: `dailyWeightSummaries[]` mit `summaryDate` und `latestWeight.weight`. Die Beschreibung nennt Kilogramm, eine Drittquelle
  Gramm. Werte über 1000 als Gramm lesen, dann auf 30 bis 250 kg prüfen.
- Fitnessalter: `fitnessAge`, `achievableFitnessAge`, `lastUpdated`. Im Testkonto fehlt `fitnessAge`.

## Vorgaben für den Vermittler
- Eine Aktion für alles, damit ein Abgleich ein Netlify-Aufruf ist. Der Vermittler fragt Garmin mehrfach und gibt nur die nötigen
  Felder zurück. Keine IDs (`userProfilePk`, `uuid`, `deviceId`), keine Notizen, keine Einzelmesswerte.
- 204, leere Liste und fehlende Felder sind kein Fehler. Scheitert ein Teil, kommen die übrigen trotzdem zurück, mit Kennzeichen.
- Lehnt Garmin einen Zeitraum ohne genannte Grenze mit 400 ab, in Stücken zu 28 Tagen abfragen.

## F57: weitere Werte (nur Ansicht), Stand 18.12.2026
Fachregeln: `claude/garmin-gesundheit-fachregeln.md`, Abschnitt F57. Kürzel in `S.hg.d` und Grenzen in `HG_GR` (25a).

| Teil | Adresse | Feld → Kürzel | Einheit |
|---|---|---|---|
| tage | `/usersummary-service/v2/dailysummaries` | `bodyBattery.chargedValue/drainedValue` → `bc`/`bd`; `stress.rest/low/medium/high/activity/uncategorizedDurationInMillis` → `xr`/`xl`/`xm`/`xh`/`xa`/`xu`; `intensityMinutes.moderate/vigorous` → `im`/`iv` | Punkte; ms → Min.; Min. |
| schlaf | `/sleep-service/sleep/dailySleepSummariesByDate` | `deep/light/rem/awakeSleepSeconds` → `pt`/`pl`/`pr`/`pw`; `awakeCount` → `aw` | s → Min.; Anzahl |
| schlaf | ebenda | Schlafwert `sleepScores.<?>.value` → `ss`, Schlafbedarf `sleepNeed.actual` → `sb`: **erst nach echtem Abruf** (`GG_SS_KEY`, `GG_SB_MIN` im Vermittler, derzeit aus) | 1–100; Min. |
| tag (neu, nur heute und gestern) | `/usersummary-service/usersummary/daily?calendarDate=` | `bodyBatteryAtWakeTime` → `bw`, `bodyBatteryDuringSleep` → `bs`, `restingHeartRate` → `rh` mit `rr:1` | Punkte; Schläge/Min. |
| kurve (neu, gestern bis heute) | `/wellness-service/wellness/bodyBattery/reports/daily` | `bodyBatteryValuesArray`, Spalten nur über `bodyBatteryValueDescriptorDTOList` (`timestamp`, `bodyBatteryLevel`) → `[[ms, Wert]]`, letzte 24 Std., höchstens alle 15 Min. Nur im Arbeitsspeicher (`hgKurve`), nie gespeichert | 0–100 |

Nie übernommen: `stress.qualifier`, HFV-Status, `lastSevenDaysAvgRestingHeartRate`, Kalorien, Körperzusammensetzung, Stockwerke, alle Rückmeldungs- und Texte.

**Regel Ruhepuls (F57):** Ein Ruhepuls wird nur gespeichert und gezeigt, wenn Garmin ihn ausdrücklich liefert (`restingHeartRate` aus dem Einzeltag, `rr:1`) oder am selben Tag gültiger Schlaf vorliegt und er nicht dem Tagesminimum gleicht (`rm`). Ohne Uhr setzt Garmin in `heartRate.restingValue` das Tagesminimum ein, oft aus einer Fahrt und nicht gleich `minValue`. Werte, die ohne Uhr aus Fahrten stammen können (Body Battery, Atmung, SpO2, Schritte, Intensitätsminuten, geladen/entladen), gelten nur an Tagen mit Stress-Tagesmittel, Schlaf oder HFV. Umsetzung: `hgGruppe` (25a) beim Lesen (`hgNorm`) und nach jedem Abruf (`hgPutz`), zusätzlich `hgRhEcht` in der Anzeige (25b).
