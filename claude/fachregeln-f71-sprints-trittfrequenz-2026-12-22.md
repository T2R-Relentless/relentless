# Fachregeln – Sprints und Trittfrequenz als Abschnitte (Trainingswissenschaftler, 22.12.2026)

## Fachliche Regeln (Auftrag A)

**1. Freigabe: Ja für beide Einheiten**, mit den Auflagen unten. Der Vorschlag trägt; fünf Punkte habe ich ergänzt: kein `x.iv`, Sprints ohne Wattziel, Mindestbreite, Soll-Ist weiter gegen den gleichmäßigen Block, Schutz vor falschem „zu schnell“.
- Sprints: gut belegt, dass Sprints in lockeren Fahrten die Sprintleistung verbessern [1], aber mit 30-Sek.-Sprints und nur 16 Elitefahrern. 2×3×10 Sek. ist eine konservative Übertragung (Erfahrungswert).
- Trittfrequenz: als Abwechslung und Gewöhnung vertretbar, Leistungsvorteil nicht belegt [2][3].

**2. und 3. Exakte Abschnitte** (m = Minuten der Einheit)

| Einheit | Abschnitt | Dauer | % FTP | U/min |
|---|---|---|---|---|
| Sprints | Zone 2 vorweg | 15 Min. (m < 60), sonst 20 Min. | 56–75 | 85–95 |
| | Serie 1: 3 Sprints | je 10 Sek. | maximal, kein Wattziel | 110–130 |
| | dazwischen (2×) | je 3 Min. | 40–55 | frei |
| | zwischen den Serien | 10 Min. | 56–75 | 85–95 |
| | Serie 2 | wie Serie 1 | wie Serie 1 | wie Serie 1 |
| | Rest Zone 2 | m − Vorlauf − 23 Min. | 56–75 | 85–95 |
| Trittfrequenz | Zone 2 vorweg | 15 Min. (m < 60), sonst 20 Min. | 56–75 | 85–95 |
| | 5 Blöcke | je 2 Min. | 56–75 (gleich) | 105–115 |
| | dazwischen (4×) | je 3 Min. | 56–75 | 85–95 |
| | Rest Zone 2 | m − Vorlauf − 22 Min. | 56–75 | 85–95 |

Rest in Min. bei 45 / 60 / 90 / 120 / 180: Sprints 7 / 17 / 47 / 77 / 137, Trittfrequenz 8 / 18 / 48 / 78 / 138. Längere Fahrten verlängern nur den Rest, nie die Zahl der Sprints oder Blöcke. Der Generator plant Grundlage bis 120 Min.; 180 nur nach Verlängerung.
- Vorlauf 15 bzw. 20 Min.: Erfahrungswert, früh in der Fahrt wegen „nie müde sprinten“.
- 3 Min. Pause: plausibel. Der Kreatinphosphat-Speicher füllt sich nach 30-Sek.-Sprints mit rund 57 Sek. Halbwertszeit [4]. Lockeres Weitertreten ist günstig [5].
- 110–130 U/min: plausibel, nahe am Optimum für Spitzenleistung bei Bahnsprintern [6, Bereich nur aus Sekundärquelle].

**Prüfbare Regeln** (B = blockierend, W = wichtig, H = Hinweis)
- R1 (B): Die Abschnitte entstehen nur für Anzeige und Export. Die Einheit bekommt kein `x.iv`, `t` bleibt `base`. Sonst greifen Intervall-Bewertung, Pendel-Aufteilung, Kürzung und Variantenwahl falsch.
- R2 (B): Die Summe der Abschnitte ist exakt m × 60 Sek.; `x.m` und `tss(x)` sind vorher und nachher identisch.
- R3 (B): `tssSegs` bleibt unverändert. Gerechnet für 90 Min.: flach 64 TSS, mit Sprints bei 200 % in dieser Formel 88, weil ihr die 30-Sek.-Glättung fehlt. Mit Glättung sind es real etwa 71 (Sprints bei 250 %).
- R4 (B): Anzeige der Sprints „maximal, ohne Wattziel“, nie „150 %“ oder Watt. Ein Wattziel würde bremsen und im ERG-Modus der Rolle stören.
- R5 (W): Zeichenhöhe fest 150 % FTP, Farbe Z6, `lo`/`hi` nicht über 150. Der Wochenmaßstab schrumpft erst über 169 % (`WT_HMAX`/`WT_PY` = 44/0,26), die übrigen Profile bleiben also gleich hoch.
- R6 (W): In der Wochenansicht (`minW:0`) ist ein 10-Sek.-Block unter 1 px breit und damit unsichtbar. Nur für diese Einheit eine Mindestbreite von etwa 1,5 px setzen, Gesamtbreite unverändert.
- R7 (W): Trittfrequenzblöcke behalten Höhe und Zonenfarbe. Kennzeichen ist ein schmaler Streifen (mindestens 2 px) an der Oberkante, in Tageskarte und Woche, mit Legende „Streifen: schnell treten“. Höhere Balken wären falsch.
- R8 (W): Antippen und VoiceOver nennen je Abschnitt Dauer, Ziel und Trittfrequenz. Beispiel: „2 Serien mit je 3 Sprints über 10 Sekunden, maximal“.

