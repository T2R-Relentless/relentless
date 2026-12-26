/* B7: Aktionsknöpfe der Hinweiskarten („Wusstest du schon?“, „Tipp zu heute“, „Was ist neu“, Startseite) */
R.file = 'hints';
/* Ziel einer Aktion ist gültig: eine Unterseite mit Inhalt (ohne Kopfzeile, Titel und Navigation mehr als 60 Zeichen),
   ein geöffneter Dialog oder die Startseite mit Inhalt */
const landed = a => { const d = a.w.document; if (d.querySelector('.exov, .sqov, [role=dialog]')) return true;
  const L = a.text().split('\n').filter(Boolean), body = L.slice(3, -5).filter(l => !/^‹ /.test(l)).join('\n');
  return body.length > 60; };

test('„Fahrten ansehen“ ohne bewertete Fahrt: Logbuch mit Hinweis', async () => {
  const a = await boot(); makePlan(a, SCEN[0].d); a.w.dykGo('dykRides()');
  eq(a.$('pg'), 'logbook'); ok(/Noch keine bewertete Fahrt – nach deiner nächsten Fahrt findest du die Auswertung hier\./.test(a.text()), 'Hinweis sichtbar');
  a.w.goPg('week'); a.w.goPg('logbook'); ok(!/Noch keine bewertete Fahrt/.test(a.text()), 'Hinweis nur nach dem Tipp'); a.noErrors();
});

test('„Fahrten ansehen“ mit bewerteten Fahrten: neueste in der Detailansicht', async () => {
  const a = await boot(); makePlan(a, SCEN[0].d);
  a.$(`S.man = [{id:'m1', n:'Alt', day:'2026-11-08', ts:'2026-11-08T07:00:00.000Z', sec:3600, km:30, hm:200, tss:50}, {id:'m2', n:'Neu', day:'2026-11-10', ts:'2026-11-10T07:00:00.000Z', sec:3600, km:32, hm:250, tss:55}, {id:'m3', n:'Unbewertet', day:'2026-11-11', ts:'2026-11-11T06:00:00.000Z', sec:1800, km:15, hm:50, tss:20}];
    S.lb = {m1:{k:'x', day:'2026-11-08', n:'Alt', cls:'z2', msgs:[], at:1}, m2:{k:'p', day:'2026-11-10', n:'Grundlage', score:82, msgs:[], at:2}}; save();`);
  a.w.dykGo('dykRides()'); eq(a.$('pg'), 'lb-ride'); eq(a.$('lbSel'), 'm2', 'neueste bewertete Fahrt, nicht die unbewertete');
  ok(/10\.11\.2026/.test(a.text()), 'Detailansicht zeigt die Fahrt'); a.noErrors();
});

test('Jede Aktion in „Wusstest du schon?“ hat ein gültiges Ziel', async () => {
  const a0 = await boot(), acts = a0.$('DYK.map(t => [t[0], t[3]]).filter(t => t[1])'), bad = [];
  for (const [id, act] of acts) {
    const a = await boot(); makePlan(a, SCEN[1].d, SCEN[1].subs); a.page(null);
    try { a.w.dykGo(act); await a.tick(80); } catch (e) { bad.push(`${id}: ${e.message}`); continue; }
    const e = a.errs().concat(a.$('elogRead()').map(x => x.m)); if (e.length) bad.push(`${id}: ${e[0]}`); else if (!landed(a)) bad.push(`${id}: keine Ansicht (${act})`);
  }
  eq(bad, []); ok(acts.length >= 20, acts.length + ' Aktionen geprüft');
});

test('„Mehr dazu“ in „Tipp zu heute“ öffnet den passenden Wissensabschnitt', async () => {
  const a = await boot(), ids = ['w-erh', 'w-vor', 'w-waehrend', 'w-race', 'w-train', 'w-calc', 'w-sex', 'w-supp', 'w-nach', 'w-zonen', 'w-zeit', 'w-alltag', 'w-energie'], bad = [];
  makePlan(a, SCEN[0].d);
  for (const id of ids) { a.page(null); a.w.wOpen(id); await a.tick(80); const el = a.w.document.getElementById(id); if (a.$('pg') !== 'science' || !el) bad.push(id + (el ? '' : ': Abschnitt fehlt')); else if (el.tagName === 'DETAILS' && !el.open) bad.push(id + ': nicht aufgeklappt'); }
  eq(bad, []); a.noErrors();
});

