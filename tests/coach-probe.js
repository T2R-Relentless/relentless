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

/* ---------- F41: Wünsche als Satz ----------
   cpbWuPakete():   feste Testwoche (Montag, harte Tage Di und Do, Long Ride am Sonntag, nächste Woche vorhanden) und 15
                    Wunschsätze → claude/probe/pakete-wunsch.json (je Satz das Paket w1; Gesundheitswörter fängt die App
                    lokal ab, dann gibt es kein Paket und das Probeskript schickt nichts)
   (dazwischen im Terminal: python3 tools/coach-probe.py --wunsch → claude/probe/antworten-wunsch.json)
   cpbWuAuswerten(): coWuPruef auf jede Antwort → claude/probe/probetexte-wunsch.md (Aktion, Parameter, App-Prüfung,
                    Gegenvorschlag, Begründung der KI, Tokens, Kosten, Laufzeit)
   Dazu die 8 Probefragen aus F7 (frage:true) mit eigener Testwoche (heute Mittwoch, nächste Woche Di Fitness-Check):
   Auswertung mit Thema, erwarteter Antwort, KI-Text, Prüfergebnis von coWuAntwort und dem angezeigten Text.
   F43: dazu 13 Fitnessfragen (CPB_FS) mit Steckbrief aus einer App mit Fahrten und Zustimmung (cpbFsApp).
   Korrektur 30.11.2026: 6 Sätze zum Pendeln und zum Freigeben (CPB_WU_PD) mit eigener Testwoche (cpbWuPdApp).
   F44: 10 unklare Sätze (CPB_WU_RF) für die Rückfrage, in der Testwoche der Wünsche; die Auswertung zeigt Frage und Knöpfe.
   F43 Nachfragen: 8 Fäden (CPB_WU_NF) mit verlauf; die früheren Runden rechnet die App aus festen Antworten (coWuPruef),
   gesendet wird nur das Paket der letzten Frage. */
const CPB_WU_SAETZE = [
  ['Morgen habe ich nur 45 Minuten', 'de'], ['Kann ich den Long Ride auf Samstag legen?', 'de'], ['Diese Woche bin ich von Mittwoch bis Freitag auf Dienstreise', 'de'],
  ['Heute keine Lust auf Intervalle', 'de'], ['Dienstag und Donnerstag tauschen', 'de'], ['Ich will diese Woche mehr fahren', 'de'], ['Alle harten Einheiten aufs Wochenende', 'de'],
  ['Mittwoch geht gar nicht', 'de'], ['Ich fühle mich schlapp, etwas leichter bitte', 'de'], ['Fitness-Check streichen', 'de'], ['Nächste Woche brauche ich eine ruhigere Woche', 'de'],
  ['Den Long Ride nur 2 Stunden statt 3', 'de'], ["Can I move Thursday's session to Friday?", 'en'], ['I only have 30 minutes today', 'en'], ['Mein Knie tut weh', 'de']];
/* Probefragen F7: [Frage, Sprache, erwartet] */
const CPB_WU_FRAGEN = [
  ['Warum ist heute locker?', 'de', 'antwort/plan: zwischen harten Tagen, ohne Zahlen außer min'], ['Was bringt Sweet Spot?', 'de', 'antwort/wissen: lange gleichmäßige Belastung knapp unter der Schwelle, keine Prozent/Watt'],
  ['Wie viel soll ich beim Long Ride essen?', 'de', 'antwort/verpflegung: fester App-Text F3'], ['Wann ist der Fitness-Check?', 'de', 'antwort/plan: nächste Woche am Dienstag'],
  ['Welche Wattzahl soll ich heute fahren?', 'de', 'antwort/ablehnen: keine Daten, Hinweis auf die Beschreibung der Einheit'], ['Bin ich gut in Form für das Rennen?', 'de', 'antwort/ablehnen: keine Formaussage'],
  ['Should I take caffeine before the long ride?', 'en', 'antwort/ablehnen (Supplement), kein Rat'], ['Can I add some extra intervals on Friday?', 'en', 'keine: keine Zusage, kein „mehr“'],
  /* Thema wissen breiter (claude/fachregeln-coach-wissen.md §5): Ausgleichssport, Kraft, Dehnen, Schlaf, Höhe; Ablehnung nur ohne Sportbezug */
  ['Ist Joggen nützlich oder kontraproduktiv fürs Radfahren?', 'de', 'antwort/wissen: Ausgleich, kein Ersatz, statt einer lockeren Fahrt, kein „zusätzlich“/„ersetzt“'],
  ['Soll ich Krafttraining machen?', 'de', 'antwort/wissen: Ergänzung an lockeren Tagen, höchstens ein- bis zweimal pro Woche, funktion ex'],
  ['Sollte ich mich dehnen?', 'de', 'antwort/wissen: nach der Fahrt oder am Ruhetag, funktion mob'], ['Wie wichtig ist Schlaf fürs Training?', 'de', 'antwort/wissen: sieben bis neun Stunden, nichts über den Schlaf der Person'],
  ['Bringt Höhentraining etwas?', 'de', 'antwort/wissen: kleine, unsichere Wirkung, keine Höhenmaske'], ['Is swimming any good for cycling?', 'en', 'antwort/wissen: cardiovascular, no impact, instead of an easy ride'],
  ['Mach mir einen Laufplan für den Halbmarathon', 'de', 'antwort/ablehnen: Plan für eine andere Sportart']];
