/* F58: Grafiken der Gesundheitsdaten im neuen Stil – Ringe auf „Heute“ (Sonderfälle, Wertmarke als Strich, Farbe nie nach Wert),
   einmaliges Aufzeichnen und „Bewegung reduzieren“, Chips der VO2max-Grafik. Nutzt die Helfer aus garmin-gesundheit.test.js (ht…) und
   auto-entlastung.test.js (ae…). */
R.file = 'garmin-gesundheit-grafik';
/* F62: Werte-Reihe filigran – Form je Wert (dünner Ring, 7-Tage-Linie, Zahl), Leer-Regel, Wörter, Hohlpunkt, Lücke, Mindestspanne */
const ggRinge = a => { a.$('navGo(null)'); return [...a.w.document.querySelectorAll('#hg-wz .hg-rg')].map(e => ({k:[...e.classList].find(c => /^hg-k-/.test(c)).slice(5), e,
  form:['hg-fr', 'hg-fs', 'hg-fz'].find(c => e.classList.contains(c)), zahl:e.querySelector('.hg-rgz').textContent.replace(/\s+/g, ' ').trim(), zus:(e.querySelector('.hg-rgx') || {}).textContent || '',
  band:!!e.querySelector('.hg-spb'), fill:e.querySelectorAll('.hg-rgf').length, linie:e.querySelectorAll('.hg-spl').length, punkt:e.querySelectorAll('.hg-spd').length, hohl:!!e.querySelector('.hg-spd.hohl'),
  leer:e.classList.contains('leer'), strich:!!e.querySelector('.hg-spl0, .hg-rgl')})); };
const ggR = (a, k) => ggRinge(a).find(q => q.k === k);
const ggStand = a => a.$('hgSt(), 0'); /* Stand einmal prüfen lassen (hgNorm), danach geänderte Werte bleiben roh */
const ggCy = q => +q.e.querySelector('.hg-spd').getAttribute('cy');

test('Werte-Reihe: Ring für Füllwerte, 7-Tage-Linie mit Band für HFV und Ruhepuls, keine Wertmarke, Ring endet beim Anteil', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$('S.hg.d[iso(0)].bw = 81; S.hg.d[iso(0)].sl = 432; save()');
  const R0 = ggRinge(a); eq(R0.map(q => q.k), ['sl', 'hv', 'rh', 'bb']); eq(R0.map(q => q.zahl), ['7:12', '60 ms', '50 /min', '81'], 'im Schlafring keine Einheit'); eq(R0.map(q => q.zus), ['letzte Nacht', 'normal', 'normal', 'morgens'], 'Zusätze');
  ok(/7:12 Stunden/.test(htVorl(ggR(a, 'sl').e)), 'Einheit vorgelesen');
  eq(R0.map(q => [q.form, q.fill, q.linie, q.band, q.punkt]), [['hg-fr', 1, 0, false, 0], ['hg-fs', 0, 1, true, 1], ['hg-fs', 0, 1, true, 1], ['hg-fr', 1, 0, false, 0]], 'Ring bei Schlaf/Body Battery, Linie mit Band bei HFV/Ruhepuls');
  eq(a.w.document.querySelectorAll('#hg-wz .hg-rgc, #hg-wz .hg-rgk, #hg-wz .hg-rgtk').length, 0, 'keine Wertmarke, keine Teilstriche');
  /* Schlaf: Skalenende 8 Std. (432/480 = 0,9), Bogen ab 12 Uhr im Uhrzeigersinn, dünn mit runden Enden */
  { const q = ggR(a, 'sl'), m = q.e.querySelector('.hg-rgf').getAttribute('d').match(/ ([\d.]+) ([\d.]+)$/), w = 2 * Math.PI * .9; near(+m[1], 28 + 24 * Math.sin(w), .02, 'Ende x'); near(+m[2], 28 - 24 * Math.cos(w), .02, 'Ende y');
    const cs = a.w.getComputedStyle(q.e.querySelector('.hg-rgf')); eq([cs.strokeWidth, cs.strokeLinecap], ['3px', 'round']); }
  /* Linie: 64 × 18, heutiger Punkt rechts, gefüllt */
  { const q = ggR(a, 'hv'), sv = q.e.querySelector('svg'); eq(sv.getAttribute('viewBox'), '0 0 64 18'); eq(sv.getAttribute('aria-hidden'), 'true'); near(+q.e.querySelector('.hg-spd').getAttribute('cx'), 60.5, .01); eq(q.hohl, false); }
  ok(!/Ziel|geschafft|%/.test(a.w.document.getElementById('fx-hswg').textContent), 'nie „Ziel“ oder Prozent');
  a.noErrors();
});