**4. TSS, Zonen, Soll-Ist**
- R9: Die Einheit zählt weiter als locker (Verteilung locker/hart, Wochenregeln, harte Tage hintereinander).
- R10: Die geplante Zonenleiste darf sich ändern: 1 Min. Z6, 12 Min. Z1, Rest Z2. Bei Trittfrequenz bleibt alles Z2.
- R11 (W): `mfZoneSim` rechnet weiter mit dem gleichmäßigen Block. Sonst zählt lockeres Durchfahren als Abweichung (bei 60 Min. 12 Min. Z1).
- R12 (W, bestehender Fehler): `exeEval` (13-fahrt-bewertung.js, Zweig `steady`) meldet „zu schnell“, wenn die Normalized Power über 78,75 % FTP liegt. Mit Sprints bei 400 % FTP ergeben sich 89 % (45 Min.), 84 % (60 Min.), 80 % (90 Min.), also ein falsches Urteil trotz richtiger Fahrt. Für die Sprint-Einheit nur den Zeitanteil über dem Limit (> 20 %; Simulation höchstens 8 %) und die Durchschnittsleistung ohne Sekunden über 120 % FTP werten.
- R13: Keine Bewertung „x von 6 Sprints“ und kein Tadel für ausgelassene Sprints. Die gefahrene TSS bleibt wie gemessen.

**5. Wann die Abschnitte entfallen**

| Fall | Regel |
|---|---|
| Befinden „müde“, Check-in oder Bewertung „reduziert“ | Sprints entfallen (B), Trittfrequenzblöcke auch. Name und Text werden „Grundlage Z2 (kürzer)“ bzw. „(reduziert)“. Alte Stände mit Zusatz „(kürzer)“, „(reduziert)“, „(locker)“ gleichmäßig zeichnen. |
| Nur aus Zeitgründen gekürzt | Ab 45 Min. bleiben sie; unter 45 Min. entfallen sie, Name und Text „Grundlage Z2“. Keine halben Abläufe. |
| Entlastungswoche, Tapering, unter 45 Min. | Der Generator wählt schon „Grundlage Z2“ (Zeile 350). |
| FTP nur geschätzt | Sprints entfallen teils schon (06-fitness-checks.js:196), so lassen. |
| Wiedereinstieg nach Pause (`reE`) | Heute nicht ausgeschlossen. Sprints dort durch „Grundlage Z2“ ersetzen (W, Expertenmeinung). |
| Hin- und Rückweg | Beide Teile gleichmäßig, keine Sprints im Berufsverkehr. Heute bleiben Name und „Sprints 110–130“ stehen: auf „Grundlage Z2“, 85–95 U/min setzen (W). |
| Ohne Leistungsmesser | Abschnitte bleiben. Sprints „maximal, nach Gefühl“ ohne Puls. Trittfrequenzblöcke mit Hinweis „Puls darf etwas steigen, das Gefühl bleibt locker“ [7]. |

**Export**
- R14 (B): .fit: Sprint 10 Sek. mit offenem Ziel (Zieltyp `open` = 2), Name „Sprint maximal“. Pausen 40–55 %, Zone 2 mit 56–75 %. .zwo: `FreeRide` 10 Sek.
- R15 (W): Trittfrequenz in den Schrittnamen („TF 105-115“, „TF 85-95“), Leistung bleibt Hauptziel. Ein zweites Ziel für die Trittfrequenz zeigen laut Garmin-Forum nicht alle Edge-Modelle; nur nach Prüfung am offiziellen FIT-Profil.

**6. Weitere Einheiten, deren Ablauf nur im Text steht**

