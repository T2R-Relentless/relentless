/* F64: Suche auf „Mehr“ (src/js/20a-suche.js). Stichproben DE/EN treffen das richtige Ziel, jeder Indexeintrag springt
   fehlerfrei an ein vorhandenes Ziel, Tippen ohne render(), Suchtext bleibt im Arbeitsspeicher (kein Speicher, keine Statistik,
   kein Fehlerprotokoll, kein Netz), unter 18 ohne Gewichts- und Mengenthemen, Vollständigkeit gegenüber „Wusstest du schon?“. */
R.file = 'suche';
const SR_NOW = at(2026, 11, 18); /* Plan läuft schon (hasStarted), Mittwoch */
const srRide = (id, day) => ({id, n:'Runde ' + id, day, ts:day + 'T08:00:00.000Z', km:40, sec:5400, hm:300, tss:55});
/* A: Event-Plan mit Coach. B: viel eingeschaltet (KI-Coach, Garmin, Wetter, dunkel, Saison, Fahrten). */
async function srApp(kind = 'A', d = {}){
  const a = await boot({now:SR_NOW});
  makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10', ...d}, kind === 'B' ? [{name:'Vorbereitungsrennen', date:'2027-05-02', prio:'B'}] : []);
  if (kind === 'A') a.$("S.coach = {on:true, name:'Alex'}; save()");
  if (kind === 'B') a.$(`S.coach = {on:true, name:'Alex', ton:'kumpel', kiOn:true, wuKi:true, team:'Rot-Weiss-2027'}; localStorage.setItem('relentless.garmin.key', 'K-TEST'); gmWebOk = true; S.gm = {mode:'web', ok:true, ids:['1'], last:new Date().toISOString()}; S.wx = {on:true, q:'Köln'}; S.theme = 'dark';
    S.man = ${JSON.stringify(['2026-11-10', '2026-11-12', '2026-11-14', '2026-11-15', '2026-11-17', '2026-11-18'].map((d, i) => srRide('r' + i, d)))}; save()`);
  a.w.navGo('more'); return a;
}
const srKeys = (a, q) => a.$(`srFind(${JSON.stringify(q)}).map(h => h.k)`);
const srType = (a, v) => a.$(`(() => { const q = document.getElementById('sr-q'); q.focus(); q.value = ${JSON.stringify(v)}; q.dispatchEvent(new Event('input', {bubbles:true})); })()`);

test('Stichproben Deutsch: Begriff führt zum richtigen Ziel', async () => {
  const a = await srApp(), top = q => srKeys(a, q)[0];
  eq(top('ftp'), 'hk', 'ftp → FTP und Gewicht'); ok(srKeys(a, 'ftp').includes('set-wf'), 'ftp → auch Einstellung Gewicht und FTP');
  eq(top('puls'), 'hr', 'puls'); ok(srKeys(a, 'puls').includes('set-hr'), 'puls → Einstellung Puls');
  eq(top('Puls'), 'hr', 'Groß-/Kleinschreibung');
  eq(top('backup'), 'backup', 'backup (Synonym zu Sicherung)'); eq(top('sicherung'), 'backup');
  eq(top('dunkel'), 'dark', 'dunkel'); ok(srKeys(a, 'dunkel').includes('set-lang'));
  eq(top('reifen'), 'tire', 'reifen'); eq(top('druck'), 'tire', 'Wortmitte „Reifendruck“');
  const knie = srKeys(a, 'knie'); ok(knie.slice(0, 4).some(k => k === 'ex' || k === 'mob'), 'knie → Kraftübungen oder Mobilität weit oben: ' + knie);
  ok(knie.every(k => /^ex|^mob$|^seq$|^sq[kt]$/.test(k)), 'knie → nur Übungsthemen: ' + knie);
  /* F84: neue und frühere Namen */
  for (const [q, k] of [['datensicherung', 'backup'], ['export', 'exp'], ['fahrten analysieren', 'rides'], ['alltag', 'set-ali'], ['planstart', 'shift'], ['leistungsmesser', 'set-hr'], ['übungsablauf und töne', 'set-sq'], ['hilfe', 'set-lang'], ['fehlerprotokoll', 'set-lang'], ['training übertragen', 'exp'], ['mein event', 'event']]) ok(srKeys(a, q).slice(0, 3).includes(k), q + ': ' + srKeys(a, q));
  eq(top('urlaub'), 'vac'); eq(top('logbuch'), 'logbook'); ok(/^w-|^wvor$|^fuel$/.test(top('ernährung')), 'ernährung → Ernährungsthema: ' + top('ernährung')); eq(top('ernaehrung'), top('ernährung'), 'Umschreibung ae wie Umlaut');
  eq(srKeys(a, 'xyzgibtsnicht'), [], 'kein Treffer'); ok(srKeys(a, 'e').length <= 8, 'höchstens 8 Treffer'); eq(srKeys(a, '   '), []);
  ok(srKeys(a, 'garmin wochenpaket').includes('fw'), 'mehrere Wörter'); eq(srKeys(a, 'garmin xyz'), [], 'jedes Wort muss passen');
  a.noErrors();
});

