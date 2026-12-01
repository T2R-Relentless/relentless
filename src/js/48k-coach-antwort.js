/* ---------- F51: Coach-Erlebnis: Kernsatz, Antworten in der Karte, Rückmeldung nach der Fahrt (claude/f51-fachregeln.md) ----------
   Alles regelbasiert und lokal: kein KI-Aufruf, kein Pro-Code nötig, nichts geht nach außen (3.1).
   coKern(pk, r, ctx)  Kernsatz der Karte (höchstens 15 Wörter, DE und EN). Der Bericht (insight, einheit, spruch) bleibt
                       unverändert und steht in der Karte unter „Mehr“. Variante über coVar und S.coach.lv (nie dieselbe wie am Vortag).
   coAwSet(pk, r)      Auswahl der Antwort-Kacheln nach der Sperrtabelle 2.14 (höchstens drei; Gründe hinter „Plan anpassen“).
   coPosUi(pk, r, fr)  eine positive Zeile unter dem Kernsatz, nur wenn sie stimmt (Bildstand-Korrektur 3, Punkt 4).
   coFahrtRm(e, o)     Urteil und Folge nach einer hochgeladenen Fahrt aus den vorhandenen Feldern der Bewertung (Teil 1, keine neue
                       Kennzahl). An der Bewertung bleibt nur der Schlüssel e.rm = {u, v, lob} stehen, der Text entsteht bei der Anzeige.
   Planänderungen aus Antworten laufen über coRun (Schnappschuss, Rückgängig) und erst nach „Übernehmen“. */
const CO_KERN = {
  ok:[['Heute {titel}, {dauer} Minuten. Alles im Plan.', 'Today: {titel}, {dauer} minutes. All on plan.'],
    ['Heute steht {titel} an: {dauer} Minuten.', '{titel} is up today: {dauer} minutes.'],
    ['{titel}, {dauer} Minuten. Die Woche läuft nach Plan.', '{titel}, {dauer} minutes. The week is on plan.']],
  kurz:[['Heute {titel}.', 'Today: {titel}.']],
  /* mit einer positiven Zeile darunter (coPosUi): ohne Frage und ohne „Alles im Plan“, die Frage steht dann über den Kacheln */
  okPos:[['Heute steht {titel} an: {dauer} Minuten.', '{titel} is up today: {dauer} minutes.'], ['Heute steht {titel} an.', '{titel} is up today.']],
  okGest:[['Gestern lief nach Plan. Heute {titel}, {dauer} Minuten.', 'Yesterday went to plan. Today: {titel}, {dauer} minutes.']],
  /* Bildstand-Korrektur 3: „Bin bereit“ (Satz zur Einheit steht als Zeile darunter, CO_BEREIT), „Gut erholt“ und „Noch müde“ am Ruhetag,
     „Richtig Bock“ ohne Mehr-Angebot: ehrlich, warum heute der Plan reicht */
  okBereit:[['Alles klar. Heute {titel}, {dauer} Minuten.', 'All right. Today: {titel}, {dauer} minutes.'], ['Alles klar. Heute {titel}.', 'All right. Today: {titel}.']],
  erholt:[['Gut erholt, so soll es sein. Morgen steht {next} an.', 'Well rested, just as it should be. {next} is up tomorrow.'], ['Gut erholt, so soll ein Ruhetag wirken. Morgen ist noch einmal frei.', 'Well rested, that is what a rest day is for. Tomorrow is another day off.']],
  rtMuede:[['Noch müde: Dann ist der Ruhetag heute genau richtig.', "Still tired: then today's rest day is just right."]],
  fVor:[['Schön. Morgen steht {next} an, dafür lohnt sich die Energie.', 'Nice. {next} is up tomorrow, that is where the energy pays off.']],
  fPlan:[['Schön. Heute reicht der Plan: {titel}, {dauer} Minuten.', 'Nice. The plan is enough today: {titel}, {dauer} minutes.'], ['Schön. Heute reicht der Plan.', 'Nice. The plan is enough today.']],
  done:[['Erledigt für heute. Morgen: {next}.', 'Done for today. Tomorrow: {next}.'], ['Erledigt für heute. Morgen ist Ruhetag.', 'Done for today. Tomorrow is a rest day.']],
  r5a:[['Heute {titel}, {dauer} Minuten. Wie geht es dir?', 'Today: {titel}, {dauer} minutes. How are you feeling?'],
    ['Heute steht {titel} an. Wie fühlst du dich?', '{titel} is up today. How do you feel?'],
    ['{titel}, {dauer} Minuten. Sag mir kurz, wie es dir geht.', '{titel}, {dauer} minutes. Tell me briefly how you feel.']],
  rt:[['Heute Ruhetag. Morgen: {next}.', 'Rest day today. Tomorrow: {next}.'],
    ['Ruhetag: Heute erholen sich die Beine.', 'Rest day: your legs recover today.'],
    ['Heute frei. Die Anpassung passiert in der Pause.', 'Day off. Adaptation happens during rest.']],
  rtKraft:[['Heute radfrei, dafür steht {kraft} an.', 'No ride today, {kraft} instead.']],
  r10a:[['Gestern ausgefallen. Heute geht es normal weiter, nachholen musst du nichts.', "Yesterday didn't happen. Today carries on as normal, no need to make it up."],
    ['Gestern war frei statt Fahrt. Der Plan läuft normal weiter.', 'Yesterday was a day off instead of a ride. The plan carries on as normal.'],
    ['Die Einheit von gestern entfällt. Nachholen musst du nichts.', "Yesterday's session is dropped. No need to make it up."]],
  tp:[['Tapering: heute {titel}, {dauer} Minuten.', 'Taper: today {titel}, {dauer} minutes.'],
    ['Heute {titel}, {dauer} Minuten. Im Tapering zählt Frische.', 'Today: {titel}, {dauer} minutes. In the taper, freshness counts.'],
    ['{titel}, {dauer} Minuten. Weniger ist jetzt richtig.', '{titel}, {dauer} minutes. Less is right for now.']],
  awKurz:[['Heute kürzer: {titel}, {dauer} Minuten. Nachholen musst du nichts.', 'Shorter today: {titel}, {dauer} minutes. No need to make it up.'], ['Heute kürzer: {titel}. Nachholen musst du nichts.', 'Shorter today: {titel}. No need to make it up.']],
  awFrei:[['Heute frei. Ein freier Tag kostet keine Form.', 'Day off today. A day off costs no fitness.']],
  ev:[['Heute ist dein Event. Fahr dein eigenes Tempo.', 'Today is your event. Ride your own pace.']],
  evVor:[['Morgen ist dein Event. Heute nur kurz aktivieren.', 'Your event is tomorrow. Just a short activation today.']],
  /* Sicherheitsregeln: Der Kernsatz ist die Anweisung (4.1), fest und ohne Varianten (3.3) */
  R0k0:[['Du bist krank gemeldet. Heute ist Ruhetag.', "You logged that you're ill. Today is a rest day."]],
  R0k1:[['Erholung nach Krankheit: heute nur locker fahren.', 'Recovery after illness: ride easy only today.']],
  R0k1r:[['Erholung nach Krankheit: Heute ist ohnehin Ruhetag.', 'Recovery after illness: today is a rest day anyway.']],
  R0e:[['Leicht erkältet: heute nur locker, wenn du dich gut fühlst.', 'Mild cold: easy only today, and only if you feel good.']],
  R0eNeu:[['Leicht erkältet: Vorschlag, heute nur locker und kürzer zu fahren.', 'Mild cold: suggestion, ride only easy and shorter today.']],
  R0eR:[['Leicht erkältet: Heute ist ohnehin Ruhetag.', 'Mild cold: today is a rest day anyway.']],
  R0v:[['Du hast Schmerzen eingetragen. Heute geht Besserung vor.', 'You logged pain. Getting better comes first today.']],
  R0g2:[['Schön, dass es dir besser geht. Heute und morgen bleibt es locker.', "Good to hear you're better. Today and tomorrow stay easy."]],
  R0g1:[['Schön, dass es dir besser geht. Heute bleibt es noch locker.', "Good to hear you're better. Today still stays easy."]],
  R0gN:[['Schön, dass es dir besser geht. Fahr die ersten Minuten bewusst locker.', "Good to hear you're better. Keep the first minutes deliberately easy."]],
  R1:[['Seit {lage} Tagen keine Fahrt. Ein sanfter Wiedereinstieg ist sinnvoll.', 'No ride for {lage} days. An easy return makes sense.']],
  R2:[['Mehrere Zeichen deuten auf viel Belastung und wenig Erholung.', 'Several signs point to a lot of load and little recovery.']],
  R3:[['Heute nicht draußen fahren: {wx} laut Vorhersage.', 'No riding outside today: {wx} in the forecast.']],
  R8:[['Heute wird es heiß: bis {tempC} °C.', 'It gets hot today: up to {tempC} °C.']],
  R9:[['Kalt und nass draußen: Heute ist die Rolle die bessere Wahl.', 'Cold and wet outside: the trainer is the better choice today.']],
  R9d:[['Bei {tempC} °C ist die Rolle heute angenehmer.', 'At {tempC} °C the trainer is more comfortable today.']],
  R4a:[['Vorschlag: {titel} heute etwas leichter.', 'Suggestion: {titel}, a bit easier today.']],
  vor:[['Vorschlag: heute {neu} statt {titel}.', 'Suggestion: {neu} today instead of {titel}.'], ['Vorschlag: heute {neu}.', 'Suggestion: {neu} today.']],
  R7:[['Nach gestern: Vorschlag, heute {neu} statt {titel}.', 'After yesterday: suggestion, {neu} today instead of {titel}.']],
  R7p:[['Heute {titel}. Zu deiner Zusatzfahrt gibt es schon einen Vorschlag.', "Today: {titel}. There's already a suggestion for your extra ride."]],
  R4c:[['Vorschlag: Fitness-Check verschieben, deine Morgenwerte sind auffällig.', 'Suggestion: move the fitness check, your morning values are off.']],
  auto:[['Plan angepasst: heute {titel}, {dauer} Minuten.', 'Plan adjusted: today {titel}, {dauer} minutes.']],
  R5:[['Der Plan ist angepasst: heute {titel}, {dauer} Minuten.', 'The plan is adjusted: today {titel}, {dauer} minutes.']],
  VL4:[['Erste Fahrt nach Schmerzen: besser locker. Wird es beim Fahren schlimmer, hör auf.', 'First ride after pain: keep it easy. If riding makes it worse, stop.']],
  R4p:[['Dein Puls war zuletzt höher als üblich. Heute lieber ruhiger.', 'Your heart rate was higher than usual lately. Better take it easier today.']],
  R4pOk:[['Heute lockerer: {titel} statt {alt}.', 'Easier today: {titel} instead of {alt}.']],
  R4pR:[['Dein Puls war zuletzt höher als üblich. Achte heute auf Erholung.', 'Your heart rate was higher than usual lately. Focus on recovery today.']],
  R4pT:[['Dein Puls war zuletzt höher als üblich. Vorschlag: Fitness-Check verschieben.', 'Your heart rate was higher than usual lately. Suggestion: move the fitness check.']],
  fPlus:[['Fit gemeldet. Wenn du Zeit hast: {plus} Minuten länger, alles locker.', 'Logged as fit. If you have time: {plus} minutes longer, all easy.']],
  fHard:[['Gute Voraussetzung: {titel} fordert dich heute genug.', 'Good starting point: {titel} asks enough of you today.'], ['Gute Voraussetzung: Die Einheit fordert dich heute genug.', 'Good starting point: the session asks enough of you today.']],
  fRec:[['Schön. In der Erholungswoche reicht der Plan: Jetzt wird aus Training Form.', 'Nice. In the recovery week the plan is enough: training turns into form now.']],
  fTaper:[['Schön. Im Tapering reicht der Plan: Die Frische hebst du dir fürs Event auf.', 'Nice. In the taper the plan is enough: save the freshness for your event.']],
  fRest:[['Fit gemeldet. Heute bleibt trotzdem Ruhetag.', 'Logged as fit. Today is still a rest day.']],
  R10b:[['Gestern ist {titelG} ausgefallen. Vorschlag: heute fahren, wenn du magst.', "Yesterday's {titelG} didn't happen. Suggestion: ride it today if you like."]]};
