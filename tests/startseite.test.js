/* F61: Personalisierte Startseite – Karten ordnen und ausblenden (Pfeile, Auge, Zurücksetzen), Warnkarten immer oben, Speicher S.hs
   (Neustart, Planwechsel, Sicherungsdatei, Altdaten, fremde Kennungen), Werte-Reihe 2 bis 8 Plätze, Vorbelegung mit und ohne Uhr,
   „–“-Regeln der Fachregeln (f61-widget-fachregeln), F42-Entlastung und Krankheitsfrage trotz ausgeblendeter Karte, Tippflächen, Englisch.
   Nutzt die Helfer aus auto-entlastung.test.js (ae…) und garmin-gesundheit.test.js (ht…). */
R.file = 'startseite';
/* Erkennungsmerkmal je fester Karte auf „Heute“ (nur die, die im Testplan sichtbar sein können) */
const HS_T_SEL = {coach:'#fx-cocard', einsch:'#fx-hgk', widgets:'#fx-hswg', heute:'section.hero', woche:'.wsd', tipp:'.tipc', dyk:'button[onclick="dykNext()"]', ziel:'.gcard', planlinks:'.hm-pl'};
/* Sichtbare feste Karten in der Reihenfolge auf der Seite */
const hsT = a => { a.$('hsEdit = false; navGo(null)'); const D = a.w.document;
  return Object.entries(HS_T_SEL).map(([k, s]) => [k, D.querySelector('#app ' + s)]).filter(x => x[1]).sort((x, y) => x[1].compareDocumentPosition(y[1]) & 4 ? -1 : 1).map(x => x[0]); };
const hsTVor = (a, x, y) => !!(x && y && x.isConnected && y.isConnected && (x.compareDocumentPosition(y) & 4));
/* Ringe der Werte-Reihe: Kennung, Name, Zahl, Zusatz */
const hsTRinge = a => { a.$('hsEdit = false; navGo(null)'); return [...a.w.document.querySelectorAll('#fx-hswg #hg-wz .hg-rg')].map(e => ({k:[...e.classList].find(c => /^hg-k-/.test(c)).slice(5),
  nm:e.querySelector('.hg-rgn').textContent.trim(), zahl:e.querySelector('.hg-rgz').textContent.replace(/\s+/g, ' ').trim(), zus:((e.querySelector('.hg-rgx') || {}).textContent || '').trim()})); };
const hsTR = (a, k) => hsTRinge(a).find(q => q.k === k);
const hsTEdit = a => { a.$('navGo(null)'); a.w.hsAuf(true); return a.w.document; };
const hsTKlick = async (a, id) => { const b = a.w.document.getElementById(id); ok(b, 'Knopf ' + id); ok(!b.disabled, 'Knopf ' + id + ' aktiv'); b.click(); await a.tick(60); };
const HS_T_STD = ['coach', 'widgets', 'heute', 'woche', 'tipp', 'dyk', 'ziel', 'planlinks'];

test('Standard: Reihenfolge wie bisher, Knopf „Startseite anpassen“ unten, ältere Stände ohne S.hs', async () => {
  const a = await aeApp(); eq(a.$('S.hs'), undefined, 'neuer Plan: nichts gespeichert');
  eq(hsT(a), HS_T_STD, 'Standardreihenfolge');
  const D = a.w.document, k = D.getElementById('fx-hs'); ok(k, 'Knopf da'); ok(/Startseite anpassen/.test(k.textContent));
  ok(hsTVor(a, D.querySelector('#app .hm-pl'), k), 'Knopf unter der letzten Karte'); ok(k.getBoundingClientRect().height >= 44, 'Tippfläche');
  k.click(); await a.tick(60); eq(a.$('hsEdit'), true, 'Knopf öffnet den Bearbeiten-Modus'); ok(D.getElementById('fx-hsed'), 'Bearbeiten-Ansicht');
  eq([...D.querySelectorAll('#fx-hsed .hs-z')].length, 10, 'alle zehn festen Karten in der Liste');
  ok(!/Hitze|Krankheit melden|offene Fahrt/.test([...D.querySelectorAll('#fx-hsed .hs-zn')].map(e => e.textContent).join(' ')), 'keine Warnkarte in der Liste');
  await hsTKlick(a, 'hs-fertig'); eq(a.$('hsEdit'), false); eq(a.$('document.activeElement && document.activeElement.id'), 'fx-hs', 'Fokus zurück auf den Knopf');
  eq(a.$('S.hs'), undefined, 'nur Öffnen und Fertig speichern nichts');
  /* Altdaten: gespeicherter Stand von vor F61 (ohne hs) lädt mit Standardanordnung */
  const st = a.store(), s = JSON.parse(st['kurbelwerk.v2']); delete s.hs; st['kurbelwerk.v2'] = JSON.stringify(s);
  a.noErrors(); const b = await boot({now:aeThu, store:st}); eq(hsT(b), HS_T_STD, 'Altdaten: Standard'); b.noErrors();
});

test('Pfeile: Karte hoch und runter, erste und letzte Grenze gesperrt, Fokus bleibt am Pfeil, Neustart behält die Reihenfolge', async () => {
  const a = await aeApp(), D = hsTEdit(a);
  ok(D.getElementById('hs-up-coach').disabled, 'oberste Karte: nicht weiter hoch'); ok(D.getElementById('hs-dn-planlinks').disabled, 'unterste Karte: nicht weiter runter');
  ok(!D.getElementById('hs-dn-coach').disabled && !D.getElementById('hs-up-planlinks').disabled);
  a.w.hsMove('coach', -1); a.w.hsMove('planlinks', 1); eq(a.$('hsOrd()[0]'), 'coach', 'über die Grenze: nichts passiert'); eq(a.$('hsOrd()[9]'), 'planlinks');
  await hsTKlick(a, 'hs-dn-heute'); eq(a.$('document.activeElement && document.activeElement.id'), 'hs-dn-heute', 'Fokus bleibt am Pfeil');
  await hsTKlick(a, 'hs-up-heute'); await hsTKlick(a, 'hs-up-heute'); await hsTKlick(a, 'hs-up-heute'); await hsTKlick(a, 'hs-up-heute');
  eq(a.$('hsOrd()'), ['heute', 'coach', 'einsch', 'widgets', 'woche', 'rueckblick', 'tipp', 'dyk', 'ziel', 'planlinks'], 'Einheit des Tages ganz oben');
  ok(D.getElementById('hs-up-heute').disabled, 'jetzt oben gesperrt'); await a.tick(60); eq(a.$('document.activeElement && document.activeElement.id'), 'hs-eye-heute', 'gesperrter Pfeil: Fokus auf dem Auge der Zeile');
  await hsTKlick(a, 'hs-up-ziel'); await hsTKlick(a, 'hs-dn-coach'); await hsTKlick(a, 'hs-dn-coach');
  await hsTKlick(a, 'hs-fertig'); eq(hsT(a), ['heute', 'widgets', 'coach', 'woche', 'tipp', 'ziel', 'dyk', 'planlinks'], 'Startseite folgt der neuen Reihenfolge');
  const b = await boot({now:aeThu, store:a.store()}); eq(hsT(b), ['heute', 'widgets', 'coach', 'woche', 'tipp', 'ziel', 'dyk', 'planlinks'], 'nach Neustart gleich');
  a.noErrors(); b.noErrors();
});