test('Werte-Reihe: Wörter normal/niedrig/hoch/erhöht, Hohlpunkt nur bei „auffällig“, Eventtag und Tapering ohne Wort, Leer-Regel gestrichelt', async () => {
  const a = await aeApp({on:false}); htSetz(a, {w:HT_HVD});
  let h = ggR(a, 'hv'); eq([h.zahl, h.zus, h.e.classList.contains('auf'), h.hohl], ['50 ms', 'niedrig', true, true], 'HFV unter dem Band: niedrig, hohler Punkt');
  a.$("S.p.subs = [{id:'k1', name:'K', date:iso(0), prio:'B'}]; save()"); h = ggR(a, 'hv'); eq([h.zus, h.hohl, h.band], ['', false, true], 'Eventtag: kein Wort, kein Hohlpunkt, Band bleibt'); a.$('S.p.subs = []; save()');
  htSetz(a, {w:{hv:70}}); h = ggR(a, 'hv'); eq([h.zus, h.hohl, h.e.classList.contains('auf')], ['hoch', false, false], 'HFV über dem Band: hoch, keine Wertung');
  htSetz(a); eq([ggR(a, 'hv').zus, ggR(a, 'rh').zus], ['normal', 'normal']);
  htSetz(a, {heute:HT_RH}); h = ggR(a, 'rh'); eq([h.zus, h.hohl], ['erhöht', true], 'Ruhepuls ab Mittel + 5: erhöht, hohl');
  htSetz(a, {heute:{rh:44}}); h = ggR(a, 'rh'); eq([h.zus, h.hohl], ['niedrig', false], 'unter dem Band: niedrig, nicht hohl');
  a.$('window.__ph = phases; phases = p => window.__ph(p).map(q => ({...q, key:"taper"}))'); htSetz(a, {w:HT_HVD}); h = ggR(a, 'hv'); eq([h.zus, h.band, h.hohl, h.linie], ['Tapering', false, false, 1], 'Tapering: Linie ohne Band und ohne Wort'); a.$('phases = window.__ph');
  htSetz(a); a.$('S.hg.d[iso(0)].rm = 1; save()'); h = ggR(a, 'rh'); eq([h.zahl, h.zus, h.leer, h.strich, h.linie, h.punkt, h.band], ['–', 'ohne Schlaf', true, true, 0, 0, false], 'Tagesminimum (beim Speichern entfernt, Merker rx bleibt): nur gestrichelter Platzhalter, „ohne Schlaf“');
  eq(a.$('[S.hg.d[iso(0)].rx, S.hg.d[iso(0)].rh, hgNorm(S.hg).d[iso(0)].rx, (hgPutz({x:{sl:480, rh:52, rx:1}}).x || {}).rx, (hgPutz({x:{rh:40}}).x || {}).rx]'), [1, undefined, 1, undefined, undefined], 'Merker rx: gespeichert, übersteht hgNorm, fällt bei gültigem Ruhepuls weg, ohne Uhr-Wert kein Merker');
  a.$('S.hg.d = hgMisch(S.hg.d, {[iso(0)]:{rh:50}}); S.hg.d = hgPutz(S.hg.d); save()'); eq([ggR(a, 'rh').zahl, a.$('S.hg.d[iso(0)].rx')], ['50 /min', undefined], 'gültiger Ruhepuls später: Merker weg, Wert da');
  htSetz(a); ggStand(a); a.$('S.hg.d[iso(0)].rm = 1'); eq(ggR(a, 'rh').zus, 'ohne Schlaf', 'ungültiger Tageswert noch da: ohne Schlaf');
  htSetz(a, {heute:{sl:null}}); eq(ggR(a, 'rh').zus, 'ohne Schlaf', 'Tageswert ohne gültigen Schlaf'); htSetz(a, {heute:{rh:null}}); h = ggR(a, 'rh'); eq([h.zahl, h.zus], ['–', 'kein Wert'], 'kein Tageswert'); ok(/Ruhepuls – kein Wert/.test(htVorl(h.e)), 'Grund vorgelesen');
  htSetz(a, {n:10}); eq([ggR(a, 'sl').zus, ggR(a, 'sl').fill, ggR(a, 'rh').zus, ggR(a, 'rh').band, ggR(a, 'rh').linie], ['im Aufbau', 1, 'im Aufbau', false, 1], 'unter 14 Nächten: Zahl, kein Band, Linie trotzdem');
  htSetz(a); a.$('[1, 2, 3, 4].forEach(k => { delete S.hg.d[iso(-k)].hv; }); save()'); h = ggR(a, 'hv'); eq([h.zahl, h.zus, h.strich, h.linie], ['–', 'zu wenige Werte', true, 0], 'HFV unter 4 Werten');
  htSetz(a); a.$('delete S.hg.d[iso(0)].hv; save()'); h = ggR(a, 'hv'); eq([h.zahl, h.zus, h.strich, h.punkt], ['–', 'heute kein Wert', true, 0], 'nur der heutige HFV-Wert fehlt: keine Linie (Leer-Regel)');
  htSetz(a); a.$('delete S.hg.d[iso(0)].sl; save()'); h = ggR(a, 'sl'); eq([h.zahl, h.zus, h.leer, h.strich, h.fill], ['–', 'kein Wert', true, true, 0], 'Schlaf fehlt: gestrichelter Ring');
  a.$('S.hg.d[iso(-1)].bw = 70; save()'); h = ggR(a, 'bb'); eq([h.zahl, h.zus, h.strich], ['–', 'kein Wert', true], 'Body Battery ohne Aufwachwert heute: kein Wert');
  a.$('navGo(null)'); eq(a.w.getComputedStyle(h.e.querySelector('.hg-rgl')).strokeDasharray !== 'none', true, 'gestrichelt');
  a.w.__iMiss = new Map(); await a.en(); htSetz(a, {n:10}); ggRinge(a); await a.tick(60); ok(/building up/.test(a.w.document.getElementById('hg-wz').textContent));
  htSetz(a, {w:HT_HVD, heute:HT_RH}); eq([ggR(a, 'hv').zus, ggR(a, 'rh').zus], ['low', 'raised']); htSetz(a, {w:{hv:70}, heute:{rh:44}}); eq([ggR(a, 'hv').zus, ggR(a, 'rh').zus], ['high', 'low']); htSetz(a); eq(ggR(a, 'hv').zus, 'normal');
  ok(/6 days ago/.test(ggR(a, 'hv').e.textContent), 'Verlauf vorgelesen auf Englisch'); htSetz(a); a.$('delete S.hg.d[iso(0)].hv; save()'); eq(ggR(a, 'hv').zus, 'no value today'); htSetz(a, {n:10}); eq(ggR(a, 'sl').zahl, '8:00'); ok(/8:00 hours/i.test(htVorl(ggR(a, 'sl').e)), 'Einheit englisch vorgelesen');
  htSetz(a, {heute:{sl:null}}); eq(ggR(a, 'rh').zus, 'without sleep'); htSetz(a, {heute:{rh:null}}); eq(ggR(a, 'rh').zus, 'no value'); htSetz(a); eq([ggR(a, 'sl').zus, ggR(a, 'wo').zus], ['last night', 'done']);
  await a.tick(60); eq([...a.w.__iMiss.keys()], [], 'englisch vollständig');
  a.noErrors();
});

