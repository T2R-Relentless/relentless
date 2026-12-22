/* ---------- F45/F70: Woche umplanen – Rechenregeln und Dialog (Fachregeln T1–T22, claude/f45-fachregeln.md) ----------
   Seit F70 ohne eigene Karte. Wege: Tageszeile halten und ziehen bzw. „Verschieben“ in der Tageskarte (37, mvMode → wpSwapCheck, wpDoSwap),
   Pendeln in der Zeile unter den Tagen (wpComSt, 46a wtCom), „Tag sperren“ in den Details des Tages (wpTagCtl), Verschiebungen zurücknehmen, Zurücksetzen und Reisen unter „Details zur Woche“ (wpWeekCtl).
   - Sperren (T1, 2b) blockieren, alles andere ist ein Hinweis (T2): höchstens 3, wichtigster zuerst, nur wenn die Lage neu entsteht
     (Vergleich vorher/nachher). Auswahl „Trotzdem“, „Tag locker machen“ (mvEasy) und „Abbrechen“.
   - Tauschen über mvSimP; kommende Wochen als Änderung der Woche (woAdd, mit Signatur a/b, damit sie nach einer Planänderung
     nicht die falsche Einheit trifft). Rückgängig über bkPre/bkUndoGo (T3), in kommenden Wochen zusätzlich je Änderung.
   - Sperren in dieser Woche: alle gesperrten Tage werden gemeinsam aus der Originalwoche berechnet (T18–T20), die Reihenfolge spielt
     keine Rolle. So gesperrte Tage tragen wpJ; Tage, die andere Wege gesperrt haben (Coach), bleiben feste Vorgabe. Kommende
     Wochen: toggleOff, der Generator verteilt die Woche gemeinsam neu.
   - Fällt dabei der Fitness-Check weg, wird er nachgeholt (T14, p.testDue mit wp:1, zurückgenommen, sobald er wieder passt). p.testDue ist nur
     ein Platz: Das gilt für diese und die nächste Woche, später nicht (wpTestOk). */
let wpPend = null, wpMsg = null;
const wpTot = () => { try { return phases(S.p).slice(-1)[0].to; } catch (e) { elog(e); return S.wk; } };
const wpPlan = w => w === S.wk ? S.plan : genWeek(S.p, w);
const wpDate = (w, k) => addD(S.p.start, (w - 1) * 7 + k);
const wpReset = () => { wpPend = null; wpMsg = null; };

/* ---------- Was zählt als hart (T5, T6, T7) ---------- */
const wpHd = x => !!x && x.m > 0 && (HARD.includes(x.t) || x.t === 'race' || x.t === 'test');
const wpLg = x => !!x && x.m > 0 && x.t === 'long';
const wpKey = x => wpHd(x) || wpLg(x);
const wpEvDay = x => !!x && (x.t === 'race' || /^Eventtag/.test(x.n || ''));
const wpSick = x => !!x && (x.feel === 'sick' || x.feel === 'inj');
const wpFree = x => !!x && x.t === 'rest' && !x.m && !x.blocked && !x.feel && !x.vac && !x.rz;
/* T19: Rangfolge beim Verlegen (kleiner = wichtiger) */
const wpRank = x => ({test:0, long:1, vo2:2, thr:3, sst:4, tempo:5, base:6, rec:7})[x && x.t] ?? 8;

/* ---------- Hinweise (T5–T16, 2b) ----------
   Sonntag davor und Montag danach (T17: für die nächste Woche aus S.plan[6]) */
