/* F47: Woche aufgeräumt – „Wochenbilanz“ mit Soll-Ist-Balken (gefahren / offen / fällt aus), nur bei Abweichung oder
   eingeplantem Ausgleich, offen bei möglichem Ausgleich, über „Woche planen“; Zusatzfahrt in der Bilanz statt eigenem Kasten;
   Kopf der Woche in einer Zeile; .fit-Link am Ende; Durchstreichen nur bei echter Änderung; höchstens 2 Etiketten; Pendel-Symbol */
R.file = 'wochenbilanz';
const WB_D = d => ({goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:12, startDate:'2026-11-09', commute:[false, false, false, false, false, false, false], ...d});
const WB_TUE = at(2026, 11, 10);
/* Ab Mittwoch fällt in Woche 1 alles aus */
const WB_CUT = '[2, 3, 4, 5, 6].forEach(i => { if (S.plan[i].m > 0) S.plan[i] = {...REST}; })';
async function wbApp(d, {cut = true, now = WB_TUE} = {}){
  const a = await boot({now}); makePlan(a, WB_D(d || {}));
  const soll = a.$('S.plan.reduce((q, x) => q + (x && x.m > 0 ? x.m : 0), 0)');
  a.$(`${cut ? WB_CUT + ';' : ''} S.fold = {}; S.ov = {}; S.log = []; bkUndo = null; save(); render()`); a.page('week'); a.soll = soll; return a;
}
const wbDoc = a => a.f.contentDocument;
const wbCard = a => wbDoc(a).getElementById('fx-imp');
const wbHm = m => `${Math.floor(Math.round(m) / 60)}:${String(Math.round(m) % 60).padStart(2, '0')}`;
/* Kopf einer Tageskarte als Element (ohne die Seite neu zu zeichnen) */
function wbHead(a, i){ const d = a.w.document.createElement('div'); d.innerHTML = a.$(`dayCard(S.plan[${i}], ${i}, true)`); return d.querySelector('button'); }
const wbBadges = h => [...h.querySelectorAll('span.flex-wrap > b.rounded-full')].map(b => b.textContent);

test('Balken: gefahren + offen + fällt aus = Soll der Woche, nie über 100 %, aria-label und Legende mit allen Werten', async () => {
  /* [Beschreibung, Vorbereitung, erwartet gefahren] – Dienstag (heute) ist die einzige Einheit, die noch bleibt */
  const C = [['nichts gefahren', '', 0], ['heute erledigt', 'S.done[1] = true', 'm'], ['heute teilweise (30 Min. hochgeladen)', 'S.actual = {1:{sec:1800}}', 30],
    ['heute länger gefahren als geplant', 'S.done[1] = true; S.actual = {1:{sec:S.plan[1].m * 60 * 3}}', 'm']];
  for (const [nm, prep, d0] of C) {
    const a = await wbApp(); const m1 = a.$('S.plan[1].m'); ok(m1 > 0, 'Dienstag mit Einheit'); a.$(`${prep}; save(); render()`); a.page('week');
    const B = a.$('impBal()'), done = d0 === 'm' ? m1 : d0; ok(B, nm + ': Bilanz');
    eq(B.soll, a.soll, nm + ': Soll = geplante Woche vor den Ausfällen'); eq(B.done, done, nm + ': gefahren (je Tag höchstens geplant)');
    eq(B.done + B.open + B.lost, B.soll, nm + ': Summe = Soll'); eq(B.lost, a.soll - m1, nm + ': fällt aus'); eq(B.open, m1 - done, nm + ': offen');
    ok([B.done, B.open, B.lost].every(v => v >= 0), nm + ': keine negativen Teile');
    const bar = wbCard(a).querySelector('.wb-bar'); ok(bar && bar.getAttribute('role') === 'img', nm + ': Balken als Grafik');
    const w = [...bar.children].map(s => parseFloat(s.style.width)); ok(w.every(x => x > 0), nm + ': nur Teile über 0 gezeigt ' + w);
    ok(w.reduce((q, x) => q + x, 0) <= 100.05, nm + ': höchstens 100 % (' + w + ')'); near(w.reduce((q, x) => q + x, 0), 100, .05, nm + ': Teile füllen den Balken');
    eq(bar.getAttribute('aria-label'), `Gefahren ${wbHm(B.done)} Std., offen ${wbHm(B.open)} Std., fällt aus ${wbHm(B.lost)} Std.`, nm + ': aria-label');
    const lg = wbCard(a).querySelector('.wb-lgs').innerText; ok(lg.includes(`Fällt aus ${wbHm(B.lost)}`), nm + ': Legende ' + lg);
    if (B.done) ok(lg.includes(`Gefahren ${wbHm(B.done)}`), nm + ': Legende gefahren'); else ok(!/Gefahren/.test(lg), nm + ': ohne gefahren keine Legende dazu');
    if (B.open) ok(lg.includes(`Offen ${wbHm(B.open)}`), nm + ': Legende offen'); else ok(!/Offen/.test(lg), nm + ': ohne offen keine Legende dazu');
    ok(wbDoc(a).querySelector('#fx-imp button[aria-expanded]').innerText.includes(`−${wbHm(a.soll - m1)} Std.`), nm + ': Abweichung rechts im Kopf');
    a.noErrors();
  }
});

