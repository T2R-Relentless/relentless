/* ---------- F39 (18b): Persönlicher Coach ohne Server, Teil 1: Datenpaket v1 ----------
   Fachliche Vorgabe: claude/coach-bausteine.md (§0–§7, Entscheidungen A–D), Paket nach coach-konzept-technik.md §1.
   coPack() sammelt nur Werte, die die App schon rechnet (vzRows, vzDaily, ovlSignals, morStat, gapInfo,
   wxDay, whSum, phases), ohne Gewicht, Alter, Geschlecht, Ort, Datum, FTP in Watt und ohne Rohdaten. Das Paket hat
   dieselbe Form, die in 18c an den Server ginge; was nur die Regeln brauchen, liegt unter _i und würde nicht gesendet.
   Form und Fitness bleiben Zahlen im Paket (Auswahl der Sätze, R6), im Text erscheinen sie nie (§6.1). */
const CO_WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const coDay = d => { try { return Math.floor(dOnly(d) / 864e5); } catch (e) { elog(e); return 0; } };
const coR = (v, k) => v == null || !isFinite(v) ? null : Math.round(v * (k || 1)) / (k || 1);
/* Einheit an einem Datum: laufende Woche aus S.plan, Vorwoche aus S.prevPlan */
function coAt(ds){
  const p = S.p; if (!p || !p.start || !S.plan) return null;
  const d0 = wkStart(p, S.wk), k = ddiff(d0, ds);
  if (k >= 0 && k < 7) return {x:S.plan[k], o:pOrig(S.plan, k), done:!!(S.done && S.done[k]) || !!(S.actual && S.actual[k]) || !!(p.exe || {})[S.wk + '-' + k], blk:!!(S.blocked && S.blocked[k]), w:S.wk, i:k};
  const pp = S.prevPlan; if (pp && pp.w === S.wk - 1 && k >= -7 && k < 0) { const i = k + 7, P = pp.plan || []; return {x:P[i], o:pOrig(P, i), done:!!(pp.done || {})[i] || !!(p.exe || {})[pp.w + '-' + i], blk:false, w:pp.w, i}; }
  return null;
}
const coFeelAt = ds => { const a = coAt(ds); return a && a.x ? a.x.feel || null : null; };
/* Datentage: seit der ältesten Fahrt oder erledigten Einheit (Garmin-Import zählt mit), nicht seit Planstart (§2) */
function coDataDays(){
  try { const k = Object.keys(vzDaily() || {}).filter(d => d <= iso(0)).sort(); return k.length ? Math.max(0, ddiff(k[0], iso(0))) : 0; } catch (e) { elog(e); return 0; }
}
/* Planerfüllung: letzte 7 Tage einzeln, 28 Tage aus laufender Woche und den Wochenrückblicken (Pendeln zählt nicht, F30) */
function coErf(){
  const p = S.p, out = {n7:0, d7:0, n28:0, d28:0}; if (!p) return out;
  for (let k = 1; k <= 7; k++) { const a = coAt(iso(-k)); if (!a || !a.o || !(a.o.m > 0) || a.o.t === 'com' || a.blk) continue; out.n7++; if (a.done) out.d7++; }
  try { const t = todayIdx(); for (let i = 0; i < t; i++) { const o = pOrig(S.plan, i); if (!o || !(o.m > 0) || o.t === 'com') continue; out.n28++; if (S.done[i] || (S.actual && S.actual[i])) out.d28++; }
    for (let w = S.wk - 1; w >= Math.max(1, S.wk - 3); w--) { const r = (p.wh || {})[w]; if (r && r.n > 0) { out.n28 += r.n; out.d28 += Math.min(r.n, r.nd || 0); } } } catch (e) { elog(e); }
  return out;
}
/* Gestern: verpasst, hart (über Soll, Zusatzfahrt, IF ≥ 0,85, Empfinden ≥ 7), offener Vorschlag nach Zusatzfahrt */
function coYesterday(){
  const p = S.p, y = iso(-1), a = coAt(y), o = {miss:false, missHard:false, miss2:false, hard:'', titel:'', i:a ? a.i : null, sameWeek:!!a && a.w === S.wk, prop:false};
  if (!p) return o;
  const exs = Object.values(p.exe || {}).filter(e => e && e.day === y), xs = Object.values(p.extra || {}).filter(e => e && e.day === y);
  const ride = a && a.o && a.o.m > 0 && a.o.t !== 'rest' && a.o.t !== 'com';
  const ill = f => f === 'sick' || f === 'neck' || f === 'inj';
  /* F48 (K1): in der Schonzeit nach Krankheit (bis 2 Tage nach dem letzten kranken Tag) gilt eine Fahrt nicht als ausgefallen */
  const schon = d => { const z = typeof sickStrPause === 'function' ? sickStrPause(d) : null; return !!(z && z.lv === 'sick'); };
  if (ride && !a.done && !a.blk && !exs.length && !zwfErsatzTag(y) /* F95 */ && !vacOn(p, y) && !ill(a.x && a.x.feel) && !schon(y)) {
    o.miss = true; o.missHard = paHard(a.o) || a.o.t === 'test'; o.titel = a.o.n || ''; o.test = a.o.t === 'test'; o.m = a.o.m;
    const b = coAt(iso(-2)); o.miss2 = !!(b && b.o && b.o.m > 0 && b.o.t !== 'rest' && b.o.t !== 'com' && !b.done && !b.blk && !ill(b.x && b.x.feel) && !schon(iso(-2)));
  }
  const ftp = p.ftp || 0;
  if (exs.some(e => e.verdict === 'over' && e.x && !HARD.includes(e.x.t) && e.x.t !== 'long')) o.hard = 'over';
  else if (xs.length) o.hard = 'extra';
  else if (exs.some(e => (e.rpe || 0) >= 7 || (e.hasP && ftp > 0 && e.np / ftp >= .85 && wkAbl(e.x) !== 'spr') /* F71: Sprint-Einheit zählt als locker */)) o.hard = 'hard';
  try { o.prop = Object.values(p.extra || {}).some(e => e && e.prop && paLive(e.prop)); } catch (e) { elog(e); }
  o.zwf = zwfR7(); if (o.zwf) o.prop = true; /* F95: zum Rennen gibt es schon eine Frage oder einen Vorschlag */
  return o;
}
/* Krank, erkältet, verletzt: heute oder kürzlich (R0) */
/* F50: Gesundmeldung (S.coach.well = Datum, „Heute geht es wieder“ oder „Fit und motiviert“): Krank- und Erkältet-Einträge bis
   einschließlich dieses Datums zählen für den Coach nicht mehr (out.wellOk statt out.lv), der Plan bleibt. Eine spätere Meldung
   hebt sie auf (coWellClear in feelDay). out.k: Tage seit dem letzten kranken Tag (Fachregel 1.1, Text an Tag 0 bzw. +1/+2). */
