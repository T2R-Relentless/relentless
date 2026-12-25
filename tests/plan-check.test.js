/* F81, Teil B: Plan-Check als Grafik (32c). Kurvenende = planCheck, Marke, 14-Tage-Regel, unter 18, Ausfall-Kasten, alle Fälle des Kopfes */
R.file = 'plan-check';
const PCN = {goal:'event', eventName:'Alpen-Marathon', eventDate:'2027-06-06', ftp:234, weight:75, hours:5, dist:110, hm:1350, tgtMan:true, targetTime:'3:30'};
const PC_WH = "S.p.wh = Object.fromEntries(Array.from({length:30}, (_, i) => [i + 1, {w:i + 1, n:4, nd:4, pm:100, dm:95, sick:0, ak:{n:4, nd:4, pm:100, dm:95}}]))";
const pcApp = async (o = {}, d = '2027-02-17', js = '') => {
  const a = await boot({now:new Date('2027-01-04T09:30:00').getTime()}); makePlan(a, {...PCN, ...o}, o.subs0 || []); a.setNow(new Date(d + 'T09:30:00').getTime());
  a.$("S.p.ftpHk = 'gemessen'; S.p.kgHk = 'eingegeben'; S.wk = curWeek(S.p); S.p.ftpH = [{d:S.p.start, v:222}, {d:'2027-01-26', v:228}, {d:'2027-02-16', v:S.p.ftp}]; S.goalSeen = goalKey(S.p); goalOpen = null");
  a.$(PC_WH); /* Wochenstand ohne Ausfall: Wochen ohne Eintrag zählen seit der Korrekturrunde als ausgefallen */
  if (js) a.$(js); a.page('check'); return a; };
const pcJ = (a, s) => JSON.parse(a.$(`JSON.stringify(${s})`)), PC_MEHR = ['boost', 'intF', 'longDay', 'longPri', 'wkBlk'];

