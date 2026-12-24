/* ---------- F66: Große Widgets, Darstellung je Wert, Aufbau-Effekt (Präfix hs, Teil 2 zu 20a) ----------
   Fachregeln: f66-fachregeln (Trainingswissenschaftler, 20.12.2026). Alle Zahlen, Wörter und „–“-Gründe kommen aus denselben Rechnungen wie
   die kleinen Werte und die Seiten (hgStufe/hgBase, hgHeute/hgTitel, vzRows, weekStrip/wsZahl); keine neue Formel, keine Punktzahl, kein Ziel.
   - klein (1 Einheit): hgRing in der gewählten Form (hsWgKlein, Form über hsFoAkt), mittel 2 / groß 4 Einheiten: Verlauf, Wochenbalken,
     Form-Kurve, Bereitschaft. Fehlen Daten: blasser Platzhalter mit Grund, nie ein Ersatzwert.
   - Aufbau-Effekt: bei jedem Aufruf der Seite (hsAnimAb), aus bei „Bewegung reduzieren“. Die Zahl steht immer
     als Endwert im HTML; das Hochzählen zeigt nur ein darübergelegtes Bild (CSS ::after), Vorleseprogramme und Tests sehen den Endwert. */
const HS_GN = {hv:'HFV', rh:'Ruhepuls', ctl:'Fitness', tsb:'Form', sl:'Schlaf', sp:'Schritte', it:'Intensität', tz:'Trainingszeit', pef:'Entkopplung', psw:'Empfinden'};
/* Aufbau bei jedem Aufruf der Seite (wie hgZeich): Steht das Element id noch nicht auf der Seite, beginnt er neu (0). Ein weiteres render()
   auf derselben Seite setzt ihn in den ersten 1,8 s an derselben Stelle fort (vergangene ms, negative Verzögerung --hsv), danach −1 = steht still. */
const HS_ANIM_MS = 1800, hsAnimT = {};
function hsAnimAb(id){
  try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return -1;
    const now = performance.now(); if (!document.getElementById(id)) { hsAnimT[id] = now; return 0; }
    const v = now - hsAnimT[id]; return v < HS_ANIM_MS ? v : -1; } catch (e) { return -1; }
}
/* Ganze Zahlen zählen gestaffelt hoch (700 ms, Verzögerung des Platzes); der Text bleibt der Endwert */
function hsAnimZahl(){
  try { const g = document.getElementById('hg-wz'); if (!g || !g.classList.contains('hs-anim')) return;
    g.querySelectorAll('.hg-rgz, .hs-gzl').forEach(el => {
      const p = el.querySelector(':scope > .hs-kl') || el, tn = p.firstChild; if (!tn || tn.nodeType !== 3) return; const m = /^([+−]?)(\d+)$/.exec(tn.nodeValue.trim()); if (!m || !(+m[2] > 0)) return;
      const z = +m[2], sp = document.createElement('span'); sp.className = 'hs-zc'; sp.textContent = tn.nodeValue; p.replaceChild(sp, tn);
      const b = el.closest('.hs-wb'), d = b ? parseFloat(getComputedStyle(b).getPropertyValue('--d')) || 0 : 0, t0 = (hsAnimT['hg-wz'] || performance.now()) + d + 150;
      const f = n => { if (!sp.isConnected) return; const k = Math.min(1, Math.max(0, (n - t0) / 700)), e = 1 - Math.pow(1 - k, 3); sp.setAttribute('data-c', m[1] + Math.round(z * e)); if (k < 1) requestAnimationFrame(f); else sp.className = ''; };
      sp.setAttribute('data-c', m[1] + '0'); requestAnimationFrame(f);
    }); } catch (e) { elog(e); }
}

/* ---------- Ein Platz ---------- */
function hsWgEin(o, ctx){ return o.f === 'a' ? hsAnEkV(o) : o.k === 'psw' && o.f === 'b' ? hsAnEm(o) : o.f === 'v' ? hsWgVerl(o, ctx) : o.f === 'b' ? hsWgBalk(o) : o.f === 'k' ? hsWgFormK() : o.f === 'e' ? hsWgBer(ctx) : hsWgKlein(o, ctx); }
/* klein: derselbe Wert wie F61/F62, nur in der gewählten Form; die 7-Tage-Linie für Werte, die sonst keine haben, kommt aus hsWgSpark */
function hsWgKlein(o, ctx){ hsFoAkt = {k:o.k, f:o.f, sp:o.f === 's' ? () => hsWgSpark(o.k) : null}; return hsWgRing(o.k, ctx); }
/* 7-Tage-Linie (F62-Regeln: ab 3 Tagen, Lücken bleiben) für Schlaf, Body Battery, Fitness und die Schätzwerte (bis zum Tag des gezeigten Werts) */
function hsWgSpark(k){
  let P = [];
  if (k === 'ctl') { const R = hsVz(); P = R ? hgReihe7('ctl', null, R.today) : []; }
  else { let tag = iso(0); if (['st', 're', 'ox'].includes(k)) { const x = hgLetzt(k, 7, 1); if (!x) return ''; tag = x.day; } P = hgReihe7(k, hgSt().d, tag); }
  if (!P.length) return '';
  const m = hgMean(P.map(q => q.v)), h = {sl:60, bb:15, st:10, re:2, ox:2, ctl:5}[k] || 5;
  return hgSpark(P, {lo:m - h, hi:m + h});
}
/* Rahmen eines mittleren oder großen Platzes: Name, rechts Zeitraum; Zahl mit Zusatz; Grafik; Legende (nur groß) */
function hsWgGross(x){
  return `<span class="hg-w hs-gw hg-k-${x.c}${x.leer ? ' leer' : ''}"><span class="hs-gh"><span class="hs-gn">${x.nm}</span>${x.rz ? `<span class="hs-gr">${x.rz}</span>` : ''}</span>`
    + `<span class="hs-gh hs-gh2"><b class="hs-gzl" data-noi18n>${x.zahl}${x.einh ? `<small> ${x.einh}</small>` : ''}</b>${x.zus ? `<span class="hs-gzs">${x.zus}</span>` : ''}</span>`
    + `${x.leer ? '' : x.sr || ''}${x.svg || ''}${x.lg ? `<span class="hs-glg">${x.lg}</span>` : ''}</span>`;
}
const hsWgWH = g => g === 4 ? [300, 84] : [146, 56];
/* leer: flacher Platzhalter (nicht die volle Höhe der Grafik) */
const hsWgLeerSvg = g => { const W = hsWgWH(g)[0]; return `<svg class="hs-gsv hs-gsl" viewBox="0 0 ${W} 16" aria-hidden="true"><path class="hg-spl0" d="M4 8H${W - 4}"/></svg>`; };
/* Vorlesetext zum Verlauf wie hgSparkSr: ältester Wert im Zeitraum mit Tag (n Tage, i n − 1 = letzter Tag, end Tag des letzten Punkts relativ zu heute) */
function hsWgSr(P, n, fm, ab){ const q = P.find(p => p.i < n - 1); if (!q) return ''; const t = n - 1 - q.i + (ab || 0);
  return `<span class="sr-only">, <span>${t === 1 ? 'gestern' : `vor ${t} Tagen`}</span> <span data-noi18n>${fm(q.v)}</span></span>`; }