test('Balken bleibt zugeklappt sichtbar; Ausfall schraffiert; Text nicht nur über Farbe; auf Englisch übersetzt', async () => {
  const a = await wbApp(); const h = wbDoc(a).querySelector('#fx-imp button[aria-expanded]'); h.click();
  eq(wbDoc(a).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'false', 'zugeklappt');
  const bar = wbCard(a).querySelector('.wb-bar'); ok(bar, 'Balken auch zugeklappt'); ok(bar.querySelector('.wb-x'), 'Teil „fällt aus“');
  ok(/repeating-linear-gradient/.test(a.w.getComputedStyle(bar.querySelector('.wb-x')).backgroundImage), 'schraffiert');
  ok(/Ausgleich in Woche \d+ möglich · Ziel erreichbar/.test(wbCard(a).innerText), 'Zeile zu Ausgleich und Ziel: ' + wbCard(a).innerText);
  await a.en(); a.page('week'); const c = wbCard(a), al = c.querySelector('.wb-bar').getAttribute('aria-label');
  ok(/^Ridden \d+:\d\d h, left \d+:\d\d h, missed \d+:\d\d h$/.test(al), 'aria-label englisch: ' + al);
  ok(/Week balance/.test(c.innerText) && /Missed \d+:\d\d/.test(c.innerText) && /−\d+:\d\d h/.test(c.innerText), 'Kopf englisch: ' + c.innerText);
  ok(!/Wochenbilanz|Gefahren|Offen|Fällt aus|Std\.|Ausgleich|Ziel/.test(c.innerText), 'kein Deutsch: ' + c.innerText); a.noErrors();
});

