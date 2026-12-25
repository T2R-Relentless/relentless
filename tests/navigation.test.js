/* F82: Navigation. „Zurück“ führt den gegangenen Weg zurück (Woche, Tag, Fahrt, Event, Scrollposition), Hinweise, Suche und Karten
   springen direkt, Karten sind antippbar. Geklickt wird auf die echten Knöpfe der Seite; nvtGeh ruft nur dort eine Funktion auf, wo es
   um den Verlauf selbst geht. Nutzt mfRideR/mfImp/THR/RIDE_B (mehrfahrten). */
R.file = 'navigation';
const nvtD = a => a.w.document, nvtSc = a => nvtD(a).getElementById('sc');
const nvtSicht = e => !!e && e.getClientRects().length > 0 && !(e.checkVisibility && !e.checkVisibility());
const nvtRuhe = async (a, ms = 5) => { await a.tick(ms); };
/* Klick auf ein sichtbares Element. s: Auswahl oder Element */
async function nvtTap(a, s, ms){ const L = typeof s === 'string' ? [...nvtD(a).querySelectorAll(s)] : [s], e = L.find(nvtSicht); ok(e, 'nicht sichtbar: ' + (typeof s === 'string' ? s : e)); e.click(); await nvtRuhe(a, ms); return e; }
const nvtText = (a, sel, txt) => [...nvtD(a).querySelectorAll(sel)].find(e => nvtSicht(e) && e.textContent.trim().startsWith(txt));
async function nvtTapText(a, sel, txt, ms){ const e = nvtText(a, sel, txt); ok(e, `„${txt}“ nicht sichtbar auf ${a.$('pg')}`); e.click(); await nvtRuhe(a, ms); }
const nvtGeh = async (a, code, ms) => { a.$(code); await nvtRuhe(a, ms); };
const nvtTab = (a, i) => nvtTap(a, nvtD(a).querySelectorAll('.bnav button')[i]);
const nvtPg = a => a.$('pg');
const nvtLbl = a => { const b = nvtD(a).querySelector('.nv-z'); return b ? b.querySelector('span:last-child').textContent : null; };
/* Überschriften ohne Trennzeichen und Umbrüche; „Efficiency & decoupling“ ist die Kurzform von „… and …“ (F76) */
const nvtGlatt = s => s.replace(/&/g, 'and').replace(/[\u00ad\s]/g, '');
const nvtZurueck = async (a, ms) => { await nvtTap(a, '.nv-z', ms); return nvtPg(a); };
/* Plan ohne Rücksicht auf die Reihenfolge der Felder; tb: „Alltag“ legt beim Anzeigen die ausgeschalteten Standardwerte an (schon vor F82) */
const nvtPlan = a => stable(a.$('(() => { const p = JSON.parse(JSON.stringify(S.p)); if (p.tb && !p.tb.on) delete p.tb; return [S.plan, p]; })()'));
/* fehlende Übersetzungen der F82-Texte */
const nvtFehlt = a => [...a.w.__iMiss.keys()].filter(k => /öffnen|ansehen|Zurück|Pacing-Plan|Ernährungsstrategie|festlegen|eintragen/.test(k));
/* App am Mittwoch der ersten Planwoche, Dienstag gefahren und bewertet (Fahrt B), dazu eine ältere Fahrt A. o.d: Angaben, o.subs: Events */
async function nvtApp(o = {}){
  const a = await boot(); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-06-20', ftp:250, weight:75, hours:8, dist:120, hm:1500, startDate:'2026-11-09', ...(o.d || {})}, o.subs);
  a.$(`S.plan[1] = ${JSON.stringify(THR)}; S.man = [{id:'alt', n:'Fahrt alt', day:'2026-10-20', ts:'2026-10-20T08:00:00.000Z', km:40, sec:5400, hm:300, tss:50, np:200, kj:900}]; cheerShow = null; goalOpen = null; wnShow = null; save()`);
  if (!o.ohneFahrt) a.w.__rid = mfImp(a, RIDE_B(), 'Training'); a.$('exeShow = null; cheerShow = null; save(); render()');
  const D = nvtD(a), s = D.createElement('style'); s.textContent = '::-webkit-scrollbar{display:none}'; D.head.appendChild(s); /* Maus-Bildlaufleisten gibt es am Handy nicht */
  a.f.style.width = '375px'; a.f.style.height = '700px'; a.f.parentNode.style.width = '375px'; if (!o.browser) D.documentElement.classList.add('sa-wrap'); await a.tick(30); return a;
}
/* Am Ende jedes Tests: keine Laufzeitfehler, Breite der Testseite wieder wie vorher */
const nvtEnde = a => { document.getElementById('stage').style.width = ''; a.noErrors(); };
/* Regeln je Seite: keine Knöpfe in Knöpfen, nichts breiter als 375 pt */
function nvtSeite(a, was){ const D = nvtD(a); eq([...D.querySelectorAll('button button, button a, a button, summary button.nv-k, button select, button input')].map(e => e.outerHTML.slice(0, 80)), [], was + ': verschachtelte Bedienelemente'); ok(Math.max(D.documentElement.scrollWidth, nvtSc(a).scrollWidth) <= 375, `${was}: breiter als 375 pt (${D.documentElement.scrollWidth}/${nvtSc(a).scrollWidth})`); }

/* ---------- Verlauf ---------- */
test('Mehrstufig zurück mit echten Klicks: Heute → Tag → Fahrt → Leistungsprofil und wieder zurück, Tag und Fahrt bleiben gewählt', async () => {
  const a = await nvtApp(), st = nvtPlan(a); await nvtTab(a, 0); eq(nvtLbl(a), null, 'auf Heute kein Zurück-Knopf');
  await nvtTap(a, nvtD(a).querySelectorAll('.wsd')[1], 60); eq([nvtPg(a), a.$('open'), nvtLbl(a)], ['week', 1, 'Heute'], 'Dienstag aus Heute');
  await nvtTapText(a, '#fx-wkt button', 'Ganze Fahrt ansehen'); eq([nvtPg(a), a.$('lbSel'), nvtLbl(a)], ['lb-ride', a.w.__rid, 'Woche']); ok(/Training/.test(a.voll()));
  await nvtTap(a, `button[onclick="goPg('sprof')"]`); eq([nvtPg(a), nvtLbl(a)], ['sprof', 'Fahrt']);
  eq([await nvtZurueck(a), a.$('lbSel')], ['lb-ride', a.w.__rid]); eq([await nvtZurueck(a), a.$('open'), a.$('vw')], ['week', 1, null], 'Dienstag wieder offen'); ok(nvtText(a, '#fx-wkt button', 'Ganze Fahrt ansehen'), 'Tageskarte wieder da');
  eq([await nvtZurueck(a), nvtLbl(a), a.$('NV.length')], [null, null, 0]); eq(nvtPlan(a), st, 'Plan unverändert'); nvtEnde(a);
});

test('Gesamtplan → Woche → Tag → Event → zurück: Woche, Tag, Beschriftung und Scrollposition stimmen; Blättern ist kein Schritt', async () => {
  const a = await nvtApp(), D = nvtD(a); await nvtTab(a, 3); await nvtTap(a, `#fx-stplan button[onclick="goPg('overview')"]`); eq(nvtLbl(a), 'Fortschritt');
  nvtSc(a).scrollTop = 220; const y = nvtSc(a).scrollTop; ok(y > 100, 'Seite ist lang genug: ' + y);
  await nvtTap(a, '[onclick="gzZu(6)"]'); eq([nvtPg(a), a.$('vw'), nvtLbl(a), nvtSc(a).scrollTop], ['week', 6, 'Gesamtplan', 0]);
  await nvtTap(a, '[onclick="goWeek(7)"]'); eq([a.$('vw'), nvtLbl(a), a.$('NV.length')], [7, 'Gesamtplan', 2], 'Blättern');
  await nvtTap(a, D.querySelectorAll('#wt-l .wt-row')[4]); const w = a.$('JSON.stringify(wtSel)'); ok(/7/.test(w), 'Tag gewählt: ' + w);
  await nvtGeh(a, "goPg('event')"); eq([await nvtZurueck(a), a.$('vw'), a.$('JSON.stringify(wtSel)'), nvtLbl(a)], ['week', 7, w, 'Gesamtplan']); eq(D.querySelectorAll('#wt-l .wt-row')[4].getAttribute('aria-pressed'), 'true', 'Zeile markiert');
  eq([await nvtZurueck(a), nvtSc(a).scrollTop, nvtLbl(a)], ['overview', y, 'Fortschritt']); eq([await nvtZurueck(a), nvtLbl(a)], ['state', null]); nvtEnde(a);
});

test('Schleife Heute → Plan-Check → Event → Plan-Check endet: Zurück ergibt Event, Plan-Check, Heute, dann Schluss', async () => {
  const a = await nvtApp(); await nvtTab(a, 0); for (const k of ['check', 'event', 'check']) await nvtGeh(a, `goPg('${k}')`);
  eq([await nvtZurueck(a), await nvtZurueck(a), await nvtZurueck(a)], ['event', 'check', null]); eq([a.$('NV.length'), nvtLbl(a)], [0, null]); a.$('goBack()'); eq([nvtPg(a), a.$('NV.length')], [null, 0], 'weiteres Zurück bleibt auf Heute');
  await nvtGeh(a, "goPg('check')"); await nvtGeh(a, "goPg('check')"); eq(a.$('NV.length'), 1, 'dieselbe Seite erneut ist kein Schritt'); nvtEnde(a);
});

test('Untere Leiste und Logo leeren den Verlauf und die Woche; Sprung aus einer Unterseite auf einen Tab ist ein Schritt', async () => {
  const a = await nvtApp(); for (let i = 0; i < 5; i++) { await nvtTab(a, 3); await nvtGeh(a, "goPg('overview')"); await nvtGeh(a, 'gzZu(20)'); await nvtGeh(a, "goPg('event')"); ok(a.$('NV.length') === 3); await nvtTab(a, i); eq([a.$('NV.length'), nvtLbl(a), a.$('vw'), nvtPg(a)], [0, null, null, [null, 'week', 'logbook', 'state', 'more'][i]], 'Tab ' + i); }
  await nvtGeh(a, "goPg('settings')"); await nvtTap(a, 'header button[onclick="goPg(null)"], button[onclick="goPg(null)"]'); eq([nvtPg(a), a.$('NV.length')], [null, 0], 'Logo');
  await nvtTab(a, 3); await nvtTab(a, 4); eq([nvtLbl(a), a.$('NV.length')], [null, 0], 'Tab zu Tab'); await nvtGeh(a, "goPg('event')"); await nvtGeh(a, "goPg('logbook')"); eq([nvtLbl(a), await nvtZurueck(a), await nvtZurueck(a)], ['Event', 'event', 'more']); nvtEnde(a);
});

test('Fahrt → andere Fahrt ist ein eigener Schritt', async () => {
  const a = await nvtApp(), b = a.w.__rid; await nvtTab(a, 2); await nvtGeh(a, "lbOpenRide('alt')"); await nvtGeh(a, `lbOpenRide('${b}')`); await nvtGeh(a, `lbOpenRide('${b}')`); eq(a.$('NV.length'), 2, 'dieselbe Fahrt zählt nicht doppelt'); ok(/Training/.test(nvtD(a).getElementById('app').textContent));
  eq([await nvtZurueck(a), a.$('lbSel')], ['lb-ride', 'alt']); ok(/Fahrt alt/.test(a.voll()), 'zeigt wieder die erste Fahrt'); eq(await nvtZurueck(a), 'logbook'); nvtEnde(a);
});

test('Gewähltes Event bleibt: Pacing-Plan des Zwischenevents → Plan-Check → zurück', async () => {
  const a = await nvtApp({subs:[{name:'Kriterium', date:'2026-11-15', prio:'B', dist:60, hm:400}]}), id = a.$('S.p.subs[0].id'); await nvtTab(a, 1); await nvtGeh(a, "nvEvent('ev-pace', '2026-11-15')"); eq([nvtPg(a), a.$('efSel')], ['ev-pace', id]);
  await nvtGeh(a, "goPg('check')"); await nvtGeh(a, "nvEvent('ev-pace', '2027-06-20')"); eq(a.$('efSel'), 'main'); eq([await nvtZurueck(a), a.$('efSel')], ['check', id]); eq([await nvtZurueck(a), a.$('efSel')], ['ev-pace', id]); ok(/Kriterium/.test(a.voll())); nvtEnde(a);
});

test('Höchstens 30 Schritte: der älteste fällt weg, danach endet Zurück auf Heute', async () => {
  const a = await nvtApp(); await nvtTab(a, 4); for (let i = 0; i < 45; i++) await nvtGeh(a, `goPg('${i % 2 ? 'check' : 'event'}')`, 0); eq(a.$('NV.length'), 30); let n = 0; while (a.$('NV.length') && n < 99) { a.$('goBack()'); n++; } eq(n, 30); a.$('goBack()'); eq(nvtPg(a), null); nvtEnde(a);
});

