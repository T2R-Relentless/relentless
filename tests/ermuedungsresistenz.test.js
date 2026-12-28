/* F77: Seite „Ermüdungsresistenz“ nachvollziehbar – Kurve aus der Strecke, Hauptgrafik, Liste, Sicherheit. Prüffälle: f77-fachregeln, Abschnitt 6.
   Nutzt awApp, awFahrt, awDu, awBew, awK, awSr, awZeile, awSeite (analyse-widgets.test.js), ekRoh, ekEin, ekFinde, ekAn (entkopplung.test.js), hsTTx (startseite.test.js). */
R.file = 'ermuedungsresistenz';
/* W mit Stücken [ab Fahrsekunde, Watt, Dauer] */
const erMit = (W, ...L) => i => { const q = L.find(([v, , d = 300]) => i >= v && i < v + d); return q ? q[1] : typeof W === 'function' ? W(i) : W; };
/* Fall des Nutzers: 89 kg, Bestwert 369 W auf einer kurzen Fahrt, lange Fahrt mit 230 W nach 1.335 kJ (170 W: nach 7.853 s) */
const erFall = (a, {spaet = 230, frisch = 369, lang = {}, mehr = 2} = {}) => {
  ekEin(a, ekRoh({vor:20, sec:5400, W:erMit(170, [1800, frisch]), name:'Anstieg'}), {id:'frisch'}); ekEin(a, ekRoh({vor:5, sec:10800, W:erMit(170, [9000, spaet]), name:'Lang', ...lang}), {id:'lang'});
  for (let i = 0; i < mehr; i++) ekEin(a, ekRoh({vor:10 + i, sec:10800, W:() => 160 - i, name:'Ruhig ' + i}), {id:'r' + i}); };
const erT = a => { a.page('pdu'); return a.voll().replace(/\s+/g, ' '); };
const erRech = (a, r, x = {}) => { a.w.__r = r; a.w.__x = x; return a.$("(() => { const r = {...summarize(__r, 'f.fit'), ...__x}, k = erKurve(trkMake(__r), r, r.m5L, 15 * 89); return {m5L:r.m5L, kj:r.kj, k}; })()"); };

test('Kurve gegen perfExt: mit und ohne Pausen, wellig, Rolle ohne Distanz, ohne Puls; Punkte am Fensteranfang, keiner ab der Grenze über dem markierten', async () => {
  const a = await awApp(), wild = i => Math.max(0, Math.round(175 + 60 * Math.sin(i / 37) + 25 * Math.sin(i / 400))), pau = n => Object.fromEntries([...Array(n)].map((x, i) => [77 + i * 329, 33 + i * 23]));
  for (const [o, g] of [[{W:erMit(170, [9000, 230])}, .01], [{W:wild}, .02], [{W:erMit(wild, [9100, 300]), pausen:pau(8)}, .05], [{W:erMit(170, [9000, 230]), dist:false}, .01], [{W:erMit(170, [9000, 230]), H:() => null}, .01], [{W:wild, sec:10793, dist:false}, .02]]) {
    const {m5L, kj, k} = erRech(a, ekRoh({sec:10800, ...o})); ok(k, 'Kurve da: ' + JSON.stringify(o).slice(0, 50)); ok(Math.abs(k.best.w / m5L - 1) <= g, `${k.best.w} gegen ${m5L}`); ok(Math.abs(k.E / kj - 1) <= .015); ok(k.best.x >= 1335); ok(k.P.filter(p => p.x >= 1335).every(p => p.w <= k.best.w), 'markierter Punkt ist der höchste ab der Grenze'); eq(k.P[0].x, 0); ok(k.P.every((p, i) => !i || p.x >= k.P[i - 1].x)); }
  let k = erRech(a, ekRoh({sec:10800, W:erMit(170, [9000, 230])})).k; near(k.best.x, 9000 * .17, 4, 'Fensteranfang'); near(k.P[k.P.length - 1].z, 10500, 21, 'endet 5 Min. vor Fahrtende'); near(k.h, 135, .5); eq(erRech(a, ekRoh({sec:10800, W:() => 170, H:() => null})).k.h, null); eq(erRech(a, ekRoh({sec:10800, W:() => 170, dist:false})).k.h, null, 'ohne Distanz kein Puls');
  /* hartes Stück beginnt 1 Min. vor der Grenze: links davon darf die Kurve höher sein */
  k = erRech(a, ekRoh({sec:10800, W:erMit(170, [7790, 330])})).k; ok(k && k.P.filter(p => p.x < 1335).some(p => p.w > k.best.w + 5) && k.P.filter(p => p.x >= 1335).every(p => p.w <= k.best.w), 'Stück über der Grenze');
  /* Puls: 80 % der 5 Minuten */
  const h = q => erRech(a, ekRoh({sec:10800, W:erMit(170, [9000, 230]), H:i => i >= 9000 && i < 9000 + 300 * q ? null : 150})).k.h; near(h(.1), 150, 1); eq(h(.35), null); a.noErrors();
});