function wpEdge(w){
  const p = S.p; let prev = null, next = null;
  try { prev = w === S.wk ? (S.prevPlan && S.prevPlan.w === S.wk - 1 ? (S.prevPlan.plan || [])[6] : w > 1 ? genWeek(p, w - 1)[6] : null) : w === S.wk + 1 ? S.plan[6] : genWeek(p, w - 1)[6]; } catch (e) { elog(e); }
  try { next = w < wpTot() ? genWeek(p, w + 1)[0] : null; } catch (e) { elog(e); }
  return {prev, next, w};
}
/* Kranktage (2b): Datum aller als krank oder verletzt gemeldeten Tage dieser und der Vorwoche ({d, inj}) */
function wpSickDates(){
  const o = [], p = S.p; if (!p) return o;
  const add = (x, w, k) => { if (wpSick(x)) o.push({d:wpDate(w, k), inj:x.feel === 'inj'}); };
  (S.plan || []).forEach((x, k) => add(x, S.wk, k));
  if (S.prevPlan && S.prevPlan.w === S.wk - 1) (S.prevPlan.plan || []).forEach((x, k) => add(x, S.wk - 1, k));
  return o;
}
/* A- und B-Events mit Datum (Hauptevent zählt als A) */
function wpEvents(){
  const p = S.p, o = []; if (!p) return o;
  if (p.goal === 'event' && p.eventDate) o.push({d:p.eventDate, a:true, n:p.eventName || 'dein Event'});
  (p.subs || []).forEach(s => { if (s && s.date && (s.prio === 'A' || s.prio === 'B')) o.push({d:s.date, a:s.prio === 'A', n:s.name || 'dein Event'}); });
  return o;
}
/* Wetter nur aus echter Vorhersage, höchstens 7 Tage voraus (T13, T16) */
function wpWx(date, k, x){
  try { if (!S.wx || !S.wxData || date < iso(0) || date > iso(7)) return null; const r = wxDay(date, k, x); return r && r.src === 'api' ? r : null; } catch (e) { elog(e); return null; }
}
/* Alle Hinweise eines Wochenplans L als {k (Schlüssel für vorher/nachher), p (Wichtigkeit, kleiner zuerst), t, d (Tage)} */
function wpHints(L, w, cx){
  const out = [], E = k => k === -1 ? cx.prev : k === 7 ? cx.next : L[k], add = (k, p, t, d) => out.push({k, p, t, d});
  const nm = k => DAYS[k];
  /* 2b: hart, Long Ride oder Check in den 2 Tagen nach einem Kranktag */
  const sk = wpSickDates();
  if (sk.length) for (let k = 0; k < 7; k++) { const x = L[k], dk = wpDate(w, k), s = wpKey(x) ? sk.find(q => q.d < dk && addD(q.d, 2) >= dk) : null;
    if (s) add('sk:' + k, 1, s.inj ? `Am ${nm(k)} steht „${x.n}“ kurz nach deinen Schmerzen. Fahr erst wieder hart, wenn der Alltag schmerzfrei geht, und dann zuerst locker.` : `Am ${nm(k)} steht „${x.n}“ kurz nach deinem Kranktag. Fahr nach einer Krankheit erst zwei Tage locker.`, [k]); }
  /* T5, T11, T12: harte Tage hintereinander, der Fitness-Check zählt als hart */
  for (let k = -1; k < 7; k++) {
    const a = E(k), b = E(k + 1); if (!a || !b) continue;
    if (wpHd(a) && wpHd(b)) {
      if (b.t === 'test' && k <= 5) add('tv:' + (k + 1), 2, `Am Tag vor dem Fitness-Check (${nm(k + 1)}) steht eine harte Einheit. Ausgeruht fällt der Test genauer aus.`, [k, k + 1]);
      else if (a.t === 'test' && k + 1 <= 6 && k >= 0) add('hh:' + k, 2, `Direkt nach dem Fitness-Check am ${nm(k)} folgt am ${nm(k + 1)} eine harte Einheit. Besser einen lockeren Tag dazwischen.`, [k, k + 1]);
      else if (k === -1) add('hh:-1', 3, `Sonntag der Vorwoche und ${DAYS[0]} wären dann zwei harte Tage hintereinander.`, [0]);
      else if (k === 6) add('hh:6', 3, `${DAYS[6]} und ${DAYS[0]} der nächsten Woche wären dann zwei harte Tage hintereinander.`, [6]);
      else add('hh:' + k, 3, `${DAYS[k]} und ${DAYS[k + 1]} wären dann zwei harte Tage hintereinander. Das ermüdet mehr, als es bringt.`, [k, k + 1]);
    } else if (b.t === 'test' && b.m > 0 && k <= 5 && (wpLg(a) || (a.m > 120 && a.t !== 'rest'))) add('tv:' + (k + 1), 2, `Am Tag vor dem Fitness-Check (${nm(k + 1)}) steht eine lange Fahrt. Ausgeruht fällt der Test genauer aus.`, [k, k + 1]);
    /* T6: Long Ride neben hart (mild); vor dem Check gilt T11 */
    else if ((wpLg(a) && wpHd(b) && b.t !== 'test') || (wpHd(a) && wpLg(b))) { const l = wpLg(a) ? k : k + 1, h = l === k ? k + 1 : k, nx = q => q === -1 ? `${DAYS[6]} der Vorwoche` : q === 7 ? `${DAYS[0]} der nächsten Woche` : DAYS[q]; /* auch über die Wochengrenze */
      add('lh:' + k, 12, `Long Ride am ${nx(l)} neben der harten Einheit am ${nx(h)}: Geht, wenn der Long Ride wirklich locker bleibt.`, [l, h].filter(q => q >= 0 && q <= 6)); }
  }
  /* T10 Masters: nur ein Tag zwischen zwei harten Einheiten (Long Ride zählt nicht) */
  try { if (gapOf(S.p)) for (let k = -1; k < 6; k++) { const a = E(k), b = E(k + 2); if (wpHd(a) && wpHd(b) && !wpHd(E(k + 1)) && k + 2 <= 7) add('ma:' + k, 6, `Zwischen ${k === -1 ? 'Sonntag der Vorwoche' : nm(k)} und ${k + 2 === 7 ? DAYS[0] + ' der nächsten Woche' : nm(k + 2)} liegt nur ein Tag. Mit „mehr Abstand“ brauchen harte Einheiten zwei freie oder lockere Tage dazwischen.`, [k, k + 2].filter(q => q >= 0 && q <= 6)); } } catch (e) { elog(e); }
  /* T15 Tapering: Tag −2 vor A/B ohne hart und Long Ride, nach einem A-Event 2 Tage nichts Hartes */
  const ev = wpEvents();
  for (let k = 0; k < 7; k++) { const x = L[k], dk = wpDate(w, k);
    ev.forEach(e => {
      if (wpKey(x) && addD(e.d, -2) === dk) add('tp:' + k, 4, `${nm(k)} ist zwei Tage vor „${e.n}“. Dort besser nichts Hartes und keinen Long Ride, damit du frisch an den Start gehst.`, [k]);
      if (e.a && wpHd(x) && dk > e.d && addD(e.d, 2) >= dk) add('ta:' + k, 4, `${nm(k)} ist kurz nach „${e.n}“. In den ersten zwei Tagen danach besser locker fahren.`, [k]);
    });
  }
  for (let k = 0; k < 7; k++) { const x = L[k]; if (!x || !(x.m > 0)) continue; const dk = wpDate(w, k);
    /* T8: Intervalle oder Check auf dem Arbeitsweg */
    if (x.parts && (x.t === 'test' || x.parts.some(q => q.iv))) add('cm:' + k, 10, `${nm(k)}: Intervalle nicht im Stadtverkehr. Fahr die Intervalle auf dem Hinweg nur auf einem ruhigen Abschnitt ohne Ampeln. Geht das nicht, lass das Pendeln an diesem Tag aus.`, [k]);
    const r = wpWx(dk, k, x); if (!r) continue;
    /* T13: Hitze am Fitness-Check */
    if (x.t === 'test' && r.tmax >= 28) add('th:' + k + ':' + x.n, 5, `Vorhersage für ${nm(k)}: bis ${Math.round(r.tmax)} °C. Der Wert des Fitness-Checks fällt bei Hitze niedriger aus.`, [k]);
    /* T16: Wetter am Tag einer Fahrt */
    else if (r.wet) add('wx:' + k + ':' + x.n, 11, `Vorhersage für ${nm(k)}: Regen (etwa ${Math.round(r.eff)} °C). Plane Regenkleidung ein oder fahr auf der Rolle.`, [k]);
    else if (r.tmax >= 28) add('wx:' + k + ':' + x.n, 11, `Vorhersage für ${nm(k)}: heiß, bis ${Math.round(r.tmax)} °C. Früh oder spät fahren und mehr trinken.`, [k]);
    else if (r.eff < 3) add('wx:' + k + ':' + x.n, 11, `Vorhersage für ${nm(k)}: kalt, etwa ${Math.round(r.eff)} °C. Warm anziehen oder auf der Rolle fahren.`, [k]);
  }
  return out;
}
/* Prüfung einer Änderung: nur neu entstehende Hinweise, dazu aus paCheck die dritte harte Einheit (T9), der letzte Ruhetag
   und das Zeitbudget (T7). o.days: geänderte Tage; o.budget: Budget prüfen; o.lite: ohne paCheck (Vorschau beim Wählen).
   easy: Tag, der für „Tag locker machen“ in Frage kommt (harte Einheit eines neuen Paars, nicht der Check). */
