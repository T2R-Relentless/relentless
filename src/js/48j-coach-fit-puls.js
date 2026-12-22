/* ---------- F50: Gesund und fit melden, Puls-Hinweis (Fachregeln claude/f50-fachregeln.md, Teil 1 bis 4) ----------
   Speicher in S.coach (Teil des Zustands und damit der Sicherungsdatei; ältere Stände ohne diese Felder laden wie bisher):
   well (Datum der Gesundmeldung), wellVor (Wert davor, für „Rückgängig“ am selben Tag), wellFit (Gesundmeldung kam über „Fit“),
   fit (Datum „Fit und motiviert“), fitNoP (Datum „Plan so lassen“ beim Plus-Angebot), fitPlus {w, d} (angenommenes Plus-Angebot),
   hr {id, d, ack} (Puls-Hinweis: Fahrt, erster Tag der Anzeige, „Verstanden“ für diese Fahrt).
   Eine Gesundmeldung ändert den Plan nie (1.3): lockere Folgetage, Kraftpause und verschobener Fitness-Check bleiben. „Fit und
   motiviert“ läuft nicht über feelDay (kein Schnappschuss, kein orig, keine Folgeformen). Plan ändern nur die Knöpfe „Heute
   lockerer“ (coHrEase) und „{plus} Min. länger fahren“ (coFitPlusDo), beide über coTake/coRun mit Schnappschuss und Rückgängig. */
const coWellAt = () => { const w = S.coach && S.coach.well; return typeof w === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w) ? w : null; };
const coFitHeute = () => !!(S.coach && S.coach.fit === iso(0));
/* 1.2: Gesundmeldung für heute; der vorige Wert bleibt für „Rückgängig“ (1.7) */
function coWellSet(src){
  S.coach = S.coach || {}; const t = iso(0);
  if (S.coach.well !== t) { S.coach.wellVor = coWellAt(); S.coach.well = t; }
  if (src === 'fit') S.coach.wellFit = t; else delete S.coach.wellFit;
}
function coWellUndo(){
  const c = S.coach || {}; if (c.well !== iso(0)) return;
  if (c.wellVor) c.well = c.wellVor; else delete c.well;
  delete c.wellVor; delete c.wellFit;
}
/* Eine neue Meldung „krank“ oder „leicht erkältet“ am Tag ds hebt eine Gesundmeldung an oder nach ds auf (wie coInjMark) */
function coWellClear(ds){ const c = S.coach; if (c && coWellAt() && c.well >= ds) { delete c.well; delete c.wellVor; delete c.wellFit; } }
/* 1.4, 1.5: „Fit und motiviert“ für heute. Zählt als Gesundmeldung wie 1.2 (krank erst ab Tag +1, erkältet ab Tag 0). */
const CO_FIT_TAG0 = 'Heute bleibt Ruhetag, auch wenn es sich schon besser anfühlt. Krank versehentlich eingetragen? Tippe „Wieder gesund: Originaleinheit zurück“.';
/* art (F51): 'bereit' („Bin bereit“, ohne Plus-Angebot), 'erholt' („Gut erholt“ am Ruhetag); ohne art wie bisher „Fit und motiviert“ = „Richtig Bock“ */
function coFitMark(i, art){
  if (i !== todayIdx()) return;
  S.coach = S.coach || {}; const t = iso(0); S.coach.fit = t; delete S.coach.fitNoP;
  if (art === 'bereit' || art === 'erholt') S.coach.fitArt = art; else delete S.coach.fitArt;
  let ill = {}; try { ill = coIll(); } catch (e) { elog(e); }
  const tag0 = ill.lv === 'sick' && !(ill.k >= 1);
  if (ill.lv === 'neck' || (ill.lv === 'sick' && ill.k >= 1)) coWellSet('fit');
  feelAsk = null; feelMsg = tag0 ? {i, t:CO_FIT_TAG0} : null;
  if (!tag0) { feelOpen = null; if (heroTab === 'feel' || heroTab === 'feel0') heroTab = null; }
  coFitAnk = ''; save(); render();
}
function coFitUndo(){
  const c = S.coach || {}, t = iso(0); if (c.fit !== t) return;
  delete c.fit; delete c.fitArt; delete c.fitNoP; if (c.wellFit === t) coWellUndo();
  feelMsg = null; coFitAnk = ''; save(); render();
}