test('Prüffall 5: höchstens 5 % neben dem gespeicherten Wert und 3 % neben der Arbeit, sonst Balken; beschädigte Spur fällt durch', async () => {
  const a = await awApp(), r = ekRoh({sec:10800, W:erMit(170, [9000, 221])}), {kj} = erRech(a, r), k = x => !!erRech(a, r, x).k;
  eq([k({m5L:230}), k({m5L:236}), k({m5L:211}), k({m5L:209})], [true, false, true, false]); eq([k({kj:kj * 1.028}), k({kj:kj * 1.04}), k({kj:kj * .96}), k({kj:null}), k({m5L:NaN})], [true, false, false, false, false]);
  for (const js of ['o.pw.p[400] = NaN', 'o.pw = null', 'o.pw.p = []', 'o.t[10] = NaN; o.pw.p[300] = NaN']) eq(a.$(`(() => { const o = trkMake(__r), r = summarize(__r, 'f'); ${js}; return erKurve(o, r, r.m5L, 1335); })()`), null, js); eq(a.$("erKurve(null, {kj:1}, 1, 1)"), null);
  /* auf der Seite: Punkt in der Höhe des gespeicherten Werts, sonst zwei Balken gleicher Höhe */
  erFall(a, {spaet:221}); const D = a.w.document, set = v => { a.$(`S.man.find(r => r.id === 'lang').m5L = ${v}; save()`); const t = erT(a), s = D.querySelector('#fx-er > .er-g svg'); return {t, H:s.getAttribute('viewBox'), ku:!!s.querySelector('.er-ku'), b:s.querySelectorAll('.er-b1, .er-b2').length, s}; };
  const x = set(230), y = set(236); ok(x.ku && /230 W/.test(x.s.textContent) && !/221/.test(x.t) && /genähert\./.test(x.t), x.t); ok(!y.ku && y.b === 2 && /keine passende Kurve\. Der Wert stimmt trotzdem\./.test(y.t), y.t); eq(x.H, y.H, 'gleiche Höhe'); near(+y.s.querySelector('.er-b2').getAttribute('width') / 309, 236 / 369, .001, 'ab 0'); a.noErrors();
});

test('Prüffall 1: 230 von 369 W, 89 kg: 62 %, 139 W darunter, ab 1.335 kJ, Satz vor der Grafik, Sicherheit gering auf Seite, Zeile und im Vorlesetext; Kachel unverändert', async () => {
  const a = await awApp({hrMax:190}); erFall(a); const D = a.w.document, t = erT(a), g = D.querySelector('#er-g-haupt'), tx = [...g.querySelectorAll('svg text')].map(e => e.textContent);
  eq(a.$('durab().n'), 3); ok(t.includes('62 %') && t.includes('So viel deiner besten 5 Minuten hast du nach 1.335 kJ noch gefahren: 230 von 369 W.') && t.includes('Rechnung: 230 ÷ 369 = 62 %'), t); for (const s of ['Bestwert 369 W', 'ab 1.335 kJ', '230 W', '139 W darunter', 'Watt', 'Arbeit seit dem Start (kJ)']) ok(tx.includes(s), s + ': ' + tx);
  ok(D.getElementById('fx-er').innerHTML.indexOf('nicht voll gefahren') < D.getElementById('fx-er').innerHTML.indexOf('er-g-haupt'), 'Satz steht vor der Grafik'); ok(/Dein Bestwert: 369 W, Anstieg, 23\.10\., nach etwa 3[01]0 kJ/.test(t), t);
  ok(/Sicherheit: gering/.test(t) && /Sicherheit: gering/.test(awZeile(a, 'pdu')) && awZeile(a, 'pdu').includes('62 % der 5-Min.-Leistung nach 1.335 kJ, evtl. nicht voll gefahren')); eq(awK(a, 'pdu'), ['62 %', 'evtl. nicht voll']); ok(/Sicherheit: gering/.test(awSr(a, 'pdu')));
  ok(!/verloren|Verlust|Abfall|Einbruch|Potenzial|Sehr gut|Solide|−139|ermüdet(?!e)/.test(t), 'keine Wertung'); ok(!/%/.test([...D.querySelectorAll('#fx-er .ek-k')].map(e => e.textContent).join()), 'keine Prozent in den Zeilen');
  /* y ab 0: Punkt liegt bei 230/369 der Höhe, Strich beim Bestwert */
  const y = s => +g.querySelector(s).getAttribute('d').match(/^M[\d.]+ ([\d.]+)/)[1], p = +g.querySelector('.er-p').getAttribute('y') + 4, y0 = y('.er-ax'); near((y0 - p) / (y0 - y('.er-bw')), 230 / 369, .005); near(+g.querySelector('.er-p').getAttribute('x') + 4, 30 + 279 * 9000 * .17 / a.$("S.man.find(r => r.id === 'lang').kj"), 1.5);
  a.page('pdu'); eq(D.getElementById('ek-ertipp').getAttribute('aria-expanded'), 'true', 'Tipps offen'); ok(/nach etwa 1\.335 kJ \(rund 2 Std\. ruhig\)/.test(t)); ok(!D.querySelector('#fx-er button:not(.ek-k):not(.ek-l)'), 'kein Knopf in den Plan'); a.noErrors();
});