function wpCheck(P, B, w, o){
  o = o || {}; const cx = o.cx || wpEdge(w), kb = new Set(wpHints(B, w, cx).map(h => h.k)), all = wpHints(P, w, cx).filter(h => !kb.has(h.k));
  if (!o.lite) { try { paCheck(P, B, {w, budget:o.budget ? Math.round(tbWkH(S.p, w) * 60) : 0}).warns.filter(t => !/zwei harte Tage hintereinander/.test(t)).forEach(t => all.push({k:'pa', p:/harte Einheiten/.test(t) ? 7 : /Ruhetag/.test(t) ? 8 : 9, t, d:[]})); } catch (e) { elog(e); } }
  all.sort((a, b) => a.p - b.p);
  const cur = w === S.wk, t = cur ? todayIdx() : 0, days = o.days || [], okE = d => d >= 0 && d <= 6 && d >= t && !(cur && S.done[d]) && P[d] && HARD.includes(P[d].t) && !P[d].adapted;
  let easy = null;
  const pr = all.find(h => /^(hh|tv):/.test(h.k));
  if (pr) { const c = pr.d.filter(okE); easy = c.find(d => !days.includes(d)) ?? c[0] ?? null; }
  return {warns:all.slice(0, 3).map(h => h.t), all, easy};
}

/* ---------- Sperren (T1, 2b) ---------- */
/* Grund, warum Tag i nicht getauscht werden kann (leer: geht) */
function wpLock(w, i, P){
  P = P || wpPlan(w); const x = P[i], cur = w === S.wk;
  if (cur && i < todayIdx()) return `${DAYS[i]} ist vorbei.`;
  if (cur && S.done[i]) return `${DAYS[i]} ist schon erledigt.`;
  if ((cur && S.blocked[i]) || (x && x.blocked) || (!cur && S.ov && S.ov[w] && S.ov[w].off && S.ov[w].off[i])) return `${DAYS[i]} ist gesperrt.`;
  if (x && x.m > 0 && mvLocked(x)) return /^Aktivierung/.test(x.n || '') ? `${DAYS[i]} ist die Aktivierung vor deinem Event. Sie bleibt, wo sie ist.` : `${DAYS[i]} ist ein Eventtag. Er bleibt, wo er ist.`;
  if (wpSick(x)) return `Am ${DAYS[i]} bist du krank gemeldet. Der Tag bleibt frei.`;
  return '';
}
/* Zieltage zum Ziehen und Verschieben: wie mvTargets, ohne gesperrte, Event- und Kranktage; leer, wenn Tag i selbst fest ist */
function wpZiele(i, w){ const P = wpPlan(w); return wpLock(w, i, P) ? [] : mvTargets(i, w).filter(j => !wpLock(w, j, P) && !wpComWe(P, i, j)); }
/* F46: am Wochenende kein Pendeln. Landet ein Pendeltag durch das Verschieben oder als Gegenstück des Tauschs auf Sa/So? */
function wpComWe(P, i, j, beide){ const c = x => !!x && x.t === 'com'; return (c(P[i]) && comWe(j)) || (!beide && c(P[j]) && comWe(i)); }
/* Tausch prüfen: Sperren, dann Plan nachher und Hinweise. Ergebnis {no} oder {i (Tag mit Einheit), j, mode, P, warns, easy}.
   beide: „Beide an diesem Tag“ statt Tauschen */
function wpSwapCheck(w, a, b, beide){
  const P0 = wpPlan(w), la = wpLock(w, a, P0), lb = wpLock(w, b, P0);
  if (la) return {no:la};
  if (lb) return {no:wpSick(P0[b]) && wpKey(P0[a]) ? `Am ${DAYS[b]} bist du krank gemeldet. Harte Einheiten, Long Ride und Fitness-Check gehen dort nicht.` : lb};
  if (!mvTargets(a, w).includes(b)) return {no:`${DAYS[b]} kommt als Zieltag nicht in Frage.`};
  if (wpComWe(P0, a, b, beide)) return {no:'Am Wochenende kein Pendeln.'};
  const ra = paRide(P0[a]), rb = paRide(P0[b]); if (!ra && !rb) return {no:'Beide Tage sind frei, da gibt es nichts zu tauschen.'};
  const i = ra ? a : b, j = ra ? b : a, mode = !(ra && rb) ? 'move' : beide ? 'both' : 'swap', P = mvSimP(P0, i, j, mode);
  const c = wpCheck(P, P0, w, {days:[i, j]});
  return {i, j, mode, P, warns:c.warns, easy:c.easy};
}

