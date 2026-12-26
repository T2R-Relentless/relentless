/* ---------- F87: Caden, passgenaue Befunde (Präfix cbf) ----------
   Fachregeln: claude/fachregeln-f87-caden-befunde.md („Festlegung vor der Umsetzung“ geht vor: nur die 7-Tage-Regel W1, ohne W2 und
   ohne die längeren Sperren bei 5, 12, 14; Nr. 13 nicht gebaut). Abschnitt 9 (Korrekturrunde 1) geht den Abschnitten 2, 4 und 5 vor.
   Rechnen: cbfAlle (alle Befunde, deren Daten es heute hergeben) → cbfWahl (Sperren, Nie-zusammen, Rang, W1, höchstens 3, sonst Tipp).
   Beide ändern S nicht; erst cbfMerk schreibt S.coach.bef = {d, k:[Schlüssel von heute], l:{Schlüssel:{d, v, w, n, s, p}}} (d Tag,
   v Textvariante, w gezeigter Stand, n wievielter Tag der Folge (Lücken bis 2 Tage zählen weiter, sonst käme eine schwankende Warnung
   immer wieder), s Stufe der Warnung, p {d, w} Stand der Anzeige davor: „vor zwei Wochen 9 von 12“). Schlüssel = Kennung.Richtung.
   Nichts davon geht in ein KI-Paket, eine Push-Nachricht oder den Verlauf (hist). Karte: coCard (48d) ruft cbfWahl, cbfHtml und cbfMerk auf, nur in der offenen Karte. */
/* Rang (9.2): W Warnung, E Neues, H Handlungsbedarf, F Fahrten und Werte, B Bestätigung. ziel.* steht in E, wenn das Urteil gewechselt hat. */
const CBF_RANG = {W:['erh.auf'], E:['ftp.neu', 'hf.neu', 'best.neu', 'lang.neu', 'ziel', 'erh.wieder'],
  H:['schl.miss', 'erf.schwach', 'umf.weniger', 'iv.unter', 'locker.hart', 'iv.ueber', 'iv.abfall', 'entk.hoch', 'lang.rueck', 'ftp.alt', 'ziel.fehlt'],
  F:['vgl.iv', 'vgl.locker', 'gefuehl.gleich', 'puls.tief', 'vo2.hoch', 'anteil.ruhig', 'iv.gut', 'entk.stabil', 'locker.gut'], B:['ziel.kurs', 'lang.stand', 'konst.gut']};
const CBF_TH = {iv:'fahrten', locker:'fahrten', puls:'fahrten', entk:'fahrten', vgl:'fahrten', gefuehl:'fahrten', anteil:'fahrten', ziel:'event', erf:'event', schl:'event', konst:'event', lang:'event', umf:'event', erh:'erholung', best:'staerken', ftp:'staerken', hf:'staerken', vo2:'staerken'};
const CBF_POS = ['best.neu', 'lang.neu', 'ziel.kurs', 'erh.wieder', 'konst.gut', 'puls.tief', 'vo2.hoch', 'iv.gut', 'entk.stabil', 'locker.gut'];
const CBF_KEYS = [...new Set(Object.values(CBF_RANG).flat())].filter(k => k !== 'ziel');
/* Entscheidung des Nutzers nach dem Zwischenstand: Neben „Deine Fahrt“ darf vgl.* der eine Befund sein (9.1 d), alle anderen Befunde zu Fahrten nicht. */
const CBF_VGL_FAHRT = true;
const CBF_VGL = {neu:() => CBF_VGL_FAHRT ? 3 : 4, von:5, bis:56, pc:.03, w:5, puls:8, gleich:3, heiss:25, tDiff:5}; /* Tage, Watt, Schläge, °C */
const CBF_STAND = 21, CBF_B_ABST = 2; /* B4: so lange gilt der letzte Stand als Vergleich; B2: Tage zwischen zwei Bestätigungen */
const CBF_ABST = 7, CBF_FOLGE = 3; /* W1: Tage bis zur Wiederholung; W4: Warnung höchstens 3 Tage in Folge */
const CBF_KEY = ['long', 'sst', 'thr', 'vo2'];

/* ---------- Texte [de, en] ----------
   v: Varianten im Wechsel; ein drittes Feld [de, en] ist derselbe Satz ohne den Ausblick, wenn dafür keine Einheit ansteht. o: ohne Tag und Einheit (wenn nichts ansteht oder keine Variante füllbar ist), e: „Woher die Zahl kommt“,
   f: Frage für „Erklär mir das“ ohne Zahlen. Platzhalter der Einheiten: {tagX} „am Samstag“, {TagX} Satzanfang, {tagdX} „den Samstag“,
   {tagnX} „Samstag“, {einheitX}, {loX}, {hiX} mit X = '' (nächste), H (harte), L (lockere), G (lange), S (Schlüsseleinheit). */
