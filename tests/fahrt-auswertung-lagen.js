/* F59, F60: Auswertung „Deine Fahrt“ in der Coach-Karte in mehreren Lagen mit KI-Stub (kein Netz), hell und dunkel, 375 pt, für die Design-Prüfung.
   Aufruf: python3 tools/test.py --skript=tests/fahrt-auswertung-lagen.js
   Bilder: claude/bilder/f60-<lage>-<hell|dunkel>.png (ganze Seite Heute). Welche Lagen laufen, steht in NUR (leer: alle). Ausgabe: je Lage, ob der Stub-Text die
   Prüfung der App (dfxPruef) besteht, Wortzahl, Kontrast und Laufzeitfehler.
   a) Kumpel: lockere Grundlage passt  b) Antreiber: Sweet Spot zu hart, mit Vorschlag  c) Sachlich: Intervalle abgebrochen
   d) Antreiber ohne Pro-Code: Sätze der App mit festem Schlusssatz  e) wie d auf Englisch (Lage b, echte Bewertungstexte)
   f) Kumpel mit KI auf Englisch  g) Zustimmungsfrage in der Karte  h) Auswertung unter „Mehr“ (zweites Ansehen)  i) g auf Englisch  j) h auf Englisch
   k) Coach-Karte minimiert mit Kurzhinweis „Fahrt ausgewertet“ (F60)  l) k auf Englisch
   Korrekturrunde 1: Bei Lage b zusätzlich der erste Bildschirm (375 × 667, hell) als f60-erster-hell.png; heroTop = Beginn der Einheit des Tages. */
const NUR = 'bfk';
const out = [];
const dat = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:260, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
const W = `S.plan[2] = D('base', 'Grundlage Z2', 90, 56, 75, '90 U/min', 'x', 'y'); S.plan[3] = D('base', 'Grundlage Z2', 60, 56, 75, '90 U/min', 'x', 'y'); S.plan[5] = {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}; S.done[5] = false`;
const base = (o) => `(() => { S.p.exe = S.p.exe || {}; S.p.exe[S.wk + '-2'] = Object.assign({a:{n:'Feierabendrunde', day:iso(-1), km:42, sec:5700, np:152, hm:320}, day:iso(-1), km:42, sec:5700, np:152, tss:62, hasP:true, verdict:'ok', dr:1.05,
  score:92, grade:'Sehr gut umgesetzt', plan:'Grundlage Z2', pm:90, x:{t:'base', n:'Grundlage Z2', m:90, lo:56, hi:75, iv:null}, hrAvg:128, hrc:{flag:false, ceil:150, dec:3}, ah:{dec:3},
  iv:null, rid:'gestern', at:Date.now(), msgs:['Die Intensität passt: Normalized Power 152 W (58 % FTP), Ziel 56–75 %.'], acts:[], adj:'Der Plan läuft wie vorgesehen weiter.'}, ${o}); S.done[2] = true; S.p.hrK = 'v3|' + hrMaxOf() + '|' + lthrOf(); save(); })()`; /* hrK: kein Neuberechnen der Testbewertung */
