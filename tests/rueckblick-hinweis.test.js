/* F89 (Teil A): Hinweiszeile für fertige Rückblicke ganz oben auf der Startseite und Konfetti zum Jahresrückblick
   (rcHinweis, rcHinweisWeg, rcKonfetti, rcKonfNach in src/js/32-uebersicht-saison.js, CSS .rc-hw und .rc-kf).
   Geprüft wird das Soll des Auftrags: Der Hinweis ist die erste Zeile der Startseite, höchstens einer (Jahr vor Monat vor Woche),
   Fenster Jahr 26.12. bis 31.1. (ab 5 Fahrten), Monat Tag 1 bis 10 (ab 2 Fahrten), Woche die Folgewoche und nur, solange die Karte
   „Wochenrückblick“ nicht auf der Startseite steht (ausgeblendet oder schon geschlossen). Er bleibt bis zum ×, auch nach
   dem Öffnen und nach einem Neustart. Konfetti nur zum Jahres-Hinweis und nur beim ersten Mal, über die ganze Seite, nie bei offenem
   Fenster oder „Bewegung reduzieren“; beim Öffnen des Jahresrückblicks ein kurzer Auftakt. Nutzt Helfer aus rueckblick-grafiken.test.js (rg…). */
R.file = 'rueckblick-hinweis';
const rhIso = t => rgIso(new Date(t));
/* Montag der Woche, die zwei Wochen vor t liegt: Der Plan steht dann in Woche 3 */
const rhStart = t => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 14); return rgIso(d); };
/* Fahrten: dienstags und samstags von … bis … */
const rhFahrten = (a, von, bis) => rgRides(a, rgJe(von, bis, [1, 5], 50, 2));
/* App am Zeitpunkt now mit Plan in Woche 3. o.fahrten: [[von, bis], …] (sonst 2026 durchgehend bis 20.12. und Januar 2027),
   o.woche: Wochenrückblick der Vorwoche liegt vor (true: die Wochenkarte steht auf der Startseite, 'zu': Karte schon geschlossen), o.d: Angaben zum Plan, o.vor(a): läuft vor dem ersten Zeichnen der Startseite mit Hinweis.
   Bis zum Aufruf von a.page(null) ist die Startseite noch nicht mit Fahrten gezeichnet: Hinweis und Konfetti entstehen erst dort. */
async function rhApp(now, o){
  o = o || {}; const a = await boot({now}); makePlan(a, {...RG_D, eventDate:'2027-08-29', ...(o.d || {})});
  a.$(`S.p.start = S.d.start = ${JSON.stringify(rhStart(now))}; save()`); a.page('week'); /* Wochenwechsel ohne Startseite */
  a.$(`(() => { const w = S.wk - 1; delete S.p.whNew; if (${o.woche ? 1 : 0}) { S.p.wh = S.p.wh || {}; S.p.wh[w] = S.p.wh[w] || {w, n:4, nd:3, pm:360, dm:270, pt:240, dt:180, s:0, sd:0, mo:0, md:0, sc:null, ne:0, hard:0, rec:false, sick:0}; S.p.whNew = w; } delete S.p.whSeen; if (${o.woche === 'zu' ? 1 : 0}) S.p.whSeen = {[w]:1}; delete S.rcWeg; delete S.rcKonf; save(); })()`);
  (o.fahrten || [['2026-01-05', '2026-12-20'], ['2027-01-02', '2027-01-30']]).forEach(([v, b]) => rhFahrten(a, v, b));
  if (o.vor) await o.vor(a);
  if (!o.still) a.page(null);
  return a;
}
const rhHw = a => a.w.document.getElementById('rc-hw');
const rhK = a => { const e = rhHw(a); return e ? e.getAttribute('data-rck') : null; };
const rhT = a => { const e = rhHw(a); return e ? e.querySelector('.rc-hwt').textContent.replace(/\s+/g, ' ').trim() : null; };
const rhKf = a => [...a.w.document.querySelectorAll('.rc-kf')].filter(e => e.tagName === 'DIV');
/* Uhr stellen und Startseite neu zeichnen */
const rhAm = (a, t) => { a.setNow(t); a.page(null); return rhK(a); };
/* „Bewegung reduzieren“ für diese App einschalten */
const rhRuhig = a => { const mm = a.w.matchMedia.bind(a.w); a.w.matchMedia = q => /prefers-reduced-motion:\s*reduce/.test(q) ? {matches:true, media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}} : mm(q); };
/* Sicherungsdatei (hsTSicher) in einer frischen App vollständig wiederherstellen und mit der Uhr now neu starten */
async function rhLaden(f, text, now){
  const b = await boot({now}); b.w.importPlans({files:[new b.w.File([text], f.name, {type:'application/json'})], value:''});
  const t0 = Date.now(); while (!b.$('bkImp')) { if (Date.now() - t0 > 3000) throw new Fail('Zeitüberschreitung beim Laden der Sicherung'); await b.tick(20); }
  eq(b.$('bkImp.full'), true, 'vollständige Sicherung'); b.$('(() => { const o = bkImp.o; bkWriteRaw({state:JSON.stringify(o.state), lib:JSON.stringify(o.lib), side:o.side || {}}); })()'); b.noErrors('Einspielen der Sicherung');
  return boot({now, store:b.store()});
}
const RH_J = at(2026, 12, 28), RH_M = at(2027, 2, 3), RH_W = at(2026, 11, 18);

