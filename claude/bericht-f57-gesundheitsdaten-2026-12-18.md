# Bericht F57 – Gesundheitsdaten

## Eckdaten
- Branch `feature/f57-gesundheitsdaten` (auf `origin/main` f2fbe49), Version 249, Build 20261218163310, `relentless-v86`. Noch kein Pull Request, nichts gepusht.
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (Node-Syntaxprüfung lokal übersprungen) · `tools/test.py` ✓ 906 Tests, 0 fehlgeschlagen (vom Code-Prüfer unabhängig bestätigt).

## Umsetzung
- **Umbenennung:** „Nachtwerte aus Garmin“ → „Gesundheitsdaten“ (EN „Health data“) in allen sichtbaren Texten, KI-Schalter „Einschätzung aus Gesundheitsdaten an den KI-Coach geben“, Datenschutzerklärung 6a ergänzt. Zustimmungen `S.hgOk`, `S.hgKi`, `S.gmBed` gelten weiter; ids, Anker, Speicherkürzel unverändert.
- **Neue Werte (nur Anzeige, ohne Wirkung auf Einschätzung, Plan, KI-Coach):** Schlafphasen, Aufwachzahl; Body Battery beim Aufwachen, Laden im Schlaf, geladen/verbraucht, Tageskurve (nur im Arbeitsspeicher); Stressdauer je Stufe; Intensitätsminuten über 7 Tage. Weggelassen nach Fachregel bzw. Nutzerentscheidung: HFV-Status, Garmin-Texte, Garmins 7-Tage-Ruhepuls, Kalorien, Körperzusammensetzung, Stockwerke. Schlafwert und Schlafbedarf vorbereitet, aber abgeschaltet, bis ein echter Abruf Schlüssel und Einheit belegt.
- **Gliederung:** oben Einschätzung, darunter zugeklappt „Verlauf“, „Schlaf“, „Body Battery und Stress“, „Aktivität und Körper“. Einmaliger Hinweis „Neu: weitere Werte von Garmin“ (zwei Sätze).
- **Ruhepuls nur echt:** zählt und erscheint nur mit gültigem Schlaf am selben Tag und wenn er nicht dem Tagesminimum gleicht. Ohne Uhr erscheint er nirgends; gespeicherte Altwerte werden bereinigt. Body Battery, Atmung, SpO2, Schritte, Intensitätsminuten nur an Tagen mit Uhr-Werten; die Body-Battery-Kurve nur, wenn heute oder gestern ein Uhr-Wert da ist.
- **Startseite:** Die Karte auf „Heute“ zeigt unter der Stufe bis zu vier Werte (Schlaf, HFV, Ruhepuls, Body Battery morgens), nur wenn vorhanden; Tippen öffnet die Seite.
- **Training Readiness:** von Garmins Personal API nicht geliefert, nicht nachgebaut; Gegenstück ist die eigene Einschätzung.
- Vermittler: 3 zusätzliche Abrufteile je Abgleich (erster 90-Tage-Abruf 14 statt 11), nur Datum und Zahlen.
- Bilder: `claude/bilder/f57-seite-hell.png`, `f57-seite-en.png`, `f57-heute-hell.png`, `f57-ohne-uhr-hell.png`.

## Tests
Verdichtung der neuen Felder (fehlend, leer, 204, fremder Aufbau), Grenzen, keine Wirkung auf Einschätzung und Coach-Paket, kein „Nachtwerte“ mehr (DE/EN), Zustimmungen nach Update gültig, Hinweis einmalig, Konto nur mit Fahrten ohne Ruhepuls und ohne Body Battery, Heute-Zeile. Vergleichsstände für Texte und Versionszeile neu geschrieben.

## Prüfer
Code-Prüfer: freigabefähig (eigene Nachstellskripte). Fachabnahme: ja. Design-Prüfer: passt.

## Abweichungen und Hinweise
- Heute/gestern: Liefert Garmins Einzeltagabfrage einen Ruhepuls, der vom Tagesminimum abweicht, zählt er (nur mit Schlaf) auch dann, wenn die Tagesübersicht nur das Minimum meldete. Fachlich vertretbar laut Trainingswissenschaftler.
- Uhrträger ohne Schlafaufzeichnung sehen keinen Ruhepuls mehr (gewollt).
- Hinweis-Titel „Neu: weitere Werte von Garmin“ und Textanfang „Neu von Garmin: …“ doppeln sich leicht.

## Offene Fragen und Vorschläge
- Nach dem ersten echten Abruf mit Schlafdaten: Schlafwert und Schlafbedarf freischalten (`GG_SS_KEY`, `GG_SB_MIN`) und prüfen, ob `restingHeartRate` ohne Uhr leer ist.

## Zum Ansehen und Veröffentlichen
- Vorschau: nach dem Hochladen im Pull Request.
- Veröffentlichen: „Ja, hochladen“.