test('Leerer Verlauf (nach dem Neuladen): feste Eltern, sonst Heute; der Knopf nennt genau dieses Ziel', async () => {
  const a = await nvtApp(); for (const [k, z, t] of [['pef', 'sperf', 'FTP und Leistung'], ['pcp', 'sperf', 'FTP und Leistung'], ['set-hr', 'settings', 'Einstellungen'], ['tool-tire', 'more', 'Mehr'], ['exp-fit', 'export', 'Export'], ['event', null, 'Heute'], ['lb-ride', null, 'Heute']]) { await nvtGeh(a, `NV = []; pg = '${k}'; render()`); eq([nvtLbl(a), await nvtZurueck(a)], [t, z], k); }
  nvtEnde(a);
});

test('Der Zurück-Knopf nennt immer die Seite, auf der man landet (Überschrift der Zielseite), Deutsch und Englisch, ab 44 pt, kein Überlauf', async () => {
  const a = await nvtApp({subs:[{name:'Kriterium', date:'2027-03-07', prio:'B', dist:60, hm:400}]}), D = nvtD(a), L = ['check', 'event', 'ev-saison', 'ev-pace', 'ev-fuel', 'ev-goal', 'ev-prof', 'sperf', 'pef', 'pdu', 'pcp', 'psw', 'pmor', 'sform', 'shist', 'spb', 'sprof', 'svo2', 'shg', 'slog', 'overview', 'ms', 'settings', 'set-hr', 'set-gm', 'set-ali', 'set-wx', 'plans', 'science', 'export', 'exp-fit', 'rides', 'ex', 'cycle', 'tool-tire', 'rc', 'rc-w'];
  for (const en of [false, true]) { if (en) await a.en(); await nvtTab(a, 3); let vor = null; const aus = [];
    for (const k of L) { await nvtGeh(a, `goPg('${k}')`, 0); if (nvtPg(a) !== k) continue; const h = D.querySelector('#app h1').textContent, b = D.querySelector('.nv-z'), r = b.getBoundingClientRect(), l = nvtLbl(a);
      if (vor) { const [vk, vh] = vor; if (nvtGlatt(l) !== nvtGlatt(vh) && !(vk === 'lb-ride')) aus.push(`${k}: Knopf „${l}“, Zielseite „${vh}“`); ok(b.getAttribute('aria-label').startsWith(en ? 'Back to ' : 'Zurück zu ') && b.getAttribute('aria-label').endsWith(l), 'Vorlesetext: ' + b.getAttribute('aria-label')); }
      else eq(l, en ? 'Progress' : 'Fortschritt'); ok(r.height >= 44 && r.width >= 44, `${k}: ${r.width}×${r.height}`); nvtSeite(a, (en ? 'EN ' : 'DE ') + k); vor = [k, h]; }
    eq(aus, [], en ? 'Englisch' : 'Deutsch'); }
  nvtEnde(a);
});

/* ---------- Planung, Planwechsel, Altdaten ---------- */
test('Plan bearbeiten aus einer Unterseite: Abbrechen und Übernehmen führen an denselben Ort mit demselben Verlauf zurück', async () => {
  const a = await nvtApp(), D = nvtD(a); await nvtTab(a, 4); await nvtGeh(a, "goPg('settings')"); await nvtGeh(a, "goPg('set-ali')"); const s0 = a.$('JSON.stringify(S.p)'); const b = () => [...D.querySelectorAll('[onclick="editOnly(3)"]')].find(nvtSicht); ok(b(), '„Alltag bearbeiten“ sichtbar');
  nvtSc(a).scrollTop = 90; const y = nvtSc(a).scrollTop; await nvtTap(a, b()); eq([a.$('S.step'), nvtPg(a)], [3, null], 'Planung offen'); await nvtTap(a, '[onclick="onlyCancel()"]'); eq([nvtPg(a), a.$('S.step'), nvtSc(a).scrollTop, nvtLbl(a)], ['set-ali', 0, y, 'Einstellungen'], 'Abbrechen'); eq(a.$('JSON.stringify(S.p)'), s0, 'Plan unverändert');
  await nvtTap(a, b()); await nvtTap(a, '[onclick="onlyApply()"]'); eq([nvtPg(a), a.$('S.step'), nvtLbl(a)], ['set-ali', 0, 'Einstellungen'], 'Übernehmen'); a.$('goalOpen = null; cheerShow = null; render()'); eq([await nvtZurueck(a), await nvtZurueck(a)], ['settings', 'more']);
  await nvtGeh(a, "goPg('check')"); await nvtGeh(a, 'edit()'); await nvtTap(a, '[onclick="cancelEdit()"]'); eq([nvtPg(a), nvtLbl(a)], ['check', 'Mehr'], 'ganzer Plan, abgebrochen');
  await nvtGeh(a, 'edit(); finish()'); eq([nvtPg(a), a.$('NV.length')], [null, 0], 'ganzer Plan übernommen: Heute'); nvtEnde(a);
});

test('Plan bearbeiten über einen Neustart: Abbrechen führt zu Einstellungen bzw. Heute, kein Absturz', async () => {
  const a = await nvtApp(); await nvtGeh(a, "goPg('settings')"); await nvtGeh(a, 'editOnly(3)'); a.w.save(); const b = await boot({store:a.store()}); b.$('cheerShow = null; wnShow = null; render()'); eq([b.$('S.step'), b.$('nvEdit')], [3, null]); b.$('onlyCancel()'); await b.tick(5); eq([b.$('pg'), nvtLbl(b), await nvtZurueck(b)], ['settings', 'Mehr', 'more']);
  b.$('edit()'); b.w.save(); const c = await boot({store:b.store()}); c.$('cheerShow = null; wnShow = null; cancelEdit()'); await c.tick(5); eq([c.$('pg'), c.$('NV.length')], [null, 0]); b.noErrors(); nvtEnde(c);
});

test('Kürzerer Plan und Planwechsel: gemerkte Wochen führen nicht ins Leere', async () => {
  const a = await nvtApp(); await nvtTab(a, 3); await nvtGeh(a, "goPg('overview')"); await nvtGeh(a, 'gzZu(28)'); eq(a.$('vw'), 28); await nvtGeh(a, "goPg('settings')"); await nvtGeh(a, "S.p.eventDate = '2027-03-07'; S.d.eventDate = '2027-03-07'; save(); render()"); ok(a.$('phases(S.p).slice(-1)[0].to') < 28, 'Plan ist kürzer');
  eq([await nvtZurueck(a), a.$('vw'), a.$('wtSel')], ['week', null, null], 'laufende Woche'); eq(nvtD(a).querySelectorAll('#wt-l .wt-row').length, 7); eq([await nvtZurueck(a), await nvtZurueck(a)], ['overview', 'state']);
  await nvtGeh(a, "goPg('overview')"); await nvtGeh(a, 'gzZu(6)'); await nvtTap(a, nvtD(a).querySelectorAll('#wt-l .wt-row')[3]); await nvtGeh(a, "goPg('plans')"); await nvtGeh(a, 'dupPlan(S.pid)'); const alt = a.$('S.pid'); await nvtTap(a, '[onclick^="switchTo("]'); ok(a.$('S.pid') !== alt, 'gewechselt');
  if (nvtPg(a) !== 'plans') await nvtGeh(a, "goPg('plans')"); const n = a.$('NV.map(o => [o.vw, o.wtSel, o.open])'); ok(n.every(o => o.every(v => v === null)), 'keine Wochen des alten Plans: ' + JSON.stringify(n)); while (a.$('NV.length')) { await nvtZurueck(a); ok(a.voll().length > 100, 'Seite ' + nvtPg(a)); } nvtEnde(a);
});

test('Während die Woche offen ist, wird der Plan kürzer: kein Absturz, laufende Woche', async () => {
  const a = await nvtApp(); await nvtTab(a, 1); await nvtGeh(a, 'goWeek(28)'); eq(a.$('vw'), 28); a.$("S.p.eventDate = '2027-03-07'; save(); render()"); eq([a.$('vw'), nvtD(a).querySelectorAll('#wt-l .wt-row').length], [null, 7]); nvtEnde(a);
});

test('Altdaten: Bestwerte und Bewertungen ohne vorhandene Fahrt bleiben Text, alle Kartenseiten laufen', async () => {
  const a = await nvtApp({ohneFahrt:true}); a.$(`S.pb = {m5:{w:300, day:'2026-10-20', n:'Fahrt alt', id:'alt'}, m20:{w:260, day:'2026-10-01', n:'weg', id:'zz'}, d5:{w:700, day:'2026-09-01'}}; S.p.exe = {'1-1':{rid:'fort', at:1, day:'2026-11-10', score:80, grade:'Gut', verdict:'ok', msgs:[], acts:[], plan:'Schwelle 3×12'}}; ['subs', 'recW', 'startDate', 'ftpH'].forEach(k => { delete S.p[k]; }); save()`);
  const b = await boot({store:a.store()}); b.$('cheerShow = null; wnShow = null; goalOpen = null'); b.page('spb'); eq([...nvtD(b).querySelectorAll('[onclick^="lbOpenRide("]')].map(e => e.getAttribute('onclick')), ["lbOpenRide('alt')"], 'nur die vorhandene Fahrt ist antippbar'); ok(/260 W/.test(b.voll()) && /700 W/.test(b.voll()), 'übrige Werte bleiben stehen');
  b.page('week'); const K = b.det(1); ok(/Bewertung deiner Fahrt/.test(K.textContent) && !/Ganze Fahrt ansehen/.test(K.textContent), 'kein Knopf ohne Fahrt'); for (const k of ['state', 'overview', 'rides', 'event', 'ev-saison']) { b.page(k); ok(!/undefined|NaN/.test(b.text()), k); } b.noErrors(); nvtEnde(a);
});

/* ---------- Sprünge ---------- */
test('Hinweis und Suche springen ohne Zwischenseite ans Feld, Zurück führt zum Ausgangspunkt samt Scrollposition', async () => {
  const a = await nvtApp(), D = nvtD(a); await nvtTab(a, 3); nvtSc(a).scrollTop = 250; const y = nvtSc(a).scrollTop; ok(y > 100);
  await nvtGeh(a, `dykGo("dykSet('settings','hr')")`, 150); eq([nvtPg(a), D.activeElement.id, a.$('NV.length'), nvtLbl(a)], ['set-hr', 'hrMaxI', 1, 'Fortschritt']); eq([await nvtZurueck(a), nvtSc(a).scrollTop, nvtLbl(a)], ['state', y, null]);
  await nvtGeh(a, `dykGo("dykSet('settings','hr')")`); await nvtZurueck(a); await a.tick(150); eq([nvtPg(a), nvtSc(a).scrollTop], ['state', y], 'verspätetes Scrollen des Sprungs stört nicht');
  await nvtTab(a, 4); const q = D.getElementById('sr-q'); q.value = 'Puls'; q.dispatchEvent(new a.w.Event('input', {bubbles:true})); await a.tick(30); const h = a.$('srFind("Puls").length'); ok(h > 0); await nvtTap(a, '#sr-res button', 150); ok(nvtPg(a) !== 'more', 'Treffer geöffnet: ' + nvtPg(a)); eq([a.$('NV.length'), nvtLbl(a), await nvtZurueck(a)], [1, 'Mehr', 'more'], 'Suche');
  nvtEnde(a);
});

test('Jeder „Wusstest du schon?“-Hinweis ist genau ein Schritt: Zurück führt von jedem Ziel nach Fortschritt, der Plan bleibt unverändert', async () => {
  const a = await nvtApp({subs:[{name:'Kriterium', date:'2027-03-07', prio:'B', dist:60, hm:400}]}), G = a.$('DYK.map(t => [t[0], t[3]])'), aus = [], st = a.$('JSON.stringify(S)'), p0 = nvtPlan(a); let n = 0, heute = 0;
  for (const [k, act] of G) { a.$(`S = JSON.parse(${JSON.stringify(st)}); hsEdit = false; navGo('state')`); await a.tick(0); a.w.__act = act; a.$('dykGo(__act)'); await a.tick(0); if (a.$('NV.length') > 1) aus.push(k + ': ' + a.$('NV.length') + ' Schritte'); if (nvtPlan(a) !== p0) aus.push(k + ': Plan geändert');
    if (a.$('pg') !== 'state' && !a.$('S.step')) { n++; const z = a.$('pg'); if (z === null) { heute++; if (nvtLbl(a) !== 'Fortschritt') aus.push(k + ': Heute ohne Zurück-Knopf'); } a.$('goBack()'); if (a.$('pg') !== 'state') aus.push(`${k} (${z}): zurück nach ${a.$('pg')}`); } }
  eq(aus, []); ok(n > 40, 'Ziele geprüft: ' + n); ok(heute > 3, 'davon auf Heute: ' + heute); nvtEnde(a);
});

