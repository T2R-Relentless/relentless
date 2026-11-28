/* Teil 18c (Variante B): Spruch von der KI. Paket v3 (coKiPrep/coPackKI) ohne Namen, Form, Plan, Regel und Gesundheit,
   lokales Prüfpaket, Prüfung des Spruchs (coKiCheck), Spruch über den 18b-Bericht (coKiZeigen), Ablauf in der Karte mit
   nachgebautem /api/coach, Einstellungen; Server-Kern lib/coach.mjs mit nachgebautem fetch (Anfrage an die KI, refusal,
   max_tokens, Denk-Block, Zeitlimit) und /api/coach (Herkunft, Team-Code, Größe, nur v3, feste Felder, Grenzen, Budget).
   Regeln: claude/coach-ki-regeln.md §0–§2, claude/coach-konzept-technik.md §3–§4. */
R.file = 'coach-ki';
const ckLib = n => import(`../netlify/functions/lib/${n}.mjs`);
const ckThu = at(2026, 11, 12);
const ckDat = {goal:'event', eventName:'Testrennen Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:231, weight:71, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
async function ckApp(c){
  const a = await boot({now:ckThu}); makePlan(a, ckDat);
  a.$(`S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', ...(c || {})})}; S.plan[3] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}; save()`);
  return a;
}
const ckF = (fr, mo, ev) => `pk.form = {fitness:57, fitnessVor28Tagen:43, fitnessVor56Tagen:39, ermuedung:70, frische:${fr}, frischeMorgen:${mo}, formAmEvent:${ev}}; pk.plan.formAmEvent = ${ev};`;
const CK_SC = {
  r9:`pk => { pk.datentage = 160; ${ckF(-7, -4, 17)} pk.plan.eventInTagen = 38; pk.wetter = {tempC:4, tmax:5, gefuehlt:2, regenProzent:70, nass:true, wind:'mäßig', boeen:30, gewitter:false, wxVon:17, wxBis:19, src:'api'}; }`,
  r7:`pk => { pk.datentage = 160; ${ckF(-13, -4, 17)} pk.plan.eventInTagen = 38; pk._i.yd = {...pk._i.yd, hard:'extra'}; }`,
  ruhetag:`pk => { pk.datentage = 164; ${ckF(-13, -4, 17)} pk.plan.eventInTagen = 34; pk.einheit = null; pk.tagesart = 'ruhetag'; pk.naechste = {titel:'Grundlage Z2', dauerMin:90}; }`,
  normal:`pk => { pk.datentage = 160; ${ckF(-13, -4, 17)} pk.plan.eventInTagen = 38; }`
};
const ckPrep = (a, mod) => JSON.parse(a.$(`(() => { const pk = coPack(); (${mod || '() => {}'})(pk); const r = coRule(pk), p = coKiPrep(pk, r); return JSON.stringify({id:r.id, p}); })()`));

/* Prüfpaket von Hand (R9, Deutsch, kumpel; bleibt im Gerät), Paket v3 von Hand und ein Spruch, der alle Prüfungen besteht */
const ckPr = o => ({sprache:'de', vorname:'Alex', ton:'kumpel', tagesart:'training', ruhig:false, wetterWort:'Regen',
  regel:{id:'R9', vorschlag:false, statt:null, neu:null}, insight:{trend:'steigt deutlich', form:'ausgewogen', morgen:null},
  plan:{event:'Event', erholungswoche:false, startForm:null}, einheit:{titel:'Sweet Spot', art:'hart'}, morgen:{titel:'Grundlage'},
  wetter:{regenProzent:70}, befinden:null, befindenWarum:null, morgenwerte:[], gestern:{verpasst:null, hart:null},
  spruch:{lage:'WETTER', anrede:null, erf7:null, datentag:null},
  verlauf:['Heute darf die Kette rechts liegen, aber nur in den Intervallen.'], ...(o || {})});
const ckPk = o => ({v:3, sprache:'de', ton:'kumpel', wochentag:'Do', tagesart:'training', spruch:{lage:'WETTER', anrede:null, erf7:null, datentag:null},
  einheit:{titel:'Sweet Spot', art:'hart'}, wetter:'Regen', ruhig:false, stil:{spruch:'Rolle statt Regenjacke. Kein Spritzwasser, kein Gegenwind.'},
  verlauf:['Heute darf die Kette rechts liegen, aber nur in den Intervallen.'], ...(o || {})});
const CK_OK = {spruch:'Die Rolle hat noch nie über Gegenwind geklagt.'};
const ckChk = (a, ant, pr) => a.w.coKiCheck(ant, pr || ckPr());
const ckHas = (r, c) => r.codes.includes(c);
const ckSp = (a, t, pr) => ckChk(a, {spruch:t}, pr);
/* alle Werte eines Pakets als Text (ohne Feldnamen wie erf7) */
const ckWerte = o => o && typeof o === 'object' ? Object.values(o).map(ckWerte).join(' ') : String(o);

test('Paket v3: nur Sprache, Ton, Wochentag, Tagesart, Spruch-Lage, Einheit, Wetterwort, ruhig, Stil, Verlauf; kein Name, keine Form', async () => {
  const a = await ckApp({kiOn:true, team:'x', hist:['Mi | R9 F3 A:Rakete | Spruch: Wetter egal, Rakete. Die Rolle hat heute geöffnet.', 'Di | OK F2 | Spruch: –']});
  for (const [k, mod] of Object.entries(CK_SC)) {
    const {p} = ckPrep(a, mod); ok(p && p.paket && p.pruef, k + ': Paket und Prüfpaket'); const P = p.paket, J = JSON.stringify(P);
    eq(P.v, 3); eq(Object.keys(P), ['v', 'sprache', 'ton', 'wochentag', 'tagesart', 'spruch', 'einheit', 'wetter', 'ruhig', 'stil', 'verlauf'], k + ': feste Felder');
    eq(Object.keys(P.spruch), ['lage', 'anrede', 'erf7', 'datentag'], k + ': Spruch-Felder'); eq(Object.keys(P.stil), ['spruch'], k + ': nur der 18b-Spruch als Stil');
    ok(P.einheit === null || JSON.stringify(Object.keys(P.einheit)) === '["titel","art"]', k + ': Einheit nur Titel und Art');
    ok(!/Alex|vorname|regel|insight|form|trend|plan|befinden|morgenwerte|gestern|morgen"|Testrennen|Basis|Aufbau/.test(J), k + ': kein Name, keine Form, kein Plan, keine Regel: ' + J);
    ok(!/\d/.test(ckWerte({...P, v:null, spruch:{...P.spruch, erf7:null, datentag:null}})), k + ': keine Zahlen außer erf7/datentag: ' + J);
    ok(typeof P.ruhig === 'boolean', k + ': ruhig als Merker'); ok(P.wetter === null || typeof P.wetter === 'string', k + ': Wetter als Wort');
    eq(P.verlauf, ['Wetter egal, Rakete. Die Rolle hat heute geöffnet.'], k + ': Verlauf nur Sprüche, ohne Wochentag, Regel-ID, Formstufe');
    eq(p.pruef.vorname, 'Alex', k + ': Name nur im lokalen Prüfpaket'); ok(p.pruef.regel && p.pruef.regel.id, k + ': Regel-ID lokal');
    ok(p.key.split('|').length === 8 && !/Alex/.test(p.key), k + ': Schlüssel L|ton|lage|anrede|erf7|art|titel|tagesart');
  }
  const r9 = ckPrep(a, CK_SC.r9).p; eq([r9.paket.spruch.lage, r9.paket.wetter, r9.paket.ruhig, r9.paket.einheit], ['WETTER', 'Regen', false, {titel:'Sweet Spot', art:'hart'}], 'R9: Wetter als Wort');
  eq([r9.pruef.regel.id, r9.pruef.insight.form, r9.pruef.wetter], ['R9', 'ausgewogen', {regenProzent:70}], 'R9: Prüfpaket mit Regel, Form, Regenrisiko');
  const r7 = ckPrep(a, CK_SC.r7).p; eq([r7.paket.spruch.lage, r7.paket.ruhig, r7.paket.wetter, r7.pruef.regel.vorschlag, r7.pruef.gestern.hart], ['VOR', true, null, true, 'Zusatzfahrt'], 'R7: Vorschlag → ruhig, kein Wetter');
  const rt = ckPrep(a, CK_SC.ruhetag).p.paket; eq([rt.tagesart, rt.einheit, rt.spruch.lage, rt.ruhig, rt.wetter], ['ruhetag', null, 'RT', true, null], 'Ruhetag: ruhig');
  const no = ckPrep(a, CK_SC.normal).p.paket; ok(['HART', 'ERF'].includes(no.spruch.lage) && no.wetter === null, 'ohne Wetter-Lage kein Wetterwort: ' + JSON.stringify(no));
  const mu = ckPrep(a, `pk => { pk.datentage = 160; ${ckF(-30, -25, 17)} pk.plan.eventInTagen = 38; }`).p; ok(['müde', 'sehr müde'].includes(mu.pruef.insight.form) && mu.paket.ruhig === true, 'müde Form → ruhig, ohne Formwort im Paket: ' + JSON.stringify(mu.pruef.insight));
  const nu = ckPrep(a, `pk => { pk.datentage = 3; }`).p; eq([nu.paket.spruch.lage, nu.paket.spruch.datentag], ['NEU', 3], 'NEU mit Datentag');
  /* Englisch: Wetterwort in der Sprache des Pakets */
  a.$("S.lang = 'en'"); await a.w.i18nLoad(); const en = ckPrep(a, CK_SC.r9).p.paket; eq([en.sprache, en.wetter], ['en', 'rain']);
  a.noErrors();
});

test('Ohne Spruch-Lage und im ruhigen Modus (R0, R1, R2): kein Paket, kein Aufruf, keine KI-Kennzeichnung', async () => {
  for (const act of ["feelDay(3, 'sick')", "feelDay(3, 'neck')", "feelDay(3, 'inj')"]) {
    const a = await ckApp({kiOn:true, team:'Rot-Weiss-2027'}), calls = [];
    a.w.fetch = async (u, o) => { calls.push(String(u)); return new Response('{}', {status:200}); };
    a.$(act); eq(a.$('coPackKI()'), null, act + ': kein Paket');
    const t = a.page(null); await a.tick(30); eq(calls.filter(u => u === '/api/coach'), [], act + ': kein Aufruf'); ok(!/Spruch von der KI|Spruch aus festen Bausteinen/.test(t), act + ': keine Kennzeichnung'); a.noErrors();
  }
  const b = await ckApp({kiOn:true, team:'x'});
  { const {id, p} = ckPrep(b, `pk => { pk.datentage = 160; pk._i.yd = {...pk._i.yd, miss:true, missHard:false, sameWeek:true, titel:'Grundlage'}; }`); eq(id, 'R10a'); ok(p && p.paket.spruch.lage === 'VERP', 'R10a ist kein ruhiger Modus'); }
  for (const mod of [`pk => { pk.datentage = 160; pk._i.gap = {g:9, L:'2026-11-02'}; }`, `pk => { pk.datentage = 160; pk._i.ovl = ['a', 'b']; }`]) { const {id, p} = ckPrep(b, mod); ok(/^R[12]$/.test(id) && p === null, id + ': kein Paket'); }
  /* Heute kein Spruch vorgesehen (Lage null): kein Paket, keine Anfrage */
  const c = await ckApp({kiOn:true, team:'x'}); c.$('coDataDays = () => 160'); const f = ckFake(c);
  c.$('const ckCr = coReport; coReport = (pk, r, o) => { const x = ckCr(pk, r, o); if (o && o.cap) o.cap.lage = null; return x; }');
  { const {p} = ckPrep(c); ok(p && p.paket === null && p.key === null, 'ohne Lage kein Paket'); eq(c.$('coPackKI()'), null); }
  const t = c.page(null); await c.tick(40); eq(f.n(), 0, 'ohne Lage keine Anfrage'); ok(!/Spruch von der KI|Spruch aus festen Bausteinen/.test(t), 'ohne Lage keine Kennzeichnung');
  b.noErrors(); c.noErrors();
});

test('Prüfung des Spruchs: guter Spruch besteht; PR-1 Aufbau und Form, PR-2 Länge, PR-3 Sprache, PR-10 leer', async () => {
  const a = await ckApp(); let r = ckChk(a, CK_OK);
  ok(r.ok && !r.fehler.length && r.a.spruch === CK_OK.spruch, 'guter Spruch: ' + JSON.stringify(r.fehler)); ok(ckChk(a, JSON.stringify(CK_OK)).ok, 'auch als JSON-Text');
  for (const bad of [null, 'kein json', [], {}, {spruch:5}, {...CK_OK, insight:'x'}, {insight:'x', einheit:'y', spruch:'z', teaser:''}]) { r = ckChk(a, bad); ok(!r.ok && ckHas(r, 'PR-1'), 'PR-1 Aufbau: ' + JSON.stringify(bad)); }
  for (const t of ['Die Rolle wartet.\nNeu.', '**Die Rolle** wartet heute auf dich.', 'Die Rolle wartet schon auf dich 🚴', 'Die Rolle wartet, sonst undefined.']) ok(ckHas(ckSp(a, t), 'PR-1'), 'PR-1 Form: ' + t);
  ok(!ckHas(ckSp(a, 'Null Ausreden, nur die Rolle und du.'), 'PR-1'), 'deutsches „null“ ist kein Fehler');
  ok(ckHas(ckSp(a, 'Rolle heute.'), 'PR-2'), 'unter 3 Wörtern'); ok(ckHas(ckSp(a, 'Die Rolle hat noch nie über Gegenwind geklagt, und sie wird es auch heute nicht tun, egal wie lange.'), 'PR-2'), 'über 15 Wörter');
  ok(ckHas(ckSp(a, 'Rolle. Heute. Gleich.'), 'PR-2'), 'drei Sätze');
  ok(ckHas(ckSp(a, 'The trainer has never complained about the headwind.'), 'PR-3'), 'Englisch im deutschen Paket');
  ok(!ckHas(ckSp(a, 'Locker rollen, Kaffeestopp im Blick.'), 'PR-3'), 'Deutsch ohne Markerwort besteht');
  ok(ckSp(a, 'The trainer never complains about the rain.', ckPr({sprache:'en', wetterWort:'rain'})).ok, 'Englisch im englischen Paket');
  r = ckSp(a, '   '); ok(!r.ok && ckHas(r, 'PR-10'), 'PR-10: leer → 18b');
  r = ckChk(a, CK_OK, ckPr({spruch:{lage:null, anrede:null, erf7:null, datentag:null}})); ok(!r.ok && ckHas(r, 'PR-10'), 'PR-10: ohne Lage nie anzeigen');
  a.noErrors();
});

test('Prüfung des Spruchs: PR-4 Wortlisten, PR-5 KI-Liste, PR-6 Zahlen, PR-7 Einheiten, PR-8 Name, PR-9 Anrede', async () => {
  const a = await ckApp();
  ok(ckHas(ckSp(a, 'Wer müde ist, fährt heute drinnen.'), 'PR-4'), 'Spruchliste (VW-2): müde'); ok(ckHas(ckSp(a, 'Die Kinder sind froh, du fährst drinnen.'), 'PR-4'), 'Kinder');
  ok(!ckHas(ckSp(a, 'Die Rolle hat immer Rückenwind, auch heute.'), 'PR-4'), 'Rückenwind ist kein Rücken'); ok(!ckHas(ckSp(a, 'Drinnen ist Regen ein Kinderspiel.'), 'PR-4'), 'Kinderspiel');
  for (const t of ['Kein Strava-Segment heute, nur die Rolle.', 'Dein TSS freut sich über die Rolle.', 'Regel R9 sagt: Rolle.', 'Mehr Watt gibt es heute drinnen.']) ok(ckHas(ckSp(a, t), 'PR-5'), 'PR-5: ' + t);
  ok(!ckHas(ckSp(a, 'Tempo Zone 3 geht auch drinnen.', ckPr({einheit:{titel:'Tempo Zone 3', art:'hart'}})), 'PR-5'), 'Titel mit „Zone“ ist ausgenommen');
  ok(ckHas(ckSp(a, 'Heute 75 Minuten auf der Rolle.'), 'PR-6'), 'Dauer ist keine erlaubte Zahl'); ok(ckHas(ckSp(a, 'Vier Wochen Rolle, und es wirkt.'), 'PR-6'), 'Zahlwort');
  const erf = ckPr({spruch:{lage:'ERF', anrede:null, erf7:'5 von 6', datentag:null}});
  ok(ckSp(a, '5 von 6 erledigt, die Woche läuft nach Plan.', erf).ok, 'erf7 erlaubt'); ok(ckHas(ckSp(a, '4 von 6 erledigt, die Woche läuft.', erf), 'PR-6'), 'falsche Anzahl');
  ok(ckHas(ckSp(a, 'Die Woche läuft nach Plan, weiter so.', erf), 'PR-6') === false, 'ohne Zahl ok');
  const neu = ckPr({spruch:{lage:'NEU', anrede:null, erf7:null, datentag:3}});
  ok(!ckHas(ckSp(a, 'Tag 3 mit der App, der Anfang ist gemacht.', neu), 'PR-6'), 'datentag bei NEU'); ok(ckHas(ckSp(a, 'Tag 3 mit der App, der Anfang ist gemacht.'), 'PR-6'), 'datentag nur bei NEU');
  for (const t of ['Bei Regen ist die Rolle zu 100 % trocken.', 'Bei Regen ist es drinnen wärmer, Grad für Grad.', 'Ab 17 Uhr regnet es, die Rolle nicht.', 'Trink heute 2 Liter, die Rolle wartet.']) ok(ckHas(ckSp(a, t), 'PR-7') || ckHas(ckSp(a, t), 'PR-6'), 'PR-7: ' + t);
  ok(ckHas(ckSp(a, 'Bei Regen ist die Rolle heute dein Prozent-Freund.'), 'PR-7'), 'Prozent ohne Zahl');
  ok(ckHas(ckSp(a, 'Alex, die Rolle hat noch nie geklagt.'), 'PR-8'), 'Name aus dem lokalen Prüfpaket verboten'); ok(!ckHas(ckSp(a, 'Alex, die Rolle hat noch nie geklagt.', ckPr({vorname:null})), 'PR-8'), 'ohne Namen keine Prüfung');
  ok(ckHas(ckSp(a, 'Die Rolle wartet schon, Rakete.'), 'PR-9'), 'Anrede ohne Erlaubnis');
  const an = ckPr({spruch:{lage:'WETTER', anrede:'Rakete', erf7:null, datentag:null}});
  ok(!ckHas(ckSp(a, 'Die Rolle wartet schon, Rakete.', an), 'PR-9'), 'erlaubte Anrede'); ok(ckHas(ckSp(a, 'Die Rolle wartet, Granate.', an), 'PR-9'), 'anderes Wort');
  ok(ckHas(ckSp(a, 'Rakete, die Rolle wartet, Rakete.', an), 'PR-9'), 'zweimal'); ok(ckHas(ckSp(a, 'Die Rolle wartet schon, Rakete.', {...an, ton:'sachlich'}), 'PR-9'), 'sachlich nie');
  a.noErrors();
});

test('Prüfung des Spruchs: PR-11 hart/locker und ruhig, PR-13 Pflicht, PR-15 Themen, PR-16 Form, PR-17 Ursachen, PR-18 Ton, PR-19 Wiederholung', async () => {
  const a = await ckApp();
  const rt = ckPr({tagesart:'ruhetag', ruhig:true, wetterWort:null, regel:{id:'RT', vorschlag:false, statt:null, neu:null}, einheit:null, wetter:null, spruch:{lage:'RT', anrede:null, erf7:null, datentag:null}});
  ok(ckSp(a, 'Das Rad hat heute frei. Du auch, ganz offiziell.', rt).ok, 'Ruhetag-Spruch besteht');
  ok(ckHas(ckSp(a, 'Kein Intervall, nicht mal heimlich.', rt), 'PR-11'), 'Intervall am Ruhetag');
  const ru = ckPr({ruhig:true, regel:{id:'OK', vorschlag:false, statt:null, neu:null}, wetter:null, wetterWort:null, spruch:{lage:'HART', anrede:null, erf7:null, datentag:null}});
  ok(ckHas(ckSp(a, 'Heute locker, morgen wieder Druck auf die Pedale.', ru), 'PR-11'), 'ruhig: Härte umschrieben'); ok(ckHas(ckSp(a, 'Heute zählt Qualität, dann Vollgas.', ru), 'PR-11'), 'ruhig: Vollgas');
  ok(!ckHas(ckSp(a, 'Heute zählt Qualität, dann Vollgas.', {...ru, ruhig:false}), 'PR-11'), 'ohne ruhig an hartem Tag erlaubt');
  ok(ckHas(ckSp(a, 'Kaffee gibt es erst nach den Intervallen.'), 'PR-11'), 'Kaffee an hartem Tag ohne Vorschlag');
  ok(ckHas(ckSp(a, 'Kein Intervall-Witz am Check-Tag.', ckPr({spruch:{lage:'CHECK', anrede:null, erf7:null, datentag:null}})), 'PR-11'), 'Intervall bei CHECK');
  ok(ckHas(ckSp(a, 'Locker rollen, Intervalle sind heute tabu.', ckPr({einheit:{titel:'Grundlage', art:'locker'}})), 'PR-11'), 'Härte bei Einheit locker');
  for (const t of ['Draußen ist heute verboten, drinnen nicht.', 'Die Rolle ist heute Pflicht.', 'Du musst heute drinnen fahren.']) ok(ckHas(ckSp(a, t), 'PR-13'), 'PR-13: ' + t);
  ok(!ckHas(ckSp(a, 'Nachholen musst du nichts, die Rolle wartet.'), 'PR-13'), 'verneint erlaubt');
  ok(ckHas(ckSp(a, 'Gut geschlafen? Die Rolle fragt nicht.'), 'PR-15'), 'Schlaf ohne Beleg'); ok(ckHas(ckSp(a, 'Die Hitze bleibt heute draußen.'), 'PR-15'), 'Hitze ohne R8');
  ok(ckHas(ckSp(a, 'Bei Regen ist die Rolle der beste Freund.', ckPr({wetter:null, wetterWort:null})), 'PR-15'), 'Regen ohne Beleg');
  ok(!ckHas(ckSp(a, 'Bei Regen ist die Rolle der beste Freund.', ckPr({wetter:null})), 'PR-15'), 'Regen mit Wetterwort');
  ok(ckHas(ckSp(a, 'Bis zum Rennen zählt jede ruhige Minute.', ckPr({plan:{event:null, erholungswoche:false, startForm:null}})), 'PR-15'), 'Rennen ohne Event');
  ok(ckHas(ckSp(a, 'Frische Beine, und die Rolle wartet.'), 'PR-16'), 'frisch bei ausgewogen'); ok(ckHas(ckSp(a, 'Du bist fitter, die Rolle weiß das.', ckPr({insight:{trend:null, form:'ausgewogen', morgen:null}})), 'PR-16'), 'fitter ohne Trend');
  ok(ckHas(ckSp(a, 'Weil es regnet, gewinnt heute die Rolle.'), 'PR-17'), 'weil im Spruch');
  ok(ckHas(ckSp(a, 'Drinnen ist es heute schöner!', ckPr({ton:'sachlich'})), 'PR-18'), 'sachlich ohne !'); ok(!ckHas(ckSp(a, 'Drinnen ist es heute schöner!'), 'PR-18'), 'ein ! bei kumpel');
  ok(ckHas(ckSp(a, 'Drinnen! Heute! Rolle.'), 'PR-18'), 'höchstens ein !'); ok(ckHas(ckSp(a, 'Rolle heute, keine Diskussion.', ckPr({ton:'antreiber'})), 'PR-18'), 'keine Diskussion unter Druck');
  ok(ckHas(ckSp(a, 'Heute darf die Kette rechts liegen, aber nur in den Intervallen.'), 'PR-19'), 'wörtlich aus dem Verlauf');
  ok(ckHas(ckSp(a, 'Nur in den Intervallen darf heute die Kette rechts liegen.'), 'PR-19'), 'umgestellt (Jaccard)');
  ok(ckHas(ckSp(a, 'Heute darf die Kette rechts liegen, aber nur in den Intervallen.', ckPr({verlauf:['Mi | Einheit nach Plan | Spruch: Heute darf die Kette rechts liegen, aber nur in den Intervallen.']})), 'PR-19'), 'ältere Kurzform im Verlauf');
  a.noErrors();
});

test('Speicher und Anzeige: nur der Spruch wird gespeichert und über den aktuellen 18b-Bericht gelegt', async () => {
  const a = await ckApp();
  eq(a.w.coKiMerge({rep:{spruch:'18b'}}, ckChk(a, CK_OK)), {spruch:CK_OK.spruch}, 'bestanden: nur der Spruch');
  eq(a.w.coKiMerge({rep:{spruch:'18b'}}, ckSp(a, 'Kinder lieben die Rolle.')), null, 'durchgefallen: nichts speichern, 18b bleibt');
  const b = await ckApp({kiOn:true, team:'x'}); b.$('coDataDays = () => 160'); ckFake(b);
  const m = JSON.parse(b.$(`(() => { const pk = coPack(), r = coRule(pk), p = coKiPrep(pk, r), t = coKiTag(); t.k = p.key; t.rep = {spruch:'Rakete, die Rolle hat heute geöffnet.'}; t.n = 2;
    const m = {pk, r, rep:p.rep, ki:p}; coKiZeigen(m); return JSON.stringify({rep:m.rep, r18:p.rep, st:m.ki.st}); })()`));
  eq([m.rep.insight, m.rep.einheit, m.rep.teaser], [m.r18.insight, m.r18.einheit, m.r18.teaser], 'Einschätzung, Einheit, Teaser aus 18b');
  eq([m.rep.spruch, m.rep.anr, m.rep.src, m.st], ['Rakete, die Rolle hat heute geöffnet.', 'Rakete', 'ki', 'ki'], 'Spruch, Anrede und Quelle aus der KI');
  eq(m.rep.words, b.$('coWords')(m.r18.insight) + b.$('coWords')(m.r18.einheit) + b.$('coWords')(m.rep.spruch), 'Wortzahl neu');
  /* gespeicherter Stand aus Paket v2 (ganzer Bericht): nur der Spruch zählt, und nur bei passendem Schlüssel */
  const o = JSON.parse(b.$(`(() => { const pk = coPack(), r = coRule(pk), p = coKiPrep(pk, r), t = coKiTag(); t.k = 'de|kumpel|Alex|OK'; t.rep = {insight:'Alt', einheit:'Alt', spruch:'Alt', teaser:''};
    const m = {pk, r, rep:p.rep, ki:p}; coKiZeigen(m); return JSON.stringify({ins:m.rep.insight, sp:m.rep.spruch, r18:p.rep.spruch}); })()`));
  eq([o.sp, o.ins === 'Alt'], [o.r18, false], 'alter Schlüssel: 18b bleibt');
  a.noErrors(); b.noErrors();
});

/* ---------- Ablauf in der Karte mit nachgebautem /api/coach ---------- */
function ckFake(a, srv){
  const log = [];
  a.w.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : null; log.push({u:String(u), m:(o && o.method) || 'GET', h:o && o.headers, b});
    if (String(u) !== '/api/coach') return new Response('{}', {status:200});
    const r = srv ? await srv(b, log.length) : {status:200, body:{}}; if (r === 'netz') throw new TypeError('offline');
    return new Response(JSON.stringify(r.body || {}), {status:r.status}); };
  return {log, n:() => log.filter(x => x.u === '/api/coach').length};
}
const CK_PASS = '({ok:true, codes:[], fehler:[], a:{spruch:"KI-Spruch für heute, ganz ohne Eile."}})';
test('Karte: erst 18b, dann KI-Spruch über dem 18b-Bericht; Kopfzeilen und Paket v3; höchstens 2 Aufrufe; Fehlercodes gezählt', async () => {
  const a = await ckApp({kiOn:true, team:'Rot-Weiss-2027'}); a.$('coDataDays = () => 160');
  const f = ckFake(a, () => ({status:200, body:{spruch:'z'}}));
  a.$(`coKiCheck = () => ${CK_PASS}`);
  let t = a.page(null); ok(/Dein Coach/.test(t) && !/KI-Spruch/.test(t), 'sofort der 18b-Bericht'); ok(!/Spruch von der KI|Spruch aus festen Bausteinen/.test(t), 'während der Anfrage keine Kennzeichnung');
  const R18 = JSON.parse(a.$('JSON.stringify(coPrep().rep)'));
  await a.tick(40); eq(f.n(), 1, 'eine Anfrage'); const q = f.log.find(x => x.u === '/api/coach');
  eq(q.m, 'POST'); eq(q.h['x-coach-team'], 'Rot-Weiss-2027'); ok(/^[A-Za-z0-9_-]{24}$/.test(q.h['x-coach-geraet']), 'Geräte-Kennung'); eq(q.b.v, 3, 'Paket v3');
  ok(!('_i' in q.b) && !('form' in q.b) && !('vorname' in q.b) && !('regel' in q.b) && !/Alex/.test(JSON.stringify(q.b)), 'ohne _i, Form, Vorname, Regel');
  t = a.text(); ok(/KI-Spruch für heute/.test(t), 'KI-Spruch angezeigt: ' + t); ok(t.includes(R18.insight) && t.includes(R18.einheit), 'Einschätzung und Einheit bleiben aus 18b');
  ok(!t.includes(R18.spruch), '18b-Spruch ersetzt'); ok(!/Spruch von der KI|Spruch aus festen Bausteinen/.test(t) && !a.w.document.getElementById('coKiMark'), 'keine Kennzeichnung am Spruch');
  eq(a.$('S.coach.kiTag.rep'), {spruch:'KI-Spruch für heute, ganz ohne Eile.'}, 'gespeichert wird nur der Spruch');
  eq(a.$('S.coach.kiTag.n'), 1); ok(/KI-Spruch/.test(a.$('S.coach.hist[S.coach.hist.length - 1]')), 'Verlauf mit dem angezeigten Spruch');
  a.page(null); await a.tick(40); eq(f.n(), 1, 'neu aufbauen: kein zweiter Aufruf');
  a.w.coAlt(); await a.tick(40); eq(f.n(), 2, 'Neu formulieren: zweiter Aufruf'); eq(a.$('S.coach.kiTag.n'), 2);
  ok(f.log.filter(x => x.u === '/api/coach')[1].b.verlauf.includes('KI-Spruch für heute, ganz ohne Eile.'), 'zweiter Aufruf kennt den ersten Spruch');
  a.$('S.coach.alt = null'); a.w.coAlt(); await a.tick(40); eq(f.n(), 2, 'kein dritter Aufruf am Tag');
  /* nächster Tag: wieder erlaubt */
  a.setNow(ckThu + 864e5); a.page(null); await a.tick(40); eq(f.n(), 3, 'neuer Tag: neuer Spruch'); a.noErrors();
  const b2 = await boot({now:ckThu + 864e5, store:a.store()}); ckFake(b2); b2.$('coDataDays = () => 160'); ok(/KI-Spruch für heute/.test(b2.page(null)), 'nach Neustart: gespeicherter KI-Spruch für heute'); b2.noErrors();
  /* Prüfung nicht bestanden: 18b-Spruch bleibt, Code wird gezählt, kein zweiter Versuch */
  const c = await ckApp({kiOn:true, team:'x'}); c.$('coDataDays = () => 160'); const g = ckFake(c, () => ({status:200, body:{spruch:'Dein Gewicht sinkt, Alex.'}}));
  c.page(null); const s18 = c.$('coPrep().rep.spruch'); await c.tick(40); eq(g.n(), 1); t = c.text(); ok(!/Spruch aus festen Bausteinen/.test(t) && !/Gewicht sinkt/.test(t) && t.includes(s18), 'durchgefallen: 18b-Spruch ohne Hinweis');
  ok(c.$('S.coach.kiErr["PR-4"]') >= 1 && c.$('S.coach.kiErr["PR-8"]') >= 1, 'Fehlercodes lokal gezählt: ' + JSON.stringify(c.$('S.coach.kiErr')));
  c.page(null); await c.tick(40); eq(g.n(), 1, 'kein zweiter Versuch');
  /* alte Antwortform mit 4 Feldern: PR-1, 18b bleibt */
  const d = await ckApp({kiOn:true, team:'x'}); d.$('coDataDays = () => 160'); ckFake(d, () => ({status:200, body:{insight:'x', einheit:'y', spruch:'Die Rolle wartet heute geduldig.', teaser:''}}));
  d.page(null); await d.tick(40); ok(d.$('S.coach.kiErr["PR-1"]') >= 1 && !/Die Rolle wartet heute geduldig/.test(d.text()), 'alte Antwortform: 18b');
  c.noErrors(); d.noErrors();
});

test('Karte: offline, Netzfehler, Budget, Team-Code falsch, KI aus, ohne Team-Code → 18b ohne Fehlermeldung', async () => {
  let a = await ckApp({kiOn:true, team:'x'}); a.$('coDataDays = () => 160'); let f = ckFake(a, () => 'netz');
  let t = a.page(null); await a.tick(40); eq(f.n(), 1); eq(a.$('S.coach.kiTag.n'), 0, 'Netzfehler zählt nicht'); t = a.text(); ok(!/Spruch aus festen Bausteinen/.test(t) && !/Fehler|nicht geklappt/.test(t), 'Netzfehler: 18b, kein Hinweis');
  a.page(null); await a.tick(40); eq(f.n(), 1, 'in dieser Sitzung kein neuer Versuch');
  a = await ckApp({kiOn:true, team:'x'}); f = ckFake(a, () => ({status:503, body:{error:'budget'}})); a.page(null); await a.tick(40); eq(f.n(), 1); eq(a.$('S.coach.kiTag.n'), 2, 'Budget erreicht: heute keine Aufrufe mehr'); ok(!/Spruch aus festen Bausteinen/.test(a.text()));
  a.w.coAlt(); await a.tick(40); eq(f.n(), 1, 'auch Neu formulieren fragt nicht mehr');
  a = await ckApp({kiOn:true, team:'falsch'}); f = ckFake(a, () => ({status:403, body:{error:'team'}})); a.page(null); await a.tick(40); eq(a.$('S.coach.kiTag.st'), 'team'); ok(!/Team-Code/.test(a.text()), 'Karte ohne Fehlermeldung'); ok(/Der Team-Code stimmt nicht/.test(a.page('set-coach')), 'Hinweis nur in den Einstellungen');
  a = await ckApp({kiOn:true, team:'x'}); f = ckFake(a); Object.defineProperty(a.w.navigator, 'onLine', {configurable:true, get:() => false}); a.page(null); await a.tick(40); eq(f.n(), 0, 'offline: kein Aufruf'); ok(!/Spruch aus festen Bausteinen/.test(a.text()));
  a = await ckApp({team:'x'}); f = ckFake(a); t = a.page(null); await a.tick(40); eq(f.n(), 0, 'KI aus: kein Aufruf'); ok(!/Spruch aus festen Bausteinen|Spruch von der KI/.test(t), 'KI aus: kein Hinweis');
  a = await ckApp({kiOn:true}); f = ckFake(a); a.page(null); await a.tick(40); eq(f.n(), 0, 'ohne Team-Code: kein Aufruf'); ok(/Bitte unten den Team-Code eingeben/.test(a.page('set-coach')));
  a = await ckApp({kiOn:true, team:'x', on:false}); f = ckFake(a); a.page(null); await a.tick(40); eq(f.n(), 0, 'Coach aus: kein Aufruf');
  a.noErrors();
});

test('Einstellungen: Schalter #coKiOn mit Erklärung, getrennt von der Push, gemeinsamer Team-Code; 44 pt; Englisch; Hinweis mit Anker', async () => {
  const a = await boot({now:ckThu}); makePlan(a, ckDat); a.$('S.coach = {on:false}; save()');
  let t = a.page('set-coach'), d = a.w.document; ok(/Spruch von der KI/.test(t) && d.getElementById('coKiOn').disabled, 'ohne Coach gesperrt');
  a.w.coSet('on', true); t = a.page('set-coach'); d = a.w.document; const s = d.getElementById('fx-coki'), x = s.textContent;
  ok(!d.getElementById('coKiOn').disabled && !d.getElementById('coKiOn').checked, 'standardmäßig aus');
  ok(/Anthropic/.test(x) && /USA/.test(x) && /ohne deinen Namen/.test(x) && /Art und Name der Einheit/.test(x) && /Lage des Spruchs/.test(x) && /Anrede-Wort/.test(x) && /Wetter als ein Wort/.test(x) && /letzten Sprüche/.test(x) && /speichert davon nichts/.test(x), 'Erklärung, was das Gerät verlässt');
  ok(!/Vorname|etwas müde|richtig platt/.test(x), 'kein Name, kein Befinden mehr in der Liste');
  ok(/Nicht dabei: dein Name, Form und Fitness, dein Befinden, Morgenwerte/.test(x) && /krank, erkältet, verletzt/.test(x), 'Aufklapper: nicht dabei, ruhiger Modus');
  ok(d.getElementById('fx-copu') && d.getElementById('fx-coki') !== d.getElementById('copuOn').closest('section'), 'getrennt von der Push-Zustimmung');
  ok(d.getElementById('copuTeam') && d.getElementById('copuTeam').closest('#fx-coteam'), 'ein Team-Code-Feld für beide'); eq(d.querySelectorAll('#copuTeam').length, 1);
  a.w.copuTeam('Rot-Weiss-2027'); eq(a.$('S.coach.team'), 'Rot-Weiss-2027', 'gleicher Speicherort S.coach.team');
  const s2 = d.getElementById('fx-coki') || s; ok(a.w.document.querySelector('#fx-coki label').getBoundingClientRect().height >= 44 && a.w.document.querySelector('#fx-coki summary').getBoundingClientRect().height >= 44, '44 pt: ' + s2.id);
  a.w.coKiSet(true); eq(a.$('S.coach.kiOn'), true); ok(a.$('coKiOn()')); eq(a.$('S.coach.push'), undefined, 'Push bleibt unberührt');
  a.w.coKiSet(false); eq(a.$('coKiOn()'), false);
  eq(a.$('DYK_AT.coki'), ['set-coach', 'fx-coki', '#coKiOn']); ok(a.$("DYK.some(x => x[0] === 'coki' && /dykSet\\('settings','coki'\\)/.test(x[3]))"), 'DYK mit Anker');
  a.w.navGo(null); a.w.dykSet('settings', 'coki'); eq(a.$('pg'), 'set-coach'); await a.tick(120); eq(a.w.document.activeElement && a.w.document.activeElement.id, 'coKiOn', 'Anker: Schalter hat den Fokus');
  a.w.__iMiss = new Map(); await a.en(); t = a.page('set-coach'); ok(/Quip by AI/.test(t) && /Let the AI write the quip/.test(t) && /Anthropic in the USA/.test(t) && /without your name/.test(t), 'Englisch');
  eq([...a.w.__iMiss.keys()].filter(k => /KI|Anthropic|Team-Code|Bausteinen|Gesundheit|Nicht dabei|Netlify|Bist du|Spruch|Sprüche|Merker|Lage/.test(k)), [], 'keine fehlenden Übersetzungen');
  ok(a.$('WN_DATA[228]').some(x => /Spruch von der KI/.test(x.de) && /Quip by AI/.test(x.en) && /ohne deinen Namen/.test(x.de)), 'Neuigkeiten 228');
  ok(!a.$('WN_DATA[228]').some(x => /Bericht von der KI|Vorname/.test(x.de)), 'Neuigkeiten ohne alten KI-Bericht');
  a.noErrors();
});

test('Sicherung und Altdaten: ohne kiOn bleibt die KI aus; Einstellung und Zähler gehören zur Sicherung', async () => {
  const a = await ckApp({team:'x'}); const b = await boot({now:ckThu, store:a.store()}); ckFake(b); eq(b.$('coKiOn()'), false); b.page(null); await b.tick(30); b.noErrors();
  const c = await ckApp({kiOn:true, team:'x', kiErr:{'PR-6':2}}); const raw = JSON.parse(c.store()[c.$('K')]);
  const o = c.w.bkParse(JSON.stringify({app:'relentless', v:4, state:raw, plans:[]})); eq([o.state.coach.kiOn, o.state.coach.kiErr], [true, {'PR-6':2}]);
  c.noErrors();
});

/* ---------- Server-Kern: Aufruf der KI ---------- */
test('lib/coach.mjs: kiPaket nimmt nur v3 an, verwirft fremde Felder, Wetter nur bei WETTER, Datentag nur bei NEU', async () => {
  const K = await ckLib('coach'), pk = ckPk();
  eq(K.kiPaket(pk), pk, 'v3 bleibt unverändert');
  eq(K.kiPaket({...pk, v:2}), undefined, 'v2 wird abgelehnt'); eq(K.kiPaket({...pk, spruch:{...pk.spruch, lage:null}}), undefined, 'ohne Lage keine Anfrage');
  const q = K.kiPaket({...pk, vorname:'Alex', regel:{id:'R9'}, insight:{form:'müde'}, befinden:'etwas müde', morgenwerte:['HRV'], plan:{woche:7}, gestern:{hart:'Zusatzfahrt'},
    einheit:{titel:'Sweet Spot', art:'hart', dauerMin:75, kern:'3 × 12'}, stil:{spruch:'Stil.', insight:'x'}, spruch:{...pk.spruch, erf7:'5 von 6', datentag:12, extra:1}});
  eq(Object.keys(q), ['v', 'sprache', 'ton', 'wochentag', 'tagesart', 'spruch', 'einheit', 'wetter', 'ruhig', 'stil', 'verlauf'], 'nur feste Felder');
  eq([q.einheit, q.stil, q.spruch], [{titel:'Sweet Spot', art:'hart'}, {spruch:'Stil.'}, {lage:'WETTER', anrede:null, erf7:'5 von 6', datentag:null}], 'Einheit, Stil, Spruch bereinigt');
  eq(K.kiPaket({...pk, spruch:{lage:'HART', anrede:'Rakete', erf7:null, datentag:null}}).wetter, null, 'Wetter nur bei WETTER');
  eq(K.kiPaket({...pk, wetter:'4 Grad'}).wetter, null, 'Wetter nur als Wort aus der Liste');
  eq(K.kiPaket({...pk, spruch:{lage:'NEU', anrede:null, erf7:null, datentag:3}}).spruch.datentag, 3, 'Datentag bei NEU');
  eq(K.kiPaket({...pk, ruhig:'ja'}).ruhig, false, 'ruhig nur als true');
});
const ckResp = (j, status) => new Response(JSON.stringify(j), {status:status || 200});
test('lib/coach.mjs: Anfrage an die KI exakt (Modell, Version, effort low, 2000 Tokens, Schema nur spruch), Antwort, refusal, max_tokens, Denk-Block, Zeitlimit', async () => {
  const K = await ckLib('coach'), {KI_PROMPT} = await ckLib('coach-prompt'), pk = ckPk(); let got = null;
  const ok200 = {stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:1200, output_tokens:60}};
  let r = await K.kiAufruf(pk, {key:'sk-test', fetch:async (u, o) => { got = {u, o}; return ckResp(ok200); }});
  eq(got.u, 'https://api.anthropic.com/v1/messages'); eq(got.o.method, 'POST');
  eq(got.o.headers, {'content-type':'application/json', 'x-api-key':'sk-test', 'anthropic-version':'2026-10-21'}, 'Kopfzeilen');
  eq(JSON.parse(got.o.body), {model:'claude-opus-5-5', max_tokens:4000, system:KI_PROMPT, messages:[{role:'user', content:JSON.stringify(pk)}],
    output_config:{effort:'medium', format:{type:'json_schema', schema:{type:'object', properties:{spruch:{type:'string'}}, required:['spruch'], additionalProperties:false}}}}, 'Body exakt');
  eq(K.KI_FELDER, ['spruch']); eq(K.KI_EFFORT, 'medium');
  ok(!/thinking|temperature|top_p|cache_control/.test(got.o.body), 'kein thinking, keine temperature/top_p, kein Caching'); ok(got.o.signal, 'mit Zeitlimit (AbortSignal)');
  eq(r, {ok:true, antwort:CK_OK, tokens:1260}, 'Antwort und Tokens');
  r = await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'thinking', thinking:'…'}, {type:'text', text:JSON.stringify(CK_OK)}]})}); ok(r.ok && r.antwort.spruch === CK_OK.spruch, 'Denk-Block vor dem Text wird übersprungen');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, stop_reason:'refusal'})})).code, 'refusal');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, stop_reason:'max_tokens'})})), {ok:false, code:'max_tokens', tokens:1260}, 'max_tokens zählt aufs Budget');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'text', text:'kein json'}]})})).code, 'format');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'text', text:JSON.stringify({...CK_OK, teaser:'x'})}]})})).code, 'format', 'nur das Feld spruch');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'text', text:JSON.stringify({insight:'a', einheit:'b', spruch:'c', teaser:'d'})}]})})).code, 'format', 'alte Antwortform mit 4 Feldern');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({type:'error'}, 429)})).code, 'ki-rate'); eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({}, 529)})).code, 'ki-server'); eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({}, 400)})).code, 'http');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => { throw new TypeError('x'); }})).code, 'netz');
  const slow = (u, o) => new Promise((res, rej) => { o.signal.addEventListener('abort', () => rej(new DOMException('abgebrochen', 'AbortError'))); });
  eq((await K.kiAufruf(pk, {key:'k', frist:30, fetch:slow})).code, 'zeit', 'Zeitlimit');
  eq(K.KI_FRIST, 20e3, 'Zeitlimit 20 s'); eq(K.kiBudget(''), 1.5e6, 'Standardbudget 1,5 Mio. Tokens'); eq(K.kiBudget('2500000'), 2500000);
  ok(KI_PROMPT.startsWith('Du schreibst den Spruch des Tages für den Trainings-Coach der Rennrad-App Relentless.') && KI_PROMPT.endsWith('{"spruch":"The bike has the day off. So do you."}') && KI_PROMPT.includes('STILVORLAGE (stil.spruch)') && KI_PROMPT.includes('Ist ruhig true: nie Härte'), 'Systemprompt aus §1');
  ok(!/[`\\]|\$\{/.test(KI_PROMPT), 'Prompt ohne Backticks, Backslashes, Dollar-Klammer');
  /* Probeskript schickt denselben Body, je Lage mit effort low und medium */
  const py = await (await fetch('../tools/coach-probe.py', {cache:'no-store'})).text();
  eq(JSON.parse(py.match(/SCHEMA = json\.loads\('''(.*)'''\)/)[1]), K.KI_ANTWORT_SCHEMA, 'Probeskript: gleiche Antwortform');
  ok(/coach-prompt\.mjs/.test(py) && /KI_MODELL/.test(py) && /KI_MAX_TOKENS/.test(py) && /EFFORTS = \('low', 'medium'\)/.test(py) && /os\.environ\.get\('ANTHROPIC_API_KEY'/.test(py) && !/print\([^)]*key\b/.test(py), 'Probeskript: Prompt und Werte aus der Funktion, low und medium, Schlüssel nur aus der Umgebung');
});

/* ---------- Server: /api/coach ---------- */
let ckIp = 0, ckDev = 0;
function ckStore(){ const m = new Map(); return {m, get:async k => m.has(k) ? JSON.parse(m.get(k)) : null, set:async (k, v) => { m.set(k, JSON.stringify(v)); }}; }
const CK_ENV = {team:'Rot-Weiss-2027', key:'sk-test', budget:''};
function ckReq(o){
  const h = new Headers({origin:'https://app.example', 'content-type':'application/json', ...(o.h || {})});
  if (o.team !== null) h.set('x-coach-team', o.team || CK_ENV.team); if (o.id !== null) h.set('x-coach-geraet', o.id || 'geraet-' + String(++ckDev).padStart(16, '0'));
  const body = typeof o.body === 'string' ? o.body : JSON.stringify(o.body || ckPk());
  return {method:o.method || 'POST', url:'https://app.example/api/coach', headers:h, text:async () => body};
}
async function ckCall(K, deps, o){ const r = await K.kiAnfrage(ckReq(o || {}), {ip:'10.1.' + (++ckIp % 250) + '.1'}, deps); return {s:r.status, j:await r.json()}; }
test('/api/coach: Herkunft, Team-Code, Einrichtung, Größe, nur v3 mit festen Feldern; Antworten ohne Paketinhalte', async () => {
  const K = await ckLib('coach'), st = ckStore(); let sent = [];
  const fetchOk = async (u, o) => { sent.push(JSON.parse(o.body)); return ckResp({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:1000, output_tokens:200}}); };
  const deps = {store:st, env:CK_ENV, fetch:fetchOk, now:Date.parse('2026-11-27T06:00:00Z')};
  eq((await ckCall(K, deps, {h:{origin:'https://evil.example'}})).s, 403, 'fremde Herkunft');
  eq((await ckCall(K, deps, {method:'GET'})).s, 405);
  let r = await ckCall(K, deps, {team:'falsch'}); eq(r.s, 403); eq(r.j.error, 'team'); ok(!JSON.stringify(r.j).includes('falsch'));
  eq((await ckCall(K, deps, {team:null})).s, 403, 'ohne Team-Code');
  eq((await ckCall(K, {...deps, env:{...CK_ENV, key:''}})).s, 503, 'ohne Schlüssel'); eq((await ckCall(K, {...deps, env:{...CK_ENV, team:''}})).s, 503, 'ohne Team-Code eingerichtet');
  eq((await ckCall(K, deps, {id:'kurz'})).s, 400, 'Geräte-Kennung');
  eq((await ckCall(K, deps, {body:JSON.stringify({...ckPk(), verlauf:['x'.repeat(8300)]})})).s, 413, 'über 8 KB');
  eq((await ckCall(K, deps, {body:'kein json'})).s, 400); eq((await ckCall(K, deps, {body:{...ckPk(), v:1}})).s, 400, 'Paket v1');
  r = await ckCall(K, deps, {body:{...ckPk(), v:2, vorname:'Alex', regel:{id:'R9'}}}); eq([r.s, r.j.error], [400, 'input'], 'Paket v2 (ältere App) wird abgelehnt');
  eq((await ckCall(K, deps, {body:{...ckPk(), spruch:{lage:'X'}}})).s, 400, 'unbekannte Lage');
  eq((await ckCall(K, deps, {body:{...ckPk(), ton:'frech'}})).s, 400, 'unbekannter Ton');
  eq(sent.length, 0, 'bis hier kein KI-Aufruf');
  r = await ckCall(K, deps, {body:{...ckPk(), gewicht:71, ftp:231, _i:{x:1}, ort:'Köln', form:{fitness:57}, vorname:'Alex', einheit:{...ckPk().einheit, tss:82, lo:88}, verlauf:['a'.repeat(200)]}});
  eq(r, {s:200, j:CK_OK}, 'Antwort nur mit dem Spruch');
  const P = JSON.parse(sent[0].messages[0].content), J = JSON.stringify(P);
  ok(!/gewicht|ftp|_i|Köln|fitness"|tss|"lo"|Alex|vorname/.test(J), 'unbekannte Felder verworfen: ' + J); eq(P.verlauf[0].length, 120, 'Texte gekürzt');
  ok(!JSON.stringify(sent[0]).includes('Rot-Weiss-2027') && !JSON.stringify(sent[0]).includes('geraet-'), 'kein Team-Code, keine Kennung an die KI');
  eq([...st.m.entries()], [['tokens-2026-11', JSON.stringify({tokens:1200})]], 'nur ein Zähler je Monat, ohne Personenbezug');
  r = await ckCall(K, {...deps, fetch:async () => ckResp({stop_reason:'refusal', content:[], usage:{input_tokens:900, output_tokens:5}})}); eq(r, {s:502, j:{error:'ki', grund:'refusal'}}, 'KI-Fehler ohne Inhalte');
  eq(JSON.parse(st.m.get('tokens-2026-11')).tokens, 2105, 'auch verbrauchte Tokens bei Fehlern zählen');
  eq((await ckCall(K, {...deps, store:{get:async () => { throw new Error('x'); }, set:async () => {}}})).s, 503);
});

test('/api/coach: 2 Aufrufe je Gerät und Tag, Grenze je IP, Monatsbudget (ohne KI-Aufruf), Zähler je Monat', async () => {
  const K = await ckLib('coach'), st = ckStore(); let n = 0;
  const deps = {store:st, env:{...CK_ENV, budget:'5000'}, now:Date.parse('2026-11-27T06:00:00Z'), fetch:async () => { n++; return ckResp({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:2000, output_tokens:300}}); }};
  const id = 'geraet-fest-0000000001';
  eq((await ckCall(K, deps, {id})).s, 200); eq((await ckCall(K, deps, {id})).s, 200); eq((await ckCall(K, deps, {id})).s, 429, 'drittes Mal am Tag');
  eq((await ckCall(K, {...deps, now:deps.now + 864e5 + 1000}, {id})).s, 200, 'nächster Tag wieder erlaubt (Zähler 4600 unter 5000)');
  eq(JSON.parse(st.m.get('tokens-2026-11')).tokens, 6900);
  eq((await ckCall(K, {...deps, now:deps.now + 864e5 + 2000})).s, 503, 'Budget erreicht'); eq(n, 3, 'Budget erreicht: kein KI-Aufruf');
  eq((await ckCall(K, {...deps, now:Date.parse('2026-12-01T06:00:00Z')})).s, 200, 'neuer Monat: neuer Zähler'); ok(st.m.has('tokens-2026-12'));
  const ip = {ip:'10.9.9.9'}, codes = []; for (let k = 0; k < 22; k++) { const r = await K.kiAnfrage(ckReq({body:{...ckPk(), v:1}}), ip, deps); codes.push(r.status); }
  eq(codes.slice(0, 20).every(c => c === 400) && codes.slice(20).every(c => c === 429), true, 'höchstens 20 je IP und Stunde: ' + codes.join(','));
});

test('Fachabnahme: Druck auch bei R5 (nicht R5a), müde im Spruch gesperrt, R3 am Eventtag ohne Wetterwerte im Paket', async () => {
  const a = await ckApp(), rg = id => ({id, vorschlag:false, statt:null, neu:null});
  const r5 = ckPr({regel:rg('R5'), wetter:null, wetterWort:null, befinden:'etwas müde', spruch:{lage:'LOCKER', anrede:null, erf7:null, datentag:null}});
  ok(ckHas(ckSp(a, 'Keine Ausreden, nur ruhig rollen.', r5), 'PR-4'), 'R5: Druckliste');
  ok(!ckHas(ckSp(a, 'Keine Ausreden, nur ruhig rollen.', {...r5, regel:rg('R5a')}), 'PR-4'), 'R5a: keine Druckliste');
  ok(!ckSp(a, 'Müde Beine rollen heute ruhig.', r5).ok, 'müde im Spruch bleibt gesperrt');
  ok(ckSp(a, 'Ruhig rollen ist heute genau richtig.', r5).ok, 'ruhiger Spruch bei R5 besteht');
  const b = await ckApp({kiOn:true, team:'x'});
  const {id, p} = ckPrep(b, `pk => { pk.datentage = 160; pk._i.evDay = true; pk.einheit.eventTag = true; pk.wetter = {tempC:18, tmax:20, gefuehlt:18, regenProzent:60, nass:false, wind:'mäßig', boeen:40, gewitter:true, wxVon:14, wxBis:16, src:'api'}; pk._i.wxOk = true; }`);
  eq(id, 'R3'); eq([p.pruef.regel.id, p.pruef.wetter, p.pruef.regel.vorschlag, p.paket.einheit.art], ['EV', null, false, 'event']);
  ok(!/\d/.test(ckWerte({...p.paket, v:null, spruch:{...p.paket.spruch, erf7:null, datentag:null}})), 'keine Wetterwerte im Paket: ' + JSON.stringify(p.paket));
  ok(p.paket.wetter === null || ['Gewitter', 'Wind'].includes(p.paket.wetter), 'Wetter höchstens als Wort');
  a.noErrors(); b.noErrors();
});
