/* ---------- F45: „Woche planen“ (Variante A, Entscheidung 30.11.2026) ----------
   Kompakte Liste mit 7 Zeilen für diese oder nächste Woche: Tipp auf Tag A, dann auf Tag B tauscht die beiden Tage (ist B
   frei, wird verschoben). Je Zeile „Pendeln“ und „Nicht möglich“. Fachregeln T1–T22 (claude/f45-fachregeln.md):
   - Sperren (T1, 2b) blockieren, alles andere ist ein Hinweis in der Zeile (T2): höchstens 3, wichtigster zuerst, nur wenn
     die Lage neu entsteht (Vergleich vorher/nachher). Auswahl „Trotzdem“, „Tag locker machen“ (mvEasy) und „Abbrechen“.
   - Tauschen über mvSimP; nächste Woche als Änderung der Woche (woAdd, mit Signatur a/b, damit sie nach einer Planänderung
     nicht die falsche Einheit trifft). Rückgängig über bkPre/bkUndoGo (T3), in der nächsten Woche zusätzlich je Änderung.
   - „Nicht möglich“ in dieser Woche: alle gesperrten Tage werden gemeinsam aus der Originalwoche berechnet (T18–T20), die
     Reihenfolge der Tipps spielt keine Rolle. Gesperrte Tage aus „Woche planen“ tragen wpJ; Tage, die andere Wege gesperrt
     haben (Coach), bleiben feste Vorgabe. Nächste Woche: toggleOff, der Generator verteilt die Woche gemeinsam neu.
   - Fällt dabei der Fitness-Check weg, wird er nachgeholt (T14, p.testDue mit wp:1, zurückgenommen, sobald er wieder passt). */
let wpSel = null, wpPend = null, wpLast = null, wpMsg = null;
const WP_SS = 'relentless.wp';
function wpUi(){ try { return JSON.parse(sessionStorage.getItem(WP_SS) || '{}') || {}; } catch (e) { return {}; } }
function wpUiSet(o){ try { sessionStorage.setItem(WP_SS, JSON.stringify({...wpUi(), ...o})); } catch (e) { elog(e); } }
const wpOn = () => !!wpUi().on;
/* Liste sichtbar (Wochenseite, diese oder nächste Woche): dann zeigt sie die Leiste „Rückgängig“ selbst */
const wpShown = () => { try { return pg === 'week' && wpOn() && !!S.p && !!S.wk && hasStarted(S.p) && (vw == null || vw === S.wk || (vw === S.wk + 1 && wpNxOk())); } catch (e) { elog(e); return false; } };
const wpTot = () => { try { return phases(S.p).slice(-1)[0].to; } catch (e) { elog(e); return S.wk; } };
const wpNxOk = () => !!S.wk && S.wk + 1 <= wpTot();
const wpWk = () => wpUi().nx && wpNxOk() ? S.wk + 1 : S.wk;
const wpPlan = w => w === S.wk ? S.plan : genWeek(S.p, w);
const wpDate = (w, k) => addD(S.p.start, (w - 1) * 7 + k);
const wpReset = () => { wpSel = null; wpPend = null; wpLast = null; wpMsg = null; };
function wpToggle(w){ const on = !wpOn(); wpReset(); wpUiSet({on, nx:on && w === S.wk + 1 ? 1 : 0}); render(); }
function wpWeek(nx){ wpReset(); wpUiSet({nx:nx ? 1 : 0}); render(); }
/* „Wusstest du schon?“ und Neuigkeiten: Woche öffnen und zum Knopf springen */
function wpDyk(){ vw = null; wpReset(); wpUiSet({on:true, nx:0}); dykSet('week', 'woplan'); setTimeout(() => { try { const f = document.querySelector('#fx-woplan ~ .wp-body .wp-r:not(.lock):not(.off) .wp-main'); if (f) f.focus({preventScroll:true}); } catch (e) { elog(e); } }, 150); }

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
  if ((cur && S.blocked[i]) || (x && x.blocked) || (!cur && S.ov && S.ov[w] && S.ov[w].off && S.ov[w].off[i])) return `${DAYS[i]} ist als nicht möglich markiert.`;
  if (x && x.m > 0 && mvLocked(x)) return /^Aktivierung/.test(x.n || '') ? `${DAYS[i]} ist die Aktivierung vor deinem Event. Sie bleibt, wo sie ist.` : `${DAYS[i]} ist ein Eventtag. Er bleibt, wo er ist.`;
  if (wpSick(x)) return `Am ${DAYS[i]} bist du krank gemeldet. Der Tag bleibt frei.`;
  return '';
}
/* Tausch prüfen: Sperren, dann Plan nachher und Hinweise. Ergebnis {no} oder {i (Tag mit Einheit), j, mode, P, warns, easy} */
function wpSwapCheck(w, a, b){
  const P0 = wpPlan(w), la = wpLock(w, a, P0), lb = wpLock(w, b, P0);
  if (la) return {no:la};
  if (lb) return {no:wpSick(P0[b]) && wpKey(P0[a]) ? `Am ${DAYS[b]} bist du krank gemeldet. Harte Einheiten, Long Ride und Fitness-Check gehen dort nicht.` : lb};
  if (!mvTargets(a, w).includes(b)) return {no:`${DAYS[b]} kommt als Zieltag nicht in Frage.`};
  const ra = paRide(P0[a]), rb = paRide(P0[b]); if (!ra && !rb) return {no:'Beide Tage sind frei, da gibt es nichts zu tauschen.'};
  const i = ra ? a : b, j = ra ? b : a, mode = ra && rb ? 'swap' : 'move', P = mvSimP(P0, i, j, mode);
  const c = wpCheck(P, P0, w, {days:[i, j]});
  return {i, j, mode, P, warns:c.warns, easy:c.easy};
}