test('Stichproben Englisch: Begriff führt zum richtigen Ziel, Trefferliste englisch', async () => {
  const a = await srApp(); await a.en(); a.w.navGo('more'); const top = q => srKeys(a, q)[0];
  eq(top('heart rate'), 'hr', 'heart rate'); ok(srKeys(a, 'heart rate').includes('set-hr'));
  eq(top('dark'), 'dark', 'dark'); eq(top('tire'), 'tire', 'tire'); eq(top('tyre'), 'tire', 'tyre');
  const knee = srKeys(a, 'knee'); ok(knee.slice(0, 4).some(k => k === 'ex' || k === 'mob'), 'knee: ' + knee);
  eq(top('weight'), 'hk', 'weight'); ok(srKeys(a, 'weight').includes('set-wf'));
  eq(top('backup'), 'backup'); eq(top('holiday'), 'vac'); eq(top('puls'), 'hr', 'deutsches Wort auch in der englischen App');
  srType(a, 'heart rate'); const t = a.$("document.getElementById('sr-res').innerText");
  ok(/Enter heart rate/.test(t) && !/Puls eintragen/.test(t), 'Treffer englisch: ' + t.slice(0, 200));
  eq(a.$("document.getElementById('sr-q').placeholder"), 'Search features or settings');
  eq(a.$("document.getElementById('sr-cnt').textContent"), srKeys(a, 'heart rate').length + ' results');
  srType(a, 'zzzq'); ok(/Nothing found/.test(a.$("document.getElementById('sr-res').innerText")), 'kein Treffer englisch'); eq(a.$("document.getElementById('sr-cnt').textContent"), 'No results');
  a.noErrors();
});

test('Tippen erneuert nur die Trefferliste (kein render), Fokus bleibt; Tipp auf Treffer springt zum Feld', async () => {
  const a = await srApp(); a.$('window.__rn = 0; const __r0 = render; render = function(){ window.__rn++; return __r0.apply(this, arguments); }');
  a.$("window.__q0 = document.getElementById('sr-q')");
  for (const v of ['p', 'pu', 'pul', 'puls']) srType(a, v);
  eq(a.$('window.__rn'), 0, 'kein render() beim Tippen'); ok(a.$("document.getElementById('sr-q') === window.__q0 && document.activeElement === window.__q0"), 'Fokus im selben Feld');
  ok(a.$("document.querySelectorAll('#sr-res button.mrow').length") >= 2, 'Treffer da'); ok(a.$("document.querySelector('#sr-res button.mrow').offsetHeight") >= 44, 'Treffer mindestens 44 pt');
  a.$("document.querySelector('#sr-res button.mrow').click()"); await a.tick(150);
  eq(a.$('pg'), 'set-hr', 'erster Treffer „Puls eintragen“ → Einstellung Puls'); eq(a.$("document.activeElement && document.activeElement.id"), 'hrMaxI', 'Cursor im Feld maximale Herzfrequenz');
  a.w.navGo('more'); eq(a.$("document.getElementById('sr-q').value"), 'puls', 'Suchtext bleibt beim Zurückkehren (nur Arbeitsspeicher)');
  srType(a, 'reifen'); a.$("document.querySelector('#sr-res button.mrow').click()"); await a.tick(120); eq(a.$('pg'), 'tool-tire', 'Reifendruck');
  a.w.navGo('more'); srType(a, 'xyzq'); ok(/Nichts gefunden/.test(a.$("document.getElementById('sr-res').innerText"))); eq(a.$("document.getElementById('sr-cnt').textContent"), 'Keine Treffer');
  srType(a, 'urlaub'); eq(a.$("document.getElementById('sr-cnt').textContent"), srKeys(a, 'urlaub').length === 1 ? 'Ein Treffer' : srKeys(a, 'urlaub').length + ' Treffer');
  a.$('srGo(99); srGo(-1); srGo("x")'); a.noErrors();
});

