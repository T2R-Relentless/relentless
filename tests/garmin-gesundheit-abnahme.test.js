/* F55, Abnahme gegen die Pflichtliste (claude/plan-garmin-gesundheit.md) und die Fachregeln: Kartentexte je Grund auf Deutsch und
   Englisch, höchstens ein Vorschlag pro Tag mit Rückgängig, kein Abruf ohne Zustimmung und ohne bestätigte Garmin-Bedingungen (echter
   Weg über fetch), Automatik unberührt auch mit Handzeichen und KI-Zustimmung, Vermittler und App zusammen, Lücken, Zeitumstellung.
   Nutzt die Helfer aus garmin-gesundheit.test.js (ht…), auto-entlastung.test.js (ae…) und coach-ki.test.js (ck…). */
R.file = 'garmin-gesundheit-abnahme';
const haKarte = a => { a.$('navGo(null)'); const D = a.w.document, t = id => { const e = D.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }; return {kopf:t('hg-stufe'), satz:t('hg-satz'), alles:t('fx-hgk')}; };
const haStand = a => a.$('JSON.stringify([S.plan, S.p.subs || [], S.coach, S.done])');
const haZur = (a, s) => a.$(`(() => { const z = ${s}; S.plan = z[0]; S.p.subs = z[1]; S.coach = z[2]; S.done = z[3]; })()`);
const HA_W = {sl:['dein Schlaf', {heute:HT_SLD}], hv:['deine HFV', {w:HT_HVD}], rh:['dein Ruhepuls', {heute:HT_RH}]};
const HA_MUEDE = "S.plan[3].feel = 'tired'", HA_PLATT = "S.plan[3].feel = 'heavy'", HA_FIT = 'S.coach.fit = iso(0)', HA_EVENT = "S.p.subs = [{id:'k1', name:'K', date:iso(0), prio:'B'}]";
/* [Name, Garmin-Werte, Lage, Überschrift, Satz] wörtlich nach den Fachregeln, Abschnitt „Texte“ */
const HA_FAELLE = [
  ['Bereit', {}, '', 'Bereit', 'Deine Werte der Nacht sind unauffällig, der Plan passt.'],
  ['Bereit, Schlaf leicht', {heute:HT_SL}, '', 'Bereit', 'Dein Schlaf war kürzer als üblich, sonst ist nichts auffällig.'],
  ['Bereit, HFV leicht', {w:HT_HVL}, '', 'Bereit', 'Deine HFV liegt im 7-Tage-Schnitt etwas unter deinem Normalbereich, sonst ist nichts auffällig.'],
  ...Object.keys(HA_W).map(k => ['Bereit, fit und ' + k, HA_W[k][1], HA_FIT, 'Bereit', `Du fühlst dich fit, aber ${HA_W[k][0]} ist heute auffällig. Achte beim Einfahren auf dein Gefühl.`]),
  ...Object.keys(HA_W).map(k => ['Eher ruhig, ' + k, HA_W[k][1], '', 'Eher ruhig', `Heute ist ${HA_W[k][0]} deutlich auffällig, geh es etwas ruhiger an.`]),
  ['Eher ruhig, müde', {}, HA_MUEDE, 'Eher ruhig', 'Du fühlst dich müde, geh es heute etwas ruhiger an.'],
  ['Eher ruhig, müde und hohe HFV', {w:{hv:70}}, HA_MUEDE, 'Eher ruhig', 'Du fühlst dich müde, geh es heute etwas ruhiger an. Hohe HFV heißt nicht automatisch erholt.'],
  ['Eher ruhig, nach Krankheit', {}, "S.plan[2].feel = 'neck'; S.coach.well = iso(0)", 'Eher ruhig', 'Du warst gerade krank, bleib heute noch locker.'],
  ['Erholung, mehrere', {w:{...HT_HVD, ...HT_RH}}, '', 'Erholung zuerst', 'Mehrere Werte der Nacht sind auffällig, heute geht Erholung vor.'],
  ['Erholung, müde und Schlaf', {heute:HT_SL}, HA_MUEDE, 'Erholung zuerst', 'Du bist müde und dein Schlaf ist auffällig, heute geht Erholung vor.'],
  ['Erholung, müde und Ruhepuls', {heute:HT_RH}, HA_MUEDE, 'Erholung zuerst', 'Du bist müde und dein Ruhepuls ist auffällig, heute geht Erholung vor.'],
  ['Erholung, müde und HFV', {w:HT_HVL}, HA_MUEDE, 'Erholung zuerst', 'Du bist müde und deine HFV ist auffällig, heute geht Erholung vor.'],
  ['Erholung, platt', {}, HA_PLATT, 'Erholung zuerst', 'Du fühlst dich platt, heute geht Erholung vor.'],
  ['Erholung, platt und hohe HFV', {w:{hv:70}}, HA_PLATT, 'Erholung zuerst', 'Du fühlst dich platt, heute geht Erholung vor. Hohe HFV heißt nicht automatisch erholt.'],
  ['Erholung, krank', {}, "S.plan[3].feel = 'sick'", 'Erholung zuerst', 'Du hast dich krank gemeldet, heute geht Erholung vor.'],
  ['Erholung, erkältet', {}, "S.plan[2].feel = 'neck'", 'Erholung zuerst', 'Du hast dich erkältet gemeldet, heute geht Erholung vor.'],
  ['Erholung, Schmerzen', {}, 'S.coach.inj = {last:iso(-3)}', 'Erholung zuerst', 'Du hast Schmerzen gemeldet, heute geht Erholung vor.'],
  ['Nacht fehlt', {heute:{sl:null, hv:null, rh:null}}, '', 'Keine Einschätzung', 'Keine Werte von heute, deshalb keine Einschätzung.'],
  ['zu wenige Werte', {heute:{hv:null, rh:null}}, '', 'Keine Einschätzung', 'Für eine Einschätzung fehlen heute noch Werte.'],
  ['Aufbau', {n:13}, '', 'Keine Einschätzung', 'Normalbereich im Aufbau: 13 von 14 Nächten. Die letzten 7 Nächte zählen noch nicht mit.'],
  ['Wettkampftag', {w:{...HT_HVD, ...HT_RH}, heute:HT_SLD}, HA_EVENT, null, 'Eine kurze Nacht vor dem Rennen ist normal.']
];
const HA_STUFEN = ['Bereit', 'Eher ruhig', 'Erholung zuerst'];

