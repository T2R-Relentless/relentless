# F87 – Caden: passgenaue Befunde statt Floskeln · Plan · 26.12.2026 (Stand origin/main, Version 291)

Einbau vom Nutzer freigegeben („Ja einbauen“, nach Beispieltexten und Bildern); Hochladen noch nicht. Schwellen legt der Trainingswissenschaftler in Schritt 1 fest.

## Ursache
`coReport` (48c) wählt Sätze nur nach Grundfitness (28 Tage), Erholungsphase und Formstufe. „Weniger Training“ und „frischere Beine“ werden nicht geprüft. In der Erholungsphase gibt es nur 2 Varianten im täglichen Wechsel. Nutzer: „Stimmt, sagt aber nichts“.

## Entscheidungen des Nutzers (Grill-Runden 26.12.2026)
- Themen: letzte Fahrten, Weg zum Event, Erholung heute, Stärken und Schwächen.
- Befund = Aussage, Zahl, Folge. Kritik klar mit Ausweg, ohne Vorwurf.
- Bis zu drei, oben auf der Karte; Warnungen gehen vor. Mit „Deine Fahrt“ höchstens ein Befund, anderes Thema.
- Derselbe Befund höchstens einmal pro Woche (Warnungen ausgenommen). Ohne Befund ein Tipp passend zur Trainingsphase.
- Die App formuliert (ohne KI). „Erklär mir das“ fragt Caden, zählt zu den 100.
- Ein Ton für Befunde; Tonart wirkt weiter auf Begrüßung und Spruch.

## Befunde
| Nr. | Thema | Befund | Quelle | Mindestdaten |
|---|---|---|---|---|
| 1 | Fahrten | Intervalle im Ziel, letzte harte Einheiten | `S.p.exe[].iv` | 2–3 Einheiten, Watt |
| 2 | Fahrten | Lockere Fahrten zu hart | `verdict` | 3 lockere, Watt oder Puls |
| 3 | Fahrten | Puls bei gleicher Leistung niedriger | `coHrRides/Fit/Dev` (48j), Richtung neu | 5 Fahrten in 42 Tagen, Watt + Puls |
| 4 | Fahrten | Entkopplung oder Effizienz verändert | `ekFahrten`, `efTrend` (19) | 2 bzw. 4 Fahrten ab 60 Min., Watt + Puls |
| 5 | Event | Prognose gegen nötige FTP (als Schätzung) | `planCheck`, `egNeed` | eigene Zielzeit, FTP nicht geschätzt |
| 6 | Event | Planerfüllung 28 Tage | `coErf` | 6 Einheiten |
| 7 | Event | Schlüsseleinheiten gefahren/verpasst | `coPosKonst`, `coAt` | 2 volle Wochen |
| 8 | Event | Längste Fahrt gegen Eventdauer | `rideAll`, `evCheck` | Strecke, ab etwa 12 Wochen vorher |
| 9 | Event | Grundfitness und Stunden gesunken | `pk.form`, `coFsUmfang` | 126 Datentage |
| 10 | Erholung | Schlaf, HFV, Ruhepuls gegen üblich | `hgHeute`, sonst `morStat` | 14 Nächte mit Zustimmung bzw. 7 Handwerte |
| 11 | Stärken | Neuer Bestwert | `mmPr` | frühere Fahrt, Watt |
| 12 | Stärken | FTP alt oder verändert | `psFtpAlt`, `ftpH` | Watt |
| 13 | Stärken | Ermüdungsresistenz | `durab`, `duLage` | harte Abschnitte nach Vorbelastung, Watt |
| 14 | Stärken | VO2max-Trend | `vo2rChg`, nur gesichert | je 3 Fahrten, gemessene HFmax, Watt + Puls |

Nicht möglich: Vergleich gleicher Strecken, „frische Beine“ messen, Puls je Intervall, Entkopplung gegen „vor 3 Monaten“ (Daten nur 42 Tage).

## Umsetzung
- Neue Datei `48s-coach-befund.js` (Präfix `cbf`), Speicher `S.coach.bef`; Auswahl bleibt am Tag gleich.
- Rang: neues Ereignis, Abweichung mit Handlungsbedarf, Weg zum Event, Dauerzustand (höchstens einer). Je Thema höchstens einer; 3 und 4 schließen sich aus.
- Sperre: ruhiger Modus, R0–R3, VL4, Puls-Hinweis, Eventtag.
- Karte: Trend- und Formsatz entfallen (`rep.mehrI`). `coReport`/`cap` bleiben für Steckbrief und KI unverändert. `coPosUi` und `coDaAuTeile` ohne Dopplung.
- „Erklär mir das“ über `coWuSend`, Zahlen nur mit `coFitOk`. Bei Nr. 10 nur lokale Erklärung.
- Befunde nie im KI-Paket, in Push oder im Verlauf.

## Schritte (ein PR, Branch `feature/f87-caden-befunde`)
1. Trainingswissenschaftler: Schwellen, Folgen, Texte.
2. Entwickler: Rechenteil, deutsche Texte.
3. Simulation über 28 Tage, mit und ohne Wattmesser.
4. Zwischenstand: Texte über 14 Tage und drei Bilder. Weiter erst nach Ja.
5. Karte, Englisch, DYK, WN_DATA, Version; erst nach Merge von F85/F86 (gemeinsame Dateien).
6. Tests, Code-, Design- und Fachprüfung. Höchstens 2 Korrekturrunden.

## Offen
- Fahrttag: Die Auswertung steht auch am Folgetag. Vorschlag: „nur ein Befund“ gilt, solange sie oben steht; unter „Mehr“ gerutscht, wieder bis zu drei.

## Entscheidungen nach dem Zwischenstand („Ja einbauen“)
1. Befunde stehen über der Frage „Wie fühlst du dich?“, Frage und Antwortkacheln bleiben zusammen.
2. Der Vergleich mit der letzten ähnlichen Fahrt (`vgl`) darf auch neben „Deine Fahrt“ stehen (Ausnahme von „anderes Thema“).
3. Ermüdungsresistenz entfällt bei Caden, die Seite bleibt.
4. Vergleiche ohne klare Aussage entfallen (`vgl.iv` bei verschiedener Intervallzahl).
