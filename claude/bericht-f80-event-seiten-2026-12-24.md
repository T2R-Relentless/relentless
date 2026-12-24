# Bericht F80 – Event-Seiten als Grafik, Kohlenhydrat-Laden mit Mitzählen

## Eckdaten
- Branch `feature/f80-event-seiten` (Basis `760edda`, Version 285), Version 286, noch kein Pull Request
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (JS-Syntax hier nur ersatzweise geprüft, kein Node am Mac; die CI prüft sie) · 1499 Tests ✓ · 5 Finger-Tests ✓
- Grundlage: Entwurf der fünf Event-Seiten, dazu in dieser Sitzung „Bau das mitzählen ein“

## Umsetzung
- **Zielzeit-Check:** Skala mit heute, Prognose und nötig, Urteil als Marke, „Was hilft“ mit Zeitgewinn je Hebel. Neue Zeile auf der Event-Seite; vorher führte kein Weg dorthin.
- **Pacing-Plan:** Höhenprofil in den Zonenfarben der App, darunter die Abschnitte mit Obergrenze in Watt. Ohne Streckenprofil drei Regelbalken.
- **Ernährung am Renntag:** Gramm je Stunde als Balken, darunter Flasche, Gel und Riegel je Stunde, danach „Davor, unterwegs und danach“ zum Aufklappen.
- **Kohlenhydrat-Laden:** Stand gegen Zielbereich, Mahlzeiten antippen (halb, ganz, eineinhalb), acht Lebensmittel zur Schnellauswahl, eigene Gramm, Summenleiste beim Scrollen, Zeile auf „Heute“ an den zwei Ladetagen.
- **Anforderungsprofil:** Balken für das, was das Event verlangt, dazu „Darauf kommt es an“.
- Aufbau-Animation nach F79, Deutsch und Englisch, hell und dunkel, Hinweise in „Wusstest du schon?“, Neuigkeiten-Eintrag.

Code: `src/js/32a-event-grafik.js`, `src/js/32b-event-laden.js`. Bilder: `claude/f80-bilder/final-*.png`

## Daten beim Mitzählen
- Gespeichert wird nur im Gerät, nach Datum (`S.kl`), Einträge älter als 30 Tage werden gelöscht.
- In der Sicherungsdatei enthalten, nicht in den internen Schnappschüssen.
- Nicht im Coach-Paket, nicht in der Statistik. Plan, Prognose und Hinweise sind mit und ohne Zählung gleich.

## Fehler, die dabei behoben wurden
- „Nötig in Watt“ ließ Renntag-Hebel und kurze Long Rides außer Acht und konnte dem Urteil widersprechen. Jetzt steht überall dieselbe Zahl. Vorhandene Werte ändern sich dadurch einmalig, der Trainingsplan nicht.
- „Mehr Windschatten“ wurde auch beim Einzelzeitfahren und bei Fahrweise „Solo“ vorgeschlagen, dort ist es verboten bzw. unpassend.
- Ab 14 Tagen vor dem Event wirbt der Zielzeit-Check nicht mehr für mehr Training.
- An den Ladetagen öffnete sich der Reiter „Renntag“ statt „Vorbereitung“.

## Tests
- Neu: `tests/event-grafik.test.js`, `tests/event-laden.test.js`.
- Vergleichsstände `plan`: nur Event-Seiten und Versionszeile. Einheiten und Wochen sind unverändert.

## Abweichungen vom Entwurf
- Anforderungsprofil ohne „du heute“ und ohne fehlende Watt: Die App hat dafür nur Stufen.
- Pacing zeigt Obergrenzen statt einzelner Sollwerte, Abfahrten ohne Watt.
- Weggelassen: Natrium in Gramm, Aero-Haltung, Durchschnittsleistung, „2 Teller Reis“.
- „2 kg leichter“ steht nicht unter „Was hilft“, um keinen Abnehmdruck zu machen. Im Plan-Check bleibt es.
- Ohne Leistungsmesser Zeit und Prozent statt Watt.

## Offene Fragen und Vorschläge
- Unter 18: kein Mitzählen und keine Gramm auf der Ladeseite (umgesetzt). Andere Stellen der App zeigen weiter Grammziele.
- „Gut versorgt“ ab 8 g pro kg, also vor dem Zielbereich ab 10 g pro kg (umgesetzt).
- Eigene Aufgaben: „Knapp“ ist weit gefasst; Pacing-Plan und Saisonübersicht nennen für dasselbe Event verschiedene Watt; Riegel und Gels in der angebrochenen letzten Stunde.
- Nicht geprüft: iPhone/Safari, VoiceOver, große Systemschrift, Zählen in zwei Tabs.