test('Karte: Überschrift und Satz für jeden Grund wörtlich nach den Fachregeln, Krankheitsfrage, nie „gesund“', async () => {
  const a = await aeApp({on:false}), s0 = haStand(a);
  for (const [name, werte, lage, kopf, satz] of HA_FAELLE) { haZur(a, s0); htSetz(a, werte); if (lage) a.$(lage); const k = haKarte(a);
    eq(k.satz, satz, name); if (kopf) eq(k.kopf, kopf, name + ': Überschrift'); else ok(!HA_STUFEN.includes(k.kopf), name + ': keine Stufe, nur Werte (' + k.kopf + ')');
    ok(!/\bgesund\b/i.test(k.alles), name + ': kein „gesund“'); ok(a.w.document.querySelector('#fx-hgk .hg-ic svg'), name + ': Symbol, nicht nur Farbe'); }
  haZur(a, s0); htSetz(a, {w:HT_HVL, heute:{...HT_SL, ...HT_RH}}); let k = haKarte(a); ok(k.alles.includes('Deine Werte weichen heute deutlich ab: Fühlst du dich krank?'), 'Krankheitsfrage bei drei auffälligen Werten');
  htSetz(a, {heute:{rh:60}}); a.$(HA_FIT); k = haKarte(a); eq(k.kopf, 'Bereit'); eq(a.$('hgHeute().kf'), true, 'Ruhepuls +10 bei „fit“: Krankheitsfrage gilt weiter');
  haZur(a, s0); htSetz(a, {w:{...HT_HVD, ...HT_RH}, heute:HT_SLD}); a.$(HA_EVENT); ok(!/Fühlst du dich krank/.test(haKarte(a).alles), 'Wettkampftag: keine Krankheitsfrage, nur Werte'); a.noErrors();
});