test('F89 Hinweis: erste Zeile der Startseite, genau einer, Text „Dein Jahresrückblick 2026“, nur auf der Startseite', async () => {
  const a = await rhApp(RH_J), D = a.w.document, A = D.getElementById('app'), hw = rhHw(a); ok(hw, 'Hinweis da');
  eq(rhT(a), 'Dein Jahresrückblick 2026'); eq(D.querySelectorAll('.rc-hw').length, 1, 'genau ein Hinweis');
  /* nach der Kopfzeile der App (Name, Sprache, Planwahl) steht in der Seite nichts Sichtbares vor dem Hinweis: weder davor im Dokument noch höher auf dem Bildschirm */
  const kopf = A.querySelector('header.brand'); ok(kopf, 'Kopfzeile der App'); eq(kopf.nextElementSibling, hw, 'direkt unter der Kopfzeile');
  const sicht = [...A.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(), c = a.w.getComputedStyle(e); return r.width > 0 && r.height > 0 && c.position !== 'fixed' && !hw.contains(e) && !e.contains(hw) && !kopf.contains(e) && !e.closest('nav'); });
  const davor = sicht.filter(e => e.compareDocumentPosition(hw) & 4); eq(davor.map(e => e.tagName + '.' + e.className).slice(0, 3), [], 'kein sichtbares Element vor dem Hinweis');
  const top = hw.getBoundingClientRect().top; ok(sicht.every(e => e.getBoundingClientRect().top >= top - .5), 'nichts steht höher als der Hinweis');
  /* auch über Warnkarten: offene Fahrt, Hitze, Installationshinweis kommen danach */
  ok(a.text().indexOf('Dein Jahresrückblick 2026') < a.text().indexOf('Bevor du loslegst') || !/Bevor du loslegst/.test(a.text()), 'auch vor dem Gesundheitshinweis: ' + a.text().slice(0, 120));
  for (const k of ['rc', 'week', 'more', 'state', 'set-wf']) { a.page(k); ok(!rhHw(a), 'kein Hinweis auf Seite ' + k); }
  a.page(null); ok(rhHw(a), 'zurück auf der Startseite wieder da'); a.noErrors();
});

test('F89 Hinweis: erscheint auch mit ausgeblendeter Karte „Wochenrückblick“ und ohne Leistungsmesser; nicht ohne Plan und nicht in der Planung', async () => {
  const a = await rhApp(RH_J); a.w.hsEye('rueckblick'); ok(a.$("hsAusL().includes('rueckblick')"), 'Voraussetzung: Karte ausgeblendet'); a.page(null);
  eq(rhK(a), 'j2026', 'Jahr trotz ausgeblendeter Karte');
  /* Planung offen (Plan anpassen): keine Zeile, kein Fehler */
  a.w.edit(); await a.tick(30); ok(!rhHw(a), 'in der Planung kein Hinweis'); a.noErrors();
  const w = await rhApp(RH_W, {woche:true}); w.w.hsEye('rueckblick'); w.page(null); eq(rhK(w) && rhK(w)[0], 'w', 'Woche trotz ausgeblendeter Karte'); w.noErrors();
  const n = await rhApp(RH_J, {d:{noPwr:true, ftp:0}}); eq(rhK(n), 'j2026', 'ohne Leistungsmesser'); rhHw(n).querySelector('.rc-hwb').click(); await n.tick(30); eq(n.$('pg'), 'rc-y'); ok(/2026/.test(n.text()), 'Jahresrückblick offen'); n.noErrors('ohne Leistungsmesser');
  const leer = await boot({now:RH_J}); ok(!rhHw(leer), 'ohne Plan kein Hinweis'); eq(rhKf(leer).length, 0, 'ohne Plan kein Konfetti'); leer.noErrors();
});

test('F89 Fenster Jahr: 25.12. nein, 26.12. ja, 31.12., 1.1. und 31.1. ja (Vorjahr), 1.2. nicht mehr; erst ab 5 Fahrten im Jahr', async () => {
  const a = await rhApp(at(2026, 12, 23), {still:true});
  ok(!/^j/.test(String(rhAm(a, at(2026, 12, 25)))), '25.12.: noch kein Jahres-Hinweis'); eq(rhAm(a, at(2026, 12, 25, 23, 59)), rhK(a)); ok(!/^j/.test(String(rhK(a))), '25.12. 23:59');
  eq(rhAm(a, at(2026, 12, 26, 0, 1)), 'j2026', '26.12. 0:01'); eq(rhT(a), 'Dein Jahresrückblick 2026');
  eq(rhAm(a, at(2026, 12, 31, 23, 59)), 'j2026', '31.12.');
  eq(rhAm(a, at(2027, 1, 1, 0, 1)), 'j2026', '1.1.: Rückblick auf das Vorjahr'); eq(rhT(a), 'Dein Jahresrückblick 2026', 'im Januar steht das Vorjahr im Text');
  eq(rhAm(a, at(2027, 1, 16)), 'j2026', '16.1.'); eq(rhAm(a, at(2027, 1, 31, 23, 59)), 'j2026', '31.1. 23:59');
  ok(!/^j/.test(String(rhAm(a, at(2027, 2, 1, 0, 1)))), '1.2.: kein Jahres-Hinweis mehr: ' + rhK(a)); a.noErrors();
  /* Mindestzahl: 4 Fahrten im Jahr reichen nicht, 5 schon. Fahrten des neuen Jahres zählen im Januar nicht fürs Vorjahr */
  const b = await rhApp(RH_J, {fahrten:[], still:true}); rgRides(b, [['2026-03-01', 40, 2], ['2026-04-01', 40, 2], ['2026-05-01', 40, 2], ['2026-06-01', 40, 2]]); b.page(null); ok(!/^j/.test(String(rhK(b))), '4 Fahrten: kein Hinweis');
  rgRides(b, [['2026-07-01', 40, 2]]); b.page(null); eq(rhK(b), 'j2026', '5 Fahrten: Hinweis'); b.noErrors();
  const c = await rhApp(at(2027, 1, 20), {fahrten:[], still:true}); rgRides(c, [['2026-03-01', 40, 2], ['2026-04-01', 40, 2], ['2026-05-01', 40, 2], ['2026-06-01', 40, 2], ['2027-01-12', 40, 2], ['2027-01-14', 40, 2]]); c.page(null);
  ok(!/^j/.test(String(rhK(c))), 'Januar: 4 Fahrten im Vorjahr und 2 im neuen Jahr ergeben keinen Jahres-Hinweis'); c.noErrors();
});

test('F89 Fenster Monat: Tag 1 bis 10 ja, Tag 11 nein; erst ab 2 Fahrten im Vormonat; Text nennt den Vormonat', async () => {
  const a = await rhApp(at(2027, 2, 1, 0, 1)); eq(rhK(a), 'm2027-01', '1.2.'); eq(rhT(a), 'Dein Rückblick Januar');
  eq(rhAm(a, at(2027, 2, 10, 23, 59)), 'm2027-01', '10.2. 23:59'); ok(!/^m/.test(String(rhAm(a, at(2027, 2, 11, 0, 1)))), '11.2.: kein Monats-Hinweis mehr: ' + rhK(a)); a.noErrors();
  const b = await rhApp(at(2026, 12, 5), {fahrten:[], still:true}); rgRides(b, [['2026-11-03', 40, 2]]); b.page(null); ok(!/^m/.test(String(rhK(b))), 'eine Fahrt im Vormonat: kein Hinweis');
  rgRides(b, [['2026-11-28', 40, 2]]); b.page(null); eq(rhK(b), 'm2026-11', 'zwei Fahrten: Hinweis'); eq(rhT(b), 'Dein Rückblick November'); b.noErrors();
  /* Jahreswechsel: Anfang Januar ohne genug Fahrten fürs Jahr bleibt der Monat Dezember */
  const c = await rhApp(at(2027, 1, 4), {fahrten:[], still:true}); rgRides(c, [['2026-12-05', 40, 2], ['2026-12-12', 40, 2]]); c.page(null); eq(rhK(c), 'm2026-12'); eq(rhT(c), 'Dein Rückblick Dezember'); c.noErrors();
});

