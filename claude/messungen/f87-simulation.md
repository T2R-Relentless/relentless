# F87: Simulation der Befunde, 28 Tage, drei erfundene Personen

Erzeugt mit `python3 tools/test.py --skript=tests/coach-befund-simulation.js`. Erfundene Fahrten, eingelesen und bewertet von der App. Geöffnet wird die App einmal je Tag um 7 Uhr. „Daten trugen“ nennt alle Befunde, die an dem Tag rechnerisch vorlagen, vor Sperren und 7-Tage-Regel.

## Auswertung

### Person A

- Befunde: 17 an 16 von 28 Tagen (1 Befund: 15, 2: 1, 3: 0 Tage)
- Konkret: 11 · Bestätigungen: 6 · Vergleich mit dem letzten Mal: 4 · davon neben „Deine Fahrt“: 4
- Längste Zeit ohne Bestätigung: 7 Tage
- Nur Tipp: 10 Tage · nur „Deine Fahrt“: 2 Tage · nichts: 0 Tage
- Wiederholt nach mindestens 7 Tagen (Warnung ausgenommen): 7
- Arten: ziel.kurs 4, konst.gut 2, best.neu 2, vgl.locker 2, vgl.iv 2, ftp.neu 1, erh.wieder 1, vo2.hoch 1, entk.stabil 1, locker.gut 1
- Verstöße: keine
- Laufzeitfehler: keine

### Person B

- Befunde: 9 an 7 von 28 Tagen (1 Befund: 5, 2: 2, 3: 0 Tage)
- Konkret: 7 · Bestätigungen: 2 · Vergleich mit dem letzten Mal: 2 · davon neben „Deine Fahrt“: 2
- Längste Zeit ohne Bestätigung: 20 Tage
- Nur Tipp: 10 Tage · nur „Deine Fahrt“: 11 Tage · nichts: 0 Tage
- Wiederholt nach mindestens 7 Tagen (Warnung ausgenommen): 4
- Arten: anteil.ruhig 3, konst.gut 2, vgl.locker 2, gefuehl.gleich 1, locker.gut 1
- Verstöße: keine
- Laufzeitfehler: keine

### Person C

- Befunde: 19 an 18 von 28 Tagen (1 Befund: 17, 2: 1, 3: 0 Tage)
- Konkret: 12 · Bestätigungen: 7 · Vergleich mit dem letzten Mal: 0 · davon neben „Deine Fahrt“: 0
- Längste Zeit ohne Bestätigung: 7 Tage
- Nur Tipp: 4 Tage · nur „Deine Fahrt“: 6 Tage · nichts: 0 Tage
- Wiederholt nach mindestens 7 Tagen (Warnung ausgenommen): 11
- Arten: locker.hart 4, ziel.kurs 3, lang.stand 3, iv.gut 3, erh.auf 3, konst.gut 1, lang.neu 1, erh.wieder 1
- Verstöße: keine
- Laufzeitfehler: keine

## Person A: Wattmesser und Puls, Event in 280 Tagen

Garmin-Schlafwerte, eine Schlüsseleinheit im Fenster verpasst, eine Erholungswoche. Vorlauf 12 Wochen Plan und 10 Wochen freie Fahrten.

**Mo 04.01.** · Plan: Ruhetag · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- 11 von 12 Einheiten in vier Wochen, vor einer Woche 14 von 15. Bleib dabei und häng nichts zusätzlich an. `konst.gut` (Bestätigung)
  <br><sub>Daten trugen: vgl.locker, ziel.kurs, konst.gut · Coach-Regel RT</sub>