test('Englisch: Karte in jedem Grund, mit Widerspruch, Krankheitsfrage, allen Vorschlägen und Zusatzsätzen vollständig übersetzt', async () => {
  const a = await aeApp({on:false}), s0 = haStand(a), de = {};
  for (const [name, werte, lage] of HA_FAELLE) { haZur(a, s0); htSetz(a, werte); if (lage) a.$(lage); de[name] = haKarte(a); }
  a.w.__iMiss = new Map(); await a.en();
  for (const [name, werte, lage] of HA_FAELLE) { haZur(a, s0); htSetz(a, werte); if (lage) a.$(lage); const k = haKarte(a);
    ok(k.satz && k.satz !== de[name].satz, name + ': Satz übersetzt (' + k.satz + ')'); ok(k.kopf && k.kopf !== de[name].kopf, name + ': Überschrift übersetzt (' + k.kopf + ')');
    ok(!/[äöüß]|\b(Schlaf|Ruhepuls|heute|Nachtwerte|Erholung|deine?)\b/.test(k.alles), name + ': kein deutscher Rest: ' + k.alles); }
  /* Widerspruch mit jeder Regel, die „locker“ sagt */
  haZur(a, s0); const G = [...new Set(Object.values(a.$('HG_GEGEN'))), 'eine andere Regel rät heute zur Ruhe']; a.$('window.__g = hgGegen');
  for (const g of G) for (const w of [{}, {heute:HT_SL}]) { htSetz(a, w); a.$(`hgGegen = () => ${JSON.stringify(g)}`); const k = haKarte(a); ok(!k.satz.includes(g) && !/[äöüß]/.test(k.satz + k.kopf), 'Widerspruch übersetzt: ' + g + ' → ' + k.satz); }
  a.$('hgGegen = window.__g');
  /* Krankheitsfrage, Vorschläge je Zeile der Tabelle, Zusatzsätze, Meldungen */
  htSetz(a, {w:HT_HVL, heute:{...HT_SL, ...HT_RH}}); ok(/\?/.test(haKarte(a).alles) && !/Fühlst du dich krank/.test(haKarte(a).alles), 'Krankheitsfrage');
  const x0 = a.$('JSON.stringify(S.plan[3])'), knopf = () => { haKarte(a); return [...a.w.document.querySelectorAll('#fx-hgk button:not(.hg-kopf):not(#hg-wz)')].map(b => b.innerText.trim()).filter(t => !/\?|^No$|^Yes/.test(t)); }, base = m => `D('base', 'Grundlage Z2', ${m}, 56, 70, '90 U/min', 'x', 'y')`;
  htSetz(a, {w:{...HT_HVD, ...HT_RH}}); let kn = knopf(); eq(kn.length, 2, 'locker statt hart: ' + kn); a.$(`S.plan[3] = ${base(90)}`); eq(knopf().length, 2, 'etwas kürzer'); a.$('S.plan[3] = {...REC}'); eq(knopf().length, 0); ok(haKarte(a).alles.length > 0);
  a.$(`S.plan[3] = ${x0.replace('"t":"sst"', '"t":"test"')}`); eq(knopf().length, 2, 'Fitness-Check verschieben'); htSetz(a, {w:HT_HVD}); a.$(`S.plan[3] = ${base(60)}`); eq(knopf().length, 0, 'nur Text „wirklich locker“');
  a.$(`S.plan[3] = ${x0}`); eq(knopf().length, 2, 'etwas leichter'); [...a.w.document.querySelectorAll('#fx-hgk button')].forEach(b => ok(!/[äöüß]|Heute|Plan so lassen/.test(b.innerText), 'Knopf übersetzt: ' + b.innerText));
  a.w.hgTake('light'); haKarte(a); a.w.hgTake('light'); haKarte(a); /* „Übernommen“ und „nicht mehr aktuell“ */
  eq([...a.w.__iMiss.keys()], [], 'keine fehlende Übersetzung'); a.noErrors();
});