/* Jeden Eintrag des Index über srGo ausführen: Ziel erreicht, Sprungziel vorhanden, kein Fehler, kein Protokolleintrag */
async function srLoop(a, label){
  a.$(`window.__df = []; const __d0 = dykFocus; dykFocus = function(id, sel){ window.__df.push([id || null, sel == null ? null : [].concat(sel)]); return __d0.apply(this, arguments); };
    window.__IX = srIndex().slice(); window.__S0 = JSON.stringify(S)`);
  const n = a.$('__IX.length'), fails = [], seen = [];
  for (let i = 0; i < n; i++) {
    a.$(`S = JSON.parse(__S0); save(); navGo('more'); exOpen = null; gtOpen = false; heroTab = null; window.__df = []; window.__el0 = JSON.stringify(elogRead()); srHits = [__IX[${i}]]; srGo(0)`);
    await a.tick(110);
    const r = a.$(`(() => { const h = __IX[${i}], tab = h.ty === 'fn' && (() => { const z = coFnZiel(h.k); return z && z.tab; })();
      const miss = window.__df.filter(([id, sel]) => id || sel).filter(([id, sel]) => !((id && document.getElementById(id)) || (sel && sel.some(q => document.querySelector(q))))).map(x => JSON.stringify(x));
      return {k:h.k, ty:h.ty, pg, heroTab, exOpen, gtOpen, tab:tab || null, df:window.__df.length, miss, elog:JSON.stringify(elogRead()) !== window.__el0,
        hp:tab ? !!document.getElementById('fx-hp-' + tab) : null, wel:h.ty === 'w' ? !!document.getElementById(h.k) : null}; })()`);
    seen.push(r.k); const f = [];
    if (r.elog) f.push('neuer Eintrag im Fehlerprotokoll');
    if (r.miss.length) f.push('Sprungziel fehlt: ' + r.miss.join(' '));
    if (r.ty === 'ex') { if (r.exOpen !== r.k.slice(3)) f.push('Übung nicht geöffnet'); }
    else if (r.tab) { if (r.pg !== null || r.heroTab !== r.tab || !r.hp) f.push(`Heute-Abschnitt ${r.tab}: pg ${r.pg}, heroTab ${r.heroTab}, Element ${r.hp}`); }
    else if (r.ty === 'w') { if (r.pg !== 'science' || !r.wel) f.push(`Wissen: pg ${r.pg}, Abschnitt ${r.wel}`); }
    else if (r.pg === 'more' && !r.gtOpen) f.push('bleibt auf „Mehr“, kein Sprung');
    else if (r.pg === null && !r.gtOpen && !r.df) f.push('nur zur Startseite, ohne Sprungziel');
    const e = a.errs(); if (e.length) { f.push('Laufzeitfehler: ' + e.slice(0, 2).join(' | ')); a.$('__errs.length = 0'); }
    if (f.length) fails.push(`${label} ${r.ty}:${r.k} → ${f.join('; ')}`);
  }
  eq(fails, [], 'Einträge ohne gültigen Sprung');
  return seen;
}

