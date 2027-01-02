/* ---------- Rückblicke: Woche (kurz), Monat (ausführlich), Jahr (sehr detailliert) ----------
   Grundlage sind die eigenen Daten des Nutzers: Fahrtenarchiv (S.arch, bleibt dauerhaft, auch über die 6 Wochen der
   Fahrtenliste hinaus), Wochenbilanzen des Plans (p.wh), Bewertungen (p.exe), Zusatzfahrten (p.extra), FTP-Verlauf,
   Bestwerte, Anpassungen und Krankheitstage. Jeder Satz entsteht aus diesen Zahlen, nichts ist ein fester Textbaustein
   ohne Bezug. Lief es schlechter als geplant, ermutigt der Rückblick mit dem, was trotzdem gelungen ist. */
const RC_MON0 = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const RC_WD0 = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const RC_MON_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], RC_WD_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const RC_MON = new Proxy(RC_MON0, {get:(t, k) => (typeof lang === 'function' && lang() === 'en' && /^\d+$/.test(String(k))) ? `<span data-noi18n>${RC_MON_EN[k]}</span>` : /^\d+$/.test(String(k)) ? `<span data-noi18n>${t[k]}</span>` : t[k]});
const rcN = n => `<span data-noi18n>${esc(n)}</span>`;
let rcSel = {w:null, m:null, y:null};
/* Fahrtenarchiv: kompakte Zusammenfassung jeder Fahrt, dauerhaft */
function rcArchSync(){
  try {
    S.arch = S.arch || []; const have = new Set(S.arch.map(a => a.id)); let add = 0;
    /* F33: eine importierte Zusammenfassung weicht der vollständig eingelesenen Fahrt mit derselben Garmin-ID */
    const impG = new Map(S.arch.filter(a => a.imp && a.gid).map(a => [String(a.gid), a.id]));
    [...allActs(), ...(S.hist || [])].forEach(a => { if (!a || !a.id || !a.day || have.has(a.id)) return; have.add(a.id); add++;
      if (a.gid && impG.has(String(a.gid))) { const old = impG.get(String(a.gid)); S.arch = S.arch.filter(x => x.id !== old); }
      S.arch.push({id:a.id, d:a.day, h:a.ts ? new Date(a.ts).getHours() : null, n:String(a.n || 'Radfahrt').slice(0, 50), km:a.km || 0, hm:a.hm || 0, sec:a.sec || 0, tss:a.tss || 0, ...(a.tssS ? {tssS:a.tssS} : {}), ...(a.hrA ? {hr:a.hrA} : {}), np:a.np || 0, m1:a.m1 || null, m5:a.m5 || null, m20:a.m20 || null, m60:a.m60 || null, ...(a.in ? {in:1} : {}), ...(a.cad > 0 ? {cad:Math.round(a.cad)} : {}), ...(a.gid ? {gid:String(a.gid).slice(0, 30)} : {}), ...(a.hmDev ? {hmDev:1} : {})}); });
    if (add) { S.arch.sort((a, b) => a.d.localeCompare(b.d)); if (S.arch.length > 4000) S.arch = S.arch.slice(-4000); }
  } catch (e) { elog(e); }
}
const rcRides = (from, to) => (S.arch || []).filter(a => a.d >= from && a.d <= to);
const rcSum = L => L.reduce((o, a) => ({n:o.n + 1, km:o.km + a.km, hm:o.hm + a.hm, sec:o.sec + a.sec, tss:o.tss + a.tss}), {n:0, km:0, hm:0, sec:0, tss:0});
const rcH = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : `0:${String(m).padStart(2, '0')}`; };
const rcKm = v => Math.round(v).toLocaleString('de-DE');
const rcPct = (a, b) => b ? Math.round(100 * a / b) : 0;
const rcMonKey = ds => ds.slice(0, 7);
const rcMonFrom = k => k + '-01', rcMonTo = k => { const [y, m] = k.split('-').map(Number); return lstr(new Date(y, m, 0, 12)); };
const rcMonName = k => (lang() === 'en' ? RC_MON_EN : RC_MON0)[Number(k.slice(5, 7)) - 1] + ' ' + k.slice(0, 4);
const rcPrevMon = k => { const [y, m] = k.split('-').map(Number); return lstr(new Date(y, m - 2, 1, 12)).slice(0, 7); };
/* Wochenbilanzen des Plans mit Datum */
function rcWeeks(){
  const p = S.p; if (!p || !p.start) return [];
  const wh = {...(p.wh || {})}; if (hasStarted(p) && S.plan && S.wk) { try { wh[S.wk] = {...whSum(p, S.wk, S.plan, S.done || {}, S.actual || {}), ak:wdAk(S.wk, S.plan, S.done, wkTag()), live:1}; } catch (e) { elog(e); } }
  return Object.keys(wh).map(Number).sort((a, b) => a - b).map(w => ({...wh[w], w, from:addD(p.start, (w - 1) * 7), to:addD(p.start, (w - 1) * 7 + 6)}));
}
const rcEvals = () => { const p = S.p || {}; return [...Object.entries(p.exe || {}).map(([k, e]) => ({...e, k, day:(e.a && e.a.day) || null})), ...Object.entries(p.exeP || {}).flatMap(([k, L]) => (L || []).filter(e => e && !(e.rid && ((p.exe || {})[k] || {}).rid === e.rid))).map(e => ({...e, day:(e.a && e.a.day) || null}))].filter(e => e.day); };
/* F52 (Fachregeln claude/f53-fachregeln.md, R1–R6): Nur eine tatsächlich gefahrene Einheit darf „Stärkste Einheit“ bzw. „Beste
   Umsetzung“ werden. Bewertung gültig (nicht wrong/nodata), echte Fahrt mit Dauer, mindestens 60 % der geplanten Dauer (wie das
   automatische Abhaken), keine Teilfahrt und kein einzelner Teil eines Pendeltags, Fahrt noch dieser Einheit zugeordnet (nicht
   Zusatzfahrt, Pendeln oder andere Einheit), Tag nicht krank oder verletzt gemeldet (nur wo es Angaben pro Tag gibt) und bei
   „Leicht erkältet“ keine harte Einheit (Intervalle oder Fitness-Check). Zonen und Bestwerte zählen weiter jede echte Fahrt. */
