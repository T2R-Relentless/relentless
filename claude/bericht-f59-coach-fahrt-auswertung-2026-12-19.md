# Bericht F59 – Coach wertet jede Fahrt aus („Deine Fahrt“)

## Eckdaten
- Branch `feature/f59-coach-fahrt-auswertung` (Worktree `Relentless-f56`), von origin/main 844579c (Version 250)
- Version 251, neue Build-ID, Service Worker relentless-v88, Eintrag in „Neu in dieser Version“
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (JS-Syntaxprüfung übersprungen, kein Node) · volle Browser-Suite `tools/test.py` 948/948 ✓
- Teil 1 von 3 aus `claude/coach-plan-maechtig-2026-12-18.md`; Fachregeln `claude/fachregeln-f59-fahrt-auswertung.md`

## Umsetzung
- **Karte „Deine Fahrt“** (`src/js/48o-coach-fahrt.js`, Präfix `dfx`) unter der Coach-Karte auf „Heute“, nach jeder eingelesenen Fahrt beim nächsten Öffnen. Die App rechnet (Soll/Ist aus `exeEval`), die KI formuliert im gewählten Coach-Ton zwei kurze Absätze und einen Schlusssatz (neue Anfrageart `f1`, Server `netlify/functions/lib/coach-wunsch*.mjs`). Jede Zahl wird gegen das Paket geprüft; fällt der Text durch, stehen die Sätze der App da. Ohne Pro-Code: Sätze der App plus fester Schlusssatz je Ton.
- **Wann:** ab 20 Min.; Zusatzfahrten ab 45 Min. oder hart; eine Karte je Fahrtag; 2–3 Tage alte Fahrten ohne Vorschlag; ab 4 Tagen keine Karte.
- **Vorschlag** nur über vorhandene Wege (Kürzen, Zusatzfahrt-Ausgleich, Erholungswoche, FTP-Knöpfe) mit „Übernehmen“/„Plan so lassen“, vor Anzeige und beim Tippen neu geprüft; nie bei Krankheit, Taper, Event, Fitness-Check. „Rückgängig“ prüft Woche, Tag und Signatur, nimmt also keine fremde Änderung zurück.
- **Eigene Zustimmung** einmalig in der Karte („Soll der Coach deine Fahrten automatisch auswerten?“), Liste hinter „Was wird gesendet?“, widerrufbar in den Coach-Einstellungen. Gesendet: nur Fahrtwerte ohne Namen, Datum, km, FTP, Gewicht.
- **Kosten:** Die Auswertung ersetzt an diesem Tag den KI-Tagesspruch (Spruch-Platz zeigt einen Verweis). Höchstens ein KI-Aufruf je Fahrtag, geschätzt ~0,8 Cent statt 2,1 Cent für den Spruch.
- **Morgen-Push** „Deine Auswertung wartet“ nur bei ungesehener Karte (fester Satz, keine Fahrdaten an den Server).
- **Einklappen:** nach Daumen oder ab dem zweiten Ansehen nur noch eine Zeile („Deine Fahrt · Gestern · 92/100“), damit die Einheit des Tages im ersten Bildschirm bleibt.
- **Kennzahlen** im Gerät (`S.coach.kz`): hilfreich/nicht hilfreich, angenommene/verworfene Vorschläge, Fragen ohne Antwort – in den Coach-Einstellungen.
- Dazu: Entkopplung ab 5 % einheitlich, DE/EN, Hinweis in „Wusstest du schon?“ mit Anker, Datenschutzerklärung ergänzt.
- Bilder: `claude/bilder/f59-b-hell.png`, `f59-b-dunkel.png` (Vorschlag), `f59-g-dunkel.png` (Zustimmung), `f59-h-hell.png` (eingeklappt), `f59-j-hell.png` (eingeklappt EN), `f59-kz-hell.png` (Kennzahlen).

## Tests
- `tests/fahrt-auswertung.test.js` (33 Testgruppen): alle Fachregeln FA-1 bis FA-23, Zustimmung/Widerruf/Neustart, kein doppelter KI-Aufruf, Einklappen DE/EN, Rückgängig mit Signatur, Zahlenprüfung inkl. Englisch, Altdaten und Sicherung.
- Vergleichsstände `tests/snapshots/plan-*.json`: nur Versionszeile 250 → 251.

## Abweichungen vom Plan
- Eigene Zustimmung für die automatische Auswertung (Code-Prüfer, blockierend): Die bisherige Zustimmung deckte Fahrtdaten nur bei eigenen Fragen.
- Kennzahlen stehen in den Coach-Einstellungen statt in einer Statistik-Seite (eine solche Seite gibt es nicht).
- Kein Name in der KI-Anfrage, daher nur „du“.
- `dfxAkt` liest Bewertungen direkt statt über `exeGet` (das schrieb beim Anzeigen Bewertungen neu).

## Offene Punkte
- Prompt nicht mit echter KI getestet (kein API-Schlüssel hier); Kosten sind geschätzt. Probe: `tools/coach-probe.py`.
- Nicht mit echten Garmin-Fahrten im Gerät getestet.

## Zum Ansehen und Veröffentlichen
- Vorschau: nach „Ja, hochladen“ im Pull Request
- Veröffentlichen: „Ja, hochladen“, danach „Squash and merge“ durch dich