function hsWgLeerG(o, x, grund){ return hsWgGross({...x, zahl:'–', zus:grund, leer:true, svg:hsWgLeerSvg(o.g)}); }
const hsWgLg = (cls, t) => `<span class="hs-le"><i class="${cls}" aria-hidden="true"></i><span>${t}</span></span>`;
/* Linie über n Tage: P [{i, v}] (i n − 1 = heute), band[i] = [unten, oben] je Tag (Normalbereich des Tages), nul Nulllinie, end Punkt heute */
function hsWgSvgL(P, n, W, H, o){
  const f = x => x.toFixed(1), pd = 4, vs = P.map(q => q.v); (o.band || []).forEach(b => { if (b) vs.push(b[0], b[1]); }); if (o.nul != null) vs.push(o.nul);
  let lo = Math.min(...vs), hi = Math.max(...vs); const mid = (lo + hi) / 2, sp = Math.max(o.minSp || 1, hi - lo) * 1.12; lo = mid - sp / 2; hi = mid + sp / 2;
  const X = i => pd + i * (W - 2 * pd) / Math.max(1, n - 1), Y = v => pd + (H - 2 * pd) * (1 - (v - lo) / (hi - lo));
  let s = '';
  /* Normalbereich je Tag, Ober- und Unterkante glatt wie die Linie (hgGlatt, ohne Überschwingen) */
  if (o.band) { let run = []; const fl = () => { if (run.length > 1) { const ob = hgGlatt(run.map(i => ({x:X(i), y:Y(o.band[i][1])}))), un = hgGlatt(run.slice().reverse().map(i => ({x:X(i), y:Y(o.band[i][0])})));
      s += `<path class="hg-spb hs-gb" d="${ob}L${un.slice(1)}Z"/>`; } run = []; };
    for (let i = 0; i < n; i++) { if (o.band[i]) run.push(i); else fl(); } fl(); }
  if (o.nul != null) s += `<path class="hg-sp0" d="M0 ${f(Y(o.nul))}H${W}"/>`;
  if (P.length >= (o.min || 3)) s += hgLinienGlatt(P, X, Y, f, () => {}, 1, false, 'hg-spl hs-gl');
  const h = P.find(q => q.i === n - 1); if (o.end && h) s += `<circle class="hg-spd" cx="${f(X(n - 1))}" cy="${f(Y(h.v))}" r="2.8"/>`;
  return `<svg class="hs-gsv" viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}</svg>`;
}

/* ---------- Verlauf 7/28 Tage (HFV, Ruhepuls mit Normalbereich je Tag; Fitness ohne Band; Form mit Nulllinie) ---------- */
function hsWgVerl(o, ctx){
  const k = o.k, n = o.t, [W, H] = hsWgWH(o.g), T = iso(0), x = {c:k, nm:HS_GN[k], rz:`${n} Tage`};
  let P = [], band = null, nul = null, zahl = '–', einh = '', zus = '', heute = false, minSp = 10, lg = '';
  if (k === 'hv' || k === 'rh') {
    if (!hgOk() || hgAus) return hsWgLeerG(o, x, 'nicht verbunden');
    const d = hgSt().d, r = ctx.r(), ta = k === 'hv' && hgLage().taper, ev = !!r && r.z === 2; band = [];
    for (let i = 0; i < n; i++) { const day = addD(T, i - n + 1), w = hgStufe(d, day).w;
      if (k === 'hv') { const h = w.hv; if (h.v != null && h.ns >= 4 && h.s != null) P.push({i, v:h.s}); if (!ta && h.ok && h.m != null) band[i] = [h.lo, h.hi]; }
      else { const v = hgWert(d, day, 'rh'); if (v != null) P.push({i, v}); if (w.rh.ok && w.rh.m != null) band[i] = [w.rh.m - 5, w.rh.m + 4]; } }
    const w = r && r.w;
    if (k === 'hv') { const h = w && w.hv; minSp = 10;
      if (h && h.v != null && h.ns >= 4) { heute = true; zahl = String(h.s); einh = 'ms'; zus = ta ? 'Tapering' : !h.ok ? 'im Aufbau' : ev ? '' : h.lv > 0 ? 'niedrig' : h.hoch ? 'hoch' : 'normal'; }
      else zus = h && h.ns >= 4 ? 'heute kein Wert' : 'zu wenige Werte'; }
    else { const h = w && w.rh; minSp = 6;
      if (h && h.v != null) { heute = true; zahl = String(Math.round(h.v)); einh = '/min'; zus = !h.ok || h.m == null ? 'im Aufbau' : ev ? '' : h.lv > 0 ? 'erhöht' : h.v < h.m - 5 ? 'niedrig' : 'normal'; }
      else { const y = d[T]; zus = y && (y.rx === 1 || hgV('rh', y.rh) != null || hgV('sl', y.sl) == null) ? 'ohne Schlaf' : 'kein Wert'; } }
    if (o.g === 4) lg = (band.some(Boolean) ? hsWgLg('hs-lgb', 'Normalbereich') : hsWgLg('hs-lgb hs-lgo', ta ? 'Tapering: ohne Normalbereich' : 'Normalbereich im Aufbau')) + (k === 'hv' ? hsWgLg('hs-lgl', '7-Tage-Schnitt') : hsWgLg('hs-lgl', 'Tageswerte'));
  } else {
    const R = hsVz(), c = R && R.rows.find(q => q.day === R.today); if (!c) return hsWgLeerG(o, x, 'zu wenige Daten');
    P = hgReihe7(k, null, R.today, n); heute = true; const bau = R.rows[0].day > addD(R.today, -28);
    if (k === 'ctl') { const a = R.rows.find(q => q.day === addD(R.today, -28)), dv = a ? Math.round(c.ctl) - Math.round(a.ctl) : null; zahl = String(Math.round(c.ctl)); zus = bau || dv == null ? 'im Aufbau' : `${vzSgn(dv)} in 4 Wo.`; }
    else { const v = Math.round(c.tsb); zahl = vzSgn(v); zus = bau ? 'im Aufbau' : `<span data-noi18n>${vzWord(v)}</span>`; nul = 0; minSp = 20; if (o.g === 4) lg = hsWgLg('hs-lg0', 'Strich: Form 0'); }
  }
  /* Mindestdaten: 7 Tage wie F62 (ohne heutigen Wert keine Linie), 28 Tage ab 10 Tagen (fehlt nur heute: Linie ohne Endpunkt) */
  const min = n === 7 ? 3 : 10, zuw = P.length < min || (n === 7 && !heute);
  if (zuw && !heute) return hsWgLeerG(o, x, zus || 'zu wenige Werte');
  /* 28 Tage ohne heutigen Wert: der genaue Grund bleibt („ohne Schlaf“, „zu wenige Werte“); nur ein allgemeines „kein Wert“ heißt hier „heute kein Wert“ */
  if (n === 28 && !heute && zus === 'kein Wert') zus = 'heute kein Wert';
  const fm = k === 'hv' ? v => `${Math.round(v)} ms` : k === 'rh' ? v => `${Math.round(v)} /min` : k === 'tsb' ? v => vzSgn(Math.round(v)) : v => String(Math.round(v));
  return hsWgGross({...x, zahl, einh, zus, sr:zuw ? '' : hsWgSr(P, n, fm), svg:zuw ? hsWgLeerSvg(o.g) : hsWgSvgL(P, n, W, H, {band, nul, end:heute, minSp, min}), lg:zuw ? hsWgLg('hs-lgo', 'zu wenige Werte') : lg});
}

