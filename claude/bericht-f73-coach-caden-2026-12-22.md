# F73: Coach heißt „Coach Caden“ (Version 277)

**Auftrag:** „Nimm Entwurf 2, schrieb aber Coach Caden und ersetze das Logo bei Frag Caden durch die vertikalen Balken der Sprachsteuerung“. Aussehen vorab an der Vorschau freigegeben („Ja so umsetzen“).

## Umgesetzt
- Kartenkopf (offen, eingeklappt, Wichtiger Hinweis): nur der Schriftzug COACH CADEN, Geist 900, schräg, Coach-Farbe, 23 px bzw. eingeklappt 19 px. Echter Text, Screenreader: „Coach Caden“.
- Knopf „Frag Caden“ / „Ask Caden“ mit den fünf Balken der Sprachsteuerung, unbewegt. Mit Spracheingabe steht dort wie bisher das große Symbol. Offenes Feld: Überschrift ohne Balken, weil das Mikrofon daneben dasselbe Symbol hat.
- Namensregel: „Coach Caden“ in Überschriften, Einstellungen, Menüpfaden und als Absender der Morgennachricht; „Caden“ auf Knöpfen und vor Antworten; „der Coach“ bleibt als Rolle im Fließtext.
- Suche findet „coach“, „caden“ und „persönlicher coach“.
- KI-Prompt: kennt den Namen und antwortet auf „Bist du ein Mensch?“ mit „Nein, kein Mensch: Ich bin Caden, der KI-Coach in der App.“
- Unverändert: Zustimmungen und ihre Nummern, gespeicherte Rückgängig-Texte, alte Neuigkeiten.
- Zusatz und Pfeil mittig zum Schriftzug.

## Nachträge vor dem Hochladen
**Gesprächston und Anrede** („…dass der Coach natürlicher antwortet, wie in einem echten menschlichen Gespräch. Zudem soll der Nutzer mit seinem Namen angesprochen werden.“)
- Prompt und feste Antworten im Gesprächston, Caden spricht in Ich-Form. Erst Anrede und Antwort, darunter „Mein Vorschlag: …“.
- Vorname nur in der ersten Runde eines Gesprächs, nicht bei Nachfragen, Rückfragen, Absagen und Gesundheit. Die App setzt ihn bei der Anzeige ein; in den Paketen an die KI steht er nicht.
- Beim Vorlesen wird der Name mitgesprochen (Entscheidung „Ja, auch laut“): Er geht mit dem Antworttext an Google. Zustimmung zur Spracheingabe Version 3, die App fragt einmal neu.
- Hinweis in „Wusstest du schon?“ mit Sprung zum Feld Vorname, Eintrag in „Neu in dieser Version“, neue Build-ID.

**Pendeln nach der Fahrt ausgeschaltet** (Fehlerkorrektur, `src/js/13a-pendeln-aus.js`)
- Ursache: Die Tagesbewertung wurde beim Ausschalten nicht neu gerechnet, und die Wetter-Empfehlungen prüften nicht, ob der Tag erledigt ist.
- Jetzt gilt die Fahrt für die ganze Einheit, der Tag ist erledigt, „doch pendeln“ stellt den alten Stand her. Unter 75 % der neuen Dauer und an Intervalltagen ohne Note. Gespeicherte Stände richten sich beim Start selbst.
- Mitbehoben: Formkurve zählte Pendeltage mit zwei Fahrten falsch (60+60 min: 129 statt 86 TSS). Ältere Werte können sich dadurch ändern.

## Prüfungen
- Kompletter Lauf in drei Teilen über den Endstand: 1279 Tests bestanden. Finger-Lauf 5 von 5 (vor Hinweis und Neuigkeit). Ein coach-ki-Test („Karte: erst 18b“) fiel zwischendurch einmal bei hoher Last aus, danach immer grün; Ursache ungeklärt.
- Code-Prüfung: freigabefähig (zwei Runden, sieben Befunde behoben). Design-Prüfung: passt. Fachabnahme: abgenommen.

## Offen
- Antworten der echten KI auf „Wie heißt du?“ und „Bist du ein Mensch?“ sind nicht gemessen.
- „Caden, merk dir …“ geht als Frage an die KI statt direkt als Notiz (mit „Coach, merk dir …“ war es ebenso).
- Bei 320 pt bricht der Seitentitel in den Einstellungen in zwei Zeilen um.
- Ob die echte KI den Gesprächston trifft, zeigt erst die Vorschau.
- Andere Stellen lesen die Vorwoche nach einem Planwechsel weiter ohne Planprüfung (25, 27e, 31, 48a), schon vorher so.
- Eine unbewertete zweite Fahrt mit gleicher Minutenzahl am selben Tag fehlt weiter in der Formkurve, schon vorher so.
- Markenrecht für „Caden“ ist nicht geprüft.

Bilder: `claude/bilder/f73-gespraech-de.png`, `claude/bilder/f73-gespraech-en.png`, `claude/bilder/f73-coach-caden-de.png`, `claude/bilder/f73-coach-caden-en.png`
