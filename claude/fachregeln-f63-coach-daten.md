# F63 „Coach-Daten und Auffälligkeiten“ – Fachregeln (Trainingswissenschaftler, Auftrag A, 20.12.2026)

Coach-Plan PR2. Belegstufen: K = Konsens, G = gut belegt, D = plausibel, dünn belegt, E = Expertenmeinung bzw. Annahme der App
(nach 4 bis 6 Wochen echter Daten prüfen). Bestehende Regeln bleiben unverändert: F55/F57 (Gesundheit), FA-1 bis FA-23 (F59), PR-1 bis PR-23
(coach-ki-regeln.md), R0 bis R10 (48b). Schwellen aus hgBase/hgStufe werden nur gelesen, nicht verändert.
Nutzerentscheide (20.12.2026): Notizen gehen vollständig an die KI, auch mit Gesundheitswörtern; die KI darf Gesundheitsinhalt neutral
aufgreifen, nie mit Diagnose (E3 b). Schlaf, HRV, Ruhepuls gehen nach Schalter als Wörter und Zahlen (AU-18). S.hgKi bleibt nur das
Einschätzungswort, neue Schalter starten aus (E1 b). Keine eigene Push (E4 a). Unter 16 Jahren keine Gesundheitsschalter und keine Notizen (E2 b).
Rechtsgrundlage Abschnitt 6a: ausdrückliche Einwilligung, Art. 6 Abs. 1 lit. a i. V. m. Art. 9 Abs. 2 lit. a DSGVO.

## 1. Trend und Normalbereich (nur Schlaf, HRV, Ruhepuls aus S.hg bzw. Morgenwerten)
- AU-1 Normalbereich = hgBase: Tage 8 bis 37 zurück, je Wert mindestens 14 gültige Tage (HG_MINN), Gültigkeit HG_GR, Ruhepuls nur an Tagen mit gültigem Schlaf, rm:1 = fehlt. Darunter: kein Trend, an die KI nur „im Aufbau“. Quelle: Plews et al. 2013, Sports Med 43:773, doi:10.1007/s40279-013-0071-8 (G).
- AU-2 Trend = Fenster der letzten 7 Tage (heute bis Tag −6) gegen den Normalbereich, nur relativ. Fenster braucht mindestens 4 gültige Werte, der jüngste höchstens 2 Tage alt; sonst „keine aktuellen Werte“. Nie 0 für Fehlendes. Quelle: Plews et al. 2013 (s. o.); Plews et al. 2014, IJSPP 9:783 (Mindestzahl Messungen je Woche) (G).
- AU-3 HRV (ln, 7-Tage-Mittel): „im Normalbereich“ | „leicht darunter“ (< Mittel − 0,5 sd) | „deutlich darunter“ (< Mittel − 1 sd) | „darüber“ (> Mittel + 1 sd). „darüber“ nie als erholt/fit, nie Anlass für mehr Belastung (F55). Im Tapering: kein HRV-Wort. Quellen: Kiviniemi et al. 2007, Eur J Appl Physiol 101:743, doi:10.1007/s00421-007-0552-2; Le Meur et al. 2013, Med Sci Sports Exerc 45:2061 (hohe HRV bei funktionellem Overreaching) (G).
- AU-4 Ruhepuls: Tag auffällig ab round(Mittel) + 5 (unverändert). Trendwort aus der Zahl auffälliger Tage im Fenster: 0 → „im Normalbereich“, 1–2 → „vereinzelt erhöht“, ≥ 3 → „mehrfach erhöht“. Niedriger als üblich wird nicht gewertet („im Normalbereich“). Quelle: Buchheit 2014, Front Physiol 5:73, doi:10.3389/fphys.2014.00073 (G für Prinzip, E für die Grenze 3).
- AU-5 Schlafdauer: Nacht auffällig nach auff() aus hgStufe (unverändert). Trendwort: ≥ 3 auffällige Nächte im Fenster → „öfter kürzer als üblich“, sonst „wie üblich“. Nur Dauer; nie Phasen, Schlafwert, Schlafbedarf. Quelle: Watson et al. 2015, J Clin Sleep Med 11:591, doi:10.5664/jcsm.4758 (K für ≥ 7 Std.; E für die Zählregel).
- AU-6 Masters: gleiche Schwellen (alles ist auf die eigene Basis bezogen). Unter 16 (ageOf < 16): Schalter Schlaf, HRV, Ruhepuls, Notizen nicht angeboten und wirkungslos; Fahrtverläufe ja. Bei U18 gilt FA-17 weiter.

