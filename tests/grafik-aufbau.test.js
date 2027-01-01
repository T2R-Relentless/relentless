/* F79: Aufbau-Effekt für alle Datengrafiken (27f-grafik-aufbau.js, gaLauf in render). Grundgerüst: Jede Zeile in GA_REG trifft eine echte
   Grafik der App, höchstens 900 ms, danach genau das normale Bild; einmal je Seitenaufruf, neu bei Seitenwechsel und Umschaltern. */
R.file = 'grafik-aufbau';
const gaStat = a => ({n:a.$('gaR.length'), an:a.$('gaR.filter(r => r.z.t !== null).length'), warten:a.$('gaR.filter(r => r.z.t === null).length')});
const gaBis = async (a, f, ms = 2500) => { for (let t = 0; t < ms; t += 20) { if (f()) return true; await a.tick(20); } return false; };
/* Grafik aus einer Vorlage der App auf eine leere Seite setzen */
const gaSetz = (a, h) => a.$(`gaZ.clear(); document.getElementById('app').innerHTML = ${h}; darkFix(document.getElementById('app')); gaLauf()`);
const gaHtml = a => a.w.document.getElementById('app').innerHTML;
const gaRuhig = (a, an) => { a.w.matchMedia = q => ({matches:an && /prefers-reduced-motion:\s*reduce/.test(q), media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}}); };

/* F90: Stand des Plan-Abgleichs mit vier Wochenständen und einer Blockbilanz (nur Anzeige; gerechnet wird hier nichts) */
const GA_PP = "S.p.pp = {sig:'x', wk:S.wk, u:null, v:null, aus:[], w:Object.fromEntries([1, 2, 3, 4].map(k => [k, {pw:k, pm:450, dm:300 + k * 20, pt:330, dt:230 + k * 15, sk:[1, 2], gu:1, ausn:'', amp:'ab', az:[1, 4], zp:80}])), b:{4:{pw:4, d:iso(0), von:1, bis:4, erg:'hinter', tr:'stabil', z:{z1:{n:80, a:987, b:1227, r:-1}, z2:{n:63, a:4, b:8, r:-1}, z3:{a:2, b:3, r:0}, z4:{n:4, a:260, b:250, r:1}, z5:{n:-6, r:-1}, z6:{n:12, r:-1}}}}}";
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
  ['.rg-g', 'rgBerge(20000)'], ['.rg-g', 'rgRoute(6840)'], ['.rg-g', "rgLeiter({lab:'x', w:300, kg:75, t:300}, 'm')"], ['.rg-g', "rgWochen(2026, iso(0))"], ['.rg-g', "rgKalender('2026-11', iso(0), rcRides('2026-11-01', iso(0)), '')"], ['.ga-ep', 'epBars({dur:3, lng:2, med:1, spr:0, tmp:2})'], ['.ga-pkt', 'evProfCard(S.p)'],
  ['.rzbar', 'rzSeason()'], ['.ga-mf', 'GAMINI()'], ['.ga-el', 'elevSvg(courseFromCP(EVS.find(e => e.cp)))'],
  ['.eg-sk', "egZiel({...S.p, tgtMan:true, targetTime:'3:20'})"], ['.eg-prof', "(() => { const p = {...S.p, course:courseFromCP(EVS.find(e => e.cp))}; return egPace({main:true, name:'x', prio:'A', pp:p, r:evProfile(p)}); })()"], ['.eg-rb', "egPace({main:true, name:'x', prio:'A', pp:S.p, r:evProfile(S.p)})"], ['.eg-kb', "egKlBalken([['f', 'Frühstück', 130]], egKlZiel(S.p), true, 'x')"], ['.eg-tb', '`<div class=eg-tb><i style=width:40%></i></div>`'], ['.eg-an', 'egAnf(evProfile(S.p), true)'], ['.eg-fu', "egFuelSvg(egFuelD(S.p, evProfile(S.p)), '09:00')"],
  ['.ps-sai', 'psSaison(S.p)'], ['.ps-ftp', "checkCard(S.p, 'dash')"], ['.ps-sp', "checkCard(S.p, 'dash')"], ['.wstrip', 'weekStrip()'], ['.wstrip', 'weekPrev(S.d)'], ['.ga-zy', 'cycRing({len:28, day:10, ph:cycPh(10, 28), col:"#c00"}, 112)'], ['.cyc-w', 'cyclePage(CYP)'],
  /* F90 Plan-Abgleich: Balkenpaare, Kästchen, Skala, Wochenbalken (groß und klein), Wochenstreifen, Fortschritt nach der Fahrt */
  ['.pp-g', "ppGPaare([{l:'Woche 5', von:480, auf:300}, {l:'Woche 6', von:470, auf:330}], ['Plan', 'Vorschlag'])"], ['.pp-g', "ppGKaest(5, 8, null, 'x')"], ['.pp-g', "ppGSkala(-10, 10, -5, 3, 4, v => v + ' %', 'x')"],
  ['.pp-g', `(${GA_PP}, ppGWochen(1, 4))`], ['.pp-g', `(${GA_PP}, ppGWochen(1, 4, true))`], ['.pp-g', `(${GA_PP}, ppBlockHtml(4))`], ['.pp-g', `(${GA_PP}, ppAmpel(4))`],
  ['.pp-g', `(${GA_PP}, ppGStreifen({art:'entl', st:'offen', j:1, pw:S.wk}))`], ['.pp-g', `(${GA_PP}, S.p.pp.u = {d:iso(0), an:'fahrt', st:'passt', gr:'passt', pw:1, ti:1, dm:180, pm:190, zp:95, sk:[1, 1]}, ppZeileG({}, 1, 1))`]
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
    r.forEach(q => { if (q.ms > 900) bad.push(wo + ': ' + q.ms + ' ms'); q.A.forEach(an => { const t = an.effect.target; if (t.matches('text.eg-pi') && Object.keys(an.effect.getKeyframes()[0]).every(k => /^(offset|computedOffset|easing|composite|opacity)$/.test(k))) return; /* F80: weiße Zahlen im Balken blenden mit ihm ein (nur Deckkraft, kein Verschieben), sonst stünden sie vor dem leeren Grund */ if (t.matches('text') || (t !== q.el && t.querySelector && t.querySelector('text'))) bad.push(wo + ': Text animiert'); }); });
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
  a.w.document.querySelector('details.gz-ka summary').click(); ok(await gaBis(a, () => gaStat(a).an === 1), 'aufgeklappt: läuft'); ok(await gaBis(a, () => gaStat(a).an === 0), 'fertig');
  a.w.document.querySelectorAll('details.gz-ka[open] .gz-ba i').forEach(e => { eq(a.w.getComputedStyle(e).transform, 'none', 'Balken vollständig'); eq(e.hasAttribute('class'), false); });
  a.w.document.querySelector('details.gz-ka summary').click(); await a.tick(60); a.w.document.querySelector('details.gz-ka summary').click(); await a.tick(120); eq(gaStat(a).an, 0, 'zu und wieder auf: nicht noch einmal'); a.noErrors();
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