/* ---------- Tippen: Tag A, dann Tag B ---------- */
function wpTap(w, i){
  wpMsg = null; wpLast = null; wpPend = null;
  if (!wpSel || wpSel.w !== w) { const l = wpLock(w, i); if (l) { wpMsg = {w, i, t:l}; return render(); } wpSel = {w, i}; return render(); }
  if (wpSel.i === i) { wpSel = null; return render(); }
  const a = wpSel.i, r = wpSwapCheck(w, a, i); wpSel = null;
  if (r.no) { wpMsg = {w, i, t:r.no}; return render(); }
  if (!r.warns.length) return wpDoSwap(w, r.i, r.j, r.mode, null, []);
  wpPend = {w, k:'swap', row:i, i:r.i, j:r.j, mode:r.mode, warns:r.warns, easy:r.easy}; render();
}
function wpCancel(){ wpSel = null; wpPend = null; render(); }
function wpGo(easy){
  const a = wpPend; if (!a) return; wpPend = null; const e = easy && a.easy != null ? a.easy : null;
  if (a.k === 'swap') return wpDoSwap(a.w, a.i, a.j, a.mode, e, a.warns);
  if (a.k === 'com') return wpDoCom(a.w, a.i, e, a.warns);
  if (a.k === 'off') return wpDoOff(a.w, a.i, a.J, e, a.warns);
}
/* Schnappschuss vor jeder Änderung; die Leiste „Rückgängig“ zeigt msg */
function wpPre(msg){ bkPre(msg); if (bkUndo) bkUndo.wp = 1; }
function wpAfter(w, row, warns, e){ wpLast = warns && warns.length && e == null ? {w, i:row, warns} : null; }
function wpDoSwap(w, i, j, mode, e, warns){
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
  wpAfter(w, j, warns, e); save(); render();
}