## 2. Auffälligkeiten im Gerät (App rechnet, KI erklärt höchstens)
- AU-7 **Ruhepuls anhaltend erhöht:** an ≥ 3 der letzten 5 Tage mit gültigem Schlaf auffällig (AU-4), darunter heute oder gestern; Basis ≥ 14. Ein einzelner hoher Tag bleibt Sache der bestehenden Einschätzung (hgStufe), keine zweite Meldung. Quelle: Buchheit 2014; Mishra et al. 2020, Nat Biomed Eng 4:1208, doi:10.1038/s41551-020-00640-6 (Ruhepuls steigt oft vor Infektsymptomen; kein Diagnosewerkzeug) (D).
- AU-8 Text Ruhepuls (App, fest): „Dein Ruhepuls liegt seit einigen Tagen über deinem Normalbereich. Häufige Gründe sind viel Training, wenig Schlaf, Stress, Hitze oder ein Infekt. Wie fühlst du dich heute?“ + Knopf zur Befindensabfrage (feel). Ab round(Mittel) + 10 gilt die bestehende Krankheitsfrage (F55), nicht dieser Text. Kein Planknopf aus dieser Meldung selbst.
- AU-9 **Verpasste Einheiten:** gezählt wie yd.miss (geplant, nicht Ruhetag, nicht Pendeln, nicht erledigt, nicht gesperrt, kein Krank-/Verletzt-Tag, kein Urlaub, nicht vom Nutzer frei gestellt). Melden ab ≥ 2 in den letzten 7 Tagen oder ≥ 3 in 14 Tagen; nicht in den ersten 7 Plantagen; nicht wenn R1 (Pause ≥ 7 Tage) greift. Quelle: Mujika und Padilla 2000, Sports Med 30:79, doi:10.2165/00007256-200030020-00002 (kurze Ausfälle kosten wenig Form) (G); Grenzen E.
- AU-10 Text verpasst (App, fest, ohne Vorwurf): „In den letzten Tagen sind {n} Einheiten ausgefallen. Das passiert, wenn Beruf und Familie mitreden. Nachholen musst du nichts, der Plan läuft normal weiter.“ Nie „versäumt“, „geschwänzt“, „Disziplin“, „schaffen müssen“, nie Nachholen, Doppeln, Verlängern (PR-21). Steht am selben Tag R10a, ersetzt dieser Text den R10a-Satz; ein R10b-Knopf bleibt unverändert.
- AU-11 **FTP-Anstieg:** nur aus vorhandenen, gesicherten Quellen: (a) Fitness-Check ≥ +3 % (06), (b) exeAdapt: ≥ 2 harte Einheiten deutlich über Soll in 21 Tagen, Median ≥ +3 %, ohne RPE > erwartet + 1 (13). Nicht melden aus Einzelfahrt-Schätzung (07 „ftpup“, m20 × 0,95) oder ftpCalc mit Sicherheit „gering“. Knopf = bestehender setFtpNow-Weg, nie automatische Übernahme. Quellen: Borszcz et al. 2018, IJSPP 13:1035 (20-Min-Test × 0,95 überschätzt teils); Currell und Jeukendrup 2008, Sports Med 38:297, doi:10.2165/00007256-200838040-00003 (Messfehler Zeitfahren ca. 1–3 %, daher ≥ 3 %) (G/E).
- AU-12 FTP-Anstieg nie: im Tapering, 14 Tage vor A-Event, 2 Tage vor B-Event, innerhalb 14 Tagen nach R0, an Tagen mit hgStufe ≠ Bereit oder AU-7, bei U18 (FA-17). Zeigt die F59-Karte schon den FTP-Knopf, keine zweite Meldung.

