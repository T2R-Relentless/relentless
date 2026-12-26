# F87 – Caden: passgenaue Befunde · Bericht · 26.12.2026 (Version 293)

- **Ergebnis:** Cadens Karte zeigt statt allgemeiner Sätze bis zu drei Befunde aus eigenen Daten (Aussage, Zahl, Folge), sonst einen Tipp zur Trainingsphase. Neue Datei `48s-coach-befund.js`.
- **Regeln:** `fachregeln-f87-caden-befunde.md`; Entscheidungen des Nutzers im Plan.
- **Tests:** Voller Lauf auf f55b0d9: 1.720 von 1.721 bestanden (inkl. Finger 62). Rot nur „Cloud-Sicherung“ (feste Wartezeit 50 ms) unter Last, einzeln zweimal grün. Danach vier kleine Korrekturen: Coach und Fahrt-Auswertung 465/465, `check.py` bestanden (ohne Node-Syntaxprüfung), Simulation ohne Verstöße. Der volle Lauf wurde danach nicht wiederholt.
- **Prüfungen:** Code freigabefähig, Fachabnahme nach letzter Korrektur (Satz „Alle … Fahrten“) nicht erneut eingeholt, Design ohne blockierende Punkte.
- **Nicht geprüft:** iPhone, echte Trainingsdaten, echte KI-Frage über „Erklär mir das“.
- **Aufgefallen, nicht geändert:** `S.man = [null]` wirft (auch auf main); Prognose „Auf Kurs“ kann allein durch Zeitablauf kippen (`planCheck`); längste geplante Fahrt teils rund neun Tage vor dem Event (Plangenerator); `48d` `/^R0|^R1/` trifft auch R10a/R10b.
- **Auslieferung:** stilles Update auf Wunsch des Nutzers: kein Eintrag in WN_DATA, Build-ID unverändert (kein Fenster, kein Update-Hinweis). Der Hinweis in „Wusstest du schon?“ bleibt.