/* ---------- Pendeln (T7, T8): toggleCom / toggleComF ---------- */
/* Änderung der nächsten Woche durchrechnen, ohne sie zu speichern */
function wpSimOv(w, fn){
  const keep = S.ov ? JSON.parse(JSON.stringify(S.ov)) : S.ov;
  try { fn(ovw(w)); cleanOv(w); return genWeek(S.p, w); } finally { S.ov = keep; }
}
function wpComOk(w, i){
  const p = S.p; if (!isComm(p)) return false;
  if (comWe(i) && !wpComOn(w, i)) return true; /* Knopf bleibt, wpCom erklärt „Am Wochenende kein Pendeln.“ */
  if (w === S.wk) { const y = S.plan[i], t = todayIdx(); return !(i < t || S.blocked[i] || S.done[i] || !y || !(y.t === 'com' || y.t === 'rest' || y.t === 'test' || y.parts || y.noCom || comAble(y))) && !wpSick(y) && !wpEvDay(y); } /* Check: Knopf bleibt, wpCom erklärt */
  const o = (S.ov && S.ov[w]) || {off:{}}; return !(o.off && o.off[i]);
}
function wpComOn(w, i){
  if (w === S.wk) { const y = S.plan[i]; return !!y && (y.t === 'com' || !!y.parts); }
  const o = (S.ov && S.ov[w]) || {com:{}}, c = o.com || {}; return comWe(i) ? false : c[i] === undefined ? !!S.p.commute[i] : !!c[i]; /* F46: alte Angaben fürs Wochenende (com[5|6]) zeigen kein Pendeln an */
}
function wpCom(w, i){
  wpMsg = null; wpLast = null; wpPend = null; wpSel = null; if (!wpComOk(w, i)) return render();
  /* Fachprüfung: kein Pendeln am Tag des Fitness-Checks (wie placeTest, nie im Stadtverkehr) */
  if (comWe(i) && !wpComOn(w, i)) { wpMsg = {w, i, t:'Am Wochenende kein Pendeln.'}; return render(); }
  const X = wpPlan(w)[i]; if (X && X.t === 'test' && !wpComOn(w, i)) { wpMsg = {w, i, t:'Am Tag des Fitness-Checks kein Pendeln. Verschiebe den Check zuerst.'}; return render(); }
  let P0, P;
  if (w === S.wk) { const r = wkComNeu(i); if (!r) return render(); P0 = S.plan; P = S.plan.map(x => ({...x})); P[i] = r.y; }
  else { P0 = wpPlan(w); P = wpSimOv(w, o => { const b = S.p.commute[i], nv = !(o.com[i] === undefined ? b : o.com[i]); if (nv === b) delete o.com[i]; else o.com[i] = nv; }); }
  const c = wpCheck(P, P0, w, {days:[i], budget:true});
  if (!c.warns.length) return wpDoCom(w, i, null, []);
  wpPend = {w, k:'com', row:i, i, warns:c.warns, easy:w === S.wk ? c.easy : null}; render();
}
function wpDoCom(w, i, e, warns){
  const on = wpComOn(w, i);
  wpPre(`${DAYS[i]}: Pendeln ${on ? 'ausgeschaltet' : 'eingeschaltet'}`);
  wpAfter(w, i, warns, e);
  if (w === S.wk) { if (e != null) { const r = wkComNeu(i); if (r) { S.plan[i] = r.y; note(r.t, r.x, -3); } S.plan[e] = mvEasy(S.plan[e]); save(); render(); } else toggleCom(i); }
  else { const P0 = wpPlan(w); toggleComF(w, i); wpTestSync(P0, w); save(); render(); }
}

