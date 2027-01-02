/* ---------- F51: Coach-Erlebnis: Kernsatz, Antworten in der Karte, Rückmeldung nach der Fahrt (claude/f51-fachregeln.md) ----------
   Alles regelbasiert und lokal: kein KI-Aufruf, kein Pro-Code nötig, nichts geht nach außen (3.1).
   coKern(pk, r, ctx)  Kernsatz der Karte (höchstens 15 Wörter, DE und EN). Der Bericht (insight, einheit, spruch) bleibt
                       unverändert und steht in der Karte unter „Mehr“. Variante über coVar und S.coach.lv (nie dieselbe wie am Vortag).
   coGed()             Gedächtnis der letzten 14 Tage (S.coach.ged: Regel, Kennung des Kernsatzes, Antworten; 3.1). Daraus: kein gleicher
                       Kernsatz an zwei Folgetagen (3.2, Sicherheitstexte ausgenommen), Bezug auf gestern (3.4), Zähler für „Keine Lust“ (2.4, 2.5).
   coAwSet(pk, r)      Auswahl der Antwort-Kacheln nach der Sperrtabelle 2.14 (höchstens drei; Gründe hinter „Heute anpassen“).
   coAwGeht(pk, r)     „Geht heute nicht“: Tausch, Verlegen oder Entfallen nach Rang 2.10 und den acht Fällen aus 2.11.
   coPosUi(pk, r, fr)  eine positive Zeile unter dem Kernsatz, nur wenn sie stimmt (Bildstand-Korrektur 3, Punkt 4).
   coFahrtRm(e, o)     Urteil und Folge nach einer hochgeladenen Fahrt aus den vorhandenen Feldern der Bewertung (Teil 1, keine neue
                       Kennzahl). An der Bewertung bleibt nur der Schlüssel e.rm = {u, v, lob} stehen, der Text entsteht bei der Anzeige.
   Planänderungen aus Antworten laufen über coRun (Schnappschuss, Rückgängig) und erst nach „Übernehmen“. */
const CO_KERN = {
  ok:[['Heute {titel}, {dauer} Minuten. Alles im Plan.', 'Today: {titel}, {dauer} minutes. All on plan.'],
    ['Heute steht {titel} an: {dauer} Minuten.', '{titel} is up today: {dauer} minutes.'],
    ['{titel}, {dauer} Minuten. Die Woche läuft nach Plan.', '{titel}, {dauer} minutes. The week is on plan.'],
    /* neutral, nur wenn in der Wochenbilanz etwas fehlt (statt „Alles im Plan“ und „Die Woche läuft nach Plan“) */
    ['{titel}, {dauer} Minuten. Der Plan läuft normal weiter.', '{titel}, {dauer} minutes. The plan carries on as normal.']],
  kurz:[['Heute {titel}.', 'Today: {titel}.']],
  /* mit einer positiven Zeile darunter (coPosUi): ohne Frage und ohne „Alles im Plan“, die Frage steht dann über den Kacheln */
  okPos:[['Heute steht {titel} an: {dauer} Minuten.', '{titel} is up today: {dauer} minutes.'], ['Heute steht {titel} an.', '{titel} is up today.']],
  okGest:[['Gestern lief nach Plan. Heute {titel}, {dauer} Minuten.', 'Yesterday went to plan. Today: {titel}, {dauer} minutes.'], ['Gestern hat gepasst. Heute steht {titel} an.', 'Yesterday was on target. {titel} is up today.']],
  /* 3.4: gestern die kleinere Einheit nach „Keine Lust“ übernommen und gefahren (einmal, am Folgetag) */
  okLust:[['Gestern trotz wenig Lust gefahren. Das zählt. Heute {titel}.', 'You rode yesterday despite low motivation. That counts. Today: {titel}.'], ['Gestern trotz wenig Lust gefahren. Das zählt.', 'You rode yesterday despite low motivation. That counts.']],
  /* Bildstand-Korrektur 3: „Bin bereit“ (Satz zur Einheit steht als Zeile darunter, CO_BEREIT), „Gut erholt“ und „Noch müde“ am Ruhetag,
     „Richtig Bock“ ohne Mehr-Angebot: ehrlich, warum heute der Plan reicht */
  okBereit:[['Alles klar. Heute {titel}, {dauer} Minuten.', 'All right. Today: {titel}, {dauer} minutes.'], ['Alles klar. Heute {titel}.', 'All right. Today: {titel}.']],
  erholt:[['Gut erholt, so soll es sein. Morgen steht {next} an.', 'Well rested, just as it should be. {next} is up tomorrow.'], ['Gut erholt. Die Frische nimmst du mit zu {next}.', 'Well rested. Take the freshness into {next}.']],
  erholtR:[['Gut erholt, so soll ein Ruhetag wirken. Morgen ist noch einmal frei.', 'Well rested, that is what a rest day is for. Tomorrow is another day off.'], ['Gut erholt. Morgen ist noch ein freier Tag.', 'Well rested. Tomorrow is one more day off.']],
  rtMuede:[['Noch müde: Dann ist der Ruhetag heute genau richtig.', "Still tired: then today's rest day is just right."], ['Noch müde: Heute ist frei, gönn dir die Pause.', 'Still tired: today is off, take the break.']],
  fVor:[['Schön. Morgen steht {next} an, dafür lohnt sich die Energie.', 'Nice. {next} is up tomorrow, that is where the energy pays off.'], ['Schön. Heb dir die Energie für {next} morgen auf.', 'Nice. Save the energy for {next} tomorrow.']],
  /* 5.6: Lust auf die Ausführung lenken, nie auf Menge (kein „mehr“, „extra“, „trotzdem nur“, „aber“) */
  fPlan:[['Schön. Nimm den Schwung mit in {titel}, {dauer} Minuten.', 'Nice. Take that energy into {titel}, {dauer} minutes.'], ['Schön. Nimm den Schwung mit in die Einheit.', 'Nice. Take that energy into the session.']],
  done:[['Erledigt für heute. Morgen: {next}.', 'Done for today. Tomorrow: {next}.'], ['Für heute ist alles getan. Morgen steht {next} an.', 'All done for today. {next} is up tomorrow.']],
  doneR:[['Erledigt für heute. Morgen ist Ruhetag.', 'Done for today. Tomorrow is a rest day.'], ['Für heute ist alles getan. Morgen ist frei.', 'All done for today. Tomorrow is off.']],
  r5a:[['Heute {titel}, {dauer} Minuten. Wie geht es dir?', 'Today: {titel}, {dauer} minutes. How are you feeling?'],
    ['Heute steht {titel} an. Wie fühlst du dich?', '{titel} is up today. How do you feel?'],
    ['{titel}, {dauer} Minuten. Sag mir kurz, wie es dir geht.', '{titel}, {dauer} minutes. Tell me briefly how you feel.']],
  rt:[['Heute Ruhetag. Morgen: {next}.', 'Rest day today. Tomorrow: {next}.'],
    ['Ruhetag: Heute erholen sich die Beine.', 'Rest day: your legs recover today.'],
    ['Heute frei. Die Anpassung passiert in der Pause.', 'Day off. Adaptation happens during rest.']],
  rtKraft:[['Heute radfrei, dafür steht {kraft} an.', 'No ride today, {kraft} instead.'], ['Kein Rad heute. Auf dem Plan steht {kraft}.', 'No bike today. {kraft} is on the plan.']],
  r10a:[['Gestern ausgefallen. Heute geht es normal weiter, nachholen musst du nichts.', "Yesterday didn't happen. Today carries on as normal, no need to make it up."],
    ['Gestern war frei statt Fahrt. Der Plan läuft normal weiter.', 'Yesterday was a day off instead of a ride. The plan carries on as normal.'],
    ['Die Einheit von gestern entfällt. Nachholen musst du nichts.', "Yesterday's session is dropped. No need to make it up."]],
  tp:[['Tapering: heute {titel}, {dauer} Minuten.', 'Taper: today {titel}, {dauer} minutes.'],
    ['Heute {titel}, {dauer} Minuten. Im Tapering zählt Frische.', 'Today: {titel}, {dauer} minutes. In the taper, freshness counts.'],
    ['{titel}, {dauer} Minuten. Weniger ist jetzt richtig.', '{titel}, {dauer} minutes. Less is right for now.']],
  awKurz:[['Heute kürzer: {titel}, {dauer} Minuten. Nachholen musst du nichts.', 'Shorter today: {titel}, {dauer} minutes. No need to make it up.'], ['Heute kürzer: {titel}. Nachholen musst du nichts.', 'Shorter today: {titel}. No need to make it up.']],
  awFrei:[['Heute frei. Ein freier Tag kostet keine Form.', 'Day off today. A day off costs no fitness.'], ['Heute ist frei. Der Plan läuft morgen normal weiter.', 'Today is off. The plan carries on as normal tomorrow.']],
  /* „Geht heute nicht“ übernommen: die Einheit liegt jetzt an einem anderen Tag */
  awVerl:[['Heute frei. {titelV} steht jetzt am {tagV}.', 'Day off today. {titelV} is now on {tagV}.'], ['Heute frei. Die Einheit steht jetzt am {tagV}.', 'Day off today. The session is now on {tagV}.']],
  ev:[['Heute ist dein Event. Fahr dein eigenes Tempo.', 'Today is your event. Ride your own pace.']],
  evZw:[['Heute ist dein Zwift-Rennen.', 'Today is your Zwift race.']], /* F91 */
  evVor:[['Morgen ist dein Event. Heute nur kurz aktivieren.', 'Your event is tomorrow. Just a short activation today.']],
  /* Sicherheitsregeln: Der Kernsatz ist die Anweisung (4.1), fest und ohne Varianten (3.3) */
  R0k0:[['Du bist krank gemeldet. Heute ist Ruhetag.', "You logged that you're ill. Today is a rest day."]],
  /* krank gemeldet, die Einheit von heute ist schon gefahren oder abgehakt (sie bleibt, kein „Heute ist Ruhetag“) */
  R0kD:[['Krank eingetragen. Erst wieder trainieren, wenn du 24 Stunden fieberfrei bist.', 'Illness logged. Only train again once you have been fever-free for 24 hours.']],
  R0k1:[['Erholung nach Krankheit: heute nur locker fahren.', 'Recovery after illness: ride easy only today.']],
  /* 3.2: dieselbe Regel am zweiten Tag wird fortgesetzt statt wiederholt; die Anweisung (nur locker) bleibt */
  R0k2:[['Tag 2 nach der Krankheit: weiter nur locker fahren.', 'Day 2 after illness: keep riding easy only.']],
  R0k1r:[['Erholung nach Krankheit: Heute ist ohnehin Ruhetag.', 'Recovery after illness: today is a rest day anyway.']],
  R0e:[['Leicht erkältet: heute nur locker, wenn du dich gut fühlst.', 'Mild cold: easy only today, and only if you feel good.']],
  R0eNeu:[['Leicht erkältet: Vorschlag, heute nur locker und kürzer zu fahren.', 'Mild cold: suggestion, ride only easy and shorter today.']],
  R0eR:[['Leicht erkältet: Heute ist ohnehin Ruhetag.', 'Mild cold: today is a rest day anyway.']],
  /* Teil 6: erkältet gemeldet, die Einheit von heute ist schon gefahren oder abgehakt (sie bleibt, kein „heute nur locker“) */
  R0eD:[['Leicht erkältet eingetragen. Morgen nur locker, wenn du dich gut fühlst.', 'Mild cold logged. Tomorrow easy only, and only if you feel good.']],
  R0v:[['Du hast Schmerzen eingetragen. Heute geht Besserung vor.', 'You logged pain. Getting better comes first today.']],
  R0g2:[['Schön, dass es dir besser geht. Heute und morgen bleibt es locker.', "Good to hear you're better. Today and tomorrow stay easy."]],
  R0g1:[['Schön, dass es dir besser geht. Heute bleibt es noch locker.', "Good to hear you're better. Today still stays easy."]],
  R0gN:[['Schön, dass es dir besser geht. Fahr die ersten Minuten bewusst locker.', "Good to hear you're better. Keep the first minutes deliberately easy."]],
  R1:[['Seit {lage} Tagen keine Fahrt. Ein sanfter Wiedereinstieg ist sinnvoll.', 'No ride for {lage} days. An easy return makes sense.']],
  R2:[['Mehrere Zeichen deuten auf viel Belastung und wenig Erholung.', 'Several signs point to a lot of load and little recovery.']],
  R3:[['Heute nicht draußen fahren: {wx} laut Vorhersage.', 'No riding outside today: {wx} in the forecast.']],
  R8:[['Heute wird es heiß: bis {tempC} °C.', 'It gets hot today: up to {tempC} °C.']],
  R9:[['Kalt und nass draußen: Heute ist die Rolle die bessere Wahl.', 'Cold and wet outside: the trainer is the better choice today.'], ['Wieder kalt und nass: Drinnen fährt es sich heute besser.', 'Cold and wet again: riding indoors is better today.']],
  R9d:[['Bei {tempC} °C ist die Rolle heute angenehmer.', 'At {tempC} °C the trainer is more comfortable today.'], ['Draußen sind es {tempC} °C: Die Rolle ist heute die warme Wahl.', "It's {tempC} °C outside: the trainer is the warm choice today."]],
  R4a:[['Vorschlag: {titel} heute etwas leichter.', 'Suggestion: {titel}, a bit easier today.'], ['Vorschlag: Fahr {titel} heute etwas leichter.', 'Suggestion: ride {titel} a bit easier today.']],
  vor:[['Vorschlag: heute {neu} statt {titel}.', 'Suggestion: {neu} today instead of {titel}.'], ['Vorschlag: heute {neu}.', 'Suggestion: {neu} today.']],
  R7:[['Nach gestern: Vorschlag, heute {neu} statt {titel}.', 'After yesterday: suggestion, {neu} today instead of {titel}.']],
  R7pF:[['Heute {titel}. Beantworte zuerst die Frage zu deiner Fahrt von gestern.', "Today: {titel}. First answer the question about yesterday's ride."], ['Beantworte zuerst die Frage zu deiner Fahrt von gestern.', "First answer the question about yesterday's ride."]],
  R7pR:[['Heute {titel}. Zu deinem Rennen gibt es schon einen Vorschlag.', "Today: {titel}. There's already a suggestion for your race."], ['Zu deinem Rennen gibt es schon einen Vorschlag.', "There's already a suggestion for your race."]],
  R7pN:[['Gestern war ein Rennen. Fahr heute nur hart, wenn du dich frisch fühlst.', 'You raced yesterday. Only ride hard today if you feel fresh.']],
  R7p:[['Heute {titel}. Zu deiner Zusatzfahrt gibt es schon einen Vorschlag.', "Today: {titel}. There's already a suggestion for your extra ride."]],
  R4cG:[['Gestern war ein Rennen. Der Fitness-Check fällt heute zu niedrig aus.', "You raced yesterday. Today's fitness check would come out too low."]],
  R4cV:[['Vorgestern war ein Rennen. Der Fitness-Check fällt heute zu niedrig aus.', "You raced two days ago. Today's fitness check would come out too low."]],
  R4c:[['Vorschlag: Fitness-Check verschieben, deine Morgenwerte sind auffällig.', 'Suggestion: move the fitness check, your morning values are off.']],
  auto:[['Plan angepasst: heute {titel}, {dauer} Minuten.', 'Plan adjusted: today {titel}, {dauer} minutes.'], ['Heute angepasst: {titel}, {dauer} Minuten.', 'Adjusted today: {titel}, {dauer} minutes.']],
  R5:[['Der Plan ist angepasst: heute {titel}, {dauer} Minuten.', 'The plan is adjusted: today {titel}, {dauer} minutes.'], ['Auf dein Befinden abgestimmt: heute {titel}, {dauer} Minuten.', 'Matched to how you feel: today {titel}, {dauer} minutes.']],
  VL4:[['Erste Fahrt nach Schmerzen: besser locker. Wird es beim Fahren schlimmer, hör auf.', 'First ride after pain: keep it easy. If riding makes it worse, stop.']],
  R4p:[['Dein Puls war zuletzt höher als üblich. Heute lieber ruhiger.', 'Your heart rate was higher than usual lately. Better take it easier today.']],
  R4pOk:[['Heute lockerer: {titel} statt {alt}.', 'Easier today: {titel} instead of {alt}.']],
  R4pR:[['Dein Puls war zuletzt höher als üblich. Achte heute auf Erholung.', 'Your heart rate was higher than usual lately. Focus on recovery today.']],
  R4pT:[['Dein Puls war zuletzt höher als üblich. Vorschlag: Fitness-Check verschieben.', 'Your heart rate was higher than usual lately. Suggestion: move the fitness check.']],
  fPlus:[['Fit gemeldet. Wenn du Zeit hast: {plus} Minuten länger, alles locker.', 'Logged as fit. If you have time: {plus} minutes longer, all easy.']],
  fHard:[['Gute Voraussetzung. Fahr {titel} genau nach Vorgabe, das ist heute Reiz genug.', 'Good starting point. Ride {titel} exactly as prescribed, that is stimulus enough today.'], ['Gute Voraussetzung. Fahr die Einheit genau nach Vorgabe.', 'Good starting point. Ride the session exactly as prescribed.']],
  fTest:[['Gute Voraussetzung für den Fitness-Check: Ausgeruht und motiviert misst du am genauesten.', 'Good starting point for the fitness check: rested and motivated gives the most accurate result.']],
  fRec:[['Schön. In der Erholungswoche reicht der Plan: Jetzt wird aus Training Form.', 'Nice. In the recovery week the plan is enough: training turns into form now.'], ['Schön. Bleib in der Erholungswoche beim Plan, die Frische nimmst du mit.', 'Nice. Stick to the plan in the recovery week and carry the freshness forward.']],
  fTaper:[['Schön. Im Tapering reicht der Plan: Die Frische hebst du dir fürs Event auf.', 'Nice. In the taper the plan is enough: save the freshness for your event.'], ['Schön. So soll sich Tapering anfühlen. Heute reicht der Plan.', 'Nice. That is how tapering should feel. The plan is enough today.']],
  fRest:[['Fit gemeldet. Heute bleibt trotzdem Ruhetag.', 'Logged as fit. Today is still a rest day.'], ['Fit gemeldet. Die Frische nimmst du mit in morgen.', 'Logged as fit. Take the freshness into tomorrow.']],
  R10b:[['Gestern ist {titelG} ausgefallen. Vorschlag: heute fahren, wenn du magst.', "Yesterday's {titelG} didn't happen. Suggestion: ride it today if you like."]]};
