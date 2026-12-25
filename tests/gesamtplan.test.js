/* F78: Gesamtplan als Zeitstrahl (46b-gesamtplan.js, tbSeason in 41). Soll aus dem Plan f78-plan: jede Woche in höchstens zwei Tipps,
   Erholung genau wie im Plan-Generator (genWeekCore in 05, nie gegen gzRec geprüft), alles eckig, Zellen ab 44 × 44 pt bei 375 pt,
   Aufbau-Effekt endet spätestens nach 1800 ms (HS_ANIM_MS) und verschiebt nichts, Monatsstunden folgen jeder Planänderung. */
R.file = 'gesamtplan';
const gtEv = d => ({goal:'event', eventName:'Testrennen', eventDate:'2027-03-20', ftp:250, weight:75, hours:8, dist:120, hm:1500, ...d});
/* Saison mit fünf A-Events (Wochen 10, 21, 24, 35 und 46): 19 Phasen, Doppelspitze in Woche 21/24, dazu B und C */
const GT_SAISON = [{name:'Winterpokal', date:'2027-01-16', prio:'A'}, {name:'Osterrennen', date:'2027-04-03', prio:'A'}, {name:'Aprilklassiker', date:'2027-04-24', prio:'A'}, {name:'Bergzeitfahren', date:'2027-05-30', prio:'B'}, {name:'Kriterium', date:'2027-06-12', prio:'C'}, {name:'Sommerrennen', date:'2027-07-10', prio:'A'}];
async function gtApp(d, subs, o){ const a = await boot(o || {}); makePlan(a, gtEv(d), subs); a.$('cheerShow = null'); return a; }
const gtSaison = () => gtApp({eventName:'Herbstfinale', eventDate:'2027-09-25', season:true, hours:10}, GT_SAISON);
const gtTx = e => (e ? e.innerText != null ? e.innerText : e.textContent : '').replace(/\s+/g, ' ').trim();
const gtSeite = a => { a.page('overview'); const D = a.w.document, g = D.getElementById('fx-gz'); ok(g, 'Seite Gesamtplan vorhanden'); return g; };
const gtW = (a, w) => a.w.document.querySelector(`#fx-gz .gz-w[onclick="gzZu(${w})"]`);
const gtTot = a => a.$('phases(S.p).slice(-1)[0].to');
/* Uhr auf den Mittwoch der Planwoche w stellen */
const gtUhr = (a, w) => { a.setNow(new Date(a.$(`wkStart(S.p, ${w})`) + 'T09:30:00').getTime() + 2 * 864e5); a.w.render(); a.$('cheerShow = null'); };
/* Soll der Erholungswochen: die Bedingung wörtlich aus dem Quelltext des Generators, mit denselben Größen ausgewertet */
function gtGen(a){
  const m = /\brec = (\(.+?\) && k !== 'taper'), ev = /.exec(a.$('genWeekCore.toString()')); ok(m, 'Bedingung rec in genWeekCore gefunden');
  return a.$(`(() => { const p = S.p, ph = phases(p), out = []; for (let w = 1; w <= ph[ph.length - 1].to; w++) { const P = ph.find(x => w >= x.from && w <= x.to), k = P.key; if (${m[1]}) out.push(w); } return out; })()`);
}
const gtZeigt = a => { gtSeite(a); const B = [...a.w.document.querySelectorAll('#fx-gz .gz-w')], er = B.filter(b => b.classList.contains('gz-er')).map(b => +gtNr(b)), sag = B.filter(b => /Erholungswoche/.test(b.getAttribute('aria-label'))).map(b => +gtNr(b)); eq(sag, er, 'Vorlesetext und Bild gleich'); return er; };
const gtNr = b => b.querySelector('.gz-nr').textContent.trim();
/* Soll der Monatsstunden: jeden Tag des erzeugten Plans seinem Kalendermonat zuordnen (laufende Woche: S.plan) */
function gtMonSoll(a){
  const p = a.$('S.p'), M = {}, tot = gtTot(a), wk = a.$('S.wk');
  for (let w = 1; w <= tot; w++) { const L = w === wk ? a.$('S.plan') : a.w.genWeek(p, w, true); L.forEach((x, i) => { const d = new Date(p.start + 'T12:00:00'); d.setDate(d.getDate() + (w - 1) * 7 + i); const k = d.getFullYear() * 12 + d.getMonth(); M[k] = (M[k] || 0) + (x.t !== 'rest' && x.m ? x.m : 0); }); }
  return Object.keys(M).map(Number).sort((x, y) => x - y).map(k => a.$(`hStd(${M[k] / 60})`));
}
const gtMon = a => [...a.w.document.querySelectorAll('#fx-gz .gz-mon span')].map(s => /^geplant (.+) Std\.$/.exec(s.textContent)).filter(Boolean).map(m => m[1]);
const gtRuhig = a => { a.w.matchMedia = q => ({matches:/prefers-reduced-motion:\s*reduce/.test(q), media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}}); };
const gtAnim = a => a.w.document.getAnimations().filter(x => x.animationName && x.effect && x.effect.target && x.effect.target.closest('#fx-gz'));