**Di 05.01.** · Plan: Spritzig 5×1, 42 Min. · Erholungswoche
- *Tipp für die Erholungswoche:* Atme tief in den Bauch, besonders an Anstiegen. Flache, schnelle Atmung macht unruhig. `k18`
  <br><sub>Daten trugen: vgl.locker, ziel.kurs, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 06.01.** · Plan: Grundlage Z2, 90 Min. · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Weiter auf Kurs für 5:10 Std.: 255 W Schwellenleistung (FTP) erwartet, etwa 245 W nötig. Noch 40 Wochen, als Nächstes: Phase „Basis“ ab 08.03. `ziel.kurs` (Bestätigung)
  <br><sub>Daten trugen: best.neu, vgl.locker, iv.gut, ziel.kurs, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Do 07.01.** · Plan: Grundlage Z2, 45 Min. · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- 292 W über 1 Min. bist du in der App noch nie gefahren, bisher waren es 273 W. Heute darf es dafür locker sein. `best.neu`
  <br><sub>Daten trugen: best.neu, vgl.locker, iv.gut, ziel.kurs, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Fr 08.01.** · Plan: Ruhetag · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- „Grundlage Z2“: Puls 127 bei 160 W, vor vier Wochen waren es 143. Eine Fahrt beweist noch nichts, bestätigt sich das, melde ich mich. `vgl.locker`
  <br><sub>Daten trugen: best.neu, vgl.locker, iv.gut, ziel.kurs, konst.gut · Coach-Regel RT</sub>

**Sa 09.01.** · Plan: Ruhetag · Erholungswoche
- *Tipp für die Erholungswoche:* Lockere Bewegung am Ruhetag, etwa Spazierengehen, fördert die Erholung mehr als den ganzen Tag zu sitzen. `e08`
  <br><sub>Daten trugen: vgl.locker, ziel.kurs, konst.gut · Coach-Regel RT</sub>

**So 10.01.** · Plan: Long Ride, 90 Min. · Erholungswoche
- *Tipp für die Erholungswoche:* Wechsle auf langen Fahrten öfter die Griffposition. Das entlastet Hände, Nacken und Rücken. `k20`
  <br><sub>Daten trugen: ziel.kurs, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mo 11.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Wieder 11 von 12 Einheiten in vier Wochen. Nächste Schlüsseleinheit: „Long Ride“ am Sonntag. `konst.gut` (Bestätigung)
  <br><sub>Daten trugen: vgl.locker, ziel.kurs, konst.gut · Coach-Regel RT</sub>

**Di 12.01.** · Plan: Fitness-Check: 20-Min-Test, 60 Min.
- *Tipp für die Vorbereitung:* Im Wiegetritt das Rad locker unter dir pendeln lassen und den Oberkörper ruhig halten. `k09`
  <br><sub>Daten trugen: vgl.locker, ziel.kurs, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok, neue FTP übernommen</sub>

**Mi 13.01.** · Plan: Grundlage mit Fahrtechnik, 120 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Dein Fitness-Check ergab 260 W statt 240 W vom 17.11.2026. „Grundlage mit Fahrtechnik“ heute läuft jetzt mit 146 bis 195 W. `ftp.neu`
  <br><sub>Daten trugen: ftp.neu, best.neu, vgl.locker, ziel.kurs, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Do 14.01.** · Plan: Grundlage, ruhiger Einstieg, 75 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Neuer Bestwert über 20 Min.: 276 W am Dienstag, 22 W mehr als in deinen 79 Fahrten davor. Die Ziele für „Grundlage, ruhiger Einstieg“ heute bleiben gleich. `best.neu`
  <br><sub>Daten trugen: ftp.neu, best.neu, ziel.kurs, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Fr 15.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Nach deinem Fitness-Check steigt die Prognose zum Event von 255 auf 276 W Schwellenleistung (FTP). Für 5:10 Std. reichen etwa 245 W. `ziel.kurs` (Bestätigung)
  <br><sub>Daten trugen: erh.auf, ftp.neu, best.neu, ziel.kurs, konst.gut · Coach-Regel RT</sub>

**Sa 16.01.** · Plan: Ruhetag
- *Tipp für die Vorbereitung:* Ruhetage sind keine verlorenen Tage. Ohne sie bleibt die Anpassung an das Training aus. `e14`
  <br><sub>Daten trugen: ftp.neu, ziel.kurs, konst.gut · Coach-Regel RT</sub>

