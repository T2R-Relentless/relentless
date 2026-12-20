# Bericht: Fitness-Check-Abstand nach verschobenem Check (Fix, Version 258)

**Meldung:** Check verschoben, diese Woche gemacht; die App plante nächste Woche schon den nächsten.

**Ursache:** Die Abstandsregel (5 Wochen, Fachregel 22.11.2026) hing an Merkern (`testDue`, `owedSince`), die nach dem Nachholen
gelöscht oder überschrieben werden. Danach kam die alte reguläre Testwoche zurück.

**Lösung** (`src/js/06-fitness-checks.js`): `testDoneWks` sammelt Wochen mit tatsächlich gemachtem Check (Ergebnis, als erledigt
markiert, gefahrene Einheit „Fitness-Check …“). Jede solche Woche außerhalb der regulären Testwochen ist Anker; der nächste
reguläre Check kommt frühestens 5 Wochen danach (nie in Erholung, Taper, Woche vor Taper). Gemachte Checks bleiben fest.
Zwischenevents wie „C-Event: Testrennen“ zählen nicht (Befund Code-Prüfung, behoben).

**Prüfung:** Fehlertest vorher rot, jetzt grün; volle Suite 1050/1050; `check.py` grün. Code-Prüfung: freigabefähig.
Fachabnahme: freigegeben (5 Wochen passen, Variante A).

**Offen / Folgeaufgaben:**
- FTP-Ziel: Der Abschlusstest bleibt fest, auch wenn kurz davor nachgeholt wurde (Empfehlung: später Hinweis „freiwillig“).
- `retest()` legt einen Wiederholungscheck nach 2 Wochen an (bewusste Nutzerwahl, fachlich auch „nah“).
- Die schon erzeugte Woche ändert sich erst nach dem Update; ggf. Woche zurücksetzen.
