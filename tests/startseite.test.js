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
  eq(b.$('hsAusL()'), ['tipp']); const w = b.$('hsWgL()'); eq(w.slice(0, 3), ['sl', 'ftp', 'tsb'], 'nur bekannte Werte, ohne Doppelte'); eq(w, ['sl', 'ftp', 'tsb', 'wo', 'ev', 'ctl', 'vo', 'wkg', 'kg', 'rh'], 'alle zehn gültigen Werte (klein, 10 von 12 Einheiten)'); ok(b.$('hsWgO().reduce((s, o) => s + o.g, 0)') <= 12, 'höchstens 12 Einheiten');
  const t = hsT(b); ok(!t.includes('tipp') && t.indexOf('heute') < t.indexOf('coach'), 'Startseite: ' + t); eq(hsTRinge(b).length, w.length);
  for (const x of ['[]', '"kaputt"', 'null', '5', '{ord:"x", aus:{}, wg:null}', "{wg:['ftp', 'zz']}"]) { b.$(`S.hs = ${x}; render()`); eq(hsT(b), HS_T_STD, 'Standard bei ' + x); eq(hsTRinge(b).map(q => q.k), ['wo', 'tsb', 'ctl', 'ev'], 'Vorbelegung bei ' + x + ' (weniger als 2 gültige Werte)'); }
  hsTEdit(b); ok(b.w.document.getElementById('fx-hsed'), 'Bearbeiten geht'); b.$('S.hs = {ord:[], aus:[], wg:[]}');
  a.noErrors(); b.noErrors();
});