test('7-Tage-Linie: Lücke gepunktet, unter 3 Punkten nur der heutige Punkt, Mindestspanne bei sehr stabiler HFV, HFV-Linie = Schnitt aus hgStufe', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$('delete S.hg.d[iso(-2)].hv; delete S.hg.d[iso(-3)].hv; save()');
  eq(a.$("hgReihe7('hv', hgSt().d, iso(0)).map(q => q.i)"), [0, 1, 2, 5, 6], 'Tage ohne eigenen Wert fehlen, nichts erfunden');
  eq(a.$("hgReihe7('hv', hgSt().d, iso(0)).map(q => q.v)"), a.$("[-6, -5, -4, -1, 0].map(i => hgStufe(S.hg.d, iso(i)).w.hv.s)"), 'Schnitt je Tag aus hgStufe');
  let h = ggR(a, 'hv'); ok(h.e.querySelector('.hg-gap'), 'Lücke als blasse gepunktete Verbindung'); eq(h.linie, 2, 'zwei Läufe');
  htSetz(a); a.$('[2, 3, 4, 5, 6].forEach(k => { delete S.hg.d[iso(-k)].rh; }); save()'); h = ggR(a, 'rh'); eq([h.zahl, h.linie, h.punkt, h.band], ['50 /min', 0, 1, true], 'zwei Punkte: keine Linie, nur heute mit Band');
  /* Profil „sehr stabile HFV“ (sd = 0,05): Grundfenster Mittel − 2 sd bis + 2,5 sd, Band 4 Einheiten hoch; 2 ms Unterschied bewegen den Punkt weniger als ein Viertel der Höhe */
  htSetz(a); eq(a.$('+hgBase(S.hg.d, iso(0)).hv.sd.toFixed(3)'), 0.05); h = ggR(a, 'hv'); near(ggCy(h), 3 + 12 * (1 - .1 / .225), .06, 'Mitte'); near(+h.e.querySelector('.hg-spb').getAttribute('height'), 4, .06, 'Band'); const y0 = ggCy(h);
  htSetz(a, {w:{hv:62}}); h = ggR(a, 'hv'); ok(Math.abs(ggCy(h) - y0) < 3 && Math.abs(ggCy(h) - y0) > .5, 'Rauschen klein: ' + (ggCy(h) - y0));
  htSetz(a, {w:{hv:40}}); h = ggR(a, 'hv'); ok(ggCy(h) <= 15.01 && ggCy(h) >= 2.99, 'weit darunter: Skala dehnt sich, Punkt im Bild'); const b = h.e.querySelector('.hg-spb'); ok(+b.getAttribute('y') >= 0 && +b.getAttribute('y') + +b.getAttribute('height') <= 18, 'Band ganz im Bild');
  /* Form: Nulllinie, Grundfenster −20 bis +20, gekappt bei −40/+35 */
  a.$("vzRows = () => ({today:iso(0), rows:Array.from({length:40}, (_, k) => ({day:iso(k - 30), ctl:50, atl:50, tsb:k > 30 ? 99 : k === 30 ? -60 : -5, f:k > 30}))}); hsSave({wg:['tsb', 'wo']}); render()");
  h = ggR(a, 'tsb'); eq([h.zahl, h.linie, h.band], ['−60', 1, false]); ok(h.e.querySelector('.hg-sp0'), 'Nulllinie'); near(ggCy(h), 15, .01, 'unter −40 am Rand gezeichnet'); eq(a.$("hgReihe7('tsb', null, iso(0)).length"), 7, 'keine Prognosezeilen');
  a.noErrors();
});

