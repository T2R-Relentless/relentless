# Bericht F82 – Navigation vereinfachen, Paket 1

## Eckdaten
- Branch `feature/f82-navigation-zurueck`, Version 288, Build 20261224222923, relentless-v125. Pull Request: noch keiner (wartet auf „Ja, hochladen“)
- main mit F81 (Version 287, PR 70) ist eingearbeitet
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (ohne JavaScript-Syntaxprüfung, Node fehlt lokal; die CI prüft sie) · volle Tests: 1587 bestanden, 0 fehlgeschlagen; Finger-Tests: 5 bestanden (Stand 4dfdb9c)

## Umsetzung
1. **Echtes Zurück** (`18-navigation.js`, Präfix `nv`; `20-startseite-mehr.js`): Verlauf als Stapel mit höchstens 30 Orten, nur im Speicher. Gemerkt werden Seite, Woche, Tag, Fahrt, Event und Scrollposition.
   - Alle Sprünge einer Aktion zählen als ein Schritt. Hinweise, Suche und Neuigkeiten zeigen beim Zurück deshalb keine Zwischenseite mehr.
   - Untere Leiste und Logo leeren den Verlauf. Der Knopf nennt immer sein echtes Ziel und erscheint auch auf Woche, Heute, Logbuch und Fortschritt, wenn man gezielt dorthin gesprungen ist.
   - Bearbeiten und Abbrechen einzelner Angaben führen zur Ausgangsseite. Eine vollständige Planänderung endet weiter auf Heute.
   - Nach Mitternacht gilt der neue Tag. Bei Planwechsel und kürzerem Plan wird die gemerkte Woche zurückgesetzt.
2. **Direktsprünge:** Rechner-Knopf im Wissen (war defekt), „Selbst eintragen“ (maximale Herzfrequenz), „Ort festlegen“ (Wetter).
3. **Antippbare Karten**

| Seite | Stelle | Ziel |
|---|---|---|
| Fortschritt | Countdown, Skyline, Summen, nächster Meilenstein, Tage | Event bzw. Gesamtplan, Gesamtplan, Logbuch, Fitness-Checks bzw. Event, Tag in der Woche |
| Woche | Kopfzeile | Gesamtplan |
| Woche, Renntag | Pacing-Plan, Ernährungsstrategie | Seiten dieses Events |
| Woche, bewertete Fahrt | „Ganze Fahrt ansehen“ | Fahrt im Logbuch |
| Gesamtplan | Events | Event bzw. Saisonkarte |
| Fahrt | Belastung, Leistung (NP), FTP | Formkurve, Leistungsprofil, Leistung |
| Bestwerte, hochgeladene Fahrten | Eintrag | Fahrt |
| Event-Karte | Zielzeit, Am Start, Pacing | Zielzeit-Check, Formkurve, Pacing-Plan |
| Plan-Check | Zielzeit bzw. FTP-Prognose, „So kommt die Prognose zustande“ | Zielzeit-Check bzw. Leistung |

- Hinweis „Zurück und antippbare Karten“ (`nvk`), Suche, Coach-Katalog, Neuigkeiten und englische Texte sind ergänzt.
- Bilder: `claude/f82-bilder/`

## Nachtrag 25.12.2026: gleiche Watt-Bereiche
Auftrag des Nutzers: „Behebe davor noch den Fehler mit den unterschiedlichen Watt-Bereichen“.
- **Ursache:** Die Karte rechnete mit erwarteter FTP, Prognosezeit und Regeln je Art, die Pacing-Seite mit heutiger FTP, eigener Fahrzeit und einer Regel für alle.
- **Lösung:** Beide nehmen Grenzen (`egPaceZ`) und Zeilen (`egPaceRows`) aus derselben Quelle, mit heutiger FTP und derselben Fahrzeit.
- **Beispiel** (75 km, 600 hm, FTP 256 W), Karte und Seite: Feld Ø 172–197 W, allein im Flachen 215–236 W, Anstiege bis 256 W.
- **Renntag:** Heute-Karte, Tagesansicht und Kalender nennen keinen eigenen Bereich mehr, sondern „Renntempo, siehe Pacing-Plan“. In der App ist das antippbar, wenn eine Strecke eingetragen ist.
- **Trainingsplan, FIT und ZWO:** vor und nach der Änderung Byte für Byte gleich (5 Pläne, 40 Renntage).
- **Tests:** neue Datei `tests/pacing-watt.test.js`. Voller Lauf: 1604 bestanden, 0 fehlgeschlagen, dazu 5 Finger-Tests.
- Fachliche Abnahme und Code-Prüfung bestanden. Die Punkte der Design-Prüfung sind umgesetzt.

## Nebenbei behoben
- Unterseiten stürzten ab, wenn der Plan kürzer wurde als die gemerkte Woche.

## Tests
- Neu: `tests/navigation.test.js` mit 38 Tests.
- Fünf alte Erwartungen umgestellt: Zurück führt jetzt zum Ausgangsort statt zur festen Elternseite.
- Vergleichsstände `plan-*`: nur Beschriftung des Zurück-Knopfs, Versionsnummer und Zeilenumbrüche. Trainingseinheiten unverändert.

## Abweichungen vom Auftrag
- **Zurück-Taste und Wischgeste des Systems:** nicht enthalten. Ohne echtes Gerät nicht verlässlich prüfbar, eigene Aufgabe.
- **Skyline** führt zum Gesamtplan statt zur einzelnen Woche, die Balken sind schmaler als 44 pt.
- **Weggelassen:** Wechsel zwischen den Event-Unterseiten, Fahrt → geplanter Tag, Fahrt → Entkopplung, Höhepunkte in Rückblicken, kleine Zeile „FTP am Eventtag“ im Plan-Check. Gründe: gehört zu späteren Paketen oder ginge nur mit sichtbarem Umbau.
- Erklärungen zu Fachbegriffen (NP, TSS, FTP) entfallen innerhalb der neuen Knöpfe.

## Offene Fragen und Vorschläge
- **Bewertung nach dem Hauptevent:** Die Fahrtbewertung nutzt für den Tag des Hauptevents weiter den technischen Bereich 60–85 % FTP (13-fahrt-bewertung.js:203–211, 466–473; 27-grafiken.js:69, 115). Wer nach Pacing-Plan fährt, kann „zu hart“ angezeigt bekommen. Bestand vorher, nur im Code gelesen. Eigene Aufgabe, weil es die Bewertung ändert.
- **Lange Rennen (ab 6 Std.):** Die Zeile sagt „ab der Hälfte“, der Plantext „im letzten Drittel“. Die Watt sind gleich. Der Plantext blieb bewusst unverändert.
- **Garmin-, Zwift-Export und Coach-Paket** enthalten am Eventtag weiter den technischen Bereich.
- **System-Zurück für Android:** eigene Aufgabe mit Gerätetest.
- **Nicht geprüft:** iPhone/Safari, VoiceOver, große Systemschrift.

## Zum Ansehen und Veröffentlichen
- Vorschau: Netlify-Adresse nach dem Pull Request
- Veröffentlichen: „Ja, hochladen“