function rcEvGefahren(e){
  try {
    const p = S.p || {}; if (!e || !e.k || e.score == null || e.verdict === 'wrong' || e.verdict === 'nodata' || zwfOffenE(e) || e.partial || e.part != null) return false;
    const sec = e.a && e.a.sec > 0 ? e.a.sec : e.sec > 0 ? e.sec : 0; if (!sec || !(e.rid || e.a) || !(e.dr >= .6)) return false;
    const m = p.mf || {}, rid = e.rid;
    if (rid) { if ((p.extra || {})[rid]) return false; const g = (m.g || {})[rid], r = g || (m.r || {})[rid];
      if (r && (r.role === 'commute' || (r.sid && String(r.sid).split('-').slice(0, 2).join('-') !== e.k))) return false;
      if (!g && typeof mfRole === 'function' && mfRole(rid) === 'commute') return false; }
    const [w, i] = e.k.split('-').map(Number), pp = S.prevPlan, x = w === S.wk && S.plan ? S.plan[i] : pp && pp.w === w ? (pp.plan || [])[i] : null;
    const lv = new Set(x && x.feel ? [x.feel] : []);
    try { const ds = p.start ? addD(wkStart(p, w), i) : null; sickReps().forEach(q => { if (q.d === e.day || q.d === ds) lv.add(q.lv); }); } catch (er) { elog(er); }
    if (lv.has('sick') || lv.has('inj')) return false;
    if (lv.has('neck')) { const u = e.x || x || {}; if (u.iv || u.t === 'test') return false; }
    return true;
  } catch (er) { elog(er); return false; }
}
/* F52: „Ø Bewertung“ einer Woche nur aus tatsächlich gefahrenen Einheiten (rcEvGefahren). n: Bewertungen der Woche überhaupt;
   gibt es welche, aber keine zählt, zeigt die Kachel „–“ (sc null). Ohne Bewertungen bleibt wie bisher die TSS-Kachel. */
