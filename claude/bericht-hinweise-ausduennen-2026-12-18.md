# Bericht – Texthinweise ausdünnen, Abbruchkriterien beim VO2max-Test

## Eckdaten
- Branch `fix/hinweise-ausduennen` (von `origin/main` 3b84e95), Version 248, Build 20261218060821 (unverändert, kein Pop-up), `relentless-v85`. Kein Pull Request, nichts gepusht.
- Commits: 975fa99, 948b362, d91079d, fa3d844, 570592d (Korrekturrunde 1), 75dfa96 (Korrekturrunde 2).
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (Node-Syntaxprüfung lokal übersprungen) · `tools/test.py` ✓ 900 Tests, 0 fehlgeschlagen (Stand 75dfa96, Lauf des Entwicklers; Stand fa3d844 mit 897 Tests zusätzlich unabhängig vom Code-Prüfer bestätigt).

## Umsetzung
- **Bestandsaufnahme:** `claude/inventar-hinweise.md` – 353 Hinweise, je Fundstelle (a) sichtbar, (b) Info-Knopf, (c) Fußnote, (d) streichen. Vom Nutzer bestätigt („So ausdünnen“).
- **Vorab-Prüfung:** Fach- und Datenschutzprüfung der Zuordnung, Ergebnis in `claude/hinweise-vorgaben.md` (geht dem Inventar vor).
- **Bauteile:** `infoK` (Info-Knopf auf `<details>`-Basis, 44 pt, Inhalt bleibt im DOM), `fnStern`/`fnMark` (Fußnote mit Marke am Bezug), `fnKlein` (Kleingedrucktes ohne Stern) in `src/js/01a-hinweise.js`, CSS in `src/css/app.css`.
- **Ausgedünnt (ungefähr):** 70 Hinweise gestrichen, 79 hinter Info-Knopf, 50 als Fußnote bzw. Kleingedrucktes. Toter Code `bkHintV1` entfernt. `en.json`: 83 Einträge entfernt, 68 neu.
- **Sichtbar geblieben, wortgleich:** Texte vor Zustimmungen (Garmin, Nachtwerte, Coach, Statistik), Gesundheitswarnungen und medizinische Vorbehalte in normaler Schrift, Lösch- und Widerrufsfolgen, „Schützt nicht, wenn du die App löschst …“. Neu sichtbar: „Dein Ort geht dafür an Open-Meteo.“ bei den Wetter-Knöpfen; „Das ist keine Diagnose und kein Medizinprodukt.“ an der Stufe der Nachtwerte.
- **Abbruchkriterien VO2max-Test (Zusatzauftrag):** „Brich ab bei Brustschmerz, Schwindel, ungewöhnlicher Atemnot oder Herzstolpern. Teste nur gesund und fieberfrei. Hast du Vorerkrankungen, klär den Maximaltest vorher ärztlich ab.“ – am Ende des Ablaufs beider Testeinheiten (Rampe, 5 Minuten; damit auch in Zwift-Beschreibung und Kalender) und sichtbar auf der Karte „VO2max-Test einplanen?“ (`#v2-stop`), Deutsch und Englisch. Quellen: ACSM Guidelines 11. Aufl. 2021; Pelliccia et al. 2021, doi:10.1093/eurheartj/ehaa605; Schwellnus et al. 2016, doi:10.1136/bjsports-2016-096572.
- **Wirkung (Wörter je Bildschirm, Messung Design-Prüfer vor den Korrekturrunden):** Pläne und Sicherung 249 → 116, Fahrten 157 → 65, Coach 323 → 244; Heute 342 → 327, Fortschritt, VO2max und Nachtwerte kaum verändert.
- Bilder: `claude/bilder/hinweise-sicherung-vorher-hell.png` / `hinweise-sicherung-hell.png`, `hinweise-coach-vorher-hell.png` / `hinweise-coach-hell.png`.

## Tests
- Neu: Abbruchsätze in beiden Testeinheiten und sichtbar auf der Testkarte (`tests/vo2max.test.js`); jede Stern-Fußnote hat eine Marke und umgekehrt (`tests/hints.test.js`); sichtbar ohne Tippen: `#hg-kd`, Netlify-Satz in der Garmin-Karte, `#wxOm`.
- Umgestellt: Prüfungen auf eingeklappte Texte über neue Hilfsfunktion `voll()` (`tests/lib/harness.js`), Prüfungen auf gestrichene Texte als Verneinung. Keine Prüfung gelöscht.
- Vergleichsstände `plan-*.json` und `i18n.json` neu geschrieben; im Diff fehlen nur Hinweistexte, neu sind Knopftitel, Fußnoten und die Versionszeile.

## Prüfer
- Code-Prüfer (Stand fa3d844): freigabefähig, alle Vorgaben eingehalten; Hinweise in Korrekturrunde 1 behoben.
- Fachabnahme (Stand fa3d844): abgenommen.
- Design-Prüfer: Stand fa3d844 „kleine Korrekturen“, Nachprüfung 570592d: zehn von elf Punkten behoben; die drei Restpunkte sind in 75dfa96 umgesetzt, aber nicht erneut nachgemessen.

## Abweichungen vom Prompt
- Sichtbar gelassen statt eingeklappt: Leerzustände „Dafür braucht die App …“, Folge vor der Planänderung auf der VO2max-Testkarte, „Dein letzter gültiger Test war am …“, Standard-Pendeltage in „Woche planen“ (als Kleingedrucktes).
- Vorhandene Aufklapper („Was genau?“, „Wie wird das berechnet?“) nicht auf `infoK` umgestellt.
- Anleitungen und Warnungen blieben stehen: „Bist du auf Kurs?“ (51 Wörter), „So machst du den Test“ (77), „Bevor du loslegst“ (71), Empfehlungsbox in Plan anpassen Schritt 2 (59), Leerzustand Schwelle (37).

## Offene Fragen und Vorschläge
- Fitness-Check/FTP-Test: Der Abbruchhinweis steht nur beim ersten Test in Plänen mit sanftem Einstieg. Empfehlung des Trainingswissenschaftlers: denselben Abbruchsatz an jeden Fitness-Check anhängen.
- Heute und Fitness-Checks sind kaum ruhiger geworden; die fünf Textblöcke oben wären der nächste Schritt (Anleitungen kürzen ist Umformulieren und war ausgeschlossen).
- Kleinigkeiten, nicht aus diesem Branch: drei deutsche Reste im Englischen, Seitentitel „Leistungskurve und Schwelle“ bricht im Wort, uneinheitlich „Vermittler“ / „Dienst der App bei Netlify“.

## Zum Ansehen und Veröffentlichen
- Vorschau: erst nach dem Hochladen (Pull Request).
- Veröffentlichen: „Ja, hochladen“.