test('F89 Reihenfolge: Jahr vor Monat vor Woche, immer nur einer; × blendet den jeweiligen aus und der nächste rückt nach', async () => {
  const a = await rhApp(at(2027, 1, 5), {woche:'zu', fahrten:[['2026-01-05', '2026-12-29']]}), D = a.w.document, x = () => rhHw(a).querySelector('.rc-hwx');
  eq(rhK(a), 'j2026', 'zuerst das Jahr'); eq(D.querySelectorAll('.rc-hw').length, 1);
  x().click(); await a.tick(30); eq(rhK(a), 'm2026-12', 'dann der Monat'); eq(rhT(a), 'Dein Rückblick Dezember'); eq(D.querySelectorAll('.rc-hw').length, 1);
  x().click(); await a.tick(30); ok(/^w\d{4}-\d\d-\d\d$/.test(String(rhK(a))), 'dann die Woche: ' + rhK(a)); eq(rhT(a), 'Dein Wochenrückblick'); eq(D.querySelectorAll('.rc-hw').length, 1);
  const wk = rhK(a); x().click(); await a.tick(30); ok(!rhHw(a), 'alle weggetippt: keine Zeile mehr');
  eq(Object.keys(a.$('S.rcWeg')).sort(), ['j2026', 'm2026-12', wk].sort(), 'drei Schlüssel gespeichert');
  /* Schlüssel der Woche ist der Montag der abgeschlossenen Woche */
  eq(wk, 'w' + a.$('wkStart(S.p, S.wk - 1)')); eq(new Date(wk.slice(1) + 'T12:00:00').getDay(), 1, 'Montag'); a.noErrors();
  /* Woche nur in der Folgewoche: liegt der letzte Rückblick zwei Wochen zurück, kein Hinweis */
  const b = await rhApp(RH_W, {woche:'zu'}); ok(/^w/.test(String(rhK(b))), 'Folgewoche: Hinweis'); b.$('S.p.whNew = S.wk - 2; S.p.wh[S.wk - 2] = S.p.wh[S.wk - 1]; save()'); b.page(null); ok(!rhHw(b), 'zwei Wochen alt: kein Hinweis'); b.noErrors();
});

test('F89 ×: blendet aus, bleibt nach Neustart aus, der Rückblick bleibt unter „Rückblicke“ erreichbar; ein neues Jahr meldet sich wieder', async () => {
  const a = await rhApp(RH_J, {fahrten:[['2026-01-05', '2026-12-20']]}), x = rhHw(a).querySelector('.rc-hwx'); eq(x.tagName, 'BUTTON'); ok(x.getAttribute('aria-label'), '× hat einen Namen für Vorleseprogramme');
  x.click(); await a.tick(30); ok(!rhHw(a), 'weg'); eq(a.$('S.rcWeg'), {j2026:1}); eq(a.$('pg'), null, 'bleibt auf der Startseite');
  a.page('week'); a.page(null); ok(!rhHw(a), 'bleibt weg nach Seitenwechsel');
  const b = await boot({now:RH_J, store:a.store()}); ok(!rhHw(b), 'bleibt weg nach Neustart'); eq(b.$('S.rcWeg'), {j2026:1}); eq(rhKf(b).length, 0, 'kein Konfetti nach Neustart');
  /* nichts gelöscht: der Jahresrückblick ist weiter über die Liste zu öffnen */
  b.page('rc'); ok(/2026/.test(b.text()), 'Liste der Rückblicke nennt 2026'); b.$("rcSel.y = 2026; goPg('rc-y')"); ok(/2026/.test(b.text()) && b.$('pg') === 'rc-y', 'Jahresrückblick 2026 öffnet'); b.noErrors();
  const st = b.store(); ok(!rhHw(await boot({now:at(2027, 1, 20), store:st})), 'auch im Januar weg');
  /* ein Jahr später: neuer Schlüssel, neuer Hinweis */
  const c = await boot({now:RH_J, store:st}); rhFahrten(c, '2027-03-01', '2027-06-30'); c.setNow(at(2027, 12, 27)); c.page(null);
  eq(rhK(c), 'j2027', 'Jahr 2027 meldet sich'); eq(rhT(c), 'Dein Jahresrückblick 2027'); eq(c.$('S.rcWeg.j2026'), 1, 'der alte Schlüssel bleibt'); c.noErrors(); a.noErrors();
});

test('F89 Tippen öffnet den richtigen Rückblick (Jahr, Monat, Woche); Öffnen blendet nicht aus, auch nicht nach Neustart', async () => {
  const j = await rhApp(RH_J), auf = async a => { rhHw(a).querySelector('.rc-hwb').click(); await a.tick(40); };
  eq(rhHw(j).querySelector('.rc-hwb').tagName, 'BUTTON', 'Zeile ist ein Knopf');
  await auf(j); eq(j.$('pg'), 'rc-y'); eq(j.$('rcSel.y'), 2026); ok(j.w.document.querySelector('#fx-rgk'), 'Kopf des Jahresrückblicks'); ok(/2026/.test(j.text()));
  eq(j.$('S.rcWeg'), undefined, 'Öffnen merkt nichts als weggetippt'); j.page(null); eq(rhK(j), 'j2026', 'nach dem Öffnen weiter da');
  const j2 = await boot({now:RH_J, store:j.store()}); eq(rhK(j2), 'j2026', 'auch nach Neustart'); j2.noErrors(); j.noErrors();
  const m = await rhApp(RH_M); eq(rhK(m), 'm2027-01'); await auf(m); eq(m.$('pg'), 'rc-m'); eq(m.$('rcSel.m'), '2027-01'); ok(/Januar/.test(m.text()), 'Monatsrückblick Januar: ' + m.text().slice(0, 120));
  m.page(null); eq(rhK(m), 'm2027-01', 'Monat bleibt nach dem Öffnen'); m.noErrors();
  const w = await rhApp(RH_W, {woche:'zu'}); ok(/^w/.test(String(rhK(w))), 'Wochen-Hinweis bei geschlossener Karte'); const wk = w.$('S.wk - 1'); await auf(w); eq(w.$('pg'), 'rc-w'); eq(w.$('rcSel.w'), wk); ok(new RegExp('Woche ' + wk + '\\b', 'i').test(w.text()), 'Wochenrückblick der Vorwoche: ' + w.text().slice(0, 120));
  w.page(null); ok(/^w/.test(String(rhK(w))), 'Woche bleibt nach dem Öffnen'); w.noErrors();
});

