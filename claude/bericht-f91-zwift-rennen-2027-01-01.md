# Bericht F91: Zwift-Rennen im Trainingsplan (Schritt 1)

Stand: 01.01.2027 · Branch `feature/f91-zwift-rennen` · Version 306 (Build 20270101173100, `relentless-v143`) · lokal committet, nicht hochgeladen.

## Was gebaut wurde
- Zwift-Rennen als Baustein neben dem Straßenziel: einmalig oder als Serie mit festem Wochentag („Saison und Events“), spontan über „Einheit anpassen“ → „Zwift-Rennen“.
- Ein Rennen ersetzt eine harte Einheit der Woche (nie zusätzlich geplant). Die ersetzte Einheit wird Grundlage oder Ruhetag; Abstand zu anderen harten Tagen bleibt.
- Die App rät ab und lässt entscheiden (keine Sperre): krank, Hauptevent nah, Tapering, Entlastungswoche, Wiedereinstieg, keine harte Einheit in der Woche, Fitness-Check ohne Platz, harter Vortag, ein harter Tag mehr, ein Ruhetag weniger, Long-Ride-/Block-Tag, zweites Rennen, Woche deutlich härter, 8 Rennwochen in Folge.
- Belastung der Renneinheit: 15 Min. Einfahren + Rennen (15–90 Min.) + 10 Min. Ausfahren.
- Laufende Pläne ändern sich nur über einen Vorschlag mit Wochenvergleich und Zustimmung; Rückgängig stellt den Plan bytegleich her.
- Hinweis in „Wusstest du schon?“ mit Anker, Neuigkeiten-Eintrag 306, Suche, Deutsch und Englisch.
- Planprüfung „Passt der Plan noch?“ (Version 304): Wochen mit Zwift-Rennen werden normal bewertet, echte Eventwochen bleiben ausgenommen.
- Datenschutz: Im KI-Paket ist nur das Kennzeichen „indoor“ neu; Gewicht, W/kg und Zwift-Kategorie stehen nie darin.

## Prüfungen
- `check.py --gegen origin/main`: bestanden (Syntaxprüfung lokal übersprungen, Node fehlt; erster Node-Lauf ist die CI).
- Browser-Tests: 1.939 bestanden, 0 fehlgeschlagen (in fünf Teilen); Finger-Tests 62/62. Neue Datei `tests/zwift-rennen.test.js` mit 68 Tests, ohne feste Wartezeiten.
- Vergleichsstände: nur Versionszeile, Untertitel „Einheit anpassen“ und Abschnitt „Zwift-Rennen“; die Pläne selbst sind gleich `main`.
- Fachabnahme (Trainingswissenschaftler): freigegeben. Sweep über 17 Profile: kein harter Tag im Abstand; mehr harte Tage, weniger Ruhetage, mehr als +10 % Belastung und entfallener Fitness-Check nur mit Abraten-Hinweis.
- Code-Prüfung: drei Korrekturrunden plus zwei gezielte Nachbesserungen zur laufenden Rennwoche. Die letzte Nachbesserung (`zwrSteht`/`zwrWoche`) ist mit dem Prüfskript des Code-Prüfers und neuen Tests belegt, aber nicht noch einmal unabhängig gegengelesen.
- Design-Prüfung: nach Runde 2 umgesetzt; die späteren Textänderungen (Kasten Fitness-Check) nur vom Entwickler angesehen.

## Bekannte Risiken
1. Rennbelastung beruht auf Praxiswerten, nicht auf Studien.
2. Wer in einer Serie jede Check-Woche „Trotzdem fahren“ wählt, fährt keinen Fitness-Check (Pendler Mo/Fr/Sa-Serie, ab 50 Do-Serie). Späterer Schritt: Rennen in Check-Wochen standardmäßig nicht einplanen.
3. Werden die Plan-Einstellungen mitten in einer Rennwoche neu berechnet (`replanCyc`), kann die laufende Woche umgebaut werden (drei statt zwei harte Einheiten). Gleiches gilt für ein zweites neues Rennen in einer Woche mit schon eingeplantem Rennen (falscher Hinweis „Gestern war schon hart“).
4. Pendler, Rennen am Montag direkt nach einer Check-Woche: Die Vorwoche wird bis zu 30 % härter, sichtbar nur im Wochenvergleich des Vorschlags.
5. Ein Ruhetag weniger ohne Hinweis, solange das Minimum hält; Check kann auf den Tag vor dem Long Ride rücken.
6. Kraft liegt häufiger am Renntag oder am Long-Ride-Tag (gleiches Muster wie bei harten Einheiten bisher).
7. Ab 50 mit kurzen Rennen unter der Woche: Woche wiederholt 20–26 % unter Plan. Blockwoche mit Mittwochsrennen verliert beide harten Einheiten.
8. Long Ride von Hand verschoben und Rennen am alten Long-Ride-Tag: Rennen fehlt ohne Hinweis.
9. Abraten-Kästen erscheinen nur in der laufenden Woche und auf „Heute“.
10. Nicht geprüft: echtes iPhone, echte Zwift-Fahrt. Die Erkennung gefahrener Rennen ist Schritt 2.

## Bilder
`claude/bilder/zwift-*.png` (hell, dunkel, Englisch), u. a. `zwift-eingabe-serie`, `zwift-woche`, `zwift-heute-renntag`, `zwift-rat-check`, `zwift-longtag`, `zwift-neuigkeiten`.