**So 17.01.** · Plan: Long Ride, 120 Min.
- Dein Ruhepuls ist wieder bei 52, in den Tagen davor waren es bis zu 56, üblich sind etwa 50. Fahr „Long Ride“ heute wie geplant und nach Gefühl. `erh.wieder`
  <br><sub>Daten trugen: ftp.neu, erh.wieder, ziel.kurs, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Einheit ausgefallen</sub>

**Mo 18.01.** · Plan: Ruhetag
- VO2max, also wie viel Sauerstoff du höchstens nutzt: geschätzt 48 statt 45 vor vier Wochen. Wie sicher das ist, siehst du auf der VO2max-Seite. `vo2.hoch`
  <br><sub>Daten trugen: ftp.neu, erh.wieder, vo2.hoch, ziel.kurs · Coach-Regel RT</sub>

**Di 19.01.** · Plan: Sweet Spot 3×12 Kraftausdauer, 71 Min.
- *Tipp für die Vorbereitung:* Erwachsene brauchen 7 bis 9 Stunden Schlaf. Bei viel Training eher am oberen Ende. `e02`
  <br><sub>Daten trugen: ftp.neu, erh.wieder, ziel.kurs · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 20.01.** · Plan: Grundlage, neue Strecke, 120 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- „Sweet Spot 3×12 Kraftausdauer“: 230 W statt 223 W vor vier Wochen. Deine Ziele sind mit der neuen Schwellenleistung (FTP) gestiegen, und du hast sie gehalten. `vgl.iv`
  <br><sub>Daten trugen: erh.wieder, vgl.iv, ziel.kurs · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Do 21.01.** · Plan: Grundlage Z2, 90 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: erh.wieder, vgl.iv, entk.stabil, ziel.kurs · Coach-Regel R5a</sub>
  <br><sub>Einheit ausgefallen</sub>

**Fr 22.01.** · Plan: Ruhetag
- 2:00 Std. und der Puls lief dir nicht davon: 1 % nach 5 % auf der langen Fahrt davor. Dieses Tempo passt für lange Tage. `entk.stabil`
- Weiter auf Kurs für 5:10 Std.: 276 W Schwellenleistung (FTP) erwartet, etwa 245 W nötig. Noch 37 Wochen, als Nächstes: Fitness-Check in der Woche ab 08.03. `ziel.kurs` (Bestätigung)
  <br><sub>Daten trugen: vgl.iv, entk.stabil, ziel.kurs · Coach-Regel RT</sub>

**Sa 23.01.** · Plan: Ruhetag
- *Tipp für die Vorbereitung:* Ein schlechter Trainingstag sagt wenig über deine Form. Entscheidend ist der Trend über Wochen. `p07`
  <br><sub>Daten trugen: entk.stabil, ziel.kurs · Coach-Regel RT</sub>

**So 24.01.** · Plan: Long Ride, negativer Split, 120 Min.
- *Tipp für die Vorbereitung:* Ausdauersportler auf hohem Niveau trainieren etwa 80 % ihrer Einheiten locker und nur rund 20 % hart. `t02`
  <br><sub>Daten trugen: ziel.kurs · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mo 25.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: ziel.kurs · Coach-Regel RT</sub>

