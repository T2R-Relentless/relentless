# Bericht F79 – Jede Datengrafik animiert

## Eckdaten
- Branch `feature/f79-grafiken-animiert` (Basis `f13f51a`, Version 284), Version 285, noch kein Pull Request
- Prüfungen: `tools/check.py --gegen origin/main` ✓ (JS-Syntaxprüfung nur in der CI, kein Node am Mac) · 1434 Tests ✓ · 5 Finger-Tests ✓
- Grundlage: „Animiere zudem jede Grafik in der App.“ und Inventar mit 76 Grafiken

## Umsetzung
- **Ein Mechanismus** für alles Neue: `src/js/27f-grafik-aufbau.js` (Präfix `ga`). `GA_REG` listet je Grafik die Teile und ihre Art, `gaLauf()` läuft einmal je `render()`.
- **Arten:** Linien zeichnen sich, Balken wachsen ab der Nulllinie, gestapelte Balken lückenlos nacheinander, Flächen und Punkte blenden ein, Stufen färben sich.
- **Ablauf:** höchstens 900 ms, Start bei Sichtbarkeit, bei jedem Seitenaufruf neu. Kein erneutes Abspielen beim Neuzeichnen; mittendrin geht es an derselben Stelle weiter. Wechsel des Zeitraums spielt neu ab.
- **Sofort fertig:** „Bewegung reduzieren“, Druck, Fehler, Browser ohne die nötigen Funktionen; Berühren einer Kurve mit Finger-Anzeige.
- **Zahlen und Achsen** werden nie animiert.
- **Animiert (Inventar-Nr.):** 25–69 und 74–76 neu; 7, 11 und 23 ergänzt; 9 und 10 auf den neuen Mechanismus umgestellt, Gesundheits-Balken wachsen jetzt.
- **Unverändert:** Startseite (bis auf Nr. 7), Logbuch-Diagramm, Wochenseite, Entkopplung/Effizienz/Ermüdungsresistenz, Saison-Skyline, Gesamtplan (bis auf Nr. 23).
- **Drumherum:** Hinweis in „Wusstest du schon?“, Neuigkeiten-Eintrag, Suche, Englisch.

## Bewusst ohne Aufbau
- 70–73: Balken für laufende Nachberechnung und Import zeigen echten Arbeitsfortschritt.
- 24: Uhr der Übungssequenz, läuft mit der Zeit.
- Ring um die Fahrtnote: fester Rahmen, stellt keinen Wert dar.
- Symbole, Legenden, Übungsbilder und -videos.

Bilder: `claude/f79-bilder/` (0, 300, 600 ms und Ende)

## Tests
- Neu: `tests/grafik-aufbau.test.js` (25), darunter ein Wächter: Eine neue Grafik ohne Eintrag in `GA_REG` oder `GA_AUS` lässt den Test scheitern.
- Endbild pixelgleich mit Version 284 in allen verglichenen Ansichten.
- Angepasst: `garmin-gesundheit-grafik`, `leistungsprofil`, `gesamtplan` (jeweils wegen des neuen Mechanismus).
- Vergleichsstände `plan-*.json`: nur Version und Build.
- Laufzeit `gaLauf` bei 4-facher Drosselung: höchstens 6,1 ms (Gesundheit), Ziel unter 8 ms.

## Abweichungen vom Plan
- Über 110 Teile (Plan: 60) blenden die Teile gemeinsam ein, damit ein Jahr Wochenbalken noch wächst.
- Das Höhenprofil blendet ein: Wachsende Stücke zeigten kurz falsches Gelände.

## Offene Fragen und Vorschläge
- Nicht geprüft: iPhone/Safari, Flüssigkeit in Echtzeit, Höhenprofil mit über 110 Teilen, Vollbild der Formkurve als Bild.
- Gering: In der Wochenbilanz ist die Schraffur von „Fehlt“ während des Wachsens kurz gestaucht.
- Nebenbefund, älter: In der englischen Fahrt-Auswertung steht „Ziel: 36 Min. in Z4 Schwelle oder höher …“ auf Deutsch (`27-grafiken.js:129`).