test('Der Rechner-Knopf in „Wissen“ führt zur Ernährungsstrategie und zurück', async () => {
  const a = await nvtApp(); await nvtTab(a, 4); await nvtGeh(a, "wOpen('w-waehrend')", 120); await nvtTapText(a, '#app button', 'Ausführliche Ernährungsstrategie', 60); eq([nvtPg(a), nvtLbl(a)], ['ev-fuel', 'Wissen']); eq([await nvtZurueck(a), await nvtZurueck(a)], ['science', 'more']); nvtEnde(a);
});

test('Coach: Seitenwechsel und Zurück setzen „Rückgängig“ des Gedächtnisses weiter zurück (coVlNavReset)', async () => {
  const a = await nvtApp(); for (const c of ["goPg('check')", 'goBack()', "navGo('more')"]) { a.$('coGdUndo = {t:1}; coVlSetAsk = true'); await nvtGeh(a, c); eq(a.$('[coGdUndo, coVlSetAsk]'), [null, false], c); }
  a.$('coGdUndo = {t:1}'); await nvtGeh(a, "goPg('settings', true)"); await nvtTap(a, '.nv-z'); eq(a.$('coGdUndo'), null, 'per Knopf'); nvtEnde(a);
});

/* ---------- Scrollposition ---------- */
test('Scrollposition kommt zurück: installierte App (#sc) und Browser (Fenster)', async () => {
  const a = await nvtApp(); await nvtTab(a, 3); nvtSc(a).scrollTop = 400; const y = nvtSc(a).scrollTop; ok(y >= 300, 'lang genug'); await nvtGeh(a, "goPg('sform')"); eq(nvtSc(a).scrollTop, 0, 'neue Seite beginnt oben'); eq([await nvtZurueck(a), nvtSc(a).scrollTop], ['state', y]); nvtEnde(a);
  const b = await nvtApp({browser:true}), E = nvtD(b).scrollingElement; b.w.scrollTo = (x, t) => { E.scrollTop = typeof x === 'object' ? x.top : t; }; /* die Testumgebung schaltet scrollTo sonst ab */
  await nvtTab(b, 3); E.scrollTop = 400; const z = b.w.scrollY; ok(z >= 300, 'Fenster scrollt: ' + z); await nvtGeh(b, "goPg('sform')"); eq(b.w.scrollY, 0); eq([await nvtZurueck(b), b.w.scrollY], ['state', z]); nvtEnde(b);
});

/* ---------- Karten: [Name, Startseite, Auswahl oder Funktion, Ziel, Bedingung] ---------- */
const nvtPacing = (a, id) => [...nvtD(a).querySelectorAll(`[data-ev="${id}"] button`)].find(e => /ev-pace/.test(e.getAttribute('onclick')));
const nvtZu = a => [
  ['Countdown', 'state', '#fx-fos .fo-cd', 'event'], ['Skyline', 'state', '#fx-fos button:has(#fo-sky)', 'overview'], ['Summenzeile', 'state', '.fo-tw', 'logbook'],
  ...[0, 1, 2, 3, 4, 5, 6].map(i => ['Tag ' + i, 'state', () => nvtD(a).querySelectorAll('.fo-dy button')[i], 'week', () => a.$('open') === i && nvtD(a).querySelectorAll('#wt-l .wt-row')[i].getAttribute('aria-pressed') === 'true']),
  ['Wochenkopf', 'week', 'h2 button', 'overview'],
  ['Zwischenevent im Gesamtplan', 'overview', '.gz-ev:not(.gz-end) button.gz-et', 'ev-saison', () => { const e = nvtD(a).querySelector(`[data-ev="${a.$('S.p.subs[0].id')}"]`); return nvtSicht(e) && e.classList.contains('dyk-hit'); }],
  ['Hauptevent im Gesamtplan', 'overview', '.gz-end button.gz-et', 'event'],
  ['Bestwert', 'spb', () => nvtD(a).querySelector(`#app section button[onclick="lbOpenRide('${a.w.__rid}')"]`), 'lb-ride', () => a.$('lbSel') === a.w.__rid],
  ['Belastung', 'lb-ride', `button.nv-k[onclick="goPg('sform')"]`, 'sform'], ['Leistung (NP)', 'lb-ride', `button.nv-k[onclick="goPg('sprof')"]`, 'sprof'], ['FTP verwendet', 'lb-ride', `button.nv-k[onclick="goPg('sperf')"]`, 'sperf'],
  ['Hochgeladene Fahrt', 'rides', `[onclick="lbOpenRide('alt')"]`, 'lb-ride', () => a.$('lbSel') === 'alt'],
  ['Event-Karte Zielzeit', 'ev-saison', `[data-ev="main"] button[onclick="goPg('ev-goal')"]`, 'ev-goal'], ['Event-Karte Form', 'ev-saison', `[data-ev="main"] button[onclick="goPg('sform')"]`, 'sform'],
  ['Event-Karte Pacing', 'ev-saison', () => nvtPacing(a, 'main'), 'ev-pace', () => a.$('efSel') === 'main'], ['Event-Karte Pacing Zwischenevent', 'ev-saison', () => nvtPacing(a, a.$('S.p.subs[0].id')), 'ev-pace', () => a.$('efSel === S.p.subs[0].id')],
  ['Plan-Check Zielzeit', 'check', '#fx-pc .ps-kf button', 'ev-goal'], ['Plan-Check FTP-Prognose', 'check', `button[onclick="goPg('sperf')"]`, 'sperf'],
  ['Selbst eintragen', 'state', () => nvtText(a, '#app button', a.$('S.lang') === 'en' ? 'Enter it yourself' : 'Selbst eintragen') || nvtD(a).querySelector(`button.ghost[onclick="dykSet('settings','hr')"]`), 'set-hr', () => nvtD(a).activeElement.id === 'hrMaxI' && nvtSicht(nvtD(a).activeElement)]
];
test('Jede Karte führt per Klick zu ihrer Seite und zurück; ab 44 pt, keine Knöpfe in Knöpfen, kein Überlauf bei 375 pt, Deutsch und Englisch, Plan unverändert', async () => {
  const a = await nvtApp({subs:[{name:'Kriterium', date:'2027-03-07', prio:'A', dist:60, hm:400}]}), D = nvtD(a); a.$('S.fold = {...(S.fold || {}), up:true}; save()'); const st = nvtPlan(a);
  for (const en of [false, true]) { if (en) { await a.en(); await a.tick(30); a.w.__iMiss = new Map(); }
    for (const [name, von, s, ziel, da] of nvtZu(a)) { const m = (en ? 'EN ' : 'DE ') + name; await nvtTab(a, 4); if (von === 'lb-ride') await nvtGeh(a, `lbOpenRide('${a.w.__rid}')`); else if (von === 'state') await nvtTab(a, 3); else if (von === 'week') await nvtTab(a, 1); else await nvtGeh(a, `goPg('${von}')`);
      nvtSeite(a, m); const e = typeof s === 'string' ? [...D.querySelectorAll(s)].find(nvtSicht) : s(); ok(nvtSicht(e), m + ': nicht sichtbar'); eq(e.tagName, 'BUTTON', m); const r = e.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44, `${m}: ${r.width}×${r.height}`); if (en) ok(!/öffnen/.test(e.title), m + ': Titel deutsch: ' + e.title);
      const n = a.$('NV.length'); e.click(); await a.tick(130); eq(nvtPg(a), ziel, m); if (da) ok(da(), m + ': falscher Zustand'); eq(a.$('NV.length'), n + 1, m + ': ein Schritt'); nvtSeite(a, m + ' Ziel'); eq(await nvtZurueck(a), von, m + ': zurück'); }
    if (en) eq(nvtFehlt(a), [], 'fehlende Übersetzungen'); }
  eq(nvtPlan(a), st, 'Plan unverändert'); nvtEnde(a);
});

test('Tagesknöpfe in „Diese Woche“ überlappen sich und ihre Nachbarn nicht', async () => {
  const a = await nvtApp(), D = nvtD(a); await nvtTab(a, 3); await a.tick(50); const L = [...D.querySelectorAll('.fo-dy button')], F = L.map(e => e.getBoundingClientRect()); eq(L.length, 7);
  F.slice(1).forEach((r, i) => ok(r.left >= F[i].right - .5, `Tag ${i} und ${i + 1}: ${F[i].right}/${r.left}`)); L.forEach((e, i) => { e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); for (const y of [r.top + 2, r.top + r.height / 2, r.bottom - 2]) { const t = D.elementFromPoint(r.left + r.width / 2, y); ok(t && e.contains(t), `Tag ${i} bei ${Math.round(y - r.top)} pt verdeckt von ${t && (t.className || t.tagName)}`); } }); nvtEnde(a);
});

test('Meilenstein: nur der nächste mit eigener Seite ist ein Knopf (Fitness-Checks, Zwischenevent, Renntag)', async () => {
  const a = await nvtApp(), D = nvtD(a);
  a.$('rcWeeks = () => [1, 2, 3, 4].map(w => ({w, n:5, nd:5, dm:300, pm:300, rec:w === 4, live:false}))'); await nvtTab(a, 3); let b = [...D.querySelectorAll('button.fo-ms')]; eq(b.length, 1); ok(/Fitness-Check/.test(b[0].textContent), b[0].textContent); ok(b[0].getBoundingClientRect().height >= 44); await nvtTap(a, b[0]); eq([nvtPg(a), await nvtZurueck(a)], ['ms', 'state']);
  a.$('testWeeks = () => []; testDoneWks = () => [1]; rcStreak = () => ({cur:-99, best:0})'); a.setNow(at(2027, 6, 16)); a.$("cheerShow = null; S.arch = []; render()"); await nvtTab(a, 3); a.$('cheerShow = null; render()'); b = [...D.querySelectorAll('button.fo-ms')]; ok(b.length === 1 && /Renntag/.test(b[0].textContent), [...D.querySelectorAll('.fo-ms')].map(e => e.tagName + ' ' + e.textContent).join(' | ')); await nvtTap(a, b[0]); eq([nvtPg(a), await nvtZurueck(a)], ['event', 'state']); nvtEnde(a);
});

test('Ohne Event: Countdown führt zum Gesamtplan, das Planende bleibt Text', async () => {
  const a = await nvtApp({d:{goal:'ftp', ftpGoal:260, eventDate:'', dist:'', hm:''}}), D = nvtD(a); await nvtTab(a, 3); await nvtTap(a, '#fx-fos .fo-cd'); eq(nvtPg(a), 'overview'); ok(D.querySelector('.gz-end .gz-et') && !D.querySelector('button.gz-et'), 'Planende ist kein Knopf'); nvtSeite(a, 'Gesamtplan'); eq(await nvtZurueck(a), 'state'); nvtEnde(a);
});

test('Ohne Leistungsmesser: Karten und Rennknöpfe laufen, ohne Leistung keine Kachel zum Leistungsprofil', async () => {
  const a = await nvtApp({ohneFahrt:true, d:{noPwr:true}}); a.$('S.p.noPwr = true; S.man[0].np = null; S.man[0].tss = null; save(); render()'); await nvtTab(a, 3); for (const [s, z] of [['#fx-fos .fo-cd', 'event'], ['#fx-fos button:has(#fo-sky)', 'overview']]) { await nvtTap(a, s); eq(nvtPg(a), z); eq(await nvtZurueck(a), 'state'); }
  await nvtGeh(a, "lbOpenRide('alt')"); ok(!nvtD(a).querySelector(`button.nv-k[onclick="goPg('sprof')"]`), 'ohne NP keine Kachel'); nvtSeite(a, 'Fahrt'); nvtEnde(a);
});

/* ---------- Knöpfe in der Tageskarte ---------- */
/* Tageskarte des Tages i mit offenen Details; aufklappen über die Überschrift wie am Bildschirm */
async function nvtTag(a, i, auf){ await nvtTap(a, nvtD(a).querySelectorAll('#wt-l .wt-row')[i]); const K = () => nvtD(a).getElementById('fx-wkt'), b = K().querySelector('.wt-det'); if (b.getAttribute('aria-expanded') !== 'true') await nvtTap(a, b); if (auf) { const s = [...K().querySelectorAll('summary')].find(x => nvtSicht(x) && x.textContent.startsWith(auf)); ok(s, `„${auf}“ fehlt`); s.click(); await nvtRuhe(a, 20); } return K(); }
const nvtKnopf = (a, txt) => { const b = nvtText(a, '#fx-wkt button', txt); ok(b, `Knopf „${txt}“ fehlt`); const r = b.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44, `${txt}: ${r.width}×${r.height}`); ok(r.right <= 375, txt + ' ragt hinaus'); return b; };