/* Lagen mit mehreren Varianten gleicher Aussage (3.2); alle anderen sind fest */
const CO_KERN_VAR = ['ok', 'r5a', 'rt', 'r10a', 'tp'];
const CO_KERN_MAX = 15;
/* Tabelle und Werte für den Kernsatz der Regel */
function coKernLage(pk, r){
  const I = pk._i, e = pk.einheit;
  if (r.id === 'R0k') return r.k >= 1 ? (e ? 'R0k1' : 'R0k1r') : 'R0k0';
  if (r.id === 'R0e') return r.erkNeu ? 'R0eNeu' : e ? 'R0e' : 'R0eR';
  if (r.id === 'R0g') return r.lv === 'neck' ? 'R0gN' : ddiff(r.last, iso(0)) <= 1 ? 'R0g2' : 'R0g1';
  if (['R0v', 'R1', 'R2', 'R3', 'R8', 'R4a', 'R4c', 'R7p', 'R10b', 'R5'].includes(r.id)) return r.id;
  if (r.id === 'R9') { const w = pk.wetter || {}; return w.regenProzent != null && w.regenProzent < 30 ? 'R9d' : 'R9'; }
  if (r.id === 'R4p') return r.ok ? 'R4pOk' : r.kn === 'mvtest' ? 'R4pT' : e && !I.done ? 'R4p' : 'R4pR';
  if (r.auto) return 'auto';
  if (r.id === 'VL4') return 'VL4';
  if (r.id === 'R4b' || r.id === 'R6') return 'vor';
  if (r.id === 'R7') return 'R7';
  if (r.id === 'R5f') { const art = S.coach && S.coach.fitArt; if (!e) return art === 'erholt' ? 'erholt' : 'fRest'; if (art === 'bereit') return 'okBereit'; return {plus:'fPlus', hard:'fHard', rec:'fRec', taper:'fTaper', rest:'fRest'}[r.fv] || 'ok'; }
  /* 2.8: heute eine Antwort übernommen (kürzer, kleiner, frei) */
  if (I.act && I.act.aw) return I.act.aw === 'frei' || !e ? 'awFrei' : 'awKurz';
  if (!e) return ['tired', 'heavy'].includes(pk.befinden) ? 'rtMuede' : pk.kraft ? 'rtKraft' : 'rt';
  if (I.done) return 'done';
  if (r.id === 'EV') return e.vortag ? 'evVor' : 'ev';
  if (r.id === 'TP') return 'tp';
  if (r.id === 'R10a') return 'r10a';
  let pos = false; try { pos = !I.fit && (r.id === 'R5a' || r.id === 'OK') && !!coPosWahl(pk, r, false); } catch (er) { elog(er); }
  if (pos) return 'okPos';
  if (r.id === 'R5a') return 'r5a';
  if (I.fit) { const nx = pk.naechste; return S.coach && S.coach.fitArt === 'bereit' ? 'okBereit' : nx && (HARD.includes(nx.t) || ['long', 'test', 'race'].includes(nx.t)) ? 'fVor' : 'fPlan'; }
  /* 3.4: Bezug auf gestern, höchstens ein Halbsatz und nur aus Tatsachen der App (gestern gefahren und getroffen) */
  try { if (coFahrtGestern() === 'U13') return 'okGest'; } catch (er) { elog(er); }
  return 'ok';
}
function coKern(pk, r, ctx){
  const L = pk.sprache === 'en' ? 1 : 0, Lc = L ? 'en' : 'de', I = pk._i, e = pk.einheit, T = CO_TXT, w = pk.wetter || {};
  const tn = s => s ? String(s).replace(/(\d)\s*×\s*(\d)/g, '$1 × $2') : s, qq = s => s ? (L ? '“' + s + '”' : '„' + s + '“') : s, tit = s => s ? qq(tn(coTr(s, Lc))) : null;
  const V = {titel:e ? tit(e.titel) : null, dauer:e ? e.dauerMin : null, next:pk.naechste ? tit(pk.naechste.titel) : null, alt:pk.einheitPlan ? tit(pk.einheitPlan.titel) : null,
    neu:e ? coFill(T.neuMin[L], {m:Math.max(30, Math.min(60, e.dauerMin || 60))}) : null, kraft:pk.kraft ? T.kraftW[pk.kraft][L] : null, lage:r.lage, plus:r.plus,
    wx:w.gewitter ? T.wxG[L] : coFill(T.wxB[L], {boeen:w.boeen}), tempC:r.id === 'R8' ? w.tmax : w.tempC, titelG:I.yd && I.yd.titel ? tit(I.yd.titel) : null};
  let lage = coKernLage(pk, r);
  const take = (lg, i0) => { const A = CO_KERN[lg] || []; for (let k = 0; k < A.length; k++) { const j = (i0 + k) % A.length, s = coFill(A[j][L], V); if (s && coWords(s) <= CO_KERN_MAX) return {t:s, id:lg + ':' + j}; } return null; };
  /* Gewitter am Eventtag: der feste Satz der Regel */
  if (lage === 'R3' && I.evDay) { const s = coFill(T.r3ev[L], {wx:V.wx}); if (s) return {t:s, id:'R3ev'}; }
  const n = (CO_KERN[lage] || []).length, i0 = CO_KERN_VAR.includes(lage) && ctx ? coVar('kn_' + lage, n, ctx) : 0;
  return take(lage, i0) || (lage === 'R7' ? take('vor', 0) : null) || (e ? take('ok', 0) || take('kurz', 0) : take('rt', 1)) || {t:'', id:''};
}

