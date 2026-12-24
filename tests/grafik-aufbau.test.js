/* F79: Aufbau-Effekt für alle Datengrafiken (27f-grafik-aufbau.js, gaLauf in render). Grundgerüst: Jede Zeile in GA_REG trifft eine echte
   Grafik der App, höchstens 900 ms, danach genau das normale Bild; einmal je Seitenaufruf, neu bei Seitenwechsel und Umschaltern. */
R.file = 'grafik-aufbau';
const gaStat = a => ({n:a.$('gaR.length'), an:a.$('gaR.filter(r => r.z.t !== null).length'), warten:a.$('gaR.filter(r => r.z.t === null).length')});
const gaBis = async (a, f, ms = 2500) => { for (let t = 0; t < ms; t += 20) { if (f()) return true; await a.tick(20); } return false; };
/* Grafik aus einer Vorlage der App auf eine leere Seite setzen */
const gaSetz = (a, h) => a.$(`gaZ.clear(); document.getElementById('app').innerHTML = ${h}; darkFix(document.getElementById('app')); gaLauf()`);
const gaHtml = a => a.w.document.getElementById('app').innerHTML;
const gaRuhig = (a, an) => { a.w.matchMedia = q => ({matches:an && /prefers-reduced-motion:\s*reduce/.test(q), media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}}); };

/* [Selektor in GA_REG, Ausdruck, der die Grafik erzeugt] */
const GA_BSP = [
  ['.wk.pchart,.wk.wk-mini', 'wkSvg(THRX, {h:118, act:{b:20, p:Array.from({length:225}, (_, i) => 150 + i % 50)}, ftp:250})'], ['.wk.pchart,.wk.wk-mini', "wkSvg(THRX, {mode:'mini'})"],
  ['.wk-zb', 'wkSum(THRX, wkBlocks(THRX))'], ['.wk-box>svg.wk:not(.pchart)', "(dashboard(), [0, 1, 2, 3, 4, 5, 6].map(i => wkSeqSvg('mob', i) || wkSeqSvg('str', i)).find(Boolean))"],
  ['.vzc', 'vzRide(EXE)'], ['.vz-zb', 'vzRide(EXE)'], ['.vz-stk', 'vzRide({...EXE, zh:[600, 900, 300, 200, 0], zhk:"lthr"})'],
  ['.trk', "trkProfSvg('x', TRK)"], ['.trk-l', "trkLineSvg('x', TRK)"],
  ['.mm-net', "mmNetSvg([{B:MMB, cls:'mm-pa'}, {B:MMB, cls:'mm-p8'}], {})"], ['.mm-cv', "mmCurveSvg([{B:MMB, cls:'mm-p8', n:'x'}], 'w', 250, 'x')"], ['.mm-seg', 'mmSeg(3)'],
  ['.v2-ch', "vo2Chart('rel', 'all')"], ['.hg-ch', "hgChart('sl', 30).html"], ['.hg-ch', "hgChart('sp', 30).html"], ['.hg-stp', "hgStapel([['Tief', 60, 'hg-p1'], ['REM', 90, 'hg-p3']], 'x')"],
  ['.ga-ftp', 'progCard()'], ['.ga-vol', 'progCard()'], ['.ga-wf', "(S.wf = [{d:iso(-60), at:0, ftp:230, kg:76}, {d:iso(-5), at:0, ftp:250, kg:75}], wfProgCard())"],
  ['.fo-sp', 'foKFtp(S.p, null)'], ['.fo-mb', "foKWkg({...S.p, tgtMan:1, targetTime:'3:30'}, null)"], ['.ga-ms', 'msChart(S.p)'],
  ['.ga-b', 'stateCard()'], ['.ga-b', 'tbSeason().replace("<details", "<details open")'], ['.wb-bar', 'impBar({tot:300, done:100, open:150, lost:50})'], ['.ga-h', 'ANA()'],
  ['details.gz-ka .gz-ws', "gzSeite(S.p).replace(/<details/g, '<details open')"],
  ['.rcbar', "rcBar([['J', 12], ['F', 20], ['M', 0]], 1)"], ['.rcz', 'rcZoneBar({lo:80, mid:12, hi:8})'], ['.ga-ep', 'epBars({dur:3, lng:2, med:1, spr:0, tmp:2})'], ['.ga-pkt', 'evProfCard(S.p)'],
  ['.rzbar', 'rzSeason()'], ['.ga-mf', 'GAMINI()'], ['.ga-el', 'elevSvg(courseFromCP(EVS.find(e => e.cp)))'],
  ['.wstrip', 'weekStrip()'], ['.wstrip', 'weekPrev(S.d)'], ['.ga-zy', 'cycRing({len:28, day:10, ph:cycPh(10, 28), col:"#c00"}, 112)'], ['.cyc-w', 'cyclePage(CYP)']
];
async function gaApp(){
  const a = await boot(); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-06-20', dist:120, hm:1500, ftp:250, weight:75, hours:8, sex:'f', strength:true, strN:2, mobN:3});
  a.$(`cheerShow = null; S.p.start = '2026-11-09'; S.wk = 1; S.plan = genWeek(S.p, 1); S.plan[1] = ${JSON.stringify(THR)}; S.done = {}; S.p.exe = {}; S.p.exeP = {}; S.p.extra = {}; S.man = []; save();`);
  mfImp(a, RIDE_B(), 'Training'); a.w.THRX = JSON.parse(JSON.stringify(THR)); a.w.EXE = a.$("S.p.exe['1-1']"); ok(a.w.EXE && a.w.EXE.ser, 'Bewertung mit Verlauf');
  a.w.TRK = a.w.trkDec(a.w.trkMake(gRide({sec:3600, prof:km => 200 + 40 * Math.sin(km / 2)}))); a.w.MMB = a.$('MM_D').map(t => ({w:Math.round(900 / Math.log(t)), kg:75}));
  a.$("vo2Add(vo2Make('L', iso(-90), 50, {weight:75}, {id:'l1', src:'manual', valid:true})); vo2Add(vo2Make('L', iso(-20), 53, {weight:75}, {id:'l2', src:'manual', valid:true}))"); ggBild(a);
  a.$("S.rz = {...(S.rz || {}), mode:'on'}; save()"); rzTrip(a, NY);
  a.w.CYP = JSON.parse(JSON.stringify(a.$("({...S.p, sex:'f', cycMode:'track', cycLast:iso(-9), cycLen:28})")));
  a.w.ANA = () => '<div class="ga-h flex h-16 items-end">' + [3, 5, 8].map(v => `<div><div style="height:${v * 5}px"></div></div>`).join('') + '</div>'; /* braucht die Fahrtanalyse der Planung */
  a.w.GAMINI = () => '<svg class="ga-mf" viewBox="0 0 100 24"><path d="M0,1L9,9"/></svg>'; /* braucht einen Vorschlag „Zusammenführen“ */
  a.f.style.height = '4000px'; await a.tick(40); return a;
}