test('F89 Texte Deutsch und Englisch: Jahr, Monat, Woche und der Name des ×; kein deutscher Rest im Englischen', async () => {
  const j = await rhApp(RH_J); eq(rhT(j), 'Dein Jahresrückblick 2026'); eq(rhHw(j).querySelector('.rc-hwx').getAttribute('aria-label'), 'Hinweis ausblenden');
  await j.en(); j.page(null); await j.tick(30); eq(rhT(j), 'Your 2026 year in review'); eq(rhHw(j).querySelector('.rc-hwx').getAttribute('aria-label'), 'Hide hint'); eq(rhK(j), 'j2026'); j.noErrors();
  const m = await rhApp(at(2027, 1, 4), {fahrten:[['2026-12-01', '2026-12-12']]}); eq(rhT(m), 'Dein Rückblick Dezember'); await m.en(); m.page(null); await m.tick(30); eq(rhT(m), 'Your December review'); m.noErrors();
  const w = await rhApp(RH_W, {woche:'zu'}); eq(rhT(w), 'Dein Wochenrückblick'); await w.en(); w.page(null); await w.tick(30); eq(rhT(w), 'Your week in review');
  /* alle zwölf Monate sind übersetzt */
  const DE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const t = w.w.trText; DE.forEach((n, i) => eq(t('Dein Rückblick ' + n), `Your ${EN[i]} review`, n)); eq(t('Dein Jahresrückblick 2031'), 'Your 2031 year in review', 'jedes Jahr');
  w.noErrors();
});

test('F89 Darstellung bei 375 pt: Text einzeilig (DE und EN, alle Monate), Zeile und × mindestens 44 pt, keine runden Ecken, nichts ragt heraus, hell und dunkel', async () => {
  const a = await rhApp(RH_J); a.f.style.width = '375px'; await a.tick(40); a.page(null); const D = a.w.document, cs = e => a.w.getComputedStyle(e);
  const einz = (was) => { const t = rhHw(a).querySelector('.rc-hwt'), lh = parseFloat(cs(t).lineHeight) || parseFloat(cs(t).fontSize) * 1.3, h = t.getBoundingClientRect().height; ok(h > 0 && h < lh * 1.6, `${was}: einzeilig (Höhe ${h.toFixed(1)}, Zeile ${lh.toFixed(1)})`); };
  const masse = was => { const hw = rhHw(a), b = hw.querySelector('.rc-hwb').getBoundingClientRect(), x = hw.querySelector('.rc-hwx').getBoundingClientRect(), r = hw.getBoundingClientRect();
    ok(b.height >= 44, `${was}: Zeile ${b.height} pt hoch`); ok(x.width >= 44 && x.height >= 44, `${was}: × ${x.width}×${x.height}`); ok(r.left >= -.5 && r.right <= 375.5, `${was}: innerhalb 375 pt`); ok(b.right <= x.left + .5, `${was}: Zeile und × überlappen nicht`);
    ok(D.documentElement.scrollWidth <= 375, `${was}: keine waagrechte Verschiebung`);
    [hw, hw.querySelector('.rc-hwb'), hw.querySelector('.rc-hwx')].forEach(e => ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].forEach(k => eq(cs(e)[k], '0px', `${was}: ${e.className} ${k}`))); };
  einz('Jahr DE'); masse('hell');
  /* alle Monatsnamen und die Woche mit den echten Texten in der Zeile */
  const t = rhHw(a).querySelector('.rc-hwt'), alt = t.textContent;
  for (const s of ['Dein Rückblick September', 'Dein Rückblick Dezember', 'Dein Rückblick Februar', 'Dein Wochenrückblick', 'Your September review', 'Your 2026 year in review', 'Your week in review']) { t.textContent = s; einz(s); } t.textContent = alt;
  a.$("document.documentElement.setAttribute('data-theme', 'dark')"); await a.tick(30); einz('dunkel'); masse('dunkel');
  ok(cs(rhHw(a)).backgroundColor !== cs(rhHw(a).querySelector('.rc-hwt')).color, 'Text hebt sich vom Grund ab');
  await a.en(); a.page(null); await a.tick(30); eq(rhT(a), 'Your 2026 year in review'); einz('Jahr EN'); masse('EN'); a.noErrors();
});