test('Karte unsichtbar ohne Abweichung (auch ohne Leistungsmesser); sichtbar bei Ausfall und bei eingeplantem Ausgleich ohne Abweichung', async () => {
  for (const d of [{}, {noPwr:true}]) {
    const a = await wbApp(d, {cut:false}); eq(a.$('impactCard()'), '', 'ohne Änderung leer'); ok(!wbCard(a), 'keine Karte');
    a.$('S.plan[3] = {...S.plan[3], m:S.plan[3].m - 15}; save(); render()'); a.page('week'); eq(a.$('impact().lvl'), 'ok', 'geringe Abweichung'); ok(!wbCard(a), 'geringe Abweichung: keine Karte');
    await a.en(); a.page('week'); ok(!wbCard(a) && !/Week balance/.test(a.text()), 'englisch: keine Karte'); a.noErrors();
    const b = await wbApp(d); ok(wbCard(b) && /Wochenbilanz/.test(wbCard(b).innerText), (d.noPwr ? 'ohne Leistungsmesser: ' : '') + 'Karte bei Ausfall'); b.noErrors();
  }
  /* Ausgleich eingeplant, danach die Ausfälle zurückgenommen: Karte bleibt mit „Ausgleich eingeplant“ und Zurücknehmen */
  const c = await boot({now:WB_TUE}); makePlan(c, WB_D({})); const P = c.$('JSON.stringify(S.plan)'); c.$(`${WB_CUT}; save()`);
  c.$('impCmpGo(true)'); ok(c.$('impOps().length') > 0, 'eingeplant'); c.$(`S.plan = ${P}; save(); render()`); eq(c.$('impact()'), null, 'keine Abweichung mehr');
  c.page('week'); ok(wbCard(c), 'Karte bleibt'); ok(/Ausgleich eingeplant: Woche \d+/.test(wbCard(c).innerText), wbCard(c).innerText);
  ok(!wbCard(c).querySelector('.wb-bar'), 'ohne Abweichung kein Balken'); c.noErrors();
});

test('Ausgleich möglich: Karte startet offen (eigener Schlüssel impA, altes S.fold.imp = zu gewinnt nicht); sonst startet sie zu', async () => {
  const a = await wbApp(); const h = () => wbDoc(a).querySelector('#fx-imp button[aria-expanded]');
  eq(h().getAttribute('aria-expanded'), 'true', 'offen'); ok(wbDoc(a).querySelector('#fx-imp button[onclick="impCmpGo()"]'), 'Knopf sichtbar');
  ok(wbDoc(a).querySelector('#fx-imp button[onclick="impCmpGo()"]').getBoundingClientRect().height >= 44, 'Knopf mindestens 44 pt');
  /* Altdaten: alte Version hat die Karte unter dem Schlüssel imp zugeklappt gespeichert */
  a.$('S.fold = {imp:false}; save()'); const b = await boot({now:WB_TUE, store:a.store()}); b.page('week');
  eq(wbDoc(b).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'true', 'Altdaten: trotzdem offen');
  /* Kein Knopf (Krankheit): Karte startet zu */
  const c = await wbApp(); c.$("S.plan[0] = {...S.plan[0], feel:'sick'}; S.fold = {}; save(); render()"); c.page('week');
  ok(!c.$('impCmpPlan(impact())'), 'kein Ausgleich möglich'); eq(wbDoc(c).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'false', 'ohne Knopf zu');
  ok(/Erst wieder fit werden/.test(wbCard(c).innerText), 'Grund in der Zeile: ' + wbCard(c).innerText);
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Aufgeklappt höchstens 3 Punkte (was fehlt, Ausgleich, Ziel) plus kleiner Faustwert-Hinweis', async () => {
  for (const prep of ['', "S.plan[0] = {...S.plan[0], feel:'sick'}", 'S.fold = {imp:true}; impCmpGo(true)']) {
    const a = await wbApp(); a.$(`${prep}; S.fold = {imp:true, impA:true}; save(); render()`); a.page('week');
    const L = wbCard(a).querySelectorAll('ul > li'); ok(L.length >= 1 && L.length <= 3, `${prep || 'Ausgangslage'}: ${L.length} Punkte`);
    ok(/Faustwerte zur Orientierung/.test(wbCard(a).innerText), 'Faustwert-Hinweis'); a.noErrors();
  }
});