const CBF_TXT = {
  'iv.gut':{v:[['Du triffst deine Vorgaben: {x} von {n} Intervallen im Ziel. Für {einheitH} {tagH} gelten {loH} bis {hiH} W, mehr braucht es nicht.', 'You’re hitting your targets: {x} of {n} intervals in range. For {einheitH} {tagH} the range is {loH} to {hiH} W, no need for more.'],
      ['{x} von {n} Intervallen im Ziel, zuletzt {w} W bei {einheitX}. {TagH} gilt derselbe Bereich: {loH} bis {hiH} W.', '{x} of {n} intervals in range, most recently {w} W in {einheitX}. The range stays the same {tagH}: {loH} to {hiH} W.']],
    o:[['{x} von {n} Intervallen deiner letzten drei harten Einheiten lagen im Zielbereich. Genau so weiter.', '{x} of {n} intervals in your last three hard sessions were in the target range. Keep it just like that.']]},
  'iv.unter':{v:[['In {k} deiner letzten drei Intervall-Einheiten lagst du unter dem Ziel, zuletzt bei {w} statt {lo} W. Beginne {einheitH} {tagH} ganz unten im Zielbereich.', 'You were below target in {k} of your last three interval sessions, most recently {w} instead of {lo} W. Start {einheitH} {tagH} right at the bottom of the range.'],
      ['{K5} deiner letzten fünf Intervall-Einheiten lagen unter dem Ziel. Vielleicht passt deine Schwellenleistung (FTP) nicht mehr, ein Fitness-Check klärt das.', '{K5} of your last five interval sessions were below target. Your threshold power (FTP) may no longer fit, a fitness check will tell.'],
      ['In {k} deiner letzten drei Intervall-Einheiten lagst du unter dem Ziel, zuletzt mit {w} statt {lo} W bei {einheitX}. Beginne {einheitH} {tagH} ganz unten im Zielbereich.', 'You were below target in {k} of your last three interval sessions, most recently {w} instead of {lo} W in {einheitX}. Start {einheitH} {tagH} right at the bottom of the range.']],
    o:[['In {k} deiner letzten drei Intervall-Einheiten lagst du unter dem Ziel, zuletzt mit {w} statt {lo} W bei {einheitX}. Beginne die nächste ganz unten im Zielbereich.', 'You were below target in {k} of your last three interval sessions, most recently {w} instead of {lo} W in {einheitX}. Start the next one right at the bottom of the range.']]},
  'iv.ueber':{v:[['Deine Intervalle lagen in {k} von drei Einheiten über dem Ziel, zuletzt bei {w} statt höchstens {hi} W. Bleib {tagH} darunter, das spart Kraft für die Tage danach.', 'Your intervals were above target in {k} of three sessions, most recently {w} instead of {hi} W at most. Stay below that {tagH}, it saves energy for the days after.'],
      ['Zuletzt {w} W statt höchstens {hi} W bei {einheitX}, zum {kz}. Mal in drei Einheiten. Fahr {einheitH} {tagH} bewusst im Zielbereich.', 'Your intervals were above target in {k} of three sessions, most recently {w} instead of {hi} W at most in {einheitX}. Ride {einheitH} {tagH} inside the range on purpose.']],
    o:[['Deine Intervalle lagen in {k} von drei Einheiten über dem Ziel, zuletzt mit {w} statt höchstens {hi} W bei {einheitX}. Bleib beim nächsten Mal darunter, das spart Kraft für die Tage danach.', 'Your intervals were above target in {k} of three sessions, most recently {w} instead of {hi} W at most in {einheitX}. Stay below that next time, it saves energy for the days after.']]},
  'iv.abfall':{v:[['In {k} von vier Einheiten wurden deine Intervalle hinten schwächer, zuletzt von {w1} auf {wn} W. Fahr das erste {tagH} eher mit {loH} W.', 'Your intervals faded in {k} of four sessions, most recently from {w1} to {wn} W. Ride the first one {tagH} closer to {loH} W.'],
      ['Deine Intervalle beginnen stark und fallen ab: zuletzt {w1} W, am Ende {wn} W bei {einheitX}. Starte {einheitH} {tagH} unten im Zielbereich.', 'Your intervals start strong and then fade: {w1} W at first, {wn} W at the end in {einheitX}. Start {einheitH} {tagH} at the bottom of the range.']],
    o:[['In {k} von vier Einheiten wurden deine Intervalle hinten schwächer, zuletzt von {w1} auf {wn} W bei {einheitX}. Starte beim nächsten Mal unten im Zielbereich.', 'Your intervals faded in {k} of four sessions, most recently from {w1} to {wn} W in {einheitX}. Start at the bottom of the range next time.']]},
  'vgl.iv':{v:[['{einheitX}: {w} W im Schnitt, {vor} waren es {wA} W bei gleichen Intervallen. Das Ziel bleibt trotzdem {loX} bis {hiX} W.', '{einheitX}: {w} W on average, compared with {wA} W {vor} for the same intervals. The target still stays at {loX} to {hiX} W.'],
      ['{einheitX}: {w} W statt {wA} W {vor}. Deine Ziele sind mit der neuen Schwellenleistung (FTP) gestiegen, und du hast sie gehalten.', '{einheitX}: {w} W instead of {wA} W {vor}. Your targets went up with the new threshold power (FTP), and you held them.'],
      ['{einheitX}: {w} W im Schnitt, {vor} {wA} W. Gleiches Niveau, die Einheit sitzt, {tagH} kommt {einheitH}.', '{einheitX}: {w} W on average, {wA} W {vor}. Same level, you have this session down, and {einheitH} is up {tagH}.', ['{einheitX}: {w} W im Schnitt, {vor} {wA} W. Gleiches Niveau, die Einheit sitzt.', '{einheitX}: {w} W on average, {wA} W {vor}. Same level, you have this session down.']],
      ['{einheitX}: wieder rund {w} W, der Puls lag aber bei {h} statt {hA} {vor}. Ein gutes Zeichen, die Ziele bleiben gleich.', '{einheitX}: around {w} W again, but your heart rate was {h} instead of {hA} {vor}. A good sign, the targets stay the same.'],
      ['{einheitX}: {w} W, {vor} {wA} W. Das lag über deinem Ziel von {loX} bis {hiX} W, im Zielbereich bleibt mehr Kraft für die Folgetage.', '{einheitX}: {w} W, {wA} W {vor}. That was above your target of {loX} to {hiX} W, staying in range leaves more energy for the days after.'],
      ['{einheitX}: {w} W, {vor} {wA} W. Beides passt zum Ziel, solche Unterschiede sind normal, {tagH} kommt {einheitH}.', '{einheitX}: {w} W, {wA} W {vor}. Both fit the target, differences like this are normal, and {einheitH} is up {tagH}.', ['{einheitX}: {w} W, {vor} {wA} W. Beides passt zum Ziel, solche Unterschiede sind normal.', '{einheitX}: {w} W, {wA} W {vor}. Both fit the target, differences like this are normal.']],
      ['{einheitX}: {w} W, {vor} {wA} W, Ziel waren {loX} bis {hiX} W. Beginn beim nächsten Mal ganz unten im Zielbereich.', '{einheitX}: {w} W, {wA} W {vor}, the target was {loX} to {hiX} W. Next time, start right at the bottom of the range.'],
      ['{einheitX}: {w} W, {vor} {wA} W. Diesmal lagst du im Zielbereich, genau so ist es gedacht.', '{einheitX}: {w} W, {wA} W {vor}. This time you stayed in the target range, exactly as intended.']]},
  'vgl.locker':{v:[['{einheitX}: {w} W bei Puls {h}, {vor} {wA} W bei {hA}. Das ist praktisch gleich, {tagL} darf es genauso ruhig bleiben.', '{einheitX}: {w} W at a heart rate of {h}, {wA} W at {hA} {vor}. That is practically the same, keep it just as relaxed {tagL}.', ['{einheitX}: {w} W bei Puls {h}, {vor} {wA} W bei {hA}. Das ist praktisch gleich.', '{einheitX}: {w} W at a heart rate of {h}, {wA} W at {hA} {vor}. That is practically the same.']],
      ['{einheitX}: Puls {h} bei {w} W, {vor} {hA} bei {wA} W. Das ist normale Tagesschwankung, fahr weiter nach Watt.', '{einheitX}: heart rate {h} at {w} W, {hA} at {wA} W {vor}. That is normal day-to-day variation, keep riding by power.'],
      ['{einheitX}: Puls {h} bei {w} W, {vor} waren es {hA}. Eine Fahrt beweist noch nichts, bestätigt sich das, melde ich mich.', '{einheitX}: heart rate {h} at {w} W, it was {hA} {vor}. One ride proves nothing yet, if it holds I’ll let you know.'],
      ['{einheitX}: Puls {h} bei {w} W, {vor} waren es {hA}. Wärme, wenig Schlaf oder Müdigkeit können das erklären, bleib {tagL} im unteren Bereich.', '{einheitX}: heart rate {h} at {w} W, it was {hA} {vor}. Heat, short sleep or fatigue can explain that, so stay in the lower range {tagL}.', ['{einheitX}: Puls {h} bei {w} W, {vor} waren es {hA}. Wärme, wenig Schlaf oder Müdigkeit können das erklären.', '{einheitX}: heart rate {h} at {w} W, it was {hA} {vor}. Heat, short sleep or fatigue can explain that.']],
      ['{einheitX}: Puls {h} im Schnitt, {vor} {hA} bei ähnlicher Dauer. Der Puls blieb diesmal niedriger und im lockeren Bereich, genau so ist es gedacht.', '{einheitX}: average heart rate {h}, {hA} {vor} over a similar time. Your heart rate stayed lower this time and in the easy range, exactly as intended.'],
      ['{einheitX}: Puls {h} im Schnitt, {vor} {hA} bei ähnlicher Dauer. Bleib {tagL} unter {grenze}, auch bergauf.', '{einheitX}: average heart rate {h}, {hA} {vor} over a similar time. Stay below {grenze} {tagL}, on climbs too.', ['{einheitX}: Puls {h} im Schnitt, {vor} {hA} bei ähnlicher Dauer. Bleib beim nächsten Mal unter {grenze}, auch bergauf.', '{einheitX}: average heart rate {h}, {hA} {vor} over a similar time. Stay below {grenze} next time, on climbs too.']],
      ['{einheitX}: Puls {h}, {vor} {hA}. Du triffst dein lockeres Tempo zuverlässig.', '{einheitX}: heart rate {h}, {hA} {vor}. You hit your easy pace reliably.']]},
  'gefuehl.gleich':{v:[['{einheitX} war diesmal {r} von 10, {vor} {rA}. Die Einheit fühlte sich leichter an, die Vorgabe bleibt.', '{einheitX} was {r} out of 10 this time, {rA} {vor}. The session felt easier, the targets stay the same.'],
      ['{einheitX} war diesmal {r} von 10, {vor} {rA}. Achte vor {einheitH} {tagH} auf Schlaf und Essen.', '{einheitX} was {r} out of 10 this time, {rA} {vor}. Take care of sleep and food before {einheitH} {tagH}.', ['{einheitX} war diesmal {r} von 10, {vor} {rA}. Achte vor der nächsten harten Einheit auf Schlaf und Essen.', '{einheitX} was {r} out of 10 this time, {rA} {vor}. Take care of sleep and food before the next hard session.']],
      ['{einheitX} war diesmal {r} von 10, {vor} {rA}. Für diese Einheit ist das normal.', '{einheitX} was {r} out of 10 this time, {rA} {vor}. That is normal for this session.']]},
  'anteil.ruhig':{v:[['{a} % deiner lockeren Zeit lagen unter Puls {grenze}, in den vier Wochen davor {aA} %. So bleibt Kraft für {einheitH} {tagH}.', '{a}% of your easy riding time was below a heart rate of {grenze}, up from {aA}% in the four weeks before. That leaves energy for {einheitH} {tagH}.', ['{a} % deiner lockeren Zeit lagen unter Puls {grenze}, in den vier Wochen davor {aA} %. So bleibt Kraft für die harten Tage.', '{a}% of your easy riding time was below a heart rate of {grenze}, up from {aA}% in the four weeks before. That leaves energy for the hard days.']],
      ['{a} % deiner lockeren Zeit lagen unter Puls {grenze}, davor {aA} %. Nimm {tagL} früher Tempo raus.', '{a}% of your easy riding time was below a heart rate of {grenze}, down from {aA}%. Ease off earlier {tagL}.', ['{a} % deiner lockeren Zeit lagen unter Puls {grenze}, davor {aA} %. Nimm beim nächsten Mal früher Tempo raus.', '{a}% of your easy riding time was below a heart rate of {grenze}, down from {aA}%. Ease off earlier next time.']]]},
  'hf.neu':{v:[['Dein Fitness-Check ergab {neu} Schläge Schwellenpuls statt {alt}. Für lockere Fahrten gilt jetzt höchstens {grenze}.', 'Your fitness check showed a threshold heart rate of {neu} instead of {alt}. For easy rides the limit is now {grenze}.']]},
  'locker.hart':{v:[['{k} deiner letzten {n} lockeren Fahrten waren zu zügig, zuletzt {np} W statt höchstens {hi} W. Stell dir für {tagnL} einen Alarm bei {hiL} W.', '{k} of your last {n} easy rides were too fast, most recently {np} W instead of {hi} W at most. Set an alert at {hiL} W for {tagnL}.'],
      ['Locker gerät dir oft zu schnell: {k} von {n} Fahrten lagen über dem Ziel. Fahr {einheitL} {tagL} unter {hiL} W, dann bleibt Kraft für {einheitH}.', 'Your easy rides often turn out too fast: {k} of {n} were above target. Ride {einheitL} {tagL} below {hiL} W, that leaves energy for {einheitH}.'],
      ['Bei {k} deiner letzten {n} lockeren Fahrten lag dein Puls oft über {grenze}. Nimm {tagL} früher Tempo raus, auch bergauf.', 'In {k} of your last {n} easy rides your heart rate was often above {grenze}. Ease off earlier {tagL}, on climbs too.'],
      ['{k} deiner letzten {n} lockeren Fahrten waren zu zügig. Für {einheitL} {tagL} liegt die Grenze bei {hiL} W, stell dir dort einen Alarm.', '{k} of your last {n} easy rides were too fast. For {einheitL} {tagL} the limit is {hiL} W, set an alert there.']],
    o:[['Locker gerät dir oft zu schnell: {k} von {n} Fahrten lagen über dem Ziel. Nimm bei der nächsten früher Tempo raus, auch bergauf.', 'Your easy rides often turn out too fast: {k} of {n} were above target. Ease off earlier on the next one, on climbs too.']]},
  'locker.gut':{v:[['Alle {n} lockeren Fahrten der letzten vier Wochen blieben im lockeren Bereich. So bist du für {einheitH} {tagH} ausgeruhter.', 'All {n} easy rides of the last four weeks stayed easy. That leaves you fresher for {einheitH} {tagH}.'],
      ['Deine letzten drei lockeren Fahrten blieben im Ziel, davor waren {k0} von {n0} zu schnell. Genau so weiter.', 'Your last three easy rides stayed on target, before that {k0} of {n0} were too fast. Keep it just like that.']],
    o:[['Alle {n} lockeren Fahrten der letzten vier Wochen blieben im lockeren Bereich. Genau so weiter.', 'All {n} easy rides of the last four weeks stayed easy. Keep it just like that.']]},
  'puls.tief':{v:[['Bei gleicher Wattzahl lag dein Puls auf den letzten drei gleichmäßigen Fahrten rund {b} Schläge niedriger als in den Wochen davor. Das spricht für eine bessere Grundlage, die Wattziele bleiben.', 'At the same power, your heart rate on the last three steady rides was around {b} beats lower than in the weeks before. That points to a better base, your power targets stay the same.'],
      ['Gleiche Leistung, rund {b} Schläge weniger als in den Wochen davor. Das kann an besserer Form oder kühlerem Wetter liegen, fahr {tag} weiter nach Plan.', 'Same power, around {b} beats fewer than in the weeks before. Better form or cooler weather can be the reason, keep to the plan {tag}.']],
    o:[['Gleiche Leistung, rund {b} Schläge weniger als in den Wochen davor. Das kann an besserer Form oder kühlerem Wetter liegen, fahr weiter nach Plan.', 'Same power, around {b} beats fewer than in the weeks before. Better form or cooler weather can be the reason, keep to the plan.']]},
  'entk.stabil':{v:[['Über {dauer} Std. {wt} hielt dein Puls stabil zur Leistung, die Abweichung lag {d}. Fahr den Long Ride {tagG} wieder so gleichmäßig.', 'Over {dauer} h {wt} your heart rate stayed steady against your power, the drift was {d}. Ride the long ride {tagG} just as evenly.'],
      ['{dauer} Std. und der Puls lief dir nicht davon: {dk} nach {dVor} % auf der langen Fahrt davor. Dieses Tempo passt für lange Tage.', '{dauer} h and your heart rate did not run away: {dk} after {dVor}% on the long ride before. This pace works for long days.']],
    o:[['Über {dauer} Std. {wt} hielt dein Puls stabil zur Leistung, die Abweichung lag {d}. Dieses Tempo passt für lange Tage.', 'Over {dauer} h {wt} your heart rate stayed steady against your power, the drift was {d}. This pace works for long days.']]},
  'entk.hoch':{v:[['Auf deinen letzten drei langen Fahrten stieg der Puls im Verhältnis zur Leistung um rund {d} %. Beginne den Long Ride {tagG} näher an {loG} W.', 'On your last three long rides your heart rate rose by around {d}% relative to your power. Start the long ride {tagG} closer to {loG} W.'],
      ['In der zweiten Hälfte langer Fahrten kostet dich dieselbe Leistung mehr Puls, zuletzt rund {d} %. Fahr {tagG} die erste Stunde bewusst ruhig.', 'In the second half of long rides the same power takes a higher heart rate, around {d}% lately. Take the first hour {tagG} calmly on purpose.']],
    o:[['Auf deinen letzten drei langen Fahrten stieg der Puls im Verhältnis zur Leistung um rund {d} %. Fahr beim nächsten Mal die erste Stunde bewusst ruhig.', 'On your last three long rides your heart rate rose by around {d}% relative to your power. Take the first hour calmly on purpose next time.']]},
  'ziel.kurs':{v:[['Dein Plan führt dich bis zum Event auf geschätzt {mid} W Schwellenleistung (FTP), für {ziel} Std. brauchst du etwa {need} W. Bleib beim Plan, mehr ist nicht nötig.', 'Your plan takes you to an estimated {mid} W threshold power (FTP) by your event, for {ziel} h you need about {need} W. Stick to the plan, no need for more.'],
      ['Für dein Ziel {ziel} Std. sieht es gut aus: nötig sind etwa {need} W Schwellenleistung (FTP), erwartet {mid} W. Das gilt, wenn du weiter so regelmäßig fährst.', 'Your goal of {ziel} h looks good: you need about {need} W threshold power (FTP), {mid} W is expected. That holds if you keep riding this regularly.'],
      ['Mit deiner neuen Schwellenleistung (FTP) liegt die Prognose zum Event bei {mid} statt {midA} W. Für {ziel} Std. brauchst du etwa {need} W, bleib beim Plan.', 'With your new threshold power (FTP), the forecast for your event is {mid} instead of {midA} W. For {ziel} h you need about {need} W, stick to the plan.'],
      ['Nach deinem Fitness-Check steigt die Prognose zum Event von {midA} auf {mid} W Schwellenleistung (FTP). Für {ziel} Std. reichen etwa {need} W.', 'After your fitness check, the forecast for the event rises from {midA} to {mid} W threshold power (FTP). For {ziel} h about {need} W is enough.'],
      ['Weiter auf Kurs für {ziel} Std.: {mid} W Schwellenleistung (FTP) erwartet, etwa {need} W nötig. Noch {wo} Wochen, als Nächstes: {meilenstein}.', 'Still on track for {ziel} h: {mid} W threshold power (FTP) expected, about {need} W needed. {Wo} weeks to go, next up: {meilenstein}.', ['Weiter auf Kurs für {ziel} Std.: {mid} W Schwellenleistung (FTP) erwartet, etwa {need} W nötig. Noch {wo} Wochen bis zum Event.', 'Still on track for {ziel} h: {mid} W threshold power (FTP) expected, about {need} W needed. {Wo} weeks to go until your event.']]]},
  'ziel.fehlt':{v:[['Für {ziel} Std. brauchst du geschätzt {need} W Schwellenleistung (FTP), dein Plan führt auf etwa {mid} W. Im Plan-Check siehst du, welche Zielzeit dazu passt.', 'For {ziel} h you need an estimated {need} W threshold power (FTP), your plan leads to about {mid} W. The plan check shows which target time fits.'],
      ['Zwischen Ziel und Prognose liegen noch etwa {diff} W. Fahr weiter nach Plan und schau dir im Plan-Check eine passende Zielzeit an.', 'There are still about {diff} W between your goal and the forecast. Keep to the plan and look for a fitting target time in the plan check.']]},
  'konst.gut':{v:[['{d} von {n} Einheiten in vier Wochen, darunter alle Intervalle und langen Fahrten{verl}. Als Nächstes: {einheitS} {tagS}.', '{d} of {n} sessions in four weeks, including every interval session and long ride{verl}. Next up: {einheitS} {tagS}.', ['{d} von {n} Einheiten in vier Wochen, darunter alle Intervalle und langen Fahrten{verl}.', '{d} of {n} sessions in four weeks, including every interval session and long ride{verl}.']],
      ['{d} von {n} Einheiten in vier Wochen{vgl}. Bleib dabei und häng nichts zusätzlich an.', '{d} of {n} sessions in four weeks{vgl}. Keep it up and don’t add anything extra.'],
      ['Alle Intervalle und langen Fahrten der letzten {wo} Wochen gefahren{std}. Als Nächstes: {einheitS} {tagS}.', 'Every interval session and long ride of the last {wo} weeks done{std}. Next up: {einheitS} {tagS}.', ['Alle Intervalle und langen Fahrten der letzten {wo} Wochen gefahren{std}.', 'Every interval session and long ride of the last {wo} weeks done{std}.']],
      ['Wieder {d} von {n} Einheiten in vier Wochen{std}. Nächste Schlüsseleinheit: {einheitS} {tagS}.', 'Again {d} of {n} sessions in four weeks{std}. Next key session: {einheitS} {tagS}.', ['Wieder {d} von {n} Einheiten in vier Wochen{std}.', 'Again {d} of {n} sessions in four weeks{std}.']]]},
  'erf.schwach':{v:[['{d} von {n} Einheiten in vier Wochen: Der Plan passt gerade nicht zu deinem Alltag. Unter „Alltag bearbeiten“ kannst du Tage und Zeiten anpassen.', '{d} of {n} sessions in four weeks: right now the plan doesn’t fit your daily life. Under “Edit everyday settings” you can change days and times.'],
      ['In vier Wochen waren {d} von {n} Einheiten möglich. Such dir {einheitS} {tagS} als feste Einheit aus.', 'In four weeks, {d} of {n} sessions were possible. Pick {einheitS} {tagS} as your fixed session.']]},
  'schl.miss':{v:[['{k} von {n} Schlüsseleinheiten der letzten {tg} Tage sind ausgefallen, zuletzt {alt}. Nachholen musst du nichts, halte dir {tagdS} für {einheitS} frei.', '{k} of {n} key sessions of the last {tg} days were missed, most recently {alt}. No need to catch up, keep {tagdS} free for {einheitS}.'],
      ['Zuletzt fehlten vor allem die wichtigen Einheiten, {k} von {n}. Wird die Woche knapp, fahr zuerst {einheitS} {tagS}, lockere Fahrten dürfen ausfallen.', 'Lately it was mostly the important sessions that were missed, {k} of {n}. If the week gets tight, ride {einheitS} {tagS} first, easy rides can drop out.']],
    o:[['{k} von {n} Schlüsseleinheiten der letzten {tg} Tage sind ausgefallen, zuletzt {alt}. Nachholen musst du nichts, der Plan läuft normal weiter.', '{k} of {n} key sessions of the last {tg} days were missed, most recently {alt}. No need to catch up, the plan carries on as normal.']]},
  'lang.neu':{v:[['{L} Std. {wt}: deine längste Fahrt seit acht Wochen. Dein Event dauert geschätzt {T} Std., dein Plan steigert dich noch bis {M} Std.', '{L} h {wt}: your longest ride in eight weeks. Your event takes an estimated {T} h, your plan still builds you up to {M} h.'],
      ['{L} Std. {wt}: deine längste Fahrt seit acht Wochen. Dein Event dauert geschätzt {T} Std., länger musst du vorher nicht fahren.', '{L} h {wt}: your longest ride in eight weeks. Your event takes an estimated {T} h, you don’t need to ride longer before it.']]},
  'lang.stand':{v:[['Deine längste Fahrt der letzten acht Wochen dauerte {L} Std., das Event geschätzt {T} Std. {TagG} stehen {mG} Std. im Plan.', 'Your longest ride of the last eight weeks took {L} h, your event an estimated {T} h. The plan has {mG} h {tagG}.'],
      ['Mit {L} Std. hast du die längste geplante Fahrt schon erreicht, das Event dauert geschätzt {T} Std. Länger musst du vorher nicht fahren.', 'With {L} h you have already reached the longest planned ride, your event takes an estimated {T} h. You don’t need to ride longer before it.'],
      ['Deine längste Fahrt wächst: {vor} {LA} Std., jetzt {L} Std. Das Event dauert geschätzt {T} Std., {tagG} stehen {mG} Std. im Plan.', 'Your longest ride is growing: {LA} h {vor}, now {L} h. Your event takes an estimated {T} h, and {tagG} the plan has {mG} h.', ['Deine längste Fahrt wächst: {vor} {LA} Std., jetzt {L} Std. Das Event dauert geschätzt {T} Std.', 'Your longest ride is growing: {LA} h {vor}, now {L} h. Your event takes an estimated {T} h.']],
      ['Deine längste Fahrt bleibt bei {L} Std. Bis zum Event {kommen} noch {k}.', 'Your longest ride stays at {L} h. {k}.']],
    o:[['Deine längste Fahrt der letzten acht Wochen dauerte {L} Std., das Event geschätzt {T} Std. Dein Plan steigert dich noch bis {M} Std.', 'Your longest ride of the last eight weeks took {L} h, your event an estimated {T} h. Your plan still builds you up to {M} h.']]},
  'lang.rueck':{v:[['Deine längste Fahrt seit acht Wochen war {L} Std., geplant waren bis {P} Std. Halte dir {tagdG} für den Long Ride frei: {mG} Std., gleichmäßig.', 'Your longest ride in eight weeks was {L} h, up to {P} h were planned. Keep {tagdG} free for the long ride: {mG} h, evenly paced.'],
      ['Deine längste Fahrt seit acht Wochen war {L} Std., geplant waren bis {P} Std. Halte dir {tagdG} für den Long Ride frei: {mG} Std., gern kürzer, wenn es zu viel wird.', 'Your longest ride in eight weeks was {L} h, up to {P} h were planned. Keep {tagdG} free for the long ride: {mG} h, feel free to cut it short if it gets too much.']]},
  'umf.weniger':{v:[['Du bist zuletzt {ist} statt {soll} Std. pro Woche gefahren, deine Grundfitness liegt {x} % unter dem Stand vor vier Wochen. Steig {tag} mit {einheit} normal ein, ohne Extra-Minuten.', 'You rode {ist} instead of {soll} h per week lately, your base fitness is {x}% below where it was four weeks ago. Get back in normally with {einheit} {tag}, no extra minutes.'],
      ['{ist} statt {soll} Std. pro Woche haben deine Grundfitness um {x} % gesenkt. Der Plan läuft normal weiter, nächster Schritt: {einheit} {tag}.', '{ist} instead of {soll} h per week lowered your base fitness by {x}%. The plan carries on as normal, next step: {einheit} {tag}.']],
    o:[['Du bist zuletzt {ist} statt {soll} Std. pro Woche gefahren, deine Grundfitness liegt {x} % unter dem Stand vor vier Wochen. Der Plan läuft normal weiter, ohne Extra-Minuten.', 'You rode {ist} instead of {soll} h per week lately, your base fitness is {x}% below where it was four weeks ago. The plan carries on as normal, no extra minutes.']]},
  'erh.auf':{v:[['Dein Ruhepuls lag {nacht} bei {v}, üblich sind etwa {m}. {folge}', 'Your resting heart rate was {v} {nacht}, about {m} is usual for you. {folge}'],
      ['Du hast {v} Std. geschlafen, üblich sind etwa {m} Std. {folge}', 'You slept {v} h, about {m} h is usual for you. {folge}'],
      ['Deine Herzfrequenzvariabilität (HFV) liegt im Wochenschnitt bei {v} ms, üblich sind etwa {m} ms. {folge}', 'Your heart rate variability (HRV) averages {v} ms this week, about {m} ms is usual for you. {folge}']]},
  'erh.wieder':{v:[['Dein Ruhepuls ist wieder bei {v}, in den Tagen davor waren es bis zu {max}, üblich sind etwa {m}. Fahr {einheit} {tag} wie geplant und nach Gefühl.', 'Your resting heart rate is back at {v}, it was up to {max} in the days before, about {m} is usual. Ride {einheit} {tag} as planned and by feel.']],
    o:[['Dein Ruhepuls ist wieder bei {v}, in den Tagen davor waren es bis zu {max}, üblich sind etwa {m}. Fahr weiter nach Plan und nach Gefühl.', 'Your resting heart rate is back at {v}, it was up to {max} in the days before, about {m} is usual. Keep to the plan and go by feel.']]},
  'best.neu':{v:[['Neuer Bestwert über {t} Min.: {w} W {wt}, {dw} W mehr als in deinen {n} Fahrten davor. Die Ziele für {einheit} {tag} bleiben gleich.', 'New best over {t} min: {w} W {wt}, {dw} W more than in your {n} rides before. The targets for {einheit} {tag} stay the same.'],
      ['{w} W über {t} Min. bist du in der App noch nie gefahren, bisher waren es {alt} W. {Tag} darf es dafür locker sein.', 'You have never ridden {w} W over {t} min in the app before, your best so far was {alt} W. You can take it easy {tag} in return.']],
    o:[['Neuer Bestwert über {t} Min.: {w} W {wt}, {dw} W mehr als in deinen {n} Fahrten davor. Deine Wattziele bleiben gleich.', 'New best over {t} min: {w} W {wt}, {dw} W more than in your {n} rides before. Your power targets stay the same.']]},
  'ftp.alt':{v:[['Deine Schwellenleistung (FTP) von {v} W ist {wo} Wochen alt, und deine Wattziele hängen daran. Der nächste Fitness-Check steht in Woche {w}.', 'Your threshold power (FTP) of {v} W is {wo} weeks old, and your power targets depend on it. The next fitness check is in week {w}.'],
      ['Deine Schwellenleistung (FTP) von {v} W ist {wo} Wochen alt. Ein Fitness-Check nach zwei lockeren Tagen zeigt, ob deine Wattziele noch passen.', 'Your threshold power (FTP) of {v} W is {wo} weeks old. A fitness check after two easy days shows whether your power targets still fit.']]},
  'ftp.neu':{v:[['Dein Fitness-Check ergab {neu} W statt {alt} W vom {datum}. {Einheit} {tag} läuft jetzt mit {lo} bis {hi} W.', 'Your fitness check showed {neu} W instead of {alt} W from {datum}. {Einheit} {tag} now runs at {lo} to {hi} W.'],
      ['Dein Fitness-Check ergab {neu} W, vorher standen {alt} W im Plan. Die neuen Ziele passen besser zu dir, {tag} sind es {lo} bis {hi} W.', 'Your fitness check showed {neu} W, the plan had {alt} W before. The new targets suit you better, {tag} it is {lo} to {hi} W.']],
    o:[['Dein Fitness-Check ergab {neu} W statt {alt} W vom {datum}. Deine Wattziele sind angepasst.', 'Your fitness check showed {neu} W instead of {alt} W from {datum}. Your power targets are adjusted.']]},
  'vo2.hoch':{v:[['Deine geschätzte maximale Sauerstoffaufnahme (VO2max) ist in vier Wochen von etwa {a} auf {b} gestiegen. Das spricht für bessere Ausdauer, dein Plan bleibt, wie er ist.', 'Your estimated maximal oxygen uptake (VO2max) has risen from about {a} to {b} in four weeks. That points to better endurance, your plan stays as it is.'],
      ['VO2max, also wie viel Sauerstoff du höchstens nutzt: geschätzt {b} statt {a} vor vier Wochen. Wie sicher das ist, siehst du auf der VO2max-Seite.', 'VO2max, the most oxygen you can use: an estimated {b} instead of {a} four weeks ago. The VO2max page shows how certain that is.']]}
};
/* Erklärung und Frage je Kennung */
const CBF_ERKL = {
  iv:['Verglichen wird die Durchschnittsleistung jedes Intervalls mit dem Zielbereich, der an diesem Tag im Plan stand. Unterbrochene Einheiten zählen nicht.', 'The average power of each interval is compared with the target range in the plan that day. Interrupted sessions don’t count.'],
  locker:['Eine lockere Fahrt gilt als zu zügig, wenn die gewichtete Leistung über dem Ziel liegt oder du länger deutlich darüber fährst. Ohne Wattmesser zählt der Puls, das ist gröber.', 'An easy ride counts as too fast if its weighted power is above target or you ride well above it for longer. Without a power meter, heart rate counts, which is less precise.'],
  puls:['Verglichen werden gleichmäßige Abschnitte mit ähnlicher Wattzahl, getrennt nach draußen und Rolle. Hitze, Schlaf und Koffein verschieben den Puls um einige Schläge.', 'Steady sections at similar power are compared, outdoors and trainer separately. Heat, sleep and caffeine shift your heart rate by a few beats.'],
  entk:['Die App teilt die Fahrt nach den ersten 10 Minuten in zwei Hälften und vergleicht Watt je Pulsschlag. Unter 5 % gilt als stabil. Wärme und wenig Trinken erhöhen den Wert.', 'After the first 10 minutes, the app splits the ride into two halves and compares watts per heartbeat. Under 5% counts as steady. Heat and drinking too little raise the value.'],
  ziel:['Aus Strecke, Gewicht und Zielzeit rechnet die App die nötige Schwellenleistung aus und vergleicht sie mit der Prognose deines Plans. Beides sind Schätzungen, rechne mit einigen Prozent Abweichung.', 'From distance, body weight and target time, the app works out the threshold power you need and compares it with your plan’s forecast. Both are estimates, allow for a few percent either way.'],
  vgl:['Verglichen wird mit der jüngsten ähnlichen Einheit der letzten acht Wochen: gleiche Art, ähnliche Dauer und Vorgabe. Zwei einzelne Fahrten zeigen noch keinen Trend.', 'The comparison uses the most recent similar session of the last eight weeks: same type, similar duration and target. Two single rides don’t show a trend yet.'],
  gefuehl:['Verglichen wird die Anstrengung, die du nach zwei gleichen Einheiten eingetragen hast. Schlaf, Stress und Essen spielen dabei mit.', 'This compares the effort you logged after two identical sessions. Sleep, stress and food play a part.'],
  anteil:['Gezählt wird die Zeit deiner lockeren Fahrten unter der Pulsgrenze aus deinem Plan, ohne die ersten 10 Minuten und ohne heiße Tage.', 'This counts the time in your easy rides below the heart rate limit in your plan, without the first 10 minutes and without hot days.'],
  hf:['Der Schwellenpuls ist der Puls, den du etwa eine Stunde halten kannst. Aus ihm rechnet die App die Pulsgrenzen aus, über deine Fitness sagt er nichts.', 'Your threshold heart rate is the heart rate you can hold for about an hour. The app uses it to set your heart rate limits, it says nothing about your fitness.'],
  konst:['Gezählt werden geplante Radeinheiten der laufenden und der drei Wochen davor, ohne Pendeln. Schlüsseleinheiten sind Intervalle und die lange Fahrt.', 'This counts planned rides of the current week and the three before, without commuting. Key sessions are intervals and the long ride.'],
  erf:['Gezählt werden geplante Radeinheiten der laufenden und der drei Wochen davor. Pendeln zählt nicht mit.', 'This counts planned rides of the current week and the three before. Commuting doesn’t count.'],
  schl:['Schlüsseleinheiten sind Intervalle und die lange Fahrt. Sie geben den wichtigsten Trainingsreiz. Krankheit und Urlaub zählen nicht als verpasst.', 'Key sessions are intervals and the long ride. They give the most important training stimulus. Illness and holidays don’t count as missed.'],
  lang:['Die Eventdauer schätzt die App aus Strecke, Höhenmetern und deiner Leistung oder Zielzeit. Du musst sie im Training nicht voll fahren.', 'The app estimates your event time from distance, climbing and your power or target time. You don’t have to ride that long in training.'],
  umf:['Grundfitness ist die durchschnittliche Trainingsbelastung der letzten sechs Wochen. Sie zeigt, wie viel du trainiert hast, nicht wie schnell du bist.', 'Base fitness is your average training load over the last six weeks. It shows how much you have trained, not how fast you are.'],
  erh:['Verglichen wird mit deinen eigenen Nächten der letzten fünf Wochen, ohne die jüngste. Das ist keine Diagnose, dein Gefühl zählt mit.', 'The comparison uses your own nights of the last five weeks, without the most recent one. This is not a diagnosis, how you feel counts too.'],
  erhHand:['Verglichen wird mit deinen eigenen Morgenwerten der letzten fünf Wochen, ohne die jüngste. Ein einzelner Wert ist kein Beweis, dein Gefühl zählt mit.', 'The comparison uses your own morning values of the last five weeks, without the most recent one. A single value proves nothing, how you feel counts too.'],
  best:['Die App vergleicht deine besten Minuten mit allen Fahrten, die sie kennt. Ein anderer Wattmesser kann einige Prozent anders anzeigen.', 'The app compares your best minutes with every ride it knows. A different power meter can read a few percent higher or lower.'],
  ftp:['Die FTP ist die Leistung, die du etwa eine Stunde halten kannst. Aus ihr rechnet die App alle Wattziele aus, deshalb sollte sie nicht älter als etwa acht Wochen sein.', 'Your FTP is the power you can hold for about an hour. The app works out all power targets from it, so it shouldn’t be older than about eight weeks.'],
  vo2:['Geschätzt aus Watt und Puls gleichmäßiger Fahrten, in Milliliter pro Kilogramm und Minute. Der Trend ist aussagekräftiger als die Zahl selbst.', 'Estimated from power and heart rate on steady rides, in millilitres per kilogram per minute. The trend tells you more than the number itself.']
};
const CBF_FRAGE = {
  vgl:['Wie vergleiche ich zwei ähnliche Trainingsfahrten richtig?', 'How do I compare two similar training rides properly?'], gefuehl:['Warum fühlt sich dieselbe Einheit unterschiedlich schwer an?', 'Why does the same session feel harder on some days than on others?'], anteil:['Warum soll der größte Teil meiner lockeren Fahrten unter der Pulsgrenze liegen?', 'Why should most of my easy riding be below the heart rate limit?'], hf:['Was ist der Schwellenpuls und wofür brauche ich ihn?', 'What is threshold heart rate and what do I need it for?'], konst:['Warum ist Regelmäßigkeit im Training so wichtig?', 'Why is consistency in training so important?'],
  iv:['Warum ist es wichtig, Intervalle genau im Zielbereich zu fahren?', 'Why does it matter to ride intervals exactly in the target range?'], locker:['Warum sollen lockere Fahrten wirklich locker sein?', 'Why should easy rides really be easy?'], puls:['Was bedeutet es, wenn der Puls bei gleicher Leistung sinkt?', 'What does it mean when heart rate drops at the same power?'],
  entk:['Was sagt die Entkopplung auf langen Fahrten aus?', 'What does decoupling on long rides tell me?'], ziel:['Wie hängen Zielzeit und Schwellenleistung zusammen?', 'How are target time and threshold power connected?'], erf:['Warum ist Regelmäßigkeit im Training so wichtig?', 'Why is consistency in training so important?'], schl:['Was sind Schlüsseleinheiten und warum zählen sie am meisten?', 'What are key sessions and why do they count most?'],
  lang:['Wie lang muss die längste Fahrt vor meinem Event sein?', 'How long does the longest ride before my event have to be?'], umf:['Was passiert mit der Grundfitness, wenn ich weniger fahre?', 'What happens to base fitness when I ride less?'], best:['Was sagt ein neuer Bestwert über meine Form aus?', 'What does a new best say about my form?'], ftp:['Warum soll die Schwellenleistung aktuell sein?', 'Why should my threshold power be up to date?'], vo2:['Was sagt die VO2max über meine Ausdauer aus?', 'What does VO2max say about my endurance?']};