/* ---------- Teil 2: Angebot „+15–30 Min. Grundlage“ bei „Fit und motiviert“ ----------
   Die Grenzen der Wunsch-Logik (coWuPruefK mit verlaengern: Wochenplus, Vortag, Zeitbudget, Krankheit, Hitze, Tapering,
   Erholungswoche, W11) gelten mit; zusätzlich die Bedingungen 2.1 und die Menge 2.2. */
const CO_FIT_UNIT = ['adapted', 'orig', 'feel', 'coSrc', 'moved', 'vOrig', 'ovk', 'wuLen', 'wuAdd', 'both', 'cycMoved', 'held', 'blocked', 'parts', 'fu', 'schon', 'fitPlus', 'hrEase'];
/* 2.1 g: angenommenes Angebot in dieser Planwoche (zurückgenommenes von heute zählt nicht) */
function coFitPlusWoche(){
  try { if ((S.plan || []).some(x => x && x.fitPlus)) return true; const f = S.coach && S.coach.fitPlus; return !!f && f.w === S.wk && f.d < iso(0); } catch (e) { elog(e); return true; }
}
/* Ereignis (A, B, C, Hauptevent) von heute bis Tag +2 */
function coFitEvNah(){
  const p = S.p || {}, d = S.d || {}, a = iso(0), b = iso(2), L = [p.goal === 'event' ? p.eventDate : null, ...[...(p.subs || []), ...(d.subs || [])].map(s => s && s.date)].filter(Boolean);
  return L.some(x => x >= a && x <= b);
}
/* Variante für die Coach-Karte: {fv:'plus', kn:'plus', plus, y} | {fv:'hard'} | {fv:'rec'} | null (normale Regeln) */
function coFitArt(pk){
  const I = pk._i, e = pk.einheit; if (!I.fit) return null;
  if (!e) return {fv:'rest'};
  if (S.coach && S.coach.fitArt === 'bereit') return {fv:'bereit'}; /* F51: „Bin bereit“ drängt kein Plus-Angebot auf */
  if (e.hart || e.lang || e.test) return I.xAd ? null : {fv:'hard'};
  if (I.rec) return {fv:'rec'};
  const o = coFitPlus(pk); return o ? {fv:'plus', kn:'plus', plus:o.plus, y:o.y} : null;
}
function coFitPlus(pk){
  try {
    const I = pk._i, t = I.t, x = S.plan[t], c = S.coach || {}, today = iso(0), p = S.p;
    /* a) lockere Grundlage, unverändert, nicht erledigt */
    if (!x || x.t !== 'base' || !(x.m > 0) || I.done || CO_FIT_UNIT.some(k => x[k]) || pk.einheit.eventTag) return null;
    if (c.fitNoP === today || I.act) return null;
    /* F51 (Teil 5, 5.6): gestern eine Einheit ausgefallen (R10a): kein Plus, sonst wird das Angebot zum verdeckten Nachholen */
    if (I.yd && I.yd.miss) return null;
    /* b) keine Erholungswoche, kein Tapering, kein Event heute bis Tag +2 */
    if (I.rec || I.taper || I.evDay || coFitEvNah()) return null;
    /* c) kein „krank“ in 7 Tagen, kein „leicht erkältet“ in 3 Tagen, keine Schmerzen, „Heute geht es wieder“ nach Schmerzen älter als 7 Tage */
    for (let k = 0; k <= 7; k++) { const f = coFeelAt(iso(-k)); if (f === 'sick' || (f === 'neck' && k <= 3) || f === 'inj') return null; }
    if (I.ill.lv || I.ill.inj || (c.inj && c.inj.ok && ddiff(c.inj.ok, today) <= 7)) return null;
    try { if (p.sickNext && p.sickNext.w === S.wk) return null; } catch (e) { elog(e); }
    /* d) kein Puls-Signal, keine auffälligen Morgenwerte, keine Überlastungszeichen, keine automatische Entlastung, gestern nicht hart */
    if (I.hs || pk.morgen.k.some(k => k === 'hr' || k === 'hrv') || I.ovl.length || I.yd.hard) return null;
    if (typeof aeHeute === 'function' && aeHeute()) return null;
    /* e) ab 28 Datentagen: Frische nicht unter −20 */
    if (pk.datentage >= 28 && pk.form && pk.form.frische != null && pk.form.frische < -20) return null;
    /* f) morgen kein Fitness-Check, kein Rennen; vor harter Einheit oder Long Ride nur +15 (E1) */
    const nx = pk.naechste; if (nx && (nx.t === 'test' || nx.t === 'race')) return null;
    const vh = !!nx && (HARD.includes(nx.t) || nx.t === 'long');
    /* g) höchstens einmal je Planwoche */
    if (coFitPlusWoche()) return null;
    /* 2.2 Menge */
    let plus = x.m < 90 || vh ? 15 : 30;
    const lr = S.plan.reduce((b, y, j) => j !== t && y && y.t === 'long' && y.m > b ? y.m : b, 0);
    const wk = S.plan.reduce((a, y) => a + (paRide(y) ? y.m : 0), 0), cap = capOf(p, t);
    if (lr > 0) plus = Math.min(plus, lr - 15 - x.m);
    if (cap < 999) plus = Math.min(plus, cap - x.m);
    if (plus > .1 * wk) plus = .1 * wk >= 15 ? 15 : 0;
    plus = Math.floor(plus / 5) * 5; if (plus < 15) return null;
    /* Grenzen der Wunsch-Logik (ohne Gegenvorschlag, mit festem Zustand, damit coRule nicht erneut läuft) */
    const res = coWuPruefK({aktion:'verlaengern', tag:'diese:' + CO_WD[t], nach:'keiner', minuten:x.m + plus, grund:''}, {ohneGegen:true, ctx:{rid:'OK', calm:false, inj:false, K:coWuKrank(), muede:false}});
    if (!res || !res.ok || !res.ex || res.ex.k !== 'len' || res.ex.i !== t) return null;
    plus = Math.floor((res.ex.y.m - x.m) / 5) * 5; if (plus < 15) return null;
    return {plus, y:{...res.ex.y, m:x.m + plus}};
  } catch (e) { elog(e); return null; }
}
/* 2.4: erst nach Tippen; Schnappschuss und Rückgängig über coTake/coRun */
function coFitPlusDo(i, r){
  const x = S.plan[i]; if (!x || !r || !r.y) return;
  const y = {...r.y, st:(x.st ? x.st + ' ' : '') + `Heute ${r.plus} Min. länger, alles locker in Zone 2. Die Minuten kannst du am Ende anhängen oder auf die Fahrt verteilen.`};
  delete y.wuLen;
  S.plan[i] = {...y, adapted:true, orig:x, fitPlus:r.plus, coSrc:1};
  S.coach = S.coach || {}; S.coach.fitPlus = {w:S.wk, d:iso(0)};
  note(`${DAYS[i]}: ${r.plus} Min. länger`, `Du fühlst dich fit und motiviert: Heute kommen ${r.plus} Min. dazu, alles locker in Zone 2. Rückgängig geht bis zum Ende des Tages.`, i);
  save();
}
const coFitPlusLbl = r => `${r && r.plus ? r.plus : 15} Min. länger fahren`;

