/* F87: Simulation der Befunde und Tipps über 28 Tage für drei erfundene Personen (kein Test, ändert nichts an der App).
   Aufruf: python3 tools/test.py --skript=tests/coach-befund-simulation.js > claude/messungen/f87-simulation.md
   Fahrten: sekundengenau erzeugt (Watt, Puls) und mit den Funktionen der App eingelesen und bewertet. Streuung aus festem Zufall je
   Person: Tagesform, Puls (± 3 Schläge von Tag zu Tag, Anstieg auf langen Fahrten rund 5 Schläge je Stunde), Dauer, Ausfälle.
   A wird langsam besser (0,11 % am Tag), A und C tragen den Morgenpuls ein, B trägt nach jeder zweiten Fahrt die Anstrengung ein. S.man wird
   wie beim Hochladen auf 42 Tage gekürzt. Die Annahmen stehen fest und werden nicht auf mehr Befunde hin verändert. Jeden Morgen um 7 Uhr einmal öffnen, abends fahren. */
const TG = 864e5, out = [], sum = [], NP = [false, false, false, false, false, false, false];
const PROF = [
  {k:'a', name:'A: Wattmesser und Puls, Event in 280 Tagen', wo:12, sieg:7, d:{goal:'event', eventName:'Radmarathon', dist:150, hm:2000, fmt:'mara', ftp:235, weight:75, hours:7, commuter:false, commute:NP}, ev:280,
    ftp0:238, plus:.0011, ziel:'5:10', miss:.06, kein:[], schl:1, zug:.12, hg:1, note:'Garmin-Schlafwerte, eine Schlüsseleinheit im Fenster verpasst, eine Erholungswoche'},
  {k:'b', name:'B: Ohne Wattmesser, nur Puls, Event in 150 Tagen', wo:12, sieg:21, d:{goal:'event', eventName:'Radmarathon', dist:120, hm:1200, fmt:'mara', ftp:200, weight:70, hours:6, commuter:false, commute:NP, noPwr:true}, ev:150,
    ftp0:205, plus:.0008, miss:.15, zug:.3, np:1, note:'ohne Leistungsdaten, ohne Garmin-Schlafwerte, etwa jede siebte Einheit fällt aus'},
  {k:'c', name:'C: Wattmesser und Puls, Event in 50 Tagen, lockere Fahrten zu schnell', wo:16, sieg:33, d:{goal:'event', eventName:'Radmarathon', dist:180, hm:2500, fmt:'mara', ftp:260, weight:78, hours:8, commuter:false, commute:NP}, ev:50,
    ftp0:262, plus:.0009, ziel:'5:55', miss:.05, zug:.65, hg:1, note:'Garmin-Schlafwerte, etwa zwei von drei lockeren Fahrten über dem Ziel'}];