/* ---------- Wächter: Keine Datengrafik ohne Aufbau, ohne eigenen Effekt und ohne begründete Ausnahme ---------- */
/* Unbekannte Grafiken der aktuellen Seite: jedes SVG über 28 px; jeder textlose, farbige Balken mit Breite oder Höhe in Prozent;
   Gruppen aus mindestens drei solchen Balken mit verschiedenen Höhen in px */
const gaUnbekannt = a => { const D = a.w.document, app = D.getElementById('app'), /* „.exbox svg“ träfe jede Grafik in jedem Dialog: hier zählen nur die Übungsbilder (.exf) */
  kenn = a.$("GA_REG.map(r => r[0]).concat(GA_ALT, GA_AUS.map(r => r[0]))").join(',').replace(/\.exbox svg/, '.exf svg'), klein = e => e.tagName === 'svg' && +e.getAttribute('width') <= 28 && +e.getAttribute('height') <= 28 && !!e.getAttribute('width'), ist = e => !!e.closest(kenn) || klein(e) || !!e.querySelector('#sqRing'), zeig = e => (e.parentElement.outerHTML.slice(0, 90) + ' … ' + e.outerHTML.slice(0, 160)).replace(/\s+/g, ' ');
  const farbe = e => { const s = a.w.getComputedStyle(e); return !/^rgba\(0, 0, 0, 0\)$|transparent/.test(s.backgroundColor) || s.backgroundImage !== 'none'; }, leer = e => !e.textContent.trim() && !e.querySelector('svg,img,input,video') && !/^(IMG|VIDEO|INPUT|TEXTAREA|SELECT|svg|path)$/.test(e.tagName) && !e.closest('svg');
  const U = [...app.querySelectorAll('svg')].filter(s => !ist(s)), B = [...app.querySelectorAll('[style]')].filter(e => leer(e) && !ist(e) && farbe(e));
  B.forEach(e => { const m = [e.style.width, e.style.height].filter(v => /%$/.test(v) && parseFloat(v) !== 100); if (m.length) U.push(e); });
  const G = new Map(); B.filter(e => /px$/.test(e.style.height)).forEach(e => { const g = e.parentElement.parentElement; G.set(g, (G.get(g) || []).concat(e)); });
  G.forEach(L => { if (L.length >= 3 && new Set(L.map(e => e.style.height)).size > 1) U.push(L[0]); });
  return U.map(zeig); };