/* F52 (Korrektur): Fahrt an einem krank oder verletzt gemeldeten Tag zählt in den Kacheln des Rückblicks nicht als erledigte
   Plan-Einheit; die gefahrene Zeit bleibt stehen. Nur wo es Angaben pro Tag gibt (laufende Woche, Vorwoche). Die Wochenbilanz
   (whSum, p.wh, Coach) bleibt unverändert, angepasst wird nur die Anzeige im Rückblick. */
function rcNdKrank(w, akt){
  try { const P = w === S.wk && S.plan ? {plan:S.plan, done:S.done || {}, act:S.actual || {}} : S.prevPlan && S.prevPlan.w === w ? {plan:S.prevPlan.plan || [], done:S.prevPlan.done || {}, act:{}} : null;
    if (!P || !S.p || !S.p.start) return 0; const R = sickReps(); let n = 0;
    P.plan.forEach((x, i) => { const o = akt ? x : pOrig(P.plan, i); if (!o || !o.m || !(P.done[i] || (!akt && P.act[i]))) return; /* akt: Zählung nach dem aktuellen Plan (wdRech) */ const ds = addD(wkStart(S.p, w), i);
      if ((x && (x.feel === 'sick' || x.feel === 'inj')) || R.some(q => q.d === ds && (q.lv === 'sick' || q.lv === 'inj'))) n++; });
    return n; } catch (e) { elog(e); return 0; }
}
/* Angezeigte erledigte Einheiten einer Woche (alle Anzeige-Stellen des Rückblicks); r.nd selbst bleibt unverändert */
const rcNdAnz = r => Math.max(0, ((r && wdAnz(r).nd) || 0) - rcNdKrank(r && r.w, !!(r && r.ak)));
function rcWeekSc(w){
  try { const p = S.p || {}, all = Object.entries(p.exe || {}).filter(([k, e]) => k.split('-')[0] === String(w) && e && e.score != null && (e.a || e.rid)); /* zusammengefasste Pendeltage allein: TSS-Kachel wie bisher */
    const ok = rcEvals().filter(e => e.k && e.k.split('-')[0] === String(w) && rcEvGefahren(e));
    return {n:all.length, sc:ok.length ? Math.round(ok.reduce((a, e) => a + e.score, 0) / ok.length) : null}; }
  catch (e) { elog(e); return {n:0, sc:null}; }
}
const rcExtras = () => Object.values((S.p && S.p.extra) || {});
function rcZones(from, to){
  const z = [0, 0, 0, 0, 0, 0, 0]; let any = false;
  [...rcEvals().filter(e => e.day >= from && e.day <= to), ...rcExtras().filter(e => e.day >= from && e.day <= to)].forEach(e => { if (e.zp) { any = true; e.zp.forEach((v, i) => { z[i] += v; }); } });
  if (!any) return null; const t = z.reduce((q, v) => q + v, 0) || 1;
  return {lo:Math.round(100 * (z[0] + z[1]) / t), mid:Math.round(100 * z[2] / t), hi:Math.round(100 * (z[3] + z[4] + z[5] + z[6]) / t), sec:t};
}
function rcPrs(from, to){
  const out = []; [...rcEvals(), ...rcExtras()].forEach(e => { if (e.day >= from && e.day <= to && e.pr) e.pr.forEach(r => out.push({...r, day:e.day})); });
  const best = {}; out.forEach(r => { if (!best[r.k] || r.w > best[r.k].w) best[r.k] = r; }); return Object.values(best);
}
function rcCtl(ds){ let c = 0, prev = null; const A = S.arch || []; if (!A.length) return 0; const byD = {}; A.forEach(a => { byD[a.d] = (byD[a.d] || 0) + a.tss; });
  let d = A[0].d; while (d <= ds) { c += ((byD[d] || 0) - c) / 42; d = addD(d, 1); } return Math.round(c); }