test('Reihenfolge: Wochenbilanz steht über „Woche planen“; Kopf in einer Zeile, Details zu; kein Satz zu freien Tagen; .fit-Link am Ende', async () => {
  const a = await wbApp(); const d = wbDoc(a), i = d.getElementById('fx-imp'), wp = d.getElementById('fx-wp'), wkd = d.getElementById('fx-wkd');
  ok(i && wp, 'beide da'); ok(i.compareDocumentPosition(wp) & a.w.Node.DOCUMENT_POSITION_FOLLOWING, 'Bilanz vor „Woche planen“');
  ok(i.compareDocumentPosition(wkd) & a.w.Node.DOCUMENT_POSITION_FOLLOWING, 'Bilanz vor den Tagen');
  const t = a.text(); ok(/\n\d+:\d\d von \d+(:\d\d)? Std\. · TSS ~\d+\n/.test(t), 'Kopf in einer Zeile: ' + t.slice(0, 300));
  ok(!/geplant von|verfügbar|freie Tage|freien Tag\. Erholung/.test(t), 'alter Kopf und Satz zu freien Tagen entfallen');
  const det = d.querySelector('details.wksum'); ok(det && !det.open, 'Details zu'); ok(/Zeit nach Belastungsbereich/.test(det.textContent), 'Belastungsbereiche in den Details');
  const sm = det.querySelector('summary'); ok(sm.getBoundingClientRect().height >= 44, 'Tippfläche Details ≥ 44');
  const fb = d.querySelector('button[onclick^="fwExport("]'); ok(fb && /Ganze Woche als \.fit-Paket/.test(fb.textContent), '.fit-Link');
  ok(!wkd.contains(fb) && (wkd.compareDocumentPosition(fb) & a.w.Node.DOCUMENT_POSITION_FOLLOWING), 'Link nach der Tagesliste');
  ok(fb.getBoundingClientRect().height >= 44, 'Tippfläche Link ≥ 44');
  await a.en(); const e = a.page('week'); ok(/\n\d+:\d\d of \d+(:\d\d)? h · TSS ~\d+\n/.test(e) && /Week details/.test(e), 'englisch: ' + e.slice(0, 300));
  ok(wbDoc(a).getElementById('fx-imp').compareDocumentPosition(wbDoc(a).getElementById('fx-wp')) & a.w.Node.DOCUMENT_POSITION_FOLLOWING, 'englisch: gleiche Reihenfolge'); a.noErrors();
});

test('Zusatzfahrt: in der Wochenbilanz statt eigenem Kasten, wenn die Karte sichtbar ist; sonst Kasten fx-rd wie bisher', async () => {
  const a = await wbApp(); const d = wbDoc(a); ok(a.$('rdExtraUi(S.p, S.wk, S.plan, true)'), 'Zusatzfahrt möglich');
  const R = d.querySelectorAll('[id="fx-rd"]'); eq(R.length, 1, 'genau ein fx-rd'); ok(wbCard(a).contains(R[0]), 'in der Wochenbilanz'); ok(!d.querySelector('.panel#fx-rd'), 'kein eigener Kasten');
  ok(/Lockere Zusatzfahrt am \w+ einplanen \(freiwillig\)/.test(R[0].innerText) && /Ein freier Tag ist genauso wertvoll/.test(R[0].innerText), R[0].innerText);
  const btn = R[0].querySelector('button'); ok(btn.getBoundingClientRect().height >= 44, 'Knopf ≥ 44'); btn.click(); await a.tick(5);
  ok(a.$('rdAsk') != null && wbCard(a).contains(wbDoc(a).getElementById('fx-rd')), 'Rückfrage in der Karte');
  a.$('rdAsk = null; render()'); await a.en(); a.page('week'); const e = wbDoc(a).getElementById('fx-rd').innerText; ok(/extra ride/.test(e) && !/Zusatzfahrt|freiwillig|einplanen|Ein freier Tag/.test(e), 'englisch: ' + e); a.noErrors();
  /* ohne Abweichung: eigener Kasten wie bisher */
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Testrennen', eventDate:'2027-03-20', ftp:250, hours:8}); b.page('week');
  ok(!wbCard(b), 'keine Bilanz'); const p = wbDoc(b).querySelector('.panel#fx-rd'); ok(p && /Lockere Zusatzfahrt/.test(p.innerText), 'Kasten fx-rd mit Zusatzfahrt');
  ok(!/freie Tage|freien Tag\. Erholung/.test(p.innerText), 'ohne Satz zu freien Tagen');
  b.noErrors();
});