/* ---------- Wochenbalken (Schlaf, Schritte, Intensität, Trainingszeit) ---------- */
/* F70: Gefahrenes eines Tages der laufenden Woche {sec, tss}: alle Fahrten des Tages aus S.man und der Historie, jede einmal, mit derselben
   Belastung wie „Gefahren: …“ (rideTss). Direkt aus den Fahrten statt aus S.p.exe: Eine gelöschte Fahrt zählt sofort nicht mehr mit.
   Ohne Fahrt gilt der Eintrag aus dem Abgleich (S.actual, analyze). „Erledigt“ ist ein Tag dadurch nicht. */
function hsTagIst(i, w){
  const day = wkDay(w || S.wk, i), ids = new Set(), gids = new Set(); let sec = 0, ts = 0;
  /* aus dem Archiv nur nachgeladene Fahrten (imp): Die übrigen stammen aus S.man und blieben nach dem Löschen stehen. Erst id/gid merken, dann den Tag
     prüfen: Eine Fahrt, die einer Einheit an einem anderen Tag zugeordnet ist, zählt nur dort. */
  [...(S.man || []), ...(S.hist || []), ...(S.arch || []).filter(r => r && r.imp)].forEach(r => {
    if (!r || (r.id && ids.has(r.id)) || (r.gid && gids.has(String(r.gid)))) return; if (r.id) ids.add(r.id); if (r.gid) gids.add(String(r.gid));
    if ((r.day || r.d || (r.ts || '').slice(0, 10)) !== day) return; sec += +r.sec || 0; ts += rideTss({...r, day}).tss; });
  if (sec > 0) return {sec, tss:ts};
  const a = (!w || w === S.wk) && S.actual && S.actual[i]; return a && a.sec > 0 ? a : null;
}
/* Trainingszeit der Planwoche wie weekStrip/Wochenrückblick: Fahrtzeit (hsTagIst), sonst geplante Minuten der erledigten Einheit; kommende Tage ohne Wert */
function hsTz(){
  const p = S.p, plan = S.plan; if (!p || !plan || !hasStarted(p)) return null; const t = wkTag(), r = wdRech(S.wk, plan, S.done, t);
  return {sum:r.dm, tage:r.tage, plan:r.plan, t};
}
/* Gemeinsame Rechnung einer Planwoche (Regeln W1 und W2 in claude/plan-fix-wochenzahlen-2026-12-22.md) für „Heute“, „Woche“, „Fortschritt“ und die
   Rückblicke. n, pm: Einheiten und Minuten nach dem aktuellen Plan; dm: bis Tag t alle Fahrten des Tages, sonst bei Haken die geplanten Minuten;
   nd: nur Haken bis Tag t an Tagen mit Einheit. Eine Teilfahrt ohne Haken zählt also Zeit, aber keine Einheit. */