/* ---------- Nicht möglich (T1, T14, T18–T22) ---------- */
/* Tage, die „Woche planen“ in dieser Woche gesperrt hat (ab heute, nicht erledigt) */
function wpJset(){ const t = todayIdx(); return (S.plan || []).map((x, b) => x && x.blocked && x.wpJ && S.blocked[b] && b >= t && !S.done[b] ? b : -1).filter(b => b >= 0); }
/* Originalwoche: alle von „Woche planen“ gesperrten Tage zurückgenommen (wie wkFreiNeu, P3: eine inzwischen noch einmal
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
  wpMsg = null; wpLast = null; wpPend = null; wpSel = null; if (!wpOffOk(w, i)) return render();
  const P0 = wpPlan(w), on = wpOffOn(w, i);
  if (!on && wpEvDay(P0[i])) { wpMsg = {w, i, ev:1, t:`Der ${DAYS[i]} ist dein Eventtag und lässt sich hier nicht sperren. Datum oder Event änderst du in den Event-Einstellungen.`}; return render(); }
  let P, J = null;
  if (w === S.wk) {
    if (on && !(S.plan[i] && S.plan[i].wpJ)) return wpDoOff(w, i, null, null, []);
    const J0 = wpJset(); J = on ? J0.filter(b => b !== i) : J0.concat([i]); P = wpJoint(J).P;
  } else P = wpSimOv(w, o => { if (o.off[i]) delete o.off[i]; else o.off[i] = true; });
  const c = on ? {warns:[], easy:null} : wpCheck(P, P0, w, {days:[0, 1, 2, 3, 4, 5, 6].filter(k => paSig(P[k]) !== paSig(P0[k]))});
  if (!c.warns.length) return wpDoOff(w, i, J, null, []);
  wpPend = {w, k:'off', row:i, i, J, warns:c.warns, easy:w === S.wk ? c.easy : null}; render();
}
function wpDoOff(w, i, J, e, warns){
  const on = wpOffOn(w, i);
  wpPre(`${DAYS[i]}: ${on ? 'wieder möglich' : 'nicht möglich'}`); wpAfter(w, i, warns, e);
  if (w === S.wk) {
    if (on && !(S.plan[i] && S.plan[i].wpJ)) unblockDay(i);
    else { wpBlockApply(J || (on ? wpJset().filter(b => b !== i) : wpJset().concat([i]))); if (e != null && S.plan[e] && !S.plan[e].blocked) S.plan[e] = mvEasy(S.plan[e]); }
    save(); render();
  } else { const P0 = wpPlan(w); toggleOff(w, i); wpTestSync(P0, w); save(); render(); }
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
const WP_IC = {
  cal:'<rect x="4" y="5" width="16" height="15"/><path d="M4 10h16M9 3v4M15 3v4M9 15h6"/>',
  bike:'<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9 8 6H6M15 9l-3 7"/>',
  block:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  bolt:'<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  warn:'<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17v.5"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  chev:'<path d="M9 6l6 6-6 6"/>', chevD:'<path d="M6 9l6 6 6-6"/>'
};
const wpI = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex:none">${WP_IC[n] || ''}</svg>`;
const wpRange = w => { const a = new Date(wpDate(w, 0) + 'T12:00:00'), b = new Date(wpDate(w, 6) + 'T12:00:00'), M = I_MON;
  return a.getMonth() === b.getMonth() ? `${a.getDate()}. bis ${b.getDate()}. ${M[b.getMonth()]}` : `${a.getDate()}. ${M[a.getMonth()]} bis ${b.getDate()}. ${M[b.getMonth()]}`; };
function wpMeta(w, i, x){
  const cur = w === S.wk;
  if (cur && i < todayIdx()) return 'vorbei';
  if (cur && S.done[i]) return 'erledigt';
  if (wpOffOn(w, i) || (x && x.blocked)) { if (!cur) return 'nicht möglich · die Woche wird neu verteilt';
    const h = x && x.held, k = h && h.vid ? S.plan.findIndex((y, q) => q !== i && wkVidVon(y) === h.vid) : -1;
    return k >= 0 ? `nicht möglich · Einheit auf ${DAYS[k]}` : h && h.m > 0 ? 'nicht möglich · Einheit entfällt' : 'nicht möglich'; }
  if (wpSick(x)) return 'krank gemeldet';
  if (!x || !(x.m > 0)) return 'frei';
  return mm(x.m) + (x.t === 'com' || x.parts ? ' · Hin- und Rückweg' : '');
}
function wpBox(L, pre){ return L && L.length ? `<div class="wp-warn" role="status">${L.map(t => `<p>${wpI('warn', 16)}<span>${pre ? `<b>${pre}:</b> ` : ''}<span>${esc(t)}</span></span></p>`).join('')}</div>` : ''; }
function wpRow(w, i, P, cx, tl){
  const x = P[i], cur = w === S.wk, sel = wpSel && wpSel.w === w && wpSel.i === i, tg = wpSel && wpSel.w === w && wpSel.i !== i, off = wpOffOn(w, i) || (x && x.blocked);
  const lock = wpLock(w, i, P), name = off ? (cur && x && x.held ? x.held.n : x && x.m > 0 ? x.n : 'Ruhetag') : x && x.m > 0 ? x.n : x && x.feel ? x.n : 'Ruhetag';
  const comV = isComm(S.p), cOk = comV && wpComOk(w, i), cOn = comV && wpComOn(w, i), oOk = wpOffOk(w, i), oOn = wpOffOn(w, i);
  let extra = '';
  if (wpPend && wpPend.w === w && wpPend.row === i) { const a = wpPend, b = (fn, l, main) => `<button class="${main ? 'btn' : 'ghost'} !w-auto !px-3 text-sm" style="min-height:44px" onclick="${fn}">${l}</button>`;
    const q = a.k === 'swap' ? (a.mode === 'swap' ? `${DAYS[a.i]} und ${DAYS[a.j]} tauschen?` : `${DAYS[a.i]} auf ${DAYS[a.j]} verschieben?`) : a.k === 'com' ? (wpComOn(w, a.i) ? `${DAYS[a.i]}: Pendeln ausschalten?` : `${DAYS[a.i]}: Pendeln einschalten?`) : `${DAYS[a.i]} als nicht möglich markieren?`;
    extra = `<div class="wp-warn wp-ask" role="alert"><p class="wp-q">${q}</p>${a.warns.map(t => `<p>${wpI('warn', 16)}<span>${esc(t)}</span></p>`).join('')}${a.easy != null ? `<div class="mt-2">${b('wpGo(true)', `${DAYS[a.easy]} locker machen`, true)}</div>` : ''}<div class="mt-2 flex flex-wrap items-center gap-2">${b('wpGo(false)', 'Trotzdem', a.easy == null)}<button class="wp-txt" onclick="wpCancel()">Abbrechen</button></div></div>`; }
  else if (wpMsg && wpMsg.w === w && wpMsg.i === i) extra = `<div class="wp-warn wp-no" role="alert"><p>${wpI('block', 16)}<span>${esc(wpMsg.t)}</span></p>${wpMsg.ev ? `<button class="ghost mt-2 !w-auto !px-3 text-sm" style="min-height:44px" onclick="wpReset();goPg('event')">Zu den Event-Einstellungen</button>` : ''}</div>`;
  else if (wpLast && wpLast.w === w && wpLast.i === i) extra = wpBox(wpLast.warns);
  else if (tg && !lock) { const r = (() => { try { const P0 = P, a = wpSel.i; if (wpLock(w, a, P0) || !tl.includes(i)) return null; const ra = paRide(P0[a]), rb = paRide(P0[i]); if (!ra && !rb) return null; const s = ra ? a : i, d = ra ? i : a, mo = ra && rb ? 'swap' : 'move'; return wpCheck(mvSimP(P0, s, d, mo), P0, w, {cx, lite:true, days:[s, d]}).warns[0] || ''; } catch (e) { elog(e); return null; } })();
    if (r) extra = wpBox([r], paRide(P[i]) ? 'Nach dem Tausch' : 'Nach dem Verschieben'); }
  const cls = ['wp-r', sel ? 'sel' : '', tg && !lock ? 'tgt' : '', off ? 'off' : '', lock && !off ? 'lock' : ''].filter(Boolean).join(' ');
  return `<div class="${cls}"><div class="wp-row${comV ? '' : ' nocom'}">
    <button class="wp-main" onclick="wpTap(${ja(w)},${ja(i)})" aria-pressed="${!!sel}"><span class="wp-d">${SD[i]}</span><span class="min-w-0"><span class="wp-n">${esc(name)}</span>${wpHd(x) && !off ? ` <span class="wp-hard">${wpI('bolt', 14)}hart</span>` : ''}<span class="wp-m">${rzWpMark(wpDate(w, i))}${esc(wpMeta(w, i, x))}</span></span></button>
    ${comV ? `<span class="wp-c"><button class="wp-tg${cOn ? ' on' : ''}" onclick="wpCom(${ja(w)},${ja(i)})" aria-label="Pendeln am ${DAYS[i]}" aria-pressed="${cOn}"${cOk ? '' : ' disabled'}${comWe(i) && !cOn ? ' aria-disabled="true" style="opacity:.35"' : ''}>${wpI('bike')}</button></span>` : ''}
    <span class="wp-c"><button class="wp-tg wp-blk${oOn ? ' on' : ''}" onclick="wpOff(${ja(w)},${ja(i)})" aria-label="${DAYS[i]} nicht möglich" aria-pressed="${oOn}"${oOk ? '' : ' disabled'}>${wpI('block')}</button></span>
  </div>${extra}</div>`;
}
function wpUndoBar(){
  if (!bkUndo || !bkUndo.wp || bkUndo.zu || Date.now() - bkUndo.at > 10 * 60e3) return '';
  return `<div class="wp-undo" role="status"><span class="min-w-0 flex-1">${esc(bkUndo.why)}</span><button onclick="bkUndoGo()">${wpI('undo', 18)}Rückgängig</button></div>`;
}
/* F46: Ende der Liste: (F49) Bereich „Unterwegs“, Standard-Pendeltage, Zurücksetzen (diese Woche) bzw. Angaben löschen (nächste Woche, nur wenn es welche gibt);
   vorher im Abschnitt „Diese Woche nicht alles machbar?“ */