**Di 26.01.** · Plan: Sweet Spot 3×12 Trittwechsel, 71 Min.
- *Tipp für die Vorbereitung:* Bildschirm aus, Zimmer kühl und dunkel: Die letzte Stunde vor dem Schlafen entscheidet viel über die Erholung. `e05`
  <br><sub>Daten trugen: ziel.kurs · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 27.01.** · Plan: Grundlage mit Fahrtechnik, 120 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- „Sweet Spot 3×12 Trittwechsel“: 245 W im Schnitt, vor einer Woche waren es 230 W bei gleichen Intervallen. Das Ziel bleibt trotzdem 229 bis 244 W. `vgl.iv`
  <br><sub>Daten trugen: vgl.iv, iv.gut, ziel.kurs · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Do 28.01.** · Plan: Grundlage, ruhiger Einstieg, 90 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- „Grundlage mit Fahrtechnik“: 169 W bei Puls 139, vor einer Woche 171 W bei 136. Dein Grundtempo ist stabil, heute darf es genauso ruhig bleiben. `vgl.locker`
  <br><sub>Daten trugen: vgl.iv, vgl.locker, iv.gut, ziel.kurs · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Fr 29.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Weiter auf Kurs für 5:10 Std.: 276 W Schwellenleistung (FTP) erwartet, etwa 245 W nötig. Noch 36 Wochen, als Nächstes: Phase „Basis“ ab 08.03. `ziel.kurs` (Bestätigung)
  <br><sub>Daten trugen: vgl.iv, vgl.locker, iv.gut, locker.gut, ziel.kurs · Coach-Regel RT</sub>

**Sa 30.01.** · Plan: Ruhetag
- Alle 10 lockeren Fahrten der letzten vier Wochen blieben im lockeren Bereich. So bist du für „VO2max Auffrischung 3×3“ am Dienstag ausgeruhter. `locker.gut`
  <br><sub>Daten trugen: vgl.locker, locker.gut, ziel.kurs · Coach-Regel RT</sub>

**So 31.01.** · Plan: Long Ride, wellig, 135 Min.
- *Tipp für die Vorbereitung:* Am Berg rechtzeitig schalten, bevor der Druck aufs Pedal zu groß wird. Unter Last schalten verschleißt die Kette. `k08`
  <br><sub>Daten trugen: locker.gut, ziel.kurs · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

## Person B: Ohne Wattmesser, nur Puls, Event in 150 Tagen

Ohne Leistungsdaten, ohne Garmin-Schlafwerte, etwa jede siebte Einheit fällt aus. Vorlauf 12 Wochen Plan und 10 Wochen freie Fahrten.

**Mo 04.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: vgl.locker, locker.gut, konst.gut · Coach-Regel RT</sub>

**Di 05.01.** · Plan: Fitness-Check: Schwellenpuls, 65 Min.
- 62 % deiner lockeren Zeit lagen unter Puls 137, davor 73 %. Nimm morgen früher Tempo raus. `anteil.ruhig`
- Wieder 11 von 12 Einheiten in vier Wochen. Nächste Schlüsseleinheit: „VO2max 8×2“ am Donnerstag. `konst.gut` (Bestätigung)
  <br><sub>Daten trugen: vgl.locker, anteil.ruhig, locker.gut, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 06.01.** · Plan: Grundlage mit Fahrtechnik, 90 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: locker.gut, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Do 07.01.** · Plan: VO2max 8×2, 55 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: locker.gut, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Fr 08.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: locker.gut, konst.gut · Coach-Regel RT</sub>

**Sa 09.01.** · Plan: Ruhetag
- *Tipp für die Basisphase:* Winter ist Grundlagenzeit. Auf der Rolle reichen oft kürzere Einheiten, weil es keine Pausen an Ampeln gibt. `t18`
  <br><sub>Daten trugen: locker.gut, konst.gut · Coach-Regel RT</sub>

**So 10.01.** · Plan: Long Ride, 105 Min.
- *Tipp für die Basisphase:* Bildschirm aus, Zimmer kühl und dunkel: Die letzte Stunde vor dem Schlafen entscheidet viel über die Erholung. `e05`
  <br><sub>Daten trugen: konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: over</sub>

**Mo 11.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: anteil.ruhig, konst.gut · Coach-Regel RT</sub>

**Di 12.01.** · Plan: Sweet Spot 3×15 Kraftausdauer, 80 Min.
- 74 % deiner lockeren Zeit lagen unter Puls 139, davor 84 %. Nimm morgen früher Tempo raus. `anteil.ruhig`
- 12 von 12 Einheiten in vier Wochen, darunter alle Intervalle und langen Fahrten (vor einer Woche 11 von 12). Als Nächstes: „Sweet Spot 3×15 Kraftausdauer“ heute. `konst.gut` (Bestätigung)
  <br><sub>Daten trugen: anteil.ruhig, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 13.01.** · Plan: Grundlage, neue Strecke, 90 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: anteil.ruhig, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Einheit ausgefallen</sub>

