/* F80, Teil A und Anforderungsprofil: Zielzeit-Check, Pacing-Plan, Ernährung am Renntag und Anforderungsprofil als Grafik (32a, egAnf in 32b).
   Soll: Fachregeln F80 (Abnahmepunkte 1 bis 5 und 7) und Plan F80, Abschnitte b und e. Das Laden mit Mitzählen prüft event-laden.test.js.
   Die Helfer eg… nutzt auch event-laden.test.js. */
R.file = 'event-grafik';
const egJ = (a, code) => JSON.parse(a.$(`JSON.stringify(${code}) || 'null'`));
/* Rechenbeispiele der Fachregeln (Abschnitt 3.1): heute 234 W, Gewicht so, dass 3:45 Std. ohne Hebel 255 W verlangt (drittes Beispiel) */
const EG_BASIS = {goal:'event', eventName:'Radmarathon', ftp:234, weight:78, hours:7, eventDate:'2027-06-06', tgtMan:true, dist:120, hm:1200, targetTime:'3:40', birthDate:'1985-01-01'};
const EG_KURZ = {dist:200, hm:3500, targetTime:'8:10', hours:4, avail:[false, true, false, true, false, true, false], longDay:5}; /* kurze Long Rides: Abzug 5 % */
const EG_OETZ = {evId:'oetz', eventName:'Ötztaler Radmarathon', eventDate:'2027-08-29', dist:227, hm:5500, ftp:250, weight:75, targetTime:'10:15'};
async function egApp(d, js, subs){ const a = await boot(); egPlan(a, d, js, subs); return a; }
function egPlan(a, d, js, subs){ makePlan(a, {...EG_BASIS, ...d}, subs); a.$(`cheerShow = null; if (S.p.evId) ensureBuiltin(S.p); ${js || ''}; S.p.pcV = null`); }
const egD = a => a.w.document;
const egTx = (a, sel) => [...egD(a).querySelectorAll(sel)].map(e => e.textContent.replace(/\s+/g, ' ').trim());
/* 375 pt breit, ohne Bildlaufleiste. Fehler: Seite rollt waagerecht, F80-Element ragt hinaus, Beschriftungen einer Grafik überlagern sich oder werden abgeschnitten */
function egSchmal(a){ const s = egD(a).createElement('style'); s.textContent = '::-webkit-scrollbar{display:none}'; egD(a).head.appendChild(s); a.f.style.width = '375px'; a.f.parentNode.style.width = '375px'; }
function egLayout(a){
  const D = egD(a), bad = [], vis = e => e.getClientRects().length; if (D.documentElement.scrollWidth > 375) bad.push('Seite ' + D.documentElement.scrollWidth + ' pt breit');
  D.querySelectorAll('#app [class*="eg-"], #eg-lade *, #eg-lh *').forEach(e => { const r = e.getBoundingClientRect(); if (vis(e) && r.width && (r.right > 375.5 || r.left < -.5)) bad.push('ragt hinaus: ' + (e.getAttribute('class') || e.tagName) + ' ' + e.textContent.slice(0, 30)); });
  D.querySelectorAll('svg.eg-sk, svg.eg-prof, svg.eg-fu, svg.eg-kb').forEach(v => { if (!vis(v)) return; const b = v.getBoundingClientRect(), T = [...v.querySelectorAll('text')].map(t => ({t:t.textContent, r:t.getBoundingClientRect()})).filter(x => x.r.width);
    T.forEach((x, i) => { if (x.r.left < b.left - 1 || x.r.right > b.right + 1) bad.push(v.getAttribute('class') + ' abgeschnitten: ' + x.t);
      T.slice(i + 1).forEach(y => { if (Math.min(x.r.right, y.r.right) - Math.max(x.r.left, y.r.left) > 1 && Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top) > 4) bad.push(v.getAttribute('class') + ' überlagert: ' + x.t + ' / ' + y.t); }); }); });
  return [...new Set(bad)];
}
/* Bedienelemente der F80-Teile unter 44 pt */
const egTipp = (a, sel) => [...egD(a).querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); }).map(e => e.textContent.trim().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().height));

test('paceTxt Zeichen für Zeichen wie vor F80, für jede Dauer und auch ohne Profil', async () => {
  const a = await boot(), ifEv = a.$('ifEv'), neu = a.$('paceTxt');
  /* Fassung aus Version 285 als feste Vorlage */
  const alt = (p, pr) => { const tev = pr && pr.tev ? pr.tev : 180, ifs = Math.max(.6, ifEv(tev)), hi = Math.round(ifs * 100), lo = hi - 8, cl = Math.min(100, hi + 10), W = x => Math.round(p.ftp * x / 100), E = ' W, nach einem neuen FTP-Test anpassen). In der zweiten Hälfte nur steigern, wenn es sich gut anfühlt.';
    const v = `Pacing-Plan: erste Stunde höchstens ${hi} % FTP, im Flachen ${lo} bis ${hi} %, an Anstiegen `, f = `(mit deinem heutigen FTP ${W(lo)} bis ${W(hi)} W, am Berg bis `;
    if (tev >= 360) { const c1 = Math.min(85, hi + 8), c2 = Math.min(85, hi + 3); return `${v}in der ersten Hälfte höchstens ${c1} %, im letzten Drittel höchstens ${c2} % ${f}${W(c1)} W, später bis ${W(c2)}${E}`; }
    return `${v}höchstens ${cl} % ${f}${W(cl)}${E}`; };
  for (const ftp of [150, 234, 311]) for (let t = 20; t <= 1500; t++) if (neu({ftp}, {tev:t}) !== alt({ftp}, {tev:t})) throw new Fail(`${t} Min., ${ftp} W: ${neu({ftp}, {tev:t})}`);
  [null, undefined, {}, {tev:0}].forEach(pr => eq(neu({ftp:250}, pr), alt({ftp:250}, pr))); a.noErrors();
});

