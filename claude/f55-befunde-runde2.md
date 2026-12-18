# F55: Befunde Runde 2 (Stand a277a8e)

## Fachabnahme (Zeilen in src/js/25b-gesundheit-ansicht.js)
Wichtig:
F1. Wettkampftag (Z. 108, hgZeile Z. 144): keine Warnzeichen, Status „am Eventtag nicht gewertet“ bei r.z === 2.
F2. Satz zur kurzen Nacht (Z. 30) nur bei w.sl.lv > 0; sonst „Am Eventtag zeigt die App nur die Werte.“
F3. HFV-Verlauf (Z. 126): 7-Tage-Schnitt als kräftige Linie, Nächte als blasse Punkte. Legende: „Band: Normalbereich für deinen
    7-Tage-Schnitt, {lo} bis {hi} ms. Einzelne Nächte schwanken stärker.“
F4. Beschriftung (Z. 193, HG_M Z. 115): „Atmung, Tagesmittel“, „Sauerstoffsättigung (SpO2), Tagesmittel“.
F5. hgOvl (Z. 86): null zurückgeben, wenn weniger als 3 der letzten 5 Tage einen Garmin-Schlafwert haben (dann gelten Handwerte).
Hinweise:
F6. Englisch (en.json Z. 9109–9113): „nothing notable“ statt „normal“, z. B. „Nothing notable in your night values, the plan fits.“
F7. Erklärtext (Z. 172) ergänzen: „Die Grenze beim Ruhepuls (+5 Schläge) ist ein Erfahrungswert, die 14 Nächte eine Annahme der App.“
F8. HG_GEGEN R4a–c (Z. 35): „deine von Hand eingetragenen Morgenwerte sind auffällig“.
F9. Seite und hgSub (Z. 187) nutzen hgGegen() wie die Karte.
F10. Krankheitsfrage auf der Seite nach der Antwort ausblenden.
F11. Fitnessalter und VO2max (Z. 194) ganzzahlig.
F12. SpO2-Verlauf mit fester Achse 85–100 %.

## Design-Prüfung (Zeilen in 25b, Bilder claude/bilder/f55-pruef-*.png)
Wichtig:
D1. Karte verdrängt die heutige Einheit (Erholung zuerst mit Krankheitsfrage 577 pt, mit Coach 822 pt). a) Solange die Krankheitsfrage
    offen ist, keine Vorschlagsknöpfe, erst nach „Nein“ (hgKarte Z. 104, 107). b) Die zwei Knöpfe in eine Reihe (`!px-3`).
D2. Widerspruch mit auffälligem Wert: Überschrift nicht „Nachtwerte unauffällig“ mit grünem Haken, sondern neutral „Heute lieber locker“
    (hgKopf Z. 93, bei r.n > 0).
D3. Screenreader: aria-label des Kopf-Knopfs (Z. 109) verdeckt die Stufe. „Nachtwerte aus Garmin: {Stufe}. Öffnen“.
D4. Verläufe 7 Tage: y-Beschriftungen überlappen bei kleiner Spanne, erster Schritte-Balken ragt in die Beschriftung (hgChart Z. 118,
    123–125, 129). Untere Beschriftung weglassen/versetzen, linker Rand breiter, Schritte mit Tausenderpunkt.
D5. Schlaf- und Schritte-Balken mit abgeschnittener Grundlinie ohne Beschriftung (Z. 123, 129): Balken bei 0 beginnen lassen oder
    Schlaf als Linie mit Punkten wie die übrigen Werte.
D6. Widerruf-Rückfrage (hgWiderrufUi Z. 176–180): Fokus setzen wie in gmBedTrennen (`dykFocus(null, '[role=alertdialog]')`),
    Löschen-Muster (roter Rahmen, roter Knopf) der Trennen-Rückfrage übernehmen.
Hinweise:
D7. Grüner Meldungstext (Z. 106, 158) hat hell nur 4,08:1: Text in --ink, Haken in --ok.
D8. HFV-Band: dünne Randlinien (.hg-band).
D9. Ruhepuls-Diagramm: hohle Punkte in die Legende, Linien nicht nur über Farbe unterscheiden, Einheit „Schläge/Min.“ auch in den Wertezeilen
    (Z. 115, 132, 145).
D10. „Zu wenige Werte“ nur einmal je Abschnitt (Z. 120).
D11. Seitenlänge: Verläufe von Stress und Body Battery nach „Weitere Werte“ bzw. „Verlauf“ aufklappbar (Z. 198).
D12. Hinweis zu Garmins Bedingungen auf „Heute“ (gmBedKarte in 25c) kürzen, mit Verweis auf die Einstellungen.
D13. aria-label der Diagramme mit Einheit und Normalbereich (Z. 134).

## Code-Prüfung
Wichtig:
C1. `29-datensicherung.js:92` mit `25b:74`: „Rückgängig“ nach angenommenem Vorschlag lässt `S.hg.act` stehen; Karte zeigt weiter
    „Übernommen“, Vorschlag kommt nicht wieder. `act` und `kq` aus dem Schnappschuss nehmen bzw. `hgActHeute()` nur gelten lassen, wenn die
    Einheit noch markiert ist. Test auf das Ergebnis nach Rückgängig (Test `tests/garmin-gesundheit.test.js:267` prüft nur bkUndo).
C2. `29-datensicherung.js:90-93` mit `25a:87-90`: Wiederherstellen nimmt immer den Stand von jetzt und verliert so nicht widerrufene Werte
    (a: „Alles zurücksetzen“ dann Rückgängig; b: Sicherungsdatei laden, dann Schnappschuss zurückholen). Festlegung: Werte des Schnappschusses
    nur verwerfen, wenn seit dem Schnappschuss widerrufen oder getrennt wurde (Zeitstempel des letzten hgWeg außerhalb von S, Vergleich mit
    v.at); sonst Werte des Schnappschusses behalten. „Alles zurücksetzen“ gilt nicht als Widerruf (Rückgängig bringt die Werte zurück,
    Schnappschüsse rotieren wie bei den übrigen Daten heraus). Tests für beide Fälle.
C3. `25b:72`: englische Einträge fehlen für "{0}: etwas kürzer" und "Deine Nachtwerte sprechen heute für Erholung."; Fall in den
    Englisch-Test aufnehmen.
Hinweise:
C4. `lib/garmin-gesundheit.mjs:66`: n401 zählt Anfragen statt Teile; verschiedene Teile zählen bzw. erst am Ende entscheiden.
C5. Nachtwerte wirken über hgOvl → I.ovl mittelbar auf das KI-Paket (06:19 → 48a:87 → 48b:31, 48j:81). Festlegung: Im Paketpfad der KI
    hgOvl ausblenden, wenn S.hgKi fehlt (dort gelten dann die Handwerte wie bisher), damit „ohne Zustimmung identisch“ in jeder Lage stimmt. Test.
C6. `25b:116, 193`: Zahlenschreibweise auf Englisch (Dezimalpunkt, Tausenderkomma).

## Tester (Stand 2c814b6: 877 bestanden, 1 rot)
T1. Roter Test `garmin-gesundheit-abnahme › Vorschlag: nach Rückgängig behauptet die Karte nicht mehr „Übernommen“` = C1.
    Festlegung: Nach Rückgängig erscheint der Vorschlag wieder.