function coIll(){
  const p = S.p, t0 = iso(0), out = {lv:null, wann:null}; if (!p) return out;
  const well = coWellAt();
  const ok = (d, f) => { const w = out.wellOk || (out.wellOk = {lv:f, last:d}); if (f === 'sick') w.lv = 'sick'; if (d > w.last) w.last = d; };
  for (let k = 0; k <= 2; k++) { const d = iso(-k), f = coFeelAt(d); if (f === 'sick' || f === 'neck') { if (well && d <= well) { ok(d, f); continue; } out.lv = out.lv === 'sick' ? 'sick' : f; if (out.k == null) out.k = k; } }
  try { const c = p.sickNext; if (c && c.w === S.wk && c.lv !== 'heavy' && (c.d || []).includes(todayIdx()) && !out.lv) {
    /* Ursprung in der Vorwoche: Sonntag, bei „krank“ nur mit Montag in d sonst Samstag (sickNextSet) */
    const lv = c.lv === 'neck' ? 'neck' : 'sick', d0 = addD(wkStart(p, S.wk), lv === 'sick' && !(c.d || []).includes(1) ? -2 : -1);
    if (well && d0 <= well) ok(d0, lv); else { out.lv = lv; if (out.k == null) out.k = Math.max(1, ddiff(d0, t0)); } } } catch (e) { elog(e); }
  if (out.lv) delete out.wellOk;
  /* verletzt: letzter Eintrag höchstens 14 Tage her und danach kein „Heute geht es wieder“ (Entscheidung B) */
  const inj = (S.coach && S.coach.inj) || {}; let last = inj.last || null;
  for (let k = 0; k <= 14; k++) { if (coFeelAt(iso(-k)) === 'inj') { if (!last || iso(-k) > last) last = iso(-k); break; } }
  if (last && last <= t0 && ddiff(last, t0) <= 14 && !(inj.ok && inj.ok >= last)) { out.inj = last; out.wann = ddiff(last, t0); }
  out.injOk = inj.ok && ddiff(inj.ok, t0) <= 1 && ddiff(inj.ok, t0) >= 0 ? inj.ok : null;
  return out;
}
/* F73: Tag i der laufenden Woche erledigt (Haken oder bewertete Fahrt). Ein offener Rückweg, eine Zusatzfahrt oder eine ganz andere Einheit
   zählen nicht, damit Gewitter- und Wetterhinweise für die offene Fahrt bleiben. Ohne Pendeln (teilAus) gilt nur der Haken. */