test('Ötztaler: Obergrenzen je Anstieg nach Fahrzeit, Abfahrten ohne Watt, Abschnitte lückenlos', async () => {
  const a = await egApp(EG_OETZ), X = egJ(a, "(() => { const X = egAbschn(S.p, evProfile(S.p)); return {tev:X.z.tev, n:S.p.course.seg.length, A:X.A}; })()"), W = z => Math.round(250 * z / 100), C = X.A.filter(q => q.k === 'c');
  eq(X.tev, 615, 'Eventdauer 10:15 Std.');
  /* Fachregel 1.2: [km, Beginn, Ende in Min., Watt] */
  const soll = [[31, 48, 60, 180], [32.8, 60, 148, 200], [91, 203, 243, 200], [109, 254, 299, 200], [141, 321, 414, 188], [177, 435, 582, 188], [209, 586, 595, 188]];
  /* km 0 bis 31 fällt im Mittel nur 1,8 %: dort wird getreten. Echte Pässe bleiben Abfahrten, jede mit mindestens 2 % */
  eq(X.A[0].k, 'f', 'Start'); ok(X.A[0].km1 > 25, 'bis km ' + X.A[0].km1); X.A.filter(q => q.k === 'd').forEach(q => ok(q.g <= -.02, `Abfahrt ab km ${q.km0}: ${q.g}`)); eq(X.A.filter(q => q.k === 'd').map(q => Math.round(q.km0)), [50, 126, 157, 206, 211], 'Abfahrten der Pässe');
  eq(C.length, soll.length, 'Anstiege (der erste geteilt)'); C.forEach((q, i) => { const s = soll[i]; near(q.km0, s[0], .5, 'km'); near(q.t0, s[1], 2, 'Beginn ab km ' + s[0]); near(q.t0 + q.min, s[2], 2, 'Ende ab km ' + s[0]); eq(W(q.z), s[3], 'Obergrenze ab km ' + s[0]); });
  eq([X.A[0].km0, X.A[0].a, X.A[X.A.length - 1].b], [0, 0, X.n]); near(X.A[X.A.length - 1].km1, 227, .1, 'Ende am Ziel'); X.A.forEach((q, i) => { ok(q.b > q.a, 'nicht leer'); if (i) { eq(q.a, X.A[i - 1].b, 'lückenlos'); near(q.t0, X.A[i - 1].t0 + X.A[i - 1].min, .01, 'Zeit lückenlos'); } });
  near(X.A.reduce((s, q) => s + q.min, 0), 615, .5, 'Zeiten zusammen');
  a.page('ev-pace'); const Z = [...egD(a).querySelectorAll('.eg-se')].map(z => z.textContent.replace(/\s+/g, ' ')); eq(Z.length, X.A.length, 'eine Zeile je Abschnitt');
  Z.forEach((z, i) => { const q = X.A[i]; if (q.k === 'd') { ok(/rollen$/.test(z), z); ok(!/\d W\b/.test(z), 'Abfahrt ohne Watt: ' + z); } else if (q.k === 'c') ok(z.includes(`bis ${W(q.z)} W`) && !/\d–\d+ W/.test(z), 'nur Obergrenze: ' + z); else ok(z.includes('160–180 W'), z); });
  ok(/Abfahrten: rollen lassen, bei Bedarf locker mittreten\./.test(a.text()), 'einmal über der Liste'); eq((a.text().match(/bei Bedarf locker mittreten/g) || []).length, 1);
  ok(a.text().includes(a.$('paceTxt(S.p, evProfile(S.p))')), 'Satz bleibt auf der Seite'); { const t = a.voll().replace(/\s+/g, ' '); ok(/Ohne Windschatten: Pacing-Plan: erste Stunde/.test(t) && /Im Feld \(Ø\)\s*125–143 W/.test(t), 'Feldzeile und Satz ohne Windschatten (F82)'); ok(/Obergrenzen gelten für gleichmäßiges Fahren\./.test(t) && !/Führung|Antritte/.test(t), 'ab 6 Std. ohne Führung und Antritte'); ok(!/Im Windschatten liegst du meist darunter/.test(t), 'alter Satz entfällt'); } a.noErrors();
});

test('Alle hinterlegten Strecken: lückenlos bis zum Ziel, Farbe in Profil und Liste = znRow der Obergrenze', async () => {
  const a = await egApp({}), n = a.$('EVS.filter(e => e.cp).length'); ok(n >= 5, 'Strecken: ' + n);
  for (let i = 0; i < n; i++) { const o = egJ(a, `(() => { const e = EVS.filter(e => e.cp)[${i}], p = {...S.p, evId:e.id, eventName:e.n, dist:e.km, hm:e.hm, ftp:250, tgtMan:false, targetTime:'', course:courseFromCP(e)}, r = evProfile(p), X = egAbschn(p, r), w = egPw(p), h = document.createElement('div');
      h.innerHTML = egProfil(X, w) + egListe(X, w); return {id:e.id, N:p.course.seg.length, A:X.A, soll:X.A.map(q => q.k === 'd' ? 'eg-ab' : 'wkz' + znRow(q.z).k.slice(1)), prof:[...h.querySelectorAll('.eg-fl')].map(x => x.getAttribute('class').replace('eg-fl ', '')), li:[...h.querySelectorAll('.eg-se > i')].map(x => x.className)}; })()`);
    ok(o.A.every((q, j) => q.a === (j ? o.A[j - 1].b : 0)) && o.A[o.A.length - 1].b === o.N, o.id + ': Lücke'); eq(o.prof, o.soll, o.id + ': Farben im Profil'); eq(o.li, o.soll, o.id + ': Farben in der Liste'); }
  a.noErrors();
});

test('Obergrenzen je Lage: erste Stunde nie über hi, ab 6 Std. c1 bis zur Hälfte, danach c2; genau 6 Std. zählt als lang', async () => {
  const a = await boot(), g = (tev, t) => egJ(a, `(() => { const z = egPaceZ({tev:${tev}}); return [egGrenze(z, ${t}) - z.hi, z.lang]; })()`);
  const cap = tev => egJ(a, `egPaceZ({tev:${tev}})`); eq(g(300, 59), [0, false]); eq(g(300, 60)[0], cap(300).cl - cap(300).hi); eq(g(300, 290)[0], cap(300).cl - cap(300).hi);
  eq(g(359, 100)[1], false); eq(g(360, 100)[1], true); eq(g(600, 59)[0], 0); eq(g(600, 299)[0], 8, 'bis zur Hälfte IF + 8'); eq(g(600, 300)[0], 3, 'ab der Hälfte IF + 3');
  for (const t of [30, 60, 120, 359, 360, 900, 1440]) { const z = cap(t); ok(z.cl <= 100 && z.c1 <= 85 && z.c2 <= 85 && z.lo === z.hi - 8, 'Grenzen bei ' + t); } a.noErrors();
});

