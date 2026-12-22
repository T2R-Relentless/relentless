# Bericht F68 – Fortschritt neu

## Eckdaten
- Branch `feature/f68-fortschritt-neu` auf origin/main d1d1455 · Version 269 · Build 20261221194202 (unverändert, stilles Update) · Service Worker relentless-v106
- Prüfungen: `tools/check.py --gegen origin/main` ✓ · `tools/test.py` ✓ (1149 Tests, 0 Fehler); Syntaxprüfung mit Node läuft in der CI

## Umsetzung (Skizze B+ ohne Schlüsseleinheit)
- Neue Datei `src/js/30a-fortschritt.js` (Präfix `fo`), `statePage()` ruft `foSeite(p)`; `stateCard()` bleibt als Rückfall.
- Saison-Karte: Countdown, Woche/Phase/Datum, Saison-Skyline (Planwochen als Balken, Höhe = geplante Stunden ohne Eventtag, Füllung nach Erledigung ≤ 100 %, Entlastung/Tapering getönt, Krankheit schraffiert), Kacheln Prognose Zielzeit (Veränderung seit Planstart, Spanne aus Plan-Check), FTP heute → Prognose Renntag, Watt pro Kilo (Balken bis zum nötigen Wert nur mit eigener Zielzeit und Leistungsmesser), VO2max mit Verlauf; Summen seit Start; letzter und nächster Meilenstein.
- Karte Diese Woche: Status, Einheiten, Zeit, Serie, Tagesstriche, bisherige Sätze zu Krankheit/verpassten Einheiten.
- Monatszeile → Rückblicke. Menülisten unverändert.
- `planStats` liefert zusätzlich `wm`; `seasonForecast(p, o0)` mit optionalem Ausgangswert (ohne Parameter wie bisher).
- Aufbau-Effekt einmal am Tag, nicht bei „Bewegung reduzieren“. DYK `fos` → Saison-Karte, Suche, Coach-Katalog, 90+ englische Texte.
- Stilles Update auf Wunsch: kein Eintrag in „Neu in dieser Version“, Build-ID unverändert.
- Bilder: `claude/f68-bilder/f68k1-event-hell.png`, `f68k1-event-dunkel.png`

## Tests
- Neu `tests/fortschritt.test.js` (Saison-Karte, Skyline, Fallbacks, Prognose, VO2max, Diese Woche gleich stateCard, Monatszeile, Meilensteine, Tippflächen, Englisch, stilles Update, Aufbau-Effekt, Altdaten, Rückfall).
- Vergleichsstände `plan-*` (Seite Fortschritt, Versionszeile) neu geschrieben, nur erwartete Änderungen.

## Abweichungen
- Ohne Leistungsmesser zeigt W/kg nur die Zahl (Fachregel; die Nutzerentscheidung regelte den Fall nicht).
- Prognose zum Planstart wird nachgerechnet (FTP vom Start), nicht gespeichert; Veränderung nur bei geändertem FTP.
- „Fahrten, letzte 7 Tage“ und „Letzte Anpassung“ entfallen (Anpassungen in der Menüzeile).
- Monatszeile zählt Fahrten.

## Offene Hinweise (nicht blockierend)
- „Taper“-Beschriftung fehlt bei manchen Planlängen, wenn „Spitze“ zu nah steht.
- Englisch „2.280 km“ mit deutschem Tausenderpunkt (älter als F68).
- VO2max aus Fahrten: Vergleich erster/letzter Wert statt Median.

## Zum Ansehen und Veröffentlichen
- Vorschau: nach „Ja, hochladen“ im Pull Request