test('Prüffall 2: Gewicht der Fahrt bestimmt die Grenze auf Seite, Zeile und Kachel; Tipps mit dem heutigen Gewicht', async () => {
  const a = await awApp({weight:84}); awDu(a, 340, 3, 369); a.$("Object.assign(S.hist.find(r => r.id === 'lang'), {kj:2145, kjkg:24.1}); S.allOut = {lang:1}; save()"); eq(a.$('durab().kj'), 1335); eq(awK(a, 'pdu')[1], 'nach 1.335 kJ'); ok(/nach 1\.335 kJ/.test(awZeile(a, 'pdu')));
  let t = erT(a); ok(/nach 1\.335 kJ noch gefahren/.test(t), t); t = ekAn(a, 'ertipp'); ok(/nach etwa 1\.260 kJ/.test(t), t); t = ekAn(a, 'erwie'); ok(/15 kJ × 89 kg = 1\.335 kJ/.test(t), t);
  a.$('S.p.weight = 89; save()'); eq(a.$('durab().kj'), 1335); const kg = (w, kj, q) => { a.$(`S.p.weight = ${w}`); return a.$(`erKg({kj:${kj}, kjkg:${q}})`); }; eq([kg(89, 2145, 24.1), kg(88.7, 2145, 24.1), kg(88, 2145, 24.1), kg(80, null, 24), kg(80, 2000, 0)], [89, 88.7, 89, 80, 80]); a.noErrors();
  /* Merker: ersetzte Fahrt mit gleicher Kennung */
  a.$('S.p.weight = 89; save()'); awZeile(a, 'pdu'); a.$("S.hist.find(r => r.id === 'lang').m5L = 300; save()"); ok(/81 %/.test(awZeile(a, 'pdu')), awZeile(a, 'pdu'));
});

test('Prüffall 3 und Sätze an den Grenzen 95 % und 88 %; Zusatz nur, wenn der Bestwert ohne Hinweis ist', async () => {
  const a = await awApp(), S1 = (w, vg = ['lang']) => { awDu(a, w, 3, 400); a.$(`S.allOut = ${JSON.stringify(Object.fromEntries(vg.map(k => [k, 1])))}; save()`); return erT(a); }, B = /fast so viel geschafft/, C = /etwas weniger geschafft/, DD = /deutlich weniger geschafft\. Hitze/, Z = /fällt der Vergleich zu gut aus/;
  awDu(a, 340, 3, 369); awBew(a, 9); let t = erT(a); ok(/92 %/.test(t) && /29 W darunter/.test(t) && C.test(t) && Z.test(t) && /Sicherheit: mittel/.test(t), t); eq(awK(a, 'pdu')[1], 'nach 1.335 kJ'); a.page('pdu'); eq(a.w.document.getElementById('ek-ertipp').getAttribute('aria-expanded'), 'false'); ok(/Hinweis auf volle Anstrengung: Empfinden 9\/10/.test(ekAn(a, 'er-lang')));
  t = S1(380); ok(B.test(t) && Z.test(t)); t = S1(379); ok(C.test(t) && !B.test(t)); t = S1(352, []); ok(C.test(t) && Z.test(t)); t = S1(351); ok(DD.test(t) && !Z.test(t) && /Sicherheit: mittel/.test(t)); t = S1(351, []); ok(/Wahrscheinlich bist du dort nicht voll/.test(t) && /Sicherheit: gering/.test(t)); t = S1(380, ['lang', 'frisch']); ok(B.test(t) && !Z.test(t)); a.noErrors();
});

test('Prüffall 4 und übrige Zustände: „frisch“ ohne Vergleich, keine lange Fahrt, Strecke lädt und fehlt', async () => {
  const a = await awApp(), D = a.w.document; let t = erT(a); ok(/etwa 1\.335 kJ Arbeit/.test(t) && /ausgeruht und gut eingefahren/.test(t) && !D.querySelector('.er-g') && !/Lange Fahrten/.test(t) && !/Sicherheit/.test(t), t);
  erFall(a, {spaet:369, frisch:300}); t = erT(a); const haupt = D.getElementById('er-g-haupt'); ok(/Zum Vergleich fehlt ein frischer Bestwert/.test(t) && !/\d %|darunter|Bestwert 369|Sicherheit|Rechnung/.test(t.split('Wie wird')[0]), t); ok(haupt.querySelector('.er-ku') && !haupt.querySelector('.er-bw, .er-kl') && !D.querySelector('.er-ba'), 'Kurve ohne Bestwert-Linie, Liste ohne Balken'); eq(awK(a, 'pdu'), ['–', 'frisch fehlt']);
  a.$("trkC.lang = null"); t = erT(a); ok(!D.querySelector('.er-g') && /369 W/.test(t), 'ohne Spur keine Grafik'); a.$('S.man = []; save()'); erFall(a); a.$("trkC.lang = 'busy'"); t = erT(a); const H = D.querySelector('#fx-er > .er-g svg').getAttribute('viewBox'); ok(/Aufzeichnung wird geladen/.test(t) && D.querySelector('.er-b2')); const h1 = D.querySelector('#fx-er > .er-g').nextElementSibling.getBoundingClientRect().height;
  a.$("trkC.lang = null"); t = erT(a); ok(/keine passende Kurve/.test(t)); eq(D.querySelector('#fx-er > .er-g svg').getAttribute('viewBox'), H); near(D.querySelector('#fx-er > .er-g').nextElementSibling.getBoundingClientRect().height, h1, 1); t = ekAn(a, 'er-lang'); ok(/Lade die Datei noch einmal hoch/.test(t), t); a.noErrors();
});