test('Kurve: beginnt heute ohne Spanne, endet am Eventtag mit den Werten aus dem Plan-Check', async () => {
  const a = await pcApp(), D = pcJ(a, '(() => { const c = planCheck(S.p, true), D = psFtpD(S.p, c); return {D, b:c.base, w:c.weeks, ftp:S.p.ftp}; })()');
  eq([D.D.mid, D.D.lo, D.D.hi].map(x => x[0]), [234, 234, 234], 'heute'); eq(D.D.n, D.w); eq([D.D.lo, D.D.mid, D.D.hi].map(x => Math.round(x[D.w])), [D.b.lo, D.b.mid, D.b.hi], 'Ende');
  eq(D.D.V.map(h => h.v), [222, 228, 234], 'Verlauf aus den FTP-Werten'); const t = a.text(); ok(t.includes(`+${D.b.mid - D.ftp} W`) && t.includes(`${D.b.mid} W`), 'Heute + Training = Prognose');
  const s = a.w.document.querySelector('.ps-ftp'), e = s.querySelector('.ps-pe'), f = s.querySelector('.ps-ft'); ok(Math.abs(+e.getAttribute('x') + 4.5 - +f.getAttribute('x1')) < .1, 'Prognose liegt auf dem Eventtag');
  a.$('S.p.ftpH = []'); a.page('check'); ok(!a.w.document.querySelector('.ps-fi'), 'ohne FTP-Werte beginnt die Kurve heute'); a.noErrors();
});
test('Kopf: Marke wie überall, Pflichtsatz bei „Knapp“ über dem Bereich, ohne Zielzeit kein „nötig“', async () => {
  const a = await pcApp(), mk = () => a.w.document.querySelector('#fx-pc .eg-ma').textContent, soll = () => a.$('chkHeadC(S.p, planCheck(S.p, true))[0]');
  const n = a.$('egNeedZ(S.p)'); eq(mk(), soll()); ok(a.text().includes(`nötig etwa ${n} W`)); eq(mk(), 'Knapp'); eq(/Dein Ziel liegt über dem farbigen Bereich/.test(a.text()), n > a.$('planCheck(S.p, true).base.hi'));
  a.$('S.p.tgtAck = tgtSig(S.p)'); a.page('check'); eq(mk(), 'Ziel bewusst gewählt'); a.$("S.p.tgtMan = false; S.p.targetTime = ''; S.p.pcV = null"); a.page('check'); eq(mk(), 'Prognose'); ok(!/nötig/.test(a.text()) && /Zielzeit festlegen/.test(a.text()));
  a.$('S.p.dist = 0; S.p.hm = 0'); a.page('check'); eq(mk(), 'Zielzeit noch offen'); ok(/Strecke eintragen/.test(a.text())); a.noErrors();
});
test('Ohne Leistungsmesser keine Watt, geschätzter FTP ohne Watt-Differenz, Event vorbei ohne Knöpfe', async () => {
  const a = await pcApp({noPwr:true}); ok(!/\d\s?W\b|\bWatt\b/.test(a.voll()), 'keine Watt, auch nicht eingeklappt'); ok(a.w.document.querySelector('#fx-pc .eg-sk'), 'Zeitachse');
  const b = await pcApp({}, '2027-02-17', "S.p.ftpHk = 'geschaetzt'"); ok(/vorläufig/.test(b.text()) && !/fehlen am Eventtag etwa/.test(b.text()));
  const c = await pcApp({}, '2027-06-08'); ok(/Event vorbei/.test(c.text())); eq([...c.w.document.querySelectorAll('#app .panel button')].length, 0); ok(!c.w.document.querySelector('.ps-fp')); [a, b, c].forEach(x => x.noErrors());
});
test('Ab 14 Tagen vor dem Event keine Werbung für mehr Training, an Tag 15 noch schon (Hinweise, Saison, Optionen, Tabelle)', async () => {
  const lage = a => pcJ(a, `(() => { const c = planCheck(S.p, true), g = goalOpts(S.p, true); return {n:c.notes.flatMap(n => n.acts || [n.act]).filter(Boolean).map(x => x[0]), sc:c.sc.map(x => x.l), g:g ? g.O.flatMap(o => o.acts.map(x => x[0])) : [], st:planStats(S.p).wm}; })()`);
  const o = {hm:2600, targetTime:'4:20', subs0:[{name:'Rund', date:'2027-06-01', prio:'C'}]}, a = await pcApp(o, '2027-05-22', 'scMeas = true'), b = await pcApp(o, '2027-05-23', 'scMeas = true'), A = lage(a), B = lage(b);
  ok(A.n.some(k => PC_MEHR.includes(k)) && A.sc.includes('Mehr Umfang') && A.g.some(k => PC_MEHR.includes(k)), 'Tag 15: ' + JSON.stringify(A)); ok(!/Jetzt zählt Erholung/.test(a.text()));
  eq(B.n.filter(k => PC_MEHR.includes(k)), []); eq(B.sc.filter(l => !['Dein Plan', 'Mehr Windschatten'].includes(l)), []); eq(B.g.filter(k => !['levOn', 'target'].includes(k)), []); eq(B.st, A.st, 'Plan unverändert');
  const t = b.voll(); ok(/Jetzt zählt Erholung, nicht mehr Training\./.test(t) && /Nur, was du im Training schon gut vertragen hast/.test(t)); ok(!/Unten findest du Wege|Mit den Hinweisen unten|ab jetzt bei jedem Long Ride|Ehrgeiziger|Fitness-Check wird/.test(t), t.slice(0, 200));
  ok(![...b.w.document.querySelectorAll('#app button')].some(x => /'(intF|longPri|boost|longDay|wkBlk)', [^0]/.test(x.getAttribute('onclick') || '')), 'keine Trainingsknöpfe'); [a, b].forEach(x => x.noErrors());
});
test('FTP-Ziel: Watt groß, Balken in Watt, ab 14 Tagen nur noch „Termin 6 Wochen später“', async () => {
  const o = {goal:'ftp', ftpTarget:255, endDate:'2027-06-06'}, a = await pcApp(o), b = await pcApp(o, '2027-05-25'), Z = x => [...x.w.document.querySelectorAll('.ps-sz b:first-child')].map(e => e.textContent).filter((t, i) => i === 0 || !/statt|kaum/.test(t));
  ok(/Ziel 255 W/.test(a.text()) && !/Das Urteil richtet sich/.test(a.text())); ok(Z(a).includes('Zwei Stunden mehr pro Woche') && Z(a).includes('Termin 6 Wochen später')); eq(Z(b).slice(1), ['Termin 6 Wochen später']); ok(/Geh ausgeruht in den Test\./.test(b.text())); [a, b].forEach(x => x.noErrors());
});
test('Szenarien: unter 18 ohne −2 kg und Koffein, Zeitfahren ohne Windschatten auch in „Alles kombiniert“', async () => {
  const o = {hm:2600, targetTime:'4:20'}, a = await pcApp(o), j = await pcApp({...o, birthDate:'2010-05-01'}); ok(/−2 kg/.test(a.voll())); ok(!/−2 kg|Koffein|Gewicht nur reduzieren/.test(j.voll()), 'unter 18');
  const T = x => pcJ(x, "planCheck(S.p, true).sc.find(q => q.l === 'Alles kombiniert').t"); ok(T(j) >= T(a), 'Kombination ohne 2 kg');
  const r = await pcApp({hm:300, dist:60, targetTime:'1:30'}, '2027-02-17', "S.p.kind = 'tt'"); eq(pcJ(r, "planCheck(S.p, true).sc.some(x => x.l === 'Mehr Windschatten')"), false);
  eq(pcJ(r, "(() => { const c = planCheck(S.p, true), k = c.sc.find(x => x.l === 'Alles kombiniert'); return !!k && k.t === evTime(S.p, k.ftp.mid * levMult(S.p, c.tev), null, egDraft(S.p)); })()"), true, 'kombiniert ohne Windschatten'); ok(!/Windschatten/.test(r.w.document.querySelector('.ps-sl').textContent)); [a, j, r].forEach(x => x.noErrors());
});
test('Ausfall-Kasten: 69 % ja, 71 % nein, 7 Krankheitstage ja, eine Woche nein, Zusatzfahrten zählen, gekürzter Plan versteckt nichts', async () => {
  const a = await pcApp(), W = (n, dm, x = {}) => { a.$(`${PC_WH}; Object.assign(S.p.wh, ${JSON.stringify(Object.fromEntries(Array.from({length:n}, (_, i) => [6 - i, {w:6 - i, n:4, nd:3, pm:100, dm:Math.min(dm, 60), sick:0, ak:{n:4, nd:3, pm:50, dm}, ...x}])))})`); return a.$('psAusfall(S.p)'); };
  eq(W(4, 69), 'aus'); a.page('check'); ok(/einiges ausgefallen/.test(a.text()) && /Hol nichts nach/.test(a.text()) && !/69 %/.test(a.text())); eq(W(4, 71), ''); eq(W(1, 0), ''); eq(W(4, 90, {sick:2}), 'krank'); eq(W(3, 90, {sick:2}), '');
  eq(W(4, 60, {ak:undefined, dm:60}), 'aus', 'ältere Wochen ohne ak'); W(4, 90, {sick:2}); a.page('check'); ok(/Steig ruhig wieder ein\. Ein neuer FTP-Wert/.test(a.text()) && !/Hol nichts nach/.test(a.text()));
  a.$("S.p.wh = {}; S.p.ftpH = [{d:'2026-12-01', v:234}]"); a.page('check'); ok(/Dein FTP-Wert ist vom 01\.12\.2026\./.test(a.text())); a.noErrors();
});
test('Plan-Check auf Englisch ohne Lücken, eigene Zielzeit, 14 Tage, FTP-Ziel und Ausfall', async () => {
  for (const [o, d, js] of [[{}, '2027-02-17', ''], [{}, '2027-05-25', ''], [{goal:'ftp', ftpTarget:255, endDate:'2027-06-06'}, '2027-02-17', ''], [{goal:'ftp', ftpTarget:255, endDate:'2027-06-06'}, '2027-05-25', ''], [{goal:'fitness', endDate:'2027-05-02'}, '2027-02-17', "S.p.ftpH = [{d:'2026-12-01', v:234}]"],
    [{noPwr:true}, '2027-02-17', 'S.p.wh = {4:{pm:100, dm:10}, 5:{pm:100, dm:10}}'], [{}, '2027-02-17', 'S.p.wh = {4:{pm:100, dm:10, sick:4}, 5:{pm:100, dm:10, sick:4}}; delete S.p.dist']]) {
    const a = await pcApp(o, d, js); await a.en(); a.w.__iMiss = new Map(); a.$('render()'); eq([...a.w.__iMiss.keys()], [], JSON.stringify([o, d])); a.$("openGoal('dash')"); eq([...a.w.__iMiss.keys()], [], 'Optionen'); a.noErrors(); }
});
test('F81: Hinweise und Neuigkeiten führen zur Kurve und zum Zeitstrahl', async () => {
  const a = await pcApp(); for (const [k, p, id] of [['psDyk', 'check', 'fx-pc'], ['psSaDyk', 'ev-subs', 'fx-subs']]) { a.$(`DYK_FN.${k}()`); await a.tick(120); eq(a.$('pg'), p); ok(a.w.document.getElementById(id), id); }
  ok(a.$("['psk', 'pss'].every(k => DYK.find(x => x[0] === k)[4]())")); ok(a.$('!!WN_DATA[287]')); a.noErrors();
});

