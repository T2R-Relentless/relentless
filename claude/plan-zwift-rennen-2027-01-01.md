# Strategie: Zwift-Rennen im Trainingsplan (Stand 01.01.2027)

Noch nichts umgesetzt. Grundlage: Planer und Trainingswissenschaftler, Code-Stand Version 303.

## Entscheidungen des Besitzers
1. Regelmäßige Rennen mit festem Wochentag (Serie) und spontane Rennen.
2. Das Rennen ersetzt eine harte Einheit, es kommt nicht zusätzlich.
3. Passt es nicht zur Phase, rät die App ab und lässt entscheiden. Keine Sperre.
4. Erster Schritt: nur Bausteine neben dem Straßenziel, kein Hauptziel „Rennserie“.
5. Geplante Rennen berücksichtigen und gefahrene erkennen. Anpassungen nur mit Zustimmung.

## Weg
Zwift-Rennen wird eine neue Art der vorhandenen C-Rennen (`kind:'zw'` in `p.subs`, Art in `EV_KIND`).
Damit laufen Eingabe, Vorschlag mit Wochenvergleich, Rückgängig, Saisonliste, Belastungsprüfung und Caden schon mit.
Eine Serie (`p.zwSer=[{id,wd,min,from,to}]`) wird als einzelne Einträge mit Serien-ID ausgeschrieben und in Listen zusammengefasst.
Verworfen: Rennen als Variante einer Einheit (kein Datum, Belastung passt nicht); eigener Baustein im Generator (ändert alle Vergleichsstände, erst bei einem späteren Hauptziel „Rennserie“).

## Fachliche Regeln
- **Belastung** (Praxiswerte, dünn belegt): 15 Min. Einfahren + Rennen + 10 Min. Ausfahren. Rennteil IF 1,00 bei 20–30 Min., 0,97 bei 40, 0,93 bei 60.
- **Ersatz:** Kriterium, Punkte-, Scratchrennen und Mannschaftszeitfahren ersetzen die VO2max-Einheit. Bergrennen und Einzelzeitfahren ersetzen Schwelle, sonst Sweet Spot. Nie ersetzt: Long Ride, Grundlage, Rekom, Fitness-Check, Kraft. Die für das Straßenziel spezifischste Einheit bleibt.
- **Anzahl und Abstand:** höchstens ein Rennen je Woche, ein zweites nur mit Abraten. Kein harter Tag direkt davor oder danach, ab 50 Jahren zwei lockere Tage. Tag danach Rekom, Ruhe oder Zone 2 bis 75 Min.
- **Phasen:** Aufbau und Spitze sinnvoll. Grundlage mit Einschränkung (ersetzt Sweet Spot). Frühes Tapering höchstens 30 Min. Abraten in den letzten 6 Tagen vor dem A-Event, in der Regenerationswoche und 7 Tage nach „krank“.
- **Serie:** Der Renntag ist der Anker der Woche. Hinweis auf eine rennfreie Woche nach 8 Rennwochen in Folge. Ende spätestens mit Tapering-Beginn.
- **Erkennung:** Rollenfahrt, 15–90 Min. Sicher bei Namenstreffer (Race, Rennen, ZRL, WTRL, TTT, Crit). Sonst nur Verdacht aus dem Leistungsverlauf, dann nachfragen. Danach Vorschlag: nächste offene harte Einheit wird Zone 2.
- **Rolle:** fester Hinweis Ventilator, kühler Raum, Trinken. Rennen aus Puls-Auswertungen ausschließen. FTP aus Rennen nur als Vorschlag.
- **Datenschutz:** Gewicht, W/kg und Zwift-Kategorie nie an die KI.

## Lücken im bestehenden Code (müssen mit)
- `08-zwischenevents.js:19`: ersetzt nur die Einheit am Datum, keine harte an einem anderen Tag.
- `08-zwischenevents.js:4`: Dauer aus km, es fehlt ein Minutenfeld; Texte passen nicht.
- `08-belastung.js`: Belastung kurzer Rennen zu niedrig.
- `13-fahrt-bewertung.js:182–191, 254`: Rennen am Tag geplanter Intervalle wird als verfehlt gewertet und kürzt die nächste harte Einheit.
- `30-seitenstruktur.js:438–451`: Vorschlag nur, wenn die harte Einheit am Folgetag liegt.
- `37-einheit-verschieben.js:15`: Rennen gesperrt, ein spontanes Rennen muss absagbar sein.
- `06-hitze.js:9–10`: Hinweis hängt an der Außentemperatur.
- Pläne ohne Eventziel: `subsInWeek` liefert ohne Eventdatum nichts.

## Schritte
1. Probebilder ohne Logik: Eingabe (einmalig und Serie) und Woche mit Abraten-Hinweis, hell und dunkel. Zwischenstand für den Besitzer.
2. **PR 1:** Art, Minutenfeld, Serie, Ersatzregel, Phasenhinweise, Knopf „Stattdessen Zwift-Rennen“ an der harten Einheit, Bewertung, Texte DE/EN, Hinweis, Neuigkeiten, Caden-Wissen, Tests.
3. **PR 2:** Erkennung gefahrener Rennen und Vorschlag für die Woche.

## Risiken
- Rennprofil sind Praxiswerte, nach dem Start an echten Fahrten prüfen.
- Virtuelle Leistung ohne Wattmesser ist nicht erkennbar.
- Kommt der Fahrtname über Garmin nicht an, bleibt nur der Leistungsverlauf mit Fehlalarmen.
- Eine Dauerserie ersetzt gestufte Intervalle, die Steigerung fehlt.

## Offene Entscheidungen (mit Empfehlung)
1. Grundlagenphase: Rennen erlauben mit Einschränkung statt abraten.
2. Zweites Rennen je Woche: nie vorschlagen, mit Abraten erlauben.
3. Serie: Hinweis nach 8 Rennwochen.
4. Erkennung: bei Namenstreffer direkt markieren, sonst fragen.
5. Zwei PRs statt einem.