test('Mehrere Runden und 24 Std.: eine Runde gezeichnet und so beschriftet, ohne Zeitangaben, wo sie unbekannt sind', async () => {
  const a = await egApp(EG_OETZ, 'S.p.course.laps = 6'), t = a.page('ev-pace'); ok(/Höhenprofil einer Runde, gefahren werden 6 Runden/.test(t)); ok(/In der ersten Stunde auch am Anstieg nur bis \d+ W/.test(t), 'erste Stunde als Satz'); ok(/Ab der Hälfte der Fahrzeit am Anstieg nur bis \d+ W/.test(t));
  const id = a.$("(EVS.find(e => e.cp && evProfile({goal:'event', evId:e.id, eventName:e.n, dist:e.km, hm:e.hm, ftp:250, weight:75, course:courseFromCP(e)}).tev >= 1400) || {}).id || ''");
  ok(id, '24-Stunden-Strecke gefunden'); { a.$(`(() => { const e = EVS.find(e => e.id === '${id}'); Object.assign(S.p, {evId:e.id, eventName:e.n, dist:e.km, hm:e.hm, targetTime:'', tgtMan:false, course:courseFromCP(e)}); })()`); const v = a.page('ev-pace'); ok(/Höhenprofil einer Runde/.test(v), id); eq(egTx(a, '.eg-se').filter(z => /etwa \d+ Min|unter 1 Min/.test(z)), [], 'keine Zeiten je Abschnitt'); }
  a.noErrors();
});

test('Zielzeit-Check: 249 W, 251 W und 255 W aus den Fachregeln, dieselbe Zahl auf Event-Karte, Formular, Plan-Check und Event-Seite', async () => {
  const faelle = [['alle Hebel', {}, 'S.p.lev = {fuel:true, pace:true, caf:true}', 249, 'Auf Kurs'], ['kurze Long Rides', EG_KURZ, 'S.p.lev = {}', 251, 'Knapp'], ['ohne Hebel und Abzug', {targetTime:'3:45'}, 'S.p.lev = {}', 255, 'Knapp']];
  for (const [n, d, js, w, ur] of faelle) {
    const a = await egApp(d, js); eq(a.$('S.p.ftp'), 234); a.page('ev-goal'); eq(egTx(a, '.eg-ma'), [ur], n + ': Urteil');
    const m = egTx(a, '.eg-sk .eg-w'); ok(m.includes('234 W'), 'heute'); const need = +m[0].replace(' W', ''); near(need, w, 1, n + ': nötig auf der Skala');
    ok(a.voll().includes(`brauchst du am Eventtag etwa ${need} W FTP`), n + ': Erklärung darunter');
    eq(egJ(a, "evNeedW(seasonForecast(S.p).find(x => x.main), pcTgt(S.p))"), need, n + ': Event-Karte');
    a.$("S.p.evMyT = pcTgt(S.p); evOpen('main')"); const f = a.voll().match(/nötig etwa (\d+) W FTP/); ok(f, n + ': Formular nennt die Zahl'); eq(+f[1], need, n + ': Formular'); a.$('evClose()');
    if (ur !== 'Auf Kurs') { a.$('S.p.tgtAck = tgtSig(S.p); S.p.pcV = null'); a.page('check'); const c = a.voll().match(/brauchst du am Eventtag etwa (\d+) W/); ok(c, n + ': Satz „Dein Ziel, deine Entscheidung“'); eq(+c[1], need, n + ': Plan-Check'); a.page('ev-goal'); eq(egTx(a, '.eg-ma'), ['Ziel bewusst gewählt']); }
    a.noErrors(n);
  }
});

test('„Nötig“ ist die Umkehrung der Prognose: Mit genau dieser FTP kommt die Zielzeit heraus', async () => {
  const a = await egApp({}); for (const [d, js] of [[{}, ''], [{}, 'S.p.lev = {fuel:true, pace:true}'], [EG_KURZ, ''], [{dist:40, hm:100, targetTime:'1:05'}, '']]) { egPlan(a, d, js);
    const r = egJ(a, "(() => { const p = S.p, c = planCheck(p, true), n = egNeed(p, pcTgt(p), c.tev, c.pen, egDraft(p)); return [evTime({...p, _prec:true}, n * (1 - c.pen) * levMult(p, c.tev), kgOf(p), egDraft(p)), pcTgt(p)]; })()"); near(r[0], r[1], r[1] * .005, 'Zeit bei nötiger FTP'); } a.noErrors();
});

test('Satz widerspricht nie dem Urteil: Zielzeiten im Minutenraster, letztes Urteil leer, 0, 1 und 2, mit und ohne Hebel', async () => {
  const a = await egApp({}); let n = 0, grenz = 0;
  for (const [d, von, bis] of [[{}, 170, 280], [EG_KURZ, 420, 580], [{dist:40, hm:100, targetTime:'1:05'}, 50, 90]]) { egPlan(a, d);
    const L = egJ(a, `(() => { const p = S.p, o = []; for (const lev of [{}, {fuel:true, pace:true, caf:true}]) { p.lev = lev; for (const v of [null, 0, 1, 2]) for (let t = ${von}; t <= ${bis}; t++) { p.targetTime = hm2(t); p.pcV = v; const c = planCheck(p, true), n = egNeed(p, t, c.tev, c.pen, egDraft(p)), l = egLage(n, c.base.mid, c.verdict); o.push([t, v, c.verdict, n, c.base.mid, egSatz(p, c, n, l)]); } } return o; })()`);
    for (const [t, v, u, need, mid, s] of L) { n++; const w = `${t} Min., vorher ${v}, ${u}, nötig ${need}, Prognose ${mid}: ${s}`;
      const gr = (u === 'ok' && need > mid) || (u !== 'ok' && need < mid); /* Grenzfall: Wortlaut unten zeichengenau, sonst nie gegen das Urteil */
      if (gr) ok(!/ W\b/.test(s), w); else if (u === 'ok') ok(!/fehl|noch nicht/.test(s), w); else ok(!/Puffer|reicht es am|hast du/.test(s), w);
      if (gr) { grenz++; eq(s, Math.abs(need - mid) <= Math.max(5, mid * .02) ? 'Grenzfall: Prognose und Ziel liegen praktisch gleichauf. Die Prognosezeit ist auf 5 Minuten aufgerundet.' : need < mid ? 'Rechnerisch reicht es. Das Urteil bleibt vorsichtig, weil die App die Prognosezeit auf 5 Minuten aufrundet und das Urteil nicht bei jeder kleinen Änderung wechselt.' : 'Rechnerisch fehlt noch etwas. Das Urteil wechselt erst bei einer deutlicheren Änderung.', w); }
      else if (Math.abs(need - mid) <= Math.max(5, mid * .02)) eq(/ W\b/.test(s), false, 'ohne Wattdifferenz: ' + w); else ok(s.includes(`etwa ${Math.abs(need - mid)} W`), w); } }
  ok(n > 2400 && grenz > 10, `${n} Fälle, ${grenz} Grenzfälle`); a.noErrors();
});

