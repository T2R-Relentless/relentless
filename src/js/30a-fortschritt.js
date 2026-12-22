/* ---------- F68: Fortschritt neu (Präfix fo) ----------
   Oben die Karte „Saison“ (Countdown, Saison-Skyline, Kacheln, Summen seit Planstart, Meilensteine), darunter „Diese Woche“
   und die Monatszeile. Fachregeln: f68-fachregeln (Trainingswissenschaftler, 21.12.2026). Alle Werte kommen aus den bestehenden
   Rechnungen (rcWeeks, planStats, seasonForecast, planCheck, evCheck, vo2Pick, rcCtl); keine neue Formel, kein TSS als Kennzahl,
   W/kg wie in der Skizze (Entscheidung des Nutzers), Rückgänge neutral. Der Aufbau-Effekt der Skyline läuft wie bei F66 nur beim
   ersten Öffnen am Tag (Merker im Gerät, nicht in der Sicherung) und nie bei „Bewegung reduzieren“. */
const FO_ANIM_LS = 'relentless.fo.anim';
let foAnimT0 = 0;
function foAnimHeute(){
  try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return -1;
    const now = performance.now(); if (foAnimT0 && now - foAnimT0 < HS_ANIM_MS) return now - foAnimT0;
    if (localStorage.getItem(FO_ANIM_LS) === iso(0)) return -1;
    foAnimT0 = now; setTimeout(foAnimMerk, HS_ANIM_MS); return 0; } catch (e) { return -1; }
}
function foAnimMerk(){
  try { const g = document.getElementById('fo-sky'); if (g && g.classList.contains('fo-anim') && document.visibilityState !== 'hidden') localStorage.setItem(FO_ANIM_LS, iso(0)); } catch (e) { elog(e); }
  foAnimT0 = 0;
}
const foTage = (a, b) => Math.round((dOnly(a) - dOnly(b)) / 864e5);
const foF1 = n => wkL(f1(n), String(Math.round(n * 10) / 10)); /* Zahl allein im Feld läuft nicht durch die Übersetzung: Dezimalzeichen nach Sprache */
const foPhName = P => !P ? '' : P.prep ? 'Vorbereitung' : P.name === 'Tapering' ? 'Taper' : P.name; /* kurz wie in der Skizze */
const foPhase = P => !P ? '' : /\s/.test(P.name) ? P.name : P.name + '-Phase';

