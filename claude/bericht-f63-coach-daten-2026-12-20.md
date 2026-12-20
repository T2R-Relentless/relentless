# Bericht F63 – Coach-Daten und Auffälligkeiten

## Eckdaten
- Branch `feature/f63-coach-daten-auffaelligkeiten` (Worktree `Relentless-f56`), Version 256, Build 20261220072209, Service Worker relentless-v93; noch kein Pull Request
- Stand von `origin/main` (d6b9ee8, F62) ist enthalten, kein Einmischen nötig
- Prüfungen: `tools/check.py --gegen origin/main` ✓ · `tools/test.py` ✓ (1026 Tests, 0 Fehler) · `--nur=coach-daten` ✓ (32 Tests)

## Was neu ist
- **„Was der Coach sehen darf“** (Einstellungen → Coach): je ein Haken für Schlaf, HRV, Ruhepuls, Fahrtverläufe und Notizen. Alle starten aus.
  Empfänger und Rechtsgrundlage stehen einmal oben, je Haken die Einwilligung mit Zeitstempel. Haken weg widerruft sofort.
- **Weitergabe an die KI** nur in fester Form (Trendwort plus Zahlen nach AU-18), im Spruch, in „Deine Fahrt“ und in „Frag den Coach“.
  Der Server weist alles andere ab. Bei Krankheit, Schmerzen, Pause und im ruhigen Modus geht nichts mit.
- **Prüfung jeder KI-Antwort** (AU-21 bis AU-24): keine Diagnosen, Bewertungen, Medikamente, Arzthinweise, Prognosen oder Garmin-Wörter, keine erfundenen Zahlen.
  Sonst zeigt die App ihren eigenen Text.
- **Notizfeld im Logbuch**: eine Notiz je Tag, höchstens 300 Zeichen, Zähler, Hinweis beim gekürzten Einfügen, nur im Gerät.
- **Auffälligkeiten in der Coach-Karte**: erhöhter Ruhepuls, ausgefallene Einheiten und ein FTP-Anstieg. Pro Tag höchstens eine, nichts davon geht an die KI.
  Die FTP ändert sich nur über „Übernehmen“.
- Hinweis in „Wusstest du schon?“ mit Anker auf den ersten Haken, Eintrag in „Neu in dieser Version“, Englisch vollständig.

## Entscheidungen des Nutzers
- Die KI bekommt Wörter und Zahlen (Trendwort plus Mittelwert und üblicher Wert), keine Tagesreihen.
- Unter 16 gehen keine Gesundheitsdaten und keine Notizen an die KI.
- Für jede Datenart gilt eine ausdrückliche Einwilligung (Art. 9 Abs. 2 lit. a DSGVO), ein Haken je Datenart.
- Notizen greift der Coach neutral auf („Du hast … notiert“), ohne Deutung.

## Prüfergebnisse
- Code-Prüfer: freigabefähig.
- Design-Prüfer: kleine Korrekturen, alle umgesetzt (Block neu gegliedert, Notizfeld mit Zähler, Coach-Karte kompakt, FTP-Satz mit geschütztem Leerzeichen vor „W“).
- Trainingswissenschaftler: abgenommen. Die letzten Hinweise sind in Korrekturrunde 2 umgesetzt: „physio“ nur als ganzes Wort oder „physiotherap…“,
  Meldungen am Notizfeld an den Tag gebunden, zwei Tests ergänzt.

## Tests
- `tests/coach-daten.test.js`, 32 Tests: Server-Formen, Datenschutz je Haken, Widerruf, unter 16, ruhiger Modus, KI-Prüfung, Notizlänge, alte Sicherung, Englisch.
- Neu in Korrekturrunde 2:
  - Notiz „Krankheit“ mit KI-Satz „Du bist wieder gesund“: Der Satz fällt durch.
  - „physiologisch“ schlägt nicht mehr an, „Physio“ und „Physiotherapeutin“ schon.
  - „Frag den Coach“ mit „Knieschmerzen“: Nichts geht an die KI, die App zeigt ihren festen Schmerz-Text mit Befindens-Knopf, ein Arztsatz der KI fällt weg.
  - Die Meldungen „gekürzt“ und „Notiz gespeichert“ erscheinen an einem anderen Tag nicht mehr.
  - FTP-Satz auf Deutsch und Englisch mit geschütztem Leerzeichen.

## Kosten
- Ohne Haken: +0 % (das Paket bleibt gleich).
- Mit allen Haken: etwa +11 % Eingabe je Anfrage.

## Abweichungen vom Prompt
- Bei „Knieschmerzen“ erscheint `HLTH_T` nicht. Die App zeigt den festen Schmerz-Text („Bei Schmerzen oder Verletzungen plant der Coach nicht …“) mit dem Knopf
  „Schmerzen oder verletzt eintragen“. Laut AU-27 steht `HLTH_T` dort, wo Gesundheitswerte erklärt werden. Der Test prüft deshalb den festen Text der App.
  `HLTH_T` wurde nicht ergänzt.

## Risiken
- Nicht mit echter KI und echten Garmin-Daten getestet, nur mit nachgebauten Antworten und Testdaten.
- Die Wortlisten sind grob: Es kann Fehlalarme geben (ein KI-Text wird unnötig verworfen) oder Lücken (Umschreibungen ohne Listenwort).
- Die Einwilligungstexte und der Datenschutz sind nicht juristisch geprüft.

## Offene Fragen und Vorschläge
- Soll im Schmerz-Hinweis von „Frag den Coach“ zusätzlich der feste Satz „Relentless ersetzt keine ärztliche Beratung.“ (`HLTH_T[0]`) stehen?
  Empfehlung: ja, als kleine Folgeänderung nach Fachfreigabe.
- Folgeaufgabe: ein Notizfeld direkt am Plantag, nicht nur im Logbuch.

## Bilder
- `claude/bilder/f63-rh-hell.png`, `claude/bilder/f63-ftp-en-hell.png`, `claude/bilder/f63-block-hell.png`, `claude/bilder/f63-notiz-dunkel.png`
  (dazu je hell, dunkel und Englisch unter `claude/bilder/f63-*`)

## Zum Ansehen und Veröffentlichen
- Vorschau: nach dem Pull Request
- Veröffentlichen: „Ja, hochladen“ bzw. `/freigabe <PR>`
