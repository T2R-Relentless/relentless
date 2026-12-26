/* ---------- F86: Cadens Feedback im Wochenrückblick (Präfix rcc) ----------
   Fachregeln: f86-fachregeln (Trainingswissenschaftler, 26.12.2026). Die Karte entsteht im Gerät aus Regeln, ohne Netz und ohne KI.
   Aufbau: Wochenurteil (Lagen 1–13, erste zutreffende gewinnt) → bis zu zwei Zeilen „Ausführung“ je Einheit (A1–A11) → höchstens ein
   Muster über mehrere Wochen (B1–B6 „Daran kannst du arbeiten“, S „Deine Stärke“) → genau ein nächster Schritt. Höchstens 6 Sätze.
   Schwellen der Ausführung sind die der Einzelbewertung (exeEval, exeFb in 13), damit Caden der Fahrt-Karte nie widerspricht.
   Bleibt weg: Trittfrequenz, Sprints, Ursachen, Essen und Gewicht, Tadel, Nachholen, interne Abkürzungen.
   Speicher: S.p.rccW = {s: Planstart, w: {Woche: {l: Lage, d: [[Tag, Typ, Status]], k: krank 1 / verletzt 2, g: trotz Meldung gefahren, m: genanntes Muster}}},
   höchstens RCC_N Wochen, nur abgeschlossene Wochen mit Tagesdaten (Vorwoche). Status: 0 offen, 1 gemacht, 2 krank, 3 Urlaub.
   Der Speicher hängt am Planstart: Wird der Start verschoben, beginnt er neu (die Wochennummern meinen dann andere Tage).
   Liegt im Planobjekt und damit in jeder Sicherung; ältere Sicherungen ohne das Feld laden unverändert. Kein Versand: weder das
   Coach-Paket (48a) noch der Fitness-Steckbrief lesen es.
   Sprache: Sätze mit Namen und Zahlen kommen über rccT in der Sprache der App (data-noi18n). */
const RCC_N = 12;
const RCC_KEYT = ['sst', 'thr', 'vo2', 'test', 'race', 'long'], RCC_LOCK = ['rec', 'base', 'com', 'long'];
const RCC_ORD = [['ersten', 'first'], ['zweiten', 'second'], ['dritten', 'third'], ['vierten', 'fourth'], ['fünften', 'fifth'], ['sechsten', 'sixth']];
const RCC_IC = {ok:'<path d="M5 12.5l4.5 4.5L19 7"/>', hin:'<path d="M6 12h12"/>'};
const rccEn = () => lang() === 'en';
const rccT = (de, en) => rccEn() ? en : de;
const rccTag = i => (rccEn() ? RC_WD_EN : RC_WD0)[i] || '';
const rccNm = x => { try { return trTxt(String((x && x.n) || 'Einheit')); } catch (e) { elog(e); return String((x && x.n) || ''); } };
const rccStd = m => rcH(Math.max(0, Math.round(m)) * 60) + rccT('\u00a0Std.', '\u00a0h');
const rccKo = v => rccEn() ? String(v) : String(v).replace('.', ',');
const rccZw = n => n === 2 ? rccT('zwei', 'two') : n === 3 ? rccT('drei', 'three') : String(n);
const rccMed = L => { const q = [...L].sort((a, b) => a - b), m = q.length >> 1; return q.length % 2 ? q[m] : (q[m - 1] + q[m]) / 2; };
/* Gespeicherte Wochen dieses Plans (nur lesen) */
function rccLes(){ const p = S.p, o = p && p.rccW; return o && o.s === p.start && o.w && typeof o.w === 'object' ? o.w : {}; }
/* Tagesdaten einer Woche: laufende Woche oder Vorwoche (S.prevPlan, nur wenn sie zum offenen Plan gehört, wie exeTeilVor in 13a), sonst null */
function rccWoche(w){
  if (w === S.wk && S.plan) return {plan:S.plan, done:S.done || {}, act:S.actual || {}, live:1};
  const pp = S.prevPlan; if (pp && pp.w === w && Array.isArray(pp.plan) && !!pp.pid && pp.pid === S.pid) return {plan:pp.plan, done:pp.done || {}, act:{}};
  return null;
}
/* Tagesstatus je geplanter Einheit [Tag, Typ, Status] und Krankmeldung der Woche (kr: 1 krank, 2 nur Schmerzen oder verletzt; nk: gemeldete Tage).
   „Leicht erkältet“ ohne Fahrt gilt wie krank (Status 2), nie als verpasst. Gemacht ist ein Tag auch ohne Haken, wenn seine Fahrt bewertet ist
   und nicht „anderes Training“ lautet (abgebrochene Fahrt unter 60 % der Dauer; wie coAt in 48a), sonst widerspräche das Urteil der Zeile darunter */
function rccTage(w, P){
  const p = S.p, R = sickReps(), von = wkStart(p, w), d = []; let kr = 0, nk = 0;
  for (let i = 0; i < 7; i++) { const xc = P.plan[i], x = pOrig(P.plan, i), ds = addD(von, i), lv = new Set(xc && xc.feel ? [xc.feel] : []);
    R.forEach(q => { if (q.d === ds) lv.add(q.lv); }); const k = lv.has('sick') ? 1 : lv.has('inj') ? 2 : 0; if (k) { nk++; if (!kr || k < kr) kr = k; }
    if (!x || !x.m) continue; const e = (p.exe || {})[w + '-' + i], da = !!(P.done[i] || P.act[i] || (rccZaehlt(e) && e.verdict !== 'wrong'));
    d.push([i, String(x.t || ''), k ? 2 : da ? 1 : lv.has('neck') ? 2 : vacOn(p, ds) ? 3 : 0]); }
  return {d, kr, nk};
}
/* Bewertung zählt für Ausführung und Muster: mit Note, keine Teilfahrt, kein Fitness-Check, kein Rennen (exeFb wertet beide nicht) */
const rccZaehlt = e => !!e && !!e.x && e.score != null && e.verdict !== 'nodata' && !e.tg && !e.partial && e.part == null && e.x.t !== 'test' && e.x.t !== 'race';
/* Bewertungen der Wochen W−nW+1 bis W, älteste zuerst. Nur die Tageswertung (p.exe), nie einzelne Pendelteile (p.exeP).
   Tage mit Krankmeldung zählen nicht, wo der Tagesstatus bekannt ist. d0: Tagesstatus der Woche W, falls noch nicht gespeichert */
function rccEx(W, nW, d0){
  const sp = rccLes(), kr = (w, i) => { const d = w === W && d0 ? d0 : sp[w] && sp[w].d; return Array.isArray(d) && d.some(q => q[0] === i && q[2] === 2); };
  return Object.entries((S.p && S.p.exe) || {}).map(([k, e]) => ({e, w:+k.split('-')[0], i:+k.split('-')[1]})).filter(q => q.w <= W && q.w > W - nW && rccZaehlt(q.e) && !kr(q.w, q.i)).sort((a, b) => a.w - b.w || a.i - b.i);
}
const rccWs = e => (e.iv || []).filter(f => f.st !== 'miss').map(f => f.gw || f.w);
/* Entkopplung zählt wie ekZaehlt (19a): gleichmäßige Fahrt mit Watt und Puls, unter 25 °C, keine Intervalle, keine harten Abschnitte */
const rccEkOk = (e, sek) => { const A = {...(e.a || {}), ...(e.ah || {})}; return EXST.includes(e.x.t) && !!e.hasP && !e.iv && !e.parts && !!e.hrc && e.hrc.dec != null && e.sec >= sek && !(A.tAvg >= 25) && hbList(A).length < 2; };