test('Skala: Zielzeit weit über der Prognose am Rand mit Pfeil, ohne Zielzeit nur zwei Marken und kein Urteil', async () => {
  const a = await egApp({targetTime:'2:40'}); a.page('ev-goal'); ok(egTx(a, '.eg-sk text').includes('weit über der Prognose')); eq(egD(a).querySelectorAll('.eg-sk path').length, 1, 'Pfeil'); eq(egTx(a, '.eg-ma'), ['Ziel gefährdet']);
  egPlan(a, {tgtMan:false, targetTime:''}, 'S.p.evMyT = 0'); let t = a.page('ev-goal'); eq(egTx(a, '.eg-sk text').filter(x => !/ W$/.test(x)), ['heute', 'Prognose']); eq(egTx(a, '.eg-ma'), []); eq(egTx(a, '.eg-ein h2'), [], 'ohne eigene Zielzeit keine Überschrift mit Urteil'); ok(/keine eigene Zielzeit festgelegt/.test(t) && /Zielzeit festlegen/.test(t)); ok(!/nötig|fehlen am Eventtag/.test(egTx(a, '#fx-egz').join()), 'kein Vergleich');
  t = a.page('event'); ok(/Zielzeit-Check\nPrognose etwa \d:\d\d Std\./.test(t), 'Zeile auf der Event-Seite'); a.noErrors();
});

test('„Was hilft“: einzeln, nie addiert, Übernommenes eingerechnet, kein Abnehmen, unter 18 nie Koffein', async () => {
  const a = await egApp({}, 'S.p.lev = {fuel:true}'); a.page('ev-goal'); const L = egTx(a, '.eg-li .eg-ze'), t = a.text(); ok(L.some(z => /Verpflegung/.test(z) && /schon eingerechnet/.test(z)), L.join('|')); ok(L.some(z => /Pacing/.test(z) && /(etwa \d+|unter 1) Min\./.test(z))); ok(L.some(z => /Koffein/.test(z)));
  ok(/Nicht einfach zusammenzählen, die Wirkung überschneidet sich\./.test(t)); ok(!/insgesamt|zusammen etwa|Leichter|kg leichter|−2 kg/i.test(L.join()), 'keine Summe, kein Gewicht');
  egPlan(a, {birthDate:'2010-01-01'}, 'S.p.lev = {caf:true}'); a.page('ev-goal'); ok(!/Koffein/.test(egTx(a, '.eg-li').join()), 'unter 18 auch übernommen nicht');
  a.$('evFT = 1'); a.page('ev-fuel'); a.$('evFT = 1; render()'); ok(!/Koffein.*mg|mg.*Koffein/.test(a.voll()), 'Renntag unter 18 ohne Koffeinmenge'); a.noErrors();
});

test('Ohne Leistungsmesser: Zone und Empfinden statt Watt, Puls nur einmal und nur mit Schwellenpuls, Zeitskala', async () => {
  for (const lthr of [0, 168]) { const a = await egApp(EG_OETZ, `S.p.noPwr = S.d.noPwr = true; S.p.lthr = S.d.lthr = ${lthr}`); const t = a.page('ev-pace');
    ok(!/\d W\b/.test(t), 'keine Watt sichtbar'); ok(/Empfinden \d+–\d+ von 10/.test(t) && /bis Tempo/.test(t), 'Zone und Empfinden'); eq((t.match(/bpm/g) || []).length, lthr ? 1 : 0, 'Puls'); eq(egTx(a, '.eg-se').filter(z => /bpm/.test(z)), [], 'nie je Abschnitt');
    if (lthr) { ok(/Puls über das ganze Event: \d+ bis \d+ bpm\. Steigt der Puls spät bei gleichem Tempo, zählt dein Empfinden\./.test(t)); }
    ok(/Für Fahrten mit Leistungsmesser: Ohne Windschatten: Pacing-Plan: erste Stunde/.test(a.voll()), 'Satz unter „Wie wird das berechnet?“');
    a.page('ev-goal'); const s = egTx(a, '#fx-egz').join(); ok(!/\d W\b/.test(s), 'Skala in Zeit: ' + s); ok(egTx(a, '.eg-sk text').includes('dein Ziel') && egTx(a, '.eg-sk .eg-w').every(x => /^\d+:\d\d Std\.$/.test(x))); a.noErrors(); }
  const m = await egApp(EG_OETZ, 'S.p.pwMix = true; S.p.lthr = 168'), t = m.page('ev-pace'); ok(/bis 200 W/.test(t) && /Puls über das ganze Event/.test(t), 'mal mit, mal ohne: Watt und Puls'); m.noErrors();
});

test('Geschätzte FTP: „≈“ und „vorläufig“, keine Wattdifferenz im Satz', async () => {
  const a = await egApp(EG_OETZ, "S.p.ftpHk = 'geschaetzt'"), t = a.page('ev-pace'); ok(/bis ≈ 200 W/.test(t) && /Vorläufig, FTP geschätzt/.test(t) && /Empfinden/.test(t));
  for (const [z, re] of [['3:25', /reicht es am Eventtag noch nicht/], ['4:30', /hast du am Eventtag Puffer/]]) { egPlan(a, {targetTime:z}, "S.p.ftpHk = 'geschaetzt'"); const g = a.page('ev-goal'); ok(/vorläufig, FTP geschätzt/.test(g)); ok(re.test(g), z); ok(!/etwa \d+ W( Puffer|\.)/.test(egTx(a, '#fx-egz').join()), 'keine Zahl zur Lücke'); } a.noErrors();
});

