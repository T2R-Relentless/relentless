# Hinweise ausdünnen – verbindliche Vorgaben zur Umsetzung

Grundlage: `claude/inventar-hinweise.md` (Zuordnung a sichtbar / b Info-Knopf / c Sternchen-Fußnote / d streichen),
vom Nutzer bestätigt („So ausdünnen“). Die folgenden Punkte aus Fach- und Code-Prüfung gehen dem Inventar vor.

## Grundsätze
- Streichen, einklappen oder als Fußnote setzen – nicht umformulieren. Nur dort kürzen, wo das Inventar einen Kurzsatz vorsieht.
- Rechtstexte, Datenschutzerklärung, Impressum unverändert. Seiten nicht neu gliedern.
- Medizinische Vorbehalte und Gesundheitswarnungen bleiben wortgleich, in normaler Schriftgröße, nie als Fußnote.
- Alles, was vor einer Zustimmung steht, bleibt ohne Tippen sichtbar. Garmin-Text vor dem Verbinden (`hgHinweisBox`) ungekürzt.
- Eingeklappte Texte bleiben im DOM (`<details>`), ids, `summary` und `.open` bestehender Aufklapper bleiben erhalten.

## Fachprüfung (gehen vor)
1. `02-uebungen-lexikon.js:171` `exModal`: nur der Animations-Satz darf weg. „Bei Schmerzen abbrechen. Lass dir die Übung
   bei Unsicherheit einmal von einer Trainerin oder einem Trainer zeigen.“ bleibt sichtbar.
2. `38-gewicht-ftp.js:61` `hkHomeCard`: Satz „Bis ein Fitness-Check deinen Wert misst, fährst du die Intervalle nach Gefühl“
   bleibt sichtbar; der Gewichtssatz darf Fußnote sein.
3. `25b-gesundheit-ansicht.js:246` `hgErkl`: Satz „Das ist keine Diagnose und kein Medizinprodukt“ wortgleich in normaler
   Schrift an die Stufe setzen, Rest bleibt im Aufklapper.
4. Unverändert sichtbar, keine Fußnote: `14-ftp-wattmesser.js:228`, `14-ftp-wattmesser.js:140` (`anaBody`),
   `46-wissen-ernaehrung.js:250` (`eventFuelPlan`, Arzt-Satz), `25b-gesundheit-ansicht.js:278` (bleibt, wo es ist).
5. `27d-vo2max.js:326` „So läuft der Test“ nicht weiter verstecken als heute.
6. Herabstufen: `43d-mehrere-fahrten.js:413` (a → c), `43-kommende-wochen.js:59` (a → c; `:58` bleibt),
   `22-einstellungen-befinden-pendeln.js:247` `feelBox`: Warnsätze des Neck Check bleiben sichtbar, erklärender Rest mit Quelle nach (b).
7. Tests müssen „ärztlich“, „Kein Ersatz“, „Medizinprodukt“ weiter wortgleich finden.

## Code- und Datenschutzprüfung (gehen vor)
1. `25-garmin-connect.js:185`: Empfänger bleibt sichtbar: „… über den Dienst der App bei Netlify an Garmin, dort wird nichts
   gespeichert. Die App liest nur.“ Nur `/api/garmin` und der Sicherungsdatei-Satz hinter den Info-Knopf.
2. Wetter: bei den Wetter-Knöpfen ein kurzer sichtbarer Satz (DE/EN): „Dein Ort geht dafür an Open-Meteo.“
   Erst damit darf `26-statistik-update.js:45` einklappen. Rechenweg und pedalieri nach (b).
3. `29-datensicherung.js:180`: „Schützt nicht, wenn du die App löschst oder das Handy wechselst“ bleibt sichtbar
   (oder im Kurzsatz von `04-plaene-speichern.js:67`). Dort den eingebetteten Knopf „Alles zurücksetzen“ erhalten.