/* App mit Daten für alle Grafiken: Fahrten mit Leistung, Gesundheit, VO2max, Reise, Zyklus, mehrere Events, Strecke */
async function gaVoll(){
  const a = await gaApp(); a.$(`S.p.subs = ${JSON.stringify([{id:'gs1', name:'Bergrennen', date:'2027-04-18', prio:'A', dist:90, hm:1800}, {id:'gs2', name:'Kriterium', date:'2027-05-30', prio:'B', dist:50, hm:100}])}; Object.assign(S.p, {cycMode:'track', cycLast:iso(-9), cycLen:28, lthr:168, tgtMan:1, targetTime:'3:30'}); save()`); mfImp(a, RIDE_A(), 'Anfahrt'); a.$("mfAfterImport(['2026-11-10'])");
  const v = (f, k) => a.$('MM_D').map(t => Math.round((f + 9000 / t ** .75) * k));
  for (let i = 0; i < 40; i++) { const vor = 2 + i * 3, id = 'gv' + i; a.$(`S.man.push({id:'${id}', n:'Fahrt ${i}', day:iso(${-vor}), ts:iso(${-vor}) + 'T07:00:00.000Z', sec:${5400 + i % 4 * 1800}, tss:${70 + i % 5 * 15}, km:${40 + i % 4 * 12}, hm:300, np:${190 + i % 6 * 5}, hrAvg:${135 + i % 5}, m1:${400 + i}, m5:${310 - i}, m20:${265 - i % 9}, m60:240, m5L:${270 - i}, ef:${1.4 + i % 7 / 50}, dec:${3 + i % 5}})`);
    if (i < 12) a.$('mmPut')(id, {v:v(230, 1 - i / 100), o:null, s:'f'}, {day:a.$(`iso(${-vor})`), n:'Fahrt ' + i}); }
  a.$("S.hist = S.man.slice(1).map(r => ({...r, id:'h' + r.id})); S.wf = [{d:iso(-60), at:0, ftp:230, kg:76}, {d:iso(-5), at:0, ftp:250, kg:75}]; S.p.course = courseFromCP(EVS.find(e => e.cp)); wpOff(S.wk, 5); if (wpPend) wpGo(false); exeShow = null; save(); render()"); a.$(GA_PP + '; S.fold = {...(S.fold || {}), ppb:true}; save(); render()'); /* F90: Blockbilanz im Plan-Check (dort einklappbar, hier aufgeklappt), damit .pp-g im Rundgang vorkommt */ a.noErrors(); return a;
}
const GA_SEITEN = ['week', 'logbook', 'state', 'more', 'sform', 'shist', 'sperf', 'sprof', 'svo2', 'shg', 'spb', 'slog', 'pcp', 'pef', 'pdu', 'psw', 'pmor', 'overview', 'ms', 'check', 'cycle', 'event', 'ev-goal', 'ev-prof', 'ev-pace', 'ev-fuel', 'ev-saison', 'ev-subs', 'rc', 'rc-w', 'rc-m', 'rc-y', 'rides', 'plans', 'backup', 'science', 'ex', 'export', 'exp-ics', 'exp-zwo', 'exp-fit', 'settings', 'set-lang', 'set-ali', 'set-hr', 'set-wf', 'set-age', 'set-health', 'tool-tire', 'set-sq', 'set-wx', 'set-gm', 'set-priv', 'set-rz', 'set-coach'];
/* Alle Seiten samt aufgeklappten Bereichen, Fahrt im Logbuch, Tagen der Woche, Dialogen und Planungsschritten; f(Ort) nach jedem Aufbau */
/* Seite neu öffnen, ohne dass dazwischen „Heute“ rechnet (deutlich schneller als a.page) */
const gaGeh = (a, k) => { a.w.goPg('more'); if (k) a.w.goPg(k); else a.w.navGo(null); };
async function gaRundgang(a, f){
  const auf = async wo => { await f(wo); const D = [...a.w.document.querySelectorAll('#app details:not([open])')]; if (D.length) { D.forEach(d => { d.open = true; }); await f(wo + ' aufgeklappt'); } };
  a.page(null); await auf('Heute'); a.w.hsAuf(true); await auf('Startseite anpassen'); a.w.hsAuf(false);
  for (const k of GA_SEITEN) { gaGeh(a, k); eq(a.$('pg'), k, 'Seite'); await auf(k); if (k === 'sprof') { a.w.mmSet('view', 'cv'); await auf('sprof Kurve'); a.w.mmSet('view', 'net'); }
    if (k === 'ev-fuel') { for (const t of [0, 1, 2]) { a.$(`evFT = ${t}; render()`); await auf('ev-fuel Reiter ' + t); } } if (k === 'ev-pace') { a.$("efSel = 'main'; render()"); await auf('ev-pace Höhepunkt'); a.$('efSel = null'); } }
  a.$(`lbOpenRide(S.man[0].id)`); await auf('Fahrt im Logbuch');
  for (const w of [0, 1]) { a.$(`navGo('week'); goWeek(S.wk + ${w})`); for (let i = 0; i < 7; i++) { a.det(i); await auf(`Woche +${w}, Tag ${i}`); } }
  a.$("exeShow = '1-1'; render()"); await auf('Bewertung im Dialog'); a.$('exeShow = null; render()');
  a.$('navGo("week"); vaOpen(1)'); await auf('Andere Variante'); a.$('vaClose()');
  a.w.sqOpen('str', +a.$('Object.keys(strMap)[0]')); await auf('Übungssequenz'); a.w.sqStart(); await a.tick(1600); await auf('Übungssequenz läuft'); ok(a.w.document.getElementById('sqRing') || /Fertig|bereit|Bereit/i.test(a.text()), 'Sequenz läuft'); a.w.sqClose();
  a.$("edit(); S.d.ftpSrc = 'data'"); for (let s = 1; s <= 5; s++) { a.$(`S.step = ${s}; render()`); await auf('Planung ' + s); }
}