/* ---------- Fakten und Lage ---------- */
function rccFakt(r){
  const p = S.p, R = wdAnz(r) || r, P = rccWoche(r.w), sp = rccLes()[r.w] || null, T = P ? rccTage(r.w, P) : null, d = T ? T.d : sp && Array.isArray(sp.d) ? sp.d : null;
  const n = R.n || 0, nd = rcNdAnz(r), ex = Object.keys(p.exe || {}).filter(k => +k.split('-')[0] === r.w).map(k => p.exe[k]).filter(e => e && e.x);
  let url = 0; for (let i = 0; i < 7; i++) if (vacOn(p, addD(r.from, i))) url++;
  const key = d ? d.filter(q => RCC_KEYT.includes(q[1])) : [], ev = rcEvents(r.from, r.to); let tot = 0; try { tot = phases(p).slice(-1)[0].to; } catch (e) { elog(e); }
  let nEx = 0; Object.keys(p.exe || {}).forEach(k => { if (+k.split('-')[0] <= r.w && rccZaehlt(p.exe[k])) nEx++; });
  return {R, P, sp, d, n, nd, pc:n ? nd / n : 0, pm:R.pm || 0, dm:R.dm || 0, pt:r.pt || 0, dt:r.dt || 0, nPlan:Math.max(r.n || 0, n), url,
    kr:T && T.kr ? T.kr : r.sick ? 1 : sp && sp.l === 1 ? sp.k || 1 : 0, sick:Math.max(r.sick || 0, T ? T.nk : 0),
    rennen:ev.length > 0 || (d || []).some(q => q[1] === 'race') || ex.some(e => e.x.t === 'race'),
    over:ex.filter(e => e.verdict === 'over').length, lockOver:ex.filter(e => RCC_LOCK.includes(e.x.t) && e.verdict === 'over').length,
    keyPlan:key.filter(q => q[2] < 2).length, keyOffen:key.filter(q => q[2] === 0), lockOffen:d ? d.filter(q => !RCC_KEYT.includes(q[1]) && q[2] === 0).length : 0, lockDa:d ? d.some(q => !RCC_KEYT.includes(q[1]) && q[2] === 1) : false,
    gef:P ? (() => { try { return rcNdKrank(r.w, !!r.ak) > 0; } catch (e) { elog(e); return false; } })() : !!(sp && sp.g),
    kaum:r.w === 1 || Math.max(r.n || 0, n) < 2 || nEx < 2, voll:!!P, ende:(tot > 0 && r.w >= tot) || ev.some(e => e.main)};
}
/* Vorwoche ebenfalls schwach (unter 60 %), aber weder krank noch ohne Plan oder Urlaub. → Quote der Vorwoche oder null */
function rccVor(r){
  const v = rcWeeks().find(q => q.w === r.w - 1); if (!v || v.live) return null; const sp = rccLes()[v.w], n = (wdAnz(v) || v).n || 0;
  if (n < 1 || v.sick || (sp && (sp.l === 1 || sp.l === 2))) return null; let url = 0; for (let i = 0; i < 7; i++) if (vacOn(S.p, addD(v.from, i))) url++;
  if (url >= 4) return null; const pc = rcNdAnz(v) / n; return pc < .6 ? pc : null;
}
/* Rangfolge der Fachregeln. Ohne Tagesdaten (ältere Woche, voll false) nur 1, 2, 4, 6, 11, 13 */
function rccLage(r, F){
  if (F.kr) return 1;
  if (F.nPlan === 0 || F.url >= 4) return 2;
  if (r.live) return 3;
  if (F.rennen) return 4;
  const v = F.voll;
  if (r.rec) return v && ((F.pm > 0 && F.dm > 1.1 * F.pm) || (F.pt > 0 && F.dt > 1.15 * F.pt) || F.over >= 1) ? 5 : 6;
  if (v && !F.kaum && ((F.pm > 0 && F.dm >= 1.2 * F.pm && F.dm - F.pm >= 60) || (F.pt > 0 && F.dt >= 1.25 * F.pt))) return 7;
  if (v && F.n >= 2 && F.pc < .6 && rccVor(r) != null) return 8;
  if (v && F.nd >= 1 && F.keyOffen.length) return 9;
  if (v && !F.kaum && F.lockOver >= 2) return 10;
  if (F.pc >= .95) return 11;
  if (v && F.keyPlan > 0 && !F.keyOffen.length && F.lockOffen >= 1) return 12;
  return 13;
}
/* Gespeicherte Lage nur verwenden, wenn die heutigen Daten ihren Text noch tragen (z. B. Bewertung gelöscht) */
function rccLageOk(l, r, F){
  return l === 9 ? F.keyOffen.length > 0 && F.nd >= 1 : l === 10 ? F.lockOver >= 2 : l === 12 ? F.lockOffen >= 1 && !F.keyOffen.length : l === 11 ? F.pc >= .95 : l === 8 ? F.pc < .6 : l === 7 ? F.dm > F.pm || F.dt > F.pt : l === 5 || l === 6 ? !!r.rec : l >= 1 && l <= 13;
}