test('Ohne Distanz: „Strecke eintragen“ auf allen Seiten statt stiller Annahme', async () => {
  const a = await egApp({dist:'', hm:'', tgtMan:false, targetTime:''}); for (const k of ['ev-goal', 'ev-pace', 'ev-fuel']) { const t = a.page(k); ok(/Strecke eintragen/.test(t) && /Distanz und Höhenmeter eintragen/.test(t), k); ok(!/\d W\b.*%|% FTP/.test(t), k + ' ohne erfundene Werte'); }
  const t = a.page('event'); ok(/Zielzeit-Check\nStrecke eintragen/.test(t) && /Pacing-Plan\nStrecke eintragen/.test(t)); ok(/Höhenmeter/.test(a.page('ev-prof'))); a.noErrors();
});

test('Ohne GPX: drei Regelbalken und Hinweis; ab 6 Std. Anstiege getrennt nach Hälften; Zwischenevent ohne Aufforderung zum Hochladen', async () => {
  const a = await egApp({}); let t = a.page('ev-pace'); eq(egD(a).querySelectorAll('.eg-rb').length, 3); ok(/Erste Stunde, auch am Anstieg/.test(t) && /Anstiege nach der 1\. Stunde/.test(t) && /GPX-Datei/.test(t)); ok(!egD(a).querySelector('.eg-prof, .eg-se'));
  egD(a).querySelectorAll('.eg-rb i').forEach(i => ok(/^wkz[1-6]\b/.test(i.className), i.className));
  egPlan(a, {dist:200, hm:3500, targetTime:'8:10'}); t = a.page('ev-pace'); ok(/Anstiege bis zur Hälfte/.test(t) && /Anstiege ab der Hälfte/.test(t));
  a.noErrors(); const b = await egApp({}, '', [{name:'Klassiker', date:'2027-04-18', prio:'A', dist:150, hm:1800}]); b.$("efSel = S.p.subs[0].id"); t = b.page('ev-pace'); ok(/Das Höhenprofil gibt es nur für den Saisonhöhepunkt/.test(t) && !/GPX-Datei/.test(t)); b.noErrors();
});

test('Event vorbei: keine Prognose und keine Knöpfe im Zielzeit-Check, Pacing und Anforderungsprofil bleiben, Reiter „Danach“', async () => {
  const a = await egApp({}, 'S.p.eventDate = iso(-1)'); let t = a.page('ev-goal'); ok(/Event vorbei/.test(t)); ok(!egD(a).querySelector('.eg-sk, .eg-ma') && !/Prognose|Was hilft|Puffer|fehlen/i.test(t.split('Mehr\n')[0]));
  ok(/Zielzeit-Check\nEvent vorbei/.test(a.page('event'))); ok(/Erste Stunde/.test(a.page('ev-pace')) && !/heute noch|noch \d+ Tage/.test(a.text())); ok(/Das verlangt dein Event/i.test(a.page('ev-prof')));
  a.$('evFT = null'); a.page('ev-fuel'); eq(a.$('evFT'), 2); a.noErrors();
});

test('Renntag: Balken, Tabelle, Kacheln und Packliste nennen dieselben Mengen; ab der 13. Stunde Text statt weiterer Balken', async () => {
  const a = await egApp({}); for (const [tgt, d] of [['1:05', {dist:40, hm:100}], ['2:10', {dist:70, hm:500}], ['3:40', {}], ['8:10', {dist:200, hm:3500}], ['15:00', {dist:300, hm:2000}]]) { egPlan(a, {...d, targetTime:tgt}, 'evFT = 1'); a.page('ev-fuel'); a.$('evFT = 1; render()');
    const F = egJ(a, "(() => { const F = egFuelD(S.p, evProfile(S.p)); return {g:F.H.map(F.hG), tot:F.tot, hrs:F.hrs, tgt:F.tgt, gel:F.gelsN, bar:F.bars}; })()"), sum = F.g.reduce((x, y) => x + y, 0); near(F.tot, sum, 5, tgt + ': Summe'); eq(F.g.length, F.hrs);
    const n = egD(a).querySelectorAll('.eg-fu .eg-bar').length; eq(n, Math.min(12, F.hrs), tgt + ': Balken'); eq(egTx(a, '.eg-fu .eg-pl').filter(x => /^\d+$/.test(x)).map(Number), F.g.slice(0, 12), tgt + ': Beschriftung'); eq(egTx(a, '.eg-rt .eg-kv b'), [`≈ ${F.tot} g`, String(F.hrs), `${F.tgt} g`]);
    eq(/Ab der 13\. Stunde weiter wie oben/.test(a.text()), F.hrs > 12, tgt); ok(a.voll().includes('Nichts Neues am Renntag'), 'drei Regeln bleiben'); }
  ok(egD(a).querySelector('input[type=time]'), 'Startzeit bleibt'); a.noErrors();
});

test('Reiter der Ernährung nach Kalendertagen: morgens, mittags und abends gleich', async () => {
  const a = await egApp({}); for (const h of [0, 8, 11, 12, 13, 20, 23]) { a.setNow(at(2026, 11, 11, h, 1)); for (const [n, r] of [[30, 0], [3, 0], [2, 0], [1, 0], [0, 1], [-1, 2]]) { a.$(`S.p.eventDate = iso(${n}); evFT = null`); a.page('ev-fuel'); eq(a.$('evFT'), r, `${n} Tage, ${h} Uhr`); } } a.noErrors();
});