function wdRech(w, plan, done, t){
  const tage = [], pl = []; let n = 0, nd = 0, pm = 0, dm = 0; done = done || {};
  /* Bezug ist der aktuelle Plan (S.plan[i].m wie in weekStrip): nach Entlastung, Krankheit oder Verschieben die jetzt geplante Zeit */
  plan.forEach((x, i) => { const a = i > t ? null : hsTagIst(i, w), m = x && x.m > 0 ? x.m : 0, z = i > t ? null : a ? Math.round(a.sec / 60) : done[i] ? m : 0;
    pl.push(m); tage.push(z); dm += z || 0; if (m) { n++; pm += m; if (i <= t && done[i]) nd++; } });
  return {n, nd, pm, dm, tage, plan:pl};
}
/* Abgeschlossene Woche: dieselben Werte als Zusatz „ak“ in p.wh. n, nd, pm, dm dort bleiben beim ursprünglichen Plan (Serie, Coach; W8) */
const wdAk = (w, plan, done, t) => { const r = wdRech(w, plan, done, t == null ? 6 : t); return {n:r.n, nd:r.nd, pm:r.pm, dm:r.dm}; };
/* Bilanz für die Anzeige: mit „ak“ die Werte nach dem aktuellen Plan, ältere Wochen ohne das Feld wie gespeichert */
const wdAnz = r => r && r.ak ? {...r, ...r.ak} : r;
/* Laufende Woche mit Zustand (W3 bis W5). dy je Tag: r Ruhetag, d erledigt, m nicht erledigt, s krank, e entfallen (gesperrt, Schmerzen), p geplant */
function wdZahl(){
  const plan = S.plan || [], done = S.done || {}, started = hasStarted(S.p), t = !started ? -1 : wkVorbei() ? 7 : todayIdx(), R = wdRech(S.wk, plan, done, t); /* 7: Woche vorbei (Planende), kein Tag ist mehr heute */
  let krank = 0, weg = 0, miss = 0, nxt = -1, soll = 0, ist = 0;
  const dy = plan.map((x, i) => { const m = R.plan[i];
    if (m) { const ok = i <= t && !!done[i]; if (i < t) { soll += m; ist += R.tage[i]; if (!ok) miss++; } if (i >= t && !ok && nxt < 0) nxt = i; return ok ? 'd' : i < t ? 'm' : 'p'; }
    const o = pOrig(plan, i); if (!x || !o || !(o.m > 0)) return 'r';
    if (x.feel === 'sick' && i <= t) { krank++; return 's'; }
    if (x.blocked || x.feel === 'inj') { weg++; return 'e'; } return 'r'; });
  /* Zustand nur aus den Tagen vor heute, sonst verdeckt die Fahrt von heute einen Rückstand (W5) */
  const st = !R.n && !krank ? 'kein' : krank && !miss ? 'krank' : !miss && ist >= soll * .9 ? 'plan' : miss <= 1 ? 'leicht' : 'rueck';
  return {...R, started, t, dy, krank, weg, miss, nxt, st};
}
const WD_ST = {kein:['Kein Training geplant', 'var(--mute)'], krank:['Krankheitspause', '#9a6a00'], plan:['Im Plan', 'var(--ok)'], leicht:['Leicht im Rückstand', '#9a6a00'], rueck:['Im Rückstand', '#c0392b']};
/* Satz unter den Zahlen: was entfallen oder offen geblieben ist und was als Nächstes kommt */
function wdSatz(z){
  const nx = z.nxt >= 0 ? S.plan[z.nxt] : null, f = (n, e, m) => n ? `${n} ${n === 1 ? 'Einheit ' + e : 'Einheiten ' + m}.` : '', alle = z.n > 0 && z.nd === z.n, L = [f(z.krank, 'ist wegen Krankheit entfallen', 'sind wegen Krankheit entfallen'), f(z.weg, 'ist entfallen', 'sind entfallen'), f(z.miss, 'wurde nicht erledigt', 'wurden nicht erledigt')].filter(Boolean);
  if (L.length) L.push('Nachholen musst du sie nicht.'); else if (z.nd) L.push(alle ? 'Alle Einheiten dieser Woche sind erledigt.' : 'Alle bisherigen Einheiten dieser Woche sind erledigt.');
  if (nx) L.push(`Als Nächstes: <b style="color:var(--ink)">${z.nxt === z.t ? 'Heute' : DAYS[z.nxt]}, ${esc(nx.n)}</b> (${mm(nx.m)}).`); else if (z.n && !(alle && !z.miss)) L.push('Diese Woche steht keine Einheit mehr an.');
  return L.join(' ');
}
const hsWgTagB = day => (hsEn() ? 'MTWTFSS' : 'MDMDFSS')[(dOnly(day).getDay() + 6) % 7];
function hsWgBalk(o){
  const k = o.k, [W, H0] = hsWgWH(o.g), H = H0 + 6, T = iso(0), x = {c:k, nm:HS_GN[k], rz:k === 'tz' ? '' : k === 'sl' ? '7 Tage' : 'bis gestern'};
  let V, Pl = null, lab, hi, ref = null, zahl = '–', einh = '', zus = '', lg = '';
  if (k === 'tz') { const z = hsTz(); if (!z) return hsWgLeerG(o, x, 'ab Planstart');
    V = z.tage; Pl = z.plan; hi = z.t; x.sr = `<span class="sr-only">, <span>geplant</span> <span data-noi18n>${hgH(Pl.reduce((s, m) => s + m, 0))}</span></span>`; lab = (hsEn() ? 'MTWTFSS' : 'MDMDFSS').split(''); zahl = hgH(z.sum); einh = hsEn() ? 'h' : 'Std.'; zus = 'diese Woche';
    if (o.g === 4) lg = hsWgLg('hs-lgbar', 'gefahren') + hsWgLg('hs-lgpl', 'geplant'); }
  else {
    if (!hgOk() || hgAus) return hsWgLeerG(o, x, 'nicht verbunden');
    /* Schlaf: die 7 Nächte bis heute; Schritte und Intensität: die 7 vollständigen Tage bis gestern (F57) */
    const d = hgSt().d, ab = k === 'sl' ? 0 : 1, days = [0, 1, 2, 3, 4, 5, 6].map(i => addD(T, i - 6 - ab));
    V = days.map(day => { const y = d[day]; return y ? (k === 'sl' ? hgWert(d, day, 'sl') : hgWk(y, k)) : null; }); lab = days.map(hsWgTagB); hi = 6;
    const nv = V.filter(v => v != null).length; if (nv < 4) return hsWgLeerG(o, x, 'zu wenige Werte');
    if (k === 'sl') { const B = hgBase(d, T).sl; if (B.ok && B.u != null) { ref = B.u; lg = hsWgLg('hs-lgref', `üblich ${hgH(B.u)}`); } else lg = hsWgLg('hs-lgo', 'üblich: im Aufbau');
      if (V[6] != null) { zahl = hgH(V[6]); zus = 'letzte Nacht'; } else zus = 'kein Wert'; }
    else if (k === 'sp') { const j = V.map((v, i) => v != null ? i : -1).filter(i => i >= 0).pop(), v = V[j], gross = v >= 10000;
      zahl = gross ? hgZahl(v / 1000, 1) : hgZahl(v, 0); einh = gross ? (hsEn() ? 'k' : 'Tsd.') : ''; zus = hgTagT(days[j]); }
    else { zahl = hgZahl(V.reduce((s, v) => s + (v || 0), 0), 0); einh = hgEinh('it'); zus = nv === 7 ? '7 Tage bis gestern' : `${nv} von 7 Tagen bis gestern`; }
    const fm = k === 'sl' ? v => hgH(v) : k === 'sp' ? v => hgZahl(v, 0) : v => `${hgZahl(v, 0)} ${hgEinh('it')}`; x.sr = hsWgSr(V.map((v, i) => ({i, v})).filter(q => q.v != null), 7, fm, ab);
  }
  /* Skala ab 0; Schlaf mindestens 10 Std., Trainingszeit mindestens die größte Planeinheit */
  const mx = Math.max(1, ...V.filter(v => v != null), ...(Pl || []), ref || 0, k === 'sl' ? 600 : 0), f = q => q.toFixed(1);
  const sl = (W - 8) / 7, bw = sl * .6, y0 = H - 13, Y = v => y0 - v / mx * (y0 - 4); let s = '';
  for (let i = 0; i < 7; i++) { const X = 4 + i * sl + (sl - bw) / 2;
    if (Pl && Pl[i] > 0) s += `<rect class="hs-gpl" x="${f(X)}" y="${f(Y(Pl[i]))}" width="${f(bw)}" height="${f(y0 - Y(Pl[i]))}"/>`;
    if (V[i] != null && V[i] > 0) s += `<rect class="hs-gbar${i === hi ? '' : ' hs-gbo'}" style="--b:${i * 50}ms" x="${f(X)}" y="${f(Y(V[i]))}" width="${f(bw)}" height="${f(y0 - Y(V[i]))}"/>`;
    s += `<text class="hs-gax${i === hi ? ' hs-gaxh' : ''}" x="${f(X + bw / 2)}" y="${H - 2}" text-anchor="middle">${lab[i]}</text>`; }
  s = `<path class="hs-gbl" d="M2 ${f(y0)}H${W - 2}"/>` + s;
  if (ref != null) s += `<path class="hs-gref" d="M2 ${f(Y(ref))}H${W - 2}"/>`;
  return hsWgGross({...x, zahl, einh, zus, svg:`<svg class="hs-gsv" viewBox="0 0 ${W} ${H}" aria-hidden="true" data-noi18n>${s}</svg>`, lg});
}