/* ---------- Wochenurteil: Sätze und Schritt je Lage ---------- */
/* Die wichtigste offene Schlüsseleinheit: harte Einheit vor langer Fahrt vor Fitness-Check */
function rccOffen(F){ const q = [...F.keyOffen].sort((a, b) => (HARD.includes(a[1]) ? 0 : a[1] === 'long' ? 1 : 2) - (HARD.includes(b[1]) ? 0 : b[1] === 'long' ? 1 : 2) || a[0] - b[0])[0]; return q ? {i:q[0], art:HARD.includes(q[1]) ? 'iv' : q[1] === 'long' ? 'long' : 'test'} : null; }
/* Laufende Woche: nächste offene Schlüsseleinheit ab heute, sonst die nächste offene Einheit */
function rccNaechste(){
  const t = wkTag(), L = (S.plan || []).map((x, i) => [x, i]).filter(([x, i]) => x && x.m && i >= t && !(S.done || {})[i] && !(S.actual || {})[i] && x.t !== 'rest');
  const q = L.find(([x]) => RCC_KEYT.includes(x.t)) || null; return q ? {x:q[0], i:q[1], key:1, heute:q[1] === t} : L[0] ? {x:L[0][0], i:L[0][1], heute:L[0][1] === t} : null;
}
/* → {s: Sätze des Urteils (1–2), schritt, namen, gesund} oder null, wenn die Daten die Lage nicht tragen */
function rccUrteil(l, r, F, ton){
  const T = rccT, k = ton === 'k', nn = `${F.nd} ${T('von', 'of')} ${F.n} ${T('Einheiten', 'sessions')}`;
  if (l === 1) { const inj = F.kr === 2, lang2 = F.sick >= 3 || !!(rcWeeks().find(q => q.w === r.w - 1) || {}).sick; /* 3 oder mehr gemeldete Tage, krank oder verletzt */
    const gef = !r.live && F.gef; /* trotz Meldung gefahren: kein Lob für die Pause */
    const a = gef ? (inj ? T('Du hast Schmerzen oder eine Verletzung gemeldet.', 'You logged pain or an injury.') : T('Du warst diese Woche krank gemeldet.', 'You were logged as ill this week.')) : r.live ? (inj ? T('Du hast diese Woche Schmerzen oder eine Verletzung gemeldet.', 'You logged pain or an injury this week.') : T('Du bist diese Woche krank gemeldet.', 'You have logged being ill this week.'))
      : inj ? T('Du hast Schmerzen oder eine Verletzung gemeldet und pausiert.', 'You logged pain or an injury and took a break.') : T('Du warst krank und hast pausiert.', 'You were ill and took a break.');
    const b = gef ? T('Ein paar Tage Pause kosten kaum Form.', 'A few days off cost hardly any fitness.') : r.live ? T('Pause ist jetzt die richtige Entscheidung, ein paar Tage kosten kaum Form.', 'A break is the right call now, a few days off cost hardly any fitness.') : T('Das war die richtige Entscheidung, ein paar Tage kosten kaum Form.', 'That was the right call, a few days off cost hardly any fitness.');
    return {s:[a, b, ...(lang2 ? [T('Bei anhaltenden oder starken Beschwerden lass dich ärztlich beraten.', "If symptoms are strong or don't go away, get medical advice.")] : [])], gesund:1,
      schritt:inj ? T('Steig erst wieder ein, wenn nichts mehr wehtut, und dann locker.', 'Only return once nothing hurts, and start easy.') : r.live ? T('Steig erst wieder ein, wenn du dich gesund fühlst, und dann locker.', 'Only return once you feel healthy, and start easy.') : T('Steig locker wieder ein, nachholen musst du nichts.', 'Ease back in, there is nothing to make up.')}; }
  if (l === 2) { const q = rcSum(rcRides(r.from, r.to));
    return {s:[F.url >= 4 ? T('Diese Woche war Urlaub eingetragen.', 'This week was marked as holiday.') : T('Diese Woche stand nichts im Plan.', 'Nothing was planned this week.'),
      ...(q.n ? [T(`Du bist trotzdem ${q.n === 1 ? 'einmal' : q.n + ' Mal'} gefahren, ${rccStd(q.sec / 60)}`, `You still rode ${q.n === 1 ? 'once' : q.n + ' times'}, ${rccStd(q.sec / 60)}`) + (rccEn() ? '.' : '')] : [])],
      schritt:T('Weiter geht es mit der ersten Einheit der neuen Woche.', 'Things pick up with the first session of the new week.')}; }
  if (l === 3) { const x = rccNaechste(), nm = x ? rccNm(x.x) : '', wann = x ? (x.heute ? T('heute', 'today') : T('am ' + rccTag(x.i), 'on ' + rccTag(x.i))) : '';
    /* fällig: Einheiten der vergangenen Tage und die heutige, sobald sie gemacht ist. Offene Einheiten von heute und später zählen nie als verpasst */
    const t = wkTag(), dn = i => !!((S.done || {})[i] || (S.actual || {})[i]), fl = (F.d || []).filter(q => q[2] < 2 && (q[0] < t || (q[0] === t && dn(q[0]))));
    F = {...F, n:fl.length, nd:fl.filter(q => q[2] === 1).length};
    const a = F.n === 0 ? T('Die Woche läuft noch, bisher war keine Einheit fällig.', 'The week is still running, no session has been due yet.')
      : F.n === 1 ? (F.nd ? T('Zwischenstand: Die erste Einheit der Woche ist drin.', 'So far: the first session of the week is done.') : T('Zwischenstand: Die erste Einheit der Woche ist noch offen.', 'So far: the first session of the week is still open.'))
      : T(`Zwischenstand: ${F.nd} von ${F.n} fälligen Einheiten ${F.nd === 1 ? 'ist' : 'sind'} drin.`, `So far: ${F.nd} of ${F.n} sessions due ${F.nd === 1 ? 'is' : 'are'} done.`);
    return {s:[a], namen:[nm], schritt:!x ? T('Lass die Woche ruhig ausklingen.', 'Let the week wind down gently.') : x.key ? T(`Wichtig ist jetzt noch „${nm}“ ${wann}.`, `The one that matters now is “${nm}” ${wann}.`) : T(`Als Nächstes steht „${nm}“ ${wann} an.`, `Next up is “${nm}” ${wann}.`)}; }
  if (l === 4) return {s:[T('Rennwoche: Hier zählt das Rennen, nicht die Zahl der Einheiten.', 'Race week: what counts here is the race, not the number of sessions.')], schritt:T('Gönn dir danach zwei bis drei lockere Tage, bevor es wieder hart wird.', 'Give yourself two or three easy days afterwards before it gets hard again.')};
  if (l === 5) { const mehr = (F.pm > 0 && F.dm > 1.1 * F.pm) || (F.pt > 0 && F.dt > 1.15 * F.pt);
    return {s:[mehr ? T('Du bist in der Erholungswoche mehr gefahren als vorgesehen.', 'You rode more than planned in your recovery week.') : T('Du bist in der Erholungswoche härter gefahren als vorgesehen.', 'You rode harder than planned in your recovery week.'),
      k ? T('Dein Einsatz stimmt, nur wirkt das Training erst in der Erholung.', 'Your commitment is right, but training only pays off during recovery.') : T('Die Anpassung an das Training passiert in der Erholung.', 'Adaptation to training happens during recovery.')],
      schritt:T('Halte nächste Woche die lockeren Tage wirklich locker.', 'Next week, keep the easy days truly easy.')}; }
  if (l === 6 && F.d && F.pc < .6) return {s:[T('In der Erholungswoche bist du weniger gefahren als geplant.', 'You rode less than planned in your recovery week.'), T('Das ist hier kein Nachteil, in dieser Woche setzt dein Körper das Training um.', 'That is no drawback here, this is the week your body turns training into fitness.')],
    schritt:T('Starte frisch in den nächsten Block.', 'Start the next block fresh.')};
  if (l === 6) return {s:[F.d ? T('Erholungswoche eingehalten.', 'Recovery week kept.') : T('Erholungswoche.', 'Recovery week.'), k ? T('Genau hier setzt dein Körper das Training um.', 'This is exactly where your body turns training into fitness.') : T('In dieser Woche setzt dein Körper das Training um.', 'This is the week your body turns training into fitness.')],
    schritt:T('Starte frisch in den nächsten Block.', 'Start the next block fresh.')};
  if (l === 7) { const zeit = F.pm > 0 && F.dm >= 1.2 * F.pm && F.dm - F.pm >= 60;
    return {s:[zeit ? T(`Du bist ${rcH(F.dm * 60)} statt ${rccStd(F.pm)} gefahren.`, `You rode ${rcH(F.dm * 60)} instead of ${rccStd(F.pm)}.`) : T('Du hast deutlich mehr Belastung gesammelt als geplant.', 'You took on clearly more load than planned.'),
      k ? T('Die Lust ist ein gutes Zeichen, große Sprünge kosten aber Erholung.', 'The appetite is a good sign, but big jumps cost recovery.') : T('Große Sprünge im Umfang kosten Erholung.', 'Big jumps in volume cost recovery.')],
      schritt:T('Bleib nächste Woche nah am Plan.', 'Stay close to the plan next week.')}; }
  if (l === 8) { const v = rccVor(r), halb = F.pc < .5 && v != null && v < .5;
    return {s:[halb ? T('Zum zweiten Mal kam weniger als die Hälfte zusammen.', 'For the second time, less than half came together.') : T('Zum zweiten Mal kam deutlich weniger zusammen als geplant.', 'For the second time, clearly less came together than planned.'),
      k ? T('Das sagt eher etwas über den Plan als über dich.', 'That says more about the plan than about you.') : T('Das spricht dafür, dass der Plan gerade nicht zu deinem Alltag passt.', 'That suggests the plan does not fit your everyday life right now.')],
      schritt:T('Prüf in den Einstellungen, ob Tage und Wochenzeit noch zu deinem Alltag passen.', 'Check in the settings whether your days and weekly hours still fit your everyday life.')}; }
  if (l === 9) { const o = rccOffen(F); if (!o) return null; const tg = rccTag(o.i);
    const was = o.art === 'iv' ? T(`die Intervalle am ${tg} fehlen`, `the intervals on ${tg} are missing`) : o.art === 'long' ? T(`die lange Fahrt am ${tg} fehlt`, `the long ride on ${tg} is missing`) : T(`der Fitness-Check am ${tg} fehlt`, `the fitness check on ${tg} is missing`);
    const ziel = o.art === 'iv' ? T('die harte Einheit', 'the hard session') : o.art === 'long' ? T('die lange Fahrt', 'the long ride') : T('den Fitness-Check', 'the fitness check');
    return {s:[`${nn}, ${was}.`, F.lockDa ? (k ? T('Deine Grundlage hast du trotzdem gepflegt.', 'You still looked after your base.') : T('Die Grundlage ist trotzdem gepflegt.', 'The base is still looked after.')) : T('Was du gefahren bist, zählt trotzdem.', 'What you rode still counts.')],
      schritt:T(`Trag dir nächste Woche zuerst ${ziel} ein, nachholen musst du nichts.`, `Next week, put ${ziel} in your calendar first, there is nothing to make up.`)}; }
  if (l === 10) { const z = rccZw(F.lockOver);
    return {s:[F.pc >= .95 ? T(`Alles gefahren, aber ${z} lockere Einheiten waren härter als geplant.`, `Everything ridden, but ${z} easy sessions were harder than planned.`) : T(`${nn}, und ${z} lockere davon waren härter als geplant.`, `${nn}, and ${z} of the easy ones were harder than planned.`),
      k ? T('Locker ist kein verschenktes Training, es macht die harten Tage erst möglich.', 'Easy is not wasted training, it is what makes the hard days possible.') : T('Lockere Fahrten machen die harten Tage erst möglich.', 'Easy rides are what make the hard days possible.')],
      schritt:T('Fahr nächste Woche eine davon bewusst ruhig.', 'Next week, ride one of them deliberately gently.')}; }
  if (l === 11) return {s:[F.n === 1 ? T('Die geplante Einheit ist umgesetzt.', 'The planned session is done.') : T(`Alle ${F.n} Einheiten umgesetzt.`, `All ${F.n} sessions done.`), T('Diese Regelmäßigkeit zahlt sich aus.', 'This consistency pays off.')],
    schritt:T('Bleib beim Plan, mehr braucht es nicht.', 'Stick to the plan, nothing more is needed.')};
  if (l === 12) return {s:[F.lockOffen === 1 ? T('Die Schlüsseleinheiten sitzen, eine lockere Fahrt fehlt.', 'The key sessions are in, one easy ride is missing.') : T(`Die Schlüsseleinheiten sitzen, ${rccZw(F.lockOffen)} lockere Fahrten fehlen.`, `The key sessions are in, ${rccZw(F.lockOffen)} easy rides are missing.`),
    k ? T('Das Wichtigste ist damit drin.', 'That means the most important part is done.') : T('Der wichtigste Teil der Woche ist damit drin.', 'The most important part of the week is done.')],
    schritt:T('Nächste Woche reicht schon eine kurze lockere Runde zusätzlich.', 'Next week, one short easy spin more is already enough.')};
  const fest = F.nPlan < 2 ? T('Leg dir für nächste Woche die wichtigste Einheit fest.', 'Fix your most important session for next week.') : T('Leg dir für nächste Woche die zwei wichtigsten Einheiten fest.', 'Fix your two most important sessions for next week.');
  if (!F.nd) return {s:[T('Diese Woche kam kein geplantes Training zusammen.', 'No planned training came together this week.'), k ? T('Das passiert.', 'That happens.') : T('Das kommt vor.', 'It happens.')], schritt:fest};
  return {s:[`${nn}, ${rccStd(F.dm)}` + (rccEn() ? '.' : ''), F.pc >= .6 ? (k ? T('Der größte Teil der Woche ist drin.', 'Most of the week is in.') : T('Der größte Teil des Plans ist umgesetzt.', 'Most of the plan is done.')) : (k ? T('Weniger als geplant, aber nicht nichts.', 'Less than planned, but not nothing.') : T('Weniger als geplant, jede Einheit zählt trotzdem.', 'Less than planned, yet every session counts.'))], schritt:fest};
}