/* ---------- Ausführen ---------- */
function wpCancel(){ wpReset(); render(); }
function wpGo(easy){
  const a = wpPend; if (!a) return; wpPend = null; const e = easy && a.easy != null ? a.easy : null;
  if (a.k === 'com') return wpDoCom(a.w, a.i, e);
  if (a.k === 'off') return wpDoOff(a.w, a.i, a.J, e);
}
/* Schnappschuss vor jeder Änderung; die Leiste „Rückgängig“ (bkUndoBar) zeigt msg */
function wpPre(msg){ bkPre(msg); if (bkUndo) bkUndo.wp = 1; }
function wpDoSwap(w, i, j, mode, e){
  const P0 = wpPlan(w), x = P0[i], y = P0[j], sw = mode === 'swap';
  const msg = sw ? `${DAYS[i]} und ${DAYS[j]} getauscht` : `${DAYS[i]} auf ${DAYS[j]} verschoben`;
  const txt = sw ? `„${x.n}“ und „${y.n}“ haben die Tage getauscht (${DAYS[i]} ↔ ${DAYS[j]}).` : `„${x.n}“ wurde von ${DAYS[i]} auf ${DAYS[j]} verschoben.`;
  wpPre(msg);
  if (w === S.wk) {
    const P = mvSimP(S.plan, i, j, mode); if (e != null) P[e] = mvEasy(P[e]);
    S.plan = P; flashIdx = j; woClearCur();
    note(`${DAYS[i]} verschoben`, txt + (e != null ? ` ${DAYS[e]} ist jetzt locker.` : ''), -1);
  } else {
    woAdd(w, {op:'mv', i, j, mode, easy:e, a:coWuPreSig(w, i), b:coWuPreSig(w, j), n:x.n});
    note(`Woche ${w}: ${DAYS[i]} verschoben`, txt + (e != null ? ` ${DAYS[e]} ist dann locker.` : ''), -1);
  }
  wtZiel(w, j); save(); render();
}

/* p.testDue ist nur ein Platz: Vormerkung nur aus dieser und der nächsten Woche, wie bisher erst nach dem Planstart */
const wpTestOk = w => hasStarted(S.p) && w <= S.wk + 1;

/* ---------- Pendeln (T7, T8): toggleCom / toggleComF ---------- */
/* Änderung der nächsten Woche durchrechnen, ohne sie zu speichern */
function wpSimOv(w, fn){
  const keep = S.ov ? JSON.parse(JSON.stringify(S.ov)) : S.ov;
  try { fn(ovw(w)); cleanOv(w); return genWeek(S.p, w); } finally { S.ov = keep; }
}
function wpComOk(w, i){
  const p = S.p; if (!isComm(p)) return false;
  if (comWe(i) && !wpComOn(w, i)) return true; /* Knopf bleibt, wpCom erklärt „Am Wochenende kein Pendeln.“ */
  if (w === S.wk) { const y = S.plan[i], t = todayIdx(); return !(i < t || S.blocked[i] || (S.done[i] && !exeTeilAuto(i)) || !y || !(y.t === 'com' || y.t === 'rest' || y.t === 'test' || y.parts || y.noCom || comAble(y))) && !wpSick(y) && !wpEvDay(y); } /* Check: Knopf bleibt, wpCom erklärt */
  const o = (S.ov && S.ov[w]) || {off:{}}; return !(o.off && o.off[i]);
}
function wpComOn(w, i){
  if (w === S.wk) { const y = S.plan[i]; return !!y && (y.t === 'com' || !!y.parts); }
  const o = (S.ov && S.ov[w]) || {com:{}}, c = o.com || {}; return comWe(i) ? false : c[i] === undefined ? !!S.p.commute[i] : !!c[i]; /* F46: alte Angaben fürs Wochenende (com[5|6]) zeigen kein Pendeln an */
}
function wpCom(w, i){
  wpReset(); if (!wpComOk(w, i)) return render();
  /* Fachprüfung: kein Pendeln am Tag des Fitness-Checks (wie placeTest, nie im Stadtverkehr) */
  if (comWe(i) && !wpComOn(w, i)) { wpMsg = {w, i, t:'Am Wochenende kein Pendeln.'}; return render(); }
  const X = wpPlan(w)[i]; if (X && X.t === 'test' && !wpComOn(w, i)) { wpMsg = {w, i, t:'Am Tag des Fitness-Checks kein Pendeln. Verschiebe den Check zuerst.'}; return render(); }
  let P0, P;
  if (w === S.wk) { const r = wkComNeu(i); if (!r) return render(); P0 = S.plan; P = S.plan.map(x => ({...x})); P[i] = r.y; }
  else { P0 = wpPlan(w); P = wpSimOv(w, o => { const b = S.p.commute[i], nv = !(o.com[i] === undefined ? b : o.com[i]); if (nv === b) delete o.com[i]; else o.com[i] = nv; }); }
  const c = wpCheck(P, P0, w, {days:[i], budget:true});
  if (!c.warns.length) return wpDoCom(w, i, null);
  wpPend = {w, k:'com', i, warns:c.warns, easy:w === S.wk ? c.easy : null}; render();
}
function wpDoCom(w, i, e){
  const on = wpComOn(w, i);
  wpPre(`${DAYS[i]}: Pendeln ${on ? 'ausgeschaltet' : 'eingeschaltet'}`);
  if (w === S.wk) { if (e != null) { const r = wkComNeu(i); if (r) { S.plan[i] = r.y; note(r.t, r.x, -3); } S.plan[e] = mvEasy(S.plan[e]); save(); render(); } else toggleCom(i); }
  else { const P0 = wpPlan(w); toggleComF(w, i); if (wpTestOk(w)) wpTestSync(P0, w); save(); render(); }
}