/* ---------- Form-Kurve: 4 Wochen zurück und 2 Wochen Prognose (gestrichelt), Fitness, Ermüdung, Form, Nulllinie, nächstes Event ---------- */
function hsWgFormK(){
  const o = {g:4}, x = {c:'tsb', nm:'Form-Kurve', rz:'4 Wochen + 2 Wochen Prognose'};
  const R = hsVz(), c = R && R.rows.find(q => q.day === R.today); if (!R || !c || R.rows.filter(q => !q.f).length < 5) return hsWgLeerG(o, x, 'zu wenige Daten');
  const T = R.today, a = addD(T, -28), b = addD(T, 14), V = R.rows.filter(q => q.day >= a && q.day <= b), W = 300, H = 104, f = q => q.toFixed(1);
  const vs = [0]; V.forEach(q => vs.push(q.ctl, q.atl, q.tsb)); let lo = Math.min(...vs), hi = Math.max(...vs); const pd = (hi - lo) * .08 || 5; lo -= pd; hi += pd;
  const X = day => 4 + ddiff(a, day) * (W - 8) / 42, Y = v => 14 + (H - 18) * (1 - (v - lo) / (hi - lo));
  const ln = (L, key, cls, pl) => L.length > 1 ? `<path class="hs-fl hs-fl-${key}${cls}"${pl ? ' pathLength="1"' : ''} d="M${L.map(q => `${f(X(q.day))} ${f(Y(q[key]))}`).join('L')}"/>` : '';
  const P0 = V.filter(q => q.day <= T), P1 = V.filter(q => q.day >= T);
  let s = `<rect class="hs-fpr" x="${f(X(T))}" y="0" width="${f(W - X(T))}" height="${H}"/><text class="hs-gax" x="${f(W - 4)}" y="10" text-anchor="end">${wkL('Prognose', 'Forecast')}</text><path class="hg-sp0" d="M0 ${f(Y(0))}H${W}"/>`;
  ['ctl', 'atl', 'tsb'].forEach(k => { s += ln(P0, k, ' hs-gl', true) + ln(P1, k, ' hs-flp', false); });
  /* nächstes Event der Saison: im Fenster als Marke (A kräftig, B/C fein), sonst nur als Text */
  const nx = vzEvs(S.p).filter(e => e && e.date >= T).sort((p, q) => p.date < q.date ? -1 : 1)[0];
  if (nx && nx.date <= b) { const ex = X(nx.date), nm = String(nx.name || 'Event').trim(), t = nm.length > 10 ? nm.slice(0, 9) + '…' : nm;
    s += `<path class="hs-fev${nx.prio === 'A' || nx.main ? ' hs-feva' : ''}" d="M${f(ex)} 14V${H}"/><text class="hs-gax hs-fevt" x="${f(ex - 3)}" y="${H - 4}" text-anchor="end">${esc(t)}</text>`; }
  else if (nx) { const n = ddiff(T, nx.date); x.rz = `Event in ${n} Tagen`; }
  const bau = R.rows[0].day > addD(T, -28), v = Math.round(c.tsb), z14 = R.rows.find(q => q.day === b);
  x.sr = `<span class="sr-only">, <span>vor 28 Tagen</span> <span data-noi18n>${vzSgn(Math.round((V[0] || c).tsb))}</span>${z14 ? `, <span>Prognose in 14 Tagen</span> <span data-noi18n>${vzSgn(Math.round(z14.tsb))}</span>` : ''}</span>`;
  const lg = hsWgLg('hs-lgc', 'Fitness') + hsWgLg('hs-lga', 'Ermüdung') + hsWgLg('hs-lgt', 'Form') + hsWgLg('hs-lgp', 'Prognose');
  return hsWgGross({...x, zahl:vzSgn(v), zus:bau ? 'im Aufbau' : `<span>Form</span> · <span data-noi18n>${vzWord(v)}</span>`, svg:`<svg class="hs-gsv" viewBox="0 0 ${W} ${H}" aria-hidden="true" data-noi18n>${s}</svg>`, lg});
}

/* ---------- Bereitschaft heute: Wort der Einschätzung (hgTitel), vier Werte wie die Werte-Reihe, keine Punktzahl, keine Planknöpfe ---------- */
function hsWgBer(ctx){
  const o = {g:4}, x = {c:'be', nm:'Bereitschaft heute', rz:'aus deiner Einschätzung'};
  if (!hgOk() || hgAus) return hsWgLeerG(o, x, 'nicht verbunden');
  const r = ctx.r(); if (!r || !hgHat2(hgSt().d, r.tag)) return hsWgLeerG(o, x, 'zu wenige Werte');
  const gegen = hgGegen(), ic = hgNeutral(r, gegen) ? 'ruhig' : r.st || 'none', B = ctx.B(r), ev = r.z === 2;
  const vier = ['sl', 'hv', 'rh', 'bb'].map(k => hgRingK(k, r, ev, B)).join('');
  /* ohne Einschätzung der Grund (hgSatz), offene Krankheitsfrage als Hinweis mit Sprung zur Karte (hsWgBeGo), hohe HFV mit dem Satz der Karte */
  const Z = [!r.st ? hgSatz(r) : '', hgKfOffen(r) ? 'Werte weichen deutlich ab – Einschätzung ansehen' : '', r.st && r.hoch ? 'Hohe HFV heißt nicht automatisch erholt.' : ''].filter(Boolean);
  return `<span class="hg-w hs-gw hs-be hg-k-be"><span class="hs-gh"><span class="hs-gn">${x.nm}</span><span class="hs-gr">${x.rz}</span></span>`
    + `<span class="hs-bw"><span class="hs-bwi" aria-hidden="true">${hgIc(ic, 18)}</span><span class="hs-bwt">${hgTitel(r, gegen)}</span></span>`
    + `<span class="hs-br">${vier}</span>${Z.map(t => `<span class="hs-bz">${t}</span>`).join('')}</span>`;
}
/* Tipp auf „Bereitschaft heute“: offene Krankheitsfrage zur Karte der Einschätzung, sonst Seite Gesundheitsdaten */
function hsWgBeGo(){
  try { const r = hgHeute(); if (hgKfOffen(r) && document.getElementById('fx-hgk')) { dykFocus('fx-hgk', '#fx-hgk .hg-kf button'); return; } } catch (e) { elog(e); }
  goPg('shg');
}