test('Hinweis „Wusstest du schon?“ zur Zusatzfahrt (dykRd) klappt die Wochenbilanz auf und markiert fx-rd; ohne Karte den Kasten', async () => {
  const a = await wbApp(); a.$('S.fold = {impA:false, imp:false}; save(); render()'); a.page('week'); ok(!wbDoc(a).getElementById('fx-rd'), 'zugeklappt: Zusatzfahrt verborgen');
  const t = a.$("DYK.find(x => x[3] === 'dykRd()')"); ok(t, 'Hinweis vorhanden'); a.page(null); a.$('dykGo("dykRd()")'); await a.tick(150);
  eq(a.$('pg'), 'week'); ok(a.$('S.fold.impA'), 'aufgeklappt'); const r = wbDoc(a).getElementById('fx-rd'); ok(r && wbCard(a).contains(r), 'fx-rd in der Karte');
  ok(r.classList.contains('dyk-hit'), 'fx-rd markiert');
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Testrennen', eventDate:'2027-03-20', ftp:250, hours:8}); b.page(null); b.$('dykGo("dykRd()")'); await b.tick(150);
  const p = wbDoc(b).querySelector('.panel#fx-rd'); ok(p && p.classList.contains('dyk-hit'), 'ohne Bilanz: Kasten markiert');
  /* Hinweis zur Wochenbilanz (impDyk) führt ebenfalls zur Karte */
  const c = await wbApp(); c.$('S.fold = {impA:false}; save()'); c.page(null); c.$('dykGo("impDyk()")'); await c.tick(150);
  eq(wbDoc(c).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'true', 'impDyk klappt auf'); ok(wbCard(c).classList.contains('dyk-hit'), 'fx-imp markiert');
  eq(c.$("DYK.find(x => x[0] === 'impcmp')[2]"), 'Wochenbilanz ansehen', 'Knopftext'); a.noErrors(); b.noErrors(); c.noErrors();
});

test('Durchstreichen nur bei echter Änderung: gleicher Name nein, Namenszusatz nein, anderer Name ja, Dauer als „alt → neu“', async () => {
  const a = await wbApp({}, {cut:false}); const b = a.$('S.plan[3]'); ok(b.m === 120, 'Donnerstag 2 Std.');
  const set = u => { a.$(`S.plan[3] = {...${JSON.stringify(b)}, ...${JSON.stringify(u)}, adapted:true, orig:${JSON.stringify(b)}, feel:'tired'}`); return wbHead(a, 3); };
  const nameS = h => h.querySelector('.hd.block s'), durS = h => h.querySelector('.shrink-0.text-right s');
  let h = set({}); ok(!nameS(h) && !durS(h), 'unverändert: nichts durchgestrichen');
  h = set({m:90}); ok(!nameS(h), 'gleicher Name: nicht durchgestrichen'); ok(durS(h) && durS(h).textContent === '2 Std.' && /→/.test(durS(h).parentNode.textContent), 'Dauer alt →');
  ok(/1:30 Std\./.test(h.querySelector('.shrink-0.text-right').innerText), 'neue Dauer');
  h = set({n:b.n + ' (kürzer)', m:90}); ok(!nameS(h), 'Namenszusatz: nicht durchgestrichen'); ok(h.innerText.includes(b.n + ' (kürzer)'), 'neuer Name steht'); ok(durS(h), 'Dauer alt → neu');
  h = set({n:'Erholung locker', m:45}); ok(nameS(h) && nameS(h).textContent === b.n, 'anderer Name: alter Name durchgestrichen'); eq(durS(h).textContent, '2 Std.', 'alte Dauer');
  h = set({n:'Erholung locker'}); ok(nameS(h) && !durS(h), 'nur Name geändert: keine Dauerzeile');
  /* Ruhetag bleibt Ruhetag (z. B. Befinden an einem freien Tag): nichts durchgestrichen */
  a.$("S.plan[0] = {...REST, adapted:true, orig:{...REST}, feel:'tired'}"); h = wbHead(a, 0); ok(!h.querySelector('s'), 'Ruhetag → Ruhetag ohne Durchstreichen: ' + h.innerHTML.slice(0, 200));
  /* frei → Einheit: „frei →“ */
  a.$(`S.plan[0] = {...${JSON.stringify(b)}, m:45, adapted:true, orig:{...REST}}`); h = wbHead(a, 0); eq(durS(h) && durS(h).textContent, 'frei', 'frei →');
  /* echtes Befinden über die App (Erkältung am heutigen Sweet Spot): Einheit wird anders, alter Name durchgestrichen */
  const c = await wbApp({}, {cut:false}); const o = c.$('S.plan[1]'); c.w.feelDay(1, 'neck'); const y = c.$('S.plan[1]'); h = wbHead(c, 1);
  if (y.n !== o.n && !y.n.startsWith(o.n)) ok(nameS(h) && nameS(h).textContent === o.n, 'feelDay: alter Name durchgestrichen'); else ok(!nameS(h), 'feelDay: gleicher Name');
  if (y.m !== o.m) ok(durS(h), 'feelDay: Dauer alt → neu'); else ok(!durS(h), 'feelDay: gleiche Dauer');
  await c.en(); c.page('week'); const he = wbDoc(c).querySelectorAll('#fx-wkd > div.panel')[1].querySelector('button'); ok(!/Std\.|frei|Nach Befinden|Heute/.test(he.innerText) && /By feel/.test(he.innerText), 'englisch: ' + he.innerText);
  if (y.m !== o.m) ok(he.querySelector('.shrink-0.text-right s'), 'englisch: Dauer alt → neu'); a.noErrors(); c.noErrors();
});