test('Werte-Reihe: 2 Plätze bis 12 Einheiten, Reihen zu 4, Tausch bei doppelter Wahl, Tipp öffnet die passende Seite', async () => {
  const a = await aeApp(), D = hsTEdit(a), n = () => D.querySelectorAll('#fx-hswgw select').length;
  eq(n(), 4, 'Standard 4 Plätze'); ok(/Belegt: 4 von 12 Einheiten/.test(D.getElementById('hs-meter').textContent), 'Zähler');
  for (let i = 0; i < 8; i++) await hsTKlick(a, 'hs-add'); eq(n(), 12); eq(D.getElementById('hs-add'), null, 'bei 12 Einheiten kein „Platz hinzufügen“');
  ok(/Belegt: 12 von 12 Einheiten/.test(D.getElementById('hs-meter').textContent), 'Zähler voll');
  a.w.hsWgAdd(); eq(a.$('S.hs.wg.length'), 12, 'nie mehr als 12 Einheiten'); eq(new Set(a.$('S.hs.wg')).size, 12, 'jeder Wert einmal');
  await hsTKlick(a, 'hs-fertig'); const B = [...D.querySelectorAll('#fx-hswg .hs-wb')].map(b => b.getBoundingClientRect());
  eq(B.length, 12); eq([...new Set(B.map(r => Math.round(r.top)))].length, 3, 'drei Reihen'); eq(B.filter(r => Math.abs(r.top - B[0].top) < 2).length, 4, 'je Reihe 4');
  B.forEach(r => ok(r.height >= 44 && r.right <= D.documentElement.clientWidth + .5, 'Tippfläche und innerhalb der Seite'));
  hsTEdit(a); for (let i = 0; i < 10; i++) await hsTKlick(a, 'hs-del-0'); eq(n(), 2);
  ok([...D.querySelectorAll('[id^=hs-del-]')].every(b => b.disabled), 'bei 2 nicht weiter entfernbar'); a.w.hsWgDel(0); eq(a.$('S.hs.wg.length'), 2, 'nie weniger als 2');
  /* Auswahl: schon belegter Wert tauscht die Plätze */
  const w0 = a.$('S.hs.wg.slice()'), s = D.getElementById('hs-wg-0'); s.value = w0[1]; s.dispatchEvent(new a.w.Event('change')); await a.tick(60);
  eq(a.$('S.hs.wg'), [w0[1], w0[0]], 'getauscht, kein Wert doppelt'); eq(a.$('document.activeElement && document.activeElement.id'), 'hs-wg-0', 'Fokus bleibt in der Auswahl');
  const s1 = D.getElementById('hs-wg-1'); s1.value = 'ftp'; s1.dispatchEvent(new a.w.Event('change')); await a.tick(60); eq(a.$('S.hs.wg'), [w0[1], 'ftp']);
  a.w.hsWgSet(0, 'gibtsnicht'); a.w.hsWgSet(9, 'wo'); eq(a.$('S.hs.wg'), [w0[1], 'ftp'], 'ungültige Wahl ändert nichts');
  ok([...D.querySelectorAll('#hs-wg-0 optgroup')].length === 2 && D.querySelectorAll('#hs-wg-0 option').length === 23, 'alle 23 Werte (F66: mit Trainingszeit, Form-Kurve, Bereitschaft; F75: Entkopplung, Ermüdungsresistenz, Empfinden) in zwei Gruppen');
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
  /* F66: Wert, Darstellung und Zeitraum stehen erst im aufgeklappten Platz (hidden); geprüft wird alles Sichtbare, dazu der aufgeklappte erste Platz */
  await hsTKlick(a, 'hs-wt-0'); ok(!D.getElementById('hs-wd-0').hidden && D.getElementById('hs-wd-1').hidden, 'erster Platz aufgeklappt');
  const el = [...D.querySelectorAll('#fx-hsed button, #fx-hswgw button, #fx-hswgw select, #hs-reset, #hs-fertig')].filter(b => !b.closest('[hidden]')); ok(el.length >= 30, el.length + ' Bedienelemente');
  ok(el.some(b => b.id === 'hs-wg-0') && el.some(b => b.classList.contains('hs-chip')), 'Auswahl und Darstellungs-Knöpfe mitgeprüft');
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

/* ---------- F66: große Widgets, Darstellung je Wert, Aufbau-Effekt (f66-fachregeln, Plan f66-plan) ---------- */
/* Einen Platz (Objekt) vorn, dazu einen kleinen Wert (mindestens 2 Plätze); gibt die Grafik des ersten Platzes zurück */
const hsTGr = (a, o, zw = 'wo') => { a.$(`hsSave({wg:[${JSON.stringify(o)}, ${JSON.stringify(zw)}]}); hsEdit = false; navGo(null)`);
  const w = a.w.document.querySelector('#fx-hswg #hg-wz > .hs-wp .hs-gw'); ok(w, 'großer Platz da: ' + JSON.stringify(o)); return w; };
const hsTTx = e => (e ? e.textContent : '').replace(/\s+/g, ' ').trim();
const hsTZl = w => hsTTx(w.querySelector('.hs-gzl'));
const hsTSum = a => a.$('hsWgO().reduce((s, o) => s + o.g, 0)');
/* Sicherungsdatei schreiben und in einer frischen App vollständig wiederherstellen (wie oben im F61-Test) */
async function hsTSicher(a){ await a.w.exportPlans(); await a.tick(20); const d = a.w.__downloads.filter(x => /\.json$/.test(x.name)).pop(); ok(d, 'Sicherungsdatei'); return {name:d.name, txt:await d.blob.text()}; }
async function hsTLaden(f, text){
  const b = await boot({now:aeThu}); b.w.importPlans({files:[new b.w.File([text], f.name, {type:'application/json'})], value:''});
  const t0 = Date.now(); while (!b.$('bkImp')) { if (Date.now() - t0 > 3000) throw new Fail('Zeitüberschreitung beim Laden der Sicherung'); await b.tick(20); }
  eq(b.$('bkImp.full'), true, 'vollständige Sicherung'); b.$('(() => { const o = bkImp.o; bkWriteRaw({state:JSON.stringify(o.state), lib:JSON.stringify(o.lib), side:o.side || {}}); })()'); b.noErrors();
  return boot({now:aeThu, store:b.store()});
}
/* Inhalt der Werte-Reihe ohne den Aufbau-Effekt (der hängt vom Merker im Gerät ab) */
const hsTWzHtml = a => { a.$('hsEdit = false; navGo(null)'); const g = a.w.document.getElementById('hg-wz'); return g.innerHTML.replace(/<span class="hs-zc"[^>]*>([^<]*)<\/span>/g, '$1'); };

test('F66: alte Liste aus Kennungen lädt unverändert (Standardform, klein); fremde Formen und Größen fallen auf den Standard; Überlauf über 12 Einheiten wird hinten abgeschnitten', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("S.hs = {ord:[], aus:[], wg:['sl', 'hv']}; save()");
  eq(a.$('hsWgO()'), [{k:'sl', f:'r', g:1, t:7}, {k:'hv', f:'s', g:1, t:7}], 'Schlaf als Ring, HFV als 7-Tage-Linie, beide klein');
  const R = hsTRinge(a); eq(R.map(q => q.k), ['sl', 'hv']); eq(R.map(q => q.zahl), ['8:00', '60 ms'], 'gleiche Zahlen wie F61/F62');
  eq([...a.w.document.querySelectorAll('#hg-wz .hg-rg')].map(e => [...e.classList].filter(c => /^hg-f[a-z]$/.test(c)).join('')), ['hg-fr', 'hg-fs'], 'gleiche Form wie vorher');
  ok(a.w.document.getElementById('hg-wz').classList.contains('hs-n2') && !a.w.document.querySelector('#hg-wz .hs-g2, #hg-wz .hs-g4'), 'nur kleine Plätze: Reihe wie F61');
  /* Speichern schreibt Plätze in der Standardform weiter als Kennung (ältere Versionen lesen sie) */
  hsTEdit(a); await hsTKlick(a, 'hs-add'); const w = a.$('S.hs.wg'); eq(w.slice(0, 2), ['sl', 'hv']); ok(w.every(x => typeof x === 'string'), 'nur Kennungen: ' + JSON.stringify(w));
  /* Altdaten aus F61 mit allen 17 Werten: die ersten 12 bleiben */
  a.$("S.hs = {wg:['wo', 'tsb', 'ctl', 'ev', 'ftp', 'wkg', 'vo', 'sl', 'hv', 'rh', 'bb', 'st', 'sp', 'it', 'ox', 're', 'kg']}; save()");
  eq(a.$('hsWgL()'), ['wo', 'tsb', 'ctl', 'ev', 'ftp', 'wkg', 'vo', 'sl', 'hv', 'rh', 'bb', 'st'], 'Überlauf hinten abgeschnitten'); eq(hsTRinge(a).length, 12);
  /* fremde Formen, Größen und Zeiträume */
  a.$(`S.hs = {wg:[{k:'kg', f:'v', g:4}, {k:'hv', f:'v', g:3, t:14}, {k:'ctl', f:'v', g:2, t:7}, {k:'rh', f:'r'}, 'hv', {k:'hv', f:'s', g:1}, {k:'fk', f:'z', g:1}, null, [], {k:'__proto__'}, {f:'z'}, {k:'tz'}]}; save()`);
  eq(a.$('hsWgO()'), [{k:'kg', f:'z', g:1, t:7}, {k:'hv', f:'v', g:2, t:28}, {k:'ctl', f:'v', g:2, t:28}, {k:'rh', f:'s', g:1, t:7}, {k:'hv', f:'s', g:1, t:7}, {k:'fk', f:'k', g:4, t:7}],
    'Gewicht nur Zahl, Verlauf ohne Größe 3 und ohne 14 Tage, Fitness nur 28 Tage, Ruhepuls ohne Ring, derselbe Wert nur in anderer Form, Form-Kurve nur groß; Trainingszeit passt nicht mehr (13 Einheiten)');
  ok(hsTSum(a) <= 12, 'höchstens 12 Einheiten'); hsT(a); a.noErrors();
});

test('F66: alte Sicherungsdatei mit wg:[\'sl\', \'hv\'] lädt mit gleicher Anzeige; Sicherung mit großen Plätzen kommt vollständig zurück', async () => {
  /* Hinweis: boot() ersetzt den Rahmen der vorigen App, deshalb erst alles aus a holen, dann laden */
  const a = await aeApp({on:false}); htSetz(a); a.$("S.hs = {ord:['heute'], aus:['tipp'], wg:['sl', 'hv']}; save()"); const html0 = hsTWzHtml(a), t0 = hsT(a);
  const f = await hsTSicher(a), alt = JSON.parse(f.txt); alt.state.hs = {ord:['heute'], aus:['tipp'], wg:['sl', 'hv']}; delete alt.side;
  /* Objekt-Einträge: Darstellung, Größe und Zeitraum kommen mit zurück */
  const W = [{k:'hv', f:'v', g:4, t:28}, 'rh', {k:'sl', f:'b', g:2, t:7}, {k:'rh', f:'v', g:2, t:7}, 'wo', 'ftp'];
  a.$(`hsSave({wg:${JSON.stringify(W)}})`); const hs0 = a.$('JSON.stringify(S.hs)'), html1 = hsTWzHtml(a), O1 = a.$('hsWgO()'); eq(hsTSum(a), 11);
  const g = await hsTSicher(a); eq(JSON.stringify(JSON.parse(g.txt).state.hs), hs0, 'Plätze als Objekte in der Datei'); a.noErrors();
  const b = await hsTLaden(f, JSON.stringify(alt)); eq(b.$('hsWgO().map(o => o.k + o.f + o.g)'), ['slr1', 'hvs1']); eq(hsTWzHtml(b), html0, 'gleiche Werte-Reihe wie vor der Sicherung');
  eq(hsTRinge(b).map(q => q.zahl), ['8:00', '60 ms']); eq(hsT(b), t0, 'gleiche Startseite'); b.noErrors();
  const c = await hsTLaden(g, g.txt); eq(c.$('JSON.stringify(S.hs)'), hs0, 'wiederhergestellt'); eq(c.$('hsWgO()'), O1); eq(hsTWzHtml(c), html1, 'gleiche Anzeige');
  c.noErrors();
});

test('F66: höchstens 12 Einheiten: Zähler, Hinzufügen gesperrt, zu große Darstellung gesperrt, Wechsel auf zu großen Wert abgelehnt; Entfernen und Zurücksetzen', async () => {
  const a = await aeApp(); a.$("hsSave({wg:[{k:'fk', f:'k', g:4}, {k:'tz', f:'b', g:4}, {k:'tsb', f:'v', g:2, t:28}, 'wo', 'ctl']})"); eq(hsTSum(a), 12);
  const D = hsTEdit(a); ok(/Belegt: 12 von 12 Einheiten/.test(hsTTx(D.getElementById('hs-meter'))), hsTTx(D.getElementById('hs-meter'))); eq(D.getElementById('hs-add'), null, 'kein „Platz hinzufügen“');
  const vor = a.$('JSON.stringify(S.hs.wg)'), gleich = t => eq(a.$('JSON.stringify(S.hs.wg)'), vor, t);
  a.w.hsWgAdd(); gleich('Hinzufügen auch direkt gesperrt');
  a.w.hsWgAuf(2); await a.tick(30); ok(!D.getElementById('hs-wd-2').hidden, 'Platz 3 aufgeklappt'); ok(D.getElementById('hs-wf-2-v4').disabled, 'Verlauf groß wären 14 Einheiten: gesperrt');
  eq(D.getElementById('hs-wf-2-v2').getAttribute('aria-pressed'), 'true', 'gewählte Darstellung gedrückt'); ok(!D.getElementById('hs-wf-2-s1').disabled, 'kleiner geht immer');
  a.w.hsWgDar(2, 'v', 4); gleich('zu groß: nichts gespeichert');
  a.w.hsWgSet(3, 'be'); gleich('Bereitschaft (nur groß) passt nicht auf einen kleinen Platz'); ok(/höchstens 12 Einheiten/.test(D.querySelector('[role=status]').textContent), 'Hinweis');
  a.w.hsWgSet(3, 'sl'); eq(a.$('hsWgO()[3]'), {k:'sl', f:'r', g:1, t:7}, 'kleiner Wert geht'); ok(hsTSum(a) <= 12);
  /* Entfernen gibt Platz frei */
  a.w.hsWgDel(0); eq(hsTSum(a), 8); ok(D.getElementById('hs-add'), '„Platz hinzufügen“ wieder da'); ok(/Belegt: 8 von 12/.test(hsTTx(D.getElementById('hs-meter'))));
  await hsTKlick(a, 'hs-add'); eq(hsTSum(a), 9);
  /* derselbe Wert in derselben Form nur einmal: die Form ist beim zweiten Platz gesperrt */
  a.$("hsSave({wg:['hv', {k:'hv', f:'v', g:2, t:7}]})"); hsTEdit(a); a.w.hsWgAuf(1); await a.tick(30); ok(D.getElementById('hs-wf-1-s1').disabled, 'HFV als 7-Tage-Linie steht schon auf Platz 1');
  a.w.hsWgDar(1, 's', 1); eq(a.$('hsWgO()[1].f'), 'v', 'nicht doppelt');
  /* Zeitraum: 7 und 28 Tage, Rückweg möglich */
  await hsTKlick(a, 'hs-wz-1-28'); eq(a.$('hsWgO()[1].t'), 28); await hsTKlick(a, 'hs-wz-1-7'); eq(a.$('hsWgO()[1].t'), 7, 'zurück auf 7 Tage');
  eq(a.$('document.activeElement && document.activeElement.id'), 'hs-wz-1-7', 'Fokus bleibt am Knopf');
  /* Zurücksetzen */
  await hsTKlick(a, 'hs-reset'); eq(a.$('JSON.stringify(S.hs)'), JSON.stringify({ord:[], aus:[], wg:[]})); await hsTKlick(a, 'hs-fertig');
  eq(hsTRinge(a).map(q => q.k), ['wo', 'tsb', 'ctl', 'ev'], 'Standard-Werte'); ok(!a.w.document.querySelector('#hg-wz .hs-g2, #hg-wz .hs-g4'), 'nur klein');
  a.noErrors();
});

test('F66: Darstellung nur in den erlaubten Formen je Wert (Fachregeln), Standard wie bisher; Gewicht nur Zahl, HFV und Ruhepuls ohne Ring', async () => {
  /* f66-fachregeln, Tabelle „Kennzahl → erlaubte Formen“: z Zahl, r Ring, s 7-Tage-Linie, v Verlauf, b Wochenbalken, k Form-Kurve, e Bereitschaft; F75 (f75-fachregeln): a Verlauf der Entkopplung */
  const ERL = {sl:'rzsb', hv:'zsv', rh:'zsv', bb:'rzs', st:'zs', re:'zs', ox:'zs', sp:'zb', it:'zb', tz:'zb', wo:'rz', ctl:'zsv', tsb:'rsv', ftp:'z', wkg:'z', vo:'z', ev:'z', kg:'z', fk:'k', be:'e', pef:'za', pdu:'z', psw:'bz'};
  const STD = {sl:'r', hv:'s', rh:'s', bb:'r', st:'z', re:'z', ox:'z', sp:'z', it:'z', tz:'b', wo:'r', ctl:'z', tsb:'s', ftp:'z', wkg:'z', vo:'z', ev:'z', kg:'z', fk:'k', be:'e', pef:'z', pdu:'z', psw:'b'};
  const a = await aeApp(); eq(Object.keys(a.$('HS_WG')).sort(), Object.keys(ERL).sort(), 'jeder Wert hat eine Regel');
  for (const k of Object.keys(ERL)) {
    a.$(`S.hs = {wg:[${JSON.stringify(k)}, ${JSON.stringify(k === 'ev' ? 'wo' : 'ev')}]}; save()`); eq(a.$('hsWgO()[0].f'), STD[k], 'Standard ' + k);
    const D = hsTEdit(a); a.w.hsWgAuf(0); await a.tick(10);
    const C = [...D.querySelectorAll('#fx-hswgd .hs-chip')], F = [...new Set(C.map(c => c.id.replace(/^hs-wf-0-/, '')[0]))];
    ok(C.length >= 1 && F.every(f => ERL[k].includes(f)), `${k}: nur erlaubte Formen, angeboten ${F.join('')}, erlaubt ${ERL[k]}`);
    ok(C.every(c => c.getBoundingClientRect().height >= 44), k + ': Tippflächen');
    eq(C.filter(c => c.getAttribute('aria-pressed') === 'true').length, 1, k + ': genau eine Darstellung gewählt');
    /* verbotene Form direkt aufgerufen: nichts passiert */
    for (const f of 'zrsvbkea'.split('').filter(f => !ERL[k].includes(f))) for (const g of [1, 2, 4]) { a.w.hsWgDar(0, f, g); eq(a.$('hsWgO()[0].f'), STD[k], `${k}: ${f}${g} abgelehnt`); }
  }
  /* ausdrücklich: Gewicht nur Zahl, Ruhepuls und HFV ohne Ring, Form-Kurve und Bereitschaft nur groß, Fitness-Verlauf nur 28 Tage */
  const chips = (k, zw = 'ev') => { a.$(`S.hs = {wg:[${JSON.stringify(k)}, '${zw}']}; save()`); const D = hsTEdit(a); a.w.hsWgAuf(0); return [...D.querySelectorAll('#fx-hswgd .hs-chip')].map(c => c.id.replace(/^hs-wf-0-/, '')); };
  eq(chips('kg'), ['z1'], 'Gewicht nur als Zahl'); ok(!chips('rh').some(x => x[0] === 'r') && !chips('hv').some(x => x[0] === 'r'), 'kein Ring für Ruhepuls und HFV');
  eq(chips('fk'), ['k4']); eq(chips('be'), ['e4']); ok(!chips('bb').some(x => x[0] === 'v'), 'Body Battery ohne Verlauf');
  a.$("S.hs = {wg:[{k:'ctl', f:'v', g:2, t:28}, 'ev']}; save()"); const D = hsTEdit(a); a.w.hsWgAuf(0); await a.tick(10);
  eq([...D.querySelectorAll('[id^=hs-wz-0-]')].map(b => b.id), ['hs-wz-0-28'], 'Fitness-Verlauf nur 28 Tage'); a.w.hsWgZr(0, 7); eq(a.$('hsWgO()[0].t'), 28);
  ok(/Fitness ohne Normalbereich, Verlauf nur über 28 Tage/.test(hsTTx(D.getElementById('fx-hswgw'))), 'Grund in einer Zeile');
  a.noErrors();
});

test('F66: Verlauf 7 und 28 Tage (HFV, Ruhepuls, Fitness, Form): Linie mit Normalbereich bzw. Nulllinie; fehlt nur heute: Linie ohne Endpunkt; leer mit Grund', async () => {
  const a = await aeApp({on:false}); htSetz(a);
  let w = hsTGr(a, {k:'hv', f:'v', g:4, t:7});
  ok(w.querySelector('path.hs-gl') && w.querySelector('.hs-gb') && w.querySelector('circle.hg-spd'), 'Linie, Band, Punkt heute'); eq(hsTZl(w), '60 ms', 'Zahl wie die kleine HFV');
  ok(/7 Tage/.test(w.textContent) && /Normalbereich/.test(w.textContent) && /7-Tage-Schnitt/.test(w.textContent), hsTTx(w)); ok(!/Ziel|%|↑|↓/.test(w.textContent), 'kein Ziel, keine Prozente, keine Pfeile');
  w = hsTGr(a, {k:'hv', f:'v', g:2, t:28}); ok(w.querySelector('path.hs-gl') && w.querySelector('.hs-gb'), '28 Tage mit Band'); ok(/28 Tage/.test(w.textContent));
  w = hsTGr(a, {k:'rh', f:'v', g:4, t:28}); ok(w.querySelector('path.hs-gl') && w.querySelector('.hs-gb'), 'Ruhepuls mit Band'); eq(hsTZl(w), '50 /min'); ok(/Tageswerte/.test(w.textContent));
  /* fehlt nur heute */
  htSetz(a, {heute:{hv:null}}); w = hsTGr(a, {k:'hv', f:'v', g:4, t:28});
  ok(w.querySelector('path.hs-gl'), '28 Tage: Linie bleibt'); ok(!w.querySelector('circle.hg-spd'), 'ohne Endpunkt'); eq(hsTZl(w), '–'); ok(/heute kein Wert/.test(w.textContent), hsTTx(w));
  w = hsTGr(a, {k:'hv', f:'v', g:4, t:7}); ok(!w.querySelector('path.hs-gl'), '7 Tage ohne heutigen Wert: keine Linie (F62)'); eq(hsTZl(w), '–');
  /* 28 Tage mit weniger als 10 Werten: keine Linie; ohne Basis kein Band, „im Aufbau“ */
  htSetz(a, {n:0}); w = hsTGr(a, {k:'hv', f:'v', g:4, t:28}); ok(!w.querySelector('path.hs-gl'), 'keine Linie bei 7 Werten'); ok(/zu wenige Werte/.test(w.textContent), hsTTx(w));
  ok(!w.querySelector('.hs-gb'), 'kein Band ohne Basis'); ok(/im Aufbau/.test(w.textContent));
  /* Tapering: HFV ohne Band und ohne Wort */
  htSetz(a); a.$('hgLage = (f => () => ({...f(), taper:true}))(hgLage)'); w = hsTGr(a, {k:'hv', f:'v', g:4, t:28}); ok(!w.querySelector('.hs-gb'), 'Tapering: kein Band'); ok(/Tapering/.test(w.textContent) && !/normal|niedrig|hoch\b/.test(hsTTx(w.querySelector('.hs-gx'))), hsTTx(w));
  /* ohne Zustimmung */
  a.$('delete S.hgOk; save()'); w = hsTGr(a, {k:'rh', f:'v', g:2, t:7}); ok(w.classList.contains('leer')); eq(hsTZl(w), '–'); ok(/nicht verbunden/.test(w.textContent));
  /* Fitness und Form aus der Formkurve; ohne Formkurve leer */
  w = hsTGr(a, {k:'ctl', f:'v', g:2, t:28}); ok(w.classList.contains('leer') && /zu wenige Daten/.test(w.textContent), 'Fitness ohne Daten');
  a.$("vzRows = () => ({today:iso(0), rows:Array.from({length:61}, (_, k) => ({day:iso(k - 60), ctl:30 + k / 2, atl:40, tsb:k % 2 ? -14.4 : -6}))})");
  w = hsTGr(a, {k:'ctl', f:'v', g:4, t:28}); ok(w.querySelector('path.hs-gl'), 'Fitness-Linie'); ok(!w.querySelector('.hs-gb'), 'Fitness ohne Band'); eq(hsTZl(w), a.$('String(Math.round(vzRows().rows[60].ctl))'));
  w = hsTGr(a, {k:'tsb', f:'v', g:4, t:7}, 'tsb'); ok(w.querySelector('path.hs-gl') && w.querySelector('.hg-sp0'), 'Form mit Nulllinie'); ok(!w.querySelector('.hs-gb'), 'keine Formbereiche');
  eq(hsTZl(w), hsTR(a, 'tsb').zahl, 'Form-Zahl wie der kleine Wert'); eq(hsTZl(w), '−6');
  a.noErrors();
});

test('F66: Ruhepuls im Verlauf zählt nie das Tagesminimum (rm) und nie einen Tag ohne Schlaf', async () => {
  const a = await aeApp({on:false}); htSetz(a);
  /* nur heute, gestern und vorgestern echt: Linie aus 3 Werten */
  a.$('for (let i = 3; i <= 40; i++) if (S.hg.d[iso(-i)]) S.hg.d[iso(-i)] = {...S.hg.d[iso(-i)], rh:35, rm:1}; save()');
  let w = hsTGr(a, {k:'rh', f:'v', g:4, t:7}); ok(w.querySelector('path.hs-gl'), '3 echte Werte: Linie'); eq(hsTZl(w), '50 /min');
  a.$('S.hg.d[iso(-2)].rm = 1; S.hg.d[iso(-2)].rh = 35; save()'); w = hsTGr(a, {k:'rh', f:'v', g:4, t:7}); ok(!w.querySelector('path.hs-gl'), 'Tagesminimum fällt weg: nur noch 2 Werte, keine Linie');
  w = hsTGr(a, {k:'rh', f:'v', g:4, t:28}); ok(!w.querySelector('path.hs-gl'), '28 Tage: ebenso keine Linie aus Tagesminima');
  a.$('S.hg.d[iso(0)].rm = 1; save()'); w = hsTGr(a, {k:'rh', f:'v', g:4, t:7}); eq(hsTZl(w), '–', 'heute nur Tagesminimum: „–“'); a.$("hsSave({wg:['rh', 'wo']})"); eq(hsTR(a, 'rh').zahl, '–', 'klein ebenso');
  /* ohne Schlaf kein Ruhepuls */
  htSetz(a); a.$('for (let i = 1; i <= 6; i++) delete S.hg.d[iso(-i)].sl; save()'); w = hsTGr(a, {k:'rh', f:'v', g:4, t:7}); ok(!w.querySelector('path.hs-gl'), 'Nächte ohne Schlaf zählen nicht');
  a.noErrors();
});

test('F66: Wochenbalken: Schlaf mit üblichem Wert (kein Ziel), Schritte ohne Ziellinie, Tag ohne Wert ohne Balken, leer unter 4 von 7', async () => {
  const a = await aeApp({on:false}); htSetz(a);
  let w = hsTGr(a, {k:'sl', f:'b', g:4}); eq(w.querySelectorAll('rect.hs-gbar').length, 7, '7 Nächte'); ok(w.querySelector('.hs-gref'), 'Linie „üblich“');
  ok(/üblich 8:00/.test(w.textContent), hsTTx(w)); ok(!/Ziel/.test(w.textContent), 'nie „Ziel“'); eq(hsTZl(w), '8:00'); ok(/letzte Nacht/.test(w.textContent));
  a.$('[1, 2, 3].forEach(i => delete S.hg.d[iso(-i)].sl); save()'); w = hsTGr(a, {k:'sl', f:'b', g:2}); eq(w.querySelectorAll('rect.hs-gbar').length, 4, 'Nacht ohne Wert: kein Balken (nicht 0)');
  a.$('delete S.hg.d[iso(-4)].sl; save()'); w = hsTGr(a, {k:'sl', f:'b', g:2}); ok(w.classList.contains('leer') && /zu wenige Werte/.test(w.textContent), '3 von 7: leer mit Grund'); eq(w.querySelectorAll('rect.hs-gbar').length, 0);
  htSetz(a); a.$('for (let i = 1; i <= 7; i++) S.hg.d[iso(-i)] = {st:30, ...(S.hg.d[iso(-i)] || {}), sp:8000 + i * 500}; save()') /* Schritte nur an Tagen mit Uhr-Wert (F57) */; w = hsTGr(a, {k:'sp', f:'b', g:4});
  eq(w.querySelectorAll('rect.hs-gbar').length, 7); ok(!w.querySelector('.hs-gref'), 'keine Ziellinie'); ok(!/10[.,]000|Ziel|150/.test(w.textContent), hsTTx(w)); eq(hsTZl(w), '8.500', 'gestern');
  a.$('delete S.hgOk; save()'); w = hsTGr(a, {k:'sl', f:'b', g:4}); ok(/nicht verbunden/.test(w.textContent));
  a.noErrors();
});

test('F66: Trainingszeit: Fahrtzeit oder geplante Zeit der erledigten Einheit, nie beides; 0 ist ein echter Wert; Umriss geplant', async () => {
  const a = await aeApp(); a.$("S.plan[1] = {...D('base', 'Grundlage Z2', 45, 56, 70, '90 U/min', 'x', 'y')}; save()"); const t = a.$('todayIdx()'), M = a.$('S.plan.map((x, i) => pOrig(S.plan, i)).map(x => x && x.m > 0 ? x.m : 0)');
  ok(t >= 1 && M[t] > 0, 'heute eine Einheit: ' + JSON.stringify(M)); const j = M.findIndex((m, i) => i < t && m > 0); ok(j >= 0, 'vor heute eine Einheit');
  let w = hsTGr(a, {k:'tz', f:'b', g:4}); eq(hsTZl(w), '0:00 Std.', 'nichts gefahren: 0, nicht leer'); ok(!w.classList.contains('leer'));
  eq(w.querySelectorAll('rect.hs-gpl').length, M.filter(m => m > 0).length, 'geplante Minuten als Umriss je Tag'); ok(/gefahren/.test(w.textContent) && /geplant/.test(w.textContent));
  /* heute: Fahrt (60 Min.) und abgehakt – zählt einmal mit der Fahrtzeit; Tag j nur abgehakt – zählt mit der geplanten Zeit */
  a.$(`S.actual = {${t}:{sec:3600, tss:50}}; S.done = {${t}:true, ${j}:true}; save()`);
  const soll = 60 + M[j], hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  w = hsTGr(a, {k:'tz', f:'b', g:4}); eq(hsTZl(w), hm(soll) + ' Std.', `Fahrt + erledigte Einheit ohne Doppelzählung (nicht ${hm(soll + M[t])})`); eq(w.querySelectorAll('rect.hs-gbar').length, 2);
  a.$("hsSave({wg:[{k:'tz', f:'z'}, 'wo']})"); eq(hsTR(a, 'tz').zahl, hm(soll) + ' Std.', 'klein: dieselbe Zahl');
  /* nur Fahrt, ohne Haken: die Fahrtzeit */
  a.$(`S.done = {}; save()`); w = hsTGr(a, {k:'tz', f:'b', g:2}); eq(hsTZl(w), '1:00 Std.');
  a.noErrors();
});

test('F66: Form-Kurve: 4 Wochen + 2 Wochen Prognose gestrichelt und beschriftet, Nulllinie, Event-Marke; leer mit Grund', async () => {
  const a = await aeApp();
  let w = hsTGr(a, {k:'fk', f:'k', g:4}); ok(w.classList.contains('leer') && /zu wenige Daten/.test(w.textContent), 'ohne Formkurve leer'); eq(hsTZl(w), '–');
  a.$("vzRows = () => ({today:iso(0), rows:Array.from({length:75}, (_, k) => ({day:iso(k - 60), ctl:50, atl:k <= 60 ? 62 : 40, tsb:k <= 60 ? -12 : 9, f:k > 60}))}); vzEvs = () => [{name:'Frühjahrsklassiker', date:iso(10), prio:'A'}]");
  w = hsTGr(a, {k:'fk', f:'k', g:4}, 'tsb'); const cs = e => a.w.getComputedStyle(e);
  for (const k of ['ctl', 'atl', 'tsb']) { ok(w.querySelector(`path.hs-fl-${k}:not(.hs-flp)`), 'Verlauf ' + k); const p = w.querySelector(`path.hs-fl-${k}.hs-flp`); ok(p, 'Prognose ' + k);
    ok(p && cs(p).strokeDasharray !== 'none' && /\d/.test(cs(p).strokeDasharray), 'Prognose gestrichelt: ' + (p && cs(p).strokeDasharray)); }
  ok(/Prognose/.test(w.querySelector('svg').textContent), 'Prognose in der Grafik beschriftet'); ok(w.querySelector('.hs-fpr'), 'Prognosebereich');
  eq(['Fitness', 'Ermüdung', 'Form', 'Prognose'].filter(t => hsTTx(w.querySelector('.hs-glg')).includes(t)).length, 4, 'Legende ausgeschrieben: ' + hsTTx(w.querySelector('.hs-glg')));
  ok(w.querySelector('.hg-sp0'), 'Nulllinie'); eq(hsTZl(w), '−12'); eq(hsTZl(w), hsTR(a, 'tsb').zahl, 'Form-Zahl wie der kleine Wert'); ok(/Training wirkt/.test(w.textContent));
  ok(!/bereit fürs Rennen|Zone|optimal/i.test(w.textContent), 'keine Formbereiche'); eq(w.querySelectorAll('svg rect').length, 1, 'kein Zonenband, nur der Prognosebereich');
  /* Event: A kräftig, Name höchstens 10 Zeichen */
  ok(w.querySelector('.hs-fev.hs-feva'), 'A-Event kräftig'); eq(w.querySelector('.hs-fevt').textContent, 'Frühjahrs…'); ok(w.querySelector('.hs-fevt').textContent.length <= 10);
  a.$("vzEvs = () => [{name:'Kriterium', date:iso(5), prio:'B'}]"); w = hsTGr(a, {k:'fk', f:'k', g:4}); ok(w.querySelector('.hs-fev') && !w.querySelector('.hs-feva'), 'B-Event fein');
  a.$("vzEvs = () => [{name:'Kriterium', date:iso(30), prio:'A'}]"); w = hsTGr(a, {k:'fk', f:'k', g:4}); ok(!w.querySelector('.hs-fev'), 'außerhalb des Fensters keine Marke'); ok(/Event in 30 Tagen/.test(w.textContent), hsTTx(w));
  /* weniger als 28 Tage: „im Aufbau“; weniger als 5 Tage: leer */
  a.$("vzRows = () => ({today:iso(0), rows:Array.from({length:20}, (_, k) => ({day:iso(k - 19), ctl:20, atl:30, tsb:-10}))})"); w = hsTGr(a, {k:'fk', f:'k', g:4}); ok(/im Aufbau/.test(w.textContent) && !/neutral/.test(w.textContent), hsTTx(w));
  a.$("vzRows = () => ({today:iso(0), rows:Array.from({length:4}, (_, k) => ({day:iso(k - 3), ctl:20, atl:30, tsb:-10}))})"); w = hsTGr(a, {k:'fk', f:'k', g:4}); ok(w.classList.contains('leer'), 'unter 5 Tagen leer');
  a.noErrors();
});

test('F66: Bereitschaft heute: Wort der Einschätzung (hgTitel), vier Werte, keine Punktzahl; Krankheitsfrage und Krankheit nicht unterdrückt; leer mit Grund', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$('S.hg.d[iso(0)].bw = 81; save()');
  let w = hsTGr(a, {k:'be', f:'e', g:4}); const titel = x => x.$('hgTitel(hgHeute(), hgGegen())');
  eq(hsTTx(w.querySelector('.hs-bwt')), titel(a), 'Wort wie die Karte'); eq(hsTTx(w.querySelector('.hs-bwt')), 'Bereit');
  eq([...w.querySelectorAll('.hg-rg')].map(e => [...e.classList].find(c => /^hg-k-/.test(c)).slice(5)), ['sl', 'hv', 'rh', 'bb'], 'Schlaf, HFV, Ruhepuls, Body Battery');
  ok(/Body Battery|Battery\*/.test(w.textContent) && a.w.document.querySelector('#fx-hswg .hg-fn'), 'Body Battery mit Stern und Fußnote');
  ok(!/\d+\s*\/\s*100|Punkte|Score|%/.test(hsTTx(w.querySelector('.hs-bw'))), 'keine Punktzahl'); ok(!w.querySelector('button'), 'keine Planknöpfe im Widget');
  /* ohne Zustimmung und mit zu wenigen Werten */
  a.$('delete S.hgOk; save()'); w = hsTGr(a, {k:'be', f:'e', g:4}); ok(w.classList.contains('leer') && /nicht verbunden/.test(w.textContent));
  htSetz(a); a.$('S.hg.d = {[iso(-20)]:{sl:480, hv:60, rh:50}}; save()'); w = hsTGr(a, {k:'be', f:'e', g:4}); ok(w.classList.contains('leer') && /zu wenige Werte/.test(w.textContent), hsTTx(w)); a.noErrors();
  /* offene Krankheitsfrage: Zeile mit Sprung zur Karte */
  const b = await aeApp({on:false}); htSetz(b, {heute:{sl:200, rh:62}}); w = hsTGr(b, {k:'be', f:'e', g:4}); eq(hsTTx(w.querySelector('.hs-bwt')), titel(b));
  ok(/Werte weichen deutlich ab – Einschätzung ansehen/.test(w.textContent), hsTTx(w)); ok(/Fühlst du dich krank\?/.test(b.w.document.getElementById('fx-hgk').textContent), 'Krankheitsfrage in der Karte bleibt');
  w.closest('button').click(); await b.tick(150); ok(b.$("!!document.activeElement && !!document.activeElement.closest('#fx-hgk')"), 'Tipp springt zur Einschätzung');
  b.w.hgKf(false); w = hsTGr(b, {k:'be', f:'e', g:4}); ok(!/Werte weichen deutlich ab/.test(w.textContent), 'beantwortet: Zeile weg'); b.noErrors();
  /* krank gemeldet: Erholung zuerst */
  const c = await aeApp({on:false}); htSetz(c); c.$("feelDay(todayIdx(), 'sick')"); w = hsTGr(c, {k:'be', f:'e', g:4}); eq(hsTTx(w.querySelector('.hs-bwt')), 'Erholung zuerst'); eq(hsTTx(w.querySelector('.hs-bwt')), titel(c));
  c.noErrors();
});