const L = {
  a:{ton:'kumpel', exe:'{}', ki:{was:'Gestern warst du 95 Minuten locker unterwegs, mit 150 Watt Normalized Power und einem mittleren Puls von 128.',
    einordnung:'Genau so war die Einheit gedacht: Die Leistung blieb im lockeren Bereich, und der Puls stieg über die ganze Fahrt nur um 3 Prozent. So baut man Grundlage, ohne sich für die nächsten Tage zu ermüden.',
    spruch:'Die Kette hat heute nichts zu meckern.'}},
  b:{ton:'antreiber', exe:`{plan:'Sweet Spot 3×12', pm:75, sec:4500, a:{n:'Feierabendrunde', day:iso(-1), km:36, sec:4500, np:205, hm:280}, np:205, hrAvg:158, verdict:'over', dr:1, score:58, grade:'Teilweise umgesetzt',
      x:{t:'sst', n:'Sweet Spot 3×12', m:75, lo:88, hi:93, iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}, ivT:{lo:88, hi:93}, iv:[{w:270, pct:104, st:'over'}, {w:268, pct:103, st:'over'}, {w:266, pct:102, st:'over'}],
      hrc:{flag:false, ceil:170, dec:4}, ah:{dec:4}, msgs:['0 von 3 Intervallen lagen im Zielbereich (88–93 % FTP, also 229–242 W).', 'Du bist die Intervalle fast alle über dem Ziel gefahren, im Schnitt 103 % FTP statt 88–93 %.'], acts:[['Samstag entschärfen', 'mfSoften(5)', true]],
      adj:'Vorschlag: „VO2max 5×4“ am Samstag mit einem Intervall weniger. Geändert wird erst, wenn du zustimmst.'}`,
    pre:"S.plan[2] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}",
    ki:{was:'Sweet Spot, 75 Minuten, 205 Watt Normalized Power. Mittlerer Puls 158.',
    einordnung:'Alle Intervalle über dem Zielbereich, 0 von 3 trafen ihn. Intensiver als vorgesehen, und genau da liegt der Haken: Sweet Spot wirkt knapp unter der Schwelle am besten, darüber kostet er Erholung, ohne den Reiz zu verbessern.',
    spruch:'Zielbereich heißt Zielbereich, nicht Startlinie für Ehrgeiz.'}},
  c:{ton:'sachlich', exe:`{plan:'VO2max 5×4', pm:70, sec:1920, a:{n:'Feierabendrunde', day:iso(-1), km:15, sec:1920, np:190, hm:90}, np:190, hrAvg:150, verdict:'under', dr:.46, score:35, grade:'Deutlich anders als geplant',
      x:{t:'vo2', n:'VO2max 5×4', m:70, lo:106, hi:118, iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}, ivT:{lo:106, hi:118}, iv:[{w:280, pct:108, st:'in'}, {w:279, pct:107, st:'in'}, {w:0, pct:0, st:'miss'}, {w:0, pct:0, st:'miss'}, {w:0, pct:0, st:'miss'}],
      hrc:{flag:false, ceil:180, dec:null}, ah:{}, msgs:['2 von 5 Intervallen lagen im Zielbereich (106–118 % FTP, also 276–307 W).'], acts:[], adj:'Nachholen musst du nichts, der Plan läuft normal weiter.'}`,
    pre:"S.plan[2] = {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}; S.plan[5] = D('base', 'Grundlage Z2', 90, 56, 75, '90 U/min', 'x', 'y')",
    ki:{was:'Die harte Intervall-Einheit endete gestern nach 32 Minuten, geplant waren 70 Minuten. 2 von 5 Intervallen lagen im Zielbereich.',
    einordnung:'Die zwei gefahrenen Intervalle saßen genau im Ziel, der Reiz war also da, nur kürzer. Ein einzelner kurzer Tag ändert am Aufbau wenig, der Plan läuft wie vorgesehen weiter.',
    spruch:'Ein kurzer Tag ist ein Datenpunkt, kein Urteil.'}},
  d:{ton:'antreiber', exe:'{}', lokal:true},
  e:{ton:'kumpel', lokal:true, en:true},
  f:{ton:'kumpel', exe:'{}', en:true, ki:{was:'Yesterday you rode 95 minutes at an easy pace, with 150 watts of normalized power and an average heart rate of 128.',
    einordnung:'That is exactly how this session was meant to feel: the power stayed in the easy range and your pulse rose by only 3 percent over the whole ride. Steady rides like this build endurance without tiring you out.',
    spruch:'Your chain had nothing to complain about today.'}},
  g:{ton:'kumpel', exe:'{}', lokal:true, frag:true},
  h:{ton:'sachlich', exe:'{}', lokal:true, zu:true},
  i:{ton:'kumpel', exe:'{}', lokal:true, frag:true, en:true},
  j:{ton:'sachlich', exe:'{}', lokal:true, zu:true, en:true},
  k:{ton:'kumpel', exe:'{}', lokal:true, min:true},
  l:{ton:'kumpel', exe:'{}', lokal:true, min:true, en:true}};