test('Jede Planwoche genau einmal als Knopf; ein Tipp öffnet genau diese Woche, auch aus einer zugeklappten Phase; „Zurück“ erhält Aufgeklapptes', async () => {
  const a = await gtApp(), D = a.w.document, tot = gtTot(a); let g = gtSeite(a); eq(tot, 19);
  eq([...g.querySelectorAll('.gz-w')].map(b => +gtNr(b)), Array.from({length:tot}, (_, i) => i + 1), 'Wochen in Reihenfolge');
  eq(g.querySelectorAll('details.gz-ka[open]').length, 0, 'andere Phasen zu'); ok(gtW(a, 1).offsetHeight > 0, 'aktuelle Phase offen');
  for (let w = 1; w <= tot; w++) { gtSeite(a); const b = gtW(a, w), det = b.closest('details'); if (det && !det.open) det.querySelector('summary').click(); ok(b.offsetHeight > 0, `Woche ${w} nach einem Tipp sichtbar`); b.click(); eq(a.$('pg'), 'week', 'Wochenseite'); eq(a.$('vw || S.wk'), w, 'geöffnete Woche'); ok(new RegExp(`Woche ${w} von ${tot}`).test(a.text()), `Text Woche ${w}`); }
  await a.tick(60); /* toggle-Ereignisse der Schleife abwarten */
  /* Zurück: Aufbau und Monate bleiben offen, erneutes Öffnen beginnt zugeklappt */
  g = gtSeite(a); const d0 = gtW(a, 10).closest('details'); d0.querySelector('summary').click(); D.querySelector('.gz-mon summary').click(); await a.tick(60);
  gtW(a, 10).click(); a.w.goBack(); eq(a.$('pg'), 'overview', 'zurück auf dem Gesamtplan'); ok(gtW(a, 10).closest('details').open, 'Aufbau noch offen'); ok(D.querySelector('.gz-mon').open, 'Monate noch offen'); ok(!gtW(a, 14).closest('details').open, 'Spitze noch zu');
  gtSeite(a); await a.tick(60); eq(D.querySelectorAll('#fx-gz details[open]').length, 0, 'neu geöffnet: alles zu'); a.noErrors();
});

test('Erholungswochen wie im Generator: Rhythmus 3:1 und 2:1, eingelegt (recW), verschoben (recMv), nie im Tapering', async () => {
  const a = await gtApp({rhythm:'3:1'}); let er = gtZeigt(a); eq(er, gtGen(a), '3:1'); eq(er, [4, 8, 12, 16], '3:1 in Zahlen');
  a.$("S.p.rhythm = '2:1'; save()"); er = gtZeigt(a); eq(er, gtGen(a), '2:1'); eq(er, [3, 6, 9, 12, 15], '2:1: Woche 18 ist Tapering');
  a.$("S.p.rhythm = '3:1'; S.p.recW = [6, 19]; save()"); er = gtZeigt(a); eq(er, gtGen(a), 'recW'); eq(er, [4, 6, 8, 12, 16], 'eingelegt in Woche 6, Woche 19 bleibt Tapering');
  const std = w => /(\d+(?:,\d)?) Std/.exec(gtW(a, w).getAttribute('aria-label'))[1];
  a.$('delete S.p.recW; save()'); gtSeite(a); const v = [std(11), std(12)].map(s => parseFloat(s.replace(',', '.')));
  a.$('S.p.recMv = [{von:12, nach:11}]; save()'); er = gtZeigt(a); eq(er, gtGen(a), 'recMv'); eq(er, [4, 8, 11, 16], 'von 12 nach 11 verschoben');
  const n = [std(11), std(12)].map(s => parseFloat(s.replace(',', '.'))); ok(n[0] < v[0] && n[1] > v[1], `Balken folgen: Woche 11 ${v[0]} → ${n[0]}, Woche 12 ${v[1]} → ${n[1]}`);
  for (const w of [11, 12]) eq(std(w), a.$(`f1(genWeek(S.p, ${w}, true).reduce((q, x) => q + (x.m || 0), 0) / 60)`), `Woche ${w}: Stunden aus dem Generator`);
  a.noErrors();
});

test('Saison mit Regeneration und Doppelspitze (tpShort): Erholung, Phasen und Rückgängig folgen dem Generator', async () => {
  const a = await gtSaison(); let er = gtZeigt(a); eq(er, gtGen(a), 'vorher'); const vor = er, txt = gtTx(a.w.document.getElementById('gz-tl'));
  [11, 22, 25, 36].forEach(w => ok(er.includes(w), `Regeneration in Woche ${w}`)); ok(er.includes(23) === gtGen(a).includes(23), '„Form halten“ nicht automatisch Erholung');
  ok(/Woche 20 bis 21/.test(txt), 'zwei Wochen Tapering vor dem ersten der beiden Rennen');
  const F = []; for (let d = new Date('2026-10-20T12:00:00'); d < new Date('2026-11-11T12:00:00'); d.setDate(d.getDate() + 3)) { const day = d.toISOString().slice(0, 10); F.push({id:'r' + day, n:'Fahrt', day, ts:day + 'T07:00:00.000Z', sec:3600, tss:45, km:30, hm:200}); }
  a.$(`S.man = ${JSON.stringify(F)}; save(); render()`); /* der Vorschlag rechnet mit der Formkurve und braucht Fahrten */
  a.w.tpShortSet(1); eq(a.$('S.p.tpShort'), 1, 'angenommen'); eq(a.$('tpSwap(S.p)'), {load:20, rec:19}, 'Tausch der Entlastungswoche'); er = gtZeigt(a); eq(er, gtGen(a), 'mit Doppelspitze'); ok(er.includes(19) && !er.includes(20), 'Erholung in Woche 19 statt 20: ' + er);
  eq([...a.w.document.querySelectorAll('#fx-gz .gz-w')].map(b => +gtNr(b)), Array.from({length:46}, (_, i) => i + 1), 'alle Wochen'); const t2 = gtTx(a.w.document.getElementById('gz-tl')); ok(/Tapering ab 29\.03\. Woche 21 /.test(t2) && !/Woche 20 bis 21/.test(t2), 'eine Woche Tapering');
  eq(gtMon(a), gtMonSoll(a), 'Monatsstunden mit Doppelspitze');
  a.w.tpShortSet(0); eq(gtZeigt(a), vor, 'zurückgenommen'); eq(gtTx(a.w.document.getElementById('gz-tl')), txt, 'Zeitstrahl wie vorher'); eq(gtMon(a), gtMonSoll(a), 'Monatsstunden wieder wie vorher'); a.noErrors();
});