/* Lagen mit mehreren Varianten gleicher Aussage, reihum nach Tag (3.2). In den übrigen Tabellen steht der erste passende Satz;
   weitere Einträge sind Ausweichsätze (zu lang, Wert fehlt) und zugleich die Abwechslung, wenn gestern derselbe Satz stand. */
const CO_KERN_VAR = ['ok', 'r5a', 'rt', 'r10a', 'tp'];
/* 3.3: Sicherheitstexte wiederholen sich wörtlich (krank, erkältet, Schmerzen, Pause, Überlastung, Gewitter, Hitze, Puls-Hinweis) */
const coKernFest = lg => /^R0|^R4p/.test(lg) || ['R1', 'R2', 'R3', 'R8', 'VL4', 'ev', 'evZw', 'evVor'].includes(lg);
const CO_KERN_MAX = 15;
const CO_KERN_WOCHE = /Alles im Plan|läuft nach Plan/, CO_KERN_NEUTRAL = /Der Plan läuft normal weiter\.$/;
/* Tabelle und Werte für den Kernsatz der Regel */
function coKernLage(pk, r){
  const I = pk._i, e = pk.einheit;
  if (r.id === 'R0k') return r.k >= 1 ? (e ? (r.k >= 2 ? 'R0k2' : 'R0k1') : 'R0k1r') : e && I.done ? 'R0kD' : 'R0k0';
  if (r.id === 'R0e') return r.erkNeu ? 'R0eNeu' : e && I.done ? 'R0eD' : e ? 'R0e' : 'R0eR';
  if (r.id === 'R0g') return r.lv === 'neck' ? 'R0gN' : ddiff(r.last, iso(0)) <= 1 ? 'R0g2' : 'R0g1';
  if (['R0v', 'R1', 'R2', 'R3', 'R8', 'R4a', 'R4c', 'R7p', 'R10b', 'R5'].includes(r.id)) return r.id + (r.zwf || '');
  if (r.id === 'R9') { const w = pk.wetter || {}; return w.regenProzent != null && w.regenProzent < 30 ? 'R9d' : 'R9'; }
  if (r.id === 'R4p') return r.ok ? 'R4pOk' : r.kn === 'mvtest' ? 'R4pT' : e && !I.done ? 'R4p' : 'R4pR';
  if (r.auto) return 'auto';
  if (r.id === 'VL4') return 'VL4';
  if (r.id === 'R4b' || r.id === 'R6') return 'vor';
  if (r.id === 'R7') return 'R7';
  if (r.id === 'R5f') { const art = S.coach && S.coach.fitArt; if (!e) return art === 'erholt' ? (pk.naechste ? 'erholt' : 'erholtR') : 'fRest'; if (art === 'bereit') return 'okBereit'; return {plus:'fPlus', hard:e.test ? 'fTest' : 'fHard', rec:'fRec', taper:'fTaper', rest:'fRest'}[r.fv] || 'ok'; }
  /* 2.8: heute eine Antwort übernommen (kürzer, kleiner, frei) */
  if (I.act && I.act.aw && !(e && I.done)) return !e && I.act.j != null ? 'awVerl' : I.act.aw === 'frei' || !e ? 'awFrei' : 'awKurz'; /* abgehakt: „Erledigt für heute“ (weiter unten) */
  if (!e) return ['tired', 'heavy'].includes(pk.befinden) ? 'rtMuede' : pk.kraft ? 'rtKraft' : 'rt';
  if (I.done) return pk.naechste ? 'done' : 'doneR';
  if (r.id === 'EV') return e.vortag ? 'evVor' : (S.plan && (S.plan[todayIdx()] || {}).zw) ? 'evZw' : 'ev'; /* F91: eigener Satz am Zwift-Renntag */
  if (r.id === 'TP') return 'tp';
  if (r.id === 'R10a') return 'r10a';
  /* 3.4: Bezug auf gestern, höchstens ein Halbsatz und nur aus Tatsachen der App */
  let gl = false; try { gl = !I.fit && (r.id === 'R5a' || r.id === 'OK') && coGestLust(); } catch (er) { elog(er); }
  if (gl) return 'okLust';
  let pos = false; try { pos = !I.fit && (r.id === 'R5a' || r.id === 'OK') && !!coPosEin(pk, r, false); } catch (er) { elog(er); }
  if (pos) return 'okPos';
  if (r.id === 'R5a') return 'r5a';
  if (I.fit) { const nx = pk.naechste; return S.coach && S.coach.fitArt === 'bereit' ? 'okBereit' : nx && (HARD.includes(nx.t) || ['long', 'test', 'race'].includes(nx.t)) ? 'fVor' : 'fPlan'; }
  /* 3.4: gestern gefahren und getroffen */
  try { if (coFahrtGestern() === 'U13') return 'okGest'; } catch (er) { elog(er); }
  return 'ok';
}
/* deutscher Tabellensatz zu einer gespeicherten Kennung („lage:nr“), '' wenn unbekannt */
function coKernVon(id){ const m = /^(\w+):(\d+)$/.exec(String(id || '')), A = m ? CO_KERN[m[1]] : null; return A && A[+m[2]] ? A[+m[2]][0] : ''; }
function coKern(pk, r, ctx){
  const L = pk.sprache === 'en' ? 1 : 0, Lc = L ? 'en' : 'de', I = pk._i, e = pk.einheit, T = CO_TXT, w = pk.wetter || {};
  const tn = s => s ? String(s).replace(/(\d)\s*×\s*(\d)/g, '$1 × $2') : s, qq = s => s ? (L ? '“' + s + '”' : '„' + s + '“') : s, tit = s => s ? qq(tn(coTr(s, Lc))) : null;
  /* Minuten wie im Plan und im Vorschlag (44 Min. bleiben 44 Minuten); das Paket rundet auf 5 */
  let dau = e ? e.dauerMin : null; try { const xm = (S.plan || [])[I.t]; if (e && xm && xm.m > 0 && xm.n === e.titel && Math.round(xm.m / 5) * 5 === e.dauerMin) dau = Math.round(xm.m); } catch (er) { elog(er); }
  const V = {titel:e ? tit(e.titel) : null, dauer:dau, next:pk.naechste ? tit(pk.naechste.titel) : null, alt:pk.einheitPlan ? tit(pk.einheitPlan.titel) : null,
    neu:e ? coFill(T.neuMin[L], {m:Math.max(30, Math.min(60, e.dauerMin || 60))}) : null, kraft:pk.kraft ? T.kraftW[pk.kraft][L] : null, lage:r.lage, plus:r.plus,
    wx:w.gewitter ? T.wxG[L] : coFill(T.wxB[L], {boeen:w.boeen}), tempC:r.id === 'R8' ? w.tmax : w.tempC, titelG:I.yd && I.yd.titel ? tit(I.yd.titel) : null};
  try { const a = I.act, y = a && a.j != null ? (S.plan || [])[a.j] : null; if (y && y.m > 0) { V.titelV = tit(y.n); V.tagV = coTr(DAYS[a.j], Lc); } } catch (er) { elog(er); }
  let lage = coKernLage(pk, r);
  /* Korrektur 2: Bei einer automatischen Anpassung von heute nennt der Kernsatz, was ersetzt wurde (Satz des Hinweises, aeWas);
     nur wenn er zu lang wird oder die Übersetzung fehlt, der kürzere Satz der Tabelle */
  if (lage === 'auto') { try { const ae = aeHeute(), de = ae ? aeWas(ae) : '', s = de && L ? trText(de) : de; if (s && (!L || s !== de) && coWords(tn(s)) <= CO_KERN_MAX) return {t:tn(s), id:'auto:w'}; } catch (er) { elog(er); } }
  /* 3.2: nie derselbe Kernsatz wie gestern (Vergleich über den Satz der Tabelle, nicht über Titel und Minuten); Sicherheitstexte
     ausgenommen (3.3). Gibt es keinen anderen passenden Satz, bleibt der erste. */
  let gest = ''; try { gest = coKernFest(lage) ? '' : coKernVon((coGedAt(iso(-1)) || {}).k); } catch (er) { elog(er); }
  /* Teil 6: „Alles im Plan“ und „Die Woche läuft nach Plan“ nur, wenn in der Wochenbilanz nichts fehlt; sonst die neutrale Variante */
  let wOk = null; const wocheOk = () => { if (wOk == null) { try { const B = impBal(); wOk = !!B && B.lost === 0; } catch (er) { elog(er); wOk = false; } } return wOk; };
  const take = (lg, i0) => { const A = CO_KERN[lg] || []; let erst = null;
    for (let k = 0; k < A.length; k++) { const j = (i0 + k) % A.length, s = coFill(A[j][L], V); if (!s || coWords(s) > CO_KERN_MAX) continue;
      if (CO_KERN_WOCHE.test(A[j][0]) && !wocheOk()) continue;
      if (lg === 'ok' && CO_KERN_NEUTRAL.test(A[j][0]) && wocheOk()) continue; const o = {t:s, id:lg + ':' + j}; if (!gest || A[j][0] !== gest) return o; erst = erst || o; }
    return erst; };
  /* Gewitter am Eventtag: der feste Satz der Regel */
  if (lage === 'R3' && I.evDay) { const s = coFill(T.r3ev[L], {wx:V.wx}); if (s) return {t:s, id:'R3ev'}; }
  const n = (CO_KERN[lage] || []).length, i0 = CO_KERN_VAR.includes(lage) && ctx ? coVar('kn_' + lage, n, ctx) : 0;
  return take(lage, i0) || (lage === 'R7' ? take('vor', 0) : null) || (e ? take('ok', 0) || take('kurz', 0) : take('rt', 1)) || {t:'', id:''};
}

/* ---------- Gedächtnis des Coachs (3.1) ----------
   S.coach.ged = [{d (Datum), r (Regel), k (Kennung des Kernsatzes, „lage:nr“ bzw. „F:Urteil“), a:[Antworten]}], höchstens 14 Tage.
   Antworten: getippte Kachel (bereit, bock, erholt, muede, krank, zeit, lust, geht, frei, ill:…, rpe:…), mit „+“ übernommen
   (zeit+, lust+, geht+, frei+; lustK+ = verkleinerte Schlüsseleinheit). Teil von S.coach und damit der Sicherung; geht in kein
   KI-Paket (das Paket liest nur S.coach.hist), keine Push-Nachricht und keine Statistik. Ältere Stände ohne ged laden wie bisher. */
const CO_GED_TAGE = 14;
function coGed(){
  const c = S.coach || {}, a = iso(-(CO_GED_TAGE - 1)), b = iso(0), txt = (v, n) => String(v == null ? '' : v).slice(0, n);
  return (Array.isArray(c.ged) ? c.ged : []).filter(g => g && typeof g.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.d) && g.d >= a && g.d <= b)
    .map(g => ({d:g.d, r:txt(g.r, 8), k:txt(g.k, 24), a:(Array.isArray(g.a) ? g.a : []).filter(q => typeof q === 'string').map(q => q.slice(0, 12)).slice(-12)}))
    .sort((p, q) => p.d.localeCompare(q.d)).filter((g, i, A) => !i || A[i - 1].d !== g.d).slice(-CO_GED_TAGE);
}
const coGedAt = ds => coGed().find(g => g.d === ds) || null;
function coGedHeute(){ const G = coGed(), d = iso(0); let g = G.find(q => q.d === d); if (!g) { g = {d, r:'', k:'', a:[]}; G.push(g); } S.coach = S.coach || {}; S.coach.ged = G; return g; }
/* Regel und Kernsatz von heute festhalten (nur bei Änderung speichern) */
function coGedMerk(r, kid){
  try { const g0 = coGedAt(iso(0)), rid = String((r && r.id) || '').slice(0, 8), k = String(kid || '').slice(0, 24); if (g0 && g0.r === rid && g0.k === k) return;
    const g = coGedHeute(); g.r = rid; g.k = k; save(); } catch (e) { elog(e); }
}
function coGedAw(tok){ try { const g = coGedHeute(); if (!g.a.includes(tok)) g.a = [...g.a, tok].slice(-12); } catch (e) { elog(e); } }
/* Zahl der Tage mit dieser Antwort in den letzten n Tagen (heute zählt mit) */
function coGedN(tok, n){ const a = iso(-(n - 1)); return coGed().filter(g => g.d >= a && g.a.includes(tok)).length; }
/* 3.4: gestern die kleinere Einheit nach „Keine Lust“ übernommen und gefahren */
function coGestLust(){ const g = coGedAt(iso(-1)), a = coAt(iso(-1)); return !!(g && g.a.includes('lust+') && a && a.done && a.x && a.x.m > 0); }

/* ---------- Rückmeldung nach der Fahrt: Urteil (1.2) und Folge (1.3) ---------- */
/* F73: Pendeln nach der Fahrt ausgeschaltet, ohne Note (13a). T1 kürzer, T2 ohne Intervalle, T3 ohne Vergleich; „k“ = später im Logbuch */
const CO_FAHRT_T = {
  T1:[['Für heute erledigt: {x} gefahren, kürzer als geplant.', 'Done for today: {x} ridden, shorter than planned.']], T1k:[['{x} gefahren, kürzer als geplant.', '{x} ridden, shorter than planned.']],
  T2:[['Für heute erledigt: {x} gefahren, ohne die Intervalle.', 'Done for today: {x} ridden, without the intervals.']], T2k:[['{x} gefahren, ohne die Intervalle.', '{x} ridden, without the intervals.']],
  T3:[['Für heute erledigt: {x} gefahren.', 'Done for today: {x} ridden.']], T3k:[['{x} gefahren.', '{x} ridden.']]
};
/* [Kernsatz de, en] je Urteil; U13 mit drei Varianten (3.2), die übrigen Urteile mit zwei, damit sich der Satz an Folgetagen nicht
   wörtlich wiederholt (sachlich, ohne Lob). Fest bleiben U0, U14 und der Puls-Satz U8/U8w (3.3). n, N: Intervalle im Ziel bzw. gesamt. */
const CO_FAHRT = {
  U0:[['Fahrt gespeichert.', 'Ride saved.']],
  U13l:[['Locker geblieben, genau wie geplant.', 'You kept it easy, exactly as planned.'], ['Dauer und Tempo haben gepasst.', 'Duration and pace were on target.'], ['Ruhig gefahren, so baut sich Grundlage auf.', "Steady and easy, that's how base is built."]],
  U13h:[['Alle Intervalle im Zielbereich. Saubere Einheit.', 'All intervals in the target range. Clean session.'], ['{n} von {N} Intervallen im Ziel. Gut umgesetzt.', '{n} of {N} intervals on target. Well done.'], ['Die Einheit saß: Leistung und Dauer im Plan.', 'Nailed it: power and duration as planned.']],
  U13long:[['Long Ride geschafft, gleichmäßig und im Plan.', 'Long ride done, steady and on plan.'], ['Der Long Ride lag im Plan, gleichmäßig gefahren.', 'The long ride was on plan, ridden steadily.']],
  /* Bestätigung ohne Lob (1.5: Bedingungen nicht erfüllt oder 70 bis 84 Punkte) */
  U13n:[['Dauer und Tempo haben gepasst.', 'Duration and pace were on target.'], ['Die Fahrt lag im Plan.', 'The ride was on plan.']],
  U13hn:[['{n} von {N} Intervallen im Ziel.', '{n} of {N} intervals on target.'], ['Leistung und Dauer im Plan.', 'Power and duration as planned.']],
  U13hk:[['{k} von {N} Intervallen verkürzt, die Leistung passte.', '{k} of {N} intervals shortened, the power was right.'], ['Die Leistung passte, verkürzt: {k} von {N} Intervallen.', 'The power was right, shortened: {k} of {N} intervals.']], /* F72 */
  /* Teil 6 (6.2): nur die Dauer bewertet (keine Wattdaten und keine Puls-Prüfung): kein Lob, kein „locker“, kein „Tempo“ */
  U13d:[['Die Dauer hat gepasst.', 'Duration was on target.'], ['Die Dauer lag im Plan.', 'Duration was on plan.']],
  U12:[['Etwas kürzer als geplant, der Kern hat gepasst.', 'A bit shorter than planned, the core was right.'], ['Der Kern der Einheit hat gepasst, nur die Dauer war etwas kürzer.', 'The core of the session was on target, only the duration was a little shorter.']],
  U9:[['Deutlich kürzer als geplant.', 'Much shorter than planned.'], ['Heute war es deutlich kürzer als im Plan.', 'Today was much shorter than the plan.']],
  U10:[['Länger gefahren als geplant, die Intensität hat gepasst.', 'Longer than planned, intensity was right.'], ['Die Intensität hat gepasst, die Fahrt war länger als geplant.', 'Intensity was right, the ride was longer than planned.']],
  U6:[['Für einen lockeren Tag war das zu schnell.', 'That was too fast for an easy day.'], ['Geplant war locker, die Fahrt lag darüber.', 'Easy was planned, the ride was above that.']],
  U4:[['Geplant war locker, gefahren bist du Intervalle.', 'Easy was planned, you rode intervals.'], ['Du bist Intervalle gefahren, im Plan stand eine lockere Einheit.', 'You rode intervals, the plan had an easy session.']],
  U7:[['Intervalle geschafft, aber härter als vorgegeben.', 'Intervals done, but harder than prescribed.'], ['Die Intervalle lagen über der Vorgabe.', 'The intervals were above the target.']],
  U5:[['Die Intervalle lagen heute unter dem Ziel. Das kommt vor.', "Today's intervals were below target. It happens."], ['Heute lagen die Intervalle unter dem Ziel. So ein Tag kommt vor.', 'The intervals were below target today. Days like this happen.']],
  U5z:[['Heute fehlte Zeit im Zielbereich, die Leistung passte.', 'Time in the target range was missing today, the power was right.'], ['Die Leistung passte, im Zielbereich fehlte aber Zeit.', 'The power was right, but there was too little time in the target range.']], /* F72 */
  U5h:[['Die Abschnitte waren kürzer und härter als geplant.', 'The efforts were shorter and harder than planned.'], ['Heute waren die Abschnitte kürzer und härter als im Plan.', "Today's efforts were shorter and harder than in the plan."]],
  U3:[['Das war eine lockere Fahrt, nicht die geplante Einheit.', 'That was an easy ride, not the planned session.'], ['Gefahren bist du locker, im Plan stand eine harte Einheit.', 'You rode easy, the plan had a hard session.']],
  U2:[['Als Fitness-Check zählt diese Fahrt nicht.', "This ride doesn't count as a fitness check."], ['Diese Fahrt kann ich nicht als Fitness-Check werten.', "I can't count this ride as a fitness check."]],
  U1:[['Ohne Watt- und Pulsdaten kann ich die Fahrt nicht bewerten.', "Without power and heart rate data I can't assess this ride."], ['Für eine Bewertung fehlen Watt- und Pulsdaten.', 'Power and heart rate data are missing for an assessment.']],
  U8:[['Die Leistung hat gepasst, dein Puls lag höher als üblich.', 'Power was right, your heart rate was higher than usual.']],
  U8w:[['Leistung im Plan. Der höhere Puls passt zur Wärme.', 'Power on plan. The higher heart rate fits the heat.']],
  U11:[['Die Werte passen, aber es fühlte sich hart an.', 'The numbers fit, but it felt hard.'], ['Nach den Werten hat es gepasst, angefühlt hat es sich hart.', 'By the numbers it fit, by feel it was hard.']],
  U14:[['Rennen geschafft.', 'Race done.']],
  Z1:[['Lockere Zusatzfahrt, passt in die Woche.', 'Easy extra ride, fits the week.'], ['Zusatzfahrt locker gefahren, sie passt in die Woche.', 'Extra ride kept easy, it fits the week.']],
  Z1v:[['Zusatzfahrt gespeichert. Die Woche ist damit voller als geplant.', 'Extra ride saved. Your week is now fuller than planned.'], ['Mit der Zusatzfahrt ist die Woche voller als geplant.', 'With the extra ride your week is fuller than planned.']],
  Z2:[['Zusatzfahrt mit harten Abschnitten.', 'Extra ride with hard sections.'], ['Die Zusatzfahrt hatte harte Abschnitte.', 'The extra ride had hard sections.']]};