test('Etiketten: höchstens 2 im Kopf (Heute, Anpassung, Rest), übrige in der geöffneten Karte', async () => {
  const a = await wbApp({}, {cut:false}); const t = a.$('todayIdx()'); eq(t, 1, 'heute Dienstag'); const b = a.$(`S.plan[${t}]`);
  a.$(`S.plan[${t}] = {...${JSON.stringify(b)}, adapted:true, feel:'tired', orig:${JSON.stringify(b)}, moved:true, from:0, varOf:'x'}; S.actual = {${t}:{sec:1800}}; save()`);
  let h = wbHead(a, t); eq(wbBadges(h), ['Heute', 'Nach Befinden'], 'Kopf: Heute und Anpassung');
  a.page('week'); a.w.tog(t); let card = wbDoc(a).querySelectorAll('#fx-wkd > div.panel')[t]; const more = card.querySelector('.border-t').innerText;
  ok(/verschoben von Mo/.test(more) && /Variante/.test(more) && /gefahren/.test(more), 'übrige Etiketten in der geöffneten Karte: ' + more.slice(0, 200));
  /* nicht heute: Anpassung zuerst, dann der Rest */
  a.$(`S.plan[3] = {...S.plan[3], adapted:true, orig:{...S.plan[3]}, fu:0, moved:true, from:2, varOf:'y'}`); h = wbHead(a, 3); eq(wbBadges(h), ['Schontag', 'verschoben von Mi'], 'Kopf: Anpassung, dann Rest');
  a.$("S.plan[4] = {...S.plan[4], feel:'sick', adapted:true, orig:{...S.plan[4]}, ...REST}"); h = wbHead(a, 4); eq(wbBadges(h)[0], 'Krank', 'Krank als Anpassung');
  for (const i of [0, 1, 2, 3, 4, 5, 6]) ok(wbBadges(wbHead(a, i)).length <= 2, 'Tag ' + i + ' höchstens 2');
  a.w.tog(t); a.noErrors();
});