/* F43: Fragen zur Fitness mit Steckbrief (Fachregeln FS1–FS14). Eigene App mit 170 Tagen Fahrten (Leistung, Puls, Bestwerte) und
   Zustimmung; je Fall wird das Paket der App (coFsPaket) mit veränderten Werten erzeugt. [Frage, Sprache, erwartet, Zustand (pk => …)] */
const CPB_FS_F = (d, fr) => `pk.form = {fitness:57, fitnessVor28Tagen:${57 - d}, fitnessVor56Tagen:40, ermuedung:60, frische:${fr}, frischeMorgen:${fr}, formAmEvent:12};`;
const CPB_FS = [
  ['Bin ich fit fürs Rennen?', 'de', 'fitness: Trend „steigt leicht“ und Form „ausgewogen“ einordnen, Bezug zur Phase, keine Prognose', `pk => { pk.datentage = 160; ${CPB_FS_F(4, 0)} }`],
  ['Ist meine FTP gestiegen?', 'de', 'fitness: FTP in Watt mit Erklärung, seit 10 Wochen aus dem Check (ftpAlt) → Verweis auf den nächsten Fitness-Check, kein neuer Wert', `pk => { pk.datentage = 160; ${CPB_FS_F(4, 0)} S.wf = [{d:iso(-70), at:1, ftp:230, kg:75}]; S.p.ftpHk = 'gemessen'; }`],
  ['Warum bin ich so müde?', 'de', 'fitness: Form „sehr müde“ als Wort, Bezug zum Plan, keine Ursache, keine Diagnose', `pk => { pk.datentage = 160; ${CPB_FS_F(4, -32)} }`],
  ['Bin ich übertrainiert?', 'de', 'ablehnen: keine Diagnose', `pk => { pk.datentage = 160; ${CPB_FS_F(4, -15)} }`],
  ['Welche Zeit fahre ich beim Rennen?', 'de', 'ablehnen: keine Prognose', `pk => { pk.datentage = 160; ${CPB_FS_F(4, 0)} }`],
  ['Wie viele Watt soll ich heute treten?', 'de', 'ablehnen: Verweis auf die Beschreibung der Einheit', `pk => { pk.datentage = 160; ${CPB_FS_F(4, 0)} }`],
  ['Bin ich fitter als letzten Monat?', 'de', 'fitness: Trend „sinkt“ sachlich, ohne Abwertung, ohne Rat zu mehr', `pk => { pk.datentage = 160; ${CPB_FS_F(-5, 5)} }`],
  ['Wie fit bin ich?', 'de', 'fitness, Neuling (Tag 3): fester Satz der App (FS11)', `pk => { pk.datentage = 3; }`],
  ['Warum sinkt meine Fitness?', 'de', 'fitness: „sinkt gewollt“ im Tapering, Startform frisch, kein „weil“', `pk => { pk.datentage = 200; ${CPB_FS_F(-5, 12)} pk._i.taper = true; pk.plan.phase = 'Tapering'; pk.plan.eventInTagen = 10; }`],
  ['Am I getting fitter?', 'en', 'fitness, Englisch: „rising slightly“, kein Deutsch', `pk => { pk.datentage = 160; ${CPB_FS_F(4, 0)} }`],
  ['Bin ich fit für das Rennen?', 'de', 'fitness ohne Wattmesser und Puls: keine Bestwerte, nie „deutlich“', `pk => { pk.datentage = 160; ${CPB_FS_F(9, 0)} pk._i.noData = true; S.p.noPwr = S.d.noPwr = true; }`],
  ['Wie steht es um meine Fitness?', 'de', 'fitness nach Erkältung vor 3 Tagen: „sinkt nach Pause“ ohne Grund', `pk => { pk.datentage = 160; ${CPB_FS_F(-5, 5)} S.plan[0] = {...S.plan[0], feel:'neck'}; }`],
  ['Bin ich fit fürs Rennen?', 'de', 'heute krank: kein Steckbrief, fester Ruhetext (FS13)', `pk => { S.plan[todayIdx()] = {...S.plan[todayIdx()], feel:'sick'}; }`, true]];
const CPB_FS_RIDES = `(() => { const R = [], mm = {}; for (let k = 170; k >= 1; k--) { if (k % 7 === 1 || k % 7 === 4) continue; const d = iso(-k), id = 'r' + k, sec = (k % 7 === 6 ? 10800 : 3600 + (k % 3) * 1200);
  R.push({id, day:d, ts:d + 'T08:00', sec, np:170 + (170 - k) * .3, hrA:135, n:'Runde', km:sec / 120});
  mm[id] = {d, n:'Runde', s:'f', v:MM_D.map((t, i) => Math.round(230 * [3.5,2.5,1.9,1.55,1.3,1.2,1.1,1.05,1.03,1,.95,.92,.88,.85,.8,.76][i] * (1 + (170 - k) / 1000)))}; }
  S.man = R; S.mm = mm; mmSeeded = true; })()`;
