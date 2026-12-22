# F73: Coach heißt „Coach Caden“ (Version 277)

**Auftrag:** „Nimm Entwurf 2, schrieb aber Coach Caden und ersetze das Logo bei Frag Caden durch die vertikalen Balken der Sprachsteuerung“. Aussehen vorab an der Vorschau freigegeben („Ja so umsetzen“).

## Umgesetzt
- Kartenkopf (offen, eingeklappt, Wichtiger Hinweis): nur der Schriftzug COACH CADEN, Geist 900, schräg, Coach-Farbe, 23 px bzw. eingeklappt 19 px. Echter Text, Screenreader: „Coach Caden“.
- Knopf „Frag Caden“ / „Ask Caden“ mit den fünf Balken der Sprachsteuerung, unbewegt. Mit Spracheingabe steht dort wie bisher das große Symbol. Offenes Feld: Überschrift ohne Balken, weil das Mikrofon daneben dasselbe Symbol hat.
- Namensregel: „Coach Caden“ in Überschriften, Einstellungen, Menüpfaden und als Absender der Morgennachricht; „Caden“ auf Knöpfen und vor Antworten; „der Coach“ bleibt als Rolle im Fließtext.
- Suche findet „coach“, „caden“ und „persönlicher coach“.
- KI-Prompt: kennt den Namen und antwortet auf „Bist du ein Mensch?“ mit „Nein, kein Mensch: Ich bin Caden, der KI-Coach in der App.“
- Unverändert: Zustimmungen und ihre Nummern, gespeicherte Rückgängig-Texte, alte Neuigkeiten.
- Still ausgeliefert: Build-ID gleich, kein Neuigkeiten-Fenster.

## Prüfungen
- Alle Tests in drei Teilen gelaufen: 1253 grün, 1 veralteter Vergleichsstand (alter Name), neu geschrieben und danach grün. Finger-Lauf 5 von 5. Nach der Ergänzung im Prompt liefen die Tests zu Coach und Plan erneut.
- Code-Prüfung: freigabefähig. Design-Prüfung: passt (375 und 320 pt, hell und dunkel, DE und EN, Kontrast ab 6,7:1). Beide vor der Ergänzung „Bist du ein Mensch?“.

## Offen
- Antworten der echten KI auf „Wie heißt du?“ und „Bist du ein Mensch?“ sind nicht gemessen.
- „Caden, merk dir …“ geht als Frage an die KI statt direkt als Notiz (mit „Coach, merk dir …“ war es ebenso).
- Bei 320 pt bricht der Seitentitel in den Einstellungen in zwei Zeilen um.
- Markenrecht für „Caden“ ist nicht geprüft.

Bilder: `claude/bilder/f73-coach-caden-de.png`, `claude/bilder/f73-coach-caden-en.png`