/* ---------- Ausbau durch den Tester: Abnahmepunkte 2 bis 8, 11 und Lage bei 375 pt ---------- */
/* Lage bei 375 pt: Seite rollt nicht quer, ps-Teile ragen nicht hinaus, Texte in den Grafiken sind weder abgeschnitten noch übereinander, Zahlen liegen auf keiner Linie */
function psLayout(a, linien = true){
  const D = egD(a), bad = [], vis = e => e.getClientRects().length; if (D.documentElement.scrollWidth > 375) bad.push('Seite ' + D.documentElement.scrollWidth + ' pt breit');
  D.querySelectorAll('#app [class*="ps-"]').forEach(e => { const r = e.getBoundingClientRect(); if (vis(e) && r.width && (r.right > 375.5 || r.left < -.5)) bad.push('ragt hinaus: ' + e.getAttribute('class') + ' ' + e.textContent.slice(0, 30)); });
  D.querySelectorAll('#app .ps-kf, #app .ps-sk, #app .ps-wz, #app .ps-ev, #app .ps-ka span, #app .ps-kn .ghost').forEach(e => { if (vis(e) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth) bad.push('Text zu breit: ' + e.textContent.slice(0, 40)); const K = [...e.children].map(k => { const g = D.createRange(); g.selectNodeContents(k); return {t:k.textContent.trim().slice(0, 20), r:g.getBoundingClientRect()}; }).filter(k => k.r.width); K.forEach((x, i) => K.slice(i + 1).forEach(y => { if (Math.min(x.r.right, y.r.right) - Math.max(x.r.left, y.r.left) > 1 && Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top) > 4) bad.push('Zeile überlagert: ' + x.t + ' / ' + y.t); })); });
  D.querySelectorAll('svg.ps-ftp, svg.ps-sai').forEach(v => { if (!vis(v)) return; const n = v.getAttribute('class'), b = v.getBoundingClientRect(), T = [...v.querySelectorAll('text')].map(t => ({t:t.textContent, ink:t.classList.contains('ps-ink'), r:t.getBoundingClientRect()})).filter(x => x.r.width), k = b.width / v.viewBox.baseVal.width;
    T.forEach((x, i) => { if (x.r.left < b.left - 1 || x.r.right > b.right + 1 || x.r.top < b.top - 2 || x.r.bottom > b.bottom + 2) bad.push(n + ' abgeschnitten: ' + x.t);
      T.slice(i + 1).forEach(y => { if (Math.min(x.r.right, y.r.right) - Math.max(x.r.left, y.r.left) > 1 && Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top) > 4) bad.push(n + ' überlagert: ' + x.t + ' / ' + y.t); }); });
    if (linien) v.querySelectorAll('.ps-fi, .ps-fp, .ps-zl, .ps-hl').forEach(l => { const L = l.getTotalLength(), P = []; for (let s = 0; s <= L; s += 1.5) P.push(l.getPointAtLength(s)); T.filter(x => x.ink).forEach(x => { const h = x.r.height, m = P.filter(q => { const X = b.left + q.x * k, Y = b.top + q.y * k; return X > x.r.left + 1 && X < x.r.right - 1 && Y > x.r.top + h * .24 && Y < x.r.bottom - h * .24; }).length; if (m) bad.push(n + ' auf der Linie ' + l.getAttribute('class') + ': ' + x.t); }); }); });
  return [...new Set(bad)];
}
/* Bedienelemente der Seite unter 44 pt, auch in aufgeklappten Abschnitten */
const psTipp = a => { egD(a).querySelectorAll('#app details').forEach(e => { e.open = true; }); return egTipp(a, '#app section.panel button, #app section.panel summary, #app section.panel input, #app section.panel select, #app section.panel a'); };
const PC_KL = [{name:'Klassiker', date:'2027-05-02', prio:'A', dist:120, hm:1500}];
const pcZiel = (a, o, js = '') => { a.$(`Object.assign(S.p, ${JSON.stringify(o)}); S.p.pcV = null; delete S.p.tgtAck; ${js}; S.goalSeen = goalKey(S.p)`); a.page('check'); };
const pcSae = a => [...egD(a).querySelectorAll('.ps-sz')].map(z => ({n:z.querySelector('.ps-sk b').textContent, w:z.querySelector('.ps-sk > b').textContent, i:z.querySelector('.ps-sp i') ? parseFloat(z.querySelector('.ps-sp i').style.width) : null}));

test('Abnahme 2: dieselbe Marke in Kopf, Saisonteil, Event-Seite und Zielzeit-Check, auch bei 5 bis 10 % Abstand', async () => {
  const a = await pcApp({subs0:PC_KL}); a.page('check'); const t0 = a.$('planCheck(S.p, true).sc[0].t'), hm = m => `${Math.floor(m / 60)}:${String(Math.round(m) % 60).padStart(2, '0')}`, gesehen = new Set();
  for (const [z, js] of [[t0 * 1.1], [t0 * 1.01], [t0 * .985], [t0 * .95], [t0 * .93], [t0 * .915], [t0 * .86], [t0 * .7], [t0 * .95, 'S.p.tgtAck = tgtSig(S.p)'], [t0 * .7, 'S.p.tgtAck = tgtSig(S.p)']]) {
    pcZiel(a, {targetTime:hm(z), tgtMan:true}, js); const m = egTx(a, '#fx-pc .eg-ma')[0], s = [...egD(a).querySelectorAll('.sce')].find(q => /Alpen-Marathon/.test(q.textContent)), w = hm(z); gesehen.add(m);
    eq(s.querySelector('summary em span').textContent, m, w + ': Saisonteil'); ok(s.textContent.includes(m + '.'), w + ': Begründung'); [...PC_FREMD(m)].forEach(x => ok(!s.textContent.includes(x), `${w}: ${x} neben ${m}`));
    a.page('ev-goal'); eq(egTx(a, '.eg-ma'), [m], w + ': Zielzeit-Check'); ok(a.page('event').replace(/\s+/g, ' ').includes('Zielzeit: ' + m), w + ': Event-Seite'); }
  eq([...gesehen].sort(), ['Auf Kurs', 'Knapp', 'Ziel bewusst gewählt', 'Ziel gefährdet'], 'alle Marken geprüft');
  /* ohne eigene Zielzeit: nirgends ein Zeit-Urteil */
  pcZiel(a, {targetTime:'', tgtMan:false}); eq(egTx(a, '#fx-pc .eg-ma'), ['Prognose']); const v = a.voll(); ok(!/Auf Kurs|Knapp|Ziel gefährdet/.test(v), 'kein Urteil im Plan-Check'); ok(!/Knapp|Ziel gefährdet|Auf Kurs/.test(a.page('event'))); a.noErrors();
});
const PC_FREMD = m => ['Auf Kurs', 'Knapp', 'Ziel gefährdet', 'Ziel bewusst gewählt'].filter(x => x !== m);