/* ---------- Wochen der Saison: vergangene aus den Wochenbilanzen, künftige aus dem Plan (planStats.wm, im Zwischenspeicher) ---------- */
function foWochen(p){
  const ph = phases(p), tot = ph[ph.length - 1].to, st = planStats(p), wm = st.wm || [], R = {}, live = hasStarted(p);
  if (live) rcWeeks().forEach(r => { R[r.w] = r; });
  const cw = live ? Math.min(tot, S.wk || curWeek(p)) : 0, out = [];
  for (let w = 1; w <= tot; w++) {
    const P = ph.find(x => w >= x.from && w <= x.to) || {}, r = R[w], dn = live && w <= cw;
    let rec = false; try { rec = r && r.rec != null ? !!r.rec : recWk(p, w); } catch (e) { elog(e); }
    out.push({w, pm:dn && r && r.pm ? r.pm : wm[w] || 0, fill:dn && r && r.n ? Math.min(1, (r.nd || 0) / r.n) : 0, past:dn && w < cw, cur:dn && w === cw,
      tp:P.key === 'taper' && p.goal === 'event', kurz:P.key === 'taper' || rec, sick:!!(r && r.sick > 0 && r.n && r.nd / r.n < 1), P});
  }
  return {ph, tot, cw, live, out, st};
}
function foSky(D, an){
  const W = 311, top = 20, base = 88, H = 116, bw = W / D.tot, mx = Math.max(60, ...D.out.map(o => o.pm)), y = m => Math.round((base - top) * m / mx * 10) / 10;
  const bwd = Math.max(1, bw - (bw > 5 ? 1.4 : .6)).toFixed(1), anim = an >= 0, dl = i => anim ? ` style="--b:${Math.round(i * 900 / D.tot)}ms"` : '';
  const bars = D.out.map((o, i) => { const X = (i * bw).toFixed(1), h = y(o.pm); if (!h) return '';
    const trk = o.sick && (o.past || o.cur) ? 'fo-sick' : o.kurz ? 'fo-kurz' : 'fo-trk', f = Math.round(h * o.fill * 10) / 10;
    return `<rect x="${X}" y="${(base - h).toFixed(1)}" width="${bwd}" height="${h}" class="fo-gb ${trk}"${dl(i)}/>`
      + (f > 0 ? `<rect x="${X}" y="${(base - f).toFixed(1)}" width="${bwd}" height="${f}" class="fo-gb fo-on"${dl(i)}/>` : '')
      + (o.cur ? `<rect x="${X}" y="${(base - h).toFixed(1)}" width="${bwd}" height="${h}" class="fo-cur"/>` : ''); }).join('');
  const lab = []; let lastX = -99;
  D.ph.forEach((P, k) => { const x0 = (P.from - 1) * bw, wd = (P.to - P.from + 1) * bw, nm = foPhName(P), cur = D.cw >= P.from && D.cw <= P.to, last = k === D.ph.length - 1;
    if (k) lab.push(`<line x1="${(x0 - .7).toFixed(1)}" x2="${(x0 - .7).toFixed(1)}" y1="${base + 2}" y2="${base + 14}" class="fo-sep"/>`);
    const est = nm.length * 5.9 + 4, r = last && k, xs = r ? W - est : x0; if ((est > wd && !r) || xs < lastX) return; lastX = xs + est; /* die letzte Phase (Taper) rechtsbündig, darf über ihre Wochen hinaus */
    lab.push(`<text x="${(r ? W : x0 + (k ? 2 : 0)).toFixed(1)}" y="${base + 12}" text-anchor="${r ? 'end' : 'start'}" class="fo-ax${cur ? ' fo-axb' : ''}">${esc(nm)}</text>`); });
  const hx = D.cw ? Math.min(W - 14, Math.max(14, (D.cw - .5) * bw)) : 0;
  const say = D.live ? `Wochen der Saison als Balken, Höhe gleich geplante Stunden. Woche ${D.cw} von ${D.tot}.` : `Wochen der Saison als Balken, Höhe gleich geplante Stunden. Der Plan beginnt in Woche 1 von ${D.tot}.`;
  return `<svg id="fo-sky" viewBox="0 0 ${W} ${H}" width="100%" class="fo-sky${anim ? ' fo-anim' : ''}"${anim && an > 0 ? ` style="--hsv:-${Math.round(an)}ms"` : ''} role="img" aria-label="${esc(say)}">`
    + '<defs><pattern id="fo-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" class="fo-hb"/><rect width="1.4" height="4" class="fo-hs"/></pattern></defs>'
    + bars + `<line x1="0" x2="${W}" y1="${base}" y2="${base}" class="fo-base"/>` + lab.join('')
    + `<path d="M${W - 7} ${top - 12}v12M${W - 7} ${top - 12}h6l-1.5 3 1.5 3h-6" class="fo-flag"/>`
    + (D.cw ? `<text x="${hx.toFixed(1)}" y="${H - 2}" text-anchor="middle" class="fo-ax fo-axb">heute</text>` : '') + '</svg>';
}
function foLegende(D){
  const k = D.out.some(o => o.kurz && !o.tp), t = D.out.some(o => o.tp), s = D.out.some(o => o.sick && (o.past || o.cur)), sw = c => `<i class="${c}" aria-hidden="true"></i>`;
  return `<div class="fo-lg">${D.live ? `<span>${sw('fo-lon')}gefahren</span>` : ''}<span>${sw('fo-ltrk')}geplant</span>${k || t ? `<span>${sw('fo-lkurz')}${k && t ? 'kürzer: Entlastung, Tapering' : k ? 'kürzer: Entlastung' : 'kürzer: Tapering vor dem Event'}</span>` : ''}${s ? `<span>${sw('fo-lsick')}krank</span>` : ''}<span>Höhe = Stunden pro Woche</span></div>`;
}

/* ---------- Kacheln ---------- */
const foK = (go, lbl, body, cls) => `<button class="fo-k${cls ? ' ' + cls : ''}" onclick="goPg('${ja(go)}')"><span class="fo-ks">${lbl}</span>${body}</button>`;
/* Regel 3: Prognose Zielzeit mit Spanne; Veränderung zum Planstart nur nachgerechnet aus dem FTP zu Beginn (ftpH[0], nach übernommenem
   Eingangstest p.ftpStart), ab 5 Min. und 2 % */
