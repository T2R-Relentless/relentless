# F65 – Sprachassistent ohne Textfeld · Version 266

**Ergebnis:** Ein Tipp auf das Wellen-Symbol, sprechen, und der Coach antwortet nur mit Stimme. Es gibt kein Textfeld und keinen Antworttext. Der Leuchtrand erscheint erst, wenn das Mikrofon wirklich zuhört.
**Ansehen:** Netlify-Vorschau nach dem Hochladen · **Prüfungen:** check.py ✓ · alle Browser-Tests ✓ · Code ✓ · Design ✓ · Fachlich ✓ (1 Korrekturrunde)

## Was sich ändert
- **Ablauf:** Welle antippen, die Striche pulsieren leise, solange das Mikrofon startet. Dann leuchtet der Rand, und du sprichst. Nach einer Pause geht dein Satz direkt an den Coach, und die Antwort wird vorgelesen. Während des Vorlesens schwingt die Welle; ein Tipp darauf beendet das Vorlesen. Ein weiterer Tipp startet die nächste Frage.
- **Sichtbar bleibt nur, was getippt werden muss:**
  - Bei Planänderungen die Karte mit Vorher/Nachher und den Knöpfen
  - Die Knöpfe einer Rückfrage
  - Der Gesundheitskasten mit Warntext und Notruf 112
  - Fehlerhinweise und Knöpfe zu App-Funktionen (z. B. „Formkurve ansehen“), ohne Erklärsatz
- **Sicherheit:**
  - Ein gesprochenes „Ja“ bestätigt nie etwas.
  - Gesundheitswörter haben immer Vorrang, auch hinter „Stopp, …“.
  - Erfundene Umschriften wie „Untertitel im Auftrag …“ gehen nirgends hin.
  - Warntexte spricht nur die Gerätestimme.
- **Tastatur-Symbol:** führt wie bisher zum Textfeld. Die kleinen Mikrofone in Befinden, Notiz und Logbuch-Suche schreiben weiter ins Feld.
- **Weniger Wartezeit:** Die App fragt das Mikrofon an, bevor sie den Bildschirm neu zeichnet.

## Deine Entscheidungen
1. **Einwilligung neu einholen?** Der Satz geht jetzt ohne Gegenlesen an die KI. A: Version 2, alle Nutzer bestätigen beim nächsten Tipp einmal neu · B: alte Zustimmung gilt weiter → **Empfehlung A**, weil die alte Einwilligung „gesendet wird erst, wenn du tippst“ versprochen hat. *(umgesetzt: A)*
2. **Wenn „Antworten vorlesen“ aus ist:** A: der alte Weg mit Text im Feld · B: trotzdem ohne Feld → **Empfehlung A**, sonst wäre die Antwort weder hör- noch lesbar. *(umgesetzt: A)*

## Worauf du in der Vorschau achten kannst
- Welle antippen: Leuchtet der Rand erst, wenn du sprechen kannst?
- „Kürz morgen auf 45 Minuten“ sagen: Hörst du die Antwort, und gilt sie erst nach dem Tipp auf die Karte?
- Während des Vorlesens auf die Welle tippen: Stoppt das Vorlesen?

## Risiken
- Die Umschrift wird nicht angezeigt, ein Hörfehler fällt nur an der Karte auf. Folgeaufgabe: gesprochenes Echo („Du möchtest …“) und Knöpfe bei fünfzehn/fünfzig.
- Ganz ohne Ton (kein Stimmen-Dienst und keine Systemstimme) geht eine Antwort verloren; dann über die Tastatur fragen.
- Auf einem echten iPhone mit VoiceOver ist es noch nicht geprüft.

**Freigeben:** „Ja, hochladen“ → ein PR mit der Leuchtrand-Korrektur und dem Sprachassistenten · **Ändern:** einfach sagen