test('F89 Konfetti: einmalig beim ersten Erscheinen des Jahres-Hinweises, über die ganze Seite, nimmt keine Tipper an, keine Scrollleiste, verschwindet von selbst', async () => {
  const a = await rhApp(RH_J, {still:true}), D = a.w.document; a.f.style.width = '375px'; await a.tick(30);
  eq(rhKf(a).length, 0, 'vor dem Hinweis kein Konfetti'); eq(a.$('S.rcKonf'), undefined);
  const sw0 = D.documentElement.scrollWidth; a.page(null); eq(rhK(a), 'j2026');
  let K = rhKf(a); eq(K.length, 1, 'ein Feld'); const k = K[0], cs = a.w.getComputedStyle(k), r = k.getBoundingClientRect();
  eq(a.$('S.rcKonf'), {j2026:1}, 'Merker gesetzt'); eq(JSON.parse(a.store()['kurbelwerk.v2']).rcKonf, {j2026:1}, 'Merker gespeichert');
  eq(cs.pointerEvents, 'none', 'nimmt keine Tipper an'); eq(cs.position, 'fixed'); eq(cs.overflow, 'hidden'); eq(k.getAttribute('aria-hidden'), 'true');
  ok(r.left <= .5 && r.top <= .5 && r.width >= a.w.innerWidth - 1 && r.height >= a.w.innerHeight - 1, `über die ganze Seite: ${r.width}×${r.height} von ${a.w.innerWidth}×${a.w.innerHeight}`);
  const n = k.querySelectorAll('i').length; ok(n >= 30, 'Schnipsel: ' + n);
  [...k.querySelectorAll('i')].slice(0, 12).forEach(i => { const c = a.w.getComputedStyle(i); eq(c.borderTopLeftRadius, '0px', 'eckige Schnipsel'); const [, rr, gg, bb] = /rgba?\((\d+), (\d+), (\d+)/.exec(c.backgroundColor) || [0, 0, 0, 0];
    ok(!(+rr > 180 && +bb < 110), `kein Gelb oder Rot: ${c.backgroundColor}`); });
  /* keine Scrollleiste, nichts verschiebt sich; der Tipper geht durch das Feld auf den Hinweis */
  eq(D.documentElement.scrollWidth, sw0, 'Breite unverändert'); ok(D.documentElement.scrollWidth <= 375, 'keine waagrechte Scrollleiste');
  const hb = rhHw(a).querySelector('.rc-hwb').getBoundingClientRect(), tr = D.elementFromPoint(hb.left + 40, hb.top + hb.height / 2); ok(tr && tr.closest('#rc-hw') && !tr.closest('.rc-kf'), 'Tipper erreicht den Hinweis');
  /* erneutes Zeichnen währenddessen: kein zweites Feld */
  a.page(null); a.$('render()'); a.page('week'); a.page(null); eq(rhKf(a).length, 1, 'kein zweites Feld'); ok(rhKf(a)[0] === k, 'dasselbe Feld läuft weiter');
  await a.tick(3300); eq(rhKf(a).length, 0, 'Feld entfernt sich selbst'); eq(D.querySelectorAll('#rc-kf').length, 0);
  a.page(null); a.$('render()'); eq(rhKf(a).length, 0, 'kein zweites Mal'); ok(rhHw(a), 'Hinweis bleibt');
  const b = await boot({now:at(2026, 12, 30), store:a.store()}); eq(rhK(b), 'j2026'); eq(rhKf(b).length, 0, 'nach Neustart kein Konfetti mehr'); b.page(null); eq(rhKf(b).length, 0);
  const c = await boot({now:at(2027, 1, 12), store:a.store()}); eq(rhK(c), 'j2026'); eq(rhKf(c).length, 0, 'im Januar kein zweites Konfetti fürs selbe Jahr'); a.noErrors(); b.noErrors(); c.noErrors();
});

test('F89 Konfetti: nicht bei offenem Fenster (holt es danach nach), nie bei „Bewegung reduzieren“', async () => {
  const a = await rhApp(RH_J, {still:true}), D = a.w.document, dlg = D.createElement('div'); dlg.setAttribute('role', 'dialog'); D.body.appendChild(dlg);
  a.page(null); eq(rhK(a), 'j2026', 'Hinweis steht'); eq(rhKf(a).length, 0, 'offenes Fenster: kein Konfetti'); eq(a.$('S.rcKonf'), undefined, 'nicht als gezeigt gemerkt');
  dlg.remove(); a.page(null); eq(rhKf(a).length, 1, 'nach dem Schließen nachgeholt'); eq(a.$('S.rcKonf'), {j2026:1}); a.noErrors();
  const b = await rhApp(RH_J, {still:true}); rhRuhig(b); b.page(null); eq(rhK(b), 'j2026', 'Hinweis auch bei „Bewegung reduzieren“'); eq(rhKf(b).length, 0, 'kein Konfetti');
  b.$('render()'); b.page('week'); b.page(null); eq(rhKf(b).length, 0);
  rhHw(b).querySelector('.rc-hwb').click(); await b.tick(40); eq(b.$('pg'), 'rc-y'); eq(rhKf(b).length, 0, 'auch im Jahresrückblick keines'); b.noErrors();
});

test('F89 Konfetti: Monats- und Wochen-Hinweis ohne Konfetti; Jahres-Hinweis nach × ohne Konfetti', async () => {
  const m = await rhApp(RH_M); eq(rhK(m), 'm2027-01'); eq(rhKf(m).length, 0, 'Monat'); eq(m.$('S.rcKonf'), undefined); rhHw(m).querySelector('.rc-hwb').click(); await m.tick(40); eq(m.$('pg'), 'rc-m'); eq(rhKf(m).length, 0, 'Monatsrückblick offen'); m.noErrors();
  const w = await rhApp(RH_W, {woche:'zu'}); ok(/^w/.test(String(rhK(w))), 'Wochen-Hinweis bei geschlossener Karte'); eq(rhKf(w).length, 0, 'Woche'); eq(w.$('S.rcKonf'), undefined); rhHw(w).querySelector('.rc-hwb').click(); await w.tick(40); eq(w.$('pg'), 'rc-w'); eq(rhKf(w).length, 0, 'Wochenrückblick offen'); w.noErrors();
  /* schon weggetippt (z. B. aus einer Sicherung): kein Hinweis, also auch kein Konfetti */
  const j = await rhApp(RH_J, {still:true, fahrten:[['2026-01-05', '2026-12-20']]}); j.$('S.rcWeg = {j2026:1}; save()'); j.page(null); ok(!rhHw(j)); eq(rhKf(j).length, 0); eq(j.$('S.rcKonf'), undefined); j.noErrors();
});

test('F89 Konfetti im Jahresrückblick: kurzer Auftakt bei jedem Öffnen, nicht beim Neuzeichnen der offenen Seite, leichter als auf der Startseite', async () => {
  const a = await rhApp(RH_J), D = a.w.document, voll = rhKf(a)[0].querySelectorAll('i').length; await a.tick(3300); eq(rhKf(a).length, 0, 'Voraussetzung: erstes Konfetti vorbei');
  rhHw(a).querySelector('.rc-hwb').click(); await a.tick(40); eq(a.$('pg'), 'rc-y'); let K = rhKf(a); eq(K.length, 1, 'Auftakt beim Öffnen');
  const n = K[0].querySelectorAll('i').length; ok(n > 0 && n < voll, `leichter als auf der Startseite: ${n} statt ${voll}`); eq(a.w.getComputedStyle(K[0]).pointerEvents, 'none');
  a.$('render()'); eq(rhKf(a).length, 1, 'Neuzeichnen: kein zweites Feld');
  await a.tick(2200); eq(rhKf(a).length, 0, 'kurz: nach gut 2 Sekunden weg'); a.$('render()'); a.$('render()'); eq(rhKf(a).length, 0, 'Neuzeichnen der offenen Seite startet nichts');
  a.page(null); eq(rhKf(a).length, 0, 'zurück auf der Startseite kein Konfetti'); a.$("rcSel.y = 2026; goPg('rc-y')"); eq(rhKf(a).length, 1, 'erneutes Öffnen: wieder der Auftakt');
  eq(a.$('S.rcKonf'), {j2026:1}, 'Merker der Startseite unverändert'); a.noErrors();
  /* Öffnen, während das Konfetti der Startseite noch läuft: es bleibt bei einem Feld */
  const b = await rhApp(RH_J); eq(rhKf(b).length, 1); rhHw(b).querySelector('.rc-hwb').click(); await b.tick(40); eq(b.$('pg'), 'rc-y'); eq(rhKf(b).length, 1, 'nie zwei Felder'); b.noErrors();
});

test('Aufleuchten zum Konfetti: Jahres-Hinweis und Kopf des Jahresrückblicks, zweimal weich, übersteht Neuzeichnen, endet von selbst; nicht ohne Konfetti, nicht bei „Bewegung reduzieren“', async () => {
  const bl = x => [...x.w.document.querySelectorAll('.rc-bl')].map(e => e.id), a = await rhApp(RH_J, {still:true}), D = a.w.document; a.page(null); eq(bl(a), ['rc-hw'], 'Hinweis leuchtet');
  const cs = () => a.w.getComputedStyle(rhHw(a), '::after'), h = rhHw(a).getBoundingClientRect().height; eq([cs().animationName, cs().animationIterationCount, cs().pointerEvents], ['rcAufl', '1', 'none']); ok(parseFloat(cs().animationDuration) >= 1.5, 'höchstens rund 1 Hz, kein Flackern');
  await a.tick(600); a.$('render()'); eq(bl(a), ['rc-hw'], 'nach dem Neuzeichnen weiter'); ok(parseInt(rhHw(a).style.getPropertyValue('--rcb'), 10) <= -190, 'an derselben Stelle: ' + rhHw(a).style.getPropertyValue('--rcb'));
  await a.wenn(() => !bl(a).length); eq(bl(a), [], 'endet von selbst'); eq(rhHw(a).getBoundingClientRect().height, h, 'nichts verrutscht'); a.$('render()'); eq(bl(a), [], 'kein zweites Mal');
  await a.wenn(() => !rhKf(a).length); rhHw(a).querySelector('.rc-hwb').click(); await a.tick(40); eq(bl(a), ['fx-rgk'], 'Kopf des Jahresrückblicks'); await a.wenn(() => !bl(a).length); a.$('render()'); eq(bl(a), [], 'Neuzeichnen startet nichts'); a.noErrors();
  /* gleich nach dem Hinweis geöffnet: Konfetti läuft noch, der Kopf leuchtet trotzdem */
  const b = await rhApp(RH_J); rhHw(b).querySelector('.rc-hwb').click(); await b.tick(40); eq(bl(b), ['fx-rgk']); b.noErrors();
  const r = await rhApp(RH_J, {still:true}); rhRuhig(r); r.page(null); eq(bl(r), [], 'Bewegung reduzieren'); rhHw(r).querySelector('.rc-hwb').click(); await r.tick(40); eq(bl(r), []); r.noErrors();
  const m = await rhApp(RH_M); eq(bl(m), [], 'Monats-Hinweis leuchtet nicht'); m.noErrors();
});

/* Wochenkarte (reviewCard) auf der Startseite: Abschnitt mit dem Knopf „Rückblick schließen“ */
const rhKarte = a => [...a.w.document.querySelectorAll('#app section')].find(e => e.querySelector('button[aria-label="Rückblick schließen"], button[aria-label="Close review"]')) || null;

test('F89 Woche: keine Zeile, solange die Wochenkarte auf der Startseite steht; nach dem Schließen oder Ausblenden der Karte erscheint sie', async () => {
  const a = await rhApp(RH_W, {woche:true}); ok(rhKarte(a), 'Voraussetzung: Wochenkarte sichtbar'); ok(!rhHw(a), 'Karte sichtbar: keine Hinweiszeile (derselbe Rückblick stünde doppelt): ' + rhK(a));
  a.page('week'); a.page(null); a.$('render()'); ok(!rhHw(a) && rhKarte(a), 'bleibt so nach Seitenwechsel und Neuzeichnen');
  const st0 = a.store(); /* Stand mit sichtbarer Karte, für den Neustart weiter unten (ein Start löst die vorige App ab) */
  /* Karte über ihr × schließen: jetzt meldet die Zeile den Rückblick, die Karte ist weg */
  rhKarte(a).querySelector('button[aria-label="Rückblick schließen"]').click(); await a.tick(30); ok(!rhKarte(a), 'Karte geschlossen');
  eq(rhK(a), 'w' + a.$('wkStart(S.p, S.wk - 1)'), 'Zeile erscheint'); eq(rhT(a), 'Dein Wochenrückblick'); eq(a.w.document.querySelectorAll('.rc-hw').length, 1);
  const st1 = a.store();
  /* × an der Zeile: dann steht keins von beiden */
  rhHw(a).querySelector('.rc-hwx').click(); await a.tick(30); ok(!rhHw(a) && !rhKarte(a), 'beides weg'); a.noErrors();
  const n = await boot({now:RH_W, store:st0}); ok(rhKarte(n) && !rhHw(n), 'Karte sichtbar, auch nach Neustart keine Zeile'); n.noErrors();
  const n2 = await boot({now:RH_W, store:st1}); ok(/^w/.test(String(rhK(n2))) && !rhKarte(n2), 'nach Neustart: Zeile statt Karte'); n2.noErrors();
  /* Karte ausgeblendet (Startseite anpassen): Zeile da; wieder eingeblendet: Karte da, Zeile weg */
  const b = await rhApp(RH_W, {woche:true}); ok(!rhHw(b) && rhKarte(b)); b.w.hsEye('rueckblick'); b.page(null); ok(!rhKarte(b), 'Karte ausgeblendet'); ok(/^w/.test(String(rhK(b))), 'ausgeblendet: Zeile');
  b.w.hsEye('rueckblick'); b.page(null); ok(rhKarte(b), 'wieder eingeblendet'); ok(!rhHw(b), 'eingeblendet: keine Zeile'); b.noErrors();
  /* Jahr und Monat hängen nicht an der Wochenkarte: mit sichtbarer Karte erscheinen sie, nach dem Wegtippen beider bleibt die Zeile leer */
  const c = await rhApp(at(2027, 1, 5), {woche:true, fahrten:[['2026-01-05', '2026-12-29']]}); ok(rhKarte(c), 'Karte sichtbar'); eq(rhK(c), 'j2026', 'Jahr trotz Wochenkarte');
  rhHw(c).querySelector('.rc-hwx').click(); await c.tick(30); eq(rhK(c), 'm2026-12', 'Monat trotz Wochenkarte'); rhHw(c).querySelector('.rc-hwx').click(); await c.tick(30); ok(!rhHw(c), 'Woche nicht als Zeile, solange die Karte steht'); ok(rhKarte(c)); c.noErrors();
  /* Englisch und ohne Leistungsmesser */
  const e = await rhApp(RH_W, {woche:true, d:{noPwr:true, ftp:0}}); await e.en(); e.page(null); await e.tick(30); ok(rhKarte(e) && !rhHw(e), 'EN, ohne Leistungsmesser: Karte, keine Zeile');
  e.$('whClose(S.wk - 1)'); await e.tick(30); eq(rhT(e), 'Your week in review'); e.noErrors('EN ohne Leistungsmesser');
});

test('F89 Zeichen: Jahres-Hinweis mit Pokal, Monats- und Wochen-Hinweis mit Kalender; als SVG, kein Emoji, auch im Januar, auf Englisch und dunkel', async () => {
  const ic = a => { const e = rhHw(a).querySelector('svg.rc-hwi'); ok(e, 'Zeichen als SVG'); eq(e.getAttribute('aria-hidden'), 'true'); return e.innerHTML.replace(/\s+/g, ' ').trim(); };
  const KAL = 'M4 5h16v15H4z', kal = s => s.includes(KAL) && /M9 3v4M15 3v4/.test(s) /* Blatt mit zwei Ringen */, emoji = a => /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(rhHw(a).textContent);
  const j = await rhApp(RH_J), J = ic(j); ok(!kal(J), 'Jahr: kein Kalender: ' + J); ok(!emoji(j), 'kein Emoji');
  /* Pokal: Kelch oben (schmaler werdend), zwei Henkel links und rechts, Fuß unten – drei Teile, Henkel spiegelgleich um die Mitte x = 12 */
  const P = [...rhHw(j).querySelectorAll('svg.rc-hwi path')].map(p => p.getBBox()); eq(P.length, 3, 'Kelch, Henkel, Fuß');
  const [kelch, henkel, fuss] = P; ok(henkel.x < kelch.x && henkel.x + henkel.width > kelch.x + kelch.width, 'Henkel ragen links und rechts über den Kelch');
  ok(Math.abs(henkel.x + henkel.width / 2 - 12) < .6 && Math.abs(kelch.x + kelch.width / 2 - 12) < .6, 'mittig'); ok(fuss.y + fuss.height > kelch.y + kelch.height && fuss.width < kelch.width + .1, 'Fuß unter dem Kelch');
  /* Englisch und dunkel: weiter der Pokal (jede App fertig prüfen, bevor die nächste startet) */
  const gr = a => { const r = rhHw(a).querySelector('svg.rc-hwi').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }, gJ = gr(j);
  await j.en(); j.page(null); await j.tick(30); eq(ic(j), J, 'EN: Pokal'); j.$("document.documentElement.setAttribute('data-theme', 'dark')"); await j.tick(30); eq(ic(j), J, 'dunkel: Pokal'); j.noErrors();
  const m = await rhApp(RH_M), M = ic(m); ok(kal(M), 'Monat: Kalender: ' + M); ok(!emoji(m)); ok(J !== M, 'Jahr anders als Monat'); eq(gJ, gr(m), 'gleiche Größe wie das Kalender-Zeichen');
  await m.en(); m.page(null); await m.tick(30); eq(ic(m), M, 'EN: Kalender'); m.noErrors();
  const w = await rhApp(RH_W, {woche:'zu'}), W = ic(w); ok(kal(W), 'Woche: Kalender: ' + W); eq(W, M, 'Monat und Woche gleich'); w.noErrors();
  /* Januar: Rückblick aufs Vorjahr, weiter der Pokal */
  const jan = await rhApp(at(2027, 1, 12)); eq(rhK(jan), 'j2026'); eq(ic(jan), J, 'Januar: Pokal'); jan.noErrors();
});

test('F89 Konfetti-Farben: alle Schnipsel Türkis, Blau oder hell – kein Gelb, Rot, Orange; im hellen Design kein Navy #071747; hell und dunkel, Startseite und Auftakt', async () => {
  const farben = a => [...new Set(rhKf(a).flatMap(k => [...k.querySelectorAll('i')]).map(i => a.w.getComputedStyle(i).backgroundColor))];
  const hsl = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c); if (!m) throw new Fail('Farbe nicht lesbar: ' + c); const [r, g, b] = [m[1] / 255, m[2] / 255, m[3] / 255], mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
    const h = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 * 60 : mx === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60; return {h, s:!d ? 0 : d / (1 - Math.abs(2 * l - 1)), l, al:m[4] == null ? 1 : +m[4], rgb:[+m[1], +m[2], +m[3]]}; };
  const pruef = (a, was, hell) => { const F = farben(a); ok(F.length >= 3, was + ': mehrere Farben: ' + F.join(' | '));
    F.forEach(c => { const f = hsl(c); ok(f.al > 0, `${was}: Schnipsel hat eine Farbe: ${c}`);
      /* Rot, Orange, Gelb liegen im Farbkreis bei 0–75° und ab 330°; ungesättigte (Weiß, Hellgrau) zählen nicht */
      ok(!(f.s > .2 && (f.h < 75 || f.h >= 330)), `${was}: kein Gelb, Rot oder Orange: ${c} (Farbton ${Math.round(f.h)}°)`);
      ok(f.s <= .2 || (f.h >= 150 && f.h <= 250), `${was}: Türkis bis Blau: ${c} (Farbton ${Math.round(f.h)}°)`);
      if (hell) { ok(f.rgb.join(',') !== '7,23,71', was + ': kein Navy #071747'); ok(f.l > .2, `${was}: kein Navy-Ton im hellen Design: ${c}`); } }); };
  const h = await rhApp(RH_J, {still:true}); h.$("document.documentElement.setAttribute('data-theme', 'light')"); h.page(null); eq(rhKf(h).length, 1, 'hell: Konfetti läuft'); pruef(h, 'hell, Startseite', true);
  await h.tick(3300); rhHw(h).querySelector('.rc-hwb').click(); await h.tick(40); eq(rhKf(h).length, 1, 'hell: Auftakt'); pruef(h, 'hell, Auftakt', true); h.noErrors();
  const d = await rhApp(RH_J, {still:true}); d.$("document.documentElement.setAttribute('data-theme', 'dark')"); d.page(null); eq(rhKf(d).length, 1, 'dunkel: Konfetti läuft'); pruef(d, 'dunkel, Startseite', false);
  await d.tick(3300); rhHw(d).querySelector('.rc-hwb').click(); await d.tick(40); eq(rhKf(d).length, 1, 'dunkel: Auftakt'); pruef(d, 'dunkel, Auftakt', false); d.noErrors();
});