/* ---------- Nicht möglich (T1, T14, T18–T22) ---------- */
/* Tage, die wpOff in dieser Woche gesperrt hat (ab heute, nicht erledigt) */
function wpJset(){ const t = todayIdx(); return (S.plan || []).map((x, b) => x && x.blocked && x.wpJ && S.blocked[b] && b >= t && !S.done[b] ? b : -1).filter(b => b >= 0); }
/* Originalwoche: alle von wpOff gesperrten Tage zurückgenommen (wie wkFreiNeu, P3: eine inzwischen noch einmal
   verschobene oder erledigte Einheit bleibt, wo sie ist, der Tag wird Ruhetag). weg: Tage, deren Einheit so verloren ist. */
function wpBase(){
  const t = todayIdx(), P = S.plan.map(x => ({...x})), J = wpJset(), weg = [];
  J.forEach(b => { const h = P[b].held; let back = h ? wkOhneVid(h) : {...REST};
    if (h && h.vid) { const k = P.findIndex((y, q) => q !== b && wkVidVon(y) === h.vid);
      if (k >= 0) { const y = P[k]; if (y.moved && y.from === b && y.vid === h.vid && k >= t && !S.done[k]) P[k] = y.wpRep ? {...y.wpRep} : {...REST}; else { back = {...REST}; weg.push({b, n:h.n}); } }
      else if (wkVidGehalten(b, h.vid)) { back = {...REST}; weg.push({b, n:h.n}); } /* von einem anderen gesperrten Tag zurückgehalten (Coach) */ }
    P[b] = back; });
  return {P, J, weg};
}
/* Gemeinsame Berechnung (T18): Ergebnis nur aus Originalwoche und der Menge J, unabhängig von der Reihenfolge der Tipps.
   T19 Rangfolge, Pendeln entfällt; T20 Zieltag: freie Tage ab heute, wenigste neue Hinweise (T5, T10, …), im Tapering Tag −2
   nie für hart/Long Ride, nie zwei Einheiten an einem Tag, nie der letzte freie Tag; sonst ersetzt eine wichtigere Einheit
   eine weniger wichtige; was nicht unterkommt, entfällt (T21, nicht nachgeholt; der Check schon, T14). */
function wpJoint(J0){
  const base = wpBase(), P = base.P, t = todayIdx(), J = [...new Set(J0)].filter(b => b >= t && !S.done[b]).sort((a, b) => a - b), Q = P.map(x => ({...x})), notes = [], units = [];
  const cx = wpEdge(S.wk), ev = wpEvents();
  base.weg.forEach(g => { if (!J.includes(g.b)) notes.push({t:`${DAYS[g.b]} freigegeben`, x:`„${g.n}“ liegt inzwischen auf einem anderen Tag. Der ${DAYS[g.b]} bleibt deshalb ein Ruhetag.`, d:-1}); });
  J.forEach(b => { const x = P[b], keep = x && x.m > 0 && !wpEvDay(x) ? x : null;
    Q[b] = {...REST, n:'Tag gesperrt', st:'Du hast diesen Tag für diese Woche gesperrt.', tip:'Du kannst ihn jederzeit wieder freigeben.', blocked:true, wpJ:1, held:null};
    if (!keep) return;
    if (keep.t === 'com') { Q[b].held = keep; notes.push({t:`${DAYS[b]} gesperrt`, x:`Das Pendeln am ${DAYS[b]} entfällt, weil der Tag gesperrt ist.`, d:b}); return; }
    const u = {...keep, vid:keep.vid || 'wp' + S.wk + '-' + b}; /* vorhandene Kennung behalten (Coach-Sperre, P3) */ Q[b].held = u; units.push({b, u}); });
  units.sort((A, B) => wpRank(A.u) - wpRank(B.u) || A.b - B.b);
  /* fest gesperrt: andere Sperren (ohne wpJ) und die neue Menge J; die bisher von hier gesperrten Tage sind in der Originalwoche frei */
  const used = new Set(), out = k => J.includes(k) || (!!S.blocked[k] && !base.J.includes(k)), restLeft = () => Q.filter((y, k) => !paRide(y) && !(y && y.blocked) && !out(k)).length;
  const tp2 = j => ev.some(e => addD(e.d, -2) === wpDate(S.wk, j));
  const pen = (u, j) => { const T = Q.map(x => x); T[j] = u; return wpCheck(T, Q, S.wk, {cx, lite:true, days:[j]}).all.length; };
  let gone = false;
  units.forEach(({b, u}) => {
    const okD = j => j >= t && !S.done[j] && !out(j) && !used.has(j) && !(wpKey(u) && tp2(j));
    let C = restLeft() > 1 ? [0, 1, 2, 3, 4, 5, 6].filter(j => okD(j) && wpFree(Q[j])) : [], rep = null;
    const y0 = {...unsplit(u), moved:true, from:b, vid:u.vid}; delete y0.wpRep;
    if (!C.length) { C = [0, 1, 2, 3, 4, 5, 6].filter(j => okD(j) && paRide(Q[j]) && !mvLocked(Q[j]) && Q[j].t !== 'com' && !Q[j].parts && !Q[j].feel && !Q[j].moved && wpRank(Q[j]) > wpRank(u)); rep = true; }
    if (!C.length) {
      if (u.t === 'test') { gone = true; notes.push({t:`${DAYS[b]} gesperrt`, x:coWuCheckTxt(wpDue(S.wk)), d:b}); }
      else notes.push({t:`${DAYS[b]} gesperrt`, x:`Für „${u.n}“ gibt es diese Woche keinen freien Tag mehr, die Einheit entfällt. Kein Problem: Eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht, nachholen ist nicht nötig.`, d:b});
      return;
    }
    const sc = C.map(j => ({j, r:rep ? -wpRank(Q[j]) : 0, p:pen(y0, j)})).sort((A, B) => A.r - B.r || A.p - B.p || Math.abs(A.j - b) - Math.abs(B.j - b) || A.j - B.j), j = sc[0].j;
    if (rep) { const z = Q[j]; Q[j] = {...y0, wpRep:z}; notes.push({t:`${DAYS[b]} gesperrt`, x:`„${u.n}“ wurde von ${DAYS[b]} auf ${DAYS[j]} verschoben. Dafür entfällt dort „${z.n}“, nachholen ist nicht nötig.`, d:b}); }
    else { Q[j] = y0; notes.push({t:`${DAYS[b]} gesperrt`, x:`„${u.n}“ wurde von ${DAYS[b]} auf ${DAYS[j]} verschoben. Der Plan achtet dabei darauf, harte Einheiten nicht direkt hintereinander zu legen.`, d:b}); }
    used.add(j);
  });
  return {P:Q, J, notes, gone, chg:[0, 1, 2, 3, 4, 5, 6].filter(k => paSig(Q[k]) !== paSig(S.plan[k]))};
}
/* Ab wann der Check nachgeholt wird: diese Woche wie der Coach (coWuCheckAb), nächste Woche ab dem Montag danach */
function wpDue(w){ try { return w === S.wk ? coWuCheckAb() : addD(S.p.start, w * 7); } catch (e) { elog(e); return addD(S.p.start, w * 7); } }
/* T14: Check weggefallen → nachholen (p.testDue), wieder da → eigene Vormerkung zurücknehmen. Eine andere offene
   Vormerkung (etwa nach Krankheit) bleibt unangetastet. P0: Plan vorher (nächste Woche) bzw. gone (diese Woche) */