/* ---------- Rückmeldung nach der Fahrt: Urteil (1.2) und Folge (1.3) ---------- */
/* [Kernsatz de, en] je Urteil; U13 mit Varianten (3.2). n, N: Intervalle im Ziel bzw. gesamt. */
const CO_FAHRT = {
  U0:[['Fahrt gespeichert.', 'Ride saved.']],
  U13l:[['Locker geblieben, genau wie geplant.', 'You kept it easy, exactly as planned.'], ['Dauer und Tempo haben gepasst.', 'Duration and pace were on target.'], ['Ruhig gefahren, so baut sich Grundlage auf.', "Steady and easy, that's how base is built."]],
  U13h:[['Alle Intervalle im Zielbereich. Saubere Einheit.', 'All intervals in the target range. Clean session.'], ['{n} von {N} Intervallen im Ziel. Gut umgesetzt.', '{n} of {N} intervals on target. Well done.'], ['Die Einheit saß: Leistung und Dauer im Plan.', 'Nailed it: power and duration as planned.']],
  U13long:[['Long Ride geschafft, gleichmäßig und im Plan.', 'Long ride done, steady and on plan.']],
  /* Bestätigung ohne Lob (1.5: Bedingungen nicht erfüllt oder 70 bis 84 Punkte) */
  U13n:[['Dauer und Tempo haben gepasst.', 'Duration and pace were on target.']],
  U13hn:[['{n} von {N} Intervallen im Ziel.', '{n} of {N} intervals on target.'], ['Leistung und Dauer im Plan.', 'Power and duration as planned.']],
  U12:[['Etwas kürzer als geplant, der Kern hat gepasst.', 'A bit shorter than planned, the core was right.']],
  U9:[['Deutlich kürzer als geplant.', 'Much shorter than planned.']],
  U10:[['Länger gefahren als geplant, die Intensität hat gepasst.', 'Longer than planned, intensity was right.']],
  U6:[['Für einen lockeren Tag war das zu schnell.', 'That was too fast for an easy day.']],
  U4:[['Geplant war locker, gefahren bist du Intervalle.', 'Easy was planned, you rode intervals.']],
  U7:[['Intervalle geschafft, aber härter als vorgegeben.', 'Intervals done, but harder than prescribed.']],
  U5:[['Die Intervalle lagen heute unter dem Ziel. Das kommt vor.', "Today's intervals were below target. It happens."]],
  U3:[['Das war eine lockere Fahrt, nicht die geplante Einheit.', 'That was an easy ride, not the planned session.']],
  U2:[['Als Fitness-Check zählt diese Fahrt nicht.', "This ride doesn't count as a fitness check."]],
  U1:[['Ohne Watt- und Pulsdaten kann ich die Fahrt nicht bewerten.', "Without power and heart rate data I can't assess this ride."]],
  U8:[['Die Leistung hat gepasst, dein Puls lag höher als üblich.', 'Power was right, your heart rate was higher than usual.']],
  U8w:[['Leistung im Plan. Der höhere Puls passt zur Wärme.', 'Power on plan. The higher heart rate fits the heat.']],
  U11:[['Die Werte passen, aber es fühlte sich hart an.', 'The numbers fit, but it felt hard.']],
  U14:[['Rennen geschafft.', 'Race done.']],
  Z1:[['Lockere Zusatzfahrt, passt in die Woche.', 'Easy extra ride, fits the week.']],
  Z1v:[['Zusatzfahrt gespeichert. Die Woche ist damit voller als geplant.', 'Extra ride saved. Your week is now fuller than planned.']],
  Z2:[['Zusatzfahrt mit harten Abschnitten.', 'Extra ride with hard sections.']]};
const CO_FOLGE = {
  mt:['Morgen: {t}, wie geplant.', 'Tomorrow: {t}, as planned.'], mr:['Morgen ist Ruhetag.', 'Tomorrow is a rest day.'],
  long:['Heute gut essen und trinken. Morgen: {t}.', 'Eat and drink well today. Tomorrow: {t}.'], longR:['Heute gut essen und trinken. Morgen ist Ruhetag.', 'Eat and drink well today. Tomorrow is a rest day.'],
  nn:['Nachholen musst du nichts.', 'No need to make it up.'], nnp:['Nachholen musst du nichts, der Plan läuft normal weiter.', 'No need to make it up, the plan carries on as normal.'],
  mh:['Morgen steht {t} an: heute gut essen und früh schlafen.', '{t} is up tomorrow: eat well and sleep early.'], pl:['Der Plan läuft normal weiter.', 'The plan carries on as normal.'],
  mhm:['Morgen ist {t} geplant. Schwere Beine? Dann tippe „Müde“.', '{t} is planned tomorrow. Heavy legs? Tap “Tired”.'], ruhig:['Die nächste lockere Einheit bewusst ruhig fahren.', 'Keep the next easy ride deliberately calm.'],
  vorg:['Beim nächsten Mal an die Vorgabe halten, das spart Erholung.', 'Stick to the target next time, it saves recovery.'],
  entl:['Die nächste harte Einheit ist etwas gekürzt. Rückgängig ist möglich.', 'Your next hard session is slightly shortened. You can undo this.'], bleibt:['Heute gut essen und schlafen, der Plan bleibt.', 'Eat and sleep well today, the plan stays.'],
  verl:['Passt sie noch in die Woche, verleg sie. Sonst lass sie aus.', 'If it still fits this week, move it. Otherwise skip it.'],
  test:['Hol ihn ausgeruht nach einem lockeren Tag nach.', 'Repeat it rested, after an easy day.'],
  puls:['Morgen ruhiger angehen und auf dein Gefühl achten.', 'Take it easier tomorrow and listen to your body.'], warm:['Heute mehr trinken.', 'Drink more today.'],
  hart:['Bleibt das morgen so, tippe „Müde“.', "If it's the same tomorrow, tap “Tired”."],
  race:['Jetzt zählt Erholung: morgen locker oder frei.', 'Recovery counts now: easy or off tomorrow.'],
  zvor:['Zu dieser Fahrt gibt es einen Vorschlag. Du entscheidest.', "There's a suggestion for this ride. Your call."], zl:['Morgen locker bleiben.', 'Stay easy tomorrow.'],
  teil:['Hinweg bewertet, Rückweg fehlt noch.', 'Outbound leg assessed, return leg still missing.']};