test('Hochzählen: die gezählte Zahl liegt genau auf dem Endwert, in jeder Größe – nichts rutscht am Ende', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("hsSave({wg:[{k:'hv', f:'v', g:4, t:28}, 'rh', {k:'ctl', f:'v', g:2, t:28}, {k:'sl', f:'b', g:2}]}); navGo('state')"); a.$('navGo(null)'); await a.tick(60);
  const D = a.w.document, L = [...D.querySelectorAll('#hg-wz .hs-zc')], lage = n => { const r = D.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); }; ok(L.some(e => e.closest('.hs-gzl')) && L.some(e => e.closest('.hg-rgz')), 'große und kleine Widgets');
  for (const e of L) {
    /* echtes Element mit denselben Regeln wie ::after, weil sich ein Pseudo-Element nicht messen lässt */
    const c = a.w.getComputedStyle(e, '::after'), q = D.createElement('span'), t = e.textContent, v = lage(e.firstChild); q.textContent = t; q.style.cssText = `position:${c.position};right:${c.right};top:${c.top};display:${c.display}`; e.appendChild(q);
    const p = lage(q.firstChild), n = e.parentNode.className + ' ' + t; near(p.top, v.top, .1, n + ': Höhe'); near(p.right, v.right, .6, n + ': rechts'); q.remove();
    e.className = ''; const z = lage(e.firstChild); near(z.top, v.top, .1, n + ': nach dem Zählen gleiche Höhe'); near(z.left, v.left, .1, n + ': nach dem Zählen gleiche Stelle'); e.className = 'hs-zc';
  }
  a.noErrors();
});