test('Werte-Reihe: Farbe je Messgröße nur auf Ring, Linie und Punkt, nie nach Wert; Zahl neutral', async () => {
  const a = await aeApp({on:false}), el = q => q.e.querySelector('.hg-rgf') || q.e.querySelector('.hg-spd'), farbe = () => ggRinge(a).map(q => { const cs = a.w.getComputedStyle(el(q)); return [q.k, q.e.querySelector('.hg-rgf') ? cs.stroke : cs.stroke !== 'none' ? cs.stroke : cs.fill]; });
  const bb = () => a.$('S.hg.d[iso(0)].bw = 81; save()');
  htSetz(a); bb(); const f0 = farbe(); eq(f0.map(q => q[0]), ['sl', 'hv', 'rh', 'bb']); htSetz(a, {w:HT_HVD, heute:HT_RH}); bb(); const f1 = farbe(); eq(f1, f0, 'auffällige Werte ändern keine Farbe');
  eq(new Set(f0.map(q => q[1])).size, f0.length, 'je Messgröße eine eigene Farbe');
  const zf = ggRinge(a).map(q => a.w.getComputedStyle(q.e.querySelector('.hg-rgz')).color); eq(new Set(zf).size, 1, 'Zahl überall gleich (neutral)');
  htSetz(a); const wo = () => { const q = ggR(a, 'wo'); ok(q, 'Woche auf Platz 4'); const f = q.e.querySelector('.hg-rgf'); return f ? a.w.getComputedStyle(f).stroke : null; };
  eq(ggRinge(a).map(q => q.k), ['sl', 'hv', 'rh', 'wo']); const ri = a.$('S.plan.map((x, i) => x && x.m > 0 ? i : -1).filter(i => i >= 0)'); ok(ri.length >= 3, 'Einheiten in der Woche');
  a.$(`S.done[${ri[0]}] = true; save()`); const c1 = wo(); ok(c1, 'Füllung bei erledigten Einheiten'); a.$(`S.done[${ri[1]}] = true; S.done[${ri[2]}] = true; save()`); eq(wo(), c1, 'Farbe unabhängig vom Wert');
  ok(!f0.map(q => q[1]).includes(c1), 'Woche mit eigener Farbe');
  a.noErrors();
});

