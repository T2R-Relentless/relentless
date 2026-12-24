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
- **Wattbereiche:** Event-Karte und Pacing-Seite nennen für dasselbe Rennen verschiedene Werte (Beispiel: 186–212 W „Im Feld (Ø)“ gegen 218–238 W „Flach“ als Obergrenze). Bestand vorher, fällt durch den neuen Link eher auf.
- **System-Zurück für Android:** eigene Aufgabe mit Gerätetest.
- **Nicht geprüft:** iPhone/Safari, VoiceOver, große Systemschrift.

## Zum Ansehen und Veröffentlichen
- Vorschau: Netlify-Adresse nach dem Pull Request
- Veröffentlichen: „Ja, hochladen“
