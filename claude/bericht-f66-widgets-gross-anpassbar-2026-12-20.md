# Bericht F66 – Große Widgets, Darstellung je Kennzahl, Aufbau-Effekt

## Eckdaten
- **Branch:** feature/f66-widgets-gross-anpassbar
- **Commits:**
  - 65491f7: Ruhepuls-Fix
  - 6034916: F66 · Version 260
  - 5f15be3: Tests
  - c6e2b56: Korrekturen
  - 567b026: englische Texte
- **Stand:** nicht gepusht, deshalb noch kein Pull Request.
- **Prüfungen:**
  - `tools/check.py --gegen origin/main` ✓. Die JS-Syntaxprüfung lief nicht, weil node lokal fehlt.
  - `tools/test.py` ✓ mit 1060 Tests, Ersatz für `test.mjs`.
  - Nach dem letzten Text-Commit liefen erneut: startseite 49 ✓ und i18n 5 ✓.
- **Vor dem Upload:**
  - Rebase auf den dann aktuellen origin/main mit dem Battery-Fix der Garmin-Sitzung (#45/#46).
  - Danach die Version neu vergeben, denn 258 ist dort schon belegt.

## Umsetzung
- **Raster:** 4 Spalten mit drei Größen: klein ¼, mittel ½, groß ganze Breite. Höchstens 12 Einheiten, Lücken füllt das Raster selbst. Code: `src/js/20a-startseite-anpassen.js` (HS_WG_F, HS_WG_G, hsSt, Editor).
- **Große Widgets** (`src/js/20b-startseite-widgets.js`):
  - Verlauf 7 oder 28 Tage: Normalbereich je Tag, Mindestdaten nach den Fachregeln.
  - Wochenbalken für Schlaf, Schritte, Intensität und Trainingszeit. Beim Schlaf zeigt eine Linie den üblichen Wert, nicht ein Ziel.
  - Form-Kurve: 4 Wochen zurück und 2 Wochen Prognose (gestrichelt), mit Event-Marke und ohne Zonen.
  - Bereitschaft heute: das Wort aus der vorhandenen Einschätzung, ohne Punktzahl. Krankheitsfrage und Warnsignale bleiben sichtbar.
- **Darstellung je Kennzahl:** Es sind nur fachlich erlaubte Formen wählbar. Ruhepuls und HFV haben keinen Ring, das Gewicht zeigt nur die Zahl.
- **Aufbau-Effekt:** Der Aufbau läuft gestaffelt über etwa 1,5 s und nur beim ersten Öffnen am Tag. Der Merker liegt nur im Gerät. Bei „Bewegung reduzieren“ ist der Effekt aus. Der Endwert steht immer im HTML.
- **Neue Kennzahl:** Trainingszeit (tz). Bezug ist der aktuelle Plan, eine Fahrt und eine erledigte Einheit werden nicht doppelt gezählt.
- **Body Battery:** Der Wert kommt überall aus derselben Stelle (hgRingK/hgReihe7). Der Garmin-Fix greift dadurch nach dem Rebase in allen Widgets.
- **Ruhepuls-Fix:** übernommen.
- **Pflichtteile:** englische Texte, DYK „hswg“ mit Anker, WN_DATA-Eintrag, neue Build-ID, Ergänzung in KI_WU_FN_AUS.
- **Bilder:** `claude/f66-bilder/`
  - f66-gemischt-hell / -dunkel / -en-hell
  - f66-editor-hell / -dunkel
  - f66-ohne-daten-hell / -dunkel
  - f66-aufbau-900ms-hell

## Tests
- `tests/startseite.test.js` hat 15 neue F66-Tests:
  - Altdaten und Sicherung.
  - Grenze 12, auch beim Tausch.
  - Erlaubte Formen.
  - Jeder große Typ mit Daten und ohne Daten.
  - Keine Doppelzählung bei der Trainingszeit.
  - Effekt einmal am Tag und bei „Bewegung reduzieren“.
  - Englische Texte.
- Angepasst wurden garmin-gesundheit-grafik („Einlaufen“ jetzt einmal am Tag) und hints.
- 5 Plan-Vergleichsstände sind neu geschrieben, geändert hat sich nur die Versionszeile.

## Abweichungen vom Entwurf (fachlich begründet)
- Schlaf-Balken mit „üblich“ statt „Ziel 8 h“.
- Das Bereitschafts-Wort kommt aus der App.
- Die Form-Kurve hat 4 Wochen Verlauf und 2 Wochen Prognose statt 6 Wochen.

## Offene Hinweise (nicht blockierend)
- Die Erklärtexte im Editor sind nicht aufklappbar.
- Der Editor-Eintrag heißt „HFV (7 Tage)“. Gemeint ist der 7-Tage-Schnitt der HFV, nicht der gewählte Zeitraum.
- Bereitschaft groß direkt unter der Gesundheitskarte zeigt „Bereit“ doppelt. Bereitschaft ist deshalb kein Standard-Widget.