test('„Ganze Fahrt ansehen“ in der Woche: öffnet die bewertete Fahrt, Zurück zeigt denselben Tag; Englisch', async () => {
  const a = await nvtApp(), st = nvtPlan(a); await nvtTab(a, 1); for (const en of [false, true]) { if (en) { await a.en(); await a.tick(30); a.w.__iMiss = new Map(); } await nvtTag(a, 1); nvtSeite(a, 'Woche');
    await nvtTap(a, nvtKnopf(a, en ? 'View full ride' : 'Ganze Fahrt ansehen'), 60); eq([nvtPg(a), a.$('lbSel'), nvtLbl(a)], ['lb-ride', a.w.__rid, en ? 'Week' : 'Woche']); eq([await nvtZurueck(a), a.$('open')], ['week', 1]); nvtKnopf(a, en ? 'View full ride' : 'Ganze Fahrt ansehen'); if (en) eq(nvtFehlt(a), []); }
  eq(nvtPlan(a), st); nvtEnde(a);
});

test('Renntag: „Pacing-Plan“ und „Ernährungsstrategie“ öffnen das Hauptevent, in der Vorschau und in der Rennwoche, Zurück zeigt den Renntag; auch ohne Leistungsmesser', async () => {
  for (const ohne of [false, true]) { const a = await nvtApp({ohneFahrt:true, d:ohne ? {noPwr:true} : {}, subs:[{name:'Kriterium', date:'2026-11-15', prio:'B', dist:60, hm:400}]}), tot = a.$('phases(S.p).slice(-1)[0].to');
    for (const jetzt of [false, true]) { if (jetzt) { a.setNow(at(2027, 6, 16)); a.$('cheerShow = null; render(); cheerShow = null; goalOpen = null; render()'); eq(a.$('S.wk'), tot, 'Rennwoche läuft'); } const st = nvtPlan(a);
      for (const [txt, z] of [['Pacing-Plan', 'ev-pace'], ['Ernährungsstrategie', 'ev-fuel']]) { a.$('efSel = S.p.subs[0].id; evFT = 2'); await nvtTab(a, 1); if (!jetzt) await nvtGeh(a, `goWeek(${tot})`); await nvtTag(a, 6, 'Verpflegung'); ok(/Eventtag/.test(nvtD(a).getElementById('fx-wkt').textContent)); nvtSeite(a, 'Renntag');
        await nvtTap(a, nvtKnopf(a, txt), 60); eq([nvtPg(a), a.$('efSel'), nvtLbl(a)], [z, 'main', 'Woche'], txt); ok(a.voll().includes('Testrennen'), 'Seite nennt das Event'); nvtSeite(a, z); eq([await nvtZurueck(a), a.$('vw'), a.$('open')], ['week', jetzt ? null : tot, 6], 'zurück zum Renntag'); }
      eq(nvtPlan(a), st); }
    nvtEnde(a); }
});

test('Renntag auf Englisch: Knöpfe übersetzt, richtiges Ziel', async () => {
  const a = await nvtApp(); await a.en(); await a.tick(30); await nvtTab(a, 1); a.w.__iMiss = new Map(); await nvtGeh(a, "goWeek(99)"); await nvtTag(a, 6); const b = nvtD(a).querySelector('#fx-wkt button.exl[onclick^="nvEvent(\'ev-fuel\'"]'); ok(b); b.closest('details').querySelector('summary').click(); await a.tick(20); ok(!/Ernährung|Pacing-Plan/.test(b.parentNode.textContent), b.parentNode.textContent); nvtSeite(a, 'EN'); await nvtTap(a, b, 60); eq([nvtPg(a), nvtLbl(a)], ['ev-fuel', 'Week']); eq(nvtFehlt(a), []); nvtEnde(a);
});

test('„Ort festlegen“ in der Kleidung des Tages: führt ans Ortsfeld und zurück zum Tag', async () => {
  const a = await nvtApp(), i = a.$('S.plan.findIndex((x, k) => k >= todayIdx() && x.m && !x.parts)'); ok(i >= 2, 'Trainingstag ab heute: ' + i); await nvtTab(a, 1); await nvtTag(a, i, 'Kleidung'); nvtSeite(a, 'Kleidung'); await nvtTap(a, nvtKnopf(a, 'Ort festlegen'), 150); eq([nvtPg(a), nvtD(a).activeElement.id, nvtLbl(a), a.$('NV.length')], ['set-wx', 'wxQ', 'Woche', 1]); eq([await nvtZurueck(a), a.$('open')], ['week', i]);
  await a.en(); await a.tick(30); a.w.__iMiss = new Map(); a.$('render()'); const b = nvtD(a).querySelector(`#fx-wkt button[onclick="dykSet('settings','wx')"]`); ok(b && !/festlegen/.test(b.textContent), 'Englisch: ' + (b && b.textContent)); eq(nvtFehlt(a), []); nvtEnde(a);
});

/* ---------- Korrekturrunde 1 ---------- */
test('Über Nacht offen: Zurück in die Woche zeigt den neuen Tag, nicht den gestern geöffneten', async () => {
  const a = await nvtApp(); await nvtTab(a, 3); await nvtTap(a, nvtD(a).querySelectorAll('.fo-dy button')[1], 60); eq(a.$('open'), 1); await nvtGeh(a, "goPg('event')"); a.setNow(at(2026, 11, 12)); await nvtGeh(a, 'render(); cheerShow = null; render()');
  eq([await nvtZurueck(a), a.$('open'), a.$('wtSel')], ['week', null, null]); eq([...nvtD(a).querySelectorAll('#wt-l .wt-row')].findIndex(e => e.getAttribute('aria-pressed') === 'true'), 3, 'Donnerstag, heute'); eq(await nvtZurueck(a), 'state'); nvtEnde(a);
});

test('Renntag eines Zwischenevents: Knöpfe öffnen genau dieses Event, Deutsch und Englisch', async () => {
  const a = await nvtApp({ohneFahrt:true, subs:[{name:'Kriterium', date:'2026-11-15', prio:'B', dist:60, hm:400}]}), id = a.$('S.p.subs[0].id'), st = nvtPlan(a);
  for (const [txt, z] of [['Pacing-Plan', 'ev-pace'], ['Ernährungsstrategie', 'ev-fuel']]) { a.$("efSel = 'main'; evFT = 2"); await nvtTab(a, 1); await nvtTag(a, 6, 'Verpflegung'); nvtSeite(a, 'Renntag'); await nvtTap(a, nvtKnopf(a, txt), 60); eq([nvtPg(a), a.$('efSel')], [z, id]); ok(/Kriterium/.test(a.voll())); eq([await nvtZurueck(a), a.$('open'), a.$('efSel')], ['week', 6, 'main']); }
  await a.en(); await a.tick(30); a.w.__iMiss = new Map(); a.$('render()'); eq(nvtD(a).querySelectorAll('#fx-wkt button.exl[onclick^="nvEvent("]').length, 2); eq(nvtFehlt(a), []); { const k = nvtD(a).querySelector('#fx-wkt button.exl[onclick^="nvEvent("]').parentElement; ok(!k.previousElementSibling && k.nextElementSibling, 'Knöpfe stehen vor den Textblöcken'); } eq(nvtPlan(a), st); nvtEnde(a);
});

test('Renntag ohne Strecke: keine Knöpfe zu Pacing und Ernährung, auch nicht mit einem fremden Event', async () => {
  const zahl = async (o, w) => { const a = await nvtApp({ohneFahrt:true, ...o}); await nvtTab(a, 1); if (w) await nvtGeh(a, 'goWeek(99)'); await nvtTag(a, 6); const n = nvtD(a).querySelectorAll('#fx-wkt .exl[onclick^="nvEvent("]').length; nvtEnde(a); return n; };
  const sub = d => [{name:'Kriterium', date:'2026-11-15', prio:'B', dist:60, hm:400, ...d}];
  eq(await zahl({subs:sub()}, true), 2, 'Hauptevent mit Strecke'); eq(await zahl({d:{dist:'', hm:''}, subs:sub()}, true), 0, 'Hauptevent ohne Strecke'); eq(await zahl({d:{dist:'', hm:''}, subs:sub()}), 0, 'nur das Zwischenevent hat eine Strecke: Die Seiten zeigen dann das Hauptevent');
  const a = await nvtApp({ohneFahrt:true, subs:sub()}); a.$("S.p.subs[0].dist = ''; S.p.subs[0].hm = ''; save(); render()"); const da = a.$("efList(S.p).some(q => q.date === '2026-11-15')"); await nvtTab(a, 1); await nvtTag(a, 6); eq(nvtD(a).querySelectorAll('#fx-wkt .exl[onclick^="nvEvent("]').length, da ? 2 : 0, 'Zwischenevent ohne Strecke'); nvtEnde(a);
});

test('Zusammengefasste Fahrt: „Ganze Fahrt ansehen“ öffnet beide Abschnitte, Zurück zeigt den Tag', async () => {
  const a = await nvtApp({ohneFahrt:true}), A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training'); a.$("mfAfterImport(['2026-11-10'])"); a.w.mfJoin(A, B); const gid = a.$(`mfGid('${A}')`); eq(a.$("S.p.exe['1-1'].rid"), gid); a.$('exeShow = null; cheerShow = null; render()');
  await nvtTab(a, 1); await nvtTag(a, 1); await nvtTap(a, nvtKnopf(a, 'Ganze Fahrt ansehen'), 60); eq([nvtPg(a), a.$('lbSel')], ['lb-ride', gid]); ok(/2 Abschnitte/.test(a.text()) && !/nicht mehr gespeichert/.test(a.text())); nvtSeite(a, 'Fahrt'); eq([await nvtZurueck(a), a.$('open')], ['week', 1]); nvtEnde(a);
});

test('Pendeltag: die Bewertung von Hin- und Rückweg führt jeweils zur eigenen Fahrt', async () => {
  const a = await nvtApp({ohneFahrt:true}); a.$(`S.plan[1] = {t:'com', n:'Pendeln', m:60, parts:[{lbl:'Hinweg', m:30, lo:56, hi:70}, {lbl:'Rückweg', m:30, lo:56, hi:70}]}; save()`);
  const L = [mfImp(a, mfRideR(mfT(7, 30), [[1800, 150, 120]], 'Hin'), 'Hin'), mfImp(a, mfRideR(mfT(17, 30), [[1800, 150, 118]], 'Rück'), 'Rück')]; eq(a.$('exePArr(1, 1).map(e => e && e.rid)'), L); a.$('exeShow = null; cheerShow = null; render()'); await nvtTab(a, 1);
  for (const p of [0, 1]) { await nvtTag(a, 1); await nvtTap(a, [...nvtD(a).querySelectorAll('#fx-wkt button')].filter(e => /\/100 ansehen/.test(e.textContent))[p]); const b = nvtText(a, '.exov button', 'Ganze Fahrt ansehen'); ok(b && b.getBoundingClientRect().height >= 44, 'Knopf in der Bewertung'); await nvtTap(a, b, 60); eq([nvtPg(a), a.$('lbSel'), a.$('exeShow')], ['lb-ride', L[p], null]); ok(!nvtD(a).querySelector('.exov')); eq([await nvtZurueck(a), a.$('open')], ['week', 1]); }
  nvtEnde(a);
});

test('Gezielter Sprung auf „Heute“ behält Zurück: Hinweis und Suche; untere Leiste und Logo leeren, „Startseite anpassen“ endet', async () => {
  const a = await nvtApp(), D = nvtD(a); await nvtTab(a, 3); nvtSc(a).scrollTop = 200; const y = nvtSc(a).scrollTop;
  await nvtGeh(a, `dykGo("heroTab='feel';goPg(null)")`); eq([nvtPg(a), nvtLbl(a), a.$('NV.length')], [null, 'Fortschritt', 1]); nvtSeite(a, 'Heute'); const r = D.querySelector('.nv-z').getBoundingClientRect(); ok(r.height >= 44); eq([await nvtZurueck(a), nvtSc(a).scrollTop, nvtLbl(a)], ['state', y, null]);
  await nvtGeh(a, "dykGo('hsDykDar()')", 120); eq([a.$('hsEdit'), nvtLbl(a)], [true, 'Fortschritt']); eq([await nvtZurueck(a), a.$('hsEdit')], ['state', false]);
  await nvtTab(a, 4); a.$("srHits = [{go:() => hsDyk()}]; srGo(0)"); await a.tick(120); eq([nvtPg(a), nvtLbl(a), await nvtZurueck(a)], [null, 'Mehr', 'more'], 'Suche');
  for (const s of ['.bnav button', 'header button[onclick="goPg(null)"]']) { await nvtTab(a, 3); await nvtGeh(a, "dykGo('hsDyk()')", 100); eq(nvtLbl(a), 'Fortschritt'); await nvtTap(a, s); eq([nvtPg(a), nvtLbl(a), a.$('NV.length')], [null, null, 0], s); } nvtEnde(a);
});

