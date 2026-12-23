# F75: Auswertungen als Werte auf der Startseite (Version 279)

- Branch: `feature/f75-widgets-analysen`, neue Funktion mit Hinweis und Eintrag im Neuigkeiten-Fenster
- Wunsch: „Baue Widgets für die Startseite für diese Auswertungen“ (Aerobe Effizienz, Ermüdungsresistenz, Belastung aus Empfinden)

## Neu
- **Effizienz:** Änderung in Prozent (Watt pro Herzschlag), klein als Zahl, mittel und groß als Verlauf über 8 Wochen mit einem Punkt je Fahrt. Entkopplung nur groß.
- **Ermüdungsresistenz:** nur als Zahl. Kein Ring, weil 100 % kein Ziel ist. „evtl. nicht voll“, wenn Vollgas nicht belegt ist und der Wert unter 88 % liegt.
- **Empfinden:** Durchschnitt der eigenen Bewertungen (1–10) der letzten Woche, nach Minuten gewichtet, mit einem Balken je Woche. Blass mit Kontur: lückenhaft bewertet, gestrichelt: läuft noch.
- Auswahl unter „Startseite anpassen“, Vorbelegung und gespeicherte Anordnung unverändert. Tippen öffnet die Auswertung.

## Mitkorrigiert auf den Auswertungsseiten
- Geändertes Empfinden, Gewicht oder Sprache wirkt sofort, vorher blieben teils alte Werte stehen.
- Ermüdungsresistenz: kein „Hier liegt Potenzial“ ohne belegtes Vollgas, keine 100 % ohne frischen Bestwert.
- Empfinden: Durchschnitt der letzten Woche als Satz; Schlusssatz nur noch für aktuelle Wochen.

## Rechenweg
Dieselben Rechnungen wie auf den Seiten (`efTrend`, `durab`, `srpeWeeks`), nur für gewählte Werte. `perfPage` läuft auf der Startseite nicht.

## Geprüft
Fachregeln, Code, Design (375 pt, hell/dunkel, DE/EN). Tests: `tests/analyse-widgets.test.js`. Gesamtlauf: 1288 von 1297 bestanden; die 9 übrigen betrafen Listen, Vergleichsstände und Test-Erwartungen, nicht den App-Code. Sie sind angepasst und im Nachlauf bestanden. 5 Fingertests bestanden.

## Nicht geprüft
Echtes iPhone, VoiceOver, echte Daten des Nutzers.

## Später
- Effizienz nur zwischen Fahrten ähnlicher Intensität vergleichen (−4 % kann allein durch lockereres Fahren entstehen).