const CO_FOLGE = {
  mt:['Morgen: {t}, wie geplant.', 'Tomorrow: {t}, as planned.'], mr:['Morgen ist Ruhetag.', 'Tomorrow is a rest day.'],
  long:['Heute gut essen und trinken. Morgen: {t}.', 'Eat and drink well today. Tomorrow: {t}.'], longR:['Heute gut essen und trinken. Morgen ist Ruhetag.', 'Eat and drink well today. Tomorrow is a rest day.'],
  nn:['Nachholen musst du nichts.', 'No need to make it up.'], nnp:['Nachholen musst du nichts, der Plan läuft normal weiter.', 'No need to make it up, the plan carries on as normal.'],
  mh:['Morgen steht {t} an: heute gut essen und früh schlafen.', '{t} is up tomorrow: eat well and sleep early.'], pl:['Der Plan läuft normal weiter.', 'The plan carries on as normal.'],
  mhm:['Morgen ist {t} geplant. Sind die Beine dann schwer, wähle in der Coach-Karte „Heute anpassen“.', '{t} is planned tomorrow. If your legs feel heavy then, choose “Adjust today” on the coach card.'], ruhig:['Die nächste lockere Einheit bewusst ruhig fahren.', 'Keep the next easy ride deliberately calm.'],
  vorg:['Beim nächsten Mal an die Vorgabe halten, das spart Erholung.', 'Stick to the target next time, it saves recovery.'],
  entl:['Die nächste harte Einheit ist etwas gekürzt. Rückgängig ist möglich.', 'Your next hard session is slightly shortened. You can undo this.'], bleibt:['Heute gut essen und schlafen, der Plan bleibt.', 'Eat and sleep well today, the plan stays.'],
  verl:['Passt sie noch in die Woche, verleg sie. Sonst lass sie aus.', 'If it still fits this week, move it. Otherwise skip it.'],
  test:['Hol ihn ausgeruht nach einem lockeren Tag nach.', 'Repeat it rested, after an easy day.'],
  puls:['Morgen ruhiger angehen und auf dein Gefühl achten.', 'Take it easier tomorrow and listen to your body.'], warm:['Heute mehr trinken.', 'Drink more today.'],
  hart:['Fühlst du dich morgen noch so, wähle in der Coach-Karte „Heute anpassen“.', 'If you still feel like this tomorrow, choose “Adjust today” on the coach card.'],
  race:['Jetzt zählt Erholung: morgen locker oder frei.', 'Recovery counts now: easy or off tomorrow.'],
  zvor:['Zu dieser Fahrt gibt es einen Vorschlag. Du entscheidest.', "There's a suggestion for this ride. Your call."], zvorT:['Vorschlag: {tag} lockerer. Du entscheidest.', 'Suggestion: easier on {tag}. Your call.'], zl:['Morgen locker bleiben.', 'Stay easy tomorrow.'],
  teil:['Hinweg bewertet, Rückweg fehlt noch.', 'Outbound leg assessed, return leg still missing.']};
const CO_FAHRT_LOCKER = ['base', 'long', 'rec', 'com'];
/* Urteil in Rangfolge 1.2; e: Bewertung (S.p.exe) oder Zusatzfahrt (S.p.extra, o.extra) */
function coFahrtUrteil(e, o){
  o = o || {}; const x = e.x || {}, t = x.t, lock = CO_FAHRT_LOCKER.includes(t), v = e.verdict, dr = e.dr, mis = v !== 'wrong' && e.grade === 'Anderes Training als geplant';
  if (o.krank) return 'U0';
  if (e.tg) return EXE_TEIL_U[e.tg] || 'T3';
  if (o.extra && e.zw) return 'U14'; /* F95 */
  if (o.extra) return e.cls === 'tempo' || e.cls === 'hard' ? 'Z2' : o.voll ? 'Z1v' : 'Z1';
  if (v === 'nodata') return 'U1';
  if (v === 'wrong') return t === 'test' ? 'U2' : 'U3';
  if (mis && lock) return 'U4';
  if (v === 'under') return 'U5';
  if (v === 'over' && lock) return 'U6';
  if (v === 'over' && e.iv) return 'U7';
  if (o.hs || (v === 'ok' && e.hrc && e.hrc.flag)) return !o.hs && ((e.a || {}).tAvg >= 25) ? 'U8w' : 'U8'; /* Teil 6: mit dem F50-Puls-Signal nie die Wärme-Variante */
  if (t === 'race') return 'U14';
  if (dr != null && dr < .75) return 'U9';
  if (dr != null && dr > 1.3) return 'U10';
  const ex = RPEX[t] || [3, 6];
  if (v === 'ok' && ((e.rpe && e.rpe > ex[1] + 1) || e.feel === 'low')) return 'U11';
  if (dr != null && dr < .9) return 'U12';
  return 'U13';
}
/* Teil 6 (6.2): Wurde die Intensität bewertet? Wattdaten oder Puls-Prüfung (hrc); sonst hat die App nur die Dauer bewertet */
const coFahrtInt = e => !!(e && (e.hasP || e.hrc));
/* 1.5: Lob nur, wenn alles gilt (U13 mit mindestens 85 Punkten, kein ruhiger Modus, kein Krank/Müde in den letzten 3 Tagen);
   Teil 6: nie, wenn nur die Dauer bewertet wurde */