test('F66: Aufbau-Effekt bei jedem Aufruf von „Heute“, nie bei „Bewegung reduzieren“; Zahlen stehen als Endwert im HTML', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("hsSave({wg:[{k:'hv', f:'v', g:4, t:28}, 'rh', 'wo', {k:'sl', f:'b', g:2}]}); navGo('state')");
  a.$('navGo(null)'); const D = a.w.document, z = () => [...D.querySelectorAll('#hg-wz :is(.hg-rgz, .hs-gzl)')].map(hsTTx);
  ok(D.getElementById('hg-wz').classList.contains('hs-anim'), 'erster Aufruf');
  const z0 = z(); ok(z0.includes('60 ms') && z0.includes('50 /min'), 'Endwerte im HTML: ' + z0.join(' | ')); ok(D.querySelectorAll('#hg-wz .hs-wb')[1].style.getPropertyValue('--d'), 'Plätze gestaffelt');
  await a.tick(60); eq(z(), z0, 'während des Hochzählens bleibt der Text der Endwert'); ok(D.querySelector('#hg-wz .hs-zc[data-c]'), 'Hochzählen nur als Bild');
  /* zweites render() während des Aufbaus (z. B. nach dem Garmin-Abruf): der Aufbau läuft an derselben Stelle weiter */
  a.$('render()'); const g2 = D.getElementById('hg-wz'); ok(g2.classList.contains('hs-anim'), 'zweites render() bricht nicht ab'); ok(/--hsv:\s*-\d+ms/.test(g2.getAttribute('style') || ''), 'fortgesetzt: ' + g2.getAttribute('style')); eq(z(), z0);
  await a.tick(1900); a.$('render()'); ok(!D.getElementById('hg-wz').classList.contains('hs-anim'), 'nach dem Aufbau kein Neustart durch render()'); eq(z(), z0);
  a.$("navGo('state')"); a.$('navGo(null)'); ok(D.getElementById('hg-wz').classList.contains('hs-anim') && !/--hsv/.test(D.getElementById('hg-wz').getAttribute('style') || ''), 'Rückkehr auf „Heute“: wieder von vorn'); eq(z(), z0);
  const b = await boot({now:aeThu, store:a.store()}); ok(b.w.document.getElementById('hg-wz').classList.contains('hs-anim'), 'Neustart der App am selben Tag: wieder');
  /* „Bewegung reduzieren“: nie */
  const d = await boot({now:aeFri, store:a.store()}); d.w.matchMedia = q => ({matches:/prefers-reduced-motion:\s*reduce/.test(q), media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}});
  d.$("navGo('state')"); d.$('navGo(null)'); ok(!d.w.document.getElementById('hg-wz').classList.contains('hs-anim'), 'reduzierte Bewegung: kein Effekt');
  ok(!d.w.document.querySelector('#hg-wz .hs-zc'), 'keine Hochzähl-Bilder');
  [a, b, d].forEach(x => x.noErrors());
});