/* ---------- Teil 3: Puls bei gleicher Leistung aus den F38-Abschnitten (S.vo2r) ----------
   Abschnitt zählt bei 50–85 % FTP am Fahrtdatum und, falls HFmax bekannt, Puls ≤ 90 % HFmax. Vergleich: lineare Regression
   Puls = a + b × Watt über die Abschnitte der Vergleichsfahrten (gleiche Umgebung, 42 Tage davor, höchstens 20 Fahrten),
   Ausreißer über 2,5 SD einmal entfernt, keine Extrapolation. Hinweis ab +5 %, +6 Schlägen und 2 × persönlicher Streuung. */
const CO_HR = {lo:.5, hi:.85, hm:.9, minSeg:3, nRide:5, nSeg:15, win:42, max:20, sdN:6, pct:5, bpm:6, sdK:2, out:2.5, ifMax:.8, heat:25, rep:3, repTage:10, pause:3};
/* Tageshöchsttemperatur laut Wetter (nur wenn vorhanden) */
function coHrHot(day){
  try { const D = S.wxData; if (!D || !Array.isArray(D.t)) return false; let m = -99; D.t.forEach((t, j) => { if (String(t).slice(0, 10) === day && D.T[j] > m) m = D.T[j]; }); return m >= CO_HR.heat; } catch (e) { elog(e); return false; }
}
/* Fahrten mit gültigen Abschnitten, ohne Ausschlüsse 3.4; nach Datum */
function coHrRides(){
  const p = S.p, A = S.vo2r && typeof S.vo2r === 'object' ? S.vo2r : {}, hm = hrMaxOf(), out = [], R = {};
  let sick = []; try { sick = vo2rSickDays(); } catch (e) { elog(e); }
  try { rideAll().forEach(r => { if (r && r.id) R[r.id] = r; }); } catch (e) { elog(e); }
  Object.keys(A).forEach(id => {
    const rec = A[id]; if (!rec || rec.x || !rec.s || !rec.d || rec.sk || vo2rSick(rec.d, sick) || vo2rRace(id)) return;
    const lb = S.lb && S.lb[id]; if (lb && (HARD.includes(lb.t) || lb.t === 'test' || lb.t === 'race')) return;
    if (p && vacOn(p, rec.d)) return; try { if (typeof rzAt === 'function' && rzAt(rec.d)) return; } catch (e) { elog(e); }
    const f = ftpAt(rec.d).ftp; if (!(f > 0)) return;
    const r = R[id]; if (r && +r.np > 0 && r.np / f >= CO_HR.ifMax) return;
    if (rec.t == null && !rec.in && coHrHot(rec.d)) return;
    const seg = String(rec.s).split(',').map(q => q.split(':').map(Number)).filter(([w, h]) => w > 0 && h > 0 && w >= CO_HR.lo * f && w <= CO_HR.hi * f && (!hm || h <= CO_HR.hm * hm));
    if (seg.length >= CO_HR.minSeg) out.push({id, d:rec.d, in:!!rec.in, seg});
  });
  return out.sort((a, b) => a.d.localeCompare(b.d) || a.id.localeCompare(b.id));
}
function coHrFit(P){
  const fit = Q => { const n = Q.length, mw = Q.reduce((s, q) => s + q[0], 0) / n, mh = Q.reduce((s, q) => s + q[1], 0) / n; let sxy = 0, sxx = 0;
    Q.forEach(([w, h]) => { sxy += (w - mw) * (h - mh); sxx += (w - mw) ** 2; }); const b = sxx > 0 ? sxy / sxx : 0; return {a:mh - b * mw, b}; };
  let m = fit(P); const res = P.map(([w, h]) => h - (m.a + m.b * w)), sd = Math.sqrt(res.reduce((s, r) => s + r * r, 0) / Math.max(1, P.length - 2));
  const Q = sd > 0 ? P.filter((q, i) => Math.abs(res[i]) <= CO_HR.out * sd) : P;
  if (Q.length >= 3 && Q.length < P.length) m = fit(Q);
  return {...m, lo:Math.min(...Q.map(q => q[0])), hi:Math.max(...Q.map(q => q[0]))};
}
/* Abweichung einer Fahrt: Median über ihre Abschnitte in der Wattspanne der Basis, in Schlägen und in Prozent */
function coHrDev(m, seg){
  const L = seg.filter(([w]) => w >= m.lo && w <= m.hi); if (L.length < CO_HR.minSeg) return null;
  const ex = w => m.a + m.b * w; if (L.some(([w]) => !(ex(w) > 0))) return null;
  return {bpm:vo2rMed(L.map(([w, h]) => h - ex(w))), pct:vo2rMed(L.map(([w, h]) => (h - ex(w)) / ex(w) * 100)), n:L.length};
}
function coHrEval(L, cur){
  const a = addD(cur.d, -CO_HR.win), B = L.filter(o => o.in === cur.in && o.id !== cur.id && o.d < cur.d && o.d >= a).slice(-CO_HR.max);
  if (B.length < CO_HR.nRide || B.reduce((s, o) => s + o.seg.length, 0) < CO_HR.nSeg) return null;
  const dv = coHrDev(coHrFit(B.flatMap(o => o.seg)), cur.seg); if (!dv) return null;
  let sd = null;
  if (dv.pct >= CO_HR.pct && dv.bpm >= CO_HR.bpm && B.length >= CO_HR.sdN) {
    /* Fahrten, die selbst über der Schwelle (+5 %, +6 Schläge) lagen, zählen nicht zur Streuung: sonst verdecken frühere Ausreißer
       eine Wiederholung. Bleiben dann zu wenige Fahrten, gilt die Streuung über alle (vorsichtig, keine zusätzlichen Hinweise). */
    const X = B.map(o => coHrDev(coHrFit(B.filter(q => q !== o).flatMap(q => q.seg)), o.seg)).filter(Boolean), N = X.filter(x => !(x.pct >= CO_HR.pct && x.bpm >= CO_HR.bpm));
    const D = (N.length >= CO_HR.sdN ? N : X).map(x => x.bpm);
    if (D.length >= CO_HR.sdN) { const mu = D.reduce((s, v) => s + v, 0) / D.length; sd = Math.sqrt(D.reduce((s, v) => s + (v - mu) ** 2, 0) / (D.length - 1)); }
  }
  return {...dv, sd, nB:B.length, hit:dv.pct >= CO_HR.pct && dv.bpm >= CO_HR.bpm && (sd == null || dv.bpm >= CO_HR.sdK * sd)};
}
/* Morgenwerte an einem Tag wie morStat: Ruhepuls ≥ +5 über dem Mittel der Tage 8–37, HRV (ln rMSSD, 7-Tage-Schnitt) unter Mittel − 0,5 SD */
function coHrMoAt(day){
  try { if (vo2rRhrHigh(day)) return true;
    const mo = S.mo || {}, ds = Object.keys(mo), ln = d => mo[d] && mo[d].hrv > 0 ? Math.log(mo[d].hrv) : null;
    const bV = ds.filter(d => d >= addD(day, -37) && d <= addD(day, -8)).map(ln).filter(v => v != null), cV = ds.filter(d => d >= addD(day, -6) && d <= day).map(ln).filter(v => v != null);
    if (bV.length < 7 || cV.length < 3) return false;
    const mean = l => l.reduce((a, b) => a + b, 0) / l.length, m = mean(bV), sd = Math.sqrt(bV.reduce((a, b) => a + (b - m) ** 2, 0) / (bV.length - 1));
    return mean(cV) < m - .5 * sd; } catch (e) { elog(e); return false; }
}
/* Signal für heute: {id, d, pct, bpm, rep, mo2} oder null (3.7: am Fahrtag und am Folgetag, je Fahrt einmal „Verstanden“,
   höchstens ein Fahrt-Hinweis in 3 Tagen, nie bei „krank“/„leicht erkältet“ seit der Fahrt, nie mit Puls-Medikamenten) */