function coFahrtLob(e, u, o){
  if (u !== 'U13' || !(e.score >= 85) || (o && o.ruhig) || !coFahrtInt(e)) return false;
  for (let k = 0; k <= 3; k++) { const f = coFeelAt(iso(-k)); if (['sick', 'neck', 'inj', 'tired', 'heavy'].includes(f)) return false; }
  return true;
}
/* Schlüssel {u, v, lob} für eine Bewertung; am Tag der Fahrt neu gerechnet (1.7: Empfinden kann U13 zu U11 machen), danach fest */
function coFahrtKey(e, o){
  o = o || {}; const today = (e.day || (e.a && e.a.day)) === iso(0);
  if (!today && e.rm && e.rm.u) return e.rm;
  const u = coFahrtUrteil(e, o), lob = coFahrtLob(e, u, o);
  /* d: nur die Dauer bewertet (bleibt am Schlüssel, damit das Logbuch später denselben Satz zeigt) */
  return {u, v:((coDay(e.day || (e.a && e.a.day) || iso(0)) % 6) + 6) % 6, lob:lob ? 1 : 0, ...(u === 'U13' && !o.extra && !coFahrtInt(e) ? {d:1} : {})}; /* v 0 bis 5: wechselt bei zwei und bei drei Varianten täglich */
}
/* Kernsatz zum Schlüssel in der Sprache L (0 de, 1 en) */
function coFahrtSatz(e, key, L){
  const x = e.x || {}, iv = Array.isArray(e.iv) ? e.iv : null, N = iv ? iv.length : 0, n = iv ? iv.filter(f => f.st === 'in').length : 0, k = iv ? iv.filter(f => f.kz).length : 0, V = {n, N:N || null, k};
  if (/^T\d$/.test(key.u)) return coFill(CO_FAHRT_T[key.u + ((e.day || (e.a && e.a.day)) === iso(0) ? '' : 'k')][0][L], {x:exeTeilDau((e.sec || 0) / 60, L)});
  let tab = key.u;
  if (key.u === 'U13') {
    /* Teil 6 (6.2): „locker“, „Tempo“ und Lob nur an lockeren Einheiten mit bewerteter Intensität; harte Einheit ohne erkannte
       Intervalle nur mit Wattdaten („Leistung und Dauer im Plan“); sonst nur die Dauer */
    const lock = CO_FAHRT_LOCKER.includes(x.t), nurD = !!key.d || (!key.lob && e.hasP === false && !e.hrc);
    if (nurD) tab = 'U13d';
    else if (x.t === 'long') tab = key.lob ? 'U13long' : 'U13n';
    else if (iv && N) tab = key.lob ? 'U13h' : 'U13hn';
    else if (lock) tab = key.lob ? 'U13l' : 'U13n';
    else tab = e.hasP ? 'U13hn' : 'U13d';
  }
  if (tab === 'U5' && e.ivz) tab = 'U5z'; if ((tab === 'U5' || tab === 'U3') && e.ivh) tab = 'U5h';
  if (tab === 'U13hn' && k && !(e.ivz && e.ivz.z)) tab = 'U13hk';
  const A = CO_FAHRT[tab] || CO_FAHRT.U13n;
  /* „Alle Intervalle …“ nur, wenn wirklich alle im Ziel lagen; sonst die Variante mit der Zahl */
  let i = key.v % A.length; if (tab === 'U13h' && n < N) i = 1; if (tab === 'U13hn' && (!N || (e.ivz && e.ivz.z))) i = 1;
  return coFill(A[i][L], V) || A[A.length - 1][L];
}
/* Folge für morgen aus dem wirklichen Planstand (1.3); ändert nie den Plan */
function coFahrtFolge(e, key, pk, L){
  const F = CO_FOLGE, nx = pk && pk.naechste, tn = s => s ? String(s).replace(/(\d)\s*×\s*(\d)/g, '$1 × $2') : s, qq = s => L ? '“' + s + '”' : '„' + s + '“';
  const t = nx ? qq(tn(coTr(nx.titel, L ? 'en' : 'de'))) : null, hart = !!nx && (HARD.includes(nx.t) || nx.t === 'long' || nx.t === 'test' || nx.t === 'race');
  const f = (k, v) => coFill(F[k][L], v || {}), std = () => t ? f('mt', {t}) : f('mr'), u = key.u;
  if (u === 'U0') return '';
  if (/^T\d$/.test(u)) return [e.verdict === 'over' ? CO_FAHRT.U6[0][L] : '', u === 'T3' && e.tg === 'ohne' ? '' : f('nn'), std()].filter(Boolean).join(' '); /* F73 */
  if (u === 'U13') return (e.x || {}).t === 'long' ? (t ? f('long', {t}) : f('longR')) : std();
  if (u === 'U12') return f('nn');
  if (u === 'U9') return f('nnp');
  if (u === 'U10') return hart ? f('mh', {t}) : f('pl');
  if (u === 'U6' || u === 'U4') return hart ? f('mhm', {t}) : f('ruhig');
  if (u === 'U7') return f('vorg');
  if (u === 'U5') return /^Deshalb/.test(e.adj || '') ? f('entl') : f('bleibt');
  if (u === 'U3') return coFahrtVerl() ? f('verl') : f('nnp'); /* 1.4: „verlegen, wenn es passt“ nur, wenn mvCheck ohne Hinweis einen Tag findet (wie R10b) */
  if (u === 'U2') return f('test');
  if (u === 'U8') return f('puls');
  if (u === 'U8w') return f('warm');
  /* 5.5: Folgesatz = Planstand. Gekürzt (automatische Entlastung): entl; Vorschlag an der Bewertung: zvor; sonst der Hinweis für morgen */
  if (u === 'U11') return /^Deshalb/.test(e.adj || '') ? f('entl') : /^Vorschlag:/.test(e.adj || '') || (e.acts || []).some(a => a && /^mfSoften\(/.test(a[1] || '')) ? f('zvor') : f('hart');
  if (u === 'U14') return f('race');
  if (u === 'Z2') { let pr = false, tag = ''; try { pr = !!(e.prop && paLive(e.prop)); if (pr) { const d = Object.keys((e.prop.alts[e.prop.sel || 0] || {}).d || {}).map(Number).filter(k => k >= 0 && k <= 6).sort((p1, p2) => p1 - p2)[0]; if (d != null) tag = coTr(DAYS[d], L ? 'en' : 'de'); } } catch (er) { elog(er); } return pr ? (tag ? f('zvorT', {tag}) : f('zvor')) : f('zl'); }
  return f('pl');
}
/* 1.4: Die nicht gefahrene Einheit von heute passt noch in die Woche: ein späterer freier, verfügbarer Tag mit genug Zeit, an
   dem die Prüfung des Verschiebens (mvCheck) keinen Hinweis hat. Die Einheit darf nicht schon einmal verlegt worden sein. */
function coFahrtVerl(){
  try { const t = todayIdx(), x = (S.plan || [])[t], p = S.p; if (!x || !(x.m > 0) || x.moved || x.from != null || x.adapted || !p) return false;
    for (let j = t + 1; j < 7; j++) { if (!freeDay(j) || !(p.avail || [])[j] || capOf(p, j) < x.m) continue; if (!mvCheck(t, j, 'move').warns.length) return true; }
  } catch (e) { elog(e); }
  return false;
}
/* Fahrt von heute: geplante Einheit (ganzer Tag, 1.2) vor Zusatzfahrt; {e, extra, teil} oder null. Bei mehreren Fahrten am Tag
   gibt es eine Rückmeldung: die der geplanten Einheit, sonst die der neuesten Zusatzfahrt. */
function coFahrtHeute(){
  try {
    const p = S.p; if (!p || !S.plan) return null; const t = todayIdx(), d = iso(0), e = (p.exe || {})[S.wk + '-' + t];
    if (e && e.partial) return {e, teil:true};
    if (e && e.teilAus && !e.parts && !(S.done || {})[t]) return null; /* F73: Haken zurückgenommen, der Tag ist wieder offen */
    if (e) return {e};
    const xs = Object.values(p.extra || {}).filter(q => q && q.day === d).sort((a, b) => (b.at || 0) - (a.at || 0));
    return xs.length ? {e:xs[0], extra:true} : null;
  } catch (er) { elog(er); return null; }
}
/* Urteil der gestrigen Fahrt (für den Halbsatz 3.4), nur aus der gespeicherten Bewertung */
function coFahrtGestern(){
  const a = coAt(iso(-1)); if (!a || !S.p) return null; const e = (S.p.exe || {})[a.w + '-' + a.i]; if (!e || e.partial) return null;
  const k = e.rm && e.rm.u ? e.rm : null; return k && k.lob ? k.u : null;
}
/* Rückmeldung für die Karte: {kern, folge, ersetzt, key} oder null. ersetzt false: Sicherheitsregel aktiv (1.6), dann sachlich darunter. */
function coFahrtRm(pk, r){
  const h = coFahrtHeute(); if (!h || !pk || !r || zwfOffenE(h.e) /* F95 */) return null;
  const L = pk.sprache === 'en' ? 1 : 0, e = h.e, sicher = /^R0/.test(r.id) || r.id === 'R1' || r.id === 'R2' || r.id === 'R4p' || !!r.hs;
  if (h.teil) return {kern:CO_FOLGE.teil[L], folge:'', ersetzt:false, teil:true, e};
  const x = S.plan[todayIdx()] || {}, krank = ['sick', 'neck', 'inj'].includes(x.feel) || /^R0/.test(r.id);
  let voll = false; try { if (h.extra) { const wt = xrWeekTss(todayIdx()); voll = wt.planned > 0 && wt.act > 1.1 * wt.planned; } } catch (er) { elog(er); }
  const hs = !h.extra && pk._i.hs && pk._i.hs.id === e.rid ? pk._i.hs : null;
  const key = coFahrtKey(e, {krank, extra:!!h.extra, voll, hs, ruhig:sicher || r.id === 'VL4'});
  if (JSON.stringify(e.rm || null) !== JSON.stringify(key)) { e.rm = key; try { save(); } catch (er) { elog(er); } }
  /* Zusatzfahrt, während die geplante Einheit von heute noch offen ist: Die Nachricht des Tages und die Antworten bleiben, die
     Rückmeldung steht als Zeile darunter (ohne Folge für morgen, der Tag ist noch nicht vorbei; ein Vorschlag wird genannt) */
  const offen = !!h.extra && !!pk.einheit && !pk._i.done; let zv = false; try { zv = key.u === 'Z2' && !!e.prop && paLive(e.prop); } catch (er) { elog(er); }
  return {kern:coFahrtSatz(e, key, L), folge:sicher || (offen && !zv) ? '' : coFahrtFolge(e, key, pk, L), ersetzt:!sicher && !offen, offen, key, e, extra:!!h.extra};
}
/* Zeile im Logbuch an der Fahrt: Urteil ohne Folge (die galt nur am Tag der Fahrt). l: Logbuch-Eintrag, live: Bewertung im Plan */
function coFahrtLb(id, l, live){
  try {
    if (!coOn() || zwfSt(id) === 'frage' /* F95 */) return '';
    const L = lang() === 'en' ? 1 : 0; let e = null, key = null;
    if (live && live.cls && !live.verdict) { e = live; key = live.rm && live.rm.u ? live.rm : {u:coFahrtUrteil(live, {extra:true}), v:0, lob:0}; }
    else if (live && live.verdict) { e = live; key = live.rm && live.rm.u ? live.rm : coFahrtKey(live, {}); }
    else if (l && l.k === 'p' && l.verdict) { e = {verdict:l.verdict, grade:l.grade, score:l.score, dr:l.sm ? (l.am || 0) / l.sm : null, sec:(l.am || 0) * 60, x:{t:l.t}, ...(l.zf === 1 ? {ivz:{}} : l.zf === 2 ? {ivh:1} : {})}; /* älterer Eintrag ohne Schlüssel: Intensität gilt nur als bewertet, wenn die Fahrt Wattdaten hat (sonst „Die Dauer hat gepasst“) */
      let pw = false; try { const ar = [...(S.arch || []), ...(S.man || [])].find(q => q && q.id === id); pw = !!(ar && ar.np > 0); } catch (er) { elog(er); }
      key = l.rm && l.rm.u ? l.rm : {u:coFahrtUrteil(e, {}), v:0, lob:0, ...(pw ? {} : {d:1})}; e.hasP = pw; }
    else if (l && l.k === 'x') { e = {cls:l.cls}; key = l.rm && l.rm.u ? l.rm : {u:coFahrtUrteil(e, {extra:true}), v:0, lob:0}; }
    if (!e || !key) return '';
    const s = coFahrtSatz(e, key, L); return s ? `<span class="flex items-start gap-2"><span aria-hidden="true" style="color:var(--coach);display:flex;flex:none;margin-top:1px">${svgI(CO_IC, 18)}</span><span><b>Caden:</b> <span data-noi18n lang="${L ? 'en' : 'de'}">${esc(s)}</span></span></span>` : '';
  } catch (er) { elog(er); return ''; }
}

/* ---------- Antworten in der Karte (Teil 2) ---------- */
/* Bildstand-Korrektur 3: am normalen Trainingstag „Bin bereit“, „Richtig Bock“, „Heute anpassen“; die Gründe (müde, krank, Zeit,
   Lust, geht nicht) stehen erst nach „Heute anpassen“ unter „Was passt heute nicht?“. Am Ruhetag nur „Gut erholt“ und „Noch müde“. */
const CO_AW_L = {bereit:'Bin bereit', bock:'Richtig Bock', anders:'Heute anpassen', erholt:'Gut erholt', muedeR:'Noch müde', muede:'Bin müde', krank:'Bin krank', zeit:'Wenig Zeit', lust:'Keine Lust', geht:'Geht heute nicht', frei:'Heute frei'};
const CO_AW_FIT = ['bereit', 'bock', 'erholt'];
/* offene Auswahl in der Karte: {d (heute), k:'anders'|'krank'|'zeit'|'lust'|'geht'|'frei'|'erk', von ('anders': über „Heute anpassen“
   geöffnet), min, res (Wenig Zeit), g, sig (Geht heute nicht, Heute frei), w (W11-Hinweise)}. Geschlossen wird mit einem zweiten
   Tipp auf die markierte Kachel, die sie geöffnet hat; „Plan so lassen“ lehnt einen Vorschlag ab. */
let coAw = null, coMehrAuf = false;
/* F51: Kacheln. Alle Antwort- und Regel-Knöpfe der Karte stehen in einem Raster mit gleich breiten Spalten und gleich hohen
   Zeilen (.cokach). Die Spaltenzahl gilt für die ganze Karte (--cokn am Abschnitt): drei, wenn alle Texte hineinpassen, sonst
   zwei oder eine. coKa sammelt beim Aufbau die Texte je Gruppe in coKaL, coCard rechnet daraus mit coKaCols die Spalten. */
let coKaL = [];
function coKaCols(G){
  const all = G.flat().map(l => { try { return trTxt(l); } catch (e) { return l; } }); if (!all.length) return 1;
  const n = Math.max(...G.map(g => g.length)), w = Math.max(...all.map(l => Math.max(...String(l).split(/[\s-]+/).map(q => q.length)))), t = Math.max(...all.map(l => String(l).length));
  /* vier Kacheln in einer Gruppe stehen als 2 × 2, nicht als 3 + 1 */
  return Math.max(1, Math.min(n, G.some(g => g.length === 4) ? 2 : 3, w <= 11 && t <= 22 ? 3 : w <= 18 && t <= 38 ? 2 : 1));
}
/* items: [{h: Knopf, l: sichtbarer Text}]; eng: schließt ohne Abstand an das Raster darüber an */
function coKa(items, o){
  items = (items || []).filter(Boolean); if (!items.length) return ''; o = o || {}; coKaL.push(items.map(q => q.l));
  return `<div class="cokach ${o.eng ? 'mt-2' : 'mt-3'}"${o.id ? ` id="${esc(o.id)}"` : ''}${o.aria ? ` role="group" aria-label="${esc(o.aria)}"` : ''}>${items.map(q => q.h).join('')}</div>`;
}
/* lange Wörter bekommen ein weiches Trennzeichen, damit schmale Kacheln sie an der Silbe und mit Strich trennen statt mitten im Wort */
const coKaTrenn = l => String(l).replace('angeschlagen', 'an\u00adgeschlagen');
/* gewählte Kachel (aria-pressed): Häkchen, Füllung und fette Schrift (app.css), nicht nur die Randfarbe */
const CO_KA_OK = '<path d="M5 12l5 5L20 7"/>';
const coKaBtn = (fn, l, main, extra) => ({l, h:`<button class="${main ? 'btn' : 'ghost'} coaw" ${extra || ''}onclick="${fn}">${/aria-pressed="true"/.test(extra || '') ? `<span class="cochk" aria-hidden="true">${svgI(CO_KA_OK, 16)}</span>` : ''}<span>${coKaTrenn(l)}</span></button>`});
const coAwNow = () => (coAw && coAw.d === iso(0) ? coAw : (coAw = null));
/* Sperrtabelle 2.14: {k: Kacheln der Zeile, alle: Gründe hinter „Heute anpassen“ (Befinden zuerst, dann Zeit, Lust, Verschieben)}.
   Höchstens drei Kacheln. Gibt es keine positive Antwort (z. B. heute schon müde gemeldet), stehen die Gründe direkt in der Zeile.
   Hat die Regel schon einen Vorschlag mit Knopf, entfällt die Zeile in coAwUi (je Karte eine Kachelgruppe). */
function coAwSet(pk, r, fahrt){
  const I = pk._i, e = pk.einheit, x = (S.plan || [])[I.t] || {}, out = {k:[], alle:[], bock:false};
  if (fahrt || I.done) return out; /* 1.7: nach der Fahrt nur die Abfrage an der Bewertung */
  if (r.id === 'R4c' && r.zwf && !r.kn) return out; /* F95: Die Antwort steht im Rennvorschlag */
  if (r.id === 'R0k' && !(r.k >= 1)) return out; /* krank, Tag 0: nur die Krank-Wege im Befinden der Heute-Karte */
  const ride = !!e, mued = x.feel === 'tired' || x.feel === 'heavy';
  /* Tag durch eine übernommene Antwort frei geworden („Heute frei“, „Geht heute nicht“): keine Ruhetag-Kacheln, nur die Bestätigung
     im Kernsatz und „Rückgängig“ (coAwUi) */
  out.undo = !!(I.act && I.act.aw);
  /* nach „Bin müde“ über die Kachel: „Rückgängig“ wie bei den anderen Antworten (nimmt die Anpassung an das Befinden zurück, undo) */
  try { out.undoF = !!e && !I.done && (x.feel === 'tired' || x.feel === 'heavy') && !!x.adapted && !!x.orig && ((coGedAt(iso(0)) || {a:[]}).a || []).includes('muede'); } catch (er) { elog(er); }
  if (!ride) { if (out.undo) return out; if (r.id !== 'R0v' && (!x.feel || mued)) out.k = ['erholt', 'muedeR']; return out; }
  const pos = !x.feel && r.kn3 !== 'well' && r.kn2 !== 'ok' && r.id !== 'R0v';
  let o = [];
  if (/^R0[keg]/.test(r.id)) { if (!e.eventTag) o = ['frei']; }
  else if (r.id === 'R0v' || I.evDay || e.eventTag) o = [];
  else if (I.act && CO_PLAN.includes(I.act.k)) o = [];
  else if (r.kn && (CO_PLAN.includes(r.kn) || r.kn === 'ok')) o = [];
  else if (e.test) o = ['geht'];
  else if (mued) o = [coAwZeiten(x).length ? 'zeit' : null, 'geht'].filter(Boolean);
  else if (e.t === 'com' || x.parts) o = ['lust', 'frei'];
  else if (I.rec) o = [coAwZeiten(x).length ? 'zeit' : null, 'lust', 'frei'].filter(Boolean);
  else o = [coAwZeiten(x).length ? 'zeit' : null, 'lust', 'geht'].filter(Boolean);
  out.alle = [mued ? null : 'muede', 'krank', ...o].filter(Boolean);
  /* „Richtig Bock“: nicht im ruhigen Modus, nicht bei Puls-Hinweis, Morgenwerten, automatischer Entlastung, R6, R7, Wetterwarnung,
     Eventtag, nicht nach einer übernommenen Planänderung (2.14). In Erholungswoche, Tapering, am harten Tag und vor dem
     Fitness-Check nennt der Coach statt eines Angebots, warum heute der Plan reicht. */
  out.bock = pos && coAwFitArt() === 'bock' ? true : pos && !r.calm && !r.hs && !r.auto && !I.hs && !I.evDay && !e.eventTag && !(x.zw && zwrRatHeute()) /* F91: kein „Richtig Bock“, solange die App vom Zwift-Rennen abrät */ && !I.act && !I.xAd && ['OK', 'R5a', 'R5f', 'R10a', 'TP', 'R9'].includes(r.id);
  out.k = pos ? ['bereit', out.bock ? 'bock' : null, 'anders'].filter(Boolean) : out.alle.length <= 3 ? out.alle.slice() : ['anders'];
  return out;
}
/* 2.6: höchstens drei Stufen aus 30/45/60/90, mindestens 20 Min. und mindestens 10 Min. unter der geplanten Dauer */
function coAwZeiten(x){ return x && x.m > 0 && x.t !== 'test' && x.t !== 'com' && !x.parts ? [30, 45, 60, 90].filter(m => m >= 20 && m <= x.m - 10).slice(-3) : []; }
/* gewählte positive Antwort von heute: '' | 'bereit' | 'bock' | 'erholt' („Fit und motiviert“ aus dem Befinden zählt als „Richtig Bock“, am Ruhetag als „Gut erholt“) */
function coAwFitArt(){
  if (!coFitHeute()) return ''; const x = (S.plan || [])[todayIdx()] || {}, a = S.coach.fitArt;
  if (x.feel) return '';
  return !(x.m > 0) ? 'erholt' : a === 'bereit' ? 'bereit' : 'bock';
}
function coAwBtn(k, main, set){
  const a = coAwNow(), x = (S.plan || [])[todayIdx()] || {};
  const auf = !!a && (a.k === k || (k === 'anders' && a.von === 'anders'));
  const st = CO_AW_FIT.includes(k) ? `aria-pressed="${coAwFitArt() === k}" ` : k === 'muedeR' ? `aria-pressed="${x.feel === 'tired' || x.feel === 'heavy'}" ` : k === 'muede' ? '' : `aria-expanded="${auf}" `;
  return coKaBtn(`coAwTip('${ja(k)}')`, CO_AW_L[k], main, `data-aw="${esc(k)}" ${st}`);
}
function coAwTip(k){
  const t = todayIdx(), d = iso(0); coMsg = '';
  /* positive Antwort: speichert wie „Fit und motiviert“ (coFitMark, Plan bleibt); ein zweiter Tipp nimmt sie zurück */
  if (CO_AW_FIT.includes(k)) { coAw = null; if (coAwFitArt() === k) return coFitUndo(); const x = S.plan[t] || {}; if (k === 'erholt' && (x.feel === 'tired' || x.feel === 'heavy')) { try { undo(t); } catch (e) { elog(e); } } /* „Noch müde“ von heute zurücknehmen */ coGedAw(k); return coFitMark(t, k === 'bock' ? '' : k); }
  if (k === 'muede' || k === 'muedeR') { coAw = null; const x = S.plan[t] || {}; if (k === 'muedeR' && (x.feel === 'tired' || x.feel === 'heavy')) { try { undo(t); } catch (e) { elog(e); render(); } return; } coGedAw('muede'); return coAwFeel('tired'); }
  /* zweiter Tipp auf die markierte Kachel schließt die Auswahl, auch aus einem Unterschritt heraus */
  const auf = coAwNow(), von = auf && (auf.k === 'anders' || auf.von === 'anders') ? 'anders' : '';
  if (auf && (auf.k === k || (k === 'anders' && von))) { coAw = null; return render(); }
  coAw = {d, k, von};
  if (k === 'geht' || k === 'frei') {
    let g = null, w = null; try { const pk = coPack(); g = coAwGeht(pk, coRule(pk), k === 'frei'); if (g) w = coAwW11(g.art === 'verl' || g.art === 'tausch' ? 'verschieben' : 'tag_frei'); } catch (e) { elog(e); }
    if (!g) { coAw = null; coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
    coAw = {d, k, von, g, sig:coAwGehtSig(g), w};
  }
  if (k === 'lust') { coGedAw('lust'); try { coLustTip(); coAw.w = coAwW11('kuerzen'); } catch (e) { elog(e); } }
  else if (k !== 'anders') coGedAw(k);
  if (k !== 'anders') { try { save(); } catch (e) { elog(e); } }
  render();
}
/* Befinden aus der Karte: müde und platt über die vorhandene Ursachenfrage (2.0a), die übrigen Stufen direkt (feelDay mit eigenem Schnappschuss) */
function coAwFeel(lv){
  const t = todayIdx(); coAw = null;
  if (lv === 'tired' || lv === 'heavy') {
    heroTab = 'feel'; feelAskWhy(t, lv);
    if (!document.querySelector('.feelb button[onclick^="feelDayWhy(' + t + ',"]')) { feelAsk = null; try { feelDay(t, lv); } catch (e) { elog(e); render(); } return; } /* kein Tageskasten (z. B. Ruhetag): direkt eintragen */
    try { dykFocus(null, '.feelb'); } catch (e) { elog(e); } return;
  }
  try { feelDay(t, lv); } catch (e) { elog(e); render(); }
}
function coAwAlle(){ coAw = null; heroTab = 'feel'; feelAsk = null; render(); try { dykFocus(null, '.feelb'); } catch (e) { elog(e); } }
function coAwZu(){ coAw = null; render(); }
/* „Wenig Zeit heute“: Prüfung wie beim Wunsch „kürzen“ (W6, coWuPruef), aber lokal und ohne KI; geändert wird erst mit „Übernehmen“ */
function coAwZeitRes(min){ return coWuPruef({aktion:'kuerzen', tag:'diese:' + CO_WD[todayIdx()], nach:'keiner', minuten:min, grund:''}, {ohneGegen:true}); }
/* Teil 6 (2.7): Long Ride um mehr als ein Viertel kürzer: zuerst Verlegen oder Tauschen vorschlagen, wenn „Geht heute nicht“
   (coAwGeht) einen Tag findet, der alle Grenzen hält; „Trotzdem kürzen“ führt zum Kürzungs-Vorschlag */
function coAwZeit(min){
  let res = null, g = null; try { res = coAwZeitRes(min); } catch (e) { elog(e); }
  try { const x = (S.plan || [])[todayIdx()] || {}; if (res && res.ok && x.t === 'long' && min < .75 * x.m) { const pk = coPack(), q = coAwGeht(pk, coRule(pk), false); if (q && (q.art === 'verl' || q.art === 'tausch')) g = q; } } catch (e) { elog(e); g = null; }
  coAw = {d:iso(0), k:'zeit', von:(coAwNow() || {}).von || '', min, res, ...(g ? {g, sig:coAwGehtSig(g), w:coAwW11('verschieben')} : {})}; render();
}
function coAwZeitKurz(){ const a = coAwNow(); if (!a || a.k !== 'zeit') return; coAw = {d:a.d, k:'zeit', von:a.von || '', min:a.min, res:a.res}; render(); }
/* „Übernehmen“ am Verlegen-Vorschlag: derselbe Weg wie „Geht heute nicht“ (neu geprüft, Schnappschuss, Rückgängig) */
function coAwZeitVerl(){ const a = coAwNow(); if (!a || a.k !== 'zeit' || !a.g) return; coAw = {d:a.d, k:'geht', von:a.von || '', g:a.g, sig:a.sig, w:a.w}; coAwGehtJa(); }
function coAwZeitNeu(){ coAw = {d:iso(0), k:'zeit', von:(coAwNow() || {}).von || ''}; render(); }
/* W11 (2.0, 2.12): übernommene Antworten zählen wie übernommene Wünsche (S.coach.wu.acc); die lokale Prüfung selbst zählt nicht
   zu den Fragen der Woche (n, r zählt nur coWuSend). Hinweise bei vielen Entlastungen kommen aus coWuW11 (höchstens einmal je Woche). */
function coAwW11(akt, o){ try { const w = coWuW11([dstr(todayIdx())], akt, o); return {hin:w.hin || [], r6:w.r6 || {}}; } catch (e) { elog(e); return {hin:[], r6:{}}; } }
function coAwAcc(akt, h, o){
  try { const T = coWuTag(), w = (o && o.w) || {}; T.acc = [...T.acc, {d:iso(0), z:(o && o.z) || [dstr(todayIdx())], e:CO_WU_ENTL.includes(akt) ? 1 : 0, h:h ? 1 : 0, a:akt}].slice(-20);
    if (w.r6) { if (w.r6.a) T.hw.a = w.r6.a; if (w.r6.b) T.hw.b = w.r6.b; } } catch (e) { elog(e); }
}
function coAwZeitJa(){
  const a = coAwNow(); if (!a || a.k !== 'zeit' || !a.res || !a.res.ok) return;
  let now = null; try { now = coAwZeitRes(a.min); } catch (e) { elog(e); }
  if (!now || !now.ok || now.sig !== a.res.sig || !now.ex || now.ex.k !== 'cut') { coAw = null; coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); } /* W12 */
  /* dieselbe Sperre wie bei „Keine Lust“ und „Geht heute nicht“: nicht nach erledigter Einheit, nicht nach einer Planänderung von heute */
  const t = todayIdx(); let pk = null; try { pk = coPack(); } catch (e) { elog(e); }
  if (!pk || now.ex.i !== t || S.done[t] || (S.actual && S.actual[t]) || (pk._i.act && CO_PLAN.includes(pk._i.act.k))) { coAw = null; coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  const ex = now.ex; S.coach = S.coach || {};
  const ch = coRun('Antwort an den Coach: Wenig Zeit heute', () => { S.plan[ex.i] = {...ex.y, coSrc:1}; note(`${DAYS[ex.i]} gekürzt`, `Heute kürzer: Die Einheit dauert jetzt ${mm(ex.y.m)} Nachholen musst du nichts.`, -1); save(); });
  if (ch) { S.coach.act = {d:iso(0), r:'AW', k:'easy', aw:'zeit'}; coAwAcc('kuerzen', now.hw, {w:now}); coGedAw('zeit+'); }
  coAw = null; save(); render();
}
/* ---------- „Keine Lust“: Häufigkeit (2.4, 2.5, E3) ----------
   Gezählt werden die Tage, an denen die Kachel getippt wurde (auch ohne Übernahme), aus dem Gedächtnis. Die Angabe zählt nie als
   Überlastungszeichen (ovlSignals, R2) und löst nie eine automatische Entlastung aus; sie bleibt im Gerät.
   S.coach.lustH = {a, b}: Tag, an dem der Hinweis 2.4 (zweimal in 7 Tagen) bzw. 2.5 (an 3 von 14 Tagen) zuletzt kam, je höchstens
   einmal in 7 Tagen; am Tag selbst bleibt er stehen. */
const CO_LUST = {
  a:['Zweimal wenig Lust in den letzten sieben Tagen. Wenn es am Plan liegt: Zeitbudget oder Trainingstage anpassen.', "Low motivation twice in the last seven days. If it's the plan: adjust your time budget or training days."],
  b:['Anhaltend wenig Lust ist oft ein Zeichen für zu viel Belastung oder zu wenig Erholung. Eine Erholungswoche oder ein kleineres Zeitbudget kann helfen.', 'Lasting low motivation often signals too much load or too little recovery. A recovery week or a smaller time budget can help.'],
  arzt:['Fehlt dir auch im Alltag der Antrieb und hält das an, sprich mit deiner Ärztin oder deinem Arzt.', 'If you also lack drive in everyday life and it lasts, talk to your doctor.'],
  key:['In dieser Woche ist bereits ein Long Ride oder Intervalltraining kleiner. Wenn es für dich passt, spar lieber an einem lockeren Tag. Du entscheidest.', 'A long ride or interval session is already smaller this week. If it works for you, rather cut back on an easy day. Your call.'],
  frei:['Ein freier Tag kostet keine Form.', 'A day off costs no fitness.']};
function coLustTip(){
  S.coach = S.coach || {}; const c = S.coach, d = iso(0), h = c.lustH && typeof c.lustH === 'object' ? {a:c.lustH.a, b:c.lustH.b} : {}, alt = v => !(typeof v === 'string' && v > iso(-7) && v <= d);
  const n7 = coGedN('lust', 7), n14 = coGedN('lust', 14);
  if (n14 >= 3 && (h.b === d || alt(h.b))) h.b = d;
  else if (n7 >= 2 && h.b !== d && (h.a === d || alt(h.a))) h.a = d;
  c.lustH = h;
}
/* '' | 'a' (2.4) | 'b' (2.5) | 'b5' (2.5 mit dem Satz zum Arztgespräch, E3) */
function coLustHin(){ const h = (S.coach && S.coach.lustH) || {}, d = iso(0); return h.b === d ? (coGedN('lust', 14) >= 5 ? 'b5' : 'b') : h.a === d ? 'a' : ''; }
/* 2.5: „Erholungswoche einlegen“ nur unter den Bedingungen von R2 und A10 (ab 14 Datentagen, nicht im Tapering oder am Eventtag,
   keine Erholungswoche laufend oder schon geplant, nicht nach Krankheit, Plan hat noch eine Woche) */
function coLustRecwOk(pk){
  try { const I = pk._i, p = S.p; return pk.datentage >= 14 && !I.taper && !I.evDay && !I.rec && !I.ill.lv && !I.ill.inj && S.wk + 1 <= coWuTot() && !(p.recW || []).includes(S.wk + 1) && !recWk(p, S.wk + 1) && !impKrank7() && !(I.act && CO_PLAN.includes(I.act.k)); } catch (e) { elog(e); return false; }
}
function coLustRecw(){
  const a = coAwNow(); let pk = null; try { pk = coPack(); } catch (e) { elog(e); }
  if (!a || a.k !== 'lust' || !pk || !coLustHin().startsWith('b') || !coLustRecwOk(pk)) { coAw = null; coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  S.coach = S.coach || {};
  const ch = coRun('Antwort an den Coach: Keine Lust', () => addRecW());
  if (ch) { S.coach.act = {d:iso(0), r:'AW', k:'recw'}; coAwAcc('erholungswoche', 0, {z:[]}); coGedAw('recw+'); }
  coAw = null; save(); render();
}
/* in dieser Planwoche vor heute schon eine Schlüsseleinheit (Long Ride, Intervalle) nach „Keine Lust“ verkleinert (2.4) */
function coLustKeyWoche(){ try { const a = dstr(0), b = iso(0); return coGed().some(g => g.d >= a && g.d < b && g.a.includes('lustK+')); } catch (e) { elog(e); return false; } }
const coLustKey = x => !!x && x.m > 0 && (x.t === 'long' || HARD.includes(x.t));
/* „Keine Lust“: kleinste sinnvolle Einheit je Tagestyp (2.2). {y (neue Einheit), was:[de, en], rollen (zweite Wahl, E1 = c), frei, text} */
function coAwMini(x, pk){
  const I = pk._i, r5 = m => Math.round(m / 5) * 5;
  if (!x || !(x.m > 0)) return null;
  if (x.t === 'com' || x.parts) return {text:['Fahr den Weg ganz locker. Geht es gar nicht, schalte den Tag in der Woche in der Zeile „Pendeln“ aus.', 'Ride the commute really easy. If that is too much, turn it off in the “Commute” row in the week view.']};
  if (x.t === 'test') return {text:['Ein Fitness-Check ohne Antrieb fällt zu niedrig aus. Verschieb ihn lieber.', 'A fitness check without drive comes out too low. Better move it.'], mv:true};
  if (I.taper) return {text:['Die Einheiten sind schon kurz.', 'The sessions are already short.']};
  if (x.t === 'rec') { const m = Math.min(20, x.m); return {y:m < x.m ? {...x, m, n:x.n + ' (kurz)', st:`${m} Min. im kleinen Gang, ganz locker.`} : null, frei:true, gleich:true}; }
  if (I.rec) { const m = Math.min(30, x.m); return {y:m < x.m ? {...D('base', 'Grundlage Z2 (kurz)', m, 56, 70, '90 U/min', `${m} Min. locker in Zone 2.`, '')} : null, frei:true, gleich:true}; }
  if (x.iv && HARD.includes(x.t)) {
    const v = {...x.iv}; let ok = false;
    if (Array.isArray(v.seq)) { const k = Math.max(2, Math.ceil(v.seq.length / 2)); if (k < v.seq.length) { v.seq = v.seq.slice(0, k); ok = true; } }
    else if ((v.sets || 1) > 1) { v.sets = Math.max(1, Math.ceil(v.sets / 2)); ok = v.sets < x.iv.sets; }
    else { const k = Math.max(2, Math.ceil(v.reps / 2)); if (k < v.reps) { v.reps = k; ok = true; } }
    if (!ok) return {rollen:true, frei:true, text:['Die Einheit ist schon klein.', 'The session is already small.']};
    v.wu = Math.max(10, v.wu || 0); v.cd = Math.max(5, v.cd || 0); const m = v.wu + ivCore(v) + v.cd;
    return {y:{...x, iv:v, m, n:v.seq || (x.iv.sets || 1) > 1 ? x.n + ' (halb)' : x.n.replace(/(\d+)\s*×\s*(\d+)/, v.reps + '×$2'), st:ivTxt(v) + '. Heute die halbe Zahl, Leistung und Pausen wie geplant.'}, rollen:true, frei:false};
  }
  if (x.t === 'long') { const m = r5(Math.max(60, Math.min(90, x.m / 2))); return m < x.m ? {y:{...D('base', 'Grundlage Z2', m, 56, 72, '90 U/min', `${mm(m)} locker in Zone 2, ohne Rampen und Intervalle.`, ''), ks:'long'}} : null; } /* ks: war eine Schlüsseleinheit (Konstanz zählt sie nicht als gefahren) */
  const m = r5(Math.max(30, Math.min(60, x.m / 2))); return m < x.m ? {y:{...wkAblWeg(x), m, hi:Math.min(x.hi || 70, 70), iv:null, n:wkAblWeg(x).n + ' (kurz)', st:`${mm(m)} locker in Zone 2.`}} : {frei:true, text:['Die Einheit ist schon kurz.', 'The session is already short.']};
}
function coAwLustJa(wie){
  const a = coAwNow(); if (!a || a.k !== 'lust') return; const t = todayIdx(), x = S.plan[t]; let pk = null, mi = null;
  try { pk = coPack(); mi = coAwMini(x, pk); } catch (e) { elog(e); }
  if (!pk || !mi || x.adapted || S.done[t] || (S.actual && S.actual[t]) || (pk._i.act && CO_PLAN.includes(pk._i.act.k))) { coAw = null; coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  S.coach = S.coach || {};
  const why = 'Antwort an den Coach: Keine Lust';
  if (wie === 'frei') coRun(why, () => { blockDay(t, true); if (x.t !== 'com') coAwWeg(t, x.n); save(); });
  else if (wie === 'rollen') coRun(why, () => { S.plan[t] = {...D('base', 'Locker rollen', Math.max(30, Math.min(45, x.m)), 50, 65, '90 U/min', 'Ganz locker rollen, so wie es sich gut anfühlt.', 'Die harte Einheit musst du nicht nachholen.'), adapted:true, orig:x, coSrc:1}; note(`${DAYS[t]}: locker rollen`, 'Auf deine Antwort hin steht heute nur lockeres Rollen im Plan. Nachholen ist nicht nötig.', t); save(); });
  else if (mi.y) coRun(why, () => { S.plan[t] = {...mi.y, adapted:true, orig:x, coSrc:1}; note(`${DAYS[t]}: kleinere Einheit`, `Auf deine Antwort hin steht heute „${mi.y.n}“ (${mm(mi.y.m)}) im Plan. Nachholen ist nicht nötig.`, t); save(); });
  else return;
  S.coach.act = {d:iso(0), r:'AW', k:wie === 'frei' ? 'rest' : 'easy', aw:wie === 'frei' ? 'frei' : 'lust'};
  coAwAcc(wie === 'frei' ? 'tag_frei' : wie === 'rollen' ? 'locker' : 'kuerzen', coWuH2(x) && !coWuH2(S.plan[t]), {w:a.w});
  coGedAw('lust+'); if (wie !== 'frei' && coLustKey(x)) coGedAw('lustK+');
  coAw = null; save(); render();
}
/* ---------- „Geht heute nicht“ und „Heute frei“ (2.9 bis 2.11) ----------
   Ergebnis {art, j, due}: 'tausch' (die Einheit rückt an Tag j an die Stelle einer lockeren Einheit, die entfällt; heute wird frei,
   Ruhetage bleiben), 'verl' (auf den freien, verfügbaren Tag j), 'frei' (entfällt diese Woche), 'check' (der Fitness-Check
   entfällt nie stillschweigend: Die App plant ihn ab due neu ein, coWuCheckAb). Rang 2.10: Fitness-Check, Long Ride, VO2max,
   Schwelle, Sweet Spot, Grundlage, Rekom; eine Einheit verdrängt nur eine lockere mit niedrigerem Rang, Tausch geht vor Verlegen.
   Entfällt statt verlegen (2.11): Rekom und Pendeln; schon einmal verlegt; ruhiger Modus oder Puls-Hinweis; Erholungswoche; im
   Tapering nur der Tausch; kein Tag, der alle Grenzen hält (coWuGrenz: W2 bis W9, R8), ohne Hinweis ist (coWuHin: letzter Ruhetag,
   Wetter), verfügbar ist und genug Zeit hat; heute schon ein Umbau (W11). Geändert wird erst mit „Übernehmen“. */
const CO_GEHT_RANG = ['test', 'long', 'vo2', 'thr', 'sst', 'base', 'rec'];
function coAwGeht(pk, r, nurFrei){
  const t = todayIdx(), x = (S.plan || [])[t], I = pk._i, p = S.p; if (!x || !(x.m > 0) || x.t === 'rest' || !p) return null;
  const frei = () => x.t === 'test' ? {art:'check', due:coWuCheckAb()} : {art:'frei'};
  const rg = q => { const k = CO_GEHT_RANG.indexOf(q ? q.t : ''); return k < 0 ? 99 : k; };
  const ruhig = !r || /^R0/.test(r.id) || ['VL4', 'R1', 'R2'].includes(r.id) || !!r.hs || !!I.hs;
  if (nurFrei || x.t === 'rec' || x.t === 'com' || x.parts || x.moved || x.from != null || ruhig || I.rec || rg(x) > 90) return frei();
  const W = coWuWochen()[0], B = W.P, ds = i => coWuDs(W, i);
  const pruef = (j, mode) => {
    try {
      if (coWuDone(W, j) || coWuFix(W, j) || !(p.avail || [])[j] || capOf(p, j) < x.m) return false;
      const P = mvSimP(B, t, j, mode); if (mode === 'swap') P[t] = {...REST, n:'Tag gesperrt', blocked:true};
      if (x.t === 'test' && j > 0 && j - 1 !== t && coWuHart(P[j - 1])) return false; /* Fitness-Check nur nach einem lockeren oder freien Tag */
      return !coWuGrenz(W, P, B) && !coWuHin(W, P, B, j).length && !coWuW11([ds(t), ds(j)], 'verschieben', {W, P}).block;
    } catch (e) { elog(e); return false; }
  };
  const J = [0, 1, 2, 3, 4, 5, 6].filter(j => j > t);
  for (const j of J) { const y = B[j]; if (paRide(y) && ['base', 'rec'].includes(y.t) && !y.parts && !y.adapted && !y.moved && y.from == null && rg(x) < rg(y) && pruef(j, 'swap')) return {art:'tausch', j}; }
  if (!I.taper) for (const j of J) { if (freeDay(j) && pruef(j, 'move')) return {art:'verl', j}; }
  return frei();
}
/* Protokolltext von blockDay („… gesperrt“) durch den Satz der Antwort ersetzen: Die Einheit entfällt, nachholen ist nicht nötig */
function coAwWeg(t, n){ const l = S.log[0]; if (l && l.title === `${DAYS[t]} gesperrt`) l.text = `„${n}“ entfällt diese Woche. Nachholen ist nicht nötig, eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht.`; }
const coAwGehtSig = g => JSON.stringify([g.art, g.j == null ? null : g.j, g.due || '', (S.plan || []).map(paSig)]);
function coAwGehtFrei(){ const a = coAwNow(); if (!a || a.k !== 'geht') return; let g = null; try { const pk = coPack(); g = coAwGeht(pk, coRule(pk), true); } catch (e) { elog(e); } if (!g) { coAw = null; return render(); } coAw = {...a, g, sig:coAwGehtSig(g), w:coAwW11('tag_frei')}; render(); }
function coAwGehtJa(){
  const a = coAwNow(); if (!a || (a.k !== 'geht' && a.k !== 'frei') || !a.g) return; const t = todayIdx(), x = S.plan[t]; let pk = null, g = null;
  try { pk = coPack(); g = coAwGeht(pk, coRule(pk), a.g.art === 'frei' || a.g.art === 'check'); } catch (e) { elog(e); }
  if (!pk || !g || coAwGehtSig(g) !== a.sig || S.done[t] || (S.actual && S.actual[t]) || (pk._i.act && CO_PLAN.includes(pk._i.act.k))) { coAw = null; coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); } /* W12 */
  S.coach = S.coach || {}; const mv = g.art === 'verl' || g.art === 'tausch', y = g.art === 'tausch' ? S.plan[g.j] : null, why = 'Antwort an den Coach: ' + CO_AW_L[a.k === 'frei' ? 'frei' : 'geht'];
  const weg = n => coAwWeg(t, n);
  const ch = coRun(why, () => {
    if (mv) { mvAsk = {i:t, j:g.j, w:S.wk, mode:g.art === 'tausch' ? 'swap' : 'move'}; mvDo(false); if (y) { blockDay(t, true); weg(y.n); } }
    else { blockDay(t, true); if (g.art === 'check' && S.p) { S.p.testDue = {from:g.due, w:S.wk}; if (S.d) S.d.testDue = S.p.testDue; const l = S.log[0]; if (l && l.title === `${DAYS[t]} gesperrt`) l.text = coWuCheckTxt(g.due); } else if (x.t !== 'com') weg(x.n); }
    save();
  });
  if (ch) {
    S.coach.act = {d:iso(0), r:'AW', k:mv ? 'mv' : 'rest', aw:a.k === 'frei' ? 'frei' : 'geht', ...(mv ? {j:g.j} : {})};
    if (mv) coAwAcc('verschieben', 0, {z:[dstr(t), dstr(g.j)], w:a.w}); else coAwAcc('tag_frei', coWuH2(x), {w:a.w});
    if (y) coAwAcc('tag_frei', 0, {});
    coGedAw((a.k === 'frei' ? 'frei' : 'geht') + '+');
  }
  coAw = null; save(); render();
}
/* Auswahl unter der Kachelzeile. Kein „Doch nicht“: Die markierte Kachel darüber schließt mit einem zweiten Tipp. Wo ein
   Vorschlag mit „Übernehmen“ steht, lehnt „Plan so lassen“ ihn ab (2.0). */
function coAwPanel(pk, set){
  const a = coAwNow(); if (!a) return '';
  const L = pk.sprache === 'en' ? 1 : 0, Lc = L ? 'en' : 'de', t = pk._i.t, x = S.plan[t] || {};
  const b = (fn, l, main) => coKaBtn(fn, l, main), ka = items => coKa(items);
  /* ohne Rahmen und seitlichen Abstand, damit die Kacheln der Auswahl genauso breit sind wie die der Zeile darüber */
  const lassen = b('coAwZu()', 'Plan so lassen', false), box = inner => `<div class="mt-3 pt-3" id="fx-coaw" style="border-top:1px solid var(--line)">${inner}</div>`;
  const tn = s => s ? String(s).replace(/(\d)\s*×\s*(\d)/g, '$1 × $2') : s, qq = s => L ? '“' + s + '”' : '„' + s + '“', tit = s => qq(tn(coTr(s, Lc))), dau = m => L ? (m >= 60 && m % 60 === 0 ? m / 60 + ' h' : m + ' min') : mm(m);
  const fo = (k, l, s) => `<button class="feelo" style="min-height:44px" onclick="${k}"><b>${l}</b>${s ? `<span>${s}</span>` : ''}</button>`;
  const zw = (txt, cls) => txt ? `<p class="${cls || 'mt-1 text-sm'}" data-noi18n lang="${Lc}">${esc(txt)}</p>` : '';
  const vor = txt => `<p class="text-sm" data-noi18n lang="${Lc}"><b>${L ? 'Suggestion:' : 'Vorschlag:'}</b> ${esc(txt)}</p>`;
  const statt = y => L ? `${tit(y.n)} (${dau(y.m)}) instead of ${tit(x.n)} (${dau(x.m)}).` : `${tit(y.n)} (${dau(y.m)}) statt ${tit(x.n)} (${dau(x.m)}).`;
  /* W11: Hinweis bei vielen Entlastungen (höchstens einmal je Woche), ohne Vorwurf */
  const w11 = w => ((w && w.hin) || []).map(h => `<p class="mt-1 text-sm" style="color:var(--mute)">${esc(h)}</p>`).join('');
  const nn = '<p class="mt-1 text-sm" style="color:var(--mute)">Nachholen musst du nichts.</p>';
  if (a.k === 'krank') {
    const F = FEELS.filter(f => ['neck', 'sick', 'inj'].includes(f[0]));
    return box(`<p class="text-sm font-semibold">Was trifft es am besten?</p><div class="mt-2 grid gap-2" style="grid-auto-rows:1fr">${F.map(f => fo(`coAwFeel('${ja(f[0])}')`, f[1], f[2])).join('')}</div>
      <div class="colinks mt-1"><button class="colink" onclick="coAwAlle()">Alle Stufen</button></div>`);
  }
  /* „Noch angeschlagen“ bei einer Erkältung von gestern, Einheit heute noch nicht angepasst: erst der Vorschlag, dann „Übernehmen“ (2.0) */
  if (a.k === 'erk') {
    let y = null; try { y = feelPlan(x.adapted && x.orig ? x.orig : x, 'neck'); } catch (er) { elog(er); }
    return box(`${vor(y && y.n && x.n ? statt(y) : L ? 'Ride only easy and shorter today.' : 'Heute nur locker und kürzer fahren.')}${nn}
      ${ka([b("coIllErk('ja')", 'Übernehmen', true), b("coIllErk('nein')", 'Plan so lassen', false)])}`);
  }
  if (a.k === 'anders') return box(`<p class="text-sm font-semibold">Was passt heute nicht?</p>${ka((set.alle || []).map(k => coAwBtn(k, false)))}`);
  if (a.k === 'zeit' && !a.min) return box(`<p class="text-sm font-semibold">Wie viel Zeit hast du heute?</p>${ka(coAwZeiten(x).map(m => b(`coAwZeit(${m})`, `${m} Min.`, false)))}`);
  if (a.k === 'zeit') {
    const r = a.res;
    if (!r || !r.ok || !r.ex || !r.ex.y) return box(`<p class="text-sm font-semibold">Das ändere ich so nicht</p><p class="mt-1 text-sm">${esc((r && r.grund) || 'Für diese Zeit gibt es keinen passenden Vorschlag.')}</p>${ka([b('coAwZeitNeu()', 'Andere Zeit', false)])}`);
    if (a.g) {
      const g = a.g, yT = g.art === 'tausch' ? S.plan[g.j] : null, tag = coTr(DAYS[g.j], Lc);
      const kopf = L ? `There is not enough time for the long ride today. Suggestion: move it to ${tag}.` : `Für den Long Ride reicht die Zeit heute nicht. Vorschlag: auf ${tag} legen.`;
      const sub = (L ? 'Today becomes a day off. ' : 'Heute wird frei. ') + (yT ? (L ? `${tit(yT.n)} is dropped this week. No need to make it up.` : `${tit(yT.n)} entfällt diese Woche. Nachholen musst du nichts.`) : (L ? 'The rest of the week stays as it is.' : 'Der Rest der Woche bleibt, wie er ist.'));
      return box(`<p class="text-sm" id="fx-coawlr" data-noi18n lang="${Lc}">${esc(kopf)}</p><p class="mt-1 text-sm" style="color:var(--mute)" data-noi18n lang="${Lc}">${esc(sub)}</p>${w11(a.w)}
        ${ka([b('coAwZeitVerl()', 'Übernehmen', true), b('coAwZeitKurz()', 'Trotzdem kürzen', false), lassen])}`);
    }
    const y = r.ex.y;
    return box(`${vor(statt(y))}
      <p class="mt-1 text-sm" style="color:var(--mute)">${y.iv && x.iv ? '<span>Leistung und Pausen bleiben, wie sie sind.</span> ' : y.t === x.t ? '<span>Die Zone bleibt, wie sie ist.</span> ' : ''}<span>Nachholen musst du nichts.</span></p>${w11(r)}
      ${ka([b('coAwZeitJa()', 'Übernehmen', true), b('coAwZeitNeu()', 'Andere Zeit', false), lassen])}`);
  }
  if (a.k === 'lust') {
    let mi = null, n7 = 0, recw = false; const hin = coLustHin();
    try { mi = coAwMini(x, pk); n7 = coGedN('lust', 7); recw = hin.startsWith('b') && coLustRecwOk(pk); } catch (er) { elog(er); }
    const hinH = (hin === 'a' ? zw(CO_LUST.a[L], 'mt-2 text-sm') : hin ? zw(CO_LUST.b[L], 'mt-2 text-sm') + (hin === 'b5' ? zw(CO_LUST.arzt[L]) : '') : '') + w11(a.w);
    const rk = recw ? b('coLustRecw()', CO_KN.recw, false) : null;
    if (!mi) return box(`<p class="text-sm">Die Einheit ist schon kurz.</p>${hinH}${ka([rk])}`);
    /* 2.3: bei der zweiten Antwort in 7 Tagen ist ein freier Tag ausdrücklich in Ordnung */
    if (n7 >= 2 && (mi.y || mi.rollen) && !mi.frei) mi = {...mi, frei:true};
    const key = mi.y && coLustKey(x) && coLustKeyWoche() ? zw(CO_LUST.key[L]) : '';
    const kopf = mi.y ? vor(statt(mi.y)) : '';
    const text = mi.text ? zw(mi.text[L], (kopf ? 'mt-1 ' : '') + 'text-sm') : '';
    const zehn = mi.y ? zw(L ? 'Start and decide after 10 minutes. Stopping then is fine.' : 'Fahr los und entscheide nach 10 Minuten. Hörst du dann auf, ist das in Ordnung.') : '';
    const frei = mi.frei ? `<p class="mt-1 text-sm" style="color:var(--mute)" data-noi18n lang="${Lc}">${CO_LUST.frei[L]}</p>` : '';
    const kn = [mi.y ? b("coAwLustJa('mini')", 'Übernehmen', true) : null, mi.rollen ? b("coAwLustJa('rollen')", 'Nur locker rollen', false) : null, mi.frei ? b("coAwLustJa('frei')", 'Heute frei', !mi.y && !!mi.gleich) : null, mi.mv ? b("coAwTip('geht')", 'Fitness-Check verschieben', true) : null, rk];
    return box(`${kopf}${text}${zehn}${key}${frei}${hinH}${ka([...kn, kn.some(Boolean) && (mi.y || mi.rollen || mi.frei) ? lassen : null])}`);
  }
  if (a.k === 'geht' || a.k === 'frei') {
    const g = a.g; if (!g) return '';
    const entf = n => L ? `${tit(n)} is dropped this week. No need to make it up, a single session hardly matters in the overall plan.` : `${tit(n)} entfällt diese Woche. Nachholen ist nicht nötig, eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht.`;
    if (g.art === 'verl' || g.art === 'tausch') {
      const y = g.art === 'tausch' ? S.plan[g.j] : null, tag = coTr(DAYS[g.j], Lc);
      const kopf = L ? `${tit(x.n)} (${dau(x.m)}) on ${tag}${y ? ` instead of ${tit(y.n)}` : ''}. Today becomes a day off.` : `${tit(x.n)} (${dau(x.m)}) am ${tag}${y ? ` statt ${tit(y.n)}` : ''}. Heute wird frei.`;
      const sub = y ? (L ? `${tit(y.n)} is dropped this week. No need to make it up.` : `${tit(y.n)} entfällt diese Woche. Nachholen musst du nichts.`) : (L ? 'The rest of the week stays as it is.' : 'Der Rest der Woche bleibt, wie er ist.');
      return box(`${vor(kopf)}<p class="mt-1 text-sm" style="color:var(--mute)" data-noi18n lang="${Lc}">${esc(sub)}</p>${w11(a.w)}
        ${ka([b('coAwGehtJa()', 'Übernehmen', true), b('coAwGehtFrei()', 'Heute frei', false), lassen])}`);
    }
    const txt = g.art === 'check' ? `<p class="text-sm">${esc(coWuCheckTxt(g.due))}</p>` : x.t === 'com' ? `<p class="text-sm" data-noi18n lang="${Lc}">${L ? 'The commute is dropped today. No need to make it up.' : 'Das Pendeln entfällt heute. Nachholen musst du nichts.'}</p>` : `<p class="text-sm" data-noi18n lang="${Lc}">${esc(x.n ? entf(x.n) : '')}</p>`;
    return box(`${txt}${g.art === 'check' ? '' : `<p class="mt-1 text-sm" style="color:var(--mute)" data-noi18n lang="${Lc}">${CO_LUST.frei[L]}</p>`}${w11(a.w)}
      ${ka([b('coAwGehtJa()', 'Übernehmen', true), lassen])}`);
  }
  return '';
}
/* „Rückgängig“ nach einer übernommenen Antwort, die den Tag frei gemacht hat: der Schnappschuss von coRun (bkUndo), solange er
   der letzte ist und kein Befinden danach eingetragen wurde (zu, F44 R13) */
const coAwUndoOk = () => { try { return !!bkUndo && !bkUndo.zu && /^Antwort an den Coach: /.test(bkUndo.why || ''); } catch (e) { elog(e); return false; } };
function coAwUndo(){ coAw = null; coMsg = ''; if (!coAwUndoOk()) return render(); bkUndoGo(); }
/* Schnappschuss der Antwort von heute liegt noch in der Datensicherung (Einstellungen → Pläne und Sicherung, Liste „Automatische Sicherungen im Gerät“)?
   Die Liste (bkList) wird bei Bedarf einmal geladen; bis dahin und ohne Treffer steht nichts (keine falsche Zusage). Nicht, wenn
   danach ein Befinden eingetragen wurde (bkUndo.zu, F44 R13: Wiederherstellen würde den Eintrag verwerfen). */
function coAwUndoZeile(){
  try {
    if (bkUndo && bkUndo.zu) return '';
    if (bkList === null) { bkList = []; bkLoadList(); return ''; }
    const d = iso(0), da = (bkList || []).some(q => q && q.kind === 'pre' && /^Antwort an den Coach: /.test(q.why || '') && lstr(new Date(q.at)) === d);
    return da ? '<p class="mt-2 text-sm" id="fx-coawus" style="color:var(--mute)">Rückgängig geht noch unter Einstellungen → Pläne und Sicherung: dort den Stand „Antwort an den Coach“ wiederherstellen.</p>' : '';
  } catch (e) { elog(e); return ''; }
}
/* Je Karte höchstens eine Kachelgruppe: Hat die Nachricht eigene Knöpfe (Regel, Frage nach Krankheit, „Plan angepasst“),
   entfällt die Kachelzeile der Antworten (eigen). Bildstand-Korrektur 3: Dort steht auch keine Textzeile mehr („Müde oder krank
   melden“, „Krank melden“, „Befinden ändern“); krank melden geht über „Heute anpassen“ bzw. das Befinden der Heute-Karte.
   Steht die Frage nicht schon im Kernsatz und ist noch nichts gewählt, bekommt die Zeile eine kurze Frage als Überschrift. */
function coAwUi(pk, r, fahrt, eigen, frage){
  let set = null; try { set = coAwSet(pk, r, fahrt); } catch (e) { elog(e); return ''; }
  if (eigen) return '';
  /* D5: „Rückgängig“ als Kachel nach jeder übernommenen Antwort (kürzer, kleiner, frei, verlegt), solange der Schnappschuss der
     letzte ist; danach (z. B. nach einem Neustart) nur der Verweis auf die Datensicherung, wenn er dort wirklich noch liegt */
  const un = set.undoF ? coKaBtn(`coAw=null;undo(${ja(pk._i.t)})`, 'Rückgängig', false, 'data-aw="undo" ') : set.undo && coAwUndoOk() ? (bkUndoKarte = 1, coKaBtn('coAwUndo()', 'Rückgängig', false, 'data-aw="undo" ')) : null, unZ = set.undo && !un ? coAwUndoZeile() : '';
  const ks = set.k; if (!ks.length) return un ? coKa([un], {id:'fx-coawu'}) : unZ;
  const L = pk.sprache === 'en' ? 1 : 0, x = (S.plan || [])[pk._i.t] || {}, gew = !!coAwFitArt() || (!pk.einheit && !!x.feel);
  /* nur verneinende Kacheln (z. B. nach „Bin müde“): „Passt etwas nicht?“ statt „Passt das heute für dich?“ */
  /* F87, frage 2: Die Frage steht unter einem Befund. „Passt das …?“ bezöge sich auf ihn, deshalb „Wie geht es dir?“ in der Größe des Kernsatzes */
  const f = !frage || gew ? null : frage === 2 && pk.einheit && ks.some(k => CO_AW_FIT.includes(k)) ? ['Wie geht es dir?', 'How are you feeling?'] : !pk.einheit ? CO_ILLQ_F : ks.some(k => CO_AW_FIT.includes(k)) ? ['Passt das heute für dich?', 'Does that work for you today?'] : ['Passt etwas nicht?', 'Is something not right?'];
  return (f ? `<p class="${frage === 2 ? 'cokern mt-2' : 'mt-3 text-sm'} font-semibold" id="fx-coawf" data-noi18n lang="${L ? 'en' : 'de'}">${f[L]}</p>` : '') + coKa([...ks.map(k => coAwBtn(k, false, set)), un], {id:'fx-coawz', aria:f ? f[0] : 'Antworten', eng:!!f}) + unZ + coAwPanel(pk, set);
}
/* ---------- Nach Krankheit (R0k ab Tag +1) und bei Erkältung (R0e): eine Frage, drei gleich große Kacheln ----------
   „Wieder gesund“ ist die Gesundmeldung aus F50 1.2 (coWellSet, die lockeren Tage bleiben, R0g), „Noch angeschlagen“ quittiert
   die Nachricht (wie bisher „Verstanden“), „Noch krank“ trägt krank für heute ein (feelDay, Erholung beginnt neu) bzw. zeigt bei
   einer Erkältung die Wahl erkältet, krank, Schmerzen (2.0a). Die gewählte Kachel bleibt markiert; ein zweiter Tipp nimmt
   „Wieder gesund“ (F50 1.7) und „Noch angeschlagen“ zurück. */
const CO_ILLQ = {well:'Wieder gesund', ack:'Noch angeschlagen', sick:'Noch krank'};
const CO_ILLQ_F = ['Wie geht es dir heute?', 'How are you today?'];
/* '' (keine Frage) | 'sick' | 'neck': Ursprung der Lage; R0g nur am Tag der Gesundmeldung (dort bleibt die Antwort änderbar) */
function coIllLage(r){
  if (!r) return '';
  if (r.id === 'R0k') return r.k >= 1 ? 'sick' : '';
  if (r.id === 'R0e') return 'neck';
  return r.id === 'R0g' && r.kn3 === 'unwell' ? (r.lv === 'sick' ? 'sick' : 'neck') : '';
}
const coIllAck = (pk, r) => { const a = pk._i.act; return !!(a && /^R0[ke]$/.test(r.id) && /^R0[ke]$/.test(a.r || '') && (a.k === 'ack' || a.k === 'neck')); };
function coIllTip(k){
  const today = iso(0); coMsg = ''; S.coach = S.coach || {};
  let pk = coPack(), r = coRule(pk); const lg = coIllLage(r), auf = coAwNow() ? coAw.k : '';
  coAw = null;
  if (!lg || !CO_ILLQ[k]) { coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  const gesund = r.id === 'R0g';
  coGedAw('ill:' + k);
  if (k === 'well') { if (gesund) coWellUndo(); else coWellSet('kn'); save(); return render(); }
  if (k === 'sick') { if (lg === 'sick') return coAwFeel('sick'); if (auf !== 'krank') coAw = {d:today, k:'krank'}; return render(); }
  if (gesund) { coWellUndo(); save(); pk = coPack(); r = coRule(pk); if (!/^R0[ke]$/.test(r ? r.id : '') || coIllAck(pk, r)) return render(); }
  else if (coIllAck(pk, r)) { if (pk._i.act.k === 'ack') { delete S.coach.act; save(); } return render(); }
  if (r.erkNeu) { if (auf !== 'erk') coAw = {d:today, k:'erk'}; return render(); }
  coTake('ack');
}
function coIllErk(wie){ coAw = null; coTake(wie === 'ja' ? 'neck' : 'ack'); }
function coIllUi(pk, r){
  const lg = coIllLage(r); if (!lg) return '';
  const L = pk.sprache === 'en' ? 1 : 0, e = pk.einheit, a = coAwNow(), ack = coIllAck(pk, r), on = r.id === 'R0g' ? 'well' : ack ? 'ack' : '';
  const kn = k => coKaBtn(`coIllTip('${ja(k)}')`, CO_ILLQ[k], false, `data-ill="${esc(k)}" aria-pressed="${on === k}" ${(k === 'sick' && lg === 'neck') || (k === 'ack' && r.erkNeu && !ack) ? `aria-expanded="${!!(a && a.k === (k === 'sick' ? 'krank' : 'erk'))}" ` : ''}`);
  const best = !ack ? '' : pk._i.act.k === 'neck' ? 'Alles klar. Die Einheit ist an die Erkältung angepasst.' : r.erkNeu ? 'Alles klar. Der Plan bleibt, wie er ist.' : !e ? 'Alles klar. Heute bleibt Ruhetag.' : e.eventTag ? 'Alles klar.' : 'Alles klar. Heute bleibt es locker.';
  return `<div id="fx-coill"><p class="mt-3 text-sm font-semibold" data-noi18n lang="${L ? 'en' : 'de'}">${CO_ILLQ_F[L]}</p>${coKa(['well', 'ack', 'sick'].map(kn), {eng:true, aria:CO_ILLQ_F[0]})}
    ${lg === 'sick' ? '<p class="mt-1 text-xs" style="color:var(--mute)"><span>„Wieder gesund“:</span> <span>Nur wenn du seit 24 Stunden fieberfrei bist.</span></p>' : ''}${best ? `<p class="mt-2 text-sm" id="fx-coillb" role="status">${best}</p>` : ''}
    ${a && (a.k === 'krank' || a.k === 'erk') ? coAwPanel(pk, {alle:[]}) : ''}</div>`;
}
/* 5.7: „Noch krank“ trägt mit einem Tipp ein. Danach nennt die Karte, was geändert ist, und den Weg zurück. */
const CO_ILL_KR = ['Krank eingetragen: Heute ist Ruhetag. Versehen? „Wieder fit?“ auf der Heute-Karte nimmt es zurück.', 'Logged as ill: today is a rest day. By mistake? “Fit again?” on the Today card undoes it.'];
function coIllKrUi(pk, r){
  try {
    const x = (S.plan || [])[pk._i.t] || {}, g = coGedAt(iso(0));
    if (!r || r.id !== 'R0k' || r.k >= 1 || x.feel !== 'sick' || !g || !g.a.includes('ill:sick')) return '';
    const L = pk.sprache === 'en' ? 1 : 0;
    return `<p class="mt-2 text-sm" id="fx-coillk" role="status" data-noi18n lang="${L ? 'en' : 'de'}">${esc(CO_ILL_KR[L])}</p>`;
  } catch (e) { elog(e); return ''; }
}
/* ---------- „Wie war’s?“ nach der Fahrt: schnelle Anstrengungs-Rückmeldung in der Karte ----------
   Kein zweites Maß: geschrieben wird das vorhandene Feld rpe der Bewertung über exeFeel (13), gemessen an der dort
   hinterlegten Erwartung je Einheit (RPEX, 1 bis 10). „Passend“ ist die Mitte der Erwartung, „Leicht“ liegt darunter,
   „Hart“ mehr als einen Punkt darüber (ab dort gilt die Fahrt in der Bewertung und im Urteil U11 als härter als vorgesehen). */
let coRpeAuf = false;
const CO_RPE_L = {l:'Leicht', p:'Passend', h:'Hart'};
function coRpeEx(e){ return RPEX[(e.x || {}).t] || [3, 6]; }
function coRpeWert(e, k){ const ex = coRpeEx(e); return k === 'l' ? Math.max(1, ex[0] - 2) : k === 'h' ? Math.min(10, ex[1] + 2) : Math.round((ex[0] + ex[1]) / 2); }
/* Die getippte Kachel zuerst (5.5: coRpeStufe(coRpeWert(k)) === k für jeden Typ, auch wenn der Kachelwert am Rand der Erwartung
   liegt: Rekom „Leicht“ = 1, Fitness-Check und Rennen „Hart“ = 10); sonst (Wert aus der Fahrt-Bewertung) nach der Erwartung */
function coRpeStufe(e){ const ex = coRpeEx(e), v = e.rpe; if (!v) return ''; return ['p', 'l', 'h'].find(k => coRpeWert(e, k) === v) || (v < ex[0] ? 'l' : v > ex[1] ? 'h' : 'p'); }
/* „Hart“ wurde auf „Passend“ oder „Leicht“ geändert, die automatische Kürzung der nächsten harten Einheit steht noch (nicht still
   zurücknehmen): Titel der gekürzten Einheit, sonst '' */
function coRpeKuerz(e){
  try { if (!e || !e.soft || !e.aeK || coRpeStufe(e) === 'h' || e.feel === 'low') return ''; const m = /^Deshalb hat die App „(.+?)“ am /.exec(e.adj || ''); return m ? m[1] : ''; } catch (er) { elog(er); return ''; }
}
const CO_RPE_KZ = ['Die Kürzung von {t} bleibt. Rückgängig ist möglich.', '{t} stays shortened. You can undo this.'];
function coRpeSet(k){
  const h = coFahrtHeute(); if (!h || h.extra || h.teil || !CO_RPE_L[k]) return;
  coRpeAuf = false; coMsg = ''; coGedAw('rpe:' + k); exeFeel(S.wk, todayIdx(), 'rpe', coRpeWert(h.e, k));
}
/* Zeile „Die Kürzung von … bleibt“; steht auch, wenn die Karte eigene Knöpfe hat („Plan angepasst“ mit „Rückgängig“) und die
   Abfrage deshalb entfällt (die Anstrengung wurde dann in der Fahrt-Bewertung geändert) */
function coRpeKzUi(fr, L){
  if (!fr || fr.teil || fr.extra || !fr.e || (fr.key && fr.key.u === 'U0')) return '';
  const Lc = L ? 'en' : 'de', kz = coRpeKuerz(fr.e), t = kz ? (L ? '“' : '„') + String(coTr(kz, Lc)).replace(/(\d)\s*×\s*(\d)/g, '$1 × $2') + (L ? '”' : '“') : '';
  return t ? `<p class="mt-1 text-sm" id="fx-corpek" data-noi18n lang="${Lc}">${esc(coFill(CO_RPE_KZ[L ? 1 : 0], {t}))}</p>` : '';
}
function coRpeUi(fr, L){
  if (!fr || fr.teil || fr.extra || !fr.e || (fr.key && fr.key.u === 'U0')) return '';
  const e = fr.e, st = coRpeStufe(e), kzH = coRpeKzUi(fr, L);
  if (e.rpe && !coRpeAuf) return `<p class="mt-2 text-sm" id="fx-corpe" style="color:var(--mute)"><span>Anstrengung:</span> <b style="color:var(--ink)">${CO_RPE_L[st]}</b> <span data-noi18n>(${esc(e.rpe)}/10)</span> <button class="colink" onclick="coRpeAuf=true;render()">Ändern</button></p>${kzH}`;
  /* 5.5: an Tagen mit Intervallen und am Long Ride meint „Hart“ oft „so hart wie gedacht“: Bezug nennen */
  const hz = '';
  return `<div id="fx-corpe"><p class="mt-3 text-sm font-semibold">Wie anstrengend war’s?</p>${hz}${coKa(['l', 'p', 'h'].map(k => coKaBtn(`coRpeSet('${ja(k)}')`, CO_RPE_L[k], false, `aria-pressed="${st === k}" `)), {eng:true, aria:'Wie anstrengend war’s?'})}</div>`;
}
/* Unter der Rückmeldung: Anstrengung, dann als ruhige Textzeile „Zur Fahrt-Bewertung“ (Befinden: Heute-Karte) */
function coFahrtUi(pk, r, fr, eigen){
  if (!fr) return '';
  return `${eigen ? coRpeKzUi(fr, pk.sprache === 'en' ? 1 : 0) : coRpeUi(fr, pk.sprache === 'en' ? 1 : 0)}${fr.teil ? '' : '<div class="colinks mt-1"><button class="colink" onclick="coFahrtAuf()">Zur Fahrt-Bewertung</button></div>'}`;
}
/* ---------- Bildstand-Korrektur 3: Positives vom Coach ----------
   Unter dem Kernsatz steht höchstens EINE positive Zeile je Tag, und nur, wenn sie stimmt. Keine neue Kennzahl: Alles kommt aus
   vorhandenen Werten (Haken und Fahrten der Woche, Wochenbilanz impBal/impact, Wochenrückblicke p.wh, Bewertungen p.exe,
   Formkurve vzRows). Nie im ruhigen Modus (R0, R1, R2, VL4), nie bei Puls-Hinweis, auffälligen Morgenwerten,
   Überlastungszeichen, automatischer Entlastung, Vorschlägen (R4, R6, R7), Wetterwarnung, nach einem Ausfall gestern oder einer
   übernommenen Änderung heute, nie bei müde, platt, krank, erkältet, Schmerzen in den letzten 3 Tagen (AN-2, AN-3) und nie bei
   krank oder Schmerzen in den letzten 14 Tagen (Teil 5, 5.0).
   Gedächtnis S.coach.pos = {d, a, l:{Art: Datum}, w:{k (Montag der Planwoche), n}} (Teil von S.coach und damit der Sicherung;
   geht in kein Paket und keine Push-Nachricht; ältere Stände ohne w laden wie bisher): heute bleibt die einmal gewählte Art,
   dieselbe Art steht nie an zwei Tagen hintereinander, sonst kommt die am längsten nicht gezeigte zuerst. Höchsthäufigkeit je Art
   (5.0): Wochenfortschritt höchstens 2 × je Planwoche (Zähler w), Konstanz 1 × je 7 Tage, Fitness und Ziel je 1 × je 14 Tage.
   Jede Zeile läuft vor der Anzeige durch coBanHits (kein „Serie“, „in Folge“, „streak“, „in a row“).
   Die Antwort auf „Bin bereit“ (coBereitSatz) nimmt denselben Platz ein und ersetzt die Zeile. */
const CO_POS = {
  woche:['{d} von {n} Einheiten geschafft, die Woche läuft.', '{d} of {n} sessions done, the week is on track.'],
  wocheAlle:['Alle {n} Einheiten dieser Woche geschafft.', 'All {n} sessions of this week done.'],
  /* 5.1: festes Rückblick-Fenster (zwei bis vier Wochen), kein Zähler, kein „seit“, nie ein Hinweis, wenn die Bedingung wegfällt */
  konst:['In den letzten {wo} Wochen hast du alle Schlüsseleinheiten gefahren. Diese Regelmäßigkeit baut Form auf.', 'Over the last {wo} weeks you rode every key session. That consistency builds form.'],
  /* 5.2: Die Kurve misst Belastung, nicht Leistungsfähigkeit: Bezug auf die Kurve, kein Wirkungsversprechen */
  form:['Deine Fitness-Kurve steigt seit zwei Wochen. Du baust gleichmäßig auf.', 'Your fitness curve has been rising for two weeks. You are building steadily.'],
  /* 5.3: nur Planerfüllung, rückblickend, kein Ergebnis-Versprechen */
  ziel:['Noch {wo} Wochen bis zum {ev}. Bisher bist du im Plan.', '{wo} weeks to your {ev}. So far you are on plan.']};
const CO_POS_ART = ['woche', 'konst', 'form', 'ziel'];
const CO_POS_ZW = [['zwei', 'two'], ['drei', 'three'], ['vier', 'four']];
const CO_POS_FEN = 4; /* Konstanz: Rückblick über höchstens vier abgeschlossene Planwochen */
const CO_POS_ABST = {konst:7, form:14, ziel:14}; /* frühestens wieder nach so vielen Tagen */
const CO_POS_WMAX = 2; /* Wochenfortschritt: höchstens so oft je Planwoche */
const CO_POS_KEY = ['long', 'sst', 'thr', 'vo2'];
/* darf heute überhaupt etwas Positives stehen? */
function coPosFrei(pk, r){
  const I = pk._i;
  if (!r || r.calm || r.hs || r.auto || !['OK', 'R5a', 'RT', 'TP', 'R9'].includes(r.id)) return false;
  if (I.hs || I.ovl.length || pk.morgen.n > 0 || I.yd.miss || I.yd.hard || I.act || I.lucke || I.ill.lv || I.ill.inj || I.evDay) return false;
  for (let k = 0; k <= 3; k++) { if (coFeelAt(iso(-k))) return false; }
  /* 5.0: krank oder Schmerzen in den letzten 14 Tagen (Meldungen der laufenden und der Vorwoche, Schmerzen aus dem Coach-Speicher) */
  try { const a = iso(-14), b = iso(0); if (sickReps().some(q => (q.lv === 'sick' || q.lv === 'inj') && q.d >= a && q.d <= b)) return false; } catch (e) { elog(e); return false; }
  try { if (coFahrtGestern() === 'U13') return false; } catch (e) { elog(e); } /* der Kernsatz nennt dann schon die gelungene Fahrt von gestern (3.4) */
  return true;
}
/* Ist-Belastung über 110 % des Plans (V4)? Laufende Woche aus xrWeekTss, Vorwoche aus dem Wochenrückblick (geplant) und den
   Fahrten dieser Woche. null: Vorwoche nicht bekannt. */
function coPosUeber(vor){
  if (!vor) { const wt = xrWeekTss(todayIdx()); return wt.planned > 0 && wt.act > 1.1 * wt.planned; }
  const p = S.p, w = S.wk - 1, h = (p.wh || {})[w]; if (!h || !(h.pt > 0)) return null;
  const d0 = wkStart(p, w), d1 = addD(d0, 6), act = allActs().filter(a => a.day >= d0 && a.day <= d1).reduce((q, a) => q + (a.tss || 0), 0);
  return act > 1.1 * h.pt;
}
/* a) Wochenfortschritt: erledigte (Haken oder Fahrt) von geplanten Einheiten der laufenden Woche, Pendeln zählt nicht (wie coErf).
   Nur ab 2 erledigten und wenn in der Wochenbilanz nichts fehlt (impBal: weder gestrichen noch verpasst noch kürzer gefahren).
   5.4: kein Lob für mehr als geplant (Ist-Belastung der Woche über 110 % des Plans: keine Zeile). */
function coPosWoche(){
  const B = impBal(); if (!B || B.lost > 0) return null; if (coPosUeber(false)) return null; let n = 0, d = 0;
  S.plan.forEach((x, i) => { const o = pOrig(S.plan, i) || x; if (!o || !(o.m > 0) || o.t === 'rest' || o.t === 'com') return; n++; if ((S.done || {})[i] || (S.actual && S.actual[i])) d++; });
  return d >= 2 && d <= n ? {k:d === n ? 'wocheAlle' : 'woche', v:{d, n}} : null;
}
/* Vorwoche w vollständig? true, false oder null (Erholungswoche ohne volle Bilanz: zählt nicht, unterbricht nicht).
   Voll heißt: laut Wochenrückblick alle Einheiten erledigt (p.wh), oder jede Schlüsseleinheit (Long Ride, Intervalle) hat einen
   Haken (nur Vorwoche, S.prevPlan) bzw. eine Bewertung, die nicht „andere Einheit“ lautet (p.exe). */
function coPosWocheVoll(w){
  const p = S.p, h = (p.wh || {})[w]; if (!h || !(h.n > 0)) return false;
  const pp = S.prevPlan && S.prevPlan.w === w ? S.prevPlan : null, plan = pp ? pp.plan || [] : genWeek(p, w), K = [];
  /* Teil 6 (2.7): Eine Schlüsseleinheit wurde zur lockeren umgewandelt (Marke ks, z. B. Long Ride unter 90 Min.): Die Woche gilt nicht als voll, auch wenn alles abgehakt ist */
  if (plan.some(x => x && x.ks)) { let rc = !!h.rec; try { rc = rc || !!recWk(p, w); } catch (e) { elog(e); } return rc ? null : false; }
  if (Object.entries(p.exe || {}).some(([k, e]) => e && e.tg && k.split('-')[0] === String(w) && e.x && CO_POS_KEY.includes(e.x.t))) return h.rec ? null : false; /* F73: Intervalle bzw. Long Ride nicht gefahren */
  if (h.nd >= h.n) return true;
  plan.forEach((x, i) => { const o = pOrig(plan, i) || x; if (o && o.m > 0 && CO_POS_KEY.includes(o.t)) K.push(i); });
  /* Teil 6 (2.7): Wurde die Schlüsseleinheit zu einer lockeren (z. B. Long Ride unter 90 Min. gekürzt = Grundlage), zählt sie nicht als gefahrene Schlüsseleinheit */
  const key = i => { const e = (p.exe || {})[w + '-' + i], t = e && e.x && e.x.t ? e.x.t : (plan[i] || {}).t; return CO_POS_KEY.includes(t); };
  const ok = i => { const e = (p.exe || {})[w + '-' + i]; return key(i) && (!!(pp && (pp.done || {})[i]) || !!(e && !e.partial && e.verdict && e.verdict !== 'wrong')); };
  let rec = !!h.rec; try { rec = rec || !!recWk(p, w); } catch (e) { elog(e); }
  if (K.length && K.every(ok)) return true;
  return rec ? null : false;
}
/* b) Konstanz (5.1): festes Rückblick-Fenster über die letzten höchstens vier abgeschlossenen Planwochen, davon mindestens zwei
   volle direkt vor der laufenden; in der laufenden Woche fehlt nichts. Die Zahl ist zwei, drei oder vier und wächst nie darüber. */
function coPosKonst(){
  const B = impBal(); if (B && B.lost > 0) return null; let c = 0;
  for (let w = S.wk - 1; w >= Math.max(1, S.wk - CO_POS_FEN); w--) { const v = coPosWocheVoll(w); if (v === false) break; if (v) c++; }
  c = Math.min(c, CO_POS_FEN);
  return c >= 2 ? {k:'konst', v:{wo:c}} : null;
}
/* c) Fitness (CTL der Formkurve) steigt seit zwei Wochen: heute über vor 7 Tagen über vor 14 Tagen, zusammen mindestens 3 Punkte
   (die Schwelle „steigt leicht“ aus coFT, hier auf 14 statt 28 Tage), ab 42 Datentagen, mit Watt- oder Pulsdaten. Die Zahl
   selbst erscheint nie im Text. 5.2: höchstens 10 Punkte in 14 Tagen (schnelles Steigern wird nicht gelobt), Frische nicht
   unter −20 (wie F50 2.1 e), Ist-Belastung der laufenden und der Vorwoche höchstens 110 % des Plans (sonst käme der Anstieg aus
   „mehr als geplant“; ist die Vorwoche eines laufenden Plans nicht bekannt, steht nichts). */
const CO_POS_FMAX = 10;
function coPosForm(pk){
  if (pk.datentage < 42 || pk._i.noData || pk._i.rec || pk._i.taper) return null; const f = pk.form; if (!f || f.frische == null || f.frische < -20) return null;
  const R = vzRows(); if (!R) return null; const at = d => { const q = R.rows.find(z => z.day === d); return q ? q.ctl : null; }, a = at(iso(0)), b = at(iso(-7)), c = at(iso(-14));
  if (!(a != null && b != null && c != null && a > b && b > c && coFT(a - c) !== '0' && coFT(a - c) !== 'm') || a - c > CO_POS_FMAX) return null;
  if (coPosUeber(false)) return null;
  if (S.wk > 1 && coPosUeber(true) !== false) return null;
  return {k:'form', v:{}};
}
/* d) Ziel: Event in mindestens 2 Wochen, Wochenbilanz ohne Befund („Ziel bleibt erreichbar“: impact() leer oder Stufe ok, in der
   laufenden Woche fehlt nichts) und in den letzten 7 Tagen jede geplante Einheit erledigt (coErf). 5.3: zusätzlich in den
   letzten 28 Tagen mindestens 80 % der geplanten Einheiten erledigt (ab 6 geplanten) und kein Befund der Stufe 2 im Ziel-Check
   (planCheck, eine Quelle mit der Anzeige am Plan). Die Prognose (FTP, Zielzeit) wird nicht herangezogen. */
function coPosZiel(pk, L){
  const P = pk.plan, t = P.eventInTagen, erf = pk.erfuellung || {}; if (!P.eventArt || !(t >= 14) || !(erf.n7 >= 2) || erf.d7 < erf.n7) return null;
  const E = coErf(); if (!(E.n28 >= 6) || E.d28 / E.n28 < .8) return null;
  const B = impBal(); if (B && B.lost > 0) return null; const r = impact(); if (r && r.lvl !== 'ok') return null;
  if (((planCheck(S.p, true) || {}).notes || []).some(q => q && q.lv === 2)) return null;
  const wo = Math.floor(t / 7), ev = (CO_TXT.evArt[P.eventArt] || CO_TXT.evArt.event)[L];
  return {k:'ziel', v:{wo, ev}};
}
function coPosKand(a, pk, L){
  try {
    if (a === 'woche') return coPosWoche();
    if (a === 'konst') { const q = coPosKonst(); if (q) q.v.wo = CO_POS_ZW[q.v.wo - 2][L]; return q; }
    if (a === 'form') return coPosForm(pk);
    if (a === 'ziel') return coPosZiel(pk, L);
  } catch (e) { elog(e); }
  return null;
}
/* Auswahl für heute: {a, t} oder null. merk: Gedächtnis fortschreiben (nur die Karte, nicht Vorschauen) */
function coPosWahl(pk, r, merk){
  if (!pk || !coPosFrei(pk, r)) return null;
  const L = pk.sprache === 'en' ? 1 : 0, c = S.coach || (S.coach = {}), today = iso(0), m = c.pos && typeof c.pos === 'object' ? c.pos : {}, l = m.l && typeof m.l === 'object' ? m.l : {};
  const txt = q => { const t = q ? coFill(CO_POS[q.k][L], q.v) : ''; return t && !coBanHits(t, L ? 'en' : 'de').length ? t : ''; };
  if (m.d === today && CO_POS_ART.includes(m.a)) { const t = txt(coPosKand(m.a, pk, L)); return t ? {a:m.a, t} : null; }
  /* 5.0: Höchsthäufigkeit je Art; der Zähler des Wochenfortschritts gilt je Planwoche (Montag als Kennung) */
  const gest = iso(-1), wk = dstr(0), w0 = m.w && typeof m.w === 'object' && m.w.k === wk && m.w.n > 0 ? Math.round(m.w.n) : 0;
  const alt = a => typeof l[a] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(l[a]) && l[a] <= today ? ddiff(l[a], today) : 999;
  const darf = a => l[a] !== gest && alt(a) >= (CO_POS_ABST[a] || 0) && (a !== 'woche' || w0 < CO_POS_WMAX);
  const A = CO_POS_ART.filter(darf).sort((a, b) => String(l[a] || '').localeCompare(String(l[b] || '')));
  for (const a of A) {
    const t = txt(coPosKand(a, pk, L)); if (!t) continue;
    if (merk) coPosMerk(a);
    return {a, t};
  }
  return null;
}
/* gewählte Art für heute im Gedächtnis festhalten (einmal je Tag; Zähler des Wochenfortschritts je Planwoche) */
function coPosMerk(a){
  const c = S.coach || (S.coach = {}), today = iso(0), m = c.pos && typeof c.pos === 'object' ? c.pos : {}, l = m.l && typeof m.l === 'object' ? m.l : {};
  if (!CO_POS_ART.includes(a) || (m.d === today && m.a === a)) return;
  const wk = dstr(0), w0 = m.w && typeof m.w === 'object' && m.w.k === wk && m.w.n > 0 ? Math.round(m.w.n) : 0, l2 = {};
  CO_POS_ART.forEach(k => { if (typeof l[k] === 'string') l2[k] = l[k]; }); l2[a] = today; c.pos = {d:today, a, l:l2, w:{k:wk, n:w0 + (a === 'woche' ? 1 : 0)}}; try { save(); } catch (e) { elog(e); }
}
/* Die Auswahl wird je Aufbau der Karte nur einmal gerechnet (Kernsatz und Zeile nutzen dasselbe Ergebnis; es hängt am Paket des
   Aufbaus, coMemo.pk, ohne ins Paket zu schreiben). merk: Gedächtnis fortschreiben, sobald die Zeile wirklich in der Karte steht. */
const coPosMemo = new WeakMap();
function coPosEin(pk, r, merk){
  let o = coPosMemo.get(pk); if (!o) { o = {q:coPosWahl(pk, r, false), m:false}; coPosMemo.set(pk, o); }
  if (merk && o.q && !o.m) { o.m = true; coPosMerk(o.q.a); }
  return o.q;
}
/* Antwort auf „Bin bereit“: worum es heute geht und worauf du achtest, je Einheitstyp, höchstens 20 Wörter, kein Druck.
   Abgeleitet aus den Beschreibungen der Einheiten (Zone 2 mit Gespräch, Intervalle gleichmäßig, Pausen locker, beim Long Ride essen). */
const CO_BEREIT = {
  base:[['Heute zählt ein ruhiger Tritt: gleichmäßig in Zone 2, so locker, dass ein Gespräch möglich wäre.', 'Today is about a calm rhythm: steady in zone 2, easy enough to hold a conversation.'],
    ['Grundlage baut Ausdauer auf. Bleib locker, auch wenn die Beine mehr wollen.', 'Base rides build endurance. Stay easy, even if your legs want more.'],
    ['Heute geht es um Zeit im Sattel, nicht um Tempo. Trink regelmäßig.', 'Today is about time in the saddle, not speed. Drink regularly.']],
  long:[['Der Long Ride baut Ausdauer für lange Tage. Fahr ruhig los und iss von der ersten Stunde an.', 'The long ride builds endurance for long days. Start calm and eat from the first hour.'],
    ['Heute zählt die Dauer. Teil dir die Kraft so ein, dass sich die letzte Stunde noch gut anfühlt.', 'Duration counts today. Pace yourself so the last hour still feels good.'],
    ['Lang und gleichmäßig. Regelmäßig essen und trinken trägt dich bis zum Ende.', 'Long and steady. Eating and drinking regularly carries you to the end.']],
  rec:[['Heute nur die Beine bewegen: kleiner Gang, ganz locker. Mehr braucht es heute nicht.', 'Just move your legs today: small gear, really easy. Nothing more is needed today.'],
    ['Lockeres Rollen. Fühlt es sich fast zu leicht an, ist es genau richtig.', 'Easy spinning. If it feels almost too easy, it is just right.']],
  sst:[['Sweet Spot ist fordernd, aber kontrolliert. Fahr die Intervalle gleichmäßig und beginne nicht zu schnell.', 'Sweet spot is demanding but controlled. Ride the intervals evenly and do not start too fast.'],
    ['Heute geht es um lange, gleichmäßige Belastung. Bleib im Zielbereich, nicht darüber.', 'Today is about long, even efforts. Stay in the target range, not above it.']],
  thr:[['An der Schwelle zählt Gleichmäßigkeit. Beginne das erste Intervall bewusst ruhig.', 'At threshold, evenness counts. Start the first interval deliberately calm.'],
    ['Heute wird es hart, aber gleichmäßig. Nutz die Pausen ganz zum Erholen.', 'Hard but even today. Use the breaks fully to recover.']],
  vo2:[['Harte Intervalle für deine maximale Sauerstoffaufnahme. Fahr dich gut ein und roll die Pausen ganz locker.', 'Hard intervals for your maximal oxygen uptake. Warm up well and spin the breaks really easy.'],
    ['Heute wird es kurz und intensiv. Teil dir die Kraft so ein, dass auch das letzte Intervall sauber bleibt.', 'Short and intense today. Pace yourself so the last interval stays clean too.']],
  /* Fitness-Check nach Testart des Plans: 20-Minuten-Test (test) oder Rampentest (ramp, Verlauf ist vorgegeben) */
  test:[['Fitness-Check: gut einfahren und die ersten fünf Minuten nicht überziehen. Dann gleichmäßig bis zum Ende.', 'Fitness check: warm up well and do not overcook the first five minutes. Then steady to the end.'],
    ['Heute misst du, wo du stehst. Ein ruhiger Beginn bringt ein ehrliches Ergebnis.', 'Today you measure where you stand. A calm start gives an honest result.']],
  ramp:[['Rampentest: locker einfahren, Trittfrequenz halten und jede Stufe mitgehen, bis es nicht mehr geht.', 'Ramp test: warm up easy, hold your cadence and follow each step until you cannot any more.'],
    ['Heute misst du, wo du stehst. Hart werden nur die letzten Minuten.', 'Today you measure where you stand. Only the last minutes get hard.']],
  com:[['Pendeln zählt als lockere Grundlage. Fahr entspannt und plane ein paar Minuten Puffer ein.', 'Commuting counts as easy base. Ride relaxed and allow a few minutes of buffer.'],
    ['Der Arbeitsweg bringt dir heute Bewegung. Locker bleiben reicht völlig.', 'Your commute gives you movement today. Staying easy is plenty.']],
  /* Tapering und Erholungswoche nach Art der heutigen Einheit: locker (taper, recw) oder mit Intervallen (taperIv, recwIv), damit
     der Satz der Einheit nicht widerspricht (im Tapering bleibt die Intensität, Erholungswochen haben eine kleinere harte Einheit) */
  taper:[['Im Tapering zählt Frische: kurz fahren, nichts anhängen, Kraft sparen.', 'In the taper, freshness counts: ride short, add nothing, save your strength.'],
    ['Kurz und frisch. Das Training ist gemacht, jetzt darf es wirken.', 'Short and fresh. The training is done, now it can take effect.']],
  taperIv:[['Kurze Belastungen halten dich im Tapering wach. Fahr sie wie vorgegeben und nichts dazu.', 'Short efforts keep you sharp in the taper. Ride them as prescribed and add nothing.'],
    ['Kurz und frisch. Das Training ist gemacht, jetzt darf es wirken.', 'Short and fresh. The training is done, now it can take effect.']],
  recw:[['Erholungswoche: Die Einheiten sind bewusst klein. Jetzt wird aus Training Form.', 'Recovery week: the sessions are small on purpose. Training turns into form now.'],
    ['Heute bewusst locker. In der Erholungswoche verarbeitet der Körper die letzten Wochen.', 'Deliberately easy today. In the recovery week your body absorbs the last weeks.']],
  recwIv:[['Erholungswoche: Die Einheiten sind bewusst klein. Jetzt wird aus Training Form.', 'Recovery week: the sessions are small on purpose. Training turns into form now.'],
    ['Erholungswoche: Die Einheit ist bewusst kleiner. Fahr sie nach Vorgabe, nichts dazu.', 'Recovery week: the session is smaller on purpose. Ride it as prescribed, add nothing.']]};
const CO_BEREIT_MAX = 20;
function coBereitSatz(pk, r){
  const I = pk._i, e = pk.einheit; if (!e || !I.fit || I.done || I.evDay || e.eventTag || !r || !(r.id === 'R5f' || r.id === 'OK') || !(S.coach && S.coach.fitArt === 'bereit')) return '';
  const L = pk.sprache === 'en' ? 1 : 0, iv = HARD.includes(e.t), ramp = !!S.p && S.p.testArt === 'ramp';
  const A = CO_BEREIT[e.test ? (ramp ? 'ramp' : 'test') : I.taper ? (iv ? 'taperIv' : 'taper') : I.rec ? (iv ? 'recwIv' : 'recw') : I.xAd && !CO_FAHRT_LOCKER.includes(e.t) ? '' : e.t];
  if (!A) return ''; const n = A.length, i = ((coDay(iso(0)) % n) + n) % n;
  return coWords(A[i][L]) <= CO_BEREIT_MAX ? A[i][L] : '';
}
/* Zeile unter dem Kernsatz: Antwort auf „Bin bereit“, sonst das Positive des Tages. Nicht neben der Rückmeldung nach der Fahrt
   (dort steht das Lob im Urteil) und nicht, wenn heute schon „Richtig Bock“ oder „Gut erholt“ beantwortet ist (Kernsatz). */
function coPosUi(pk, r, fr){
  if (fr) return '';
  let t = '', a = 'bereit'; try { t = coBereitSatz(pk, r); } catch (e) { elog(e); }
  if (!t && !coFitHeute()) { let q = null; try { q = coPosEin(pk, r, true); } catch (e) { elog(e); } if (q) { t = q.t; a = q.a; } }
  return t ? `<p class="mt-2 text-sm" id="fx-copos" data-pos="${esc(a)}">${esc(t)}</p>` : '';
}
/* „Mehr“: der bisherige Bericht (Begründung, Details, Spruch), aufklappbar; Sicherheitssätze stehen außerhalb (4.1).
   F60: vor = Auswertung der Fahrt (dfxTeil) bzw. ihre Einordnung, steht zuerst und außerhalb von data-noi18n (ihre festen Texte werden
   übersetzt); nach = „Frag den Coach“ (nur mit Auswertung und geschlossenem Feld) */
function coMehrUi(html, L, vor, nach){
  if (!html && !vor && !nach) return '';
  return `<details class="wsec comehr mt-2 text-sm" id="fx-comehr"${coMehrAuf ? ' open' : ''} ontoggle="coMehrAuf=this.open"><summary style="min-height:44px;padding:0;color:var(--mute)"><span>Mehr</span><span class="wchev" aria-hidden="true">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary>${vor || ''}${html ? `<div data-noi18n lang="${esc(L || 'de')}">${html}</div>` : ''}${nach || ''}</details>`;
}
/* Knopf an der Rückmeldung: Bewertung der Fahrt von heute öffnen (dort steht die Abfrage Anstrengung und Befinden, 1.7) */
function coFahrtAuf(){
  const h = coFahrtHeute(); if (!h) return;
  if (h.extra) { try { lbOpenRide(h.e.id); } catch (e) { elog(e); } return; }
  exeShow = S.wk + '-' + todayIdx(); render();
}
/* DYK und Neuigkeiten: zu den Antwort-Kacheln der Coach-Karte auf Heute. Hat die Karte heute keine Antwort-Zeile (eigene Knöpfe
   der Regel, Frage nach Krankheit, „Wie war’s?“ nach der Fahrt), führt der Knopf zu den Kacheln, die dort stehen. */
function coAwDyk(){
  try { navGo(null); } catch (e) { elog(e); } coAw = null; render();
  try { dykFocus(null, ['#fx-coawz .coaw', '#fx-coill .coaw', '#fx-corpe .coaw', '#fx-cocard .coaw', '#fx-cokern', '#fx-cocard']); } catch (e) { elog(e); }
}