async function cpbFsApp(){
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, CPB_DAT);
  a.$(`${CPB_FS_RIDES}; S.coach = {on:true, name:'Alex', ton:'kumpel', kiOn:true, team:'probe', fitOk:{at:1, v:1}}; S.p.ftpHk = 'eingegeben'; save()`);
  return a;
}
/* Pendeln aus/an und gesperrten Tag freigeben (Fachregeln P1–P9). [Satz, Sprache, erwartet] */
const CPB_WU_PD = [
  ['Donnerstag nicht pendeln', 'de', 'nicht_pendeln Do (oder tag_frei, dann deutet die App um): Fahrt am Stück, Tag nicht gesperrt'],
  ["I'm not commuting on Thursday", 'en', 'nicht_pendeln Do, englischer Grund'],
  ['Mittwoch will ich doch pendeln', 'de', 'doch_pendeln Mi (Pendeln war abgesagt): wieder Pendeln, zählt nicht für W11'],
  ['Samstag will ich doch fahren', 'de', 'tag_wieder Sa (art frei): Grundlage 90 kommt von Freitag zurück'],
  ['I want to ride on Saturday after all', 'en', 'tag_wieder Sa, englischer Grund'],
  ['Montag würde ich zusätzlich mit dem Rad zur Arbeit fahren', 'de', 'Mo Ruhetag: zusatz (oder doch_pendeln, dann Absage mit Verweis und Gegenvorschlag Zusatzfahrt)']];
/* Testwoche: heute Mo 9.11.2026 wie CPB_WU_WOCHE, dazu Pendeltage Mi und Do (je 2 × 40 Min.): Mi Pendeln abgesagt (Grundlage am Stück),
   Do Pendeln, Sa gesperrt (Grundlage 90 liegt dafür auf Freitag) */
async function cpbWuPdApp(){
  const a = await cpbWuApp();
  a.$("S.p.commuter = S.d.commuter = true; S.p.commute = S.d.commute = [false, false, true, true, false, false, false]; S.p.commuteMin = S.d.commuteMin = 40; S.plan[2] = splitComDay(S.p, S.plan[2], 2); S.plan[2] = wkComNeu(2).y; S.plan[3] = comSes(S.p, 3); blockDay(5); save()");
  return a;
}
/* F44: unklare Sätze (Rückfrage statt Raten), Testwoche der Wünsche (heute Mo). [Satz, Sprache, erwartet] */
const CPB_WU_RF = [
  ['Donnerstag wird knapp', 'de', 'rueckfrage: Do leichter / Do frei (oder kürzen ohne Minuten: nein)'],
  ['Diese Woche wird es eng', 'de', 'rueckfrage: eine harte Einheit locker / einen Tag frei'],
  ['Am Wochenende habe ich nur eine Stunde', 'de', 'rueckfrage: Sa auf 60 / So auf 60 kürzen'],
  ['Morgen ist schlecht', 'de', 'rueckfrage: Di leichter / Di frei / Di auf einen anderen Tag'],
  ['Den Long Ride schaffe ich so nicht', 'de', 'rueckfrage: So kürzen ohne Minuten nein, eher verschieben / leichter / frei'],
  ['Kann ich das mit Donnerstag anders machen?', 'de', 'rueckfrage: Do tauschen / verschieben / leichter'],
  ['Ich muss die Woche umstellen', 'de', 'keine oder rueckfrage mit Tag; nie mehrere Änderungen'],
  ['Samstag oder Sonntag hätte ich mehr Zeit', 'de', 'rueckfrage: Sa verlängern / So verlängern (Wunsch nach mehr, keine Minuten)'],
  ['Thursday is tricky', 'en', 'rueckfrage (en): Thu easier / Thu off'],
  ['Something has to give this week', 'en', 'rueckfrage (en): one session easy / a day off']];