const gaProbe = '<svg viewBox="0 0 300 80"><path d="M0,0L9,9"/></svg><div class="neu1"><i style="display:block;height:6px;width:40%;background:red"></i></div><div class="neu2">' + [10, 30, 20].map(h => `<div><i style="display:block;height:${h}px;background:red"></i></div>`).join('') + '</div>';
test('Wächter: Auf allen Seiten steht jede Datengrafik in GA_REG, in GA_ALT oder mit Grund in GA_AUS; Teile und Dauer stimmen überall', async () => {
  const a = await gaVoll(), bad = new Set(), da = new Set(), S = a.$('GA_REG.map(r => r[0])'); let orte = 0;
  await gaRundgang(a, wo => { orte++; gaUnbekannt(a).forEach(u => bad.add(wo + ': ' + u)); a.$('gaR').forEach(r => { if (r.ms > 900) bad.add(`${wo}: ${r.ms} ms bei ${r.el.getAttribute('class')}`); }); S.forEach(s => { if (a.w.document.querySelector('#app ' + s.split(',').join(',#app '))) da.add(s); }); });
  if (bad.size) throw new Fail([...bad].slice(0, 40).join('\n')); ok(orte >= 130, orte + ' Ansichten'); eq(S.filter(s => !da.has(s)), ['.wb-bar'], 'Jede Zeile kommt auf den Seiten vor, bis auf die Wochenbilanz (eigene Vorlage oben)'); a.noErrors(); eq(a.$('elogRead().length'), 0);
});

test('Wächter schlägt an: unbekanntes SVG, Balken in Prozent und Säulen in px auf einer Seite und in einem Dialog', async () => {
  const a = await seasonWithRides(); a.page('slog'); eq(gaUnbekannt(a), [], 'vorher sauber'); a.w.PROBE = gaProbe;
  a.$('{ const alt = ST_PAGES.slog; ST_PAGES.slog = () => alt() + PROBE; }'); a.page('slog'); let U = gaUnbekannt(a); eq(U.length, 3, U.join('\n')); ok(/0 0 300 80/.test(U[0]) && /neu1/.test(U[1]) && /height: ?10px/.test(U[2]), U.join('\n'));
  a.page('sform'); a.w.document.getElementById('app').insertAdjacentHTML('beforeend', `<div class="exov" role="dialog"><div class="exbox">${gaProbe}</div></div>`); eq(gaUnbekannt(a).length, 3, 'auch im Dialog');
});

