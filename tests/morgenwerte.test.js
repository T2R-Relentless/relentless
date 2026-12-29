/* Morgenwerte von Hand (19): Rückmeldung nach dem Speichern und Verlaufsgrafik (morVerlauf). Nutzt aeApp aus auto-entlastung.test.js. */
R.file = 'morgenwerte';
const mwQ = (a, s) => a.w.document.querySelector(s);
/* 14 Tage Einträge, heute noch nichts */
const mwDaten = (a, n) => a.$(`S.mo = {}; for (let k = 1; k <= ${n || 14}; k++) S.mo[iso(-k)] = {hr:41 + k % 3, hrv:66 + k % 5, sleep:['good', 'ok', 'bad'][k % 3]}; save()`);
const mwAuf = a => a.$("navGo('state'); goPg('shg'); goPg('pmor')");

test('Rückmeldung: Knopf und Zeile bestätigen das Speichern, danach steht wieder „Speichern“; Fehler ohne Bestätigung', async () => {
  const a = await aeApp({on:false}); mwAuf(a);
  ok(!mwQ(a, '#mo-stand') && !mwQ(a, '#fx-moverl'), 'leer: keine Zeile, keine Grafik'); eq(mwQ(a, '#moSave').textContent, 'Speichern');
  mwQ(a, '#moSave').click(); ok(/Bitte Ruhepuls oder HFV eintragen/.test(a.text())); eq(a.$('S.mo && S.mo[iso(0)]') || null, null, 'leer gespeichert wird nichts');
  mwQ(a, '#moHr').value = '20'; mwQ(a, '#moSave').click(); ok(/zwischen 30 und 120/.test(a.text())); ok(!mwQ(a, '#mo-stand')); eq(mwQ(a, '#moSave').textContent, 'Speichern');
  mwQ(a, '#moHr').value = '39'; mwQ(a, '#moHrv').value = '70'; mwQ(a, '#moSave').click();
  eq(mwQ(a, '#mo-stand').textContent, 'Für heute gespeichert: Ruhepuls 39 · HFV 70\u00a0ms'); eq(mwQ(a, '#moSave').textContent, 'Gespeichert'); eq(mwQ(a, '#moSave').getBoundingClientRect().bottom, mwQ(a, '#moHr').getBoundingClientRect().bottom, 'Knopf bleibt in der Zeile'); ok(mwQ(a, '#mo-stand').closest('[role=status]'), 'wird vorgelesen');
  a.w.morSleep('good'); eq(mwQ(a, '#mo-stand').textContent, 'Für heute gespeichert: Ruhepuls 39 · HFV 70\u00a0ms · gut geschlafen');
  a.$('morOkAt = Date.now() - 3000; render()'); eq(mwQ(a, '#moSave').textContent, 'Speichern'); ok(mwQ(a, '#mo-stand'), 'die Zeile bleibt');
  a.$('storeErr = true; render()'); ok(!mwQ(a, '#mo-stand'), 'Speichern gescheitert: keine Bestätigung'); a.$('storeErr = false'); a.noErrors();
});

test('Schlaf antippen übernimmt schon getippte Werte; Startseite bestätigt und führt zum Verlauf', async () => {
  const a = await aeApp({on:false}); mwAuf(a); mwQ(a, '#moHr').value = '44'; a.w.morSleep('ok'); eq(a.$('[S.mo[iso(0)].hr, S.mo[iso(0)].sleep]'), [44, 'ok']);
  a.$('S.mo = {}; S.moOn = true; morOkAt = 0; save()'); a.page(null); ok(!mwQ(a, '#mo-ok')); mwQ(a, '#moHr').value = '45'; mwQ(a, '#moSave').click();
  ok(/Ruhepuls 45/.test(mwQ(a, '#mo-ok').textContent)); const b = mwQ(a, '#mo-ok button'); ok(b.getBoundingClientRect().height >= 44); b.click(); eq(a.$('pg'), 'pmor'); ok(mwQ(a, '#fx-moverl')); a.noErrors();
});