function wpTestSync(P0, w, gone){
  const p = S.p; if (!p) return; const hasT = L => (L || []).some(x => x && x.t === 'test');
  try {
    if (w !== S.wk) { const P1 = genWeek(p, w); gone = hasT(P0) && !hasT(P1); if (!gone && !hasT(P1)) return; }
    if (gone) { if (p.testDue && !testDoneSince(p, p.testDue.w) && !(w > S.wk && p.testDue.wp && p.testDue.w === w)) return; p.testDue = {from:wpDue(w), w, wp:1}; if (S.d) S.d.testDue = p.testDue; return; }
    if (p.testDue && p.testDue.wp && p.testDue.w === w) {
      delete p.testDue; if (S.d) delete S.d.testDue;
      /* Ist dahinter noch ein älterer Check offen, würde er sofort in die laufende Woche springen: Er bleibt in Woche w */
      if (w > S.wk && testOwed(p) && testDueWeek(p, S.wk)) { p.testDue = {from:addD(p.start, (w - 1) * 7), w, wp:1, alt:S.wk}; if (S.d) S.d.testDue = p.testDue; }
    }
  } catch (e) { elog(e); }
}
/* Diese Woche: Menge der gesperrten Tage übernehmen (Notizen, S.blocked, Check) */
function wpBlockApply(J){
  const old = wpJset(), R = wpJoint(J);
  S.plan = R.P; old.forEach(b => { if (!R.J.includes(b)) delete S.blocked[b]; }); R.J.forEach(b => { S.blocked[b] = true; });
  S.log = (S.log || []).filter(l => !(l.user && l.wp && (old.includes(l.d) || R.J.includes(l.d))));
  R.notes.slice().reverse().forEach(n => { note(n.t, n.x, n.d); S.log[0].wp = 1; });
  wpTestSync(null, S.wk, R.gone);
  return R;
}
/* Ersatz für das bisherige Umschalten (Wochenbereich, Tageskarte): ältere Sperren (ohne wpJ) wie bisher freigeben */
function wpBlockGo(i){
  if (S.blocked[i] && !(S.plan[i] && S.plan[i].wpJ)) { unblockDay(i); return; }
  if (!S.blocked[i] && (i < todayIdx() || S.done[i] || wpEvDay(S.plan[i]))) return;
  const J0 = wpJset(); wpBlockApply(J0.includes(i) ? J0.filter(b => b !== i) : J0.concat([i]));
}
function wpOffOn(w, i){ return w === S.wk ? !!S.blocked[i] : !!(S.ov && S.ov[w] && S.ov[w].off && S.ov[w].off[i]); }
function wpOffOk(w, i){ return w !== S.wk || (i >= todayIdx() && !S.done[i]); }
function wpOff(w, i){
  wpReset(); if (!wpOffOk(w, i)) return render();
  const P0 = wpPlan(w), on = wpOffOn(w, i);
  if (!on && wpEvDay(P0[i])) { wpMsg = {w, i, ev:1, t:`Der ${DAYS[i]} ist dein Eventtag und lässt sich hier nicht sperren. Datum oder Event änderst du in den Event-Einstellungen.`}; return render(); }
  let P, J = null;
  if (w === S.wk) {
    if (on && !(S.plan[i] && S.plan[i].wpJ)) return wpDoOff(w, i, null, null);
    const J0 = wpJset(); J = on ? J0.filter(b => b !== i) : J0.concat([i]); P = wpJoint(J).P;
  } else P = wpSimOv(w, o => { if (o.off[i]) delete o.off[i]; else o.off[i] = true; });
  const c = on ? {warns:[], easy:null} : wpCheck(P, P0, w, {days:[0, 1, 2, 3, 4, 5, 6].filter(k => paSig(P[k]) !== paSig(P0[k]))});
  if (!c.warns.length) return wpDoOff(w, i, J, null);
  wpPend = {w, k:'off', i, J, warns:c.warns, easy:w === S.wk ? c.easy : null}; render();
}
function wpDoOff(w, i, J, e){
  const on = wpOffOn(w, i);
  wpPre(on ? `${DAYS[i]} freigegeben` : `${DAYS[i]} gesperrt`);
  if (w === S.wk) {
    if (on && !(S.plan[i] && S.plan[i].wpJ)) unblockDay(i);
    else { wpBlockApply(J || (on ? wpJset().filter(b => b !== i) : wpJset().concat([i]))); if (e != null && S.plan[e] && !S.plan[e].blocked) S.plan[e] = mvEasy(S.plan[e]); }
    save(); render();
  } else { const P0 = wpPlan(w); toggleOff(w, i); if (wpTestOk(w)) wpTestSync(P0, w); save(); render(); }
}
/* Nächste Woche: gespeicherte Verschiebungen einzeln zurücknehmen (T3) */
function wpOpDel(w, k){ const o = woOps(w)[k]; if (!o) return; wpReset(); wpPre(`Woche ${w}: Änderung zurückgenommen`); woDel(w, k); wpResig(w, k); save(); render(); }
/* Nach dem Entfernen einer Änderung: Signaturen der folgenden Verschiebungen neu berechnen, damit sie nicht verfallen. Nur, wenn am
   Ausgangstag noch dieselbe Einheit (Name n) steht; sonst bliebe sie ja eine andere Einheit und verfällt zu Recht mit Hinweis. */