test('Stunden je Monat rechnen nach jeder Planänderung neu (recW, recMv, Zwischenevent, Eventdatum) und nach dem Zurücknehmen', async () => {
  const a = await gtApp({rhythm:'3:1'}); const neu = js => { a.$(js + '; save()'); gtSeite(a); const m = gtMon(a); eq(m, gtMonSoll(a), 'Monate nach: ' + js); return m.map(x => { const q = /^(\d+)(?::(\d\d))?/.exec(x); return +q[1] * 60 + +(q[2] || 0); }); }; /* in Minuten */
  const v = neu('0'); eq(v.length, 5, 'November bis März');
  const r = neu('S.p.recW = [10]'); ok(r[2] < v[2], `Januar sinkt durch Erholung in Woche 10: ${v[2]} → ${r[2]}`);
  eq(neu('delete S.p.recW'), v, 'zurückgenommen');
  const m = neu('S.p.recMv = [{von:12, nach:13}]'); ok(m[2] > v[2] && m[3] < v[3], `Erholung von Januar nach Februar: ${v[2]}/${v[3]} → ${m[2]}/${m[3]}`); eq(neu('delete S.p.recMv'), v, 'recMv zurück');
  const s = neu("S.p.subs = [{id:'x1', name:'Testfahrt', date:'2027-02-13', prio:'B', dist:200, hm:2000, min:480}]"); ok(s[3] !== v[3], 'Zwischenevent im Februar zählt: ' + v[3] + ' → ' + s[3]); neu('S.p.subs = []');
  const e = neu("S.p.eventDate = '2027-04-24'"); eq(e.length, 6, 'ein Monat mehr'); a.noErrors();
});

test('Kopf: Restwochen in Mehrzahl, Einzahl und Eventwoche; Prozent zählt nur abgeschlossene Wochen', async () => {
  const a = await gtApp(), K = () => gtTx(gtSeite(a).querySelector('.gz-kopf'));
  let k = K(); ok(/^Woche 1 0 % geschafft von 19 · noch 18 Wochen bis zum Event$/.test(k), k);
  gtUhr(a, 5); k = K(); ok(/^Woche 5 21 % geschafft von 19 · noch 14 Wochen bis zum Event$/.test(k), '4 von 19: ' + k);
  gtUhr(a, 9); k = K(); ok(/^Woche 9 42 % /.test(k), '8 von 19: ' + k); const D = a.w.document, H = D.getElementById('gz-hier'); ok(/Aufbau Du bist hier/.test(gtTx(H)), 'aktuelle Phase Aufbau'); eq(D.querySelectorAll('.gz-hi').length, 1, 'ein Etikett');
  ok(/Basis geschafft Woche 1 bis 8/.test(gtTx(D.querySelector('.gz-se'))), 'Basis geschafft'); eq(D.querySelectorAll('#fx-gz [aria-current="true"]').length, 1, 'eine aktuelle Woche'); eq(gtNr(D.querySelector('#fx-gz [aria-current="true"]')), '9');
  D.getElementById('gz-go').click(); eq([a.$('pg'), a.$('vw || S.wk')], ['week', 9], 'Knopf öffnet die aktuelle Woche');
  gtUhr(a, 18); k = K(); ok(/noch 1 Woche bis zum Event$/.test(k), 'Einzahl: ' + k); gtUhr(a, 19); k = K(); ok(/^Woche 19 95 % geschafft von 19 · Event diese Woche$/.test(k), 'Eventwoche: ' + k);
  a.setNow(at(2027, 3, 20)); a.w.render(); k = K(); ok(/Event diese Woche/.test(k) && !/Event geschafft/.test(k), 'am Eventtag noch nicht vorbei: ' + k); a.noErrors();
});

