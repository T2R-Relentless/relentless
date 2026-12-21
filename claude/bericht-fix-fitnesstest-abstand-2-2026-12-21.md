# Bericht: Fitness-Check-Abstand, Folgefehler zu #46 (Fix, Version 261)

**Meldung (21.12.):** Test in Woche 7 (Fr 18.12.) gemacht, Ergebnis eingetragen (FTP 306). Nach #46 zeigte Woche 7 „Over-Under“
statt des Tests, und die laufende Woche 8 bekam wieder einen Fitness-Check. „Wochenplan zurücksetzen“ half nicht. Gerät lief mit 259.

**Nachgestellt:** Plan 48 Wochen, 3:1, reguläre Checks 5, 13, 21 …; Nachholtest in Woche 3, Check in Woche 7 → alter Code:
Testwochen [8, 13, …], genWeek(7) ohne Check.

**Ursachen (06-fitness-checks.js, testWeeks):**
- A: Ein gemachter Check außerhalb der regulären Wochen war nur Anker, stand aber nicht in der Liste. Vergangene Wochen werden neu
  erzeugt, deshalb verlor Woche 7 ihren Test (auch Zeile in „Fitness-Checks“ fehlte).
- B: Der Anker 7 wurde übergangen, weil der schon verschobene Check (5 → 8) danach lag.

**Lösung (`testWeeksAt`):** Gemachte Checks stehen immer in der Liste (fest). Fachregeln (Trainingswissenschaftler, 21.12.):
1. Ein gemachter Check zwischen ursprünglicher Woche eines regulären Checks und der nächsten regulären Woche ersetzt diesen Check.
2. Liegt er davor, ist er Anker (Variante A, unverändert).
3. Jeder folgende Check frühestens 5 Wochen nach dem letzten gemachten, nie in Erholung, Taper oder Woche davor.
Nutzerfall ergibt 3, 7, 13, 21, 29, 37, 45. Pläne ohne Anker unverändert (= Basiswochen).

**Prüfung:** Fehlertests (5 Varianten + 2 Regelfälle) vorher rot, jetzt grün; volle Suite grün; Code-Prüfung freigabefähig
(Zufallstest 2000 Fälle, 0 Regelverstöße, keine Endlosschleife). Merge mit F66 (#48), Version 261.

**Für den Nutzer nach dem Update:** App ganz schließen und neu öffnen, dann „Wochenplan zurücksetzen“ (gespeicherte Woche).
Die Verschiebung „Do → Fr“ bleibt und verschiebt dann die normale Einheit.

**Folgeaufgaben:**
- Vergangene Woche zeigt einen gemachten Check am Platz der Automatik, nicht am Tag der gefahrenen Einheit.
- „Fitness-Checks“: gemachter Check ohne Ergebnis erscheint als „ausgelassen / Nachholen“.
- Fehlerkorrekturen ohne neue Build-ID zeigen auf offenen iPhone-Apps keinen Update-Hinweis.