/* ---------- A. Ausführung je Einheit ---------- */
/* → {pos, krit}: je die wichtigste positive und kritische Beobachtung einer Bewertung, {k, rang, txt, st (Schritt)} */
function rccBeob(e){
  const T = rccT, x = e.x, out = {pos:null, krit:null}, A = {...(e.a || {}), ...(e.ah || {})};
  const K = (k, rang, txt, st) => { if (txt && (!out.krit || rang < out.krit.rang)) out.krit = {k, rang, txt, st:st || ''}; }, G = (k, rang, txt) => { if (txt && (!out.pos || rang < out.pos.rang)) out.pos = {k, rang, txt}; };
  /* A9 Dauer (wie exeEval: unter 75 % bzw. über 130 %) */
  if (e.dr > 0 && (e.dr < .75 || e.dr > 1.3) && !e.rmpT && e.pm > 0 && e.sec > 0) K('A9', 4, T(`${rcH(e.sec)} statt ${rccStd(e.pm)}`, `${rcH(e.sec)} instead of ${rccStd(e.pm)}.`));
  if (e.parts) return out; /* Pendeltag: nur die Tageswertung */
  if (e.hasP && Array.isArray(e.iv) && e.iv.length && x.iv) {
    const iv = e.iv, N = iv.length, z = e.ivz, zz = !!(z && z.z), ws = rccWs(e), nIn = iv.filter(f => f.st === 'in').length, fst = ws[0], lst = ws[ws.length - 1], q = e.ivT || x.iv;
    if (e.verdict === 'wrong') K('A11', 0, T('lockere Fahrt statt der Intervalle.', 'an easy ride instead of the intervals.'));
    else {
      if (e.verdict === 'over' && !zz && q.lo > 0) { const ok = iv.filter(f => f.st !== 'miss'), av = ok.length ? Math.round(ok.reduce((s, f) => s + f.pct, 0) / ok.length) : 0;
        if (av > q.hi) K('A4', 1, T(`Intervalle im Schnitt bei ${av}\u00a0% statt ${q.lo} bis ${q.hi}\u00a0%.`, `intervals at around ${av}\u00a0% instead of ${q.lo} to ${q.hi}\u00a0%.`), e.ftpEst ? 'A4e' : 'A4'); }
      const schw = iv.filter(f => (f.st === 'under' || f.st === 'miss') && !f.kz);
      if (schw.length && !z && !e.ivh && !iv.some(f => f.kz || f.sp || f.gw)) { /* gw: Leistung passte, Zeit fehlte (Fahrt-Karte: „Zeit fehlte“) */ const f = schw[0], j = iv.indexOf(f), g = q.lo > 0 && f.w > 0 ? Math.round((q.lo - f.pct) / q.lo * 100) : 0;
        K('A2', 1, schw.length === 1 && g >= 1 && RCC_ORD[j] ? T(`im ${RCC_ORD[j][0]} Intervall ${g}\u00a0% unter dem Ziel.`, `${g}\u00a0% below target in the ${RCC_ORD[j][1]} interval.`) : T(`${nIn} von ${N} Intervallen im Ziel.`, `${nIn} of ${N} intervals on target.`), 'A2'); }
      if (z && !zz && e.verdict === 'under' && z.y > 0) K('A5', 2, T(`Leistung passte, ${z.x} von ${z.y}\u00a0Min. im Ziel.`, `power was right, ${z.x} of ${z.y}\u00a0min on target.`));
      /* A3: ab 3 Intervallen, letztes unter 92 % des ersten (exeFb); VO2max nur als Lob */
      if (ws.length >= 3 && lst < fst * .92 && x.t !== 'vo2' && !zz) K('A3', 2, T(`vom ersten (${fst}\u00a0W) zum letzten Intervall (${lst}\u00a0W) abgefallen.`, `dropped from the first (${fst}\u00a0W) to the last interval (${lst}\u00a0W).`), 'A3');
      if (e.verdict === 'ok' && !zz) { const glm = ws.length >= 3 && lst >= fst * .98, alle = N === 2 ? T('beide Intervalle', 'both intervals') : N === 1 ? T('das Intervall', 'the interval') : T(`alle ${rccZw(N)} Intervalle`, `all ${rccZw(N)} intervals`);
        if (nIn === N && ws.length === N) G('A1', glm ? 0 : 1, glm ? T(`${alle} im Ziel, das letzte (${lst}\u00a0W) so stark wie das erste (${fst}\u00a0W).`, `${alle} on target, the last (${lst}\u00a0W) as strong as the first (${fst}\u00a0W).`)
          : N === 2 ? T(`${alle} im Ziel (${ws[0]} und ${ws[1]}\u00a0W).`, `${alle} on target (${ws[0]} and ${ws[1]}\u00a0W).`) : N === 1 ? T(`${alle} im Ziel (${ws[0]}\u00a0W).`, `${alle} on target (${ws[0]}\u00a0W).`) : T(`${alle} im Ziel (${Math.min(...ws)} bis ${Math.max(...ws)}\u00a0W).`, `${alle} on target (${Math.min(...ws)} to ${Math.max(...ws)}\u00a0W).`));
        else if (glm && nIn >= N / 2) G('A3', 1, T(`das letzte Intervall (${lst}\u00a0W) so stark wie das erste (${fst}\u00a0W).`, `the last interval (${lst}\u00a0W) as strong as the first (${fst}\u00a0W).`)); }
    }
  } else if (EXST.includes(x.t)) {
    if (e.hasP) {
      if (e.verdict === 'over') { const ftp = rcFtpAt(e.day || A.day || iso(0)) || 0, zi = ftp && x.hi ? Math.round(x.hi * ftp / 100) : 0, v = e.avS || e.np || 0; /* avS: Sprint-Einheit ohne die Sprints (F71) */
        if (zi) K('A6', 3, v > zi ? T(`${v}\u00a0W, Ziel war höchstens ${zi}\u00a0W.`, `${v}\u00a0W, the target was at most ${zi}\u00a0W.`) : T(`über dem Zielbereich, Ziel war höchstens ${zi}\u00a0W.`, `above the target range, the target was at most ${zi}\u00a0W.`), 'A6:' + zi); }
      else if (e.verdict === 'ok' && e.f && e.f.inB >= 70) G('A7', 3, T(`${e.f.inB}\u00a0% der Zeit im Zielbereich.`, `${e.f.inB}\u00a0% of the time in the target range.`));
      if (e.verdict === 'ok' && rccEkOk(e, 3600) && !e.hrc.flag && e.hrc.dec < 5) G('A8', 2, T(`Puls und Leistung blieben stabil (Puls ${e.hrc.dec >= .5 ? 'nur ' : ''}${rccKo(Math.max(0, e.hrc.dec))}\u00a0% höher).`, `pulse and power stayed stable (pulse ${e.hrc.dec >= .5 ? 'only ' : ''}${rccKo(Math.max(0, e.hrc.dec))}\u00a0% higher).`));
    } else if (e.verdict === 'over' && e.hrc && e.hrc.flag && e.hrc.ceil > 0 && !(A.tAvg >= 25)) K('A6', 3, T(`Puls häufig über ${e.hrc.ceil}, deiner Obergrenze für diese Einheit.`, `pulse often above ${e.hrc.ceil}, your upper limit for this session.`), 'A6p:' + e.hrc.ceil);
  }
  /* A10 Empfinden über der Erwartung (RPEX-Obergrenze + 1, wie whSum) */
  if (e.rpe && RPEX[x.t] && e.rpe > RPEX[x.t][1] + 1 && e.verdict === 'ok') K('A10', 5, T(`lief nach Plan, fühlte sich aber härter an (${e.rpe} von 10).`, `went to plan but felt harder (${e.rpe} out of 10).`));
  return out;
}
/* Auswahl, höchstens zwei: die wichtigste Abweichung (harte Einheit vor langer Fahrt vor lockerer) und eine positive Beobachtung,
   möglichst zu einer anderen Einheit. Zwei kritische nur, wenn keine positive wahr ist. nurPos: Entlastung, zweite schwache Woche */