**Do 14.01.** · Plan: VO2max 4×4, 50 Min.
- *Tipp für die Basisphase:* Wärm dich vor harten Intervallen 10 bis 15 Minuten locker auf, mit ein, zwei kurzen Steigerungen. `t23`
  <br><sub>Daten trugen: konst.gut · Coach-Regel R10a</sub>
  <br><sub>Einheit ausgefallen</sub>

**Fr 15.01.** · Plan: Ruhetag
- *Tipp für die Basisphase:* Im Wiegetritt das Rad locker unter dir pendeln lassen und den Oberkörper ruhig halten. `k09`
  <br><sub>Daten trugen: nichts · Coach-Regel RT</sub>

**Sa 16.01.** · Plan: Ruhetag
- *Tipp für die Basisphase:* Freu dich über Fortschritte: Schau ab und zu auf deine Bestwerte und die Formkurve. `p08`
  <br><sub>Daten trugen: nichts · Coach-Regel RT</sub>

**So 17.01.** · Plan: Long Ride, negativer Split, 120 Min.
- *Tipp für die Basisphase:* Erwachsene brauchen 7 bis 9 Stunden Schlaf. Bei viel Training eher am oberen Ende. `e02`
  <br><sub>Daten trugen: nichts · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mo 18.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- „Long Ride, negativer Split“: Puls 137 im Schnitt, vor einer Woche 148 bei ähnlicher Dauer. Du bist ruhiger gefahren, genau so ist locker gemeint. `vgl.locker`
  <br><sub>Daten trugen: vgl.locker, anteil.ruhig · Coach-Regel RT</sub>

**Di 19.01.** · Plan: Sweet Spot 3×15 Trittwechsel, 80 Min.
- 71 % deiner lockeren Zeit lagen unter Puls 139, davor 84 %. Nimm morgen früher Tempo raus. `anteil.ruhig`
  <br><sub>Daten trugen: vgl.locker, anteil.ruhig · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 20.01.** · Plan: Grundlage mit Fahrtechnik, 105 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: vgl.locker · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Do 21.01.** · Plan: VO2max 5×3, 52 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: nichts · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Fr 22.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: gefuehl.gleich · Coach-Regel RT</sub>

**Sa 23.01.** · Plan: Ruhetag
- „VO2max 5×3“ war diesmal 8 von 10, vor 8 Wochen 6. Achte vor „VO2max Auffrischung 3×3“ am Dienstag auf Schlaf und Essen. `gefuehl.gleich`
  <br><sub>Daten trugen: gefuehl.gleich · Coach-Regel RT</sub>

**So 24.01.** · Plan: Long Ride, wellig, 120 Min.
- *Tipp für die Basisphase:* Setze dir Prozessziele: gleichmäßig pacen, nach Plan essen. Die erledigen sich leichter als reine Ergebnisziele. `p04`
  <br><sub>Daten trugen: umf.weniger, gefuehl.gleich · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mo 25.01.** · Plan: Ruhetag · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- „Long Ride, wellig“: Puls 125 im Schnitt, vor einer Woche 137 bei ähnlicher Dauer. Du bist ruhiger gefahren, genau so ist locker gemeint. `vgl.locker`
  <br><sub>Daten trugen: vgl.locker, locker.gut · Coach-Regel RT</sub>

**Di 26.01.** · Plan: VO2max Auffrischung 3×3, 42 Min. · Erholungswoche
- Alle 8 lockeren Fahrten der letzten vier Wochen blieben im lockeren Bereich. Genau so weiter. `locker.gut`
  <br><sub>Daten trugen: vgl.locker, locker.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 27.01.** · Plan: Grundlage Z2, 75 Min. · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: vgl.locker · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Do 28.01.** · Plan: Grundlage Z2, 45 Min. · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: vgl.locker · Coach-Regel R5a</sub>
  <br><sub>Einheit ausgefallen</sub>