function coHrSig(){
  try {
    if (!S.p || vo2rOpt().med || !S.vo2r) return null;
    const L = coHrRides(); if (!L.length) return null;
    const cur = L[L.length - 1], today = iso(0); if (cur.d < iso(-1) || cur.d > today) return null;
    for (let d = addD(cur.d, -7); d <= today; d = addD(d, 1)) { const f = coFeelAt(d); if (f === 'sick' || f === 'neck') return null; }
    const h = (S.coach && S.coach.hr) || {}; if (h.ack === cur.id) return null;
    if (h.id && h.id !== cur.id && h.d && ddiff(h.d, today) < CO_HR.pause) return null;
    const ev = coHrEval(L, cur); if (!ev || !ev.hit) return null;
    const rep = L.filter(o => o !== cur && o.d >= addD(today, -(CO_HR.repTage - 1))).filter(o => { const x = coHrEval(L, o); return x && x.hit; }).length + 1 >= CO_HR.rep;
    return {id:cur.id, d:cur.d, pct:Math.round(ev.pct), bpm:Math.round(ev.bpm), rep, mo2:cur.d <= iso(-1) && coHrMoAt(iso(-1))};
  } catch (e) { elog(e); return null; }
}
/* Regel R4p (Rang nach R0–R3 und automatischer Entlastung, vor R4/R5). mk: auffällige Morgenwerte heute (hr, hrv). */
function coR4p(pk, mk){
  const I = pk._i, e = pk.einheit, x = S.plan[I.t] || {}, st = mk.length ? 2 : 1, o = {id:'R4p', kn:null, calm:false, hs:I.hs, st, mk, kn2:'hrok'};
  if (x.hrEase) return {...o, ok:true};
  if (!e || I.done || I.xAd || x.parts || ['rec', 'com'].includes(e.t)) return o;
  if (e.test) return {...o, kn:'mvtest'};
  return {...o, kn:'calmer', ghost:!!I.fit}; /* bei „Fit und motiviert“ Nebenknopf, „Verstanden“ wird Hauptknopf (Text nennt beide Wege) */
}
/* Teil 4: „Heute lockerer“. Stufe 1: hart → wie easyDay, Long Ride → Zone 2, −25 % (≥ 60 Min.), Grundlage → wie „etwas müde“.
   Stufe 2: wie „richtig platt“. Setzt kein Befinden (x.feel), nichts wird nachgeholt. */