test('F66: Englisch: große Plätze, leere Plätze und Auswahl „Darstellung“ vollständig übersetzt; Hinweis und Neuigkeiten führen zur Darstellung', async () => {
  const a = await aeApp({on:false}); htSetz(a, {heute:{sl:200, rh:62}}); a.$("S.hg.d[iso(0)].bw = 70; for (let i = 1; i <= 7; i++) S.hg.d[iso(-i)] = {st:30, ...(S.hg.d[iso(-i)] || {}), sp:9000, im:20}; S.actual = {[todayIdx()]:{sec:3600, tss:50}}; save()");
  a.$("vzRows = () => ({today:iso(0), rows:Array.from({length:75}, (_, k) => ({day:iso(k - 60), ctl:50, atl:k <= 60 ? 62 : 40, tsb:k <= 60 ? -12 : 9, f:k > 60}))}); vzEvs = () => [{name:'Frühjahrsklassiker', date:iso(30), prio:'A'}]");
  a.w.__iMiss = new Map(); await a.en(); const D = a.w.document;
  const L = [[{k:'fk', f:'k', g:4}, {k:'be', f:'e', g:4}, {k:'tz', f:'b', g:4}], [{k:'hv', f:'v', g:4, t:28}, {k:'rh', f:'v', g:2, t:7}, {k:'sl', f:'b', g:2}, {k:'sp', f:'b', g:2}, {k:'it', f:'b', g:2}],
    [{k:'ctl', f:'v', g:2, t:28}, {k:'tsb', f:'v', g:2, t:7}, {k:'ctl', f:'s'}, {k:'bb', f:'s'}, {k:'sl', f:'s'}, {k:'st', f:'s'}, 'tz', {k:'wo', f:'z'}, {k:'sl', f:'z'}]];
  for (const W of L) { a.$(`hsSave({wg:${JSON.stringify(W)}}); hsEdit = false; navGo(null)`); await a.tick(30);
    ok(!/Prognose|Ermüdung|Bereitschaft|Trainingszeit|Wochen|Tage\b|gefahren|geplant|üblich|Normalbereich|nicht verbunden|zu wenige/.test(hsTTx(D.getElementById('fx-hswg'))), 'englisch: ' + hsTTx(D.getElementById('fx-hswg')).slice(0, 300)); }
  a.$('delete S.hgOk; vzRows = () => null; save()'); a.$(`hsSave({wg:${JSON.stringify(L[0].concat(L[1][0]))}}); navGo(null)`); await a.tick(30);
  hsTEdit(a); for (let i = 0; i < 4; i++) { a.w.hsWgAuf(i); await a.tick(20); }
  a.$("hsSave({wg:[{k:'hv', f:'v', g:2, t:7}, 'kg', 'bb', 'rh', 'ctl', 'tsb']})"); hsTEdit(a); for (let i = 0; i < 6; i++) { a.w.hsWgAuf(i); await a.tick(20); }
  ok(!/Darstellung|Zeitraum|Belegt|Einheiten|klein|mittel|groß|Zahl|Kein Ring/.test(hsTTx(D.getElementById('fx-hswgw'))), 'Editor englisch: ' + hsTTx(D.getElementById('fx-hswgw')).slice(0, 300));
  eq([...a.w.__iMiss.keys()], [], 'englisch vollständig');
  const t = a.$("DYK.find(x => x[0] === 'hswg')"); ok(t && t[3] === 'hsDykDar()', 'Hinweis „Wusstest du schon?“'); ok(a.w.trText(t[1]) !== t[1] && a.w.trText(t[2]) !== t[2] && !/[äöüß„]/.test(a.w.trText(t[1])), 'Hinweis englisch');
  ok(a.$("WN_DATA['260'] && WN_DATA['260'].some(x => x.go === 'fn:hsDykDar' && x.en)"), 'Neuigkeiten mit Sprungziel und Englisch');
  a.w.setLang('de'); a.page('settings'); a.w.hsDykDar(); await a.tick(150); eq(a.$('pg'), null, 'auf Heute'); eq(a.$('hsEdit'), true, 'Startseite anpassen offen');
  ok(a.$("!!document.activeElement && document.activeElement.classList.contains('hs-chip') && !!document.activeElement.closest('#fx-hswgd') && document.activeElement.getAttribute('aria-pressed') === 'true'"), 'Fokus auf der gewählten Darstellung des ersten Platzes');
  a.noErrors();
});

