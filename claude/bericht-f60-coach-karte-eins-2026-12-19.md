# Bericht F60 – Eine Coach-Karte auf „Heute“ (Auswertung der Fahrt in „Dein Coach“, minimierbar)

## Eckdaten
- Branch `feature/f60-coach-karte-eins` (Worktree `Relentless-f56`), Version 253, Build 20261219123032, Service Worker relentless-v90. Noch kein Pull Request, nicht gepusht.
- Version: `origin/main` steht inzwischen selbst auf 252 (Fehlerkorrektur #39). F60 wurde deshalb mit `tools/version.py neu` auf 253 gehoben, der Eintrag in `WN_DATA` hängt jetzt an 253.
- Prüfungen: `tools/check.py --gegen origin/main` ✓ · `tools/test.py` ✓ (965 Tests). Node ist auf diesem Gerät nicht installiert, deshalb lief statt `test.mjs` dessen Gegenstück `test.py`. Die Syntaxprüfung in `check.py` wurde dabei übersprungen, die CI holt sie nach.

## Umsetzung
- **Eine Karte:** Die Auswertung „Deine Fahrt“ steht in „Dein Coach“. Nach dem Daumen oder beim zweiten Ansehen wandert sie unter „Mehr“. Mit dem Pfeil lässt sich der Coach auf eine Zeile verkleinern. Bei einem Vorschlag oder einer offenen Frage öffnet er sich von selbst (Runde 0 und 1).
- **Korrekturrunde 2, fachlich (kein doppeltes Entlasten über einen zweiten Weg):** Hat der Coach heute schon den Plan geändert (`S.coach.act` von heute aus `CO_PLAN`, etwa R7 „Heute locker“ oder Verschieben), gilt für dieselbe Fahrt (Fahrtdatum vor heute):
  - `dfxVor` (`src/js/48o-coach-fahrt.js`) schlägt kein Kürzen mehr vor, auch nicht für einen anderen Tag.
  - `aeSoft` (`src/js/48i-auto-entlastung.js`) kürzt nicht mehr automatisch. Es bleibt der Vorschlag mit Knopf in der Fahrt-Bewertung (`mfSoften`).
  - Gemeinsame Prüfung in der neuen Funktion `aeCoHeute(day)`. Sie gilt für alle Wege über `aeSoft`, also `exeFeel` („Hart“), `exeAdapt` („under“) und den Upload mehrerer Fahrten.
- **Korrekturrunde 2, Design:**
  - Daumen („War das hilfreich?“ mit beiden Icons) und „Mehr“ stehen in einer Zeile: „Mehr“ links, die Daumen rechts. Umgesetzt mit reinem CSS über `#fx-dfx.dfxdau + #fx-comehr` in `src/css/app.css`. Folgt kein „Mehr“, steht die Daumenzeile allein und rechtsbündig.
  - Zusätzlich ist der Abstand um „Wie anstrengend war’s?“ und vor dem Vorschlag etwas enger.
  - Die Einheit des Tages beginnt im ersten Bildschirm (375 × 667, Lage b mit Vorschlag) bei **518 pt** statt 536 pt. „HEUTE“ und der Name der Einheit stehen über der Tab-Leiste. Alle Tippflächen bleiben bei mindestens 44 pt.
  - Die Frage heißt überall „Wie anstrengend war’s?“ bzw. „How hard was it?“, auch über den Kacheln: Auswertung (`48o`) und bisherige Abfrage `coRpeUi` (`48k`).
  - „Eintragen ›“ sieht jetzt aus wie „Bewertung ›“: lila (`var(--coach)`), ohne Unterstreichung, mit Pfeil.

Bilder (375 pt, Seite „Heute“):
- `claude/bilder/f60-b-hell.png`, `claude/bilder/f60-b-dunkel.png`: Auswertung mit Vorschlag, „Mehr“ und Daumen in einer Zeile
- `claude/bilder/f60-erster-hell.png`: erster Bildschirm 375 × 667, die Einheit beginnt bei 518 pt
- `claude/bilder/f60-k-hell.png`: Coach minimiert, „Fahrt ausgewertet“
- `claude/bilder/f60-en-dunkel.png`: Englisch, dunkel, Kacheln „How hard was it? Easy / As planned / Hard“

## Tests
- Neu: `F60 K2: R7 übernommen, danach „Hart“ für gestern`. Erwartet wird, dass morgen unverändert bleibt, kein automatischer Eintrag in `S.ae` entsteht und kein Kürzen-Vorschlag in der Karte steht. Die Gegenprobe ohne Coach-Entscheidung kürzt morgen weiterhin automatisch.
- Geändert: `F60 K1 … kein doppeltes Entlasten`. Früher blieb nach R7 ein Kürzen für einen anderen Tag stehen, jetzt erscheint keins mehr (neue Regel).
- Geändert: `F60 K1: kurze Karte`. Daumen und „Mehr“ liegen auf gleicher Höhe, „Mehr“ steht links von den Daumen, beide sind antippbar (`elementFromPoint`).
- Textprüfungen auf „Wie anstrengend war’s?“ bzw. „How hard was it?“ umgestellt (`coach-antwort`, `fahrt-auswertung`).
- Gezielt: `fahrt-auswertung` 48/48, `auto-entlastung` 15/15, `coach` 304/304 (nach Anpassung des englischen Textes).
- Volle Suite: 960 bestanden, 5 Seiten-Vergleichsstände wichen nur in „Version 252 → 253“ ab und wurden neu geschrieben (`tests/snapshots/plan-*.json`, je eine Zeile), danach 965/965.
- Lagen-Skript `tests/fahrt-auswertung-lagen.js`: Lagen b, f, k ohne Laufzeitfehler, keine Tippfläche unter 44 pt, kleinster Kontrast 6,7 (dunkel) bzw. 6,98 (hell).

## Prüfergebnisse
- Code-Prüfung: freigabefähig.
- Design-Prüfung: Runde 2, kleine Korrekturen, hiermit umgesetzt.
- Fachabnahme: nach diesem Fix (doppeltes Entlasten über `exeFeel`/`aeSoft`) erneut vorzulegen.

## Abweichungen vom Prompt
- Mit „dieselbe Fahrt“ ist eine Fahrt vor heute gemeint, also die Fahrt, auf der die Coach-Entscheidung von heute beruht. Eine Fahrt, die erst heute nach der Entscheidung hochgeladen wird, kann weiter automatisch kürzen. Sie unterliegt aber wie bisher der Grenze von höchstens einer automatischen Änderung pro Tag (`aeCapOk`), sofern die Coach-Änderung selbst automatisch war.
- Nach einer Coach-Entscheidung bleiben Vorschläge zu „Erholungswoche“ und „FTP senken“ erlaubt. Gesperrt ist nur das Kürzen.

## Offene Fragen und Vorschläge
- Fachlich: Soll eine Coach-Änderung von heute auch die Vorschläge „Erholungswoche einlegen“ aus derselben Fahrt unterdrücken? Empfehlung: nein, denn die Erholungswoche wirkt auf andere Tage und wird ohnehin nur angeboten.

## Risiken
- Die gemeinsame Zeile setzt voraus, dass „Mehr“ direkt auf die Auswertung folgt (Geschwister-Selektor) und dass die Daumenzeile 44 pt hoch bleibt. Bei sehr langen Übersetzungen von „War das hilfreich?“ bricht der Text um. Für diesen Fall ist links ein Freiraum von 96 pt reserviert, damit nichts über „Mehr“ liegt.
- Die Versionsnummer 253 kann beim Zusammenführen mit `main` erneut kollidieren, wenn dort vorher eine weitere Version erscheint.

## Zum Ansehen und Veröffentlichen
- Vorschau: entsteht erst mit dem Pull Request (Push nur nach Freigabe).
- Veröffentlichen: „Ja, hochladen“ bzw. `/freigabe <PR>`