test('Einlaufen (F66: Aufbau-Effekt hs-anim) nur beim ersten Öffnen am Tag; „Bewegung reduzieren“ schaltet es ab', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("localStorage.removeItem('relentless.hs.anim'); navGo('state')"); a.$('navGo(null)');
  const wz = a.w.document.getElementById('hg-wz'); ok(wz.classList.contains('hs-anim'), 'beim ersten Öffnen am Tag');
  eq(['.hg-rgf', '.hg-spl'].map(c => a.w.getComputedStyle(wz.querySelector(c)).animationName), ['hgZ', 'hgZ'], 'Ring und Linie zeichnen sich');
  a.$('render()'); ok(a.w.document.getElementById('hg-wz').classList.contains('hs-anim'), 'render() während des Aufbaus: läuft weiter (F66, Korrektur)');
  await a.tick(1900); a.$('render()'); ok(!a.w.document.getElementById('hg-wz').classList.contains('hs-anim'), 'nach dem Aufbau beim nächsten render() nicht noch einmal');
  a.$("navGo('state')"); a.$('navGo(null)'); ok(!a.w.document.getElementById('hg-wz').classList.contains('hs-anim'), 'Rückkehr auf „Heute“: nur einmal am Tag');
  a.$("hgRng = 30; navGo('state'); goPg('shg')"); ok(a.w.document.querySelector('svg.hg-ch.hg-zeich'), 'Verläufe zeichnen sich beim Öffnen der Seite auf');
  const regeln = [...a.w.document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }), rm = regeln.filter(r => r.media && /prefers-reduced-motion/.test(r.media.mediaText)).map(r => r.cssText).join(' ');
  ok(/\.hg-zeich \.hg-rgf/.test(rm) && /\.hg-zeich \.hg-ln/.test(rm) && /\.hg-zeich \.hg-rgf[^{]*\{[^}]*animation[^;]*none/.test(rm), 'reduzierte Bewegung: ' + rm.slice(0, 200));
  ok(/\.hs-anim \.hg-spl[^{]*\{[^}]*animation[^;]*none/.test(rm) && /\.hs-anim \.hg-rgf[^{]*\{[^}]*animation[^;]*none/.test(rm), 'reduzierte Bewegung auch für Ring und Linie der Werte-Reihe');
  a.noErrors(); const b = await boot({now:aeThu, store:a.store()}); ok(!b.w.document.getElementById('hg-wz').classList.contains('hs-anim'), 'Neustart am selben Tag: kein zweites Mal'); b.noErrors();
});

test('Gesundheitsseite unverändert: keine Linien der Werte-Reihe, Verläufe wie bisher', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("hgRng = 7; hgAuf = {s:true, b:true, a:true, v:true}; navGo('state'); goPg('shg')"); const D = a.w.document;
  eq(D.querySelectorAll('#app .hg-spl, #app .hg-sps, #app .hs-wz').length, 0, 'nichts aus der Werte-Reihe');
  ok(D.querySelector('svg.hg-ch.hg-neu .hg-ln'), 'Verlauf mit Linie'); eq(a.w.getComputedStyle(D.querySelector('svg.hg-ch.hg-neu .hg-ln')).strokeWidth, '3.4px', 'Linienstärke wie F58');
  a.noErrors();
});