const HRM = 188, HRR = 50;
function zufall(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* Sekundenreihe: segs [[min, W]], F wahre Schwelle am Tag, o {hr: Tagesabweichung Puls, drift: Schläge je Stunde} */
function fahrt(t0, segs, F, rn, o){
  const pts = []; let t = 0, h = 85, d = 0; const g = () => rn() + rn() + rn() + rn() - 2; let w1 = 0;
  for (const [min, W] of segs) { const n = Math.round(min * 60); for (let s = 0; s < n; s++) {
    w1 = .97 * w1 + .03 * g() * 3; const p = Math.max(0, W * (1 + .05 * g() + .02 * w1)), z = HRM * (.40 + .485 * W / F) + o.hr + (t > 600 ? o.drift * (t - 600) / 3600 : 0); h += (z - h) / 45; d += 3 + 4.5 * Math.cbrt(Math.max(0, W) / 250);
    pts.push({t:t0 + t, p:o.np ? null : Math.round(p), h:Math.round(Math.min(HRM, h + .5 * g())), d:Math.round(d), a:100, tc:o.tc, c:88, lat:50 + d / 111000, lon:8}); t++; } }
  return {pts, ses:[], name:'Fahrt'};
}
for (const P of PROF) {
  const rn = zufall(P.sieg), g = () => (rn() + rn() + rn() + rn() + rn() + rn() - 3) * 1.41; /* etwa normalverteilt, SD 1 */
  const fen = Date.UTC(2027, 0, 4, 6), start = fen - P.wo * 7 * TG, tag = ms => new Date(ms).toISOString().slice(0, 10), um = (ms, h) => { const [y, m, d] = tag(ms).split('-').map(Number); return at(y, m, d, h, 0); };
  const a = await boot({now:um(start, 7)}); makePlan(a, {...P.d, eventDate:tag(fen + P.ev * TG), hrMax:HRM, ...(P.ziel ? {targetTime:P.ziel, tgtMan:true} : {})});
  a.$(`S.p.hrMax = ${HRM}; S.coach = {on:true, name:'Caden', ton:'sachlich', fitNo:1, vlNo:{at:1}}; S.hlthOk = true; S.bkAt = Date.now(); S.mo = {}; S.man = S.man || []; ${P.hg ? 'S.hgOk = {at:1, v:1}; S.hg = {v:1, last:Date.now(), d:{}};' : ''} ${P.np ? 'S.p.noPwr = S.d.noPwr = true; S.p.lthr = S.d.lthr = 163;' : ''} save()`);
  const F = d => P.ftp0 * (1 + P.plus * d);
  const lade = (ms, r, name, plan) => { a.setNow(um(ms, 18)); a.w.__r = r; a.w.__n = name;
    return a.$(`(() => { const r = __r, a = summarize(r, __n); a.n = __n; const st = streamOf(r), hr = hrHist(r); try { a.hrW = hrHist(r, 600); } catch (e) {} vzAttach(a, r); a.day = iso(0); S.man.push({...a, day:iso(0)}); S.man = S.man.filter(q => Date.now() - new Date(q.ts) < 42 * 864e5).sort((p, q) => q.ts.localeCompare(p.ts)); const e = ${plan ? 'exeAuto(a, st, hr)' : 'null'}; save(); return e ? e.verdict : ''; })()`); };
  /* Vorgeschichte: 10 Wochen mit je drei Fahrten ohne Plan */
  for (let k = -70; k < 0; k++) { const wt = (k + 70) % 7; if (![1, 3, 5].includes(wt)) continue; const ms = start + k * TG, f = F(-10), m = wt === 5 ? 110 : 65; a.setNow(um(ms, 18)); lade(ms, fahrt(um(ms, 17) / 1000 - 3600, [[10, f * .55], [m, f * (.64 + .02 * g())]], f, rn, {hr:2 * g(), drift:4, tc:12, np:P.np}), 'Freie Fahrt', 0); }
  const Z = {tage:0, bef:0, n:[0, 0, 0, 0], tipp:0, leer:0, fahrt:0, konk:0, best:0, vgl:0, vglF:0, vglT:{}, bT:null, wdh:0, verst:[], fehl:new Set()}, zuletzt = {}, zeilen = [], arten = {};
  let schlMiss = false, zeitR = 0;
  for (let k = 0; k < P.wo * 7 + 28; k++) {
    const ms = start + k * TG, imF = k >= P.wo * 7, f = F(k);
    a.setNow(um(ms, 7));
    if (P.hg) { const fw = k - P.wo * 7, schlecht = fw >= 9 && fw <= 11; a.$(`S.hg.d[iso(0)] = {sl:${Math.round(440 + 32 * g() - (schlecht ? 60 : 0))}, hv:${Math.round(60 * Math.exp(.09 * g() - (schlecht ? .2 : 0)))}, rh:${Math.round(HRR + 1.2 * g() + (schlecht ? 7 : 0))}}; S.hg.last = Date.now(); S.mo[iso(0)] = {hr:S.hg.d[iso(0)].rh}; hgRein = null`); }
    a.$('S.step = 0; goPg(null); render()'); await a.tick(0);
    const x = JSON.parse(a.$("(() => { const t = todayIdx(), x = S.plan[t]; return JSON.stringify(x ? {t:x.t, n:x.n, m:x.m, d:!!S.done[t], b:!!x.blocked, segs:x.m > 0 ? tssSegs(x) : [], hart:HARD.includes(x.t), hi:x.hi, ftp:S.p.ftp, w:S.wk, rec:recWk(S.p, S.wk)} : null); })()"));
    if (imF) {
      const vorher = a.$("JSON.stringify([S.p.pcV, S.hg && S.hg.fz, S.coach])"), w = JSON.parse(a.$("(() => { window.__w = cbfWahl(); return JSON.stringify({...__w, alle:cbfAlle().L.map(b => b.key), vg:cbfAlle().L.filter(b => b.k === 'vgl').map(b => [b.key, cbfAlter(b.d), (cbfText(b, null, cbfAlle().D.U, false) || {}).t || '']), hart:!cbfLage(cbfAlle().D).aus && !cbfLage(cbfAlle().D).wen, fa:!!cbfFahrt()}); })()"));
      if (a.$("JSON.stringify([S.p.pcV, S.hg && S.hg.fz, S.coach])") !== vorher) Z.verst.push(`${tag(ms)}: Rechnen hat den Zustand geändert`);
      const w2 = a.$("cbfMerk(__w); JSON.stringify(cbfWahl().L.map(b => b.t))"); if (w2 !== JSON.stringify(w.L.map(b => b.t))) Z.verst.push(`${tag(ms)}: zweiter Aufruf am selben Tag weicht ab`);
      if (a.$("cbfHtml(__w)") === '' && (w.L.length || w.tipp)) Z.verst.push(`${tag(ms)}: Anzeige leer`);
      if (w.fa && w.L.some(b => b.k === 'vgl')) Z.vglF++; /* Vergleich als der eine Befund neben „Deine Fahrt“ */
      w.L.forEach(b => { if (b.kl === 'B') { Z.best++; if (Z.bT != null && k - Z.bT < 2) Z.verst.push(`${tag(ms)}: Bestätigungen an aufeinanderfolgenden Tagen`); Z.bL = Math.max(Z.bL || 0, k - (Z.bT != null ? Z.bT : P.wo * 7)); Z.bT = k; } else Z.konk++; if (b.k === 'vgl') { Z.vgl++; } }); if (w.L.filter(b => b.kl === 'B').length > 1) Z.verst.push(`${tag(ms)}: zwei Bestätigungen`);
      Z.tage++; Z.n[w.L.length]++; Z.bef += w.L.length; if (w.tipp) Z.tipp++; else if (!w.L.length) Z[w.fa ? 'fahrt' : 'leer']++;
      w.L.forEach(b => { arten[b.key] = (arten[b.key] || 0) + 1; const v = zuletzt[b.key]; if (v != null) { Z.wdh++; if (k - v < 7 && b.key !== 'erh.auf') Z.verst.push(`${tag(ms)}: ${b.key} nach ${k - v} Tagen erneut`); } zuletzt[b.key] = k;
        if (/[{}]|undefined|NaN|null|Infinity/.test(b.t + b.e)) Z.verst.push(`${tag(ms)}: Platzhalter in ${b.key}`); const sz = b.t.replace(/„[^“]*“|Std\.|Min\.|\d\./g, 'x').split(/[.!?](?:\s|$)/).filter(q => q.trim()).length; const zb = new Set(b.t.match(/\d+ bis \d+ W/g) || []); if (zb.size > 1 && (b.t.match(/„/g) || []).length < 2) Z.verst.push(`${tag(ms)}: ${b.key} mit zwei Zielbereichen`); if (sz > 2) Z.verst.push(`${tag(ms)}: ${b.key} hat ${sz} Sätze`); });
      zeilen.push(`**${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(ms).getUTCDay()]} ${tag(ms).slice(8, 10)}.${tag(ms).slice(5, 7)}.** · Plan: ${!x || !(x.m > 0) || x.t === 'rest' ? 'Ruhetag' : `${x.n}, ${x.m} Min.`}${x && x.rec ? ' · Erholungswoche' : ''}${w.fa ? ' · „Deine Fahrt“ steht oben (höchstens 1 Befund)' : ''}`,
        ...(w.L.length ? w.L.map(b => `- ${b.t} \`${b.key}\`${b.kl === 'B' ? ' (Bestätigung)' : ''}`) : w.tipp ? [`- *${w.tipp.l}:* ${w.tipp.t} \`${w.tipp.id}\``] : [`- (kein Befund, kein Tipp${w.fa ? ': die Fahrt steht oben' : w.grund === 'leer' ? ': kein passender Tipp ohne Wiederholung in 30 Tagen' : `: Coach-Regel ${w.regel} geht vor`})`]),
        `  <br><sub>Daten trugen: ${w.alle.join(', ') || 'nichts'} · Coach-Regel ${w.regel || '–'}</sub>`, '');
    }
    /* Abends fahren */
    if (!x || !(x.m > 0) || x.t === 'rest' || x.b || x.d) continue;
    const schl = x.hart || x.t === 'long'; let aus = rn() < P.miss * (schl ? .5 : 1.2); if (P.schl) { if (imF && schl) { aus = !schlMiss && k >= P.wo * 7 + 8; if (aus) schlMiss = true; } } if (aus) { if (imF) zeilen.splice(-1, 0, '  <br><sub>Einheit ausgefallen</sub>'); continue; }
    const tform = 1 + .02 * g(), np = P.np, locker = ['base', 'long', 'rec', 'com'].includes(x.t); let segs;
    if (x.t === 'test') segs = [[15, f * .6], [5, f * .5], [20, f / .95 * tform], [10, f * .5]];
    else { const schnell = locker && rn() < P.zug, q = schnell ? 1.25 + .1 * rn() : 1, zf = x.ftp; segs = x.segs.map(([m, pc], i) => { const h = pc >= 76; return [m * (i || x.segs.length > 1 ? 1 : .93 + .12 * rn()), zf * pc / 100 * q * (locker ? 1 + .025 * g() : h ? tform * (1 + .015 * g()) : 1)]; }); }
    const ver = lade(ms, fahrt(um(ms, 17) / 1000 - 3600, segs, f, rn, {hr:3 * g(), drift:x.t === 'long' ? 5 + 2.5 * g() : locker ? 4 + 2 * g() : 5, tc:10 + Math.round(3 * g()), np}), x.n, 1);
    if (np && rn() < .5) a.$(`(() => { const e = S.p.exe[S.wk + '-' + todayIdx()]; if (e) { e.rpe = ${Math.max(1, Math.min(10, Math.round((x.hart ? 7 : x.t === 'long' ? 5 : 3) + .9 * g())))}; save(); } })()`);
    if (x.t === 'test' && np) a.$(`(() => { const v = ${Math.round(.885 * HRM + 1.5 * g())}; S.p.hrRes = {...(S.p.hrRes || {}), [S.wk]:{date:iso(0), lthr:v, prev:S.p.lthr || 0}}; S.p.lthr = S.d.lthr = v; S.done[todayIdx()] = true; save(); })()`);
    if (x.t === 'test' && !np) a.$(`(() => { const w = S.wk, v = Math.round(${f} * ${tform} / 5) * 5, e = expAt(S.p, w); S.p.res = {...(S.p.res || {}), [w]:{date:iso(0), kind:'20', val:Math.round(v / .95), ftp:v, lo:e.lo, mid:e.mid, hi:e.hi, base:e.base, st:'on'}}; S.done[todayIdx()] = true; setFtpNow(v, w); save(); })()`);
    if (imF) zeilen.splice(-1, 0, `  <br><sub>Abends gefahren, Urteil der App: ${ver || '–'}${x.t === 'test' && !np ? ', neue FTP übernommen' : ''}</sub>`);
  }
  a.errs().filter(e => !/Netz im Test gesperrt/.test(e)).forEach(e => Z.fehl.add(e)); JSON.parse(a.$("JSON.stringify((typeof elogList === 'function' ? elogList() : S.elog || []).slice(-5))")).forEach(e => Z.fehl.add(typeof e === 'string' ? e : JSON.stringify(e)));
  if (P.schl && !schlMiss) Z.verst.push('Die verpasste Schlüsseleinheit kam nicht zustande');
  out.push(`## Person ${P.name}`, '', `${P.note[0].toUpperCase() + P.note.slice(1)}. Vorlauf ${P.wo} Wochen Plan und 10 Wochen freie Fahrten.`, '', ...zeilen);
  sum.push(`### Person ${P.k.toUpperCase()}`, '', `- Befunde: ${Z.bef} an ${Z.tage - Z.n[0]} von ${Z.tage} Tagen (1 Befund: ${Z.n[1]}, 2: ${Z.n[2]}, 3: ${Z.n[3]} Tage)`, `- Konkret: ${Z.konk} · Bestätigungen: ${Z.best} · Vergleich mit dem letzten Mal: ${Z.vgl} · davon neben „Deine Fahrt“: ${Z.vglF}`, `- Längste Zeit ohne Bestätigung: ${Math.max(Z.bL || 0, P.wo * 7 + 28 - (Z.bT != null ? Z.bT : P.wo * 7))} Tage`, `- Nur Tipp: ${Z.tipp} Tage · nur „Deine Fahrt“: ${Z.fahrt} Tage · nichts: ${Z.leer} Tage`, `- Wiederholt nach mindestens 7 Tagen (Warnung ausgenommen): ${Z.wdh}`, `- Arten: ${Object.entries(arten).sort((p, q) => q[1] - p[1]).map(([q, n]) => `${q} ${n}`).join(', ') || 'keine'}`, `- Verstöße: ${Z.verst.length ? Z.verst.join('; ') : 'keine'}`, `- Laufzeitfehler: ${Z.fehl.size ? [...Z.fehl].slice(0, 4).join(' | ') : 'keine'}`, '');
}
return ['# F87: Simulation der Befunde, 28 Tage, drei erfundene Personen', '', 'Erzeugt mit `python3 tools/test.py --skript=tests/coach-befund-simulation.js`. Erfundene Fahrten, eingelesen und bewertet von der App. Geöffnet wird die App einmal je Tag um 7 Uhr. „Daten trugen“ nennt alle Befunde, die an dem Tag rechnerisch vorlagen, vor Sperren und 7-Tage-Regel.', '', '## Auswertung', '', ...sum, ...out].join('\n');