function coFertig(i){
  if ((S.done || {})[i]) return true; const e = ((S.p && S.p.exe) || {})[S.wk + '-' + i];
  return !!e && !e.partial && !e.teilAus && !!e.verdict && !['wrong', 'nodata'].includes(e.verdict) && !(e.dr < .6); /* unter 60 %: wie beim Haken noch nicht erledigt */
}
function coInjMark(ds){ S.coach = S.coach || {}; S.coach.inj = {last:ds}; } /* neuer Eintrag hebt ein früheres „Heute geht es wieder“ auf */

function coPack(){
  const p = S.p; if (!p || !S.plan || !hasStarted(p)) return null;
  const L = lang(), t = todayIdx(), today = iso(0), x = S.plan[t] || REST, o = pOrig(S.plan, t) || x, c = S.coach || {};
  const ph = (() => { try { return phases(p); } catch (e) { elog(e); return []; } })(), P = ph.find(q => S.wk >= q.from && S.wk <= q.to) || ph[ph.length - 1] || {};
  const ride = x.m > 0 && x.t !== 'rest', evDay = (x.t === 'race' && !(x.zw && zwrRatHeute()) /* F91: kein Eventtag, solange die App vom Zwift-Rennen abrät */) || /^(Eventtag|Aktivierung)/.test(x.n || ''), ev = p.goal === 'event' && p.eventDate;
  const evTy = (() => { try { const r = evProfile(p); return r && r.race ? 'race' : null; } catch (e) { elog(e); return null; } })(); /* Rennen oder allgemein Event, nicht nach Gelände */
  /* Form und Fitness aus der Formkurve (vzRows), Zahlen bleiben im Paket */
  let form = null; try { const R = vzRows(); if (R) { const at = d => R.rows.find(r => r.day === d); const a = at(today), m = at(iso(1)), b28 = at(iso(-28)), b56 = at(iso(-56)), e = ev ? at(p.eventDate) : null;
    if (a) form = {fitness:coR(a.ctl), fitnessVor28Tagen:b28 ? coR(b28.ctl) : null, fitnessVor56Tagen:b56 ? coR(b56.ctl) : null, ermuedung:coR(a.atl), frische:coR(a.tsb), frischeMorgen:m ? coR(m.tsb) : null, formAmEvent:e ? coR(e.tsb) : null}; } } catch (e) { elog(e); }
  const dt = coDataDays(), erf = coErf(), yd = coYesterday(), ill = coIll();
  let wx = null; try { const w = ride ? wxDay(today, t, x) : null; if (w) wx = w.src === 'api' ? {tempC:coR(w.tmax >= HEAT_T ? w.tmax : w.tavg), tmax:coR(w.tmax), gefuehlt:coR(w.eff), regenProzent:coR(w.p), wind:w.wnd >= 30 ? 'stark' : w.wnd >= 15 ? 'mäßig' : 'schwach', boeen:w.gust == null ? null : coR(w.gust), gewitter:w.storm, wxVon:w.sh, wxBis:Math.min(24, w.eh), nass:!!w.wet, frisch:!!(S.wxData && Date.now() - S.wxData.at <= 3 * 36e5), src:'api'} : {gefuehlt:coR(w.eff), nass:!!w.wet, src:'man'}; } catch (e) { elog(e); }
  let mor = {n:0, k:[]}; try { const st = morStat(); if (st.today && st.hrBase && st.today.hr >= st.hrBase + 5) mor.k.push('hr'); if (st.hrvLow) mor.k.push('hrv'); if (st.today && st.today.sleep === 'bad') mor.k.push('sleep'); mor.n = mor.k.length; } catch (e) { elog(e); }
  try { if (hgErsetzt()) mor = {n:0, k:[]}; } catch (e) { elog(e); } /* F55, Festlegung 2: mit Garmin-Einschätzung keine Vorschläge aus Handwerten; in der Automatik (hgOhne) unverändert */
  /* F55: Mit KI-Coach, aber ohne Zustimmung zur Weitergabe (S.hgKi) zählen hier die Handwerte wie bisher, damit die Nachtwerte auch
     mittelbar (über Regel und Lage) nicht ins KI-Paket wirken */
  let ovl = []; try { ovl = coKiOn() && !hgKiOk() ? hgOhneOvl(ovlSignals) : ovlSignals(); } catch (e) { elog(e); }
  const fitT = coFitHeute() && !x.feel; /* F50: „Fit und motiviert“ heute, ohne Befindens-Anpassung des Tages */
  let hs = null; try { hs = coHrSig(); } catch (e) { elog(e); }
  let gap = null; try { gap = gapInfo(); } catch (e) { elog(e); }
  let zeit = null; try { const cur = wdZahl(), lw = wdAnz((p.wh || {})[S.wk - 1]); zeit = {stdDieseWoche:coR(cur.dm / 60, 2), stdLetzteWoche:lw ? coR((lw.dm || 0) / 60, 2) : null}; } catch (e) { elog(e); }
  let kraft = ''; try { const sw = typeof strWeek !== 'undefined' ? strWeek : null, {sm, mb} = sickMaps(p, S.wk, S.plan); /* F48 */ try { if (sw !== null) strWeek = sw; } catch (e) { elog(e); } kraft = sm[t] ? 'str' : mb[t] ? (mb[t].n === 'Mobilität' ? 'mob' : 'stab') : ''; } catch (e) { elog(e); }
  const nx = (() => { try { const y = t < 6 ? S.plan[t + 1] : genWeek(p, Math.min(S.wk + 1, ph.length ? ph[ph.length - 1].to : S.wk + 1))[0]; return y && y.m > 0 && y.t !== 'rest' ? {titel:y.n, dauerMin:Math.round(y.m / 5) * 5, t:y.t, lo:y.lo, hi:y.hi} : null; } catch (e) { elog(e); return null; } })();
  const hard = ride && (HARD.includes(x.t) || x.t === 'test' || x.t === 'race'), long = ride && (x.t === 'long' || x.m >= 150);
  const indoor = /indoor/.test(x.vk || '') || /Rolle/.test(x.n || '') || !!x.zw; /* F91: ein Zwift-Rennen läuft auf der Rolle */
  const rec = (() => { try { return !!((p.recW || []).includes(S.wk) || recWk(p, S.wk) || P.rec); } catch (e) { elog(e); return false; } })();
  return {v:1, sprache:L, vorname:(c.name || '').trim() || null, ton:CO_TON.includes(c.ton) ? c.ton : 'kumpel', wochentag:CO_WD[t], tagesart:ride ? 'training' : 'ruhetag',
    krankOderVerletzt:!!(ill.lv || ill.inj || x.feel === 'inj'), datentage:dt,
    plan:{phase:P.name || null, phaseKey:P.key || null, woche:S.wk, wochenGesamt:ph.length ? ph[ph.length - 1].to : null, eventArt:ev ? (evTy || 'event') : null, eventInTagen:ev ? ddiff(today, p.eventDate) : null, formAmEvent:form ? form.formAmEvent : null},
    einheit:ride ? {titel:x.n, dauerMin:Math.round(x.m / 5) * 5, tss:tss(x), t:x.t, lo:x.lo, hi:x.hi, iv:x.iv ? {reps:x.iv.reps, sets:x.iv.sets || 1, work:x.iv.work, rest:x.iv.rest, lo:x.iv.lo, hi:x.iv.hi, seq:!!x.iv.seq} : null, hart:hard, lang:long, test:x.t === 'test', draussen:!indoor, angepasst:!!x.adapted, eventTag:evDay, vortag:/^Aktivierung/.test(x.n || '')} : null,
    einheitPlan:o && o !== x && o.m > 0 ? {titel:o.n, t:o.t} : null, kraft,
    naechste:nx, form, erfuellung:erf.n7 ? {letzte7Tage:erf.d7 + ' von ' + erf.n7, n7:erf.n7, d7:erf.d7, letzte28TageProzent:erf.n28 >= 3 ? Math.round(100 * erf.d28 / erf.n28) : null} : {letzte28TageProzent:erf.n28 >= 3 ? Math.round(100 * erf.d28 / erf.n28) : null},
    zeit, befinden:x.feel || (fitT ? 'fit' : null), befindenWarum:x.feelWhy || null, wetter:wx, garmin:null, morgen:mor, vorschlag:null,
    verlauf:Array.isArray(c.hist) ? c.hist.slice(-7).map(h => String(h).slice(0, 120)) : [],
    _i:{t, ovl, gap, yd, ill, rec, hs, fit:fitT, done:!!(S.done && S.done[t]) || !!(S.actual && S.actual[t]) || coFertig(t), fertig:coFertig(t), taper:P.key === 'taper', evDay, noData:noPwr() && !hrMaxOf() && !lthrOf(), lucke:dt >= 28 && erf.n28 >= 4 && erf.d28 / erf.n28 < .5, xAd:!!x.adapted, coSrc:!!x.coSrc, lastUnder:(() => { try { const L = Object.values(p.exe || {}).filter(e => e && e.x && HARD.includes(e.x.t) && e.verdict).sort((a, b) => (b.at || 0) - (a.at || 0)); return !!(L[0] && L[0].verdict === 'under'); } catch (e) { elog(e); return false; } })(), act:c.act && c.act.d === today ? c.act : null, r10w:c.r10w, wxOk:!!(S.wxData && Date.now() - S.wxData.at <= 3 * 36e5), hasEv:!!ev}};
}