test('VO2max-Grafik: Chip „Garmin (Schätzung)“ mindestens 44 pt, beim Start aus, blendet ein und aus; Testpunkte, Trend, Band und Wertschild', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$(`${HT_LAB}; vo2Add(vo2Make('L', iso(-80), 57, {weight:72, protocol:'Labor'}, {id:'vLab0', src:'manual'})); for (let i = 0; i < 30; i++) (S.hg.d[iso(-i)] = S.hg.d[iso(-i)] || {}).vo = 55; S.gmBed = {at:1, v:1}; save()`);
  const q = () => { a.$("navGo('state'); goPg('svo2')"); const D = a.w.document; return {sv:D.querySelector('#fx-v2hist svg.v2-ch'), c:D.getElementById('v2-lgG'), z:D.getElementById('v2-last')}; };
  let x = q(); ok(x.c.getBoundingClientRect().height >= 44, 'Tippfläche'); eq(x.c.getAttribute('aria-pressed'), 'false'); ok(x.sv.querySelector('.v2-gw.v2-aus'), 'ausgeblendet');
  ok(x.sv.querySelector('path.v2-tr.v2-L') && x.sv.querySelector('.hg-chip') && !x.sv.querySelector('.v2-eb'), 'Trend der Laborwerte, Wertschild, keine Fehlerbalken');
  ok(!x.sv.querySelector('.v2-tb') && !/Spanne/.test(a.w.document.querySelector('#fx-v2hist .v2-lgk').textContent) && !/Band:/.test(a.w.document.getElementById('fx-v2hist').textContent), 'Laborwerte ohne Spanne: kein Band, kein Eintrag „Spanne“, kein Satz dazu');
  ok(/^Zuletzt: Labor .+ · 60,0 ml\/kg\/min/.test(x.z.textContent), 'Zeile „Zuletzt“: ' + x.z.textContent);
  x.c.click(); x = q(); eq(x.c.getAttribute('aria-pressed'), 'true'); ok(!x.sv.querySelector('.v2-gw.v2-aus') && x.sv.querySelector('path.v2-GAl'), 'eingeblendet, Linie ungeglättet'); ok(!/C/.test(x.sv.querySelector('path.v2-GAl').getAttribute('d')), 'Garmin-Linie nicht geglättet');
  x.c.click(); x = q(); ok(x.sv.querySelector('.v2-gw.v2-aus'), 'wieder aus');
  a.noErrors();
});

/* Verläufe mit unruhigen Werten an allen Tagen (letzte Woche oben: Gewicht und Stress liegen am oberen Rand) */
const GG_TAGE = `{ let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, g = () => { let x = 0; for (let j = 0; j < 6; j++) x += rnd(); return x - 3; };
  for (let i = 0; i < 97; i++) { const o = i < 7; S.hg.d[iso(-i)] = {sl:Math.round(450 + 28 * g()), hv:Math.round(62 * Math.exp(.09 * g())), rh:Math.round(47 + 1.6 * g()), re:Math.round((14.2 + .5 * g()) * 10) / 10, bx:Math.round(88 + 5 * g()), st:o ? 60 - i : Math.round(28 + 6 * g()),
    sp:Math.round(8500 + 2500 * g()), kg:o ? 75 - i / 10 : Math.round((72.4 + .3 * g()) * 10) / 10, ox:Math.round(95 + g()), im:Math.round(25 + 20 * rnd()), iv:Math.round(15 + 25 * rnd())}; } }`;