/* ---------- F75: Analysen aus deinen Fahrten (Entkopplung, Ermüdungsresistenz, Empfinden) ----------
   Fachregeln: f75-fachregeln (Trainingswissenschaftler, 23.12.2026). Werte direkt aus ekFahrten, durab und srpeWeeks (19), nicht über ppParts.
   Farbe je Kennzahl fest, keine Wertung, kein Ziel. „gering“ heißt klein „unsicher“; Vorlesetext und große Plätze nennen die Sicherheit immer.
   Grenzen (Annahmen der App): Entkopplung 28 Tage bis „zu lange her“ (EK_ALT) und 2 Fahrten, 80 % bewertete Zeit. */
const HS_AN_VOLL = .8;
const hsAnSr = t => `<span class="sr-only">, ${t.filter(Boolean).map(x => `<span>${x}</span>`).join(', ')}</span>`;
/* Lange Zahl („10,0“, „−10“ neben einem Zusatz) etwas kleiner; die Zeile behält Höhe und Grundlinie, Nachbarkacheln bleiben auf einer Linie */
const hsAnKl = (t, n) => t.length >= n ? `<span class="hs-kl">${t}</span>` : t;
const hsAnSi = c => c ? `Sicherheit: ${c}` : '';
/* Entkopplung: Wert und Grund, wenn es keinen gibt */
const hsAnEk = () => { const z = ekFahrten(); return {...z, grund:z.v != null ? '' : z.alt ? 'zu lange her' : `${z.n} von 2 Fahrten`}; };
/* Empfinden: Durchschnitt der Angaben 1 bis 10 je Woche, nach Minuten gewichtet (auch für die Seite psw). Höchstens die letzten 8 Planwochen samt laufender (lauf, nur Umriss); lz letzte abgeschlossene Woche. Nach dem
   Planende läuft keine Woche mehr; endete lz vor mehr als 7 Tagen (alt), gibt es keine Zahl „letzte Woche“ mehr, die Balken bleiben.
   luecke: unter 80 % der gefahrenen Zeit bewertet (oder Fahrten der Woche nicht mehr da), nie hochgerechnet */
function hsAnEmW(){
  const lauf = wkVorbei() ? 0 : S.wk, lz = lauf ? S.wk - 1 : S.wk, von = Math.max(1, S.wk - 7), A = srpeWeeks(), L = [], G = A.length ? hsAnEmZeit() : {};
  for (let w = von; w <= S.wk; w++) { const x = A.find(q => q.w === w), ges = (G[w] || 0) / 60;
    L.push({w, v:x ? x.s / x.m : null, lauf:w === lauf, luecke:!!x && !(ges > 0 && x.m / ges >= HS_AN_VOLL)}); }
  const ok = L.filter(q => !q.lauf && q.v != null).length >= 2, z = L.find(q => q.w === lz), alt = lz > 0 && !!S.p.start && daysAgo(wkDay(lz, 6)) > 7;
  return {L, ok, lz, alt, z:ok && !alt && z && z.v != null ? z : null, si:ok ? 'mittel' : ''};
}
/* Gefahrene Sekunden je Planwoche, Fahrten einmal geholt. Das Archiv behält gelöschte Fahrten: Fehlt eine dort in S.man und S.hist, zählt sie nur, wenn sie
   nachgeladen ist (imp) oder älter als 42 Tage (dann hat die App sie selbst aus S.man entfernt). Sonst bliebe die Woche nach dem Löschen „lückenhaft“ */
function hsAnEmZeit(){
  const G = {}; if (!S.p || !S.p.start) return G; const da = new Set([...(S.man || []), ...(S.hist || [])].map(r => r && r.id));
  rideAll().forEach(r => { if (!r.day || (!da.has(r.id) && !r.imp && daysAgo(r.day) < 42)) return; const w = wkOfDate(S.p, r.day); G[w] = (G[w] || 0) + (+r.sec || 0); });
  return G;
}
/* Zahl und „Anstrengung letzte Woche“ stehen schon sichtbar da, hier nur, was fehlt (bei „lückenhaft“ verdrängt das den Zusatz) */
const hsAnEmSr = (z, mehr, kurz) => hsAnSr([...(z.z ? [z.z.luecke && !mehr ? 'Anstrengung' : '', z.z.luecke || kurz ? 'letzte Woche' : '', 'Durchschnitt nach Fahrzeit gewichtet'] : []), ...(mehr || [hsAnSi(z.si)])]); /* mehr: größere Plätze, dort steht die Sicherheit sichtbar */
/* kleine Plätze (nur Zahl) */
function hsAnKlein(k, nm){
  if (k === 'psw' && hsEn()) nm = '<span data-noi18n>Effort</span>'; /* „Perceived effort“ passt klein nicht */
  if (k === 'pdu') nm = `<span data-noi18n>${wkL('Ermüdungs&shy;resistenz', 'Durability')}</span>`; /* Trennung nur an dieser Stelle */
  if (k === 'pef') nm = `<span data-noi18n>${wkL('Entkopp&shy;lung', 'Decoupling')}</span>`; /* bei 4 Plätzen je Reihe zu lang für eine Zeile */
  const leer = zus => hgRing(k, {nm, zahl:'–', zus});
  if (k === 'pef') { const z = hsAnEk(); return z.v == null ? leer(z.grund) : hgRing(k, {nm, zahl:ekZ(z.v), einh:'%', zus:z.si === 'gering' ? 'unsicher' : `Ø ${z.nz} Fahrten`, sr:hsAnSr(['gleichmäßige Fahrten', hsAnSi(z.si)])}); }
  if (k === 'pdu') { const d = durab(), b = d.best; if (!b) return leer('keine passende Fahrt'); const la = duLage(d); if (la === 'frisch') return leer('frisch fehlt');
    const kj = `<span data-noi18n>${wkL('nach', 'after')} ${hgZahl(d.kj, 0)} kJ</span>`;
    return hgRing(k, {nm, zahl:String(Math.round(d.ratio * 100)), einh:'%', zus:la === 'voll' ? 'evtl. nicht voll' : d.conf === 'gering' ? 'unsicher' : kj, sr:hsAnSr([`${b.m5L} von ${d.fresh} W`, kj, `Fahrt vom ${fmt(b.day)}`, hsAnSi(d.conf)])}); }
  const z = hsAnEmW(); if (!z.ok) return leer('ab 2 Wochen'); if (!z.z) return leer(z.alt ? 'zu lange her' : 'zu wenig bewertet');
  return hgRing(k, {nm, zahl:hsAnKl(hsZ1(z.z.v), 4), einh:wkL('von 10', 'of 10'), zus:z.z.luecke ? 'lückenhaft' : 'Anstrengung<br>letzte Woche', sr:hsAnEmSr(z)});
}
/* Entkopplung als Verlauf: jede Fahrt ein Punkt nach Datum mit Strich zur Nulllinie, nie verbunden (die Fahrten sind verschieden lang, eine Linie täuschte einen Trend vor).
   Kräftig sind die Fahrten, die in der Zahl stecken. Achse 0 bis 15 %, bei negativen oder höheren Werten weiter. Nur groß: 5-%-Marke und Dauer im Schnitt */
