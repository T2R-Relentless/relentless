/* ---------- F81, Teil A: Saison und Events als Zeitstrahl (Präfix ps) ----------
   Zeichnet nur: Phasen aus phases (05), Fitness (CTL) aus formRows (11-saison-check, Tageswerte wie auf den Event-Karten), Events aus p.subs und Hauptevent.
   Bewusst ohne Stunden und Wochen (Gesamtplan) und ohne Tageswerte zum Antippen (Formkurve), dorthin führen die Knöpfe darunter. */

/* Alle Zahlen der Seite an einer Stelle. R: formRows, je Seite genau einmal geholt */
function psSaiD(p, R){
  const heute = iso(0), E = (p.subs || []).filter(s => s.date && s.date < p.eventDate).map(s => ({name:s.name, date:s.date, prio:s.prio || 'C', dist:+s.dist || 0, hm:+s.hm || 0}))
    .concat([{name:p.eventName || '', date:p.eventDate, prio:'A', main:true, dist:+p.dist || 0, hm:+p.hm || 0}]).sort((a, b) => a.date.localeCompare(b.date)).map(e => ({...e, n:egTage(e.date)}));
  const ph = phases(p), bis = addD(p.start, ph[ph.length - 1].to * 7 - 1), voll = bis >= p.eventDate, ende = voll ? p.eventDate : bis; /* höchstens 52 Wochen geplant: danach weder Phasen noch Fitness */
  const rows = (R ? R.rows : []).filter(r => r.day >= p.start && r.day <= ende), wert = d => { const r = rows.find(x => x.day === d); return r ? Math.round(r.ctl) : null; };
  /* Tapering-Satz nur, wenn die Fitness vor einem kommenden A-Event wirklich sinkt (Vortag gegen Höchstwert der drei Wochen davor) */
  const sinkt = E.some(e => { if (e.prio !== 'A' || e.n < 1) return false; const v = rows.filter(r => r.day < e.date).slice(-21).map(r => r.ctl); return v.length > 7 && Math.max(...v) - v[v.length - 1] >= 1; });
  return {heute, sinkt, E, kom:E.filter(e => e.n >= 0), alt:E.filter(e => e.n < 0).reverse(), main:E[E.length - 1], ph, voll, ende, rows, src:R ? R.src : '', w0:wert(heute), w1:wert(p.eventDate),
    ist:R && R.src === 'rides' ? rows.filter(r => r.day <= heute) : [], plan:R && R.src === 'rides' ? rows.filter(r => r.day >= heute) : rows};
}
/* Zeitstrahl: Fahnen in drei Reihen (A, B, C), Fitness, Phasenband, Monate. Fahnen einer Reihe, die sich überdecken würden, werden zum Strich ohne Buchstaben */
function psSaiSvg(p, D){
  const W = 343, l = 28, re = 6, y0 = 66, y1 = 146, yb = 152, H = 202, t0 = dOnly(p.start), sp = Math.max(1, Math.round((dOnly(p.eventDate) - t0) / 864e5)), n = d => Math.round((dOnly(d) - t0) / 864e5), x = d => l + Math.min(sp, Math.max(0, n(d))) / sp * (W - l - re), f = v => v.toFixed(1);
  const V = D.rows.map(r => r.ctl), lo = V.length ? Math.max(0, Math.floor((Math.min(...V) - 3) / 10) * 10) : 0, hi = V.length ? Math.max(lo + 20, Math.ceil((Math.max(...V) + 2) / 10) * 10) : 0, y = v => y1 - (v - lo) / (hi - lo) * (y1 - y0);
  /* ab 10 Wochen ein Punkt je Woche (Sonntag), sonst flimmert die Linie im Wochenrhythmus; Anfang, heute, Vortag und Eventtag bleiben genau */
  const vor = addD(p.eventDate, -1), li = A => A.filter((r, i) => sp < 70 || !i || i === A.length - 1 || r.day === vor || r.day === D.heute || n(r.day) % 7 === 6).map(r => `${f(x(r.day))},${f(y(r.ctl))}`).join(' '), {ist, plan} = D;
  const kurve = V.length ? `${[lo, hi].map(v => `<line x1="${l}" x2="${W - re}" y1="${f(y(v))}" y2="${f(y(v))}" class="eg-gl"/><text x="${l - 5}" y="${f(y(v) + 4)}" text-anchor="end" class="eg-t">${v}</text>`).join('')}<polygon points="${f(x(D.rows[0].day))},${y1} ${li(D.rows)} ${f(x(D.rows[D.rows.length - 1].day))},${y1}" class="ps-fl"/>${ist.length > 1 ? `<polyline points="${li(ist)}" class="ps-ist"/>` : ''}${plan.length > 1 ? `<polyline points="${li(plan)}" class="ps-pl"/>` : ''}` : '';
  const band = D.ph.map(q => { const a = addD(p.start, (q.from - 1) * 7), e = addD(p.start, q.to * 7), xa = x(a), b = x(e) - xa; return b > .5 ? `<rect x="${f(xa)}" y="${yb}" width="${f(b)}" height="14" class="ps-ph" style="--c:${esc(q.color)}"/>` : ''; }).join('');
  /* Achse: Monate, bei kurzen Plänen Beginn und Eventtag */
  const M = []; for (let d = new Date(t0.getFullYear(), t0.getMonth() + 1, 1, 12); d <= dOnly(p.eventDate); d.setMonth(d.getMonth() + 1)) M.push(lstr(d));
  const mw = (W - l - re) / sp * 30, mo = d => { const s = dOnly(d).toLocaleDateString(lang() === 'en' ? 'en-GB' : 'de-DE', {month:'short'}).replace('.', ''); return mw >= 27 ? s.slice(0, 3) : s[0]; };
  const achse = M.length < 2 ? `<text x="${l}" y="${yb + 28}" class="eg-t">${fmt(p.start).slice(0, 6)}</text><text x="${W - re}" y="${yb + 28}" text-anchor="end" class="eg-t">${fmt(p.eventDate).slice(0, 6)}</text>`
    : `<g data-noi18n>${M.map(d => `<line x1="${f(x(d))}" x2="${f(x(d))}" y1="${yb + 14}" y2="${yb + 19}" class="eg-gl"/>${W - re - x(d) >= (mw >= 27 ? 22 : 9) ? `<text x="${f(x(d) + 2)}" y="${yb + 28}" class="eg-t">${mo(d)}</text>` : ''}`).join('')}</g>`;
  /* Hauptevent zuerst, dann zeitlich: Wer keinen Platz für den Buchstaben hat, wird zum Strich */
  const Y = {A:4, B:22, C:40}, bel = {A:[], B:[], C:[]}, F = [...D.E].filter(e => n(e.date) >= 0).sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0) || a.date.localeCompare(b.date)).map(e => {
    const k = Y[e.prio] == null ? 'C' : e.prio, xe = x(e.date), li2 = xe > W - re - 17, a = li2 ? xe - 16 : xe, frei = !bel[k].some(q => a < q + 18 && a > q - 18); if (frei) bel[k].push(a); return {e, k, xe, a, frei}; });
  const cl = o => `ps-fa${o.e.n < 0 ? ' ps-vb' : ''}`;
  const stg = F.map(o => `<g class="${cl(o)}"><line x1="${f(o.xe)}" x2="${f(o.xe)}" y1="${Y[o.k] + (o.frei ? 0 : 15)}" y2="${yb + 14}" class="ps-st${o.k === 'A' ? ' ps-sa' : ''}"/></g>`).join(''), fah = F.filter(o => o.frei).map(o => `<g class="${cl(o)} ps-${o.k}"><rect x="${f(o.a)}" y="${Y[o.k]}" width="16" height="15"/><text x="${f(o.a + 8)}" y="${Y[o.k] + 11.5}" text-anchor="middle" data-noi18n>${o.k}</text></g>`).join('');
  const hx = x(D.heute), jetzt = D.heute >= p.start && D.heute <= p.eventDate ? `<line x1="${f(hx)}" x2="${f(hx)}" y1="58" y2="${yb + 17}" class="ps-he"/><text x="${f(Math.min(W - 18, Math.max(16, hx)))}" y="${H - 5}" text-anchor="middle" class="eg-pl">heute</text>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="ps-sai" role="img" aria-label="${esc(`Zeitstrahl der Saison mit ${D.E.length} ${D.E.length === 1 ? 'Event' : 'Events'}, Trainingsphasen und Fitness`)}">${kurve}${band}${achse}${jetzt}${stg}${fah}</svg>`;
}
function psLegende(D){
  const P = [...new Map(D.ph.map(q => [q.name, q.color])).entries()], nr = k => D.E.some(e => e.prio === k);
  return `<div class="eg-leg">${P.map(([t, c]) => `<span><i class="ps-lp" style="--c:${esc(c)}"></i><span>${t}</span></span>`).join('')}</div>${['A', 'B', 'C'].filter(nr).length > 1 || D.E.length > 1 ? '<p class="mt-1 text-xs" style="color:var(--mute)">Fahnen = Events nach Priorität A, B und C</p>' : ''}`;
}
/* Eine Zeile je Event: Priorität, Name, Datum und Strecke, Tage bis dahin */
function psEvZeile(e){
  const en = lang() === 'en', hm = e.hm ? `, ${e.hm.toLocaleString(en ? 'en-US' : 'de-DE')} ${en ? 'm' : 'hm'}` : '', km = e.dist ? ` · <span data-noi18n>${en ? String(Math.round(e.dist * 10) / 10) : f1(e.dist)} km${hm}</span>` : '';
  const wann = e.n === 0 ? 'heute' : e.n > 0 ? `in ${e.n} ${e.n === 1 ? 'Tag' : 'Tagen'}` : `vor ${-e.n} ${e.n === -1 ? 'Tag' : 'Tagen'}`;
  return `<div class="ps-ev"><span class="ps-pr ps-${esc(e.prio)}" data-noi18n>${esc(e.prio)}</span><div class="min-w-0"><p class="font-semibold">${e.name ? `<span data-noi18n>${esc(e.name)}</span>` : 'Hauptevent'}</p><p class="text-xs" style="color:var(--mute)"><span>${fmt(e.date)}</span>${km}${e.main ? ' · <span class="eg-nb">Saisonhöhepunkt</span>' : ''}</p></div><b class="ps-wa">${wann}</b></div>`;
}
/* Seite „Saison und Events“ */
function psSaison(p){
  if (!p || p.goal !== 'event' || !p.start || !p.eventDate) return egOhneStrecke('');
  let R = null; try { R = formRows(p); } catch (e) { elog(e); }
  const D = psSaiD(p, R), nx = D.kom[0], T = n => n === 0 ? 'Heute' : `${n} ${n === 1 ? 'Tag' : 'Tage'}`, P = t => `<p class="mt-2 text-xs" style="color:var(--mute)">${t}</p>`, note = seasonNote(p), hat = (p.subs || []).length > 0;
  const kach = egKachel([nx && !nx.main ? ['Nächstes Event', T(nx.n)] : null, ['Hauptevent', D.main.n < 0 ? 'vorbei' : T(D.main.n)], ['Events geplant', D.kom.length]]);
  const fit = D.rows.length ? `${D.w0 != null || D.w1 != null ? `<p class="mt-2 text-sm">${[D.w0 != null && D.main.n > 0 ? `<span>Fitness heute <b>${D.w0}</b></span>` : '', D.w1 != null ? `<span>am Hauptevent <b>${D.w1}</b></span>` : ''].filter(Boolean).join(' · ')}</p>` : ''}
    ${P(D.src === 'rides' ? [D.ist.length > 1 ? 'Durchgezogen: aus deinen Fahrten.' : '', D.plan.length > 1 ? 'Gestrichelt: wenn du wie geplant trainierst.' : ''].filter(Boolean).join(' ') : 'Aus dem Plan geschätzt, noch nicht aus deinen Fahrten.')}${D.sinkt ? P('Vor dem Event sinkt die Fitness absichtlich: Du wirst frischer.') : ''}` : '';
  const leer = '<p class="text-sm" style="color:var(--mute)">Noch keine weiteren Events. Trag alle Rennen deiner Saison ein, beliebig viele: als A-Event mit eigenem Formhöhepunkt oder als B- und C-Rennen auf dem Weg zum Hauptevent.</p>';
  return `<section class="panel p-4" id="fx-subs"><div class="ps-ka">${kach}</div>
    <h2 class="mt-4 font-semibold">Fitness über die Saison${noPwr() ? ' (geschätzt)' : ''}</h2>${psSaiSvg(p, D)}${psLegende(D)}${fit}${D.voll ? '' : P('Phasen und Fitness sind höchstens 52 Wochen im Voraus geplant. Danach bleibt der Zeitstrahl leer.')}
    ${D.rows.length ? infoK('Was bedeutet Fitness?', 'Fitness ist deine durchschnittliche Belastung der letzten Wochen. Sie zeigt, wie viel du trainiert hast, nicht wie schnell du bist.') : ''}
    <div class="ps-kn"><button class="ghost" onclick="goPg('overview')">Gesamtplan</button><button class="ghost" onclick="goPg('sform')">Formkurve</button></div></section>
  <section class="panel mt-4 p-4"><h2 class="eyebrow">Events</h2>${D.kom.length ? `<div class="ps-li mt-1">${D.kom.map(psEvZeile).join('')}</div>` : '<p class="mt-2 text-sm">Alle Events liegen hinter dir.</p>'}
    ${!hat ? `<div class="mt-3">${leer}</div>` : D.kom.length === 1 ? '<p class="mt-2 text-sm" style="color:var(--mute)">Alle weiteren Events liegen hinter dir.</p>' : ''}
    ${D.alt.length ? `<details class="eg-dt"><summary>Vergangene Events (${D.alt.length})</summary><div class="ps-li">${D.alt.map(psEvZeile).join('')}</div></details>` : ''}
    ${note ? `<div class="mt-3">${note}</div>` : ''}
    ${infoK('Was bedeuten A, B und C?', 'A-Event: Tapering davor, eine Woche Regeneration danach. B-Rennen: 2 bis 3 Tage Mini-Tapering davor, 1 bis 2 Tage Erholung danach. C-Rennen: kein Tapering, du fährst es als hartes Training. In der Woche eines Rennens ersetzt es den Long Ride.')}
    <button class="ghost mt-3" style="min-height:44px" onclick="editSubs()">${hat ? 'Events bearbeiten' : 'Events hinzufügen'}</button></section>`;
}
