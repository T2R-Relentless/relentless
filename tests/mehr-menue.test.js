/* F37, F84: Menü „Mehr“ in vier Gruppen nach Themen, Einstellungen in drei; Plan-Check und Gesamtplan unter Fortschritt und auf Heute */
R.file = 'mehr-menue';
const MM_EV = {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10', dist:120, hm:1500};
/* Gruppen der Seite: [[Überschrift, [Zeilen]], …], aus Überschrift (eyebrow) und der Liste direkt danach */
const mmGrp = a => a.$(`[...document.querySelectorAll('#app .eyebrow + .mlist')].map(l => [l.previousElementSibling.textContent, [...l.querySelectorAll(':scope > .mrow .font-semibold')].map(x => x.textContent)])`);
const mmSub = (a, k) => a.$(`(document.querySelector('#fx-mr-${k} .text-xs') || {}).textContent`);
const mmCol = (a, k) => a.$(`document.querySelector('#fx-mr-${k} .text-xs').getAttribute('style')`);

test('Mehr: vier Gruppen in fester Reihenfolge, alles offen; ohne Event ohne „Mein Event“', async () => {
  const a = await boot(); makePlan(a, MM_EV); a.page('more');
  const rest = [['Fahrten und Geräte', ['Fahrten hochladen', 'Garmin Connect', 'Training übertragen']], ['Nachschlagen', ['Übungen', 'Wissen', 'Reifendruck']], ['App', ['Einstellungen', 'Datensicherung', 'Team Relentless Riders']]];
  eq(mmGrp(a), [['Plan', ['Mein Event', 'Meine Pläne', 'Fitness-Checks']], ...rest]);
  ok(!a.$(`document.querySelector('#app details')`) && !/Extras|Werkzeuge/.test(a.text()), 'nichts zum Aufklappen'); ok(a.$(`!!document.getElementById('sr-q')`), 'Suche bleibt');
  ok(a.$(`[...document.querySelectorAll('#app .mrow')].every(b => b.getBoundingClientRect().height >= 44)`), 'Tippflächen'); a.f.style.width = '375px'; await a.tick(30); ok(a.$('document.documentElement.scrollWidth') <= 375, 'kein Überlauf');
  ok(a.$(`!!document.querySelector('#app a.mrow svg path[d^="M14 4h6v6"]')`) && !/↗/.test(a.text()), 'Symbol „öffnet extern“ als SVG');
  a.$('S.p.tests = false; save(); render();'); eq(mmGrp(a)[0][1], ['Mein Event', 'Meine Pläne'], 'ohne Fitness-Checks');
  a.$(`S.p.sex = 'f'; S.p.cycMode = 'track'; S.p.cycLast = iso(-5); save(); render();`); eq(mmGrp(a)[0][1], ['Mein Event', 'Meine Pläne', 'Zyklus'], 'mit Zyklus'); a.noErrors();
  const b = await boot(); makePlan(b, {goal:'ftp', ftpTarget:280}); b.page('more'); eq(mmGrp(b)[0][1], ['Meine Pläne', 'Fitness-Checks'], 'ohne Event'); eq(mmGrp(b).slice(1), rest); b.noErrors();
});

test('Mehr: Unterzeilen zeigen den Stand (Event, Fahrten, Garmin, Sicherung)', async () => {
  const a = await boot(); makePlan(a, MM_EV); a.page('more');
  ok(/^Testrennen · noch \d+ Tage$/.test(mmSub(a, 'event')), mmSub(a, 'event'));
  for (const [n, t] of [[1, 'noch 1 Tag'], [0, 'heute'], [-3, 'Event vorbei']]) eq(a.$(`mrEvSub({eventName:'R <b>', eventDate:iso(${n})}).replace(/<\\/?span[^>]*>/g, '')`), 'R &lt;b&gt; · ' + t);
  eq(a.$("mrEvSub({eventDate:iso(0)}).replace(/<[^>]+>/g, '')"), 'heute', 'ohne Namen');
  eq(mmSub(a, 'rides'), 'Einheiten auswerten lassen'); a.$("S.pending = {x:1}"); ok(/c0392b/.test(a.$("(() => { const d = document.createElement('div'); d.innerHTML = morePage(); return d.querySelector('#fx-mr-rides .text-xs').getAttribute('style'); })()")), 'rot bei offener Fahrt'); a.$('S.pending = null');
  eq(mmSub(a, 'set-gm'), 'Nicht verbunden'); eq(mmSub(a, 'backup'), 'Noch keine Sicherung'); ok(!/--mute/.test(mmCol(a, 'backup')), 'Warnfarbe ohne Sicherung');
  a.$('S.bkAt = Date.now(); render()'); ok(/^Letzte Sicherung am \d/.test(mmSub(a, 'backup')), mmSub(a, 'backup')); ok(/--mute/.test(mmCol(a, 'backup')));
  a.w.__iMiss = new Map(); await a.en(); a.page('more'); ok(/^Testrennen · \d+ days to go$/.test(mmSub(a, 'event')), mmSub(a, 'event')); a.$('S.bkAt = 0; render()'); a.page('settings'); a.page('backup'); a.page('plans'); eq([...a.w.__iMiss.keys()], [], 'Englisch vollständig'); a.noErrors();
});

test('Einstellungen: drei Gruppen; Garmin, Pläne und Sicherung stehen unter „Mehr“; Seitentitel gleich Menüname', async () => {
  const a = await boot(); makePlan(a, MM_EV); a.page('settings');
  eq(mmGrp(a), [['Über dich', ['Gewicht und FTP', 'Puls und Wattmesser', 'Alter und Erholung']], ['Dein Training', ['Trainingstage und Zeit', 'Reisemodus', 'Wetter und Kleidung']], ['App', ['Sprache und Darstellung', 'Töne und Ansagen', 'Coach Caden', 'Datenschutz', 'Gesundheitshinweis']]]);
  ok(/Gefahrenzone/.test(a.voll()) && a.$(`!!document.getElementById('viLine')`), 'Gefahrenzone und Version darunter');
  ok(/Urlaub, Planstart/.test(a.text()) && /Hilfen/.test(a.text()), 'Urlaub, Planstart und Hilfen auffindbar');
  eq(a.$(`[[1, 2, 3, 4, 5, 6], [1, 3, 5], [0, 1], [0, 1, 2]].map(L => iaTage([0, 1, 2, 3, 4, 5, 6].map(i => L.includes(i))))`), ['Di bis So', 'Di, Do, Sa', 'Mo, Di', 'Mo bis Mi']);
  for (const s of ['more', 'settings']) { a.page(s); const L = a.$(`[...document.querySelectorAll('#app button.mrow')].map(b => [b.getAttribute('onclick'), b.querySelector('.font-semibold').textContent])`);
    for (const [act, name] of L) { a.page(s); a.$(act); eq(a.$(`(h => h.getAttribute('aria-label') || h.textContent)(document.querySelector('#app .nv-kopf h1'))`), name, act); a.$('NV = []; render()'); eq(a.$('nvZiel()'), s === 'more' && name === 'Mein Event' ? null : s, name + ': ohne Verlauf zurück'); } }
  await a.en(); eq(a.w.trText('Di bis So, 8 Std. pro Woche'), 'Tue to Sun, 8 h per week'); eq(a.w.trText('Di, Do, 7,5 Std. pro Woche, Pendeln'), 'Tue, Thu, 7.5 h per week, commuting'); a.noErrors();
});

test('Meine Pläne und Datensicherung sind zwei Seiten; Sprünge führen zur Datensicherung', async () => {
  const a = await boot(); makePlan(a, MM_EV); let t = a.page('plans'); ok(/Neuen Plan erstellen/.test(t) && !/Sicherung speichern|Automatische Sicherungen/.test(t), 'nur Pläne');
  t = a.page('backup'); ok(/Sicherung speichern/.test(t) && /Sicherung laden/.test(t) && /Auf einem anderen Gerät nutzen/.test(t) && /Automatische Sicherungen im Gerät/.test(t) && !/Neuen Plan erstellen/.test(t)); ok(a.$(`!!document.getElementById('fx-bktrk')`));
  await a.w.exportPlans(); ok(/Sicherung gespeichert/.test(a.text()), 'Meldung auf der Seite');
  a.$(`[...document.querySelectorAll('#fx-backup button')].find(b => b.textContent === 'Alles zurücksetzen').click()`); ok(/ALLE gespeicherten Pläne/.test(a.text()), 'Rückfrage sichtbar'); a.$('cancelReset()');
  a.$("navGo(null); dykGo(DYK.find(t => t[0] === 'backup')[3])"); eq(a.$('pg'), 'backup', 'Hinweis'); a.$("navGo('more'); coFnGo(coFnZiel('backup'))"); eq(a.$('pg'), 'backup', 'Coach');
  a.$("navGo(null); dykGo(DYK.find(t => t[0] === 'mehr')[3])"); await a.tick(120); eq(a.$('pg'), 'more'); ok(a.$(`document.getElementById('fx-mr-backup').classList.contains('dyk-hit')`), 'Hinweis „Mehr“ hebt die Zeile hervor'); ok(a.$("WN_DATA['291'].every(x => x.de && x.en && x.go === 'nav:more')")); a.noErrors();
});

test('Satz des Coachs zum Wiederherstellen nennt auf „Heute“ den neuen Weg, Deutsch und Englisch', async () => {
  const a = await boot(); makePlan(a, MM_EV); a.$("window.__cc = coCard; bkList = [{k:'snap:p:1', kind:'pre', why:'Antwort an den Coach: Heute frei', at:Date.now()}]; bkUndo = null; coCard = x => `<section class=\"panel\">${coAwUndoZeile()}</section>`");
  const z = () => a.$("(document.getElementById('fx-coawus') || {}).textContent"); a.page(null); eq(z(), 'Rückgängig geht noch unter Mehr → Datensicherung: dort den Stand „Antwort an den Coach“ wiederherstellen.');
  await a.en(); a.page(null); ok(/^Undo is still possible under More → Backup: /.test(z()), z()); a.$('coCard = window.__cc'); a.noErrors();
});

test('Plan-Check und Gesamtplan unter Fortschritt und auf Heute', async () => {
  const a = await boot(); makePlan(a, MM_EV);
  a.page('state'); const st = a.$(`[...document.querySelectorAll('#fx-stplan .mrow')].map(b => b.getAttribute('onclick'))`);
  ok(st.includes("goPg('check')") && st.includes("goPg('overview')"), 'Fortschritt: ' + st);
  a.w.goPg('check'); eq(a.$('pg'), 'check'); eq(a.$(`document.querySelector('.bnav button.on span').textContent`), 'Fortschritt', 'Tab bleibt Fortschritt');
  a.w.navGo(null); const h = a.$(`[...document.querySelectorAll('.hm-pl button')].map(b => b.getAttribute('onclick'))`);
  eq(h, ["goPg('check')", "goPg('overview')"], 'Heute');
  ok(a.$(`[...document.querySelectorAll('.hm-pl button')].every(b => b.getBoundingClientRect().height >= 44)`), 'Tippflächen 44 pt');
  a.w.navGo('more'); ok(!/Plan-Check|Gesamtplan/.test(a.text()), 'nicht mehr unter Mehr');
  a.w.dykSt(); await a.tick(120); eq(a.$('pg'), 'state', 'Hinweis führt zu Fortschritt'); ok(a.$(`!!document.getElementById('fx-stplan')`), 'Anker vorhanden');
  ok(a.$(`DYK.some(t => t[0] === 'f37' && t[3] === 'dykSt()')`) && a.$(`!!WN_DATA['225']`), 'Hinweis und Neuigkeiten'); a.noErrors();
});

test('Offene Fahrt: Die Zeile sagt, was fehlt, nicht nur in Rot (F84)', async () => {
  const a = await boot(); makePlan(a, MM_EV); a.$('S.pending = true'); a.page('more');
  ok(/Befinden zur letzten Fahrt fehlt/.test(a.text()), 'deutsch'); await a.en(); a.page('more');
  ok(/How you felt after your last ride is missing/.test(a.text()), 'englisch'); a.noErrors();
});