test('Auge: ausblenden und wieder einblenden, aria-pressed, Vorlesetexte, Fokus; Einheit des Tages ist ausblendbar', async () => {
  const a = await aeApp(), D = hsTEdit(a), eye = id => D.getElementById('hs-eye-' + id);
  eq(eye('heute').getAttribute('aria-pressed'), 'true', 'sichtbare Karte: gedrückt'); ok(/Einheit des Tages/.test(eye('heute').getAttribute('aria-label')), 'Name der Karte im Vorlesetext: ' + eye('heute').getAttribute('aria-label'));
  ok(/Einheit des Tages.+nach oben/.test(D.getElementById('hs-up-heute').getAttribute('aria-label')) && /nach unten/.test(D.getElementById('hs-dn-heute').getAttribute('aria-label')), 'Pfeile mit Vorlesetext');
  [...D.querySelectorAll('#fx-hsed .hs-ib')].forEach(b => ok(b.getAttribute('aria-label'), 'jeder Symbolknopf hat einen Namen'));
  await hsTKlick(a, 'hs-eye-heute'); eq(eye('heute').getAttribute('aria-pressed'), 'false', 'ausgeblendet: nicht gedrückt'); eq(a.$('document.activeElement && document.activeElement.id'), 'hs-eye-heute', 'Fokus bleibt am Auge');
  ok(/ausgeblendet/.test(eye('heute').closest('li').textContent), 'Zeile sagt „ausgeblendet“'); eq(a.$('S.hs.aus'), ['heute']);
  await hsTKlick(a, 'hs-eye-widgets'); await hsTKlick(a, 'hs-fertig');
  eq(hsT(a), ['coach', 'woche', 'tipp', 'dyk', 'ziel', 'planlinks'], 'Einheit des Tages und Werte fehlen');
  /* Rückgängig: wieder einblenden, an der alten Stelle */
  hsTEdit(a); await hsTKlick(a, 'hs-eye-heute'); eq(eye('heute').getAttribute('aria-pressed'), 'true'); await hsTKlick(a, 'hs-fertig');
  eq(hsT(a), ['coach', 'heute', 'woche', 'tipp', 'dyk', 'ziel', 'planlinks'], 'wieder da, an ihrer Stelle'); eq(a.$('S.hs.aus'), ['widgets']);
  a.w.hsEye('gibtsnicht'); eq(a.$('S.hs.aus'), ['widgets'], 'unbekannte Karte: nichts gespeichert');
  a.noErrors();
});

test('Zurücksetzen stellt Reihenfolge, Sichtbarkeit und Werte-Reihe wieder her', async () => {
  const a = await aeApp(); hsTEdit(a);
  await hsTKlick(a, 'hs-dn-coach'); await hsTKlick(a, 'hs-eye-tipp'); await hsTKlick(a, 'hs-eye-ziel'); await hsTKlick(a, 'hs-add'); await hsTKlick(a, 'hs-del-0');
  ok(a.$('S.hs.ord.length && S.hs.aus.length && S.hs.wg.length'), 'etwas angepasst');
  await hsTKlick(a, 'hs-reset'); eq(a.$('JSON.stringify(S.hs)'), JSON.stringify({ord:[], aus:[], wg:[]}), 'gespeichert leer');
  const D = a.w.document; ok(/Standard wiederhergestellt/.test(D.querySelector('[role=status]').textContent), 'Bestätigung für Vorleseprogramme'); eq(a.$('document.activeElement && document.activeElement.id'), 'hs-reset', 'Fokus bleibt');
  eq([...D.querySelectorAll('#fx-hsed .hs-ib[aria-pressed=false]')].length, 0, 'alle Karten sichtbar'); eq(D.querySelectorAll('#fx-hswgw select').length, 4, 'vier Plätze');
  await hsTKlick(a, 'hs-fertig'); eq(hsT(a), HS_T_STD, 'Standardreihenfolge'); eq(hsTRinge(a).map(q => q.k), ['wo', 'tsb', 'ctl', 'ev'], 'Standard-Werte');
  const b = await boot({now:aeThu, store:a.store()}); eq(hsT(b), HS_T_STD, 'nach Neustart');
  a.noErrors(); b.noErrors();
});

test('Alle Karten ausgeblendet: Knopf „Startseite anpassen“ bleibt, keine Fehler; Warnkarten bleiben oben', async () => {
  const a = await aeApp(); a.$("hsSave({aus:HS_ORD0.slice()})"); eq(hsT(a), [], 'keine feste Karte');
  const D = a.w.document, k = D.getElementById('fx-hs'); ok(k && k.getBoundingClientRect().height >= 44, 'Knopf bleibt sichtbar und bedienbar');
  a.$("goalMsg = 'Ziel gespeichert'; render()"); ok(/Ziel gespeichert/.test(a.text()), 'Hinweis oben erscheint trotzdem');
  k.click(); await a.tick(60); ok(D.getElementById('fx-hsed'), 'Bearbeiten öffnet'); eq(D.querySelectorAll('#fx-hsed .hs-ib[aria-pressed=true]').length, 0);
  a.$("goalMsg = ''"); await a.en(); hsT(a); ok(/Customi[sz]e home screen/.test(D.getElementById('fx-hs').textContent), 'englisch: ' + D.getElementById('fx-hs').textContent);
  a.noErrors();
});

