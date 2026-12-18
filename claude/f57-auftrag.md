# F57 Gesundheitsdaten – Auftrag und Entscheidungen des Nutzers (18.12.2026)

Auftrag, wörtlich: „"Nachtwerte aus Garmin" umbenennen in "Gesundheitsdaten". Weitere Werte/Auswertungen wie Body Battery hinzufügen.“

Entscheidungen des Nutzers:
- Werte: alle vier Gruppen aus `claude/garmin-weitere-werte.md` (Abschnitt A, soweit dokumentiert):
  1. Body Battery: Tageskurve, geladen/entladen, Wert beim Aufwachen, Laden im Schlaf
  2. Schlaf: Schlafphasen, Schlafwert 0–100 (Schlüssel erst nach echtem Abruf sicher), Aufwachzahl, Schlafbedarf
  3. Stress und Erholung: Dauer je Stressstufe, Tageseinstufung, HFV-Status, Ruhepuls im 7-Tage-Mittel
  4. Aktivität und Körper: Intensitätsminuten, Kalorien, Stockwerke, Körperzusammensetzung
- Zustimmung: Datenschutzerklärung (Abschnitt 6a) ergänzen und einmaliger Hinweis auf der Seite; bisherige Zustimmung (`S.hgOk`, `S.hgKi`) gilt weiter, keine neue Zustimmung.
- Gliederung: oben die Einschätzung, darunter aufklappbare Abschnitte „Schlaf“, „Body Battery und Stress“, „Aktivität und Körper“. Keine Unterseiten.
- Begriff: „Gesundheitsdaten“ / EN „Health data“; KI-Schalter „Einschätzung aus Gesundheitsdaten an den KI-Coach geben“.

Planer-Vorgaben: Branch `feature/f57-gesundheitsdaten` auf `fix/hinweise-ausduennen`, lokal; Push erst nach Merge von PR 35 (dann Rebase auf main, `version.py neu`, ein PR). Neue Werte nur Anzeige: `HG_KERN`, Einschätzung, Plan unverändert. ids `fx-hg…`, Präfix `hg`, Speicherkürzel, `HG_SNAP`, DYK-Anker bleiben. Höchstens 2 Korrekturrunden. Kein Bewegungs-Prüfer.
Bisherige Regel aus F55: keine Garmin-Bewertungen/Texte übernehmen – für HFV-Status, Schlafwert-Einstufungen und Stress-Tageseinstufung legt der Trainingswissenschaftler neu fest, ob und wie.

Nachtrag (Entscheidung des Nutzers nach Fachregeln F57): „Aktivität und Körper“ = nur Intensitätsminuten. Kalorien, Körperzusammensetzung und Stockwerke weglassen.
Verbindlich sind die Fachregeln im Abschnitt „F57“ von `claude/garmin-gesundheit-fachregeln.md` (u. a. kein HFV-Status, keine Garmin-Texte, kein Garmin-7-Tage-Ruhepuls, Schlafwert/Schlafbedarf erst nach belegtem Schlüssel).

## Entwurf Neuigkeiten-Eintrag (für `WN_DATA` der neuen Version, nach Merge von PR 35 eintragen)
```
{"ic": "hg", "go": "fn:dykHgAb",
 "de": "Gesundheitsdaten: Die Seite unter Fortschritt heißt jetzt so und zeigt mehr von Garmin: Body Battery, Stressdauer, Schlafphasen und Intensitätsminuten, in aufklappbaren Abschnitten. Nur zur Ansicht, deine Einschätzung für heute bleibt gleich. Den Ruhepuls zeigt die App nur noch, wenn er wirklich einer ist.",
 "en": "Health data: the page under Progress now has this name and shows more from Garmin: Body Battery, stress duration, sleep stages and intensity minutes, in collapsible sections. For viewing only, your assessment for today stays the same. The app now only shows a resting heart rate if it really is one."}
```
