/* F56: Karte „Deine Fahrt“ in drei Lagen mit KI-Stub (kein Netz), hell und dunkel, 375 pt, für die Design-Prüfung.
   Aufruf: python3 tools/test.py --skript=tests/fahrt-auswertung-lagen.js
   Bilder: claude/bilder/f56-<lage>-<hell|dunkel>.png (Ausschnitt ab der Karte). Ausgabe: je Lage, ob der Stub-Text die
   Prüfung der App (dfxPruef) besteht, Wortzahl, Kontrast und Laufzeitfehler.
   a) lockere Grundlage passt  b) Sweet Spot zu hart, mit Vorschlag  c) Intervalle abgebrochen */
const out = [];
const dat = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:260, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
const W = `S.plan[2] = D('base', 'Grundlage Z2', 90, 56, 75, '90 U/min', 'x', 'y'); S.plan[5] = {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}; S.done[5] = false`;
const base = (o) => `(() => { S.p.exe = S.p.exe || {}; S.p.exe[S.wk + '-2'] = Object.assign({a:{n:'Feierabendrunde', day:iso(-1), km:42, sec:5700, np:152, hm:320}, day:iso(-1), km:42, sec:5700, np:152, tss:62, hasP:true, verdict:'ok', dr:1.05,
  score:92, grade:'Sehr gut umgesetzt', plan:'Grundlage Z2', pm:90, x:{t:'base', n:'Grundlage Z2', m:90, lo:56, hi:75, iv:null}, hrAvg:128, hrc:{flag:false, ceil:150, dec:3}, ah:{dec:3},
  iv:null, rid:'gestern', at:Date.now(), msgs:['Locker und gleichmäßig gefahren, genau wie geplant.'], acts:[], adj:'Am Samstag geht es wie geplant weiter.'}, ${o}); S.done[2] = true; save(); })()`;
const L = {
  a:{exe:'{}', ki:{was:'Gestern warst du 95 Minuten locker unterwegs, mit 150 Watt gewichteter Leistung und einem mittleren Puls von 128.',
    einordnung:'Genau so war die Einheit gedacht: Die Leistung blieb im lockeren Bereich, und der Puls stieg über die ganze Fahrt nur um 3 Prozent. So eine gleichmäßige Grundlage baut Ausdauer auf, ohne dich für die nächsten Tage zu ermüden.'}},
  b:{exe:`{plan:'Sweet Spot 3×12', pm:75, sec:4500, a:{n:'Feierabendrunde', day:iso(-1), km:36, sec:4500, np:205, hm:280}, np:205, hrAvg:158, verdict:'over', dr:1, score:58, grade:'Zu intensiv',
      x:{t:'sst', n:'Sweet Spot 3×12', m:75, lo:88, hi:93, iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}, ivT:{lo:88, hi:93}, iv:[{w:270, pct:104, st:'over'}, {w:268, pct:103, st:'over'}, {w:266, pct:102, st:'over'}],
      hrc:{flag:false, ceil:170, dec:4}, ah:{dec:4}, msgs:['Alle drei Intervalle lagen über dem Zielbereich.', 'Sweet Spot wirkt am besten knapp unter der Schwelle.'], acts:[['Samstag entschärfen', 'mfSoften(5)', true]],
      adj:'Vorschlag: „VO2max 5×4“ am Samstag mit einem Intervall weniger. Geändert wird erst, wenn du zustimmst.'}`,
    pre:"S.plan[2] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}",
    ki:{was:'Gestern standen 75 Minuten Sweet Spot an. Du bist sie mit 205 Watt gewichteter Leistung und einem mittleren Puls von 158 gefahren.',
    einordnung:'Alle Intervalle lagen über dem Zielbereich, 0 von 3 trafen ihn. Die Einheit war damit intensiver als vorgesehen. Sweet Spot wirkt am besten knapp unter der Schwelle, darüber kostet er Erholung, ohne den Reiz zu verbessern.'}},
  c:{exe:`{plan:'VO2max 5×4', pm:70, sec:1920, a:{n:'Feierabendrunde', day:iso(-1), km:15, sec:1920, np:190, hm:90}, np:190, hrAvg:150, verdict:'under', dr:.46, score:35, grade:'Abgebrochen',
      x:{t:'vo2', n:'VO2max 5×4', m:70, lo:106, hi:118, iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}, ivT:{lo:106, hi:118}, iv:[{w:280, pct:108, st:'in'}, {w:279, pct:107, st:'in'}, {w:0, pct:0, st:'miss'}, {w:0, pct:0, st:'miss'}, {w:0, pct:0, st:'miss'}],
      hrc:{flag:false, ceil:180, dec:null}, ah:{}, msgs:['Nach zwei von fünf Intervallen beendet.'], acts:[], adj:'Der Plan bleibt, wie er ist. Am Samstag geht es locker weiter.'}`,
    pre:"S.plan[2] = {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}; S.plan[5] = D('base', 'Grundlage Z2', 90, 56, 75, '90 U/min', 'x', 'y')",
    ki:{was:'Gestern hast du die harte Intervall-Einheit nach 32 Minuten beendet, geplant waren 70 Minuten. 2 von 5 Intervallen lagen im Zielbereich.',
    einordnung:'Das kommt vor, an manchen Tagen läuft es einfach nicht rund. Die zwei Intervalle, die du gefahren bist, saßen genau im Ziel. Eine einzelne kürzere Einheit ändert an deinem Aufbau wenig, der Plan geht wie vorgesehen weiter.'}}};