test('Ziel FTP und Fitness ohne Event: bis zum Planende, Endpunkt „Planende“, nirgends „Event“', async () => {
  for (const d of [{goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-02-28', hours:7}, {goal:'fitness', ffocus:'health', endDate:'2027-02-03', hours:5}]) {
    const a = await boot(); makePlan(a, d); let g = gtSeite(a), t = gtTx(g), tot = gtTot(a); ok(new RegExp(`von ${tot} · noch ${tot - 1} Wochen bis zum Planende`).test(t), t.slice(0, 160)); ok(/Planende am (28|3)\. Februar/.test(t), 'Endpunkt'); ok(!/Event/.test(t), d.goal + ' ohne „Event“');
    eq(gtZeigt(a), gtGen(a), 'Erholung ' + d.goal); gtUhr(a, tot); ok(/Plan endet diese Woche/.test(gtTx(gtSeite(a))), 'letzte Woche');
    a.setNow(new Date(d.endDate + 'T09:30:00').getTime() + 2 * 864e5); a.w.render(); t = gtTx(gtSeite(a)); ok(/^Plan geschafft 100 % geschafft/.test(t), 'vorbei: ' + t.slice(0, 80)); ok(!a.w.document.getElementById('gz-go'), 'kein Knopf'); a.noErrors();
  }
});

test('Mehrere A-Events: Eventzeilen nach ihrem Tapering, nächstes A-Event im Kopf, B und C nur als Fahne; Regeneration und Einzelwochen', async () => {
  const a = await gtSaison(), D = a.w.document, g = gtSeite(a);
  const L = [...g.querySelectorAll('.gz-tl > li')].map(li => gtTx(li.querySelector('.gz-nm')) + (li.classList.contains('gz-ev') ? ' ' + gtTx(li.querySelector('.gz-et .gz-kl')) : ''));
  const i = n => L.findIndex(x => x.endsWith(n)); ['Winterpokal', 'Osterrennen', 'Aprilklassiker', 'Sommerrennen', 'Herbstfinale'].forEach(n => { ok(i(n) > 0, n + ' vorhanden'); eq(L[i(n) - 1], 'Tapering', 'vor ' + n); });
  eq(L[i('Winterpokal') + 1], 'Regeneration', 'danach Regeneration'); eq(i('Herbstfinale'), L.length - 1, 'Hauptevent am Ende'); ok(!L.some(x => /Bergzeitfahren|Kriterium/.test(x)), 'B/C ohne eigene Zeile');
  ok(/Nächstes A-Event: Winterpokal am 16\. Januar/.test(gtTx(g.querySelector('.gz-kopf'))), 'nächstes A-Event'); ok(/noch 45 Wochen bis zum Event/.test(gtTx(g)), 'zählt zum Hauptevent');
  const fahne = [...g.querySelectorAll('.gz-w')].filter(b => b.querySelector('.gz-nr svg')).map(b => +gtNr(b)), wo = ds => a.$(`seasWk(S.p, '${ds}')`); eq(fahne, [...GT_SAISON.map(s => wo(s.date)), 46], 'Fahnen, auch am Hauptevent'); ok(/Event: „Herbstfinale“/.test(gtW(a, 46).getAttribute('aria-label')), 'Hauptevent im Vorlesetext'); eq([...g.querySelectorAll('.gz-lg')].map(e => /Fahne: Event\./.test(e.textContent)), [...g.querySelectorAll('.gz-ws')].map(e => !!e.querySelector('.gz-nr svg')), 'Fahne erklärt, wo sie vorkommt'); ok(/Event: „Kriterium“/.test(gtW(a, wo('2027-06-12')).getAttribute('aria-label')), 'Name im Vorlesetext');
  const rg = gtW(a, 11).closest('li'); ok(/Regeneration ab 18\.01\. Woche 11 ·/.test(gtTx(rg)), 'eine Woche: ' + gtTx(rg)); eq(D.defaultView.getComputedStyle(rg.querySelector('.gz-ws')).getPropertyValue('--n').trim(), '4', 'Raster mit vier Spalten');
  ok(![...g.querySelectorAll('li')].some(li => /^Tapering/.test(gtTx(li)) && /im Schnitt/.test(gtTx(li))), 'kein Durchschnitt im Tapering');
  a.setNow(at(2027, 4, 5)); a.w.render(); ok(/Nächstes A-Event: Aprilklassiker am 24\. April/.test(gtTx(gtSeite(a))), 'nach zwei Rennen das dritte'); a.setNow(at(2027, 7, 12)); a.w.render(); ok(!/Nächstes A-Event/.test(gtTx(gtSeite(a))), 'nur noch das Hauptevent'); a.noErrors();
});

test('Event nach Woche 52, noch nicht gestartet und vorbei', async () => {
  const a = await gtApp({eventDate:'2027-10-30'}); a.$("S.p.eventDate = '2027-12-18'; save()"); /* beim Anlegen legt die App den Start höchstens 52 Wochen vor das Event */ let g = gtSeite(a), t = gtTx(g); eq(gtTot(a), 52, 'höchstens 52 Wochen'); eq(g.querySelectorAll('.gz-w').length, 52); eq(gtZeigt(a), gtGen(a), 'Erholung über 52 Wochen'); ok(/noch 57 Wochen bis zum Event/.test(t), t.slice(0, 120));
  const b = await gtApp({eventDate:'2027-05-01', startDate:'2026-12-07'}); g = gtSeite(b); t = gtTx(g); ok(/^Start am 07\.12\. 0 % geschafft/.test(t), t.slice(0, 80)); ok(!/Du bist hier/.test(t) && !b.w.document.getElementById('gz-hier') && !g.querySelector('[aria-current]'), 'kein „Du bist hier“'); ok(gtW(b, 1).offsetHeight > 0, 'erste Phase offen');
  const go = b.w.document.getElementById('gz-go'); eq(gtTx(go), 'Startwoche ansehen'); go.click(); eq([b.$('pg'), b.$('vw || S.wk')], ['week', 1]);
  const c = await gtApp(); c.setNow(at(2027, 3, 21)); c.w.render(); g = gtSeite(c); t = gtTx(g); ok(/^Event geschafft 100 % geschafft 19 Wochen/.test(t), 'Tag danach: ' + t.slice(0, 80)); ok(!c.w.document.getElementById('gz-go') && !g.querySelector('.gz-hi') && !g.querySelector('.gz-fe'), 'kein Knopf, nichts mehr offen');
  eq(g.querySelectorAll('.gz-kn svg').length, g.querySelectorAll('.gz-kn').length, 'alles abgehakt'); gtW(c, 3).closest('details').querySelector('summary').click(); gtW(c, 3).click(); ok(/Woche 3 von 19/.test(c.text()), 'Wochen weiter erreichbar'); [a, b, c].forEach(x => x.noErrors());
});

test('Eventnamen mit HTML und Anführungszeichen bleiben Text (keine Einschleusung), Deutsch und Englisch', async () => {
  const X = `<img src=x onerror="window.__x=1">"'&`, Y = `');window.__x=2;//"><b id="gt-b">„A“`;
  const a = await gtApp({eventName:X, eventDate:'2027-07-10', season:true}, [{name:X, date:'2027-02-13', prio:'A'}, {name:Y, date:'2027-04-10', prio:'C'}]), D = a.w.document;
  for (const lang of ['de', 'en']) {
    if (lang === 'en') await a.en(); const g = gtSeite(a); g.querySelectorAll('details').forEach(d => { d.open = true; }); await a.tick(80);
    eq(g.querySelectorAll('img, script, b#gt-b, #gt-b').length, 0, lang + ': kein eingeschleustes Element'); eq(a.$('window.__x'), undefined, lang + ': kein Code gelaufen');
    ok(![...g.querySelectorAll('*')].some(e => [...e.attributes].some(t => /^on(error|load)/i.test(t.name))), lang + ': keine fremden Attribute');
    eq([...g.querySelectorAll('.gz-et .gz-kl')].map(e => e.textContent), [X, X], lang + ': Name wörtlich am Zeitstrahl'); eq(g.querySelector('.gz-na b').textContent, X, lang + ': Name wörtlich im Kopf');
    const w = a.$("seasWk(S.p, '2027-04-10')"), b = gtW(a, w); ok(b.getAttribute('aria-label').includes(`');window.__x=2;//"><b id="gt-b">A`), lang + ': Vorlesetext ' + b.getAttribute('aria-label')); b.click(); eq(a.$('vw'), w, lang + ': Woche öffnet'); eq(a.$('window.__x'), undefined);
  }
  a.noErrors();
});

test('375 pt: Zellen und Tippflächen mindestens 44 × 44, kein seitliches Scrollen, alles eckig (Phasen mit 1 bis 26 Wochen)', async () => {
  const lang = {goal:'fitness', ffocus:'endur', endDate:'2027-11-07', hours:8}, F = [['8 und 5 Wochen', () => gtApp()], ['12 und 20 Wochen', () => gtApp({eventDate:'2027-11-06'})], ['26 Wochen', async () => { const a = await boot(); makePlan(a, lang); return a; }], ['Saison', gtSaison]], len = new Set();
  for (const [n, f] of F) {
    const a = await f(), D = a.w.document; a.f.style.width = '375px'; a.f.parentNode.style.width = '375px';
    try {
      const g = gtSeite(a); g.querySelectorAll('details').forEach(d => { d.open = true; }); await a.tick(60); a.$('phases(S.p)').forEach(P => len.add(P.weeks));
      const de = D.documentElement; ok(de.scrollWidth <= de.clientWidth, `${n}: Seite ${de.scrollWidth} > ${de.clientWidth}`); const re = g.getBoundingClientRect().right;
      g.querySelectorAll('.gz-w').forEach(b => { const r = b.getBoundingClientRect(), k = b.closest('.gz-ka').getBoundingClientRect(); ok(b.offsetWidth >= 44 && b.offsetHeight >= 44, `${n}: Woche ${gtNr(b)} ${b.offsetWidth} × ${b.offsetHeight}`); ok(r.right <= k.right + .5 && k.right <= re + .5, `${n}: Woche ${gtNr(b)} ragt hinaus`); });
      g.querySelectorAll('summary, #gz-go').forEach(b => ok(b.offsetHeight >= 44, `${n}: ${gtTx(b).slice(0, 30)} ${b.offsetHeight} hoch`));
      g.querySelectorAll('*').forEach(e => { const s = a.w.getComputedStyle(e); if (parseFloat(s.borderTopLeftRadius) || parseFloat(s.borderBottomRightRadius)) throw new Fail(`${n}: runde Ecke an ${e.tagName}.${e.className && e.className.baseVal == null ? e.className : ''}`); });
      eq(g.querySelectorAll('circle').length, 0, n + ': keine Kreise');
    } finally { a.f.style.width = ''; a.f.parentNode.style.width = ''; } a.noErrors();
  }
  [1, 8, 12, 20, 26].forEach(k => ok(len.has(k), `Phase mit ${k} Wochen geprüft (vorhanden: ${[...len].sort((x, y) => x - y)})`));
});

test('Aufbau-Effekt: bei jedem Öffnen von vorn, render() setzt fort, Aufklappen startet nichts; Ende höchstens 1800 ms, auch bei 19 Phasen', async () => {
  for (const f of [() => gtApp(), gtSaison]) {
    const a = await f(), D = a.w.document, max = a.$('HS_ANIM_MS'); eq(max, 1800); gtSeite(a);
    let A = gtAnim(a); ok(A.length > 10, 'Effekt läuft: ' + A.length); const ende = Math.max(...A.map(x => x.effect.getComputedTiming().endTime)); ok(ende <= 1800, `letztes Ende ${ende} ms`);
    /* ungünstigster Fall: die aktuelle Phase ist die letzte, ihre Wochenbalken wachsen zuletzt */
    const n = a.$('Date.now()'), T = gtTot(a); gtUhr(a, T); a.page('week'); gtSeite(a); const e2 = Math.max(...gtAnim(a).map(x => x.effect.getComputedTiming().endTime)); ok(gtAnim(a).some(x => x.effect.target.closest('.gz-ba')) && e2 <= 1800, `letzte Phase: Ende ${e2} ms`); a.setNow(n); a.w.render(); a.page('week'); gtSeite(a); A = gtAnim(a);
    A.forEach(x => x.effect.getKeyframes().forEach(k => Object.keys(k).filter(q => !['offset', 'computedOffset', 'easing', 'composite'].includes(q)).forEach(q => ok(['transform', 'opacity'].includes(q), 'nur Deckkraft und Maßstab: ' + q)))); ok(A.some(x => x.effect.target.classList.contains('gz-mon')), 'Stunden je Monat blendet mit ein');
    /* Aufklappen: kein neuer Aufbau, gleiche Elemente */
    const tl = D.getElementById('gz-tl'), det = tl.querySelector('details.gz-ka'), n0 = A.length; det.querySelector('summary').click(); await a.tick(60); ok(det.open && D.getElementById('gz-tl') === tl, 'kein render() beim Aufklappen'); ok(gtAnim(a).filter(x => det.contains(x.effect.target) && x.effect.target !== det).length === 0, 'aufgeklappte Balken ohne Effekt'); ok(gtAnim(a).length <= n0, 'nichts neu gestartet');
    await a.tick(250); a.w.render(); const v = parseFloat(D.getElementById('fx-gz').style.getPropertyValue('--gzv')); ok(v <= -250 && v > -1800, 'render() setzt fort: ' + v); ok(D.querySelector('#gz-tl details.gz-ka').open, 'Aufgeklapptes übersteht render()');
    await a.tick(1900); a.w.render(); eq(gtAnim(a).length, 0, 'danach still'); ok(!D.getElementById('fx-gz').classList.contains('gz-an'));
    a.page('week'); gtSeite(a); ok(gtAnim(a).length > 10 && !D.getElementById('fx-gz').style.getPropertyValue('--gzv'), 'erneutes Öffnen beginnt von vorn'); a.noErrors();
  }
});

test('Aufbau-Effekt ohne Layout-Sprung, sofort bedienbar, danach alles sichtbar; „Bewegung reduzieren“ zeigt gleich das Endbild', async () => {
  const a = await gtSaison(), D = a.w.document, maß = () => JSON.stringify([...D.querySelectorAll('#fx-gz, #fx-gz section, #fx-gz li, #fx-gz .gz-ka, #fx-gz .gz-et, #fx-gz .gz-ws, #fx-gz .gz-w, #fx-gz .gz-go, #fx-gz .gz-mon')].map(e => [e.offsetTop, e.offsetLeft, e.offsetWidth, e.offsetHeight]));
  gtSeite(a); const m0 = maß(), t0 = a.text(); await a.tick(1900); eq(maß(), m0, 'Positionen und Höhen'); eq(a.text(), t0, 'Text von Anfang an vollständig');
  const sicht = alle => D.querySelectorAll('#fx-gz .gz-ka, #fx-gz .gz-kn, #fx-gz .gz-et, #fx-gz .gz-ln, #fx-gz .gz-mon, #fx-gz .gz-ba i, #fx-gz .gz-bar').forEach(e => { if (!alle && e.closest('.gz-ws') && e.closest('details:not([open])')) return; /* F79: Balken zugeklappter Phasen wachsen erst beim Aufklappen */ const s = a.w.getComputedStyle(e); ok(s.opacity === '1' && (s.transform === 'none' || /^matrix\(1, 0, 0, 1,/.test(s.transform)), 'voll sichtbar: ' + e.className); }); sicht();
  gtSeite(a); gtW(a, 2).click(); eq([a.$('pg'), a.$('vw')], ['week', 2], 'Tippen sofort nach dem Öffnen');
  gtRuhig(a); gtSeite(a); eq(gtAnim(a).length, 0, 'keine Bewegung'); sicht(true); /* auch zugeklappte Phasen */ eq(a.text(), t0, 'Endbild gleich');
  const regeln = [...D.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }); for (const re of [/prefers-reduced-motion/, /^print$/]) ok(regeln.some(r => r.media && re.test(r.media.mediaText) && /\.gz-an/.test(r.cssText) && /animation:[^;]*none/.test(r.cssText)), 'CSS schaltet den Effekt aus: ' + re); a.noErrors();
});

test('Englisch vollständig: Texte und Vorlesetexte in allen Zuständen', async () => {
  const de = /\b(Woche|Wochen|noch|bis|zum|geschafft|geplant|Erholungswoche|Gestrichelt|Balkenhöhe|im Schnitt|Std|ansehen|Startwoche|Nächstes|Planende|Stunden|hier|ab|am|Grundlage|Aufbau|Spitze|Basis|Vorbereitung|Wiederaufbau|verfügbar)\b/;
  const pruef = (a, n) => { const g = gtSeite(a); g.querySelectorAll('details').forEach(d => { d.open = true; }); const t = [gtTx(g), ...[...g.querySelectorAll('[aria-label]')].map(b => b.getAttribute('aria-label'))]; t.forEach(x => { const m = de.exec(x); if (m) throw new Fail(`${n}: deutsch „…${x.slice(Math.max(0, m.index - 40), m.index + 40)}…“`); }); return t[0]; };
  const a = await gtSaison(); await a.en(); let t = pruef(a, 'Saison'); ok(/Week 1 0% done of 46 · 45 weeks to the event/.test(t), t.slice(0, 90)); ok(/Next A event: Winterpokal/.test(t) && /You are here/.test(t) && /Event on 25 September/.test(t), 'Texte'); ok(/^Week 4, [\d.]+ h planned, recovery week$/.test(gtW(a, 4).getAttribute('aria-label')), gtW(a, 4).getAttribute('aria-label'));
  const b = await gtApp({eventDate:'2027-11-06'}); await b.en(); ok(/Endurance base, strength and technique/.test(pruef(b, 'Vorbereitung')), 'Kurztext der allgemeinen Vorbereitung');
  const c = await gtApp(); await c.en(); gtUhr(c, 18); ok(/1 week to the event/.test(pruef(c, 'Einzahl'))); gtUhr(c, 19); ok(/Event this week/.test(pruef(c, 'Eventwoche'))); c.setNow(at(2027, 3, 21)); c.w.render(); ok(/^Event done 100% done 19 weeks/.test(pruef(c, 'vorbei')), 'vorbei');
  const d = await boot(); makePlan(d, {goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-02-28', hours:7, startDate:'2026-12-07'}); await d.en(); t = pruef(d, 'FTP vor Start'); ok(/View start week/.test(t) && /Plan ends on 28 February/.test(t), t); [a, b, c, d].forEach(x => x.noErrors());
});

test('Ohne Leistungsmesser, alte Daten ohne neue Felder, beschädigte Felder und Neustart', async () => {
  const a = await gtApp({rhythm:'3:1'}); gtSeite(a); const L = () => [...a.w.document.querySelectorAll('#fx-gz .gz-w')].map(b => b.getAttribute('aria-label')), v = L();
  a.$('S.p.noPwr = true; S.d.noPwr = true; save()'); const t = gtTx(gtSeite(a)); eq(L().length, 19); eq(gtZeigt(a), gtGen(a), 'Erholung ohne Leistungsmesser'); ok(!/Watt|\bW\b|NaN|undefined/.test(t), t.slice(0, 200)); a.noErrors();
  a.$("['noPwr'].forEach(k => { delete S.p[k]; delete S.d[k]; }); ['recW', 'recMv', 'subs', 'tpShort', 'wh', 'tb', 'gap2', 'startDate', 'ftpH'].forEach(k => { delete S.p[k]; }); save()");
  const b = await boot({store:a.store()}); b.$('cheerShow = null'); const g = gtSeite(b), lb = [...g.querySelectorAll('.gz-w')].map(x => x.getAttribute('aria-label')); eq(lb.slice(1), v.slice(1), 'Altdaten: gleiche Wochen'); ok(!/NaN|undefined|null/.test(gtTx(g)), 'keine leeren Werte'); eq(gtMon(b), gtMonSoll(b), 'Monate'); b.noErrors();
  b.$("S.p.recMv = [null, {}, {von:'x'}]; S.p.recW = []; save()"); eq(gtZeigt(b), gtGen(b), 'unvollständige recMv-Einträge'); b.noErrors();
});

test('Hinweis „Wusstest du schon?“ und Neuigkeiten führen zur aktuellen Phase mit Fokus auf dem Knopf', async () => {
  const a = await gtApp(), D = a.w.document, e = a.$("DYK.find(x => x[0] === 'gz')"); ok(e && /Zeitstrahl/.test(e[1]), 'Hinweis vorhanden'); ok(e && a.$('WN_DATA["284"]').some(x => x.go === 'fn:gzDyk' && x.de && x.en), 'Neuigkeit DE und EN');
  gtUhr(a, 10); a.page('more'); a.w.dykGo(e[3]); await a.tick(500); eq(a.$('pg'), 'overview'); ok(D.getElementById('gz-hier') && D.getElementById('gz-hier').contains(D.activeElement), 'Fokus in der aktuellen Phase: ' + (D.activeElement || {}).id); a.w.goBack(); eq(a.$('pg'), 'more', 'F82: zurück zum Ausgangsort Mehr'); a.noErrors();
});

const gtStd = a => [...a.w.document.querySelectorAll('#fx-gz .gz-w')].map(b => /([\d,]+) Std/.exec(b.getAttribute('aria-label'))[1]), gtHoch = a => [...a.w.document.querySelectorAll('#fx-gz .gz-ba i')].map(e => e.style.height);

test('Restwochen nach Kalendertagen: Montag nach der Umstellung auf Sommerzeit zählt nicht eine Woche zu viel', async () => {
  const a = await boot({now:at(2027, 1, 4)}); makePlan(a, gtEv({eventDate:'2027-05-30'})); a.$('cheerShow = null'); eq(a.$('S.p.start'), '2027-01-04'); const tot = gtTot(a), K = () => gtTx(gtSeite(a).querySelector('.gz-kopf'));
  for (const [t, soll] of [[[2027, 3, 22], 'noch 9 Wochen'], [[2027, 3, 29], 'noch 8 Wochen'], [[2027, 5, 17], 'noch 1 Woche bis'], [[2027, 5, 24], 'Event diese Woche'], [[2027, 5, 30], 'Event diese Woche']]) { a.setNow(at(...t)); a.w.render(); const k = K(); ok(k.includes(soll), `${t.join('-')}: ${k}`); }
  a.setNow(at(2027, 5, 24)); a.w.render(); ok(new RegExp(`^Woche ${tot} .*von ${tot} · Event diese Woche$`).test(K()), K()); a.noErrors();
});

test('Stunden je Monat und Balken folgen Urlaub und angenommener Reise und gehen beim Zurücknehmen zurück', async () => {
  const a = await gtApp(); gtSeite(a); const m0 = gtMon(a), h0 = gtStd(a); eq(m0, gtMonSoll(a), 'Ausgang');
  a.$("S.p.vac = [{from:'2027-01-04', to:'2027-01-17'}]; save()"); gtSeite(a); let m = gtMon(a), h = gtStd(a); eq(m, gtMonSoll(a), 'mit Urlaub'); ok(m[2] !== m0[2], `Januar mit Urlaub: ${m0[2]} → ${m[2]}`); ok(h[8] !== h0[8] || h[9] !== h0[9], 'Balken mit Urlaub'); a.$('S.p.vac = []; save()'); gtSeite(a); eq([gtMon(a), gtStd(a)], [m0, h0], 'ohne Urlaub wie vorher');
  a.$("S.rz = {mode:'on', trips:[{id:'t1', from:'2027-01-11', to:'2027-01-17', dest:'Rom', mode:'flight', travelHours:3, facilities:['room'], freeMinPerDay:30, status:'planned', pid:S.pid || ''}]}; save()"); gtSeite(a); eq([gtMon(a), gtStd(a)], [m0, h0], 'nur eingetragen: unverändert');
  a.w.rzAccept('t1'); eq(a.$('S.rz.trips[0].status'), 'applied'); gtSeite(a); m = gtMon(a); h = gtStd(a); eq(m, gtMonSoll(a), 'mit Reise'); ok(m[2] !== m0[2], `Januar mit Reise: ${m0[2]} → ${m[2]}`); ok(h[9] !== h0[9], `Balken Woche 10: ${h0[9]} → ${h[9]}`);
  a.w.rzRevert('t1'); gtSeite(a); eq([gtMon(a), gtStd(a)], [m0, h0], 'Reise zurückgenommen'); a.noErrors();
});

test('Eventtag zählt nie zu den Balken: gleiche Stunden und Höhen vor, in und nach der Eventwoche (Hauptevent und A-Event)', async () => {
  const a = await gtApp({eventDate:'2027-04-24', targetTime:'8:00', season:true}, [{name:'Frühling', date:'2027-02-14', prio:'A', dist:150, hm:2000}]), wa = a.$("subsInWeek(S.p, 14).length && 14"), T = gtTot(a); eq(wa, 14, 'A-Event in Woche 14');
  const bild = () => { gtSeite(a); return [gtStd(a)[wa - 1], gtStd(a)[T - 1], gtHoch(a)[wa - 1], gtHoch(a)[T - 1], gtHoch(a)[2]]; }, v = bild(); ok(a.$(`genWeek(S.p, ${T}).some(x => /^Eventtag/.test(x.n) && x.m >= 400)`), 'Eventtag im Plan');
  const live = w => { a.setNow(new Date(a.$(`wkStart(S.p, ${w})`) + 'T09:30:00').getTime() + 2 * 864e5); a.$(`cheerShow = null; S.wk = ${w}; S.plan = genWeek(S.p, ${w}); S.done = {}; save(); render()`); };
  for (const w of [wa, wa + 1, T]) { live(w); eq(bild(), v, 'in Woche ' + w); }
  a.$(`S.p.wh = {...S.p.wh, ${T}:{n:6, nd:6, pm:900, dm:900}}; save()`); a.setNow(at(2027, 4, 27)); a.w.render(); eq(bild(), v, 'nach dem Event'); a.noErrors();
});

test('Vorlesetext: Eventname wird nie übersetzt, der Rest ist englisch', async () => {
  const a = await gtApp({eventName:'Ruhetag'}, [{name:'Rennen', date:'2027-02-13', prio:'B'}]), w = a.$("seasWk(S.p, '2027-02-13')"), l = n => gtW(a, n).getAttribute('aria-label'); gtSeite(a); ok(/Event: „Rennen“$/.test(l(w)) && /Event: „Ruhetag“$/.test(l(19)), l(w) + ' | ' + l(19));
  await a.en(); gtSeite(a); ok(/^Week \d+, [\d.]+ h planned.*, event: “Rennen”$/.test(l(w)), l(w)); ok(/^Week 19, [\d.]+ h planned, event: “Ruhetag”$/.test(l(19)), l(19)); a.noErrors();
});

test('Vor dem Start „Wochen Training“, vergangene Wochen blass (nach Planende nicht), lange Saison: Beschreibung erst aufgeklappt', async () => {
  const b = await gtApp({eventDate:'2027-05-01', startDate:'2026-12-07'}); ok(/21 Wochen Training bis zum Event$/.test(gtTx(gtSeite(b).querySelector('.gz-kopf'))), 'Vorstart'); await b.en(); ok(/21 weeks of training to the event$/.test(gtTx(gtSeite(b).querySelector('.gz-kopf'))), 'Vorstart EN');
  b.$("S.p.eventDate = '2028-01-15'; save()"); ok(/^Starts 07\/12.* 52 weeks of training · 61 weeks to the event$/.test(gtTx(gtSeite(b).querySelector('.gz-kopf')).replace(/0% done /, '')), gtTx(b.w.document.querySelector('.gz-kopf')));
  const a = await gtApp(), al = () => [...a.w.document.querySelectorAll('.gz-al')].map(x => +gtNr(x)); gtUhr(a, 11); gtSeite(a); eq(al(), Array.from({length:10}, (_, i) => i + 1), 'alle Wochen vor Woche 11'); a.setNow(at(2027, 3, 21)); a.w.render(); gtSeite(a); eq(al(), [], 'nach Planende kräftig');
  const c = await gtSaison(), g = gtSeite(c), d = g.querySelector('.gz-fu details'), t = d.querySelector('.gz-de'); eq(t.offsetHeight, 0, 'zu: ohne Beschreibung'); d.open = true; ok(t.offsetHeight > 0, 'offen: mit Beschreibung'); [a, b, c].forEach(x => x.noErrors());
});

test('375 pt: Stunden je Monat stehen einzeilig in festen Spalten, Legende bricht nur zwischen den Sätzen', async () => {
  const a = await gtApp({hours:12}), D = a.w.document, s = D.createElement('style'); s.textContent = '::-webkit-scrollbar{display:none}'; D.head.appendChild(s); a.f.style.width = '375px'; a.f.parentNode.style.width = '375px';
  try { for (const en of [0, 1]) { if (en) await a.en(); const g = gtSeite(a); g.querySelectorAll('details').forEach(d => { d.open = true; }); await a.tick(40); const Z = [...g.querySelectorAll('.gz-mo')]; ok(Z.length >= 5); Z.forEach(z => { ok(z.offsetHeight < 24, 'eine Zeile: ' + gtTx(z)); ok(z.scrollWidth <= z.clientWidth, `passt: ${gtTx(z)} ${z.scrollWidth} > ${z.clientWidth}`); });
    eq(new Set(Z.map(z => Math.round(z.children[1].getBoundingClientRect().left))).size, 1, 'Spalte fest'); g.querySelectorAll('.gz-lg span').forEach(e => ok(e.offsetHeight < 24, 'Satz ungeteilt: ' + e.textContent)); } } finally { a.f.style.width = ''; a.f.parentNode.style.width = ''; } a.noErrors();
});
