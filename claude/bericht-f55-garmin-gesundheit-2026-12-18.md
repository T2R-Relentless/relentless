# Bericht F55 – Nachtwerte aus Garmin (Gesundheitsseite)

## Eckdaten
- Branch `feature/garmin-gesundheit` (Worktree `Relentless-garmin`), Stand e7a9622, nicht hochgeladen, kein Pull Request
- Version 245, Build 20261217234605, Service Worker relentless-v82
- Prüfungen: `tools/check.py --gegen origin/main` ✓ · `tools/test.py` ✓ (884 bestanden, 0 fehlgeschlagen)
- Nicht gelaufen: `node tools/test.mjs` und die Node-Syntaxprüfung (Node fehlt lokal, läuft erst in der CI)
- Abnahmen: Code freigabefähig · Design D1–D13 behoben, N1–N7 umgesetzt (nicht erneut nachgemessen) · Fachlich abgenommen

## Umsetzung
Grundlage: `claude/vorschlag-garmin-gesundheit.md`, `claude/garmin-gesundheit-datenvertrag.md`,
`claude/garmin-gesundheit-fachregeln.md`, `claude/plan-garmin-gesundheit.md`.

- **Abruf:** neue Aktion `health` im Vermittler (`netlify/functions/garmin.mjs`, `lib/garmin-gesundheit.mjs`), 90 Tage, nur nach
  eigener Zustimmung. Nichts wird auf dem Server gespeichert.
- **Daten und Regeln** (`src/js/25a-garmin-gesundheit.js`): Speicher `S.hg`, Zustimmung `S.hgOk`, Normalbereich aus den Tagen 8–37,
  Einschätzung in drei Stufen mit Grund (Bereit / Eher ruhig / Erholung zuerst) oder „keine Einschätzung“.
- **Karte auf „Heute“ und Seite „Nachtwerte“** (`src/js/25b-gesundheit-ansicht.js`): Einschätzung, Werte von heute, Verlauf 7/30/90 Tage,
  aufklappbar „Weitere Werte“ (Stress, Body Battery, Atmung, SpO2, Schritte, Gewicht, VO2max). Nur Vorschlag, keine Automatik.
- **KI-Coach** (`src/js/25c-gesundheit-ki-bedingungen.js`): eigene Zustimmung `S.hgKi`; ohne sie geht nichts aus den Nachtwerten ins Paket.
- **Garmin-Bedingungen:** Hinweis vor dem Verbinden, Bestätigung `S.gmBed`; für schon Verbundene ruht der Fahrten-Abgleich bis dahin.
- **Sicherung:** Werte stehen in der Sicherungsdatei. Schnappschüsse fassen Werte und Zustimmungen nie an; „Alles zurücksetzen“ und
  Widerruf löschen sie endgültig.
- Englisch (~260 Einträge), Hinweis in „Wusstest du schon?“ mit Anker, Neuigkeiten-Eintrag, Rechtliches Abschnitt 6a.

Bilder: `claude/bilder/f55-blatt.png` (Übersicht), `f55-blatt-p3.png`, `f55-pruef2-karte-erholung-krank-nein-hell.png`,
`f55-pruef2-verlauf-luecken-30-dunkel.png`, `f55-verlauf-30-en.png`.

## Tests
- `tests/garmin-gesundheit.test.js` (55): Regeln und Stufentabelle, Abruf, Zustimmung und Widerruf, Schnappschuss-Matrix, Englisch.
- `tests/garmin-gesundheit-abnahme.test.js`: Pflichtliste des Plans (Kartentexte, ein Vorschlag pro Tag, Rückgängig, kein Abruf ohne
  Zustimmung, Automatik, Lücken).
- Fünf Vergleichsstände `tests/snapshots/plan-*.json` neu: neue Zeile „Erholung / Nachtwerte aus Garmin“ unter Fortschritt, Version 245.
- Neu: `tools/test.py` (Tests ohne Node, mit Chrome ohne Fenster).

## Abweichungen vom Prompt
- Gebaut nach Garmins Dokumentation, nicht nach echten Daten: Das Testkonto hat keine Nachtwerte (0 Nächte Schlaf, keine HFV).
- Drei Korrekturrunden; in der dritten legte der Planer eine einzige Regel für Schnappschüsse fest (`claude/f55-befunde-runde3.md`).
- Stress und Body Battery stehen unter „Weitere Werte“, damit die Seite kürzer bleibt.

## Offene Fragen und Vorschläge
- **Test mit echten Nächten fehlt:** Zuordnung von Schlafende und HFV zum Tag und Häufigkeit von „nur Tagesminimum“ sind ungeprüft.
  Empfehlung: vor dem Hochladen eine Woche mit nachts getragener Uhr prüfen.
- **Garmins Bedingungen:** Der persönliche Schlüssel ist nach Wortlaut nur für eigene Anwendungen gedacht.
- **Version 245 doppelt:** auch `fix/check-sperrtag` nutzt 245; wer als Zweiter kommt, zählt neu hoch.
- **Fahrten-Abgleich ruht** für schon Verbundene bis zur Bestätigung (Alternative: nur Hinweis zeigen).
- **Coach und Belastungskarte** können ohne KI-Zustimmung unterschiedlich urteilen.
- **Wortlaut:** Bei „deutlich“ auffälligem Wert plus anderer Regel klingt der Zusatz zu schwach, beim Ruhepuls fehlt er
  (Vorschlag: „Außerdem ist … heute auffällig.“).
- **Annahmen** (Schlafgrenzen, HFV „deutlich“, Mindest-SD, 14 Nächte) nach 4–6 Wochen an echten Daten prüfen.
- Rechtsgrundlage in Abschnitt 6a ist ein Platzhalter und vom Betreiber zu füllen.
- Fünf verwaiste `relentless-chrome-*`-Profilordner im Temp-Ordner und die Prüfbilder `f55-pruef*.png` sind nicht aufgeräumt.

## Zum Ansehen und Veröffentlichen
- Vorschau: noch keine (nicht hochgeladen)
- Veröffentlichen: „Ja, hochladen“