function rcFtpAt(ds){ const p = S.p; if (!p) return null; const H = (p.ftpH || []).filter(h => h.d <= ds); return H.length ? H[H.length - 1].v : (p.ftpStart || p.ftp); }
function rcSick(from, to){ let n = 0; rcWeeks().forEach(r => { if (r.to >= from && r.from <= to && r.sick) n += r.sick; }); return n; }
function rcEvents(from, to){ const p = S.p || {}, L = zwrOhne(p).map(s => ({date:s.date, name:s.name, prio:s.prio || 'C'})); if (p.goal === 'event' && p.eventDate) L.push({date:p.eventDate, name:p.eventName || 'Hauptevent', prio:'A', main:1}); return L.filter(e => e.date >= from && e.date <= to).sort((a, b) => a.date.localeCompare(b.date)); }
function rcStreak(){ const W = rcWeeks().filter(r => !r.live && r.n); let best = 0, cur = 0; W.forEach(r => { if (r.nd / r.n >= .8) { cur++; best = Math.max(best, cur); } else cur = 0; }); return {best, cur}; }
const rcSec = (t, body) => `<section class="panel p-4"><p class="eyebrow mb-2">${t}</p>${body}</section>`;
function rcGoalLine(ds){
  const p = S.p; if (!p) return '';
  if (p.goal === 'event' && p.eventDate) { const d = Math.round((new Date(p.eventDate + 'T12:00:00') - new Date(ds + 'T12:00:00')) / 864e5);
    if (d > 0) { let P = null; try { P = phases(p).find(x => S.wk >= x.from && S.wk <= x.to); } catch (e) { elog(e); } return `Bis ${rcN(p.eventName || 'zu deinem Event')} sind es noch ${d} Tage${P ? `, du bist in der ${P.name}-Phase` : ''}.`; }
    return `${p.eventName ? '<span data-noi18n>' + esc(p.eventName) + '</span>' : 'Dein Event'} liegt hinter dir.`; }
  return p.goal === 'ftp' ? `Dein Ziel: ${p.ftpTarget} W FTP bis ${fmt(p.endDate)}, aktuell ${p.ftp} W.` : `Dein Ziel läuft bis ${fmt(p.endDate)}.`;
}
/* ---------- Woche ---------- */
/* caden (F86): Steht Cadens Karte darunter, wiederholt der Kopf weder die Zahlen der Kacheln noch wertet er; Urteil, Lob und Tipp kommen
   von Caden. Es bleibt höchstens ein Satz, der Neues sagt (Bestleistung, stärkste Einheit, längste Fahrt, Zusatzfahrten), sonst keiner. */
