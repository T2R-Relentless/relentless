/* Planerstellung und Darstellung: Vergleich mit gespeicherten Ständen (Snapshots).
   Für jedes Szenario werden Phasen, alle Wochen des Plans und der Text jeder Seite festgehalten. Ändert sich etwas
   ungewollt (z. B. beim Umbau des Codes), schlägt der Test fehl und zeigt die erste Abweichung. Gewollte Änderungen:
   „Vergleichsstände neu schreiben“ und den Unterschied mit git diff prüfen. */
R.file = 'plan';

const PAGES = ['week', 'logbook', 'more', 'overview', 'state', 'check', 'event', 'ev-goal', 'ev-prof', 'ev-subs', 'ev-pace', 'ev-fuel',
  'ev-saison', 'rides', 'ms', 'sform', 'spb', 'sperf', 'pcp', 'pdu', 'pef', 'pmor', 'psw', 'shist', 'slog', 'rc', 'rc-w', 'rc-m', 'rc-y',
  'settings', 'set-ali', 'set-hr', 'set-wf', 'set-wx', 'set-sq', 'set-gm', 'set-lang', 'plans', 'backup', 'export', 'ex', 'science', 'cycle', 'tool-tire'];

const SCEN = [
  {id:'event-basis', d:{goal:'event', eventName:'Testrennen', eventDate:'2027-03-20', ftp:250, hours:8}},
  {id:'event-saison', d:{goal:'event', eventName:'Hauptrennen', eventDate:'2027-07-10', season:true, ftp:280, hours:10, dist:180, hm:2500, weight:70},
    subs:[{name:'Frühjahrsklassiker', date:'2027-04-18', prio:'A', dist:150, hm:1800}, {name:'Bergzeitfahren', date:'2027-05-30', prio:'B', dist:30, hm:900}, {name:'Kriterium', date:'2027-06-12', prio:'C', dist:50}]},
  {id:'ftp-pendeln-kraft', d:{goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-02-28', hours:7, commuter:true, commute:[true, false, true, false, false, false, false], commuteMin:30, strN:2}},
  {id:'fitness-tage', d:{goal:'fitness', ffocus:'health', endDate:'2027-02-03', sex:'f', perDay:true, avail:[false, true, false, true, false, true, true], dayMin:[60, 60, 60, 75, 60, 120, 90], longDay:5}},
  {id:'start-spaeter-schnell', d:{goal:'event', eventName:'Frühjahrsrennen', eventDate:'2027-05-01', startDate:'2026-12-07', ftp:240, hours:6, mode:'light'}}
];

function planData(a){
  const p = a.$('S.p'), ph = a.$('phases')(p), last = ph[ph.length - 1].to, gw = a.$('genWeek'), tss = a.$('tss');
  const weeks = []; for (let w = 1; w <= last; w++) weeks.push(gw(p, w).map(x => [x.t, x.m, x.n, x.hi ?? null, x.m ? tss(x) : 0]));
  return {name:a.$('planName(S.p)'), start:p.start, startDate:p.startDate, wk:a.$('S.wk'), hours:p.hours, ftp:p.ftp,
    phases:ph.map(x => [x.key, x.name, x.from, x.to]), weeks};
}

for (const sc of SCEN) {
  test(`Szenario ${sc.id}: Plan`, async () => {
    const a = await boot(); makePlan(a, sc.d, sc.subs);
    await snap('plan-' + sc.id, 'plan', planData(a));
  });
  test(`Szenario ${sc.id}: alle Seiten`, async () => {
    const a = await boot(); makePlan(a, sc.d, sc.subs);
    await snap('plan-' + sc.id, 'seite-start', a.page(null));
    for (const k of PAGES) await snap('plan-' + sc.id, 'seite-' + k, a.page(k));
    /* Woche mit aufgeklapptem Tag (Tageskarte mit allen Knöpfen) */
    a.page('week'); const d = a.$('S.plan').findIndex(x => x.m > 0); a.w.tog(d); await snap('plan-' + sc.id, 'woche-tag-offen', a.text());
    a.noErrors('Beim Aufrufen der Seiten');
  });
  test(`Szenario ${sc.id}: Startseite und Woche auf Englisch`, async () => {
    const a = await boot(); makePlan(a, sc.d, sc.subs); await a.en();
    await snap('plan-' + sc.id, 'en-start', a.page(null)); await snap('plan-' + sc.id, 'en-week', a.page('week'));
    a.noErrors();
  });
}

test('Planung Schritt für Schritt (Detail) ohne Fehler', async () => {
  const a = await boot(), seen = [];
  a.$("S.d.mode = 'full'; render();");
  for (let i = 0; i < 12 && a.$('S.step') !== 0; i++) {
    seen.push(a.$('S.step'));
    const b = [...a.w.document.querySelectorAll('button')].find(x => /^(Weiter|Plan erstellen)/.test(x.textContent.trim()));
    if (!b) break; b.click();
  }
  a.noErrors('In der Planung');
  await snap('plan-ablauf', 'schritte', {seen, fertig:a.$('S.step') === 0});
});

test('Wochenwechsel: Plan rückt weiter, Vorwoche wird archiviert', async () => {
  const a = await boot(); makePlan(a, SCEN[0].d);
  eq(a.$('S.wk'), 1, 'Startwoche');
  a.setNow(at(2026, 11, 25)); a.w.render();
  eq(a.$('S.wk'), 3, 'zwei Wochen später'); eq(a.$('S.prevPlan && S.prevPlan.w'), 1, 'letzte gesehene Woche archiviert');
  a.noErrors(); await snap('plan-ablauf', 'woche-3-start', a.page(null));
});

test('Saisonende: Übergangsphase wird angezeigt', async () => {
  const a = await boot(); makePlan(a, SCEN[0].d);
  a.setNow(at(2027, 3, 25)); a.w.render(); a.noErrors();
  ok(/Saison geschafft/.test(a.page(null)), 'Text zum Saisonende');
});

test('Kommende Woche: gespeicherte Verschiebung gilt nur für den aktiven Plan (B4)', async () => {
  const a = await boot(); makePlan(a, SCEN[0].d); const w = a.$('S.wk') + 2, P0 = a.$('genWeek(S.p, ' + w + ')');
  const i = P0.findIndex(x => x.m > 0), j = P0.findIndex((x, k) => k !== i && x.m > 0); ok(i >= 0 && j >= 0, 'zwei Einheiten');
  a.$(`woAdd(${w}, {op:'mv', i:${i}, j:${j}, mode:'swap'})`);
  const P = a.$(`genWeek(S.p, ${w})`), B = a.$(`genWeek(S.p, ${w}, true)`), C = a.$(`genWeek({...S.p}, ${w})`);
  eq([P[i].n, P[j].n], [P0[j].n, P0[i].n], 'getauscht im aktiven Plan'); ok(P[i].moved && P[j].moved, 'als verschoben markiert');
  eq(B.map(x => x.n), P0.map(x => x.n), 'Statistik-Lauf (base) unverändert'); eq(C.map(x => x.n), P0.map(x => x.n), 'Kopie des Plans unverändert');
  a.noErrors();
});

test('Zeitbudget nach Jahreszeit greift je Monat, auch für Statistik-Läufe (Punkt 7)', async () => {
  const a = await boot(); makePlan(a, {...SCEN[0].d, eventDate:'2027-07-10'});
  a.$("const tb = tbInit(S.p); tb.on = true; tb.prof.w.h = 4; tb.prof.s.h = 12; S.p.tb = tb;");
  const tot = P => P.reduce((q, x) => q + (x.m || 0), 0), wOf = d => a.$(`Math.floor((new Date('${d}T12:00:00') - new Date(S.p.start + 'T12:00:00')) / 6048e5) + 1`);
  const win = wOf('2027-01-13'), sum = wOf('2027-05-12');
  const tw = tot(a.$(`genWeek(S.p, ${win})`)), ts = tot(a.$(`genWeek(S.p, ${sum})`));
  ok(tw <= 4 * 60 + 30, `Winterwoche im 4-Std.-Budget (${tw} Min.)`); ok(ts > tw + 120, `Sommerwoche deutlich länger (${ts} gegen ${tw} Min.)`);
  eq(tot(a.$(`genWeek(S.p, ${win}, true)`)), tw, 'Statistik-Lauf nutzt dasselbe Budget');
  await snap('plan-ablauf', 'zeitbudget', {winter:tw, sommer:ts}); a.noErrors();
});

test('Einheit erledigt markieren und wieder zurück', async () => {
  const a = await boot(); makePlan(a, SCEN[0].d); const i = a.$('todayIdx()');
  a.w.tick(i); eq(!!a.$('S.done')[i], true); a.w.tick(i); eq(!!a.$('S.done')[i], false); a.noErrors();
});

/* Long Ride und Pendeln (Fehlerkorrektur, Fachregeln R1 bis R5, R10, R12): Weg 55 Min., Pendeltag 1:50 */
const lrcDat = d => ({goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:8, commuter:true, commute:[true, false, false, true, false, false, false], commuteMin:55, ...d});
const lrcSum = P => P.reduce((q, x) => q + (x.m || 0), 0), lrcLong = P => P.find(x => x.t === 'long');
const lrcOff = (a, f) => { const k = a.w.lrcRaise; a.w.lrcRaise = () => ({up:0, g:0, ds:0}); try { return f(); } finally { a.w.lrcRaise = k; } };
test('Long Ride und Pendeln: in Belastungswochen mindestens 2 × Weg + 15 Min., Wochensumme bleibt', async () => {
  const a = await boot(); makePlan(a, lrcDat({})); let n = 0;
  for (let w = 1; w <= 9; w++) {
    if (a.$(`recWk(S.p, ${w})`)) continue;
    const P = a.$(`genWeek(S.p, ${w})`), P0 = lrcOff(a, () => a.$(`genWeek(S.p, ${w})`)), L = lrcLong(P), L0 = lrcLong(P0);
    ok(P.some(x => x.t === 'com' && x.m === 110), `Woche ${w}: Pendeltag 1:50`);
    ok(L && L.m >= 125, `Woche ${w}: Long Ride ${L && L.m} Min. mindestens 2 × 55 + 15`); ok(L.m - L0.m <= 30, `Woche ${w}: höchstens +30 Min.`);
    ok(lrcSum(P) <= lrcSum(P0) + 5, `Woche ${w}: Wochensumme ${lrcSum(P)} statt ${lrcSum(P0)}`);
    if (L.m > L0.m) { n++; ok(/Etwas länger, damit dein Long Ride die längste Fahrt der Woche bleibt\./.test(L.tip), `Woche ${w}: Hinweis am Long Ride`); ok(P.filter(x => x.t === 'base').every(x => x.m >= 45), 'Grundlage nicht unter 45 Min.'); eq(P.filter(x => x.m > 0).length, P0.filter(x => x.m > 0).length, `Woche ${w}: keine Fahrt gestrichen`); }
  }
  ok(n >= 3, 'in mehreren Wochen angehoben (' + n + ')'); a.noErrors();
});
test('Long Ride und Pendeln: Erholungswoche unverändert, Hinweis am Pendeltag', async () => {
  const a = await boot(); makePlan(a, lrcDat({})); const w = [1, 2, 3, 4, 5, 6, 7, 8].find(q => a.$(`recWk(S.p, ${q})`)); ok(w, 'Erholungswoche gefunden');
  const P = a.$(`genWeek(S.p, ${w})`), P0 = lrcOff(a, () => a.$(`genWeek(S.p, ${w})`));
  eq(P.map(x => [x.t, x.m, x.n]), P0.map(x => [x.t, x.m, x.n]), 'Einheiten wie bisher'); const c = P.find(x => x.t === 'com');
  ok(lrcLong(P).m <= c.m, 'Long Ride nicht länger als der Pendeltag'); ok(/Hin- und Rückweg zählen als zwei getrennte Fahrten und ersetzen keinen Long Ride\./.test(c.tip), 'Hinweis am Pendeltag');
  ok(!/Etwas länger/.test(lrcLong(P).tip), 'kein Hinweis am Long Ride');
  await a.w.i18nLoad(); const L1 = lrcLong(a.$('genWeek(S.p, 2)')); for (const t of ['Tipp: ' + c.tip, 'Tipp: ' + L1.tip, L1.st]) ok(!/[äöüß]|Fahrt|zählen/.test(a.w.trText(t)), 'Englisch: ' + a.w.trText(t)); a.noErrors();
});
test('Long Ride und Pendeln: sanfter Einstieg und Tageszeit haben Vorrang', async () => {
  const a = await boot(); makePlan(a, lrcDat({})); a.$("S.p.sanft = 1; S.p.lvl = 'new'");
  const lim = a.$('snLongLim(S.p, 1)'); ok(lim > 0 && lim < 125, 'Grenze im sanften Einstieg ' + lim); ok(lrcLong(a.$('genWeek(S.p, 1)')).m <= lim, 'Long Ride in Woche 1 höchstens ' + lim);
  const b = await boot(); makePlan(b, lrcDat({perDay:true, avail:[true, false, true, true, false, true, true], dayMin:[110, 0, 60, 110, 0, 115, 90], longDay:5}));
  b.$('S.p.commuteMin = 55'); for (let w = 2; w <= 3; w++) { const L = lrcLong(b.$(`genWeek(S.p, ${w})`)); ok(L && L.m <= 115, `Woche ${w}: Tageszeit 115 Min. gilt (${L && L.m})`); }
  a.noErrors(); b.noErrors();
});
test('Long Ride und Pendeln: Umweg an Pendeltagen höchstens bis Long Ride − 15 Min. (R5)', async () => {
  const a = await boot(); makePlan(a, {goal:'fitness', ffocus:'health', endDate:'2027-03-03', perDay:true, avail:[false, true, false, true, false, true, true], dayMin:[60, 200, 60, 75, 60, 120, 90], longDay:5, commuter:true, commute:[false, true, false, false, false, false, false]});
  a.$('S.p.commuteMin = 40'); let n = 0;
  for (let w = 1; w <= 9; w++) { const P = a.$(`genWeek(S.p, ${w})`), L = lrcLong(P); P.forEach(x => { if (x.n === 'Pendeln mit Umweg') { n++; ok(L && x.m <= L.m - 15, `Woche ${w}: Umweg ${x.m} Min. bei Long Ride ${L && L.m}`); } }); }
  ok(n >= 3, 'Umweg bleibt, wo er passt (' + n + ')');
  a.$('S.p.commuteMin = 55'); for (let w = 2; w <= 3; w++) { const P = a.$(`genWeek(S.p, ${w})`); ok(!P.some(x => x.n === 'Pendeln mit Umweg'), `Woche ${w}: 2 × Weg zu lang, kein Umweg`); }
  a.noErrors();
});
test('Long Ride und Pendeln: Wochenziel gilt (7,5 Std., Woche 1 und Testwoche), Hinweis auch an verteilten Einheiten, Umweg nach dem letzten Schritt', async () => {
  const a = await boot(); makePlan(a, lrcDat({hours:7.5})); const tw = a.$('testWeeks(S.p)').find(w => !a.$(`recWk(S.p, ${w})`));
  for (const w of [1, tw]) { const P = a.$(`genWeek(S.p, ${w})`), P0 = lrcOff(a, () => a.$(`genWeek(S.p, ${w})`)), tg = a.$(`S.p.hours * 60 * rampOf(S.p, ${w})`);
    ok(lrcSum(P) <= Math.max(tg, lrcSum(P0)) + 30, `Woche ${w}: ${lrcSum(P)} Min. bei Wochenziel ${Math.round(tg)} (vorher ${lrcSum(P0)})`); }
  const R = a.$("lrcWeek([{...D('long', 'Long Ride', 100, 56, 75, '', '', 't')}, {...D('sst', 'Sweet Spot', 105, 88, 94, '', '', 's'), parts:[{m:55}, {m:50}]}, lrcDetour(comSes(S.p, 3), 30), REST, REST, REST, REST], {...S.p, longDay:0}, null)");
  ok(/zwei getrennte Fahrten/.test(R[1].tip), 'verteilte Einheit ≥ Long Ride: Hinweis'); ok(!/getrennte/.test(R[0].tip), 'nicht am Long Ride');
  eq([R[2].n, R[2].m], ['Pendeln mit dem Rad', 110], 'Umweg entfällt, wenn der Long Ride kürzer ist'); a.noErrors();
});
test('Long Ride und Pendeln: Nutzerprofil Event 7 Std., Pendeln Do und Fr (55 Min.), Long Ride So, Kraft Mi, Stabilität (Variante C)', async () => {
  const a = await boot(); makePlan(a, {goal:'event', eventName:'Radmarathon', eventDate:'2027-06-20', dist:150, hm:2000, ftp:250, weight:75, hours:7, commuter:true, commute:[false, false, false, true, true, false, false], commuteMin:55, longDay:6, strN:1, strDays:[false, false, true, false, false, false, false], mobN:1});
  let n = 0;
  for (let w = 1; w <= 8; w++) {
    const P = a.$(`genWeek(S.p, ${w})`), P0 = lrcOff(a, () => a.$(`genWeek(S.p, ${w})`)), L = lrcLong(P), tg = a.$(`S.p.hours * 60 * rampOf(S.p, ${w})`);
    eq(P.filter(x => x.t === 'com').map(x => x.m), [110, 110], `Woche ${w}: Pendeln bleibt`); eq(P.filter(x => HARD_T.includes(x.t)).map(x => [x.t, x.m]), P0.filter(x => HARD_T.includes(x.t)).map(x => [x.t, x.m]), `Woche ${w}: harte Einheiten bleiben`);
    ok(lrcSum(P) <= Math.max(tg, lrcSum(P0)) + 30, `Woche ${w}: Wochensumme ${lrcSum(P)} (vorher ${lrcSum(P0)}, Ziel ${Math.round(tg)})`);
    if (a.$(`recWk(S.p, ${w})`)) { eq(L.m, lrcLong(P0).m, `Woche ${w}: Erholungswoche unverändert`); continue; }
    ok(L.m >= Math.min(135, a.$('capOf(S.p, 6)')), `Woche ${w}: Long Ride ${L.m} Min. mindestens 2 × 55 + 15`); n++;
  }
  ok(n >= 5, 'Belastungswochen geprüft'); a.noErrors();
});
const HARD_T = ['sst', 'thr', 'vo2', 'test'];
test('Long Ride und Pendeln: ohne Anhebung wird die Woche nicht länger (4 Std., 30 Min. Weg)', async () => {
  const a = await boot(); makePlan(a, {goal:'event', eventName:'RM', eventDate:'2027-06-20', dist:150, hm:2000, ftp:230, weight:75, hours:4, commuter:true, commute:[false, true, false, true, true, false, false], commuteMin:30, longDay:5});
  for (let w = 1; w <= 12; w++) { const P = a.$(`genWeek(S.p, ${w})`), P0 = lrcOff(a, () => a.$(`genWeek(S.p, ${w})`)), L = lrcLong(P), L0 = lrcLong(P0);
    if (!(L && L0 && L.m > L0.m)) eq(lrcSum(P), lrcSum(P0), `Woche ${w}: Wochensumme ohne Anhebung gleich`);
    else ok(lrcSum(P) <= Math.max(240, lrcSum(P0)) + 30 && L.m >= 75, `Woche ${w}: angehoben auf ${L.m}, Summe ${lrcSum(P)}`); }
  a.noErrors();
});

/* ---------- V300: Planung – Zielzeit ohne Strecke, Bedienbarkeit, Kontrast ---------- */
async function obApp(d, step){ const a = await boot(); a.f.style.width = '375px'; a.$(`S = load(true); S.d = Object.assign(S.d, ${JSON.stringify({goal:'event', mode:'full', eventName:'Mein Rennen', eventDate:'2027-07-10', ...d})}); S.step = ${step}; render()`); return a; }
const obStep = (a, n) => { a.$(`S.step = ${n}; render()`); return a; };
const obH = e => { const r = e.getBoundingClientRect(); return {w:r.width, h:r.height}; };
const obSum = (a, txt) => { const s = [...a.w.document.querySelectorAll('summary')].find(x => x.textContent.trim() === txt); ok(s, `Aufklappzeile „${txt}“`); for (let p = s.parentElement.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; return s; };
const OB_TRAG = /Trag in Schritt 4 Distanz und Höhenmeter ein, dann schlägt die App eine realistische Zielzeit vor\./, OB_STAND = /Mit deinem Stand und deiner Zeit schlägt die App ein realistisches Ziel vor\./;
const obLum = s => { const c = s.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const obCon = (x, y) => { const p = obLum(x), q = obLum(y); return (Math.max(p, q) + .05) / (Math.min(p, q) + .05); };

test('V300 Zielzeit ohne Strecke: ein Satz und Knopf zu Schritt 4, Eingaben bleiben (auch ohne Leistungsmesser)', async () => {
  for (const ex of [{dist:'', hm:1200}, {dist:0, hm:''}, {dist:'', hm:1200, noPwr:true}]) {
    const a = await obApp(ex, 5), t = a.text(); ok(OB_TRAG.test(t), 'Aufforderung'); ok(!OB_STAND.test(t), 'kein Versprechen ohne Strecke'); ok(!/Dein Event\./.test(t), 'kein Vorspann'); eq((t.match(/Trag in Schritt 4/g) || []).length, 1);
    const b = [...a.w.document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Strecke eintragen'); ok(b && obH(b).h >= 44, 'Knopf ab 44 pt'); ok(!b.closest('p'), 'Knopf steht nicht im Absatz');
    b.click(); eq(a.$('[S.step, S.d.eventName, S.d.eventDate, S.d.hm]'), [4, 'Mein Rennen', '2027-07-10', ex.hm], 'Schritt 4, Werte erhalten'); ok(/Distanz \(km\)/.test(a.text()), 'Feld Distanz'); a.noErrors();
  }
});

test('V300 Zielzeit mit Strecke: unverändert mit Name, Distanz und Satz zum Stand, kein Knopf; Englisch ohne Strecke', async () => {
  const a = await obApp({dist:100, hm:1200}, 5), t = a.text(); ok(/Mein Rennen, 100 km, 1\.200 hm\. Mit deinem Stand/.test(t), t.slice(0, 260)); ok(!OB_TRAG.test(t) && !/Strecke eintragen/.test(t), 'keine Aufforderung');
  a.$('S.d.dist = 0.5; render()'); ok(OB_STAND.test(a.text()), 'jede Distanz über 0 zählt');
  a.$("S.d.dist = ''; render()"); await a.en(); await a.tick(50); a.$('render()'); const e = a.text(); ok(!/Trag in|Strecke eintragen|Zielzeit/.test(e), 'Englisch: ' + e.slice(0, 260)); a.noErrors();
});

test('V300 Vorlesehilfe: Zielkarten und Auswahlchips melden ihren Zustand, genau eine Wahl je Einfachauswahl', async () => {
  const a = await obApp({}, 1), G = () => [...a.w.document.querySelectorAll('button[onclick^="pick("]')].map(b => b.getAttribute('aria-pressed'));
  eq(G(), ['true', 'false', 'false'], 'Event-Ziel'); a.$("S.d.goal = 'ftp'; render()"); eq(G(), ['false', 'true', 'false'], 'Leistungs-Ziel'); a.$("S.d.goal = 'event'");
  let n = 0; for (const s of [2, 3, 4, 5, 6]) { obStep(a, s); a.w.document.querySelectorAll('button.rounded-xl[style*="min-height:44px"]').forEach(b => { if (!/px-3\.5/.test(b.className)) return; n++; eq(b.getAttribute('aria-pressed'), String(/background:\s*var\(--ice\)/.test(b.getAttribute('style'))), `Schritt ${s}, ${b.textContent}`); }); }
  ok(n >= 15, 'Chips gefunden: ' + n);
  const St = () => [...a.w.document.querySelectorAll('button[onclick^="setStartD("]')]; obStep(a, 6); eq(St().filter(b => b.getAttribute('aria-pressed') === 'true').length, 1, 'ein Planstart'); St()[1].click(); eq(St().map(b => b.getAttribute('aria-pressed') === 'true').indexOf(true), 1, 'Wahl wandert mit'); eq(St().filter(b => b.getAttribute('aria-pressed') === 'true').length, 1);
  a.noErrors();
});

test('V300 Tippflächen ab 44 pt bei 375 pt: Datumszeilen (Planung, Planstart, Start verschieben) und „Ändern“', async () => {
  const a = await obApp({dist:100, hm:1000}, 4), H = (x, txt) => { const s = obSum(x, txt), h = obH(s).h; ok(h >= 44, `${txt}: ${h}`); ok(x.w.getComputedStyle(s).display === 'list-item', txt + ': Aufklappdreieck bleibt'); };
  H(a, 'Genaues Datum wählen'); H(obStep(a, 6), 'Anderes Startdatum'); a.$("S.d.mode = 'light'"); H(obStep(a, 1), 'Genaues Datum wählen'); obStep(a, 4); H(a, 'Anderes Startdatum');
  const B = [...a.w.document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Ändern'); eq(B.length, 3); B.forEach(b => { const r = obH(b); ok(r.w >= 44 && r.h >= 44, `Ändern: ${r.w} × ${r.h}`); }); ok(a.w.document.documentElement.scrollWidth <= 375, 'kein Querscrollen');
  const c = await boot(); c.f.style.width = '375px'; makePlan(c, SCEN[4].d); c.page(null); H(c, 'Anderes Datum'); H(c, 'Start verschieben'); a.noErrors(); c.noErrors();
});

test('V300 Kontrast: Platzhalter und --ok ab 4,5:1 auf Weiß, Seite und Tönung, hell und dunkel; Dunkelwert unverändert', async () => {
  const a = await obApp({}, 4); let okD = '';
  for (const th of ['light', 'dark']) {
    a.$(`S.theme = '${th}'; render()`); const g = (e, p) => a.w.getComputedStyle(e, p), I = [...a.w.document.querySelectorAll('.inp[placeholder]')]; ok(I.length, 'Feld mit Platzhalter');
    I.forEach(e => { const p = g(e, '::placeholder'); eq(p.opacity, '1', 'Deckkraft'); const c = obCon(p.color, g(e).backgroundColor); ok(c >= 4.5, `Platzhalter ${th}: ${c.toFixed(2)}`); });
    for (const v of ['--panel', '--bg', '--tint']) { const p = a.w.document.createElement('p'); p.style.cssText = `color:var(--ok);background:var(${v})`; a.w.document.body.appendChild(p); const q = g(p), c = obCon(q.color, q.backgroundColor); ok(c >= 4.5, `--ok auf ${v} ${th}: ${c.toFixed(2)}`); if (th === 'dark') okD = q.color; p.remove(); }
  }
  eq(okD, 'rgb(52, 199, 154)', 'dunkel wie bisher (#34c79a)'); a.noErrors();
});

test('V300 Schritt 5 auf Englisch: Untertitel mit Distanz ohne Namen („Your event, …“) und Überschrift „Goal“; Deutsch wie bisher', async () => {
  const eb = a => [...a.w.document.querySelectorAll('.eyebrow')].map(x => x.textContent.trim()), sub = a => a.w.document.querySelector('#app h2.hd + p').textContent.trim();
  for (const [ex, de, en] of [[{dist:100, hm:1200}, 'Dein Event, 100 km, 1.200 hm. Mit deinem Stand', /^Your event, 100 km, 1[.,]?200 m climbing\. /], [{dist:100, hm:''}, 'Dein Event, 100 km. Mit deinem Stand', /^Your event, 100 km\. /]]) {
    const a = await obApp({eventName:'', ...ex}, 5); ok(sub(a).startsWith(de), 'Deutsch: ' + sub(a)); ok(eb(a).includes('Ziel'), 'Überschrift deutsch');
    await a.en(); await a.tick(50); a.$('render()'); ok(en.test(sub(a)), 'Englisch: ' + sub(a)); ok(!/Dein|deine|Stand|schlägt|\bhm\b/.test(sub(a)), 'Deutsch übrig: ' + sub(a)); ok(eb(a).includes('Goal') && !eb(a).includes('Ziel'), eb(a).join('|')); a.noErrors(); }
  const b = await obApp({eventName:'Mein Rennen', dist:100, hm:1200}, 5); await b.en(); await b.tick(50); b.$('render()'); ok(/^Mein Rennen, 100 km, /.test(sub(b)) && !/ hm|deine/.test(sub(b)), 'eigener Name bleibt: ' + sub(b)); b.noErrors();
});

test('V300 Platzhalter Maximalpuls: „z. B. 185“ bzw. „e.g. 185“ als Beispiel erkennbar und ganz im Feld, kein Wert gespeichert', async () => {
  const a = await boot(); a.f.style.width = '375px'; makePlan(a, {...SCEN[0].d, hrMax:''}); const F = () => [...a.w.document.querySelectorAll('input[onchange^="exeHrSet("]')];
  const chk = t => { a.page('rides'); const L = F(); ok(L.length, 'Feld auf „Fahrten“'); L.forEach(e => { eq(e.placeholder, t); eq(e.value, '', 'kein Wert'); const g = a.w.getComputedStyle(e), c = a.w.document.createElement('canvas').getContext('2d'); c.font = g.font; const b = e.getBoundingClientRect().width - ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((q, k) => q + parseFloat(g[k]), 0), w = c.measureText(t).width; ok(w <= b, `${t}: ${w.toFixed(1)} px in ${b.toFixed(1)} px`); }); };
  chk('z. B. 185'); ok(!a.$('S.p.hrMax'), 'Beispiel wird nicht übernommen'); await a.en(); chk('e.g. 185'); a.noErrors();
});
