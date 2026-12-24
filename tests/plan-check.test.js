/* F81, Teil B: Plan-Check als Grafik (32c). Kurvenende = planCheck, Marke, 14-Tage-Regel, unter 18, Ausfall-Kasten, alle Fälle des Kopfes */
R.file = 'plan-check';
const PCN = {goal:'event', eventName:'Alpen-Marathon', eventDate:'2027-06-06', ftp:234, weight:75, hours:5, dist:110, hm:1350, tgtMan:true, targetTime:'3:30'};
const pcApp = async (o = {}, d = '2027-02-17', js = '') => {
  const a = await boot({now:new Date('2027-01-04T09:30:00').getTime()}); makePlan(a, {...PCN, ...o}, o.subs0 || []); a.setNow(new Date(d + 'T09:30:00').getTime());
  a.$("S.p.ftpHk = 'gemessen'; S.p.kgHk = 'eingegeben'; S.wk = curWeek(S.p); S.p.ftpH = [{d:S.p.start, v:222}, {d:'2027-01-26', v:228}, {d:'2027-02-16', v:S.p.ftp}]; S.goalSeen = goalKey(S.p)");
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
  const n = a.$('egNeedZ(S.p)'); eq(mk(), soll()); ok(a.text().includes(`nötig etwa ${n} W`)); eq(mk(), 'Knapp'); eq(/Dein Ziel liegt über dem hellen Bereich/.test(a.text()), n > a.$('planCheck(S.p, true).base.hi'));
  a.$('S.p.tgtAck = tgtSig(S.p)'); a.page('check'); eq(mk(), 'Ziel bewusst gewählt'); a.$("S.p.tgtMan = false; S.p.targetTime = ''; S.p.pcV = null"); a.page('check'); eq(mk(), 'Prognose'); ok(!/nötig/.test(a.text()) && /Zielzeit festlegen/.test(a.text()));
  a.$('S.p.dist = 0; S.p.hm = 0'); a.page('check'); eq(mk(), 'Zielzeit noch offen'); ok(/Strecke eintragen/.test(a.text())); a.noErrors();
});
test('Ohne Leistungsmesser keine Watt, geschätzter FTP ohne Watt-Differenz, Event vorbei ohne Knöpfe', async () => {
  const a = await pcApp({noPwr:true}); ok(!/\d W\b/.test(a.w.document.querySelector('#app').innerText.replace(/In den Plan.*/g, '')), 'keine Watt'); ok(a.w.document.querySelector('#fx-pc .eg-sk'), 'Zeitachse');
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
  eq(pcJ(r, "(() => { const c = planCheck(S.p, true), k = c.sc.find(x => x.l === 'Alles kombiniert'); return !k || k.t === evTime(S.p, k.ftp.mid * levMult(S.p, c.tev), null, egDraft(S.p)); })()"), true, 'kombiniert ohne Windschatten'); ok(!/Windschatten/.test(r.w.document.querySelector('.ps-sl').textContent)); [a, j, r].forEach(x => x.noErrors());
});
test('Ausfall-Kasten: 69 % ja, 71 % nein, 7 Krankheitstage ja, eine Woche nein, Zusatzfahrten zählen, gekürzter Plan versteckt nichts', async () => {
  const a = await pcApp(), W = (n, dm, x = {}) => { a.$(`S.p.wh = ${JSON.stringify(Object.fromEntries(Array.from({length:n}, (_, i) => [6 - i, {w:6 - i, n:4, nd:3, pm:100, dm:Math.min(dm, 60), sick:0, ak:{n:4, nd:3, pm:50, dm}, ...x}])))}`); return a.$('psAusfall(S.p)'); };
  eq(W(4, 69), 'aus'); a.page('check'); ok(/einiges ausgefallen/.test(a.text()) && /Hol nichts nach/.test(a.text()) && !/69 %/.test(a.text())); eq(W(4, 71), ''); eq(W(1, 0), ''); eq(W(4, 90, {sick:2}), 'krank'); eq(W(3, 90, {sick:2}), '');
  eq(W(2, 60, {ak:undefined, dm:60}), 'aus', 'ältere Wochen ohne ak'); W(4, 90, {sick:2}); a.page('check'); ok(/Steig ruhig wieder ein\. Ein neuer FTP-Wert/.test(a.text()) && !/Hol nichts nach/.test(a.text()));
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