test('F89 Speicher: höchstens 30 weggetippte Schlüssel, kaputte Werte stören nicht, Altdaten ohne die Schlüssel laden', async () => {
  const a = await rhApp(RH_J, {fahrten:[['2026-01-05', '2026-12-20']]});
  for (let i = 0; i < 40; i++) a.w.rcHinweisWeg('w2025-' + String(i).padStart(2, '0')); const ks = Object.keys(a.$('S.rcWeg')); ok(ks.length <= 30, 'höchstens 30: ' + ks.length); ok(ks.includes('w2025-39') && !ks.includes('w2025-00'), 'die jüngsten bleiben');
  eq(rhK(a), 'j2026', 'fremde Schlüssel blenden das Jahr nicht aus'); a.noErrors(); const st = a.store();
  for (const v of ['"x"', 'null', '[]', '7', '{"j2026":0}']) { const b = await rhApp(RH_J, {still:true, fahrten:[['2026-01-05', '2026-12-20']]}); b.$(`S.rcWeg = ${v}; S.rcKonf = ${v}; save()`); b.page(null); eq(rhK(b), 'j2026', 'rcWeg = ' + v);
    rhHw(b).querySelector('.rc-hwx').click(); await b.tick(30); ok(!rhHw(b), '× wirkt bei rcWeg = ' + v); eq(b.$('S.rcWeg.j2026'), 1); b.noErrors('rcWeg = ' + v); }
  /* Altdaten: Stand von vor F89 (ohne rcWeg, rcKonf, mit dem früheren Merker rcSeen) lädt, der frühere Merker bleibt erhalten */
  const s = JSON.parse(st['kurbelwerk.v2']); delete s.rcWeg; delete s.rcKonf; s.rcSeen = {y2026:1, 'm2026-11':1}; st['kurbelwerk.v2'] = JSON.stringify(s);
  const c = await boot({now:RH_J, store:st}); eq(c.$('S.rcSeen'), {y2026:1, 'm2026-11':1}, 'früherer Merker bleibt'); eq(rhK(c), 'j2026', 'Altdaten: Hinweis erscheint'); eq(rhKf(c).length, 1); c.noErrors('Altdaten');
});