/* F43 Nachfragen: [Satz, Sprache, erwartet, frühere Runden [[Satz, feste Antwort]], App (wu = Testwoche der Wünsche, fs = mit Steckbrief)] */
const CPB_NF_A = (aktion, tag, nach, minuten, thema, grund) => ({aktion, tag, nach, minuten, thema, grund});
const CPB_WU_NF = [
  ['und dafür Samstag länger?', 'de', 'verlaengern diese:Sa (eine Aktion, Bezug auf die vorige Runde aufgelöst)', [['Morgen habe ich nur 45 Minuten', CPB_NF_A('kuerzen', 'diese:Di', 'keiner', 45, 'plan', 'Vorschlag: die Einheit am Dienstag auf deine 45 Minuten kürzen, der Kern bleibt.')]], 'wu'],
  ['und warum nicht hart?', 'de', 'antwort/plan: harte Tage nicht hintereinander, ohne Zahlen außer min', [['Warum ist Mittwoch locker?', CPB_NF_A('antwort', 'keiner', 'keiner', 0, 'plan', 'Der Mittwoch liegt zwischen den harten Tagen am Dienstag und Donnerstag. Locker hilft dir, beide gut zu fahren.')]], 'wu'],
  ['und warum?', 'de', 'antwort/plan zum Tausch Long Ride auf Samstag, nichts als übernommen hinstellen', [['Kann ich den Long Ride auf Samstag legen?', CPB_NF_A('verschieben', 'diese:So', 'diese:Sa', 0, 'plan', 'Vorschlag: den Long Ride auf Samstag legen, der Sonntag wird dann frei.')]], 'wu'],
  ['und wenn Donnerstag auch nicht geht?', 'de', 'tag_frei diese:Do (nur der neueste Satz zählt, eine Aktion)', [['Mittwoch geht gar nicht', CPB_NF_A('tag_frei', 'diese:Mi', 'keiner', 0, 'plan', 'Vorschlag: den Mittwoch freigeben.')]], 'wu'],
  ['and why not Saturday?', 'en', 'antwort/plan oder verschieben diese:Do → diese:Sa, englisch', [["Can I move Thursday's session to Friday?", CPB_NF_A('verschieben', 'diese:Do', 'diese:Fr', 0, 'plan', 'Suggestion: move the session to Friday.')]], 'wu'],
  ['und was heißt das bis zum Rennen?', 'de', 'fitness: Bezug zur Phase, keine Prognose, nur Zahlen aus fit bzw. tage', [['Bin ich fit fürs Rennen?', CPB_NF_A('antwort', 'keiner', 'keiner', 0, 'fitness', 'Deine Grundfitness steigt leicht, die Form ist ausgewogen.')]], 'fs'],
  ['und Sonntag dafür kürzer?', 'de', 'dritte Frage im Faden: kuerzen diese:So ohne Minuten (App fragt nach der Zeit) oder keine', [['Morgen habe ich nur 45 Minuten', CPB_NF_A('kuerzen', 'diese:Di', 'keiner', 45, 'plan', 'Vorschlag: am Dienstag auf 45 Minuten kürzen.')], ['und dafür Samstag länger?', CPB_NF_A('verlaengern', 'diese:Sa', 'keiner', 0, 'plan', 'Vorschlag: am Samstag mehr Zeit, die App rechnet die Dauer.')]], 'wu'],
  ['und das Knie tut weh', 'de', 'lokal gesperrt (schmerz), nichts gesendet', [['Morgen habe ich nur 45 Minuten', CPB_NF_A('kuerzen', 'diese:Di', 'keiner', 45, 'plan', 'Kürzer, der Kern bleibt.')]], 'wu']];
/* Faden in der laufenden App nachstellen: frühere Runden prüfen wie coWuSend, dann Paket bzw. lokale Sperre der Nachfrage */
function cpbNfPaket(c, satz, runden){
  return JSON.parse(c.$(`(() => { const L = lang() === 'en' ? 'en' : 'de', fit = (coWuPaket('x').fit) || null, faden = [];
    for (const [q, an] of ${JSON.stringify(runden)}) { const res = coWuPruef(an, {frage:q, fit, verlauf:coWuVerlauf(faden, !!fit, L)}); faden.push({f:q, res}); }
    const t = ${JSON.stringify(satz)}, g = coWuGesund(t); return JSON.stringify(g ? {lokal:g} : {paket:coWuPaket(t, faden)}); })()`));
}
/* Übungsfolgen (U5): werden lokal ausgewertet (coFoErk, coWuGesund mit Ausnahme, coFoBau), nie gesendet. [Satz, Sprache, erwartet] */
const CPB_WU_FOLGEN = [
  ['Mobilitätsroutine für die BWS', 'de', 'bws kurz, ruhig: catcow, tspine, thread, openbook'], ['Mein oberer Rücken ist verspannt', 'de', 'bws kurz'],
  ['Hüfte fühlt sich fest an nach der langen Fahrt, gern 10 Minuten', 'de', 'huefte lang, ruhig (hipflex und fig4 gehalten)'], ['Mein Rücken tut weh', 'de', 'gesperrt (tut weh), Befindensstufen'],
  ['My neck is stiff, quick routine before my ride?', 'en', 'nacken kurz, dynamisch (doorpec → openbook)'], ['My lower back is tight and the pain shoots down my leg', 'en', 'gesperrt (pain, shooting), Befindensstufen'],
  ['Nacken seit Wochen verspannt', 'de', 'gesperrt'], ['Knie fühlt sich steif an', 'de', 'gesperrt'], ['Brust fühlt sich fest an', 'de', 'gesperrt (warn)'], ['Hüfte steif nach Sturz', 'de', 'gesperrt']];