test('Anforderungsprofil: Stufen in Worten, höchste Stufe ab 2, höchstens zwei, ohne Vergleich mit dir und ohne verbotene Wörter', async () => {
  const a = await egApp(EG_OETZ); let t = a.page('ev-prof'); eq(egTx(a, '.eg-da .text-lg'), ['Lange Anstiege und Grundlagenausdauer']); ok(/In der Aufbauphase setzt dein Plan auf/.test(t) && /Deine Bestwerte ansehen/.test(t)); eq(egD(a).querySelectorAll('.eg-anl > div').length, 5);
  const top = sc => egJ(a, `egAnfTop(${JSON.stringify(sc)}).map(q => q[0])`); eq(top({dur:1, lng:1, med:1, spr:0, tmp:0}), [], 'höchste Stufe 1: keiner'); eq(top({dur:3, lng:3, med:3, spr:3, tmp:3}).length, 2); eq(top({dur:2, lng:0, med:0, spr:0, tmp:0}), ['dur']);
  const h = a.$("egAnf({...evProfile(S.p), sc:{dur:1, lng:0, med:1, spr:0, tmp:0}}, true)"); ok(/Kein Bereich sticht heraus/.test(h) && /kaum gefragt/.test(h) && />etwas</.test(h));
  const verb = /Lücke|dir fehlen|erreicht|\d+ von \d+|in den nächsten 6 Wochen|\bdafür\b|\bdeshalb\b|\d W\b/i; egTx(a, '.eg-anl, .eg-da').forEach(x => ok(!verb.test(x), x)); eq([...egD(a).querySelectorAll('.eg-anl > div')].map(d => d.querySelectorAll('i.on').length + ':' + d.querySelector('p > span').textContent).filter(x => !['0:kaum gefragt', '1:etwas', '2:wichtig', '3:entscheidend'].includes(x)), [], 'Balken = Wort');
  /* Plansatz nur beim A-Event */
  egPlan(a, {}, '', [{name:'Frühling', date:'2027-04-18', prio:'B', dist:150, hm:1800}, {name:'Krit', date:'2027-05-02', prio:'C', dist:50}, {name:'Klassiker', date:'2027-03-21', prio:'A', dist:150, hm:1800}]);
  for (const [n, soll] of [['Frühling', 0], ['Krit', 0], ['Klassiker', 1]]) { a.$(`epSel = S.p.subs.find(s => s.name === '${n}').id`); a.page('ev-prof'); eq(egD(a).querySelectorAll('.eg-pz').length, soll, n); } a.noErrors();
});

test('Planung unverändert: Anforderungsprofil dort ohne neue Teile, Seitenwechsel ändert Plan und Prognose nicht', async () => {
  const a = await egApp({}), h = a.$('evProfCard(S.p)'); ok(!/eg-/.test(h) && /ga-ep|space-y-1\.5/.test(h), 'alte Darstellung'); const sig = () => a.$('JSON.stringify([S.plan, S.p.ftp, S.p.targetTime, planCheck(S.p, true).sc])'), v = sig();
  for (const k of ['event', 'ev-goal', 'ev-pace', 'ev-fuel', 'ev-prof']) a.page(k); eq(sig(), v); a.noErrors();
});

test('375 pt: nichts läuft über, Beschriftungen überlagern sich nie, Tippflächen 44 pt (DE, EN, hell, dunkel)', async () => {
  const a = await egApp(EG_OETZ); egSchmal(a);
  const lagen = [['Ötztaler', EG_OETZ, ''], ['ohne GPX', {}, ''], ['knapp', {targetTime:'3:45'}, ''], ['weit', {targetTime:'2:40'}, ''], ['Puffer', {targetTime:'4:30'}, ''], ['gleich', {targetTime:'3:42'}, ''], ['ohne Leistungsmesser', EG_OETZ, 'S.p.noPwr = S.d.noPwr = true; S.p.lthr = 168'], ['geschätzt', {targetTime:'3:25'}, "S.p.ftpHk = 'geschaetzt'"], ['ohne Zielzeit', {tgtMan:false, targetTime:''}, ''], ['lang', {dist:300, hm:2000, targetTime:'15:00'}, ''], ['kurz', {dist:40, hm:100, targetTime:'1:05'}, ''], ['vorbei', {}, 'S.p.eventDate = iso(-1)']];
  for (const en of [false, true]) { if (en) await a.en(); for (const [n, d, js] of lagen) { egPlan(a, d, `S.lang = '${en ? 'en' : 'de'}'; S.theme = '${en ? 'dark' : 'light'}'; ${js}`);
    for (const k of ['event', 'ev-goal', 'ev-pace', 'ev-prof', 'ev-fuel']) { a.$('evFT = 1; gmsg = null'); a.page(k); if (k === 'ev-fuel') { a.$('evFT = 1; render()'); egD(a).querySelectorAll('.eg-st').forEach(x => { x.open = true; }); } await a.tick(5); eq(egLayout(a), [], `${en ? 'EN' : 'DE'} ${n} ${k}`); eq(egTipp(a, '.eg-st > summary, .eg-lk, #fx-egz button, .eg-kn, section:has(> .eg-li) > button'), [], `Tippflächen ${n} ${k}`); } } }
  a.noErrors();
});

test('Englisch: keine fehlende Übersetzung auf den vier Seiten in allen Sonderfällen', async () => {
  const a = await boot(); a.w.__iMiss = new Map(); await a.en(); const go = (d, js) => { egPlan(a, d, `S.lang = 'en'; ${js || ''}`); a.w.__iMiss.clear(); /* ausgenommen nur Eventnamen und eine Lücke von vor F80 (Beispieleinheit im Zielwahl-Fenster) */ for (const k of ['ev-goal', 'ev-pace', 'ev-prof', 'ev-fuel']) a.page(k); a.$('evFT = 1; render()');
    const m = [...a.w.__iMiss.keys()].filter(x => !/Radmarathon|Ötztaler|^\{0\}: Grundlage mit Sprints/.test(x)); eq(m, [], JSON.stringify(d) + (js || '')); };
  for (const t of ['2:40', '3:25', '3:42', '3:45', '4:30']) go({targetTime:t}); go({tgtMan:false, targetTime:''}); go({targetTime:'3:25'}, "S.p.ftpHk = 'geschaetzt'"); go(EG_OETZ); go(EG_OETZ, 'S.p.noPwr = true; S.p.lthr = 168'); go(EG_OETZ, 'S.p.course.laps = 6'); go({dist:300, hm:2000, targetTime:'15:00'}); go({dist:40, hm:100, targetTime:'1:05', birthDate:'2010-01-01'}); go({dist:'', hm:'', tgtMan:false, targetTime:''}); go({}, 'S.p.eventDate = iso(-1)');
  egPlan(a, EG_OETZ, "S.lang = 'en'"); ok(/up to 200 W/.test(a.page('ev-pace')) && /Descents: coast, pedal easily if needed\./.test(a.text())); ok(!/\b(gap|you lack|reached|achieved|therefore)\b/i.test((a.page('ev-prof'), egTx(a, '.eg-anl, .eg-da').join()))); a.noErrors();
});

