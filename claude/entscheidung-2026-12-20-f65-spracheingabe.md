# F65 – Spracheingabe und -steuerung · Version 264

**Ergebnis:** Neben „Frag den Coach“, im Befinden, in den Fahrtnotizen und in der Logbuch-Suche gibt es ein Mikrofon. Auf „Heute“ ersetzt eine große lila Schallwelle den Kasten „Frag den Coach“, Schreiben geht über das Tastatur-Symbol unten rechts. Antippen, sprechen: die Welle schwingt, der Rand der App leuchtet; nach 1,5 s Pause stoppt die Aufnahme. Der erkannte Text steht im Feld, du kannst ihn korrigieren und schickst ihn selbst ab. Wenn du gesprochen hast, liest die App die Antwort des Coaches vor. Das lässt sich abschalten.

**Ansehen:** Bilder `claude/bilder/f65/` (375 pt, hell/dunkel, DE/EN) · Branch `feature/f65-spracheingabe`, noch nicht hochgeladen
**Prüfungen:** check.py ✓ · 1071 Tests ✓ (Endstand) · Code ✓ · Datenschutz ✓ · Design ✓ · Fachlich ✓ (2 Korrekturrunden, alle wichtigen Befunde eingearbeitet)

## So funktioniert es
- **Erkennung:** Die App schickt die Aufnahme über den Netlify-Vermittler an Groq (`whisper-large-v3-turbo`, USA). Zurück kommt nur Text. Die Aufnahme wird nirgends gespeichert. Claude nimmt kein Audio an, deshalb braucht es diesen Zwischenschritt.
- **Vorlesen:** Die Stimme kommt von Google Chirp 3 HD über den EU-Endpunkt. Wenn der Dienst nicht erreichbar ist, liest die Systemstimme vor. Bei Warnzeichen wird nur der feste Warntext mit dem Notruf 112 vorgelesen.
- **Steuerung:** Was du sagst, läuft durch dieselben Prüfungen wie getippter Text. Ohne Tipp auf „Senden“ passiert nichts.
  - Direkt, mit Rückgängig: Notiz speichern, „müde“ mit Ursache (Schlaf oder Stress).
  - Nur mit Tipp: krank, erkältet, Schmerzen, Warnzeichen.
  - Nur mit Bestätigung: Planänderungen, Verschieben (immer über die Coach-Prüfung), Löschen.
  - FTP und Gewicht öffnen nur die Seite mit vorausgefülltem Wert. Bei einer Abweichung über 20 % wird nichts vorausgefüllt.
- **Verneinungen** („kein Stress“, „nicht schlecht geschlafen“) ändern nichts. Warnzeichen erkennt die App trotz Verneinung.
- **Kopfverletzung** („Kopf gestoßen“, „gestürzt, Kopf tut weh“): Warnhinweis mit ärztlicher Abklärung und den Notruf-Zeichen.
- **Grenzen:** höchstens 60 s je Aufnahme, 15 min am Tag (Anzeige „x von 15 Min.“ in den Einstellungen), dazu ein Monatsbudget am Server. Unter 16 gibt es kein Mikrofon.
- **Einwilligung:** einmalig und eigens für die Sprache (Art. 9 DSGVO), widerrufbar in den Einstellungen. Die Datenschutzerklärung nennt Groq (USA) und Google (EU).
- **Pflichtteile:** „Wusstest du schon?“ mit Sprung zum Mikrofon, „Neu in dieser Version“, Englisch.

## Geprüft wie verlangt
- **Claude und Audio:** Die Claude-API nimmt nur Text, Bilder und Dokumente an, kein Audio.
- **Preise** (Stand 20.12.2026):
  - Groq: 0,04 $ je Stunde, mindestens 10 s je Aufnahme. Quelle: console.groq.com/docs/speech-to-text
  - Google Chirp 3 HD: 30 $ je 1 Mio Zeichen, 1 Mio Zeichen im Monat gratis. Quelle: cloud.google.com/text-to-speech/pricing
  - OpenAI fällt weg: Die Stimmen werden am 06.01.2027 abgeschaltet, die Umschrift am 26.02.2027.
- **Kosten je Nutzer und Tag:**
  - typisch 3 Aufnahmen und 3 vorgelesene Antworten: etwa 0,026 € (rund 0,77 € im Monat)
  - höchstens 15 min Aufnahme und 9.000 Zeichen: etwa 0,26 €
  - Über 95 % davon entfallen aufs Vorlesen. Im Gratiskontingent sind das rund 1.100 typische Nutzertage im Monat.
- **iOS-Home-Bildschirm-App:** Das Mikrofon funktioniert. iOS fragt aber bei jedem App-Start neu nach der Erlaubnis. Das ist ein offener WebKit-Fehler (327237), die App weist darauf hin.
- **Header:** `Permissions-Policy` stand auf `microphone=()` und hat das Mikrofon gesperrt, jetzt steht dort `microphone=(self)`. Die CSP bleibt unverändert, weil die Stimme über den AudioContext läuft und nicht über `blob:`.

## Deine Entscheidungen
1. **Stimme „Charon“** (männlich, ruhig, DE und EN) – A: so lassen · B: weibliche Stimme (z. B. „Kore“) → **Empfehlung A**, du kannst sie nach dem ersten Hören in der Vorschau noch tauschen, das ist eine Zeile.
2. **„Helm“ und „auf den Kopf“ nur zusammen mit einem Sturz als Warnzeichen** – A: so · B: immer → **Empfehlung A**, sonst sperrt „Welchen Helm soll ich kaufen?“ die Frage.

## Bevor du „Ja, hochladen“ sagst (bei Netlify)
- **Umgebungsvariablen anlegen:**
  - `GROQ_API_KEY` (Umschrift)
  - `GOOGLE_TTS_API_KEY` (Stimme, API-Schlüssel nur für die Text-to-Speech-API freigegeben)
  - optional `SPRACHE_BUDGET_CENT` (Monatsbudget in Cent, sonst 500 = 5 €)
- **In der Groq-Konsole „Zero Data Retention“ einschalten.** Der Datenschutztext sagt „ohne Aufbewahrung“. Ohne diesen Schalter hebt Groq Fehler-Logs bis zu 30 Tage auf.
- **Bei Groq und Google ein Ausgabenlimit setzen.**

## Worauf du in der Vorschau achten kannst
- Auf „Heute“ das große Mikrofon antippen und einen Satz sagen: Steht der Text richtig im Feld?
- Auf dem iPhone in der Home-Bildschirm-App: Wie klingt die Stimme?
- Sag „Ich habe schlecht geschlafen“: Die Einheit wird leichter, „Rückgängig“ stellt sie wieder her.

## Risiken
- **Tagesgrenze:** Am Server zählt sie je Funktionsinstanz, sie greift also nur bestmöglich. Hart ist nur das Monatsbudget.
- **Sätze aus echter Umschrift:** Die Wortlisten sind mit getippten Testsätzen geprüft, noch nicht mit echten Aufnahmen. Das sollten die ersten Tage in der Vorschau zeigen.
- **Ungewollte Müdigkeit:** „Mach weniger“ zählt, wie schon vor F65, als „müde“ im 7-Tage-Zähler. Das korrigiere ich besser in einer eigenen Fehlerkorrektur.

**Freigegeben:** „Ja hochladen“ am 20.12.2026 (ein Pull Request, ein Push)
