# Bericht F95 – Gefahrene Zwift-Rennen erkennen (Schritt 2)

## Eckdaten
- Branch `feature/f95-zwift-erkennung`, Version 307 als stilles Update (Build-ID unverändert 20270101173100, kein Neuigkeiten-Fenster), Cache `relentless-v144`
- Plan: `claude/plan-f95-zwift-erkennung-2027-01-02.md`, Fachregeln: `claude/fachvorgaben-f95-zwift-erkennung.md`

## Umsetzung
- **Erkennen** (`src/js/43h-zwift-erkennung.js`): eindeutiger Name („Race: …“, ZRL, WTRL, TTT, ZRacing u. a.) wird markiert. Unklare Namen („Crit“, „Time Trial“, „Racing“) und ein passender Leistungsverlauf führen zur Frage „War das ein Rennen?“. Fahrten draußen und eigene Workouts nie.
- **Korrigieren:** „Kein Rennen“ und „Als Rennen werten“ in der Fahrtansicht.
- **Woche:** Vorschlag „nächste harte Einheit in Zone 2“ über den Platz aus F90. Kein Vorschlag, wenn das Rennen eine harte Einheit ersetzt hat.
- **Zustimmung:** Solange Frage oder Vorschlag offen ist, entlastet keine Automatik (`aeUnitOk` in `48i`). Höchstens ein Knopf, der den Plan ändert.
- **Fitness-Check nach einem Rennen:** Hinweis und Knopf zum Verschieben, nur passende Tage.
- **Auswertungen:** Rennen zählt für Belastung und Bestwerte, nicht für Pulsvergleich, Entkopplung und VO2max-Trend. Ein Rennen senkt den FTP nie.
- Bilder: `claude/bilder/zwift2-*.png` (hell, dunkel, Englisch)

## Tests
- Endstand: alle 2.000 Browser-Tests grün, Finger-Tests 62 von 62, `check.py --gegen origin/main` bestanden (Node-Syntaxprüfung nur in der CI). Ein Startseiten-Test (F66, Animation) war einmal unter Überlast rot, danach fünfmal einzeln und im ganzen Startseiten-Block grün.
- Code, Design und Fachlichkeit freigegeben, nach drei Korrekturrunden.
- Neu: `tests/zwift-erkennung.test.js`, `-plan.test.js`, `-korrektur.test.js`
- Vergleichsstände: nur Versionszeile in fünf `plan-*`-Dateien, `plan` überall gleich
- CI: Zwift-Tests laufen jetzt im Teil „ansichten“, weil „rest“ zuletzt 24 von 28 Minuten brauchte

## Abweichungen
- „Crit“ wird nachgefragt statt direkt markiert, weil „Crit City“ eine Zwift-Welt ist.
- Eine Automatik bleibt: Nach gemeldeten Schmerzen macht die App die erste harte Einheit weiter selbst locker, mit „Rückgängig“.

## Bekannte Risiken
1. Kein echtes Zwift-Rennen geprüft. Die Form „Race: …“ stammt aus Forumsbeiträgen, die Grenzen für den Verlauf sind Praxiswerte an künstlichen Fahrten.
2. Ruhige, lange Rennen und Zeitfahren ohne passenden Namen bleiben unerkannt.
3. Hochgeladene Dateien ohne Typ und ohne Positionen gelten als Rolle.
4. Kommt eine harte Fahrt vor dem Rennen in die App, kann die Automatik dazwischen entlasten.
5. Zeichnen Zwift und Uhr dieselbe Fahrt auf, zählt die Belastung doppelt.
6. Nicht geprüft: echtes iPhone, echter Garmin-Abgleich.

## Ältere Punkte, nicht Teil von F95
- „Plan anpassen“ und „Neuen Plan erstellen“ setzen angenommene Entlastungen zurück (auch F90).
- Garmin-Nachladen in die Vorwoche (`gmPrevWeek`) verliert dort gefahrene Minuten.
- Zusatzfahrt-Vorschlag kann ohne Rennen neben Cadens Knopf oder der Hitzekarte stehen.
- Nach „Heute geht es wieder“ fehlt ein direkter Knopf zum Entlasten.
- Einzelne deutsche Reste auf Englisch in Fahrtansicht und Logbuch.
