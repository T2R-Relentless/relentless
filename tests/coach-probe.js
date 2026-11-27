/* Hilfsseite für die Probetexte des Coach-Berichts von der KI (Teil 18c, Zwischenstand 1). Kein Test, läuft nicht in der CI.
   cpbPakete():   9 Pakete v2 (3 Lagen × 3 Töne) mit dem jeweiligen 18b-Bericht → claude/probe/pakete.json
   (dazwischen im Terminal: python3 tools/coach-probe.py → claude/probe/antworten.json)
   cpbAuswerten(): coKiCheck auf jede Antwort → claude/probe/probetexte.md
   Die App läuft wie in den Tests abgeschottet (harness.js): angehaltene Uhr, eigener Speicher, kein Netz nach außen. */
'use strict';
const CPB_DAT = {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
const CPB_F = (fr, mo, ev) => `pk.form = {fitness:57, fitnessVor28Tagen:43, fitnessVor56Tagen:39, ermuedung:70, frische:${fr}, frischeMorgen:${mo}, formAmEvent:${ev}}; pk.plan.formAmEvent = ${ev};`;
const CPB_LAGEN = [
  ['Harter Tag, Kälte und Regen (R9)', `pk => { pk.datentage = 160; ${CPB_F(-7, -4, 17)} pk.plan.eventInTagen = 38; pk.wetter = {tempC:4, tmax:5, gefuehlt:2, regenProzent:70, nass:true, wind:'mäßig', boeen:30, gewitter:false, wxVon:17, wxBis:19, src:'api'}; }`],
  ['Ruhetag', `pk => { pk.datentage = 164; ${CPB_F(-13, -4, 17)} pk.plan.eventInTagen = 34; pk.einheit = null; pk.tagesart = 'ruhetag'; pk.naechste = {titel:'Grundlage Z2', dauerMin:90}; }`],
  ['Harter Vortag mit Vorschlag (R7)', `pk => { pk.datentage = 160; ${CPB_F(-13, -4, 17)} pk.plan.eventInTagen = 38; pk._i.yd = {...pk._i.yd, hard:'extra'}; }`]];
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
  const a = await cpbApp(), out = [];
  for (const [fall, mod] of CPB_LAGEN) for (const ton of ['kumpel', 'antreiber', 'sachlich']) {
    a.$(`S.coach.ton = '${ton}'`);
    const x = JSON.parse(a.$(`(() => { const pk = coPack(); (${mod})(pk); const r = coRule(pk), p = coKiPrep(pk, r); if (!p) return JSON.stringify({regel:r.id}); const R = p.rep;
      return JSON.stringify({regel:r.id, paket:p.paket, pflicht:p.pflicht, bericht18b:{insight:R.insight, einheit:R.einheit, spruch:R.spruch, teaser:R.teaser}}); })()`));
    if (!x.paket) throw new Error(`${fall}/${ton}: kein Paket (Regel ${x.regel})`);
    out.push({fall, ton, ...x});
  }
  a.noErrors(); document.getElementById('app-frame').remove();
  await cpbPut('pakete.json', JSON.stringify(out, null, 1) + '\n');
  cpbSay(`${out.length} Pakete in claude/probe/pakete.json. Jetzt im Terminal: python3 tools/coach-probe.py`);
  return out.length;
}
const cpbMd = s => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' ') || '–';
async function cpbAuswerten(){
  cpbSay('Auswertung läuft …');
  const get = async n => { const r = await fetch(`../claude/probe/${n}`, {cache:'no-store'}); if (!r.ok) throw new Error(`claude/probe/${n} fehlt (HTTP ${r.status})`); return r.json(); };
  const P = await get('pakete.json'), A = await get('antworten.json'), a = await cpbApp(), w = a.w;
  const cw = a.$('coWords'), words = r => r ? cw(r.insight) + cw(r.einheit) + cw(r.spruch) : 0;
  const rows = [], det = [], codes = {}; let ersatz = 0, sek = 0, ein = 0, aus = 0, usd = 0;
  P.forEach((f, i) => {
    const x = (A.antworten || [])[i] || {}, chk = x.antwort ? w.coKiCheck(x.antwort, f.paket) : null, rep = chk ? w.coKiMerge({rep:f.bericht18b, pflicht:f.pflicht}, chk) : null;
    (chk ? chk.codes : []).forEach(c => { codes[c] = (codes[c] || 0) + 1; });
    const erg = !chk ? `kein KI-Text (${x.fehler || 'Antwort fehlt'})` : !chk.voll ? 'Ersatzbericht 18b' : chk.ok ? 'bestanden' : [chk.fix.spruch === '18b' ? 'Spruch aus 18b' : chk.fix.spruch === 'leer' ? 'Spruch geleert' : '', chk.fix.teaser === '18b' ? 'Teaser aus 18b' : ''].filter(Boolean).join(', ') || 'bestanden';
    if (!rep) ersatz++;
    const u = x.usage || {}; sek += x.sekunden || 0; ein += u.input_tokens || 0; aus += u.output_tokens || 0; usd += x.kosten_usd || 0;
    rows.push(`| ${i + 1} | ${cpbMd(f.fall)} | ${f.ton} | ${f.regel} | ${cpbMd(erg)} | ${words(f.bericht18b)} | ${rep ? words(rep) : '–'} | ${x.sekunden != null ? x.sekunden.toFixed(2) + ' s' : '–'} | ${u.input_tokens || 0} / ${u.output_tokens || 0} | ${(x.kosten_usd || 0).toFixed(5)} $ |`);
    const k = x.antwort || {}, R = f.bericht18b;
    det.push(`### ${i + 1}. ${f.fall} – ${f.ton} (Regel ${f.regel})\n\nPrüfergebnis: **${erg}**${chk && chk.fehler.length ? ' · Fehler: ' + chk.fehler.map(e => `${e.c} (${e.f === '*' ? 'gesamt' : e.f})`).join(', ') : ''}${f.pflicht ? `\n\nPflichtsatz der App (V-3): „${f.pflicht}“` : ''}\n\n` +
      `| Feld | Feste Bausteine (18b) | KI-Antwort |\n|---|---|---|\n` +
      [['Einschätzung', 'insight'], ['Einheit', 'einheit'], ['Spruch', 'spruch'], ['Morgen (Teaser)', 'teaser']].map(([l, q]) => `| ${l} | ${cpbMd(R[q])} | ${cpbMd(k[q])} |`).join('\n') +
      `\n| Wörter | ${words(R)} | ${rep ? words(rep) + ' (angezeigt, mit Pflichtsatz)' : x.antwort ? words(k) + ' (nicht angezeigt)' : '–'} |\n\nAngezeigt würde: ${rep ? 'KI-Text' + (erg !== 'bestanden' ? ` (${erg})` : '') : 'Bericht aus festen Bausteinen'}.`);
  });
  const n = P.length, md = `# Probetexte: Coach-Bericht von der KI (Zwischenstand 1)\n\n` +
    `Modell: ${A.modell || '–'} · erzeugt ${A.zeit || '–'}${A.attrappe ? ' · **Attrappe: erfundene Beispielantworten ohne KI, nur zum Prüfen der Kette**' : ''}\n` +
    `Prüfung: coKiCheck (PR-1 bis PR-20, claude/coach-ki-regeln.md §2). Kein zweiter Versuch: Fehler nur in Spruch/Teaser ersetzt dieses Feld durch 18b, sonst Ersatzbericht.\n\n` +
    `- Ersatzquote: ${ersatz} von ${n} (${Math.round(100 * ersatz / Math.max(1, n))} %), Schwelle für einen zweiten Versuch laut Entscheidung 2: über 20 %\n` +
    `- Laufzeit im Mittel: ${(sek / Math.max(1, n)).toFixed(2)} s · Tokens: ${ein} Eingabe, ${aus} Ausgabe · Kosten gesamt: ${usd.toFixed(5)} $ (je Bericht ${(usd / Math.max(1, n)).toFixed(5)} $)\n` +
    `- Fehlercodes: ${Object.keys(codes).length ? Object.entries(codes).sort().map(([c, k]) => `${c} ×${k}`).join(', ') : 'keine'}\n\n` +
    `| # | Lage | Ton | Regel | Ergebnis | Wörter 18b | Wörter KI | Laufzeit | Tokens ein/aus | Kosten |\n|---|---|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n\n${det.join('\n\n')}\n`;
  a.noErrors(); document.getElementById('app-frame').remove();
  await cpbPut('probetexte.md', md);
  cpbSay(`claude/probe/probetexte.md geschrieben (Ersatzquote ${ersatz} von ${n}).`);
  return {n, ersatz, codes};
}
