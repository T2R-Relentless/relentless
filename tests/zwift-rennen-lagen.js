/* F91, Bilder „Zwift-Rennen im Trainingsplan“ (Strategie claude/plan-zwift-rennen-2027-01-01.md), hell, dunkel und Englisch, 375 pt.
   Aufruf: python3 tools/test.py --skript=tests/zwift-rennen-lagen.js
   Bilder: claude/bilder/zwift-<ansicht>-<hell|dunkel|en>.png. Ausgabe: je Bild Tippflächen unter 44 pt, waagerechter Überlauf, Laufzeitfehler.
   Alles kommt aus der App, nichts ist für das Bild vorbereitet: Eingabe in der Planung, Liste, Serie im laufenden Plan über den Vorschlag
   mit Wochenvergleich, Renneinheit mit Ersatz der harten Einheit, Abraten in der Erholungswoche (Woche und „Heute“), Knopf und Fenster
   „Stattdessen Zwift-Rennen“. Die Fitness-Checks der Wochen 5 und 13 gelten als gemacht (p.testDone), sonst holte der Plan sie im
   Zeitsprung des Skripts nach. */
const out = [];
const dat = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-06-13', dist:150, hm:2000, fmt:'mara', ftp:260, weight:75, hours:8, commuter:false, commute:[false, false, false, false, false, false, false], season:true};
const SERIE = {evId:'', name:'', date:'', prio:'C', dist:'', hm:'', kind:'zw', zrep:'week', zwd:1, zmin:'40', zto:'2027-03-30', zf:'krit'};
const EINMAL = {evId:'', name:'', date:'2027-02-17', prio:'C', dist:'', hm:'', kind:'zw', zrep:'once', zmin:'30', zf:'berg'};
const B = {evId:'', name:'Rund um den Baldeneysee', date:'2027-04-18', prio:'B', dist:'95', hm:'900'};
/* Bildausschnitt: von top bis top + height der Seite (wie shot in harness.js, nur mit Versatz) */
async function teil(app, name, top, height, fenster){ /* fenster: Bildschirmhöhe statt ganzer Seite, damit ein Dialog (position:fixed) wie am Gerät sitzt */
  const width = 375, scale = 2, f = app.f; f.style.width = width + 'px'; f.parentNode.style.width = width + 'px'; await app.tick(60);
  const d = app.w.document, ruhe = d.createElement('style'); ruhe.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; d.head.appendChild(ruhe); await app.tick(40); /* Aufbau-Effekte der Grafiken im Standbild fertig zeigen */
  const H = fenster ? height : Math.min(6000, d.documentElement.scrollHeight); top = Math.max(0, Math.round(top)); height = Math.round(Math.min(height, H - top));
  const html = new XMLSerializer().serializeToString(d.documentElement).replace(/<script[\s\S]*?<\/script>/gi, '').replace(/:root/g, 'html');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}"><foreignObject width="100%" height="100%">${html}</foreignObject></svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
  const c = document.createElement('canvas'); c.width = width * scale; c.height = height * scale; const g = c.getContext('2d'); g.scale(scale, scale);
  g.fillStyle = app.w.getComputedStyle(d.body).backgroundColor; g.fillRect(0, 0, width, height); g.drawImage(img, 0, -top);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  ruhe.remove(); const r = await fetch(`../claude/bilder/${name}.png`, {method:'PUT', body:blob}); if (!r.ok) throw new Error('Bild nicht gespeichert: HTTP ' + r.status);
  return `claude/bilder/${name}.png`;
}
const Y = (a, sel, unten) => a.$(`(() => { const e = typeof (${sel}) === 'string' ? document.querySelector(${sel}) : (${sel}); if (!e) return -1; const r = e.getBoundingClientRect(); return Math.round((${unten ? 'r.bottom' : 'r.top'}) + scrollY); })()`);
/* Prüfwerte im Bereich sel: sichtbare Knöpfe und Felder unter 44 pt, Elemente über den rechten Rand */
const pruef = (a, sel) => JSON.parse(a.$(`(() => { const R = document.querySelector(${JSON.stringify(sel)}); if (!R) return '{"fehlt":1}';
  const k = [...R.querySelectorAll('button, select, input, summary')].filter(b => b.getClientRects().length).map(b => [b.textContent.trim().slice(0, 24) || b.getAttribute('aria-label') || b.tagName, Math.round(b.getBoundingClientRect().height), Math.round(b.getBoundingClientRect().width)]).filter(q => q[1] < 44 || q[2] < 44);
  const u = [...R.querySelectorAll('*')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > 375.5 && !e.closest('svg')).map(e => e.tagName + ':' + (e.textContent || '').trim().slice(0, 20)).slice(0, 5);
  return JSON.stringify({unter44:k, ueberlauf:u, breite:document.documentElement.scrollWidth}); })()`));
