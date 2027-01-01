# Bericht F90 – „Passt der Plan noch?“

## Eckdaten
- Branch `feature/f90-plan-abgleich`, Version 304, Build 20270101100021, `relentless-v141`. Noch kein Pull Request (wartet auf „Ja, hochladen“).
- Prüfungen: `tools/check.py --gegen origin/main` ✓ · alle Tests ✓ (1.873 bestanden, 0 fehlgeschlagen, in vier Teilen gelaufen) · Finger-Tests ✓ (62).
- Prüfer: Code freigabefähig, Design mit kleinen Korrekturen (erledigt), fachlich in Ordnung nach zwei Runden.
- Konzept: `claude/konzept-f90-plan-abgleich-2027-01-01.md`.

## Umsetzung

Auftrag: Nach jeder gemachten und nicht gemachten Fahrt prüfen, ob der Plan noch passt, und in regelmäßigen Abständen prüfen, ob der Trainingsstand zum Plan passt. Später: stärker über Grafiken darstellen, Blockbilanzen und Anpassungen kommen von Caden.

**Prüfung nach Fahrt und Ausfall** (`src/js/46c-plan-abgleich.js`, `ppRun`)
- Läuft nach jedem Fahrten-Import, beim App-Start, beim Tageswechsel und beim Wochenwechsel. Gerechnet wird nie beim Seitenaufbau, die Ansichten lesen nur den gespeicherten Stand (`S.p.pp`).
- Ergebnis: „passt“, „beobachten“ oder ein Vorschlag. Grundlage sind Wochen-Erfüllung nach Zeit und Belastung, erledigte Schlüsseleinheiten und der Fitness-Anstieg über 7 Tage.
- „Passt“ und „beobachten“ stehen als ruhige Zeile mit kleinem Wochenbalken im Kasten „Plan:“ der Fahrtbewertung.
- Lockere Einheit ausgefallen: Zeile „entfällt“, kein Vorschlag.
- Schlüsseleinheit über die Wochengrenze ausgefallen: Caden schlägt vor, sie gegen eine nachrangige harte Einheit der neuen Woche zu tauschen. Die Zahl der harten Einheiten bleibt gleich.
- Mehrere Ausfälle: Vorschlag, die Woche auf das zuletzt Gefahrene plus höchstens 10 % zu setzen, nie unter 60 % des Plans.
- Deutlich zu viel Belastung (über 120 %): Vorschlag, die nächste harte Einheit zu entlasten; über 135 % wird sie locker.

**Regelmäßige Standortprüfung**
- Wochenampel im Wochenrückblick: „im Plan“, „beobachten“, „weicht ab“ über die letzten vier Wochen, mit Symbol, Wort und Mini-Balken. Ohne Gelb und Rot.
- Blockbilanz nach jeder Erholungswoche als Caden-Karte im Wochenrückblick und (einklappbar) im Plan-Check: Wochenbalken Plan gegen gefahren, Schlüsseleinheiten und harte Einheiten als Kästchen, FTP aus Fahrten, Puls zu Leistung und Entkopplung als Skala. Ein Ergebnis gibt es nur bei zwei übereinstimmenden Zeichen.

**Folgewochen anpassen**
- „Hinter dem Plan“: Caden schlägt für bis zu drei Wochen einen Neustart vom Gefahrenen vor, danach +8 % pro Woche, nie über Plan. Gekürzt werden zuerst lockere Einheiten, harte bleiben erhalten.
- „Vor dem Plan“: zuerst „FTP prüfen“, sonst höchstens +10 % Umfang bei lockeren Einheiten.
- Jede Änderung nur nach Tipp, mit Schnappschuss, Logbuch-Eintrag und „Zurücknehmen“ für alles. Der Plan-Generator ist unverändert, Änderungen liegen als Wochenänderungen (`S.ov`, Quelle `pp`).
- Wochenbilanz und Ausgleich rechnen nach einer Senkung mit dem neuen Soll.