/* ---------- F43: Fitness-Steckbrief für den KI-Coach (Fachregeln FS1–FS14, Entscheidung des Nutzers: nur Stufe 1) ----------
   Prinzip: Die App rechnet, die KI erklärt. Nur Trainingsdaten, nie Gesundheitsdaten (FS7: kein Ruhepuls, keine HRV, kein Schlaf,
   kein Befinden, keine Krankheit, kein Gewicht, kein Datum, kein Name, kein Ort, keine Ausreißerlisten). Fitness und Form nur
   als Wort (FS2), kein VO2max-Trend (verrät Ruhepuls und Gewicht), kein W/kg (FS3), keine ATL/TSS. Der Steckbrief geht nur mit
   Pro-Code und einmaliger Zustimmung (S.coach.fitOk = {at, v:1}) als Feld fit im Paket w2 an /api/coach-wunsch, im ruhigen Modus
   (R0, R1, R2, VL4, heute krank oder verletzt, FS13) nie. Trend-, Form- und Startform-Wort kommen aus coReport (cap), damit
   Bericht, Spruch und Antwort dasselbe sagen. Stufen nach Datentagen (FS1): neu < 7, kurz 7–27, erste 28–41, voll ab 42;
   „müde“ erst ab 84, Trend erst ab 126 Tagen (beides schon in coReport). */