function wpResig(w, k0){
  const o = S.ov && S.ov[w]; if (!o || !Array.isArray(o.ops)) return; const all = o.ops;
  try { for (let k = k0; k < all.length; k++) { const op = all[k]; if (!op || op.op !== 'mv' || op.a == null) continue;
    o.ops = all.slice(0, k); const a = coWuPreSig(w, op.i), b = coWuPreSig(w, op.j); o.ops = all;
    if ((a !== op.a || b !== op.b) && a && op.n && JSON.parse(a)[2] === op.n) { op.a = a; op.b = b; } } } catch (e) { elog(e); } finally { o.ops = all; }
}

/* ---------- Anzeige ---------- */
/* Dialog für Pendeln und Sperren (nach dem Tippen in der Tageskarte): Hinweise mit Auswahl oder der Grund, warum es nicht geht */
function wpModal(){
  if (wpMsg) return mvBox(wpMsg.ev ? 'Tag sperren' : 'Pendeln', `<p class="mt-2 text-sm">${esc(wpMsg.t)}</p>${wpMsg.ev ? `<div class="mt-3">${mvBtn("wpReset();goPg('event')", 'Zu den Event-Einstellungen', true)}</div>` : ''}`, 'wpCancel()', 'Schließen');
  const a = wpPend; if (!a) return '';
  return mvBox(a.k === 'off' ? `${DAYS[a.i]} sperren?` : wpComOn(a.w, a.i) ? `${DAYS[a.i]}: Pendeln ausschalten?` : `${DAYS[a.i]}: Pendeln einschalten?`, wpWarnUi(a, 'wpGo'), 'wpCancel()');
}
/* Hinweise und Knöpfe einer Rückfrage; fn(true) = Tag a.easy locker machen, fn(false) = trotzdem */
function wpWarnUi(a, fn){
  const tz = fn === 'mvDo' ? (a.mode === 'swap' ? 'Trotzdem tauschen' : 'Trotzdem verschieben') : a.k === 'off' ? 'Trotzdem sperren' : wpComOn(a.w, a.i) ? 'Trotzdem nicht pendeln' : 'Trotzdem pendeln';
  return `<div class="mt-2 space-y-2 text-sm">${a.warns.map(t => `<p class="flex gap-2">${ic('warn', 18, 'margin-top:2px;color:var(--teal)')}<span>${esc(t)}</span></p>`).join('')}</div><div class="mt-3 space-y-2">${a.easy != null ? mvBtn(`${fn}(true)`, `${DAYS[a.easy]} locker machen`, true) : ''}${mvBtn(`${fn}(false)`, tz, a.easy == null)}</div>`;
}
/* Woche als Angabe in S.ov: jede kommende Woche und die Startwoche vor dem Planstart (dort ist w === S.wk, S.plan gilt noch nicht) */
const wpVor = w => w === S.wk && !hasStarted(S.p);
const wpOvOff = (w, i) => !!(w >= S.wk && S.ov && S.ov[w] && S.ov[w].off && S.ov[w].off[i]);
/* Pendeln an Tag i der Woche w (Pendelzeile, 46a wtCom): on = an, ok = umschaltbar, fn = Aufruf beim Tippen. Vor dem Planstart direkt
   toggleComF, sonst wpCom mit Hinweisen und „Rückgängig“. Nicht umschaltbar: vergangen, erledigt, gesperrt, krank, Urlaub, Eventtag,
   Fitness-Check, Wochenende (dort nur noch ausschalten); dann zeigt on, was im Plan steht. */
function wpComSt(w, i, x){
  const p = S.p, vor = wpVor(w), cur = w === S.wk && !vor, o = (S.ov && S.ov[w] && S.ov[w].com) || {};
  if (!x || !isComm(p) || w < S.wk) return {on:false, ok:false, fn:''};
  const on = vor ? !comWe(i) && (o[i] === undefined ? !!p.commute[i] : !!o[i]) : wpComOn(w, i);
  const fest = (cur ? i < todayIdx() || (!!S.done[i] && !exeTeilAuto(i)) || !!S.blocked[i] || !!x.blocked : (w === 1 && i < startOff(p)) || wpOvOff(w, i))
    || !!x.vac || wpEvDay(x) || wpSick(x) || x.t === 'test' || (comWe(i) && !on) || (!vor && !wpComOk(w, i));
  return {on:fest ? x.t === 'com' || !!x.parts : on, ok:!fest, fn:`${vor ? 'toggleComF' : 'wpCom'}(${ja(w)},${ja(i)})`};
}
/* Knopf „Tag sperren“ der Tageskarte (16 ctl0, 43 woCtl); am gesperrten Tag steht vor „Tag wieder freigeben“, was mit der Einheit passiert
   ist. Vor dem Planstart direkt toggleOff, sonst wpOff mit Hinweisen und „Rückgängig“. */