test('Abnahme 3: Pflichtsatz nur bei „Knapp“ mit nötiger FTP über dem farbigen Bereich', async () => {
  const a = await pcApp(), SATZ = /Dein Ziel liegt über dem farbigen Bereich\. „Knapp“ heißt es trotzdem, weil die Fahrzeit auch von Strecke, Gewicht und Messgenauigkeit abhängt\./, da = [0, 0];
  for (let m = 180; m <= 250; m += 2) { pcZiel(a, {targetTime:`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`}); const k = egTx(a, '#fx-pc .eg-ma')[0], soll = k === 'Knapp' && a.$('egNeedZ(S.p)') > a.$('planCheck(S.p, true).base.hi'); eq(SATZ.test(a.text()), soll, `${m} Min.: ${k}`); if (k === 'Knapp') da[+soll]++; }
  ok(da[0] > 0 && da[1] > 0, 'beide Fälle kommen vor: ' + da); a.noErrors();
});

test('Abnahme 4: nötige FTP überall dieselbe Zahl (Kopf, Kurve, Weg, Fitness-Checks, Verlauf, W/kg), ohne eigene Zielzeit nirgends', async () => {
  const a = await pcApp({subs0:PC_KL, hours:4}); for (const z of ['3:10', '3:30', '3:45']) { pcZiel(a, {targetTime:z, tgtMan:true}); const n = a.$('egNeedZ(S.p)'); ok(n > 150);
    ok(a.text().includes(`nötig etwa ${n} W`), z + ' Kopf'); eq(egTx(a, '.ps-ftp .ps-ink').filter(t => /nötig/.test(t)), [`nötig ${n} W`], z + ' Kurve'); ok(a.text().includes(`Strich = nötig für dein Ziel (${n} W).`), z + ' Weg');
    ok(a.page('ev-goal').includes(`${n} W`), z + ' Zielzeit-Check'); a.page('ms'); ok(a.voll().includes(`Nötig für Zielzeit ${n} W`), z + ' Fitness-Checks'); a.page('shist'); ok(a.voll().includes(`Ziel ${n} W`), z + ' Verlauf'); ok(a.$('foKWkg(S.p, null)').includes(`nötig: ${a.$('f1')(n / 75)} W/kg`), z + ' Watt pro Kilo'); }
  pcZiel(a, {targetTime:'', tgtMan:false}); for (const k of ['check', 'ev-goal', 'ms', 'shist', 'sperf']) { a.page(k); ok(!/nötig (etwa )?\d+ W|Nötig für Zielzeit|Ziel \d+ W|nötig: /.test(a.voll()), k + ' ohne eigene Zielzeit'); } ok(!egD(a).querySelector('.ps-zl')); a.noErrors();
});

test('Abnahme 5: Trainingswerbung an Tag 15 ja, an Tag 14, 7, 1 und 0 nein; Uhrzeit ist egal; Event-Seite sagt nichts anderes', async () => {
  const a = await pcApp({hm:2600, targetTime:'4:00', subs0:[{name:'Rund', date:'2027-06-06', prio:'C'}]}); a.$('S.p.subs = [{id:"c1", name:"Rund", date:"2027-06-06", prio:"C", dist:40, hm:200}]');
  const lage = (d, h) => { a.setNow(new Date(`${d}T${h}:00`).getTime()); a.$('S.wk = curWeek(S.p); S.p.pcV = null; scMeas = true; goalMsg = ""'); a.page('check'); const v = a.voll(), k = [...egD(a).querySelectorAll('#app button')].map(b => b.getAttribute('onclick') || '').filter(x => /'(intF|longPri|boost|longDay|wkBlk)', [^0]/.test(x)); a.$("openGoal('dash')"); const g = a.voll(), gk = [...egD(a).querySelectorAll('button')].map(b => b.getAttribute('onclick') || '').filter(x => /intF|longPri|boost|longDay|wkBlk/.test(x)); a.$('goalOpen = null; render()'); return {ruhe:/Jetzt zählt Erholung, nicht mehr Training\./.test(v), k:k.length, gk:gk.length, w:/Zwei Stunden mehr pro Woche/.test(v), nah:a.$('psNah(S.p)'), g:g.length}; };
  for (const h of ['00:05', '08:00', '20:00', '23:55']) { const L = lage('2027-05-22', h); eq([L.nah, L.ruhe], [false, false], 'Tag 15 um ' + h); ok(L.k > 0 && L.w, 'Tag 15 mit Maßnahmen: ' + JSON.stringify(L)); }
  for (const d of ['2027-05-23', '2027-05-30', '2027-06-05', '2027-06-06']) for (const h of ['00:05', '20:00']) { const L = lage(d, h); eq([L.nah, L.ruhe, L.k, L.gk, L.w], [true, true, 0, 0, false], `${d} um ${h}`); } a.noErrors();
});

test('Nächstes A-Event in höchstens 14 Tagen, Hauptevent später: Maßnahmen erst danach', async () => {
  const S0 = [{name:'Klassiker', date:'2027-04-18', prio:'A', dist:120, hm:1500}, {name:'Dorfrunde', date:'2027-03-20', prio:'B', dist:60, hm:300}], a = await pcApp({hm:2600, targetTime:'4:20', subs0:S0});
  const satz = d => { a.setNow(new Date(d + 'T09:30:00').getTime()); a.$('S.wk = curWeek(S.p); S.p.pcV = null'); a.page('check'); return /Erst nach Klassiker beginnen\./.test(a.text()); };
  eq([satz('2027-03-10'), satz('2027-04-03'), satz('2027-04-04'), satz('2027-04-18'), satz('2027-04-19')], [false, false, true, true, false], 'B-Rennen, Tag 15, Tag 14, Eventtag, danach'); ok(!/Jetzt zählt Erholung/.test(a.text())); a.noErrors();
});