const SPR = [['hell', 'light', 0], ['dunkel', 'dark', 0], ['en', 'light', 1]];

for (const [nm, th, en] of SPR) {
  /* ---------- 1 und 2: Eingabe und Liste in der Planung (Schritt „Event“) ---------- */
  const a = await boot({now:at(2026, 11, 9)});
  a.$(`S = load(true); S.d = Object.assign(S.d, ${JSON.stringify(dat)}); S.theme = '${th}'; S.step = 4; render()`);
  if (en) await a.en();
  const form = async (name, f) => {
    a.$(`subForm = ${JSON.stringify(f)}; subMsg = ''; render()`); a.f.style.width = '375px'; await a.tick(120);
    const lab = "[...document.querySelectorAll('#season-ev > p')].find(e => /Eigenes Rennen eintragen|Add your own race/.test(e.textContent))", t = Y(a, lab), b = Y(a, "'#season-ev'", 1);
    out.push({bild:await teil(a, `zwift-${name}-${nm}`, t - 20, b - t + 36), ...pruef(a, '#season-ev div[style*="dashed"]'), fehler:a.errs().filter(x => !/gesperrt/.test(x))});
  };
  await form('eingabe-einmalig', EINMAL);
  if (!en) {
    await form('eingabe-serie', SERIE);
    a.$(`subForm = ${JSON.stringify(B)}; subAdd(); subForm = ${JSON.stringify(SERIE)}; subAdd(); render()`); a.f.style.width = '375px'; await a.tick(120);
    const lab = "[...document.querySelectorAll('#season-ev > p')].find(e => /Eigenes Rennen eintragen/.test(e.textContent))";
    out.push({bild:await teil(a, `zwift-liste-${nm}`, Y(a, "'#season-ev'") - 16, Y(a, lab) - Y(a, "'#season-ev'") + 4), ...pruef(a, '#season-ev .space-y-2'), eintraege:a.$('S.d.subs.length'), fehler:a.errs().filter(x => !/gesperrt/.test(x))});
  } else { await form('eingabe-serie', SERIE); a.$(`subForm = ${JSON.stringify(B)}; subAdd(); subForm = ${JSON.stringify(SERIE)}; subAdd()`); }
  /* Die Serie kommt im laufenden Plan über den Vorschlag dazu (unten), der Plan startet nur mit dem B-Rennen */
  a.$(`zwrSerDel(S.d.subs.find(s => s.ser).ser)`);
  a.w.finish(); a.noErrors('Plan anlegen'); a.$('S.p.testDone = [5, 13]; S.d.testDone = [5, 13]; save()');
  const feh = () => a.errs().filter(x => !/gesperrt/.test(x));
  const lage = async (y, m, d, pg) => { a.setNow(at(y, m, d)); a.w.render(); a.page(pg); a.$(`S.theme = '${th}'; render()`); if (en) await a.en(); a.f.style.width = '375px'; await a.tick(200); };

  /* ---------- 3: laufender Plan, Montag 01.02.2027 (Woche 13): Serie dienstags über „Saison und Events“, Vorschlag, Liste ---------- */
  await lage(2027, 2, 1, 'event'); a.w.goPg('ev-subs'); await a.tick(200);
  a.$(`zwrNeuOpen(); zwrNeuSet('zrep', 'week'); zwrNeuSet('zwd', 1); zwrNeuSet('zmin', '40'); zwrNeuSet('zto', '2027-03-30', 1)`); await a.tick(200);
  out.push({bild:await teil(a, `zwift-lauf-eingabe-${nm}`, 0, 760, true), ...pruef(a, '.exov'), fehler:feh()});
  a.w.zwrNeuGo(); await a.tick(300);
  out.push({bild:await teil(a, `zwift-lauf-vorschlag-${nm}`, 0, 760, true), wochen:a.$('zwrProp ? zwrProp.weeks.length : -1'), ...pruef(a, '.exov'), fehler:feh()});
  a.w.zwrPropGo(); await a.tick(300);
  out.push({bild:await teil(a, `zwift-lauf-liste-${nm}`, Y(a, "'#fx-zwrs'") - 12, Y(a, "'#fx-zwrs'", 1) - Y(a, "'#fx-zwrs'") + 24), rennen:a.$('zwrAkt(S.p).length'), ...pruef(a, '#fx-zwrs'), fehler:feh()});
  a.$('evUndo = null');

  /* ---------- 4: Woche mit Rennen am Dienstag (Aufbau, Woche 14, Montag 08.02.2027) ---------- */
  const woche = async (name, y, m, d, tag, o = {}) => {
    await lage(y, m, d, 'week'); if (o.det) a.det(tag); else a.tag(tag); await a.tick(200);
    const t = o.von ? Y(a, o.von) - 12 : 0, b = o.bis ? Y(a, o.bis, 1) + 12 : a.$('document.documentElement.scrollHeight');
    out.push({bild:await teil(a, `zwift-${name}-${nm}`, t, b - t), woche:a.$('S.wk'), plan:a.$(`S.plan.map((x, i) => SD[i] + ' ' + (x.zw ? 'Zwift' : x.t) + (x.m || '')).join(', ')`), ...pruef(a, o.pr || '#app'), fehler:feh()});
  };
  await woche('woche', 2027, 2, 8, 1, {bis:"'#fx-wkt'"});
  await woche('einheit', 2027, 2, 8, 1, {det:1, von:"'#fx-wkt'", bis:"'#fx-wkt'", pr:'#fx-wkt'});
  if (en) continue;
  /* ---------- 5: Abraten in der Erholungswoche (Woche 16), auch auf „Heute“ am Renntag; 6: spontan an der harten Einheit am Donnerstag nach Ende der Serie (Woche 22) ---------- */
  await woche('abraten', 2027, 2, 22, 1, {bis:"'#fx-zwr'"});
  await lage(2027, 2, 23, null);
  out.push({bild:await teil(a, `zwift-heute-${nm}`, Y(a, "'#fx-zwrh'") - 12, Y(a, "'#fx-zwrh'", 1) - Y(a, "'#fx-zwrh'") + 24), ...pruef(a, '#fx-zwrh'), fehler:feh()});
  await woche('spontan', 2027, 4, 5, 3, {det:1, von:"'#fx-wkt'", bis:"'#fx-wkt'", pr:'#fx-wkt'});
  a.$('zwrStattOpen(3)'); await a.tick(200);
  out.push({bild:await teil(a, `zwift-spontan-fenster-${nm}`, 0, 760, true), ...pruef(a, '.exov'), fehler:feh()});
}
/* ---------- Korrekturrunde 1: Rennen am Long-Ride-Tag (Hinweis, Eingabe mit Warnzeile), Woche ohne harte Einheit, Abraten im Fenster
   „Stattdessen Zwift-Rennen“, Woche mit verlegter harter Einheit. Je hell, dunkel und Englisch. ---------- */
