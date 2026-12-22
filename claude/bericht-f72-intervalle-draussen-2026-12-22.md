# Bericht F72 – Fairere Wertung von Intervallen draußen, Version 275

- Branch: `feature/f71-sprints-trittfrequenz` (ein Pull Request mit F71)
- Grundlagen: `claude/fachregeln-f72-…` (mit Nachtrag), `claude/plan-f72-…`
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (JS-Syntaxprüfung erst in der CI) · Browser-Tests: alle 1237 ✓ · `--finger` 5 ✓

## Neu
- **Kurze Stopps** (mind. 5 Sek. unter 30 % FTP) werden in Intervallen ab 3 Min. herausgerechnet, höchstens 15 % der Dauer und 120 Sek. je Intervall.
- **Verkürzte Intervalle:** ab 90 % der Dauer voll, ab 80 % mit 0,75 gewertet, wenn die Leistung passt.
- **Unterbrochene Einheiten:** gelten als gelungen, wenn mindestens 85 % der geplanten Zeit im Zielbereich zusammenkommen und das Mittel höchstens 103 % der Obergrenze beträgt.
- **Zeit fehlte / kürzer und härter:** eigene Hinweise statt „zu schwach“, ohne Vorschlag zum FTP-Senken.
- **Pyramiden** (6-10-14-10-6) werden je Stufe gesucht; vorher galten sie auch perfekt gefahren als „darunter“.

## Schutz
- Leistungsgrenzen (97/85/103 %) unverändert. Zu leicht gefahrene Einheiten werden nie besser gewertet als vorher, der FTP-Vorschlag steigt nie.
- Gespeicherte Bewertungen bleiben, wie sie sind. Neue Felder sind nur Zusätze (`gw`, `gs`, `sp`, `kz`, `ivz`, `ivh`, Logbuch `zf`).

## Nicht geprüft
- Alle Belege stammen aus künstlichen Fahrten, keine echte Fahrt verglichen.
- Auto-Pausen über 30 Sek. sieht die App nicht (wie bisher).

## Später
- Eigenes Urteil „Zeit fehlte“ für den KI-Coach (heute „lockerer“).