test('Warnkarten stehen immer oben, vor jeder festen Karte, und sind nicht verschiebbar', async () => {
  const a = await aeApp(); a.$("hsSave({ord:['planlinks', 'ziel', 'heute', 'coach']})"); a.$("goalMsg = 'Ziel gespeichert'");
  eq(hsT(a).slice(0, 3), ['planlinks', 'ziel', 'heute'], 'eigene Reihenfolge');
  const D = a.w.document, warn = [...D.querySelectorAll('#app p')].find(p => /Ziel gespeichert/.test(p.textContent)); ok(warn, 'Hinweis da');
  ok(hsTVor(a, warn, D.querySelector('#app .hm-pl')), 'Hinweis vor der obersten festen Karte');
  /* Plan-Check-Warnung (Ziel gefährdet) */
  a.$("planCheck = () => ({ack:false, verdict:'high'}); render()"); const pc = D.querySelector("#app button[onclick=\"openGoal('dash')\"]"); ok(pc, 'Plan-Check-Warnung');
  ok(hsTVor(a, pc, D.querySelector('#app .hm-pl')) && hsTVor(a, pc, D.getElementById('fx-cocard')), 'Plan-Check-Warnung vor allen festen Karten');
  a.$("hsSave({aus:HS_ORD0.slice()}); render()"); ok(D.querySelector("#app button[onclick=\"openGoal('dash')\"]"), 'auch wenn alles ausgeblendet ist');
  hsTEdit(a); ok(!/Ziel ist gefährdet|Ziel gespeichert/.test(D.getElementById('fx-hsed').textContent), 'Warnkarten stehen nicht in der Liste zum Verschieben');
  a.$("goalMsg = ''"); a.noErrors();
});

test('Planwechsel: Anordnung gilt für alle Pläne und steht nicht im Plan', async () => {
  const a = await aeApp(); const idA = a.$('S.pid'); a.w.newPlan(); makePlan(a, {goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-02-28', hours:6}); const idB = a.$('S.pid'); ok(idA && idB && idA !== idB, 'zwei Pläne');
  a.$("hsSave({ord:['ziel', 'heute', 'coach', 'einsch', 'widgets', 'woche', 'rueckblick', 'tipp', 'dyk', 'planlinks'], aus:['tipp'], wg:['ftp', 'ev', 'wo']})"); const hs0 = a.$('JSON.stringify(S.hs)');
  const t0 = hsT(a); eq(t0.slice(0, 2), ['ziel', 'heute']); ok(!t0.includes('tipp'));
  a.w.switchTo(idA); eq(a.$('S.pid'), idA); eq(a.$('JSON.stringify(S.hs)'), hs0, 'nach dem Wechsel gleich'); const tA = hsT(a); eq(tA.slice(0, 2), ['ziel', 'heute'], 'Plan A in derselben Reihenfolge'); ok(!tA.includes('tipp'));
  eq(hsTRinge(a).map(q => q.k), ['ftp', 'ev', 'wo'], 'gleiche Werte-Reihe');
  a.w.switchTo(idB); eq(a.$('JSON.stringify(S.hs)'), hs0, 'zurück: gleich');
  ok(a.$('Object.values(readLib().plans).every(e => !("hs" in e.snap))'), 'nicht in der Plan-Bibliothek (gilt für alle Pläne)');
  a.noErrors();
});

test('Sicherungsdatei: S.hs kommt mit zurück; alte Sicherung ohne S.hs lädt mit Standard', async () => {
  const until = async (x, cond, ms = 3000) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) throw new Fail('Zeitüberschreitung beim Warten'); await x.tick(20); } };
  const a = await aeApp(); a.$("hsSave({ord:['dyk', 'heute'], aus:['coach'], wg:['tsb', 'ftp']})"); const hs0 = a.$('JSON.stringify(S.hs)'), t0 = hsT(a);
  await a.w.exportPlans(); await a.tick(20); const d = a.w.__downloads.find(x => /\.json$/.test(x.name)); ok(d, 'Sicherungsdatei'); const txt = await d.blob.text(), o = JSON.parse(txt);
  eq(JSON.stringify(o.state.hs), hs0, 'S.hs in der Datei');
  const laden = async (text) => { const b = await boot({now:aeThu}); b.w.importPlans({files:[new b.w.File([text], d.name, {type:'application/json'})], value:''}); await until(b, () => !!b.$('bkImp'));
    eq(b.$('bkImp.full'), true, 'vollständige Sicherung'); b.$('(() => { const o = bkImp.o; bkWriteRaw({state:JSON.stringify(o.state), lib:JSON.stringify(o.lib), side:o.side || {}}); })()'); b.noErrors(); return boot({now:aeThu, store:b.store()}); };
  const c = await laden(txt); eq(c.$('JSON.stringify(S.hs)'), hs0, 'wiederhergestellt'); eq(hsT(c), t0, 'gleiche Startseite'); eq(hsTRinge(c).map(q => q.k), ['tsb', 'ftp']);
  const alt = JSON.parse(txt); delete alt.state.hs; const e = await laden(JSON.stringify(alt)); eq(hsT(e), HS_T_STD, 'alte Sicherung: Standard'); eq(hsTRinge(e).map(q => q.k), ['wo', 'tsb', 'ctl', 'ev']);
  a.noErrors(); c.noErrors(); e.noErrors();
});