test('Jede Zeile in GA_REG trifft eine Grafik der App: höchstens 900 ms, danach genau das Bild ohne Aufbau, keine Texte und Zahlen betroffen', async () => {
  const a = await gaApp(), D = a.w.document, sel = a.$('GA_REG.map(r => r[0])'), da = new Set(), bad = [];
  for (const [s, h] of GA_BSP) {
    const wo = s + ' ← ' + h.slice(0, 40); ok(sel.includes(s), 'Zeile vorhanden: ' + s); a.$('_rDay = lstr(new Date())');
    gaRuhig(a, true); try { gaSetz(a, h); } catch (e) { bad.push(wo + ': ' + e.message); continue; } eq(a.$('gaR.length'), 0, 'Bewegung reduzieren'); const ohne = gaHtml(a).replace(/\b(vz|wk)\d+/g, '$1#');
    gaRuhig(a, false); gaSetz(a, h); const r = a.$('gaR').filter(q => [...D.querySelectorAll(s)].includes(q.el)); if (!r.length) { bad.push(wo + ': kein Aufbau'); continue; } da.add(s);
    r.forEach(q => { if (q.ms > 900) bad.push(wo + ': ' + q.ms + ' ms'); q.A.forEach(an => { const t = an.effect.target; if (t.matches('text:not(.hg-chipt)') || (t !== q.el && t.querySelector && t.querySelector('text'))) bad.push(wo + ': Text animiert'); }); });
    a.$('gaR.slice().forEach(q => { gaStart(q, 0); })'); a.$('gaR.slice().forEach(q => q.A.forEach(x => x.finish()))'); a.$('gaFertig()');
    if (gaHtml(a).replace(/\b(vz|wk)\d+/g, '$1#') !== ohne) bad.push(wo + ': Endbild weicht ab'); if (D.getAnimations().some(x => !x.animationName)) bad.push(wo + ': läuft noch');
  }
  eq(bad, []); eq(sel.filter(s => !da.has(s)), ['.vz-main', '.vz-tsb'], 'nur die Formkurve fehlt hier (eigener Test)'); a.noErrors(); eq(a.$('elogRead().length'), 0, 'Fehlerprotokoll leer');
});

