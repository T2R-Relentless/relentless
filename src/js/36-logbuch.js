/* ---------- Backlog 07.11.2026, Punkt 2 (F5): Trainingslogbuch ----------
   Alle Fahrten, geplante wie zusätzliche, auch aus früheren Wochen und Plänen. Fahrtdaten kommen aus dem Fahrtenarchiv
   (S.arch). Bewertungen werden beim Entstehen dauerhaft in S.lb festgehalten (je Fahrt-ID), damit sie einen Planwechsel
   überstehen und Teil der Sicherung sind. Höchstens LB_MAX Einträge, die ältesten fallen zuerst weg. */
const LB_MAX = 1200;
let lbF = 'all', lbPid = '', lbSel = null;
const lbTxt = v => String(v == null ? '' : v).slice(0, 700);
/* Bewertung einer geplanten Einheit (p.exe) bzw. einer zusätzlichen Fahrt (p.extra) in einen Logbuch-Eintrag übersetzen */
function lbFromExe(e, w, i, pid){
  const x = e.x || {};
  return {k:'p', day:(e.a && e.a.day) || e.day || null, w, i, n:lbTxt(e.plan || x.n), t:x.t || null, score:e.score != null ? e.score : null, grade:lbTxt(e.grade), verdict:e.verdict || null, ...(e.ivz && !e.ivz.z ? {zf:1} : e.ivh ? {zf:2} : {}), /* F72: 1 = Leistung passte, Zeit fehlte; 2 = kürzer und härter (für den Coach-Satz) */
    ...(e.rm && e.rm.u ? {rm:{u:String(e.rm.u).slice(0, 8), v:+e.rm.v || 0, lob:e.rm.lob ? 1 : 0, ...(e.rm.d ? {d:1} : {})}} : {}),
    msgs:(e.msgs || []).slice(0, 10).map(lbTxt), adj:lbTxt(e.adj), ftp:e.ftp || null, sm:x.m || null, am:e.sec ? Math.round(e.sec / 60) : null, hr:e.hrAvg || null, np:e.np || null,
    mv:x.moved && x.from != null ? x.from : null, vo:x.varOf ? lbTxt(x.varOf) : null, pid:pid || null, at:e.at || Date.now(), px:lbUnit(x)};
}
/* F24: Aufbau der geplanten Einheit kompakt festhalten, damit das Soll-Profil auch nach Planwechseln gezeichnet werden kann */
function lbUnit(x){
  if (!x || !(x.m > 0)) return null; const iv = v => v ? Object.fromEntries(Object.entries(v).filter(([, y]) => typeof y === 'number' || (Array.isArray(y) && y.every(z => typeof z === 'number')))) : undefined;
  const o = {t:x.t || null, m:x.m, lo:x.lo || null, hi:x.hi || null, cad:x.cad ? lbTxt(x.cad).slice(0, 30) : null, n:lbTxt(x.n).slice(0, 80)};
  if (x.iv) o.iv = iv(x.iv); if (x.fin) o.fin = iv(x.fin); if (x.subPrio) o.subPrio = x.subPrio; if (x.t === 'test') o.st = lbTxt(x.st).slice(0, 300);
  if (x.parts) o.parts = x.parts.map(q => ({lbl:lbTxt(q.lbl).slice(0, 20), m:q.m, lo:q.lo || null, hi:q.hi || null, ...(q.iv ? {iv:iv(q.iv)} : {})}));
  return o;
}
function lbFromExtra(e, pid){
  return {k:'x', day:e.day || null, w:e.w != null ? e.w : null, i:e.i != null ? e.i : null, n:lbTxt(e.n), t:null, score:null, grade:'', verdict:null, cls:e.cls || 'z2', ...(e.rm && e.rm.u ? {rm:{u:String(e.rm.u).slice(0, 8), v:+e.rm.v || 0, lob:0}} : {}), /* F51: Schlüssel der Coach-Rückmeldung (z. B. Z1v), Text entsteht bei der Anzeige */
    msgs:(e.msgs || []).slice(0, 10).map(lbTxt), adj:lbTxt(e.adj), prop:e.prop ? lbTxt(e.prop.text) : '', propSt:e.prop ? (e.prop.st || 'open') : '', ftp:(S.p && S.p.ftp) || null, sm:null, am:e.sec ? Math.round(e.sec / 60) : null,
    hr:e.hrAvg || null, np:e.np || null, mv:null, vo:null, pid:pid || null, at:e.at || Date.now(), ...(e.cq === 0 ? {cq:0} : {}), ...(e.z5 ? {z5:1} : {})}; /* F67: Markierungen aus xrMarks */
}
/* Bewertungen aus dem laufenden Plan (immer aktuell) und aus gespeicherten Plänen (nur fehlende) übernehmen */
function lbSync(withLib){
  try {
    S.lb = S.lb && typeof S.lb === 'object' ? S.lb : {};
    const take = (p, pid, over) => { if (!p) return;
      Object.entries(p.exe || {}).forEach(([key, e]) => { if (!e || !e.rid) return; const [w, i] = key.split('-').map(Number); if (!over && S.lb[e.rid] && !S.lb[e.rid].px && e.x) S.lb[e.rid].px = lbUnit(e.x); if (!(over || !S.lb[e.rid])) return;
        const n = lbFromExe(e, w, i, pid), prev = S.lb[e.rid], px = over && p === S.p && w === S.wk && S.plan ? S.plan[i] : null;
        /* Verschiebung und Variante stehen an der Einheit im Wochenplan, nicht in der Bewertung: übernehmen und behalten */
        if (px) { if (px.moved && px.from != null) n.mv = px.from; if (px.varOf) n.vo = lbTxt(px.varOf); }
        if (prev) { if (n.mv == null && prev.mv != null) n.mv = prev.mv; if (!n.vo && prev.vo) n.vo = prev.vo; }
        S.lb[e.rid] = n; });
      Object.values(p.extra || {}).forEach(e => { if (!e || !e.id) return; if (over || !S.lb[e.id]) S.lb[e.id] = lbFromExtra(e, pid); }); };
    if (withLib) { try { const lib = readLib(); Object.values(lib.plans || {}).forEach(pl => { if (pl && pl.snap) take(pl.snap.p, pl.id, false); }); } catch (e) { elog(e); } }
    take(S.p, S.pid, true);
    const ks = Object.keys(S.lb); if (ks.length > LB_MAX) ks.sort((a, b) => (S.lb[a].at || 0) - (S.lb[b].at || 0)).slice(0, ks.length - LB_MAX).forEach(k => { delete S.lb[k]; });
  } catch (e) { elog(e); }
}
/* Fahrten fürs Logbuch: Archiv plus laufende Liste, neueste zuerst */
function lbRides(){
  try { rcArchSync(); } catch (e) { elog(e); }
  const m = new Map();
  (S.arch || []).forEach(a => m.set(a.id, {id:a.id, day:a.d, n:a.n, km:a.km || 0, sec:a.sec || 0, hm:a.hm || 0, tss:a.tss || 0, tssS:a.tssS, hr:a.hr || null, gt:a.gt, gid:a.gid, imp:a.imp ? 1 : 0, ts:a.ts, np:a.np || 0, in:a.in ? 1 : 0, hmDev:a.hmDev ? 1 : 0}));
  (S.man || []).forEach(a => { const o = m.get(a.id) || {}; m.set(a.id, {...o, id:a.id, day:a.day, n:a.n, km:a.km || 0, sec:a.sec || 0, hm:a.hm || 0, tss:a.tss || 0, tssS:a.tssS, np:a.np || 0, hr:a.hrA || a.hrAvg || null, gid:a.gid || o.gid, imp:0, ts:a.ts, in:a.in || o.in ? 1 : 0, hmDev:a.hmDev || o.hmDev ? 1 : 0}); });
  /* F32: TSS aus der einen Rechnung (FTP am Fahrtdatum, Puls, Garmin-Rückfall) */
  m.forEach(a => { const t = rideTss(a); a.tss = t.tss; a.tsr = t; });
  return [...m.values()].filter(a => a.day).sort((a, b) => (b.day + (b.ts || '')).localeCompare(a.day + (a.ts || '')));
}
/* F82: Kann lbRidePage diese Fahrt (auch eine zusammengefasste) zeigen? Ohne den ganzen Aufbau von lbRides */
const lbHat = id => !!id && ((S.man || []).some(a => a.id === id && a.day) || (S.arch || []).some(a => a.id === id && a.d) || !!mfLbGroupRow(id));
const lbKind = id => { const l = S.lb && S.lb[id]; return l ? l.k : ''; };
/* Filter „Geplant“ (Einheiten aus dem Plan, auch Kraft und Mobilität) und „Zusätzlich“ (alles andere, auch Fahrten ohne Zuordnung
   zum Plan, z. B. ältere Garmin-Fahrten). Gilt für Liste und Grafik. */