function rccAusf(r, F, nurPos){
  const L = rccEx(r.w, 1, F.d).map(q => ({...q, ...rccBeob(q.e), tr:HARD.includes(q.e.x.t) ? 0 : q.e.x.t === 'long' ? 1 : 2}));
  const kr = nurPos ? [] : L.filter(q => q.krit).sort((a, b) => a.tr - b.tr || a.krit.rang - b.krit.rang || a.i - b.i), po = L.filter(q => q.pos).sort((a, b) => a.pos.rang - b.pos.rang || a.tr - b.tr || a.i - b.i);
  const Z = (q, o, pos) => ({i:q.i, name:rccNm(q.e.x), txt:o.txt, pos, k:o.k, st:o.st || ''}), out = [];
  if (kr[0]) out.push(Z(kr[0], kr[0].krit, 0));
  const p1 = po.find(q => !kr[0] || q.i !== kr[0].i) || po[0] || null; if (p1) out.push(Z(p1, p1.pos, 1));
  if (out.length < 2 && p1) { const q = po.find(z => z.i !== p1.i); if (q) out.push(Z(q, q.pos, 1)); }
  else if (out.length < 2 && kr[0]) { const q = kr.find(z => z.i !== kr[0].i); if (q) out.push(Z(q, q.krit, 0)); }
  return out.sort((a, b) => a.i - b.i);
}
/* Schritt zur kritischen Beobachtung (aus den Tipps der Fahrt-Karte, ohne Essen, Trinken, Schlaf); '' = allgemeiner Schritt der Lage */
function rccAusfSchritt(st){
  const T = rccT, m = String(st || '').split(':');
  return m[0] === 'A2' || m[0] === 'A3' ? T('Beginne das erste Intervall der nächsten Einheit am unteren Ende des Zielbereichs.', 'Start the first interval of your next session at the lower end of the target range.')
    : m[0] === 'A4e' ? T('Mach einen Fitness-Check, dann passen die Vorgaben wieder zu dir.', 'Do a fitness check so your targets fit you again.')
    : m[0] === 'A4' ? T('Bleib bei den nächsten Intervallen im Zielbereich, härter bringt hier nicht mehr.', 'Stay inside the target range in your next intervals, harder does not bring more here.')
    : m[0] === 'A6' ? T(`Stell dir für die nächste lockere Fahrt einen Alarm bei ${m[1]}\u00a0W ein.`, `Set an alert at ${m[1]}\u00a0W for your next easy ride.`)
    : m[0] === 'A6p' ? T(`Stell dir für die nächste lockere Fahrt einen Pulsalarm bei ${m[1]} ein.`, `Set a pulse alert at ${m[1]} for your next easy ride.`) : '';
}

