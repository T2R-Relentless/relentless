# F66 Widgets: Aufbau-Effekt, große Widgets, Darstellung wählbar (Konzept nach Fragerunde, 20.12.2026)
Basis: F61 (hsWidgets, HS_WG, S.hs.wg), F62 (hgRing, hgSpark, hgReihe7). F63–F65 belegt.
1. Aufbau-Effekt gestaffelt ~1,5 s: Ringe/Linien zeichnen nacheinander, Zahlen zählen hoch. Nur erstes Öffnen am Tag, sonst sofort. Aus bei prefers-reduced-motion.
2. Große Widgets (alle 4): Verlauf 7/28 T (Linie + Normalbereich: HFV, Ruhepuls, Gewicht, CTL, TSB); Wochenbalken (Schlaf, Schritte, Trainingszeit, Intensitätsmin.); Form-Kurve CTL/ATL/TSB 6 Wochen mit Event-Marke; Bereitschaft heute = Schlaf, HFV, Ruhepuls, Body Battery groß + Wort der vorhandenen Einschätzung (F57/F58), keine neue Formel/Punktzahl.
3. Darstellung je Kennzahl: nur fachlich sinnvolle Formen (2–4), Zuordnung vom Trainingswissenschaftler (z. B. Ruhepuls: Zahl, 7-T-Linie, Verlauf groß; kein Ring).
4. Raster: klein ¼ / mittel ½ / groß ganze Breite, frei mischbar; Ordnen per Pfeile, Lücken füllt das Raster. Kein Drag & Drop.
5. Zeitraum 7/28 T fest beim Anpassen je Widget; Tippen öffnet Detailseite.
6. Umfang max. 12 Einheiten (klein 1, mittel 2, groß 4).
7. Weg: erst klickbarer Entwurf (375 pt, hell/dunkel) zur Freigabe, dann ein PR. Ruhepuls-Fix (fix/ruhepuls-ohne-schlaf, e12c66a) kommt mit rein; seine Version 256 ist veraltet (main = 257).
Offen für Planer: S.hs.wg → [{k,f,g,t}] mit Rückwärtskompatibilität; Effekt per CSS stroke-dashoffset + rAF-Hochzählen; Merker im Gerät; DYK, WN_DATA, Build-ID, EN; KI_WU_FN_AUS.