**Fr 29.01.** · Plan: Ruhetag · Erholungswoche
- *Tipp für die Erholungswoche:* Bremsen vor der Kurve, nicht in ihr. In der Kurve rollen lassen, dann wieder antreten. `k04`
  <br><sub>Daten trugen: vgl.locker · Coach-Regel RT</sub>

**Sa 30.01.** · Plan: Ruhetag · Erholungswoche
- *Tipp für die Erholungswoche:* Am Berg rechtzeitig schalten, bevor der Druck aufs Pedal zu groß wird. Unter Last schalten verschleißt die Kette. `k08`
  <br><sub>Daten trugen: vgl.locker · Coach-Regel RT</sub>

**So 31.01.** · Plan: Long Ride, 75 Min. · Erholungswoche
- *Tipp für die Erholungswoche:* Alkohol am Abend verschlechtert Schlafqualität und Regeneration. Nach harten Tagen besser verzichten. `e09`
  <br><sub>Daten trugen: nichts · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: over</sub>

## Person C: Wattmesser und Puls, Event in 50 Tagen, lockere Fahrten zu schnell

Garmin-Schlafwerte, etwa zwei von drei lockeren Fahrten über dem Ziel. Vorlauf 16 Wochen Plan und 10 Wochen freie Fahrten.

**Mo 04.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Deine Prognose zum Event ist etwas gesunken: vor drei Wochen 298 W Schwellenleistung (FTP), jetzt 295 W. Für 5:55 Std. reicht das weiter (nötig etwa 283 W), die Reserve ist aber kleiner. `ziel.kurs` (Bestätigung)
  <br><sub>Daten trugen: locker.hart, ziel.kurs, lang.stand, konst.gut · Coach-Regel RT</sub>

**Di 05.01.** · Plan: VO2max 5×4, 61 Min.
- *Tipp für die Spitzenphase:* Teste in der Spitzenphase einmal alles wie am Renntag: Frühstück, Kleidung, Verpflegung und Pacing. `v15`
  <br><sub>Daten trugen: locker.hart, ziel.kurs, lang.stand, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 06.01.** · Plan: Grundlage mit Fahrtechnik, 45 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Deine längste Fahrt der letzten acht Wochen dauerte 3:45 Std., das Event geschätzt 5:55 Std. Dein Plan steigert dich noch bis 4:30 Std. `lang.stand` (Bestätigung)
  <br><sub>Daten trugen: locker.hart, iv.gut, ziel.kurs, lang.stand, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: over</sub>

**Do 07.01.** · Plan: Schwelle 2×20 Bergtempo, 85 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: locker.hart, iv.gut, ziel.kurs, lang.stand, konst.gut · Coach-Regel R7</sub>
  <br><sub>Einheit ausgefallen</sub>

**Fr 08.01.** · Plan: Ruhetag
- Du triffst deine Vorgaben: 20 von 20 Intervallen im Ziel. Für „VO2max 5×4 am Berg“ am Dienstag gelten 302 bis 328 W, mehr braucht es nicht. `iv.gut`
  <br><sub>Daten trugen: locker.hart, iv.gut, ziel.kurs, lang.stand, konst.gut · Coach-Regel R10b</sub>

**Sa 09.01.** · Plan: Ruhetag
- 5 deiner letzten 6 lockeren Fahrten waren zu zügig, zuletzt 242 W statt höchstens 214 W. Stell dir für Mittwoch einen Alarm bei 214 W. `locker.hart`
  <br><sub>Daten trugen: locker.hart, ziel.kurs, lang.stand, konst.gut · Coach-Regel RT</sub>