const CO_FAHRT_LOCKER = ['base', 'long', 'rec', 'com'];
/* Urteil in Rangfolge 1.2; e: Bewertung (S.p.exe) oder Zusatzfahrt (S.p.extra, o.extra) */
function coFahrtUrteil(e, o){
  o = o || {}; const x = e.x || {}, t = x.t, lock = CO_FAHRT_LOCKER.includes(t), v = e.verdict, dr = e.dr, mis = v !== 'wrong' && e.grade === 'Anderes Training als geplant';
  if (o.krank) return 'U0';
  if (o.extra) return e.cls === 'tempo' || e.cls === 'hard' ? 'Z2' : o.voll ? 'Z1v' : 'Z1';
  if (v === 'nodata') return 'U1';
  if (v === 'wrong') return t === 'test' ? 'U2' : 'U3';
  if (mis && lock) return 'U4';
  if (v === 'under') return 'U5';
  if (v === 'over' && lock) return 'U6';
  if (v === 'over' && e.iv) return 'U7';
  if (o.hs || (v === 'ok' && e.hrc && e.hrc.flag)) return ((e.a || {}).tAvg >= 25) ? 'U8w' : 'U8';
  if (t === 'race') return 'U14';
  if (dr != null && dr < .75) return 'U9';
  if (dr != null && dr > 1.3) return 'U10';
  const ex = RPEX[t] || [3, 6];
  if (v === 'ok' && ((e.rpe && e.rpe > ex[1] + 1) || e.feel === 'low')) return 'U11';
  if (dr != null && dr < .9) return 'U12';
  return 'U13';
}
/* 1.5: Lob nur, wenn alles gilt (U13 mit mindestens 85 Punkten, kein ruhiger Modus, kein Krank/Müde in den letzten 3 Tagen) */
function coFahrtLob(e, u, o){
  if (u !== 'U13' || !(e.score >= 85) || (o && o.ruhig)) return false;
  for (let k = 0; k <= 3; k++) { const f = coFeelAt(iso(-k)); if (['sick', 'neck', 'inj', 'tired', 'heavy'].includes(f)) return false; }
  return true;
}
/* Schlüssel {u, v, lob} für eine Bewertung; am Tag der Fahrt neu gerechnet (1.7: Empfinden kann U13 zu U11 machen), danach fest */
function coFahrtKey(e, o){
  o = o || {}; const today = (e.day || (e.a && e.a.day)) === iso(0);
  if (!today && e.rm && e.rm.u) return e.rm;
  const u = coFahrtUrteil(e, o), lob = coFahrtLob(e, u, o);
  return {u, v:((coDay(e.day || (e.a && e.a.day) || iso(0)) % 3) + 3) % 3, lob:lob ? 1 : 0};
}
/* Kernsatz zum Schlüssel in der Sprache L (0 de, 1 en) */
function coFahrtSatz(e, key, L){
  const x = e.x || {}, iv = Array.isArray(e.iv) ? e.iv : null, N = iv ? iv.length : 0, n = iv ? iv.filter(f => f.st === 'in').length : 0, V = {n, N:N || null};
  let tab = key.u;
  if (key.u === 'U13') {
    if (x.t === 'long') tab = key.lob ? 'U13long' : 'U13n';
    else if (iv && N) tab = key.lob ? 'U13h' : 'U13hn';
    else tab = key.lob ? 'U13l' : 'U13n';
  }
  const A = CO_FAHRT[tab] || CO_FAHRT.U13n;
  /* „Alle Intervalle …“ nur, wenn wirklich alle im Ziel lagen; sonst die Variante mit der Zahl */
  let i = key.v % A.length; if (tab === 'U13h' && n < N) i = 1; if (tab === 'U13hn' && !N) i = 1;
  return coFill(A[i][L], V) || A[A.length - 1][L];
}
/* Folge für morgen aus dem wirklichen Planstand (1.3); ändert nie den Plan */
function coFahrtFolge(e, key, pk, L){
  const F = CO_FOLGE, nx = pk && pk.naechste, tn = s => s ? String(s).replace(/(\d)\s*×\s*(\d)/g, '$1 × $2') : s, qq = s => L ? '“' + s + '”' : '„' + s + '“';
  const t = nx ? qq(tn(coTr(nx.titel, L ? 'en' : 'de'))) : null, hart = !!nx && (HARD.includes(nx.t) || nx.t === 'long' || nx.t === 'test' || nx.t === 'race');
  const f = (k, v) => coFill(F[k][L], v || {}), std = () => t ? f('mt', {t}) : f('mr'), u = key.u;
  if (u === 'U0') return '';
  if (u === 'U13') return (e.x || {}).t === 'long' ? (t ? f('long', {t}) : f('longR')) : std();
  if (u === 'U12') return f('nn');
  if (u === 'U9') return f('nnp');
  if (u === 'U10') return hart ? f('mh', {t}) : f('pl');
  if (u === 'U6' || u === 'U4') return hart ? f('mhm', {t}) : f('ruhig');
  if (u === 'U7') return f('vorg');
  if (u === 'U5') return /^Deshalb/.test(e.adj || '') ? f('entl') : f('bleibt');
  if (u === 'U3') return f('nnp'); /* „verlegen, wenn es passt“ erst mit der Prüfung mvCheck (1.4), bis dahin die vorsichtige Fassung */
  if (u === 'U2') return f('test');
  if (u === 'U8') return f('puls');
  if (u === 'U8w') return f('warm');
  if (u === 'U11') return f('hart');
  if (u === 'U14') return f('race');
  if (u === 'Z2') { let pr = false; try { pr = !!(e.prop && paLive(e.prop)); } catch (er) { elog(er); } return pr ? f('zvor') : f('zl'); }
  return f('pl');
}
/* Fahrt von heute: geplante Einheit (ganzer Tag, 1.2) vor Zusatzfahrt; {e, extra, teil} oder null */
function coFahrtHeute(){
  try {
    const p = S.p; if (!p || !S.plan) return null; const t = todayIdx(), d = iso(0), e = (p.exe || {})[S.wk + '-' + t];
    if (e && e.partial) return {e, teil:true};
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
  const h = coFahrtHeute(); if (!h || !pk || !r) return null;
  const L = pk.sprache === 'en' ? 1 : 0, e = h.e, sicher = /^R0/.test(r.id) || r.id === 'R1' || r.id === 'R2' || r.id === 'R4p' || !!r.hs;
  if (h.teil) return {kern:CO_FOLGE.teil[L], folge:'', ersetzt:false, teil:true, e};
  const x = S.plan[todayIdx()] || {}, krank = ['sick', 'neck', 'inj'].includes(x.feel) || /^R0/.test(r.id);
  let voll = false; try { if (h.extra) { const wt = xrWeekTss(todayIdx()); voll = wt.planned > 0 && wt.act > 1.1 * wt.planned; } } catch (er) { elog(er); }
  const hs = !h.extra && pk._i.hs && pk._i.hs.id === e.rid ? pk._i.hs : null;
  const key = coFahrtKey(e, {krank, extra:!!h.extra, voll, hs, ruhig:sicher || r.id === 'VL4'});
  if (!h.extra && JSON.stringify(e.rm || null) !== JSON.stringify(key)) { e.rm = key; try { save(); } catch (er) { elog(er); } }
  return {kern:coFahrtSatz(e, key, L), folge:sicher ? '' : coFahrtFolge(e, key, pk, L), ersetzt:!sicher, key, e, extra:!!h.extra};
}
/* Zeile im Logbuch an der Fahrt: Urteil ohne Folge (die galt nur am Tag der Fahrt). l: Logbuch-Eintrag, live: Bewertung im Plan */
function coFahrtLb(id, l, live){
  try {
    if (!coOn()) return '';
    const L = lang() === 'en' ? 1 : 0; let e = null, key = null;
    if (live && live.cls && !live.verdict) { e = live; key = {u:coFahrtUrteil(live, {extra:true}), v:0, lob:0}; }
    else if (live && live.verdict) { e = live; key = live.rm && live.rm.u ? live.rm : coFahrtKey(live, {}); }
    else if (l && l.k === 'p' && l.verdict) { e = {verdict:l.verdict, grade:l.grade, score:l.score, dr:l.sm ? (l.am || 0) / l.sm : null, x:{t:l.t}}; key = l.rm && l.rm.u ? l.rm : {u:coFahrtUrteil(e, {}), v:0, lob:0}; }
    else if (l && l.k === 'x') { e = {cls:l.cls}; key = {u:coFahrtUrteil(e, {extra:true}), v:0, lob:0}; }
    if (!e || !key) return '';
    const s = coFahrtSatz(e, key, L); return s ? `<span class="flex items-start gap-2"><span aria-hidden="true" style="color:var(--coach);display:flex;flex:none;margin-top:1px">${svgI(CO_IC, 18)}</span><span><b>Coach:</b> <span data-noi18n lang="${L ? 'en' : 'de'}">${esc(s)}</span></span></span>` : '';
  } catch (er) { elog(er); return ''; }
}

/* ---------- Antworten in der Karte (Teil 2) ---------- */
/* Bildstand-Korrektur 3: am normalen Trainingstag „Bin bereit“, „Richtig Bock“, „Plan anpassen“; die Gründe (müde, krank, Zeit,
   Lust, geht nicht) stehen erst nach „Plan anpassen“ unter „Was passt heute nicht?“. Am Ruhetag nur „Gut erholt“ und „Noch müde“. */
const CO_AW_L = {bereit:'Bin bereit', bock:'Richtig Bock', anders:'Plan anpassen', erholt:'Gut erholt', muedeR:'Noch müde', muede:'Bin müde', krank:'Bin krank', zeit:'Wenig Zeit', lust:'Keine Lust', geht:'Geht heute nicht', frei:'Heute frei'};
const CO_AW_FIT = ['bereit', 'bock', 'erholt'];
/* offene Auswahl in der Karte: {d (heute), k:'anders'|'krank'|'zeit'|'lust'|'frei'|'erk', min, res} */
let coAw = null, coMehrAuf = false;
/* F51: Kacheln. Alle Antwort- und Regel-Knöpfe der Karte stehen in einem Raster mit gleich breiten Spalten und gleich hohen
   Zeilen (.cokach). Die Spaltenzahl gilt für die ganze Karte (--cokn am Abschnitt): drei, wenn alle Texte hineinpassen, sonst
   zwei oder eine. coKa sammelt beim Aufbau die Texte je Gruppe in coKaL, coCard rechnet daraus mit coKaCols die Spalten. */
let coKaL = [];
function coKaCols(G){
  const all = G.flat().map(l => { try { return trTxt(l); } catch (e) { return l; } }); if (!all.length) return 1;
  const n = Math.max(...G.map(g => g.length)), w = Math.max(...all.map(l => Math.max(...String(l).split(/[\s-]+/).map(q => q.length)))), t = Math.max(...all.map(l => String(l).length));
  return Math.max(1, Math.min(n, w <= 11 && t <= 22 ? 3 : w <= 18 && t <= 38 ? 2 : 1));
}
/* items: [{h: Knopf, l: sichtbarer Text}]; eng: schließt ohne Abstand an das Raster darüber an */
function coKa(items, o){
  items = (items || []).filter(Boolean); if (!items.length) return ''; o = o || {}; coKaL.push(items.map(q => q.l));
  return `<div class="cokach ${o.eng ? 'mt-2' : 'mt-3'}"${o.id ? ` id="${esc(o.id)}"` : ''}${o.aria ? ` role="group" aria-label="${esc(o.aria)}"` : ''}>${items.map(q => q.h).join('')}</div>`;
}
const coKaBtn = (fn, l, main, extra) => ({l, h:`<button class="${main ? 'btn' : 'ghost'} coaw" ${extra || ''}onclick="${fn}">${l}</button>`});
const coAwNow = () => (coAw && coAw.d === iso(0) ? coAw : (coAw = null));
/* Sperrtabelle 2.14: {k: Kacheln der Zeile, alle: Gründe hinter „Plan anpassen“ (Befinden zuerst, dann Zeit, Lust, Verschieben)}.
   Höchstens drei Kacheln. Gibt es keine positive Antwort (z. B. heute schon müde gemeldet), stehen die Gründe direkt in der Zeile.
   Hat die Regel schon einen Vorschlag mit Knopf, entfällt die Zeile in coAwUi (je Karte eine Kachelgruppe). */
function coAwSet(pk, r, fahrt){
  const I = pk._i, e = pk.einheit, x = (S.plan || [])[I.t] || {}, out = {k:[], alle:[], bock:false};
  if (fahrt || I.done) return out; /* 1.7: nach der Fahrt nur die Abfrage an der Bewertung */
  if (r.id === 'R0k' && !(r.k >= 1)) return out; /* krank, Tag 0: nur die Krank-Wege im Befinden der Heute-Karte */
  const ride = !!e, mued = x.feel === 'tired' || x.feel === 'heavy';
  if (!ride) { if (r.id !== 'R0v' && (!x.feel || mued)) out.k = ['erholt', 'muedeR']; return out; }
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
  out.bock = pos && coAwFitArt() === 'bock' ? true : pos && !r.calm && !r.hs && !r.auto && !I.hs && !I.evDay && !e.eventTag && !I.act && !I.xAd && ['OK', 'R5a', 'R5f', 'R10a', 'TP', 'R9'].includes(r.id);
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
  const st = CO_AW_FIT.includes(k) ? `aria-pressed="${coAwFitArt() === k}" ` : k === 'muedeR' ? `aria-pressed="${x.feel === 'tired' || x.feel === 'heavy'}" ` : ['muede', 'geht'].includes(k) ? '' : `aria-expanded="${!!a && (a.k === k || (k === 'anders' && !!set && (set.alle || []).includes(a.k)))}" `;
  return coKaBtn(`coAwTip('${ja(k)}')`, CO_AW_L[k], main, `data-aw="${esc(k)}" ${st}`);
}
function coAwTip(k){
  const t = todayIdx(); coMsg = '';
  /* positive Antwort: speichert wie „Fit und motiviert“ (coFitMark, Plan bleibt); ein zweiter Tipp nimmt sie zurück */
  if (CO_AW_FIT.includes(k)) { coAw = null; if (coAwFitArt() === k) return coFitUndo(); const x = S.plan[t] || {}; if (k === 'erholt' && (x.feel === 'tired' || x.feel === 'heavy')) { try { undo(t); } catch (e) { elog(e); } } /* „Noch müde“ von heute zurücknehmen */ return coFitMark(t, k === 'bock' ? '' : k); }
  if (k === 'muede' || k === 'muedeR') { coAw = null; const x = S.plan[t] || {}; if (k === 'muedeR' && (x.feel === 'tired' || x.feel === 'heavy')) { try { undo(t); } catch (e) { elog(e); render(); } return; } return coAwFeel('tired'); }
  if (k === 'geht') { coAw = null; let r = null; try { r = coRule(coPack()); } catch (e) { elog(e); } mvAskGo(t); if (mvAsk) { mvAsk.co = 'mv'; mvAsk.cor = r ? r.id : ''; render(); } return; }
  coAw = coAwNow() && coAw.k === k ? null : {d:iso(0), k}; render();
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
function coAwZeit(min){ let res = null; try { res = coAwZeitRes(min); } catch (e) { elog(e); } coAw = {d:iso(0), k:'zeit', min, res}; render(); }
function coAwZeitJa(){
  const a = coAwNow(); if (!a || a.k !== 'zeit' || !a.res || !a.res.ok) return;
  let now = null; try { now = coAwZeitRes(a.min); } catch (e) { elog(e); }
  if (!now || !now.ok || now.sig !== a.res.sig || !now.ex || now.ex.k !== 'cut') { coAw = null; coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); } /* W12 */
  const ex = now.ex; S.coach = S.coach || {};
  coRun('Antwort an den Coach: Wenig Zeit heute', () => { S.plan[ex.i] = {...ex.y, coSrc:1}; note(`${DAYS[ex.i]} gekürzt`, `Heute kürzer: Die Einheit dauert jetzt ${mm(ex.y.m)} Nachholen musst du nichts.`, -1); save(); });
  S.coach.act = {d:iso(0), r:'AW', k:'easy', aw:'zeit'}; coAw = null; save(); render();
}
/* „Keine Lust“: kleinste sinnvolle Einheit je Tagestyp (2.2). {y (neue Einheit), was:[de, en], rollen (zweite Wahl, E1 = c), frei, text} */
function coAwMini(x, pk){
  const I = pk._i, r5 = m => Math.round(m / 5) * 5;
  if (!x || !(x.m > 0)) return null;
  if (x.t === 'com' || x.parts) return {text:['Fahr den Weg ganz locker. Geht es gar nicht, wähle in der Woche „Heute nicht pendeln“.', 'Ride the commute really easy. If that is too much, choose “No commute today” in the week view.']};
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
  if (x.t === 'long') { const m = r5(Math.max(60, Math.min(90, x.m / 2))); return m < x.m ? {y:{...D('base', 'Grundlage Z2', m, 56, 72, '90 U/min', `${mm(m)} locker in Zone 2, ohne Rampen und Intervalle.`, '')}} : null; }
  const m = r5(Math.max(30, Math.min(60, x.m / 2))); return m < x.m ? {y:{...x, m, hi:Math.min(x.hi || 70, 70), iv:null, n:x.n + ' (kurz)', st:`${mm(m)} locker in Zone 2.`}} : {frei:true, text:['Die Einheit ist schon kurz.', 'The session is already short.']};
}
function coAwLustJa(wie){
  const a = coAwNow(); if (!a || a.k !== 'lust') return; const t = todayIdx(), x = S.plan[t]; let pk = null, mi = null;
  try { pk = coPack(); mi = coAwMini(x, pk); } catch (e) { elog(e); }
  if (!pk || !mi || x.adapted || S.done[t] || (pk._i.act && CO_PLAN.includes(pk._i.act.k))) { coAw = null; coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  S.coach = S.coach || {};
  const why = 'Antwort an den Coach: Keine Lust';
  if (wie === 'frei') coRun(why, () => { blockDay(t, true); save(); });
  else if (wie === 'rollen') coRun(why, () => { S.plan[t] = {...D('base', 'Locker rollen', Math.max(30, Math.min(45, x.m)), 50, 65, '90 U/min', 'Ganz locker rollen, so wie es sich gut anfühlt.', 'Die harte Einheit musst du nicht nachholen.'), adapted:true, orig:x, coSrc:1}; note(`${DAYS[t]}: locker rollen`, 'Auf deine Antwort hin steht heute nur lockeres Rollen im Plan. Nachholen ist nicht nötig.', t); save(); });
  else if (mi.y) coRun(why, () => { S.plan[t] = {...mi.y, adapted:true, orig:x, coSrc:1}; note(`${DAYS[t]}: kleinere Einheit`, `Auf deine Antwort hin steht heute „${mi.y.n}“ (${mm(mi.y.m)}) im Plan. Nachholen ist nicht nötig.`, t); save(); });
  else return;
  S.coach.act = {d:iso(0), r:'AW', k:'easy', aw:'lust'}; coAw = null; save(); render();
}
function coAwFreiJa(){ const t = todayIdx(); if (!S.plan[t] || !(S.plan[t].m > 0)) { coAw = null; return render(); } S.coach = S.coach || {}; coRun('Antwort an den Coach: Heute frei', () => { blockDay(t, true); save(); }); S.coach.act = {d:iso(0), r:'AW', k:'rest', aw:'frei'}; coAw = null; save(); render(); }
/* Auswahl unter der Knopfzeile */
function coAwPanel(pk, set){
  const a = coAwNow(); if (!a) return '';
  const L = pk.sprache === 'en' ? 1 : 0, t = pk._i.t, x = S.plan[t] || {}, e = pk.einheit;
  const b = (fn, l, main) => coKaBtn(fn, l, main), ka = items => coKa(items);
  /* ohne Rahmen und seitlichen Abstand, damit die Kacheln der Auswahl genauso breit sind wie die der Zeile darüber */
  const zu = b('coAwZu()', 'Doch nicht', false), box = inner => `<div class="mt-3 pt-3" id="fx-coaw" style="border-top:1px solid var(--line)">${inner}</div>`;
  const tn = s => s ? String(s).replace(/(\d)\s*×\s*(\d)/g, '$1 × $2') : s, qq = s => L ? '“' + s + '”' : '„' + s + '“', tit = s => qq(tn(coTr(s, L ? 'en' : 'de'))), dau = m => L ? (m >= 60 && m % 60 === 0 ? m / 60 + ' h' : m + ' min') : mm(m);
  const fo = (k, l, s) => `<button class="feelo" style="min-height:44px" onclick="${k}"><b>${l}</b>${s ? `<span>${s}</span>` : ''}</button>`;
  if (a.k === 'krank') {
    const F = FEELS.filter(f => ['neck', 'sick', 'inj'].includes(f[0]));
    return box(`<p class="text-sm font-semibold">Was trifft es am besten?</p><div class="mt-2 grid gap-2" style="grid-auto-rows:1fr">${F.map(f => fo(`coAwFeel('${ja(f[0])}')`, f[1], f[2])).join('')}</div>
      ${ka([b('coAwAlle()', 'Alle Stufen', false), zu])}`);
  }
  /* „Noch angeschlagen“ bei einer Erkältung von gestern, Einheit heute noch nicht angepasst: erst der Vorschlag, dann „Übernehmen“ (2.0) */
  if (a.k === 'erk') {
    let y = null; try { y = feelPlan(x.adapted && x.orig ? x.orig : x, 'neck'); } catch (er) { elog(er); }
    const kopf = y && y.n && x.n ? esc(L ? `${tit(y.n)} (${dau(y.m)}) instead of ${tit(x.n)} (${dau(x.m)}).` : `${tit(y.n)} (${dau(y.m)}) statt ${tit(x.n)} (${dau(x.m)}).`) : esc(L ? 'Ride only easy and shorter today.' : 'Heute nur locker und kürzer fahren.');
    return box(`<p class="text-sm" data-noi18n lang="${L ? 'en' : 'de'}"><b>${L ? 'Suggestion:' : 'Vorschlag:'}</b> ${kopf}</p><p class="mt-1 text-sm" style="color:var(--mute)">Nachholen musst du nichts.</p>
      ${ka([b("coIllErk('ja')", 'Übernehmen', true), b("coIllErk('nein')", 'Plan so lassen', false), zu])}`);
  }
  if (a.k === 'anders') return box(`<p class="text-sm font-semibold">Was passt heute nicht?</p>${ka([...(set.alle || []).map(k => coAwBtn(k, false)), zu])}`);
  if (a.k === 'zeit' && !a.min) return box(`<p class="text-sm font-semibold">Wie viel Zeit hast du heute?</p>${ka([...coAwZeiten(x).map(m => b(`coAwZeit(${m})`, `${m} Min.`, false)), zu])}`);
  if (a.k === 'zeit') {
    const r = a.res;
    if (!r || !r.ok || !r.ex || !r.ex.y) return box(`<p class="text-sm font-semibold">Das ändere ich so nicht</p><p class="mt-1 text-sm">${esc((r && r.grund) || 'Für diese Zeit gibt es keinen passenden Vorschlag.')}</p>${ka([b("coAwTip('zeit')", 'Andere Zeit', false), zu])}`);
    const y = r.ex.y;
    return box(`<p class="text-sm" data-noi18n lang="${L ? 'en' : 'de'}"><b>${L ? 'Suggestion:' : 'Vorschlag:'}</b> ${esc(L ? `${tit(y.n)} (${dau(y.m)}) instead of ${tit(x.n)} (${dau(x.m)}).` : `${tit(y.n)} (${dau(y.m)}) statt ${tit(x.n)} (${dau(x.m)}).`)}</p>
      <p class="mt-1 text-sm" style="color:var(--mute)">${y.iv && x.iv ? '<span>Leistung und Pausen bleiben, wie sie sind.</span> ' : y.t === x.t ? '<span>Die Zone bleibt, wie sie ist.</span> ' : ''}<span>Nachholen musst du nichts.</span></p>
      ${ka([b('coAwZeitJa()', 'Übernehmen', true), b("coAwTip('zeit')", 'Andere Zeit', false), zu])}`);
  }
  if (a.k === 'lust') {
    let mi = null; try { mi = coAwMini(x, pk); } catch (er) { elog(er); }
    if (!mi) return box(`<p class="text-sm">Die Einheit ist schon kurz.</p>${ka([zu])}`);
    const kopf = mi.y ? `<p class="text-sm" data-noi18n lang="${L ? 'en' : 'de'}"><b>${L ? 'Suggestion:' : 'Vorschlag:'}</b> ${esc(L ? `${tit(mi.y.n)} (${dau(mi.y.m)}) instead of ${tit(x.n)} (${dau(x.m)}).` : `${tit(mi.y.n)} (${dau(mi.y.m)}) statt ${tit(x.n)} (${dau(x.m)}).`)}</p>` : '';
    const text = mi.text ? `<p class="${kopf ? 'mt-1 ' : ''}text-sm" data-noi18n lang="${L ? 'en' : 'de'}">${esc(mi.text[L])}</p>` : '';
    const zehn = mi.y ? `<p class="mt-1 text-sm" data-noi18n lang="${L ? 'en' : 'de'}">${L ? 'Start and decide after 10 minutes. Stopping then is fine.' : 'Fahr los und entscheide nach 10 Minuten. Hörst du dann auf, ist das in Ordnung.'}</p>` : '';
    const frei = mi.frei ? '<p class="mt-1 text-sm" style="color:var(--mute)">Ein freier Tag kostet keine Form.</p>' : '';
    const kn = [mi.y ? b("coAwLustJa('mini')", 'Übernehmen', true) : null, mi.rollen ? b("coAwLustJa('rollen')", 'Nur locker rollen', false) : null, mi.frei ? b("coAwLustJa('frei')", 'Heute frei', !mi.y && !!mi.gleich) : null, mi.mv ? b("coAwTip('geht')", 'Fitness-Check verschieben', true) : null, zu];
    return box(`${kopf}${text}${zehn}${frei}${ka(kn)}`);
  }
  if (a.k === 'frei') {
    return box(`<p class="text-sm" data-noi18n lang="${L ? 'en' : 'de'}">${esc(e ? (L ? `${tit(x.n)} is dropped this week. No need to make it up, a single session hardly matters in the overall plan.` : `${tit(x.n)} entfällt diese Woche. Nachholen ist nicht nötig, eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht.`) : '')}</p>
      ${ka([b('coAwFreiJa()', 'Übernehmen', true), zu])}`);
  }
  return '';
}
/* Je Karte höchstens eine Kachelgruppe: Hat die Nachricht eigene Knöpfe (Regel, Frage nach Krankheit, „Plan angepasst“),
   entfällt die Kachelzeile der Antworten (eigen). Bildstand-Korrektur 3: Dort steht auch keine Textzeile mehr („Müde oder krank
   melden“, „Krank melden“, „Befinden ändern“); krank melden geht über „Plan anpassen“ bzw. das Befinden der Heute-Karte.
   Steht die Frage nicht schon im Kernsatz und ist noch nichts gewählt, bekommt die Zeile eine kurze Frage als Überschrift. */
function coAwUi(pk, r, fahrt, eigen, frage){
  let set = null; try { set = coAwSet(pk, r, fahrt); } catch (e) { elog(e); return ''; }
  const ks = set.k; if (eigen || !ks.length) return '';
  const L = pk.sprache === 'en' ? 1 : 0, x = (S.plan || [])[pk._i.t] || {}, gew = !!coAwFitArt() || (!pk.einheit && !!x.feel);
  const f = !frage || gew ? null : pk.einheit ? ['Passt das heute für dich?', 'Does that work for you today?'] : CO_ILLQ_F;
  return (f ? `<p class="mt-3 text-sm font-semibold" id="fx-coawf" data-noi18n lang="${L ? 'en' : 'de'}">${f[L]}</p>` : '') + coKa(ks.map(k => coAwBtn(k, false, set)), {id:'fx-coawz', aria:f ? f[0] : 'Antworten', eng:!!f}) + coAwPanel(pk, set);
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
/* ---------- „Wie war’s?“ nach der Fahrt: schnelle Anstrengungs-Rückmeldung in der Karte ----------
   Kein zweites Maß: geschrieben wird das vorhandene Feld rpe der Bewertung über exeFeel (13), gemessen an der dort
   hinterlegten Erwartung je Einheit (RPEX, 1 bis 10). „Passend“ ist die Mitte der Erwartung, „Leicht“ liegt darunter,
   „Hart“ mehr als einen Punkt darüber (ab dort gilt die Fahrt in der Bewertung und im Urteil U11 als härter als vorgesehen). */
let coRpeAuf = false;
const CO_RPE_L = {l:'Leicht', p:'Passend', h:'Hart'};
function coRpeEx(e){ return RPEX[(e.x || {}).t] || [3, 6]; }
function coRpeWert(e, k){ const ex = coRpeEx(e); return k === 'l' ? Math.max(1, ex[0] - 2) : k === 'h' ? Math.min(10, ex[1] + 2) : Math.round((ex[0] + ex[1]) / 2); }
function coRpeStufe(e){ const ex = coRpeEx(e); return !e.rpe ? '' : e.rpe < ex[0] ? 'l' : e.rpe > ex[1] ? 'h' : 'p'; }
function coRpeSet(k){
  const h = coFahrtHeute(); if (!h || h.extra || h.teil || !CO_RPE_L[k]) return;
  coRpeAuf = false; coMsg = ''; exeFeel(S.wk, todayIdx(), 'rpe', coRpeWert(h.e, k));
}
function coRpeUi(fr){
  if (!fr || fr.teil || fr.extra || !fr.e || (fr.key && fr.key.u === 'U0')) return '';
  const e = fr.e, st = coRpeStufe(e);
  if (e.rpe && !coRpeAuf) return `<p class="mt-2 text-sm" id="fx-corpe" style="color:var(--mute)"><span>Anstrengung:</span> <b style="color:var(--ink)">${CO_RPE_L[st]}</b> <span data-noi18n>(${esc(e.rpe)}/10)</span> <button class="colink" onclick="coRpeAuf=true;render()">Ändern</button></p>`;
  return `<div id="fx-corpe"><p class="mt-3 text-sm font-semibold">Wie war’s?</p>${coKa(['l', 'p', 'h'].map(k => coKaBtn(`coRpeSet('${ja(k)}')`, CO_RPE_L[k], false, `aria-pressed="${st === k}" `)), {eng:true, aria:'Wie war’s?'})}</div>`;
}
/* Unter der Rückmeldung: Anstrengung, dann als ruhige Textzeile „Zur Fahrt-Bewertung“ (Befinden: Heute-Karte) */
function coFahrtUi(pk, r, fr, eigen){
  if (!fr) return '';
  return `${eigen ? '' : coRpeUi(fr)}${fr.teil ? '' : '<div class="colinks mt-1"><button class="colink" onclick="coFahrtAuf()">Zur Fahrt-Bewertung</button></div>'}`;
}
/* ---------- Bildstand-Korrektur 3: Positives vom Coach ----------
   Unter dem Kernsatz steht höchstens EINE positive Zeile je Tag, und nur, wenn sie stimmt. Keine neue Kennzahl: Alles kommt aus
   vorhandenen Werten (Haken und Fahrten der Woche, Wochenbilanz impBal/impact, Wochenrückblicke p.wh, Bewertungen p.exe,
   Formkurve vzRows). Nie im ruhigen Modus (R0, R1, R2, VL4), nie bei Puls-Hinweis, auffälligen Morgenwerten,
   Überlastungszeichen, automatischer Entlastung, Vorschlägen (R4, R6, R7), Wetterwarnung, nach einem Ausfall gestern oder einer
   übernommenen Änderung heute, nie bei müde, platt, krank, erkältet, Schmerzen in den letzten 3 Tagen (AN-2, AN-3).
   Gedächtnis S.coach.pos = {d, a, l:{Art: Datum}} (Teil von S.coach und damit der Sicherung; geht in kein Paket und keine
   Push-Nachricht): heute bleibt die einmal gewählte Art, dieselbe Art steht nie an zwei Tagen hintereinander, sonst kommt
   die am längsten nicht gezeigte zuerst.
   Die Antwort auf „Bin bereit“ (coBereitSatz) nimmt denselben Platz ein und ersetzt die Zeile. */
const CO_POS = {
  woche:['{d} von {n} Einheiten geschafft, die Woche läuft.', '{d} of {n} sessions done, the week is on track.'],
  wocheAlle:['Alle {n} Einheiten dieser Woche geschafft.', 'All {n} sessions of this week done.'],
  konst:['Seit {wo} Wochen alle Schlüsseleinheiten gefahren. Diese Regelmäßigkeit baut Form auf.', 'All key sessions ridden for {wo} weeks. That consistency builds form.'],
  form:['Deine Fitness steigt seit zwei Wochen. Das Training kommt an.', 'Your fitness has been rising for two weeks. The training is paying off.'],
  ziel:['Noch {wo} Wochen bis zum {ev}, du liegst im Plan.', '{wo} weeks to your {ev}, you are on plan.']};
const CO_POS_ART = ['woche', 'konst', 'form', 'ziel'];
const CO_POS_ZW = [['zwei', 'two'], ['drei', 'three'], ['vier', 'four'], ['fünf', 'five'], ['sechs', 'six'], ['sieben', 'seven'], ['acht', 'eight'], ['neun', 'nine'], ['zehn', 'ten'], ['elf', 'eleven'], ['zwölf', 'twelve']];
const CO_POS_KEY = ['long', 'sst', 'thr', 'vo2'];
/* darf heute überhaupt etwas Positives stehen? */
function coPosFrei(pk, r){
  const I = pk._i;
  if (!r || r.calm || r.hs || r.auto || !['OK', 'R5a', 'RT', 'TP', 'R9'].includes(r.id)) return false;
  if (I.hs || I.ovl.length || pk.morgen.n > 0 || I.yd.miss || I.yd.hard || I.act || I.lucke || I.ill.lv || I.ill.inj || I.evDay) return false;
  for (let k = 0; k <= 3; k++) { if (coFeelAt(iso(-k))) return false; }
  try { if (coFahrtGestern() === 'U13') return false; } catch (e) { elog(e); } /* der Kernsatz nennt dann schon die gelungene Fahrt von gestern (3.4) */
  return true;
}
/* a) Wochenfortschritt: erledigte (Haken oder Fahrt) von geplanten Einheiten der laufenden Woche, Pendeln zählt nicht (wie coErf).
   Nur ab 2 erledigten und wenn in der Wochenbilanz nichts fehlt (impBal: weder gestrichen noch verpasst noch kürzer gefahren). */
function coPosWoche(){
  const B = impBal(); if (!B || B.lost > 0) return null; let n = 0, d = 0;
  S.plan.forEach((x, i) => { const o = pOrig(S.plan, i) || x; if (!o || !(o.m > 0) || o.t === 'rest' || o.t === 'com') return; n++; if ((S.done || {})[i] || (S.actual && S.actual[i])) d++; });
  return d >= 2 && d <= n ? {k:d === n ? 'wocheAlle' : 'woche', v:{d, n}} : null;
}
/* Vorwoche w vollständig? true, false oder null (Erholungswoche ohne volle Bilanz: zählt nicht, unterbricht nicht).
   Voll heißt: laut Wochenrückblick alle Einheiten erledigt (p.wh), oder jede Schlüsseleinheit (Long Ride, Intervalle) hat einen
   Haken (nur Vorwoche, S.prevPlan) bzw. eine Bewertung, die nicht „andere Einheit“ lautet (p.exe). */
function coPosWocheVoll(w){
  const p = S.p, h = (p.wh || {})[w]; if (!h || !(h.n > 0)) return false;
  if (h.nd >= h.n) return true;
  const pp = S.prevPlan && S.prevPlan.w === w ? S.prevPlan : null, plan = pp ? pp.plan || [] : genWeek(p, w), K = [];
  plan.forEach((x, i) => { const o = pOrig(plan, i) || x; if (o && o.m > 0 && CO_POS_KEY.includes(o.t)) K.push(i); });
  const ok = i => { const e = (p.exe || {})[w + '-' + i]; return !!(pp && (pp.done || {})[i]) || !!(e && !e.partial && e.verdict && e.verdict !== 'wrong'); };
  let rec = !!h.rec; try { rec = rec || !!recWk(p, w); } catch (e) { elog(e); }
  if (K.length && K.every(ok)) return true;
  return rec ? null : false;
}
/* b) Konstanz: mindestens 2 volle Wochen direkt vor der laufenden; in der laufenden Woche fehlt nichts */
function coPosKonst(){
  const B = impBal(); if (B && B.lost > 0) return null; let c = 0;
  for (let w = S.wk - 1; w >= 1 && c < 12; w--) { const v = coPosWocheVoll(w); if (v === false) break; if (v) c++; }
  return c >= 2 ? {k:'konst', v:{wo:c}} : null;
}
/* c) Fitness (CTL der Formkurve) steigt seit zwei Wochen: heute über vor 7 Tagen über vor 14 Tagen, zusammen mindestens 3 Punkte
   (die Schwelle „steigt leicht“ aus coFT, hier auf 14 statt 28 Tage), ab 42 Datentagen, mit Watt- oder Pulsdaten, Frische nicht
   „sehr müde“ (coFS). Die Zahl selbst erscheint nie im Text. */
function coPosForm(pk){
  if (pk.datentage < 42 || pk._i.noData || pk._i.rec || pk._i.taper) return null; const f = pk.form; if (!f || f.frische == null || coFS(f.frische) <= 1) return null;
  const R = vzRows(); if (!R) return null; const at = d => { const q = R.rows.find(z => z.day === d); return q ? q.ctl : null; }, a = at(iso(0)), b = at(iso(-7)), c = at(iso(-14));
  return a != null && b != null && c != null && a > b && b > c && coFT(a - c) !== '0' && coFT(a - c) !== 'm' ? {k:'form', v:{}} : null;
}
/* c) Ziel: Event in mindestens 2 Wochen, Wochenbilanz ohne Befund („Ziel bleibt erreichbar“: impact() leer oder Stufe ok, in der
   laufenden Woche fehlt nichts) und in den letzten 7 Tagen jede geplante Einheit erledigt (coErf) */
function coPosZiel(pk, L){
  const P = pk.plan, t = P.eventInTagen, erf = pk.erfuellung || {}; if (!P.eventArt || !(t >= 14) || !(erf.n7 >= 2) || erf.d7 < erf.n7) return null;
  const B = impBal(); if (B && B.lost > 0) return null; const r = impact(); if (r && r.lvl !== 'ok') return null;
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
  const txt = q => q ? coFill(CO_POS[q.k][L], q.v) : '';
  if (m.d === today && CO_POS_ART.includes(m.a)) { const t = txt(coPosKand(m.a, pk, L)); return t ? {a:m.a, t} : null; }
  const gest = iso(-1), A = CO_POS_ART.filter(a => l[a] !== gest).sort((a, b) => String(l[a] || '').localeCompare(String(l[b] || '')));
  for (const a of A) {
    const t = txt(coPosKand(a, pk, L)); if (!t) continue;
    if (merk) { const l2 = {}; CO_POS_ART.forEach(k => { if (typeof l[k] === 'string') l2[k] = l[k]; }); l2[a] = today; c.pos = {d:today, a, l:l2}; try { save(); } catch (e) { elog(e); } }
    return {a, t};
  }
  return null;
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
  rec:[['Heute nur die Beine bewegen: kleiner Gang, ganz locker. Das hilft der Erholung.', 'Just move your legs today: small gear, really easy. That helps recovery.'],
    ['Lockeres Rollen. Fühlt es sich fast zu leicht an, ist es genau richtig.', 'Easy spinning. If it feels almost too easy, it is just right.']],
  sst:[['Sweet Spot ist fordernd, aber kontrolliert. Fahr die Intervalle gleichmäßig und beginne nicht zu schnell.', 'Sweet spot is demanding but controlled. Ride the intervals evenly and do not start too fast.'],
    ['Heute geht es um lange, gleichmäßige Belastung. Bleib im Zielbereich und atme ruhig.', 'Today is about long, even efforts. Stay in the target range and breathe calmly.']],
  thr:[['An der Schwelle zählt Gleichmäßigkeit. Beginne das erste Intervall bewusst ruhig.', 'At threshold, evenness counts. Start the first interval deliberately calm.'],
    ['Heute wird es hart, aber gleichmäßig. Nutz die Pausen ganz zum Erholen.', 'Hard but even today. Use the breaks fully to recover.']],
  vo2:[['Kurze, harte Intervalle für deine Sauerstoffaufnahme. Fahr dich gut ein und roll die Pausen ganz locker.', 'Short, hard intervals for your oxygen uptake. Warm up well and spin the breaks really easy.'],
    ['Heute wird es kurz und intensiv. Teil dir die Kraft so ein, dass auch das letzte Intervall sauber bleibt.', 'Short and intense today. Pace yourself so the last interval stays clean too.']],
  test:[['Fitness-Check: gut einfahren, gleichmäßig beginnen und zum Ende hin steigern.', 'Fitness check: warm up well, start evenly and build towards the end.'],
    ['Heute misst du, wo du stehst. Ein ruhiger Beginn bringt ein ehrliches Ergebnis.', 'Today you measure where you stand. A calm start gives an honest result.']],
  com:[['Pendeln zählt als lockere Grundlage. Fahr entspannt und plane ein paar Minuten Puffer ein.', 'Commuting counts as easy base. Ride relaxed and allow a few minutes of buffer.'],
    ['Der Arbeitsweg bringt dir heute Bewegung. Locker bleiben reicht völlig.', 'Your commute gives you movement today. Staying easy is plenty.']],
  taper:[['Im Tapering zählt Frische: kurz fahren, locker bleiben, Kraft sparen.', 'In the taper, freshness counts: ride short, stay easy, save your strength.'],
    ['Kurz und frisch. Das Training ist gemacht, jetzt darf es wirken.', 'Short and fresh. The training is done, now it can take effect.']],
  recw:[['Erholungswoche: Die Einheiten sind bewusst klein. Jetzt wird aus Training Form.', 'Recovery week: the sessions are small on purpose. Training turns into form now.'],
    ['Heute bewusst locker. In der Erholungswoche verarbeitet der Körper die letzten Wochen.', 'Deliberately easy today. In the recovery week your body absorbs the last weeks.']]};
const CO_BEREIT_MAX = 20;
function coBereitSatz(pk, r){
  const I = pk._i, e = pk.einheit; if (!e || !I.fit || I.done || I.evDay || e.eventTag || !r || !(r.id === 'R5f' || r.id === 'OK') || !(S.coach && S.coach.fitArt === 'bereit')) return '';
  const L = pk.sprache === 'en' ? 1 : 0, A = CO_BEREIT[I.taper ? 'taper' : e.test ? 'test' : I.rec ? 'recw' : I.xAd && !CO_FAHRT_LOCKER.includes(e.t) ? '' : e.t];
  if (!A) return ''; const n = A.length, i = ((coDay(iso(0)) % n) + n) % n;
  return A[i][L];
}
/* Zeile unter dem Kernsatz: Antwort auf „Bin bereit“, sonst das Positive des Tages. Nicht neben der Rückmeldung nach der Fahrt
   (dort steht das Lob im Urteil) und nicht, wenn heute schon „Richtig Bock“ oder „Gut erholt“ beantwortet ist (Kernsatz). */
function coPosUi(pk, r, fr){
  if (fr) return '';
  let t = '', a = 'bereit'; try { t = coBereitSatz(pk, r); } catch (e) { elog(e); }
  if (!t && !coFitHeute()) { let q = null; try { q = coPosWahl(pk, r, true); } catch (e) { elog(e); } if (q) { t = q.t; a = q.a; } }
  return t ? `<p class="mt-2 text-sm" id="fx-copos" data-pos="${esc(a)}">${esc(t)}</p>` : '';
}
/* „Mehr“: der bisherige Bericht (Begründung, Details, Spruch), aufklappbar; Sicherheitssätze stehen außerhalb (4.1) */
function coMehrUi(html, L){
  if (!html) return '';
  return `<details class="wsec comehr mt-2 text-sm" id="fx-comehr"${coMehrAuf ? ' open' : ''} ontoggle="coMehrAuf=this.open"><summary style="min-height:44px;padding:0;color:var(--mute)"><span>Mehr</span><span class="wchev" aria-hidden="true">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary><div data-noi18n lang="${esc(L || 'de')}">${html}</div></details>`;
}
/* Knopf an der Rückmeldung: Bewertung der Fahrt von heute öffnen (dort steht die Abfrage Anstrengung und Befinden, 1.7) */
function coFahrtAuf(){
  const h = coFahrtHeute(); if (!h) return;
  if (h.extra) { try { lbOpenRide(h.e.id); } catch (e) { elog(e); } return; }
  exeShow = S.wk + '-' + todayIdx(); render();
}