/* ---------- Paket C: Event-Karte, Plan-Check, Hinweis ---------- */
test('Event-Karte: Zielzeit nur beim Hauptevent antippbar; ohne Strecke und bei nur einem Event keine toten Knöpfe; Art-Chips bleiben eigene Knöpfe', async () => {
  const a = await nvtApp({subs:[{name:'Kriterium', date:'2027-03-07', prio:'B', dist:60, hm:400}, {name:'Ohne Strecke', date:'2027-04-11', prio:'C'}]}), D = nvtD(a), I = a.$('S.p.subs.map(s => s.id)'); a.$("S.p.subs[1].dist = ''; S.p.subs[1].hm = ''; save()"); await nvtGeh(a, "goPg('ev-saison')");
  const go = id => [...D.querySelectorAll(`[data-ev="${id}"] .grid > button`)].map(e => (e.getAttribute('onclick').match(/ev-goal|sform|ev-pace/) || ['?'])[0]);
  eq([go('main'), go(I[0])], [['ev-goal', 'sform', 'ev-pace'], ['sform', 'ev-pace']]); ok(!go(I[1]).includes('ev-pace') && !go(I[1]).includes('ev-goal'), 'ohne Strecke: ' + go(I[1])); nvtSeite(a, 'Event-Karten');
  const chip = [...D.querySelectorAll(`[data-ev="${I[0]}"] [role=group] button`)].find(e => e.getAttribute('aria-pressed') === 'false'); ok(chip && !chip.closest('button.nv-k'), 'Chip eigenständig'); chip.click(); await a.tick(30); eq([nvtPg(a), a.$('NV.length')], ['ev-saison', 1], 'Chip wechselt die Seite nicht');
  const b = await nvtApp(); await nvtGeh(b, "goPg('ev-saison')"); await nvtTap(b, nvtPacing(b, 'main')); eq([nvtPg(b), await nvtZurueck(b)], ['ev-pace', 'ev-saison'], 'nur Hauptevent'); b.noErrors(); nvtEnde(a);
});

test('Plan-Check je Ziel: FTP-Ziel und Fitness führen zu „Leistung“, Event ohne Strecke und ohne Leistungsmesser ohne tote Knöpfe', async () => {
  const go = a => [...nvtD(a).querySelectorAll('#app section > button.nv-k, #app .ps-kf button')].map(e => e.getAttribute('onclick')), f = "goPg('sperf')", z = "goPg('ev-goal')";
  for (const [was, d, js, soll] of [['Event', {}, '', [z, f]], ['ohne Strecke', {dist:'', hm:''}, '', null], ['ohne Leistungsmesser', {}, 'S.p.noPwr = true', [z]], ['FTP-Ziel', {goal:'ftp', ftpGoal:260, eventDate:'', dist:'', hm:''}, '', [f, f]], ['Fitness', {goal:'fitness', eventDate:'', dist:'', hm:''}, '', [f, f]]]) {
    const a = await nvtApp({d}); if (js) a.$(js + '; save(); render()'); await nvtTab(a, 3); await nvtGeh(a, "goPg('check')"); a.$('goalOpen = null; render()'); const L = go(a); if (soll) eq(L, soll, was); else ok(!L.includes(z), was + ': ' + L);
    for (let i = 0; i < L.length; i++) { const e = [...nvtD(a).querySelectorAll('#app section > button.nv-k, #app .ps-kf button')][i], r = e.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44, `${was}: ${r.width}×${r.height}`); await nvtTap(a, e); ok(L[i].includes(nvtPg(a)), was); nvtSeite(a, was + ' Ziel'); eq(await nvtZurueck(a), 'check', was); } nvtSeite(a, was); nvtEnde(a); }
});

test('Knöpfe aus Plan-Check und Saison (F81) führen richtig zurück: Gesamtplan, Formkurve, Events bearbeiten, Strecke eintragen, Zielzeit festlegen, Optionen', async () => {
  const a = await nvtApp({subs:[{name:'Kriterium', date:'2027-03-07', prio:'B', dist:60, hm:400}]}); await nvtTab(a, 3); await nvtGeh(a, "goPg('check')"); await nvtGeh(a, "goPg('ev-subs')"); const st = nvtPlan(a);
  for (const [t, z] of [['Gesamtplan', 'overview'], ['Formkurve', 'sform']]) { await nvtTapText(a, '.ps-kn button', t); eq([nvtPg(a), await nvtZurueck(a), nvtLbl(a)], [z, 'ev-subs', 'Plan-Check'], t); }
  nvtSc(a).scrollTop = 200; const y = nvtSc(a).scrollTop; await nvtTapText(a, '#app button', 'Events bearbeiten', 100); eq(a.$('S.step'), 4); a.$('goBack()'); await a.tick(80); for (let i = 0; i < 5 && a.$('S.step'); i++) await nvtGeh(a, 'typeof cancelEdit === "function" ? cancelEdit() : goBack()');
  eq([a.$('S.step'), nvtPg(a), nvtLbl(a), nvtSc(a).scrollTop], [0, 'ev-subs', 'Plan-Check', y], 'Bearbeiten abgebrochen'); await nvtZurueck(a);
  await nvtGeh(a, "pcSetTgt('4:30', 'dash')", 120); eq([nvtPg(a), nvtD(a).activeElement.id], ['event', 'evMyT']); await nvtGeh(a, 'evClose()'); eq([await nvtZurueck(a), nvtLbl(a)], ['check', 'Fortschritt'], 'Zielzeit festlegen');
  await nvtGeh(a, "openGoal('dash')"); eq([nvtPg(a), a.$('NV.length')], ['check', 1]); await nvtGeh(a, 'closeGoal()'); eq([nvtPg(a), await nvtZurueck(a)], ['check', 'state'], 'Optionen'); eq(nvtPlan(a), st, 'Plan unverändert'); nvtEnde(a);
});

test('Hinweis „Zurück und antippbare Karten“: erst ab Planstart, Knopf und Neuigkeit führen auf den heutigen Tag in „Diese Woche“, dann zurück', async () => {
  const a = await nvtApp(), D = nvtD(a); ok(a.$("DYK.find(t => t[0] === 'nvk')[4]()")); ok(a.$('!!WN_DATA[288]')); await nvtTab(a, 0);
  await nvtGeh(a, "dykGo(DYK.find(t => t[0] === 'nvk')[3])", 150); eq([nvtPg(a), D.activeElement.closest('.fo-dt') !== null, nvtLbl(a)], ['state', true, 'Heute']); ok(nvtSicht(D.activeElement)); await nvtTap(a, D.activeElement); eq(nvtPg(a), 'week'); eq([await nvtZurueck(a), await nvtZurueck(a)], ['state', null]);
  await a.en(); a.$("dykPut({cur:'nvk', day:iso(0), hide:'', off:false}); navGo(null); render()"); await a.tick(30); const t = nvtD(a).querySelector('#app').innerText; ok(/takes you back the way you came/.test(t) && /Go to the days/.test(t) && !/führt dich/.test(t), 'Hinweis auf Englisch');
  const b = await nvtApp({ohneFahrt:true, d:{startDate:'2026-12-07'}}); eq([b.$("DYK.find(t => t[0] === 'nvk')[4]()"), b.$('hasStarted(S.p)')], [false, false], 'vor dem Start'); await nvtTab(b, 0); await nvtGeh(b, "dykGo('nvDyk()')", 200); eq([nvtPg(b), nvtD(b).activeElement === nvtD(b).querySelector('#fx-fos .fo-cd')], ['state', true], 'Knopf der Neuigkeiten vor dem Start: Saisonkarte'); eq(await nvtZurueck(b), null); b.noErrors(); nvtEnde(a);
});

/* ---------- F83: Wischen vom linken Rand (installierte iPhone-App) ---------- */
/* künstliche Berührung; an: Listener wie in der installierten App. Echte Finger prüft tools/test.py --finger */
const zwtF = (a, t, L, ziel) => { const D = nvtD(a), z = ziel || D.querySelector('#app'), T = L.map(([x, y], i) => new a.w.Touch({identifier:i, target:z, clientX:x, clientY:y})), e = new a.w.TouchEvent(t, {bubbles:true, cancelable:true, touches:T, targetTouches:T, changedTouches:T}); z.dispatchEvent(e); return e; };
const zwtInd = a => nvtD(a).querySelectorAll('.zw-ind').length;
/* Wisch von x nach x + dx; liefert, ob das Zeichen kurz vor dem Loslassen da war */
function zwtWisch(a, o = {}){ const {x = 6, dx = 120, dy = 0, ziel, ende = 'touchend', vor} = o; zwtF(a, 'touchstart', [[x, 300]], ziel); for (let k = 1; k <= 4; k++) zwtF(a, 'touchmove', [[x + dx * k / 4, 300 + dy * k / 4]], ziel); const n = zwtInd(a); if (vor) a.$(vor); zwtF(a, ende, [], ziel); eq(zwtInd(a), 0, 'Zeichen ist weg'); return n === 1; }
async function zwtApp(o){ const a = await nvtApp(o); a.$('zwBoot(true)'); return a; }

test('Wischgeste: gleiches Ergebnis wie der Zurück-Knopf samt Woche und Scrollposition, genau ein Schritt, kein Browser-Verlauf', async () => {
  const a = await zwtApp(), st = nvtPlan(a), h = a.w.history.length, bild = () => a.$("JSON.stringify([pg, vw, open, wtSel, lbSel, efSel, NV.map(o => [o.pg, o.vw, o.y])])") + nvtSc(a).scrollTop + nvtLbl(a);
  const weg = async () => { await nvtTab(a, 3); await nvtGeh(a, "goPg('overview')"); nvtSc(a).scrollTop = 220; await nvtGeh(a, 'gzZu(6)'); await nvtGeh(a, 'goWeek(7)'); nvtSc(a).scrollTop = 60; await nvtGeh(a, "goPg('event')"); await nvtGeh(a, "goPg('ev-pace')"); };
  const L = [[], []]; for (const i of [0, 1]) { await weg(); for (let k = 0; k < 4; k++) { if (i) ok(zwtWisch(a), 'Zeichen'); else nvtD(a).querySelector('.nv-z').click(); await a.tick(5); L[i].push(bild()); } }
  eq(L[1], L[0], 'Wisch wie Knopf'); eq([nvtPg(a), a.$('NV.length')], ['state', 0]); ok(!zwtWisch(a)); eq(nvtPg(a), 'state', 'ohne Ziel bleibt die Seite');
  for (const k of ['check', 'event', 'ev-pace', 'overview', 'sperf', 'sform', 'science', 'settings', 'export', 'plans']) await nvtGeh(a, `goPg('${k}')`); for (let k = 0; k < 10; k++) { zwtWisch(a); await a.tick(2); } eq([nvtPg(a), a.w.history.length], ['state', h]); eq(nvtPlan(a), st, 'Plan unverändert'); nvtEnde(a);
});