function rcWeekLines(r, caden){
  const p = S.p, k = 'w' + r.w + p.start, pc = r.n ? r.nd / r.n : r.ak ? 0 : 1, L = [], rides = rcRides(r.from, r.to), s = rcSum(rides);
  const evs = rcEvals().filter(e => e.day >= r.from && e.day <= r.to && rcEvGefahren(e)).sort((a, b) => b.score - a.score), ev = caden && evs.length < 2 ? null : evs[0]; /* mit Cadens Karte: „stärkste“ erst ab zwei bewerteten Einheiten, sonst wiederholt der Satz nur Kachel und Karte */
  const xr = rcExtras().filter(e => e.day >= r.from && e.day <= r.to), prs = rcPrs(r.from, r.to), st = rcStreak(), prev = wdAnz(rcWeeks().find(q => q.w === r.w - 1));
  if (caden) { /* kein Zahlensatz: steht in den Kacheln */ }
  else if (r.sick) L.push(pickV([`Du warst diese Woche ${r.sick === 1 ? 'einen Tag' : r.sick + ' Tage'} krank. Gut, dass du pausiert hast.`, `${r.sick === 1 ? 'Ein Krankheitstag hat' : r.sick + ' Krankheitstage haben'} die Woche gebremst. Pause war die richtige Entscheidung.`], k));
  else if (pc >= .95) L.push(pickV([`Alle ${r.n} Einheiten erledigt, ${rcH(r.dm * 60)} Std. im Sattel. Genau so entsteht Form.`, `${r.nd} von ${r.n} Einheiten, ${rcH(r.dm * 60)} Std. Eine Woche wie aus dem Lehrbuch.`], k));
  else if (pc >= .7) L.push(`${r.nd} von ${r.n} Einheiten und ${rcH(r.dm * 60)} Std. Das Wichtigste der Woche ist drin.`);
  else if (r.nd) L.push(`${r.nd} von ${r.n} Einheiten, ${rcH(r.dm * 60)} Std. Weniger als geplant, aber jede Einheit zählt für deine Form.`);
  else L.push('Diese Woche kam kein geplantes Training zusammen. Das passiert, wichtig ist der nächste Schritt.');
  if (prs.length) L.push(`Neue Bestleistung: ${prs.map(q => `${q.l} ${q.w} W`).join(', ')}.`);
  else if (ev && ev.score >= 80) L.push(`<span data-noi18n>${wkL(`Stärkste Einheit: „${esc(ev.plan || 'Einheit')}“ mit ${ev.score}/100.`, `Strongest session: “${esc(trTxt(ev.plan || 'Einheit'))}” with ${ev.score}/100.`)}</span>`); /* F52: Text in der Sprache der App (vorher blieb im Englischen ein Teil deutsch) */
  else if (s.n && rides.length) { const lg = [...rides].sort((a, b) => b.sec - a.sec)[0]; if (lg.sec >= 5400) L.push(`Längste Fahrt: ${rcN(lg.n)}, ${rcKm(lg.km)} km in ${rcH(lg.sec)} Std.`); }
  if (xr.length) L.push(`Dazu ${xr.length === 1 ? 'eine Zusatzfahrt' : xr.length + ' Zusatzfahrten'} mit ${rcH(xr.reduce((q, e) => q + e.sec, 0))} Std.`);
  if (!r.sick && !caden && st.cur >= 3 && pc >= .8) L.push(`Das ist deine ${st.cur}. Woche in Folge mit mindestens 80 %.`);
  else if (!r.sick && !caden && prev && prev.n && pc > prev.nd / prev.n + .15) L.push('Deutlich mehr umgesetzt als in der Woche davor, stark.');
  else if (!r.sick && pc < .6 && !caden) L.push('Tipp: Leg dir für nächste Woche die zwei wichtigsten Einheiten fest in den Kalender, der Rest ist Bonus.');
  return caden ? L.slice(0, 1) : L.slice(0, 4);
}
/* ---------- Monat ----------
   F85: Grafik zuerst, höchstens ein Satz je Abschnitt. Die Abschnitte baut 31a (rg…); hier wird nur zusammengesetzt. Abschnitte ohne Daten entfallen. */