test('F66: 375 pt, hell und dunkel, gemischte Größen: Raster mit 4 Spalten, nichts ragt heraus, Tippflächen', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("vzRows = () => ({today:iso(0), rows:Array.from({length:75}, (_, k) => ({day:iso(k - 60), ctl:50, atl:60, tsb:-10, f:k > 60}))})");
  a.$("hsSave({wg:['sl', {k:'hv', f:'v', g:2, t:28}, 'rh', {k:'fk', f:'k', g:4}, {k:'tz', f:'b', g:2}, 'wo', 'tsb']})"); a.f.style.width = '375px'; await a.tick(30);
  for (const th of ['light', 'dark']) {
    a.$(`S.theme = '${th}'; document.documentElement.dataset.theme = '${th}'; hsEdit = false; navGo(null)`); await a.tick(30); const D = a.w.document, g = D.getElementById('hg-wz');
    ok(g.classList.contains('hs-gx'), 'Raster für gemischte Größen'); const B = [...g.querySelectorAll(':scope > .hs-wp')]; eq(B.length, 7);
    const br = b => b.getBoundingClientRect(), W0 = br(g).width; B.forEach(b => { const r = br(b); ok(r.height >= 44 && r.width >= 44 && r.right <= 375.5, `Tippfläche ${b.className}: ${Math.round(r.width)}×${Math.round(r.height)}`);
      b.querySelectorAll('svg').forEach(s => ok(br(s).right <= r.right + .5 && br(s).left >= r.left - .5, 'Grafik im Platz')); });
    B.filter(b => b.classList.contains('hs-g4')).forEach(b => ok(br(b).width > W0 * .9, 'groß: ganze Breite'));
    B.filter(b => b.classList.contains('hs-g2')).forEach(b => ok(br(b).width > W0 * .4 && br(b).width < W0 * .6, 'mittel: halbe Breite'));
    ok(D.documentElement.scrollWidth <= 375, 'keine waagrechte Verschiebung: ' + D.documentElement.scrollWidth);
  }
  a.noErrors();
});