test('F89 Sicherungsdatei: weggetippt und Konfetti-Merker kommen zurück; alte Sicherung ohne die Schlüssel lädt und meldet den Rückblick', async () => {
  const a = await rhApp(RH_J, {fahrten:[['2026-01-05', '2026-12-20']]}); eq(a.$('S.rcKonf'), {j2026:1}); rhHw(a).querySelector('.rc-hwx').click(); await a.tick(30);
  const f = await hsTSicher(a), o = JSON.parse(f.txt); eq(o.state.rcWeg, {j2026:1}, 'in der Datei'); eq(o.state.rcKonf, {j2026:1}, 'in der Datei');
  const laden = text => rhLaden(f, text, RH_J);
  const b = await laden(f.txt); eq(b.$('S.rcWeg'), {j2026:1}); eq(b.$('S.rcKonf'), {j2026:1}); ok(!rhHw(b), 'bleibt weggetippt'); eq(rhKf(b).length, 0); b.noErrors();
  const alt = JSON.parse(f.txt); delete alt.state.rcWeg; delete alt.state.rcKonf; const c = await laden(JSON.stringify(alt));
  eq(c.$('S.rcWeg'), undefined); eq(rhK(c), 'j2026', 'alte Sicherung: Hinweis erscheint'); eq(rhT(c), 'Dein Jahresrückblick 2026'); c.noErrors('alte Sicherung'); a.noErrors();
});

