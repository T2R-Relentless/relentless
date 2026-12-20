# F64 – Logbuch-Filter und App-Suche · Version 256

**Ergebnis:** Im Logbuch findest du ältere Fahrten über ein Suchfeld (Name, Datum, Monat wie „märz“) und einen aufklappbaren Filter nach Jahr und Monat. Oben auf „Mehr“ gibt es eine Suchleiste, die Funktionen, Einstellungen, Übungen und Wissen findet und direkt zum passenden Feld springt.
**Ansehen:** Netlify-Vorschau nach dem Hochladen · **Prüfungen:** CI offen (erst nach Push) · 1012 Tests lokal ✓ · Code ✓ · Design ✓ · Fachlich – (keine Trainingslogik)

Bilder (375 pt, je hell/dunkel, DE/EN): `claude/bilder/f64-*.png`. Am wichtigsten: `f64-b-filter-hell.png` (Filter offen, „3 von 91 Einträgen · Zurücksetzen“) und `f64-e-mehr-suche-dunkel.png` (Suche „puls“, 4 Treffer).

## Deine Entscheidungen
1. **Wo sitzt die Suche?** A: oben auf „Mehr“ (so gebaut) · B: zusätzlich eine Lupe in der Kopfzeile auf jeder Seite → **Empfehlung A**, weil die Kopfzeile bei 375 pt keinen Platz hat und „Mehr“ ohnehin der Ort zum Suchen ist.
2. **Wie viele Logbuch-Filter?** A: Suchfeld + Jahr + Monat (so gebaut, zu Art und Plan gibt es schon die Knöpfe) · B: zusätzlich Mindestdistanz und Bewertung → **Empfehlung A**, weil das zum Finden älterer Fahrten reicht und die Seite kurz bleibt.

## Worauf du in der Vorschau achten kannst
- Logbuch: „märz“ oder „28.03.“ tippen, dann unter „Filter“ ein Jahr wählen. Die Grafik oben bleibt ungefiltert.
- „Mehr“: „ftp“, „dunkel“, „reifen“, „knie“ oder auf Englisch „heart rate“ suchen und einen Treffer antippen. Er führt direkt zum Feld, das kurz markiert wird.
- Unter 18 zeigt die Suche keine Gewichts- und Mengenthemen, genau wie der Coach.

## Risiken
- F63 (Coach-Notizfeld) ändert dieselben Sammelstellen: Hinweise, Neuigkeiten, Version. Wer als Zweites auf main kommt, braucht einen kurzen Abgleich und die Version 257. Bei der Logbuch-Fahrtseite gibt es keine Überschneidung.
- Der Suchtext bleibt im Gerät. Er wird weder gespeichert noch gezählt noch gesendet (per Test geprüft).

**Freigeben:** „Ja, hochladen“ → ein Pull Request, danach „Squash and merge“ · **Ändern:** sag, was anders sein soll · **Verwerfen:** Branch bleibt liegen