const CBF_FOLGE_T = {ruhig:{hart:['Geh {einheit} heute etwas ruhiger an.', 'Take {einheit} a bit easier today.'], locker:['Bleib heute wirklich locker.', 'Keep it really easy today.'], frei:['Gut, dass heute Ruhetag ist.', 'Good thing today is a rest day.']},
  erholung:{hart:['Heute geht Erholung vor, {einheit} kann warten.', 'Recovery comes first today, {einheit} can wait.'], locker:['Fahr kurz und ganz locker oder lass es heute aus.', 'Ride short and very easy, or skip it today.'], frei:['Nutz den Ruhetag wirklich.', 'Make real use of the rest day.']}};
/* F5: eigene, kleine Sperrliste (CO_BAN passt hier nicht); Titel der Einheiten in „…“ zählen nicht */
const CBF_BAN = /(^|[^\p{L}])(nur|leider|schon wieder|du hättest|Disziplin|übertrainiert|Infekt|CTL|ATL|TSB|TSS|Kalorien|Gewicht|nicht erreichbar|mehr trainieren|unfortunately|you should have|discipline|overtrained|infection|calories|weight|out of reach|train more)(?![\p{L}])/iu;

/* ---------- Kleine Helfer ---------- */
const cbfL = () => lang() === 'en' ? 1 : 0;
const cbfS = a => a ? a[cbfL()] || a[0] : '';
const CBF_ZW = [['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs'], ['no', 'one', 'two', 'three', 'four', 'five', 'six']];
const cbfZw = n => CBF_ZW[cbfL()][n] || String(n);
const cbfDe = (de, en) => cbfL() ? en : de;
/* Titel einer Einheit in Anführungszeichen, im Englischen übersetzt */
const cbfTi = n => cbfL() ? '“' + coTr(String(n || ''), 'en') + '”' : '„' + n + '“';
const cbfGr = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const cbfStd = m => hm2(Math.round(m / 5) * 5);
const cbfH = m => { const s = String(Math.round(m / 30) / 2); return cbfL() ? s : s.replace('.', ','); };
const cbfAlter = d => ddiff(d, iso(0));
const cbfMit = L => L.reduce((a, b) => a + b, 0) / L.length;
const cbfWt = d => DFX_WT[cbfL()][(dOnly(d).getDay() + 6) % 7];
/* vergangener Tag im Satz (Befunde reichen höchstens 3 Tage zurück) */
const cbfWann = d => { const k = cbfAlter(d); return k === 0 ? cbfDe('heute', 'today') : k === 1 ? cbfDe('gestern', 'yesterday') : cbfDe('am ', 'on ') + cbfWt(d); };
/* kommender Tag, k = Tage ab heute (0 bis 7) */
function cbfTag(k){
  if (k <= 1) { const t = k ? cbfDe('morgen', 'tomorrow') : cbfDe('heute', 'today'); return {a:t, n:t, d:t}; } const w = cbfWt(iso(k)); if (cbfL()) return k < 7 ? {a:'on ' + w, n:w, d:w} : {a:'next ' + w, n:'next ' + w, d:'next ' + w};
  return k < 7 ? {a:'am ' + w, n:w, d:'den ' + w} : {a:'nächsten ' + w, n:'nächsten ' + w, d:'den nächsten ' + w};
}
/* genWeek und coErf fassen den Anzeige-Zustand strWeek an: danach zurücksetzen */
function cbfRuhe(f){ const sw = typeof strWeek !== 'undefined' ? strWeek : null; try { return f(); } finally { try { if (strWeek !== sw) strWeek = sw; } catch (e) { elog(e); } } }

