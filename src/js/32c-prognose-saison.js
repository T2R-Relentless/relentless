/* ---------- F81, Teil A: Saison und Events als Zeitstrahl (Präfix ps) ----------
   Zeichnet nur: Phasen aus phases (05), Fitness (CTL) aus formRows (11-saison-check, Tageswerte wie auf den Event-Karten), Events aus p.subs und Hauptevent.
   Bewusst ohne Stunden und Wochen (Gesamtplan) und ohne Tageswerte zum Antippen (Formkurve), dorthin führen die Knöpfe darunter. */

/* Alle Zahlen der Seite an einer Stelle. R: formRows, je Seite genau einmal geholt */
function psSaiD(p, R){
  const heute = iso(0), E = zwrOhne(p).filter(s => s.date && s.date < p.eventDate).map(s => ({name:s.name, date:s.date, prio:s.prio || 'C', dist:+s.dist || 0, hm:+s.hm || 0}))
    .concat([{name:p.eventName || '', date:p.eventDate, prio:'A', main:true, dist:+p.dist || 0, hm:+p.hm || 0}]).sort((a, b) => a.date.localeCompare(b.date)).map(e => ({...e, n:egTage(e.date)}));
  const ph = phases(p), bis = addD(p.start, ph[ph.length - 1].to * 7 - 1), voll = bis >= p.eventDate, ende = voll ? p.eventDate : bis; /* höchstens 52 Wochen geplant: danach weder Phasen noch Fitness */
  const rows = (R ? R.rows : []).filter(r => r.day >= p.start && r.day <= ende).map(r => r.day === p.eventDate ? {...r, ctl:r.ctl0} : r) /* letzter Punkt: Stand am Start, wie auf der Event-Karte */, wert = d => { const r = rows.find(x => x.day === d); return r ? Math.round(r.ctl) : null; };
  /* Tapering-Satz nur, wenn die Fitness vor einem kommenden A-Event wirklich sinkt (Vortag gegen Höchstwert der drei Wochen davor) */
  const sinkt = E.some(e => { if (e.prio !== 'A' || e.n < 1) return false; const v = rows.filter(r => r.day < e.date).slice(-21).map(r => r.ctl); return v.length > 7 && Math.max(...v) - v[v.length - 1] >= 1; });
  return {heute, sinkt, E, kom:E.filter(e => e.n >= 0), alt:E.filter(e => e.n < 0).reverse(), main:E[E.length - 1], ph, voll, ende, rows, src:R ? R.src : '', w0:wert(heute), w1:(r => r ? Math.round(r.ctl0) : null)(rows.find(r => r.day === p.eventDate)),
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
  const C = new Map(); D.ph.forEach(q => { const s = C.get(q.color) || new Set(); s.add(q.name); C.set(q.color, s); }); /* gleiche Farbe = ein Eintrag (Aufbau, Wiederaufbau) */
  const P = [...C.entries()].map(([c, s]) => [[...s].map(t => `<span>${t}</span>`).join(', '), c]), nr = k => D.E.some(e => e.prio === k);
  return `<div class="eg-leg">${P.map(([t, c]) => `<span><i class="ps-lp" style="--c:${esc(c)}"></i><span>${t}</span></span>`).join('')}</div>${['A', 'B', 'C'].filter(nr).length > 1 || D.E.length > 1 ? '<p class="mt-1 text-xs" style="color:var(--mute)">Fahnen = Events nach Priorität A, B und C</p>' : ''}`;
}
/* Eine Zeile je Event: Priorität, Name, Datum und Strecke, Tage bis dahin */
function psEvZeile(e){
  const en = lang() === 'en', hm = e.hm ? `, ${e.hm.toLocaleString(en ? 'en-US' : 'de-DE')} ${en ? 'm' : 'hm'}` : '', km = e.dist ? ` · <span data-noi18n>${en ? String(Math.round(e.dist * 10) / 10) : f1(e.dist)} km${hm}</span>` : '';
  const wann = e.n === 0 ? 'heute' : e.n > 0 ? `in ${e.n} ${e.n === 1 ? 'Tag' : 'Tagen'}` : `vor ${-e.n} ${e.n === -1 ? 'Tag' : 'Tagen'}`;
  return `<div class="ps-ev"><span class="ps-pr ps-${esc(e.prio)}" data-noi18n>${esc(e.prio)}</span><div class="min-w-0"><p class="font-semibold">${e.name ? `<span data-noi18n>${esc(e.name)}</span>` : 'Hauptevent'}</p><p class="text-xs" style="color:var(--mute)"><span>${fmt(e.date)}</span>${km}${e.main ? ' · <span class="eg-nb">Saisonhöhepunkt</span>' : ''}</p></div><b class="ps-wa">${wann}</b></div>`;
}
/* Kommende Events: die nächsten fünf und das Hauptevent, dazwischen der Rest eingeklappt */
function psKommende(K){
  const L = K.length > 7 ? K.slice(0, 5) : K, rest = K.slice(L.length, -1), Z = A => `<div class="ps-li mt-1">${A.map(psEvZeile).join('')}</div>`;
  return Z(L) + (rest.length ? `<details class="eg-dt"><summary>Weitere Events (${rest.length})</summary>${Z(rest)}</details>${Z(K.slice(-1))}` : '');
}
/* Saisonhinweis wie seasonNote (05); mehrere knappe Abstände stehen in einem Kasten statt in fast gleichen */
function psNote(p){
  const si = seasonInfo(p), eng = si.gaps.filter(x => x.keep); if (!si.multi || eng.length < 2) return seasonNote(p);
  return `<p class="text-sm"><b>${si.nA} Formhöhepunkte</b> in dieser Saison. Vor jedem A-Event plant die App ein Tapering, danach eine Woche Regeneration.</p>
    <div class="ps-gb mt-2" style="background:#fff6dc;border:1px solid #d9a400"><p>Zwischen diesen A-Events liegt wenig Zeit:</p><ul>${eng.map(x => `<li><b data-noi18n>${esc(x.a.name)}</b> und <b data-noi18n>${esc(x.b.name)}</b>: <span>${x.g} ${x.g === 1 ? 'Woche' : 'Wochen'}</span></li>`).join('')}</ul><p>Für einen neuen Formaufbau braucht es etwa ${SEASON_MIN}. Die App hält deshalb deine Form mit kurzen, knackigen Einheiten und plant ein kurzes Tapering. Die Form erreicht trotzdem ihren Höhepunkt, aber nicht ganz so hoch wie nach einem vollen Aufbau.</p></div>`;
}
/* Seite „Saison und Events“ */
function psSaison(p){
  if (p && p.start && p.goal !== 'event') return zwrSaisonUi(p).replace('panel mt-4 p-4', 'panel p-4'); /* F91: Pläne ohne Event-Ziel tragen hier nur Zwift-Rennen ein */
  if (!p || p.goal !== 'event' || !p.start || !p.eventDate) return egOhneStrecke('');
  let R = null; try { R = formRows(p); } catch (e) { elog(e); }
  const D = psSaiD(p, R), nx = D.kom[0], T = n => n === 0 ? 'Heute' : `${n} ${n === 1 ? 'Tag' : 'Tage'}`, P = t => `<p class="mt-2 text-xs" style="color:var(--mute)">${t}</p>`, note = psNote(p), hat = zwrOhne(p).length > 0;
  const kach = egKachel([nx && !nx.main ? ['Nächstes Event', T(nx.n)] : null, ['Hauptevent', D.main.n < 0 ? 'vorbei' : T(D.main.n)], ['Events geplant', D.kom.length]]);
  const fit = D.rows.length ? `${D.w0 != null || D.w1 != null ? `<p class="mt-2 text-sm" style="text-wrap:balance">${[D.w0 != null && D.main.n > 0 ? `<span>Fitness heute <b>${D.w0}</b></span>` : '', D.w1 != null ? `<span>am Start des Hauptevents <b>${D.w1}</b></span>` : ''].filter(Boolean).join(' · ')}</p>` : ''}${D.w1 != null ? `<p class="ps-xs" data-noi18n>${evFit0T()}</p>` : ''}
    ${P(D.src === 'rides' ? [D.ist.length > 1 ? 'Durchgezogen: aus deinen Fahrten.' : '', D.plan.length > 1 ? 'Gestrichelt: wenn du wie geplant trainierst.' : ''].filter(Boolean).join(' ') : 'Aus dem Plan geschätzt, noch nicht aus deinen Fahrten.')}${D.sinkt ? P('Vor dem Event sinkt die Fitness absichtlich: Du wirst frischer.') : ''}` : '';
  const leer = '<p class="text-sm" style="color:var(--mute)">Noch keine weiteren Events. Trag alle Rennen deiner Saison ein, beliebig viele: als A-Event mit eigenem Formhöhepunkt oder als B- und C-Rennen auf dem Weg zum Hauptevent.</p>';
  return `<section class="panel p-4" id="fx-subs"><div class="ps-ka">${kach}</div>
    <h2 class="mt-4 font-semibold">Fitness über die Saison${noPwr() ? ' (geschätzt)' : ''}</h2>${psSaiSvg(p, D)}${psLegende(D)}${fit}${D.voll ? '' : P('Phasen und Fitness sind höchstens 52 Wochen im Voraus geplant. Danach bleibt der Zeitstrahl leer.')}
    ${D.rows.length ? infoK('Was bedeutet Fitness?', 'Fitness ist deine durchschnittliche Belastung der letzten Wochen. Sie zeigt, wie viel du trainiert hast, nicht wie schnell du bist.') : ''}
    <div class="ps-kn"><button class="ghost" onclick="goPg('overview')">Gesamtplan</button><button class="ghost" onclick="goPg('sform')">Formkurve</button></div></section>
  <section class="panel mt-4 p-4"><h2 class="eyebrow">Events</h2>${D.kom.length ? `${psKommende(D.kom)}` : '<p class="mt-2 text-sm">Alle Events liegen hinter dir.</p>'}
    ${!hat ? `<div class="mt-3">${leer}</div>` : D.kom.length === 1 ? '<p class="mt-2 text-sm" style="color:var(--mute)">Alle weiteren Events liegen hinter dir.</p>' : ''}
    ${D.alt.length ? `<details class="eg-dt"><summary>Vergangene Events (${D.alt.length})</summary><div class="ps-li">${D.alt.map(psEvZeile).join('')}</div></details>` : ''}
    ${note ? `<div class="mt-3">${note}</div>` : ''}
    ${infoK('Was bedeuten A, B und C?', 'A-Event: Tapering davor, eine Woche Regeneration danach. B-Rennen: 2 bis 3 Tage Mini-Tapering davor, 1 bis 2 Tage Erholung danach. C-Rennen: kein Tapering, du fährst es als hartes Training. In der Woche eines Rennens ersetzt es den Long Ride.')}
    <button class="ghost mt-3" style="min-height:44px" onclick="editSubs()">${hat ? 'Events bearbeiten' : 'Events hinzufügen'}</button></section>${zwrSaisonUi(p)}`;
}

/* ---------- F81, Teil B: Plan-Check als Grafik ----------
   Zeichnet nur: Alle Zahlen kommen aus planCheck (11), egNeed und egSatz (32a) und den eingetragenen FTP-Werten (p.ftpH). */
const psEnde = p => (p.goal === 'event' ? p.eventDate : p.endDate) || '';
/* Taper-Regel (Fachregel 4): ab 14 Tagen vor Event bzw. FTP-Termin keine Werbung für mehr Training. Quelle für planCheck, goalOpts, Hebel, Saison und Seite */
const psNah = p => p.goal !== 'fitness' && !!psEnde(p) && egTage(psEnde(p)) <= 14;
const PS_MEHR = ['boost', 'intF', 'longDay', 'longPri', 'wkBlk'];
/* Text eines Renntag-Hebels; kurz vor dem Event wird nichts Neues mehr trainiert */
const psLev = (p, k) => k === 'fuel' && psNah(p) ? '60 bis 90 g Kohlenhydrate pro Stunde. Nur, was du im Training schon gut vertragen hast' : LEV[k].d;
/* Nächstes A-Event in höchstens 14 Tagen, Hauptevent später: Maßnahmen erst danach beginnen */
function psErst(p){
  if (p.goal !== 'event' || psNah(p)) return '';
  const e = (p.subs || []).filter(s => s.prio === 'A' && s.date && egTage(s.date) >= 0 && egTage(s.date) <= 14).sort((a, b) => a.date.localeCompare(b.date))[0];
  return e ? `<p class="mt-2 text-sm font-semibold" data-noi18n>${wkL(`Erst nach ${esc(e.name || 'dem nächsten A-Event')} beginnen.`, `Start only after ${esc(e.name || 'the next A event')}.`)}</p>` : '';
}
/* Ausgefallenes Training (Fachregel 6): letzte bis zu 4 volle Planwochen, mindestens 2. Plan (pm) aus dem ursprünglichen Wochenstand, gefahren aus „ak“ samt
   Zusatzfahrten; der gekürzte Plan in „ak“ würde den Ausfall verstecken. Wochen ohne Eintrag (App nicht geöffnet) zählen mit den geplanten Minuten aus
   planStats und den Fahrten des Tages. Auslöser: unter 70 % oder ab 7 Krankheitstagen. Rückgabe: '' oder der Wortlaut: 'aus', 'krank' (Krankheitstag in diesen
   Wochen oder Meldung in den letzten 28 Tagen), 'akut' (Pause wegen krank, erkältet oder Schmerzen läuft noch) oder 'leer' (gar nichts eingetragen: neutraler
   Hinweis, blendet nichts aus; planCheck meldet das getrennt als c.leer) */
function psAusfall(p){
  if (!p.start || !hasStarted(p) || (psEnde(p) && egTage(psEnde(p)) < 0)) return '';
  const cw = curWeek(p), erst = p.startDate && p.startDate > p.start ? 2 : 1; let n = 0, pm = 0, dm = 0, sick = 0, wm = null;
  for (let w = cw - 1; w >= Math.max(erst, cw - 4); w--) {
    const r = (p.wh || {})[w]; n++;
    if (r) { pm += +r.pm || 0; dm += +(r.ak ? r.ak.dm : r.dm) || 0; sick += +r.sick || 0; continue; }
    wm = wm || planStats(p).wm; pm += wm[w] || 0; for (let i = 0; i < 7; i++) { const t = hsTagIst(i, w); dm += t ? t.sec / 60 : 0; }
  }
  if (n < 2 || !(sick >= 7 || (pm > 0 && dm < pm * .7))) return '';
  let R = [], pause = null; try { R = sickReps(); pause = sickStrPause(iso(0), R); } catch (e) { elog(e); }
  return pause ? 'akut' : sick > 0 || R.some(r => r.d <= iso(0) && r.d > iso(-28)) ? 'krank' : dm === 0 ? 'leer' : 'aus';
}
/* Steht der Ausfall-Kasten, gibt es statt Vorschlägen für mehr Training diesen Satz */
const psSpaeterT = aus => `${(an => aus === 'akut' ? (an ? 'Wenn du wieder gesund bist: Fahr erst zwei Wochen nach dem angepassten Plan.' : 'Wenn du wieder gesund bist: Fahr erst zwei Wochen nach Plan.') : an ? 'Fahr erst zwei Wochen wieder nach dem angepassten Plan.' : 'Fahr erst zwei Wochen wieder nach Plan.')(typeof ppGesenkt === 'function' && ppGesenkt()) /* F90, P-27 */} Danach kannst du über mehr Training entscheiden.`, psSpaeter = (p, aus) => psNah(p) ? '' : `<p class="mt-2 text-sm">${psSpaeterT(aus)}</p>`;
/* Am Zieltag selbst zeigt die Seite überall die heutige FTP. Nur Anzeige: Zeiten und Urteil bleiben aus planCheck */
const psTag0 = p => !!psEnde(p) && egTage(psEnde(p)) === 0;
const psBase0 = (p, b) => psTag0(p) ? {...b, mid:p.ftp, lo:p.ftp, hi:p.ftp} : b;
const psC0 = (p, c, live) => live && psTag0(p) ? {...c, base0:c.base, base:psBase0(p, c.base), sc:c.sc.map((x, i) => i ? x : {...x, ftp:psBase0(p, x.ftp)})} : c;
/* Datum des letzten FTP-Werts, wenn er älter als 8 Wochen ist */
function psFtpAlt(p){
  if (noPwr() || hkEst(p)) return '';
  const d = (p.ftpH || []).filter(h => h && h.d && h.v > 0).map(h => h.d).concat(Object.values(p.res || {}).filter(r => r && r.adopted && r.date).map(r => r.date)).filter(x => x <= iso(0)).sort().pop();
  return d && d < addD(iso(0), -56) ? d : '';
}
/* Kurve: bisher = eingetragene FTP-Werte (Stufen), Prognose = ftpProj in Schritten k = 0 bis c.weeks, gleichmäßig bis zum Zieltag verteilt. Das Ende ist c.base */
function psFtpD(p, c){
  const heute = iso(0), ende = psEnde(p) || addD(p.start, c.st.tot * 7 - 1), vorbei = ende < heute, rest = egTage(ende), nah = !vorbei && rest <= 14, s0 = p.start < heute ? p.start : heute, w6 = addD(ende, -42), start = nah && w6 > s0 ? w6 : s0, /* ab 14 Tagen vorher zeigt die Achse nur die letzten 6 Wochen */ bis = vorbei ? ende : heute;
  const V = []; let v0 = null; (p.ftpH || []).filter(h => h && h.d && h.v > 0 && h.d <= bis).sort((a, b) => a.d.localeCompare(b.d)).forEach(h => { if (h.d <= start) v0 = h.v; else V.push({d:h.d, v:h.v}); });
  if (v0 !== null) V.unshift({d:start, v:v0});
  if (V.length && !vorbei && V[V.length - 1].v !== p.ftp) V.push({d:heute, v:p.ftp});
  const n = !vorbei && ende > heute ? c.weeks : 0, f = (k, m) => p.ftp * (1 + c.base.G / 100 * (1 - Math.exp(-k / 12)) * m);
  return {heute, ende, vorbei, start, gek:start !== s0, kurz:!vorbei && rest <= 8, ab:p.start > heute ? p.start : heute, V, n, mid:Array.from({length:n + 1}, (_, k) => f(k, 1)), lo:Array.from({length:n + 1}, (_, k) => f(k, .6)), hi:Array.from({length:n + 1}, (_, k) => f(k, 1.4))};
}
function psFtpSvg(p, c, D, need){
  const W = 343, H = 196, l = 30, re = 8, t = 22, b = 22, f = v => v.toFixed(1), z = d => dOnly(d).getTime(), sp = Math.max(1, z(D.ende) - z(D.start)), X = d => l + Math.min(1, Math.max(0, (z(d) - z(D.start)) / sp)) * (W - l - re), xE = W - re, xH = X(D.heute), xA = X(D.ab);
  const vals = D.V.map(h => h.v).concat(D.vorbei ? [] : [p.ftp], D.n ? [D.lo[D.n], D.hi[D.n]] : [], need ? [need] : []); if (!vals.length) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), st = [5, 10, 20, 50, 100, 200].find(s => Math.ceil(mx / s) - Math.floor(mn / s) <= 5) || 500, lo = Math.floor(mn / st) * st, hi = Math.max(lo + 2 * st, Math.ceil(mx / st) * st), Y = v => t + (hi + st / 2 - v) / (hi - lo + st) * (H - t - b), G = []; for (let v = lo; v <= hi; v += st) G.push(v);
  const xk = k => xA + (xE - xA) * k / D.n, li = A => A.map((v, k) => `${f(xk(k))},${f(Y(v))}`), ist = D.V.length ? 'M' + D.V.map((h, i) => (i ? `${f(X(h.d))},${f(Y(D.V[i - 1].v))}L` : '') + `${f(X(h.d))},${f(Y(h.v))}`).join('L') + `L${f(D.vorbei ? xE : xH)},${f(Y(D.V[D.V.length - 1].v))}` : '';
  /* Beschriftungen: erster Platz ohne Berührung mit Linien und anderen Zahlen */
  const rt = `${p.goal === 'event' ? 'Event' : p.goal === 'ftp' ? 'Ziel' : 'Planende'} ${fmt(D.ende).slice(0, 6)}`, rw = trTxt(rt).length * 6.2, lt = D.gek ? (lang() === 'en' ? fmt(D.start).slice(0, 5).replace('.', '/') : fmt(D.start).slice(0, 6)) : p.start < D.heute || D.vorbei ? 'Planstart' : 'heute', mt = D.vorbei ? '' : p.start < D.heute ? 'heute' : p.start > D.heute ? 'Planstart' : '', mx2 = p.start < D.heute ? xH : xA, mw = trTxt(mt).length * 3.1;
  const kl = mt && mx2 - mw < l + trTxt(lt).length * 6.2 + 6, kr = mt && mx2 + mw > xE - rw - 6, xT = Math.min(mx2, xE - 28 - mw);
  const pk = [], box = kr && mt === 'heute' ? [[xT - mw - 2, 4, xT + mw + 2, 19]] : [], seg = (x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4)); for (let i = 0; i <= n; i++) pk.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); };
  D.V.forEach((h, i) => { const x1 = i + 1 < D.V.length ? X(D.V[i + 1].d) : D.vorbei ? xE : xH; seg(X(h.d), Y(h.v), x1, Y(h.v)); if (D.V[i + 1]) seg(x1, Y(h.v), x1, Y(D.V[i + 1].v)); });
  if (D.n) D.mid.forEach((v, k) => { if (k) seg(xk(k - 1), Y(D.mid[k - 1]), xk(k), Y(v)); }); if (need) seg(l, Y(need), xE, Y(need)); if (!D.vorbei) seg(xH, t, xH, H - b); if (p.goal === 'event') box.push([xE - 26, 2, xE, 19]);
  const setz = (tx, L0) => { const w = trTxt(tx).length * 6.9, B = ([x, y, a]) => { const x0 = a === 'end' ? x - w : x; return [x0, y - 10, x0 + w, y + 3]; };
    /* zuerst die Plätze neben dem Punkt, dann in kleinen Schritten weiter weg */
    const L = L0.concat(...[8, 16, 24, 36, 48, 64].map(d => L0.flatMap(([x, y, a]) => [[x, y - d, a], [x, y + d, a]])));
    const k = L.map(q => { const r = B(q); return {q, r, m:pk.filter(([x, y]) => x > r[0] - 2 && x < r[2] + 2 && y > r[1] - 1 && y < r[3] + 1).length + 60 * box.filter(o => o[0] < r[2] + 3 && o[2] > r[0] - 3 && o[1] < r[3] + 1 && o[3] > r[1] - 1).length + (r[0] < l - 1 || r[2] > W || r[1] < 0 || r[3] > H - b + 2 ? 200 : 0)}; }).reduce((a, x) => !a || x.m < a.m ? x : a, null);
    box.push(k.r); return `<text x="${f(k.q[0])}" y="${f(k.q[1])}"${k.q[2] === 'end' ? ' text-anchor="end"' : ''} class="ps-ink">${tx}</text>`; };
  let tx = ''; const yH = Y(p.ftp);
  if (D.n || D.kurz) { const eb = [[xE - 10, Y(D.lo[D.n]) + 17, 'end'], [xE - 10, Y(D.hi[D.n]) - 8, 'end'], [xE - 10, Y(D.lo[D.n]) + 31, 'end'], [xE - 10, Y(D.hi[D.n]) - 22, 'end']].concat(D.kurz ? [[xH - 8, Y(D.mid[D.n]) - 8, 'end'], [xH - 8, Y(D.mid[D.n]) + 16, 'end']] : []); /* wenige Tage vorher ist zwischen „heute“ und dem Zieltag kein Platz */ tx += setz(`${D.kurz && D.n ? 'Prognose ' : ''}${c.base.mid} W`, eb); }
  if (!D.vorbei && !D.kurz) tx += setz(`${p.ftp} W`, [[xH + 8, yH + 16], [xH - 8, yH - 8, 'end'], [xH - 8, yH + 16, 'end'], [xH + 8, yH - 8], [xH - 8, yH + 30, 'end'], [xH - 8, yH - 22, 'end'], [xH + 8, yH + 30]]);
  else if (D.vorbei && D.V.length) { const v = D.V[D.V.length - 1].v; tx += setz(`${v} W`, [[xE - 10, Y(v) + 16, 'end'], [xE - 10, Y(v) - 8, 'end']]); }
  if (need) { const y = Y(need), n = p.goal === 'event' ? `nötig ${need} W` : `Ziel ${need} W`; tx += setz(n, [[l + 4, y - 5], [l + 4, y + 14], [xE - 30, y - 5, 'end'], [xE - 30, y + 14, 'end'], ...Array.from({length:14}, (_, i) => l + 20 + i * 16).flatMap(x => [[x, y - 5], [x, y + 14]])]); }
  /* Achse: Anfang, heute, Zieltag; was sich überdecken würde, rückt nach oben oder entfällt */
  const at = (x, y, a, s) => `<text x="${f(x)}" y="${y}"${a ? ` text-anchor="${a}"` : ''} class="eg-t">${s}</text>`;
  const achse = (kl && mt === 'heute' && !kr ? '' : at(l, H - 5, '', lt)) + (!mt ? '' : kr ? (mt === 'heute' ? at(xT, 15, 'middle', mt) : '') : kl && mt !== 'heute' ? '' : at(Math.max(l + mw, mx2), H - 5, 'middle', mt)) + at(xE, H - 5, 'end', rt);
  const al = D.vorbei ? 'FTP bisher' : `FTP bisher und Prognose: heute ${p.ftp} W${D.n ? `, Prognose ${c.base.mid} W` : ''}${need ? `, ${p.goal === 'event' ? 'nötig' : 'Ziel'} ${need} W` : ''}`;
  return `<svg viewBox="0 0 ${W} ${H}" class="ps-ftp" role="img" aria-label="${esc(al)}">${G.map((v, i) => `<line x1="${l}" x2="${xE}" y1="${f(Y(v))}" y2="${f(Y(v))}" class="eg-gl"/>${G.length > 4 && i % 2 ? '' : `<text x="${l - 5}" y="${f(Y(v) + 4)}" text-anchor="end" class="eg-t">${v}</text>`}`).join('')}
    ${D.n && !D.kurz ? `<polygon points="${li(D.hi).join(' ')} ${li(D.lo).reverse().join(' ')}" class="ps-ba"/>` : ''}${need ? `<line x1="${l}" x2="${xE}" y1="${f(Y(need))}" y2="${f(Y(need))}" class="ps-zl"/>` : ''}${D.vorbei ? '' : `<line x1="${f(xH)}" x2="${f(xH)}" y1="${t}" y2="${H - b}" class="ps-hl"/>`}
    ${ist ? `<path d="${ist}" class="ps-fi"/>` : ''}${D.n ? `<polyline points="${li(D.mid).join(' ')}" class="ps-fp"/>` : ''}<line x1="${xE}" x2="${xE}" y1="${p.goal === 'event' ? 4 : t}" y2="${H - b}" class="ps-ft"/>${p.goal === 'event' ? `<path d="M${xE},4h-24v13h24z" class="ps-fn"/><text x="${xE - 12}" y="14.5" text-anchor="middle" class="ps-fb" data-noi18n>A</text>` : ''}
    ${D.vorbei || (D.kurz && D.n) ? '' : `<rect x="${f(xH - 4)}" y="${f(yH - 4)}" width="8" height="8" class="ps-pt"/>`}${D.n ? `<rect x="${f(xE - 4.5)}" y="${f(Y(D.mid[D.n]) - 4.5)}" width="9" height="9" class="ps-pt ps-pe"/>` : ''}${tx}${achse}</svg>
    <div class="eg-leg">${[ist ? ['ps-l1', 'bisher'] : 0, D.n ? ['ps-l2', 'Prognose'] : 0, D.n && !D.kurz ? ['ps-l3', 'Spanne'] : 0, need ? ['ps-l4', p.goal === 'event' ? 'nötig für dein Ziel' : 'dein Ziel'] : 0].filter(Boolean).map(([k, n]) => `<span><i class="${k}"></i><span>${n}</span></span>`).join('')}</div>`;
}
/* Drei Zeilen: Heute + Training nach Plan = Prognose */
function psWeg(p, c, need, fuss){
  const mid = c.base.mid, A = [p.ftp, mid].concat(need ? [need] : []), mn = Math.min(...A), mx = Math.max(...A), st = mx - mn > 80 ? 50 : 20, a = Math.max(0, Math.floor((mn - 5) / st) * st), e = Math.max(a + 40, Math.ceil((mx + 2) / 10) * 10), x = v => ((v - a) / (e - a) * 100).toFixed(1);
  const Z = (n, u, o, k, w, cl) => `<span class="ps-wz${cl || ''}"><span${cl ? ' class="nv-p"' : ''}>${n}</span><span class="ps-sp" aria-hidden="true"><i class="${k}" style="left:${x(u)}%;width:${(x(o) - x(u)).toFixed(1)}%"></i>${need ? `<u style="left:${x(need)}%"></u>` : ''}</span><b>${w}</b></span>`;
  return `<section class="panel mt-3 p-4"><h2 class="eyebrow">So kommt die Prognose zustande</h2><button class="nv-k mt-1" title="Leistung öffnen" onclick="goPg('sperf')">${Z('Heute', a, p.ftp, 'ps-v1', `${p.ftp} W`)}${Z('Training nach Plan', p.ftp, mid, 'ps-v2', `+${mid - p.ftp} W`)}${Z('Prognose', a, mid, 'ps-v1', `${mid} W`, ' ps-su')}</button>
    <p class="ps-xs">${need ? (p.goal === 'event' ? `Strich = nötig für dein Ziel (${need} W).` : `Strich = dein Ziel (${need} W).`) + ' ' : ''}Die Balken beginnen bei ${a} W.</p>${fuss}</section>`;
}
/* Szenarien: feste Reihenfolge (Fachregel 2). „Leichter am Berg“ und „Alles kombiniert“ stehen nur in der Tabelle. Zeit auf 5 Min. gerundet, Balken = gerundeter Unterschied */
function psSzen(p, c){
  const ev = p.goal === 'event', zeit = ev && !!c.sc[0].t; if (!zeit && noPwr() && p.goal !== 'ftp') return '';
  const viel = hAv(p) >= c.rec[1] || (p.startH > 0 && hAv(p) > p.startH * 1.6), w = x => zeit ? x.t : x.ftp.mid, w0 = w(c.sc[0]), tgt = zeit ? pcTgt(p) : p.goal === 'ftp' ? +p.ftpTarget : 0;
  const R = [['Long Ride nach Empfehlung', 'Long Ride nach Empfehlung'], ['Mehr Intensität', 'Mehr Intensität'], ['Mehr Windschatten', 'Mehr Windschatten'], viel ? null : ['Mehr Umfang', 'Zwei Stunden mehr pro Woche', 'Nur wenn du die Zeit wirklich hast. Schrittweise steigern.'], p.goal === 'ftp' ? ['Mehr Zeit', 'Termin 6 Wochen später'] : null].filter(Boolean).map(([l, n, e]) => { const s = c.sc.find(x => x.l === l); return s && w(s) && (zeit || l !== 'Long Ride nach Empfehlung') ? {n, e:e || (l === 'Mehr Zeit' ? '' : s.eff), v:w(s), d:zeit ? w0 - w(s) : w(s) - w0} : null; }).filter(Boolean);
  if (!R.length) return '';
  const ziel = tgt ? (zeit ? w0 - tgt : tgt - w0) : 0, mx = Math.max(ziel, ...R.map(r => r.d), zeit ? 5 : 2) * 1.2, wert = v => zeit ? hm2(v) : v, eh = zeit ? 'Std.' : 'W', pz = v => (Math.max(0, v) / mx * 100).toFixed(1);
  return `<section class="panel mt-3 p-4"><h2 class="eyebrow">Was die Prognose ändern würde</h2><div class="ps-sl"><div class="ps-sz"><div class="ps-sk"><span><b>Dein Plan</b><small>${c.sc[0].eff}</small></span><b>${wert(w0)} ${eh}</b></div></div>
    ${R.map(r => `<div class="ps-sz"><div class="ps-sk"><span><b>${r.n}</b>${r.e ? `<small>${r.e}</small>` : ''}</span><b>${r.d <= 0 ? (zeit ? 'unter 5 Min. schneller' : 'kaum Unterschied') : `etwa ${wert(r.v)} statt ${wert(w0)} ${eh}`}</b></div>${r.d <= 0 ? '' : `<div class="ps-sp" aria-hidden="true"><i class="ps-v2" style="left:0;width:${pz(r.d)}%"></i>${ziel > 0 ? `<u style="left:${pz(ziel)}%"></u>` : ''}</div>`}</div>`).join('')}</div>
    <p class="ps-xs">${R.every(r => r.d <= 0) ? (zeit ? 'Einzeln bringt jede Maßnahme weniger als 5 Minuten.' : 'Einzeln macht jede Maßnahme kaum einen Unterschied.') : (zeit ? 'Balken = Minuten schneller als dein Plan.' : 'Balken = Watt mehr als dein Plan.') + (ziel > 0 ? ' ' + (zeit ? `Strich = dein Ziel, ${ziel} Min. schneller.` : `Strich = dein Ziel, ${ziel} W mehr.`) : '')}</p><p class="ps-xs">Schätzwerte je Maßnahme. Nicht einfach zusammenzählen, die Wirkung überschneidet sich.</p>${psErst(p)}</section>`;
}
/* Kopf mit Kurve. Zeit groß, Watt klein (Fachregel 5) */
function psKopf(p, c, D, need){
  const ev = p.goal === 'event', np = noPwr() && p.goal !== 'ftp', vl = ev ? hkEst(p) || hkKgEst(p) : hkEst(p), wv = hkEst(p) && !np, tgt = ev ? pcTgt(p) : 0, mk = chkHeadC(p, c)[0], P = (t, k) => `<p class="${k}">${t}</p>`, nb = s => s.replace(/(\d) W\b/g, '$1\u00a0W'), wm = c.base.mid;
  if (D.vorbei) return `<p class="eg-gr">${ev ? 'Event vorbei' : p.goal === 'ftp' ? 'Zieltermin vorbei' : 'Plan beendet'}</p>${np || !D.V.length ? '' : P('FTP in Watt', 'ps-xs ps-ab') + psFtpSvg(p, c, D, 0)}`;
  const am = ev ? 'am Eventtag' : p.goal === 'ftp' ? 'am Zieltermin' : 'am Planende', kl = c.ack ? 'mid' : c.verdict, zeit = ev && !c.noDist;
  const gross = zeit ? `${hm2(c.sc[0].t)} Std.` : np ? '' : `${wm} W`, ziel = zeit && tgt ? `Ziel ${hm2(tgt)} Std.` : p.goal === 'ftp' ? `Ziel ${p.ftpTarget} W` : '';
  const go = zeit ? 'ev-goal' : gross ? 'sperf' : '', g = go ? 'button' : 'div'; /* F82: große Zahl antippbar, Zielzeit → Zielzeit-Check, FTP → Leistung */
  const kopf = `<div class="ps-kf"><${g}${go ? ` class="nv-k" title="${zeit ? 'Zielzeit-Check öffnen' : 'Leistung öffnen'}" onclick="goPg('${ja(go)}')"` : ''}><small${go ? ' class="nv-p"' : ''}>${zeit || p.goal === 'ftp' ? `Prognose${vl ? ' (vorläufig)' : ''}` : np ? '' : `FTP ${am}`}</small><span class="ps-gr">${gross || (c.noDist ? 'Zielzeit noch offen' : mk)}</span></${g}><div class="ps-re">${gross ? `<span class="eg-ma${kl ? ` eg-${esc(kl)}` : ''}">${c.noDist ? 'Zielzeit noch offen' : mk}</span>` : ''}${ziel ? `<p class="ps-zi">${ziel}</p>` : ''}</div></div>`;
  const klein = np ? '' : zeit ? `FTP am Eventtag etwa ${wm} W${need ? `, nötig etwa ${need} W` : ''}` : D.n && !D.kurz ? `Heute ${p.ftp} W, Spanne ${c.base.lo} bis ${c.base.hi} W` : D.n ? `Heute ${p.ftp} W` : '';
  let satz = '';
  if (ev && need) { const lage = egLage(need, wm, c.verdict); if (!np || lage === 'grenz') satz = egSatz(p, c, need, lage); }
  else if (p.goal === 'ftp') { const d = p.ftpTarget - wm; satz = Math.abs(d) <= 2 ? 'Prognose und Ziel liegen praktisch gleichauf.' : d > 0 ? (wv ? 'Nach der Prognose reicht es am Zieltermin noch nicht.' : `Nach der Prognose fehlen am Zieltermin etwa ${d} W.`) : wv ? 'Nach der Prognose hast du am Zieltermin Puffer.' : `Nach der Prognose hast du am Zieltermin etwa ${-d} W Puffer.`; }
  const satz2 = c.noDist ? c.notes.filter(n => n.lv === 3).map(n => n.t).join(' ') : c.prog ? 'Du hast keine eigene Zielzeit festgelegt. Deshalb zeigt die App nur die Prognose und kein Urteil.' : c.ack ? 'Du kennst die Prognose und gehst es trotzdem an. Die App unterstützt dich dabei, und du kannst jederzeit umentscheiden.' : c.verdict && c.verdict !== 'ok' || psNah(p) ? '' : c.relaxed ? 'Dein Ziel hat Puffer. Du entscheidest, ob du ihn nutzt oder weniger trainierst.' : 'Bleib dran: Regelmäßigkeit bringt dich am sichersten ans Ziel.';
  const aus = c.aus, alt = psFtpAlt(p);
  const kasten = aus ? `<div class="ps-hw" id="fx-aus">In den letzten Wochen ist einiges ausgefallen. Die Prognose zieht das nicht ab und ist deshalb wahrscheinlich zu optimistisch. ${aus !== 'aus' ? `${aus === 'akut' ? 'Werde erst gesund und steig dann ruhig wieder ein.' : 'Steig ruhig wieder ein.'}${psNah(p) ? '' : ' Ein neuer FTP-Wert macht die Prognose genauer, sobald du dich wieder fit fühlst.'}` : 'Hol nichts nach, mach einfach mit der aktuellen Woche weiter.'}</div>` : c.leer ? `<div class="ps-hw" id="fx-aus">Aus den letzten Wochen ist kein Training eingetragen. Falls du pausiert hast, ist die Prognose wahrscheinlich zu optimistisch.${psNah(p) ? '' : ' Fahr dann erst zwei Wochen wieder nach Plan, bevor du mehr trainierst.'}</div>` : '';
  const kurve = np ? (zeit && c.rg ? P('Fahrzeit: links schneller, rechts langsamer', 'ps-xs ps-ab') + egZeit(c, tgt) : '') : P(`FTP in Watt${wv ? ' · vorläufig, FTP geschätzt' : ''}`, 'ps-xs ps-ab') + psFtpSvg(p, c, D, need);
  const knapp = ev && mk === 'Knapp' && need > (c.base0 || c.base).hi, warum = `<span data-noi18n>${wkL('„Knapp“', '“Tight”')}</span> heißt es trotzdem, weil die Fahrzeit auch von Strecke, Gewicht und Messgenauigkeit abhängt.`;
  const band = np ? '' : D.kurz ? (knapp ? P(`Dein Ziel liegt über der Prognose. ${warum}`, 'ps-hw') : '') : D.n ? P(`Farbiger Bereich: So unterschiedlich sprechen Menschen auf dasselbe Training an. Grobe Faustregel, keine Garantie.${ev && tgt && c.verdict ? ' Das Urteil richtet sich nach der Fahrzeit, nicht nach diesem Bereich.' : ''}`, 'ps-xs') + (knapp ? P(`Dein Ziel liegt über dem farbigen Bereich. ${warum}`, 'ps-hw') : '') : '';
  return `${kopf}${klein ? P(lang() === 'en' ? `<span data-noi18n>${nb(trTxt(klein))}</span>` : klein, 'ps-kl') : ''}${satz ? P(`<span data-noi18n>${nb(trTxt(satz))}</span>`, 'ps-sm') : ''}${satz2 ? P(satz2, 'ps-sm') : ''}${c.noDist ? '<button class="btn mt-3 w-full" onclick="applyChk(\'editEv\', 0, \'dash\')">Strecke eintragen</button>' : ''}${psTag0(p) && c.rg && !/Spanne der Fahrzeit \(/.test(satz) ? P(psSpanne(c), 'ps-xs') : ''}${pcLimHtml(c.lmt)}${kasten}${kurve}${band}
    ${P(np ? 'Die Prognose rechnet mit den geplanten Stunden. Ausgefallene Wochen zieht sie nicht ab.' : 'Die Prognose rechnet ab deinem heutigen FTP mit den geplanten Stunden. Ausgefallene Wochen zieht sie nicht ab.', 'ps-xs')}${alt ? P(`Dein FTP-Wert ist vom ${fmt(alt)}. Fortschritte seitdem kennt die Prognose noch nicht.`, 'ps-xs') : ''}${p === S.p ? ppPrognoseHin() : '' /* F90: nach einer Senkung (46d) */}`;
}
const psSpanne = c => `Spanne der Fahrzeit: ${hm2(c.rg.lo)} bis ${hm2(c.rg.hi)} Std.`;
/* Offene Abschnitte der Seite bleiben über render() offen (nur im Speicher) */
const psAuf = {};
const psFold = (k, t, u, inn) => `<details class="ckd"${psAuf[k] ? ' open' : ''} ontoggle="psAuf.${k}=this.open"><summary><span>${t}<em>${u}</em></span></summary><div class="ckb">${inn}</div></details>`;
/* Seite „Plan-Check“. T: Bausteine aus checkCard {sai, nts, lev, tbl, how} */
function psCheck(p, c, T){
  const D = psFtpD(p, c), ev = p.goal === 'event', np = noPwr() && p.goal !== 'ftp', nah = psNah(p), kopf = need => `<section class="panel p-4" id="fx-pc">${psKopf(p, c, D, need)}</section>`; if (D.vorbei) return kopf(0);
  const need = ev ? (pcTgt(p) && c.verdict && c.sc[0].t ? egNeed(p, pcTgt(p), c.tev, c.pen, egDraft(p)) : 0) : p.goal === 'ftp' ? +p.ftpTarget || 0 : 0;
  const spanne = c.rg ? `<p class="ps-xs">${psSpanne(c)}</p>` : '', knCl = nah ? 'ghost mt-3 w-full' : 'btn mt-3 w-full', knSt = nah ? ' style="min-height:44px"' : '';
  const weg = psTag0(p) ? '' : np ? (spanne ? `<section class="panel mt-3 p-4"><h2 class="eyebrow">So kommt die Prognose zustande</h2>${spanne}${p === S.p ? ppPrognoseHin() : ''}</section>` : '') : psWeg(p, c, need, spanne);
  const knopf = `${c.verdict && c.verdict !== 'ok' ? `<button class="${knCl}"${knSt} onclick="openGoal('dash')">Optionen mit Empfehlung ansehen</button>` : ''}${c.prog && c.rg ? `<button class="${knCl}"${knSt} onclick="pcSetTgt('${ja(hm2(c.rg.mid))}', 'dash')">Zielzeit festlegen</button>` : ''}${goalMsg ? `<p class="mt-2 text-sm" style="color:var(--ok)">✓ ${esc(goalMsg)}</p>` : ''}`;
  const ruhe = nah ? `<section class="panel mt-3 p-4"><h2 class="font-semibold">Jetzt zählt Erholung, nicht mehr Training.</h2><p class="mt-1 text-sm">${ev ? 'Für dieses Event ändert zusätzliches Training kaum noch etwas. Geh frisch an den Start und teil dir die Kraft nach dem Pacing-Plan ein.' : 'Für diesen Termin ändert zusätzliches Training kaum noch etwas. Geh ausgeruht in den Test.'}</p></section>` : '';
  const wie = nah || c.ack ? '' : c.verdict === 'high' ? 'Kein Grund zur Sorge: Unten findest du Wege, wie du dein Ziel erreichst oder ein starkes Zwischenziel setzt.' : '';
  const intB = c.intOn ? `<div class="mt-3 flex flex-wrap items-center gap-2 p-3 text-sm" style="background:var(--tint);border:1px solid var(--line)"><span class="flex-1"><b>Aktiv: Intensität statt Umfang.</b> 2 bis 3 harte Einheiten pro Woche bei gleicher Wochenzeit, dafür weniger lockere Grundlage.</span><button class="ghost !py-1.5 text-sm" onclick="applyChk('intF', 0, 'dash')">Zurücknehmen</button></div>` : '';
  const hin = `<section class="panel mt-3 p-4"><h2 class="font-semibold">${T.sai ? `Hinweise und Maßnahmen zum Saisonhöhepunkt <span data-noi18n>${esc(p.eventName || '')}</span>` : 'Hinweise und Maßnahmen'}</h2>${wie ? `<p class="mt-1 text-sm">${wie}</p>` : ''}${c.notes.some(n => (n.acts || [n.act]).some(a => a && PS_MEHR.includes(a[0]))) ? psErst(p) : ''}${intB}${c.aus ? psSpaeter(p, c.aus) + (p === S.p ? ppVerweis() : '') : ''}${T.nts ? `<ul class="mt-2 space-y-2">${T.nts}</ul>` : c.noDist || nah || c.aus ? '' : '<p class="mt-2 text-sm" style="color:var(--ok)">✓ Umfang und Long Ride passen zum Ziel.</p>'}</section>`;
  const mehr = `<section class="panel ps-mehr mt-3 p-4">${seasonCheckHtml(p, 'dash', T.sai)}${T.lev}${psFold('tbl', nah ? 'Tabelle und Rechenweg' : 'Ergebnisausblick', nah || (np && !c.sc[0].t) ? 'So rechnet der Plan-Check' : ev ? kofJung(p) || c.aus ? 'Tabelle je Szenario und Rechenweg' : 'Zielzeit je nach Szenario: Umfang, Intensität, Gewicht, Windschatten' : 'Tabelle je Szenario und Rechenweg', (np && !c.sc[0].t ? '' : T.tbl) + T.how)}</section>`;
  return kopf(need) + ruhe + weg + knopf + psSzen(p, c) + (T.nts || intB || !(c.noDist || nah) ? hin : '') + mehr;
}