test('Puls nur in der aufgeklappten Fahrt: drei Deutungen, ohne Maximalpuls nur die Zahl; Sicherheit, Satz und Kachel bleiben', async () => {
  const a = await awApp({hrMax:190}), auf = (h, x = '') => { a.$(`S.man = []; ${x}; save()`); erFall(a, {lang:{H:() => h}}); const zu = erT(a); ok(!/Puls dabei/.test(zu)); return ekAn(a, 'er-lang'); };
  for (const [h, p, s] of [[148, 78, /eher gegen volle/], [160, 84, /lässt offen/], [172, 91, /passt zu hoher Anstrengung\. Nach langer Fahrt/]]) { const t = auf(h); ok(t.includes(`Puls dabei: ${h}, ${p} % deines Maximalpulses.`) && s.test(t), t); ok(/Wahrscheinlich bist du dort nicht voll/.test(t) && /Sicherheit: gering/.test(t) && /Hinweis auf volle Anstrengung: keiner/.test(t), 'ohne Einfluss'); eq(awK(a, 'pdu')[1], 'evtl. nicht voll'); }
  const t = auf(172, 'delete S.p.hrMax; if (S.d) delete S.d.hrMax'); ok(/Puls dabei: 172(?!,)/.test(t) && !/Maximalpuls|passt zu hoher/.test(t), t); ok(!/Puls dabei/.test((a.$("S.man.find(r => r.id === 'lang').m5L = 260; save()"), erT(a), ekAn(a, 'er-lang'))), 'Kurve passt nicht: kein Puls'); a.noErrors();
});

test('Liste: höchster Wert zuerst, bei Gleichstand die gewählte Fahrt oben, höchstens 5, „Alle n anzeigen“; Aufklappen übersteht render, Logbuch und zurück; keine Schleife', async () => {
  const a = await awApp(), D = a.w.document; awFahrt(a, 'frisch', 20, {m5:369}); [[30, 200], [25, 230], [12, 230], [9, 180], [8, 190], [7, 170], [43, 300]].forEach(([v, w], i) => awFahrt(a, 'f' + i, v, {m5:w, m5L:w, sec:12000, ...(i === 1 ? {in:1, tAvg:28} : {})}));
  let t = erT(a); const Z = () => [...D.querySelectorAll('#fx-er .ek-k[id^="ek-er-"]')].map(e => e.id.slice(6)); eq(a.$('durab().best.id'), 'f1'); eq(Z(), ['f1', 'f2', 'f0', 'f4', 'f3']); eq((t.match(/bestimmt den Wert/g) || []).length, 1); ok(/3:20 Std\. · drinnen · 28 °C · bestimmt den Wert/.test(t), t); t = ekAn(a, 'eralle'); eq(Z().length, 6); ok(/Weniger anzeigen/.test(t));
  const br = [...D.querySelectorAll('.er-ba')].map(e => e.getBoundingClientRect().width); ok(Math.max(...br) - Math.min(...br) < .6, 'Balken mit gleicher Skala: ' + br);
  await a.tick(100); await a.spurDa(); a.$('S.hist = []; save()'); erFall(a); a.$("['lang', 'frisch', 'r0', 'r1'].forEach(k => trkPut(k, trkC[k]))"); await a.tick(150); a.$("['lang', 'frisch', 'r0', 'r1'].forEach(k => delete trkC[k]); window.__n = 0; const f = render; render = function(){ __n++; return f.apply(this, arguments); }"); erT(a); await a.spurDa(); await a.tick(400); const n = a.$('__n'); ok(n <= 4, 'Neuaufbauten ' + n); await a.tick(200); eq(a.$('__n'), n); eq(a.$("['r0' in trkC, 'lang' in trkC]"), [false, true], 'weitere erst beim Aufklappen'); ok(D.querySelector('#er-g-haupt .er-ku'));
  const b = D.getElementById('ek-er-r0'); b.focus(); b.click(); await a.spurDa(); await a.tick(200); eq(D.activeElement.id, 'ek-er-r0'); ok(D.querySelector('#ek-er-r0-i .er-ku'), 'eigene Kurve'); [...D.querySelectorAll('#ek-er-r0-i .ek-l')].pop().click(); eq([a.$('pg'), a.$('lbSel')], ['lb-ride', 'r0']); a.$('goBack()'); eq([a.$('pg'), D.getElementById('ek-er-r0').getAttribute('aria-expanded')], ['pdu', 'true']); a.$('goBack()'); a.page('pdu'); eq(D.getElementById('ek-er-r0').getAttribute('aria-expanded'), 'false', 'neu geöffnet: zu'); a.noErrors();
});

test('Beschriftungen überlagern sich nie: 50 bis 99 %, Punkt überall ab der Grenze, kurze und sehr lange Fahrten, DE und EN; alles in der Zeichenfläche', async () => {
  const a = await awApp(), D = a.w.document; a.page('pdu'); a.f.style.width = '375px'; await a.tick(30); let n = 0;
  for (const en of [false, true]) { if (en) await a.en(); a.page('pdu'); const bx = D.createElement('div'); bx.style.width = '311px'; D.getElementById('fx-er').appendChild(bx);
    for (const [best, gr] of [[369, 1335], [980, 900], [98, 1050]]) for (const p of [.3, .5, .62, .75, .82, .86, .88, .9, .92, .95, .97, .99, 0]) for (const E of [gr + 30, gr * 1.15, gr * 1.6, 3000, 7500]) for (const wo of [0, .5, 1]) {
      const w = Math.round(best * (p || 1)), x1 = Math.max(gr, E - 25), x = gr + (x1 - gr) * wo; a.w.__q = [{w, best:p ? best : 0, gr, H:n % 2 ? 200 : 170, id:'t'}, {E, best:{x, w}, P:[{x:0, w:w * .7}, {x:gr * .8, w:w * .9}, {x, w}, {x:x1, w:w * .8}]}]; bx.innerHTML = a.$('erGraf(__q[0], __q[1])');
      const s = bx.querySelector('svg').getBoundingClientRect(), T = [...bx.querySelectorAll('svg text')].map(e => ({t:e.textContent, r:e.getBoundingClientRect()})); T.forEach(({t, r}, i) => { ok(r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1, `außerhalb: ${t} ${[best, p, E, wo]}`);
        T.slice(i + 1).forEach(q => { const f = q.r, dx = Math.min(r.right, f.right) - Math.max(r.left, f.left), dy = Math.min(r.bottom, f.bottom) - Math.max(r.top, f.top); ok(!(dx > 0 && dy > 3.5), `„${t}“ auf „${q.t}“ bei ${JSON.stringify([en, best, p, E, wo])}: ${dx.toFixed(1)} × ${dy.toFixed(1)}`); }); }); n++; } }
  ok(n > 1000); a.noErrors();
});