function rcMonth(mk){
  const from = rcMonFrom(mk), ende = rcMonTo(mk), to = ende < iso(0) ? ende : iso(0), rides = rcRides(from, to), s = rcSum(rides), pk = rcPrevMon(mk), vorR = rcRides(rcMonFrom(pk), rcMonTo(pk)), ps = rcSum(vorR);
  const W = rcWeeks().filter(r => r.from >= addD(from, -3) && r.from <= to), n = W.reduce((q, r) => q + wdAnz(r).n, 0), nd = W.reduce((q, r) => q + wdAnz(r).nd, 0);
  const allM = [...new Set((S.arch || []).map(a => rcMonKey(a.d)))].filter(k => k < mk), best = allM.every(k => rcSum(rcRides(rcMonFrom(k), rcMonTo(k))).sec < s.sec);
  const sick = rcSick(from, to), z = rcZones(from, to), days = new Set(rides.map(a => a.d)).size;
  const bestEv = rcEvals().filter(e => e.day >= from && e.day <= to && rcEvGefahren(e)).sort((a, b) => b.score - a.score)[0];
  const c0 = rcCtl(addD(from, -1)), c1 = rcCtl(to), pc = n ? nd / n : null, low = (pc != null && pc < .6) || sick >= 3;
  const head = !s.n ? 'Ein ruhiger Monat' : best && allM.length ? 'Dein bisher stärkster Monat' : low ? 'Ein Monat mit Gegenwind' : pc != null && pc >= .9 ? 'Ein Monat voller Konsequenz' : c1 > c0 + 3 && !rgEinschwing(from) ? 'Ein Monat, der dich fitter gemacht hat' : 'Dein Monat im Überblick';
  const out = rcSec('Ausblick', `<p class="text-sm">${rcGoalLine(to)}</p><p class="mt-2 text-sm">${low ? 'Dein Fokus für den nächsten Monat: Regelmäßigkeit vor Umfang.' : z && z.mid > 25 ? 'Dein Fokus für den nächsten Monat: lockere Einheiten wirklich locker fahren, damit die harten richtig gut werden.' : pc != null && pc >= .9 ? 'Dein Fokus für den nächsten Monat: so weitermachen und auf Erholung achten.' : 'Dein Fokus für den nächsten Monat: die geplanten Intervalle sauber treffen und die Long Rides mit Verpflegung üben.'}</p>`);
  if (!s.n) return `<section class="panel p-5" id="fx-rgk"><p class="eyebrow"><span data-noi18n>${rcMonName(mk)}</span></p><p class="hd mt-1 text-2xl font-semibold">${head}</p><p class="mt-2 text-sm">In diesem Monat sind keine Fahrten gespeichert. Lade Fahrten hoch oder verbinde Garmin, dann wird der Rückblick persönlich.</p></section>` + out;
  /* ein Satz im Kopf: ermutigend, wenn der Monat schwer war, sonst der Vergleich mit dem Vormonat */
  const d = s.sec - ps.sec, vm = rgMonN(+pk.slice(5, 7) - 1), fahrten = (de, en) => rgT(`${s.n} ${s.n === 1 ? 'Fahrt' : 'Fahrten'} ${de}`, `${s.n} ${s.n === 1 ? 'ride' : 'rides'} ${en}`);
  const sub = low ? fahrten(`und ${rcH(s.sec)} Std. stehen trotz Gegenwind auf der Habenseite.`, `and ${rcH(s.sec)} h are on the plus side despite the headwind.`)
    : ps.sec && Math.abs(d) >= 600 ? rgT(`${rcH(Math.abs(d))} Std. ${d > 0 ? 'mehr' : 'weniger'} als im ${vm}.`, `${rcH(Math.abs(d))} h ${d > 0 ? 'more' : 'less'} than in ${vm}.`)
    : ps.sec ? rgT(`So viel Zeit im Sattel wie im ${vm}.`, `As much time in the saddle as in ${vm}.`) : rgT(`An ${days} ${days === 1 ? 'Tag' : 'Tagen'} warst du auf dem Rad.`, `You rode on ${days} ${days === 1 ? 'day' : 'days'}.`);
  /* F52: „Beste Umsetzung“ nur aus tatsächlich gefahrenen Einheiten (rcEvGefahren), als ein Satz unter dem Kalenderblatt */
  const umsetzung = bestEv && bestEv.score >= 75 ? `<span data-noi18n>${wkL(`<b>Beste Umsetzung:</b> „${esc(bestEv.plan || 'Einheit')}“ mit ${bestEv.score}/100.`, `<b>Best execution:</b> “${esc(trTxt(bestEv.plan || 'Einheit'))}” with ${bestEv.score}/100.`)}</span>` : '';
  return rgKopf(`<span data-noi18n>${rcMonName(mk)}</span>`, head, rgT(rgN(s.km), rgN(s.km)), 'km', [[rcH(s.sec), 'Stunden'], [rgN(s.hm), rgT('Höhenmeter', 'Metres climbed')], [rgN(s.n), s.n === 1 ? 'Fahrt' : 'Fahrten']], sub)
    + rgKalender(mk, to, rides, umsetzung) + rgWochenVgl(mk, to, rides, vorR) + rgRoute(s.km, true) + rgBerge(s.hm, true) + rgBestMonat(from, to) + rgFormMonat(from, to, ende) + out;
}
/* ---------- Jahr ---------- */
function rcYear(y){
  const from = y + '-01-01', to = (y + '-12-31') < iso(0) ? y + '-12-31' : iso(0), rides = rcRides(from, to), s = rcSum(rides), ps = rcSum(rcRides((y - 1) + '-01-01', (y - 1) + '-12-31'));
  const months = Array.from({length:12}, (_, i) => { const mk = y + '-' + String(i + 1).padStart(2, '0'), L = rcRides(rcMonFrom(mk), rcMonTo(mk)), q = rcSum(L); return {mk, i, ...q}; });
  const W = rcWeeks().filter(r => r.from >= addD(from, -3) && r.from <= to), n = W.reduce((q, r) => q + wdAnz(r).n, 0), nd = W.reduce((q, r) => q + wdAnz(r).nd, 0);
  const evs = rcEvents(from, to).filter(e => e.date <= iso(0)), f0 = rcFtpAt(from), f1v = rcFtpAt(to), wks = Math.max(1, Math.round((new Date(to + 'T12:00:00') - new Date((rides[0] ? rides[0].d : from) + 'T12:00:00')) / 6048e5)), pc = n ? nd / n : null;
  /* Titel ohne Jahreszahl: sie steht im Datum darüber */
  const head = !s.n ? 'Der Anfang' : ps.sec && s.sec > ps.sec * 1.15 ? 'Dein Jahr des Wachstums' : evs.length ? 'Dein Rennjahr' : pc != null && pc >= .85 ? 'Das Jahr der Konstanz' : 'Dein Jahr im Rückblick';
  if (!s.n) return `<section class="panel p-5" id="fx-rgk"><p class="eyebrow">${rgSpanne(from, to)}</p><p class="hd mt-1 text-2xl font-semibold">${head}</p><p class="mt-2 text-sm">Für dieses Jahr sind noch kaum Fahrten gespeichert. Ab jetzt sammelt die App alles, im nächsten Jahresrückblick steht hier deine ganze Saison.</p></section>`;
  const vj = rgVorjahrD(y, to), schnitt = rcH(s.sec / wks), teil = vj && !vj.ganz, ap = vj && vj.pct != null ? Math.abs(vj.pct) : 0;
  const sub = ap ? rgT(`Im Schnitt ${schnitt} Std. pro Woche, ${ap} % ${vj.pct > 0 ? 'mehr' : 'weniger'} Kilometer als ${y - 1}${teil ? ' bis zu diesem Tag' : ''}.`, `On average ${schnitt} h per week, ${ap}% ${vj.pct > 0 ? 'more' : 'fewer'} kilometres than ${y - 1}${teil ? ' up to this day' : ''}.`) : rgT(`Im Schnitt ${schnitt} Std. pro Woche.`, `On average ${schnitt} h per week.`);
  const K = rgWochenD(y, to), krank = K.K.map(k => addD(K.L[k[0]].m, 3) < from ? from : addD(K.L[k[0]].m, 3)), 
    /* Krankheitspause in „Monat für Monat“: nur der Monat, in dem die Mitte der Woche liegt */
    krankT = K.L.filter(w => w.st === 'sick').map(w => addD(w.m, 3)).filter(d => d >= from && d <= to);
  const pe = S.p && S.p.goal === 'event' && S.p.eventDate && S.p.eventDate > to ? S.p : null, gain = f0 && f1v ? Math.round(100 * (f1v - f0) / f0) : 0;
  /* „beeindruckend konsequent“ nur bei belegter Planerfüllung (mindestens 85 % der geplanten Einheiten) */
  /* Ein Satz aus Bausteinen, in beiden Sprachen gebaut (F85-Korrektur: en.json kannte nur einzelne Kombinationen).
     Der Leistungsteil nur, wenn die Schwelle zu Jahresbeginn und zum Stichtag bekannt ist (rgFtpDa) und ein Wattmesser da ist.
     Nach „Deine Leistung hat …“ braucht der zweite Teil ein eigenes „du“ (ab), sonst fehlt ihm der Satzgegenstand. */
  const mitF = f0 && f1v && !S.p.noPwr && rgFtpDa(from) && rgFtpDa(to), nE = evs.length;
  const oneA = !mitF ? null : gain >= 3 ? [`Du bist ${gain} % stärker geworden`, `You got ${gain}% stronger`] : gain <= -3 ? ['Deine Leistung hat etwas nachgegeben', 'Your performance dropped slightly'] : ['Du hast deine Leistung gehalten', 'You held your performance'];
  const ab = mitF && gain <= -3;
  const oneB = pc == null ? null : pc >= .85 ? [ab ? [', du warst aber beeindruckend konsequent', ', but you were impressively consistent'] : [' und warst dabei beeindruckend konsequent', ' and were impressively consistent'], ['Du warst beeindruckend konsequent', 'You were impressively consistent']]
    : pc >= .65 ? [ab ? [', du bist aber meistens drangeblieben', ', but you mostly stuck with it'] : [' und bist meistens drangeblieben', ' and mostly stuck with it'], ['Du bist meistens drangeblieben', 'You mostly stuck with it']]
    : [ab ? [' und nicht jede Woche lief nach Plan', ' and not every week went to plan'] : [', auch wenn nicht jede Woche lief', ', even if not every week went to plan'], ['Nicht jede Woche lief nach Plan', 'Not every week went to plan']];
  const oneC = !nE ? null : nE === 1 ? ['mit einem Rennen als Höhepunkt', 'with one race as the highlight'] : [`mit ${nE} Rennen als Höhepunkten`, `with ${nE} races as highlights`];
  const oneK = [oneA, oneB ? oneB[oneA ? 0 : 1] : null].filter(Boolean), oneS = i => { const k = oneK.map(x => x[i]).join(''), c = oneC ? oneC[i] : ''; return k ? k + (c ? ', ' + c : '') + '.' : c ? (i ? 'A year ' : 'Ein Jahr ') + c + '.' : ''; };
  const one = oneK.length || oneC ? rgT(oneS(0), oneS(1)) : rgT(`${rgN(s.km)} km und ${rcH(s.sec)} Std. im Sattel.`, `${rgN(s.km)} km and ${rcH(s.sec)} h in the saddle.`);
  const nextY = `<p class="text-sm"><b>Dein Jahr in einem Satz:</b> ${one}</p>${pe ? `<p class="mt-2 text-sm">Am ${fmt(pe.eventDate)} steht dein nächstes großes Ziel an: <b>${rcN(pe.eventName || 'dein Event')}</b>.</p>` : ''}<button class="btn mt-3 !w-auto" onclick="newPlan()">Nächste Saison planen</button>`;
  return rgKopf(`${rgSpanne(from, to)}`, head, rgT(rgN(s.km), rgN(s.km)), 'km', [[rcH(s.sec), 'Stunden'], [rgN(s.hm), rgT('Höhenmeter', 'Metres climbed')], [rgN(s.n), s.n === 1 ? 'Fahrt' : 'Fahrten']], sub)
    + rgWochen(y, to) + rgRoute(s.km) + rgBerge(s.hm) + rgForm(y, to, krank) + rgVorjahr(y, to) + rgBestwerte(y, from, to) + rgBergzeit(y, to) + rgMonate(y, to, months, krankT) + rgAlltag(rides, s)
    + rcSec('Ausblick auf ' + (y + 1), nextY);
}
