# F74: Caden beantwortet allgemeine Fragen zu Trainings- und Ernährungslehre

Stand 23.12.2026. Entscheidungen aus der Fragerunde mit dem Nutzer. Noch nichts gebaut.

## Ausgangslage (gelesen auf feature/f73-coach-caden)
- Themen `wissen` und `ernaehrung` gibt es schon, mit engen Grenzen: höchstens 6 Sätze und 600 Zeichen, Zahlen nur aus einer
  festen Tabelle im Prompt, zusätzliche Ausgabeprüfung in `48g-coach-wunsch.js` (WI-18 bis WI-25).
- Immer abgelehnt werden heute: Nahrungsergänzung und Koffein, Gewicht, Abnehmen, Kalorien, Übertraining.
- Gewicht, Watt pro Kilo und Hochrechnungen gehen bewusst nicht an die KI.
- Monatsbudget: 3 Mio. Tokens, harte Grenze 20 $ in der Anthropic-Konsole.

## Entscheidungen des Nutzers
1. **Tiefe:** zwei Sätze sofort sichtbar, darunter aufklappbar bis etwa 1.500 Zeichen. Vorgelesen wird nur der kurze Teil.
2. **Neue Themen:** Koffein und Supplemente, Alltagsernährung und Energie, Abnehmen und Gewicht, Übertraining und Anzeichen.
3. **Quelle:** KI plus geprüfte Faktensammlung; bei Widerspruch gilt die Sammlung. Keine Internetsuche.
4. **Persönlich:** Mengen werden auf das eigene Gewicht umgerechnet. Die App rechnet, das Gewicht geht nicht an die KI.
5. **Heikles:** Koffein auch persönlich umgerechnet, mit fester Obergrenze und Hinweis. Abnehmen, übrige Supplemente und
   Übertraining nur allgemein: keine Kalorienziele, kein Zielgewicht, keine Dosis, keine Diagnose.
6. **Unsicherheit:** antworten und die Unsicherheit benennen. Erfundene Zahlen sperrt die App.
7. **Belege:** kleine Quellenzeile, nur bei geprüften Fakten, fest aus der App.
8. **Nachfragen:** bis zu fünf bei Wissensfragen (sonst zwei wie bisher).
9. **Kosten:** 20 $ im Monat bleiben. Vor dem Hochladen messen, was eine Frage kostet.
10. **Unter 18:** keine Mengen, nichts zu Abnehmen, Koffein und Supplementen; sonst nur Grundsätze.

## Lösungsweg (Vorschlag, der planer prüft ihn)
1. **Faktensammlung** (`trainingswissenschaftler`): je Eintrag Kennung, Aussage, erlaubte Zahlen mit Einheit und Bereich, Quelle,
   Sicherheit (gut belegt, uneinig, schwach), Sperren (unter 18, krank, schwanger). Vorhandene Texte aus „Wissen“
   (`46-wissen-ernaehrung.js`) und die Tabelle im Prompt zusammenführen, damit es nur eine Quelle für Zahlen gibt.
2. **Antwortformat:** `grund` (kurz), `mehr` (lang), dazu die Kennungen der benutzten Fakten. Daraus baut die App Quellenzeile und
   Umrechnung. Die KI schreibt nie Quellen und nie auf das Gewicht hochgerechnete Zahlen.
3. **Umrechnung in der App:** nur Kohlenhydrate, Eiweiß, Trinken, Natrium, Koffein. Fehlt das Gewicht, steht der Wert je kg da,
   mit Weg zum Feld. Unter 18 keine Umrechnung.
4. **Ausgabeprüfung:** Zahlen nur aus Paket oder Faktensammlung. Fällt nur der lange Teil durch, bleibt der kurze stehen.
   Gesperrt bleiben Diagnosen, Medikamente, Kalorienziele, Dosis (außer Koffein aus der Sammlung), Doping, Training trotz
   Krankheit. Fragen, die nach Essstörung oder Warnzeichen klingen, bekommen einen festen Text der App mit Verweis auf Hilfe.
5. **Bezug zum Plan:** erst allgemein, dann höchstens ein Satz zur eigenen Woche, nur aus dem Paket.
6. **Anzeige:** kurzer Teil, „Mehr erfahren“, Quellenzeile. Hell und dunkel, 375 pt, Deutsch und Englisch.
7. **Drumherum:** Hinweis in „Wusstest du schon?“ mit Sprung ins Fragefeld, Neuigkeiten-Fenster, Datenschutztext prüfen.

## Reihenfolge
- **A Fachregeln:** Faktensammlung und Grenzen, mit Quellen.
- **B Früher Zwischenstand für den Nutzer:** 12 Beispielfragen mit Antworten als Blatt, bevor die App gebaut wird.
- **C Umsetzung, Tests, Prüfungen,** Messung der Kosten, Entscheidungsvorlage. Ein Pull Request.

## Fertig heißt
- Fester Fragenkatalog (mindestens 60 Fragen, DE und EN, davon ein Drittel heikel) mit erwartetem Ergebnis: beantwortet oder abgelehnt.
- Keine Zahl ohne Deckung durch Paket oder Sammlung; Gewicht steht in keiner Anfrage an die KI (Test).
- Kosten je Frage und mögliche Fragen im Monat gemessen und genannt.
- Schutz für unter 18 getestet. Alle bisherigen Coach-Tests grün.

## Offen und Risiken
- Tests mit der echten KI brauchen den Schlüssel bei Netlify, also die Vorschau. Lokal lassen sich nur Regeln und Filter prüfen.
- Welche Koffein-Obergrenze gilt, legt der trainingswissenschaftler mit Quelle fest.
- Nummer F74 und Versionsnummer beim Start prüfen. Beginn erst, wenn F73 (Version 277) in `main` ist, weil beides dieselben Dateien ändert.