function coHrEase(i, st){
  const x = S.plan[i]; if (!x || x.adapted || !(x.m > 0)) return;
  let y;
  if (st >= 2) y = feelPlan(x, 'heavy');
  else if (HARD.includes(x.t)) y = aeEasyOf(x);
  else if (x.t === 'long') { const m = Math.min(x.m, Math.max(60, Math.round(x.m * .75 / 5) * 5)); y = {...wkAblWeg(x), n:wkAblWeg(x).n + ' (kürzer)', m, iv:null, lo:Math.min(x.lo || 56, 56), hi:Math.min(x.hi || 70, 70), st:'Gleichmäßig in Zone 2, ohne Rampen und Intervalle. Gespräch muss leicht möglich sein.'}; }
  else y = feelPlan(x, 'tired');
  ['feel', 'feelWhy'].forEach(k => { delete y[k]; });
  S.plan[i] = {...y, adapted:true, orig:x, coSrc:1, hrEase:st};
  note(`${DAYS[i]}: heute lockerer`, `Statt „${x.n}“ (${mm(x.m)}) steht jetzt „${y.n}“ (${mm(y.m)}) im Plan. Dein Puls lag bei der letzten Fahrt höher als sonst. Nachholen ist nicht nötig.`, i);
  save();
}
/* Anzeige merken: erster Tag des Hinweises je Fahrt (für „höchstens einer in 3 Tagen“) */
function coHrSeen(hs){
  if (!hs) return; S.coach = S.coach || {}; const h = S.coach.hr || {};
  if (h.id !== hs.id) { S.coach.hr = {id:hs.id, d:iso(0)}; try { save(); } catch (e) { elog(e); } }
}
/* Erklärung und Pflichtsatz unter dem Puls-Hinweis (3.10); ohneErkl: Kasten „Plan angepasst“ mit „Warum?“ steht schon in der Karte,
   dann nur der Pflichtsatz (keine zweite Erklärung) */