function hsAnEkV(o){
  const gr = o.g === 4, x = {c:'pef', nm:HS_GN.pef, rz:''}, z = hsAnEk(); if (z.n < 2) return hsWgLeerG(o, x, z.grund);
  const sp = ekSpanne(z.L), wo = Math.round(sp / 7); if (gr) x.rz = `${wo} Wochen`; /* F76: Zeitraum der vorhandenen Fahrten wie auf der Seite, nicht fest 8 Wochen */
  const [W, H0] = hsWgWH(o.g), H = H0 + 6, yb = H - 16, f = q => q.toFixed(1), V = z.L.map(r => r.dec), lo = Math.min(0, ...V), hi = Math.max(15, ...V), X = r => 4 + (sp - daysAgo(r.day)) * (W - 20) / sp, Y = v => 4 + (yb - 4) * (1 - (v - lo) / (hi - lo));
  const y0 = Y(0), m5 = gr ? `<path class="hs-ek5" d="M2 ${f(Y(5))}H${W - 12}"/>` : '';
  const s = `<path class="hs-gbl" d="M2 ${f(y0)}H${W - 12}"/><text class="hs-gax" x="${W - 2}" y="${f(y0 + 3.3)}" text-anchor="end">0</text>${m5}<text class="hs-gax" x="4" y="${H - 2}">${wkL(`vor ${wo} Wo.`, `${wo} wk ago`)}</text><text class="hs-gax" x="${W - 4}" y="${H - 2}" text-anchor="end">${wkL('heute', 'today')}</text>`
    + z.L.map((r, i) => { const b = z.v == null || i < z.n - z.nz ? ' hs-ekb' : ''; return `<path class="hs-eks${b}${r.dec < 0 ? ' hs-ekn' : ''}" d="M${f(X(r))} ${f(y0)}V${f(Y(r.dec))}"/><circle class="hg-spd${b}" cx="${f(X(r))}" cy="${f(Y(r.dec))}" r="2.6"/>`; }).join('');
  const le = t => `<span class="hs-le">${t}</span>`, zahl = z.v == null ? '–' : ekZ(z.v), eng = !gr && zahl.length > 3;
  const lg = (z.si ? le(hsAnSi(z.si)) : '') + (gr && z.v != null ? le(`Dauer im Schnitt <span data-noi18n>${hgH(Math.round(z.sek / 60))} ${wkL('Std.', 'h')}</span>`) : '') + (gr && z.v != null && z.n > z.nz ? hsWgLg('hs-lgek', 'frühere Fahrten') : '') + (gr ? hsWgLg('hs-lg5', '5 %: Erfahrungswert, keine Grenze') : '');
  const pk = r => `<span data-noi18n>${ekZ(r.dec)} %</span>`;
  return hsWgGross({...x, c:eng ? 'pef hs-eng' : 'pef', zahl:eng ? hsAnKl(zahl, 4) : zahl, einh:z.v == null ? '' : '%', zus:z.v == null ? z.grund : z.si === 'gering' ? 'unsicher' : zahl.length > 4 && !gr ? `Ø ${z.nz} Fahrten` /* „−12,4“: sonst zu eng */ : `Ø letzte ${z.nz} Fahrten`,
    sr:hsAnSr(['gleichmäßige Fahrten', `erste: vor ${daysAgo(z.L[0].day)} Tagen</span> ${pk(z.L[0])}<span>`]), svg:`<svg class="hs-gsv" viewBox="0 0 ${W} ${H}" aria-hidden="true" data-noi18n>${s}</svg>`, lg});
}
/* Info-Knopf bei den drei Auswertungen und Fitness (Entscheidung des Nutzers): je drei Absätze Was? Wie lesen? Was verfälscht? (Fachregeln f75, Erklärtexte) im gemeinsamen
   Dialograhmen, von dort zur passenden Seite. Als Geschwister des Platzes (hs-wp), nie im Knopf */