/* ---------- Speicher S.coach.bef (kaputte oder fehlende Stände laden als leer) ---------- */
function cbfSt(){
  const r = S.coach && S.coach.bef, o = {d:'', k:[], l:{}}, tag = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= iso(0); if (!r || typeof r !== 'object' || Array.isArray(r)) return o;
  if (tag(r.d) && Array.isArray(r.k)) { o.d = r.d; o.k = r.k.filter(k => CBF_KEYS.includes(k) || (typeof k === 'string' && /^tipp\.[a-z]\d{2}$/.test(k))).slice(0, 3); }
  if (r.l && typeof r.l === 'object' && !Array.isArray(r.l)) CBF_KEYS.forEach(k => { const x = r.l[k]; if (x && typeof x === 'object' && tag(x.d)) o.l[k] = {d:x.d, v:Number.isInteger(x.v) ? x.v : -1, w:x.w == null ? null : x.w, n:x.n > 0 ? Math.round(x.n) : 1, ...(['ruhig', 'erholung'].includes(x.s) ? {s:x.s} : {}), ...(x.p && typeof x.p === 'object' && tag(x.p.d) && x.p.w != null ? {p:{d:x.p.d, w:x.p.w}} : {})}; });
  return o;
}
/* Stand der letzten Anzeige vor heute {d, w}, höchstens CBF_STAND Tage alt (B4), sonst null. keys: der jüngste zählt */
function cbfStand(st, keys){ const t = iso(0), L = keys.map(k => { const a = st.l[k]; return !a ? null : a.d === t ? a.p : a; }).filter(a => a && a.w && typeof a.w === 'object' && a.d < t && cbfAlter(a.d) <= CBF_STAND).sort((a, b) => b.d.localeCompare(a.d)); return L[0] || null; }
/* {vor}: „vor einer Woche“ (5 bis 10 Tage), sonst „vor drei Wochen“, unter 5 Tagen „vor 4 Tagen“; n Tage zwischen beiden */
const cbfVor = n => cbfL() ? (n === 1 ? 'the day before' : n < 5 ? `${n} days earlier` : n <= 10 ? 'a week earlier' : `${cbfZw(Math.round(n / 7))} weeks earlier`) : n === 1 ? 'einen Tag davor' : n < 5 ? `vor ${n} Tagen` : n <= 10 ? 'vor einer Woche' : `vor ${cbfZw(Math.round(n / 7))} Wochen`;
/* Auswahl von heute festhalten; der einzige Schreibzugriff (Tipps zusätzlich in S.tips.seen, gemeinsames Gedächtnis mit „Tipp zu heute“) */
function cbfMerk(w){
  try {
    if (!w || (!w.L.length && !w.tipp)) return; const st = cbfSt(), t = iso(0), c = S.coach || (S.coach = {}), vor = JSON.stringify([c.bef, S.tips]);
    w.L.forEach(b => { const a = st.l[b.key]; st.l[b.key] = {d:t, v:b.v, w:b.w, n:a && a.d === t ? a.n : a && cbfAlter(a.d) <= CBF_FOLGE ? a.n + 1 : 1, ...(b.st ? {s:b.st} : {}), ...(a && a.d === t ? (a.p ? {p:a.p} : {}) : a && a.w != null ? {p:{d:a.d, w:a.w}} : {})}; });
    c.bef = {d:t, k:w.tipp ? ['tipp.' + w.tipp.id] : w.L.map(b => b.key), l:st.l};
    if (w.tipp) { S.tips = S.tips && typeof S.tips === 'object' && !Array.isArray(S.tips) ? S.tips : {}; S.tips.seen = S.tips.seen || {}; S.tips.seen[w.tipp.id] = t; }
    if (JSON.stringify([c.bef, S.tips]) !== vor) save();
  } catch (e) { elog(e); }
}

/* ---------- Gemeinsame Daten eines Aufbaus ---------- */
/* offene Einheiten von heute bis in 13 Tagen: [{k, x}], ohne Ruhetag, gesperrte Tage, Urlaub und Erledigtes */
function cbfOffen(pk, hf){
  const p = S.p, t = todayIdx(), out = [], ph = phases(p), tot = ph[ph.length - 1].to, W = {[S.wk]:S.plan};
  for (let k = hf ? 1 : 0; k <= 13; k++) { /* hf: heute schon gefahren (auch frei): Der Ausblick beginnt morgen */
    const w = S.wk + Math.floor((t + k) / 7), i = (t + k) % 7; if (w > tot) break; if (!W[w]) W[w] = cbfRuhe(() => genWeek(p, w));
    const x = (W[w] || [])[i]; if (!x || !(x.m > 0) || x.t === 'rest' || x.blocked || vacOn(p, iso(k))) continue;
    if (w === S.wk && ((S.blocked || {})[i] || (S.done || {})[i] || (S.actual || {})[i] || (k === 0 && pk._i.done))) continue;
    out.push({k, x, h:HARD.includes(x.t)});
  }
  return out;
}
const cbfHeuteGef = () => rideAll().some(q => (q.day || (q.ts || '').slice(0, 10)) === iso(0));
function cbfDaten(pk, r){
  const p = S.p, hf = cbfHeuteGef(), O = cbfOffen(pk, hf), f = (max, g) => O.find(o => o.k <= max && g(o)) || null;
  /* A3: Krank-, Erkältungs- und Schmerztage samt 7 Tagen danach. Ältere Wochen nennt nur der Wochenrückblick, dort gilt die ganze Woche. */
  const K = []; try { [...vo2rSickDays(), ...sickReps().map(q => q.d)].forEach(d => K.push([d, addD(d, 7)])); const i = S.coach && S.coach.inj && S.coach.inj.last; if (i) K.push([i, addD(i, 7)]); } catch (e) { elog(e); }
  Object.entries(p.wh || {}).forEach(([w, h]) => { if (h && h.sick > 0 && +w <= S.wk - 2) { const a = wkStart(p, +w); K.push([a, addD(a, 13)]); } });
  const krank = (d, id) => K.some(([a, b]) => d >= a && d <= b) || !!(id && S.vo2r && S.vo2r[id] && S.vo2r[id].sk);
  /* A1, A2: gültige Bewertungen nach Fahrttag, älteste zuerst */
  const E = Object.values(p.exe || {}).filter(e => e && e.x && e.verdict && !['nodata', 'wrong'].includes(e.verdict) && !e.partial && !e.teilAus && !e.tg && e.dr >= .5 && !['test', 'race'].includes(e.x.t))
    .map(e => ({e, d:dfxTag(e)})).filter(q => q.d && q.d <= iso(0) && !krank(q.d, q.e.rid)).sort((a, b) => a.d.localeCompare(b.d));
  return {pk, r, p, O, E, krank, kr:K.map(q => q[0]), np:noPwr(), est:hkEst(p), med:!!vo2rOpt().med, ftpAlt:psFtpAlt(p),
    hf, U:{'':f(4, () => true), H:f(7, o => o.h), L:f(7, o => ['rec', 'base', 'com'].includes(o.x.t)), G:f(7, o => o.x.t === 'long'), S:f(7, o => CBF_KEY.includes(o.x.t))}};
}
const cbfAev = p => [...(p.goal === 'event' && p.eventDate ? [{date:p.eventDate, prio:'A'}] : []), ...(p.subs || []).filter(s => s && s.date && (s.prio === 'A' || s.prio === 'B'))];
/* Ein Befund: k Kennung, ri Richtung, o {v:Werte, w:gemerkter Wert, nur:erlaubte Varianten, e:Erklärung, id:Fahrt, ohneKi} */
const cbfB = (k, ri, o) => ({k, ri, key:k + '.' + ri, th:CBF_TH[k], ...o});