const CO_HR_ERKL = 'Ein höherer Puls bei gleicher Leistung kann an Hitze, wenig Schlaf, Stress, zu wenig Trinken oder einem beginnenden Infekt liegen. Die App vergleicht gleichmäßige Abschnitte deiner Fahrt mit deinen Fahrten der letzten 6 Wochen bei ähnlicher Wattzahl. Wer selten gleichmäßig fährt, etwa nur Intervalle oder Gruppenfahrten, bekommt keinen Hinweis.';
function coHrInfo(ohneErkl){
  return `${ohneErkl ? '' : `<details class="wsec cohr mt-2 text-sm" id="fx-cohr"><summary style="min-height:44px;padding:0;color:var(--mute)"><span>Wie rechnet die App das?</span><span class="wchev" aria-hidden="true">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary>
    <p class="mt-1 text-sm" style="color:var(--mute)">${CO_HR_ERKL}</p></details>`}
    <p class="mt-3 text-xs" style="color:var(--mute)">Kein Ersatz für ärztlichen Rat. Bei Brustschmerz, Atemnot, Herzstolpern oder Schwindel: aufhören und ärztlich abklären lassen.</p>`;
}
/* F51 (D6): dieselbe Erklärung als Abschnitt unter „Mehr“ der Coach-Karte (dort gilt data-noi18n: Sprache des Berichts L) */
function coHrErkl(L){
  const en = L === 'en', t = s => { try { return en ? trTxt(s) : s; } catch (e) { elog(e); return s; } };
  return `<div class="mt-3" id="fx-cohr"><p class="font-semibold">${esc(t('Wie rechnet die App das?'))}</p><p class="mt-1" style="color:var(--mute)">${esc(t(CO_HR_ERKL))}</p></div>`;
}
/* DYK: zum Befinden auf Heute, Stufe „Fit und motiviert“ */
/* Liegt die Stufe nicht im Befinden auf Heute (Ruhetag, Einheit erledigt, Karte zeigt schon den nächsten Tag), erscheint sie
   als eigenes Feld in der Coach-Karte (coFitAnkBox), damit der Knopf immer zum Feld führt. Offene Warum-Frage wird geschlossen.
   coFitAnk merkt den Tag (iso), gilt also nur heute; Eintragen und Zurücknehmen setzen es zurück. */