function foKZiel(p, sf){
  let rg = null; try { const c = planCheck(p, true); rg = c && c.rg; } catch (e) { elog(e); }
  const mid = rg && rg.mid ? rg.mid : sf.t; let dx = '';
  try { const bs = Object.values(p.res || {}).some(x => x && x.st === 'base' && x.adopted); /* übernommener Eingangstest korrigiert nur die Schätzung: dann ftpStart */
    const f0 = (bs && p.ftpStart > 0 ? p.ftpStart : 0) || (p.ftpH && p.ftpH[0] && p.ftpH[0].v) || p.ftpStart || p.ftp;
    if (hasStarted(p) && f0 > 0 && f0 !== p.ftp && sf.tRaw) { const s0 = seasonForecast(p, {cw:1, ftp:f0}).find(o => o.main), d = s0 && s0.tRaw ? s0.tRaw - sf.tRaw : 0, r = Math.round(Math.abs(d) / 5) * 5;
      if (Math.abs(d) >= 5 && Math.abs(d) >= .02 * sf.tRaw && r) dx = d > 0 ? `<span class="fo-kx fo-up">${r} Min. schneller als zum Planstart</span>` : `<span class="fo-kx">${r} Min. langsamer als zum Planstart${p.ftp < f0 ? ', niedrigerer Testwert' : ''}</span>`; } } catch (e) { elog(e); }
  return foK('check', `Prognose Zielzeit${fnMark()}`, `<span class="fo-kv">${hm2(mid)}<small>Std.</small></span>${dx}${rg && rg.lo && rg.hi ? `<span class="fo-kx">Spanne ${hm2(rg.lo)}–${hm2(rg.hi)} Std.</span>` : ''}`);
}
/* Regel 4: FTP heute → Prognose (Punkt und Spanne), Messwerte durchgezogen, Prognose gestrichelt mit Band; „Ziel“ nur für p.ftpTarget */
function foKFtp(p, sf){
  const est = hkEst(p) || !!p.noPwr, today = iso(0), end = sf && sf.ftp ? sf.date : endOf(p), open = foTage(end, today) > 0;
  let pj = null; if (sf && sf.ftp) pj = {mid:sf.ftp, lo:sf.ftpLo || sf.ftp, hi:sf.ftpHi || sf.ftp};
  else if (open) try { const st = planStats(p), cw = hasStarted(p) ? curWeek(p) : 1; pj = ftpProj(p, st.hAvg, Math.max(0, st.tot - cw + 1)); } catch (e) { elog(e); }
  const lbl = `FTP${est ? ' (geschätzt)' : ''} · ${p.goal === 'event' ? 'Prognose Renntag' : 'Prognose Planende'}`;
  if (!pj || !open) return foK('sperf', `FTP${est ? ' (geschätzt)' : ''}`, `<span class="fo-kv">${p.ftp}<small>W</small></span>${p.goal === 'ftp' && p.ftpTarget ? `<span class="fo-kx">Dein Ziel: ${p.ftpTarget} W</span>` : ''}`);
  const s0 = dOnly(p.start), sp = Math.max(1, dOnly(end) - s0), X = d => Math.round(Math.min(1, Math.max(0, (dOnly(d) - s0) / sp)) * 124 + 3);
  const Hm = (p.ftpH || []).filter(h => h && h.v > 0 && h.d), pts = (Hm.length ? Hm : [{d:p.start, v:p.ftp}]).map(h => [X(h.d), h.v]).concat([[X(today), p.ftp]]);
  const vs = pts.map(q => q[1]).concat([pj.lo, pj.hi]), lo = Math.min(...vs) - 4, hi = Math.max(...vs) + 4, Y = v => Math.round(32 - (v - lo) / Math.max(1, hi - lo) * 28);
  const t = pts[pts.length - 1], svg = `<svg viewBox="0 0 130 36" width="100%" class="fo-sp" role="img" aria-label="${esc(`FTP-Verlauf: heute ${p.ftp} W, Prognose ${pj.mid} W, Spanne ${pj.lo} bis ${pj.hi} W.`)}"><polygon points="${t[0]},${Y(t[1])} 127,${Y(pj.hi)} 127,${Y(pj.lo)}" class="fo-band"/><polyline points="${pts.map(q => q[0] + ',' + Y(q[1])).join(' ')}" class="fo-ln"/><polyline points="${t[0]},${Y(t[1])} 127,${Y(pj.mid)}" class="fo-lnd"/><rect x="${t[0] - 3}" y="${Y(t[1]) - 3}" width="6" height="6" class="fo-pt"/></svg>`;
  return foK('sperf', lbl, `<span class="fo-kv">${p.ftp}<small>→ ${pj.mid} W</small></span>${svg}<span class="fo-kx">Spanne ${pj.lo}–${pj.hi} W${p.goal === 'ftp' && p.ftpTarget ? ` · Dein Ziel: ${p.ftpTarget} W` : ''}</span>`);
}
/* Watt pro Kilo wie in der Skizze (Entscheidung des Nutzers 21.12.2026, abweichend von Fachregel 5): Wert heute, Balken bis zum
   nötigen W/kg-Wert nur mit eigener Zielzeit (pcTgt); geschätzter FTP bzw. Standardgewicht gekennzeichnet. Kein Text zum Abnehmen. */