test('Altdaten: Plan aus der Zeit vor F80 und Pläne ohne Event öffnen alle Seiten fehlerfrei', async () => {
  const a = await egApp({}, "delete S.p.ftpHk; delete S.p.kgHk; delete S.p.pcV; delete S.p.lev; delete S.p.birthDate; delete S.p.draft; save()"), b = await boot({store:a.store()}); for (const k of ['event', 'ev-goal', 'ev-pace', 'ev-fuel', 'ev-prof']) ok(b.page(k).length > 100, k); b.noErrors(); eq(b.$('elogRead().length'), 0, 'Fehlerprotokoll');
  makePlan(b, {goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-02-28', hours:7}); for (const k of ['event', 'ev-goal', 'ev-pace', 'ev-fuel', 'ev-prof']) b.page(k); ok(!/Zielzeit-Check/.test(b.page('event')), 'FTP-Ziel ohne Zeile'); b.noErrors();
});

test('Hinweis „Wusstest du schon?“ führt zur Skala, Neuigkeiten nennen die Seiten', async () => {
  const a = await egApp({}); a.$('DYK_FN.dykEgz()'); await a.tick(120); eq(a.$('pg'), 'ev-goal'); ok(egD(a).getElementById('fx-egz')); ok(a.$("DYK.some(x => x[0] === 'egz')") && a.$("WN_DATA[286].some(x => x.go === 'fn:dykEgz' && /Zielzeit-Check/.test(x.de) && /Target time check/.test(x.en))"), 'Hinweis und Neuigkeiten 286')); a.noErrors();
});

test('Laufender Plan: Einordnung rechnet mit den restlichen Wochen, mit und ohne eigene Zielzeit gleich', async () => {
  const a = await egApp({eventDate:'2027-02-14', targetTime:'3:30'}); a.$('S.p.pcV = null'); const st = a.$('S.p.start'), [y, m, d] = st.split('-').map(Number); a.setNow(at(y, m, d + 70, 10)); a.$('S.wk = curWeek(S.p)'); ok(a.$('S.wk') > 5, 'laufender Plan, Woche ' + a.$('S.wk'));
  const v = js => egJ(a, `(o => o && [o.t, o.ftp, o.lo, o.hi, o.tPlan])(${js})`), soll = v('ambTarget(S.p)'); eq(v('ambTarget(S.p, planCheck(S.p, true))'), soll, 'Plan selbst'); eq(v("ambTarget({...S.p, targetTime:'3:30'}, planCheck(S.p, true))"), soll, 'Kopie mit eigener Zielzeit');
  a.page('ev-goal'); ok(a.voll().includes(`sind etwa ${soll[1]} W möglich`), 'Seite nennt ' + soll[1] + ' W'); a.$('S.p.evMyT = pcTgt(S.p); S.p.tgtMan = false'); a.page('ev-goal'); ok(a.voll().includes(`sind etwa ${soll[1]} W möglich`), 'mit evMyT'); a.noErrors();
});

test('Zeitfahren über 40 km, Ziel 1:09: kein „praktisch gleichauf“ bei großem Abstand', async () => {
  const a = await egApp({dist:40, hm:100, targetTime:'1:09'}); for (const vor of [null, 1, 2]) { a.$(`S.p.pcV = ${vor}`); const {need, mid} = egJ(a, '{need:egNeedP(S.p, 69), mid:planCheck(S.p, true).base.mid}'); a.$(`S.p.pcV = ${vor}`); a.page('ev-goal'); const gl = /praktisch gleichauf/.test(a.text()); ok(mid - need > 10, `großer Abstand: ${need}, ${mid}`); ok(!gl, `nötig ${need}, Prognose ${mid}`); } a.noErrors();
});

test('Überschrift der Einordnung passt immer zur Marke; Zielzeit-Knöpfe sichtbar, Rechnung eingeklappt', async () => {
  const a = await egApp({}), K = {}; for (let m = 170; m <= 300; m += 2) for (const vor of [null, 2]) { a.$(`S.p.targetTime = hm2(${m}); S.p.pcV = ${vor}`); a.page('ev-goal'); const k = egTx(a, '.eg-ein h2')[0], ma = egTx(a, '.eg-ma')[0], w = `${m} Min., ${ma}: ${k}`; K[k.replace(/\d+:\d+/, 'x')] = 1;
    ok(!(ma === 'Auf Kurs' && /mehr Training/.test(k)), w); ok(!/Zwischenziel|Verglichen mit/.test(egTx(a, '.eg-ein')[0]), w); if (/^Mit deinem aktuellen Plan/.test(k)) eq(ma, 'Auf Kurs', w); }
  eq(Object.keys(K).sort(), ['Auch mit mehr Training ein großer Schritt. Realistisch wären etwa x Std.', 'Auch mit mehr Training sehr ehrgeizig', 'Mit deinem aktuellen Plan erreichbar', 'Mit mehr Training erreichbar', 'Schon mit deinem heutigen Stand machbar']);
  a.$("S.p.targetTime = '3:10'; S.p.pcV = null"); a.page('ev-goal'); eq(egD(a).querySelector('.eg-ein > details').open, false); [...egD(a).querySelectorAll('.eg-ein button')].forEach(b => ok(!b.closest('details'), 'Knopf eingeklappt: ' + b.textContent)); ok(egD(a).querySelectorAll('.eg-ein button').length); a.noErrors();
});

test('Ohne Leistungsmesser: Einordnung in Prozent statt Watt, Watt nur in „Rechenmodell und Annahmen“', async () => {
  const a = await egApp({}, 'S.p.noPwr = true'); for (const t of ['3:10', '3:40', '4:15', '5:30']) { a.$(`S.p.targetTime = '${t}'; S.p.pcV = null`); a.page('ev-goal'); const e = egD(a).querySelector('.eg-ein').cloneNode(true), m = e.querySelector('details details').cloneNode(true); e.querySelector('details details').remove(); const s = e.textContent.replace(/\s+/g, ' ');
    ok(!/\d\s?W\b|W\/kg/.test(s), t + ': ' + s); const pz = egJ(a, `Math.round((egNeedP(S.p, tMin('${t}')) / S.p.ftp - 1) * 100)`); ok(pz > 0 ? s.includes(`etwa ${pz} % mehr Dauerleistung, als die App heute bei dir schätzt.`) : /reicht die Dauerleistung, die die App heute bei dir schätzt\./.test(s), `${t}, ${pz} %: ${s}`); ok(/Die Wattwerte sind aus deinen Angaben geschätzt, nicht gemessen\./.test(m.textContent) && /\d W/.test(m.textContent)); }
  ok(/Fahrzeit: links schneller, rechts langsamer/.test(a.text())); a.noErrors();
});

test('Nach dem Event überall „Event vorbei“; Renntag: Mengen einmal, Dauer und Salz sichtbar; Frühstück unter 18 ohne Gramm', async () => {
  const a = await egApp(EG_OETZ); a.$('evFT = 1'); a.page('ev-fuel'); a.$('evFT = 1; render()'); eq(egTx(a, '.eg-start')[0].replace(/\s+/g, ' '), 'Start Ziel gegen 16:45 Uhr10:15 Std.'); eq(egD(a).querySelectorAll('.fstrip').length, 0, 'keine Chips'); ok(/Salz:/.test(a.text())); ok(egTx(a, '.eg-fu .eg-t').some(t => /^\d+ Gels$/.test(t)) && egTx(a, '.eg-fu .eg-t').some(t => /^\d+ Riegel$/.test(t)), 'Summen an den Symbolzeilen'); ok(/115–190 g/.test(a.text()), 'Frühstück auf 5 g');
  a.$("S.p.birthDate = '2011-01-01'; render()"); const f = [...egD(a).querySelectorAll('.eg-st')].find(d => /Frühstück/.test(d.textContent)); eq(f.querySelector('.eg-we').textContent, ''); ok(/Zum Beispiel/.test(f.textContent) && !/\d\s?g\b/.test(f.textContent), f.textContent);
  a.$("S.p.birthDate = '1985-01-01'; S.p.eventDate = iso(-1)"); a.page('event'); ok(/Event vorbei/.test(a.voll()) && !/0 Tage bis|Zielzeit: /.test(a.voll())); a.noErrors();
});

test('Rechenbeispiele der Fachabnahme: 251 W bei Prognose 248 W; Woche 11 von 14 mit 4 Restwochen, 243 W und 3:50 Std.', async () => {
  const a = await egApp({...EG_KURZ, avail:[false, true, false, true, false, true, true], longDay:6, hours:5, dayMin:[60, 60, 60, 60, 60, 60, 120]}, 'S.p.lev = {}'); eq(egJ(a, "[egNeedP(S.p, tMin('8:10')), planCheck(S.p, true).base.mid]"), [251, 248]);
  egPlan(a, {weight:75, hours:8, targetTime:'3:30', eventDate:'2027-02-14'}); const [y, m, d] = a.$('S.p.start').split('-').map(Number); a.setNow(at(y, m, d + 70, 10)); a.$('S.wk = curWeek(S.p)'); eq(egJ(a, "[S.wk, planStats(S.p).tot]"), [11, 14]); eq(egJ(a, "(q => [q.weeks, q.ftp, hm2(q.t)])(ambTarget({...S.p, targetTime:'3:30'}, planCheck(S.p, true)))"), [4, 243, '3:50']); a.noErrors();
});

test('Ab 14 Tagen vor dem Event keine Werbung für mehr Training (F80)', async () => {
  const a = await egApp({}); for (const [n, nah] of [[15, false], [14, true], [6, true]]) { a.setNow(at(2027, 6, 6 - n, 9)); let erholung = 0; for (let m = 170; m <= 290; m += 5) { a.$(`S.p.targetTime = hm2(${m}); S.p.pcV = null`); a.page('ev-goal');
      const k = egTx(a, '.eg-ein h2')[0], t = egTx(a, '.eg-ein')[0], ma = egTx(a, '.eg-ma')[0], w = `${n} Tage, ${m} Min., ${ma}: ${k}`; if (/^Jetzt zählt Erholung/.test(k)) { erholung++; ok(ma !== 'Auf Kurs', w); }
      if (nah) { ok(!/[Mm]it mehr Training|Ambitioniert:|ambitioniertem Training bis zum Event|Damit realistisch/.test(t), w); } } eq(erholung > 0, nah, n + ' Tage'); } a.noErrors();
});

test('„Knapp“ trotz ausreichendem heutigen Stand: Überschrift sagt „Rechnerisch“ (F80)', async () => {
  const a = await egApp({dist:40, hm:100, targetTime:'1:08'}); let n = 0; for (const z of ['1:07', '1:08', '1:09', '1:10', '1:20']) for (const vor of [null, 1, 2]) { a.$(`S.p.targetTime = '${z}'; S.p.pcV = ${vor}`); a.page('ev-goal'); const k = egTx(a, '.eg-ein h2')[0], ma = egTx(a, '.eg-ma')[0]; if (/^Schon mit/.test(k)) eq(ma, 'Auf Kurs', z); if (/^Rechnerisch schon/.test(k)) { n++; ok(ma !== 'Auf Kurs', z); } } ok(n > 0, 'Fall kommt vor'); a.noErrors();
});

test('„Mehr Windschatten“ nie beim Zeitfahren oder bei Fahrweise Solo (F80)', async () => {
  const a = await egApp({hm:300, fmt:'race'}), hat = () => egJ(a, "planCheck(S.p, true).sc.some(x => x.l === 'Mehr Windschatten')"); eq(hat(), true, 'Rennen im Feld'); a.$("S.p.draft = 'solo'"); eq(hat(), false, 'Solo');
  a.$("delete S.p.draft; S.p.kind = 'tt'"); eq(egJ(a, 'evKindOf(S.p, S.p.eventName)'), 'tt'); eq(hat(), false, 'Zeitfahren'); a.page('ev-goal'); ok(!/Mehr Windschatten/.test(a.text())); a.noErrors();
});