| Datei:Zeile | Einheit | Empfehlung |
|---|---|---|
| 05:259, 05:284 | Sweet Spot „Trittwechsel“ | Ja: Blöcke 85–95 / 65–75 / 100–105 U/min je Block statt eines Sammeltexts; niedrig und hoch unterscheidbar markieren |
| 05:259, 05:283, 39:`sst-cad` | Kraftausdauer 60–70 U/min | Ja: Wert nur an den Intervallen, Streifen „langsam treten“ |
| 05:255, 39:62–63 | Over-Under bzw. Schwelle mit Antritten | Ja: 100–110 im Antritt, 85–95 dazwischen, nur als Angabe |
| 39:`base-cad` | „Grundlage, mit Trittfrequenz“, auch als Long Ride | Ja, gleicher Ablauf wie oben; nicht bei `fin` oder `hi` über 76 |
| 39:`base-split` | „Grundlage, mit Einteilung“ | Ja: in `WK_SPLIT` aufnehmen (56–65, 65–75) |
| 05:346, 05:320–321 | Ruhiger Einstieg, negativer Split | Schon dargestellt |
| 05:321, 05:345, 05:348 | Wellig, Verpflegung, Fahrtechnik, neue Strecke | Nein, geländeabhängig oder ohne festen Ablauf |
| 05:4, 39:`rec-spin` | Rekom | Nein, gleichmäßig |
| 05:399, 08-zwischenevents:21 | Aktivierung 3×1 Min. | Siehe Entscheidung 1 |
| 05:307 | Long Ride mit Gruppentempo 3×15 Min. | Später: heute ein Sammelblock „Tempo“ |
| 05:307 | Long Ride mit Anstiegen, wellig, Rampen | Nein, hängt vom Gelände ab |
| 05:313–315 | Hartes Finale | H: Text sagt „dann ausrollen“, die Grafik endet im letzten Intervall |

**7. Wortlaut** (alte Texte in `en.json` behalten, da in laufenden Plänen gespeichert)
- Sprints, Text: „Zone 2, nach 15 bis 20 Min. 2 Serien mit je 3 Sprints über 10 Sek. aus dem Rollen: maximal, ohne Wattziel. Zwischen den Sprints 3 Min. ganz locker, zwischen den Serien 10 Min. Zone 2. Nur auf freier, sicherer Strecke. Bei müden Beinen lass die Sprints weg.“
- Sprints, Tipp (bisher zu sicher formuliert): „Kurze Sprints können die Spritzigkeit erhalten und machen die Fahrt kaum anstrengender.“
- Trittfrequenz, Text: „Zone 2, nach 15 bis 20 Min. 5×2 Min. mit 105–115 U/min bei gleicher Leistung, dazwischen 3 Min. mit 85–95 U/min. Oberkörper ruhig. Wenn du im Sattel hüpfst, tritt etwas langsamer.“
- Trittfrequenz, Tipp („ökonomischer Tritt“ ist nicht gesichert): „So gewöhnst du dich an schnelles Treten. Ein direkter Leistungsvorteil ist nicht belegt.“
- Trittfrequenz-Zeile (05:349): „85–95 U/min, Blöcke 105–115“.

**Quellen**
[1] Almquist 2020, Front Physiol 11:1000, 10.3389/fphys.2020.01000 (90 Min., 3×3×30 Sek., 4 Min. aktive Pause; Sprint +4 % gegen −4 %)
[2] Hansen & Rønnestad 2017, pubmed 28095074 (nur niedrige Trittfrequenz: kein starker Beleg)
[3] Whitty 2016, pubmed 27175601 (hohe Trittfrequenz: Wirkungsgrad bei 90 und 110 U/min leicht besser; Zeitfahren verbesserte sich mit niedriger stärker)
[4] Bogdanis 1995, pubmed 7714837
[5] Bogdanis 1996, 10.1007/s004210050100
[6] Dorel 2005, 10.1055/s-2004-830493
[7] Stebbins 2014, J Sports Sci Med 13:114 (Wirkungsgrad bei 100 U/min niedriger als bei 80)
Außer [1] nur Zusammenfassungen und Suchauszüge gelesen.

## Entscheidungen für den Nutzer
1. **Aktivierung vor dem Event (3×1 Min. bei 106–110 %) auch darstellen?** A) Ja, bei gleicher Dauer und TSS (**Empfehlung**). 30 Min.: 12 Min. locker, 3×1 Min. mit 3 Min. Pause, 9 Min. locker. 40 Min.: 20 / 3×1 / 11, dort 105–110 %. Den Text dann von „30 Min. locker, dazu“ auf „30 Min., darin“ ändern (bei 40 Min. entsprechend). B) Später als eigene Aufgabe. C) Nur Text lassen.
2. **Sprints in Wiedereinstiegswochen weglassen?** A) Ja, nur leichter, nie härter (**Empfehlung**). B) Wie bisher. A ändert den Generator, laufende Pläne nur nach den üblichen Regeln für Entlastungen.

## Offene Risiken
- Nicht geprüft: Verhalten von Edge und Rolle beim offenen 10-Sek.-Schritt (ERG-Modus). Vor Freigabe an einem Gerät testen.
- TSS der Sprint-Einheit bleibt bewusst etwas zu niedrig (real etwa +6 bis 7 TSS bei Sprints um 250 % FTP, bei sehr starken Sprintern mehr).
- Audit-Bericht vom 12.11.2026 nennt für Almquist 2020 die falsche Zeitschrift (Eur J Appl Physiol); richtig ist [1]. Inhaltlich kein Widerspruch zum Audit.
- Die Zahlen zu R3 und R12 stammen aus einer eigenen Rechnung mit idealen Rechteck-Sprints, nicht aus App-Tests. Bei der Abnahme mit `exeEval` nachprüfen.