let coFitAnk = '';
function coFitDyk(){
  try { navGo(null); } catch (e) { elog(e); } feelAsk = null; coFitAnk = ''; heroTab = 'feel'; render();
  if (!document.getElementById('feel-fit')) { coFitAnk = iso(0); render(); }
  try { dykFocus(null, '#feel-fit'); } catch (e) { elog(e); }
}
/* Das Feld steht nie doppelt: Die Coach-Karte wird vor dem Tageskasten aufgebaut, daher prüft ein Microtask direkt nach
   render() (vor dem Zeichnen), ob das Befinden die Stufe inzwischen selbst zeigt, und nimmt dann das Feld der Karte heraus. */
function coFitAnkDedupe(){
  try { if (document.querySelectorAll('#feel-fit').length > 1) { const b = document.getElementById('fx-cofit'); if (b) b.remove(); } } catch (e) { elog(e); }
}
function coFitAnkBox(){
  if (!coFitAnk || coFitAnk !== iso(0)) { coFitAnk = ''; return ''; }
  const t = todayIdx(), on = coFitHeute(), x = S.plan && S.plan[t], frei = !(x && x.m > 0);
  try { queueMicrotask(coFitAnkDedupe); } catch (e) { elog(e); }
  return `<div class="feelb mt-3" id="fx-cofit"><p class="font-semibold">Wie geht es dir heute?</p>${on ? coFitOkZeile() : `<p class="mt-0.5 text-sm" style="color:var(--mute)">${frei ? 'Heute ist Ruhetag. Trag es ein, wenn du dich fit fühlst.' : 'Trag es ein, wenn du dich heute fit fühlst.'}</p>`}<div class="mt-2 grid gap-2"><button id="feel-fit" class="feelo${on ? ' on' : ''}" aria-pressed="${on}" onclick="coFitMark(${t})"><b>${FEEL_FIT[1]}</b><span>${FEEL_FIT[2]}</span></button></div></div>`;
}
/* Bestätigung „Eingetragen“ in normaler Textfarbe mit grünem Häkchen (Kontrast im hellen Design), dazu „Zurücknehmen“ */
const coFitOkZeile = () => `<p class="mt-2 flex items-start gap-1.5 text-sm"><span style="color:var(--ok);display:flex;flex:none;margin-top:1px">${svgI('<path d="M5 12l5 5L20 7"/>', 18)}</span><span>Eingetragen: fit und motiviert. Der Plan bleibt, wie er ist.</span></p><button class="ghost mt-2 !py-1.5 text-sm" style="min-height:44px" onclick="coFitUndo()">Zurücknehmen</button>`;
/* DYK: Schalter „Medikamente, die den Puls senken“ beim VO2max-Trend (schaltet auch den Puls-Hinweis aus) */
function coHrDyk(){ try { dykVo2(); setTimeout(() => { try { const d = document.getElementById('fx-v2ropt'); if (d) d.open = true; dykFocus(d ? 'fx-v2ropt' : 'fx-v2', '#v2rOpt-med'); } catch (e) { elog(e); } }, 0); } catch (e) { elog(e); } }