test('Etiketten bei 375 pt in einer Zeile: „Heute“ + „Nach Befinden“ bzw. englisch „Today“ + „By feel“', async () => {
  const a = await wbApp({}, {cut:false}); const t = a.$('todayIdx()'), b = a.$(`S.plan[${t}]`);
  a.$(`S.plan[${t}] = {...${JSON.stringify(b)}, adapted:true, feel:'tired', orig:${JSON.stringify(b)}}; save(); render()`);
  const f = a.f, w0 = f.style.width; f.style.width = '375px'; f.parentNode.style.width = '375px'; await a.tick(60);
  try {
    for (const L of [['Heute', 'Nach Befinden'], ['Today', 'By feel']]) {
      if (L[0] === 'Today') await a.en(); a.page('week');
      const card = wbDoc(a).querySelectorAll('#fx-wkd > div.panel')[t], B = [...card.querySelectorAll('button span.flex-wrap > b.rounded-full')];
      eq(B.map(x => x.textContent), L, 'Etiketten'); eq(B[0].getBoundingClientRect().top, B[1].getBoundingClientRect().top, L.join(' + ') + ': eine Zeile');
      ok(B.every(x => x.getBoundingClientRect().height < 24), L.join(' + ') + ': kein Umbruch im Etikett');
    }
  } finally { f.style.width = w0; f.parentNode.style.width = ''; }
  eq(a.w.trText('Nach Befinden'), 'By feel', 'englischer Text'); a.noErrors();
});

test('Pendeln: kleines Symbol neben der Dauer mit aria-label und title statt Etikett; englisch übersetzt', async () => {
  const a = await boot({now:WB_TUE}); makePlan(a, WB_D({commuter:true, commute:[false, false, true, false, true, false, false], commuteMin:30, hours:8}));
  const i = a.$('S.plan.findIndex(x => x && x.parts)'); ok(i >= 0, 'Pendeltag mit Hin- und Rückweg'); a.page('week');
  const card = wbDoc(a).querySelectorAll('#fx-wkd > div.panel')[i], ic = card.querySelector('button [role="img"][aria-label="Hin- und Rückweg"]');
  ok(ic && ic.getAttribute('title') === 'Hin- und Rückweg' && ic.querySelector('svg'), 'Symbol mit aria-label und title');
  ok(ic.closest('.shrink-0.text-right'), 'neben der Dauer'); ok(![...card.querySelectorAll('b')].some(b => /Hin- und Rückweg/.test(b.textContent)), 'kein Etikett mehr');
  await a.en(); a.page('week'); const e = wbDoc(a).querySelectorAll('#fx-wkd > div.panel')[i].querySelector('button [role="img"]');
  eq([e.getAttribute('aria-label'), e.getAttribute('title')], ['There and back', 'There and back'], 'englisch'); a.noErrors();
});

test('Rückgängig nach dem Einplanen aus der offenen Wochenbilanz: voriger Stand, Karte wieder offen mit Knopf', async () => {
  const a = await wbApp(); const ov0 = a.$('JSON.stringify(S.ov)'); wbDoc(a).querySelector('#fx-imp button[onclick="impCmpGo()"]').click(); await a.tick(5);
  const t = wbDoc(a).querySelector('#fx-imp button[onclick="impCmpGo(true)"]'); if (t) { t.click(); await a.tick(5); }
  ok(a.$('impOps().length') > 0, 'eingeplant'); ok(/Ausgleich in Woche \d+ eingeplant/.test(wbCard(a).innerText), 'Zeile: eingeplant');
  const v = await a.$('bkGet(bkUndo.k)'); a.w.bkWriteRaw(v); const b = await boot({now:WB_TUE, store:a.store()}); b.page('week');
  eq(b.$('JSON.stringify(S.ov)'), ov0, 'Speicher wie vorher'); eq(wbDoc(b).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'true', 'offen');
  ok(wbDoc(b).querySelector('#fx-imp button[onclick="impCmpGo()"]'), 'Knopf wieder da'); a.noErrors(); b.noErrors();
});