test('Fremde oder kaputte Daten: unbekannte Kennungen fallen weg, Doppelte zählen einmal, jede Karte genau einmal', async () => {
  const a = await aeApp();
  a.$(`S.hs = {ord:['foo', 'heute', 'coach', 'heute', 5, '__proto__', null], aus:['bar', 'tipp', null, 'tipp', {}], wg:['xx', 'sl', 'ftp', 'sl', 'constructor', 'toString', 7, 'tsb', 'wo', 'ev', 'ctl', 'vo', 'wkg', 'kg', 'rh']}; save()`);
  const b = await boot({now:aeThu, store:a.store()}), o = b.$('hsOrd()');
  eq([...o].sort(), [...b.$('HS_ORD0')].sort(), 'jede bekannte Karte genau einmal, keine fremde'); ok(o.indexOf('heute') < o.indexOf('coach'), 'gespeicherte Reihenfolge bleibt');
  eq(b.$('hsAusL()'), ['tipp']); const w = b.$('hsWgL()'); eq(w.slice(0, 3), ['sl', 'ftp', 'tsb'], 'nur bekannte Werte, ohne Doppelte'); ok(w.length <= 8, 'höchstens 8 Plätze: ' + w.length);
  const t = hsT(b); ok(!t.includes('tipp') && t.indexOf('heute') < t.indexOf('coach'), 'Startseite: ' + t); eq(hsTRinge(b).length, w.length);
  for (const x of ['[]', '"kaputt"', 'null', '5', '{ord:"x", aus:{}, wg:null}', "{wg:['ftp', 'zz']}"]) { b.$(`S.hs = ${x}; render()`); eq(hsT(b), HS_T_STD, 'Standard bei ' + x); eq(hsTRinge(b).map(q => q.k), ['wo', 'tsb', 'ctl', 'ev'], 'Vorbelegung bei ' + x + ' (weniger als 2 gültige Werte)'); }
  hsTEdit(b); ok(b.w.document.getElementById('fx-hsed'), 'Bearbeiten geht'); b.$('S.hs = {ord:[], aus:[], wg:[]}');
  a.noErrors(); b.noErrors();
});

test('Werte-Reihe: 2 bis 8 Plätze, Reihen zu 4, Tausch bei doppelter Wahl, Tipp öffnet die passende Seite', async () => {
  const a = await aeApp(), D = hsTEdit(a), n = () => D.querySelectorAll('#fx-hswgw select').length;
  eq(n(), 4, 'Standard 4 Plätze');
  for (let i = 0; i < 4; i++) await hsTKlick(a, 'hs-add'); eq(n(), 8); eq(D.getElementById('hs-add'), null, 'bei 8 kein „Platz hinzufügen“');
  a.w.hsWgAdd(); eq(a.$('S.hs.wg.length'), 8, 'nie mehr als 8'); eq(new Set(a.$('S.hs.wg')).size, 8, 'jeder Wert einmal');
  await hsTKlick(a, 'hs-fertig'); const B = [...D.querySelectorAll('#fx-hswg .hs-wb')].map(b => b.getBoundingClientRect());
  eq(B.length, 8); eq([...new Set(B.map(r => Math.round(r.top)))].length, 2, 'zwei Reihen'); eq(B.filter(r => Math.abs(r.top - B[0].top) < 2).length, 4, 'je Reihe 4');
  B.forEach(r => ok(r.height >= 44 && r.right <= D.documentElement.clientWidth + .5, 'Tippfläche und innerhalb der Seite'));
  hsTEdit(a); for (let i = 0; i < 6; i++) await hsTKlick(a, 'hs-del-0'); eq(n(), 2);
  ok([...D.querySelectorAll('[id^=hs-del-]')].every(b => b.disabled), 'bei 2 nicht weiter entfernbar'); a.w.hsWgDel(0); eq(a.$('S.hs.wg.length'), 2, 'nie weniger als 2');
  /* Auswahl: schon belegter Wert tauscht die Plätze */
  const w0 = a.$('S.hs.wg.slice()'), s = D.getElementById('hs-wg-0'); s.value = w0[1]; s.dispatchEvent(new a.w.Event('change')); await a.tick(60);
  eq(a.$('S.hs.wg'), [w0[1], w0[0]], 'getauscht, kein Wert doppelt'); eq(a.$('document.activeElement && document.activeElement.id'), 'hs-wg-0', 'Fokus bleibt in der Auswahl');
  const s1 = D.getElementById('hs-wg-1'); s1.value = 'ftp'; s1.dispatchEvent(new a.w.Event('change')); await a.tick(60); eq(a.$('S.hs.wg'), [w0[1], 'ftp']);
  a.w.hsWgSet(0, 'gibtsnicht'); a.w.hsWgSet(9, 'wo'); eq(a.$('S.hs.wg'), [w0[1], 'ftp'], 'ungültige Wahl ändert nichts');
  ok([...D.querySelectorAll('#hs-wg-0 optgroup')].length === 2 && D.querySelectorAll('#hs-wg-0 option').length === 17, 'alle 17 Werte in zwei Gruppen');
  await hsTKlick(a, 'hs-fertig'); eq(hsTRinge(a).map(q => q.k), [w0[1], 'ftp']);
  /* Tippen öffnet die Seite mit demselben Wert */
  a.$("hsSave({wg:['ftp', 'tsb', 'vo', 'sl']})"); const ziel = k => { hsTRinge(a); const b = a.w.document.querySelector('#fx-hswg .hg-k-' + k).closest('button'); b.click(); return a.$('pg'); };
  eq([ziel('ftp'), ziel('tsb'), ziel('vo'), ziel('sl')], ['sperf', 'sform', 'svo2', 'shg']);
  a.noErrors();
});