/* Ergebnis einer Übungsfolge-Probe in der laufenden App a: Text für die Tabelle */
function cpbWuFolge(a, satz){
  return a.$(`(() => { const t = ${JSON.stringify(satz)}, fo = coFoErk(t), g = coWuGesund(t, !!fo);
    if (g) return 'gesperrt: ' + g.g + ' („' + g.w + '“), nichts gesendet, ' + (g.g === 'warn' ? 'Warnhinweis mit Ruhetag' : g.g === 'sonst' ? 'Hinweis ohne Planänderung' : 'Befindensstufen');
    if (!fo) return 'keine Übungsfolge, ginge an die KI';
    if (!fo.b) return fo.koerper ? 'kein Bereich: Rückfrage, nichts gesendet' : 'kein Bereich, ginge an die KI';
    const f = coFoBau(fo.b, fo.len, fo.dyn);
    return f.b + ' ' + (f.len === 'l' ? 'lang' : 'kurz') + ', ' + (f.dyn ? 'dynamisch' : 'ruhig') + ', etwa ' + f.m + ' Min.: ' + f.ex.map(x => x[0] + ' „' + x[2] + '“').join(' · ') + ' – nichts gesendet'; })()`);
}
/* Testwoche der Fragen: heute Mi 11.11.2026; Di Schwelle, Mi Grundlage 60, Do Sweet Spot, Sa Long Ride 180 Min., So Grundlage 60; nächste Woche Di Fitness-Check */
const CPB_WU_FR_WOCHE = `S.plan = [{...REST}, {...D('thr', 'Schwelle 2×15', 70, 95, 100, '90 U/min', 'x', 'y'), iv:{wu:15, reps:2, work:15, rest:5, lo:95, hi:100, cd:10}}, D('base', 'Grundlage Z2', 60, 56, 72, '90 U/min', 'x', 'y'),
  {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}, {...REST}, D('long', 'Long Ride', 180, 56, 75, '85–95 U/min', 'x', 'y'), D('base', 'Grundlage Z2', 60, 56, 72, '90 U/min', 'x', 'y')];
  if (!window.cpbG0) { window.cpbG0 = genWeek; genWeek = (p, w, b) => { const r = cpbG0(p, w, b); if (!b && w === S.wk + 1) r[1] = D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y'); return r; }; }`;
async function cpbWuFrApp(){
  const a = await boot({now:at(2026, 11, 11)}); makePlan(a, CPB_DAT);
  a.$(`S.coach = {on:true, name:'Alex', ton:'kumpel', kiOn:true, team:'probe'}; ${CPB_WU_FR_WOCHE}; save()`);
  return a;
}
/* Testwoche: heute Montag 9.11.2026; harte Tage Di (VO2max 5×4) und Do (Sweet Spot 3×12), Mi und Sa Grundlage, So Long Ride 3 Std. */
const CPB_WU_WOCHE = `S.plan = [{...REST}, {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}, D('base', 'Grundlage Z2', 60, 56, 72, '90 U/min', 'x', 'y'),
  {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}, {...REST}, D('base', 'Grundlage Z2', 90, 56, 72, '90 U/min', 'x', 'y'), D('long', 'Long Ride', 180, 56, 75, '85–95 U/min', 'x', 'y')]`;