const lbFOk = (id, f, pid) => { const k = lbKind(id), pl = k === 'p' || k === 's'; if (f === 'c') return k === 'c' && (!pid || !!(S.lb[id] && S.lb[id].pid === pid)); if (f === 'imp') return !pl && !pid; if (f === 'plan' && !pl) return false; if (f === 'x' && pl) return false; return !pid || !!(S.lb[id] && S.lb[id].pid === pid); };
function lbDot(id){
  const l = S.lb && S.lb[id];
  if (!l) return ['#9aa7b8', 'ohne Bewertung'];
  if (l.k === 'x') { const c = XR_CLS[l.cls] || XR_CLS.z2; return [c[1], c[0]]; }
  if (l.k === 'c') return ['#7a8aa0', 'Anfahrt/Pendeln'];
  if (l.score == null) return ['#9aa7b8', l.grade || 'bewertet'];
  return [l.score >= 80 ? '#0a8f6a' : l.score >= 60 ? '#d9a400' : '#c0392b', `${l.score}/100`];
}
/* Montag der Kalenderwoche eines Datums */
const lbMon = ds => { const d = new Date(ds + 'T12:00:00'), k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return lstr(d); };
function lbPlans(){
  const names = {}; try { const lib = readLib(); Object.values(lib.plans || {}).forEach(pl => { if (pl && pl.id) names[pl.id] = pl.name || 'Plan'; }); } catch (e) { elog(e); }
  if (S.pid) names[S.pid] = S.pname || names[S.pid] || 'Aktueller Plan';
  const used = new Set(Object.values(S.lb || {}).map(l => l.pid).filter(Boolean));
  return [...used].map(id => [id, names[id] || 'Früherer Plan']);
}
function lbPage(){
  lbSync(true);
  /* F11: Kraft-, Mobilitäts- und Stabilitätseinheiten (Sequenz) stehen als geplante Einheiten mit im Logbuch */
  const SS = Object.entries(S.lb || {}).filter(([, l]) => l && l.k === 's' && l.day).map(([id, l]) => ({id, day:l.day, n:l.n, km:0, sec:l.sec || 0, hm:0, sq:1, ts:'T99'}));
  let L = lbRides().concat(SS).sort((a, b) => (b.day + (b.ts || '')).localeCompare(a.day + (a.ts || '')));
  /* F30: zusammengeführte Fahrten als ein Eintrag (zählt als eine Fahrt) */
  try { L = mfLbFold(L); } catch (e) { elog(e); }
  const pl = lbPlans(); if (lbPid && !pl.some(q => q[0] === lbPid)) lbPid = ''; /* Plan nicht mehr im Logbuch (z. B. Sicherung geladen): nicht unsichtbar weiterfiltern */
  L = L.filter(a => lbFOk(a.id, lbF, lbPid) && (lbF !== 'imp' || a.imp));
  /* F18: Balken angetippt → nur diese Woche bzw. diesen Monat */
  if (lbCh.sel) L = L.filter(a => lbPerKey(lbCh.mode, a.day) === lbCh.sel);
  if (!lbCh.roll) L = L.filter(a => !a.in);
  const L0 = L; /* F64: Suchfeld, Jahr und Monat (36a-logbuch-filter.js) filtern nur die Liste */
  /* F67: Art-Auswahl als Segmentleiste (gleich breite Felder wie in der Grafik), Plan-Auswahl volle Breite darunter */
  const chip = (k, l) => `<button class="${lbF === k ? 'on' : ''}" style="min-height:44px" aria-pressed="${lbF === k}" onclick="lbF='${ja(k)}';render()">${l}</button>`;
  const sel = pl.length > 1 || lbPid ? `<select class="inp lbf-sel mt-2" aria-label="Nach Plan filtern" onchange="lbPid=this.value;render()"><option value="">Alle Pläne</option>${pl.map(([id, n]) => `<option value="${esc(id)}"${lbPid === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` : '';
  const arts = [['all', 'Alle'], ['plan', 'Geplant'], ['x', 'Zusätzlich'], ...(mfLbAny() || lbF === 'c' ? [['c', 'Pendeln']] : []), ...((S.arch || []).some(a => a.imp) || lbF === 'imp' ? [['imp', 'Importiert']] : [])];
  const artH = `<div class="lbc-pill lbf-art${arts.length > 4 ? ' lbf-art5' : ''}" data-ind="art" role="group" aria-label="Art der Einträge">${lbcIndH()}${arts.map(([k, l]) => chip(k, l)).join('')}</div>${sel}`;
  /* Leer ist das Logbuch nur ganz ohne Einträge: dann ohne Filter und Grafik, mit den nächsten Schritten. Sonst ist ein Filter der Grund,
     dann bleiben Filter und Grafik (Balkenauswahl, Rolle) immer sichtbar, damit sich jeder zurücksetzen lässt. */
  if (!lbRides().length && !SS.length) return lbHintUi() + `<section class="panel lbc-card p-4" id="lb-leer"><p class="text-sm" style="color:var(--mute)">Noch keine Fahrten. ${gmMode() ? 'Deine Fahrten erscheinen hier mit ihrer Bewertung.' : 'Lade Fahrten hoch oder verbinde Garmin, dann erscheinen sie hier mit ihrer Bewertung.'}</p><div class="mt-3 flex flex-wrap gap-2"><button class="btn" style="min-height:44px" onclick="dykSet('rides','up')">Fahrt hochladen</button>${gmMode() ? '' : `<button class="ghost" style="min-height:44px" onclick="goPg('set-gm')">Garmin verbinden</button>`}</div></section>`;
  if (!L.length) return lbHintUi() + lbChart() + `<section class="panel lbc-card mt-3 p-4">${artH}${lbRides().length ? lbfUi([], [], lbRides()) : ''}<p class="mt-3 text-sm" style="color:var(--mute)">Keine Fahrten für diesen Filter.</p></section>`;
  const head = g => { const R = g.l.filter(a => !a.sq), nS = g.l.length - R.length, s = R.reduce((o, a) => ({km:o.km + a.km, sec:o.sec + a.sec, hm:o.hm + a.hm, tss:o.tss + (a.tss || 0)}), {km:0, sec:0, hm:0, tss:0}), e = new Date(g.mo + 'T12:00:00'); e.setDate(e.getDate() + 6);
    return `<div class="flex items-baseline gap-2 px-1 pt-3 text-xs" style="color:var(--mute)"><span class="eyebrow">Woche ab ${fmt(g.mo)}</span><span class="flex-1 text-right">${R.length ? `<span>${R.length} ${R.length === 1 ? 'Fahrt' : 'Fahrten'} · ${Math.round(s.km).toLocaleString('de-DE')} km · ${mm(Math.round(s.sec / 60))} · ${Math.round(s.hm).toLocaleString('de-DE')} hm${s.tss ? ` · TSS ${Math.round(s.tss)}` : ''}</span>` : ''}${R.length && nS ? ' · ' : ''}${nS ? `<span>${nS} ${nS === 1 ? 'Übungseinheit' : 'Übungseinheiten'}</span>` : ''}</span></div>`; };
  const srow = a => { const l = S.lb[a.id], dt = new Date(a.day + 'T12:00:00'), wdn = SD[(dt.getDay() + 6) % 7];
    return `<div class="panel flex w-full items-center gap-3 p-3" style="min-height:44px"><span class="h-3 w-3 shrink-0 rounded-full" style="background:${l.part ? '#d9a400' : '#0a8f6a'}" aria-hidden="true"></span><span class="w-12 shrink-0 text-xs" style="color:var(--mute)">${wdn} ${fmt(a.day).slice(0, 6)}</span><span class="min-w-0 flex-1"><span class="block truncate font-semibold" data-noi18n>${esc(l.n)}</span><span class="block text-xs" style="color:var(--mute)">${rzLbMark(a.id, l)}${l.part ? 'Teilweise erledigt' : 'Erledigt'} · ${mm(Math.max(1, Math.round((l.sec || 0) / 60)))} · ${l.nEx} von ${l.nTot} Übungen</span></span></div>`; };
  /* F67: fl = flache Liste (andere Sortierung als „Neueste“): Datum mit Jahr in der Zeile */
  const row = (a, fl) => { const l = S.lb && S.lb[a.id], d = lbDot(a.id), dt = new Date(a.day + 'T12:00:00'), wdn = SD[(dt.getDay() + 6) % 7];
    const nm = (l && l.k === 'p' ? `<span data-noi18n>${esc(l.n)}</span>` : l && l.k === 'x' ? 'Zusätzliche Fahrt' : l && l.k === 'c' ? `${ic('commute', 16)} Anfahrt/Pendeln` : `<span data-noi18n>${esc(a.n || 'Fahrt')}</span>`) + (a.grp ? ` <span class="text-xs font-normal" style="color:var(--mute)">${ic('link', 14)} ${a.grp.length} Abschnitte</span>` : '');
    return `<button class="panel flex w-full items-center gap-3 p-3 text-left" style="min-height:44px" onclick="lbOpenRide('${ja(a.id)}')"><span class="h-3 w-3 shrink-0 rounded-full" style="background:${esc(d[0])}" title="${esc(d[1])}" aria-hidden="true"></span><span class="w-12 shrink-0 text-xs" style="color:var(--mute)">${wdn} ${fmt(a.day).slice(0, 6)}${fl ? `<br>${esc(String(a.day).slice(0, 4))}` : ''}</span><span class="min-w-0 flex-1"><span class="block truncate font-semibold">${nm}</span><span class="block text-xs" style="color:var(--mute)">${rzLbMark(a.id, {day:a.day})}${a.imp ? `<span style="color:var(--teal)">${ic('down', 13)} importiert · </span>` : ''}${blRideLine(a)}${a.tss ? ` · TSS ${a.tss}${a.tsr && a.tsr.src !== 'power' ? ' (geschätzt)' : ''}${a.tsr && a.tsr.IF ? ` · IF ${String(a.tsr.IF.toFixed(2)).replace('.', ',')}` : ''}` : ''}${l && l.k === 'p' && l.score != null ? ` · ${l.score}/100` : ''}${l && l.mv != null ? ` · verschoben von ${SD[l.mv]}` : ''}${l && l.vo ? ' · Variante' : ''}</span></span><span style="color:var(--mute)">${ic('chevR', 18)}</span></button>`; };
  const list = (X, fl) => { if (fl) return X.map(a => a.sq ? srow(a) : row(a, 1)).join(''); const groups = []; X.forEach(a => { const mo = lbMon(a.day), g = groups[groups.length - 1]; if (g && g.mo === mo) g.l.push(a); else groups.push({mo, l:[a]}); });
    return groups.map(g => head(g) + g.l.map(a => a.sq ? srow(a) : row(a)).join('')).join(''); };
  lbfMemo = {L0, list}; L = lbfApply(L0);
  return lbHintUi() + lbChart() + `<section class="panel lbc-card mt-3 p-4">${artH}${lbfUi(L0, L)}</section>
    <div class="space-y-2" id="lbf-list">${lbfListH(L)}</div>`;
}
/* B7: „Fahrten ansehen“ (Wusstest du schon?): die neueste bewertete Fahrt direkt in der Detailansicht, sonst das Logbuch
   mit Hinweis. Bewertet heißt: Eintrag in S.lb als geplante (p) oder zusätzliche (x) Fahrt. */
var lbHint = ''; /* var: goPg (18-navigation.js) setzt es zurück */
function lbLatestRated(){ lbSync(true); const r = lbRides().find(a => S.lb && S.lb[a.id] && (S.lb[a.id].k === 'p' || S.lb[a.id].k === 'x')); return r ? r.id : null; }
function dykRides(){ const id = lbLatestRated(); if (id) { lbHint = ''; return lbOpenRide(id); } lbHint = 'Noch keine bewertete Fahrt – nach deiner nächsten Fahrt findest du die Auswertung hier.'; goPg('logbook'); }
const lbHintUi = () => lbHint ? `<p class="mb-3 p-3 text-sm" role="status" style="border:1px solid var(--line);border-left:3px solid var(--teal)">${esc(lbHint)}</p>` : '';
/* Detailansicht einer Fahrt (aus Logbuch und Woche) */
function lbOpenRide(id){ nvMerk(); lbSync(false); lbSel = id; try { xrSeen(id); } catch (e) { elog(e); } goPg('lb-ride'); }
function lbRidePage(){
  const id = lbSel, a = lbRides().find(r => r.id === id) || (typeof mfLbGroupRow === 'function' ? mfLbGroupRow(id) : null), l = (S.lb || {})[id];
  if (!a && !l) return `<section class="panel p-4"><p class="text-sm">Diese Fahrt ist nicht mehr gespeichert.</p></section>`;
  const r = a || {day:l.day, km:0, sec:(l.am || 0) * 60, hm:0, tss:0, np:l.np};
  const live = (S.p && S.p.extra && S.p.extra[id]) || Object.values((S.p && S.p.exe) || {}).find(e => e && e.rid === id) || null;
  const hr = r.hr || (l && l.hr), np = r.np || (l && l.np), kmh = r.sec > 0 ? r.km / (r.sec / 3600) : 0, dt = new Date(r.day + 'T12:00:00');
  const cell = (k, v, go, zu) => go ? `<button class="nv-k nv-o p-2.5" style="background:var(--tint);border:1px solid var(--line)" title="${zu}" onclick="goPg('${ja(go)}')"><span class="nv-p block text-xs" style="color:var(--mute)">${k}</span><span class="block font-semibold">${v}</span></button>`
    : `<div class="p-2.5" style="background:var(--tint);border:1px solid var(--line)"><div class="text-xs" style="color:var(--mute)">${k}</div><div class="font-semibold">${v}</div></div>`; /* F82: mit go öffnet die Kachel die passende Auswertung */
  const grid = [cell('Datum', `${DAYS[(dt.getDay() + 6) % 7]}, ${fmt(r.day)}`), cell('Dauer', mm(Math.round(r.sec / 60))), cell('Distanz', `${f1(r.km)} km`), cell('Höhenmeter', `${Math.round(r.hm || 0).toLocaleString('de-DE')} hm`),
    kmh ? cell('Schnitt', `${f1(kmh)} km/h`) : '', hr ? cell('Puls Ø', `${Math.round(hr)} bpm`) : '', np ? cell('Leistung (NP)', `${Math.round(np)} W`, 'sprof', 'Leistungsprofil öffnen') : '', ...(() => { const t = r.tsr || (typeof rideTss === 'function' ? rideTss(r) : null); if (!t) return [r.tss ? cell('Belastung', `TSS ${Math.round(r.tss)}`, 'sform', 'Formkurve öffnen') : ''];
      return [cell('Belastung', t.tss ? `TSS ${t.tss}<span class="block text-xs font-normal" style="color:var(--mute)" data-noi18n>${esc(tssSrcTxt(t.src))}</span>` : `–<span class="block text-xs font-normal" style="color:var(--mute)" data-noi18n>${esc(tssSrcTxt('none'))}</span>`, t.tss && 'sform', 'Formkurve öffnen'), t.IF ? cell('IF', String(t.IF.toFixed(2)).replace('.', ',')) : '', t.ftp ? cell('FTP verwendet', `${t.ftp} W${t.ftpEst ? '<span class="block text-xs font-normal" style="color:var(--mute)">geschätzt (vor deinem FTP-Verlauf)</span>' : ''}`, 'sperf', 'Leistung öffnen') : '']; })(), r.imp ? cell('Herkunft', 'Garmin, importiert') : ''].join('');
  const hints = [];
  if (l && l.mv != null) hints.push(`Verschoben von ${DAYS[l.mv]}.`);
  if (l && l.vo) hints.push(`Variante von „${esc(l.vo)}“: gleicher Trainingsreiz, Belastung innerhalb von ±10 %. Die Intervalle wurden gegen die gefahrene Variante geprüft.`);
  const lx = S.p && S.p.extra && S.p.extra[id];
  { const rm = typeof coFahrtLb === 'function' ? coFahrtLb(id, l, live) : ''; if (rm) hints.unshift(rm); } /* F51: Rückmeldung des Coachs bleibt an der Fahrt */
  if (l && l.adj && !l.prop) hints.push(`<b>Auswirkung auf den Plan:</b> ${l.adj}`);
  if (lx && lx.prop && typeof paUi === 'function') hints.push(paUi(lx));
  else if (l && l.prop) hints.push(`<b>${l.propSt === 'ok' ? 'Umgesetzte Plananpassung' : l.propSt === 'no' ? 'Abgelehnter Vorschlag' : l.propSt === 'undone' ? 'Zurückgenommene Plananpassung' : 'Vorgeschlagene Plananpassung'}:</b> ${l.prop}`);
  const soll = l && l.k === 'p' ? `<div class="mt-3 p-3" style="border:1px solid var(--line)"><p class="eyebrow">Soll und Ist</p><p class="mt-1 text-sm">Geplant: <b data-noi18n>${esc(l.n)}</b>${l.sm ? `, ${mm(l.sm)}` : ''}${l.ftp ? ` (FTP damals ${l.ftp} W)` : ''}</p><p class="text-sm">Gefahren: ${mm(Math.round(r.sec / 60))}${np ? `, ${Math.round(np)} W normalisiert` : ''}</p></div>` : '';
  const ev = l ? `<div class="mt-3"><p class="eyebrow">${l.k === 'x' ? 'Zusätzliche Fahrt' : 'Bewertung'}</p>${l.k === 'p' && l.score != null ? `<p class="mt-1 text-2xl font-semibold">${l.score}/100 <span class="text-base font-normal">${esc(l.grade || '')}</span></p>` : l.k === 'x' ? `<p class="mt-1 font-semibold">${(XR_CLS[l.cls] || XR_CLS.z2)[0]}</p>` : ''}<div class="mt-2 space-y-2 text-sm">${(l.msgs || []).map(m => `<p>${m}</p>`).join('')}</div></div>` : `${fnKlein('Für diese Fahrt gibt es keine Bewertung, zum Beispiel weil sie vor dem Planstart lag.')}`;
  const chart = live && typeof vzRide === 'function' && (live.ser || live.zp || live.zh) ? `<div class="mt-3">${vzRide(live)}</div>` : '';
  /* F24: Soll-Profil mit gefahrener Leistung (FTP von damals), zusätzliche Fahrten: Leistung nach Zonen. F25: Höhenprofil und Strecke */
  const trk = typeof trkBlock === 'function' ? trkBlock(id, a) : '', tr = typeof trkC !== 'undefined' && trkC[id] && trkC[id] !== 'busy' ? trkC[id] : null;
  const ser = live && live.ser && live.ser.p ? {b:live.ser.b, p:live.ser.p} : tr && tr.pw ? tr.pw : null, ftp0 = (l && l.ftp) || (live && live.ftp) || (S.p && S.p.ftp) || 0;
  const prof = typeof wkSvg === 'function' ? (l && l.k === 'p' && l.px ? `<div class="mt-3"><p class="eyebrow">${wkL('Ablauf: Soll und Ist', 'Structure: planned and ridden')}</p>${wkSvg(l.px, {ftp:ftp0, act:ser, h:124})}</div>` : ser && ftp0 ? `<div class="mt-3">${wkActSvg(ser, ftp0)}</div>` : '') : '';
  return `<section class="panel p-4"><p class="hd text-xl font-semibold" data-noi18n>${esc((a && a.n) || (l && l.n) || 'Fahrt')}</p><div class="mt-3 grid grid-cols-2 gap-2">${grid}</div>${a && a.grp ? mfLbSections(id) : ''}${typeof mfRideBlock === 'function' ? mfRideBlock(id) : ''}${a && a.grp ? '' : typeof mmRideBlock === 'function' ? mmRideBlock(id) : ''}${soll}${prof}${hints.length ? `<div class="mt-3 space-y-1 text-sm">${hints.map(h => `<div>${h}</div>`).join('')}</div>` : ''}${ev}${typeof coDaNzFeld === 'function' ? coDaNzFeld(r.day) : ''}${chart}${trk}</section>`;
}
/* Bewertungen sofort festhalten, sobald sie entstehen */
{ const _w = fn => function(){ const r = fn.apply(this, arguments); try { lbSync(false); } catch (e) { elog(e); } return r; };
  exeStore = _w(exeStore); exeExtra = _w(exeExtra); }
/* ---------- F18: Verlaufsgrafik im Logbuch (Kilometer, Zeit oder Höhenmeter je Woche bzw. Monat) ----------
   Woche = ISO-Woche Montag bis Sonntag (lbMon), Monat = Kalendermonat; gezählt wird nach dem Kalenderdatum der Fahrt
   (day, lokale Zeit), deshalb ohne Einfluss von Zeitumstellung und Jahreswechsel. Gezählt werden alle Fahrten im
   Logbuch (geplante und zusätzliche); Rolle/Indoor optional, Kraft und Mobilität nur bei der Zeit und nur mit
   „Alle Einheiten“. Zwölf Perioden je Ansicht, Pfeile oder Wischen blättern zurück. Antippen eines Balkens filtert die
   Liste darunter. Für Screenreader steht dieselbe Reihe als Tabelle bereit. */
var lbCh = {mode:'w', met:'km', off:0, sel:null, roll:true, all:false, yoy:false};
const lbPerKey = (mode, day) => mode === 'm' || mode === 'a' ? day.slice(0, 7) : lbMon(day);
/* Perioden einer Ansicht: 12 Schlüssel, neueste zuletzt; off = wie viele Zwölferblöcke zurück */
function lbPeriods(mode, off, today){
  const t = today || iso(0), out = [];
  /* F32: „Alles“ = jeder Monat ab der ersten Fahrt (mindestens 12) */
  if (mode === 'a') { let f = t.slice(0, 7); lbRides().forEach(a => { if (a.day && a.day.slice(0, 7) < f) f = a.day.slice(0, 7); }); const d = dOnly(t.slice(0, 7) + '-01'); d.setMonth(d.getMonth() - 11); if (f < lstr(d).slice(0, 7)) { const q = dOnly(f + '-01'); while (lstr(q).slice(0, 7) <= t.slice(0, 7)) { out.push(lstr(q).slice(0, 7)); q.setMonth(q.getMonth() + 1); } return out; } return lbPeriods('m', 0, t); }
  if (mode === 'm') { const d = dOnly(t.slice(0, 7) + '-01'); d.setMonth(d.getMonth() - off * 12 - 11); for (let k = 0; k < 12; k++) { out.push(lstr(d).slice(0, 7)); d.setMonth(d.getMonth() + 1); } }
  else { const m0 = lbMon(t); for (let k = 11; k >= 0; k--) out.push(addD(m0, -7 * (off * 12 + k))); }
  return out;
}
const lbPrevYear = (mode, key) => mode !== 'w' ? (+key.slice(0, 4) - 1) + key.slice(4) : addD(key, -364);
/* Summen je Periode: {key: {km, sec, hm, n}} */
function lbSums(mode, o){
  o = o || lbCh; const f = o.f != null ? o.f : o === lbCh ? lbF : 'all', pid = o.pid != null ? o.pid : o === lbCh ? lbPid : '', S0 = {}, add = (k, km, sec, hm, t) => { const x = S0[k] || (S0[k] = {km:0, sec:0, hm:0, n:0, tss:0, est:0}); x.km += km || 0; x.sec += sec || 0; x.hm += hm || 0; x.n++; x.tss = (x.tss || 0) + (t ? t.tss : 0); if (t && t.src !== 'power') x.est = (x.est || 0) + 1; };
  (typeof mfLbFold === 'function' ? lbRides() : lbRides()).forEach(a => { if (!a.day || (!o.roll && a.in) || !lbFOk(a.id, f, pid) || (f === 'imp' && !a.imp)) return; add(lbPerKey(mode, a.day), a.km, a.sec, a.hm, a.tsr); });
  if (o.all) Object.entries(S.lb || {}).forEach(([id, l]) => { if (l && l.k === 's' && l.day && l.sec > 0 && lbFOk(id, f, pid)) { const k = lbPerKey(mode, l.day), x = S0[k] || (S0[k] = {km:0, sec:0, hm:0, n:0, tss:0, est:0}); x.sec += l.sec; } });
  return S0;
}
/* Bezeichnung und Format je Kennzahl; Sprache beim Aufruf (wkL), weil die Texte in Bereichen mit data-noi18n stehen */
const LB_MET = {km:['Distanz', v => Math.round(v.km), v => `${Math.round(v).toLocaleString(wkL('de-DE', 'en-GB'))} km`, 'Distance'], h:['Zeit', v => v.sec / 3600, v => hStd(Math.round(v * 4) / 4) + wkL(' Std.', ' h'), 'Time'], hm:['Höhenmeter', v => Math.round(v.hm), v => `${Math.round(v).toLocaleString(wkL('de-DE', 'en-GB'))} ${wkL('hm', 'm')}`, 'Climbing'], tss:['TSS', v => Math.round(v.tss || 0), v => `${Math.round(v).toLocaleString(wkL('de-DE', 'en-GB'))} TSS`, 'TSS']};
const lbPerLbl = (mode, key, long) => { const MO = lang() === 'en' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  if (mode === 'm') { const m = +key.slice(5, 7) - 1; return long ? `${MO[m]} ${key.slice(0, 4)}` : MO[m]; }
  const e = addD(key, 6); return long ? `${fmt(key).slice(0, 6)}–${fmt(e)}` : fmt(key).slice(0, 6); };
function lbSet(k, v){ if (k === 'mode') { lbCh.mode = v; lbCh.off = 0; lbCh.sel = null; } else if (k === 'off') { lbCh.off = Math.max(0, Math.min(20, lbCh.off + v)); } else if (k === 'sel') lbCh.sel = lbCh.sel === v ? null : v; else lbCh[k] = v; render(); }
let lbSwX = null;
function lbSwS(e){ lbSwX = e.touches && e.touches[0] ? e.touches[0].clientX : null; }
function lbSwE(e){ const t = e.changedTouches && e.changedTouches[0]; if (lbSwX == null || !t) return; const dx = t.clientX - lbSwX; lbSwX = null; if (Math.abs(dx) > 45) lbSet('off', dx > 0 ? 1 : -1); }
/* F32: geplanter TSS einer Woche bzw. eines Monats im laufenden Plan (null außerhalb des Plans). Laufende Woche aus S.plan, sonst genWeek. */
const lbPlC = {};
function lbPlanTss(mode, key){
  const p = S.p; if (!p || !p.start || S.step !== 0) return null; let end; try { end = endOf(p); } catch (e) { return null; }
  const days = []; if (mode === 'w') for (let k = 0; k < 7; k++) days.push(addD(key, k)); else { const d = dOnly(key + '-01'); while (lstr(d).slice(0, 7) === key) { days.push(lstr(d)); d.setDate(d.getDate() + 1); } }
  const ck = (S.pid || '') + '|' + p.start + '|' + end + '|' + JSON.stringify(S.plan || []).length; if (lbPlC.k !== ck) { for (const z in lbPlC) delete lbPlC[z]; lbPlC.k = ck; }
  let t = 0, any = false, sw = typeof strWeek !== 'undefined' ? strWeek : null;
  days.forEach(ds => { if (ds < p.start || ds > end) return; const n = Math.round((dOnly(ds) - dOnly(p.start)) / 864e5), w = Math.floor(n / 7) + 1, i = n % 7; any = true;
    let wk = w === S.wk && S.plan ? S.plan : lbPlC[w]; if (!wk) { try { wk = lbPlC[w] = genWeek(p, w); } catch (e) { wk = lbPlC[w] = []; } }
    const x = wk[i]; if (x && x.m > 0) { try { t += tss(x); } catch (e) { elog(e); } } });
  try { if (sw !== null) strWeek = sw; } catch (e) { elog(e); }
  return any ? Math.round(t) : null;
}
function lbChart(){
  const o = lbCh, keys = lbPeriods(o.mode, o.off), sums = lbSums(o.mode, o), M = LB_MET[o.met], val = k => M[1](sums[k] || {km:0, sec:0, hm:0}), V = keys.map(val);
  const prev = o.yoy && o.mode !== 'a' ? keys.map(k => val(lbPrevYear(o.mode, k))) : null, cur = lbPerKey(o.mode, iso(0)), wm = o.mode !== 'w', isT = o.met === 'tss';
  /* F32: geplanter TSS je Periode (Umriss hinter dem Ist-Balken) und Sprung-Hinweis (Woche mehr als 30 % über dem Schnitt der 4 Wochen davor, Richtwert) */
  const PL = isT ? keys.map(k => lbPlanTss(o.mode, k)) : null;
  const jump = isT && o.mode === 'w' ? keys.map((k, i) => { const pv = [1, 2, 3, 4].map(j => val(addD(k, -7 * j))), nz = pv.filter(v => v > 0).length, a4 = pv.reduce((q, v) => q + v, 0) / 4; return nz >= 2 && a4 > 0 && V[i] > a4 * 1.3 && V[i] - a4 >= 30 ? Math.round((V[i] / a4 - 1) * 100) : 0; }) : null;
  /* Durchschnitt ab der ersten Periode mit Daten (leere Zeit vor der ersten Fahrt zählt nicht mit) */
  const first = Object.keys(sums).sort()[0], from = Math.max(0, keys.findIndex(k => first && k >= first)), Va = first && first <= keys[keys.length - 1] ? V.slice(from) : V, avg = Va.reduce((q, v) => q + v, 0) / Math.max(1, Va.length);
  /* Grafik über die volle Breite, Achse links mit runden Werten, Schrift größer als bei den übrigen Verlaufsgrafiken */
  const top0 = Math.max(1, ...V, ...(prev || [0]), ...(PL || [0]).map(v => v || 0)), st0 = top0 / 3, mg = Math.pow(10, Math.floor(Math.log10(st0))), stp = [1, 2, 2.5, 5, 10].map(f => f * mg).find(f => f >= st0) || 10 * mg;
  const mx = Math.max(stp * Math.ceil(top0 * 1.08 / stp), stp), W = 340, H = 200, L = 34, R = 4, T = 16, B = 24, bw = (W - L - R) / keys.length, Y = v => T + (H - T - B) * (1 - v / mx);
  const tk = v => o.met === 'h' ? `${Math.round(v * 10) / 10} h`.replace('.', wkL(',', '.')) : Math.round(v).toLocaleString(wkL('de-DE', 'en-GB'));
  const grid = []; for (let v = stp; v <= mx + 1e-9; v += stp) grid.push(`<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="lbc-gl"/><text x="${L - 4}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="tx">${esc(tk(v))}</text>`);
  const sk = o.sel || cur, sv = sums[sk] || {km:0, sec:0, hm:0, n:0, tss:0, est:0}, isCur = sk === cur, si = keys.indexOf(sk);
  const perT = isCur ? wkL(wm ? 'Dieser Monat' : 'Diese Woche', wm ? 'This month' : 'This week') : lbPerLbl(o.mode, sk, true), lc = wkL('de-DE', 'en-GB');
  const head = isT ? `${perT}: ${Math.round(sv.tss || 0).toLocaleString(lc)} TSS`
    : `${perT}: ${Math.round(sv.km).toLocaleString(lc)} km · ${hm2(Math.round(sv.sec / 60))} h · ${Math.round(sv.hm).toLocaleString(lc)} ${wkL('Hm', 'm climbing')}`;
  /* F67 (Vorschlag A): Kopf mit Zeitraum und Umschalter Woche/Monat/Alles, darunter vier Kacheln km · h · hm · TSS; ein Tipp auf eine
     Kachel wählt die Kennzahl der Grafik (lbCh.met). Die gewählte Kachel zeigt den Vergleich zum Schnitt der angezeigten Perioden.
     Der ganze Satz steht für Vorlesehilfen im aria-live-Bereich. */
  const loc = wkL('de-DE', 'en-GB'), cv = val(sk), dv = avg > 0 ? Math.round((cv - avg) / avg * 100) : null;
  const TL = [['km', Math.round(sv.km).toLocaleString(loc), 'km', wkL('Distanz', 'Distance')], ['h', hm2(Math.round(sv.sec / 60)), 'h', wkL('Zeit', 'Time')], ['hm', Math.round(sv.hm).toLocaleString(loc), wkL('hm', 'm'), wkL('Höhenmeter', 'Climbing')], ['tss', Math.round(sv.tss || 0).toLocaleString(loc), 'TSS', wkL('Belastung', 'Load')]];
  const tile = ([k, v, u, l]) => { const on = o.met === k, sub = on && dv != null ? `${dv >= 0 ? '+' : '−'}${Math.abs(dv)} % ${wkL('zum Schnitt', 'vs average')}` : l;
    return `<button type="button" class="lbc-k${on ? ' on' : ''}" aria-pressed="${on}" onclick="lbSet('met','${k}')"><span class="lbc-kv">${esc(v)}<small>${esc(u)}</small></span><span class="lbc-ks">${esc(sub)}</span></button>`; };
  const pill = `<div class="lbc-pill lbc-seg" data-ind="mode" role="group" aria-label="${wkL('Zeitraum', 'Period')}">${lbcIndH()}${[['w', wkL('Woche', 'Week')], ['m', wkL('Monat', 'Month')], ['a', wkL('Alles', 'All')]].map(([v, l]) => `<button type="button" class="${o.mode === v ? 'on' : ''}" aria-pressed="${o.mode === v}" onclick="lbSet('mode','${v}')">${l}</button>`).join('')}</div>`;
  const headH = `<div class="lbc-top" data-noi18n><p class="lbc-per">${esc(perT)}</p>${pill}</div><p class="sr-only" aria-live="polite" data-noi18n>${esc(head)}</p><div class="lbc-kpi" data-noi18n>${TL.map(tile).join('')}</div>`;
  const tInfo = isT ? `<p class="mt-1 text-sm" data-noi18n>${[PL && si >= 0 && PL[si] != null ? wkL(`geplant ${PL[si]} TSS`, `planned ${PL[si]} TSS`) : '', wkL(`${sv.n || 0} ${sv.n === 1 ? 'Fahrt' : 'Fahrten'}`, `${sv.n || 0} ${sv.n === 1 ? 'ride' : 'rides'}`), sv.est ? wkL(`${sv.est} davon geschätzt`, `${sv.est} of them estimated`) : ''].filter(Boolean).join(' · ')}${jump && si >= 0 && jump[si] ? `<br><span style="color:#9a6a00">${wkL(`Deutlich mehr als zuletzt: +${jump[si]} % zum Schnitt der 4 Wochen davor.`, `Clearly more than recently: +${jump[si]} % vs the average of the 4 weeks before.`)}</span>` : ''}</p>` : '';
  /* Aufbau-Effekt (hsAnimAb): bei jedem Aufruf der Seite und beim Wechsel von Zeitraum, Kennzahl oder Vorjahr (eigene id je Ansicht),
     nicht beim Antippen eines Balkens; die Balken wachsen von links nach rechts (--b) */
  const aId = `lbc-${o.mode}-${o.met}-${o.off}${prev ? '-v' : ''}`, an = hsAnimAb(aId), gb = i => ` style="--b:${Math.round(i * 500 / keys.length)}ms"`;
  const lstep = o.mode === 'a' ? Math.max(1, Math.ceil(keys.length / 12)) : 1;
  const bars = keys.map((k, i) => { const x = L + i * bw, y = Y(V[i]), on = k === sk, py = prev ? Y(prev[i]) : 0, cx = x + bw * (prev ? .52 : .14), cw = bw * (prev ? .38 : .72);
    const pl = PL && PL[i] > 0 ? `<rect x="${(cx - .5).toFixed(1)}" y="${Y(PL[i]).toFixed(1)}" width="${(cw + 1).toFixed(1)}" height="${(H - B - Y(PL[i])).toFixed(1)}" class="lbc-plan"${gb(i)}/>` : '', jm = jump && jump[i] ? `<path d="M${(cx + cw / 2 - 4).toFixed(1)},${(y - 3).toFixed(1)}l4,-6l4,6z" class="lbc-jump"/>` : '';
    return `${pl}${prev ? `<rect x="${(x + bw * .1).toFixed(1)}" y="${py.toFixed(1)}" width="${(bw * .38).toFixed(1)}" height="${Math.max(prev[i] > 0 ? 1.5 : 0, H - B - py).toFixed(1)}" class="lbc-prev"${gb(i)}/>` : ''}${jm}<rect x="${cx.toFixed(1)}" y="${y.toFixed(1)}" width="${cw.toFixed(1)}" height="${Math.max(V[i] > 0 ? 1.5 : 0, H - B - y).toFixed(1)}" class="${on ? 'lbc-on' : 'lbc-bar'}" data-k="${esc(k)}"${gb(i)}/>
      ${on && V[i] > 0 ? `<text x="${(prev ? x + bw / 2 : cx + cw / 2).toFixed(1)}" y="${(Math.min(y, prev ? py : y, PL && PL[i] > 0 ? Y(PL[i]) : y) - 4).toFixed(1)}" text-anchor="middle" class="tx lbc-val">${esc(tk(V[i]))}</text>` : ''}<rect x="${x.toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H}" fill="transparent" style="cursor:pointer" onclick="lbSet('sel','${ja(k)}')"/>${(o.mode === 'a' ? (keys.length - 1 - i) % lstep === 0 : i % (wm ? 1 : 2) === (wm ? 0 : 1)) || on ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 7}" text-anchor="middle" class="tx"${on ? ' font-weight="700"' : ''}>${esc(lbPerLbl(o.mode, k))}</text>` : ''}`; }).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="pchart lbc${an >= 0 ? ' lbc-anim' : ''}" id="${aId}"${an > 0 ? ` style="--hsv:-${Math.round(an)}ms"` : ''} aria-hidden="true" ontouchstart="lbSwS(event)" ontouchend="lbSwE(event)">${prev ? '<defs><pattern id="lbc-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" class="lbc-hb"/><rect width="1.3" height="5" class="lbc-hs"/></pattern></defs>' : ''}${grid.join('')}${bars}<line x1="${L}" x2="${W - R}" y1="${Y(avg).toFixed(1)}" y2="${Y(avg).toFixed(1)}" class="lbc-avg"/><line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" class="gl0"/></svg>`;
  const mL = wkL(M[0], M[3]), pT = wm ? wkL('Monat', 'Month') : wkL('Woche', 'Week');
  const tbl = `<div class="sr-only" data-noi18n><table><caption>${esc(mL)} ${wm ? wkL('je Monat', 'per month') : wkL('je Woche', 'per week')}</caption><thead><tr><th>${pT}</th><th>${esc(mL)}</th>${prev ? `<th>${wkL('Vorjahr', 'Previous year')}</th>` : ''}${PL ? `<th>${wkL('Geplant', 'Planned')}</th>` : ''}</tr></thead><tbody>${keys.map((k, i) => `<tr><td>${esc(lbPerLbl(o.mode, k, true))}</td><td>${esc(M[2](V[i]))}${jump && jump[i] ? wkL(', deutlich mehr als zuletzt', ', clearly more than recently') : ''}</td>${prev ? `<td>${esc(M[2](prev[i]))}</td>` : ''}${PL ? `<td>${PL[i] != null ? esc(M[2](PL[i])) : '–'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  const tog = (k, l) => lbcTg(l, !!o[k], `lbSet('${k}',${o[k] ? 'false' : 'true'})`);
  const arrow = (d, l, t, dis) => `<button type="button" class="lbc-nav"${dis ? ' disabled' : ''} onclick="lbSet('off',${d})">${d > 0 ? ic('chevL', 14) : ''}<span class="sr-only" data-noi18n>${d > 0 ? wkL('Früher', 'Earlier') : wkL('Später', 'Later')}, </span><span data-noi18n>${esc(t)}</span>${d > 0 ? '' : ic('chevR', 14)}</button>`;
  /* Angezeigter Zeitraum zwischen den Pfeilen */
  const k0 = keys[0], k1 = keys[keys.length - 1], rng = o.mode === 'a' ? `${lbPerLbl('m', k0, true)} – ${lbPerLbl('m', k1, true)}` : wm ? `${lbPerLbl('m', k0, true)} – ${lbPerLbl('m', k1, true)}` : `${fmt(k0).slice(0, 6)} – ${fmt(addD(k1, 6))}`;
  /* Vorjahresvergleich für die gewählte Periode bzw. die aktuelle */
  let cmp = '';
  if (prev) { const yr = +(wm ? k1.slice(0, 4) : addD(k1, 6).slice(0, 4)), pk = lbPrevYear(o.mode, sk), pv = val(pk), cv = val(sk), anyP = prev.some(v => v > 0);
    const sw = (c, t) => `<span class="lbc-sw"><i class="${c}"></i>${t}</span>`;
    cmp = anyP ? `<div class="lbc-lg text-xs" data-noi18n>${sw('lbc-bar', wkL('aktuell', 'current'))}${sw('lbc-prev', wkL('Vorjahr', 'previous year'))}</div>`
      + `<p class="mt-1 text-sm" data-noi18n>${wkL('Vorjahr', 'Previous year')} (${esc(lbPerLbl(o.mode, pk, true))}): <b>${esc(M[2](pv))}</b>${pv > 0 ? ` · ${isCur ? wkL('bisher', 'so far') : wkL('jetzt', 'now')} <b>${cv >= pv ? '+' : '−'}${Math.abs(Math.round((cv - pv) / pv * 100))} %</b>` : ''}</p>`
        : `<p class="mt-1 text-sm" style="color:var(--mute)" data-noi18n>${wkL(`Für diesen Zeitraum im Vorjahr (${yr - 1}) sind keine Fahrten gespeichert. Der Vergleich erscheint, sobald dort Fahrten im Logbuch liegen, etwa über den Garmin-Abruf oder hochgeladene Dateien.`, `No rides are stored for this period in the previous year (${yr - 1}). The comparison appears once rides from then are in the logbook, e.g. via the Garmin import or uploaded files.`)}</p>`; }
  /* Zeile unter der Grafik: früher (mit erstem Datum) · Schnitt · später (mit letztem Datum); Zeitraum ausgeschrieben für Vorlesehilfen */
  const e0 = o.mode === 'w' ? fmt(k0).slice(0, 6) : lbPerLbl('m', k0, true), e1 = o.mode === 'w' ? fmt(addD(k1, 6)).slice(0, 6) : lbPerLbl('m', k1, true);
  const avgT = o.met === 'h' ? hStd(Math.round(avg * 4) / 4) + wkL(' Std.', ' h') : `${Math.round(avg).toLocaleString(loc)} ${{km:'km', hm:wkL('hm', 'm'), tss:'TSS'}[o.met]}`;
  const navL = `<div class="lbc-foot">${o.mode === 'a' ? `<span class="lbc-end" data-noi18n>${esc(e0)}</span>` : arrow(1, 'Früher', e0)}<span class="lbc-avgt" data-noi18n><span aria-hidden="true">Ø</span><span class="sr-only">${wkL('Durchschnitt', 'Average')}</span> ${esc(avgT)} ${wm ? wkL('je Monat', 'per month') : wkL('je Woche', 'per week')}</span>${o.mode === 'a' ? `<span class="lbc-end" data-noi18n>${esc(e1)}</span>` : arrow(-1, 'Später', e1, o.off === 0)}</div><p class="sr-only" data-noi18n>${esc(rng)}</p>`;
  return `<section class="panel p-4 lbc-card" id="lb-chart">${headH}${svg}${navL}${tbl}${tInfo}${isT ? `<p class="mt-1 text-xs" style="color:var(--mute)" data-noi18n>${PL && PL.some(v => v != null) ? `<span class="lbc-pkey"></span> ${wkL('Umriss: geplant laut Plan', 'Outline: planned')} · ` : ''}${o.mode === 'w' ? `<span style="color:#d9a400">▲</span> ${wkL('deutlich mehr als zuletzt (über 30 % mehr als der Schnitt der 4 Wochen davor, Richtwert, kein Alarm)', 'clearly more than recently (over 30 % above the average of the 4 weeks before, guide value, not an alarm)')}` : ''}<br>${wkL('TSS mit der FTP am Fahrtdatum, ohne Leistungsmesser aus dem Puls geschätzt.', 'TSS with the FTP on the day of the ride, estimated from heart rate without a power meter.')}</p>` : ''}${lbF !== 'all' || lbPid ? `<p class="mt-1 text-xs font-semibold" style="color:var(--teal)" data-noi18n>${lbF === 'plan' ? wkL('Gefiltert: nur geplante Einheiten', 'Filtered: planned sessions only') : lbF === 'x' ? wkL('Gefiltert: nur zusätzliche Fahrten', 'Filtered: extra rides only') : wkL('Gefiltert nach Plan', 'Filtered by plan')}</p>` : ''}${cmp}
    <div class="mt-2 flex flex-wrap gap-2">${tog('roll', 'inkl. Rolle')}${o.met === 'h' ? tog('all', 'Alle Einheiten') : ''}${o.mode === 'a' ? '' : tog('yoy', 'Vorjahr')}${o.sel ? lbcTg('Filter aufheben', null, "lbSet('sel',null)") : ''}</div></section>`;
}
/* F67: einheitlicher Umschalter unter der Grafik (aktiv: türkiser Rahmen mit Häkchen); on = null: einfacher Knopf ohne Zustand */
/* F67: Gleitendes Feld der Segmentleisten (Woche/Monat/Alles, Art der Einträge). render() baut die Leiste neu auf; das Feld startet
   an der zuletzt gemerkten Stelle (nur im Speicher der Seite) und gleitet danach zum aktiven Segment. Ohne Bewegung bei reduzierter Bewegung. */
let lbcIndPos = {}, lbcIndP = 0;
function lbcIndH(){ if (!lbcIndP) { lbcIndP = 1; Promise.resolve().then(() => { lbcIndP = 0; lbcIndSync(); }); } return '<span class="lbc-ind" aria-hidden="true"></span>'; }
function lbcIndSync(){
  let red = false; try { red = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { elog(e); }
  document.querySelectorAll('.lbc-pill[data-ind]').forEach(p => {
    const ind = p.querySelector('.lbc-ind'), b = p.querySelector('button.on'), k = p.getAttribute('data-ind');
    if (!ind || !b || !b.offsetWidth) { if (ind) ind.style.opacity = '0'; return; }
    const nw = {x:b.offsetLeft + 4, w:b.offsetWidth - 8}, old = lbcIndPos[k], set = q => { ind.style.transform = `translateX(${q.x}px)`; ind.style.width = q.w + 'px'; };
    ind.style.transition = 'none'; set(old && !red ? old : nw); ind.style.opacity = '1'; lbcIndPos[k] = nw;
    if (old && !red && (old.x !== nw.x || old.w !== nw.w)) { void ind.offsetWidth; requestAnimationFrame(() => { ind.style.transition = ''; set(nw); }); }
  });
}
const lbcTg = (l, on, fn) => `<button type="button" class="lbc-tg"${on == null ? '' : ` aria-pressed="${on}"`} onclick="${fn}">${on ? ic('check', 16) : ''}<span>${l}</span></button>`;