4. `29-datensicherung.js:248`: Doppel behalten (`#bkHgNote` wird getestet).
5. `48f-coach-ki.js:318`, `48e-coach-push.js:251`: Aufklapper bleiben vor Code-Eingabe und Schalter, Inhalt im DOM.
6. Zusätzlich möglich: `26-statistik-update.js:48` → (d); `48e-coach-push.js:246` nur zeigen, wenn der Code fehlt;
   `25b-gesundheit-ansicht.js:259` Halbsatz „Du brauchst eine Garmin-Uhr …“ → (d), Widerruf und „liest nur“ bleiben;
   `43e-events-bearbeiten.js:253` → (b).
7. `bkHintV1` (`22-einstellungen-befinden-pendeln.js`) ist toter Code: löschen samt `en.json`-Einträgen.
8. Nicht im Inventar, unverändert lassen: `resetBox` (`46-wissen-ernaehrung.js:271`), „Plan endgültig löschen?“
   (`04-plaene-speichern.js:60`), `27e-vo2-fahrten.js:327/328`.

## Stolperstellen
- `tests/lib/harness.js:87` nutzt `innerText`: eingeklappte Texte fallen aus `plan-*.json` und `text()`-Abgleichen.
- Wortlaut-Tests auf gestrichene Texte: `coach-antwort.test.js:111/990/1080`, `wochenbilanz.test.js:194`, `reise.test.js:131`,
  `ausgleich.test.js:229–243` (auch Musterregel in `47-sprache.js`).
- `garmin-gesundheit.test.js:317/322/523`, `coach-push.test.js:240` („USA“, „Push-Adresse“ in `#fx-copu`), `coach-ki.test.js:225`.
- Anker: `DYK_AT.cokiwas` (`#coKiWas summary`), `coFsWas`, `coVlWas…`; Sprungziele `#gmWipeB`, `#trChips`, `#wxQ`, `#hgJaB`,
  `#bkCloudB`, `#fx-gmbedk` müssen bleiben (`tests/hints.test.js`).
- `28-tipps.js` enthält drei der Sätze als Tipp-Text – die bleiben.
- `en.json` ist nach deutschem Volltext geschlüsselt: gekürzte Sätze brauchen neue Einträge, verwaiste entfernen
  (`i18n.test.js`, `snapshots/i18n.json`).

## Zusatzauftrag: Abbruchkriterien beim VO2max-Test (Nutzer: „Ergänze die Abbruchkriterien beim VO2max-Test“)
Wortlaut (vom Trainingswissenschaftler, wortgleich übernehmen):
- (i) DE: „Brich ab bei Brustschmerz, Schwindel, ungewöhnlicher Atemnot oder Herzstolpern.“
  EN: „Stop if you get chest pain, dizziness, unusual shortness of breath or palpitations.“
- (ii) DE: „Teste nur gesund und fieberfrei. Hast du Vorerkrankungen, klär den Maximaltest vorher ärztlich ab.“
  EN: „Only test when you are healthy and free of fever. If you have a medical condition, get the maximal test cleared by a doctor first.“
Platzierung:
- Dauernd sichtbar (blockierend): (i) und (ii) ans Ende des Ablauftexts (`st`) in `vo2Unit` (`27d-vo2max.js`), für Rampentest und
  5-Minuten-Test. Normale Schrift, kein Sternchen, kein Info-Knopf. Der Text geht auch in die Workout-Beschreibung beim Export
  (`17-export-garmin-fit.js:63`) – prüfen, dass er dort nicht abgeschnitten wird oder eine Längengrenze bricht.
- Zusätzlich dieselben zwei Sätze als erster Listenpunkt in `vo2Guide` („So läuft der Test“).
- Der Abbruchsatz steht vor der Gültigkeitsregel „Spitzenpuls mindestens 95 % HFmax“; diese Regel bleibt unverändert.
- Englisch: in `vo2Guide` über `wkL`, für `vo2Unit` über `src/i18n/en.json`.
- Nicht Teil des Auftrags: Fitness-Check/FTP-Test angleichen (kommt als Frage in die Entscheidungsvorlage).
- Test ergänzen: beide Testarten tragen die Sätze in der Testeinheit und in der Anleitung, Deutsch und Englisch.
Quellen (nur Bericht): ACSM Guidelines 11. Aufl. 2021; Pelliccia et al. 2021 (ESC), doi:10.1093/eurheartj/ehaa605;
Schwellnus et al. 2016 (IOC), doi:10.1136/bjsports-2016-096572.
