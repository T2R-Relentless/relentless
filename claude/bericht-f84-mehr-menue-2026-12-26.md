# Bericht F84 – Menü „Mehr“ nach Themen geordnet

## Eckdaten
- Branch `feature/f84-mehr-menue`, Version 291. Enthält auch Version 290 (Anzeige beim Wischen entfernt), die nicht einzeln veröffentlicht wurde.
- Grundlage: Vorschlag A, vom Nutzer gewählt („Bau A“).

- Prüfungen: `tools/check.py` ✓ · voller Lauf 1626 Tests ✓, 1 veraltete Erwartung im Titeltest angepasst und die Testgruppe wiederholt (5 ✓) · 62 Finger- und Verlaufstests ✓
- Bilder: `claude/bilder/f84-more-hell.png`, `claude/bilder/f84-settings-hell.png`

## Umsetzung
- **„Mehr“:** vier offene Gruppen (Plan, Fahrten und Geräte, Nachschlagen, App). „Extras“ entfällt. „Mein Event“, „Fitness-Checks“ und „Zyklus“ erscheinen nur bei Bedarf.
- **„Einstellungen“:** drei Gruppen (Über dich, Dein Training, App).
- **Zwei getrennte Seiten:** „Meine Pläne“ (`plans`) und „Datensicherung“ (`backup`, neu). Dateiformat und gespeicherte Daten sind unverändert.
- **Neue Namen:** Training übertragen (Export), Fahrten hochladen (Fahrten analysieren), Trainingstage und Zeit (Alltag und Planstart), Puls und Wattmesser (Herzfrequenz und Leistungsmesser), Töne und Ansagen (Übungsablauf und Töne), Sprache und Darstellung.
- Zeile, Seitentitel, Zurück-Knopf und Suche nennen denselben Namen. Die alten Namen bleiben als Suchwörter erhalten, genaue Treffer stehen oben.
- Neuigkeit 291, Hinweis `mehr`, alles auf Deutsch und Englisch.

## Nebenbei verbessert
- „Alles zurücksetzen“ zeigt die Rückfrage direkt auf der Seite „Datensicherung“. Die alte Sicherungsmeldung bleibt danach nicht mehr stehen.
- Offene Fahrt: Die Zeile „Fahrten hochladen“ sagt „Befinden zur letzten Fahrt fehlt“, statt nur rot zu werden.

## Tests
- Vergleichsstände `plan-*` und `i18n`: neue Namen, neue Seite `backup`, geteilte Planseite.
- Der Finger- und Verlaufslauf läuft nur lokal, nicht in der CI.

## Offene Punkte
- `src/js/48k-coach-antwort.js` nennt im Quelltext noch „Einstellungen → Pläne und Sicherung“ (Datei war nicht Teil des Auftrags). In der App wird der Satz über `mrCoWeg` richtig angezeigt.
- Mit mehreren Events nennt „Mehr“ das Hauptevent, die Event-Seite oben das nächste Event. Beide Zahlen stimmen, der Name steht jeweils dabei.
- Älter als F84, nicht geändert: Der Knopf „Hochladen“ je Einheit ist nur 34 px hoch. Auf „Meine Pläne“ kann „250 W“ umbrechen.
- Nicht auf einem echten iPhone geprüft.

## Veröffentlichen
- „Ja, hochladen“