const HS_INFO = {
  pef:() => wkL(['Vergleicht, wie viel Puls du auf gleichmäßigen Fahrten ab 1 Stunde in der ersten und in der zweiten Hälfte für deine Watt brauchst.', 'Je höher der Wert, desto mehr ist dein Puls gestiegen; bis etwa 5 % gilt als stabil (Erfahrungswert).', 'Ungleiches Tempo, Hitze, Pausen und sehr lange Fahrten verfälschen ihn.'],
    ['Compares how much heart rate you need for your watts in the first and second half of steady rides of 1 hour or more.', 'The higher the value, the more your heart rate rose; up to about 5% counts as stable (rule of thumb).', 'Uneven pacing, heat, breaks and very long rides distort it.']),
  pdu:() => wkL(['Vergleicht deine besten 5 Minuten nach langer Arbeit mit deinen besten 5 Minuten der letzten 6 Wochen.', 'Je näher an 100 %, desto weniger lässt du auf langen Fahrten nach.', 'Das stimmt nur, wenn du beide Male alles gegeben hast; Hitze und zu wenig Essen drücken den Wert.'],
    ['Compares your best 5 minutes after long work with your best 5 minutes of the last 6 weeks.', 'The closer to 100%, the less you fade on long rides.', 'This only holds if you went all out both times; heat and eating too little lower the value.']),
  psw:() => wkL(['So anstrengend fandest du deine Einheiten letzte Woche im Schnitt; längere Fahrten zählen mehr.', '1 = sehr leicht, 10 = maximal: Höher heißt anstrengender, nicht besser.', 'Fehlen Angaben zu einzelnen Fahrten, kann der Wert täuschen.'],
    ['How hard your sessions felt last week on average; longer rides count more.', '1 = very easy, 10 = maximal: higher means harder, not better.', 'If ratings are missing for some rides, the value can be misleading.']),
  ctl:() => wkL(['Zeigt, wie viel und wie hart du in den letzten etwa 6 Wochen im Schnitt pro Tag trainiert hast.', 'Der Zusatz zeigt die Änderung in 4 Wochen: Plus heißt, dein Training ist mehr geworden; in Erholung und vor einem Event darf der Wert sinken.', 'Er misst dein Training, nicht deine Leistung; fehlende Fahrten oder ein falscher FTP verfälschen ihn.'],
    ['Shows how much and how hard you trained per day on average over roughly the last 6 weeks.', 'The note shows the change over 4 weeks: plus means your training has increased; during recovery and before an event the value may drop.', 'It measures your training, not your performance; missing rides or a wrong FTP distort it.'])
};
const hsInfoN = k => ({pef:wkL('Entkopplung', 'Decoupling'), pdu:wkL('Ermüdungsresistenz', 'Durability'), psw:wkL('Empfinden', 'Effort'), ctl:'Fitness'})[k];
let hsInfo = null;
const hsInfoKn = (k, i) => HS_INFO[k] ? `<button class="hs-i" id="hs-i-${i}" data-noi18n aria-haspopup="dialog" aria-label="${wkL(`${hsInfoN(k)} erklären`, `Explain ${hsInfoN(k)}`)}" onclick="hsInfoAuf('${k}')"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M8 7.2v4M8 4.6v.4"/></svg></button>` : '';
function hsInfoAuf(k){ hsInfo = HS_INFO[k] ? k : null; render(); }
function hsInfoZu(los){ const k = hsInfo; hsInfo = null; if (los && k) goPg(k === 'ctl' ? 'sform' : k); else render(); }
function hsInfoModal(){ const k = hsInfo; return !k ? '' : mvBox(hsInfoN(k), `<div class="mt-2 mb-4 space-y-2.5 text-sm" data-noi18n>${HS_INFO[k]().map(t => `<p>${t}</p>`).join('')}</div>${mvBtn('hsInfoZu(1)', `<span data-noi18n>${k === 'ctl' ? wkL('Zur Formkurve', 'To the form curve') : wkL('Zur Auswertung', 'To the analysis')}</span>`, 1)}`, 'hsInfoZu()', 'Schließen'); }
/* Empfinden als Wochenbalken: ein Balken je Woche, feste Skala 0 bis 10 (nie an die Werte angepasst); laufende Woche nur Umriss, lückenhafte Woche blass, ohne Angabe Lücke mit Beschriftung */
function hsAnEm(o){
  /* mittel gehört die Ecke rechts oben dem Info-Knopf: „Anstrengung“ steht neben der Zahl, die Woche ist unter den Balken hervorgehoben, „lückenhaft“ steht in der Legende */
  const gr = o.g === 4, x = {c:'psw', nm:hsEn() ? '<span data-noi18n>Effort</span>' : HS_GN.psw, rz:gr ? 'Anstrengung je Woche' : ''}, z = hsAnEmW(); if (!z.ok) return hsWgLeerG(o, x, 'ab 2 Wochen');
  const [W, H0] = hsWgWH(o.g), H = H0 + 6, f = q => q.toFixed(1), L = z.L, n = L.length, sl = (W - 8) / n, bw = Math.min(sl * .6, 24), y0 = H - 13, Y = v => y0 - v / 10 * (y0 - 6);
  const hi = L.findIndex(q => q.w === z.lz), eng = sl < 24; let s = `<path class="hs-gbl" d="M2 ${f(y0)}H${W - 2}"/>${gr ? `<path class="hs-gbl" d="M2 6H${W - 18}"/><text class="hs-gax" x="${W - 2}" y="9.5" text-anchor="end">10</text>` : ''}`;
  L.forEach((q, i) => { const X = 4 + i * sl + (sl - bw) / 2;
    if (q.v > 0) s += `<rect class="${q.lauf ? 'hs-gpl' : `hs-gbar${q.luecke ? ' hs-gbl2' : i === hi && !z.alt ? '' : ' hs-gbo'}`}" style="--b:${i * 50}ms" x="${f(X)}" y="${f(Y(q.v))}" width="${f(bw)}" height="${f(y0 - Y(q.v))}"/>`;
    /* schmale Balken: jede zweite Woche beschriftet, die gezeigte immer */
    if (!eng || (hi - i) % 2 === 0) s += `<text class="hs-gax${i === hi && !z.alt ? ' hs-gaxh' : ''}" x="${f(X + bw / 2)}" y="${H - 2}" text-anchor="middle">W${q.w}</text>`; });
  const la = L.find(q => q.lauf && q.v != null), vor = L.filter(q => !q.lauf && q.v != null && (z.alt || q.w !== z.lz)).pop(), pk = v => `<span data-noi18n>${hsZ1(v)}</span>`;
  const lg = (z.z ? `<span class="hs-le">${hsAnSi(z.si)}</span>` : '') + (L.some(q => q.luecke && !q.lauf) ? hsWgLg('hs-lgbl2', gr || !z.z ? 'lückenhaft bewertet' : 'lückenhaft') : '') + (gr ? (la ? hsWgLg('hs-lgpl', 'läuft noch') : '') + '<span class="hs-le">1 = sehr leicht · 10 = maximal</span>' : '');
  return hsWgGross({...x, c:!gr && z.z && hsZ1(z.z.v).length > 3 ? 'psw hs-eng' : 'psw', zahl:z.z ? hsAnKl(hsZ1(z.z.v), gr ? 9 : 4) : '–', einh:z.z ? wkL('von 10', 'of 10') : '', zus:z.alt ? 'zu lange her' : !z.z ? 'zu wenig bewertet' : !gr ? 'Anstrengung' : z.z.luecke ? 'lückenhaft' : 'letzte Woche',
    sr:hsAnEmSr(z, [vor ? `Woche ${vor.w}</span>: ${pk(vor.v)}<span>${vor.luecke ? ', lückenhaft bewertet' : ''}` : '', la ? `Woche ${la.w}</span>: ${pk(la.v)}, <span>läuft noch` : ''], !gr), svg:`<svg class="hs-gsv" viewBox="0 0 ${W} ${H}" aria-hidden="true" data-noi18n>${s}</svg>`, lg});
}