/* ---------- B. Muster über mehrere Wochen ---------- */
/* → je Muster {ok, gen (genug Daten für ein Urteil), a, b, t}. Bezug ist die Woche W, d0 ihr Tagesstatus */
function rccMusterAlle(W, d0){
  const M = {}, sp = rccLes(), tage = w => w === W && d0 ? d0 : sp[w] && Array.isArray(sp[w].d) ? sp[w].d : null;
  const E6 = rccEx(W, 6, d0), E4 = rccEx(W, 4, d0), E8 = rccEx(W, 8, d0), hartIv = q => HARD.includes(q.e.x.t) && q.e.hasP && Array.isArray(q.e.iv) && q.e.iv.length && !(q.e.ivz && q.e.ivz.z);
  /* B1: Intervalle fallen ab (Sweet Spot, Schwelle, ab 3 Intervallen, 6 Wochen) */
  { const L = E6.filter(q => hartIv(q) && (q.e.x.t === 'sst' || q.e.x.t === 'thr') && rccWs(q.e).length >= 3), a = L.filter(q => { const ws = rccWs(q.e); return ws[ws.length - 1] < ws[0] * .92; }).length;
    M.B1 = {gen:L.length >= 4, a, b:L.length, ok:L.length >= 4 && a >= Math.max(3, Math.ceil(.6 * L.length))}; }
  /* B2: lockere Fahrten zu hart (mit Watt, 4 Wochen) */
  { const L = E4.filter(q => RCC_LOCK.includes(q.e.x.t) && q.e.hasP && !q.e.parts), a = L.filter(q => q.e.verdict === 'over').length;
    M.B2 = {gen:L.length >= 4, a, b:L.length, ok:L.length >= 4 && a >= Math.max(3, Math.ceil(.5 * L.length))}; }
  /* B3 und S2: Entkopplung auf Fahrten ab 90 Min. (8 Wochen) */
  { const L = E8.filter(q => rccEkOk(q.e, 5400)).map(q => Math.max(0, q.e.hrc.dec)), med = L.length ? Math.round(rccMed(L) * 10) / 10 : 0;
    M.B3 = {gen:L.length >= 3, a:med, ok:L.length >= 3 && med >= 7}; M.S2 = {gen:L.length >= 3, a:med, ok:L.length >= 3 && med < 5}; }
  /* B4: die letzten 5 harten Einheiten aus 8 Wochen, mindestens 4 davon vorhanden und mindestens 3 unter dem Ziel (nie „3 deiner letzten 3“) (ohne „Zeit fehlte“ und „kürzer und härter“: dort passte die Leistung) */
  /* Nicht nennen bei Zeichen von Überlastung (ovlSignals, mindestens 2) oder wenn die Folgewoche eine Erholungswoche ist: dann ist Erholung das Thema, nicht der Fitness-Check */
  { const L = E8.filter(q => HARD.includes(q.e.x.t) && q.e.hasP && Array.isArray(q.e.iv) && q.e.iv.length).slice(-5), a = L.filter(q => q.e.verdict === 'under' && !q.e.ivz && !q.e.ivh).length;
    let frei = true; try { const p = S.p; frei = !(ovlSignals().length >= 2 || recWk(p, W + 1) || (p.recW || []).includes(W + 1)); } catch (e) { elog(e); }
    M.B4 = {gen:frei && L.length >= 5, a, b:L.length, ok:frei && L.length >= 4 && a >= 3}; }
  /* B5, B6: Tagesstatus der letzten Wochen (nur gespeicherte Wochen), ohne krank und Urlaub */
  { const Wn = []; for (let w = W; w > W - 6 && w >= 1; w--) { const d = tage(w); if (d) Wn.push(d); }
    const all = Wn.flat().filter(q => q[2] < 2), ky = all.filter(q => RCC_KEYT.includes(q[1])), lo = all.filter(q => !RCC_KEYT.includes(q[1])), qK = ky.length ? ky.filter(q => q[2] === 1).length / ky.length : 1, qL = lo.length ? lo.filter(q => q[2] === 1).length / lo.length : 1;
    M.B5 = {gen:Wn.length >= 4 && ky.length >= 4 && lo.length >= 1, a:ky.filter(q => q[2] === 1).length, b:ky.length, ok:Wn.length >= 4 && ky.length >= 4 && lo.length >= 1 && qK < .7 && qL - qK >= .25};
    let best = null; for (let i = 0; i < 7; i++) { const L = []; for (let w = W; w > W - 8 && w >= 1 && L.length < 4; w--) { const d = tage(w), q = d && d.find(z => z[0] === i && z[2] < 2); if (q) L.push(q[2]); }
      if (L.length === 4) { const a = L.filter(z => z === 0).length; if (!best || a > best.a) best = {a, b:4, t:i}; } }
    M.B6 = best ? {gen:true, ...best, ok:best.a >= 3} : {gen:false, ok:false}; }
  /* Stärken: Intervalle getroffen (80 %), gleichmäßige Intervalle (Abweichung bis 3 %), drei Wochen mit mindestens 80 % */
  { const L = E6.filter(hartIv), a = L.filter(q => q.e.verdict === 'ok').length; M.S1 = {gen:L.length >= 4, a, b:L.length, ok:L.length >= 4 && a / L.length >= .8};
    const C = L.map(q => rccWs(q.e)).filter(ws => ws.length >= 3).map(ws => { const mu = ws.reduce((s, v) => s + v, 0) / ws.length; return mu ? Math.sqrt(ws.reduce((s, v) => s + (v - mu) ** 2, 0) / ws.length) / mu : 1; }), cv = C.length ? rccMed(C) : 1;
    M.S4 = {gen:C.length >= 4, a:Math.max(1, Math.round(cv * 100)), ok:C.length >= 4 && cv <= .03}; }
  { let n = 0; const R = rcWeeks().filter(q => !q.live && q.w <= W).reverse(); for (const q of R) { const z = (wdAnz(q) || q).n || 0; if (z && rcNdAnz(q) / z >= .8) n++; else break; } M.S3 = {gen:true, a:n, ok:n >= 3}; }
  return M;
}
/* Welches Muster nennt die Woche W? Dasselbe frühestens nach 3 Wochen, früher nur bei Veränderung (f: 1 besser, 2 aufgelöst).
   Stärke und Schwachstelle wechseln sich ab. → {k, y: 'w' | 's', f, a, b, a0, b0, t} oder null */