for (const [k, s] of Object.entries(L)) for (const th of ['light', 'dark']) {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, dat);
  a.$(`S.p.hrMax = 190; S.coach = {on:true, name:'Alex', ton:'kumpel', team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}; ${W}; ${s.pre || ''}; S.hlthOk = true; S.bkAt = Date.now(); S.bkSnooze = Date.now(); S.theme = '${th}'; save(); coDataDays = () => 160`);
  a.w.fetch = async () => new Response('{}', {status:503}); /* kein Netz: der Stub steht schon im Speicher */
  a.$(base(s.exe));
  const pk = a.$('JSON.stringify(dfxPaket(dfxAkt()))'), pr = a.$(`JSON.stringify(dfxPruef(${JSON.stringify(s.ki)}, ${pk}))`);
  a.$(`S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:1, st:'ki', ki:{was:${JSON.stringify(s.ki.was)}, ein:${JSON.stringify(s.ki.einordnung)}, k:S.wk + '-2', L:'de'}}; save()`);
  a.page(null); a.f.style.width = '375px'; await a.tick(80);
  a.$("(() => { const c = document.getElementById('fx-dfx'); if (c) c.scrollIntoView({block:'start'}); })()");
  const con = JSON.parse(a.$(`(()=>{const rgb=s=>s.match(/[\\d.]+/g).map(Number),lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};const bg=e=>{for(;e;e=e.parentElement){const b=rgb(getComputedStyle(e).backgroundColor);if(b.length<4||b[3]>0)return b}return[255,255,255]};const c=document.getElementById('fx-dfx'),o=[];if(!c)return '[]';c.querySelectorAll('*').forEach(e=>{if(!e.offsetWidth||![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))return;const f=lum(rgb(getComputedStyle(e).color)),g=lum(bg(e));o.push([+((Math.max(f,g)+.05)/(Math.min(f,g)+.05)).toFixed(2),e.textContent.trim().slice(0,30)])});return JSON.stringify(o.sort((x,y)=>x[0]-y[0]).slice(0,2))})()`));
  const tap = a.$("JSON.stringify([...document.querySelectorAll('#fx-dfx button')].map(b => Math.round(b.getBoundingClientRect().height)).filter(h => h < 44))");
  const r = JSON.parse(a.$("(()=>{const c=document.getElementById('fx-dfx');if(!c)return 'null';const r=c.getBoundingClientRect();return JSON.stringify([Math.round(r.top+scrollY),Math.round(r.height)])})()"));
  let p = null; try { p = await shot(a, `f56-${k}-${th === 'light' ? 'hell' : 'dunkel'}`); } catch (e) { p = 'Bild: ' + e.message; }
  out.push({lage:k, th, pruef:JSON.parse(pr) ? 'besteht' : 'FAELLT DURCH', worte:(s.ki.was + ' ' + s.ki.einordnung).trim().split(/\s+/).length, karte:r, kontrastMin:con, tippUnter44:JSON.parse(tap), bild:p,
    text:th === 'light' ? a.$("(document.getElementById('fx-dfx') || {innerText:''}).innerText").replace(/\n+/g, ' | ') : undefined, fehler:a.errs().filter(x => !/gesperrt/.test(x))});
}
return JSON.stringify(out, null, 1);