test('Abnahme 6 und 7: Altersgrenze genau am 18. Geburtstag, „Alles kombiniert“ wird nie zum Balken', async () => {
  const a = await pcApp({hm:2600, targetTime:'4:20'}), kg = d => { a.$(`S.p.birthDate = S.d.birthDate = '${d}'; S.p.pcV = null`); a.page('check'); return /−2 kg|Leichter am Berg|Gewicht nur reduzieren/.test(a.voll()); };
  eq([kg('2009-02-18'), kg('2009-02-17')], [false, true], 'einen Tag vor dem 18. Geburtstag, am 18. Geburtstag'); ok(!pcSae(a).some(z => /kombiniert|Leichter/.test(z.n)), 'nur in der Tabelle'); ok(/Alles kombiniert/.test(a.voll()));
  a.$("S.p.birthDate = S.d.birthDate = '2009-02-18'; S.p.pcV = null; openGoal('dash')"); ok(!/Koffein|abnehmen|−2 kg/i.test(a.voll()), 'Fenster „Optionen“ unter 18'); a.noErrors();
});

test('Szenarien: feste Reihenfolge, Zeiten aus planCheck auf 5 Min. gerundet, Balken = gezeigter Unterschied, unter 5 Min. ohne Balken', async () => {
  const FOLGE = ['Dein Plan', 'Long Ride nach Empfehlung', 'Mehr Intensität', 'Mehr Windschatten', 'Zwei Stunden mehr pro Woche', 'Termin 6 Wochen später'], a = await pcApp({hm:2600, targetTime:'4:20'}); let gleich = 0; const alle = new Set();
  for (const [o, js] of [[{}, ''], [{targetTime:'3:20', hours:3.5}, ''], [{dist:60, hm:300, targetTime:'1:50'}, ''], [{dist:200, hm:3500, targetTime:'8:00'}, ''], [{hours:4, targetTime:'3:20', hm:1350}, ''], [{hours:3, dist:60, hm:200, targetTime:'1:40'}, ''], [{hours:8, dist:60, hm:200, targetTime:'1:30'}, ''], [{eventName:'Hauptrennen', hours:10, dist:180, hm:2000, targetTime:'5:00'}, ''], [{intF:true}, '']]) { makePlan(a, {...PCN, hm:2600, ...o}); a.$("S.p.ftpHk = 'gemessen'; S.p.kgHk = 'eingegeben'; S.goalSeen = goalKey(S.p); cheerShow = null; goalOpen = null; " + js); a.page('check'); const Z = pcSae(a); if (!Z.length) continue; const n = Z.map(z => z.n), c = pcJ(a, 'planCheck(S.p, true).sc.map(x => ({l:x.l, t:x.t}))'); n.forEach(x => alle.add(x));
    eq(n, FOLGE.filter(x => n.includes(x)), 'Reihenfolge'); ok(!n.includes('Termin 6 Wochen später'), 'nur beim FTP-Ziel'); const M = z => { const m = z.w.match(/(\d+):(\d\d)/); return m[1] * 60 + +m[2]; };
    eq(M(Z[0]), c[0].t); const D = Z.slice(1).map(z => { const s = c.find(x => x.l === (/Zwei/.test(z.n) ? 'Mehr Umfang' : z.n)), d = c[0].t - s.t; ok(s.t % 5 === 0, 'gerundet'); if (d === 0) { gleich++; eq(z.w, 'unter 5 Min. schneller'); eq(z.i, null, 'ohne Balken'); } else eq(M(z), s.t, z.n); return [d, z.i]; });
    const q = D.filter(x => x[0] > 0).map(x => x[1] / x[0]); q.forEach(x => near(x, q[0], .03, 'gleicher Maßstab')); }
  eq(FOLGE.filter(x => alle.has(x)), FOLGE.slice(0, 5), 'jede Maßnahme kam vor'); ok(gleich > 0, 'gleicher Wert kam vor'); a.noErrors();
});
test('„Zwei Stunden mehr“ entfällt als Balken bei genug Stunden und nach einer Steigerung über das 1,6-Fache', async () => {
  const a = await pcApp({hm:2600, targetTime:'4:20'}), da = js => { a.$(js + '; S.p.pcV = null'); a.page('check'); return pcSae(a).some(z => /Zwei Stunden/.test(z.n)); }, h = a.$('hAv(S.p)');
  eq(da(`S.p.startH = ${h}`), true); eq(da(`S.p.startH = ${h / 1.55}`), true, 'unter dem 1,6-Fachen'); eq(da(`S.p.startH = ${h / 1.7}`), false, 'über dem 1,6-Fachen');
  const b = await pcApp({hours:14}); ok(b.$('hAv(S.p) >= planCheck(S.p, true).rec[1]'), 'genug Stunden'); ok(!pcSae(b).some(z => /Zwei Stunden/.test(z.n))); [a, b].forEach(x => x.noErrors());
});

test('Abnahme 8: Ausfall-Kasten mit genau 70 %, nur die letzten 4 vollen Wochen, angebrochene erste Woche und laufende Woche zählen nicht', async () => {
  const a = await pcApp(), f = (W0, js = '') => { const W = {1:[100], 2:[100], 3:[100], 4:[100], 5:[100], 6:[100], ...W0}; a.$(`S.p.wh = ${JSON.stringify(Object.fromEntries(Object.entries(W).map(([w, x]) => [w, {w:+w, n:4, nd:3, pm:100, dm:x[0], sick:x[1] || 0, ak:{n:4, nd:3, pm:100, dm:x[0]}}])))}; ${js}`); return a.$('psAusfall(S.p)'); }; eq(a.$('S.wk'), 7);
  eq(f({3:[70], 4:[70], 5:[70], 6:[70]}), '', 'genau 70 %'); eq(f({1:[0], 2:[0], 3:[90], 4:[90], 5:[90], 6:[90]}), '', 'Wochen 1 und 2 liegen zu weit zurück'); eq(f({5:[90], 6:[90], 7:[0]}), '', 'laufende Woche'); eq(f({3:[100], 4:[100], 5:[39], 6:[39]}), 'aus', 'zusammen 69,5 %'); eq(f({5:[100, 6], 6:[100, 0]}), '', '6 Krankheitstage'); eq(f({5:[100, 7], 6:[100, 0]}), 'krank', '7 Krankheitstage');
  a.setNow(new Date('2027-01-20T09:30:00').getTime()); a.$('S.wk = curWeek(S.p)'); eq(a.$('S.wk'), 3); eq(f({1:[0], 2:[0]}), 'leer'); eq(f({1:[0], 2:[20]}), 'aus'); eq(f({1:[0], 2:[0]}, "S.p.startDate = '2027-01-07'"), '', 'angebrochene Startwoche');
  a.$('delete S.p.wh; S.p.startDate = S.p.start'); eq(a.$('psAusfall(S.p)'), 'leer', 'ohne Wochenrückblick und ohne Fahrten: nichts eingetragen'); a.page('check'); ok(/kein Training eingetragen/.test(a.text()) && !/einiges ausgefallen/.test(a.text())); a.noErrors();
});
test('Ausfall aus der echten App: Zusatzfahrten der Woche zählen im Wochenstand mit', async () => {
  const a = await pcApp(), W = (js) => pcJ(a, `(() => { ${js}; const w = S.wk, r = {...whSum(S.p, w, S.plan, {}, {}), ak:wdAk(w, S.plan, {})}; S.p.wh = {[w - 1]:r, [w - 2]:r, [w - 3]:r, [w - 4]:r}; return [psAusfall(S.p), r.pm, r.ak.dm]; })()`);
  const o = W('S.man = []'); eq(o[0], 'leer', 'nichts eingetragen: ' + o); const m = W(`S.man = [0, 1, 2].map(k => ({id:'z' + k, day:addD(wkStart(S.p, S.wk), k), ts:addD(wkStart(S.p, S.wk), k) + 'T08:00:00.000Z', sec:${Math.ceil(o[1] / 3)} * 60, km:40, tss:60, off:true}))`); ok(m[2] >= m[1] * .7, 'Zusatzfahrten zählen: ' + m); eq(m[0], ''); a.noErrors();
});