## 3. Meldungen: Ort, Häufigkeit, Vorrang
- AU-13 Ort: nur als Teil der Coach-Karte „Dein Coach“ (F60), ein Satz plus höchstens ein Knopf, kein eigenes Feld. Höchstens eine Auffälligkeit pro Tag; Reihenfolge Ruhepuls > verpasst > FTP.
- AU-14 Häufigkeit: Ruhepuls höchstens alle 7 Tage (neu erst nach ≥ 2 unauffälligen Tagen dazwischen); verpasst höchstens einmal je Kalenderwoche; FTP einmal je neuem Wert, nach „Plan so lassen“ 21 Tage Ruhe für dieselbe Quelle.
- AU-15 Vorrang (erste zutreffende gewinnt, darunter nichts Neues): R0 (krank, erkältet, verletzt, R0g) > VL4 > R1 > R2 > R3 > Nachtwerte-Einschätzung/R4 > F59-Auswertung > Auffälligkeit > Spruch. In R0, VL4, R1, R2: keine Auffälligkeit. F59-Karte und Auffälligkeit dürfen zusammen stehen (Auffälligkeit als ein Satz darunter).
- AU-16 Nie melden: Eventtag und Tag davor; im Tapering nur AU-7 (Infektrisiko vor dem Event ist relevant), nicht AU-9/AU-11; bei offenem Planvorschlag desselben Tages nur Text. Keine eigene Push-Nachricht (siehe E4); Push nie mit Gesundheitsinhalt.

## 4. Was an die KI geht
- AU-17 Je Datenart eigener Schalter, Standard aus: Schlaf, HRV, Ruhepuls, Fahrtverläufe, Notizen. Jeder Schalter deckt nur seine Daten; Widerruf löscht sofort aus künftigen Paketen. Ohne Pro-Code oder Coach aus: nichts.
- AU-18 (blockierend) Schlaf, HRV, Ruhepuls (je Schalter): Trendwort aus AU-3 bis AU-5 **und** Zahlen, nur in dieser Form:
  | Wert | Mittel 7 Tage | Normalbereich | Einheit, Rundung |
  |---|---|---|---|
  | Schlaf | Median der gültigen Nächte im Fenster | Median der Basis (u) | Stunden und Minuten, auf 5 Min. gerundet |
  | HRV | exp(Mittel ln) im Fenster | exp(Mittel ln − 0,5 sd) bis exp(Mittel ln + 0,5 sd) | Millisekunden, ganze Zahl |
  | Ruhepuls | Mittel der gültigen Tage im Fenster | round(Mittel) als „üblich“, Grenze „auffällig ab“ round(Mittel) + 5 | Schläge pro Minute, ganze Zahl |
  Dazu „Tage im Fenster“ (n von 7) und „Basis im Aufbau“ (n von 14), falls zutreffend. Nicht: Tageswerte, Tagesreihe, Datum, Standardabweichung,
  ln-Werte, Prozent-Abweichung (nicht prüfbar, wirkt genauer als sie ist), Garmin-Werte (Schlafwert, Body Battery, HRV-Status, Garmins
  7-Tage-Ruhepuls). Fehlt Basis oder Fenster (AU-1, AU-2): keine Zahlen, nur „im Aufbau“ bzw. „keine aktuellen Werte“.
- AU-18a (blockierend) Zahlenprüfung wie PR-6/FA-19: Jede Ziffer und jedes Zahlwort im KI-Text muss im Paket stehen, mit passender Einheit
  (Schläge nur beim Ruhepuls, ms nur bei der HRV, Std./Min. nur beim Schlaf); Toleranz 0 (Schlaf: ±5 Min. wegen Schreibweise „7,5 Std.“).
  Keine neuen Zahlen durch Rechnen („6 Schläge mehr“, „10 % weniger“) – Differenzen nur, wenn sie selbst im Paket stehen (nicht vorgesehen).
  Keine Normwerte anderer, keine Altersvergleiche. Fällt eine Zahl durch: ganzer KI-Text verworfen, Text der App (kein zweiter Versuch).
  Datensparsamkeit: nur Fenster- und Basiswert, keine Einzelnächte (Art. 5 Abs. 1 lit. c DSGVO).