test('Vorschlag: höchstens einer pro Tag (auch wenn die Werte schlechter werden, der Coach oder die Automatik heute schon geändert hat), am nächsten Tag wieder, nie härter oder länger', async () => {
  const sst = AE_SST, last = x => a => a.$(`(() => { const x = ${x}; return [x.m, x.iv ? x.iv.reps * x.iv.work : 0, (x.hi || 0)]; })()`);
  /* angenommen, dann werden die Werte schlechter: kein zweiter Vorschlag */
  const a = await aeApp({on:false}); htSetz(a, {w:HT_HVD}); haKarte(a); eq(htKn(a), ['Heute etwas leichter', 'Plan so lassen']); const v0 = last('S.plan[3]')(a); a.w.hgTake('light'); const v1 = last('S.plan[3]')(a);
  ok(v1[0] <= v0[0] && v1[1] < v0[1] && v1[2] <= v0[2], 'leichter: nie länger, nie härter ' + JSON.stringify([v0, v1])); a.$('S.hg.d[iso(0)].rh = 62; S.hg.d[iso(0)].sl = 250'); const k = haKarte(a); eq(k.kopf, 'Erholung zuerst', 'Stufe folgt den Werten'); eq(htKn(a).filter(t => !/Ja, Befinden|^Nein$/.test(t)), [], 'aber kein zweiter Vorschlag');
  const p1 = a.$('JSON.stringify(S.plan)'); ['light', 'easy', 'kurz', 'mvtest'].forEach(kn => a.w.hgTake(kn)); eq(a.$('JSON.stringify(S.plan)'), p1, 'weitere Tipps ändern nichts');
  /* „Plan so lassen“, dann schlechtere Werte: bleibt dabei */
  const b = await aeApp({on:false}); htSetz(b, {w:HT_HVD}); haKarte(b); const p0 = b.$('JSON.stringify(S.plan)'); b.w.hgTake('keep'); b.$('S.hg.d[iso(0)].rh = 62'); eq(haKarte(b).kopf, 'Erholung zuerst'); eq(htKn(b).filter(t => !/Ja, Befinden|^Nein$/.test(t)), [], 'nach „Plan so lassen“ heute kein neuer Vorschlag'); b.w.hgTake('easy'); eq(b.$('JSON.stringify(S.plan)'), p0);
  /* am nächsten Tag wieder ein Vorschlag */
  b.setNow(aeFri); b.$(`S.hg.d[iso(0)] = {sl:480, hv:50, rh:50}; S.plan[4] = ${sst}; save()`); eq(haKarte(b).kopf, 'Eher ruhig'); eq(htKn(b), ['Heute etwas leichter', 'Plan so lassen'], 'Freitag: neuer Tag, neuer Vorschlag'); eq(b.$('JSON.stringify(S.plan[3])'), JSON.parse(p0)[3] && JSON.stringify(JSON.parse(p0)[3]), 'Donnerstag unberührt');
  /* der Coach hat heute schon etwas geändert */
  const c = await aeApp({on:false}); htSetz(c, {w:HT_HVD}); c.$("S.coach.act = {d:iso(0), r:'R7', k:'easy'}"); haKarte(c); eq(htKn(c), [], 'Coach-Änderung von heute: kein Garmin-Vorschlag'); const pc = c.$('JSON.stringify(S.plan)'); c.w.hgTake('light'); eq(c.$('JSON.stringify(S.plan)'), pc, 'und kein Tipp wirkt');
  c.$("S.coach.act = {d:iso(-1), r:'R7', k:'easy'}"); haKarte(c); eq(htKn(c).length, 2, 'Änderung von gestern sperrt nicht');
  /* die Automatik hat heute schon entlastet */
  const d = await aeApp(); d.$("S.p.extra = {q:{day:iso(-1), id:'q', n:'Fahrt'}}"); htSetz(d, {w:{...HT_HVD, ...HT_RH}}); eq(d.$('aeRun()'), true, 'R7 entlastet automatisch'); const pd = d.$('JSON.stringify(S.plan)'); eq(haKarte(d).kopf, 'Erholung zuerst'); eq(htKn(d), [], 'kein Vorschlag neben der automatischen Entlastung');
  ['light', 'easy', 'kurz'].forEach(kn => d.w.hgTake(kn)); eq(d.$('JSON.stringify(S.plan)'), pd, 'Plan nur einmal geändert');
  /* locker statt hart und etwas kürzer: nie mehr */
  const e = await aeApp({on:false}); htSetz(e, {w:{...HT_HVD, ...HT_RH}}); haKarte(e); const e0 = last('S.plan[3]')(e); e.w.hgTake('easy'); const e1 = last('S.plan[3]')(e); ok(e1[0] <= e0[0] && e1[1] === 0 && e1[2] < e0[2] && !e.$('HARD.includes(S.plan[3].t)'), 'locker statt hart ' + JSON.stringify([e0, e1]));
  const f = await aeApp({on:false}); htSetz(f, {w:{...HT_HVD, ...HT_RH}}); f.$("S.plan[3] = D('base', 'Grundlage Z2', 120, 56, 70, '90 U/min', 'x', 'y')"); haKarte(f); eq(htKn(f), ['Etwas kürzer', 'Plan so lassen']); f.w.hgTake('kurz'); ok(f.$('S.plan[3].m') < 120 && f.$('S.plan[3].hi') <= 70 && f.$('S.plan[3].orig.m') === 120, 'etwas kürzer');
  [a, b, c, d, e, f].forEach(q => q.noErrors());
});

test('Vorschlag: Rückgängig stellt den Plan genau wieder her, Werte und Zustimmung bleiben', async () => {
  const a = await aeApp({on:false}); htSetz(a, {w:HT_HVD}); a.$('save()'); haKarte(a); const plan0 = a.$('JSON.stringify(S.plan)'), hg0 = stable(a.$('S.hg.d'));
  a.w.hgTake('light'); ok(a.$('JSON.stringify(S.plan)') !== plan0, 'Plan geändert'); ok(a.$('!!bkUndo') && /Werten der Nacht/.test(a.$('bkUndo.why')), 'Schnappschuss nennt die Nachtwerte: ' + a.$('bkUndo && bkUndo.why')); ok(/Rückgängig/.test(a.$('bkUndoBar()')), 'Leiste „Rückgängig“');
  const k = a.$('bkUndo.k'), bkGet = a.$('bkGet'); for (let i = 0; i < 150 && !(await bkGet(k)); i++) await a.tick(20); ok(await bkGet(k), 'Schnappschuss abgelegt');
  a.$('window.__bw = bkWriteRaw; window.__wr = null; bkWriteRaw = r => { window.__wr = r; throw new Error("Test: kein Neuladen"); }; bkPre = async () => {}; elog = () => {}'); await a.w.bkRestore(k); ok(a.$('!!__wr'), 'Wiederherstellen schreibt');
  a.$('__bw(__wr)'); const b = await boot({now:aeThu, store:a.store()}); eq(b.$('JSON.stringify(S.plan)'), plan0, 'Plan exakt wie vor dem Tipp'); eq(stable(b.$('S.hg.d')), hg0, 'Nachtwerte bleiben'); eq(b.$('S.hgOk.v'), 1, 'Zustimmung bleibt'); eq(b.$('S.plan[3].coSrc'), undefined);
  ok(b.$('hgHeute().st') === 'ruhig', 'Einschätzung steht weiter'); try { await a.$('bkDel')(k); } catch (e) { /* schon weg */ } b.noErrors();
});