test('Wischgeste: gesperrt in der Planung, bei Fenster, Bearbeiten, Verschieben, Aufnahme, Eingabe und in Grafiken; ohne installierte App nichts angemeldet', async () => {
  const a = await zwtApp(), D = nvtD(a), da = async was => { await nvtGeh(a, "navGo('state'); nvEnde(); goPg('sperf')"); eq(nvtPg(a), 'sperf', was); };
  const el = (html) => { const d = D.createElement('div'); d.id = 'zwt'; d.innerHTML = html; D.body.appendChild(d); return d.firstElementChild; }, weg = () => { const d = D.getElementById('zwt'); if (d) d.remove(); };
  const nein = (was, o) => { ok(!zwtWisch(a, o), was + ': Zeichen'); eq(nvtPg(a), 'sperf', was); };
  await da('Start'); for (const [was, an, aus] of [['Verschieben', 'mvZiehAn = true', 'mvZiehAn = false'], ['Startseite bearbeiten', 'hsEdit = true', 'hsEdit = false'], ['Geste aus', 'zwAn = false', 'zwAn = true'], ['kein Plan', 'window.__p = S.p; S.p = null', 'S.p = window.__p'], ['Planung', 'S.step = 1', 'S.step = 0']]) { a.$(an); nein(was); a.$(aus); }
  for (const h of ['<div class="exov"></div>', '<div class="sqov"></div>', '<div role="dialog"></div>', '<div role="alertdialog"></div>', '<div class="si-glow"></div>']) { el(h); nein(h); weg(); }
  for (const h of ['<input>', '<textarea></textarea>', '<select><option>1</option></select>']) { const e = el(h); e.focus(); if (D.activeElement === e) nein('Fokus ' + h); e.blur(); nein('Start in ' + h, {ziel:e}); weg(); }
  for (const h of ['<div class="pchart"><b>1</b></div>', '<svg onpointermove="0"><g/></svg>', '<svg ontouchstart="0"><g/></svg>', '<div class="overflow-x-auto"><b>1</b></div>', '<div class="eg-lei"><b>1</b></div>', '<div contenteditable="true"><b>1</b></div>']) { const e = el(h); nein(h, {ziel:e.firstElementChild}); weg(); } nein('untere Leiste', {ziel:D.querySelector('.bnav button')});
  { const e = el('<p>Text</p>'); a.w.getSelection().selectAllChildren(e); nein('markierter Text'); a.w.getSelection().removeAllRanges(); weg(); }
  for (const [was, o] of [['touchcancel', {ende:'touchcancel'}], ['Seite gewechselt', {vor:"goPg('sform'); nvEnde(); goBack()"}], ['Fenster während der Geste', {vor:"document.body.insertAdjacentHTML('beforeend', '<div id=zwt><div class=exov></div></div>')"}]]) { ok(zwtWisch(a, o), was + ': Zeichen war da'); eq(nvtPg(a), 'sperf', was); weg(); }
  for (const [was, o] of [['45 Grad', {dy:120}], ['nach links', {x:28, dx:-26}], ['Start bei 34', {x:34}]]) nein(was, o); ok(zwtWisch(a, {dx:30})); eq(nvtPg(a), 'sperf', '30 px reichen nicht');
  { zwtF(a, 'touchstart', [[6, 300]]); zwtF(a, 'touchmove', [[60, 300]]); zwtF(a, 'touchmove', [[130, 300]]); eq(zwtInd(a), 1); zwtF(a, 'touchmove', [[20, 300]]); zwtF(a, 'touchend', []); eq([nvtPg(a), zwtInd(a)], ['sperf', 0], 'zurückgezogen'); }
  for (const ev of ["window.dispatchEvent(new Event('blur'))", "document.dispatchEvent(new Event('visibilitychange'))"]) { zwtF(a, 'touchstart', [[6, 300]]); zwtF(a, 'touchmove', [[130, 300]]); a.$(ev); eq(zwtInd(a), 0, ev); zwtF(a, 'touchend', []); eq(nvtPg(a), 'sperf', ev); }
  zwtF(a, 'touchstart', [[6, 300]]); zwtF(a, 'touchmove', [[130, 300]]); await a.tick(1300); eq(zwtInd(a), 0, 'zu lange gehalten'); zwtF(a, 'touchend', []); eq(nvtPg(a), 'sperf', 'zu lange'); ok(zwtWisch(a)); eq(nvtPg(a), 'state', 'danach geht es wieder');
  /* Browser und Android: keine Listener, Berührungen bleiben unangetastet */
  const b = await nvtApp({ohneFahrt:true}); eq([b.$('zwAn'), b.$('zwDa')], [false, false]); await nvtGeh(b, "goPg('sperf')"); ok(!zwtWisch(b)); eq(nvtPg(b), 'sperf'); a.noErrors(); nvtEnde(b);
});

test('Wischgeste: Zeichen halb, dann voll, liegen gelassener kurzer Wisch wieder halb; hält nur Randgesten an; kein Klick durch die Geste; ruhig bei reduzierter Bewegung', async () => {
  const a = await zwtApp(), D = nvtD(a); await nvtGeh(a, "goPg('sperf')"); ok(!zwtF(a, 'touchmove', [[200, 300]]).defaultPrevented, 'ohne Geste bleibt Scrollen frei');
  zwtF(a, 'touchstart', [[6, 300]]); ok(!zwtF(a, 'touchmove', [[12, 300]]).defaultPrevented); ok(zwtF(a, 'touchmove', [[20, 300]]).defaultPrevented); const z = D.querySelector('.zw-ind'), r = z.getBoundingClientRect(), cs = a.w.getComputedStyle(z); ok(!z.classList.contains('voll')); eq([cs.opacity, a.w.getComputedStyle(z.querySelector('svg')).opacity], ['1', '0.5'], 'Fläche deckend, Winkel blass'); eq([r.left, Math.round(r.width), Math.round(r.height), cs.pointerEvents, z.getAttribute('aria-hidden'), cs.borderTopRightRadius], [0, 44, 64, 'none', 'true', '0px']); ok(z.querySelector('svg') && !z.textContent.trim());
  zwtF(a, 'touchmove', [[60, 300]]); ok(z.classList.contains('voll'), 'schnell'); await a.tick(250); ok(!z.classList.contains('voll'), 'liegen geblieben'); zwtF(a, 'touchmove', [[100, 300]]); ok(z.classList.contains('voll'), 'weit genug'); zwtF(a, 'touchend', []); eq(nvtPg(a), null);
  let n = 0; D.body.addEventListener('click', () => n++); const kl = () => D.querySelector('#app').dispatchEvent(new a.w.MouseEvent('click', {bubbles:true, cancelable:true})); kl(); eq(n, 0, 'Klick direkt nach der Geste'); zwtF(a, 'touchstart', [[200, 300]]); zwtF(a, 'touchend', []); kl(); eq(n, 1, 'neue Berührung klickt sofort');
  const css = [...D.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }).filter(q => q.media && /prefers-reduced-motion:\s*reduce/.test(q.media.mediaText)).map(q => q.cssText).join(' '); ok(/\.zw-ind svg\s*\{\s*transition:\s*none/.test(css), 'reduzierte Bewegung'); nvtEnde(a);
});

test('Jede Unterseite hat einen Zurück-Knopf, auch ohne Verlauf', async () => {
  const a = await nvtApp(), K = a.$("[...new Set([ST_T, RC_T, PP_T, SET_T, EXP_T, EV_T].flatMap(o => Object.keys(o)).concat(['tool-tire', 'check', 'event', 'overview', 'rides', 'ex', 'export', 'plans', 'settings', 'science', 'ms']))]"); ok(K.length > 40, K.length + ' Seiten');
  const ohne = K.filter(k => { a.$(`NV = []; pg = '${k}'; render()`); return a.$('pg') === k && !a.$('nvIstTab(pg)') && !nvtD(a).querySelector('.nv-z'); }); eq(ohne, []); nvtEnde(a);
});

test('Hinweis zur Wischgeste: nicht in jedem Browser; Knopf öffnet eine Unterseite mit Fokus auf „Zurück“; Neuigkeit 289; Deutsch und Englisch', async () => {
  const a = await nvtApp(), D = nvtD(a), t4 = () => a.$("DYK.find(t => t[0] === 'nvw')[4]()"); eq(t4(), false); a.$('zwBoot(true)'); eq(t4(), true); eq(a.$('WN_DATA[289].map(x => [x.ic, x.go, !!WN_IC[x.ic]])'), [['back', 'fn:nvwDyk', true], ['back', null, true]]);
  await nvtTab(a, 4); await nvtGeh(a, "dykGo(DYK.find(t => t[0] === 'nvw')[3])", 150); eq([nvtPg(a), D.activeElement.className.includes('nv-z'), nvtLbl(a)], ['sperf', true, 'Mehr']); ok(nvtSicht(D.activeElement)); ok(zwtWisch(a)); eq(nvtPg(a), 'more');
  eq(a.$("srIdxC = null; srFind('wischen').map(h => h.k)").includes('nvw'), true, 'Suche'); await a.en(); a.w.__iMiss = new Map(); a.$("srIdxC = null; dykPut({cur:'nvw', day:iso(0), hide:'', off:false}); navGo(null); render()"); await a.tick(30); ok(/Swipe from the left edge/.test(D.querySelector('#app').innerText)); eq(a.$("srFind('swipe').map(h => h.k)").includes('nvw'), true); eq([...a.w.__iMiss.keys()].filter(k => /[Ww]isch/.test(k)), []); nvtEnde(a);
});

test('Wischgeste: offene Glossar-Erklärung schließt mit', async () => {
  const a = await zwtApp(), D = nvtD(a); await nvtTab(a, 3); await nvtGeh(a, "goPg('sperf')"); const g = [...D.querySelectorAll('.gl')].find(nvtSicht); ok(g, 'Glossarwort'); g.click(); const t = D.querySelector('.gltip'); ok(nvtSicht(t), 'Erklärung offen');
  ok(zwtWisch(a)); eq(nvtPg(a), 'state'); ok(!nvtSicht(t), 'Erklärung ist zu'); nvtEnde(a);
});

test('Wischgeste: ungespeicherte Eingabe bei Gewicht und FTP, VO2max-Wert und „FTP damals“ sperrt; unverändert, zurückgesetzt oder gespeichert geht es', async () => {
  const a = await zwtApp(), D = nvtD(a), F = id => D.getElementById(id);
  a.$("wfHist(); S.arch = [{id:'i1', imp:1, d:'2025-05-10', ts:'2025-05-10T08:00:00.000Z', np:200, sec:3600, km:30, tss:50, m20:210}]; S.gm = Object.assign(S.gm || {}, {}); save()");
  /* Name, Seite öffnen, Felder mit neuem Wert, Speichern */
  for (const [was, auf, felder, speichern] of [
    ['Gewicht und FTP', "goPg('set-wf')", {wfKg:'71,5', wfFtp:'262'}, 'wfSave()'],
    ['Laborwert', "goPg('svo2'); vo2FormOpen('L')", {v2Date:'2026-11-02', v2Val:'55', v2Unit:'abs', v2Kg:'70', v2Po:'380', v2Note:'Uni'}, 'vo2Save()'],
    ['FTP damals', "goPg('set-gm'); if (!document.getElementById('impFtpV')) { const d = document.createElement('div'); d.innerHTML = impFtpUi(); document.getElementById('app').appendChild(d); }", {impFtpD:'2025-05-12', impFtpV:'231'}, 'impFtpAdd()']]) {
    const los = async () => { await nvtGeh(a, "navGo('more'); nvEnde(); " + auf + '; nvEnde()', 120); if (D.activeElement) D.activeElement.blur(); return nvtPg(a); }; /* das Laborformular setzt den Fokus selbst, Fokus allein sperrt schon */
    const pg = await los(); ok(zwtWisch(a), was + ': unverändert'); eq(nvtPg(a), 'more', was);
    for (const [id, v] of Object.entries(felder)) { await los(); const e = F(id); ok(e, `${was}: Feld ${id}`); const alt = e.value; e.value = v; ok(e.value === v && v !== alt, id); e.dispatchEvent(new a.w.Event('input', {bubbles:true})); ok(!zwtWisch(a), `${id}: gesperrt`); eq([nvtPg(a), F(id).value], [pg, v], id + ': Eingabe bleibt'); e.value = alt; ok(zwtWisch(a), id + ': zurückgesetzt'); eq(nvtPg(a), 'more', id); }
    await los(); for (const [id, v] of Object.entries(felder)) if (id !== 'v2Unit') F(id).value = v; ok(!zwtWisch(a), was); a.$(speichern); await a.tick(60); a.$('cheerShow = null; goalOpen = null; render()'); eq(nvtPg(a), pg, was + ': gespeichert'); ok(zwtWisch(a), was + ': nach dem Speichern'); eq(nvtPg(a), 'more', was);
  }
  eq(a.$('[S.p.weight, S.p.ftp, S.wf.some(h => h.back && h.ftp === 231), vo2List().some(e => e.method === "L")]'), [71.5, 262, true, true], 'wirklich gespeichert'); nvtEnde(a);
});

test('Wischgeste: auch Pulswerte, Ruhepuls, HRV, Testwerte und Kohlenhydrate sperren, solange sie nicht gespeichert sind', async () => {
  const a = await zwtApp(), D = nvtD(a), Q = [...D.scripts].map(s => s.textContent).join('\n');
  for (const id of ['hrMaxI', 'lthrI']) { /* echte Seite, die Felder entstehen über hrInp */
    await nvtGeh(a, "navGo('more'); nvEnde(); goPg('set-hr'); nvEnde()", 60); const e = D.getElementById(id), alt = e.value; ok(e, id);
    e.value = '177'; ok(!zwtWisch(a), id + ': gesperrt'); eq(nvtPg(a), 'set-hr', id); e.value = alt; ok(zwtWisch(a), id + ': unverändert'); eq(nvtPg(a), 'more', id);
  }
  for (const [id, vor] of [['moHr', ''], ['moHrv', ''], ['egKlGi', '60'], ['tv5', ''], ['npv5', '']]) {
    ok(Q.includes(`id="${id.replace('5', '$' + '{')}`), 'Feld gibt es in der App: ' + id);
    await nvtGeh(a, "navGo('more'); nvEnde(); goPg('sperf'); nvEnde()", 60); const e = D.createElement('input'); e.id = id; e.setAttribute('value', vor); D.getElementById('app').appendChild(e);
    e.value = '77'; ok(!zwtWisch(a), id + ': gesperrt'); eq(nvtPg(a), 'sperf', id); e.value = vor; ok(zwtWisch(a), id + ': unverändert'); eq(nvtPg(a), 'more', id);
  }
  nvtEnde(a);
});