test('375 pt, DE und EN: nichts läuft über, Tippflächen 44 pt, Englisch vollständig, Zahlen englisch', async () => {
  const a = await awApp({hrMax:190}), D = a.w.document; a.f.style.width = '375px'; await a.tick(30); erFall(a, {lang:{name:'Donaudampfschifffahrtsgesellschaftsrundfahrt-mit-Umweg-über-Oberammergau'}, mehr:6}); a.$("S.man.find(r => r.id === 'r1').tAvg = 27; S.man.find(r => r.id === 'r2').kj = 1; save()");
  const pruef = was => { ok(D.documentElement.scrollWidth <= 375, was); D.querySelectorAll('#fx-er *').forEach(e => { if (e.closest('svg') || e.closest('.sr-only')) return; const r = e.getBoundingClientRect(); ok(r.right <= 360, `${was}: „${e.textContent.slice(0, 30)}“ bis ${r.right}`); }); D.querySelectorAll('#fx-er button').forEach(b => ok(b.getBoundingClientRect().height >= 44, was + ': ' + b.textContent.slice(0, 30))); };
  for (const en of [false, true]) { if (en) await a.en(); a.w.__iMiss = new Map(); a.page('pdu'); pruef('zu'); ['er-lang', 'er-r0', 'er-r1', 'er-r2', 'erwie', 'erwarum', 'eralle'].forEach(k => D.getElementById('ek-' + k).click()); await a.tick(50); pruef('offen');
    if (en) { const zust = () => { const t = a.voll(); ok(!/Fahrt(en)? |Bestwert|Schnitt|Puls |Watt |darunter|nach |Hinweis|Std\./.test(t), (t.match(/.{30}(Fahrt|Bestwert|Schnitt|Puls |Watt |darunter|nach |Hinweis|Std\.).{20}/) || [''])[0]); }; zust(); const t = a.voll().replace(/\s+/g, ' '); for (const s of ['How much of your best 5 minutes you rode after 1,335 kJ: 230 of 369 W.', 'Calculation: 230 ÷ 369 = 62%', '139 W below', 'from 1,335 kJ', 'sets the value', 'Sign of an all-out effort: none', '15 kJ × 89 kg = 1,335 kJ']) ok(t.includes(s), s + ' fehlt: ' + t);
      for (const [h, w] of [[160, 340], [172, 360], [148, 320]]) { a.$('S.man = []; save()'); erFall(a, {spaet:w, lang:{H:() => h}}); awBew(a, 9); a.page('pdu'); D.getElementById('ek-er-lang').click(); zust(); } a.$("trkC.lang = null; S.allOut = {frisch:1}"); a.page('pdu'); D.getElementById('ek-er-lang').click(); zust(); a.$("trkC.lang = 'busy'"); a.page('pdu'); zust(); a.$('S.man = []; save()'); erFall(a, {spaet:369, frisch:300}); a.page('pdu'); zust(); a.$('S.man = []; save()'); a.page('pdu'); zust(); eq([...a.w.__iMiss.keys()], [], 'fehlende Übersetzungen'); } }
  a.noErrors();
});

test('Hinweis „erweg“: nur mit langer Fahrt, öffnet die Seite mit Fokus auf der ersten Fahrt; Suche findet ihn', async () => {
  const a = await awApp(), D = a.w.document, da = () => a.$("dykList().some(t => t[0] === 'erweg')"); awFahrt(a, 'x', 3, {m5:300}); eq(da(), false); awFahrt(a, 'y', 43, {m5:300, m5L:200}); eq(da(), false, 'zu alt'); awDu(a, 248, 2); eq(da(), true); const st = a.$('JSON.stringify([S.plan, S.p])');
  a.w.dykRun('erDyk()'); await a.tick(400); eq([a.$('pg'), D.activeElement.id], ['pdu', 'ek-er-lang']); eq(a.$('JSON.stringify([S.plan, S.p])'), st, 'nichts geändert'); a.$('goBack()'); eq(a.$('pg'), null, 'F82: zurück zum Ausgangsort Heute'); for (const q of ['Ermüdungsresistenz', 'Bestwert', 'Kurve']) ok(a.$(`srFind('${q}').some(h => h.k === 'erweg')`), q); await a.en(); ok(a.$("srFind('durability').some(h => h.k === 'erweg')")); a.noErrors();
});