/* ---------- F66 Korrekturrunde 1 ---------- */
test('F66: Wertwechsel mit Tausch bleibt in 12 Einheiten, Rückstufung ohne Dubletten', async () => {
  const a = await aeApp(); a.$("hsSave({wg:[{k:'hv', f:'v', g:4, t:28}, {k:'rh', f:'v', g:2, t:28}, 'wo', 'tsb', 'ctl', 'ev', 'ftp', 'vo']})"); eq(hsTSum(a), 12);
  /* Platz 1 (HFV groß) wird Ruhepuls: Tausch mit Platz 2 wäre 14 Einheiten – rückgestuft auf eine passende Form, Summe bleibt 12, nichts verschwindet */
  a.w.hsWgSet(0, 'rh'); const w = a.$('hsWgO()'); ok(hsTSum(a) <= 12, 'Summe: ' + hsTSum(a)); eq(w.length, 8, 'kein Platz abgeschnitten');
  eq(new Set(w.map(o => o.k + o.f)).size, w.length, 'keine Dublette: ' + JSON.stringify(w)); eq(w[0].k, 'rh');
  eq(a.$('JSON.stringify(hsSt().wg)'), a.$('JSON.stringify(S.hs.wg)'), 'gespeichert wie gelesen (hsSt schneidet nichts ab)');
  /* Rückstufung erkennt die Dublette der kleineren Form: Trainingszeit · Zahl steht schon da, voller Platz wechselt zu Trainingszeit */
  a.$("hsSave({wg:[{k:'fk', f:'k', g:4}, {k:'hv', f:'v', g:4, t:28}, {k:'tz', f:'z', g:1}, 'wo', 'tsb', 'ctl']})"); eq(hsTSum(a), 12);
  a.w.hsWgSet(1, 'tz'); const v = a.$('hsWgO()'); ok(hsTSum(a) <= 12); eq(new Set(v.map(o => o.k + o.f)).size, v.length, 'keine Dublette: ' + JSON.stringify(v)); eq(v.length, 6);
  /* passt gar nichts: abgelehnt mit Hinweis */
  a.$("hsSave({wg:[{k:'fk', f:'k', g:4}, {k:'hv', f:'v', g:4, t:28}, {k:'rh', f:'v', g:4, t:28}]})"); const vor = a.$('JSON.stringify(S.hs.wg)'); hsTEdit(a);
  a.w.hsWgSet(2, 'be'); ok(a.$('JSON.stringify(hsWgO().map(o => o.k))').includes('be'), 'groß gegen groß passt'); a.$(`S.hs.wg = ${vor}; save()`);
  a.noErrors();
});

