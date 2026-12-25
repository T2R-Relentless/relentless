# Bericht F83 – Wischgeste und feststehender Zurück-Knopf

## Eckdaten
- Branch `feature/f83-wischgeste-zurueck`, Version 289, Build 20261225124145, Pull Request: noch keiner
- Prüfungen: `tools/check.py` ✓ (Node fehlt lokal, Syntax der App per osascript geprüft) · 1617 Tests ✓ · 22 Finger-Tests ✓

## Umsetzung
- **Geste** (`src/js/18-navigation.js`, Präfix `zw`): vom linken Rand (bis 30 px) nach rechts, ab 80 px oder kurz und schnell ab 40 px. Ruft nur `goBack()` auf, also dasselbe Ergebnis wie der Knopf.
- **Nur in der installierten iPhone-App** (`navigator.standalone === true`). In Safari und auf Android wird nichts angemeldet, dort gehört der Rand dem System. Kein pushState, damit auf dem iPhone keine zweite Geste entsteht.
- **Gesperrt:** ohne Zurück, in der Planung, bei offenem Fenster, in Diagrammen und waagerecht scrollbaren Tabellen, in Eingabefeldern, beim Verschieben einer Einheit, beim Bearbeiten der Startseite, während der Sprachaufnahme, bei vergrößerter Seite und bei ungespeicherten Eingaben (Gewicht, FTP, VO2max, Pulswerte, Testwerte, Kohlenhydrate).
- **Abbruch:** zweiter Finger, Zurückziehen, mehr als 1,2 s, schräg oder senkrecht.
- **Anzeige:** eckiges Feld am Rand, der Winkel wird weiß, sobald Loslassen zurückführt. Ohne Übergang bei „Bewegung reduzieren“.
- **Feststehende Zeile** (`.nv-kopf`): Zurück-Knopf und Titel bleiben auf Unterseiten beim Scrollen oben stehen. Auf Hauptseiten nach einem Sprung bleibt nur der Knopf stehen. Die Höhe wird gemessen, Sprungziele und die Summenleiste beim Kohlenhydrat-Laden richten sich danach.
- **Titel:** saubere Trennstellen („Ernährungs-strategie“), höchstens zwei Zeilen, mindestens 14 px bei normaler Schrift.
- Neuigkeiten 289, Hinweis `nvw` (nur in der installierten iPhone-App), Suche, Englisch.

## Tests
- Neu: 17 Finger-Tests mit echten Berührungen in Chrome, dazu Tests in `tests/navigation.test.js`.
- Neu zur feststehenden Zeile: fünf Tests (App und Browser, alle Unterseitentitel, Sprungziele, Update-Hinweis, Druck).
- Vergleichsstände `plan-*`: Versions- und Build-Zeile der Einstellungen, das Zeichen „‹“ (jetzt SVG) und weiche Trennzeichen in sechs Titeln.

## Abweichungen vom Auftrag
- `pushState`/`popstate` für die Android-Zurück-Taste ist nicht enthalten. Das wäre eine eigene Aufgabe.

## Offene Fragen und Vorschläge
- **Update-Hinweis im Dunkelmodus** (älter als F83, nicht geändert): Text schlecht lesbar (Kontrast etwa 1,9:1), „Neu laden“ nur 34 px hoch.
- **Nicht geprüft:** echtes iPhone und Bildschirmtastatur. Der iPhone-Simulator war nicht freigegeben. Offen ist, ob der Wisch dort das Scrollen sauber anhält und das normale Scrollen flüssig bleibt.
- Der Zurück-Knopf verwirft ungespeicherte Eingaben weiterhin ohne Rückfrage, wie bisher.

## Zum Ansehen und Veröffentlichen
- Vorschau: Netlify-Adresse nach dem Pull Request. Zum Testen der Geste muss die Vorschau zum Home-Bildschirm hinzugefügt werden.
- Veröffentlichen: „Ja, hochladen“
