# Fix: Coach-Text am Ruhetag (Version 262)

**Meldung:** Am Ruhetag (21.12., Woche 8) stand: „Deine Grundfitness hält sich seit vier Wochen gut. Stabil ist auch eine Leistung. Belastung und Erholung passen gerade gut zusammen. Bis morgen erholst du dich ein gutes Stück.“

**Ursache (an den Garmin-Daten nachgerechnet):**
- Die Grundfitness (CTL) lag etwa 2 Punkte unter dem Stand vor 4 Wochen (27,5 → 25,6). Das fällt in die Stufe „gleich“, die ihn aber lobte („gut“, „Leistung“). Mitten im Aufbau ist das irreführend. Dazu kam die Dopplung „Stabil“ und „Stabilität“.
- Der Morgen-Satz bei gleicher Formstufe übertrieb: Die Frische stieg nur von +2 auf +4,5. An jedem Ruhetag steigt sie rein rechnerisch etwas.

**Korrektur:**
- Die Sätze für die Stufe „gleich“ sind jetzt neutral, in allen drei Tönen, DE und EN: „Deine Grundfitness ist etwa auf dem Stand von vor vier Wochen.“
- Der Morgen-Satz bei gleicher Stufe kommt nur noch, wenn die Frische um mindestens 2 steigt. Er lautet jetzt „Bis morgen wirst du etwas frischer.“, nicht mehr „ein gutes Stück“.
- Fachabnahme: Trainingswissenschaftler. Code-Prüfung: freigabefähig. Neuer Test in coach.test.js mit allen drei Tönen und der Schwelle.

**Ergänzung auf Wunsch des Nutzers: Rückgang über 8 Wochen.** Die Grundfitness ist seit Ende Oktober deutlich gesunken (etwa 38 auf 26). Der Vergleich über 28 Tage zeigte das nicht. Neue Regel (Fachabnahme):
- Der Trend über 4 Wochen ist „gleich“, die CTL vor 56 Tagen liegt bei mindestens 20, und sie ist um mindestens 8 Punkte und mindestens 20 % gesunken. Dann sagt der Coach statt des neutralen Satzes: „In den letzten zwei Monaten ist deine Grundfitness etwas gesunken. Kein Drama, der Plan baut sie jetzt Woche für Woche wieder auf.“ Den Satz gibt es in drei Tönen, DE und EN. Der KI-Coach bekommt cap.trend „sinkt“.
- In Erholungs- und Taperwochen gibt es diesen Satz nicht. Nach einer Pause (r01) kommt der vorhandene Pausensatz.
- Für den Nutzer heißt das: Woche 8 ist eine Erholungswoche, der Satz erscheint also erst ab Woche 9, sofern der Rückgang dann noch besteht.
- Risiko: Die Schwellen sind Expertenmeinung und noch nicht an Nutzerdaten geprüft.