test('Vorschlag: nach Rückgängig behauptet die Karte nicht mehr „Übernommen“', async () => {
  const a = await aeApp({on:false}); htSetz(a, {w:HT_HVD}); a.$('save()'); haKarte(a); a.w.hgTake('light'); ok(/Übernommen\. Rückgängig geht über die Leiste unten\./.test(haKarte(a).alles), 'nach dem Tipp steht „Übernommen“');
  const k = a.$('bkUndo.k'), bkGet = a.$('bkGet'); for (let i = 0; i < 150 && !(await bkGet(k)); i++) await a.tick(20);
  a.$('window.__bw = bkWriteRaw; window.__wr = null; bkWriteRaw = r => { window.__wr = r; throw new Error("Test: kein Neuladen"); }; bkPre = async () => {}; elog = () => {}'); await a.w.bkRestore(k); a.$('__bw(__wr)');
  const b = await boot({now:aeThu, store:a.store()}); eq(b.$('[S.plan[3].adapted, S.plan[3].coSrc]'), [undefined, undefined], 'Plan ist zurück'); const t = haKarte(b).alles;
  ok(!/Übernommen/.test(t), 'Plan wiederhergestellt, die Karte sagt aber weiter „Übernommen“: ' + t); b.noErrors();
});

test('Vorschlag: Tapering, Aktivierung, Pendeln und Krankheit ohne Knopf; ohne Leistungsmesser gleiche Karte und gleicher Vorschlag', async () => {
  const a = await aeApp({on:false}), x0 = a.$('JSON.stringify(S.plan[3])'), kn = () => { haKarte(a); return htKn(a).filter(t => !/Ja, Befinden|^Nein$/.test(t)); };
  htSetz(a, {heute:{...HT_SL, ...HT_RH}}); eq(kn(), ['Heute locker statt hart', 'Plan so lassen']);
  a.$('window.__ph = phases; phases = p => window.__ph(p).map(q => ({...q, key:"taper"}))'); eq(haKarte(a).kopf, 'Erholung zuerst', 'Tapering: Schlaf und Ruhepuls zählen weiter'); eq(kn(), [], 'Tapering: nur Text'); a.$('phases = window.__ph');
  a.$("S.plan[3].n = 'Aktivierung vor dem Event'"); eq(kn(), [], 'Aktivierung: nur Text'); a.$(`S.plan[3] = ${x0}`);
  a.$("S.plan[3] = {...D('base', 'Pendeln', 40, 56, 70, '90 U/min', 'x', 'y'), t:'com'}"); eq(kn(), []); ok(haKarte(a).alles.includes('Auslassen ist in Ordnung.'), 'Pendeln: nur Text'); a.$(`S.plan[3] = ${x0}`);
  a.$("S.plan[3].feel = 'sick'"); eq(haKarte(a).satz, 'Du hast dich krank gemeldet, heute geht Erholung vor.'); eq(kn(), [], 'krank: kein Vorschlag aus den Nachtwerten'); a.$(`S.plan[3] = ${x0}`); eq(kn().length, 2);
  const mit = haKarte(a); a.$('S.p.noPwr = true; if (S.d) S.d.noPwr = true; save()'); eq(a.$('noPwr()'), true, 'ohne Leistungsmesser'); const ohne = haKarte(a); eq([ohne.kopf, ohne.satz], [mit.kopf, mit.satz], 'gleiche Einschätzung'); eq(kn(), ['Heute locker statt hart', 'Plan so lassen']);
  a.w.hgTake('easy'); eq(a.$('[S.plan[3].coSrc, S.plan[3].adapted, HARD.includes(S.plan[3].t)]'), [1, true, false], 'Vorschlag wirkt auch ohne Leistungsmesser'); a.noErrors();
});

/* echter Weg gmWeb → fetch('/api/garmin'); jede Anfrage wird mitgeschrieben */
const haFetch = async o => { const a = await aeApp({on:false}); a.$(`localStorage.setItem('relentless.garmin.key', 'K1'); gmWebOk = true; S.gm = {mode:'web', ok:true, last:new Date().toISOString()}; window.__f = [];
  window.fetch = async (u, q) => { __f.push([String(u), q && q.body ? JSON.parse(q.body).action : null]); return new Response(JSON.stringify(${htNacht(HT)})); }; ${o || ''}; save()`); return a; };