const CO_FS_TREND = ['steigt deutlich', 'steigt leicht', 'hält', 'sinkt', 'sinkt gewollt', 'sinkt nach Pause'];
const CO_FS_FORM = ['sehr frisch', 'frisch', 'ausgewogen', 'müde', 'sehr müde', 'fordernd, noch unsicher', 'noch offen'];
/* Planphasen als App-Wort, im englischen Paket in der Übersetzung der App */
const CO_FS_PH = {'Allgemeine Vorbereitung':'General preparation', Basis:'Base', Aufbau:'Build', Spitze:'Peak', Tapering:'Tapering', 'Test und Entlastung':'Test and recovery',
  Abschluss:'Finish', 'Form halten':'Maintain form', Regeneration:'Regeneration', Wiederaufbau:'Rebuild'};
/* Bestwerte (FS5): 5 s, 1, 5 und 20 Minuten */
const CO_FS_BW = [['s5', 5], ['m1', 60], ['m5', 300], ['m20', 1200]];
/* F54: v 2 = erweiterte Zustimmung „Fitness und Verlauf einordnen lassen“ (schließt den Steckbrief ein); v 1 gilt weiter für den Steckbrief */
const coFitOk = () => { try { return coKiOn() && !!(S.coach && S.coach.fitOk && (S.coach.fitOk.v === 1 || S.coach.fitOk.v === 2)); } catch (e) { elog(e); return false; } };
const coFsStufe = dt => dt < 7 ? 'neu' : dt < 28 ? 'kurz' : dt < 42 ? 'erste' : 'voll';
const coFsR5 = w => Math.round(w / 5) * 5, coFsH = h => Math.round(h * 2) / 2;
/* FS13: ruhiger Modus, Verletzung oder Krankheit heute: kein Steckbrief */
function coFsRuhig(pk, r){
  if (!pk || pk.krankOderVerletzt) return true;
  if (!r || r.calm || /^R0/.test(r.id) || ['R1', 'R2', 'VL4'].includes(r.id)) return true;
  const f = coFeelAt(iso(0)); return f === 'sick' || f === 'inj';
}
/* FS13: in den 14 Tagen nach Krankheit oder Verletzung bzw. 21 Tagen nach Wiedereinstieg (r01, wie coReport) heißt ein
   sinkender Trend nur „sinkt nach Pause“, ohne Grund */