function rccMuster(W, lage, d0, nurHaken){
  const M = rccMusterAlle(W, d0), KW = nurHaken ? ['B5', 'B6'] : ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'], KS = nurHaken ? ['S3'] : ['S1', 'S4', 'S2', 'S3'], sp = rccLes(), nah = k => [W - 1, W - 2].map(w => sp[w] && sp[w].m).find(m => m && m.k === k) || null;
  const lw = Object.keys(sp).map(Number).filter(w => w < W && sp[w] && sp[w].m).sort((a, b) => b - a)[0], lm = lw != null ? sp[lw].m : null;
  /* besser: kleinerer Anteil, bei B5 (Anteil der gemachten Schlüsseleinheiten) größerer */
  const besser = (k, q, v) => q.b && v.b ? (k === 'B5' ? q.a / q.b > v.a / v.b : q.a / q.b < v.a / v.b) : q.a < v.a; let weak = null, stark = null;
  for (const k of KW) { const q = M[k], v = nah(k), t = q.t != null ? {t:q.t} : {};
    if (q.ok) { if (!v) { weak = {k, y:'w', f:0, a:q.a, b:q.b || 0, ...t}; break; } if (v.f !== 2 && besser(k, q, v)) { weak = {k, y:'w', f:1, a:q.a, b:q.b || 0, a0:v.a, b0:v.b || 0, ...t}; break; } }
    else if (q.gen && v && v.y === 'w' && v.f !== 2 && !stark) stark = {k, y:'s', f:2, ...(v.t != null ? {t:v.t} : {})}; }
  if (!stark) for (const k of KS) if (M[k].ok && !nah(k)) { stark = {k, y:'s', f:0, a:M[k].a, b:M[k].b || 0}; break; }
  if ([5, 6, 8].includes(lage)) return stark;
  if (weak && stark) return (lm ? lm.y === 'w' : ![10, 11, 12].includes(lage)) ? stark : weak;
  return weak || stark;
}
/* → {kopf, txt, schritt} zum gespeicherten Muster */
function rccMusterTxt(m){
  const T = rccT, tg = m.t != null ? rccTag(m.t) : '', a = m.a, b = m.b, pz = v => rccKo(v) + '\u00a0%';
  /* Beschädigter Eintrag: fehlen die Zahlen, die der Satz nennt, entfällt das Muster (sonst stünde „undefined von undefined“ da) */
  const zahl = v => typeof v === 'number' && isFinite(v), br = m.f === 2 ? [] : ['B3', 'S2', 'S3', 'S4'].includes(m.k) ? [a] : [a, b];
  if (m.k === 'B6' && !tg) return null; if (!br.every(zahl)) return null; if (m.f === 1 && !(m.k === 'B3' ? zahl(m.a0) : zahl(m.a0) && zahl(m.b0))) return null;
  if (m.f === 2) { const t = {B1:T('Deine Leistung fällt inzwischen seltener zum letzten Intervall hin ab.', 'Your power now drops towards the last interval less often.'), B2:T('Deine lockeren Fahrten liegen inzwischen seltener über dem Bereich.', 'Your easy rides are now above the range less often.'),
    B3:T('Auf langen Fahrten steigt dein Puls inzwischen weniger an.', 'On long rides your pulse now climbs less.'), B4:T('Deine Intervalle liegen inzwischen seltener unter dem Ziel.', 'Your intervals are now below target less often.'),
    B5:T('Deine Schlüsseleinheiten kommen inzwischen verlässlicher zustande.', 'Your key sessions now happen more reliably.'), B6:T(`Der ${tg} klappt inzwischen wieder öfter.`, `${tg} is happening more often again.`)}[m.k];
    return t ? {kopf:T('Fortschritt:', 'Progress:'), txt:t, schritt:''} : null; }
  const W = {B1:[T(`In ${a} deiner letzten ${b} Intervall-Einheiten fiel die Leistung zum letzten Intervall hin ab`, `In ${a} of your last ${b} interval sessions, power dropped towards the last interval`), T('Beginne das erste Intervall am unteren Ende des Zielbereichs.', 'Start the first interval at the lower end of the target range.')],
    B2:[T(`${a} deiner letzten ${b} lockeren Fahrten lagen über dem Bereich`, `${a} of your last ${b} easy rides were above the range`), T('Stell dir für eine lockere Fahrt einen Alarm an der Obergrenze ein.', 'Set an alert at the upper limit for one easy ride.')],
    B3:[T(`Auf deinen langen Fahrten stieg der Puls bei gleicher Leistung zuletzt deutlich an (${pz(a)})`, `On your long rides, your pulse recently climbed clearly at the same power (${pz(a)})`), T('Fahr den nächsten Long Ride gleichmäßig am unteren Rand der Grundlage.', 'Ride your next long ride evenly at the lower edge of your endurance range.')],
    B4:[T(`In ${a} deiner letzten ${b} harten Einheiten lagen die Intervalle unter dem Ziel`, `In ${a} of your last ${b} hard sessions, the intervals were below target`), T('Mach einen Fitness-Check, dann passen die Vorgaben wieder zu dir.', 'Do a fitness check so your targets fit you again.')],
    B5:[T(`Von deinen Schlüsseleinheiten kamen zuletzt ${a} von ${b} zustande, von den lockeren deutlich mehr`, `Of your key sessions, ${a} of ${b} happened recently, clearly more of the easy ones`), T('Leg die Schlüsseleinheit auf deinen verlässlichsten Tag, im Wochenplan kannst du sie verlegen.', 'Put the key session on your most reliable day, you can move it in the weekly plan.')],
    B6:[T(`Der ${tg} fiel in ${a} der letzten ${b} Wochen aus`, `${tg} dropped out in ${a} of the last ${b} weeks`), T('Prüf in den Einstellungen, ob deine Trainingstage noch passen.', 'Check in the settings whether your training days still fit.')]}[m.k];
  if (W) return {kopf:T('Daran kannst du arbeiten:', 'Something to work on:'), txt:W[0] + (m.f === 1 ? (m.k === 'B3' ? T(`, davor waren es ${pz(m.a0)}.`, `, previously ${pz(m.a0)}.`) : T(`, davor waren es ${m.a0} von ${m.b0}.`, `, previously ${m.a0} of ${m.b0}.`)) : '.'), schritt:W[1]};
  const St = {S1:a === b ? T(`Alle ${b} Intervall-Einheiten der letzten Wochen hast du wie geplant umgesetzt.`, `You did all ${b} interval sessions of recent weeks as planned.`) : T(`${a} der letzten ${b} Intervall-Einheiten hast du wie geplant umgesetzt.`, `You did ${a} of your last ${b} interval sessions as planned.`), S4:T(`Deine Intervalle sind sehr gleichmäßig, sie weichen nur ${pz(a)} voneinander ab.`, `Your intervals are very even, they differ by only ${pz(a)}.`),
    S2:T(`Auf deinen langen Fahrten bleiben Puls und Leistung stabil (${pz(a)}).`, `On your long rides, pulse and power stay stable (${pz(a)}).`), S3:T(`Seit ${a} Wochen setzt du jeweils den größten Teil deines Plans um.`, `For ${a} weeks you have done most of your plan each week.`)}[m.k];
  return St ? {kopf:T('Deine Stärke:', 'Your strength:'), txt:St, schritt:''} : null;
}

/* ---------- Festhalten abgeschlossener Wochen ---------- */
/* Ohne Ausführung und Muster: krank, ohne Plan, laufende Woche (nur Ausführung), Rennwoche, kaum Daten */
const rccTeile = (l, F) => l !== 1 && l !== 2 && l !== 4 && !F.kaum;
/* Wer nur abhakt (keine bewerteten Fahrten), bekommt trotzdem die Muster aus dem Tagesstatus (B5, B6) und die Wochen-Stärke, sobald 4 Wochen gespeichert sind */
const RCC_HAKEN = ['B5', 'B6', 'S3'];
const rccHaken = (l, r, F) => l !== 1 && l !== 2 && l !== 4 && F.kaum && r.w > 1 && F.nPlan >= 2 && Object.keys(rccLes()).filter(w => +w !== r.w).length >= 3;
/* Hält Lage, Tagesstatus und Muster der Vorwoche fest, solange deren Tagesdaten da sind. Ändert sich an den Daten nichts, bleibt der Eintrag
   wie er ist (stabiles Urteil); ein einmal genanntes Muster bleibt stehen. → true, wenn gespeichert werden muss */
let rccFestSig = '';
function rccFest(immer){
  try { const p = S.p, pp = S.prevPlan; if (!p || !p.start || !pp || !S.plan || !(pp.w < S.wk)) return false;
    /* render() ruft das bei jedem Aufbau: nur rechnen, wenn sich an der Vorwoche etwas geändert haben kann */
    const sig = [p.start, pp.w, JSON.stringify(pp.done || {}), JSON.stringify((p.wh || {})[pp.w] || 0), Object.keys(p.exe || {}).length, (pp.plan || []).map(x => (x && x.feel) || '').join(','), JSON.stringify(rccLes()[pp.w] || 0), typeof coOn === 'function' && coOn() ? 1 : 0].join('|');
    if (!immer && sig === rccFestSig) return false; rccFestSig = sig;
    const r = rcWeeks().find(q => q.w === pp.w && !q.live); if (!r || !rccWoche(r.w)) return false;
    const F = rccFakt(r), alt = rccLes()[r.w], l = rccLage(r, F);
    /* Ein Muster gilt nur als genannt, wenn die Karte es zeigen kann: bei ausgeschaltetem Coach bleiben nur Lage und Tagesstatus */
    const an = typeof coOn === 'function' && coOn(), neu = {l, d:F.d, ...(l === 1 ? {k:F.kr || 1, ...(F.gef ? {g:1} : {})} : {}), m:alt && alt.m ? alt.m : !an ? null : rccTeile(l, F) ? rccMuster(r.w, l, F.d) : rccHaken(l, r, F) ? rccMuster(r.w, l, F.d, true) : null};
    if (alt && JSON.stringify(alt) === JSON.stringify(neu)) return false;
    if (!p.rccW || p.rccW.s !== p.start || !p.rccW.w || typeof p.rccW.w !== 'object') p.rccW = {s:p.start, w:{}};
    p.rccW.w[r.w] = neu; Object.keys(p.rccW.w).map(Number).sort((a, b) => b - a).slice(RCC_N).forEach(w => delete p.rccW.w[w]);
    return true; } catch (e) { elog(e); return false; }
}