test('Abnahme 11: Seite ansehen, Optionen öffnen und 14 Tage vor dem Event ändert keine Einheit', async () => {
  for (const d of ['2027-02-17', '2027-05-27']) { const a = await pcApp({hm:2600, targetTime:'3:50', subs0:PC_KL}, d), plan = () => a.$('JSON.stringify([S.plan, Array.from({length:22}, (_, i) => genWeek(S.p, i + 1))])'); const v = plan(); a.page('check'); a.$('scMeas = true; render()'); a.$("openGoal('dash')"); a.$('goalOpen = null'); a.page('ev-subs'); a.page('ms'); eq(plan() === v, true, d); a.noErrors(); }
});

test('Kopf je Fall: Zeit groß und Watt klein, geschätzte FTP vorläufig, FTP-Ziel, ohne Strecke, Planende, FTP-Wert genau 8 Wochen alt', async () => {
  const gr = a => egTx(a, '.ps-gr')[0], a = await pcApp(); eq(gr(a), a.$('hm2(planCheck(S.p, true).sc[0].t)') + ' Std.'); ok(/FTP am Eventtag etwa \d+ W, nötig etwa \d+ W/.test(egTx(a, '.ps-kl')[0]));
  a.$("S.p.ftpHk = 'geschaetzt'; S.p.pcV = null"); a.page('check'); ok(/Prognose \(vorläufig\)/.test(a.text()) && !/fehlen am Eventtag|W Puffer/.test(a.text())); a.$("S.p.ftpHk = 'gemessen'; S.p.kgHk = 'geschaetzt'"); a.page('check'); ok(/Prognose \(vorläufig\)/.test(a.text()), 'Standardgewicht');
  a.$("S.p.kgHk = 'eingegeben'; S.p.dist = 0; S.p.hm = 0; S.p.pcV = null"); a.page('check'); eq(gr(a), a.$('planCheck(S.p, true).base.mid') + ' W'); eq([...egD(a).querySelectorAll('#fx-pc button:not(.nv-k)')].map(b => b.textContent), ['Strecke eintragen']); a.$('noPwrT = 0; S.p.noPwr = S.d.noPwr = true'); a.page('check'); ok(!/\d\s?W\b/.test(a.voll()) && gr(a) === 'Zielzeit noch offen', 'ohne Strecke und ohne Leistungsmesser');
  const b = await pcApp({goal:'ftp', ftpTarget:255, endDate:'2027-06-06'}); eq(gr(b), b.$('planCheck(S.p, true).base.mid') + ' W'); const alt = d => { b.$(`S.p.ftpH = [{d:'${d}', v:234}]`); b.page('check'); return /Fortschritte seitdem kennt die Prognose noch nicht/.test(b.text()); }; eq([alt('2026-12-22'), alt('2026-12-23')], [true, false], '57 und 56 Tage');
  b.setNow(new Date('2027-06-07T09:30:00').getTime()); b.page('check'); ok(/Zieltermin vorbei/.test(b.text()) && !egD(b).querySelector('.ps-fp, #fx-pc button')); [a, b].forEach(x => x.noErrors());
});

