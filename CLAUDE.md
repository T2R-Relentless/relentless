# Relentless – Regeln für die Arbeit an der App

Trainingsplan-PWA in Vanilla JS. Quellen in `src/`, Build mit `python3 tools/build.py` (erzeugt `public/index.html`).
Ablauf, Namen und „Fertig heißt“: `docs/ENTWICKLUNG.md`. Befehle in Claude Code: `/idee`, `/aufgabe`, `/pruefen`, `/freigabe`.

## Agenten-Team (`.claude/agents/`)
Der Nutzer will nur entscheiden, nicht eingreifen. Aufgaben laufen über `/aufgabe` mit dem Team:
`planer` (effizientester Weg) → `trainingswissenschaftler` (fachliche Regeln vorab, Abnahme danach) → `entwickler` → `tester` →
`code-pruefer` + `design-pruefer` (+ Fachabnahme, `bewegungs-pruefer` bei Übungsbildern) → Korrekturschleife → Entscheidungsvorlage
(`docs/vorlagen/entscheidung.md`) → nach „Ja, hochladen“ `release-manager`. Zwischenstände nicht melden, außer der Plan sieht
einen frühen Zwischenstand vor; Wertungsfragen mit Empfehlung in die Vorlage.
Auch außerhalb von `/aufgabe`: Vor jeder Umsetzung, die mehr als eine kleine Änderung ist, legt der `planer` den Weg fest.

## Prüfen (vor jedem Commit, die CI prüft dasselbe)
- `python3 tools/check.py --gegen origin/main` – Build aktuell, Versionen gleich, Syntax, doppelte Funktionen, kein eval, Version erhöht (Sekunden)
- `node tools/test.mjs` – alle Browser-Tests ohne Fenster (`--nur=plan` filtert, `--neu` schreibt Vergleichsstände neu)
- Version hochzählen nur mit `python3 tools/version.py fix` (Fehlerkorrektur) bzw. `neu` (neue Funktion)
- Jede Aufgabe auf eigenem Branch (`feature/f34-…`, `fix/…`), nie direkt auf `main`

## Grundregeln
- Keine Neuentwicklung von Grund auf. Bestehendes Design und Funktionen erhalten. Keine Dateien löschen oder unnötig überschreiben.
- Keine größeren Änderungen ohne Zustimmung. Planänderungen für laufende Pläne nur mit Zustimmung der Nutzerin bzw. des Nutzers; Ausnahme (Entscheidung 29.11.2026, F42): kleine Entlastungen einer einzelnen Einheit kommen automatisch mit Hinweis und Rückgängig, abschaltbar. Mehr oder härter bleibt immer Vorschlag.
- Kein Push, kein Merge, kein Deployment ohne ausdrückliche Freigabe („Ja, hochladen“). In der GitHub-Automatik
  (`.github/workflows/claude.yml`) gilt das Label `umsetzen` bzw. `@claude` des Besitzers als Freigabe für Branch und
  Pull Request – der Merge auf `main` bleibt immer beim Nutzer.
- Daten bleiben im Gerät. Ausnahmen nur mit Pro-Code und Zustimmung: KI-Coach und Fitness-Steckbrief ohne Gesundheitsdaten (F43, Entscheidung 29.11.2026).
- Texte auf Deutsch und Englisch (`src/i18n/en.json`), SVG statt Emoji, hell und dunkel, ab 375 pt Breite, Tippflächen mindestens 44 pt.
- Bei jeder ausgelieferten Änderung die Version hochzählen (`APP_VERSION`/`APP_SW` in `src/js/44-version-neuigkeiten.js`, `public/sw.js`, `public/version.json`) – mit `tools/version.py`.
- Alle JS-Dateien teilen einen globalen Bereich: neue Funktionen mit Themen-Präfix benennen, keine vorhandenen Namen neu deklarieren.
- Kein `eval`/`new Function`: Die CSP der Website (netlify.toml) erlaubt kein `'unsafe-eval'`.

## Neue Funktionen
- Für jede neue Funktion einen Hinweis in „Wusstest du schon?“ anlegen (`DYK` in `src/js/28-tipps.js`, mit englischem Text).
  Der Knopf des Hinweises führt direkt zum passenden Feld (Anker über `dykSet`), nicht nur auf die Seite.
- Wird eine Seite durch neue Funktionen deutlich länger, die Seite neu gliedern (Unterseiten oder aufklappbare Abschnitte).

## Neuigkeiten-Fenster („Neu in dieser Version“)
- Neue Funktionen: Eintrag in `WN_DATA` und neue Build-ID (`APP_BUILD` in `src/js/26-statistik-update.js` und `public/version.json`),
  damit Fenster und Update-Hinweis erscheinen.
- Reine Fehlerkorrekturen: kein Eintrag in `WN_DATA` und Build-ID unverändert lassen, also kein Pop-up.