test('Kein Abruf ohne Zustimmung und ohne bestätigte Garmin-Bedingungen: keine einzige Anfrage an den Vermittler, weder Werte noch Fahrten', async () => {
  const still = async (a, was) => { await a.tick(60); eq(a.$('__f'), [], was); };
  /* Bedingungen bestätigt, aber keine Zustimmung zu den Nachtwerten */
  const a = await haFetch('S.gmBed = {at:1, v:1}'); eq(await a.w.hgSync(), null); eq(a.w.hgAuto(0), false); try { a.w.hgHolen(); } catch (e) { /* Knopf gibt es ohne Zustimmung nicht */ } a.$("navGo('state')"); a.$("goPg('shg')"); a.$('navGo(null)');
  a.w.document.dispatchEvent(new a.w.Event('visibilitychange')); await a.tick(700); eq(a.$('__f.filter(x => x[1] === "health")'), [], 'ohne S.hgOk fragt nichts nach Gesundheitswerten'); eq(a.$('S.hg'), undefined, 'und nichts wird gespeichert');
  /* Zustimmung da, Bedingungen nicht bestätigt (Stand vor dem Update) */
  const b = await haFetch(HT_OK); eq(b.$('gmBedOk()'), false); eq(await b.w.hgSync(), null); eq(b.w.hgAuto(0), false); try { b.w.hgHolen(); } catch (e) { elog(e); } await still(b, 'Nachtwerte: keine Anfrage');
  await b.w.gmSync('man'); await still(b, 'Fahrten-Abgleich von Hand: keine Anfrage'); eq(b.$('gmMsg && gmMsg.code'), 'bed'); b.$('window.__t = setTimeout; setTimeout = (f, ms) => window.__t(f, 0); try { gmAuto(true); } finally { setTimeout = window.__t; }'); await still(b, 'automatischer Abgleich: keine Anfrage');
  for (const [f, t] of [['gmWeb', 'health'], ['gmWeb', 'list_activities'], ['gmWeb', 'get_activity_recording'], ['gmWeb', 'check_connection'], ['gmCall', 'health'], ['gmCall', 'list_activities'], ['gmCall', 'get_activity_recording']]) { let c = null; try { await b.$(f)(t, {}); } catch (e) { c = e.code; } eq(c, 'bed', f + ' ' + t); }
  await still(b, 'kein Weg zu Garmin offen'); b.w.document.dispatchEvent(new b.w.Event('visibilitychange')); await b.tick(700); eq(b.$('__f'), [], 'auch nicht beim Zurückkehren in die App');
  for (const v of ['{at:1, v:2}', '"ja"', 'true', '{v:"1"}', '[]', 'null']) { b.$('S.gmBed = ' + v); eq(await b.w.hgSync(), null, 'keine gültige Bestätigung: ' + v); let c = null; try { await b.w.gmCall('list_activities', {}); } catch (e) { c = e.code; } eq(c, 'bed', v); } await still(b, 'unbekannte Bestätigung zählt nicht');
  /* beides da: genau eine Anfrage mit Aktion health */
  b.$('S.gmBed = {at:1, v:1}'); eq((await b.w.hgSync()).ok, true); eq(b.$('__f'), [['/api/garmin', 'health']], 'erst jetzt, genau einmal'); eq(b.$('S.hg.d[iso(0)]'), {sl:480, hv:60, rh:50});
  /* Widerruf und Trennen schließen den Weg wieder */
  b.$('__f = []'); b.w.hgWiderruf(); eq(await b.w.hgSync(), null); eq(b.w.hgAuto(0), false); await still(b, 'nach Widerruf'); b.$(HT_OK); b.w.gmWipe(); eq(await b.w.hgSync(), null); let c = null; try { await b.w.gmCall('list_activities', {}); } catch (e) { c = e.code; } eq(c, 'bed', 'nach dem Trennen'); await still(b, 'nach dem Trennen');
  a.noErrors(); b.noErrors();
});