/* ---------- Karte ---------- */
/* Wortfilter des Coachs (coBanHits) als Netz: Namen von Einheiten zählen nicht mit. Gesundheitswörter nur bei Krankheit erlaubt */
function rccSauber(txt, namen, gesund){ let t = String(txt || ''); (namen || []).filter(Boolean).forEach(n => { t = t.split(n).join('~'); }); try { return !coBanHits(t, lang(), {press:1, health:!!gesund}).length; } catch (e) { elog(e); return true; } }
/* Inhalt der Karte als Daten (auch für Tests): {l, s, z: Zeilen, m: {kopf, txt}, schritt} oder null */
function rccInhalt(r){
  const p = S.p; if (!p || !r) return null; rcArchSync();
  const F = rccFakt(r), sp = F.sp, c = S.coach || {}, ruhig = !!c.r01 && ddiff(c.r01, iso(0)) <= 21;
  let l = !r.live && !F.voll && sp && rccLageOk(sp.l, r, F) ? sp.l : rccLage(r, F);
  const ton = l === 1 || ruhig || (c.ton && c.ton !== 'kumpel') ? 's' : 'k';
  let U = rccUrteil(l, r, F, ton); if (!U) { l = 13; U = rccUrteil(l, r, F, ton); }
  const namen = [...(U.namen || [])], teile = rccTeile(l, F), z = teile ? rccAusf(r, F, [5, 6, 8].includes(l)) : [];
  z.forEach(q => namen.push(q.name));
  const m0 = (teile || (sp && sp.m && RCC_HAKEN.includes(sp.m.k) && l !== 1 && l !== 2 && l !== 4)) && !r.live && sp && sp.m && !([5, 6, 8].includes(l) && sp.m.y === 'w') ? sp.m : null, M = m0 ? rccMusterTxt(m0) : null;
  /* Schritt-Rangfolge: Lagen krank, Entlastung nicht eingehalten, deutlich mehr, zweite schwache Woche, Schlüssel verpasst
     > Schritt des Musters > Schritt zur kritischen Beobachtung > allgemeiner Schritt der Lage */
  const krit = z.find(q => !q.pos && q.st);
  /* Muster „lockere Fahrten zu hart“ und dieselbe Abweichung in dieser Woche: der Schritt nennt die Zahl der Woche (Alarm bei … W) */
  const b2 = M && M.schritt && m0.k === 'B2' && krit && /^A6:/.test(krit.st) ? rccAusfSchritt(krit.st) : '';
  let schritt = [1, 3, 5, 7, 8, 9].includes(l) ? U.schritt : b2 || (M && M.schritt) || (krit && rccAusfSchritt(krit.st)) || U.schritt;
  /* Nach dem Hauptevent oder am Planende kein Schritt für „nächste Woche“; nach einer Pause ab 7 Tagen nur der Verweis auf den Wiedereinstieg */
  if (l !== 1 && l !== 3 && l !== 4 && l !== 8) {
    if (F.ende) schritt = rccT('Der Plan ist geschafft, gönn dir ein paar lockere Tage.', 'The plan is done, give yourself a few easy days.');
    else { let pause = false; /* nur die jüngste abgeschlossene Woche, und nur wenn die Startseite den Wiedereinstieg wirklich anbietet oder er läuft (gapInfo, p.reent) */
      try { const neu = rcWeeks().filter(q => !q.live).pop(); pause = !!neu && neu.w === r.w && (!!gapInfo() || (p.reent || []).some(q => q.w === S.wk)); } catch (e) { elog(e); }
      if (pause) schritt = rccT('Nach der Pause hilft dir der Wiedereinstieg auf der Startseite.', 'After the break, the return plan on the home screen helps you get going again.'); }
  }
  const zl = q => `${rccTag(q.i)}, ${q.name}: ${q.txt}`;
  if (!rccSauber(U.s.join(' ') + ' ' + schritt, namen, U.gesund)) return null;
  let s = U.s.slice(), Z = z.filter(q => rccSauber(zl(q), namen)), Mm = M && rccSauber(M.kopf + ' ' + M.txt, namen) ? M : null;
  if (l === 11 && Z.some(q => !q.pos)) s = s.slice(0, 1); /* Lob ohne Einschränkung nur, wenn keine kritische Zeile folgt */
  /* höchstens 6 Sätze: zuerst entfällt der zweite Satz des Urteils, dann das Muster */
  const anz = () => s.length + Z.length + (Mm ? 1 : 0) + 1; if (anz() > 6 && s.length > 1) s = s.slice(0, 1); if (anz() > 6) Mm = null;
  return {l, ton, s, z:Z.map(q => ({i:q.i, pos:!!q.pos, k:q.k, txt:zl(q)})), m:Mm ? {kopf:Mm.kopf, txt:Mm.txt, k:m0.k} : null, schritt};
}
/* Karte für die Detailseite des Wochenrückblicks. Coach ausgeschaltet: keine Karte, die bisherigen Sätze bleiben */
function rccKarte(r){
  try {
    if (typeof coOn !== 'function' || !coOn() || !S.p || !r) return '';
    if (rccFest(true)) setTimeout(() => { try { save(); } catch (e) { elog(e); } }, 0);
    const I = rccInhalt(r); if (!I) return '';
    const ico = pos => `<span aria-hidden="true" class="shrink-0" style="display:flex;margin-top:3px;color:${pos ? 'var(--ok)' : 'var(--mute)'}">${svgI(pos ? RCC_IC.ok : RCC_IC.hin, 14)}</span>`;
    const zeilen = I.z.length ? `<ul class="mt-3 space-y-2" aria-label="${rccT('Ausführung', 'Execution')}">${I.z.map(q => `<li class="flex gap-2">${ico(q.pos)}<span class="min-w-0 flex-1">${esc(q.txt)}</span></li>`).join('')}</ul>` : '';
    return `<section class="panel cocard px-4" id="fx-rcc"><div class="flex w-full items-center gap-2" style="min-height:52px">${coNameZeile(`<span data-noi18n>${rccT('Deine Woche', 'Your week')}</span>`)}</div>
      <div class="pb-4 text-sm" data-noi18n><p>${I.s.map(esc).join(' ')}</p>${zeilen}${I.m ? `<p class="mt-3"><b>${esc(I.m.kopf)}</b> ${esc(I.m.txt)}</p>` : ''}
      <p class="mt-3 pt-3" style="border-top:1px solid var(--line)"><b>${rccT('Nächster Schritt:', 'Next step:')}</b> ${esc(I.schritt)}</p></div></section>`;
  } catch (e) { elog(e); return ''; }
}
/* Hinweis „Wusstest du schon?“ und Neuigkeiten: zur Karte im letzten abgeschlossenen Wochenrückblick, sonst der laufenden Woche */
function rccDyk(){ const W = rcWeeks(), r = W.filter(q => !q.live).pop() || W.pop(); if (r) rcSel.w = r.w; navGo('state'); goPg('rc'); goPg('rc-w'); dykFocus('fx-rcc'); }
if (typeof DYK_FN !== 'undefined') DYK_FN.rccDyk = () => rccDyk();