test('Formkurve: startet beim Öffnen, ein render() setzt fort, fertig bleibt fertig; neuer Zeitraum und erneutes Öffnen spielen wieder', async () => {
  const a = await seasonWithRides(); a.f.style.height = '3000px'; await a.tick(40); a.page('sform');
  eq(a.$("gaR.map(r => r.el.getAttribute('class').split(' ').pop())"), ['vz-main', 'vz-tsb']); ok(await gaBis(a, () => gaStat(a).an === 2), 'beide gestartet');
  await a.tick(200); a.$('render()'); let s = gaStat(a); eq([s.an, s.warten], [2, 0], 'läuft nach render() weiter'); ok(a.$('gaR[0].A[0].currentTime') >= 180, 'an derselben Stelle: ' + a.$('gaR[0].A[0].currentTime'));
  ok(await gaBis(a, () => gaStat(a).n === 0), 'fertig'); eq(a.$("document.querySelectorAll('.ga-y,.ga-u,.ga-x,.ga-m,.vz-main [pathLength]').length"), 0, 'nichts bleibt zurück');
  a.$('render()'); eq(gaStat(a).n, 0, 'nicht noch einmal'); a.$("S.man[0].tss = 200; render()"); eq(gaStat(a).n, 0, 'auch nicht mit neuen Daten');
  a.$("vzSet('rng', 'season')"); eq(gaStat(a).n, 2, 'neuer Zeitraum'); a.$('gaFertig()'); a.page('shist'); a.page('sform'); eq(gaStat(a).n, 2, 'neu geöffnet');
  /* Berühren zeigt sofort das Endbild */
  await gaBis(a, () => gaStat(a).an === 2); a.w.document.querySelector('.vz-main').dispatchEvent(new a.w.PointerEvent('pointerdown', {bubbles:true, clientX:100, clientY:100})); eq(gaStat(a).n, 1, 'nur die berührte Grafik ist fertig');
  a.noErrors();
});

test('Form unter 0 wächst nach unten, über 0 nach oben', async () => {
  const a = await seasonWithRides(); a.page('sform'); const D = a.w.document, y0 = +D.querySelector('.vz-tsb .vz-zero').getAttribute('y1'), B = [...D.querySelectorAll('.vz-tsb rect[class^=vzt]')]; ok(B.length > 20);
  B.forEach(b => { const oben = +b.getAttribute('y') + +b.getAttribute('height') <= y0 + .1; eq(b.classList.contains(oben && +b.getAttribute('y') < y0 - .05 ? 'ga-y' : 'ga-u'), true, b.outerHTML); }); ok(B.some(b => b.classList.contains('ga-u')), 'negative Balken vorhanden');
});

test('Zugeklappte Phase im Gesamtplan startet erst beim Aufklappen, der abgenommene Aufbau bleibt unberührt', async () => {
  const a = await seasonWithRides(); a.f.style.height = '6000px'; await a.tick(40); a.page('overview'); await a.tick(150);
  eq(a.$("gaR.some(r => r.el.closest('.gz-fe'))"), false); ok(gaStat(a).warten > 0); eq(gaStat(a).an, 0, 'zu: nichts läuft');
  a.w.document.querySelector('details.gz-ka summary').click(); ok(await gaBis(a, () => gaStat(a).an === 1), 'aufgeklappt: läuft'); a.noErrors();
});

test('Ohne Beobachter, ohne Meldung des Beobachters, bei Fehlern und „Bewegung reduzieren“ steht sofort bzw. nach 1,5 s das Endbild', async () => {
  const a = await seasonWithRides(); gaRuhig(a, true); a.page('sform'); eq(gaStat(a).n, 0, 'reduziert'); gaRuhig(a, false);
  a.$('window.IntersectionObserver = class { observe(){} unobserve(){} disconnect(){} }'); a.page('sform'); eq(gaStat(a).warten, 2); await a.tick(1700); eq(gaStat(a).n, 0, 'ohne Meldung'); a.$('render()'); eq(gaStat(a).n, 0);
  a.$('window.IntersectionObserver = class { constructor(){ throw new Error("Probe"); } }'); a.page('sform'); eq(gaStat(a).n, 0, 'Fehler'); a.$('window.IntersectionObserver = undefined'); a.page('sform'); eq(gaStat(a).n, 0, 'ohne Beobachter');
});

test('Hinweis und Neuigkeit führen zu einer Grafik, auch ohne Fahrten; Deutsch und Englisch', async () => {
  const a = await seasonWithRides(); eq(a.$("WN_DATA['285'].every(x => x.de && x.en && x.go === 'fn:gaDyk')"), true); a.$("dykGo(DYK.find(d => d[0] === 'ga')[3])"); eq(a.$('pg'), 'sform'); await a.tick(120); ok(a.w.document.getElementById('fx-vzk').classList.contains('dyk-hit'));
  const b = await boot(); makePlan(b, SEAS.d, []); b.$('S.man = []; save(); gaDyk()'); await b.tick(120); ok(b.w.document.querySelector('.dyk-hit svg.wk, .dyk-hit .wk-mini'), 'ohne Fahrten: Einheiten der Woche'); a.noErrors(); b.noErrors();
});
