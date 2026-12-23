# Bericht F74 – Caden beantwortet Fragen zu Training und Ernährung

## Eckdaten
- Branch `feature/f74-caden-wissen`, Version 283, Build 20261223193911, noch kein Pull Request
- Enthält: Wissensantworten, Sprachsymbol mittig ohne Schriftzug, Wochengrenze (100 beantwortete Fragen, 200 Anfragen je Gerät)
- `tools/check.py` ✓ (ohne Node-Syntaxprüfung) · Tests: 1.392 von 1.393 bestanden. Der eine Fehlschlag (`entkopplung`, Titel bei 375 pt
  dreizeilig statt zweizeilig) tritt auf diesem Mac genauso auf dem unveränderten main (Version 282) auf.

## Messung mit der echten KI (23.12.2026, 31 von 44 Anfragen, 4,67 $, Obergrenze erreicht)
Kalt = erste Frage nach einer Pause über 5 min. Warm = direkte Nachfrage. Je Zelle nur 1 bis 5 Anfragen, die Zeiten sind Anhaltspunkte.
Gemessen ist nur die KI selbst, ohne Netz, Server, Umschrift und Stimme.

| Variante | Zeit kalt | Zeit warm | Kosten kalt | Kosten warm |
|---|---|---|---|---|
| F74 (Opus 5.5, Fast Mode) | 1,2–3,0 s | 1,5–3,3 s | 32 ct | 3–5 ct |
| ohne Wissensteil (Stand davor) | 1,4–3,1 s | 1,6–2,0 s | 28 ct | 3–4 ct |
| schlanker Prompt | 1,3–4,3 s | 1,9–3,9 s | 24–26 ct | 3–5 ct |
| wenig Denken (effort low) | 1,6–1,9 s | 1,3–1,7 s | 32 ct | 3–4 ct |
| Zwischenspeicher 1 h | 4,2 s | 4,3 s | 54 ct | 7 ct |
| Sonnet 5.6 | 4,7 s | 6,8 s | 8,5 ct | 1,6 ct |
| Haiku 5.5 mit Denken | 6,2 s | 5,9 s | 0,5 ct | 0,1 ct |
| Haiku 5.5 ohne Denken | 3,1 s | 1,8 s | 0,4 ct | 0,05 ct |

- Der Prompt hat rund 31.400 Tokens, nicht 18.500 wie geschätzt. Die Pauschale bei Abbruch ist angepasst.
- 19 $ reichen für etwa 58 Einzelfragen oder 143 Fragen in Dreier-Gesprächen im Monat (13 bis 33 je Woche), alle Geräte zusammen.
- Normales Tempo statt Fast Mode halbiert die Kosten rechnerisch (nicht gemessen, auch die Zeit nicht).
- Antworten: 26 von 31 liefen unverändert durch. Dreimal lehnte die App „Samstag länger?“ richtig ab (harte Einheit), einmal
  verwarf sie bei „effort low“ eine brauchbare Antwort. Ein weiterer Satz fiel weg (schlanker Prompt).
- Haiku ist nur an einer Koffeinfrage mit Nachfrage geprüft, nicht an Planänderungen.

## Offen
- Haiku ohne Denken an Planfragen und am ganzen Fragenkatalog messen (geschätzt unter 0,50 $), dann über das Modell entscheiden.
- Antwortzeit außerhalb der KI (Aufnahmeende, Umschrift, Server, Stimme) ist nicht gemessen.
- `COACH_BUDGET_TOKENS` in Netlify prüfen: gilt jetzt nach Preis (250.000 = 1 $); löschen oder 4.750.000.
- Dezember-Zähler enthält noch die alte, zu niedrige Zählung. Bis Monatsende schützt nur das 20-$-Limit bei Anthropic.
- Auf dem iPhone nicht geprüft. Quellen meist nur als Kurzfassung gelesen, Datenschutztext rechtlich ungeprüft (in der App ausgeblendet).