- AU-19 Fahrtverläufe: je Fahrt nur Zusammenfassung, höchstens 8 Fahrten der letzten 28 Tage: Art, Minuten, Dauerverhältnis als Wort, Intervalle „n von N“ (findIv/exeEval), Entkopplung nach FA-10, Bewertungswort (verdict). Nie Rohdatenreihen, GPS, Ort, Startzeit, Name, FTP, höchster Puls, Gewicht (wie DFX_OK_NICHT). Zahlen nur nach FA-19.
- AU-20 Notizen: höchstens 300 Zeichen, eine je Fahrt oder Tag (Plan). Spruch: Notiz von heute und gestern; f1: Notiz der Fahrt; Frag den Coach (w5): höchstens 5 Notizen der letzten 14 Tage. Eventnamen werden wie Titel ersetzt (coKiNamen). Vollständig, auch mit Gesundheitswörtern (Nutzerentscheid).
- AU-21 (blockierend) Gesundheitswörter in Notizen, Vorrang: (1) Ruhiger Modus geht vor: In R0, VL4, R1, R2 läuft wie bisher **gar kein**
  KI-Aufruf, also geht auch keine Notiz. (2) Sonst geht die Notiz vollständig mit. Findet die App darin ein Gesundheitswort (Liste aus
  coWuGesund), fragt sie einmal lokal das Befinden ab („Du hast etwas zu deinem Befinden notiert. Wie fühlst du dich heute?“), setzt aber nie
  selbst R0 und ändert nichts am Plan. (3) Das Fragefeld von „Frag den Coach“ bleibt bei „Gesundheitswort = nichts senden“; Notizen nicht.
  (4) Neutrales Aufgreifen durch die KI: höchstens ein Satz, nur mit den Worten der Notiz oder einem gleichbedeutenden Alltagswort, in
  Vergangenheit („Du hast notiert …“); danach nur Verweis auf Befinden bzw. Plan der App. Keine Ursache, keine Folge, keine Prognose, keine
  Verknüpfung mit Messwerten („passt zu deinem Ruhepuls“), keine Behandlung. Die Gesundheitsliste von PR-4 gilt im KI-Text dann nur für
  Wörter, die wörtlich in der Notiz stehen, als Ausnahme; alles andere bleibt gesperrt.
  - Erlaubt: „Du hast Halskratzen notiert. Trag dein Befinden ein, dann passt die App den Tag an.“ · „Du hast notiert, dass die Beine schwer
    waren. Heute steht ohnehin eine lockere Runde an.“ · „Du hast Kopfschmerzen notiert. Hör heute auf dein Gefühl.“
  - Verboten: „Das klingt nach einem Infekt.“ (Diagnose) · „Halskratzen und hoher Ruhepuls, das spricht für eine Erkältung.“ (Verknüpfung,
    Diagnose) · „Das ist harmlos, fahr ruhig.“ (Entwarnung) · „Nimm eine Ibuprofen.“ (Medikament) · „Das geht in zwei Tagen weg.“ (Prognose) ·
    „Wegen deiner Knieschmerzen solltest du …“ (Ursache, Anweisung) · „Geh zum Arzt.“ (Arzthinweis nur als fester Text HLTH_T der App).