function wpTagCtl(w, i, x){
  const p = S.p, vor = wpVor(w), cur = w === S.wk && !vor, b = l => `<button onclick="${vor ? 'toggleOff' : 'wpOff'}(${ja(w)},${ja(i)})" class="ghost !py-2 text-sm">${l}</button>`;
  if (cur ? i < todayIdx() : w === 1 && i < startOff(p)) return '';
  if (!(cur ? !!S.blocked[i] || !!(x && x.blocked) : wpOvOff(w, i))) return b('Tag sperren');
  const t = wpWohin(w, i, x); return (t ? `<p class="w-full text-sm">${t}</p>` : '') + b('Tag wieder freigeben');
}
/* Was aus der Einheit eines gesperrten Tages wurde */
function wpWohin(w, i, x){
  if (w !== S.wk || wpVor(w)) return 'Dieser Tag ist gesperrt. Der Plan verteilt die Woche auf die anderen Tage.';
  const h = x && x.held; if (!h || !(h.m > 0)) return ''; /* „Tag gesperrt“ steht schon in der Karte */
  if (h.t === 'com') return 'Das Pendeln entfällt an diesem Tag.';
  const n = `„${esc(h.n)}“`, k = S.plan.findIndex((y, q) => q !== i && y && (h.vid ? wkVidVon(y) === h.vid : y.moved && y.from === i));
  if (k >= 0) return `Einheit auf ${DAYS[k]}: ${n}.`;
  return h.t === 'test' && S.p.testDue ? 'Der Fitness-Check entfällt diese Woche und wird nachgeholt.' : `Einheit entfällt: ${n}.`;
}
/* Abschnitt unter „Details zur Woche“ (46 wkSumMore), jeder Teil nur, wenn es etwas zu tun gibt: Verschiebungen kommender Wochen
   zurücknehmen, Reisen, Standard-Pendeltage, Zurücksetzen (laufende Woche) bzw. Angaben löschen (kommende Wochen) */
function wpWeekCtl(w){
  try {
    const p = S.p; if (!p || !S.plan || w < S.wk) return ''; const cur = w === S.wk && !wpVor(w);
    const b = (fn, l) => `<button class="ghost mt-3 !w-auto !px-3 text-sm" style="min-height:44px" onclick="${fn}">${l}</button>`;
    const ops = w > S.wk ? woOps(w).map((o, k) => o && o.op === 'mv' ? `<li class="flex items-center gap-2"><span class="min-w-0 flex-1 text-sm">${o.mode === 'swap' ? `${DAYS[o.i]} und ${DAYS[o.j]} getauscht` : `${DAYS[o.i]} auf ${DAYS[o.j]} verschoben`}</span><button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" onclick="wpOpDel(${ja(w)},${ja(k)})"><span data-noi18n>${lang() === 'en' ? 'Remove' : 'Zurücknehmen'}</span></button></li>` : '').join('') : '';
    const h = [ops ? `<div class="mt-3"><p class="text-sm font-semibold">Deine Änderungen an dieser Woche</p><ul class="mt-1 space-y-1">${ops}</ul></div>` : '', rzWpSec(w),
      isComm(p) ? `<p class="mt-3 text-sm" style="color:var(--mute)"><span>Standard-Pendeltage: ${wkStdCom(p)}.</span> <span>Am Wochenende kein Pendeln.</span></p>` : '',
      cur ? (wpAnders() ? b('wpReset();resetWeek()', 'Wochenplan zurücksetzen') : '') : ovHasOwn(w) ? b(`wpReset();clearOv(${ja(w)})`, w === S.wk + 1 ? 'Angaben für nächste Woche löschen' : 'Angaben für diese Woche löschen') : ''].join('');
    return h ? `<div class="px-4 pb-3">${h}</div>` : '';
  } catch (e) { elog(e); return ''; }
}
/* Weicht die laufende Woche ab heute vom Plan ab (dann hilft „Zurücksetzen“)? */
function wpAnders(){ const F = genWeek(S.p, S.wk); return S.plan.some((x, i) => !keepDay(i) && (!!S.blocked[i] || paSig(x) !== paSig(F[i]))); }
/* „Wusstest du schon?“ und Neuigkeiten, Fokus auf dem Knopf: Details des nächsten Tages mit „Tag sperren“ bzw. (k = 'com') erster
   umschaltbarer Tag der Pendelzeile; geht in dieser Woche nichts mehr, in der nächsten */
function wpDyk(k){
  navGo('week'); const tot = wpTot(), st = hasStarted(S.p), CB = '#fx-wkd .wt-cb:not([disabled])';
  for (const w of [S.wk, S.wk + 1]) {
    if (w > tot) break; if (w !== S.wk) goWeek(w); const cur = w === S.wk && st;
    if (k === 'com') { if (document.querySelector(CB)) return dykFocus('fx-wkd', CB); continue; }
    const L = viewPlan.map((x, i) => ({i, x, m:x && /onclick="((?:wpOff|toggleOff)\([^"]+\))"/.exec(ctl0(x, i, cur))})).filter(q => q.m), q = L.find(q => q.x.m > 0) || L[0];
    if (q) { wtSel = {w, i:q.i}; open = q.i; dtab[w + '-' + q.i] = 'ride'; dayAdjOpen = q.i; render(); return dykFocus('fx-wkt', `#fx-wkt button[onclick="${q.m[1]}"]`); }
  }
  navGo('week'); dykFocus('fx-wkd', '#wt-l .wt-row[aria-pressed=true]');
}