const ggSeite = (a, n) => { a.$(`hgRng = ${n}; hgAuf = {s:true, b:true, a:true, v:true}; navGo('state'); goPg('shg')`); return [...a.w.document.querySelectorAll('svg.hg-ch')]; };
/* Daten wie in den Bildern der Design-Prüfung (Zufall mit festem Startwert); Atmung 30 Tage war dort der Fall „Schild verdeckt Endpunkt“ */
let ggSeed = 7; const ggRnd = () => { ggSeed = (ggSeed * 16807) % 2147483647; return ggSeed / 2147483647; };
const ggGauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += ggRnd(); return s - 3; };
function ggDaten(){
  ggSeed = 7;
  const d = {};
  for (let i = 0; i < 95; i++) {
    const hv = Math.round(Math.exp(Math.log(62) + .09 * ggGauss() - (i < 4 ? .06 : 0)));
    const sl = Math.round(450 + 28 * ggGauss()), rh = Math.round(47 + 1.6 * ggGauss());
    const pt = Math.round(sl * .18), pr = Math.round(sl * .22), pw = Math.round(14 + 6 * ggRnd()), e = {sl, hv, rh, st:Math.round(28 + 6 * ggGauss()), bx:Math.round(88 + 5 * ggGauss()), bn:Math.round(18 + 5 * ggGauss()), bw:Math.round(74 + 8 * ggGauss()), sp:Math.round(8500 + 2500 * ggGauss()),
      pt, pr, pl:sl - pt - pr, pw, aw:Math.round(2 + 3 * ggRnd()), ss:Math.round(78 + 8 * ggGauss()), re:Math.round((14.2 + .5 * ggGauss()) * 10) / 10, ox:Math.round(95 + ggGauss()), im:Math.round(25 + 20 * ggRnd()), iv:Math.round(15 + 25 * ggRnd()),
      xr:Math.round(560 + 60 * ggGauss()), xl:Math.round(300 + 40 * ggGauss()), xm:Math.round(120 + 30 * ggRnd()), xh:Math.round(40 + 20 * ggRnd()), xa:Math.round(90 + 30 * ggRnd()), xu:Math.round(30 + 20 * ggRnd())};
    if (i % 4 === 0) e.kg = Math.round((72.4 - i * .01 + .3 * ggGauss()) * 10) / 10;
    if (i % 3 === 0) e.vo = i > 30 ? 57 : i > 12 ? 58 : 59;
    if (i === 17 || i === 18 || i === 40 || i === 63 || i === 64 || i === 65) { delete e.hv; }
    d['__' + i] = e;
  }
  d.__0 = {...d.__0, sl:432, hv:58, rh:46, bw:78};
  return d;
}
const ggBild = a => { const D = ggDaten(); a.$(`(() => { const D = ${JSON.stringify(D)}, d = {}; Object.keys(D).forEach(k => { d[iso(-(+k.slice(2)))] = D[k]; }); S.hgOk = {at:Date.now(), v:1}; S.gmBed = {at:1, v:1}; S.hg = {v:1, last:Date.now(), d}; save(); })()`); };
/* Schild (rect.hg-chip) gegen Zeichenfläche, Linien (abgetastet), Balken und Endpunkt prüfen; ohne Schild: Wert in der Überschriftzeile */
function ggSchild(sv){
  const H = sv.viewBox.baseVal.height, W = sv.viewBox.baseVal.width, e = sv.querySelector('circle.hg-end'), kopf = sv.parentNode.querySelector('.hg-vt .hg-zul'), c = sv.querySelector('rect.hg-chip');
  if (!c) return {fehlt:true, kopf:!!kopf};
  const x = +c.getAttribute('x'), y = +c.getAttribute('y'), w = +c.getAttribute('width'), h = +c.getAttribute('height');
  const inn = (px, py) => px > x + .5 && px < x + w - .5 && py > y + .5 && py < y + h - .5; let linie = 0, balken = 0;
  sv.querySelectorAll('path.hg-ln, path.hg-gap').forEach(p => { const L = p.getTotalLength(); for (let l = 0; l <= L; l += 1) { const q = p.getPointAtLength(l); if (inn(q.x, q.y)) { linie++; break; } } });
  sv.querySelectorAll('rect.hg-bar').forEach(b => { const bx = +b.getAttribute('x'), by = +b.getAttribute('y'), bw = +b.getAttribute('width'), bh = +b.getAttribute('height'); if (bx < x + w && bx + bw > x && by < y + h && by + bh > y) balken++; });
  /* Abstand Endpunkt–Schild (kürzester); beim Balken ist der Endpunkt die Spitze des letzten Balkens */
  let ex, ey, er = 0; if (e) { ex = +e.getAttribute('cx'); ey = +e.getAttribute('cy'); er = +e.getAttribute('r'); } else { const bs = [...sv.querySelectorAll('rect.hg-bar')].pop(); ex = +bs.getAttribute('x') + +bs.getAttribute('width') / 2; ey = +bs.getAttribute('y'); }
  const ab = Math.hypot(Math.max(x - ex, 0, ex - x - w), Math.max(y - ey, 0, ey - y - h));
  return {innen:y >= 0 && y + h <= H && x >= 0 && x + w <= W, linie, balken, ende:ab < er, ab, kopf:!!(kopf && sv.parentNode.querySelector('.hg-vt .hg-zul')), y, h};
}

test('Wertschild: immer ganz in der Grafik, auch wenn der letzte Wert oben liegt (Gewicht, Stress 90 Tage)', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$(GG_TAGE + '; save()');
  [7, 30, 90].forEach(n => ggSeite(a, n).forEach(sv => { const r = ggSchild(sv); if (r.fehlt) return; ok(r.innen, `${n} Tage, ${sv.getAttribute('aria-labelledby')}: Schild innerhalb (y ${r.y})`); }));
  ['kg', 'st'].forEach(k => { ggSeite(a, 90); const sv = a.w.document.getElementById('hg-cl-' + k).previousElementSibling, r = ggSchild(sv); ok(r && r.y >= 0, k + ': oben nicht abgeschnitten'); });
  a.noErrors();
});