test('„Zeigen“ in „Was ist neu“ führt zu einer vorhandenen Ansicht', async () => {
  const a0 = await boot(), n = a0.$('wnItems(0, APP_VERSION, null, 99).items.length'), bad = [];
  for (let k = 0; k < n; k++) {
    const a = await boot(); makePlan(a, SCEN[2].d); a.$('wnShow = {from:0, auto:false}'); const it = a.$(`wnItems(0, APP_VERSION, null, 99).items[${k}]`);
    if (!it.go) continue; a.w.wnJump(k); await a.tick(50);
    if (a.errs().length || a.$('elogRead()').length) bad.push(`${it.go}: Fehler`); else if (!landed(a) || (a.$('pg') == null && !/^(nav:(home|week)|fn:coFitDyk|fn:coAwDyk|fn:dykCoMin|fn:dykCbf|fn:hsDyk|fn:hsDykWz|fn:hsDykDar|fn:hsDykAna)$/.test(it.go))) bad.push(`${it.go}: Ziel ${a.$('pg')}`); /* F50: fn:coFitDyk führt zum Befinden auf Heute, F51: fn:coAwDyk zu den Antwort-Kacheln der Coach-Karte, F62: fn:hsDykWz zur Werte-Reihe auf Heute, F60: fn:dykCoMin zum Knopf „Minimieren“, F61: fn:hsDyk zum Knopf „Startseite anpassen“, F66: fn:hsDykDar zur Auswahl „Darstellung“ in „Startseite anpassen“, F75: fn:hsDykAna zur Auswahl „Wert“ dort */
  }
  eq(bad, []);
});

test('Alle Knöpfe der Startseite lösen keinen Fehler aus', async () => {
  const a0 = await boot(); makePlan(a0, SCEN[1].d, SCEN[1].subs); a0.page(null);
  const ocs = [...new Set([...a0.w.document.querySelectorAll('#app button[onclick]')].map(b => b.getAttribute('onclick')))], bad = [];
  for (const oc of ocs) {
    const a = await boot({store:a0.store()}); a.page(null); const b = [...a.w.document.querySelectorAll('#app button[onclick]')].find(x => x.getAttribute('onclick') === oc);
    if (!b) continue; try { b.click(); await a.tick(60); } catch (e) { bad.push(`${oc}: ${e.message}`); continue; }
    const e = a.errs().concat(a.$('elogRead()').map(x => x.m)); if (e.length) bad.push(`${oc}: ${e[0]}`);
  }
  eq(bad, []); ok(ocs.length >= 10, ocs.length + ' Knöpfe geprüft');
});

/* Hinweise ausdünnen: Jede Fußnote mit Stern (fnStern) hat davor eine Marke (fnMark) an Bezugswort, Feldnamen oder
   Überschrift derselben Karte (kleinster gemeinsamer Rahmen umfasst nicht mehrere Karten), und jede Marke hat ihre Fußnote. Zeilen ohne eindeutigen Bezug sind Kleingedrucktes ohne Stern. */
const fnPruef = a => a.$(`(() => { const bad = []; let pend = [];
  for (const e of document.querySelectorAll('#app .fnm')) { const f = e.closest('.fnst');
    if (!f) { pend.push(e); continue; }
    if (!pend.length) bad.push('Fußnote ohne Marke: ' + f.textContent.trim().slice(0, 70));
    else for (const m of pend) { let c = f.parentElement; while (c && !c.contains(m)) c = c.parentElement; if (!c || c.id === 'app' || (!c.closest('section, div.panel') && /\\bspace-y-[4-9]\\b/.test(c.className)) || c.querySelectorAll('section, div.panel').length > 1) bad.push('Marke nicht in der Karte der Fußnote: ' + m.parentElement.textContent.trim().slice(0, 50) + ' | ' + f.textContent.trim().slice(0, 50)); }
    pend = []; }
  pend.forEach(m => bad.push('Marke ohne Fußnote: ' + m.parentElement.textContent.trim().slice(0, 70)));
  return bad; })()`);