test('Vorbelegung: mit Uhr Schlaf, HFV, Ruhepuls, Body Battery (sonst Woche), ohne Uhr Woche, Form, Fitness, Tage bis Event; folgt dem Zustand nur ohne Anpassung', async () => {
  const a = await aeApp({on:false}); eq(hsTRinge(a).map(q => q.k), ['wo', 'tsb', 'ctl', 'ev'], 'ohne Uhr');
  htSetz(a); a.$('S.hg.d[iso(0)].bw = 81; save()'); const R = hsTRinge(a); eq(R.map(q => q.k), ['sl', 'hv', 'rh', 'bb'], 'mit Uhr und Body Battery');
  eq(R.map(q => q.zahl), ['8:00', '60 ms', '50 /min', '81'], 'gleiche Werte wie bisher die Ringe (F62: im Schlafring ohne Einheit)');
  eq(a.w.document.querySelector('#fx-hswg .hg-fn').textContent, '* Schätzung von Garmin, zählt nicht in die Einschätzung.', 'Fußnote zum Stern');
  ok(a.w.document.getElementById('fx-hgk') && !a.w.document.querySelector('#fx-hgk .hg-rg'), 'Einschätzung als eigene Karte, ohne Ringe');
  htSetz(a); eq(hsTRinge(a).map(q => q.k), ['sl', 'hv', 'rh', 'wo'], 'ohne Body Battery in 14 Tagen: Woche auf Platz 4'); eq(a.w.document.querySelector('#fx-hswg .hg-fn'), null, 'ohne Stern keine Fußnote');
  /* Zustimmung, aber keine Nacht in 14 Tagen: wie ohne Uhr */
  a.$("S.hg = {v:1, last:Date.now(), d:{[iso(-20)]:{sl:480, hv:60, rh:50}, [iso(-1)]:{sp:9000}}}; save()"); eq(hsTRinge(a).map(q => q.k), ['wo', 'tsb', 'ctl', 'ev'], 'ohne Nacht in 14 Tagen');
  /* angepasst: Uhr verbinden ändert die Reihe nicht mehr */
  a.$("delete S.hg; delete S.hgOk; hsSave({wg:['ftp', 'wo']})"); htSetz(a); eq(hsTRinge(a).map(q => q.k), ['ftp', 'wo'], 'eigene Wahl bleibt');
  /* nie in der Vorbelegung: Gewicht, W/kg, SpO2, Atmung */
  a.$('S.hs = {ord:[], aus:[], wg:[]}'); htSetz(a, {heute:{kg:70, ox:96, re:14}}); ok(!hsTRinge(a).some(q => ['kg', 'wkg', 'ox', 're'].includes(q.k)), 'keine sensiblen Werte vorbelegt');
  a.noErrors();
});

test('„–“ statt Ersatzwert: W/kg ohne Gewicht, Ruhepuls ohne gültigen Schlaf, Fitness und Form ohne Daten, Garmin ohne Zustimmung', async () => {
  const a = await aeApp({on:false}); a.$("hsSave({wg:['wkg', 'ftp', 'ctl', 'tsb', 'rh', 'st', 'it', 'vo']})");
  a.$("S.p.kgHk = 'geschaetzt'; S.p.weight = 75; save()"); let r = hsTR(a, 'wkg'); eq([r.zahl, r.zus], ['–', 'ohne Gewicht'], 'W/kg ohne eingetragenes Gewicht (keine 75 kg eingesetzt)');
  a.$("S.p.kgHk = 'eingegeben'; S.p.weight = 70; S.p.ftp = 231; S.p.ftpHk = 'eingegeben'; save()"); r = hsTR(a, 'wkg'); eq(r.zahl, '3,3 W/kg', 'W/kg mit eingetragenem Gewicht'); ok(!/Hobby|Ambitioniert|Profi|gut|schwach/i.test(r.zus), 'keine Einordnung');
  eq(hsTR(a, 'ftp').zahl, '231 W');
  r = hsTR(a, 'ctl'); eq([r.zahl, r.zus], ['–', 'zu wenige Daten'], 'Fitness ohne Daten'); r = hsTR(a, 'tsb'); eq(r.zahl, '–', 'Form ohne Daten');
  r = hsTR(a, 'rh'); eq([r.zahl, r.zus], ['–', 'nicht verbunden'], 'Garmin-Wert ohne Zustimmung: Platz bleibt mit „–“'); eq(hsTR(a, 'st').zahl, '–');
  htSetz(a); eq(hsTR(a, 'rh').zahl, '50 /min', 'mit Schlaf: Ruhepuls');
  htSetz(a, {heute:{sl:null}}); eq(hsTR(a, 'rh').zahl, '–', 'ohne Schlaf von heute kein Ruhepuls');
  htSetz(a); a.$('S.hg.d[iso(0)].rm = 1; save()'); eq(hsTR(a, 'rh').zahl, '–', 'Ruhepuls gleich Tagesminimum zählt nicht');
  htSetz(a); r = hsTR(a, 'it'); eq(r.zahl, '–', 'keine Intensitätsminuten: „–“'); eq(hsTR(a, 'st').zahl, '–', 'kein Stress: „–“');
  /* Fitness und Form mit Daten: Zahl, Form mit Vorzeichen und Wort, keine Farbe nach Wert */
  a.$("vzRows = () => ({today:iso(0), rows:Array.from({length:61}, (_, k) => ({day:iso(k - 60), ctl:k <= 32 ? 40 : 52, atl:60, tsb:-14.4}))}); render()");
  r = hsTR(a, 'ctl'); eq([r.zahl, r.zus], ['52', '+12 in 4 Wo.'], 'Fitness mit Änderung in 4 Wochen'); r = hsTR(a, 'tsb'); eq([r.zahl, r.zus], ['−14', 'Training wirkt'], 'Form mit echtem Minus und Wort');
  a.$("vzRows = () => ({today:iso(0), rows:Array.from({length:10}, (_, k) => ({day:iso(k - 9), ctl:20, atl:30, tsb:-10}))}); render()"); eq([hsTR(a, 'ctl').zus, hsTR(a, 'tsb').zus], ['im Aufbau', 'im Aufbau'], 'weniger als 28 Tage');
  a.noErrors();
});