**Ansicht** (`src/js/46d-plan-abgleich-ansicht.js`, `src/css/plan-abgleich.css`)
- Vorschläge und Blockbilanz als Caden-Karte in seinem Ton. Die Texte entstehen aus Regeln im Gerät, ohne KI und ohne Netz. Die Coach-Dateien `src/js/48*` sind unverändert.
- Ist der Coach ausgeschaltet, erscheint eine neutrale Karte.
- Grafiken bauen sich bei jedem Öffnen auf, Zahlen stehen fest.
- Hinweis in „Wusstest du schon?“ (`ppabgl`, springt zur Blockbilanz), Eintrag in „Neu in dieser Version“, Suche.

Bilder (nicht eingecheckt, in `claude/bilder/`): `f90p-rcw-hinter-hell.png`, `f90p-block-karte-en-dunkel.png`, `f90p-ersatz-dunkel.png`, `f90k-check.png`, `f90k-voraus-en.png`.

## Tests
- Neu: `tests/plan-abgleich.test.js` mit 35 Tests: die acht Prüffälle der Fachregeln, Schwellen an den Grenzen, höchstens ein Vorschlag pro Tag, Schweigen bei Pause, Krankheit, Urlaub und Tapering, keine Planänderung ohne Tipp, Annahme und exaktes Zurücknehmen für alle sieben Vorschlagsarten, Verfall, Wochenbilanz nach Senkung, Sicherung hin und zurück, alte Sicherung ohne das neue Feld, Coach aus, englische Texte, 375 pt, Tippflächen.
- Angepasst: `coach-antwort` und `coach-planaenderung` (der Vergleich „Rückgängig exakt“ lässt den abgeleiteten Stand weg), `grafik-aufbau` (neue Grafik-Art).
- Vergleichsstände: nur die Versionszeile in den fünf Plan-Ständen.

## Abweichungen vom Konzept
- „Beobachten“ erscheint nicht als Karte auf Heute, nur in der Zeile nach der Fahrt und in der Ampel.
- Die Fitness-Kurve wird nicht in Punkten gegen den Plan verglichen (zwei Rechenarten), sondern die Belastungssummen derselben Wochen. Die Fitness steht nur als Trend dabei.
- Ein angenommener Vorschlag wird nie von einem neuen verdrängt. Ein neuer wartet; bei deutlicher Überlastung erscheint so lange ein Rat als Text.
- Die Dateien heißen `46c`/`46d` statt `50`, weil `49-start.js` schon beim Laden rendert.

## Offene Fragen und Vorschläge
1. Untergrenze beim Senken: 60 % des Plans (gebaut) oder streng „Gefahrenes plus 10 %“.
2. Stärke der Entlastung: mild bis 135 % Belastung, darüber locker (gebaut), oder immer mild.
3. Ohne Leistungsmesser gibt es nie „vor dem Plan“ und damit kein „+10 %“ (gebaut).

## Risiken und nicht Geprüftes
- Alle Schwellen (85/115/120/135 %, +8 %, 60 %) sind Praxisrichtwerte ohne Studienbeleg. Die Fehlalarm-Rate ist von Hand abgeschätzt, nicht an den Testprofilen in `tools/audit/` gerechnet.
- „Hinter dem Plan“ aus schwachen harten Einheiten und Entkopplung kann auch auf einen zu hohen FTP deuten. Die Umfangssenkung trifft diese Ursache nicht.
- Die Plan-Check-Prognose rechnet nach einer Senkung weiter mit dem ursprünglichen Plan. Ein Satz weist darauf hin.
- Nach „Plan anpassen“ kann die Karte einer angenommenen Wochenkürzung noch die alten Zahlen zeigen, wenn nur ein Teil der gekürzten Tage geblieben ist. „Zurücknehmen“ arbeitet trotzdem richtig.
- Nicht getestet: Garmin-Import als Auslöser, „Alles wiederherstellen“, echtes iPhone, `prefers-reduced-motion` (nur im Code gelesen).
- Die Abstimmung mit dem Coach läuft von außen (gelesen wird, ob Caden heute schon einen Knopf zeigt). Geprüft ist das nur mit gesetztem Zustand.
- Testdauer: Ein Gesamtlauf in einem Stück brach lokal zweimal an der 18-Minuten-Grenze ab, einmal bei parallelen Tests einer anderen Sitzung. Ob die CI darunter bleibt, zeigt erst der Pull Request.

## Zum Ansehen und Veröffentlichen
- Vorschau: entsteht mit dem Pull Request.
- Veröffentlichen: „Ja, hochladen“.