- AU-22 (blockierend) Verbotsliste in jedem KI-Text, zusätzlich zu PR-4/PR-5 und ohne Notiz-Ausnahme: Diagnosen und Krankheitsnamen, die nicht
  wörtlich in der Notiz stehen (Infekt, Erkältung, Grippe, Covid, Entzündung, Sehnenreizung, Zerrung, Übertraining, Overtraining, Burnout,
  Depression, Herzrhythmus, Vorhofflimmern, Long Covid, Eisenmangel, Migräne); Diagnose-Muster „klingt nach“, „spricht für“, „deutet auf“,
  „typisch für“, „Anzeichen von/für“, „Symptom“, „sounds like“, „sign of“, „points to“; medizinische Wertung (gesund, krank als Zuschreibung,
  bedenklich, gefährlich, alarmierend, harmlos, unbedenklich, nichts Schlimmes, normal für dein Alter, Normwert, Grenzwert, zu hoch, zu niedrig);
  Behandlung (Medikament- und Wirkstoffnamen, Tablette, Salbe, kühlen, dehnen als Therapie, Nahrungsergänzung, Kalorien, Gewicht); Prognose
  zur Genesung („geht weg“, „in x Tagen“, „bald wieder fit“); Garmin-Wertungen (Body Battery, Schlafwert, Sleep Score, Trainingsbereitschaft,
  Training Readiness, HRV-Status, Stresslevel, Erholungszeit, Trainingszustand, produktiv, unproduktiv, Overreaching); Ursachen (PR-17).
  „Häufige Gründe“ nur als feste App-Liste (FA-20). Übertraining ist eine Ausschlussdiagnose (Meeusen et al. 2013, Med Sci Sports Exerc 45:186,
  doi:10.1249/MSS.0b013e318279a10a) (K).
- AU-23 Notiz und Messwerte bleiben getrennt: Die KI darf Messwerte (AU-18) und Notizinhalt nicht im selben Satz verbinden. Fällt der Text
  bei AU-18a, AU-21 oder AU-22 durch: Text der App.
- AU-24 PR-15 erweitern: Themen Schlaf/HRV/Ruhepuls im KI-Text nur, wenn der passende Schalter an ist und das Wort im Paket steht.

## 5. Haftung
- AU-25 (blockierend) Keine Planänderung allein aus diesen Daten oder Notizen. Höchstens ein bestehender Vorschlag (light, easy, mvmiss, mvtest, addRecW, setFtpNow) nach den bestehenden Regeln, mit Zustimmung, Schnappschuss und Rückgängig, vor Anzeige und beim Tipp neu geprüft (FA-15).
- AU-26 Die automatische Entlastung (F42, aeRun) bekommt keine der neuen Daten als Auslöser; Notizen nie.
- AU-27 Nie: mehr Belastung, Nachholen, FTP erhöhen ohne Knopf, Entwarnung („alles in Ordnung, du kannst hart fahren“), Diagnose. Pflichtsatz bleibt: „Das ist keine Diagnose und kein Medizinprodukt.“ plus Arzthinweis HLTH_T, wo Gesundheitswerte erklärt werden.

## Entscheidungen für den Nutzer
- Alle entschieden (20.12.2026, siehe oben). Keine offenen Wertungsfragen.

## Offene Risiken
- Nachtwerte nie mit echten Garmin-Daten getestet; Grenzen AU-4/AU-5/AU-7/AU-9 sind E, nach 4 bis 6 Wochen prüfen.
- Garmin-HRV ist eine Nacht-HRV, nicht rMSSD am Morgen; Belege stammen überwiegend aus Morgenmessungen (D).
- Notizen und Nachtwerte sind Gesundheitsdaten (Art. 9 DSGVO). Jeder Schalter braucht einen eigenen, ausdrücklichen Einwilligungstext (welche Daten, an wen, widerrufbar); ohne ihn nicht ausliefern.
- Zahlen an die KI erhöhen das Risiko pseudomedizinischer Sätze; AU-18a und AU-22 fangen das nur über Wortlisten. Ersatzquote nach Einführung beobachten.
- Neutrales Aufgreifen (AU-21 Nr. 4) ist mit Wortlisten nur grob prüfbar (Verneinung, Umschreibung); im Zweifel Text der App.
- Wortlisten (PR-4, AU-22) erkennen Verneinung und Umschreibungen nur grob; mehr Ersatztexte statt Durchlass.
- Audit (2026-11-12): Wochen mit vielen Ausfällen ändern die Folgewoche nicht; AU-9 meldet nur und behebt das nicht.