test('375 pt: Kurve, Zeilen und Balken nicht abgeschnitten, nicht übereinander, Tippflächen ab 44 pt, deutsch und englisch, hell und dunkel', async () => {
  const FTP = {goal:'ftp', ftpTarget:255, endDate:'2027-06-06'}, bad = [];
  for (const [n, o, d, js] of [['knapp', {subs0:PC_KL}, '2027-02-17', 'scMeas = true'], ['weit, Tag 10', {targetTime:'2:45'}, '2027-05-27', ''], ['Eventtag', {}, '2027-06-06', ''], ['Planstart', {}, '2027-01-04', 'S.p.ftpH = []'], ['ohne Zielzeit', {tgtMan:false, targetTime:''}, '2027-02-17', ''], ['FTP-Ziel', FTP, '2027-02-17', ''], ['ohne Strecke', {dist:'', hm:'', tgtMan:false, targetTime:''}, '2027-02-17', ''], ['ohne Leistungsmesser', {noPwr:true}, '2027-02-17', ''], ['vorbei', {}, '2027-06-08', '']]) {
    const a = await pcApp(o, d, js); egSchmal(a); for (const s of ['de', 'en']) { if (s === 'en') { await a.en(); egD(a).documentElement.dataset.theme = 'dark'; } a.page('check'); [...psLayout(a, false), ...psTipp(a).map(x => 'Tippfläche ' + x)].forEach(x => bad.push(`${n} ${s}: ${x}`)); } a.noErrors(); }
  eq(bad, []);
});
/* Fehler F81: In den letzten zwei Wochen kreuzt „237 W“ die senkrechte Linie „heute“; ohne Event steht die Zahl zusätzlich auf dem Wort „heute“ (psFtpSvg, setz: alle vier Plätze liegen am rechten Rand) */
test('Kurve: Zahlen liegen auf keiner Linie und nicht auf „heute“, auch in den letzten 14 Tagen', async () => {
  const bad = []; for (const [n, o] of [['Event', {}], ['Fitness-Plan', {goal:'fitness', endDate:'2027-06-06'}]]) for (const d of ['2027-02-17', '2027-05-10', '2027-05-23', '2027-05-27', '2027-06-02', '2027-06-06']) { const a = await pcApp(o, d); egSchmal(a); a.page('check'); psLayout(a).forEach(x => bad.push(`${n} ${d}: ${x}`)); a.noErrors(); }
  eq(bad, []);
});
test('Altdaten und alte Sicherung: Plan-Check und Saison ohne ftpH, wh, startH und subs laufen, auch nach dem Neuladen', async () => {
  const a = await pcApp({subs0:PC_KL}); a.$("['ftpH', 'wh', 'startH', 'subs', 'pcV', 'lev', 'ftpHk', 'kgHk', 'tgtMan', 'startDate'].forEach(k => delete S.p[k]); save()"); const st = a.store(); a.page('check'); ok(egD(a).querySelector('.ps-ftp .ps-fp')); eq(egTx(a, '#fx-pc .eg-ma'), ['Prognose'], 'Zielzeit ohne Kennzeichen gilt als Vorschlag der App'); ok(!/undefined|NaN|0:00 Std/.test(a.voll())); a.page('ev-subs'); ok(/Noch keine weiteren Events/.test(a.text())); a.noErrors();
  const b = await boot({now:new Date('2027-02-17T09:30:00').getTime(), store:st}); b.page('check'); ok(egD(b).querySelector('.ps-ftp'), 'nach dem Laden'); b.noErrors();
});
test('Intensität übernehmen und zurücknehmen auf der neuen Seite: Plan danach wie vorher', async () => {
  const a = await pcApp({hours:8, dist:60, hm:200, targetTime:'1:30'}), plan = () => a.$('JSON.stringify([!!S.p.intF, Array.from({length:22}, (_, i) => genWeek(S.p, i + 1))])'); a.$("applyChk('intF', 0, 'dash')"); const v = plan(); a.$("applyChk('intF', 1, 'dash')"); a.$('goalOpen = null'); a.page('check'); ok(/Aktiv: Intensität statt Umfang/.test(a.text())); ok(plan() !== v);
  [...egD(a).querySelectorAll('#app button')].find(b => b.textContent === 'Zurücknehmen').click(); eq(plan() === v, true, 'zurückgenommen'); ok(!/Aktiv: Intensität/.test(a.text())); a.noErrors();
});