L.e.exe = L.b.exe; L.e.pre = L.b.pre;
for (const [k, s] of Object.entries(L).filter(([q]) => !NUR || NUR.includes(q))) for (const th of ['light', 'dark']) {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, dat);
  a.$(`S.p.hrMax = 190; S.coach = {on:true, name:'Alex', ton:'${s.ton}', ${s.lokal && !s.frag ? '' : "team:'Rot-Weiss-2027', "}fitOk:{at:1, v:2}${s.frag ? '' : ', dfOk:{at:1, v:1}'}}; ${W}; ${s.pre || ''}; ${s.min ? 'S.coach.min = 1; ' : ''}S.hlthOk = true; S.bkAt = Date.now(); S.bkSnooze = Date.now(); S.theme = '${th}'; save(); coDataDays = () => 160`);
  a.w.fetch = async () => new Response('{}', {status:503}); /* kein Netz: der Stub steht schon im Speicher */
  if (s.en) await a.en();
  a.$(base(s.exe));
  if (s.zu) a.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:0, seen:1}; save()");
  const pk = a.$('JSON.stringify(dfxPaket(dfxAkt()))'), pr = s.ki ? a.$(`JSON.stringify(dfxPruef(${JSON.stringify(s.ki)}, ${pk}))`) : 'null';
  if (s.ki) a.$(`S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:1, st:'ki', ki:{...${pr}, k:S.wk + '-2', L:'${s.en ? 'en' : 'de'}'}}; save()`);
  a.page(null); a.f.style.width = '375px'; await a.tick(80);
  a.$("(() => { const c = document.getElementById('fx-cocard'); if (c) c.scrollIntoView({block:'start'}); })()");
  const con = JSON.parse(a.$(`(()=>{const rgb=s=>s.match(/[\\d.]+/g).map(Number),lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};const bg=e=>{for(;e;e=e.parentElement){const b=rgb(getComputedStyle(e).backgroundColor);if(b.length<4||b[3]>0)return b}return[255,255,255]};const c=document.getElementById('fx-cocard'),o=[];if(!c)return '[]';c.querySelectorAll('*').forEach(e=>{if(!e.offsetWidth||![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))return;const f=lum(rgb(getComputedStyle(e).color)),g=lum(bg(e));o.push([+((Math.max(f,g)+.05)/(Math.min(f,g)+.05)).toFixed(2),e.textContent.trim().slice(0,30)])});return JSON.stringify(o.sort((x,y)=>x[0]-y[0]).slice(0,2))})()`));
  const tap = a.$("JSON.stringify([...document.querySelectorAll('#fx-cocard button, #fx-cocard summary')].filter(b => b.getClientRects().length).map(b => Math.round(b.getBoundingClientRect().height)).filter(h => h < 44))");
  const r = JSON.parse(a.$("(()=>{const c=document.getElementById('fx-cocard');if(!c)return 'null';const r=c.getBoundingClientRect();return JSON.stringify([Math.round(r.top+scrollY),Math.round(r.height)])})()"));
  const heroTop = a.$("(()=>{const h=document.querySelector('section.hero');return h?Math.round(h.getBoundingClientRect().top+scrollY):null})()");
  let p = null; try { p = await shot(a, `f60-${k}-${th === 'light' ? 'hell' : 'dunkel'}`); } catch (e) { p = 'Bild: ' + e.message; }
  if (k === 'f' && th === 'dark') { try { await shot(a, 'f60-en-dunkel'); } catch (e) { p += ' | en: ' + e.message; } } /* Korrekturrunde 2: englische Kacheln dunkel */
  if (k === 'b' && th === 'light') { try { await shot(a, 'f60-erster-hell', {height:667}); } catch (e) { p += ' | erster: ' + e.message; } }
  out.push({lage:k, th, ton:s.ton, pruef:!s.ki ? 'ohne KI' : JSON.parse(pr) && JSON.parse(pr).spr ? 'besteht mit Spruch' : JSON.parse(pr) ? 'besteht OHNE Spruch' : 'FAELLT DURCH', worte:s.ki ? [s.ki.was, s.ki.einordnung, s.ki.spruch].join(' ').trim().split(/\s+/).length : 0, karte:r, heroTop, kontrastMin:con, tippUnter44:JSON.parse(tap), bild:p,
    text:th === 'light' ? a.$("(document.getElementById('fx-cocard') || {innerText:''}).innerText").replace(/\n+/g, ' | ') : undefined, coach:a.$('JSON.stringify([S.coach.min, !!document.getElementById(\'fx-dfx\'), !!document.querySelector(\'#fx-comehr #fx-dfx\')])'), fehler:a.errs().filter(x => !/gesperrt/.test(x))});
}
return JSON.stringify(out, null, 1);
