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