function wpTail(W){
  const p = S.p, cur = W === S.wk, b = (fn, l) => `<button class="ghost mt-3 !w-auto !px-3 text-sm" style="min-height:44px" onclick="${fn}">${l}</button>`;
  const com = isComm(p) ? `<p class="mt-3 text-xs" style="color:var(--mute)"><span>Standard-Pendeltage: ${wkStdCom(p)}.</span> <span>Am Wochenende kein Pendeln.</span></p>` : '';
  return rzWpSec(W) + com + (cur ? b('wpReset();resetWeek()', 'Wochenplan zurücksetzen') : ovHasOwn(W) ? b(`wpReset();clearOv(${ja(W)})`, 'Angaben für nächste Woche löschen') : '');
}
/* Knopf „Woche planen“ über dem Wochenbereich (diese und nächste Woche) mit der aufklappbaren Liste */
function wpCard(w){
  try {
    const p = S.p; if (!p || !S.plan || !S.wk || !hasStarted(p) || !(w === S.wk || (w === S.wk + 1 && wpNxOk()))) return '';
    const on = wpOn(), btn = `<button id="fx-woplan" class="wp-open" aria-expanded="${on}" onclick="wpToggle(${ja(w)})">${wpI('cal', 22)}<span class="min-w-0 flex-1 text-left">Woche planen<span class="s">${rzOn() ? 'Tauschen, Pendeln, Tage sperren, Reisen' : 'Tauschen, Pendeln, Tage sperren'}</span></span><span style="color:var(--mute)">${wpI(on ? 'chevD' : 'chev')}</span></button>`;
    if (!on) return `<div class="mb-3">${btn}</div>`;
    const W = wpWk(), P = wpPlan(W), comV = isComm(p), nx = W !== S.wk, sl = wpSel && wpSel.w === W, cx = sl ? wpEdge(W) : null, tl = sl ? mvTargets(wpSel.i, W) : [];
    const seg = wpNxOk() ? `<div class="wp-seg" role="group" aria-label="Woche wählen"><button class="${nx ? '' : 'on'}" aria-pressed="${!nx}" onclick="wpWeek(0)">Diese Woche</button><button class="${nx ? 'on' : ''}" aria-pressed="${nx}" onclick="wpWeek(1)">Nächste Woche</button></div>` : '';
    const hint = wpSel && wpSel.w === W ? `<div class="wp-selbar"><span class="min-w-0 flex-1"><b>${SD[wpSel.i]}</b> gewählt: Tippe auf den Zieltag.</span><button onclick="wpCancel()">Abbrechen</button></div>`
      : `<p class="wp-hint">Tippe auf einen Tag und dann auf den Zieltag. Ist der Zieltag frei, wird verschoben, sonst getauscht.</p>`;
    const ops = nx ? woOps(W).map((o, k) => o && o.op === 'mv' ? `<li class="flex items-center gap-2"><span class="min-w-0 flex-1 text-sm">${o.mode === 'swap' ? `${DAYS[o.i]} und ${DAYS[o.j]} getauscht` : `${DAYS[o.i]} auf ${DAYS[o.j]} verschoben`}</span><button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" onclick="wpOpDel(${ja(W)},${ja(k)})" data-noi18n>${lang() === 'en' ? 'Remove' : 'Zurücknehmen'}</button></li>` : '').join('') : '';
    const lost = nx && strWeek !== W ? woNote(P, W) : '';
    return `<div class="mb-3">${btn}<div class="wp-body">${seg}<p class="eyebrow mt-2">${wpRange(W)}</p>${hint}
      <div class="wp-list"><div class="wp-h${comV ? '' : ' nocom'}"><span>Tag und Einheit</span>${comV ? '<span>Pendeln</span>' : ''}<span>Nicht möglich</span></div>${P.map((x, i) => wpRow(W, i, P, cx, tl)).join('')}</div>
      ${ops ? `<div class="mt-3"><p class="text-sm font-semibold">Deine Änderungen an dieser Woche</p><ul class="mt-1 space-y-1">${ops}</ul></div>` : ''}${lost ? `<div class="mt-3 space-y-2">${lost}</div>` : ''}
      ${nx ? '<p class="mt-2 text-xs" style="color:var(--mute)">Vorschau: Die nächste Woche wird zur Woche hin aktualisiert, deine Änderungen bleiben gespeichert.</p>' : ''}${wpTail(W)}${wpUndoBar()}</div></div>`;
  } catch (e) { elog(e); return ''; }
}