/* Kurve, Grenzlinie und Texte aus dem gezeichneten Bild (in Einheiten der Grafik); liefert, was sich trifft */
const erTreffer = svg => { const s = svg.getBoundingClientRect(), k = 311 / s.width, F = e => { const r = e.getBoundingClientRect(), h = parseFloat(svg.ownerDocument.defaultView.getComputedStyle(e).fontSize), y = +e.getAttribute('y'); return [(r.left - s.left) * k, y - h * .72, (r.right - s.left) * k, y]; } /* Ziffernhöhe statt Zeilenhöhe */, zahl = d => [...d.matchAll(/([\d.]+) ([\d.]+)/g)].map(m => [+m[1], +m[2]]);
  const K = zahl(svg.querySelector('.er-ku').getAttribute('d')), bx = +svg.querySelector('.er-gr').getAttribute('d').match(/^M([\d.]+)/)[1], bw = svg.querySelector('.er-bw'), yf = bw && +bw.getAttribute('d').match(/^M30 ([\d.]+)/)[1], T = [...svg.querySelectorAll('.er-t')].map(e => [e.textContent, F(e), e]), aus = [];
  T.forEach(([t, r, e], i) => { if (bx > r[0] && bx < r[2]) aus.push('Grenze:' + t); if (yf && yf > r[1] && yf < r[3]) aus.push('Bestwert-Linie:' + t); T.slice(i + 1).forEach(([u, f]) => { if (r[0] < f[2] && r[2] > f[0] && r[1] < f[3] && r[3] > f[1]) aus.push(t + '/' + u); });
    if (K.some(([x2, y2], n) => n && [0, .25, .5, .75, 1].some(v => { const [x1, y1] = K[n - 1], x = x1 + (x2 - x1) * v, y = y1 + (y2 - y1) * v; return x > r[0] && x < r[2] && y > r[1] && y < r[3]; }))) aus.push('Kurve:' + t); }); return aus; };

test('Werte am Punkt: kein Text verdeckt Kurve, Grenzlinie, Bestwert-Linie oder anderen Text; 46 bis 97 %, Punkt an der Grenze, rechts, zweiter Gipfel links; „frisch“; DE und EN', async () => {
  const a = await awApp(), D = a.w.document; a.f.style.width = '375px'; await a.tick(30); let n = 0; const mist = [];
  for (const en of [false, true]) { if (en) await a.en(); a.page('pdu'); const bx = D.createElement('div'); bx.style.width = '311px'; D.getElementById('fx-er').appendChild(bx);
    for (const p of [.46, .5, .62, .75, .88, .92, .97, 0]) for (const E of [1700, 1917, 2300, 3200, 5000]) for (const wo of ['grenze', 'mitte', 'rechts']) for (const links of [0, .8, .95]) for (const H of [200, 170]) {
      const best = 369, w = Math.round(best * (p || 1)), x = {grenze:1338, mitte:(1335 + E - 60) / 2, rechts:E - 60}[wo], P = []; for (let i = 0; i * 3.4 < E - 50; i++) { const v = i * 3.4, g = (m, h) => Math.max(0, 1 - Math.abs(v - m) / 55) * h, ba = Math.min(170, w - 8) + 12 * Math.sin(v / 60) - 12; P.push({x:v, w:v < 1335 && links ? Math.max(ba, ba + g(x - 130 < 1200 ? x - 130 : 1200, best * links - ba)) : ba}); }
      P.forEach(q => { q.w += Math.max(0, 1 - Math.abs(q.x - x) / 55) * (w - q.w); }); P.push({x, w}); P.sort((q, r) => q.x - r.x); P.forEach(q => { if (q.x >= 1335) q.w = Math.min(q.w, w); });
      a.w.__q = [{w, best:p ? best : 0, gr:1335, H, id:'t'}, {E, best:{x, w}, P}]; bx.innerHTML = a.$('erGraf(__q[0], __q[1])'); const t = erTreffer(bx.querySelector('svg')); if (t.length) mist.push(JSON.stringify([en, p, E, wo, links, H]) + ' ' + t.join(', ')); n++; } }
  eq(mist.slice(0, 12), [], `${mist.length} von ${n}`); a.noErrors();
});

test('Fall des Nutzers: nichts unterbricht Kurve und Grenzlinie; Wattzahl rechts neben dem Punkt', async () => {
  const a = await awApp(), D = a.w.document; a.f.style.width = '375px'; await a.tick(30); for (const en of [false, true]) { if (en) await a.en(); a.$('S.man = []; save()'); erFall(a, {lang:{sec:11400, W:erMit(i => Math.round(168 + 22 * Math.sin(i / 410)), [9300, 230])}}); a.page('pdu'); const s = D.querySelector('#er-g-haupt svg'); eq(erTreffer(s), []); ok(+s.querySelector('.er-w').getAttribute('x') > +s.querySelector('.er-p').getAttribute('x')); } a.noErrors();
});

/* ---------- Aufbau der Grafiken (ekAnim), beide Seiten ---------- */
const erEl = (a, id) => a.w.document.getElementById(id), erKl = (a, id) => { const e = erEl(a, id); return e ? ['ek-an', 'ek-wart'].filter(k => e.classList.contains(k)).join(' ') : 'fehlt'; };
const erBis = async (a, f, ms = 2500) => { for (let t = 0; t < ms; t += 25) { if (f()) return true; await a.tick(25); } return false; };
const erGross = async a => { a.f.style.width = '375px'; a.f.style.height = '4000px'; await a.tick(40); }, erStil = (a, id) => [...erEl(a, id).querySelectorAll('.ek-az, .ek-ae, .ek-ax')].map(e => { const s = a.w.getComputedStyle(e); return [s.opacity, s.transform, s.strokeDasharray, s.strokeDashoffset].join(); });