function foKWkg(p, sf){
  const kg = kgOf(p), w = p.ftp / kg, tg = p.goal === 'event' && !(sf && sf.past) ? pcTgt(p) : 0, kgE = hkKgEst(p), fe = hkEst(p) || !!p.noPwr;
  const r = tg > 0 && !p.noPwr ? evCheck({...p, targetTime:hm2(tg)}) : null, nd = r && r.wkgNeed > 0 ? r.wkgNeed : 0; /* ohne Leistungsmesser kein Bedarfsbalken (Fachabnahme) */
  const mx = Math.max(nd, w) * 1.1, a = Math.round(100 * w / mx), b = Math.round(100 * nd / mx);
  const bar = nd ? `<span class="fo-mb" role="img" aria-label="${esc(`Heute ${f1(w)} W/kg, für ${hm2(tg)} Std. nötig: ${f1(nd)} W/kg.`)}"><i style="width:${a}%"></i><u style="left:${b}%"></u></span><span class="fo-kx">für ${hm2(tg)} Std. nötig: ${f1(nd)} W/kg</span>` : '';
  return foK(nd ? 'check' : 'sperf', `Watt pro Kilo${fe ? ' (FTP geschätzt)' : ''}`, `<span class="fo-kv">${foF1(w)}<small>W/kg</small></span>${bar}${kgE ? '<span class="fo-kx">Gewicht: Standardwert</span>' : ''}`);
}
/* Regel 6: VO2max-Veränderung nur innerhalb derselben Methode, ab 8 Wochen, Garmin als Median aus 7 Tagen; Schwelle 2 (Garmin) bzw. 3 */
function foVo2Delta(L, kind){
  if (L.length < 2) return null; const a = L[0].date, z = L[L.length - 1].date, dd = foTage(z, a); if (dd < 56) return null;
  const med = A => { const v = A.map(e => vo2Adj(e).v).sort((x, y) => x - y), m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
  const n = kind === 'T' ? 13 : 6, g = kind === 'G' || kind === 'T', v0 = g ? med(L.filter(e => foTage(e.date, a) <= n)) : vo2Adj(L[0]).v, v1 = g ? med(L.filter(e => foTage(z, e.date) <= n)) : vo2Adj(L[L.length - 1]).v;
  return {d:v1 - v0, wo:Math.round(dd / 7), thr:kind === 'G' ? 2 : 3};
}
function foKVo2(){
  const pk = vo2Pick(); if (!pk) return foK('svo2', 'VO2max', '<span class="fo-kv fo-kv0">Noch kein Wert</span><span class="fo-kx">Test, Labor oder Garmin</span>');
  const kind = vo2Kind(pk.e), from = iso(-365), L = vo2List().filter(e => e.valid && e.limit !== 'n' && vo2Kind(e) === kind && e.date >= from && e.date <= pk.e.date).sort((a, b) => a.date.localeCompare(b.date));
  const v = Math.round(vo2Adj(pk.e).v), S6 = L.slice(-6).map(e => vo2Adj(e).v), dl = foVo2Delta(L, kind);
  let sp = ''; if (S6.length >= 2) { const lo = Math.min(...S6) - 1, hi = Math.max(...S6) + 1, Y = x => Math.round(20 - (x - lo) / Math.max(1, hi - lo) * 16), X = i => Math.round(3 + i * 124 / (S6.length - 1)), l = S6.length - 1;
    sp = `<svg viewBox="0 0 130 24" width="100%" class="fo-sp" role="img" aria-label="${esc(`VO2max-Verlauf: ${S6.length} Werte, zuletzt ${v} ml/kg/min.`)}"><polyline points="${S6.map((x, i) => X(i) + ',' + Y(x)).join(' ')}" class="fo-ln"/><rect x="${X(l) - 3}" y="${Y(S6[l]) - 3}" width="6" height="6" class="fo-pt"/></svg>`; }
  const ch = !dl ? '' : Math.abs(dl.d) < dl.thr ? `<span class="fo-kx">stabil in ${dl.wo} Wochen</span>` : dl.d > 0 ? `<span class="fo-kx fo-up">+${Math.round(dl.d)} ml/kg/min in ${dl.wo} Wochen</span>`
    : `<span class="fo-kx">−${Math.round(-dl.d)} ml/kg/min in ${dl.wo} Wochen. Hitze, Müdigkeit und Krankheit senken die Schätzung.</span>`;
  return foK('svo2', `VO2max · <span data-noi18n>${esc(vo2ML(kind))}</span>`, `<span class="fo-kv">${v}<small>ml/kg/min</small></span>${sp}${ch}`);
}

/* ---------- Regel 8: Meilensteine (letzter erreichter, nächster erreichbarer) ---------- */
function foMeilen(p, D){
  const W = rcWeeks(), fin = W.filter(r => !r.live && r.n), cw = D.cw, tot = D.tot, ev = p.goal === 'event', today = iso(0), M = [], inW = w => w - cw === 1 ? 'in 1 Woche' : `in ${w - cw} Wochen`;
  const strk = k => { let c = 0; for (const r of fin) { c = r.nd / r.n >= .8 ? c + 1 : 0; if (c >= k) return r.w; } return 0; }, sk = rcStreak();
  const ph = k => D.ph.find(x => x.key === k && !x.prep), bu = ph('build'), tp = ev ? ph('taper') : null, half = Math.ceil(tot / 2), maxL = (D.st && D.st.maxL) || 0;
  const r1 = W.find(r => r.nd > 0), r2 = fin.find(r => r.nd / r.n >= .8), r3 = fin.find(r => r.rec && r.nd > 0 && r.dm <= 1.1 * r.pm);
  let tw = []; try { tw = [...testDoneWks(p)].sort((a, b) => a - b); } catch (e) { elog(e); }
  let tn = 0; try { tn = (testWeeks(p) || []).filter(w => w >= cw).sort((a, b) => a - b)[0] || 0; } catch (e) { elog(e); }
  let rn = 0; for (let w = cw + 1; w <= tot; w++) { const o = D.out[w - 1]; if (o && o.kurz && !o.tp) { rn = w; break; } }
  const lr = maxL ? (S.arch || []).filter(a => a.d >= (p.startDate || p.start) && a.sec >= .9 * maxL * 60).sort((a, b) => a.d.localeCompare(b.d))[0] : null;
  const subs = ev ? (p.subs || []).filter(s => s.date && s.date < p.eventDate) : [], sp = subs.filter(s => s.date < today).sort((a, b) => b.date.localeCompare(a.date))[0], sn = subs.filter(s => s.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const left = tot - cw + 1;
  M.push(['Erste Einheit erledigt', r1 && r1.w, 'Erste Einheit erledigen', left > 0 ? 'diese Woche' : null]);
  M.push(['Erste Woche mit mindestens 80 %', r2 && r2.w, 'Erste Woche mit mindestens 80 %', left > 0 ? 'diese Woche' : null]);
  M.push(['Erste Entlastungswoche eingehalten', r3 && r3.w, 'Erste Entlastungswoche', rn ? inW(rn) : null]);
  M.push(['Erster Fitness-Check gemacht', tw[0], 'Erster Fitness-Check', tn ? (tn === cw ? 'diese Woche' : inW(tn)) : null]);
  M.push(['4 Wochen in Folge im Plan', strk(4), '4 Wochen in Folge im Plan', left >= 4 - sk.cur ? `noch ${4 - sk.cur} ${4 - sk.cur === 1 ? 'Woche' : 'Wochen'}` : null]);
  if (bu) M.push(['Aufbau-Phase erreicht', cw >= bu.from && bu.from, 'Aufbau-Phase beginnt', bu.from > cw ? inW(bu.from) : null]);
  if (tot >= 4) M.push(['Halbzeit', cw >= half && half, 'Halbzeit', half > cw ? inW(half) : null]);
  if (maxL) M.push(['Längste geplante Ausfahrt geschafft', lr && seasWk(p, lr.d), `Längste geplante Ausfahrt (${mm(maxL)})`, cw < (D.st.tpS || tot + 1) ? '' : null]);
  M.push(['8 Wochen in Folge im Plan', strk(8), '8 Wochen in Folge im Plan', left >= 8 - sk.cur ? `noch ${8 - sk.cur} ${8 - sk.cur === 1 ? 'Woche' : 'Wochen'}` : null]);
  if (subs.length) M.push(['Zwischenevent gefahren', sp && seasWk(p, sp.date), sn ? `Zwischenevent <span data-noi18n>${esc(sn.name || '')}</span>` : 'Zwischenevent', sn ? fmt(sn.date) : null]);
  if (tp) M.push(['Tapering begonnen', cw >= tp.from && tp.from, 'Tapering beginnt', tp.from > cw ? inW(tp.from) : null]);
  if (ev && p.eventDate) { const d = foTage(p.eventDate, today); M.push(['Renntag geschafft', d < 0 && seasWk(p, p.eventDate), 'Renntag', d > 0 ? (d === 1 ? 'morgen' : `in ${d} Tagen`) : d === 0 ? 'heute' : null]); }
  let last = null; M.forEach(m => { if (m[1] && (!last || m[1] >= last[1])) last = m; });
  const next = foTage(endOf(p), today) > 0 ? M.find(m => !m[1] && m[3] != null) : null;
  const row = (ic, t, r) => `<div class="fo-ms"><span class="fo-msi">${svgI(ic, 16)}</span><span class="fo-mst">${t}</span><span class="fo-msr">${r}</span></div>`;
  return (last ? row(ICO.check, last[0], `Woche ${last[1]}`) : '') + (next ? row(ICO.event, next[2], next[3]) : '');
}

/* ---------- Karte Saison ---------- */
function foSaison(p){
  const D = foWochen(p), today = iso(0), ev = p.goal === 'event' && p.eventDate, end = endOf(p), P = D.ph.find(x => D.cw >= x.from && D.cw <= x.to);
  let kopf, meta;
  if (!D.live) { const d = foTage(p.startDate || p.start, today);
    kopf = `<b>${d}</b><span>${d === 1 ? 'Tag bis zum Planstart' : 'Tage bis zum Planstart'}</span>`; meta = `<span>Start am ${fmt(p.startDate || p.start)}</span> · <span>${D.tot} Wochen bis ${fmt(end)}</span>`; }
  else { const d = foTage(end, today), nm = ev ? `<span data-noi18n>${esc(p.eventName || wkL('Hauptevent', 'Main event'))}</span>` : '';
    kopf = d < 0 ? `<b class="fo-cdi">${svgI(ICO.check, 40)}</b><span>${ev ? 'Event geschafft' : 'Plan geschafft'}</span>` : d === 0 ? `<span>${ev ? 'Heute ist Renntag:' : 'Heute endet dein Plan'}</span>${ev ? ' ' + nm : ''}`
      : ev ? `<b>${d}</b><span><span>${d === 1 ? 'Tag bis' : 'Tage bis'}</span> ${nm}</span>` : `<b>${d}</b><span>${d === 1 ? 'Tag bis zum Planende' : 'Tage bis zum Planende'}</span>`;
    meta = `<span>Woche ${D.cw} von ${D.tot}</span>${P ? ` · <span>${esc(foPhase(P))}</span>` : ''} · <span>${fmt(end)}</span>`; }
  let sf = null; try { sf = ev ? seasonForecast(p).find(o => o.main) || null : null; } catch (e) { elog(e); }
  const T = []; if (sf && !sf.past && sf.t) T.push(foKZiel(p, sf));
  try { T.push(foKFtp(p, sf)); } catch (e) { elog(e); }
  try { T.push(foKWkg(p, sf)); } catch (e) { elog(e); }
  try { T.push(foKVo2()); } catch (e) { elog(e); }
  if (T.length % 2) T[T.length - 1] = T[T.length - 1].replace('class="fo-k', 'class="fo-k fo-w2');
  let sum = '', ms = '';
  if (D.live) {
    const W = rcWeeks(), nd = W.reduce((q, r) => q + (r.nd || 0), 0), R = rcRides(p.startDate || p.start, today), s = rcSum(R), sec = s.n ? s.sec : W.reduce((q, r) => q + (r.dm || 0) * 60, 0), km = s.n && R.filter(a => a.km > 0).length >= .8 * s.n;
    if (nd || sec) sum = `<div class="fo-tw${km ? '' : ' fo-tw2'}"><div><b>${nd}</b><span>Einheiten</span></div><div><b>${rcH(sec)}</b><span>${km ? 'Stunden' : 'Stunden seit Start'}</span></div>${km ? `<div><b>${rcKm(s.km)}</b><span>km seit Start</span></div>` : ''}</div>`;
    try { ms = foMeilen(p, D); } catch (e) { elog(e); }
  }
  const z = T.length && /Prognose Zielzeit/.test(T[0]);
  return `<section class="panel fo-card" id="fx-fos"><div class="fo-cd">${kopf}</div><p class="fo-meta">${meta}</p>${foSky(D, foAnimHeute())}${foLegende(D)}
    <div class="fo-g4">${T.join('')}</div>${sum}${ms ? `<div class="fo-msl">${ms}</div>` : ''}${z ? fnStern('Prognose aus einem Modell, etwa ±10 %. Den Vergleich mit dem Planstart rechnet die App mit deinem FTP zu Beginn nach.') : ''}</section>`;
}

/* ---------- Karte Diese Woche (Logik wie stateCard) ---------- */
function foWoche(p){
  const t = todayIdx(), plan = S.plan || [], dn = S.done || {}, ac = S.actual || {}, dy = [];
  let pm = 0, dm = 0, n = 0, nd = 0, ex = 0, miss = 0, sk = 0, nxt = -1;
  plan.forEach((xc, i) => {
    const x = pOrig(plan, i); if (!x || !x.m) return; n++; pm += x.m; const a = ac[i], ok = !!(dn[i] || a), gone = !(xc && xc.m);
    if (ok) { nd++; dm += a ? Math.round(a.sec / 60) : (xc && xc.m) || x.m; }
    if (i < t || (gone && i <= t)) { ex += x.m; if (!ok) { miss++; if (gone && xc && xc.feel === 'sick') sk++; } }
    if (i >= t && !ok && !gone && nxt < 0) nxt = i;
  });
  for (let i = 0; i < 7; i++) { const x = pOrig(plan, i), xc = plan[i], ok = !!(dn[i] || ac[i]), gone = !(xc && xc.m);
    dy.push(!x || !x.m ? 'r' : ok ? 'd' : i < t || (gone && i <= t) ? (gone && xc && xc.feel === 'sick' ? 's' : 'm') : 'p'); }
  const state = !n ? ['Kein Training geplant', 'var(--mute)'] : sk && miss === sk ? ['Krankheitspause', '#9a6a00'] : miss === 0 && dm >= ex * .9 ? ['Im Plan', 'var(--foOk)'] : miss <= 1 ? ['Leicht im Rückstand', '#9a6a00'] : ['Im Rückstand', '#c0392b'];
  const nx = nxt >= 0 ? plan[nxt] : null, st = rcStreak(), SW = {r:'Ruhetag', d:'erledigt', m:'nicht erledigt', s:'krank', p:'geplant'};
  const txt = (miss ? (sk ? sk + (sk === 1 ? ' Einheit ist wegen Krankheit entfallen.' : ' Einheiten sind wegen Krankheit entfallen.') : '') + (miss - sk ? ' ' + (miss - sk) + (miss - sk === 1 ? ' Einheit wurde nicht erledigt.' : ' Einheiten wurden nicht erledigt.') : '') + ' Nachholen musst du sie nicht.' : nd && !nx && nd === n ? 'Alle Einheiten dieser Woche sind erledigt.' : nd ? 'Alle bisherigen Einheiten dieser Woche sind erledigt.' : '')
    + (nx ? ' Als Nächstes: <b style="color:var(--ink)">' + (nxt === t ? 'Heute' : DAYS[nxt]) + ', ' + esc(nx.n) + '</b> (' + mm(nx.m) + ').' : (n && !(nd === n && !miss) ? ' Diese Woche steht keine Einheit mehr an.' : ''));
  const k = (v, l) => `<div class="fo-k3k"><span class="fo-kv">${v}</span><span class="fo-ks">${l}</span></div>`;
  return `<section class="panel fo-card" id="fx-fow"><div class="fo-top"><h2 class="fo-ttl">Diese Woche</h2><span class="fo-st" style="color:${esc(state[1])}">${state[0] === 'Im Plan' ? svgI(ICO.check, 16) : ''}${state[0]}</span></div>
    <div class="fo-k3">${k(`${nd}<small>/${n}</small>`, 'Einheiten')}${k(rcH(dm * 60), `von ${rcH(pm * 60)} Std.`)}${k(`${st.cur}<small>Wo.</small>`, 'Serie im Plan')}</div>
    <div class="fo-dy">${dy.map((c, i) => `<div class="${i === t ? 'fo-dt' : ''}"><i class="fo-d${c}" aria-hidden="true"></i><span>${i === t ? 'Heute' : DAYS[i].slice(0, 2)}</span><span class="sr-only">${SW[c]}</span></div>`).join('')}</div>
    ${txt.trim() ? `<p class="fo-txt">${txt.trim()}</p>` : ''}</section>`;
}

/* ---------- Regel 9: Monatszeile (bis zum 7. der Vormonat) ---------- */
function foMonat(p){
  const today = iso(0), alt = +today.slice(8, 10) <= 7, mk = alt ? rcPrevMon(rcMonKey(today)) : rcMonKey(today), from = rcMonFrom(mk), to = rcMonTo(mk) < today ? rcMonTo(mk) : today, s = rcSum(rcRides(from, to));
  const A = S.arch || []; let fit = '';
  if (A.length && A[0].d <= addD(from, -42)) { const d = rcCtl(to) - rcCtl(addD(from, -1)); /* Fachabnahme: 42 Tage Daten vor dem Monatsersten, Stand am Vortag */
    let pl = false; if (d < 0) try { const D = foWochen(p); pl = D.out.some(o => o.kurz && wkStart(p, o.w) <= to && addD(wkStart(p, o.w), 6) >= from); } catch (e) { elog(e); }
    fit = Math.abs(d) < 2 ? 'Fitness gleich' : d > 0 ? `Fitness +${d}` : `Fitness −${-d}${pl ? ' (geplant)' : ''}`; }
  const sub = [`<span>${s.n} ${s.n === 1 ? 'Fahrt' : 'Fahrten'}</span>`, s.n ? `<span>${rcH(s.sec)} Std.</span>` : '', fit ? `<span>${fit}${fnMark()}</span>` : ''].filter(Boolean).join(' · ');
  return `<div id="fx-fom"><button class="mlist mrow fo-mon" onclick="goPg('rc')"><span class="mi">${svgI(ICO.week)}</span><span class="min-w-0 flex-1"><span class="block font-semibold">${RC_MON[+mk.slice(5, 7) - 1]}${alt ? '' : ' <span>bisher</span>'}</span><span class="block text-xs" style="color:var(--mute)">${sub}</span></span><span aria-hidden="true" style="color:var(--mute)">›</span></button>${fit ? fnStern('Fitness = Schnitt deiner Belastung über 42 Tage, kein Leistungsmaß.') : ''}</div>`;
}

/* ---------- Seite ---------- */
function foSeite(p){
  try { if (!hasStarted(p)) return foSaison(p) + '<section class="panel p-4"><p class="text-sm" style="color:var(--mute)">Der Plan hat noch nicht begonnen. Ab dem Start siehst du hier, wie deine Woche läuft.</p></section>';
    return foSaison(p) + foWoche(p) + foMonat(p); }
  catch (e) { elog(e); return hasStarted(p) ? stateCard() : '<section class="panel p-4"><p class="text-sm" style="color:var(--mute)">Der Plan hat noch nicht begonnen. Ab dem Start siehst du hier, wie deine Woche läuft.</p></section>'; }
}