test('Tage bis Event: nächstes Event der Saison, auch ein Plan mit nur dem Hauptevent; Planende bei Plänen ohne Event', async () => {
  const a = await boot({now:NOW0}); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-03-20', ftp:250, hours:8}); a.$("hsSave({wg:['ev', 'wo']})");
  const days = a.$("Math.round((dOnly('2027-03-20') - dOnly(iso(0))) / 864e5)"); eq(days, 129);
  let r = hsTR(a, 'ev'); eq([r.nm, r.zahl], ['bis Event', '129 Tage'], 'Plan nur mit Hauptevent (ohne Strecke): Tage bis zum Event wie die Ziel-Karte');
  const b = await boot({now:NOW0}); makePlan(b, {goal:'event', eventName:'Hauptrennen', eventDate:'2027-07-10', season:true, ftp:280, hours:10, dist:180, hm:2500, weight:70}, [{name:'Frühjahrsklassiker', date:'2027-04-18', prio:'A', dist:150, hm:1800}]);
  b.$("hsSave({wg:['ev', 'wo']})"); r = hsTR(b, 'ev'); eq([r.zahl, r.zus], ['158 Tage', 'Frühjahrskl…'], 'nächstes Event der Saison, Name auf 12 Zeichen gekürzt');
  const c = await boot({now:NOW0}); makePlan(c, {goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-02-28', hours:7}); r = hsTR(c, 'ev'); eq([r.nm, r.zahl], ['bis Planende', '109 Tage']);
  [a, b, c].forEach(x => x.noErrors());
});

test('F42: Coach ausgeblendet – Entlastung mit Rückgängig bleibt oben sichtbar und wirkt', async () => {
  const a = await aeApp(); aeMo(a); const before = a.$('JSON.stringify(S.plan[3])'); eq(a.$('aeRun()'), true, 'Entlastung angewendet');
  a.$("hsSave({aus:['coach'], ord:['ziel', 'heute']})"); const t = hsT(a), D = a.w.document; ok(!t.includes('coach'), 'Coach-Karte fehlt');
  const ae = D.getElementById('fx-ae'); ok(ae, 'Hinweis zur Entlastung trotzdem da'); ok(/Plan angepasst/.test(D.getElementById('app').textContent), 'mit Satz „Plan angepasst“');
  ok(hsTVor(a, ae, D.querySelector('#app .gcard')), 'oberhalb der festen Karten');
  const u = [...D.querySelectorAll('#app button')].find(b => b.textContent.trim() === 'Rückgängig'); ok(u && u.getBoundingClientRect().height >= 44, 'Rückgängig bedienbar');
  u.click(); await a.tick(30); eq(a.$('JSON.stringify(S.plan[3])'), before, 'Rückgängig stellt die Einheit exakt her'); eq(a.$('S.ae.L[0].st'), 'undo');
  /* Hinweis „Wusstest du schon?“ zum Minimieren des Coach-Felds passt dann nicht */
  ok(!a.$("dykList().some(x => x[0] === 'comin')"), 'kein Hinweis „Coach minimieren“ bei ausgeblendetem Coach');
  a.noErrors();
});

test('Offene Krankheitsfrage: Einschätzung erscheint oben, auch wenn sie ausgeblendet ist; danach wieder weg', async () => {
  const a = await aeApp({on:false}); htSetz(a, {heute:{sl:200, rh:62}}); a.$("hsSave({aus:['einsch'], ord:['heute']})");
  const D = a.w.document; hsT(a); const k = D.getElementById('fx-hgk'); ok(k, 'Einschätzung trotz ausgeblendet'); ok(/Fühlst du dich krank\?/.test(k.textContent), 'mit Krankheitsfrage');
  ok(hsTVor(a, k, D.querySelector('#app section.hero')), 'oben, vor der Einheit des Tages');
  a.w.hgKf(false); hsT(a); eq(D.getElementById('fx-hgk'), null, 'beantwortet: wieder ausgeblendet');
  const b = await aeApp({on:false}); htSetz(b, {w:HT_HVD}); b.$("hsSave({aus:['einsch']})"); hsT(b); eq(b.w.document.getElementById('fx-hgk'), null, 'ohne Krankheitsfrage bleibt sie ausgeblendet');
  b.$("hsSave({aus:[]})"); hsT(b); ok(b.w.document.getElementById('fx-hgk'), 'eingeblendet wieder da');
  a.noErrors(); b.noErrors();
});

test('Bearbeiten-Modus bei 375 pt: Tippflächen mindestens 44 pt, nichts ragt heraus, hell und dunkel ohne Fehler', async () => {
  const a = await aeApp(); a.f.style.width = '375px'; await a.tick(30); const D = hsTEdit(a); await a.tick(30);
  const el = [...D.querySelectorAll('#fx-hsed button, #fx-hswgw button, #fx-hswgw select, #hs-reset, #hs-fertig')]; ok(el.length >= 30, el.length + ' Bedienelemente');
  el.forEach(b => { const r = b.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44, `Tippfläche ${b.id || b.textContent.trim()}: ${Math.round(r.width)}×${Math.round(r.height)}`); ok(r.right <= 375 + .5, 'innerhalb 375 pt: ' + b.id); });
  ok(D.documentElement.scrollWidth <= 375, 'keine waagrechte Verschiebung: ' + D.documentElement.scrollWidth);
  [...D.querySelectorAll('#fx-hswgw select')].forEach(s => ok(D.querySelector(`label[for="${s.id}"]`), 'Auswahl mit Beschriftung ' + s.id));
  a.$("S.theme = 'dark'; render()"); a.$("document.documentElement.dataset.theme = 'dark'"); hsTEdit(a); ok(D.getElementById('fx-hsed'));
  a.noErrors();
});

test('Englisch: Bearbeiten-Modus und alle Werte vollständig übersetzt', async () => {
  const a = await aeApp({on:false}); htSetz(a, {heute:{kg:70.4, ox:96}}); a.$("S.hg.d[iso(-1)] = {...S.hg.d[iso(-1)], st:30, sp:12345, re:14.2, ox:95}; save()");
  a.$("hsSave({wg:['wo', 'tsb', 'ctl', 'ev', 'ftp', 'wkg', 'vo', 'sl']})"); a.w.__iMiss = new Map(); await a.en(); hsT(a); await a.tick(30);
  a.$("hsSave({wg:['hv', 'rh', 'bb', 'st', 'sp', 'it', 'ox', 're']})"); hsT(a); await a.tick(30); a.$("hsSave({wg:['kg', 'wo']})"); hsT(a); await a.tick(30);
  hsTEdit(a); await a.tick(30); a.w.hsReset(); await a.tick(30);
  eq([...a.w.__iMiss.keys()], [], 'englisch vollständig'); const t = a.w.document.getElementById('app').textContent; ok(/Reset|Done/.test(t) && !/Startseite anpassen|Zurücksetzen|Fertig\b/.test(t), 'Knöpfe übersetzt');
  ok(!/[äöüß]/.test([...a.w.document.querySelectorAll('#fx-hsed [aria-label]')].map(e => e.getAttribute('aria-label')).join(' ')), 'Vorlesetexte übersetzt');
  a.noErrors();
});

test('„Wusstest du schon?“ und Neuigkeiten führen zum Knopf „Startseite anpassen“', async () => {
  const a = await aeApp(); const t = a.$("DYK.find(x => x[0] === 'hs')"); ok(t && t[3] === 'hsDyk()', 'Hinweis vorhanden'); await a.en(); ok(a.w.trText(t[1]) !== t[1] && a.w.trText(t[2]) !== t[2], 'englisch'); a.w.setLang('de');
  a.w.hsAuf(true); a.page('settings'); a.w.hsDyk(); await a.tick(150); eq(a.$('pg'), null, 'auf Heute'); eq(a.$('hsEdit'), false, 'nicht im Bearbeiten-Modus');
  eq(a.$("document.activeElement && document.activeElement.id"), 'fx-hs', 'Anker auf dem Knopf');
  ok(a.$("Object.keys(WN_DATA).some(v => +v >= 254 && WN_DATA[v].some(x => x.go === 'fn:hsDyk' && x.en))"), 'Neuigkeiten mit Sprungziel');
  a.noErrors();
});

/* ---------- Korrekturrunde 1: Pflichtteile bei ausgeblendetem Coach und ausgeblendeter Einheit des Tages ---------- */
test('Coach ausgeblendet: Überlastungskarte erscheint wieder (coHide), Krankheit zeigt die Sicherheitszeile oben', async () => {
  const a = await aeApp(), D = a.w.document;
  a.$("ovlSignals = () => ['Deine Form lag an mindestens 10 der letzten 14 Tage unter −25.', 'Du warst in den letzten 10 Tagen an 4 oder mehr Tagen müde oder platt.']; save()");
  a.$('navGo(null)'); const rid = a.$('(() => { coPrep(); const id = coMemo && coMemo.r && coMemo.r.id; coMemo = null; return id; })()');
  if (rid === 'R2') ok(!/Viel Belastung, wenig Erholung/.test(a.text()), 'Coach sichtbar mit R2: Karte nur im Coach');
  a.$("S.hs = {aus:['coach']}; save(); navGo(null)"); ok(/Viel Belastung, wenig Erholung/.test(a.text()), 'Coach aus: Überlastungskarte sichtbar (Regel ' + rid + ')');
  ok(!D.getElementById('fx-cocard') || !D.querySelector('#fx-cocard .cokern'), 'keine volle Coach-Karte');
  const b = await aeApp(); b.$("feelDay(3, 'sick'); S.hs = {aus:['coach']}; save(); navGo(null)");
  const s = b.$('(() => { coPrep(); const r = coMemo ? [coMemo.r.id, coMemo.rep.kern || "", ...(coMemo.rep.sicher || [])] : []; coMemo = null; return r; })()');
  eq(s[0], 'R0k', 'krank'); b.$('navGo(null)'); const z = b.w.document.getElementById('fx-cohs'); ok(z, 'Sicherheitszeile oben');
  s.slice(1).filter(Boolean).forEach(t => ok(z.textContent.includes(t), 'Satz sichtbar: ' + t)); ok(!z.querySelector('#fx-comin'), 'ohne Aufklappen');
  const c = await aeApp(); c.$("S.hs = {aus:['coach']}; save(); navGo(null)"); ok(!c.w.document.getElementById('fx-cohs'), 'gewöhnlicher Tag: keine Zeile');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Einheit des Tages ausgeblendet: Pflichtzeile mit Befinden und Erledigt, Krankheitsfrage führt zu .feelb, t0Fix läuft', async () => {
  const a = await aeApp(), D = a.w.document; a.$("S.hs = {aus:['heute']}; save(); navGo(null)");
  ok(!D.querySelector('#app section.hero'), 'keine Heute-Karte'); const z = D.getElementById('fx-hshe'); ok(z, 'Pflichtzeile');
  ok(/Als erledigt markieren/.test(z.textContent), 'Erledigt'); [...z.querySelectorAll('button')].forEach(b => ok(b.getBoundingClientRect().height >= 44, 'Tippfläche ' + b.textContent));
  a.w.hgKf(true); await a.tick(120); ok(D.querySelector('#fx-hshe .feelb'), 'Befinden offen (Ziel der Sprünge)');
  [...D.querySelectorAll('#fx-hshe button')].find(b => /Als erledigt markieren/.test(b.textContent)).click(); await a.tick(60); eq(a.$('!!S.done[3]'), true, 'Erledigt wirkt');
  /* t0Fix: Ersttest im Plan, auch wenn die Einheit des Tages nicht gebaut wird */
  const b = await boot({now:aeThu}); makePlan(b, aeDat({test0:true})); b.$("S.p.t0fix = 0; S.hs = {aus:['heute']}; save(); window.__t0 = 0; const f0 = t0Fix; t0Fix = p => { __t0++; return f0(p); }; navGo(null)");
  ok(b.$('__t0') >= 1, 't0Fix läuft'); a.noErrors(); b.noErrors();
});

/* ---------- Korrekturrunde 2 ---------- */
test('Heute und Coach ausgeblendet, Coach aus: Ruhetag wegen Warnzeichen (48g) mit Name und Text des Tages in der Pflichtzeile', async () => {
  const a = await aeApp(); a.w.coWuWarnRuhe(); a.$("S.coach.on = false; S.hs = {aus:['heute', 'coach']}; save(); navGo(null)");
  const z = a.w.document.getElementById('fx-hshe'); ok(z, 'Pflichtzeile'); ok(z.textContent.includes(a.$('CO_WU_WARN_ST')), 'Text der Warnzeichen: ' + z.textContent);
  ok(/Ruhetag \(Warnzeichen\)/.test(z.textContent) && !/Radfrei/.test(z.textContent), 'Name des Tages statt „Radfrei“'); a.noErrors();
});
test('Coach ausgeblendet: R2 und Krankheit sperren die Vorschläge der Einschätzung (höchstens ein Vorschlag pro Tag)', async () => {
  const a = await aeApp(); htSetz(a, {w:HT_HVD});
  a.$("ovlSignals = () => ['Deine Form lag an mindestens 10 der letzten 14 Tage unter −25.', 'Du warst in den letzten 10 Tagen an 4 oder mehr Tagen müde oder platt.']; S.ovlSeen = null; S.hs = {aus:['coach']}; save(); navGo(null)");
  eq(a.$('(() => { coPrep(); const id = coMemo && coMemo.r.id; coMemo = null; return id; })()'), 'R2', 'Regel R2');
  const D = a.w.document; ok(/Erholungswoche einlegen/.test(a.text()), 'Überlastungskarte mit ihrem Knopf'); eq(D.querySelectorAll('#fx-hgk .hg-kn button').length, 0, 'kein zweiter Plan-Knopf in der Einschätzung');
  const b = await aeApp(); htSetz(b, {w:HT_HVD}); b.$("feelDay(3, 'sick'); S.hs = {aus:['coach']}; save(); navGo(null)");
  eq(b.w.document.querySelectorAll('#fx-hgk .hg-kn button').length, 0, 'krank: kein Anpassungsknopf'); a.noErrors(); b.noErrors();
});
test('Pflichtzeile auf Englisch: Dauer übersetzt (ohne „Std.“)', async () => {
  const a = await aeApp(); a.$("S.hs = {aus:['heute']}; save()"); await a.en(); a.$('navGo(null)'); await a.tick(60);
  const z = a.w.document.getElementById('fx-hshe'); ok(z, 'Pflichtzeile'); ok(!/Std\.|Als erledigt/.test(z.textContent), z.textContent); ok(/Mark as done/.test(z.textContent)); a.noErrors();
});
test('Coach ausgeblendet und krank seit gestern: Gesundmeldung bleibt in der Sicherheitszeile erreichbar', async () => {
  const a = await aeApp(); a.$("feelDay(2, 'sick'); S.hs = {aus:['coach']}; save(); navGo(null)");
  const z = a.w.document.getElementById('fx-cohs'); ok(z, 'Sicherheitszeile'); ok(z.querySelectorAll('button').length >= 1, 'Knopf zur Gesundmeldung: ' + z.textContent);
  [...z.querySelectorAll('button')].forEach(b => ok(b.getBoundingClientRect().height >= 44, 'Tippfläche ' + b.textContent)); a.noErrors();
});

/* ---------- F62: Werte-Reihe filigran ---------- */
/* sichtbarer Name (Kurz- oder Langform, ohne Text nur für Vorleseprogramme) */
const hsTSicht = (a, k) => [...a.w.document.querySelectorAll(`#fx-hswg .hg-k-${k} .hg-rgn :is(.hg-nml, .hg-nmk)`)].filter(e => a.w.getComputedStyle(e).display !== 'none').map(e => e.textContent).join('');
test('F62: 375 pt mit 4 je Reihe, hell und dunkel: Tippflächen, nichts ragt heraus, Namen einzeilig, Kurznamen sichtbar, voller Name für Vorleseprogramme', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("S.hg.d[iso(0)].bw = 81; hsSave({wg:['hv', 'rh', 'sl', 'bb', 'tsb', 'ctl', 'wo', 'vo']}); save()");
  a.f.style.width = '375px'; await a.tick(30);
  for (const th of ['light', 'dark']) {
    a.$(`S.theme = '${th}'; document.documentElement.dataset.theme = '${th}'; navGo(null)`); await a.tick(30); const D = a.w.document, B = [...D.querySelectorAll('#fx-hswg .hs-wb')];
    eq(B.length, 8); eq(B.filter(b => Math.abs(b.getBoundingClientRect().top - B[0].getBoundingClientRect().top) < 2).length, 4, '4 je Reihe');
    B.forEach(b => { const r = b.getBoundingClientRect(), n = b.querySelector('.hg-rgn'); ok(r.height >= 44 && r.width >= 44 && r.right <= 375.5, 'Tippfläche ' + b.textContent); ok(n.getBoundingClientRect().height < 20, 'Name einzeilig: ' + n.innerText); ok(n.scrollWidth <= n.clientWidth + 1, 'Name passt: ' + n.innerText);
      const sv = b.querySelector('svg'); if (sv) ok(sv.getBoundingClientRect().right <= r.right + .5 && sv.getBoundingClientRect().left >= r.left - .5, 'Grafik in der Spalte'); });
    ok(D.documentElement.scrollWidth <= 375, 'keine waagrechte Verschiebung');
    eq(['hv', 'bb'].map(k => hsTSicht(a, k)), ['HFV', 'Battery*'], 'sichtbar kurz');
    eq(['hv', 'bb'].map(k => htVorl(D.querySelector('#fx-hswg .hg-k-' + k + ' .hg-rgn'))), ['HFV · 7 Tage', 'Body Battery, Schätzung'], 'vorgelesen voll');
  }
  a.$("hsSave({wg:['bb', 'hv']})"); hsTRinge(a); eq(['bb', 'hv'].map(k => hsTSicht(a, k)), ['Body Battery*', 'HFV · 7 Tage'], 'bei 2 Plätzen voller Name');
  const D = hsTEdit(a); ok(/HFV: 7-Tage-Schnitt je Tag, Band = dein Normalbereich\. .*Schlaf: voller Ring = 8 Std\., kein Ziel\./.test(D.getElementById('fx-hswgw').textContent), 'Erklärung der Linien in der Auswahl');
  a.noErrors();
});

test('F62: „Wusstest du schon?“ und Neuigkeiten führen zur Werte-Reihe', async () => {
  const a = await aeApp(); const t = a.$("DYK.find(x => x[0] === 'hsl')"); ok(t && t[3] === 'hsDykWz()', 'Hinweis vorhanden'); await a.en(); ok(a.w.trText(t[1]) !== t[1] && a.w.trText(t[2]) !== t[2] && !/[äöüß„]/.test(a.w.trText(t[1])), 'englisch: ' + a.w.trText(t[1])); a.w.setLang('de');
  a.page('settings'); a.w.hsDykWz(); await a.tick(150); eq(a.$('pg'), null, 'auf Heute'); ok(a.$("document.activeElement && document.activeElement.classList.contains('hs-wb')"), 'Fokus auf dem ersten Wert');
  ok(a.$("WN_DATA['255'] && WN_DATA['255'].some(x => x.go === 'fn:hsDykWz' && x.en)"), 'Neuigkeiten mit Sprungziel');
  a.noErrors();
});
