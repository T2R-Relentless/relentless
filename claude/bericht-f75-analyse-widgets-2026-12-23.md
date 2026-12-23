# F75: Auswertungen als Werte auf der Startseite (Version 279)

- Branch: `feature/f75-widgets-analysen`, neue Funktion mit Hinweis und Eintrag im Neuigkeiten-Fenster
- Wunsch: „Baue Widgets für die Startseite für diese Auswertungen“ (Aerobe Effizienz, Ermüdungsresistenz, Belastung aus Empfinden)

## Neu
- **Entkopplung** (auf Wunsch statt Effizienz): Durchschnitt der letzten bis zu 3 gleichmäßigen Fahrten ab 1 Stunde, mittel und groß mit einem Punkt je Fahrt. Erkannte Intervallfahrten zählen nicht mehr, auch auf der Auswertungsseite. Der bisherige Wert kann sich dadurch ändern.
- **Ermüdungsresistenz:** nur als Zahl. Kein Ring, weil 100 % kein Ziel ist. „evtl. nicht voll“, wenn Vollgas nicht belegt ist und der Wert unter 88 % liegt.
- **Empfinden:** Durchschnitt der eigenen Bewertungen (1–10) der letzten Woche, nach Minuten gewichtet, mit einem Balken je Woche. Blass mit Kontur: lückenhaft bewertet, gestrichelt: läuft noch.
- **Info-Knopf** bei diesen drei Werten und bei Fitness: kleines Fenster mit kurzer Erklärung und Sprung zur Auswertung.
- Auswahl unter „Startseite anpassen“, Vorbelegung und gespeicherte Anordnung unverändert. Tippen öffnet die Auswertung.

## Mitkorrigiert auf den Auswertungsseiten
- Geändertes Empfinden, Gewicht oder Sprache wirkt sofort, vorher blieben teils alte Werte stehen.
- Ermüdungsresistenz: kein „Hier liegt Potenzial“ ohne belegtes Vollgas, keine 100 % ohne frischen Bestwert.
- Empfinden: Durchschnitt der letzten Woche als Satz; Schlusssatz nur noch für aktuelle Wochen.

## Rechenweg
Dieselben Rechnungen wie auf den Seiten (`ekFahrten`, `durab`, `srpeWeeks`), nur für gewählte Werte. `perfPage` läuft auf der Startseite nicht.

## Geprüft
Fachregeln, Code, Design (375 pt, hell/dunkel, DE/EN). Tests: `tests/analyse-widgets.test.js`. Gesamtlauf: alle 1298 Tests und 5 Fingertests bestanden.

## Nicht geprüft
Echtes iPhone, VoiceOver, echte Daten des Nutzers.

## Später
- Effizienz nur zwischen Fahrten ähnlicher Intensität vergleichen (−4 % kann allein durch lockereres Fahren entstehen).