function coFsNachR0(){
  try { for (let k = 0; k <= 14; k++) { const f = coFeelAt(iso(-k)); if (f === 'sick' || f === 'neck' || f === 'inj') return true; }
    const r01 = S.coach && S.coach.r01; return !!r01 && ddiff(r01, iso(0)) <= 21; } catch (e) { elog(e); return false; }
}
/* FS12: Trainingspause: Lücke in der Planerfüllung oder 14 Tage ohne Fahrt und ohne erledigte Einheit */
function coFsPause(pk){
  if (pk._i && pk._i.lucke) return true;
  let L = null; try { L = lastAct(); rideAll().forEach(r => { const d = r.day || (r.ts || '').slice(0, 10); if (d && d <= iso(0) && (!L || d > L)) L = d; }); } catch (e) { elog(e); }
  return !L || ddiff(L, iso(0)) > 14;
}
/* Trend-, Form- und Startform-Wort aus dem Bericht (coReport, Teil cap) */
function coFsWorte(pk, r){
  const cap = {}; try { coReport(pk, r, {cap}); } catch (e) { elog(e); }
  let trend = CO_FS_TREND.includes(cap.trend) ? cap.trend : null; const form = CO_FS_FORM.includes(cap.form) ? cap.form : null;
  if (trend && /^sinkt/.test(trend) && trend !== 'sinkt gewollt' && coFsNachR0()) trend = 'sinkt nach Pause';
  return {trend, form, startForm:['frisch', 'ausgeruht'].includes(cap.startForm) ? cap.startForm : null};
}
/* FS3: FTP auf 5 W gerundet, Alter in ganzen Wochen seit dem Eintrag mit diesem Wert, Herkunft; ftpAlt ab 8 Wochen oder geschätzt (FS8) */
function coFsFtp(){
  const p = S.p || {}, f = Math.round(+(p.ftp || 0)); if (!(f >= 50 && f <= 600)) return null;
  let d = p.start || iso(0);
  try { const H = (wfHist() || []).filter(h => h && h.d && h.ftp > 0 && h.d <= iso(0)).slice().sort((a, b) => a.d.localeCompare(b.d) || (a.at || 0) - (b.at || 0));
    for (let k = H.length - 1; k >= 0 && Math.round(H[k].ftp) === f; k--) d = H[k].d; } catch (e) { elog(e); }
  let hk = '', est = false; try { hk = hkDerive(p).ftpHk; est = hk === 'geschaetzt' || ftpAt(iso(0)).est; } catch (e) { elog(e); }
  const wo = Math.max(0, Math.min(520, Math.floor(ddiff(d, iso(0)) / 7))), quelle = est ? 'geschaetzt' : hk === 'gemessen' ? 'check' : 'eingabe';
  return {watt:coFsR5(f), alterWochen:wo, quelle, alt:wo >= 8 || quelle === 'geschaetzt'};
}
/* FS4: Stunden je Woche der letzten 4 abgeschlossenen Planwochen (älteste zuerst) aus den Fahrten, auf 0,5 gerundet. Ohne Fahrt in
   einer Woche die erledigten Einheiten aus dem Wochenrückblick (geschaetzt). Trendwort: Mittel der letzten 2 gegen die 2 davor, ab ±15 %. */