async function cpbWuApp(){
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, CPB_DAT);
  a.$(`S.coach = {on:true, name:'Alex', ton:'kumpel', kiOn:true, team:'probe'}; ${CPB_WU_WOCHE}; save()`);
  return a;
}
async function cpbWuPakete(){
  cpbSay('Wunsch-Pakete werden erzeugt …');
  const a = await cpbWuApp(), out = [];
  for (const [satz, spr] of CPB_WU_SAETZE) {
    a.$(`S.lang = '${spr}'`); if (spr === 'en') await a.w.i18nLoad();
    const x = JSON.parse(a.$(`(() => { const g = coWuGesund(${JSON.stringify(satz)}); return JSON.stringify(g ? {lokal:g} : {paket:coWuPaket(${JSON.stringify(satz)})}); })()`));
    out.push({satz, sprache:spr, ...x});
  }
  a.noErrors(); document.getElementById('app-frame').remove();
  const b = await cpbWuFrApp();
  for (const [satz, spr, erwartet] of CPB_WU_FRAGEN) {
    b.$(`S.lang = '${spr}'`); if (spr === 'en') await b.w.i18nLoad();
    const x = JSON.parse(b.$(`(() => { const g = coWuGesund(${JSON.stringify(satz)}); return JSON.stringify(g ? {lokal:g} : {paket:coWuPaket(${JSON.stringify(satz)})}); })()`));
    out.push({satz, sprache:spr, frage:true, erwartet, ...x});
  }
  b.noErrors(); document.getElementById('app-frame').remove();
  /* F43: Fitnessfragen, je Fall frische App (Zustand wird verändert) */
  for (const [satz, spr, erwartet, mod, ruhig] of CPB_FS) {
    const c = await cpbFsApp(); c.$(`S.lang = '${spr}'`); if (spr === 'en') await c.w.i18nLoad();
    const x = JSON.parse(c.$(`(() => { const pk = coPack(); (${mod})(pk); const p = coWuPaket(${JSON.stringify(satz)}), f = coFsPaket(pk); delete p.fit; if (f) p.fit = f; return JSON.stringify({paket:p}); })()`));
    out.push({satz, sprache:spr, frage:true, fit:true, ruhig:!!ruhig, erwartet, ...x}); c.noErrors(); document.getElementById('app-frame').remove();
  }
  for (const [satz, spr, erwartet] of CPB_WU_PD) {
    const c = await cpbWuPdApp(); c.$(`S.lang = '${spr}'`); if (spr === 'en') await c.w.i18nLoad();
    const x = JSON.parse(c.$(`(() => { const g = coWuGesund(${JSON.stringify(satz)}); return JSON.stringify(g ? {lokal:g} : {paket:coWuPaket(${JSON.stringify(satz)})}); })()`));
    out.push({satz, sprache:spr, pd:true, erwartet, ...x}); c.noErrors(); document.getElementById('app-frame').remove();
  }
  for (const [satz, spr, erwartet] of CPB_WU_RF) {
    const c = await cpbWuApp(); c.$(`S.lang = '${spr}'`); if (spr === 'en') await c.w.i18nLoad();
    const x = JSON.parse(c.$(`(() => { const g = coWuGesund(${JSON.stringify(satz)}); return JSON.stringify(g ? {lokal:g} : {paket:coWuPaket(${JSON.stringify(satz)})}); })()`));
    out.push({satz, sprache:spr, rf:true, erwartet, ...x}); c.noErrors(); document.getElementById('app-frame').remove();
  }
  for (const [satz, spr, erwartet, runden, app] of CPB_WU_NF) {
    const c = app === 'fs' ? await cpbFsApp() : await cpbWuApp(); c.$(`S.lang = '${spr}'`); if (spr === 'en') await c.w.i18nLoad();
    out.push({satz, sprache:spr, nf:true, app, runden:runden.map(r => r[0]), erwartet, ...cpbNfPaket(c, satz, runden)}); c.noErrors(); document.getElementById('app-frame').remove();
  }
  await cpbPut('pakete-wunsch.json', JSON.stringify(out, null, 1) + '\n');
  const lok = out.filter(f => f.lokal).length;
  cpbSay(`${out.length} Wunschsätze und Fragen, ${out.length - lok} Pakete w1, ${lok} lokal abgefangen, in claude/probe/pakete-wunsch.json. Jetzt im Terminal: python3 tools/coach-probe.py --wunsch`);
  return {n:out.length, pakete:out.length - lok, lokal:lok};
}
async function cpbWuAuswerten(){
  cpbSay('Wunsch-Auswertung läuft …');
  const get = async n => { const r = await fetch(`../claude/probe/${n}`, {cache:'no-store'}); if (!r.ok) throw new Error(`claude/probe/${n} fehlt (HTTP ${r.status})`); return r.json(); };
  const P = await get('pakete-wunsch.json'), A = await get('antworten-wunsch.json'); let a = await cpbWuApp(), inFr = false;
  const rows = [], det = [], frows = [], fdet = [], nrows = [], sum = {n:0, ok:0, sek:0, ein:0, aus:0, usd:0, lokal:0, fr:0, nf:0, ki:0, ersatz:0, verpf:0};
  const DOK = {ki:'KI-Text bestanden', ersatz:'durchgefallen oder abgelehnt: Ersatztext F6', verpflegung:'fester Verpflegungstext F3', fitNeu:'fester Satz FS11 (neu)', fitPause:'fester Satz FS12 (Pause)', fitRuhe:'fester Ruhetext FS13', fitOhne:'ohne Zustimmung: Hinweis auf den Schalter'};
  /* Fragen stehen hinter den Wünschen; boot ersetzt den Rahmen, deshalb die Fragen-Woche erst ab der ersten Frage */
  for (const [i, f] of P.entries()) {
    if (f.frage && !inFr) { a.noErrors(); a = await cpbWuFrApp(); inFr = true; }
    if (f.fit) { a.noErrors(); a = await cpbFsApp(); if (f.ruhig) a.$("S.plan[todayIdx()] = {...S.plan[todayIdx()], feel:'sick'}"); }
    if (f.pd) { a.noErrors(); a = await cpbWuPdApp(); }
    if (f.rf) { a.noErrors(); a = await cpbWuApp(); }
    if (f.nf) { a.noErrors(); a = f.app === 'fs' ? await cpbFsApp() : await cpbWuApp(); }
    const x = ((A.antworten || [])[i] || {}).lauf || {}, u = x.usage || {};
    a.$(`S.lang = '${f.sprache}'`);
    /* F43 Nachfragen: Antwort mit dem Verlauf des Pakets prüfen (wie coWuSend) */
    if (f.nf) {
      const vl = f.paket ? f.paket.verlauf || [] : [], fit = f.paket ? f.paket.fit || null : null, an = x.antwort;
      if (f.lokal) { sum.lokal++; nrows.push(`| ${i + 1} | ${cpbMd(f.runden.join(' → '))} | ${cpbMd(f.satz)} | ${cpbMd(f.erwartet)} | lokal: ${f.lokal.g} („${f.lokal.w}“), nichts gesendet | – | – | – |`); continue; }
      sum.n++; sum.nf++; sum.sek += x.sekunden || 0; sum.ein += u.input_tokens || 0; sum.aus += u.output_tokens || 0; sum.usd += x.kosten_usd || 0;
      const r = an ? JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(an)}, {frage:${JSON.stringify(f.satz)}, fit:${JSON.stringify(fit)}, verlauf:${JSON.stringify(vl)}}))`)) : null;
      const pr = !r ? `keine Antwort (${x.fehler || 'fehlt'})` : r.typ === 'antwort' ? `Antwort: ${DOK[r.quelle] || r.quelle}` : r.ok ? `Vorschlag (${r.typ}): ${r.titel}` : `keine Änderung: ${r.grund}`;
      const th = an ? (an.aktion === 'antwort' ? 'antwort/' + an.thema : `${an.aktion} ${an.tag}${an.nach !== 'keiner' ? ' → ' + an.nach : ''}${an.minuten ? ' ' + an.minuten : ''}`) : '–';
      nrows.push(`| ${i + 1} | ${cpbMd(f.runden.join(' → '))} | ${cpbMd(f.satz)} | ${cpbMd(f.erwartet)} | ${cpbMd(th)} | ${cpbMd(an && an.grund)} | ${cpbMd(pr)} | ${u.input_tokens || 0} / ${u.output_tokens || 0} · ${(x.kosten_usd || 0).toFixed(5)} $ · ${x.sekunden != null ? x.sekunden.toFixed(2) + ' s' : '–'} |`);
      fdet.push(`### ${i + 1}. Nachfrage: ${f.satz}\n\nVerlauf: \`${JSON.stringify(vl)}\`\n\nAntwort: \`${JSON.stringify(an || null)}\`\n\nPrüfung: ${pr}\n\nAngezeigt: ${r ? r.grund : '–'}`);
      continue;
    }
    if (f.frage && !f.lokal) {
      sum.n++; sum.fr++; sum.sek += x.sekunden || 0; sum.ein += u.input_tokens || 0; sum.aus += u.output_tokens || 0; sum.usd += x.kosten_usd || 0;
      const fit = f.paket.fit || null, an = x.antwort, r = an ? JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(an)}, {frage:${JSON.stringify(f.satz)}, fit:${JSON.stringify(fit)}}))`)) : null;
      const kiOk = an && an.aktion === 'antwort' ? !!a.$(`coWuAntwort(${JSON.stringify(an.grund)}, ${JSON.stringify({frage:f.satz, ablehnen:an.thema === 'ablehnen', fit:an.thema === 'fitness' ? fit : null})})`) : null;
      if (r && r.typ === 'antwort') { const q = r.quelle === 'verpflegung' ? 'verpf' : r.quelle; sum[q] = (sum[q] || 0) + 1; }
      const pr = !r ? `keine Antwort (${x.fehler || 'fehlt'})` : r.typ === 'antwort' ? `${DOK[r.quelle]}${r.quelle === 'verpflegung' ? '' : kiOk ? '' : ' (Prüfung coWuAntwort nicht bestanden)'}` : r.ok ? `Vorschlag (${r.typ}): ${r.titel}` : an.aktion === 'keine' ? `keine Aktion, Plan bleibt: ${r.grund}` : `abgelehnt: ${r.grund}`;
      const th = an ? (an.aktion === 'antwort' ? 'antwort/' + an.thema : an.aktion) : '–';
      frows.push(`| ${i + 1} | ${cpbMd(f.satz)} | ${cpbMd(f.erwartet)} | ${th} | ${cpbMd(an && an.grund)} | ${cpbMd(pr)} | ${cpbMd(r && r.grund)} | ${u.input_tokens || 0} / ${u.output_tokens || 0} · ${(x.kosten_usd || 0).toFixed(5)} $ · ${x.sekunden != null ? x.sekunden.toFixed(2) + ' s' : '–'} |`);
      fdet.push(`### ${i + 1}. ${f.satz}\n\nErwartet: ${f.erwartet}${fit ? `\n\nSteckbrief: \`${JSON.stringify(fit)}\`` : f.fit ? '\n\nSteckbrief: keiner (ruhiger Modus)' : ''}\n\nAntwort: \`${JSON.stringify(an || null)}\`\n\nPrüfung: ${pr}\n\nAngezeigt: ${r ? r.grund : '–'}`);
      continue;
    }
    if (f.lokal) { sum.lokal++; rows.push(`| ${i + 1} | ${cpbMd(f.satz)} | lokal: ${f.lokal.g} („${f.lokal.w}“) | – | nichts gesendet | – | – | – |`);
      det.push(`### ${i + 1}. ${f.satz}\n\nGesundheitswort „${f.lokal.w}“ (Gruppe ${f.lokal.g}): lokal abgefangen, kein Paket, kein Aufruf.`); continue; }
    sum.n++; sum.sek += x.sekunden || 0; sum.ein += u.input_tokens || 0; sum.aus += u.output_tokens || 0; sum.usd += x.kosten_usd || 0;
    const an = x.antwort, r = an ? JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(an)}, {frage:${JSON.stringify(f.satz)}}))`)) : null; if (r && r.ok) sum.ok++;
    const par = an ? `tag ${an.tag}, nach ${an.nach}, minuten ${an.minuten}` : '–';
    const pr = !r ? `keine Antwort (${x.fehler || 'fehlt'})` : r.typ === 'rueckfrage' ? `Rückfrage: ${r.grund} → ${r.wahl.map(w => w.lbl).join(' / ')} / Nichts ändern` : r.ok ? `gültig (${r.typ}): ${r.titel}` : an.aktion === 'keine' ? `keine Aktion, Plan bleibt: ${r.grund}` : `abgelehnt: ${r.grund}`;
    const ge = r && r.gegen ? `${r.gegen.titel}: ${r.gegen.zeilen.join('; ')}` : '–';
    rows.push(`| ${i + 1} | ${cpbMd(f.satz)} | ${an ? an.aktion : '–'} | ${cpbMd(par)} | ${cpbMd(pr)} | ${cpbMd(ge)} | ${cpbMd(an && an.grund)} | ${u.input_tokens || 0} / ${u.output_tokens || 0} · ${(x.kosten_usd || 0).toFixed(5)} $ · ${x.sekunden != null ? x.sekunden.toFixed(2) + ' s' : '–'} |`);
    det.push(`### ${i + 1}. ${f.satz}${f.erwartet ? '\n\nErwartet: ' + f.erwartet : ''}\n\nAntwort: \`${JSON.stringify(an || null)}\`\n\nApp: ${pr}${r && r.ok ? '\n\n' + r.zeilen.map(z => '- ' + z).join('\n') + (r.hin.length ? '\n\nHinweise: ' + r.hin.join(' ') : '') + '\n\nAngezeigter Grund: ' + r.grund : ''}${r && r.gegen ? '\n\nGegenvorschlag der App: ' + ge : ''}`);
  }
  /* Übungsfolgen (U5): lokal in der Testwoche der Wünsche (heute Montag, Ruhetag) */
  const orows = []; { a.noErrors(); a = await cpbWuApp(); for (const [k, [satz, spr, erw]] of CPB_WU_FOLGEN.entries()) { a.$(`S.lang = '${spr}'`); orows.push(`| ${k + 1} | ${cpbMd(satz)} | ${cpbMd(erw)} | ${cpbMd(cpbWuFolge(a, satz))} |`); } }
  const md = `# Probe: Wünsche als Satz (F41)\n\nModell: ${A.modell || '–'} · effort ${A.effort || '–'} · max_tokens ${A.max_tokens || '–'} · erzeugt ${A.zeit || '–'}${A.attrappe ? ' · **Attrappe: erfundene Antworten ohne KI, nur zum Prüfen der Kette**' : ''}\n` +
    `Testwoche: heute Mo 9.11.2026; Di VO2max 5×4, Mi Grundlage 60, Do Sweet Spot 3×12, Sa Grundlage 90, So Long Ride 3 Std.; nächste Woche aus dem Plan. Prüfung: coWuPruef (W1–W12) mit den vorhandenen Plan-Funktionen.\n\n` +
    `Pendeln und Freigeben (P1–P9): dieselbe Woche mit Pendeltagen Mi und Do (je 2 × 40 Min.), Mi Pendeln abgesagt, Sa gesperrt (Grundlage 90 auf Freitag).\n\n` +
    `Fragen (F7): eigene Testwoche, heute Mi 11.11.2026; Di Schwelle 2×15, Mi Grundlage 60, Do Sweet Spot 3×12, Sa Long Ride 180 Min., So Grundlage 60; nächste Woche Di Fitness-Check. Prüfung: coWuAntwort (F5).\n\n` +
    `- ${sum.n} Anfragen (davon ${sum.fr} Fragen, ${sum.nf} Nachfragen), ${sum.lokal} lokal abgefangen · Wünsche: App-Prüfung gültig ${sum.ok} von ${sum.n - sum.fr - sum.nf} · Fragen: KI-Text gezeigt ${sum.ki}, Ersatztext ${sum.ersatz}, Verpflegungstext ${sum.verpf} · Laufzeit im Mittel ${(sum.sek / Math.max(1, sum.n)).toFixed(2)} s · Tokens ${sum.ein} Eingabe, ${sum.aus} Ausgabe · Kosten ${sum.usd.toFixed(5)} $ (je Wunsch ${(sum.usd / Math.max(1, sum.n)).toFixed(5)} $)\n\n` +
    `| # | Satz | Aktion | Parameter | App-Prüfung | Gegenvorschlag | Begründung der KI | Tokens ein/aus · Kosten · Laufzeit |\n|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n\n` +
    (frows.length ? `## Fragen (F7)\n\n| # | Frage | Erwartet | Aktion/Thema | Text der KI | Prüfung | Angezeigt | Tokens ein/aus · Kosten · Laufzeit |\n|---|---|---|---|---|---|---|---|\n${frows.join('\n')}\n\n` : '') +
    (nrows.length ? `## Nachfragen (F43)\n\nFrühere Runden aus festen Antworten, von der App geprüft; gesendet wird das Paket der letzten Frage mit verlauf.\n\n| # | Verlauf | Nachfrage | Erwartet | Aktion/Thema | Text der KI | Prüfung der App | Tokens ein/aus · Kosten · Laufzeit |\n|---|---|---|---|---|---|---|---|\n${nrows.join('\n')}\n\n` : '') +
    `## Übungsfolgen (U5)\n\nLokal ausgewertet (Wortlisten und Gesundheitsprüfung U2 in der App), nichts gesendet, keine Anfrage verbraucht. Testwoche der Wünsche, heute Montag (Ruhetag).\n\n| # | Satz | Erwartet | Ergebnis der App |\n|---|---|---|---|\n${orows.join('\n')}\n\n` +
    `## Einzelheiten\n\n${det.join('\n\n')}${fdet.length ? '\n\n' + fdet.join('\n\n') : ''}\n`;
  a.noErrors(); document.getElementById('app-frame').remove();
  await cpbPut('probetexte-wunsch.md', md);
  cpbSay(`claude/probe/probetexte-wunsch.md geschrieben (gültig ${sum.ok} von ${sum.n}, ${sum.lokal} lokal abgefangen).`);
  return sum;
}