test('Automatik (aeRun): gleich ohne, mit normalen und mit extremen Garmin-Werten, auch mit Überlastungszeichen aus Handwerten, KI-Zustimmung, angenommenem Vorschlag und beantworteter Frage; S.hg bleibt unberührt', async () => {
  const tief = "vzRows = () => ({rows:Array.from({length:70}, (_, k) => ({day:iso(k - 60), ctl:60, atl:95, tsb:-35}))}); S.p.exe = {'0-0':{x:{t:'thr'}, verdict:'under', at:Date.now() - 864e5, a:{day:iso(-1)}, msgs:[], acts:[]}}";
  const hand = 'S.mo = {}; for (let k = 8; k <= 20; k++) S.mo[iso(-k)] = {hr:50}; for (let k = 1; k <= 4; k++) S.mo[iso(-k)] = {hr:58, sleep:"bad"}; save()';
  const F = {Handzeichen:a => a.$(hand), 'Handzeichen und Formtief':a => a.$(hand + '; ' + tief), R4b:a => aeMo(a), R6:a => a.$(tief), R7:a => a.$("S.p.extra = {q:{day:iso(-1), id:'q', n:'Fahrt'}}"), VL4:a => a.$('S.coach.inj = {last:iso(-3), ok:iso(0)}')};
  const X = {ohne:null, normal:{}, extrem:{w:{sl:130, hv:5, rh:119}, heute:{st:100, bx:5, bn:1}}}, zus = "S.hgKi = {at:1, v:1}; S.coach.team = 'x'; S.hg.act = {d:iso(0), k:'keep'}; S.hg.kq = iso(0); S.hg.fa = 80";
  for (const f of Object.keys(F)) { const E = {}, Z = {}; for (const x of Object.keys(X)) { const a = await aeApp(); F[f](a); if (X[x]) { htSetz(a, X[x]); a.$(zus); }
      const hg = a.$('JSON.stringify(S.hg || null)'), zeichen = a.$('hgOhne(() => JSON.stringify(ovlSignals()))'), lief = a.$('aeRun()'); eq(a.$('aeRun()'), false, f + '/' + x + ': zweiter Lauf ändert nichts'); eq(a.$('JSON.stringify(S.hg || null)'), hg, f + '/' + x + ': aeRun schreibt nichts in S.hg');
      const c = a.$('JSON.parse(JSON.stringify(S.coach))'); delete c.team; E[x] = JSON.stringify([lief, zeichen, a.$('[S.plan, S.ae, S.log, S.done]'), c]); Z[x] = [lief, JSON.parse(zeichen).length]; a.noErrors(); }
    ok(E.normal === E.ohne, f + ': normal gleich ohne ' + JSON.stringify(Z)); ok(E.extrem === E.ohne, f + ': extrem gleich ohne ' + JSON.stringify(Z));
    if (/^(R|VL)/.test(f)) eq(Z.ohne[0], true, f + ' greift'); if (/Handzeichen/.test(f)) ok(Z.ohne[1] >= 1, f + ': Zeichen aus Handwerten vorhanden'); }
});