/* ---------- F83: Zeile mit „Zurück“ und Titel haftet oben ---------- */
const nvkR = a => { const k = nvtD(a).querySelector('.nv-kopf'); return k && k.getBoundingClientRect(); };
const nvkSc = a => nvtSc(a).ownerDocument.documentElement.classList.contains('sa-wrap') ? nvtSc(a) : nvtD(a).scrollingElement;

test('Haftende Zeile: jede Unterseite, App- und Browser-Modus, Deutsch und Englisch: bleibt oben, springt nicht, höchstens zwei Titelzeilen, Knopf ≥ 44 pt', async () => {
  const a = await nvtApp(), D = nvtD(a), K = a.$("[...new Set([ST_T, RC_T, PP_T, SET_T, EXP_T, EV_T].flatMap(o => Object.keys(o)).concat(['tool-tire', 'lb-ride', 'check', 'event', 'overview', 'rides', 'ex', 'export', 'plans', 'settings', 'science', 'ms']))]"); let zwei = 0, haft = 0; a.$(`lbSel = '${a.w.__rid}'`);
  for (const [app, en] of [[true, false], [true, true], [false, false]]) { if (en) await a.en(); else if (a.$("lang() === 'en'")) a.w.setLang('de'); D.documentElement.classList.toggle('sa-wrap', app);
    for (const k of K) { a.$(`navGo('state'); nvEnde(); goPg('${k}'); nvEnde()`); if (nvtPg(a) !== k) continue; const wo = `${k}${en ? ' EN' : ''}${app ? '' : ' Browser'}: `, z = D.querySelector('.nv-kopf'), t = z.querySelector('h1'), b = z.querySelector('.nv-z').getBoundingClientRect(), h = z.offsetHeight, e = nvkSc(a), H = e.scrollHeight;
      const n = Math.round(t.offsetHeight / parseFloat(a.w.getComputedStyle(t).lineHeight)); ok(n <= 2, wo + n + ' Zeilen'); if (n === 2) zwei++; ok(t.scrollWidth <= t.clientWidth + 1 && z.scrollWidth <= 375, wo + 'Titel zu breit'); ok(b.height >= 44 && b.width >= 44, wo + 'Tippfläche'); ok(z.querySelector('.nv-z svg') && !z.querySelector('.nv-z').textContent.includes('‹'), wo + 'SVG-Winkel');
      eq(D.documentElement.style.getPropertyValue('--nvh'), h + 'px', wo); e.scrollTop = 400; if (e.scrollTop > 200) { haft++; near(nvkR(a).top, 0, 1, wo + 'haftet'); } eq([z.offsetHeight, e.scrollHeight], [h, H], wo + 'springt nicht'); e.scrollTop = 0; } }
  ok(zwei > 20 && haft > 40, `geprüft: ${zwei} zweizeilig, ${haft} gescrollt`); nvtEnde(a);
});

test('Haftende Zeile: Hauptseiten ohne Knopf unverändert, nach einem Sprung haftet nur der Knopf und verdeckt am Seitenanfang nichts', async () => {
  const a = await nvtApp(), D = nvtD(a), an = a.w.getComputedStyle(D.documentElement); for (let i = 0; i < 5; i++) { await nvtTab(a, i); eq([D.querySelector('.nv-kopf'), an.getPropertyValue('--nvh'), a.$('nvOben()')], [null, '0px', 0], 'Tab ' + i); eq(a.w.getComputedStyle(nvtSc(a)).scrollPaddingTop, '0px'); }
  await nvtGeh(a, "navGo('state'); nvEnde(); goPg('overview'); nvEnde(); gzZu(6)"); eq([nvtPg(a), nvtLbl(a)], ['week', 'Gesamtplan']); const h2 = D.querySelector('#app h2').getBoundingClientRect(), k = nvkR(a); ok(h2.top >= k.bottom, 'Wochen-Kopfzeile frei'); eq(Math.round(k.height), 57);
  nvtSc(a).scrollTop = 500; near(nvkR(a).top, 0, 1); eq(await nvtZurueck(a), 'overview'); await nvtGeh(a, "navGo('state'); nvEnde(); nvMerk(true); goPg(null)"); ok(nvkR(a), 'Heute nach Sprung'); nvtSc(a).scrollTop = 400; near(nvkR(a).top, 0, 1); nvtEnde(a);
});

test('Haftende Zeile: Sprungziele liegen darunter (Hinweise, Event-Karte, Tag, Wissen, Tab-Fokus); Zurück stellt den Scrollstand wieder her', async () => {
  const a = await nvtApp({subs:[{name:'Kriterium', date:'2026-11-29', prio:'B', dist:60, hm:400}, {name:'Bergrennen', date:'2027-03-14', prio:'B', dist:60, hm:900}]}), D = nvtD(a), id = a.$('S.p.subs[1].id');
  for (const app of [true, false]) { D.documentElement.classList.toggle('sa-wrap', app); const frei = (e, was) => { const r = e.getBoundingClientRect(), k = nvkR(a); ok(r.top >= k.bottom - 1 && r.top < a.w.innerHeight, `${was}${app ? '' : ' (Browser)'}: ${r.top} unter ${k.bottom}`); };
    for (const [code, sel] of [["dykSet('settings', 'age')", '#fx-age'], ["dykSet('settings', 'vac')", '#fx-vac'], ["dykSet('check', 'sai')", '#fx-sai'], [`nvEvKarte('${id}')`, `[data-ev="${id}"]`]]) { await nvtGeh(a, "navGo('more'); nvEnde()"); await nvtGeh(a, code, 200); const e = D.querySelector(sel); ok(e, sel); frei(e, sel); }
    await nvtGeh(a, "navGo('more'); nvEnde(); nvMerk(true); goPg('science'); nvEnde()"); const w = [...D.querySelectorAll('details[id^="w-"]')].slice(-1)[0]; w.scrollIntoView({block:'start', behavior:'instant'}); frei(w, 'Wissen');
    await nvtGeh(a, "navGo('state'); nvEnde(); goPg('overview')"); nvkSc(a).scrollTop = 260; const y = nvkSc(a).scrollTop; ok(y > 100); await nvtGeh(a, "goPg('event')"); eq(await nvtZurueck(a), 'overview'); near(nvkSc(a).scrollTop, y, 1, 'Scrollstand'); }
  nvtEnde(a);
});

test('Haftende Zeile: unter Update-Hinweis und Fenstern, über dem Inhalt; langer Titel wird kleiner; Größenänderung, Schriftgröße und Druck', async () => {
  const a = await nvtApp(), D = nvtD(a), oben = (x, y) => D.elementFromPoint(x, y);
  for (const app of [true, false]) { D.documentElement.classList.toggle('sa-wrap', app); await nvtGeh(a, "updNew = true; navGo('state'); nvEnde(); goPg('overview')"); nvkSc(a).scrollTop = 400; const B = D.querySelector('#app>.topb').getBoundingClientRect(), k = nvkR(a); near(B.top, 0, 1); near(k.top, B.bottom, 1, 'direkt unter dem Update-Hinweis'); ok(oben(60, k.top + 28).closest('.nv-z') && oben(300, 10).closest('.topb'), 'beide antippbar');
    a.$('updNew = false; render()'); nvkSc(a).scrollTop = 400; near(nvkR(a).top, 0, 1); ok(oben(60, 28).closest('.nv-z')); }
  D.documentElement.classList.add('sa-wrap'); await nvtGeh(a, "openEx(Object.keys(EXI)[0])"); nvtSc(a).scrollTop = 400; ok(oben(60, 28).closest('.exov'), 'Fenster liegt darüber'); await nvtGeh(a, 'closeEx()');
  /* Titel mit drei und mehr Zeilen: kleinere Schrift statt dritter Zeile; Höhe folgt */
  /* Das lange Wort ist auch in „Geist“ zu breit: Linux (CI) und Android haben „Arial Black“ nicht, dort läuft der Titel schmaler */
  const t = D.querySelector('.nv-kopf h1'), h = () => D.documentElement.style.getPropertyValue('--nvh'); t.textContent = 'Herzfrequenz und Leistungsmesserdaten'; await a.tick(80); ok(Math.round(t.offsetHeight / parseFloat(a.w.getComputedStyle(t).lineHeight)) <= 2 && t.style.fontSize, t.style.fontSize + ' ' + t.offsetHeight); eq(h(), D.querySelector('.nv-kopf').offsetHeight + 'px', 'nachgemessen');
  D.documentElement.style.fontSize = '24px'; await a.tick(80); eq(h(), D.querySelector('.nv-kopf').offsetHeight + 'px', 'große Schrift'); ok(D.documentElement.scrollWidth <= 375 && nvtSc(a).scrollWidth <= 375); D.documentElement.style.fontSize = '';
  const css = [...D.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }).filter(q => q.media && q.media.mediaText === 'print').map(q => q.cssText).join(' '); ok(/\.nv-kopf\s*\{\s*position:\s*static/.test(css), 'Druck');
  /* nichts dazwischen mit overflow, sonst haftet die Zeile nicht */
  for (let e = D.querySelector('.nv-kopf').parentElement; e && e.id !== 'sc'; e = e.parentElement) eq(a.w.getComputedStyle(e).overflowY, 'visible', e.id || e.className); nvtEnde(a);
  { const b = await seasonWithRides(), E = nvtD(b); b.page('sform'); ok(nvkR(b)); b.$("vzSet('full', 1)"); ok(E.querySelector('.vz-fullv') && E.elementFromPoint(60, Math.min(60, nvkR(b).top + 28)).closest('.vz-fullv'), 'Vollbild der Formkurve liegt darüber'); b.$("vzSet('full', 0)"); b.noErrors(); }
});

test('Haftende Zeile: Titel brechen nur an Leerzeichen, Bindestrich und Trennstelle um, höchstens zwei Zeilen, mindestens 14 px, von allen üblichen Wegen aus; Name und Vorlesetext ohne Trennzeichen', async () => {
  const a = await nvtApp({subs:[{name:'Kriterium', date:'2026-11-29', prio:'B', dist:60, hm:400}]}), D = nvtD(a), K = a.$("Object.keys({...ST_T, ...RC_T, ...PP_T, ...SET_T, ...EXP_T, ...EV_T}).concat(['tool-tire', 'check', 'event', 'overview', 'rides', 'ex', 'export', 'plans', 'settings', 'science', 'ms'])"), getrennt = new Set();
  const falsch = h => { const w = D.createTreeWalker(h, 4), out = []; while (w.nextNode()) { const n = w.currentNode, t = n.nodeValue; let y = null; for (let i = 0; i < t.length; i++) { const r = D.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (!b.width) continue; const vor = t.slice(Math.max(0, i - 2), i); /* das Zeichen nach der Trennstelle zählt den Strich der oberen Zeile mit */ if (y != null && b.top > y + 5 && !/[\s\-]$|\u00ad/.test(vor)) out.push(t.slice(0, i) + '|' + t.slice(i)); else if (y != null && b.top > y + 5 && vor.includes('\u00ad')) getrennt.add(t); y = b.top; } } return out; };
  for (const en of [false, true]) { if (en) await a.en(); for (const von of [null, 'state', 'more', 'event', 'settings', 'check', 'logbook', 'rides', 'ev-saison']) for (const k of K) { if (von === k) continue; a.$(`navGo(null); nvEnde(); nvMerk(true); goPg(${von ? `'${von}'` : 'null'}); nvEnde(); goPg('${k}'); nvEnde()`); const z = D.querySelector('.nv-kopf'); if (!z || nvtPg(a) !== k) continue;
      const wo = `${k} von ${von}${en ? ' EN' : ''}: `, h = z.querySelector('h1'), cs = a.w.getComputedStyle(h), b = z.querySelector('.nv-z'), B = b.getBoundingClientRect(); eq(falsch(h), [], wo + 'Umbruch im Wort'); ok(Math.round(h.offsetHeight / parseFloat(cs.lineHeight)) <= 2, wo + 'Zeilen'); ok(parseFloat(cs.fontSize) >= 14, wo + cs.fontSize); ok(h.scrollWidth <= h.clientWidth + 1 && h.getBoundingClientRect().right <= 359.5, wo + 'ragt heraus');
      ok(B.width <= 137.5 && B.height >= 44, `${wo}Knopf ${B.width}×${B.height}`); const ziel = b.querySelector('span').textContent; ok(b.getAttribute('aria-label').endsWith(ziel) && ziel.length > 2 && !ziel.includes('…'), wo + 'Vorlesetext vollständig'); if (h.textContent.includes('\u00ad') && h.hasAttribute('aria-label')) eq(h.getAttribute('aria-label'), h.textContent.replace(/\u00ad/g, '')); } }
  ok([...getrennt].some(t => /^Ernährungs\u00adstrategie/.test(t)) && getrennt.size >= 4, [...getrennt].join()); a.w.setLang('de');
  for (const [k, t] of [['ev-fuel', 'Ernährungsstrategie'], ['ev-prof', 'Anforderungsprofil'], ['ev-saison', 'Saisonübersicht'], ['sprof', 'Leistungsprofil'], ['pmor', 'Morgenwerte'], ['set-health', 'Gesundheitshinweis'], ['set-sq', 'Übungsablauf und Töne'], ['set-priv', 'Datenschutz'], ['set-lang', 'Sprache, Darstellung, Hilfen']]) { await nvtGeh(a, `navGo('more'); nvEnde(); goPg('${k}')`); const h = D.querySelector('.nv-kopf h1'); if (nvtPg(a) !== k) continue; ok(h.textContent.includes('\u00ad'), t); eq(h.getAttribute('aria-label'), t); eq(a.$(`({...ST_T, ...PP_T, ...SET_T, ...EV_T})['${k}']`), t, 'Schlüssel unverändert'); await nvtGeh(a, "goPg('event')"); eq(nvtLbl(a), t, 'Zurück-Knopf ohne Trennzeichen'); }
  for (const q of ['Datenschutz', 'Übungsablauf', 'Darstellung']) ok(a.$(`srIdxC = null; srFind('${q}').length`) > 0, 'Suche ' + q); nvtEnde(a);
});