test('Aufbau: bei jedem Seitenaufruf, nicht bei render(); mittendrin geht er an derselben Stelle weiter; Endbild wie ohne Aufbau', async () => {
  const a = await awApp(); await erGross(a); erFall(a); ekEin(a, ekRoh({vor:3, W:ekHalbF(7200, 180, 170), H:ekHalbF(7200, 128, 138), name:'Negativ'}), {id:'gl'}); a.$("[4, -6, 8, 5].forEach((d, i) => S.man.push({id:'k' + i, n:'Runde', day:iso(-30 + i * 6), ts:iso(-30 + i * 6) + 'T08:00:00.000Z', sec:5400, km:50, np:170 + i, hrAvg:130, vi:1.03, ef:1.31 + i / 50, dec:d})); save()");
  for (const [pg, ids] of [['pdu', ['er-g-haupt', 'er-z-lang', 'er-z-r1']], ['pef', ['ek-gd', 'ek-ge']]]) for (let mal = 0; mal < 2; mal++) {
    a.page(pg); ids.forEach(id => eq(erKl(a, id), 'ek-an ek-wart', id + ' beginnt im Anfangsbild, Aufruf ' + mal)); ok(await erBis(a, () => ids.every(id => erKl(a, id) === 'ek-an')), 'läuft: ' + ids.map(id => erKl(a, id)));
    await a.tick(250); a.$('render()'); const v = -parseFloat(erEl(a, ids[0]).style.getPropertyValue('--anv')); ok(erKl(a, ids[0]) === 'ek-an' && v >= 240 && v < 1500, 'weiter ab ' + v); /* jede noch laufende Bewegung ist um genau v vorgerückt; auf langsamen Rechnern dürfen die ersten schon fertig sein (dann ohne Animation) */
    const tl = [...erEl(a, ids[0]).querySelectorAll('.ek-az, .ek-ae, .ek-ax')], ms = x => { const f = parseFloat(x) || 0; return /ms$/.test(x.trim()) ? f : f * 1000; }, lf = tl.map(e => { const cs = a.w.getComputedStyle(e); return {an:e.getAnimations()[0], d:ms(cs.getPropertyValue('--d')), l:ms(cs.animationDuration)}; });
    ok(lf.some(q => q.an), 'läuft weiter'); lf.forEach(q => q.an ? ok(Math.abs(q.an.effect.getComputedTiming().delay - (q.d - v)) < 1, `Verzögerung ${q.an.effect.getComputedTiming().delay} statt ${q.d - v}`) : ok(q.d + q.l <= v + 200, `fehlt, obwohl noch nicht fertig: ${q.d} + ${q.l}, ${v}`));
    await a.tick(2300); const mit = ids.map(id => erStil(a, id)); a.$('render()'); ids.forEach(id => eq(erKl(a, id), '', id + ' steht still')); eq(mit, ids.map(id => erStil(a, id)), 'Endbild gleich'); ok(mit.flat().every(s => /^1,none,none/.test(s) || /^1,none,/.test(s)), 'nichts verschoben'); eq(a.w.document.querySelectorAll('.ek-an').length, 0); }
  /* beim Aufklappen einmal */
  a.page('pef'); await a.tick(50); erEl(a, 'ek-r-gl').click(); eq(erKl(a, 'ek-gf-gl'), 'ek-an ek-wart'); ok(await erBis(a, () => erKl(a, 'ek-gf-gl') === 'ek-an')); await a.tick(1900); a.$('render()'); eq(erKl(a, 'ek-gf-gl'), ''); a.page('pdu'); await a.tick(50); erEl(a, 'ek-er-r0').click(); eq(erKl(a, 'er-g-r0'), 'ek-an ek-wart'); a.noErrors();
});

test('Aufbau: Text ändert nur die Deckkraft; Stiele wachsen von der Null weg, auch negative', async () => {
  const a = await awApp(); await erGross(a); awEk(a, [4, -6, 8, 5], [28, 21, 14, 7]); a.page('pef'); const D = a.w.document, d = [...D.querySelectorAll('#ek-gd .ek-st')].map(e => e.getAttribute('d').match(/^M\S+ ([\d.]+)V([\d.]+)$/).slice(1).map(Number)); eq(new Set(d.map(q => q[0])).size, 1, 'alle beginnen auf der Nulllinie'); eq(d.map(([o, y]) => y > o), [false, true, false, false]);
  const z = [...D.querySelectorAll('#ek-gd .ek-st')].map(e => parseFloat(e.style.getPropertyValue('--d'))); ok(z.every((v, i) => !i || v > z[i - 1]), 'älteste zuerst'); erFall(a); a.page('pdu'); for (const p of ['pdu', 'pef']) { a.page(p); D.querySelectorAll('.ek-an text, .ek-az').forEach(e => { if (e.tagName === 'text') ok(!/ek-a[xz]/.test(e.getAttribute('class') || ''), e.textContent); else eq(e.getAttribute('pathLength'), '1'); }); } a.noErrors();
});