**So 10.01.** · Plan: Eventsimulation, 255 Min.
- 13 von 14 Einheiten in vier Wochen, vor einer Woche 14 von 14. Bleib dabei und häng nichts zusätzlich an. `konst.gut` (Bestätigung)
  <br><sub>Daten trugen: ziel.kurs, lang.stand, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mo 11.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: lang.neu, locker.hart, ziel.kurs, lang.stand, konst.gut · Coach-Regel RT</sub>

**Di 12.01.** · Plan: VO2max 5×4 am Berg, 61 Min.
- 4:15 Std. am Sonntag: deine längste Fahrt seit acht Wochen. Dein Event dauert geschätzt 5:55 Std., dein Plan steigert dich noch bis 4:30 Std. `lang.neu`
  <br><sub>Daten trugen: lang.neu, locker.hart, ziel.kurs, lang.stand, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 13.01.** · Plan: Grundlage, neue Strecke, 45 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Dein Ruhepuls lag heute Nacht bei 58, üblich sind etwa 50. Bleib heute wirklich locker. `erh.auf`
  <br><sub>Daten trugen: erh.auf, lang.neu, locker.hart, iv.gut, ziel.kurs, lang.stand, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Do 14.01.** · Plan: Schwelle 2×20, 85 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Dein Ruhepuls lag heute Nacht bei 59, üblich sind etwa 50. Heute geht Erholung vor, „Schwelle 2×20“ kann warten. `erh.auf`
  <br><sub>Daten trugen: erh.auf, locker.hart, iv.gut, ziel.kurs, lang.stand, konst.gut · Coach-Regel R5a</sub>
  <br><sub>Einheit ausgefallen</sub>

**Fr 15.01.** · Plan: Ruhetag
- 13 von 13 Intervallen deiner letzten drei harten Einheiten lagen im Zielbereich. Genau so weiter. `iv.gut`
  <br><sub>Daten trugen: locker.hart, iv.gut, ziel.kurs, lang.stand · Coach-Regel R10b</sub>

**Sa 16.01.** · Plan: Ruhetag
- Deine Herzfrequenzvariabilität (HFV) liegt im Wochenschnitt bei 54 ms, üblich sind etwa 60 ms. Gut, dass heute Ruhetag ist. `erh.auf`
- Locker gerät dir oft zu schnell: 3 von 6 Fahrten lagen über dem Ziel. Nimm bei der nächsten früher Tempo raus, auch bergauf. `locker.hart`
  <br><sub>Daten trugen: erh.auf, locker.hart, ziel.kurs, lang.stand · Coach-Regel RT</sub>

**So 17.01.** · Plan: Eventsimulation, 270 Min.
- Deine Prognose zum Event ist etwas gesunken: vor vier Wochen 297 W Schwellenleistung (FTP), jetzt 294 W. Für 5:55 Std. reicht das weiter (nötig etwa 283 W), die Reserve ist aber kleiner. `ziel.kurs` (Bestätigung)
  <br><sub>Daten trugen: ziel.kurs, lang.stand · Coach-Regel R5a</sub>
  <br><sub>Einheit ausgefallen</sub>

**Mo 18.01.** · Plan: Ruhetag
- Dein Ruhepuls ist wieder bei 52, in den Tagen davor waren es bis zu 59, üblich sind etwa 50. Fahr „VO2max 4×8“ morgen wie geplant und nach Gefühl. `erh.wieder`
  <br><sub>Daten trugen: erh.wieder, ziel.kurs, lang.stand · Coach-Regel RT</sub>

**Di 19.01.** · Plan: VO2max 4×8, 66 Min.
- Deine längste Fahrt bleibt bei 4:15 Std. Bis zum Event kommen noch vier lange Fahrten, die längste mit 4:30 Std. `lang.stand` (Bestätigung)
  <br><sub>Daten trugen: erh.wieder, ziel.kurs, lang.stand · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 20.01.** · Plan: Grundlage mit Fahrtechnik, 30 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: erh.wieder, iv.gut, ziel.kurs, lang.stand · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: over</sub>

