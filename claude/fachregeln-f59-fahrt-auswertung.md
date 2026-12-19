# F59 „Deine Fahrt“ – Fachregeln (Trainingswissenschaftler, Auftrag A, 18.12.2026)

Wertungsfragen nach Empfehlung entschieden: (1) Öffnen am Abend der Fahrt: KI-Auswertung sofort, am Folgemorgen zeigt der Spruch-Platz nur einen Verweis (kein zweiter Aufruf). (2) Fahrten 2–3 Tage alt: Karte mit KI, ohne Vorschlag.

## 1. Wann
- FA-1 Nur Fahrten ≥ 20 min.
- FA-2 Geplante Einheit (exeStore) immer; Pendeltag erst, wenn alle Teile da (exeCombine, partial=false) oder Tagesende.
- FA-3 Ungeplante Fahrt (exeExtra): nur ≥ 45 min oder xrClass hard/tempo.
- FA-4 Mehrere Fahrten am Tag = eine Karte; geplante Einheit hat Vorrang, Zusatzfahrten ein Satz. Höchstens ein KI-Aufruf je Fahrtag.
- FA-5 Ohne Watt und Puls: nur Dauer/Strecke, „nicht bewertbar“ (verdict nodata), kein KI-Aufruf, kein Vorschlag.
- FA-6 vorTagen ≤ 1: volle Karte; 2–3: Karte mit KI ohne Vorschlag; ≥ 4: nur Logbuch, ohne KI. Mehrere nachgeladen: KI wertet nur die neueste.

## 2. Kennzahlen (nur aus exeEval, nichts neu)
- FA-7 Dauerverhältnis: passt 0,9–1,3; zu kurz < 0,75; abgebrochen < 0,5; < 0,6 nicht abgehakt.
- FA-8 zu hart = verdict over (bestehende Schwellen in exeEval).
- FA-9 Intervalle verfehlt = verdict under; anderes Training = wrong.
- FA-10 Entkopplung nur ≥ 60 min, lockere Einheit, Watt passten: < 5 % stabil, 5–10 % gestiegen, > 10 % hoch. exeHrCheck und coFwBlock auf „ab 5 %“ angleichen. Vorsichtig formulieren.
- FA-11 RPE > 1 über erwartetem Bereich = „härter als erwartet“, dann kein FTP-hoch-Vorschlag.
- FA-12 Fitness-Check/Rennen nicht neu deuten (exeTest bzw. „Rennen geschafft“).

## 3. Bestätigen oder Vorschlag
- FA-13 ok oder Abweichung < 10 %: nur bestätigen.
- FA-14 Vorschläge nur über vorhandene Wege: aeSoft/mfSoften (exeSoftOf), paProp aus exeExtra, addRecW und FTP senken erst bei 2 Zeichen in 14 Tagen; FTP hoch nur als vorhandener Knopf nach ≥ 2 Belegen in 21 Tagen. KI schlägt nie selbst vor. Nie mehr Belastung, Nachholen, Tauschen.
- FA-15 (blockierend) Keine zweite automatische Änderung; was A-E8 schon änderte, mit „Rückgängig“ zeigen. Jeder Vorschlag vor Anzeige neu prüfen (wie aeLive).
- FA-16 Kein Vorschlag bei Krankheit/Verletzung (R0), Fitness-Check, Eventtag, Aktivierung, Taper, 2 Tage vor A/B-Event (aeUnitOk). Ruhiger Modus (R0/R1/R2, VL4): nur CO_WU_RUHIG.
- FA-17 U18/Masters gleiche Schwellen; U18 nie FTP-hoch-Satz der KI, u18 mitschicken.

## 4. Text
- FA-18 Drei Absätze, 50–80 Wörter: (1) was gefahren, 1–2 Zahlen; (2) Einordnung entlang gruende; (3) „So geht’s weiter“ = adj der App wörtlich, außerhalb des KI-Budgets.
- FA-19 (blockierend) Erlaubte Zahlen nur aus dem Paket: Minuten, km, Höhenmeter, normierte Leistung (W), mittlerer Puls, Pulsgrenze, Entkopplung %, Intervalle „n von N“ (in w5 ergänzen), Temperatur. Nie TSS/CTL/ATL/TSB, FTP-/VO2max-Schätzung, kcal, Gewicht. Abkürzungen ausschreiben. Jede Zahl gegen das Paket prüfen (wie PR-6).
- FA-20 PR-4, PR-5, PR-11, PR-13, PR-15, PR-17, PR-21 gelten. Keine Diagnose; bei hohem Puls nur Ursachen aus gruende als „häufige Gründe“. Fällt der Text durch: msgs der App.

## 5. Ersetzen
- FA-21 Folgetag: Auswertung statt Spruch (Einschätzung und Pflichtsätze bleiben). Spruch bleibt bei R0/R1/R2/VL4, Eventtag, Fahrt älter als gestern, Karte schon gesehen und bewertet.
  Nachtrag Korrekturrunde 1 (Nutzerentscheid Budget, „Auswertung ersetzt Spruch“): An einem Tag, an dem f1 gelaufen ist oder der Verweis stand, holt die App keinen KI-Tagesspruch, auch nicht nach der Daumen-Bewertung; es bleibt der Spruch aus Bausteinen (oder ein am selben Tag schon geholter). Verweis auch am Tag der Fahrt; nie ohne Daten (nodata), nie ohne eigene Zustimmung (S.coach.dfOk).
- FA-22 Push „Deine Auswertung wartet“ als fester Satz nur bei ungesehener Karte; bei R0, Eventtag, Gewitter (R3) neutrale Rückfalloption (PU-1, PU-4). Höchstens eine Push am Tag.
- FA-23 Daumen hoch/runter nur zählen, kein Freitext, bleibt im Gerät.