function coFsUmfang(){
  const p = S.p; if (!p || !p.start) return null;
  const d0 = wkStart(p, S.wk), seen = new Set(), R = []; let ist = false;
  try { rideAll().forEach(r => { const d = r.day || (r.ts || '').slice(0, 10), s = +r.sec || 0, k = d + '|' + Math.round(s / 60); if (!d || !(s > 0) || seen.has(k)) return; seen.add(k); R.push({d, s}); }); } catch (e) { elog(e); }
  const wk = [], est = [];
  for (let k = 4; k >= 1; k--) {
    const a = addD(d0, -7 * k), b = addD(a, 6), sec = R.reduce((t, r) => t + (r.d >= a && r.d <= b ? r.s : 0), 0);
    let h = sec / 3600, e = false;
    if (sec > 0) ist = true; else { const w = (p.wh || {})[S.wk - k]; if (w && w.dm > 0) { h = w.dm / 60; e = true; } }
    wk.push(Math.min(60, coFsH(h))); est.push(e);
  }
  if (!wk.some(x => x > 0)) return null;
  const vor = (wk[0] + wk[1]) / 2, nach = (wk[2] + wk[3]) / 2, q = vor > 0 ? nach / vor - 1 : null;
  return {stdWoche:wk, trend:q == null ? null : q >= .15 ? 'mehr' : q <= -.15 ? 'weniger' : 'gleich', geschaetzt:est.some(Boolean), _ist:ist};
}
/* FS5: Bestwerte der letzten 8 Wochen auf 5 W gerundet; neu28: in den letzten 28 Tagen gefahren und höher als alles davor. Ohne Wattmesser nichts. */
function coFsBest(){
  try { if (noPwr()) return null;
    const b = mmBest(iso(-55), iso(0)), v = mmBest('0000-01-01', iso(-28)), out = {};
    CO_FS_BW.forEach(([k, t]) => { const i = MM_D.indexOf(t), x = b[i]; if (!x || !(x.w >= 50)) return; const pr = v[i]; out[k] = {watt:Math.min(2500, coFsR5(x.w)), neu28:x.d >= iso(-27) && (!pr || x.w > pr.w)}; });
    return Object.keys(out).length ? out : null; } catch (e) { elog(e); return null; }
}
/* FS5 (Fachabnahme): Bestwerte gegen die FTP prüfen. 20 Min. liegen meist bei etwa 105 % der FTP (Allen & Coggan 2010).
   m20 über 1,15 × FTP: FTP gilt als alt (Verweis auf den Fitness-Check). m20 über 1,3 × FTP oder m5 über 1,6 × FTP:
   wahrscheinlich Messfehler, keine Bestwerte mitschicken. */