**Do 21.01.** · Plan: Schwelle 3×15, 100 Min. · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: erh.wieder, locker.hart, iv.gut, ziel.kurs, lang.stand · Coach-Regel R7</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Fr 22.01.** · Plan: Ruhetag · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: locker.hart, iv.gut, ziel.kurs, lang.stand · Coach-Regel RT</sub>

**Sa 23.01.** · Plan: Ruhetag
- 3 deiner letzten 6 lockeren Fahrten waren zu zügig, zuletzt 244 W statt höchstens 214 W. Stell dir für Mittwoch einen Alarm bei 214 W. `locker.hart`
  <br><sub>Daten trugen: locker.hart, iv.gut, ziel.kurs, lang.stand · Coach-Regel RT</sub>

**So 24.01.** · Plan: Eventsimulation, 270 Min.
- Du triffst deine Vorgaben: 12 von 12 Intervallen im Ziel. Für „VO2max Auffrischung 4×2“ am Dienstag gelten 308 bis 328 W, mehr braucht es nicht. `iv.gut`
  <br><sub>Daten trugen: iv.gut, ziel.kurs, lang.stand · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: over</sub>

**Mo 25.01.** · Plan: Ruhetag · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Deine Prognose zum Event ist etwas gesunken: vor vier Wochen 296 W Schwellenleistung (FTP), jetzt 292 W. Für 5:55 Std. reicht das weiter (nötig etwa 283 W), die Reserve ist aber kleiner. `ziel.kurs` (Bestätigung)
  <br><sub>Daten trugen: best.neu, locker.hart, ziel.kurs, lang.stand · Coach-Regel RT</sub>

**Di 26.01.** · Plan: VO2max Auffrischung 4×2, 45 Min. · Erholungswoche
- *Tipp für die Erholungswoche:* Erwachsene brauchen 7 bis 9 Stunden Schlaf. Bei viel Training eher am oberen Ende. `e02`
  <br><sub>Daten trugen: best.neu, locker.hart, ziel.kurs, lang.stand · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: ok</sub>

**Mi 27.01.** · Plan: Grundlage Z2, 90 Min. · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- Deine längste Fahrt wächst: vor einer Woche 4:15 Std., jetzt 4:30 Std. Das Event dauert geschätzt 5:55 Std., am Sonntag stehen 3:00 Std. im Plan. `lang.stand` (Bestätigung)
  <br><sub>Daten trugen: best.neu, locker.hart, iv.gut, ziel.kurs, lang.stand · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: over</sub>

**Do 28.01.** · Plan: Ruhetag · Erholungswoche · „Deine Fahrt“ steht oben (höchstens 1 Befund)
- (kein Befund, kein Tipp: die Fahrt steht oben)
  <br><sub>Daten trugen: locker.hart, iv.gut, ziel.kurs, lang.stand · Coach-Regel RT</sub>

**Fr 29.01.** · Plan: Ruhetag · Erholungswoche
- *Tipp für die Erholungswoche:* Stress im Alltag zählt mit. In anstrengenden Wochen lieber eine Einheit lockerer fahren als die Erholung zu verlieren. `e11`
  <br><sub>Daten trugen: locker.hart, iv.gut, ziel.kurs, lang.stand · Coach-Regel RT</sub>

**Sa 30.01.** · Plan: Ruhetag · Erholungswoche
- Locker gerät dir oft zu schnell: 4 von 6 Fahrten lagen über dem Ziel. Nimm bei der nächsten früher Tempo raus, auch bergauf. `locker.hart`
  <br><sub>Daten trugen: locker.hart, ziel.kurs, lang.stand · Coach-Regel RT</sub>

**So 31.01.** · Plan: Eventsimulation, 180 Min. · Erholungswoche
- *Tipp für die Erholungswoche:* Bergab: tief im Unterlenker, Pedale waagerecht, Blick weit voraus. Mehr Kontrolle, weniger Luftwiderstand. `k12`
  <br><sub>Daten trugen: ziel.kurs, lang.stand · Coach-Regel R5a</sub>
  <br><sub>Abends gefahren, Urteil der App: over</sub>