test('Wächter im Quelltext: jede Vorlage „<svg“ der App ist bekannt oder ein Symbol, auch wenn keine Testseite sie zeigt', async () => {
  const a = await boot(), t = await appSource(), kenn = new Set(a.$("GA_REG.map(r => r[0]).concat(GA_ALT, GA_AUS.map(r => r[0]))").join(',').match(/[.#][a-zA-Z][\w-]+/g).map(x => x.slice(1))), bad = []; let n = 0;
  /* Heute-Werte (hs-anim), Übungsfiguren, Uhr der Sequenz, Zeichen der VO2max-Legende */
  const sonst = v => /class="(hs-gsv|hg-rgs)/.test(v) || /viewBox="\$\{(vb \|\| '0 0 170 165'|exVB\(id\))\}"/.test(v) || /viewBox="0 0 100 100" style="width:100%;transform:rotate\(-90deg\)"/.test(v);
  for (const m of t.matchAll(/<svg /g)) { let k = m.index + 5, d = 0; const i0 = k; for (; k < i0 + 1200; k++) { if (t.startsWith('${', k)) { d++; k++; } else if (d && t[k] === '{') d++; else if (d && t[k] === '}') d--; else if (!d && t[k] === '>') break; } const tag = t.slice(i0, k); n++;
    const vb = (tag.match(/viewBox="0 0 (\d+) (\d+)"/) || []).slice(1).map(Number); if (vb.length && vb[0] <= 38 && vb[1] <= 28) continue; const c = (tag.match(/class="([^"]*)"/) || [])[1] || ''; if ((c.match(/[\w-]+/g) || []).some(x => kenn.has(x)) || sonst(tag)) continue; bad.push(tag.slice(0, 120)); }
  eq(bad, []); ok(n > 60, n + ' Vorlagen');
});

/* ---------- Ablauf an echten Seiten ---------- */
const gaAn = (a, q) => a.w.document.querySelector(q).getAnimations().filter(x => !x.animationName), gaWert = (a, q, k) => parseFloat(a.w.getComputedStyle(a.w.document.querySelector(q))[k]);
const gaGraf = a => { const L = a.$("GA_REG.map(r => r[0])").flatMap(s => [...a.w.document.querySelectorAll(s.split(',').map(x => '#app ' + x).join(','))]); return L.map(e => e.outerHTML.replace(/\b(vz|wk)\d+/g, '$1#')); };

test('Neuzeichnen mitten im Aufbau: kein Neustart, kein Sprung, auch bei vielen render() nicht länger als 900 ms; wartende Grafiken warten weiter', async () => {
  const a = await seasonWithRides(); a.f.style.height = '3000px'; await a.tick(40); a.page('sform'); a.$('render(); render()'); eq(gaStat(a).n, 2, 'wartet nach render()'); ok(await gaBis(a, () => gaStat(a).an === 2), 'startet trotzdem'); const t0 = performance.now(); await a.tick(250);
  const q = '.vz-ctl:not(.vz-dash)', v0 = gaWert(a, q, 'strokeDashoffset'), z0 = a.$('gaR[0].A[0].currentTime'); a.$('render()'); const v1 = gaWert(a, q, 'strokeDashoffset'), z1 = a.$('gaR[0].A[0].currentTime'); ok(v0 > 0 && v0 < 1, 'mittendrin: ' + v0); /* Die Zeitachse der Animationen läuft der Uhr bis zu ein Bild (17 ms, hier 0,04) voraus */ ok(v1 <= v0 + .04 && v0 - v1 < .25, `kein Sprung: ${v0} → ${v1}`); ok(z1 >= z0 - 17, `${z0} → ${z1}`);
  while (gaStat(a).n && performance.now() - t0 < 3000) { a.$('render()'); await a.tick(30); } const d = performance.now() - t0; ok(d >= 700 && d < 1250, `Aufbau mit vielen render(): ${Math.round(d)} ms`); eq(gaAn(a, q).length, 0); a.noErrors();
});

test('Neuzeichnen, wenn einzelne Teile schon fertig sind (Bänder, frühe Balken): sie bleiben stehen, statt zu verschwinden und noch einmal zu beginnen', async () => {
  const a = await seasonWithRides(); a.f.style.height = '3000px'; await a.tick(40); a.page('sform'); ok(await gaBis(a, () => gaStat(a).an === 2)); ok(await gaBis(a, () => a.$("gaR.some(r => r.A.some(x => x.playState === 'finished'))")), 'erste Teile fertig'); await a.tick(60);
  const stand = () => a.$("gaR.flatMap(r => r.A.map(x => x.currentTime))"), v = stand(); a.$('render()'); const n = stand(); eq(n.length, v.length, 'noch im Aufbau'); eq(n.filter((t, i) => t < v[i] - 17).length, 0, `zurückgesprungene Teile von ${n.length}`); a.noErrors();
});

test('Fertig bleibt fertig: auf jeder Seite spielt render() auch mit neuen Daten nicht erneut, Verlassen und Zurück spielt wieder', async () => {
  const a = await gaVoll(), bad = []; let n = 0;
  a.page('more'); for (const k of [null, ...GA_SEITEN]) { gaGeh(a, k); const m = gaStat(a).n; if (!m) continue; n++; a.$('gaFertig(); render()'); if (gaStat(a).n) bad.push(`${k}: render() spielt ${gaStat(a).n}`);
    a.$("S.man[3].tss += 60; S.man[3].sec += 1800; S.wf[1].ftp += 2; vo2Add(vo2Make('L', iso(-2), 54, {weight:75}, {id:'l' + Math.random(), src:'manual', valid:true})); if (S.hg.d[iso(-1)]) S.hg.d[iso(-1)].st = 9999; save(); render()"); if (gaStat(a).n) bad.push(`${k}: neue Daten: ${a.$("gaR.map(r => r.el.getAttribute('class'))")}`);
    gaGeh(a, k); if (gaStat(a).n !== m) bad.push(`${k}: Rückkehr ${gaStat(a).n} statt ${m}`); }
  eq(bad, []); ok(n >= 12, n + ' Seiten mit Grafiken'); a.noErrors();
});

test('Umschalter spielen neu: Zeitraum der Formkurve, Netz und Kurve, Watt und W/kg, Gesundheit 7/30/90 Tage; derselbe Wert noch einmal nicht', async () => {
  const a = await gaVoll(); const nach = js => { a.$('gaFertig()'); a.$(js); return gaStat(a).n; };
  a.page('sform'); const r0 = a.$('vzRng()'); ok(nach("vzSet('rng', 'season')") >= 1, 'ganze Saison'); eq(nach("vzSet('rng', 'season')"), 0, 'gleicher Zeitraum'); ok(nach(`vzSet('rng', '${r0}')`) >= 1, 'zurück auf ' + r0);
  a.page('sprof'); ok(nach("mmSet('view', 'cv')") >= 1, 'Kurve'); ok(nach("mmSet('unit', 'kg')") >= 1, 'W/kg'); ok(nach("mmSet('per', 'all')") >= 1, 'Zeitraum'); eq(nach("mmSet('per', 'all')"), 0);
  a.page('shg'); const h = a.$('hgRng'); ok(nach(`hgRng = ${h === 90 ? 7 : 90}; render()`) >= 3, 'Gesundheit'); eq(nach('render()'), 0); a.noErrors();
});

test('Dialog öffnen lässt die Seite dahinter stehen: nur die Grafiken im Dialog bauen sich auf, Schließen spielt nichts', async () => {
  const a = await gaVoll(), dia = () => a.$("gaR.map(r => !!r.el.closest('[role=dialog]'))"); a.f.style.height = '4000px'; await a.tick(40); a.$('navGo("week")'); a.det(1); ok(gaStat(a).n > 0, 'Seite hat Grafiken'); a.$('gaFertig()');
  a.$('vaOpen(1)'); eq([...new Set(dia())], [true], 'Varianten: nur im Dialog'); a.$('gaFertig(); vaClose()'); eq(gaStat(a).n, 0, 'nach dem Schließen'); a.$('vaOpen(1)'); ok(dia().length > 0 && dia().every(Boolean), 'erneut geöffnet: spielt wieder'); a.$('vaClose()');
  a.$("exeShow = '1-1'; render()"); ok(dia().length > 0 && dia().every(Boolean), 'Bewertung'); a.$('gaFertig(); exeShow = null; render()'); eq(gaStat(a).n, 0);
  /* mitten im Aufbau geöffnet: Seite läuft weiter statt neu zu beginnen */
  a.page('sform'); ok(await gaBis(a, () => gaStat(a).an >= 1)); await a.tick(200); a.$('vaOpen(1)'); const v = a.$("gaR.filter(r => r.el.matches('.vz-main')).map(r => r.A[0].currentTime)"); ok(v.length === 1 && v[0] >= 180, 'läuft weiter bei ' + v); a.noErrors();
});

test('Auf jeder Seite: Texte und aria sofort vollständig, Endbild jeder Grafik gleich dem mit „Bewegung reduzieren“; dort läuft nichts', async () => {
  const a = await gaVoll(), bad = [], aria = () => [...a.w.document.querySelectorAll('#app [aria-label],#app title,#app .sr-only')].map(e => e.getAttribute('aria-label') || e.textContent), ohne = new Set(); let n = 0;
  for (const en of [false, true]) { if (en) await a.en(); for (const k of GA_SEITEN) {
    if (ohne.has(k)) continue; gaRuhig(a, false); gaGeh(a, k); if (!gaStat(a).n) { ohne.add(k); continue; } gaRuhig(a, true); gaGeh(a, k); if (gaStat(a).n || a.w.document.getAnimations().some(x => !x.animationName && x.playState !== 'finished' && x.effect.target.closest('#app') && x.effect.target.closest(a.$("GA_REG.map(r => r[0])").join(',')))) bad.push(k + ': bewegt sich trotz „Bewegung reduzieren“'); const g0 = gaGraf(a), t0 = a.voll(), r0 = aria();
    gaRuhig(a, false); gaGeh(a, k); ok(gaStat(a).n, k); n++; if (a.voll() !== t0) bad.push(k + ': Text'); if (JSON.stringify(aria()) !== JSON.stringify(r0)) bad.push(k + ': aria'); a.$('gaFertig()'); const g1 = gaGraf(a); g1.forEach((h, i) => { if (h !== g0[i]) bad.push(`${k}: Endbild ${i}: ${firstDiff(h, g0[i] || '')}`); }); } }
  eq(bad.slice(0, 5), []); ok(n >= 24, n + ' Seiten'); a.noErrors();
});

test('„Bewegung reduzieren“ mitten im Aufbau: nächstes render() zeigt das Endbild; im CSS läuft auch keine alte hg-zeich-Regel mehr', async () => {
  const a = await gaVoll(); a.f.style.height = '6000px'; await a.tick(40); a.page('shg'); a.w.document.querySelectorAll('#app details').forEach(d => { d.open = true; }); ok(await gaBis(a, () => gaStat(a).an >= 3), 'Gesundheit läuft'); ok(gaAn(a, '.hg-ch .hg-ln').length === 1); gaRuhig(a, true); a.$('render()'); eq(gaStat(a).n, 0); eq(a.w.document.getAnimations().filter(x => x.effect.target.closest('.hg-ch')).length, 0, 'keine Bewegung in den Verläufen');
  const L = a.w.document.querySelector('.hg-ch .hg-ln'), s = a.w.getComputedStyle(L); eq([s.strokeDashoffset, s.opacity], ['0px', '1'], 'Linie steht vollständig da'); ok(!/hg-zeich/.test([...a.w.document.styleSheets].flatMap(x => [...x.cssRules]).map(r => r.cssText).join(' ')) && !a.w.document.querySelector('.hg-zeich'), 'alte Klasse ist weg'); a.noErrors();
});

test('Der Beobachter meldet sich nie: Grafik ist erst verdeckt, nach 1,5 s vollständig; ohne Beobachter sofort', async () => {
  const a = await gaVoll(); a.$('window.IntersectionObserver = class { observe(){} unobserve(){} disconnect(){} }'); a.page('shist'); ok(gaStat(a).warten >= 2); near(gaWert(a, '.ga-ftp .ftpl', 'strokeDashoffset'), 1.05, .001, 'wartet am Anfang'); await a.tick(1000); ok(gaStat(a).n > 0, 'wartet noch'); await a.tick(700); eq(gaStat(a).n, 0); near(gaWert(a, '.ga-ftp .ftpl', 'strokeDashoffset'), 0, .001, 'vollständig'); eq(a.w.getComputedStyle(a.w.document.querySelector('.ga-vol .bp,.ga-vol .bd')).transform, 'none');
  a.$('window.IntersectionObserver = undefined'); a.page('shg'); eq(gaStat(a).n, 0, 'ohne Beobachter'); near(gaWert(a, '.hg-ch .hg-ln', 'strokeDashoffset'), 0, .001); a.noErrors();
});

test('iPhone-Größe 375 × 667: Jede Grafik startet beim Hinscrollen, keine bleibt verdeckt', async () => {
  const a = await gaVoll(), bad = []; let n = 0; a.f.style.width = '375px'; a.f.style.height = '667px'; await a.tick(40);
  for (const k of ['week', 'state', 'logbook', 'sform', 'shist', 'sperf', 'sprof', 'svo2', 'shg', 'overview', 'cycle', 'ms', 'ev-goal', 'ev-prof', 'ev-saison', 'rc-m', 'rc-y']) { a.page(k); if (k === 'week') a.det(1);
    a.w.document.querySelectorAll('#app details').forEach(d => { d.open = true; }); for (const r of a.$('gaR.slice()')) { if (!r.el.isConnected || !r.el.getClientRects().length) continue; n++; r.el.scrollIntoView({block:'center', behavior:'instant'}); if (!(await gaBis(a, () => r.z.t !== null, 1200))) bad.push(`${k}: ${r.el.getAttribute('class')}`); } }
  eq(bad, []); ok(n >= 40, n + ' Grafiken'); a.f.style.width = ''; a.noErrors();
});

test('Ohne Leistungsmesser, frischer Plan ohne Fahrten und alte Sicherung ohne neue Felder: alle Seiten ohne Fehler, danach alles vollständig', async () => {
  for (const alt of [false, true]) { const a = await boot(alt ? {store:(await seasonWithRides()).store()} : {}); if (!alt) makePlan(a, {...SEAS.d, noPwr:true, ftpSrc:'nopwr', lthr:165}, SEAS.subs); else a.$('delete S.wf; delete S.hg; delete S.vo2; delete S.vzRng; delete S.hs; save(); render()');
    for (const k of [null, ...GA_SEITEN]) { a.page(k); a.$('gaFertig()'); if (a.w.document.querySelector('#app .ga-x,#app .ga-y,#app .ga-u,#app .ga-m')) throw new Fail(k + ': Rest'); eq(gaUnbekannt(a), [], String(k)); } a.noErrors(); eq(a.$('elogRead().length'), 0); }
});

/* ---------- Grafiken, die bisher keinen eigenen Test hatten (Nummern: Inventar) ---------- */
test('Nr. 7 Entkopplung auf „Heute“: Stiele wachsen von der Nulllinie, negative nach unten, samt Punkten höchstens 1800 ms; ruhig ohne Bewegung', async () => {
  const a = await awApp(), D = a.w.document; awEf(a, [2, 2, 2, 1.9], [28, 21, 14, 7], [6, 9, -4, 7]); awWg(a, [{k:'pef', f:'a', g:4}, 'wo']); a.$('navGo("more"); navGo(null)'); const E = [...D.querySelectorAll('.hs-eks')]; eq(E.length, 4);
  E.forEach(e => { const s = a.w.getComputedStyle(e), [ox, oy] = s.transformOrigin.split(' ').map(parseFloat), h = e.getBBox().height; eq(s.animationName, 'hsGrow'); eq(s.transformBox, 'fill-box'); near(oy, e.classList.contains('hs-ekn') ? 0 : h, .1, 'Fixpunkt Nulllinie'); const t = e.getAnimations()[0].effect.getComputedTiming(); ok(t.endTime <= 1800, t.endTime + ' ms'); });
  eq(E.filter(e => e.classList.contains('hs-ekn')).length, 1, 'eine negative Fahrt'); await a.tick(1900); a.$('render()'); [...D.querySelectorAll('.hs-eks')].forEach(e => { eq(e.getAnimations().length, 0, 'fertig'); eq(a.w.getComputedStyle(e).transform, 'none'); });
  const R0 = [...D.styleSheets].flatMap(s => [...s.cssRules]).filter(r => /\.hs-eks[^{]*\{[^}]*animation/.test(r.cssText)); ok(R0.length && R0.every(r => r.media && /prefers-reduced-motion: ?no-preference/.test(r.media.mediaText)), 'nur ohne „Bewegung reduzieren“'); a.noErrors();
});

test('Nr. 11 VO2max: Trend wird gezeichnet; Garmin-Linie und gestrichelter 5-Minuten-Trend werden eingeblendet und behalten ihre Strichelung', async () => {
  const a = await gaApp(); a.$("vo2Add(vo2Make('F', iso(-60), 48, {weight:75}, {id:'f1', src:'manual', valid:true})); vo2Add(vo2Make('F', iso(-3), 50, {weight:75}, {id:'f2', src:'manual', valid:true})); for (let i = 0; i < 40; i++) S.hg.d[iso(-i)] = {...(S.hg.d[iso(-i)] || {}), vo:50 + i % 3}; save()"); a.page('svo2'); const D = a.w.document;
  const nur = q => { const p = D.querySelector('.v2-ch ' + q); ok(p, q + ' vorhanden'); const A = p.getAnimations(), t = A[0].effect.getTiming(); eq(A.length, 1); eq(A[0].effect.getKeyframes().some(k => 'strokeDasharray' in k), false, q + ': Strichelung bleibt'); eq(p.hasAttribute('pathLength'), false); eq(a.w.getComputedStyle(p).opacity, '0', 'anfangs verdeckt'); ok(t.delay + t.duration <= 900); return p; };
  const g = nur('path.v2-GAl'), d0 = a.w.getComputedStyle(g).strokeDasharray, f = nur('path.v2-F.v2-tr'); ok(/\d/.test(a.w.getComputedStyle(f).strokeDasharray), 'gestrichelt'); a.$('gaFertig()'); eq(a.w.getComputedStyle(g).strokeDasharray, d0); ok(+a.w.getComputedStyle(f).opacity > .5, 'danach sichtbar');
  a.$("S.vo2.t = (S.vo2.t || []).filter(e => !/^f/.test(e.id)); save()"); a.page('more'); a.page('svo2'); a.noErrors();
});

test('Nr. 56 „Gehören diese Fahrten zusammen?“: echte Karte der Woche mit zwei Verläufen, beide werden eingeblendet', async () => {
  const a = await mfBoot(); mfImp(a, RIDE_A(), 'Anfahrt'); mfImp(a, RIDE_B(), 'Training'); a.$("mfAfterImport(['2026-11-10']); save(); navGo('week')"); a.det(1); const L = [...a.w.document.querySelectorAll('.ga-mf')]; eq(L.length, 2, 'Verläufe'); ok(/Gehören diese Fahrten zusammen/.test(a.text()));
  eq(a.$("gaR.filter(r => r.el.matches('.ga-mf')).length"), 2, 'beide im Aufbau'); L.forEach(s => { const p = s.querySelector('path'); ok(p.getAttribute('d').length > 50); eq(p.getAnimations().length, 1); eq(p.hasAttribute('pathLength'), false, 'non-scaling-stroke: nur einblenden'); eq(a.w.getComputedStyle(p).opacity, '0'); }); a.$('gaFertig()'); L.forEach(s => eq(a.w.getComputedStyle(s.querySelector('path')).opacity, '1')); a.noErrors();
});

test('Nr. 66 Stunden der letzten 12 Wochen: echte Fahrtanalyse der Planung, alle Balken wachsen nach oben', async () => {
  const a = await gaVoll(); a.$("edit(); S.d.ftpSrc = 'data'; S.step = 2; render()"); const g = a.w.document.querySelector('.ga-h'); ok(g, 'Analyse mit Balken'); const B = [...g.querySelectorAll(':scope>div>div')]; eq(B.length, 12);
  B.forEach((b, i) => { ok(b.classList.contains('ga-y')); eq(b.getAnimations().length, 1); const s = a.w.getComputedStyle(b); near(parseFloat(s.transformOrigin.split(' ')[1]), parseFloat(b.style.height), .1, 'Fixpunkt unten'); eq(s.transform, 'matrix(1, 0, 0, 0, 0, 0)', 'Balken ' + i); }); a.$('gaFertig()'); B.forEach(b => eq(a.w.getComputedStyle(b).transform, 'none')); a.noErrors();
});

test('Nr. 68 Fortschritt der Planung: der Balken baut sich höchstens einmal auf, ein neuer Schritt beginnt nicht von vorn', async () => {
  for (const mode of ['full', 'light']) { const a = await boot(); a.$(`S = load(true); Object.assign(S.d, {mode:'${mode}', goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'}); S.step = 1; render()`); const n = () => a.$("gaR.filter(r => r.el.matches('.ga-b.mb-6')).length"), w = () => parseFloat(a.w.document.querySelector('#app .ga-b.mb-6>div').style.width);
    eq(n(), 1, 'beim Öffnen'); a.$('gaFertig()'); let v = w(); for (let s = 2; s <= 4; s++) { a.$(`S.step = ${s}; render()`); eq(n(), 0, `${mode}, Schritt ${s}`); ok(w() > v, 'Balken wächst mit'); v = w(); eq(a.w.document.querySelector('#app .ga-b.mb-6>div').getAnimations().length, 0); } a.$('S.step = 3; render()'); eq(n(), 0, 'zurück'); a.noErrors(); }
});

test('Der Hinweis in „Wusstest du schon?“ ist auf Englisch vollständig übersetzt', async () => {
  const a = await boot(); makePlan(a, SEAS.d, []); await a.en(); const t = a.$("trTxt(DYK.find(d => d[0] === 'ga')[1])");
  ok(/This is off when .Reduce motion. is on/.test(t), t); ok(!/Das ruht|Tippst|Grafiken/.test(t), t); a.noErrors();
});
