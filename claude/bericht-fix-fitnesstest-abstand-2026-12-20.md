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

---

# Teil 2: Coach beantwortet allgemeine Trainingsfragen

**Meldung:** „Ist Joggen nützlich oder kontraproduktiv fürs Radfahren?“ → nur Ersatztext.

**Ursache:** Prompt erlaubte `wissen` nur zu Einheitentypen und lehnte Fragen „ohne Bezug zum Radtraining“ ab; die lokale
Ausgabeprüfung verwarf natürliche Antworten (Körperwörter, „zusätzlich“, Zahlwörter, Ess-Wörter). Probe: 10 von 15 guten
Antworten → Ersatztext.

**Lösung:** Prompt `wissen` erweitert (Ausgleichssport, Kraft, Dehnen, Schlaf, Höhe, Rennvorbereitung, Essen ohne Mengen),
ablehnen nur ohne Sportbezug. Ausgabeprüfung nur bei `wissen` gelockert (Körperwörter als ganze Wörter, feste Zahlentabelle
Option B), dafür gezielte Sperren (Befund/Besitz „dein Knie“, Diagnose, Diät, Masken, Ausgleichssport am Ruhetag, Laufen hart
oder vor dem Check, eigener Schlaf). Prüfung der Frage, Ersatztext, Medizin-/Präparatsperren unverändert. Regeln:
`claude/fachregeln-coach-wissen.md`.

**Prüfung:** Fachabnahme mit Auflagen (umgesetzt), Code-Prüfung 2 Nachrunden; alle bösen Prüfsätze → Ersatztext, gute gehen
durch. Nicht mit der echten KI getestet (kein API-Schlüssel hier): `python3 tools/coach-probe.py --wunsch`.

**Folgeaufgaben:** gleiche Sperren für `thema plan` (19 Altlücken, schon vor dieser Änderung); „ersetzt“ in CO_KI_GETAN
kippt natürliche Joggen-Antworten (Prompt umgeht es mit „kein Ersatz“); Schlaf bei Gesundheitsdaten ohne Schlaf-Schalter
(AU-24 vs. WI-24).