test('Vermittler und App zusammen: Garmins Rohantwort bis zur Einschätzung; Teilausfall, alles leer, null und 204 ohne Fehler und ohne Nullwerte', async () => {
  const L = await htLib(), a = await htNetz(HT_OK), N = Array.from({length:40}, (_, i) => htPlus(HT, -i));
  const roh = {tage:{data:N.map(d => ({calendarDate:d, uuid:'GEHEIM', heartRate:{restingValue:50, minValue:44, maxValue:160}, stress:{avgLevel:30}, bodyBattery:{minValue:20, maxValue:90}, movement:{steps:{value:9000}}}))},
    schlaf:N.map((d, i) => ({calendarDate:d, sleepTimeSeconds:28800, userNote:'privat', sleepEndTimestampLocal:i % 2 ? String(Date.parse(d + 'T06:30:00Z')) : d + 'T06:30:00.0'})), hfv:{hrvSummaries:N.map(d => ({calendarDate:d, lastNightAvg:60, weeklyAvg:99, status:'LOW'}))}};
  const garmin = aus => async w => /dailysummaries/.test(w) ? {status:200, body:roh.tage} : /sleep/.test(w) ? {status:200, body:roh.schlaf} : /hrv/.test(w) ? (aus ? {status:500} : {status:200, body:roh.hfv}) : {status:204, body:null};
  let j = await L.ggAbruf(garmin(false), '2026-08-15', HT); ok(!/GEHEIM|privat|LOW|uuid|userNote|weeklyAvg|status|"v":99/.test(JSON.stringify(j)), 'der Vermittler gibt nur Datum und Zahlen weiter: ' + JSON.stringify(j).slice(0, 300)); a.w.__j = JSON.stringify(j); a.$('__antw = () => JSON.parse(__j)');
  eq((await a.w.hgSync()).ok, true); eq(a.$('Object.keys(S.hg.d).length'), 40); eq(stable(a.$('S.hg.d[iso(0)]')), stable({sl:480, hv:60, rh:50, st:30, bx:90, bn:20, sp:9000}), 'ms und ISO landen am Aufwachtag'); eq(stable(a.$('S.hg.d[iso(-1)]')), stable(a.$('S.hg.d[iso(0)]')));
  eq(a.$('(() => { const r = hgHeute(); return [r.st, r.g, r.w.sl.n, r.w.hv.n, r.w.rh.n]; })()'), ['bereit', 'ok', 30, 30, 30], 'Einschätzung aus der Rohantwort'); ok(/Bereit/.test(htK(a)), 'Karte steht');
  const leer = await L.ggAbruf(async () => ({status:204, body:null}), '2026-08-15', HT);
  /* leere Antwort überschreibt vorhandene Werte nicht */
  a.w.__j = JSON.stringify(leer); const vor = a.$('JSON.stringify(S.hg.d)'); a.setNow(aeThu + 2 * 36e5); await a.w.hgSync(); eq(a.$('JSON.stringify(S.hg.d)'), vor, 'leer löscht nichts');
  /* Teilausfall HFV: Schlaf und Ruhepuls reichen, alte HFV bleibt, Lücke gemerkt */
  const b = await htNetz(HT_OK); j = await L.ggAbruf(garmin(true), '2026-08-15', HT); eq(j.fehlt, ['hfv']); b.w.__j = JSON.stringify(j); b.$('__antw = () => JSON.parse(__j)'); eq((await b.w.hgSync()).fehlt, ['hfv']); eq(b.$('S.hg.d[iso(0)].hv'), undefined);
  eq(b.$('(() => { const r = hgHeute(); return [r.st, r.g, r.w.hv.lv]; })()'), ['bereit', 'ok', null], '2 von 3 Werten reichen'); eq(b.$('S.hg.lu'), '2026-08-15', 'HFV wird nachgeholt');
  /* alles leer (204 überall), null, leeres Objekt, leere Listen */
  for (const [n, antw] of [['204 überall', leer], ['null', null], ['leeres Objekt', {}], ['Listen null', {tage:null, schlaf:null, hfv:null, vo2:null, gewicht:null, alter:null, fehlt:null}], ['Einträge null', {tage:[null], schlaf:[null], hfv:[null], vo2:[null], gewicht:[null], alter:[null], fehlt:[]}], ['Felder null', {tage:[{d:HT, rh:null, st:null, sp:null}], schlaf:[{d:HT, s:null, e:null}], hfv:[{d:HT, v:null}], fehlt:[]}]]) {
    const c = await htNetz(HT_OK); c.w.__j = JSON.stringify(antw); c.$('__antw = () => JSON.parse(__j)'); const r = await c.w.hgSync(); if (antw === null) eq(r, {ok:false, code:'net'}, 'null statt Antwort: saubere Meldung, kein Absturz'); else eq(r.ok, true, n + ': kein Fehler ' + JSON.stringify(r)); eq(c.$('S.hg.d'), {}, n + ': keine Werte, keine Nullen'); eq(c.$('hgHeute().g'), 'nacht', n); eq(htK(c), null, n + ': keine Karte'); ok(!/"(sl|hv|rh|st|sp)":0/.test(c.store()[c.$('K')]), n + ': nie 0 gespeichert'); c.noErrors(); }
  a.noErrors(); b.noErrors();
});

test('Zeitumstellung: Schlafende als ms und ISO am Umstellungstag, Vornacht über die Umstellung, 7-Tage-Schnitt ohne Lücke oder Doppeltag', async () => {
  const a = await boot({now:aeThu});
  for (const t of ['2026-10-25', '2026-10-26', '2027-03-28', '2027-03-29']) { const ms = Date.parse(t + 'T03:30:00Z');
    [ms, String(ms), t + 'T03:30:00.0', t + 'T02:30:00.0', Date.parse(t + 'T00:10:00Z'), Date.parse(t + 'T23:50:00Z')].forEach(e => eq(a.w.hgEndeTag(e), t, 'Schlafende ' + e));
    const von = htPlus(t, -3), r = JSON.parse(JSON.stringify(a.w.hgLies({schlaf:[-1, 0].map(n => ({d:htPlus(t, n), s:27000, e:n ? htPlus(t, n) + 'T06:00:00.0' : ms})), hfv:[{d:t, v:60}], tage:[{d:t, rh:50}]}, von, t))); eq(r.d, {[htPlus(t, -1)]:{sl:450}, [t]:{sl:450, hv:60, rh:50}}, 'Einlesen ' + t);
    const st = (o, tag) => JSON.parse(JSON.stringify(a.w.hgStufe(htTage({tag, ...o}), tag))); let d = htTage({tag:t, heute:{sl:350}}); d[htPlus(t, -1)].sl = 350; eq(a.w.hgStufe(d, t).w.sl.lv, 2, t + ': Vornacht ist der Kalendertag davor'); d[htPlus(t, -1)].sl = 480; d[htPlus(t, -2)].sl = 350; eq(a.w.hgStufe(d, t).w.sl.lv, 1, t + ': vorgestern zählt nicht');
    const r7 = st({w:{hv:50}}, t); eq([r7.w.hv.ns, r7.w.hv.n, r7.w.hv.lv, r7.st], [7, 30, 2, 'ruhig'], t + ': 7 Nächte, 30 in der Basis'); eq(st({n:13}, t).g, 'aufbau'); eq(st({n:14}, t).st, 'bereit'); }
  a.noErrors();
});
