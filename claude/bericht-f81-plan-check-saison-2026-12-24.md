# Bericht F81 – Plan-Check und Saison als Grafik

## Eckdaten
- Branch `feature/f81-prognose-saison` (Basis `5944db9`, Version 286), Version 287, noch kein Pull Request
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (JS-Syntax hier nur ersatzweise geprüft, kein Node am Mac; die CI prüft sie) · 1549 Tests ✓ · 5 Finger-Tests ✓
- Grundlage: Entwurf „Prognose und Saison“, freigegebenes Standbild `claude/f81-bilder/standbild-plan-check.png`

## Umsetzung
- **Plan-Check:** Fahrzeit groß, FTP klein; Kurve mit Verlauf, Prognose, Spanne und nötiger FTP; drei Zeilen „Heute, Training nach Plan, Prognose“; Balken, was die Prognose ändern würde. Rechenweg, Hebel und Saisonteil eingeklappt.
- **Saison und Events:** Zeitstrahl mit Phasen, Fitness und Fahnen A/B/C, darunter die Events; ab acht Events ist ein Teil eingeklappt.
- **Ab 14 Tagen vor dem Event:** keine Vorschläge für mehr Training, Hinweis zur Erholung zuerst.
- **Ausgefallenes Training:** Hinweis, dass die Prognose zu optimistisch ist, eigener Wortlaut nach Krankheit. Wer nichts einträgt, sieht nur einen neutralen Satz.

## Geänderte Zahlen
- **Fitness am Event** zeigt überall den Stand am Start, ohne die Belastung des Rennens. Der Wert ist meist niedriger. Form und Urteile sind gleich.
- **Nötige FTP** im Verlauf, in den Fitness-Checks und bei Watt pro Kilo kommt aus dem Plan-Check und fehlt ohne eigene Zielzeit oder Leistungsmesser.
- **Hauptevent mit Zielzeit:** Die Marke entspricht überall dem Plan-Check. Andere Events heißen „Form passt“ oder „Form beachten“.
- Plan und Einheiten sind unverändert (Vergleichsstände `plan`).

## Fehler, die dabei behoben wurden
- Hinweis und Optionen-Fenster nannten beim Zeitfahren verschiedene Zeiten (1:10 und 1:15).
- „Bestmöglich“ statt „Erreichbar“, wenn genau die Obergrenze der Stunden reicht.
- Die Vorschau beim Bearbeiten von Events zeigte eine andere Fitness als die Event-Karte.
- „A-Events in der Formspitze“ stand auch bei müder Form auf „ja“.
- Lücken in der englischen Formkurve.

## Nicht geprüft
- iPhone und Safari, VoiceOver, große Systemschrift

## Später
- Prognose mit den tatsächlich gefahrenen Stunden rechnen
- Urteil zur Form auf den Stand am Start umstellen (braucht neue Grenzwerte)
- Weite Grenze von „Knapp“