const EIN = (id, date, min) => `S.p.subs = [...(S.p.subs || []), {id:'${id}', name:'Zwift-Rennen', date:'${date}', prio:'C', kind:'zw', zf:'krit', min:${min}, dist:0, hm:0}]; S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); save()`;
for (const [nm, th, en] of SPR) {
  const neuApp = async (d, y, m, tg, pg, vor) => { const a = await boot({now:at(2026, 11, 9)}); makePlan(a, d); a.$('S.p.testDone = [5, 13]; S.d.testDone = [5, 13]; save()'); if (vor) a.$(vor);
    a.setNow(at(y, m, tg)); a.w.render(); a.page(pg); a.$(`S.theme = '${th}'; render()`); if (en) await a.en(); a.f.style.width = '375px'; await a.tick(200); return a; };
  const feh = a => a.errs().filter(x => !/gesperrt/.test(x)), plan = a => a.$(`S.plan.map((x, i) => SD[i] + ' ' + (x.zw ? 'Zwift' : x.t) + (x.m || '')).join(', ')`);
  /* 7: Rennen am Sonntag (Long Ride), Montag 08.03.2027 (Woche 18): Hinweis in der Woche, danach „Rennen fahren“ und die Renneinheit */
  { const a = await neuApp(dat, 2027, 3, 8, 'week', EIN('zl', '2027-03-14', 40));
    out.push({bild:await teil(a, `zwift-longtag-${nm}`, 0, Y(a, "'#fx-zwr'", 1) + 12), plan:plan(a), ...pruef(a, '#fx-zwr'), fehler:feh(a)});
    a.$(`zwrTrotz('zl', 'long')`); a.page('week'); if (en) await a.en(); a.det(6); await a.tick(200);
    out.push({bild:await teil(a, `zwift-longtag-rennen-${nm}`, Y(a, "'#fx-wkt'") - 12, Y(a, "'#fx-wkt'", 1) - Y(a, "'#fx-wkt'") + 24), plan:plan(a), ...pruef(a, '#fx-wkt'), fehler:feh(a)});
    /* 8: Eingabe im laufenden Plan mit Warnzeile (Serie sonntags) */
    a.w.goPg('event'); a.w.goPg('ev-subs'); await a.tick(200);
    a.$(`zwrNeuOpen(); zwrNeuSet('zrep', 'week'); zwrNeuSet('zwd', 6); zwrNeuSet('zmin', '40'); zwrNeuSet('zto', '2027-04-30', 1)`); if (en) await a.en(); await a.tick(200);
    out.push({bild:await teil(a, `zwift-eingabe-longtag-${nm}`, 0, 760, true), ...pruef(a, '.exov'), fehler:feh(a)}); }
  /* 9: Plan ohne harte Einheit (Fitness „Gesund bleiben“), Rennen am Mittwoch: Hinweis in der Woche und Abschnitt auf „Saison und Events“ */
  { const a = await neuApp({goal:'fitness', ffocus:'health', ftp:240, weight:75, hours:5}, 2026, 11, 16, 'week', EIN('zo', '2026-11-18', 40));
    out.push({bild:await teil(a, `zwift-ohne-hart-${nm}`, 0, Y(a, "'#fx-zwr'", 1) + 12), plan:plan(a), ...pruef(a, '#fx-zwr'), fehler:feh(a)});
    a.w.goPg('event'); a.w.goPg('ev-subs'); if (en) await a.en(); await a.tick(200);
    out.push({bild:await teil(a, `zwift-ohne-hart-saison-${nm}`, Y(a, "'#fx-zwrs'") - 12, Y(a, "'#fx-zwrs'", 1) - Y(a, "'#fx-zwrs'") + 24), ...pruef(a, '#fx-zwrs'), fehler:feh(a)}); }
  /* 10: „Stattdessen Zwift-Rennen“ in der Erholungswoche (Woche 16, Montag 22.02.2027): Abraten im Fenster */
  { const a = await neuApp(dat, 2027, 2, 22, 'week'); a.$(`zwrStattOpen(S.plan.findIndex(zwrStattOk))`); if (en) await a.en(); await a.tick(200);
    out.push({bild:await teil(a, `zwift-spontan-abraten-${nm}`, 0, 760, true), plan:plan(a), ...pruef(a, '.exov'), fehler:feh(a)}); }
  /* 11: Rennen am Mittwoch (Woche 18): harte Einheit vom Donnerstag auf den Freitag verlegt, VO2max-Einheit am Dienstag ersetzt */
  { const a = await neuApp(dat, 2027, 3, 8, 'week', EIN('zm', '2027-03-10', 40)); a.tag(4); await a.tick(200);
    out.push({bild:await teil(a, `zwift-verlegt-${nm}`, 0, Y(a, "'#fx-wkt'", 1) + 12), plan:plan(a), ...pruef(a, '#app'), fehler:feh(a)}); }
}
/* ---------- Korrekturrunde 2: die übrigen Abraten-Kästen (krank, Wiedereinstieg, zweites Rennen, ein harter Tag mehr, Ruhetag weniger,
   Belastung, 8 Rennwochen, harter Vortag, Wochenend-Block), die Zeile „Rennen statt zwei harter Einheiten“, „Heute“ am Renntag mit Caden
   (mit und ohne Abraten), der Vorschlag für eine Serie am Long-Ride-Tag und das Fenster „Neu in dieser Version“. Je hell, dunkel, Englisch. ---------- */
