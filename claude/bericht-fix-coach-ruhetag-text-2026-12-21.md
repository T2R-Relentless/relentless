# Fix: Coach-Text am Ruhetag (Version 262)

**Meldung:** Am Ruhetag (21.12., Woche 8) stand: „Deine Grundfitness hält sich seit vier Wochen gut. Stabil ist auch eine Leistung. Belastung und Erholung passen gerade gut zusammen. Bis morgen erholst du dich ein gutes Stück.“

**Ursache (an den Garmin-Daten nachgerechnet):**
- Die Grundfitness (CTL) lag etwa 2 Punkte unter dem Stand vor 4 Wochen (27,5 → 25,6). Das fällt in die Stufe „gleich“, die ihn aber lobte („gut“, „Leistung“). Mitten im Aufbau ist das irreführend. Dazu kam die Dopplung „Stabil“ und „Stabilität“.
- Der Morgen-Satz bei gleicher Formstufe übertrieb: Die Frische stieg nur von +2 auf +4,5. An jedem Ruhetag steigt sie rein rechnerisch etwas.

**Korrektur:**
- Die Sätze für die Stufe „gleich“ sind jetzt neutral, in allen drei Tönen, DE und EN: „Deine Grundfitness ist etwa auf dem Stand von vor vier Wochen.“
- Der Morgen-Satz bei gleicher Stufe kommt nur noch, wenn die Frische um mindestens 2 steigt. Er lautet jetzt „Bis morgen wirst du etwas frischer.“, nicht mehr „ein gutes Stück“.
- Fachabnahme: Trainingswissenschaftler. Code-Prüfung: freigabefähig. Neuer Test in coach.test.js mit allen drei Tönen und der Schwelle.

**Offen (Hinweis):** Die Grundfitness sinkt seit Ende Oktober deutlich (etwa 38 → 26). Das Fenster von 28 Tagen zeigt das nicht. Das ist eine eigene Aufgabe, falls gewünscht.