test('F66: Trainingszeit-Umriss ist der aktuelle Plan; erledigte Einheit an einem vorher freien Tag zählt mit ihrer Zeit', async () => {
  const a = await aeApp(); const t = a.$('todayIdx()'); ok(t >= 2, 'Testtag');
  /* Tag 0: ursprünglich 90 Min., jetzt entlastet auf 40 (orig); Tag 1: vorher frei, jetzt 50 Min. (verschoben) und erledigt */
  a.$(`S.plan[0] = {...D('base', 'Grundlage Z2', 40, 56, 70, '90 U/min', 'x', 'y'), adapted:true, orig:{...D('base', 'Grundlage Z2', 90, 56, 70, '90 U/min', 'x', 'y')}}; S.plan[1] = {...D('base', 'Grundlage Z2', 50, 56, 70, '90 U/min', 'x', 'y')}; S.done = {1:true}; S.actual = {}; save()`);
  const z = a.$('hsTz()'); eq(z.plan[0], 40, 'Umriss: aktuell geplante 40 Min., nicht die ursprünglichen 90'); eq(z.tage[1], 50, 'erledigt an vorher freiem Tag: 50, nicht 0'); eq(z.sum, 50);
  const w = hsTGr(a, {k:'tz', f:'b', g:4}); eq(hsTZl(w), '0:50 Std.');
  a.noErrors();
});

test('F66: Verlauf 28 Tage behält den genauen Grund (ohne Schlaf, zu wenige Werte); „heute kein Wert“ nur, wenn nur heute fehlt', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$('S.hg.d[iso(0)] = {sl:480, hv:60, rx:1}; save()');
  let w = hsTGr(a, {k:'rh', f:'v', g:4, t:28}); eq(hsTZl(w), '–'); ok(/ohne Schlaf/.test(w.textContent) && !/heute kein Wert/.test(w.textContent), hsTTx(w));
  a.$("hsSave({wg:['rh', 'wo']})"); eq(hsTR(a, 'rh').zus, 'ohne Schlaf', 'gleicher Grund wie klein');
  /* HFV heute da, aber nur 3 Nächte in 7 Tagen: „zu wenige Werte“, nicht „heute kein Wert“ */
  htSetz(a); a.$('[1, 2, 3, 4].forEach(i => delete S.hg.d[iso(-i)].hv); save()'); w = hsTGr(a, {k:'hv', f:'v', g:4, t:28}); ok(/zu wenige Werte/.test(w.textContent) && !/heute kein Wert/.test(w.textContent), hsTTx(w));
  /* nur heute fehlt (Ruhepuls ohne Grund): „heute kein Wert“ */
  htSetz(a); a.$('delete S.hg.d[iso(0)].rh; save()'); w = hsTGr(a, {k:'rh', f:'v', g:4, t:28}); ok(/heute kein Wert/.test(w.textContent), hsTTx(w)); ok(w.querySelector('path.hs-gl'), 'Linie bleibt');
  ok(/vor 27 Tagen/.test(w.querySelector('.sr-only').textContent), 'Satz zum Verlauf für Vorleseprogramme');
  a.noErrors();
});