test('Jeder Indexeintrag (Plan A und Plan B) springt fehlerfrei zu einem vorhandenen Ziel', async () => {
  const a = await srApp('A'), sA = await srLoop(a, 'A'); ok(sA.length > 100, 'Index A: ' + sA.length);
  const b = await srApp('B'), sB = await srLoop(b, 'B'); ok(sB.length > 100, 'Index B: ' + sB.length);
  const all = new Set([...sA, ...sB]);
  /* beide Konfigurationen zusammen decken je Quelle etwas ab */
  ['hr', 'tire', 'clo', 'set-lang', 'set-hr', 'rides', 'exp-zwo', 'w-calc', 'ex-squat', 'evall', 'imp', 'lbf', 'garmin'].forEach(k => ok(all.has(k), 'Eintrag ' + k + ' geprüft'));
  a.noErrors(); b.noErrors();
});

test('Jeder Indexeintrag springt auch in der englischen App fehlerfrei', async () => {
  const a = await srApp('B'); await a.en(); a.w.navGo('more'); const s = await srLoop(a, 'EN'); ok(s.length > 100); a.noErrors();
});

test('Suchtext bleibt im Gerät: nicht im Speicher, nicht in S, nicht in track(), nicht im Fehlerprotokoll, nicht im Netz', async () => {
  const a = await srApp('B'), GEH = 'Geheimwort7731';
  a.$(`window.__tr = []; const __t0 = track; track = function(){ window.__tr.push([...arguments].map(String)); return __t0.apply(this, arguments); };
    window.__net = []; const __f0 = window.fetch; window.fetch = function(u, o){ window.__net.push(String(u) + ' ' + String(o && o.body || '')); return __f0.apply(this, arguments); };`);
  srType(a, GEH + ' puls'); srType(a, 'puls ' + GEH); srType(a, 'puls');
  a.$("document.querySelector('#sr-res button.mrow').click()"); await a.tick(150); a.w.navGo('more'); srType(a, GEH);
  a.w.navGo('logbook'); a.$(`(() => { const q = document.getElementById('lbf-q'); q.value = '${GEH}'; q.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  a.$('save(); render()'); await a.tick(1200); /* Fehlerprotokoll schreibt gebündelt */
  const has = s => new RegExp(GEH, 'i').test(s);
  ok(!has(JSON.stringify(a.store())), 'localStorage'); ok(!has(JSON.stringify(a.w.sessionStorage.dump())), 'sessionStorage');
  ok(!has(a.$('JSON.stringify(S)')), 'S'); ok(!has(JSON.stringify(a.$('__tr'))), 'track: ' + JSON.stringify(a.$('__tr')));
  ok(!has(a.$('JSON.stringify(elogRead())')), 'Fehlerprotokoll'); ok(!has(JSON.stringify(a.$('__net'))), 'Netz');
  ok(!a.$('__tr').some(x => /puls/i.test(x.join(' '))), 'auch der Suchbegriff „puls“ wird nicht gezählt');
  eq(a.$('srQ'), GEH, 'nur im Arbeitsspeicher'); const b = await boot({now:SR_NOW, store:a.store()}); eq(b.$('srQ'), '', 'nach Neustart leer');
  a.noErrors(); b.noErrors();
});

test('Unter 18: keine Gewichts- und Mengenthemen in der Suche, Gegenprobe Erwachsene', async () => {
  const JUNG = ['hk', 'wnach', 'mmprof', 'set-wf', 'w-nach'], Q = ['gewicht', 'weight', 'ftp', 'kg', 'nach dem training', 'after training', 'leistungsprofil', 'power profile', 'essen'];
  const a = await srApp('A', {birthDate:'2010-03-01'}); ok(a.$('coTpJung()'), '16 Jahre');
  const ks = a.$('srIndex().map(h => h.k)'); eq(JUNG.filter(k => ks.includes(k)), [], 'nicht im Index');
  Q.forEach(q => eq(srKeys(a, q).filter(k => JUNG.includes(k)), [], q));
  ok(ks.includes('hr') && ks.includes('wvor') && ks.includes('set-hr'), 'übrige Themen bleiben');
  await a.en(); a.w.navGo('more'); Q.forEach(q => eq(srKeys(a, q).filter(k => JUNG.includes(k)), [], 'EN ' + q));
  srType(a, 'weight'); ok(!/FTP and weight|Body weight|After training/i.test(a.$("document.getElementById('sr-res').innerText")), 'keine Treffer dazu in der Liste');
  const b = await srApp('A', {birthDate:'1990-03-01'}); const kb = b.$('srIndex().map(h => h.k)'); eq(JUNG.filter(k => !kb.includes(k)), [], 'Erwachsene: alle da');
  a.noErrors(); b.noErrors();
});

/* Bewusst ausgenommene Hinweise stehen in src/js/20a-suche.js (SR_OHNE) */
test('Vollständigkeit: jeder Hinweis aus „Wusstest du schon?“ ist im Katalog, in SR_T oder bewusst ausgenommen', async () => {
  const a = await srApp(), SR_OHNE = a.$('SR_OHNE');
  const r = a.$(`(() => { const co = Object.keys(CO_FN), sr = Object.keys(SR_T);
    return {dyk:DYK.map(t => [t[0], !!t[3], String(t[3] || '')]), setA:Object.values(SR_SET).map(x => x[0]).filter(Boolean), co, sr, coOhneT:co.filter(k => !SR_T[k]), tOhne:sr.filter(k => !CO_FN[k] && !DYK.some(t => t[0] === k)),
      syn:[].concat(...SR_SYN.map(x => x[0])), set:Object.keys(SR_SET), w:Object.keys(SR_W)}; })()`);
  /* Hinweise, deren Knopf genau eine Einstellungsseite der Suche öffnet (SR_SET-Anker), sind über diese Seite auffindbar */
  const setA = r.setA, viaSet = act => { const m = /^dykSet\('settings',\s*'(\w+)'\)$/.exec(act || ''); return !!(m && setA.includes(m[1])); };
  const fehlt = r.dyk.filter(([k, btn, act]) => btn && !r.co.includes(k) && !r.sr.includes(k) && !viaSet(act) && !SR_OHNE[k]).map(x => x[0]);
  eq(fehlt, [], 'Hinweise mit Knopf, die weder im Katalog noch in SR_T noch ausgenommen sind');
  eq(Object.keys(SR_OHNE).filter(k => !r.dyk.some(x => x[0] === k) || r.sr.includes(k)), [], 'Ausnahmeliste aktuell (keine verwaisten oder doppelten Einträge)');
  eq(r.coOhneT, [], 'jeder Katalogeintrag hat einen Suchtitel (sonst fehlt er still)');
  eq(r.tOhne, [], 'jeder Suchtitel gehört zu Katalog oder Hinweis');
  const ix = new Set(a.$('srIndex().map(h => h.k)')), pgs = ['rides', 'ex', 'plans', 'backup', 'event', 'export', 'settings', 'tool-tire', 'science', 'ms', 'cycle', 'exp-ics', 'exp-zwo', 'exp-fit'];
  eq(r.syn.filter(k => !r.sr.includes(k) && !r.set.includes(k) && !r.w.includes(k) && !pgs.includes(k) && !ix.has(k)), [], 'Synonyme verweisen nur auf vorhandene Schlüssel');
  a.noErrors();
});

test('Anzeigebedingung t[4]: „schon gesehen“ ändert die Suche nicht; bereits genutzte Funktionen bleiben über ihre Einstellung auffindbar', async () => {
  const a = await srApp('A'), k0 = a.$('srIndex().map(h => h.k).join()');
  a.$(`localStorage.setItem('relentless.dyk', JSON.stringify({seen:DYK.map(t => t[0]), cur:'srch', day:iso(0), hide:iso(0)})); render()`);
  eq(a.$('srIndex().map(h => h.k).join()'), k0, 'alle Hinweise gesehen bzw. Karte ausgeblendet: Index gleich');
  a.$("dykOff(false)"); eq(a.$('srIndex().map(h => h.k).join()'), k0, 'Tipps abgeschaltet: Index gleich');
  /* Dunkles Design schon an: Hinweis „Dunkles Design“ fällt weg (t[4]), „dunkel“ findet aber die Einstellung Sprache und Design */
  a.$("S.theme = 'dark'; save(); render()"); const d = srKeys(a, 'dunkel'); ok(!d.includes('dark'), 'Hinweis dark entfällt bei dunklem Design (Befund)'); eq(d[0], 'set-lang', 'dunkel → Einstellung');
  /* Coach an: Hinweis „Coach Caden“ entfällt (t[4] = !coOn()), „coach“ findet die Coach-Einstellung */
  const c = srKeys(a, 'coach'); ok(!c.includes('coach') && c.includes('set-coach'), 'coach → Einstellung: ' + c);
  /* Fahrten im Logbuch finden erst ab 5 Fahrten; „logbuch“ findet das Logbuch immer */
  ok(!srKeys(a, 'fahrten finden').includes('lbf'), 'lbf unter 5 Fahrten nicht im Index (Befund)'); eq(srKeys(a, 'logbuch')[0], 'logbook');
  a.noErrors();
});

test('Hinweis „Wusstest du schon?“ zur Suche: öffnet „Mehr“ mit Cursor im Suchfeld; Englisch', async () => {
  const a = await srApp(); a.w.navGo(null); ok(a.$("dykList().some(t => t[0] === 'srch')"), 'Hinweis vorhanden');
  a.$("dykGo(DYK.find(t => t[0] === 'srch')[3])"); await a.tick(150); eq(a.$('pg'), 'more'); eq(a.$("document.activeElement && document.activeElement.id"), 'sr-q');
  await a.en(); a.w.navGo('more'); ok(/Search features or settings/.test(a.$("document.getElementById('sr-q').getAttribute('aria-label')")), 'Feld beschriftet');
  a.noErrors();
});

test('Einstellung Garmin aus der Suche: Sprung landet auf der Seite, nicht auf „Verbindung trennen“', async () => {
  const b = await srApp('B'); srType(b, 'garmin connect'); const i = b.$("srHits.findIndex(h => h.k === 'set-gm')"); ok(i >= 0, 'Treffer Einstellung Garmin');
  b.$(`srGo(${i})`); await b.tick(150); eq(b.$('pg'), 'set-gm');
  ok(b.$("!document.activeElement || document.activeElement.id !== 'gmWipeB'"), 'Fokus nicht auf dem Knopf zum Trennen und Löschen des Schlüssels'); b.noErrors();
});

test('F73: „coach“, „caden“ und „persönlicher coach“ finden die Coach-Einstellung, ohne doppelten Treffer', async () => {
  const a = await srApp('A'); a.$("S.coach = {on:false}; save(); render()");
  for (const q of ['coach', 'caden', 'persönlicher coach', 'coach caden']) { const k = srKeys(a, q); ok(k.includes('set-coach') || k.includes('coach'), q + ': ' + k);
    const T = a.$(`srFind(${JSON.stringify(q)}).map(h => h.t)`).filter(t => t === 'Coach Caden'); ok(T.length === 1, q + ': genau ein Treffer „Coach Caden“: ' + T.length); }
  await a.en(); ok(srKeys(a, 'caden').length > 0, 'EN'); a.noErrors();
});

test('Suche: genauer Menüname steht oben, Export nur einmal, früherer Name der Datensicherung (F84)', async () => {
  const a = await boot(); makePlan(a); a.page('more');
  const t = q => a.$(`srFind(${JSON.stringify(q)}).map(h => h.t)`);
  eq(t('Garmin Connect')[0], 'Garmin Connect'); eq(t('Datensicherung')[0], 'Datensicherung');
  const x = t('Export'); ok(x.includes('Training übertragen') && !x.includes('Export'), 'kein alter Name: ' + x.join(', '));
  ok(t('Pläne und Sicherung').includes('Datensicherung'), 'früherer Name findet die Datensicherung');
  await a.en(); a.page('more'); eq(a.$(`trTxt(srFind('Exercises')[0].t)`), 'Exercises'); eq(a.$(`trTxt(srFind('Backup')[0].t)`), 'Backup'); a.noErrors();
});
