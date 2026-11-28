/* Hilfsseite für die Probesprüche des Coachs von der KI (Teil 18c, Variante B). Kein Test, läuft nicht in der CI.
   cpbPakete():   ein Paket v3 je Fall (alle 10 Spruch-Lagen mit Tönen im Wechsel, dazu Englisch, ruhig, lange Einheit,
                  R5, R7p, R10b und Klare Ansage bei Check und Event) mit 18b-Spruch und lokalem Prüfpaket
                  → claude/probe/pakete.json (das Prüfpaket bleibt hier, das Probeskript schickt nur das Paket v3)
   (dazwischen im Terminal: python3 tools/coach-probe.py → claude/probe/antworten.json, ein Lauf je Fall mit Modell
   und effort der Funktion; --modelle vergleicht Haiku, Sonnet und Opus)
   cpbAuswerten(): coKiCheck auf jede Antwort → claude/probe/probetexte.md (Spruch 18b | KI-Spruch je Lauf)
   Die App läuft wie in den Tests abgeschottet (harness.js): angehaltene Uhr, eigener Speicher, kein Netz nach außen. */
'use strict';
const CPB_DAT = {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
const CPB_F = (fr, mo, ev) => `pk.form = {fitness:57, fitnessVor28Tagen:43, fitnessVor56Tagen:39, ermuedung:70, frische:${fr}, frischeMorgen:${mo}, formAmEvent:${ev}}; pk.plan.formAmEvent = ${ev};`;
const CPB_OHNE = `pk.wetter = null; pk.erfuellung = {letzte28TageProzent:null};`;
/* [Fall, erwartete Lage, Ton, Lage herstellen, Sprache (ohne Angabe Deutsch), erwartetes ruhig (ohne Angabe ungeprüft)].
   Die ersten zehn Fälle bleiben in dieser Reihenfolge, damit ältere Antworten vergleichbar sind. */
const CPB_LAGEN = [
  ['Harter Vortag mit Vorschlag (R7)', 'VOR', 'kumpel', `pk => { pk.datentage = 160; ${CPB_F(-13, -4, 17)} ${CPB_OHNE} pk.plan.eventInTagen = 38; pk._i.yd = {...pk._i.yd, hard:'extra'}; }`],
  ['Harter Tag, Kälte und Regen (R9)', 'WETTER', 'antreiber', `pk => { pk.datentage = 160; ${CPB_F(-7, -4, 17)} pk.plan.eventInTagen = 38; pk.wetter = {tempC:4, tmax:5, gefuehlt:2, regenProzent:70, nass:true, wind:'mäßig', boeen:30, gewitter:false, wxVon:17, wxBis:19, src:'api'}; }`],
  ['Ruhetag', 'RT', 'sachlich', `pk => { pk.datentage = 164; ${CPB_F(-13, -4, 17)} pk.plan.eventInTagen = 34; pk.einheit = null; pk.tagesart = 'ruhetag'; pk.wetter = null; pk.naechste = {titel:'Grundlage Z2', dauerMin:90}; }`],
  ['Neu in der App (Tag 3)', 'NEU', 'kumpel', `pk => { pk.datentage = 3; ${CPB_OHNE} }`],
  ['Gestern verpasst (R10a)', 'VERP', 'antreiber', `pk => { pk.datentage = 160; ${CPB_F(-13, -4, 17)} ${CPB_OHNE} pk._i.yd = {...pk._i.yd, miss:true, missHard:false, sameWeek:true, titel:'Grundlage'}; }`],
  ['Woche nach Plan (5 von 6)', 'ERF', 'sachlich', `pk => { pk.datentage = 160; ${CPB_F(-13, -4, 17)} pk.wetter = null; pk.erfuellung = {letzte7Tage:'5 von 6', n7:6, d7:5, letzte28TageProzent:92}; }`],
  ['Harte Einheit nach Plan', 'HART', 'kumpel', `pk => { pk.datentage = 160; ${CPB_F(-5, -2, 17)} ${CPB_OHNE} }`],
  ['Lockere Einheit', 'LOCKER', 'antreiber', `pk => { pk.datentage = 160; ${CPB_F(-5, -2, 17)} ${CPB_OHNE} pk.einheit = {...pk.einheit, titel:'Grundlage Z2', t:'base', hart:false, lang:false, test:false, iv:null, dauerMin:90}; }`],
  ['Fitness-Check', 'CHECK', 'sachlich', `pk => { pk.datentage = 160; ${CPB_F(5, 6, 17)} ${CPB_OHNE} pk.einheit = {...pk.einheit, titel:'Fitness-Check', t:'test', test:true, hart:true, iv:null, dauerMin:60}; }`],
  ['Eventtag', 'EVENT', 'kumpel', `pk => { pk.datentage = 200; ${CPB_F(12, 12, 12)} ${CPB_OHNE} pk._i.evDay = true; pk.plan.eventInTagen = 0; pk.einheit = {...pk.einheit, titel:'Eventtag', t:'race', eventTag:true, hart:true, test:false, iv:null, dauerMin:300}; }`],
  /* Korrekturrunde 1: Englisch, ruhig, lange Einheit, R5, R7p, Klare Ansage bei Check und Event, R10b */
  ['Englisch: Ruhetag', 'RT', 'kumpel', `pk => { pk.datentage = 164; ${CPB_F(-13, -4, 17)} pk.plan.eventInTagen = 34; pk.einheit = null; pk.tagesart = 'ruhetag'; pk.wetter = null; pk.naechste = {titel:'Grundlage Z2', dauerMin:90}; }`, 'en', true],
  ['Englisch: harte Einheit nach Plan', 'HART', 'antreiber', `pk => { pk.datentage = 160; ${CPB_F(-5, -2, 17)} ${CPB_OHNE} }`, 'en', false],
  ['Harte Einheit bei müder Form (ruhig)', 'HART', 'antreiber', `pk => { pk.datentage = 160; ${CPB_F(-15, -10, 17)} ${CPB_OHNE} }`, 'de', true],
  ['Lange Einheit', 'LOCKER', 'kumpel', `pk => { pk.datentage = 160; ${CPB_F(-5, -2, 17)} ${CPB_OHNE} pk.einheit = {...pk.einheit, titel:'Long Ride', t:'long', hart:false, lang:true, test:false, iv:null, dauerMin:210, lo:60, hi:72}; }`, 'de', false],
  ['Befinden eingetragen, Plan schon angepasst (R5)', 'LOCKER', 'sachlich', `pk => { pk.datentage = 160; ${CPB_F(-5, -2, 17)} ${CPB_OHNE} pk.befinden = 'tired'; pk._i.xAd = true; pk.einheit = {...pk.einheit, titel:'Grundlage Z2', t:'base', hart:false, lang:false, test:false, iv:null, dauerMin:60, lo:60, hi:72, angepasst:true}; }`, 'de', true],
  ['Zusatzfahrt gestern, Vorschlag steht schon auf der Startseite (R7p)', 'VOR', 'kumpel', `pk => { pk.datentage = 160; ${CPB_F(-5, -2, 17)} ${CPB_OHNE} pk._i.yd = {...pk._i.yd, hard:'extra', prop:true}; }`, 'de', true],
  ['Fitness-Check, Klare Ansage', 'CHECK', 'antreiber', `pk => { pk.datentage = 160; ${CPB_F(5, 6, 17)} ${CPB_OHNE} pk.einheit = {...pk.einheit, titel:'Fitness-Check', t:'test', test:true, hart:true, iv:null, dauerMin:60}; }`, 'de', false],
  ['Eventtag, Klare Ansage', 'EVENT', 'antreiber', `pk => { pk.datentage = 200; ${CPB_F(12, 12, 12)} ${CPB_OHNE} pk._i.evDay = true; pk.plan.eventInTagen = 0; pk.einheit = {...pk.einheit, titel:'Eventtag: Radmarathon', t:'long', eventTag:true, hart:false, lang:true, test:false, iv:null, dauerMin:300}; }`, 'de', false],
  /* R10b braucht heute eine lockere Einheit im echten Plan (coR10 prüft S.plan); steht deshalb am Ende */
  ['Gestern harte Einheit verpasst, heute locker (R10b)', 'VOR', 'antreiber', `pk => { S.plan[3] = D('base', 'Grundlage Z2', 60, 60, 72, '90 U/min', 'x', 'y'); pk.datentage = 160; ${CPB_F(-5, -2, 17)} ${CPB_OHNE} pk.einheit = {...pk.einheit, titel:'Grundlage Z2', t:'base', hart:false, lang:false, test:false, iv:null, dauerMin:60, lo:60, hi:72}; pk._i.yd = {...pk._i.yd, miss:true, missHard:true, miss2:false, test:false, sameWeek:true, titel:'Sweet Spot 3×12', m:75, i:2}; }`, 'de', true]];
const CPB_HIST = ['Di | OK F3 A:Rakete | Spruch: Heute darf die Kette rechts liegen, aber nur in den Intervallen.', 'Mi | R9 F3 | Spruch: Rolle statt Regenjacke. Kein Spritzwasser, kein Gegenwind.'];
const cpbSay = t => { const el = document.getElementById('sum'); if (el) el.textContent = t; };
async function cpbPut(name, text){
  const r = await fetch(`../claude/probe/${name}`, {method:'PUT', headers:{'content-type':name.endsWith('.json') ? 'application/json' : 'text/markdown'}, body:text});
  if (!r.ok) throw new Error(`${name} nicht gespeichert: HTTP ${r.status} (läuft tests/serve.py?)`);
}
async function cpbApp(){
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, CPB_DAT);
  a.$(`S.coach = {on:true, name:'Alex', ton:'kumpel', kiOn:true, team:'probe', hist:${JSON.stringify(CPB_HIST)}}; S.plan[3] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}; save()`);
  return a;
}
async function cpbPakete(){
  cpbSay('Pakete werden erzeugt …');
  const a = await cpbApp(), out = [], warn = [];
  for (const [fall, soll, ton, mod, spr, ruhig] of CPB_LAGEN) {
    a.$(`S.coach.ton = '${ton}'; S.lang = '${spr === 'en' ? 'en' : 'de'}'`); if (spr === 'en') await a.w.i18nLoad();
    const x = JSON.parse(a.$(`(() => { const pk = coPack(); (${mod})(pk); const r = coRule(pk), p = coKiPrep(pk, r); if (!p || !p.paket) return JSON.stringify({regel:r.id});
      return JSON.stringify({regel:r.id, paket:p.paket, pruef:p.pruef, spruch18b:p.rep.spruch || ''}); })()`));
    if (!x.paket) throw new Error(`${fall}/${ton}: kein Paket (Regel ${x.regel})`);
    if (x.paket.spruch.lage !== soll) warn.push(`${fall}: Lage ${x.paket.spruch.lage} statt ${soll}`);
    if (ruhig != null && x.paket.ruhig !== ruhig) warn.push(`${fall}: ruhig ${x.paket.ruhig} statt ${ruhig}`);
    if (x.paket.sprache !== (spr === 'en' ? 'en' : 'de')) warn.push(`${fall}: Sprache ${x.paket.sprache}`);
    out.push({fall, ton, ...x});
  }
  a.noErrors(); document.getElementById('app-frame').remove();
  await cpbPut('pakete.json', JSON.stringify(out, null, 1) + '\n');
  const lagen = out.map(f => f.paket.spruch.lage).join(', ');
  cpbSay(`${out.length} Pakete v3 (${lagen}) in claude/probe/pakete.json.${warn.length ? ' Achtung: ' + warn.join('; ') + '.' : ''} Jetzt im Terminal: python3 tools/coach-probe.py`);
  return {n:out.length, lagen, warn};
}
const cpbMd = s => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' ') || '–';
async function cpbAuswerten(){
  cpbSay('Auswertung läuft …');
  const get = async n => { const r = await fetch(`../claude/probe/${n}`, {cache:'no-store'}); if (!r.ok) throw new Error(`claude/probe/${n} fehlt (HTTP ${r.status})`); return r.json(); };
  const P = await get('pakete.json'), A = await get('antworten.json'), a = await cpbApp(), w = a.w, E = A.efforts || ['medium'];
  const sum = {}; E.forEach(e => { sum[e] = {ok:0, n:0, sek:0, ein:0, aus:0, usd:0, codes:{}}; });
  const rows = [], det = [];
  P.forEach((f, i) => {
    const L = ((A.antworten || [])[i] || {}).laeufe || {}, cell = {}, erg = {}, info = {};
    E.forEach(e => {
      const x = L[e] || {}, chk = x.antwort ? w.coKiCheck(x.antwort, f.pruef) : null, u = x.usage || {}, S1 = sum[e];
      S1.n++; S1.sek += x.sekunden || 0; S1.ein += u.input_tokens || 0; S1.aus += u.output_tokens || 0; S1.usd += x.kosten_usd || 0;
      (chk ? chk.codes : []).forEach(c => { S1.codes[c] = (S1.codes[c] || 0) + 1; }); if (chk && chk.ok) S1.ok++;
      cell[e] = x.antwort ? x.antwort.spruch : `(kein Spruch: ${x.fehler || 'Antwort fehlt'})`;
      erg[e] = !chk ? 'kein KI-Spruch' : chk.ok ? 'bestanden' : 'durchgefallen: ' + chk.codes.join(', ');
      info[e] = `${u.input_tokens || 0} / ${u.output_tokens || 0} · ${(x.kosten_usd || 0).toFixed(5)} $ · ${x.sekunden != null ? x.sekunden.toFixed(2) + ' s' : '–'}`;
    });
    rows.push(`| ${i + 1} | ${f.paket.spruch.lage} | ${f.ton} | ${cpbMd(f.spruch18b)} | ${E.map(e => cpbMd(cell[e]) + '<br>*' + cpbMd(erg[e]) + '*').join(' | ')} |`);
    det.push(`### ${i + 1}. ${f.fall} – ${f.ton} (Lage ${f.paket.spruch.lage}, Regel ${f.regel})\n\nPaket v3: \`${JSON.stringify(f.paket)}\`\n\n| | Spruch | Prüfung | Tokens ein/aus · Kosten · Laufzeit |\n|---|---|---|---|\n` +
      `| 18b | ${cpbMd(f.spruch18b)} | – | – |\n` + E.map(e => `| KI ${e} | ${cpbMd(cell[e])} | ${cpbMd(erg[e])} | ${info[e]} |`).join('\n'));
  });
  const n = P.length, zs = E.map(e => { const S1 = sum[e];
    return `- **effort ${e}**: bestanden ${S1.ok} von ${S1.n} · Laufzeit im Mittel ${(S1.sek / Math.max(1, S1.n)).toFixed(2)} s · Tokens ${S1.ein} Eingabe, ${S1.aus} Ausgabe (je Spruch ${Math.round(S1.aus / Math.max(1, S1.n))}) · Kosten ${S1.usd.toFixed(5)} $ (je Spruch ${(S1.usd / Math.max(1, S1.n)).toFixed(5)} $) · Fehlercodes: ${Object.keys(S1.codes).length ? Object.entries(S1.codes).sort().map(([c, k]) => `${c} ×${k}`).join(', ') : 'keine'}`; }).join('\n');
  const md = `# Probesprüche: Spruch des Coachs von der KI (Variante B)\n\n` +
    `Modell: ${A.modell || '–'} · max_tokens ${A.max_tokens || '–'} · erzeugt ${A.zeit || '–'}${A.attrappe ? ' · **Attrappe: erfundene Beispielantworten ohne KI, nur zum Prüfen der Kette**' : ''}\n` +
    `Prüfung: coKiCheck (nur der Spruch, claude/coach-ki-regeln.md §2) gegen das lokale Prüfpaket. Fällt der Spruch durch, zeigt die App den 18b-Spruch.\n\n${zs}\n\n` +
    `| # | Lage | Ton | Spruch 18b | ${E.map(e => 'KI ' + e).join(' | ')} |\n|---|---|---|---|${E.map(() => '---').join('|')}|\n${rows.join('\n')}\n\n${det.join('\n\n')}\n`;
  a.noErrors(); document.getElementById('app-frame').remove();
  await cpbPut('probetexte.md', md);
  cpbSay(`claude/probe/probetexte.md geschrieben (${E.map(e => `${e}: ${sum[e].ok} von ${n} bestanden`).join(', ')}).`);
  return {n, sum};
}