test('Fußnoten: kein Stern ohne Marke und keine Marke ohne Fußnote auf allen Hauptseiten und in der Planung', async () => {
  const bad = []; let nF = 0, nK = 0; const chk = (a, wo) => { fnPruef(a).forEach(b => bad.push(wo + ': ' + b)); nF += a.w.document.querySelectorAll('#app .fnst .fnm').length; nK += a.$("[...document.querySelectorAll('#app .fnst')].filter(f => !f.querySelector('.fnm')).length"); };
  for (const sc of SCEN) {
    const a = await boot(); makePlan(a, sc.d, sc.subs); a.page(null); chk(a, sc.id + ' start');
    for (const k of PAGES.concat(['svo2', 'sprof', 'shg', 'set-coach'])) { a.page(k); chk(a, sc.id + ' ' + k); }
    a.page('week'); a.w.tog(a.$('S.plan').findIndex(x => x.m > 0)); chk(a, sc.id + ' Tag offen'); a.$('wkSumOpen = true; render()'); chk(a, sc.id + ' Details zur Woche'); for (const w of [1, 2]) { a.$(`goWeek(S.wk + ${w}); wkSumOpen = true; wpOff(S.wk + ${w}, 2); if (wpPend) wpGo(false)`); a.det(2); chk(a, sc.id + ' gesperrter Tag, Woche +' + w); }
    a.$('edit()'); for (let s = 1; s <= 5; s++) { a.$(`S.step = ${s}; render()`); chk(a, sc.id + ' Plan anpassen ' + s); }
    a.noErrors('Fußnoten ' + sc.id);
  }
  /* neue Planung: ausführlich (mit geschätztem FTP, Geburtsjahr, Zyklus, Zeit pro Tag) und Schnellplanung */
  for (const mode of ['full', 'light']) { const a = await boot(); a.$(`S = load(true); Object.assign(S.d, {mode:'${mode}', goal:'event', eventName:'Testrennen', eventDate:'2027-07-10', sex:'f', cycMode:'track', birthYear:1980, perDay:true, ftpSrc:'manual'}); render()`);
    for (let s = 1; s <= 5; s++) { a.$(`S.step = ${s}; render()`); chk(a, mode + ' Schritt ' + s); } a.$("S.d.goal = 'fitness'; S.d.ffocus = 'endur'; S.step = 1; render()"); chk(a, mode + ' Fitnessziel'); a.$("S.d.goal = 'ftp'; S.step = 1; render()"); chk(a, mode + ' FTP-Ziel'); }
  eq(bad, []); ok(nF >= 20 && nK >= 20, `${nF} Fußnoten mit Stern, ${nK} Zeilen ohne Stern geprüft`);
});

test('Testart in der Planung: Fußnote am Kartenende, Stern an der Überschrift', async () => {
  const a = await boot(); a.$("S = load(true); Object.assign(S.d, {mode:'light', goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'}); S.step = 2; render()");
  const card = () => [...a.w.document.querySelectorAll('#app div.panel')].find(p => p.firstElementChild && /Hast du für den Test eine Rolle/.test(p.firstElementChild.textContent));
  const pruef = wo => { const c = card(); ok(c, wo + ': Karte vorhanden'); const h = c.firstElementChild, f = c.lastElementChild;
    ok(/Hast du für den Test eine Rolle \(Smarttrainer\)\?/.test(h.textContent) && h.querySelector('.fnm'), wo + ': Stern an der Überschrift'); ok(f.classList.contains('fnst') && /^\*\s*Alle späteren Fitness-Checks nutzen dieselbe Testart, so bleiben sie vergleichbar\.$/.test(f.textContent.trim()), wo + ': Fußnote als letztes Element: ' + f.textContent);
    ok(!!(c.querySelector('button').compareDocumentPosition(f) & 4), wo + ': Auswahl vor der Fußnote'); };
  pruef('Planung');
  const b = await boot(); makePlan(b, SCEN[4].d); b.$('edit(); S.d.test0 = true; S.d.noPwr = false; S.step = 2; render()'); const c2 = [...b.w.document.querySelectorAll('#app div.panel')].find(p => p.firstElementChild && /Hast du für den Test eine Rolle/.test(p.firstElementChild.textContent));
  ok(c2 && c2.firstElementChild.querySelector('.fnm') && c2.lastElementChild.classList.contains('fnst') && /Alle späteren Fitness-Checks/.test(c2.lastElementChild.textContent), 'Plan anpassen: gleiche Anordnung');
  a.noErrors(); b.noErrors();
});