test('F89 „Wusstest du schon?“: Eintrag rchinweis mit englischem Text; der Knopf führt zum Hinweis, ohne Hinweis zur Liste der Rückblicke', async () => {
  const a = await rhApp(RH_J), e = a.$("DYK.find(x => x[0] === 'rchinweis')"); ok(e, 'Eintrag da'); ok(/ganz oben auf der Startseite/.test(e[1]), e[1]); eq(e[2], 'Rückblicke ansehen');
  eq(a.$("DYK.find(x => x[0] === 'rchinweis')[4]()"), true, 'mit Fahrten sichtbar');
  a.page('week'); a.$("dykRun(DYK.find(x => x[0] === 'rchinweis')[3])"); await a.tick(200); eq(a.$('pg'), null, 'mit Hinweis: Startseite'); ok(rhHw(a), 'Hinweis sichtbar'); ok(rhHw(a).classList.contains('dyk-hit'), 'Hinweis hervorgehoben');
  rhHw(a).querySelector('.rc-hwx').click(); await a.tick(30); a.page('week'); a.$("dykRun(DYK.find(x => x[0] === 'rchinweis')[3])"); await a.tick(200); eq(a.$('pg'), 'rc', 'ohne Hinweis: Liste der Rückblicke'); a.noErrors();
  await a.w.i18nLoad(); a.$("S.lang = 'en'"); const t = a.w.trText; ok(/^When a review is ready/.test(t(e[1])), 'EN: ' + t(e[1])); eq(t(e[2]), 'View reviews');
  const leer = await boot(); makePlan(leer, RG_D); eq(leer.$("DYK.find(x => x[0] === 'rchinweis')[4]()"), false, 'ohne Fahrten kein Tipp'); leer.noErrors();
});