test('Wertschild verdeckt weder Linie noch Balken noch den Endpunkt und steht höchstens 48 Einheiten davon; sonst „zuletzt …“ in der Überschrift', async () => {
  const a = await aeApp({on:false});
  const pr = (n, wo) => ggSeite(a, n).forEach(sv => { const r = ggSchild(sv), id = sv.getAttribute('aria-labelledby'); if (r.fehlt) { ok(r.kopf, `${wo}, ${n} Tage, ${id}: ohne Schild steht der Wert in der Überschrift`); return; }
    eq([r.linie, r.balken, r.ende], [0, 0, false], `${wo}, ${n} Tage, ${id}: Schild frei`); ok(!r.kopf, 'nicht doppelt'); ok(r.ab <= 48.01, `${wo}, ${n} Tage, ${id}: Abstand ${r.ab.toFixed(1)}`); });
  htSetz(a); a.$(GG_TAGE + '; save()'); [7, 30, 90].forEach(n => pr(n, 'Testdaten'));
  ggBild(a); [7, 30, 90].forEach(n => pr(n, 'Bilddaten'));
  /* Fall aus dem Bild: Atmung 30 Tage */
  ggSeite(a, 30); const r = ggSchild(a.w.document.getElementById('hg-cl-re').previousElementSibling); ok(r.fehlt ? r.kopf : !r.ende && r.ab <= 48.01, 'Atmung 30 Tage: Endpunkt frei');
  /* kein Platz in der Nähe: kein Schild; die Überschrift nennt den Wert („zuletzt“, englisch „latest“) */
  eq(a.$("hgSchild(150, 100, '14,5 /min', [], 30, 300, 12, 184, Array.from({length:30}, (_, i) => [{x:30, y:10 + i * 6}, {x:300, y:10 + i * 6}]))"), '', 'zugestellt: kein Schild');
  ok(/zuletzt<\/span> <b data-noi18n>14,5 \/min<\/b>/.test(a.$("hgZul('re', '14,5 /min')")), 'Überschrift-Variante');
  a.noErrors();
});

test('HFV 90 Tage: Linie bleibt bei fehlenden Nächten zusammen (je Woche der nächstgelegene Schnitt)', async () => {
  const a = await aeApp({on:false}); htSetz(a);
  const hv = () => { ggSeite(a, 90); const sv = a.w.document.getElementById('hg-cl-hv').previousElementSibling, gap = sv.querySelector('path.hg-gap'); return {ln:sv.querySelectorAll('path.hg-ln7').length, gaps:gap ? (gap.getAttribute('d').match(/M/g) || []).length : 0}; };
  /* HFV fehlt immer am selben Wochentag */
  a.$(GG_TAGE + '; for (let i = 0; i < 97; i++) if (i % 7 === 3) delete S.hg.d[iso(-i)].hv; save()'); let x = hv(); eq([x.ln, x.gaps], [1, 0], 'fester Wochentag ohne Wert: eine durchgehende Linie');
  /* 20 % Lücken: höchstens so viele Unterbrechungen wie echte Lücken ab 2 Tagen */
  a.$(GG_TAGE + '; for (let i = 0; i < 97; i++) if ((i * 7) % 10 < 2) delete S.hg.d[iso(-i)].hv; save()');
  const echt = a.$('(() => { let n = 0, run = 0; for (let i = 89; i >= 0; i--) { if (S.hg.d[iso(-i)].hv == null) run++; else { if (run >= 2) n++; run = 0; } } return n + (run >= 2 ? 1 : 0); })()');
  x = hv(); ok(x.ln >= 1, 'Linie vorhanden'); ok(x.gaps <= echt && x.ln - 1 <= echt, `Unterbrechungen ${x.gaps} höchstens echte Lücken ${echt}`);
  /* eine echte Lücke von 10 Tagen bleibt sichtbar */
  a.$(GG_TAGE + '; for (let i = 30; i < 40; i++) delete S.hg.d[iso(-i)].hv; save()'); x = hv(); eq([x.ln, x.gaps], [2, 1], 'lange Lücke: unterbrochen');
  a.noErrors();
});

test('Achse: Höchstwert 0 beginnt nicht unter 0', async () => {
  const a = await aeApp({on:false}); eq(a.$('JSON.stringify(hgTicks(0, 0, {}))') && JSON.parse(a.$('JSON.stringify(hgTicks(0, 0, {}))')).lo, 0); ok(JSON.parse(a.$('JSON.stringify(hgTicks(0, 0, {}))')).v.every(v => v >= 0), 'keine negativen Hilfslinien');
  const t3 = JSON.parse(a.$('JSON.stringify(hgTicks(0, 3, {}))')); eq(t3.lo, 0, 'Werte ab 0: Achse ab 0'); ok(t3.v.every(v => v >= 0));
  a.noErrors();
});
