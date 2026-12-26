# Bericht F83 – Wischgeste und feststehender Zurück-Knopf

## Eckdaten
- Branch `feature/f83-wischgeste-zurueck`, Version 289, Build 20261225160922, Pull Request: https://github.com/T2R-Relentless/relentless/pull/72
- Prüfungen: `tools/check.py` ✓ (Node fehlt lokal, Syntax der App per osascript geprüft) · 1623 Tests ✓ · 62 Finger- und Verlaufstests ✓ (nur lokal, nicht in der CI)

## Umsetzung
- **Geste** (`src/js/18-navigation.js`, Präfix `zw`): vom linken Rand (bis 30 px) nach rechts, ab 80 px oder kurz und schnell ab 40 px. Ruft nur `goBack()` auf, also dasselbe Ergebnis wie der Knopf.
- **Eigene Geste nur in der installierten iPhone-App** (`navigator.standalone === true`), dort ohne Browser-Verlauf.
- **Überall sonst über den Browser-Verlauf** (Präfix `nvh`): Je Schritt entsteht ein Eintrag (nur eine Zahl, Adresse unverändert). Safaris Randgeste, die Android-Zurück-Taste und Browser-Zurück gehen dadurch einen Schritt in der App zurück. Vorher führte das aus der App heraus, in der Vorschau auf eine leere Seite. Auf Hauptseiten ohne „Zurück“ verlässt es die App wie bisher.
- **Sperren mit Hinweis:** Planung, offenes Fenster, ungespeicherte Eingabe, laufende Aufnahme. Die Seite bleibt stehen, ein kurzer Hinweis nennt den Grund.
- **Gesperrt:** ohne Zurück, in der Planung, bei offenem Fenster, in Diagrammen und waagerecht scrollbaren Tabellen, in Eingabefeldern, beim Verschieben einer Einheit, beim Bearbeiten der Startseite, während der Sprachaufnahme, bei vergrößerter Seite und bei ungespeicherten Eingaben (Gewicht, FTP, VO2max, Pulswerte, Testwerte, Kohlenhydrate).
- **Abbruch:** zweiter Finger, Zurückziehen, mehr als 1,2 s, schräg oder senkrecht.
- **Keine Anzeige beim Wischen:** Das Feld mit dem Winkel am Rand ist auf Wunsch wieder entfernt.
- **Feststehende Zeile** (`.nv-kopf`): Zurück-Knopf und Titel bleiben auf Unterseiten beim Scrollen oben stehen. Auf Hauptseiten nach einem Sprung bleibt nur der Knopf stehen. Die Höhe wird gemessen, Sprungziele und die Summenleiste beim Kohlenhydrat-Laden richten sich danach.
- **Titel:** saubere Trennstellen („Ernährungs-strategie“), höchstens zwei Zeilen, mindestens 14 px bei normaler Schrift.
- Neuigkeiten 289, Hinweis `nvw` (iPhone, App und Safari), Suche, Englisch.

## Tests
- Neu: 17 Finger-Tests mit echten Berührungen in Chrome, dazu Tests in `tests/navigation.test.js`.
- Neu zur feststehenden Zeile: fünf Tests (App und Browser, alle Unterseitentitel, Sprungziele, Update-Hinweis, Druck).
- Entfernung der Anzeige beim Wischen: eigene Fehlerkorrektur, Version 290 (289 war schon veröffentlicht).
- Vergleichsstände `plan-*`: Versions- und Build-Zeile der Einstellungen, das Zeichen „‹“ (jetzt SVG) und weiche Trennzeichen in sechs Titeln.

## Abweichungen vom Auftrag
- Browser-Verlauf nachträglich ergänzt, nach dem Befund „leere Seite“ in der Vorschau. Er wirkt auch auf Android und am Computer.

## Offene Fragen und Vorschläge
- **Update-Hinweis im Dunkelmodus** (älter als F83, nicht geändert): Text schlecht lesbar (Kontrast etwa 1,9:1), „Neu laden“ nur 34 px hoch.
- **Nicht geprüft:** echtes iPhone und Bildschirmtastatur. Der iPhone-Simulator war nicht freigegeben. Offen ist, ob der Wisch dort das Scrollen sauber anhält und das normale Scrollen flüssig bleibt.
- Der Zurück-Knopf verwirft ungespeicherte Eingaben weiterhin ohne Rückfrage, wie bisher.

## Zum Ansehen und Veröffentlichen
- Vorschau: Netlify-Adresse nach dem Pull Request. Zum Testen der Geste muss die Vorschau zum Home-Bildschirm hinzugefügt werden.
- Veröffentlichen: „Ja, hochladen“