function coFsPlausi(fit){
  const f = fit.ftp && fit.ftp.watt, B = fit.bestwerte; if (!(f > 0) || !B) return;
  const m20 = B.m20 && B.m20.watt, m5 = B.m5 && B.m5.watt;
  if ((m20 && m20 > 1.3 * f) || (m5 && m5 > 1.6 * f)) { fit.bestwerte = null; return; }
  if (m20 && m20 > 1.15 * f) fit.ftp.alt = true;
}
/* FS6: Plan: Phase (App-Wort), Woche x von y, Tage bis zum Event und Art, kein Eventname; Startform nur bis 14 Tage vor dem Event */
function coFsPlan(pk, startForm){
  const P = pk.plan || {}, en = pk.sprache === 'en', ev = P.eventArt === 'race' ? 'rennen' : P.eventArt ? 'event' : 'keins';
  const t = ev !== 'keins' && Number.isInteger(P.eventInTagen) && P.eventInTagen >= 0 ? Math.min(730, P.eventInTagen) : null;
  const g = n => Number.isInteger(n) && n >= 1 ? Math.min(104, n) : null;
  return {phase:CO_FS_PH[P.phase] ? (en ? CO_FS_PH[P.phase] : P.phase) : null, woche:g(P.woche), wochenGesamt:g(P.wochenGesamt), eventInTagen:t, eventArt:ev, startForm:t != null && t <= 14 ? startForm : null};
}
/* Steckbrief oder null (ohne Zustimmung, ohne Plan, im ruhigen Modus). Höchstens 1 KB. */
function coFsPaket(pk){
  try {
    if (!coFitOk()) return null; pk = pk || coPack(); if (!pk) return null;
    const r = coRule(pk); if (coFsRuhig(pk, r)) return null;
    const stufe = coFsStufe(pk.datentage), w = coFsWorte(pk, r), plan = coFsPlan(pk, w.startForm);
    if (stufe === 'neu') return {v:1, stufe, plan}; /* FS11: nur der Plan-Block */
    const pause = coFsPause(pk), um = coFsUmfang(), erf = coErf();
    const fit = {v:1, stufe, pause, trend:pause ? null : w.trend, form:pause ? null : w.form, ftp:coFsFtp(),
      umfang:um ? {stdWoche:um.stdWoche, trend:um.trend, geschaetzt:um.geschaetzt} : null,
      erfuellung:erf.n28 >= 4 ? {erledigt:Math.min(erf.d28, erf.n28), geplant:Math.min(200, erf.n28)} : null,
      bestwerte:um && !um._ist ? null : coFsBest(), plan};
    coFsPlausi(fit);
    if (new TextEncoder().encode(JSON.stringify(fit)).length > 1024) fit.bestwerte = null;
    return fit;
  } catch (e) { elog(e); return null; }
}
/* FS10: erlaubte Zahlen einer Antwort aus dem Steckbrief (dazu kommen die Minuten des Pakets). Beschriftungen zählen mit:
   4 Wochen (Umfang), 28 Tage (Erfüllung), 5 s, 1, 5 und 20 Minuten (Bestwerte). */
function coFsZahlen(fit){
  const out = new Set(), add = v => { if (typeof v === 'number' && isFinite(v)) out.add(v); }; if (!fit) return out;
  if (fit.ftp) { add(fit.ftp.watt); add(fit.ftp.alterWochen); }
  if (fit.umfang) { fit.umfang.stdWoche.forEach(add); add(4); }
  if (fit.erfuellung) { add(fit.erfuellung.erledigt); add(fit.erfuellung.geplant); add(28); }
  if (fit.bestwerte) { Object.values(fit.bestwerte).forEach(b => add(b.watt)); [5, 1, 20].forEach(add); }
  const P = fit.plan || {}; add(P.woche); add(P.wochenGesamt); add(P.eventInTagen);
  return out;
}