const ZW = (id, date, min, zf) => `{id:'${id}', name:'Zwift-Rennen', date:'${date}', prio:'C', kind:'zw', zf:'${zf || 'krit'}', min:${min || 40}, dist:0, hm:0}`;
const REIN = L => `S.p.subs = [...(S.p.subs || []), ${L.join(', ')}]; S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); save()`;
const PEND57 = {...dat, birthYear:1970, commuter:true, commute:[true, true, true, true, true, false, false], commuteMin:40};
for (const [nm, th, en] of SPR) {
  /* d: Plan, td: gemachte Fitness-Checks, jetzt: [Jahr, Monat, Tag], vor: Code vor dem Zeitsprung (Rennen eintragen), nach: Code am Tag selbst */
  const app2 = async (d, td, jetzt, pg, vor, nach) => { const a = await boot({now:at(2026, 11, 9)}); makePlan(a, d); a.$(`S.p.testDone = ${JSON.stringify(td)}; S.d.testDone = ${JSON.stringify(td)}; save()`); if (vor) a.$(vor);
    a.setNow(at(...jetzt)); a.w.render(); if (nach) { a.$(nach); await a.tick(100); } a.page(pg); a.$(`S.theme = '${th}'; render()`); if (en) await a.en(); a.f.style.width = '375px'; await a.tick(200); return a; };
  const feh = a => a.errs().filter(x => !/gesperrt/.test(x)), plan = a => a.$(`S.plan.map((x, i) => SD[i] + ' ' + (x.zw ? 'Zwift' : x.t) + (x.m || '')).join(', ')`);
  const kasten = async (name, a) => { const t = Y(a, "'#fx-zwr'"); out.push({bild:t < 0 ? 'FEHLT: ' + name : await teil(a, `zwift-${name}-${nm}`, t - 12, Y(a, "'#fx-zwr'", 1) - t + 24), text:a.$(`(document.querySelector('#fx-zwr') || {innerText:''}).innerText.replace(/\\n+/g, ' | ')`), plan:plan(a), ...pruef(a, '#fx-zwr'), fehler:feh(a)}); };
  /* 12: krank gemeldet am Dienstag, Rennen am Mittwoch (Woche 14) */
  await kasten('rat-krank', await app2(dat, [5, 13], [2027, 2, 9], 'week', REIN([ZW('zk', '2027-02-10')]), `feelDay(1, 'sick')`));
  /* 13: Wiedereinstieg (Fitness „Wieder einsteigen“, Woche 2) */
  await kasten('rat-wiedereinstieg', await app2({goal:'fitness', ffocus:'restart', ftp:200, weight:75, hours:5}, [], [2026, 11, 16], 'week', REIN([ZW('zw', '2026-11-18')])));
  /* 14: zweites Rennen der Woche (Dienstag und Donnerstag, Woche 18) */
  await kasten('rat-zweites', await app2(dat, [5, 13], [2027, 3, 8], 'week', REIN([ZW('za', '2027-03-09'), ZW('zb', '2027-03-11', 40, 'berg')])));
  /* 15: ein harter Tag mehr: Woche mit Fitness-Check (Woche 5), Rennen am Donnerstag */
  await kasten('rat-mehr', await app2(dat, [], [2026, 12, 7], 'week', REIN([ZW('zm', '2026-12-10')])));
  /* 16: Ruhetag weniger: Pendlerin, 57 Jahre, zwei Ruhetage je Woche; Rennen am freien Montag (Woche 14) */
  await kasten('rat-ruhetag', await app2(PEND57, [4, 10], [2027, 2, 8], 'week', REIN([ZW('zr', '2027-02-08')])));
  /* 17: Belastung: 90 Min. Rennen am Montag (Woche 17) */
  await kasten('rat-belastung', await app2(dat, [5, 13], [2027, 3, 1], 'week', REIN([ZW('zb', '2027-03-01', 90)])));
  /* 18: 8 Rennwochen in Folge: Serie dienstags seit Woche 2, Woche 10 */
  await kasten('rat-serie', await app2(dat, [5, 13], [2027, 1, 11], 'week', `subForm = ${JSON.stringify({...SERIE, zto:'2027-03-30'})}; (() => { const R = zwrBau(S.p, {...subForm}, '2026-11-17'); zwrEin(S.p, R); S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); S.d.zwSer = JSON.parse(JSON.stringify(S.p.zwSer)); save(); })()`));
  /* 19: harter Vortag: heute Dienstag mit VO2max, Rennen für morgen über den Vorschlag eingetragen (Woche 14) */
  { const a = await app2(dat, [5, 13], [2027, 2, 9], 'week'); a.$(`zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-02-10', 1); zwrNeuGo(); zwrPropGo(); evUndo = null; render()`); a.page('week'); if (en) await a.en(); await a.tick(200); await kasten('rat-vortag', a); }
  /* 20: Wochenend-Block (Woche 23): Rennen am Samstag; Rennen am Mittwoch mit der Zeile „Rennen statt zwei harter Einheiten“ */
  await kasten('rat-block', await app2({...dat, wkBlk:true}, [5, 13, 21], [2027, 4, 12], 'week', REIN([ZW('zs', '2027-04-17')])));
  { const a = await app2({...dat, wkBlk:true}, [5, 13, 21], [2027, 4, 12], 'week', REIN([ZW('zz', '2027-04-14')])); a.det(2); await a.tick(200);
    out.push({bild:await teil(a, `zwift-statt-zwei-${nm}`, Y(a, "'#fx-wkt'") - 12, Y(a, "'#fx-wkt'", 1) - Y(a, "'#fx-wkt'") + 24), plan:plan(a), ...pruef(a, '#fx-wkt'), fehler:feh(a)}); }
  /* 21: „Heute“ am Renntag mit Caden: ohne Abraten (Mittwoch, Woche 14) und mit Abraten (Erholungswoche 16, Dienstag) */
  for (const [name, tag, date] of [['heute-renntag', [2027, 2, 10], '2027-02-10'], ['heute-renntag-abraten', [2027, 2, 23], '2027-02-23']]) {
    const a = await app2(dat, [5, 13], tag, null, REIN([ZW('zh', date)])); const K = "document.querySelector('#fx-cokern').closest('section, .panel')", k0 = Y(a, K), z0 = Y(a, "'#fx-zwrh'"), o = Math.min(k0, z0 < 0 ? k0 : z0), u = Math.max(Y(a, K, 1), Y(a, "'#fx-zwrh'", 1));
    /* Ausschnitt vom Hinweis (falls da) bis zum Ende der Karte von Caden; die Karten dazwischen gehören zum Bild */
    out.push({bild:await teil(a, `zwift-${name}-${nm}`, o - 12, Math.min(1500, u - o + 24)), caden:a.$(`(document.querySelector('#fx-cokern') || {innerText:''}).innerText`), kasten:a.$(`(document.querySelector('#fx-zwrh') || {innerText:''}).innerText.replace(/\\n+/g, ' | ')`), plan:plan(a), ...pruef(a, '#app'), fehler:feh(a)}); }
  /* 22: Vorschlag für eine Serie am Long-Ride-Tag (sonntags): nur der Satz und „Eintragen“ */
  { const a = await app2(dat, [5, 13], [2027, 3, 8], 'event'); a.w.goPg('ev-subs'); await a.tick(200);
    a.$(`zwrNeuOpen(); zwrNeuSet('zrep', 'week'); zwrNeuSet('zwd', 6); zwrNeuSet('zmin', '40'); zwrNeuSet('zto', '2027-04-30', 1); zwrNeuGo()`); if (en) await a.en(); await a.tick(200);
    out.push({bild:await teil(a, `zwift-vorschlag-longtag-${nm}`, 0, 760, true), text:a.$(`document.querySelector('.exov .exbox').innerText.replace(/\\n+/g, ' | ')`), ...pruef(a, '.exov'), fehler:feh(a)}); }
  /* 23: „Neu in dieser Version“ (Eintrag 305) */
  { const a = await app2(dat, [5, 13], [2027, 2, 8], null); a.$(`wnShow = {from:303, auto:true}; render()`); if (en) await a.en(); await a.tick(200);
    out.push({bild:await teil(a, `zwift-neuigkeiten-${nm}`, 0, 760, true), text:a.$(`(document.querySelector('.exov .exbox') || document.querySelector('#wnGo').closest('div')).innerText.replace(/\\n+/g, ' | ').slice(0, 400)`), ...pruef(a, '.exov'), fehler:feh(a)}); }
}
/* ---------- Korrekturrunde 3: Abraten-Kasten „Fitness-Check ohne Platz“ (kt). Plan ab 50 (zwei Tage Abstand), Woche 4 mit Fitness-Check am
   Dienstag, Rennen am Donnerstag, Montag 30.11.2026. Hell, dunkel und Englisch. ---------- */