/* ---------- F83: Browser-Verlauf (nvh…) mit nachgebautem Verlauf ----------
   go() wirkt wie im Browser erst später und meldet popstate. L: Einträge, i: Stand; L[0] ist die Seite vor dem ersten Eintrag */
async function nvhtApp(o = {}, an = true){
  const a = await nvtApp(o), H = a.w.__H = {L:[null], i:0, wirft:0, taub:0, scrollRestoration:'auto', get state(){ return H.L[H.i]; },
    pushState(s, t, ...rest){ if (H.wirft) throw new a.w.DOMException('zu viele', 'SecurityError'); if (rest.length) throw new Error('Adresse übergeben'); H.L.length = ++H.i; H.L.push(JSON.parse(JSON.stringify(s))); },
    go(n){ if (H.taub) return; setTimeout(() => { const z = H.i + n; if (z < 0 || z >= H.L.length) return; H.i = z; a.w.dispatchEvent(new a.w.PopStateEvent('popstate', {state:H.L[z]})); }, 5); }};
  a.$(`nvhStart(${an}, window.__H)`); nvtD(a).body.click(); await a.tick(30); return a;
}
const nvhtSt = a => [nvtPg(a), a.w.__H.i, a.$('nvhSoll()')], nvhtHin = a => (nvtD(a).querySelector('.nvh-h') || {}).textContent || '';
const nvhtGo = async (a, n = -1) => { a.w.__H.go(n); await a.tick(50); };

test('Browser-Verlauf: je Schritt ein Eintrag mit Tiefe, Zurück des Browsers macht genau einen Schritt, Zurück-Knopf baut ab', async () => {
  const a = await nvhtApp(), H = a.w.__H; await nvtTab(a, 3); eq([H.L.length, H.scrollRestoration], [1, 'auto']);
  await nvtGeh(a, "goPg('sperf')", 40); eq([nvhtSt(a), H.L[1], H.scrollRestoration], [['sperf', 1, 1], {rl:1, d:1}, 'manual']); await nvtGeh(a, "goPg('pdu')", 40); eq(nvhtSt(a), ['pdu', 2, 2]);
  await nvhtGo(a); eq(nvhtSt(a), ['sperf', 1, 1]); await nvhtGo(a, 1); eq(nvhtSt(a), ['sperf', 1, 1], 'Vorwärts'); await nvtGeh(a, "goPg('pdu')", 40); await nvhtGo(a, -2); eq(nvhtSt(a), ['state', 0, 0], 'zwei auf einmal');
  await nvtGeh(a, "goPg('sperf'); nvEnde(); goPg('pdu')", 40); eq(nvhtSt(a), ['pdu', 2, 2]); a.$('goBack()'); eq(nvtPg(a), 'sperf', 'goBack wirkt sofort'); await a.tick(40); eq(nvhtSt(a), ['sperf', 1, 1]);
  await nvtTab(a, 0); await a.tick(40); eq([H.i, a.$('nvhSoll()')], [0, 0]); nvtEnde(a);
});

test('Browser-Verlauf: Fehlschlag wird nachgeholt, ausbleibendes popstate gibt nach einer Sekunde frei, Neuladen und Rückkehr aus dem Zwischenspeicher gleichen an', async () => {
  const a = await nvhtApp(), H = a.w.__H; await nvtTab(a, 4); H.wirft = 1; await nvtGeh(a, "goPg('settings')", 40); eq([nvtPg(a), H.i], ['settings', 0]); H.wirft = 0; await nvtGeh(a, "goPg('set-gm')", 40); eq(nvhtSt(a), ['set-gm', 2, 2]);
  H.taub = 1; a.$("goBack()"); await a.tick(40); eq([nvtPg(a), H.i], ['settings', 2]); await a.tick(1100); H.taub = 0; a.$('render()'); await a.tick(40); eq(nvhtSt(a), ['settings', 1, 1], 'Notausgang');
  a.$("NV = []; pg = null; render()"); await a.tick(40); H.L = [null, {rl:1, d:1}, {rl:1, d:2}]; H.i = 2; a.$('nvhStart(true, window.__H); render()'); await a.tick(40); eq([H.i, a.$('nvhSoll()')], [0, 0], 'Neuladen in der Tiefe');
  H.i = 1; a.w.dispatchEvent(new a.w.PageTransitionEvent('pageshow', {persisted:true})); await a.tick(40); eq(H.i, 0, 'pageshow'); H.L = [{fremd:1}]; H.i = 0; eq(a.$('nvhTiefe()'), 0, 'fremder Eintrag'); nvtEnde(a);
});

test('Browser-Verlauf: Tiefe bei Planung, neuem Plan und erstem Einrichten', async () => {
  const a = await nvhtApp(); await nvtTab(a, 4); await nvtGeh(a, "goPg('settings'); nvEnde(); goPg('set-wf')", 40); const plan = nvtPlan(a);
  a.$('edit()'); await a.tick(40); eq([a.w.__H.i, a.$('nvhSoll()')], [3, 3]); a.$('nav(2)'); await a.tick(40); eq(a.w.__H.i, 3, 'Planungsschritt ist kein Eintrag'); await nvhtGo(a); eq([a.$('S.step'), a.w.__H.i, /^Deine Eingaben sind noch offen/.test(nvhtHin(a))], [2, 3, true]);
  a.$('cancelEdit()'); await a.tick(40); eq(nvhtSt(a), ['set-wf', 2, 2]); eq(nvtPlan(a), plan, 'Plan unverändert');
  eq(a.$("(() => { const m = [S.step, S.p, S.newFrom, nvEdit]; S.step = 1; nvEdit = null; const r = [nvhSoll()]; S.p = null; S.newFrom = 'x'; r.push(nvhSoll()); S.newFrom = null; r.push(nvhSoll()); [S.step, S.p, S.newFrom, nvEdit] = m; return r; })()"), [1, 1, 0]); nvtEnde(a);
});

test('Browser-Verlauf: jede Sperre hält Seite und Eintrag und nennt den Grund, Deutsch und Englisch; Glossar schließt mit', async () => {
  const a = await nvhtApp(), D = nvtD(a), S1 = 'Schließe zuerst das offene Fenster.', S2 = 'Noch nicht gespeichert. Speichere zuerst; der Zurück-Knopf oben verwirft die Eingabe.';
  for (const [was, an, aus, soll] of [['Fenster', 'openEx(Object.keys(EXI)[0])', 'closeEx()', S1], ['Eingabe', "document.getElementById('wfKg').focus(); document.getElementById('wfKg').value = '7'", 'render()', S2],
    ['Textfeld', "document.getElementById('app').insertAdjacentHTML('beforeend', '<textarea></textarea>'); document.querySelector('#app textarea').value = 'x'", 'render()', S2],
    ['Aufnahme', "document.body.insertAdjacentHTML('beforeend', '<div class=\"si-glow si-glow-hoert\" style=\"display:none\"></div>')", "document.querySelector('.si-glow').remove()", 'Beende zuerst die Aufnahme.'], ['Verarbeitung', 'siBusy = true', 'siBusy = false', 'Einen Moment, die Aufnahme wird noch verarbeitet.'], ['Verschieben', 'mvZiehAn = true', 'mvZiehAn = false', '']]){
    await nvtTab(a, 4); await nvtGeh(a, "goPg('settings'); nvEnde(); goPg('set-wf')", 40); a.$(an); await nvhtGo(a); eq([nvhtSt(a), nvhtHin(a)], [['set-wf', 2, 2], soll], was);
    if (was === 'Eingabe') eq(D.getElementById('wfKg').value, '7', 'halb getippt bleibt'); a.$(aus); if (D.querySelector('.nvh-h')) D.querySelector('.nvh-h').remove(); await nvhtGo(a); eq(nvhtSt(a), ['settings', 1, 1], was + ' vorbei');
  }
  a.$('edit()'); await a.tick(40); await nvhtGo(a); const h = D.querySelector('.nvh-h'), r = h.getBoundingClientRect(), cs = a.w.getComputedStyle(h);
  eq([h.parentNode === D.body, h.getAttribute('role'), cs.borderRadius, r.left >= 0 && r.right <= 375, r.bottom <= D.querySelector('.bnav, body').getBoundingClientRect().bottom], [true, 'status', '0px', true, true]); eq(a.w.document.querySelectorAll('.nvh-h').length, 1);
  await a.tick(5100); eq(nvhtHin(a), '', 'verschwindet'); await a.en(); await nvhtGo(a); eq(nvhtHin(a), 'Your entries are still open. Use ‘Back’ or ‘Cancel’ on the page.'); a.$('cancelEdit()'); await a.tick(40);
  await nvtTab(a, 3); await nvtGeh(a, "goPg('sperf')", 40); const g = [...D.querySelectorAll('.gl')].find(nvtSicht); g.click(); const t = D.querySelector('.gltip'); ok(nvtSicht(t)); await nvhtGo(a); eq(nvtPg(a), 'state'); ok(!nvtSicht(t), 'Erklärung ist zu'); nvtEnde(a);
});

test('Browser-Verlauf: installierte App und eingebettete Seite legen nie Einträge an; Hinweis nvw in Safari auf iPhone', async () => {
  const a = await nvhtApp({}, false), H = a.w.__H, h = a.w.history.length; await nvtTab(a, 3); for (const k of ['check', 'sperf', 'settings', 'set-gm']) await nvtGeh(a, `goPg('${k}')`, 20); a.$('goBack(); edit()'); await a.tick(30); a.$('cancelEdit()'); await nvhtGo(a);
  eq([H.L.length, H.scrollRestoration, a.w.history.length], [1, 'auto', h]); const src = await (await fetch('../src/js/18-navigation.js')).text(); ok(src.includes('nvhStart(navigator.standalone !== true && window === window.top, window.history)'), 'ein Schalter');
  const t4 = (st, tp) => a.$(`(() => { nvhAn = true; ${st ? "Object.defineProperty(navigator, 'standalone', {value:false, configurable:true});" : 'delete navigator.standalone;'} Object.defineProperty(navigator, 'maxTouchPoints', {value:${tp}, configurable:true}); const r = DYK.find(t => t[0] === 'nvw')[4](); nvhAn = false; delete navigator.standalone; delete navigator.maxTouchPoints; return r; })()`);
  eq([t4(true, 5), t4(true, 0), t4(false, 5)], [true, false, false], 'iPhone, Mac, Android'); nvtEnde(a);
});

test('Browser-Verlauf: Zurück-Knopf und Browser-Zurück zugleich sind zwei Schritte, nicht drei; der sprechende Coach sperrt nicht', async () => {
  const a = await nvhtApp(), H = a.w.__H, D = nvtD(a), weg = async () => { await nvtTab(a, 3); for (const k of ['event', 'check', 'sperf']) await nvtGeh(a, `goPg('${k}')`, 40); eq(nvhtSt(a), ['sperf', 3, 3]); };
  await weg(); H.taub = 1; a.$('goBack()'); await a.tick(20); eq(nvtPg(a), 'check'); H.taub = 0; await nvhtGo(a, -2); eq(nvhtSt(a), ['event', 1, 1], 'in einem popstate gemeldet');
  await weg(); H.taub = 1; a.$('goBack(); goBack()'); await a.tick(20); H.taub = 0; await nvhtGo(a, -1); await a.tick(40); eq(nvhtSt(a), ['event', 1, 1], 'Browser hinkt hinterher');
  D.body.insertAdjacentHTML('beforeend', '<div class="si-glow si-glow-spricht" style="display:none"></div>'); await nvhtGo(a); eq([nvhtSt(a), nvhtHin(a)], [['state', 0, 0], '']); D.querySelector('.si-glow').remove(); nvtEnde(a);
});