test('Aufbau erst bei Sichtbarkeit: Effizienz unter dem Bildschirm wartet, bis man dorthin scrollt; bleibt der Beobachter stumm, wird alles gezeigt', async () => {
  const a = await awApp(); a.f.style.width = '375px'; a.f.style.height = '640px'; awEk(a, [4, 6, 8, 5], [28, 21, 14, 7]); a.page('pef'); await a.tick(2600); a.$('render()'); eq(erKl(a, 'ek-ge'), 'ek-an ek-wart', 'wartet noch'); await a.tick(300);
  erEl(a, 'ek-ge').scrollIntoView({block:'center', behavior:'instant'}); ok(await erBis(a, () => erKl(a, 'ek-ge') === 'ek-an'), 'läuft nach dem Scrollen'); await a.tick(1900); a.$('render()'); eq(erKl(a, 'ek-ge'), '');
  a.$('window.IntersectionObserver = class { observe(){} unobserve(){} disconnect(){} }'); a.page('pef'); eq(erKl(a, 'ek-gd'), 'ek-an ek-wart'); await a.tick(1700); eq([erKl(a, 'ek-gd'), erKl(a, 'ek-ge')], ['', '']); a.$('render()'); eq(erKl(a, 'ek-gd'), '');
  a.$('window.IntersectionObserver = class { constructor(){ throw new Error("Probe"); } }'); a.page('pef'); await a.tick(20); eq([erKl(a, 'ek-gd'), erKl(a, 'ek-ge')], ['', ''], 'Fehler: sofort alles da');
  a.$('delete window.IntersectionObserver; window.IntersectionObserver = undefined'); a.page('pef'); eq(erKl(a, 'ek-gd'), '', 'ohne Beobachter');
});

test('Aufbau: „Bewegung reduzieren“ zeigt sofort alles; Laden ohne Aufbau, danach zeichnet sich die Kurve; Balken ohne Spur wachsen', async () => {
  const a = await awApp(), D = a.w.document; await erGross(a); erFall(a); a.$("window.__mm = window.matchMedia; window.matchMedia = q => /reduced-motion/.test(q) ? {matches:true} : __mm(q)"); for (const p of ['pdu', 'pef']) { a.page(p); eq(D.querySelectorAll('.ek-an').length, 0, p); } a.$('window.matchMedia = __mm');
  a.$("window.__r1 = trkC.lang; trkC.lang = 'busy'"); a.page('pdu'); eq(erKl(a, 'er-l-haupt'), '', 'Ladebalken stehen'); await a.tick(300); a.$('trkC.lang = __r1; render()'); eq([erKl(a, 'er-l-haupt'), erKl(a, 'er-g-haupt')], ['fehlt', 'ek-an ek-wart']); ok(await erBis(a, () => erKl(a, 'er-g-haupt') === 'ek-an'));
  a.$('trkC.lang = null'); a.page('pdu'); eq(erKl(a, 'er-b-haupt'), 'ek-an ek-wart'); ok(await erBis(a, () => erKl(a, 'er-b-haupt') === 'ek-an')); eq(D.querySelectorAll('#er-b-haupt .ek-ax').length, 2); a.noErrors();
});

test('Rat ohne Spur: „Die Grafik oben“ nur mit Kurve; Datei erneut hochladen bringt die Kurve; Garmin nur unter den Bedingungen von ekWegZu', async () => {
  const a = await awApp(), xml = `<?xml version="1.0"?><TrainingCenterDatabase><Activities><Activity Sport="Biking"><Id>x</Id><Lap><Track>${[...Array(541)].map((x, i) => `<Trackpoint><Time>${new Date(Date.UTC(2026, 10, 5, 8, 0, i * 20)).toISOString()}</Time><DistanceMeters>${i * 160}</DistanceMeters><AltitudeMeters>300</AltitudeMeters><HeartRateBpm><Value>140</Value></HeartRateBpm><Extensions><TPX><Watts>${i >= 450 && i < 465 ? 230 : 170}</Watts></TPX></Extensions></Trackpoint>`).join('')}</Track></Lap></Activity></Activities></TrainingCenterDatabase>`, datei = () => ({files:[new a.w.File([xml], 'runde.tcx')], value:''});
  await a.w.uploadRides(datei()); awFahrt(a, 'fr', 20, {m5:369}); const id = a.$('S.man[0].id'); a.page('pdu'); let t = ekAn(a, 'er-' + id); ok(/Die Grafik oben zeigt diese Fahrt/.test(t) && !/noch einmal hoch/.test(t), t);
  a.$(`trkC['${id}'] = null`); a.page('pdu'); t = ekAn(a, 'er-' + id); ok(!/Die Grafik oben/.test(t) && /Lade die Datei noch einmal hoch, dann kann die App die Kurve zeichnen/.test(t), t); await a.w.uploadRides(datei()); eq(a.$('S.man.length'), 1); a.page('pdu'); ok(a.w.document.querySelector('#er-g-haupt .er-ku'), 'Kurve nach erneutem Hochladen');
  a.$(`Object.assign(S.man[0], {src:'garmin', gid:'77'}); delete S.man[0].in; trkC['${id}'] = null; delete S.gm; save()`); a.page('pdu'); t = ekAn(a, 'er-' + id); ok(!/noch einmal hoch|von Garmin nach|Die Grafik oben/.test(t), t); a.$("S.gm = {mode:'web', ids:['77']}; S.gmBed = {v:1}"); a.page('pdu'); t = ekAn(a, 'er-' + id); ok(/lädt die App die Strecke von Garmin nach\. Reicht sie aus, steht danach hier die Kurve\./.test(t), t); a.$(`trkTried['${id}'] = 1`); a.page('pdu'); ok(!/von Garmin nach/.test(ekAn(a, 'er-' + id)), 'schon vergeblich versucht');
  a.$(`delete trkTried['${id}']`); a.w.__iMiss = new Map(); await a.en(); a.page('pdu'); t = ekAn(a, 'er-' + id); ok(/the curve will then appear here/.test(t), t); a.page('mehr'); eq([...a.w.__iMiss.keys()].filter(k => /Kurve|Garmin nach/.test(k)), []); a.noErrors();
});