for (const [nm, th, en] of SPR) {
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, {...dat, birthYear:1970});
  a.$(`S.p.subs = [...(S.p.subs || []), {id:'zc', name:'Zwift-Rennen', date:'2026-12-03', prio:'C', kind:'zw', zf:'krit', min:40, dist:0, hm:0}]; S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); save()`);
  a.setNow(at(2026, 11, 30)); a.w.render(); a.page('week'); a.$(`S.theme = '${th}'; render()`); if (en) await a.en(); a.f.style.width = '375px'; await a.tick(200);
  const t = Y(a, "'#fx-zwr'");
  out.push({bild:t < 0 ? 'FEHLT: rat-check' : await teil(a, `zwift-rat-check-${nm}`, t - 12, Y(a, "'#fx-zwr'", 1) - t + 24), text:a.$(`(document.querySelector('#fx-zwr') || {innerText:''}).innerText.replace(/\\n+/g, ' | ')`),
    plan:a.$(`S.plan.map((x, i) => SD[i] + ' ' + (x.zw ? 'Zwift' : x.t) + (x.m || '')).join(', ')`), ...pruef(a, '#fx-zwr'), fehler:a.errs().filter(x => !/gesperrt/.test(x))});
}
return out.map(o => JSON.stringify(o)).join('\n');