/* ---------- Befunde 1 bis 14 (Abschnitt 4) ---------- */
/* 1: Intervalle */
function cbfIv(D){
  const out = []; if (D.np || D.est) return out;
  const A = D.E.filter(q => cbfAlter(q.d) <= 42 && q.e.hasP && HARD.includes(q.e.x.t) && Array.isArray(q.e.iv) && q.e.iv.length && q.e.ivT && !(q.e.ivz && q.e.ivz.z)), L = A.filter(q => cbfAlter(q.d) <= 28), l3 = L.slice(-3), l = l3[2];
  const iv = q => q.e.iv.filter(f => f && !f.kz), frisch = q => q && cbfAlter(q.d) <= 3, W = (q, pc) => Math.round((q.e.ftp || ftpAt(q.d).ftp) * pc / 100);
  const nx = D.U.H && D.U.H.x, gl = q => !!nx && !!nx.iv && !!q.e.x.iv && nx.t === q.e.x.t && Math.abs(nx.iv.lo - q.e.x.iv.lo) <= 2 && Math.abs(nx.iv.hi - q.e.x.iv.hi) <= 2, ti = q => cbfTi(q.e.x.n); /* Z2: gleicher Typ und Zielbereich wie die nächste harte Einheit */
  const mw = q => { const g = iv(q).filter(f => f.w > 0).map(f => f.w); return g.length ? Math.round(cbfMit(g)) : 0; };
  if (l && frisch(l)) {
    const w = mw(l), lo = W(l, l.e.ivT.lo), hi = W(l, l.e.ivT.hi), al = l3.flatMap(iv), x = al.filter(f => f.st === 'in').length;
    const un = q => q.e.verdict === 'under' && !q.e.ivz && !q.e.ivh, ov = q => q.e.verdict === 'over', nU = l3.filter(un).length, nO = l3.filter(ov).length, n5 = L.length >= 5 ? L.slice(-5).filter(un).length : 0;
    if (al.length >= 6 && x / al.length >= .8 && !l3.some(q => ['under', 'over'].includes(q.e.verdict))) out.push(cbfB('iv', 'gut', {v:{x, n:al.length, w, einheitX:ti(l)}, w:x + '/' + al.length, nur:[gl(l) ? 1 : 0]}));
    /* Die jüngste Einheit entscheidet über die Richtung, „zuletzt … statt …“ muss für sie stimmen */
    if (un(l) && nU >= 2 && (n5 >= 3 || w < lo)) out.push(cbfB('iv', 'unter', {v:{k:cbfZw(nU), K5:n5 >= 3 ? cbfGr(cbfZw(n5)) : null, w:w < lo ? w : null, lo, einheitX:ti(l)}, w, nur:[n5 >= 3 ? 1 : gl(l) ? 0 : 2]}));
    if (ov(l) && nO >= 2 && w > hi) out.push(cbfB('iv', 'ueber', {v:{k:cbfZw(nO), kz:nO, w, hi, einheitX:ti(l)}, w, nur:gl(l) ? [0, 1] : [1]}));
  }
  const S4 = A.filter(q => ['sst', 'thr'].includes(q.e.x.t) && !(q.e.x.iv && q.e.x.iv.seq) && iv(q).filter(f => f.st !== 'miss').length >= 3).slice(-4), l4 = S4[3];
  const ab = q => { const g = iv(q).filter(f => f.st !== 'miss').map(f => f.gw || f.w); return [g[0], g[g.length - 1]]; }, faellt = q => { const [a, b] = ab(q); return b < .92 * a; };
  if (l4 && frisch(l4) && faellt(l4)) { const k = S4.filter(faellt).length, [w1, wn] = ab(l4); if (k >= 3) out.push(cbfB('iv', 'abfall', {v:{k:cbfZw(k), w1, wn, einheitX:ti(l4)}, w:wn, nur:gl(l4) ? [0, 1] : [1]})); }
  return out;
}
/* Anteil der Zeit unter der jeweiligen Pulsgrenze über alle Fahrten aus L (0 bis 1); ohne Pulsverteilung zählt eine Fahrt nicht mit */
function cbfRuhigAnteil(L){ let n = 0, u = 0; L.forEach(q => { const h = (q.e.ah && q.e.ah.hrW) || q.e.hr, s = h ? hrStat(h) : null; if (!s || !s.n) return; n += s.n; u += s.n * (1 - hrAbove(h, q.e.hrc.ceil)); }); return n ? u / n : 0; }
/* 2: Lockere Fahrten; mit Watt nach dem Urteil, sonst (ohne Wattmesser oder mit geschätzter FTP) nach dem Puls */
function cbfLocker(D, st){
  const out = [], A = D.E.filter(q => cbfAlter(q.d) <= 28 && EXST.includes(q.e.x.t) && hbList(q.e.ah || {}).length < 3), puls = D.np || D.est || A.filter(q => q.e.hasP).length < 4;
  const T = q => (q.e.ah && q.e.ah.tAvg != null ? q.e.ah.tAvg : q.e.a && q.e.a.tAvg), kuehl = q => T(q) != null ? T(q) < 25 : !coHrHot(q.d);
  if (puls && D.med) return out; if (!puls && D.ftpAlt) return out;
  const L = puls ? A.filter(q => q.e.hrc && q.e.hrc.ceil > 0 && kuehl(q) && !(q.e.hasP && q.e.hrc.dec > 10)) : A.filter(q => q.e.hasP), over = q => puls ? q.e.hrc.flag === 'high' : q.e.verdict === 'over';
  if (!L.length || cbfAlter(L[L.length - 1].d) > 3) return out;
  const N = L.slice(-6), ho = N.filter(over), k = ho.length, n = N.length;
  if (n >= 4 && k >= 3 && k / n >= .5) {
    const q = ho[k - 1], np = q.e.avS || q.e.np, hi = puls ? 0 : Math.round((q.e.ftp || ftpAt(q.d).ftp) * q.e.x.hi / 100), g = D.U.H && D.U.L && D.U.H.k > D.U.L.k;
    out.push(cbfB('locker', 'hart', {v:{k, n, np:np > hi ? np : null, hi, grenze:puls ? q.e.hrc.ceil : null, ...(g ? {} : {einheitH:null})}, w:[k, n], nur:puls ? [2] : [D.U.L && Math.abs(watt(D.U.L.x.hi) - hi) <= 1 ? 0 : 3, 1], ohneKi:puls}));
  }
  const h = st.l['locker.hart'], g = st.l['locker.gut'], seit = h && cbfAlter(h.d) <= 42 && !(g && g.d > h.d && g.d !== iso(0)) ? L.filter(q => q.d > h.d) : [], l3 = seit.slice(-3);
  if (l3.length === 3 && !l3.some(over) && Array.isArray(h.w)) out.push(cbfB('locker', 'gut', {v:{k0:h.w[0], n0:h.w[1], n:null /* nicht „Alle {n} …“: geprüft sind nur die letzten drei */}, w:L.length, nur:[1], ohneKi:puls}));
  else if (L.length >= 5 && !L.some(over) && (!puls || cbfRuhigAnteil(L) >= .85)) out.push(cbfB('locker', 'gut', {v:{n:L.length}, w:L.length, nur:[0], ohneKi:puls}));
  return out;
}
/* Gemeinsame Ausschlüsse von 3 und 14: ein niedriger Puls kommt auch bei Überlastung vor */
const cbfPulsAus = (D, erh) => !!(D.med || D.np || cbfMuede(D, erh));
function cbfMuede(D, erh){
  const I = D.pk._i, f = D.pk.form; if (erh || I.hs || I.ovl.length || (f && f.frische != null && f.frische < -20)) return true;
  for (let k = 0; k <= 7; k++) { const a = coAt(iso(-k)); if (a && a.x && !a.x.coSrc && ['tired', 'heavy'].includes(a.x.feel)) return true; }
  return Object.values(D.p.exe || {}).some(e => e && ['low', 'mid'].includes(e.feel) && dfxTag(e) >= iso(-7));
}
/* 3: Puls bei gleicher Leistung */
function cbfPuls(D, erh){
  if (cbfPulsAus(D, erh)) return []; const L = coHrRides().filter(o => !D.krank(o.d, o.id)), l = L[L.length - 1]; if (!l || cbfAlter(l.d) > 3) return [];
  const C = L.filter(o => o.in === l.in).slice(-3); if (C.length < 3 || cbfAlter(C[0].d) > 21) return [];
  const B = L.filter(o => o.in === l.in && o.d < C[0].d && o.d >= addD(C[0].d, -CO_HR.win)).slice(-CO_HR.max); if (B.length < CO_HR.nRide || B.reduce((s, o) => s + o.seg.length, 0) < CO_HR.nSeg) return [];
  const m = coHrFit(B.flatMap(o => o.seg)), V = C.map(o => coHrDev(m, o.seg)); if (V.some(v => !v || !(v.bpm < 0))) return [];
  const b = vo2rMed(V.map(v => v.bpm)), pc = vo2rMed(V.map(v => v.pct)); if (!(b <= -4 && pc <= -3)) return [];
  const F = [ftpAt(B[0].d).ftp, D.p.ftp, ...(S.wf || []).filter(h => h && h.ftp > 0 && h.d >= B[0].d).map(h => h.ftp)]; if (Math.max(...F) > 1.1 * Math.min(...F)) return []; /* A6 */
  const T = Q => Q.map(o => (S.vo2r[o.id] || {}).t).filter(t => t != null), tc = T(C), tb = T(B); if (tc.length && tb.length && cbfMit(tc) < cbfMit(tb) - 5) return [];
  const unklar = !l.in && (tc.length + tb.length) < (C.length + B.length) / 2, x = Math.abs(Math.round(b));
  return [cbfB('puls', 'tief', {v:{b:x}, w:x, ...(unklar ? {nur:[1]} : {}), ohneKi:1})];
}
/* 4: Entkopplung langer Fahrten; ohne bekannte Hälften zählt eine Fahrt nicht */
function cbfEntk(D){
  if (D.np || D.med) return [];
  const L = ekAlle().L.filter(r => r.sec >= 5400 && !D.krank(r.day, r.id)).filter(r => { const h = ekHalb(r); return h.st === 'ok' && Math.abs(h.dw) < 5; }), l = L[L.length - 1], v = L[L.length - 2]; if (!l || cbfAlter(l.day) > 3) return [];
  const out = [], z = Math.round(l.dec), ein = l.dec < 1 ? null : z >= 5 ? cbfDe('unter 5 %', 'under 5%') : z + cbfDe(' %', '%');
  if (l.dec < 5 && v && (v.dec >= 5 || L.every(r => r === l || r.sec < l.sec))) out.push(cbfB('entk', 'stabil', {v:{dauer:cbfStd(l.sec / 60), wt:cbfWann(l.day), d:ein ? (z >= 5 ? ein : cbfDe('bei ', 'at ') + ein) : cbfDe('praktisch bei null', 'practically at zero'), dk:ein || cbfDe('praktisch keine Abweichung', 'practically no drift'), dVor:v.dec >= 5 ? Math.round(v.dec) : null}, w:z, ohneKi:1}));
  if (L.length >= 3) { const m = vo2rMed(L.slice(-3).map(r => r.dec)); if (m >= 7) out.push(cbfB('entk', 'hoch', {v:{d:Math.round(m)}, w:Math.round(m), ohneKi:1})); }
  return out;
}
/* Nächster Meilenstein: Fitness-Check, nächste Phase, längste geplante Fahrt; der frühere zuerst, nicht zweimal derselbe (alt) */
function cbfMeilen(D, alt){
  const p = D.p, L = [], tg = (w, i) => addD(wkStart(p, w), i || 0), kurz = d => cbfL() ? new Date(d + 'T12:00:00').toLocaleDateString('en-GB', {day:'numeric', month:'short'}) : fmt(d).slice(0, 6);
  try { const w = cbfRuhe(() => testWeeks(p)).find(q => q > S.wk); if (w) L.push({k:'check', d:tg(w), t:cbfDe('Fitness-Check in der Woche ab ', 'fitness check in the week of ') + kurz(tg(w))}); } catch (e) { elog(e); }
  const f = phases(p).find(z => z.from > S.wk && z.name && !z.rec); if (f) L.push({k:'phase', d:tg(f.from), t:cbfDe(`Phase „${f.name}“ ab `, `“${coTr(f.name, 'en')}” phase from `) + kurz(tg(f.from))});
  const g = cbfLangPlan(D); if (g.M > 0) L.push({k:'lang', d:g.dM, t:cbfDe(`längste Fahrt mit ${cbfStd(g.M)} Std. am `, `longest ride of ${cbfStd(g.M)} h on `) + kurz(g.dM)});
  return L.filter(q => q.d > iso(0)).sort((a, b) => a.d.localeCompare(b.d)).find(q => q.k !== alt) || null;
}
/* Geplante lange Fahrten: M längste noch offene (dM ihr Tag), n offene, P längste gespeicherte Planlänge der letzten 8 Wochen */
function cbfLangPlan(D){
  if (D.lp) return D.lp; const p = D.p, ab = iso(-56), ph = phases(p), tp = (ph.filter(z => z.key === 'taper').pop() || {from:ph[ph.length - 1].to + 1}).from, o = {M:0, dM:'', n:0, P:0};
  const lg = x => x && x.t === 'long' && !/^(Eventtag|Aktivierung|Deine Zieltour)/.test(x.n || '') ? x.m : 0;
  /* Vergangenes nur aus gespeicherten Plänen: die laufende und die vorige Woche (coAt) und der Plan an gewerteten Fahrten. genWeek kennt nur die heutigen Einstellungen. */
  for (let k = 1; k <= 14; k++) { const d = iso(-k), a = coAt(d); if (a && a.o && !(p.startDate && d < p.startDate)) o.P = Math.max(o.P, lg(a.o)); }
  Object.values(p.exe || {}).forEach(e => { if (!e || !e.x) return; const d = dfxTag(e); if (d >= ab && d < iso(0)) o.P = Math.max(o.P, lg(e.x)); });
  cbfRuhe(() => { for (let w = S.wk; w < tp; w++) { const d0 = wkStart(p, w), W = w === S.wk ? S.plan : genWeek(p, w); W.forEach((x, i) => { const d = addD(d0, i);
    if (d > iso(0) || (d === iso(0) && !D.pk._i.done && !D.hf)) { const m = lg(x); if (m) o.n++; if (m > o.M) { o.M = m; o.dM = d; } } }); } });
  return D.lp = o;
}
/* 5: Prognose gegen Ziel. planCheck läuft auf einer Kopie des Plans: So schreibt es p.pcV nicht, rechnet aber mit demselben letzten Urteil. */
function cbfZiel(D, st){
  const p = D.p, tg = p.goal === 'event' && p.eventDate ? ddiff(iso(0), p.eventDate) : -1; if (tg < 15 || D.np || D.est || !(pcTgt(p) > 0)) return [];
  if (cbfRuhe(() => psAusfall(p))) return []; const c = cbfRuhe(() => planCheck({...p}, true)), need = cbfRuhe(() => egNeedZ(p)), mid = c && c.base && c.base.mid; if (!(need > 0) || !(mid > 0) || !c.verdict) return [];
  const la = egLage(need, mid, c.verdict); if (la === 'grenz') return [];
  const ri = la === 'fehlt' ? 'fehlt' : 'kurs', an = st.l['ziel.' + (ri === 'fehlt' ? 'kurs' : 'fehlt')], gl = st.l['ziel.' + ri], neu = !!an && !(gl && (gl.d > an.d));
  const z = Math.round(pcTgt(p)), e = [p.eventDate, p.dist, p.hm].join('|'), v = {mid, need, ziel:hm2(z), diff:Math.abs(need - mid)}, w = {mid, need, z, e}; if (ri === 'fehlt') return [cbfB('ziel', ri, {v, w, neu})];
  /* Entwicklung seit der letzten Anzeige; anderes Ziel: Ersttext */
  const a = neu ? null : cbfStand(st, ['ziel.kurs']), o = a && a.w.mid > 0 && a.w.z === z && a.w.e === e ? a : null; let nur = need > mid ? [0] : [0, 1];
  /* Eine andere Prognose nennt Caden nur mit neuer FTP und ab 3 % Abstand: Von Woche zu Woche schwankt sie auch ohne neue Daten. „Gesunken“ (w.s Tag) höchstens alle 28 Tage */
  w.ftp = Math.round(p.ftp); const v0 = st.l['ziel.kurs'], vh = v0 && (v0.d === iso(0) ? v0.p : v0), s = vh && vh.w && typeof vh.w.s === 'string' && cbfAlter(vh.w.s) < 28 ? vh.w.s : ''; if (s) w.s = s;
  if (o) { const d = mid - o.w.mid, ftpNeu = o.w.ftp > 0 && o.w.ftp !== w.ftp && Math.abs(d) >= .03 * o.w.mid; v.midA = o.w.mid; v.wo = cbfZw(Math.round(tg / 7)); v.Wo = cbfGr(v.wo);
    const m = cbfMeilen(D, o.w.m); v.meilenstein = m ? m.t : null; if (ftpNeu && d > 0) nur = [mid >= need && Object.values(p.res || {}).some(q => q && q.adopted && q.date > o.d) ? 3 : 2]; else if (ftpNeu && !s) { nur = [2]; w.s = iso(0); } else { nur = [4]; if (m) w.m = m.k; } if (!w.m && o.w.m) w.m = o.w.m; }
  return [cbfB('ziel', ri, {v, w, neu, nur})];
}
/* Krank oder Urlaub in den Planwochen von a bis b? */
function cbfLueckeWo(p, a, b){
  for (let w = Math.max(1, a); w <= b; w++) { if (((p.wh || {})[w] || {}).sick > 0) return true; const d0 = wkStart(p, w); for (let i = 0; i < 7; i++) if (vacOn(p, addD(d0, i))) return true; }
  const d = wkStart(p, a); try { return sickReps().some(q => q.d >= d); } catch (e) { elog(e); return true; }
}
/* Tage, an denen Caden selbst zu Erholung riet („… kann warten“), sind kein Vorwurf */
function cbfRat(d){ return hgOk() && hgStufe(hgSt().d, d).st === 'erholung'; }
/* Wie viele Tage mit diesem Rat blieben von a bis b ohne Fahrt? Der Plan älterer Wochen ist nicht gespeichert: Jeder solche Tag gilt als eine Einheit (vorsichtig) */
function cbfRatN(a, b){ const da = new Set(rideAll().map(q => q.day || (q.ts || '').slice(0, 10))); let n = 0; for (let d = a; d <= b; d = addD(d, 1)) if (cbfRat(d) && !da.has(d)) n++; return n; }
/* 6: Planerfüllung unter 60 % (erst, wenn alle vier Wochen bekannt sind, sonst stimmte „in vier Wochen“ nicht) */
function cbfErfZahl(D){ const p = D.p; if (S.wk < 4 || [1, 2, 3].some(k => !((p.wh || {})[S.wk - k]))) return null; const e = cbfRuhe(() => coErf()), n = e.n28, d = Math.min(e.d28, n); return n < 6 ? null : {d, n}; }
function cbfErf(D){
  const q = cbfErfZahl(D); if (!q || q.d / q.n >= .6 || cbfLueckeWo(D.p, S.wk - 3, S.wk)) return []; if ((q.d + cbfRatN(wkStart(D.p, S.wk - 3), iso(-1))) / q.n >= .6) return [];
  return [cbfB('erf', 'schwach', {v:q, w:q.d + '/' + q.n})];
}
/* Wie coPosKonst: Wochen in Folge mit allen Schlüsseleinheiten. Der Plan ist nur für die vorige Woche gespeichert; ältere Wochen zählen nur, wenn laut Wochenrückblick jede Einheit gefahren ist */
function cbfKonstWo(){
  const p = S.p, B = impBal(); if (B && B.lost > 0) return 0; let c = 0;
  for (let w = S.wk - 1; w >= Math.max(1, S.wk - CO_POS_FEN); w--) { const h = (p.wh || {})[w], da = S.prevPlan && S.prevPlan.w === w, v = coPosWocheVoll(w); if (v === false || (!da && !(h && h.nd >= h.n))) break; if (v) c++; }
  return c >= 2 ? Math.min(c, CO_POS_FEN) : 0;
}
/* Regelmäßigkeit (9.2, B3): Planerfüllung ab 90 % und lückenlose Schlüsseleinheiten als eine Bestätigung */
function cbfKonst(D, st){
  const p = D.p, q = cbfErfZahl(D), e = q && q.d / q.n >= .9 ? q : null, wo = cbfRuhe(() => cbfKonstWo()); if (!e && !wo) return [];
  const h = (p.wh || {})[S.wk - 1], ist = h ? +(h.ak ? h.ak.dm : h.dm) || 0 : 0, std = h && h.pm > 0 && ist > 0 && ist <= h.pm ? cbfDe(`, letzte Woche ${cbfH(ist)} von ${cbfH(h.pm)} Std`, `, last week ${cbfH(ist)} of ${cbfH(h.pm)} h`) : ''; /* mehr als geplant ist kein Erfolg */
  const a = cbfStand(st, ['konst.gut']), o = e && a && a.w.d > 0 ? a : null, gleich = o && o.w.d === e.d && o.w.n === e.n, vor = o ? cbfVor(cbfAlter(o.d)) : '';
  const v = {...(e || {}), wo:wo ? cbfZw(wo) : null, std:cbfRueck() ? '' : std, verl:o && !gleich ? cbfDe(` (${vor} ${o.w.d} von ${o.w.n})`, ` (${vor} it was ${o.w.d} of ${o.w.n})`) : '', vgl:o ? cbfDe(`, ${vor} ${o.w.d} von ${o.w.n}`, `, ${vor} it was ${o.w.d} of ${o.w.n}`) : ''};
  return [cbfB('konst', 'gut', {v, w:{d:e ? e.d : 0, n:e ? e.n : 0}, nur:[!e ? 2 : gleich ? 3 : wo >= 4 ? 0 : 1]})];
}
/* 7: Schlüsseleinheiten. coAt kennt die laufende und die vorige Planwoche, der Text nennt deshalb genau diese Tage. */
function cbfSchl(D){
  const p = D.p, out = [], rat = cbfRat, ill = f => ['sick', 'neck', 'inj'].includes(f), schon = d => { const z = sickStrPause(d); return !!(z && z.lv === 'sick'); }, da = new Set(Object.values(p.exe || {}).filter(e => e && !e.tg).map(dfxTag)); let n = 0, k = 0, rest = 0, alt = '', tg = 0;
  for (let j = 1; j <= 14; j++) {
    const d = iso(-j), a = coAt(d); if (!a || (p.startDate && d < p.startDate)) continue; tg = j; if (!a.o || !(a.o.m > 0) || a.o.t === 'rest' || a.o.t === 'com' || a.blk || a.o.blocked || vacOn(p, d) || ill(a.x && a.x.feel) || schon(d) || rat(d)) continue;
    const s = CBF_KEY.includes(a.o.t), fehlt = !a.done && !da.has(d); if (s) n++; if (fehlt) { if (s) { k++; alt = alt || a.o.n; } else rest++; }
  }
  if (k >= 2 && n >= 3 && tg >= 7) out.push(cbfB('schl', 'miss', {v:{k, n, tg, alt:cbfTi(alt)}, w:k + '/' + n, nur:k > rest ? [0, 1] : [0]}));
  return out;
}
/* 8: Längste Fahrt gegen Eventdauer, ab 84 Tage vor dem Event */
function cbfLang(D, st){
  const p = D.p, tg = p.goal === 'event' && p.eventDate ? ddiff(iso(0), p.eventDate) : -1, pr = tg > 0 && tg <= 84 ? evProfile(p) : null, T = pr ? pr.tev : 0; if (!(T >= 120)) return [];
  const ab = iso(-56), R = rideAll().map(r => ({id:r.id, d:r.day || (r.ts || '').slice(0, 10), m:(+r.sec || 0) / 60})).filter(r => r.d >= ab && r.d <= iso(0) && r.m > 0).sort((a, b) => b.m - a.m), l = R[0]; if (!l) return [];
  const {M, P, n:kL} = cbfLangPlan(D);
  const L5 = Math.round(l.m / 5) * 5, G = D.U.G, v = {L:cbfStd(l.m), T:cbfStd(T), M:M > L5 ? cbfStd(M) : null, P:cbfStd(P), wt:cbfWann(l.d), mG:G ? cbfStd(G.x.m) : null}, out = [], w = {L:L5, M:Math.round(M / 5) * 5};
  const vor = R.filter(r => r.d < l.d), vm = vor.length ? vor[0].m : 0, ex = Object.values(p.exe || {}).find(e => e && e.rid === l.id);
  if (cbfAlter(l.d) <= 3 && vor.filter(r => r.m >= 90).length >= 3 && l.m >= 1.1 * vm && l.m >= vm + 15 && ex && ex.pm > 0 && l.m <= 1.3 * ex.pm && !D.krank(l.d, l.id)) out.push(cbfB('lang', 'neu', {v, w, id:l.id, d:l.d, nur:[M > L5 ? 0 : 1]}));
  if (P > 0 && l.m < .8 * P && P - l.m >= 30) { if (G) out.push(cbfB('lang', 'rueck', {v, w, nur:[M > l.m + 30 && G.x.m > 1.3 * l.m ? 1 : 0]})); }
  else { const o = cbfStand(st, ['lang.stand', 'lang.neu']); let nur = [M > L5 ? 0 : 1];
    if (o && o.w.L > 0) { const d = L5 - o.w.L; if (d >= 10) { nur = [2]; Object.assign(v, {vor:cbfVor(cbfAlter(o.d)), LA:cbfStd(o.w.L)}); } else if (Math.abs(d) < 10 && kL > 0) { nur = [3]; Object.assign(v, {kommen:kL === 1 ? 'kommt' : 'kommen', k:kL === 1 ? cbfDe(`eine lange Fahrt mit ${cbfStd(M)} Std`, `One more long ride of ${cbfStd(M)} h before your event`) : cbfDe(`${cbfZw(kL)} lange Fahrten, die längste mit ${cbfStd(M)} Std`, `${cbfGr(cbfZw(kL))} more long rides before your event, the longest ${cbfStd(M)} h`), Mz:cbfStd(M)}); } }
    out.push(cbfB('lang', 'stand', {v, w, nur})); }
  return out;
}
/* 9: Weniger gefahren als geplant und Grundfitness gesunken */
function cbfUmf(D){
  const p = D.p, f = D.pk.form, A = [S.wk - 1, S.wk - 2].map(w => w >= 1 ? (p.wh || {})[w] : null); if (D.pk.datentage < 126 || D.pk._i.noData || !f || f.fitness == null || f.fitnessVor28Tagen == null || A.some(h => !h || !(h.pm > 0))) return [];
  if (cbfLueckeWo(p, S.wk - 2, S.wk - 1) || (p.reent || []).some(r => r && r.w >= S.wk - 2)) return [];
  const pm = A.reduce((s, h) => s + h.pm, 0), dm = A.reduce((s, h) => s + (+(h.ak ? h.ak.dm : h.dm) || 0), 0), ab = f.fitnessVor28Tagen - f.fitness, x = Math.round(100 * ab / f.fitnessVor28Tagen);
  const rat = cbfRatN(wkStart(p, S.wk - 2), addD(wkStart(p, S.wk), -1)), je = pm / Math.max(1, A.reduce((s, h) => s + (+h.n || 0), 0)); if (dm + rat * je >= .75 * pm) return [];
  return dm < .75 * pm && ab >= 3 && x >= 10 && cbfH(dm / 2) !== cbfH(pm / 2) ? [cbfB('umf', 'weniger', {v:{ist:cbfH(dm / 2), soll:cbfH(pm / 2), x}, w:x})] : [];
}
/* 10: Erholung (nur im Gerät). hgHeute hält die Einschätzung in S.hg.fz fest, hier bleibt der Stand unverändert. */
function cbfHg(){ const h = S.hg, da = h && typeof h === 'object' && 'fz' in h, z = da ? h.fz : null; const r = hgHeute(); if (h && typeof h === 'object') { if (da) h.fz = z; else delete h.fz; } return r; }
const cbfHgKarte = () => { try { return !hsAusL().includes('einsch') && hgOk() && hgHat2(hgSt().d, iso(0)); } catch (e) { elog(e); return false; } };
function cbfErh(D){
  const pk = D.pk, t = todayIdx(), x = S.plan[t], frei = !x || !(x.m > 0) || x.t === 'rest', art = frei ? 'frei' : ['rec', 'base', 'com'].includes(x.t) ? 'locker' : 'hart', h = cbfHg();
  const folge = s => cbfS(CBF_FOLGE_T[s][art]).replace('{einheit}', cbfTi(x && x.n)), taper = !!pk._i.taper;
  if (h && h.ausw) {
    if (h.kf) return []; const karte = cbfHgKarte(); /* Die Karte „Gesundheitsdaten“ rät schon dasselbe: hier nur der Wert */
    if (['ruhig', 'erholung'].includes(h.st) && [4, 5, 7].includes(h.z)) {
      const a = ['rh', 'sl', 'hv'].filter(k => h.auf.includes(k) && !(D.med && k !== 'sl') && !(taper && k === 'hv')), k = a[0]; if (!k || D.hf || (!frei && pk._i.done)) return []; /* Einheit gefahren: Der Rat für heute käme zu spät */
      const w = h.w[k], v = k === 'rh' ? {v:w.v, m:w.m, nacht:cbfDe('heute Nacht', 'last night')} : k === 'sl' ? {v:cbfStd(w.v), m:cbfStd(w.u)} : {v:w.s, m:w.m}; if (w.v == null) return [];
      return [cbfB('erh', 'auf', {v:{...v, folge:karte ? '' : folge(h.st)}, w:v.v, nur:[['rh', 'sl', 'hv'].indexOf(k)], st:h.st, ohneKi:2, mehr:a.length})];
    }
    if (h.st === 'bereit' && !D.med && h.w.rh.lv === 0) {
      const d = hgSt().d, q = i => hgStufe(d, iso(-i)).w.rh; if (q(1).lv !== 0 || hgStufe(d, iso(-1)).st !== 'bereit') return []; const A = [2, 3, 4, 5, 6, 7, 8].map(q).filter(r => r.lv === 2);
      if (A.length >= 3) return [cbfB('erh', 'wieder', {v:{v:h.w.rh.v, max:Math.max(...A.map(r => r.v)), m:h.w.rh.m}, w:h.w.rh.v, ohneKi:2})];
    }
    return [];
  }
  const m = morStat(); if (D.med || !m.today || D.hf || (!frei && pk._i.done) || pk._i.ill.lv) return [];
  const hr = m.hrBase && m.today.hr >= m.hrBase + 5, hv = m.hrvLow && m.today.hrv > 0 && !taper && m.hrv7 < m.hrvBase; if (!hr && !hv) return [];
  return [cbfB('erh', 'auf', {v:{...(hr ? {v:m.today.hr, m:m.hrBase, nacht:cbfDe('heute Morgen', 'this morning')} : {v:m.hrv7, m:m.hrvBase}), folge:folge('ruhig')}, w:hr ? m.today.hr : m.hrv7, nur:[hr ? 0 : 2], hand:1, e:'erhHand', ohneKi:2, mehr:hr && hv ? 2 : 1})];
}
/* 11: Neuer Bestwert */
function cbfBest(D){
  if (D.np) return []; const all = mmAll(), F = D.p.ftp || 0, C = [];
  Object.entries(all).forEach(([id, r]) => {
    if (!r || !r.d || r.d < iso(-3) || r.d > iso(0) || r.q === 's' || D.krank(r.d, id)) return; const g = t => (r.v || [])[mmIx(t)] || 0; if (!D.est && F && (g(1200) > 1.3 * F || g(300) > 1.6 * F)) return;
    const vor = mmBest('0000-01-01', r.d, {skip:id});
    mmPr(id).filter(q => [60, 300, 1200, 3600].includes(q.t)).forEach(q => { const i = mmIx(q.t), P = Object.entries(all).filter(([k, a]) => k !== id && a && a.d && a.d <= r.d && mmCounts(a, i)).map(([, a]) => a.d).sort(), pc = 100 * (q.w / q.was - 1), b = vor[i];
      if (P.length < 10 || ddiff(P[0], r.d) < 42 || pc < 2 || q.w - q.was < 5 || pc > 20 || (b && (b.der || b.w >= q.w))) return; C.push({id, d:r.d, t:q.t, w:q.w, alt:q.was, n:P.length, pc}); });
  });
  if (!C.length) return []; const mx = Math.max(...C.map(c => c.pc)), c = C.filter(q => mx - q.pc < 1).sort((a, b) => b.t - a.t || b.pc - a.pc)[0], ne = D.U[''], leicht = !!ne && ['rec', 'base', 'com'].includes(ne.x.t);
  return [cbfB('best', 'neu', {v:{t:c.t / 60, w:c.w, wt:cbfWann(c.d), dw:c.w - c.alt, n:c.n, alt:c.alt, ...(ne && ['test', 'race'].includes(ne.x.t) ? {einheit:null} : {})}, w:c.w, id:c.id, d:c.d, nur:leicht ? [0, 1] : [0]})];
}
/* 12: FTP alt oder neu */
function cbfFtp(D){
  const p = D.p; if (D.np || D.est) return []; const t0 = iso(0), out = [];
  const R = Object.values(p.res || {}).filter(r => r && r.adopted && r.ftp > 0 && r.date && r.date <= t0 && cbfAlter(r.date) <= 7).sort((a, b) => a.date.localeCompare(b.date)).pop();
  if (R && Math.round(R.ftp) === Math.round(p.ftp)) {
    const H = (Array.isArray(S.wf) ? S.wf : []).filter(h => h && h.d && h.ftp > 0).slice().sort((a, b) => a.d.localeCompare(b.d) || (a.at || 0) - (b.at || 0)); let j = H.length - 1; while (j >= 0 && (Math.round(H[j].ftp) === Math.round(R.ftp) || H[j].d > R.date)) j--;
    const alt = H[j]; if (alt && Math.abs(R.ftp / alt.ftp - 1) >= .03) { const ne = D.U[''], ok = ne && !['test', 'race'].includes(ne.x.t); let d0 = alt.d; for (let i = j - 1; i >= 0 && Math.round(H[i].ftp) === Math.round(alt.ftp); i--) d0 = H[i].d;
      out.push(cbfB('ftp', 'neu', {v:{neu:Math.round(R.ftp), alt:Math.round(alt.ftp), datum:cbfL() ? new Date(d0 + 'T12:00:00').toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'}) : fmt(d0), ...(ok ? {} : {einheit:null, tag:null})}, w:Math.round(R.ftp), nur:[R.ftp > alt.ftp ? 0 : 1], pos:R.ftp > alt.ftp})); }
  }
  const A = cbfAev(p).filter(s => s.prio === 'A' && s.date >= t0 && ddiff(t0, s.date) <= 21);
  if (!out.length && D.ftpAlt && !A.length && !D.O.some(o => o.x.t === 'test')) { const w = cbfRuhe(() => testWeeks(p)).find(q => q > S.wk); out.push(cbfB('ftp', 'alt', {v:{v:Math.round(p.ftp), wo:Math.floor(cbfAlter(D.ftpAlt) / 7), w:w || null}, w:Math.floor(cbfAlter(D.ftpAlt) / 7), nur:[w ? 0 : 1]})); }
  return out;
}
/* 14: VO2max-Trend, nur gestiegen; beide Zahlen wie auf der VO2max-Seite (samt Laborabgleich, der an beiden Tagen gelten muss) */
function cbfVo2(D, erh){
  if (D.est || !hrMaxOf() || cbfPulsAus(D, erh)) return []; const c = vo2rCtx(); if (c.rhr.ass) return [];
  /* vo2rList vermerkt „krank“ an den Fahrten: auf Kopien rechnen */
  const alt = S.vo2r; let L; try { S.vo2r = Object.fromEntries(Object.entries(vo2rAll()).map(([k, r]) => [k, {...r}])); L = vo2rList(c); } finally { S.vo2r = alt; }
  const g = vo2rChg(L), t0 = iso(0), t1 = iso(-28), n = vo2rTrendAt(L, t0), o = vo2rTrendAt(L, t1); if (!g || !g.sig || !(g.d > 0) || n.n < 5 || o.n < 5 || vo2rInOut(L) || L.filter(q => !q.x && q.v != null && q.d > t1).length < 3) return [];
  const kg = [mmKgAt(t0), mmKgAt(t1)], cal = vo2rCal(L), k0 = vo2rCalAt(cal, t0), k1 = vo2rCalAt(cal, t1); if (Math.abs(kg[0] / kg[1] - 1) > .02 || !k0 !== !k1) return [];
  const a = Math.round(o.v + (k1 ? k1.off : 0)), b = Math.round(n.v + (k0 ? k0.off : 0)); return b - a >= 3 ? [cbfB('vo2', 'hoch', {v:{a, b}, w:b, ohneKi:1})] : [];
}
/* ---------- 9.1 vgl: heute gegen das letzte Mal; 9.6: Gefühl, ruhige Zeit, Schwellenpuls ---------- */
const cbfTemp = e => { const t = e.ah && e.ah.tAvg != null ? e.ah.tAvg : e.a && e.a.tAvg; return t == null ? null : t; };
const cbfKuehl = (a, b) => { const x = cbfTemp(a), y = cbfTemp(b); return x != null && y != null && x < CBF_VGL.heiss && y < CBF_VGL.heiss && Math.abs(x - y) <= CBF_VGL.tDiff; };
/* neue Fahrten (jüngste zuerst) und je Fahrt die älteren im Fenster (jüngste zuerst) */
function cbfPaare(D, g){ const A = D.E.filter(q => !q.e.grp && !q.e.parts && q.e.x.t !== 'com' && g(q.e)); return A.filter(q => cbfAlter(q.d) <= CBF_VGL.neu()).reverse().map(q => [q, A.filter(a => { const n = ddiff(a.d, q.d); return n >= CBF_VGL.von && n <= CBF_VGL.bis; }).reverse()]); }
/* gleiche Intervalleinheit laut Plan: Art, Anzahl, Dauer und Zielbereich (Entscheidung nach dem Zwischenstand: keine Vergleiche verschiedener Formate) */
function cbfIvGleich(x, y){ const a = x.iv, b = y.iv; return x.t === y.t && !!a && !!b && !a.seq && !b.seq && a.work > 0 && b.work > 0 && a.reps === b.reps && (a.sets || 1) === (b.sets || 1) && a.work === b.work && Math.abs(a.lo - b.lo) <= 2 && Math.abs(a.hi - b.hi) <= 2; }
/* Puls der Intervalle: Mittel der letzten zwei Drittel aus der gespeicherten Reihe (nur die jüngsten rund 40 Fahrten haben sie) */
function cbfIvPuls(e){
  const s = e.ser; if (!s || !(s.b > 0) || !Array.isArray(s.h)) return null; const V = [];
  for (const f of e.iv.filter(q => q && q.st !== 'miss' && !q.kz)) { if (!(f.d > 0) || f.s == null) return null; const a = Math.ceil((f.s + f.d / 3) / s.b), b = Math.floor((f.s + f.d) / s.b), H = s.h.slice(a, b); if (!H.length || H.filter(h => h != null).length < .8 * H.length) return null; V.push(cbfMit(H.filter(h => h != null))); }
  return V.length ? Math.round(cbfMit(V)) : null;
}
function cbfVglIv(D, st, pa){
  if (D.np) return []; const jung = k => { const a = st.l[k]; return !!a && cbfAlter(a.d) < CBF_ABST; };
  const g = e => e.hasP && HARD.includes(e.x.t) && Array.isArray(e.iv) && e.iv.length && e.ivT && !e.ivz && !e.ivh && e.x.iv && !e.x.iv.seq && e.iv.filter(f => f && f.st !== 'miss').length >= .8 * e.iv.length;
  const mw = e => { const L = e.iv.filter(f => f && f.st !== 'miss' && !f.kz).map(f => f.gw || f.w); return L.length ? Math.round(cbfMit(L)) : 0; };
  for (const [q, A] of cbfPaare(D, g)) {
    const e = q.e, a = A.find(z => cbfIvGleich(e.x, z.e.x)); if (!a) continue;
    const w = mw(e), wA = mw(a.e), F = e.ftp || ftpAt(q.d).ftp, FA = a.e.ftp || ftpAt(a.d).ftp, lo = Math.round(F * e.x.iv.lo / 100), hi = Math.round(F * e.x.iv.hi / 100), d = w - wA, anders = Math.abs(d) >= CBF_VGL.w && Math.abs(d) >= CBF_VGL.pc * wA; if (!(w > 0) || !(wA > 0)) continue;
    /* über und unter dem Ziel mit derselben Toleranz von 3 %, mit der die Fahrt-Bewertung urteilt: sonst widerspräche der Satz der Karte */
    const ue = w > 1.03 * hi, un = w < .97 * lo, v = {einheitX:cbfTi(e.x.n), w, wA, vor:cbfVor(ddiff(a.d, q.d)), loX:lo, hiX:hi}; let i = -1, ki = 0;
    if (ue || un) { if (!D.est && !jung(ue ? 'iv.ueber' : 'iv.unter')) i = ue ? 4 : 6; }
    else if (anders && d > 0) i = F >= 1.01 * FA ? (w >= lo ? 1 : -1) : D.est || w < lo ? -1 : 0;
    else if (anders) i = D.est ? -1 : wA > 1.03 * FA * a.e.x.iv.hi / 100 ? 7 : wA < .97 * FA * a.e.x.iv.lo / 100 ? -1 : 5; /* „Beides passt zum Ziel“ nur, wenn auch die ältere Einheit im Ziel lag */
    else { i = 2; if (!D.med && !pa && e.x.iv.work >= 8 && Math.abs(d) <= .03 * wA && cbfKuehl(e, a.e) && !/Kraftausdauer|Bergtempo/.test(e.x.n + a.e.x.n)) { const h = cbfIvPuls(e), hA = cbfIvPuls(a.e); if (h && hA && hA - h >= CBF_VGL.puls) { i = 3; Object.assign(v, {h, hA}); ki = 1; } } }
    if (i >= 0) return [cbfB('vgl', 'iv', {v, w, nur:[i], id:e.rid, d:q.d, ohneKi:ki})];
  }
  return [];
}
function cbfVglLocker(D, erh, pa){
  if (D.med) return []; const I = {}; rideAll().forEach(r => { I[r.id] = r.in ? 1 : 0; });
  const ps = e => { const h = e.ah && e.ah.hrW, s = h ? hrStat(h) : null; return s && s.n >= .8 * (e.sec - 600) ? s.avg : 0; }, wt = e => e.avS || e.np, g = e => ['rec', 'base', 'long'].includes(e.x.t) && e.sec >= 2700 && ps(e) > 0 && (D.np || (e.hasP && wt(e) > 0));
  for (const [q, A] of cbfPaare(D, g)) {
    const e = q.e, a = A.find(z => { const f = z.e; if ((e.x.t === 'long') !== (f.x.t === 'long') || Math.abs(f.sec / e.sec - 1) > .2) return false;
      if (!D.np && Math.abs(wt(f) - wt(e)) > Math.min(8, .04 * wt(e))) return false; const x = I[e.rid], y = I[f.rid]; if (x == null || x !== y) return false; return cbfKuehl(e, f) || (x === 1 && cbfTemp(e) == null && cbfTemp(f) == null); }); if (!a) continue;
    const h = Math.round(ps(e)), hA = Math.round(ps(a.e)), d = h - hA, k = Math.abs(d), c = e.hrc && e.hrc.ceil, v = {einheitX:cbfTi(e.x.n), h, hA, w:Math.round(wt(e)), wA:Math.round(wt(a.e)), vor:cbfVor(ddiff(a.d, q.d)), grenze:c || null}; let i = -1;
    if (D.np) { i = !c ? -1 : k <= CBF_VGL.gleich ? (h <= c ? 6 : -1) : k < CBF_VGL.puls ? -1 : d < 0 ? (h <= c ? 4 : -1) : h > c ? 5 : -1; if ((i === 4 || i === 6) && (e.hrc.flag || cbfMuede(D, erh))) i = -1; } /* kein Lob bei zu hohem Puls oder Müdigkeit: Dann ist ein niedriger Puls kein gutes Zeichen */
    else if (d >= CBF_VGL.puls) i = erh ? -1 : 3; else if (e.verdict === 'over' || (e.hrc && e.hrc.flag)) i = -1; /* zu zügig oder mit zu hohem Puls gefahren: kein „genauso ruhig“, die Auswertung sagt „etwas ruhiger“ */
    else i = k <= CBF_VGL.gleich ? 0 : k < CBF_VGL.puls ? 1 : pa ? -1 : 2;
    if (i >= 0) return [cbfB('vgl', 'locker', {v, w:h, nur:[i], id:e.rid, d:q.d, ohneKi:1})];
  }
  return [];
}
/* Gleiche Einheit, anderes Empfinden (nur eingetragene Werte) */
function cbfGefuehl(D){
  for (const [q, A] of cbfPaare(D, e => e.verdict === 'ok' && e.rpe > 0 && e.x.iv)) { const a = A.find(z => cbfIvGleich(q.e.x, z.e.x)); if (!a) continue; const r = q.e.rpe, rA = a.e.rpe;
    return Math.abs(r - rA) >= 2 ? [cbfB('gefuehl', 'gleich', {v:{einheitX:cbfTi(q.e.x.n), r, rA, vor:cbfVor(ddiff(a.d, q.d))}, w:r, id:q.e.rid, nur:[r < rA ? 0 : r > (RPEX[q.e.x.t] || [3, 6])[1] ? 1 : 2], ohneKi:1})] : []; }
  return [];
}
/* Ohne Wattmesser: Anteil der lockeren Zeit unter der Pulsgrenze, 28 Tage gegen die 28 davor */
function cbfAnteil(D, st){
  if (!D.np || D.med) return []; const A = D.E.filter(q => EXST.includes(q.e.x.t) && q.e.hrc && q.e.hrc.ceil > 0 && (q.e.ah && q.e.ah.hrW || q.e.hr) && (cbfTemp(q.e) != null ? cbfTemp(q.e) < 25 : !coHrHot(q.d))), l = A[A.length - 1]; if (!l || cbfAlter(l.d) > 3) return [];
  const c = l.e.hrc.ceil, z = (von, bis) => { const L = A.filter(q => cbfAlter(q.d) >= von && cbfAlter(q.d) < bis); if (L.length < 4 || L.some(q => q.e.hrc.ceil !== c)) return null; let n = 0, u = 0; L.forEach(q => { const h = (q.e.ah && q.e.ah.hrW) || q.e.hr, s = hrStat(h).n; n += s; u += s * (1 - hrAbove(h, c)); }); return n >= 14400 ? Math.round(100 * u / n) : null; };
  const a = z(0, 28), aA = z(28, 56), h = st.l['locker.hart']; if (a == null || aA == null || Math.abs(a - aA) < 10 || (a < aA && h && cbfAlter(h.d) < CBF_ABST)) return [];
  return [cbfB('anteil', 'ruhig', {v:{a, aA, grenze:c}, w:a, nur:[a > aA ? 0 : 1], pos:a > aA, ohneKi:1})];
}
/* Neuer Schwellenpuls aus dem Fitness-Check; der alte Wert steht in p.hrRes[w].prev */
function cbfHf(D){
  const p = D.p, R = Object.values(p.hrRes || {}).filter(r => r && r.lthr > 0 && r.prev > 0 && r.date <= iso(0) && cbfAlter(r.date) <= 7).sort((a, b) => a.date.localeCompare(b.date)).pop(); if (!D.np || D.med || !R || Math.round(lthrOf()) !== Math.round(R.lthr) || Math.abs(R.lthr - R.prev) < 3) return [];
  const x = D.U.L ? D.U.L.x : {t:'base', hi:75}, c = hrCeil(x, null); return c ? [cbfB('hf', 'neu', {v:{neu:Math.round(R.lthr), alt:Math.round(R.prev), grenze:c.v}, w:Math.round(R.lthr), ohneKi:1})] : [];
}
/* Alle Befunde, die die Daten heute hergeben, je Aufbau (Paket pk) einmal gerechnet. Jeder: {k, ri, key, kl (Klasse), th, v, w, …} */
const cbfMemo = new WeakMap();
/* Zwischenspeicher über mehrere Aufbauten: gilt nur, solange der ganze Zustand S, der Tag, die Sprache, Paket und Regel wortgleich sind (Vergleich unter 1 ms, Rechnung rund 10 ms) */
let cbfLetzt = {sg:'', o:null};
function cbfSig(pk, r){ try { return [iso(0), lang(), Object.values(trkC).filter(q => q && q !== 'busy').length, JSON.stringify(r), JSON.stringify(pk), JSON.stringify(S)].join('\n'); } catch (e) { elog(e); return ''; } }
function cbfAlle(pk, r){
  if (!pk) { if (coMemo && coMemo.pk) { pk = coMemo.pk; r = coMemo.r; } else { pk = coPack(); r = pk ? coRule(pk) : null; } } if (!pk || !S.p || !S.plan) return {D:null, L:[]};
  const m = cbfMemo.get(pk); if (m) return m; const sg = cbfSig(pk, r); if (sg && cbfLetzt.sg === sg) { cbfMemo.set(pk, cbfLetzt.o); return cbfLetzt.o; }
  const D = cbfDaten(pk, r), st = cbfSt(), L = [], F = f => { try { const q = f(); L.push(...q); return q; } catch (e) { elog(e); return []; } };
  const erh = F(() => cbfErh(D)).some(b => b.ri === 'auf');
  [() => cbfIv(D), () => cbfLocker(D, st), () => cbfPuls(D, erh), () => cbfEntk(D), () => cbfZiel(D, st), () => cbfErf(D), () => cbfSchl(D), () => cbfKonst(D, st), () => cbfLang(D, st), () => cbfUmf(D), () => cbfBest(D), () => cbfFtp(D), () => cbfVo2(D, erh), () => cbfVglIv(D, st, cbfPulsAus(D, erh)), () => cbfVglLocker(D, erh, !D.np && cbfPulsAus(D, erh)), () => cbfGefuehl(D), () => cbfAnteil(D, st), () => cbfHf(D)].forEach(F);
  L.forEach(b => { b.kl = b.k === 'ziel' && b.neu ? 'E' : Object.keys(CBF_RANG).find(k => CBF_RANG[k].includes(b.key)); b.pos = b.pos || CBF_POS.includes(b.key); });
  const rg = b => Object.keys(CBF_RANG).indexOf(b.kl) * 100 + CBF_RANG[b.kl].indexOf(b.kl === 'E' && b.k === 'ziel' ? 'ziel' : b.key); L.sort((a, b) => rg(a) - rg(b));
  const o = {D, L}; cbfMemo.set(pk, o); cbfLetzt = {sg, o}; return o;
}

/* ---------- Dopplungen mit anderen Karten auf „Heute“ ---------- */
/* Wochenrückblick, solange seine Karte offen auf „Heute“ steht: {von, bis, best, lang} (nennt er Bestleistung bzw. längste Fahrt?), sonst null */
function cbfRueck(){
  try {
    const p = S.p, w = p.whNew, r = w && p.wh ? p.wh[w] : null; if (!r || w !== S.wk - 1 || (p.whSeen || {})[w] || (typeof hsAusL === 'function' && hsAusL().includes('rueckblick'))) return null;
    const von = addD(p.start, (w - 1) * 7), bis = addD(von, 6), t = rcWeekLines({...wdAnz(r), nd:rcNdAnz(r), from:von, to:bis}).join(' '); return {von, bis, best:/Neue Bestleistung/.test(t), lang:/Längste Fahrt/.test(t)};
  } catch (e) { elog(e); return null; }
}
/* Ermutigung (07) zur selben Fahrt offen oder in dieser Sitzung heute gezeigt: „längste Fahrt“ bzw. 20-Minuten-Leistung stünde doppelt da */
let cbfPopT = {};
function cbfPop(k){ try { if ([cheerShow, ...cheerQ].some(c => c && c.key === k)) cbfPopT[k] = iso(0); } catch (e) { elog(e); } return cbfPopT[k] === iso(0); }
function cbfDoppelt(b, rb){
  if (b.key === 'lang.neu') return cbfPop('lng|' + b.id) || !!(rb && rb.lang && b.d >= rb.von && b.d <= rb.bis);
  if (b.key === 'best.neu') return (b.v.t === 20 && cbfPop('p20|' + b.id)) || !!(rb && rb.best && b.d >= rb.von && b.d <= rb.bis);
  return false;
}
/* Neben der Auswertung derselben Fahrt: Sätze, deren Kern (über oder unter dem Ziel, zu hoher Puls) dort schon steht */
const cbfVglDoppelt = b => (b.key === 'vgl.iv' ? [4, 6] : [3, 5]).includes(b.nur[0]);

/* ---------- Auswahl (Abschnitt 2) ---------- */
/* Lage des Tages: aus (gar nichts, auch kein Tipp), wen (Coach rät zu weniger), frei(b) (darf der Befund heute stehen?) */
/* Pause: mindestens 7 Tage ohne Fahrt, seit höchstens 21 Tagen wieder unterwegs (auch ohne angenommenen Wiedereinstieg) */
function cbfPause(){ const T = [...new Set(rideAll().map(q => q.day || (q.ts || '').slice(0, 10)).filter(d => d && d <= iso(0)))].sort(); return T.some((d, i) => i > 0 && cbfAlter(d) <= 21 && ddiff(T[i - 1], d) > 7); }
function cbfLage(D){
  const {pk, r, p} = D, I = pk._i, t = iso(0), Ev = cbfAev(p), o = {aus:false, wen:false, taper:false, nachEv:'', frei:() => true};
  if (!r || r.calm || /^R[0-3]/.test(r.id) && !/^R10/.test(r.id) || ['VL4', 'R4p', 'EV'].includes(r.id) || I.evDay || I.ill.lv || I.ill.inj || (p.subs || []).some(s => s && s.date === t)) { o.aus = true; return o; }
  o.wen = /^R(4[abc]|5|6|7|7p)$/.test(r.id) || !!aeHeute();
  o.taper = !!I.taper || Ev.some(s => s.prio === 'A' && s.date > t && ddiff(t, s.date) <= 14);
  o.nachEv = (Ev.filter(s => s.date < t && ddiff(s.date, t) <= 7).pop() || {}).date || '';
  /* nicht S.coach.r01: Dort trägt coReport auch R10a und R10b ein (Muster /^R1/ ohne Ende), das wäre keine Pause */
  let lu = !!I.lucke || D.kr.some(d => d <= t && cbfAlter(d) <= 21) || cbfPause() || (p.reent || []).some(q => q && q.w <= S.wk && cbfAlter(wkStart(p, q.w)) <= 27);
  try { lu = lu || sickReps().some(q => q.d <= t && cbfAlter(q.d) <= 21) || Object.entries(p.wh || {}).some(([w, h]) => h && h.sick > 0 && cbfAlter(addD(wkStart(p, +w), 6)) <= 21); } catch (e) { elog(e); }
  const neg = ['iv.unter', 'iv.ueber', 'iv.abfall', 'entk.hoch', 'umf.weniger', 'erf.schwach', 'schl.miss', 'ziel.kurs', 'ziel.fehlt'], rec = ['erf.schwach', 'schl.miss', 'umf.weniger', 'lang.rueck'];
  /* Vorhandene Meldungen gehen vor (coDaAuWahl). coDaAuSt legt S.coach.au an: danach wieder entfernen */
  let au = null, alt = {}; { const da = !!(S.coach && 'au' in S.coach); try { au = coDaAuWahl(pk, r); alt = {...coDaAuSt()}; } catch (e) { elog(e); } if (!da && S.coach) delete S.coach.au; }
  const miss = (au && au.k === 'miss') || (alt.k === 'miss' && alt.d ? cbfAlter(alt.d) <= 7 : alt.ms ? cbfAlter(alt.ms) <= 13 : false); /* ms nennt nur den Montag der Woche: vorsichtig 13 Tage */
  o.frei = b => {
    if (miss && ['erf', 'schl', 'umf', 'konst'].includes(b.k)) return false; if (au && au.k === 'ftp' && (b.k === 'ftp' || b.key === 'iv.ueber')) return false; if (au && au.k === 'rh' && b.k === 'erh') return false;
    if (o.nachEv && !(b.k === 'erh' || (b.k === 'best' && Ev.some(s => s.date === b.d)))) return false;
    if (o.taper && !(['ziel.kurs', 'lang.stand', 'ftp.neu', 'best.neu'].includes(b.key) || (b.k === 'erh' && !(b.nur && b.nur[0] === 2)))) return false;
    if (I.rec && (rec.includes(b.key) || b.k === 'iv')) return false; if (lu && (neg.includes(b.key) || (b.k === 'vgl' && (b.key === 'vgl.iv' ? [4, 6] : [3, 5]).includes(b.nur[0])))) return false;
    if (pk.datentage < 14 && !(['best', 'erh'].includes(b.k) || b.key === 'lang.stand')) return false;
    if (o.wen && !(b.key === 'erh.auf' || (b.kl === 'H' && b.k !== 'iv'))) return false;
    return true;
  };
  return o;
}
/* Nie zusammen am selben Tag */
function cbfStoert(a, b){
  const z = (x, y) => (x.includes(a.key) && y.includes(b.key)) || (x.includes(b.key) && y.includes(a.key)), P = ['puls', 'entk', 'vo2'], V = ['erf.schwach', 'schl.miss', 'umf.weniger'];
  return a.th === b.th || (P.includes(a.k) && P.includes(b.k)) || z(['erh.auf'], ['best.neu', 'puls.tief', 'vo2.hoch', 'iv.gut', 'vgl.iv', 'ziel.kurs']) || z(V, ['konst.gut', 'ziel.kurs', ...V])
    || (a.key === 'ftp.alt' && ['ziel', 'iv'].includes(b.k)) || (b.key === 'ftp.alt' && ['ziel', 'iv'].includes(a.k));
}
/* Text füllen: '' wenn ein Platzhalter fehlt. hart: Der Satz fordert eine harte Einheit (oder heute die lange) */
function cbfFuell(t, b, U){
  let ok = true, hart = false; const v = b.v || {};
  const s = t.replace(/\{([A-Za-zäöü0-9]+)\}/g, (_, n) => {
    if (n in v) { if (v[n] == null) ok = false; return String(v[n]); }
    const m = /^(tagn|tagd|tag|Tag|einheit|Einheit|lo|hi)([HLGS]?)$/.exec(n), u = m && U[m[2]]; if (!u) { ok = false; return ''; } hart = hart || u.h || (u.x.t === 'long' && u.k === 0);
    const T = cbfTag(u.k), q = u.x.iv && u.x.iv.lo ? u.x.iv : u.x, w = k => { if (noPwr() || !(q[k] > 0)) { ok = false; return ''; } return String(watt(q[k])); };
    return m[1] === 'tag' ? T.a : m[1] === 'Tag' ? cbfGr(T.a) : m[1] === 'tagn' ? T.n : m[1] === 'tagd' ? T.d : /^E?e?inheit$/.test(m[1]) ? cbfTi(u.x.n) : w(m[1]);
  });
  const x = s.replace(/\.\.(?=\s|$)/g, '.').trim(); /* „ab 08.03..“ */
  if (ok && CBF_BAN.test(s.replace(/„[^“]*“|“[^”]*”/g, ''))) ok = false;
  return ok ? {t:x, hart} : null;
}
/* Textvariante: heute dieselbe wie zuvor, sonst die nächste nach der zuletzt gezeigten (W3) */
function cbfText(b, a, U, wen){
  const G = s => { const q = cbfFuell(s, b, U); return q && !(wen && q.hart) ? q : null; };
  const T = CBF_TXT[b.key], F = (A, i0, nur) => A.map((x, i) => ({i:i + i0, ...(nur && !nur.includes(i) ? {} : G(cbfS(x)) || (x[2] ? G(cbfS(x[2])) : null) || {})})).filter(q => q.t);
  const alt = a ? a.v : -1; let L = F(T.v, 0, b.nur); if (T.o && (!L.length || alt >= 100 || L.every(q => q.i === alt))) L.push(...F(T.o, 100)); if (!L.length) return null; /* o auch, wenn sonst derselbe Satz wiederkäme */
  return (a && a.d === iso(0) && L.find(q => q.i === alt)) || L.find(q => q.i > alt) || L[0];
}
/* Steht „Deine Fahrt“ offen oben (nicht unter „Mehr“)? Die Lage nennt der letzte Aufbau der Karte (dfxLz). */
function cbfFahrt(){ try { const f = dfxAkt(); return f && !(dfxLz && dfxLz.d === f.d && dfxLz.zu) ? f : null; } catch (e) { elog(e); return null; } }
const cbfFahrtId = f => f ? (f.extra ? f.e.id : f.e.rid) || '' : '';
/* Auswahl für heute: {L:[Befunde mit t (Text), e (Erklärung), v (Variante)], tipp, grund}. o: {pk, r, fahrt (Fahrt von dfxAkt oder null)} */
function cbfWahl(o){
  o = o || {}; const leer = {L:[], tipp:null, grund:'aus'};
  try {
    const {D, L} = cbfAlle(o.pk, o.r); if (!D) return leer; const st = cbfSt(), t = iso(0), la = cbfLage(D), regel = (D.r || {}).id || ''; leer.regel = regel; if (la.aus) return leer;
    const f = 'fahrt' in o ? o.fahrt : cbfFahrt(), fid = cbfFahrtId(f), max = f || la.wen ? 1 : 3, heute = st.d === t ? st.k : [];
    /* W1, W4: Abstand zur letzten Anzeige; was heute schon stand, darf bleiben */
    const darf = b => { if (b.key === 'lang.stand' && st.l['lang.neu'] && st.l['lang.neu'].d < t && cbfAlter(st.l['lang.neu'].d) < CBF_ABST) return false; /* sagte schon dasselbe */
      const jung = k => st.l[k] && st.l[k].d < t && cbfAlter(st.l[k].d) < CBF_ABST; if ((b.k === 'anteil' && !b.pos && jung('locker.gut')) || (b.key === 'locker.gut' && jung('anteil.ruhig') && st.l['anteil.ruhig'].v === 1)) return false; /* Lob und Rüge zum selben Thema in einer Woche */
      const a = st.l[b.key]; if (!a || a.d === t) return true; if ((b.key === 'ftp.neu' || b.key === 'hf.neu') && a.w === b.w) return false; /* je Fitness-Check einmal */ const n = cbfAlter(a.d); return n >= CBF_ABST || (b.key === 'erh.auf' && !b.hand && (a.n < CBF_FOLGE || (b.st === 'erholung' && a.s === 'ruhig'))); }; /* 9.5: einmal trotz Sperre, wenn die Stufe steigt */
    const rb = cbfRueck(), Q = L.filter(b => la.frei(b) && darf(b) && !cbfDoppelt(b, rb) && !(f && ((b.th === 'fahrten' && !(CBF_VGL_FAHRT && b.k === 'vgl')) || (b.id && b.id === fid && (b.k !== 'vgl' || cbfVglDoppelt(b)))))), mild = la.wen || Q.some(b => b.key === 'erh.auf'); /* neben „heute geht Erholung vor“ kein Satz, der eine harte Einheit fordert */
    let K = Q.map(b => { const q = cbfText(b, st.l[b.key], D.U, mild); return q ? {k:b.k, ri:b.ri, key:b.key, kl:b.kl, th:b.th, pos:b.pos, werte:b.v, w:b.w, st:b.st, t:q.t, v:q.i, e:cbfErklaer(b), ohneKi:b.ohneKi || 0} : null; }).filter(Boolean);
    if (K.some(b => b.key === 'ftp.alt')) K = K.filter(b => b.k !== 'ziel'); /* „FTP alt“ hat Vorrang vor der Prognose, die darauf beruht */
    /* Bestätigungen (B1, B2): eine am Tag, wenn sonst nichts steht oder seit 7 Tagen keine kam; dazwischen 2 Tage; die am längsten nicht gezeigte zuerst */
    const bT = CBF_RANG.B.map(k => (st.l[k] ? st.l[k].d === t ? (st.l[k].p || {}).d : st.l[k].d : '') || '').sort().pop(), bA = bT ? cbfAlter(bT) : 999, best = (b, W) => heute.includes(b.key) || (!W.some(x => x.kl === 'B') && bA >= CBF_B_ABST && (!W.length || bA >= 7));
    const bL = K.filter(b => b.kl === 'B').sort((a, b) => ((st.l[a.key] || {}).d || '').localeCompare((st.l[b.key] || {}).d || '')); K = [...K.filter(b => b.kl !== 'B'), ...bL];
    const wahl = A => { const W = []; for (const b of A) { if (W.length >= max) break; const nH = W.filter(x => x.kl === 'H').length; if (W.some(x => cbfStoert(x, b)) || (b.kl === 'H' && nH >= 2) || (nH >= 2 && !b.pos) || (b.kl === 'F' && W.filter(x => x.kl === 'F').length >= 2) || (b.kl === 'B' && !best(b, W))) continue; W.push(b); } return W; };
    /* Am Tag stabil: Was heute schon stand und noch gilt, bleibt. Neu gewählt wird erst, wenn davon nichts übrig ist oder eine Warnung dazukommt. */
    const alt = heute.map(k => K.find(b => b.key === k)).filter(Boolean), warn = !!K.length && K[0].kl === 'W', zu = !f && !!dfxAkt(); /* zu: Die Fahrt ist unter „Mehr“ gerutscht, der eine Befund wird auf bis zu drei ergänzt */
    const tippFest = /^tipp\./.test(heute[0] || '') && !warn && !f && !D.hf, /* eine Fahrt von heute hebt den Tipp vom Morgen auf */ W = tippFest ? [] : !alt.length || (warn && alt[0].kl !== 'W') ? wahl(K) : wahl(zu ? [...alt, ...K.filter(b => !alt.includes(b))] : alt);
    if (W.length) return {L:W, tipp:null, grund:'', regel};
    if (f || la.wen) return {...leer, grund:f ? 'fahrt' : 'weniger'};
    const tp = cbfTipp(D, la, heute); return {L:[], tipp:tp, grund:tp ? 'tipp' : 'leer', regel};
  } catch (e) { elog(e); return leer; }
}
function cbfErklaer(b){ const s = cbfS(CBF_ERKL[b.e || b.k]); return b.mehr > 1 ? cbfDe(`${b.mehr} Werte waren auffällig, hier steht der wichtigste. `, `${b.mehr} values stood out, this is the most important one. `) + s : s; }

/* ---------- Tage ohne Befund: Tipp (Abschnitt 5) ---------- */
const CBF_TIPPS = {
  base:'t01 t02 t04 t06 t07 t10 t15 t16 t17 t18 t22 t23 k01 k03 k04 k08 k09 k10 k11 k12 k18 k20 e01 e02 e05 e14 p04 p07 p08', build:'t01 t02 t03 t04 t05 t07 t09 t16 t23 k19 k20 p01 p03 p07 e01 e11 e14 n04 n12',
  peak:'t03 t04 t07 t11 t23 t25 v15 k05 k06 k07 p04 p09 n04 n12', taper:'t12 t13 v01 v03 v07 v08 v11 p05', rec:'t06 e01 e02 e04 e05 e08 e09 e10 e11 e14 e17 p04 p07 p08 k01 k03 k04 k08 k09 k10 k11 k12 k18 k20', post:'e12 v10 v14 p12'};
const CBF_TIPP_T = {base:['Tipp für die Basisphase', 'Tip for the base phase'], prep:['Tipp für die Vorbereitung', 'Tip for the preparation phase'], build:['Tipp für die Aufbauphase', 'Tip for the build phase'], peak:['Tipp für die Spitzenphase', 'Tip for the peak phase'], keep:['Tipp zum Formhalten', 'Tip for holding your form'], taper:['Tipp für das Tapering', 'Tip for the taper'], ev:['Tipp für die Woche vor dem Event', 'Tip for the week before your event'], rec:['Tipp für die Erholungswoche', 'Tip for the recovery week'], post:['Tipp für die Tage nach dem Event', 'Tip for the days after your event']};
function cbfTipp(D, la, heute){
  const p = D.p, t = iso(0), P = phases(p).find(z => S.wk >= z.from && S.wk <= z.to) || {}, ev = cbfAev(p).some(s => s.date > t && ddiff(t, s.date) <= 7), ph = P.keep ? 'keep' : P.prep ? 'prep' : P.key || 'base';
  const lage = la.nachEv || P.name === 'Regeneration' ? 'post' : ev ? 'ev' : P.key === 'taper' && !P.keep ? 'taper' : D.pk._i.rec ? 'rec' : ph, liste = CBF_TIPPS[{ev:'taper', keep:'peak', prep:'base'}[lage] || lage].split(' '), c = tipCtx(t), ts = S.tips && typeof S.tips === 'object' ? S.tips : {}, seen = ts.seen || {}, off = ts.off || [];
  const aus = x => ({id:x[0], t:tipText(x, cbfL() === 1), l:cbfS(CBF_TIPP_T[lage])}), h = /^tipp\./.test(heute[0] || '') ? TIPS.find(x => 'tipp.' + x[0] === heute[0]) : null; if (h) return aus(h);
  const lang = (D.O.find(o => o.k === 0) || {x:{}}).x.t === 'long', d = x => tipTags(x).d || [], alter = id => seen[id] ? ddiff(seen[id], t) : 999, A = TIPS.filter(x => liste.includes(x[0]) && !off.includes(x[0]) && !(ts.day === t && ts.id === x[0]) && !(lage === 'rec' && ((d(x).length === 1 && d(x)[0] === 'int') || (x[0] === 'e17' && !lang))) && !(x[0] === 't18' && lang) && !(x[0] === 't01' && ['rec', 'base', 'com'].includes(((S.plan || [])[todayIdx()] || {}).t)) && tipFit(x, c) >= 0);
  const neu = A.filter(x => alter(x[0]) >= 60).sort((a, b) => (tipTags(b).d ? 1 : 0) - (tipTags(a).d ? 1 : 0) || tipFit(b, c) - tipFit(a, c) || tipHash(a[0] + t) - tipHash(b[0] + t));
  const x = neu[0] || A.filter(q => alter(q[0]) >= 14).sort((a, b) => alter(b[0]) - alter(a[0]))[0]; return x ? aus(x) : null;
}

/* ---------- Darstellung ---------- */
let cbfAuf = {}; /* aufgeklappte Befunde, nur im Speicher: render() baut die Karte neu */
/* „Erklär mir das“: nur mit Pro-Code und Zustimmung zum Steckbrief, nie bei Erholung (nur Erklärung im Gerät). Zahlen gehen nie mit, wenn sie aus dem Puls stammen (ohneKi 1). */
const cbfKi = b => { try { return b.ohneKi !== 2 && b.k !== 'erh' && !!CBF_FRAGE[b.k] && coWuOn() && coWuKi() && coFitOk(); } catch (e) { elog(e); return false; } };
/* Der Satz an die KI: mit Zustimmung zum Steckbrief erst der Befund (ohne Datum), dann die Frage; sie endet immer mit „?“ */
function cbfFrage(b){ const f = cbfS(CBF_FRAGE[b.k]), t = String(b.t || '').replace(/ (?:vom \d{2}\.\d{2}\.\d{4}|from \d{1,2} \w+ \d{4})/, ''), m = coFitOk() && !b.ohneKi ? t + ' ' + f : f; return m.length <= CO_WU_TXT ? m : f; }
function cbfErkl(key){ if (coWuSt.st === 'sendet' || coWuSt.busy) return; const b = cbfWahl().L.find(q => q.key === key); if (!b || !cbfKi(b)) return; const txt = cbfFrage(b); coWuSt = {st:'leer', txt, bf:txt, open:true}; return coWuSend(); } /* bf: siehe coWuSend, nur für genau diesen Satz */
/* Befunde oder Tipp für die Coach-Karte: Antippen klappt die Erklärung auf. w: Ergebnis von cbfWahl */
function cbfHtml(w){
  w = w || cbfWahl(); const L = `data-noi18n lang="${cbfL() ? 'en' : 'de'}"`;
  if (w.tipp) return `<div class="mt-2" id="fx-cbf" ${L}><p class="text-xs font-semibold" style="color:var(--coach)">${esc(w.tipp.l)}</p><p class="mt-1 text-sm">${esc(w.tipp.t)}</p></div>`;
  if (!w.L.length) return '';
  return `<div class="mt-2" id="fx-cbf" ${L}>${w.L.map((b, i) => `<details class="wsec text-sm" data-cbf="${esc(b.key)}"${cbfAuf[b.key] ? ' open' : ''} ontoggle="cbfAuf['${ja(b.key)}']=this.open"${i ? ' style="border-top:1px solid var(--line)"' : ''}><summary style="min-height:44px;padding:10px 0;gap:8px"><span class="min-w-0">${esc(b.t).replace(/(\d) (W|Std|Min|ms|%|h|min)(?![a-zäöü])/g, '$1\u00a0$2')}</span><span class="wchev" aria-hidden="true" style="flex:none;color:var(--mute)">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary><div style="padding-bottom:12px"><p style="color:var(--mute)">${esc(b.e)}</p>${cbfKi(b) ? `<button class="ghost cofn mt-2 text-sm" onclick="cbfErkl('${ja(b.key)}')">${cbfL() ? 'Explain this to me' : 'Erklär mir das'}</button>` : ''}</div></details>`).join('')}</div>`;
}
/* „Wusstest du schon?“ und Neuigkeiten: Karte öffnen, ersten Befund aufklappen und ansteuern; an Tagen ohne Befund zum Tipp bzw. zur Karte */
function dykCbf(){
  try { if (coMinAn()) coMinSet(false); } catch (e) { elog(e); } navGo(null);
  if (!document.getElementById('fx-cocard')) return coOn() ? hsDyk() : dykSet('settings', 'coach'); /* Karte ausgeblendet oder Coach aus: dorthin, wo man sie einschaltet */
  try { const d = document.querySelector('#fx-cbf details'); if (d) { cbfAuf[d.dataset.cbf] = true; d.open = true; } } catch (e) { elog(e); }
  dykFocus('fx-cocard', ['#fx-cbf summary', '#fx-cocard button']);
}
DYK_FN.dykCbf = () => dykCbf();