/* ---------- Korrekturrunde 1 ---------- */
const pcWo = (W, n = 100) => `S.p.wh = ${JSON.stringify(Object.fromEntries(Object.entries(W).map(([w, x]) => [w, {w:+w, n:4, nd:2, pm:n, dm:x[0], sick:x[1] || 0, ak:{n:4, nd:2, pm:n, dm:x[0]}}])))}`;
test('Ausfall: Krankheits-Wortlaut ab dem ersten Krankheitstag, bei aktueller Meldung „Werde erst gesund“, fehlende Wochen zählen, Fahrten daraus auch', async () => {
  const a = await pcApp(), k = js => { a.$(js + '; S.p.pcV = null'); a.page('check'); const e = egD(a).getElementById('fx-aus'); return e ? e.textContent : ''; };
  let t = k(pcWo({3:[50], 4:[50], 5:[50, 3], 6:[50]})); ok(/Steig ruhig wieder ein\./.test(t) && !/mach einfach mit der aktuellen Woche weiter/.test(t), '50 % gefahren, 3 Krankheitstage: ' + t); t = k(pcWo({3:[50], 4:[50], 5:[50], 6:[50]})); ok(/Hol nichts nach/.test(t));
  t = k('S.plan[0] = {...S.plan[0], feel:"sick"}'); ok(/Werde erst gesund und steig dann ruhig wieder ein\./.test(t) && !/Hol nichts nach/.test(t), 'krank in der laufenden Woche: ' + t);
  const b = await pcApp(); b.$('S.p.wh = {}'); eq(b.$('psAusfall(S.p)'), 'leer', 'App vier Wochen nicht geöffnet'); b.$("S.man = Array.from({length:28}, (_, i) => ({id:'n' + i, day:addD(wkStart(S.p, 3), i), ts:addD(wkStart(S.p, 3), i) + 'T08:00:00.000Z', sec:3600, km:30, tss:40}))"); eq(b.$('psAusfall(S.p)'), '', 'später geladene Fahrten zählen'); [a, b].forEach(x => x.noErrors());
});
test('Solange der Ausfall-Kasten steht, nirgends Werbung für mehr Training, Urteil und Einheiten gleich', async () => {
  const o = {hm:2600, targetTime:'4:20', subs0:PC_KL}, a = await pcApp(o), u = () => a.$('planCheck(S.p, true).verdict'), pl = () => a.$('JSON.stringify(S.plan)'), u0 = u(), p0 = pl(); a.$(pcWo({3:[20], 4:[20], 5:[20], 6:[20]}) + '; scMeas = true; S.p.pcV = null'); a.page('check');
  const kn = () => [...egD(a).querySelectorAll('button')].map(b => b.getAttribute('onclick') || '').filter(x => /'(intF|longPri|boost|longDay|wkBlk)', [^0]/.test(x)); eq(kn(), []); const t = a.voll(); ok(/Fahr erst zwei Wochen wieder nach Plan\. Danach kannst du über mehr Training entscheiden\./.test(t)); ok(!/Zwei Stunden mehr|Mehr Intensität|Mehr Umfang würde helfen|7 statt|6 statt 5/.test(t), t.slice(0, 1500));
  eq(pcJ(a, "goalOpts(S.p, true).O.flatMap(o => o.acts.map(x => x[0])).filter(k => !['levOn', 'target'].includes(k))"), []); a.$("openGoal('dash')"); eq(kn(), []); a.$('goalOpen = null'); eq([u(), pl()], [u0, p0]); a.noErrors();
});
test('Zeitfahren ohne gewählte Fahrweise: Hinweis, Knopf und Optionen nennen dieselbe Zeit', async () => {
  let n = 0; for (const [z, h, km] of [['1:05', 5, 40], ['1:05', 3, 40], ['1:10', 3, 40], ['1:30', 3, 60], ['1:30', 4, 60], ['2:00', 3, 80], ['2:00', 4, 80], ['2:00', 5, 75]]) { const a = await pcApp({kind:'tt', dist:km, hm:200, targetTime:z, hours:h}); a.$('delete S.p.draft; S.p.pcV = null'); const r = pcJ(a, "(() => { const c = planCheck(S.p, true), x = c.notes.flatMap(q => q.acts || []).find(q => q && q[0] === 'intF'), g = goalOpts(S.p, true), o = g && g.O.find(q => q.id === 'int'); return {n:x && (x[2].match(/\\d+:\\d\\d/) || [])[0], o:o && hm2(o.r.t), s:(c.sc.find(q => q.l === 'Mehr Intensität') || {}).t, j:c.sc[0].t}; })()"); if (r.n) { n++; eq(r.n, r.o, z + ': ' + JSON.stringify(r)); } else ok(r.s >= r.j - 1, 'kein Hinweis nur ohne Wirkung ' + JSON.stringify(r)); a.noErrors(); }
  ok(n > 0, 'Hinweis kam vor');
});
test('Kurz vor dem Event: 6 Wochen Achse, ab 8 Tagen eine Zahl ohne Spanne, am Eventtag überall die heutige FTP; Erholung vor dem Knopf', async () => {
  const L = d => pcApp({}, d); let a = await L('2027-05-23'); ok(egTx(a, '.ps-ftp text').includes('25.04.') && !egTx(a, '.ps-ftp text').includes('Planstart')); eq(egTx(a, '.ps-ftp .ps-ink').length, 3); ok(egD(a).querySelector('.ps-ba'));
  const B = [...egD(a).querySelectorAll('#app section.panel, #app button')].map(e => e.textContent), i = B.findIndex(x => /^Jetzt zählt Erholung/.test(x.trim())), k = B.indexOf('Optionen mit Empfehlung ansehen'); ok(i > 0 && k > i); ok([...egD(a).querySelectorAll('#app button')].find(b => /^Optionen/.test(b.textContent)).className.includes('ghost')); a.noErrors();
  for (const [d, W] of [['2027-05-29', 1], ['2027-05-31', 1], ['2027-06-03', 1], ['2027-06-06', 0]]) { a = await L(d); const v = a.$('planCheck(S.p, true).verdict'), t = a.text(); eq(egTx(a, '.ps-ftp .ps-ink').filter(x => !/nötig/.test(x)), [W ? `Prognose ${a.$('planCheck(S.p, true).base.mid')} W` : '234 W'], d); ok(!egD(a).querySelector('.ps-ba') && !/Farbiger Bereich|\nSpanne\n/.test(t)); eq(/Dein Ziel liegt über der Prognose\. „Knapp“ heißt es trotzdem/.test(t), v === 'mid', d); eq(/So kommt die Prognose zustande/i.test(t), !!W); if (!W) { ok(/FTP am Eventtag etwa 234 W/.test(t.replace(/\u00a0/g, ' ')) && !/235/.test(a.voll()), 'nur die heutige FTP'); } a.noErrors(); }
});
test('Hinweis: „Warum?“ eingeklappt, Knöpfe umrandet, unter 18 nur was in der Tabelle steht; Saison-Hinweis führt zum offenen Saisonteil', async () => {
  const a = await pcApp({birthDate:'2010-05-01', hm:2600, targetTime:'4:20', subs0:PC_KL}); const d = egD(a).querySelector('.ps-wr'); ok(d && !d.open && /Wegen Aufbau- und Entlastungswochen/.test(d.textContent)); ok(!egD(a).querySelector('#app li .btn:not(details .btn)')); ok(!/Gewicht (und Windschatten )?aus dem Ausblick/.test(a.voll())); ok(!/Du bist nah dran/.test(a.voll()));
  a.$('DYK_FN.psSaiDyk()'); await a.tick(120); ok(egD(a).getElementById('fx-sai').open); a.noErrors();
});
test('Nichts eingetragen ist kein Ausfall: neutraler Satz, Vorschläge bleiben; eine Fahrt oder eine Krankmeldung ändert das', async () => {
  const o = {hm:2600, targetTime:'4:20'}, a = await pcApp(o), z = js => { a.$(js + '; S.p.pcV = null'); a.page('check'); const e = egD(a).getElementById('fx-aus'); return [a.$('psAusfall(S.p)'), e ? e.textContent : '', a.voll()]; };
  const n = () => pcJ(a, "planCheck(S.p, true).sc.map(x => x.l)"); a.$(PC_WH); const voll = n(); let r = z('S.p.wh = {}; S.man = []'); eq(r[0], 'leer'); ok(/^Aus den letzten Wochen ist kein Training eingetragen\. Falls du pausiert hast.*bevor du mehr trainierst\.$/.test(r[1]), r[1]); eq(n(), voll, 'alle Maßnahmen bleiben'); ok(/Zwei Stunden mehr/.test(r[2]) && !/Danach kannst du über mehr Training entscheiden/.test(r[2]));
  r = z("S.man = [{id:'n1', day:addD(wkStart(S.p, 5), 2), ts:addD(wkStart(S.p, 5), 2) + 'T08:00:00.000Z', sec:3600, km:30, tss:40}]"); eq(r[0], 'aus', 'eine Fahrt'); ok(/Hol nichts nach/.test(r[1])); ok(!/Zwei Stunden mehr/.test(r[2]));
  r = z("S.man = []; S.plan[0] = {...S.plan[0], feel:'sick'}"); ok(['krank', 'akut'].includes(r[0]), r[0]); ok(!/kein Training eingetragen/.test(r[1]));
  a.$('window.__sp = sickStrPause; sickStrPause = () => null'); r = z('0'); eq(r[0], 'krank', 'Pause vorbei'); ok(/Steig ruhig wieder ein/.test(r[1]) && !/Werde erst gesund/.test(r[1])); ok(!/Leichter am Berg|Gewicht nur reduzieren/.test(r[2]), 'nach Krankheit kein Gewichtsvorschlag');
  a.$("sickStrPause = () => ({lv:'sick'})"); r = z('0'); eq(r[0], 'akut'); ok(/Werde erst gesund/.test(r[1])); ok(/Wenn du wieder gesund bist: Fahr erst zwei Wochen nach Plan\./.test(r[2]) && !/Fahr erst zwei Wochen wieder nach Plan/.test(r[2])); a.$('sickStrPause = window.__sp'); a.noErrors();
});
test('Reicht genau die Obergrenze der Stunden, heißt es „Erreichbar“ und nicht „Bestmöglich“', async () => {
  const a = await pcApp({hours:5, targetTime:'3:30'}), t = pcJ(a, "planCheck(S.p, true).notes.map(n => n.t).join(' ')"); const m = t.match(/(Erreichbar|Bestmöglich) mit Anpassung:<\/b> etwa (\d+:\d+)/); if (m && m[2] <= '3:30') eq(m[1], 'Erreichbar', t); ok(m, t); a.noErrors();
});