test('Verlauf: der neue Eintrag erscheint als letzter Punkt mit Wert; Zeitraum, Lücke, Normalbereich, kaputte Werte', async () => {
  const a = await aeApp({on:false}); mwDaten(a); mwAuf(a); const D = a.w.document;
  /* Werte im Bild: HFV Quadrate je Tag, Schlaf Balken, Ruhepuls Stützpunkte der Linie plus einzelne Quadrate */
  const pt = k => k === 'sl' ? D.querySelectorAll('#mo-c-sl .hg-bar').length : k === 'hv' ? D.querySelectorAll('#mo-c-hv .hg-pt').length : [...D.querySelectorAll('#mo-c-hr .hg-ln')].reduce((n, e) => n + (e.getAttribute('d').match(/[ML]/g) || []).length, 0) + D.querySelectorAll('#mo-c-hr .hg-pt').length;
  eq([pt('hr'), pt('hv'), pt('sl')], [14, 14, 14]); mwQ(a, '#moHr').value = '39'; mwQ(a, '#moHrv').value = '70'; mwQ(a, '#moSave').click(); a.w.morSleep('good');
  eq([pt('hr'), pt('hv'), pt('sl')], [15, 15, 15]); ok(/39 \/min/.test(mwQ(a, '#mo-c-hr').textContent)); eq(mwQ(a, '#mo-c-hv .mo-w').textContent, Math.round(Math.exp([70, 67, 68, 69, 70, 66, 67].reduce((s, v) => s + Math.log(v), 0) / 7)) + ' ms', 'HFV: 7-Tage-Schnitt wie bei Garmin'); eq([...a.w.document.querySelectorAll('#fx-moverl svg.hg-ch')].map(e => e.getAttribute('viewBox')), ['0 0 310 150', '0 0 310 190', '0 0 310 190'], 'Maße'); ok(!mwQ(a, '#fx-moverl svg.hg-ch circle') && !mwQ(a, '#fx-moverl .hg-chip') && !/C/.test(mwQ(a, '#mo-c-hr .hg-ln').getAttribute('d')), 'eckig wie die neueren Grafiken: kein Kreis, kein Schild, gerade Linie'); eq([...a.w.document.querySelectorAll('#fx-moverl [id^=mo-c-]')].filter(e => /^DIV$/.test(e.tagName)).map(e => e.id), ['mo-c-sl', 'mo-c-hv', 'mo-c-hr']);
  const E = mwQ(a, '#mo-c-hr .hg-end'), xe = +/([\d.]+) [\d.]+$/.exec([...D.querySelectorAll('#mo-c-hr .hg-ln')].pop().getAttribute('d'))[1]; ok(Math.abs(+E.getAttribute('x') + 4 - xe) < .11, 'hervorgehoben ist heute');
  ok(mwQ(a, '#mo-c-hr rect.hg-band'), 'Band ab 7 Tagen (Tag 8 bis 14)'); eq(a.$("morBand('hr')").ok, true); a.$('render()'); eq(a.$("morBand('hr').hi + 1"), a.$('morStat().hrBase + 5'), 'Band wie die Auswertung');
  a.$('delete S.mo[iso(-14)]; save(); render()'); ok(!mwQ(a, '#mo-c-hr rect.hg-band'), '6 Tage: kein Band'); ok(/fehlt noch 1 Tag/.test(a.text()));
  a.$('hgRng = 7; render()'); eq(pt('hr'), 7); a.$('hgRng = 90; render()'); eq(pt('hr'), 14); a.$('hgRng = 30');
  a.$('delete S.mo[iso(-3)]; save(); render()'); ok(mwQ(a, '#mo-c-hr .hg-gap'), 'Lücke gestrichelt');
  a.$("S.mo = {[iso(-40)]:{hr:50}}; save(); render()"); ok(/Keine Einträge in diesem Zeitraum/.test(a.text()));
  a.$("S.mo = {[iso(0)]:{hr:50}}; save(); render()"); eq(pt('hr'), 1, 'schon der erste Eintrag ist zu sehen'); ok(!mwQ(a, '#mo-c-hv'));
  a.$("S.mo = {[iso(0)]:{hr:'<b>', hrv:9999, sleep:'x'}}; save(); render()"); ok(!mwQ(a, '#fx-moverl') && !mwQ(a, '#mo-stand')); a.noErrors();
});

test('Hinweis führt zum Verlauf; Englisch ohne deutsche Reste', async () => {
  const a = await aeApp({on:false}); mwDaten(a); a.w.dykMor(); eq(a.$('pg'), 'pmor'); ok(mwQ(a, '#fx-moverl'));
  a.w.setLang && a.w.setLang('en'); a.$('render()'); await a.tick(60); const t = mwQ(a, '#fx-moverl').textContent; ok(!/Verlauf|Ruhepuls|Schlaf|Schlecht|Tage|einzelne/.test(t), t); a.noErrors();
});
