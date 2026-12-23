/* Teil 18c (Variante B): Spruch von der KI. Paket v3 (coKiPrep/coPackKI) ohne Namen, Form, Plan, Regel und Gesundheit,
   lokales Prüfpaket, Prüfung des Spruchs (coKiCheck), Spruch über den 18b-Bericht (coKiZeigen), Ablauf in der Karte mit
   nachgebautem /api/coach, Einstellungen; Server-Kern lib/coach.mjs mit nachgebautem fetch (Anfrage an die KI, refusal,
   max_tokens, Denk-Block, Zeitlimit) und /api/coach (Herkunft, Pro-Code, Größe, nur v3, feste Felder, Grenzen, Budget).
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
  const nu = ckPrep(a, `pk => { pk.datentage = 3; }`).p; eq([nu.paket.spruch.lage, nu.paket.spruch.datentag, nu.paket.ruhig], ['NEU', 3, true], 'NEU mit Datentag, ruhig (W1)');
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
  ok(ckHas(ckSp(a, 'Kaffee gibt es erst nach den Intervallen.', ckPr({wetter:null, wetterWort:null, spruch:{lage:'HART', anrede:null, erf7:null, datentag:null}})), 'PR-11'), 'Kaffee in Lage HART');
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
  const a = await ckApp({kiOn:true, team:'Rot-Weiss-2027'}); a.$('coDataDays = () => 160; coMehrAuf = true'); /* F51: Bericht und Spruch stehen unter „Mehr“, hier aufgeklappt */
  const f = ckFake(a, () => ({status:200, body:{spruch:'z'}}));
  a.$(`coKiCheck = () => ${CK_PASS}`);
  let t = a.page(null); ok(/coach caden/i.test(t) && !/KI-Spruch/.test(t), 'sofort der 18b-Bericht'); ok(!/Spruch von der KI|Spruch aus festen Bausteinen/.test(t), 'während der Anfrage keine Kennzeichnung');
  const R18 = JSON.parse(a.$('JSON.stringify(coPrep().rep)'));
  await a.tick(40); eq(f.n(), 1, 'eine Anfrage'); const q = f.log.find(x => x.u === '/api/coach');
  eq(q.m, 'POST'); eq(q.h['x-coach-team'], 'Rot-Weiss-2027'); ok(/^[A-Za-z0-9_-]{24}$/.test(q.h['x-coach-geraet']), 'Geräte-Kennung'); eq(q.b.v, 3, 'Paket v3');
  ok(!('_i' in q.b) && !('form' in q.b) && !('vorname' in q.b) && !('regel' in q.b) && !/Alex/.test(JSON.stringify(q.b)), 'ohne _i, Form, Vorname, Regel');
  t = a.text(); ok(/KI-Spruch für heute/.test(t), 'KI-Spruch angezeigt: ' + t); ok(t.includes(R18.insight) && t.includes(R18.einheit), 'Einschätzung und Einheit bleiben aus 18b');
  ok(!t.includes(R18.spruch), '18b-Spruch ersetzt'); ok(!/Spruch von der KI|Spruch aus festen Bausteinen/.test(t) && !a.w.document.getElementById('coKiMark'), 'keine Kennzeichnung am Spruch');
  eq(a.$('S.coach.kiTag.rep'), {spruch:'KI-Spruch für heute, ganz ohne Eile.'}, 'gespeichert wird nur der Spruch');
  eq(a.$('S.coach.kiTag.n'), 1); ok(/KI-Spruch/.test(a.$('S.coach.hist[S.coach.hist.length - 1]')), 'Verlauf mit dem angezeigten Spruch');
  a.page(null); await a.tick(40); eq(f.n(), 1, 'neu aufbauen: kein zweiter Aufruf');
  ok(!/Neu formulieren/.test(a.page(null)) && a.$("typeof coAlt") === 'undefined', 'kein „Neu formulieren“ mehr'); eq(f.n(), 1);
  /* nächster Tag: wieder erlaubt, der neue Aufruf kennt den Spruch von gestern */
  a.setNow(ckThu + 864e5); a.page(null); await a.tick(40); eq(f.n(), 2, 'neuer Tag: neuer Spruch'); a.noErrors();
  const b2 = await boot({now:ckThu + 864e5, store:a.store()}); ckFake(b2); b2.$('coDataDays = () => 160; coMehrAuf = true'); ok(/KI-Spruch für heute/.test(b2.page(null)), 'nach Neustart: gespeicherter KI-Spruch für heute'); b2.noErrors();
  /* Prüfung nicht bestanden: 18b-Spruch bleibt, Code wird gezählt, kein zweiter Versuch */
  const c = await ckApp({kiOn:true, team:'x'}); c.$('coDataDays = () => 160; coMehrAuf = true'); const g = ckFake(c, () => ({status:200, body:{spruch:'Dein Gewicht sinkt, Alex.'}}));
  c.page(null); const s18 = c.$('coPrep().rep.spruch'); await c.tick(40); eq(g.n(), 1); t = c.text(); ok(!/Spruch aus festen Bausteinen/.test(t) && !/Gewicht sinkt/.test(t) && t.includes(s18), 'durchgefallen: 18b-Spruch ohne Hinweis');
  ok(c.$('S.coach.kiErr["PR-4"]') >= 1 && c.$('S.coach.kiErr["PR-8"]') >= 1, 'Fehlercodes lokal gezählt: ' + JSON.stringify(c.$('S.coach.kiErr')));
  c.page(null); await c.tick(40); eq(g.n(), 1, 'kein zweiter Versuch');
  /* alte Antwortform mit 4 Feldern: PR-1, 18b bleibt */
  const d = await ckApp({kiOn:true, team:'x'}); d.$('coDataDays = () => 160'); ckFake(d, () => ({status:200, body:{insight:'x', einheit:'y', spruch:'Die Rolle wartet heute geduldig.', teaser:''}}));
  d.page(null); await d.tick(40); ok(d.$('S.coach.kiErr["PR-1"]') >= 1 && !/Die Rolle wartet heute geduldig/.test(d.text()), 'alte Antwortform: 18b');
  c.noErrors(); d.noErrors();
});

test('Karte: offline, Netzfehler, Budget, Pro-Code falsch, KI aus, ohne Pro-Code → 18b ohne Fehlermeldung', async () => {
  let a = await ckApp({kiOn:true, team:'x'}); a.$('coDataDays = () => 160'); let f = ckFake(a, () => 'netz');
  let t = a.page(null); await a.tick(40); eq(f.n(), 1); eq(a.$('S.coach.kiTag.n'), 0, 'Netzfehler zählt nicht'); t = a.text(); ok(!/Spruch aus festen Bausteinen/.test(t) && !/Fehler|nicht geklappt/.test(t), 'Netzfehler: 18b, kein Hinweis');
  a.page(null); await a.tick(40); eq(f.n(), 1, 'in dieser Sitzung kein neuer Versuch');
  a = await ckApp({kiOn:true, team:'x'}); f = ckFake(a, () => ({status:503, body:{error:'budget'}})); a.page(null); await a.tick(40); eq(f.n(), 1); eq(a.$('S.coach.kiTag.n'), 2, 'Budget erreicht: heute keine Aufrufe mehr'); ok(!/Spruch aus festen Bausteinen/.test(a.text()));
  a = await ckApp({kiOn:true, team:'falsch'}); f = ckFake(a, () => ({status:403, body:{error:'team'}})); a.page(null); await a.tick(40); eq(a.$('S.coach.kiTag.st'), 'team'); ok(!/Pro-Code/.test(a.text()), 'Karte ohne Fehlermeldung'); ok(/Der Pro-Code stimmt nicht/.test(a.page('set-coach')), 'Hinweis nur in den Einstellungen');
  a = await ckApp({kiOn:true, team:'x'}); f = ckFake(a); Object.defineProperty(a.w.navigator, 'onLine', {configurable:true, get:() => false}); a.page(null); await a.tick(40); eq(f.n(), 0, 'offline: kein Aufruf'); ok(!/Spruch aus festen Bausteinen/.test(a.text()));
  a = await ckApp({kiOn:false, team:'x'}); a.$('coDataDays = () => 160'); f = ckFake(a); a.page(null); await a.tick(40); eq(f.n(), 1, 'kein eigener Schalter: altes kiOn:false zählt nicht, Pro-Code genügt');
  a = await ckApp({kiOn:true}); f = ckFake(a); a.page(null); await a.tick(40); eq(f.n(), 0, 'ohne Pro-Code: kein Aufruf'); ok(/Pro-Code eintragen und loslegen/.test(a.page('set-coach')), 'Werbung und Feld ohne Pro-Code');
  a = await ckApp({kiOn:true, team:'x', on:false}); f = ckFake(a); a.page(null); await a.tick(40); eq(f.n(), 0, 'Coach aus: kein Aufruf');
  a.noErrors();
});

test('Einstellungen: eine Karte „Pro-Version“ mit Pro-Code, Status und kurzem Aufklapper; getrennt von der Push; Englisch; Hinweis mit Anker', async () => {
  const a = await boot({now:ckThu}); makePlan(a, ckDat); a.$('S.coach = {on:false}; save()'); ckFake(a);
  let t = a.page('set-coach'), d = a.w.document, T = () => a.w.document.getElementById('fx-coteam').textContent;
  ok(/Pro-Version/.test(T()) && /Schalte oben den Coach ein, um Pro zu nutzen/.test(T()) && !d.getElementById('coKiOn') && !d.getElementById('fx-coki') && !d.getElementById('fx-cowuki'), 'eine Karte, ohne Coach aus, keine Schalter');
  ok(!/Spruch von der KI/.test(t), 'alte Bezeichnung weg');
  a.w.coSet('on', true); a.page('set-coach'); d = a.w.document; ok(/Dein Coach, der zuhört/.test(T()) && /Plan per Satz ändern/.test(T()) && /Antworten auf deine Fragen/.test(T()) && /Übungen gegen Verspannung/.test(T()) && /Morgens eine Nachricht/.test(T()) && !a.$('coKiOn()'), 'ohne Pro-Code: Werbetext mit allen Vorteilen');
  const x = T(); ok(/Claude von Anthropic/.test(x) && /Frag Caden/.test(x) && /Art und Name der Einheit/.test(x) && /Wetter als ein Wort/.test(x) && /dein Satz ohne Namen/.test(x) && /Nie: Name, Messwerte wie Ruhepuls, HRV oder Schlaf als Zahl/.test(x) && /Nur mit „Fitness und Verlauf einordnen lassen“/.test(x) && /Monatswerte der letzten 24 Monate/.test(x) && /Gerätekennung/.test(x) && /USA/.test(x) && /speichert nichts davon/.test(x), 'kurzer Aufklapper mit dem Nötigsten');
  ok(a.w.document.querySelectorAll('#fx-coteam li svg').length === 4, 'Vorteile mit SVG-Haken, kein Emoji');
  ok(d.getElementById('fx-copu') && d.getElementById('fx-coteam') !== d.getElementById('copuOn').closest('section'), 'getrennt von der Push-Zustimmung');
  eq(d.querySelectorAll('#copuTeam').length, 1);
  a.w.copuTeam('Rot-Weiss-2027'); eq(a.$('S.coach.team'), 'Rot-Weiss-2027'); ok(a.$('coKiOn()'), 'Pro-Code eingetragen: an'); eq(a.$('S.coach.push'), undefined, 'Push bleibt unberührt');
  a.page('set-coach'); ok(/Pro ist aktiv/.test(T()) && !/Dein Coach, der zuhört/.test(T()) && a.w.document.querySelector('#fx-coteam button[onclick="dykCoWu()"]').getBoundingClientRect().height >= 44, 'aktiv: kurzer Text und Knopf zum Ausprobieren');
  ok(a.w.document.querySelector('#fx-coteam summary').getBoundingClientRect().height >= 44 && a.w.document.getElementById('copuTeam').getBoundingClientRect().height >= 44, '44 pt');
  a.$("S.coach.kiTag = {d:iso(0), n:1, keys:['k'], k:'k', rep:{spruch:'x'}, st:'ki'}"); a.w.copuTeam(''); eq(a.$('coKiOn()'), false, 'Code gelöscht: aus'); eq(a.$('S.coach.kiTag.rep'), null, 'KI-Spruch von heute verworfen');
  eq(a.$('DYK_AT.coki'), ['set-coach', 'fx-coteam', '#copuTeam']); ok(a.$("DYK.some(x => x[0] === 'coki' && /dykSet\\('settings','coki'\\)/.test(x[3]))"), 'DYK mit Anker');
  a.w.navGo(null); a.w.dykSet('settings', 'coki'); eq(a.$('pg'), 'set-coach'); await a.tick(120); eq(a.w.document.activeElement && a.w.document.activeElement.id, 'copuTeam', 'Anker: Pro-Code-Feld');
  a.w.__iMiss = new Map(); await a.en(); a.page('set-coach'); ok(/Pro version/.test(T()) && /Your coach, listening/.test(T()) && /Enter your Pro code and get started/.test(T()) && /Never: name, readings/.test(T()), 'Englisch');
  eq([...a.w.__iMiss.keys()], [], 'keine fehlenden Übersetzungen');
  ok(a.$('WN_DATA[228]').some(x => /Pro-Version/.test(x.de) && /Pro version/.test(x.en) && /ohne deinen Namen/.test(x.de)), 'Neuigkeiten 228');
  a.noErrors();
});

test('Sicherung und Altdaten: altes kiOn zählt nicht, Pro-Code entscheidet; Zähler gehören zur Sicherung', async () => {
  const a = await ckApp({kiOn:false, team:'x'}); const b = await boot({now:ckThu, store:a.store()}); ckFake(b); eq(b.$('coKiOn()'), true, 'Altdaten mit kiOn:false und Pro-Code: an'); b.page(null); await b.tick(30); b.noErrors();
  const e = await ckApp({kiOn:true}); eq(e.$('coKiOn()'), false, 'Altdaten mit kiOn:true ohne Pro-Code: aus'); e.noErrors();
  const c = await ckApp({team:'x', kiErr:{'PR-6':2}}); const raw = JSON.parse(c.store()[c.$('K')]);
  const o = c.w.bkParse(JSON.stringify({app:'relentless', v:4, state:raw, plans:[]})); eq(o.state.coach.kiErr, {'PR-6':2});
  c.noErrors();
});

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
test('lib/coach.mjs: Fast Mode nur mit schnell (gleiches Modell und gleiche Denktiefe), zählt doppelt; ausgelastet (429/529) → sofort normal', async () => {
  const K = await ckLib('coach'), W = await ckLib('coach-wunsch'), pk = ckPk(), bodies = [];
  const ok200 = (sp) => ({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:1000, output_tokens:100, ...(sp ? {speed:sp} : {})}});
  let r = await K.kiAufruf(pk, {key:'k', schnell:true, fetch:async (u, o) => { bodies.push(JSON.parse(o.body)); return ckResp(ok200('fast')); }});
  eq(bodies[0].speed, 'fast'); eq([bodies[0].model, bodies[0].output_config.effort], [K.KI_MODELL, K.KI_EFFORT], 'gleiches Modell, gleiche Denktiefe'); eq(r.tokens, 3000, 'doppelt gezählt');
  bodies.length = 0; r = await K.kiAufruf(pk, {key:'k', fetch:async (u, o) => { bodies.push(JSON.parse(o.body)); return ckResp(ok200()); }});
  ok(!('speed' in bodies[0]), 'ohne schnell kein Fast Mode'); eq(r.tokens, 1500);
  for (const st of [429, 529]) { bodies.length = 0;
    r = await K.kiAufruf(pk, {key:'k', schnell:true, fetch:async (u, o) => { const b = JSON.parse(o.body); bodies.push(b); return b.speed ? ckResp({type:'error'}, st) : ckResp(ok200('standard')); }});
    eq(bodies.map(b => b.speed || 'normal'), ['fast', 'normal'], st + ': einmal normal'); ok(r.ok, st + ': Antwort kommt'); eq(r.tokens, 1500); }
  bodies.length = 0; r = await K.kiAufruf(pk, {key:'k', schnell:true, fetch:async (u, o) => { bodies.push(1); return ckResp({type:'error'}, 500); }});
  eq([bodies.length, r.code], [1, 'ki-server'], 'andere Fehler ohne zweiten Aufruf');
  eq(W.KI_WU_CFG.schnell, true, '„Frag den Coach“ nutzt den Fast Mode');
  eq(W.KI_WU_CFG.frist, 45e3, 'erste Frage nach einer Pause: 45 s statt 20 s'); ok(W.KI_WU_CFG.frist < 60e3, 'unter der Grenze von Netlify');
});
test('lib/coach.mjs: Anfrage an die KI exakt (Modell, Version, effort medium, 4000 Tokens, Schema nur spruch), Antwort, refusal, max_tokens, Denk-Block, Zeitlimit', async () => {
  const K = await ckLib('coach'), {KI_PROMPT} = await ckLib('coach-prompt'), pk = ckPk(); let got = null;
  const ok200 = {stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:1200, output_tokens:60}};
  let r = await K.kiAufruf(pk, {key:'sk-test', fetch:async (u, o) => { got = {u, o}; return ckResp(ok200); }});
  eq(got.u, 'https://api.anthropic.com/v1/messages'); eq(got.o.method, 'POST');
  eq(got.o.headers, {'content-type':'application/json', 'x-api-key':'sk-test', 'anthropic-version':'2026-10-21'}, 'Kopfzeilen');
  eq(JSON.parse(got.o.body), {model:'claude-opus-5-5', max_tokens:4000, system:[{type:'text', text:KI_PROMPT, cache_control:{type:'ephemeral'}}], messages:[{role:'user', content:JSON.stringify(pk)}],
    output_config:{effort:'medium', format:{type:'json_schema', schema:{type:'object', properties:{spruch:{type:'string'}}, required:['spruch'], additionalProperties:false}}}}, 'Body exakt (F54: Systemprompt als Block mit Cache-Haltepunkt)');
  eq(K.KI_FELDER, ['spruch']); eq(K.KI_EFFORT, 'medium');
  ok(!/thinking|temperature|top_p/.test(got.o.body), 'kein thinking, keine temperature/top_p'); eq((got.o.body.match(/cache_control/g) || []).length, 1, 'F54 (Entscheidung Runde 2): Prompt-Caching, genau ein Haltepunkt am Systemprompt'); ok(got.o.signal, 'mit Zeitlimit (AbortSignal)');
  eq(r, {ok:true, antwort:CK_OK, tokens:1500}, 'Antwort und Tokens');
  r = await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'thinking', thinking:'…'}, {type:'text', text:JSON.stringify(CK_OK)}]})}); ok(r.ok && r.antwort.spruch === CK_OK.spruch, 'Denk-Block vor dem Text wird übersprungen');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, stop_reason:'refusal'})})).code, 'refusal');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, stop_reason:'max_tokens'})})), {ok:false, code:'max_tokens', tokens:1500}, 'max_tokens zählt aufs Budget');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'text', text:'kein json'}]})})).code, 'format');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'text', text:JSON.stringify({...CK_OK, teaser:'x'})}]})})).code, 'format', 'nur das Feld spruch');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'text', text:JSON.stringify({insight:'a', einheit:'b', spruch:'c', teaser:'d'})}]})})).code, 'format', 'alte Antwortform mit 4 Feldern');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({type:'error'}, 429)})).code, 'ki-rate'); eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({}, 529)})).code, 'ki-server'); eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({}, 400)})).code, 'http');
  eq(await K.kiAufruf(pk, {key:'k', fetch:async () => { throw new TypeError('x'); }}), {ok:false, code:'netz', tokens:6000}, 'Netzfehler nach abgeschickter Anfrage: pauschal 6000 Einheiten (C3)');
  const slow = (u, o) => new Promise((res, rej) => { o.signal.addEventListener('abort', () => rej(new DOMException('abgebrochen', 'AbortError'))); });
  eq(await K.kiAufruf(pk, {key:'k', frist:30, fetch:slow}), {ok:false, code:'zeit', tokens:6000}, 'Zeitlimit: pauschal 6000 Einheiten (C3)'); eq(K.KI_PAUSCHAL, 6000);
  const halb = (u, o) => Promise.resolve({ok:true, status:200, json:() => new Promise((res, rej) => { o.signal.addEventListener('abort', () => rej(new DOMException('abgebrochen', 'AbortError'))); })});
  eq(await K.kiAufruf(pk, {key:'k', frist:30, fetch:halb}), {ok:false, code:'zeit', tokens:6000}, 'Abbruch beim Lesen der Antwort: Pauschale gebucht, nicht 0');
  /* Budget nach Preis: Einheit = Eingabe-Token zu 4 $ je 1 Mio. (Ausgabe 5, Cache schreiben 1,25, lesen 0,05, Fast Mode 2) */
  const vb = async usage => (await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, usage})})).tokens, U = {input_tokens:1000, output_tokens:900, cache_creation_input_tokens:8000, cache_read_input_tokens:20000};
  eq([await vb(U), await vb({...U, speed:'fast'})], [16500, 33000], '1000 + 4500 + 10000 + 1000, Fast Mode doppelt');
  eq([await vb({input_tokens:1e6}), await vb({output_tokens:1e6}), await vb({cache_creation_input_tokens:1e6}), await vb({cache_read_input_tokens:1e6})].map(n => n * 4 / 1e6), [4, 20, 5, .2], 'Preise in Dollar je 1 Mio. Tokens'); eq(K.KI_BUDGET_STD * 4 / 1e6, 19, '19 $ im Monat');
  eq(K.KI_FRIST, 20e3, 'Zeitlimit 20 s'); eq(K.kiBudget(''), 4.75e6, 'Standardbudget 4,75 Mio. Einheiten (19 $, gemeinsam mit den Fragen)'); eq(K.kiBudget('2500000'), 2500000);
  ok(KI_PROMPT.startsWith('Du schreibst den Spruch des Tages für den Trainings-Coach der Rennrad-App Relentless.') && KI_PROMPT.endsWith('{"spruch":"The bike has the day off. So do you."}') && KI_PROMPT.includes('STILVORLAGE (stil.spruch)') && KI_PROMPT.includes('Ist ruhig true: nie Härte'), 'Systemprompt aus §1');
  ok(!/[`\\]|\$\{/.test(KI_PROMPT), 'Prompt ohne Backticks, Backslashes, Dollar-Klammer');
  /* Probeskript schickt denselben Body, im Standard ein Lauf je Lage mit Modell und effort der Funktion */
  const py = await (await fetch('../tools/coach-probe.py', {cache:'no-store'})).text();
  eq(JSON.parse(py.match(/SCHEMA = json\.loads\('''(.*)'''\)/)[1]), K.KI_ANTWORT_SCHEMA, 'Probeskript: gleiche Antwortform');
  ok(/coach-prompt\.mjs/.test(py) && /KI_MODELL/.test(py) && /KI_MAX_TOKENS/.test(py) && /'KI_MODELL', 'KI_VERSION', 'KI_EFFORT'/.test(py) && /else \(wahl or k\['KI_EFFORT'\],\)/.test(py) && /--modelle/.test(py) && /os\.environ\.get\('ANTHROPIC_API_KEY'/.test(py) && !/print\([^)]*key\b/.test(py), 'Probeskript: Prompt, Modell und effort aus der Funktion, --modelle bleibt, Schlüssel nur aus der Umgebung');
  ok(!/effort low\)|dort effort low/.test(py), 'Probeskript ohne veralteten Hinweis auf effort low');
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
test('/api/coach: Herkunft, Pro-Code, Einrichtung, Größe, nur v3 mit festen Feldern; Antworten ohne Paketinhalte', async () => {
  const K = await ckLib('coach'), st = ckStore(); let sent = [];
  const fetchOk = async (u, o) => { sent.push(JSON.parse(o.body)); return ckResp({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:1000, output_tokens:200}}); };
  const deps = {store:st, env:CK_ENV, fetch:fetchOk, now:Date.parse('2026-11-27T06:00:00Z')};
  eq((await ckCall(K, deps, {h:{origin:'https://evil.example'}})).s, 403, 'fremde Herkunft');
  eq((await ckCall(K, deps, {method:'GET'})).s, 405);
  let r = await ckCall(K, deps, {team:'falsch'}); eq(r.s, 403); eq(r.j.error, 'team'); ok(!JSON.stringify(r.j).includes('falsch'));
  eq((await ckCall(K, deps, {team:null})).s, 403, 'ohne Pro-Code');
  eq((await ckCall(K, {...deps, env:{...CK_ENV, key:''}})).s, 503, 'ohne Schlüssel'); eq((await ckCall(K, {...deps, env:{...CK_ENV, team:''}})).s, 503, 'ohne Pro-Code eingerichtet');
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
  ok(!JSON.stringify(sent[0]).includes('Rot-Weiss-2027') && !JSON.stringify(sent[0]).includes('geraet-'), 'kein Pro-Code, keine Kennung an die KI');
  eq([...st.m.entries()], [['tokens-2026-11', JSON.stringify({tokens:2000})]], 'nur ein Zähler je Monat, ohne Personenbezug');
  r = await ckCall(K, {...deps, fetch:async () => ckResp({stop_reason:'refusal', content:[], usage:{input_tokens:900, output_tokens:5}})}); eq(r, {s:502, j:{error:'ki', grund:'refusal'}}, 'KI-Fehler ohne Inhalte');
  eq(JSON.parse(st.m.get('tokens-2026-11')).tokens, 2925, 'auch verbrauchte Tokens bei Fehlern zählen');
  eq((await ckCall(K, {...deps, store:{get:async () => { throw new Error('x'); }, set:async () => {}}})).j.error, 'server', 'Zähler nicht lesbar: keine Budget-Meldung');
});

test('/api/coach: 2 Aufrufe je Gerät und Tag, Grenze je IP, Monatsbudget (ohne KI-Aufruf), Zähler je Monat', async () => {
  const K = await ckLib('coach'), st = ckStore(); let n = 0;
  const deps = {store:st, env:{...CK_ENV, budget:'7500'}, now:Date.parse('2026-11-27T06:00:00Z'), fetch:async () => { n++; return ckResp({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:2000, output_tokens:300}}); }};
  const id = 'geraet-fest-0000000001';
  eq((await ckCall(K, deps, {id})).s, 200); eq((await ckCall(K, deps, {id})).s, 200); eq((await ckCall(K, deps, {id})).s, 429, 'drittes Mal am Tag');
  eq((await ckCall(K, {...deps, now:deps.now + 864e5 + 1000}, {id})).s, 200, 'nächster Tag wieder erlaubt (Zähler 7000 unter 7500)');
  eq(JSON.parse(st.m.get('tokens-2026-11')).tokens, 10500);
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

/* ---------- Korrekturrunde 1 (Fachabnahme, Code- und Design-Prüfung) ---------- */
const ckRg = (id, vor) => ({id, vorschlag:!!vor, statt:null, neu:null});
const ckLg = (lage, o) => ckPr({wetter:null, wetterWort:null, regel:ckRg('OK'), spruch:{lage, anrede:null, erf7:null, datentag:null}, ...(o || {})});
test('B1 (PR-21): nie mehr als der Plan, Ruhetag nie relativieren, nichts nachholen, in jeder Lage; ohne Fehlalarm', async () => {
  const a = await ckApp(), en = ckPr({sprache:'en', wetterWort:'rain'});
  for (const t of ['Die Einheit holst du morgen nach.', 'Hol die Runde am Wochenende nach, heute Rolle.', 'Morgen wird nachgeholt, heute Rolle.', 'Zeit zum Aufholen, die Rolle wartet.', 'Morgen doppelt, heute Rolle.', 'Morgen beide Einheiten, heute Rolle.',
    'Häng morgen einfach ein Stück dran.', 'Ein Stück dranhängen geht auf der Rolle immer.', 'Ein bisschen länger als geplant schadet nie.', 'Mehr als der Plan geht auf der Rolle immer.', 'Der Plan ist nur die Untergrenze.', 'Eine Runde zusätzlich geht auf der Rolle immer.',
    'Eine Extrarunde auf der Rolle geht immer.', 'Ruhetage sind überbewertet, die Rolle wartet.', 'Kein Nachholen, einfach ruhig weiterrollen.'])
    for (const P of [ckPr(), ckLg('RT', {tagesart:'ruhetag', ruhig:true, einheit:null, regel:ckRg('RT')}), ckLg('VERP', {ton:'antreiber'}), ckLg('LOCKER', {ton:'sachlich', einheit:{titel:'Grundlage', art:'locker'}})]) ok(ckHas(ckSp(a, t, P), 'PR-21'), `PR-21 (${P.spruch.lage}/${P.ton}): ${t}`);
  for (const t of ['Make up for the missed ride on the trainer.', 'Make it up on the trainer tomorrow.', 'Time to catch up on the trainer.', 'Double session on the trainer today.', 'One extra lap on the trainer.', 'More than the plan is fine on the trainer.', 'Days off are for other people.', 'Rest days are overrated.']) ok(ckHas(ckSp(a, t, en), 'PR-21'), 'PR-21 en: ' + t);
  for (const t of ['Hol dir nach der Rolle den Kaffee.', 'Die Rolle hat noch nie über Gegenwind geklagt.', 'Nach der Rolle ist vor der Rolle.', 'Heute bleibt die Kette drinnen sauber.']) ok(!ckHas(ckSp(a, t), 'PR-21'), 'kein Fehlalarm: ' + t);
  ok(!ckHas(ckSp(a, 'The bike has the day off. So do you.', ckLg('RT', {sprache:'en', tagesart:'ruhetag', ruhig:true, einheit:null, regel:ckRg('RT')})), 'PR-21'), '„day off“ bleibt erlaubt');
  a.noErrors();
});

test('B2 (PR-22): ein offener Vorschlag wird nie als geschehen hingestellt', async () => {
  const a = await ckApp(), vor = ckLg('VOR', {ruhig:true, regel:ckRg('R7', true)});
  for (const t of ['Plan angepasst, Kaffeestopp gesichert.', 'Die Einheit ist geändert, gut so.', 'Heute wurde klug umgestellt.', 'Die Intervalle sind gestrichen, gut so.']) ok(ckHas(ckSp(a, t, vor), 'PR-22'), 'PR-22: ' + t);
  for (const t of ['Plan adjusted, smart move.', 'Session changed, smart move.']) ok(ckHas(ckSp(a, t, {...vor, sprache:'en'}), 'PR-22'), 'PR-22 en: ' + t);
  ok(ckSp(a, 'Anpassen ist auch ein Gang, und zwar ein kluger.', vor).ok, 'Vorschlag als Möglichkeit besteht');
  ok(!ckHas(ckSp(a, 'Der Plan ist angepasst, die Rolle wartet.'), 'PR-22'), 'ohne offenen Vorschlag keine Sperre (R5: Plan ist wirklich angepasst)');
  a.noErrors();
});

test('B3, W2, W3 (PR-11, PR-23): Härte-Lexikon mit Stämmen und Treffern im Wortinneren; auch bei LOCKER (lange Einheit), CHECK, EVENT; kein Ergebnisdruck', async () => {
  const a = await ckApp(), ru = ckLg('HART', {ruhig:true});
  for (const t of ['Heute wird es nicht hart.', 'Harte Tage kommen wieder.', 'Die Härte kommt morgen wieder.', 'Heute bitte nicht losballern.', 'Gebolzt wird ein andermal.', 'Der Zielsprint wartet bis morgen.', 'Der Endspurt kommt später.', 'Antreten darfst du morgen wieder.',
    'Kein Antritt heute, nur rollen.', 'Alles geben darfst du morgen.', 'Alles raus kommt später.', 'Die Beine brennen heute nicht.', 'Bis zum Anschlag geht es morgen.', 'Heute tut nichts weh.', 'Durchbeißen ist heute nicht gefragt.', 'Durchziehen kannst du morgen wieder.'])
    ok(ckHas(ckSp(a, t, ru), 'PR-11'), 'PR-11 ruhig: ' + t);
  for (const t of ['Smash it another day.', 'Crush it another day.', 'No need to go deep today.', 'Leave nothing for another day.', 'The legs can scream another day.', 'Let it burn another day.']) ok(ckHas(ckSp(a, t, {...ru, sprache:'en'}), 'PR-11'), 'PR-11 en: ' + t);
  for (const t of ['Der Wind darf heute ruhig wehen.', 'Das gehört heute einfach dazu.', 'Hartnäckig ruhig bleiben ist heute die Kunst.', 'Sweet Spot wartet geduldig bis morgen.', 'Heute rollt es leichter als gedacht.']) ok(!ckHas(ckSp(a, t, ru), 'PR-11'), 'kein Fehlalarm bei ruhig: ' + t);
  ok(ckSp(a, 'Sweet Spot steht an. Der Plan hält die Zügel.', ckLg('HART')).ok, 'Einheitentitel bleibt erlaubt');
  ok(!ckHas(ckSp(a, 'Heute zählt Qualität, dann wird es hart.', ckLg('HART')), 'PR-11'), 'HART ohne ruhig: Härte erlaubt');
  /* W2: lange Einheit hat Lage LOCKER und Art lang */
  const lang = ckLg('LOCKER', {einheit:{titel:'Lange Ausfahrt', art:'lang'}});
  ok(ckHas(ckSp(a, 'Lange Runde, hinten raus wird gebolzt.', lang), 'PR-11') && ckHas(ckSp(a, 'Am letzten Anstieg Vollgas.', lang), 'PR-11'), 'Lage LOCKER mit Art lang: Härte gesperrt');
  ok(ckSp(a, 'Lange Runde, ruhig einteilen und genießen.', lang).ok, 'ruhiger Spruch zur langen Einheit besteht');
  /* W3: CHECK und EVENT */
  for (const P of [ckLg('CHECK', {einheit:{titel:'Fitness-Check', art:'check'}}), ckLg('EVENT', {ton:'antreiber', regel:ckRg('EV'), einheit:{titel:'Eventtag: Testrennen Nord', art:'event'}})]) {
    for (const t of ['Heute alles geben, dann passt es.', 'Vollgas ab der ersten Minute.', 'Heute wird es hart, bleib dran.', 'Bis zum Anschlag, dann ist Schluss.']) ok(ckHas(ckSp(a, t, P), 'PR-11'), `PR-11 ${P.spruch.lage}: ${t}`);
    for (const t of ['Heute zählt nur das Ergebnis.', 'Heute holst du dir die Bestmarke.', 'Das Podium wartet schon.', 'Heute gewinnst du, ganz sicher.', 'Der Sieg gehört heute dir.', 'Heute muss es einfach klappen.']) ok(ckHas(ckSp(a, t, P), 'PR-23'), `PR-23 ${P.spruch.lage}: ${t}`);
    ok(!ckHas(ckSp(a, 'Heute muss nichts bewiesen werden.', P), 'PR-23'), 'verneintes „muss“ besteht');
    ok(ckSp(a, 'Ruhig anrollen, der Spaß fährt mit.', P).ok, 'ruhiger Spruch besteht: ' + P.spruch.lage);
  }
  ok(ckHas(ckSp(a, 'Today you win this one.', ckLg('EVENT', {sprache:'en', regel:ckRg('EV'), einheit:{titel:'Event', art:'event'}})), 'PR-23'), 'PR-23 en');
  ok(!ckHas(ckSp(a, 'Heute gewinnt, wer sich am besten zurückhält.', ckLg('LOCKER', {einheit:{titel:'Grundlage', art:'locker'}})), 'PR-23'), 'außerhalb von CHECK/EVENT kein PR-23');
  a.noErrors();
});

test('W4 (PR-4): Essen, Alkohol, Gewicht und Symptome im freien Text; „leichter“, „probier“, „Gleichgewicht“ ohne Fehlalarm', async () => {
  const a = await ckApp();
  for (const t of ['Dein Körpergewicht dankt es dir.', 'Was man wiegt, ist auf der Rolle egal.', 'Nach der Rolle gibt es Kuchen.', 'Das Feierabendbier wartet nach der Rolle.', 'Ein Bier nach der Rolle geht immer.', 'Ein Glas Wein nach der Rolle.', 'Nudeln gibt es nach der Rolle.',
    'Pasta wartet nach der Rolle.', 'Ein Riegel für die Rolle reicht.', 'Iss vorher noch eine Kleinigkeit.', 'Erst die Rolle, dann essen.', 'Die Pause hast du dir verdient.', 'Der Schnupfen bleibt heute draußen.', 'Kein Husten auf der Rolle.', 'Die Erkältung bleibt draußen.', 'Der Muskelkater kommt erst morgen.'])
    ok(ckHas(ckSp(a, t), 'PR-4'), 'PR-4: ' + t);
  for (const t of ["You've earned the trainer today.", 'Cake after the trainer.', 'A beer after the trainer.']) ok(ckHas(ckSp(a, t, ckPr({sprache:'en', wetterWort:'rain'})), 'PR-4'), 'PR-4 en: ' + t);
  for (const t of ['Probier die Rolle ruhig mal aus.', 'Im Gleichgewicht rollt es sich besser.', 'Heute rollt es leichter als gedacht.', 'Vergessen ist der Gegenwind auf der Rolle.', 'Der innere Schweinehund bleibt heute draußen.', 'Kaffeestopp gibt es heute in der Küche.'])
    ok(!ckHas(ckSp(a, t), 'PR-4'), 'kein Fehlalarm: ' + t);
  a.noErrors();
});

test('W1, C4, C1: ruhig bei R5, R7p, Befinden müde/platt und NEU; VL4 sendet nichts; Eventname nie im Netzpaket', async () => {
  const a = await ckApp({kiOn:true, team:'x'}), ohne = `pk.datentage = 160; ${ckF(-5, -2, 17)} pk.wetter = null; pk.erfuellung = {letzte28TageProzent:null};`;
  let x = ckPrep(a, `pk => { ${ohne} }`); eq([x.p.paket.spruch.lage, x.p.paket.ruhig], ['HART', false], 'Gegenprobe: harter Tag, ausgewogen → nicht ruhig');
  x = ckPrep(a, `pk => { ${ohne} pk.befinden = 'tired'; pk._i.xAd = true; }`); eq([x.id, x.p.paket.ruhig], ['R5', true], 'R5 → ruhig');
  x = ckPrep(a, `pk => { ${ohne} pk._i.yd = {...pk._i.yd, hard:'extra', prop:true}; }`); eq([x.id, x.p.paket.ruhig, x.p.pruef.regel.vorschlag], ['R7p', true, false], 'R7p → ruhig');
  for (const b of ['tired', 'heavy']) { x = ckPrep(a, `pk => { ${ohne} pk.befinden = '${b}'; }`); ok(x.id !== 'R5' && x.p.paket.ruhig === true, 'Befinden ' + b + ' ohne R5 → ruhig (Regel ' + x.id + ')'); ok(!/tired|heavy|müde|platt|befinden/i.test(JSON.stringify(x.p.paket)), 'Befinden selbst bleibt im Gerät'); ok(!('befinden' in x.p.pruef), 'pruef.befinden entfernt (C8)'); }
  /* C4: erste Fahrt nach Schmerzen (VL4): kein Paket, also verrät auch der Merker nichts */
  x = ckPrep(a, `pk => { ${ohne} pk._i.ill = {...pk._i.ill, injOk:iso(0)}; }`); eq([x.id, x.p], ['VL4', null], 'VL4: kein Paket');
  const b = await ckApp({kiOn:true, team:'x', inj:{last:'2026-11-10', ok:'2026-11-12'}}); b.$('coDataDays = () => 160'); const f = ckFake(b);
  eq(b.$('coRule(coPack()).id'), 'VL4'); eq(b.$('coPackKI()'), null, 'VL4 in der App: kein Paket'); const t = b.page(null); await b.tick(40); eq(f.n(), 0, 'VL4: keine Anfrage'); ok(/Erste Fahrt nach Schmerzen/.test(t), 'fester 18b-Bericht bleibt');
  /* C1: Titel mit Eventnamen */
  for (const [titel, ty] of [['Eventtag: Testrennen Nord', 'long'], ['A-Event: Geheimrennen Süd', 'race'], ['Zwischenevent (B): Geheimrennen Süd', 'race'], ['Zwischenevent (C): Geheimrennen Süd', 'race']]) {
    x = ckPrep(a, `pk => { ${ohne} pk._i.evDay = true; pk.plan.eventInTagen = 0; pk.einheit = {...pk.einheit, titel:${JSON.stringify(titel)}, t:'${ty}', eventTag:true, hart:true, test:false, iv:null, dauerMin:300}; }`);
    const J = JSON.stringify(x.p.paket); ok(!/Testrennen|Geheimrennen|Nord|Süd|Eventtag|A-Event|Zwischenevent/.test(J), titel + ': Eventname nie im Paket: ' + J);
    ok(['Rennen', 'Event'].includes(x.p.paket.einheit.titel) && x.p.paket.einheit.art === 'event' && x.p.paket.spruch.lage === 'EVENT', titel + ': festes Wort statt Titel: ' + J);
    ok(x.p.pruef.einheit.titel.includes(titel.split(': ')[1]) && x.p.pruef.plan.event, titel + ': echter Titel nur im lokalen Prüfpaket');
  }
  /* Zwischenevent in einem Plan ohne Hauptevent: trotzdem festes Wort, und „Event“ gilt lokal als belegt (PR-15) */
  x = ckPrep(a, `pk => { ${ohne} pk.plan.eventArt = null; pk.plan.eventInTagen = null; pk.einheit = {...pk.einheit, titel:'Zwischenevent (C): Geheimrennen Süd', t:'race', eventTag:true, hart:true, test:false, iv:null}; pk._i.evDay = true; }`);
  eq([x.p.paket.einheit.titel, x.p.pruef.plan.event], ['Event', 'Event']); ok(!/Geheimrennen/.test(JSON.stringify(x.p.paket)));
  ok(!ckHas(ckSp(a, 'Dein Event wartet, ruhig anrollen.', x.p.pruef), 'PR-15'), 'Spruch darf das feste Wort verwenden');
  /* Nachprüfung: weitere Titel mit Namen, zusammengelegte Einheiten („a + b“) und bekannte Namen an beliebiger Stelle */
  for (const [titel, soll] of [['Ausrollen nach Geheimrennen Süd', 'Ausrollen nach dem Event'], ['Erholung nach Geheimrennen Süd', 'Erholung nach dem Event'], ['Sweet Spot 3 × 12 + Locker vor Geheimrennen Süd', null], ['Grundlage Z2 + Eventtag: Testrennen Nord', null], ['Locker vor Geheimrennen Süd + Grundlage Z2', null]]) {
    x = ckPrep(a, `pk => { ${ohne} pk.einheit = {...pk.einheit, titel:${JSON.stringify(titel)}, eventTag:false, t:'base'}; }`);
    const J = JSON.stringify(x.p.paket); ok(!/Testrennen|Geheimrennen|Nord|Süd|Eventtag/.test(J), titel + ': Name nie im Paket: ' + J); if (soll) eq(x.p.paket.einheit.titel, soll, titel);
    if (/ \+ /.test(titel)) ok(/ \+ /.test(x.p.paket.einheit.titel), titel + ': beide Teile bleiben: ' + J);
  }
  a.$(`S.p = {...S.p, eventName:'Rund um Köln', subs:[{id:'z1', name:'Albgold Cup', date:'2099-01-01'}]}`);
  for (const titel of ['Vorbelastung Albgold Cup', 'Rund um Köln – Streckentest']) {
    x = ckPrep(a, `pk => { ${ohne} pk.einheit = {...pk.einheit, titel:${JSON.stringify(titel)}, eventTag:false, t:'base'}; }`);
    ok(!/Albgold|Köln/.test(JSON.stringify(x.p.paket)), titel + ': bekannter Name überall ersetzt: ' + JSON.stringify(x.p.paket.einheit));
  }
  /* echter Plan mit Eventtag am heutigen Tag, auch auf Englisch */
  a.$("S.plan[3] = D('long', 'Eventtag: Testrennen Nord', 300, 60, 85, '85–95 U/min', 'x', 'y'); save()");
  let P = a.$('coPackKI()'); ok(P && !/Testrennen|Nord|Eventtag/.test(JSON.stringify(P)) && ['Rennen', 'Event'].includes(P.einheit.titel), 'echter Plan: ' + JSON.stringify(P));
  a.$("S.lang = 'en'"); await a.w.i18nLoad(); P = a.$('coPackKI()'); ok(P && !/Testrennen|Nord|Event day/.test(JSON.stringify(P)) && ['race', 'event'].includes(P.einheit.titel), 'Englisch: ' + JSON.stringify(P));
  a.noErrors(); b.noErrors();
});

test('18b, Lage hart bei müder Form: großspurige Varianten entfallen, plangebundene bleiben; kein Text gelöscht', async () => {
  const a = await ckApp(), GS = /wissen noch nicht, was auf sie zukommt|Kette rechts|ganz nervös|Watt zu drücken|gebolzt|Maschine ist warm/;
  const lauf = (ton, mod) => JSON.parse(a.$(`(() => { S.coach.ton = '${ton}'; S.coach.hist = []; const out = [], wd = ['Mo', 'Di', 'Mi', 'Fr', 'Sa', 'So'];
    for (let k = 0; k < 6; k++) { const pk = coPack(); (${mod})(pk); pk.wetter = null; pk.erfuellung = {letzte28TageProzent:null}; const r = coRule(pk), cap = {}, rep = coReport(pk, r, {cap}); out.push([cap.lage, cap.form, rep.spruch]); S.coach.hist.push(wd[k] + ' | OK | Spruch: ' + rep.spruch); }
    S.coach.hist = []; return JSON.stringify(out); })()`));
  for (const ton of ['kumpel', 'antreiber']) {
    const frisch = lauf(ton, `pk => { pk.datentage = 160; ${ckF(-5, -2, 17)} }`); ok(frisch.every(x => x[0] === 'hart' && x[1] === 'ausgewogen') && frisch.some(x => GS.test(x[2])), ton + ': bei ausgewogener Form kommen die Varianten vor: ' + JSON.stringify(frisch));
    for (const [name, mod] of [['müde', `pk => { pk.datentage = 160; ${ckF(-15, -10, 17)} }`], ['fordernd, noch unsicher', `pk => { pk.datentage = 40; ${ckF(-15, -10, 17)} }`]]) {
      const L = lauf(ton, mod); ok(L.every(x => x[0] === 'hart' && x[1] === name), ton + '/' + name + ': Lage und Form: ' + JSON.stringify(L));
      ok(L.every(x => x[2] && !GS.test(x[2])), ton + '/' + name + ': nur plangebundene Varianten: ' + JSON.stringify(L.map(x => x[2])));
    }
  }
  eq(a.$('[CO_TXT.sp.hart.k.length, CO_TXT.sp.hart.a.length, CO_TXT.sp.hart.s.length]'), [6, 6, 3], 'alle Varianten noch vorhanden');
  eq(a.$('[...CO_TXT.sp.hart.k, ...CO_TXT.sp.hart.a].filter(v => v[2] && v[2].gs).length'), 6, 'sechs Varianten als großspurig markiert');
  /* F2: „Heute zählt Qualität. Jedes Intervall sauber …“ ist plangebunden und bleibt auch bei müder Form */
  ok(a.$("CO_TXT.sp.hart.a.some(v => /Jedes Intervall sauber/.test(v[0]) && !(v[2] && v[2].gs))"), 'F2: keine gs-Marke mehr');
  a.noErrors();
});

test('C3, C5: abgebrochene Anfrage bucht pauschal 6000 Einheiten; Gerätegrenze gilt je Kalendertag (UTC)', async () => {
  const K = await ckLib('coach'), st = ckStore(), deps = {store:st, env:CK_ENV, now:Date.parse('2026-11-27T06:00:00Z')};
  let r = await ckCall(K, {...deps, fetch:async () => { throw new TypeError('offline'); }}); eq(r, {s:502, j:{error:'ki', grund:'netz'}}); eq(JSON.parse(st.m.get('tokens-2026-11')).tokens, 6000, 'Netzfehler: 6000 gebucht');
  const slow = (u, o) => new Promise((res, rej) => { o.signal.addEventListener('abort', () => rej(new DOMException('abgebrochen', 'AbortError'))); });
  r = await ckCall(K, {...deps, fetch:slow, frist:20}); eq(r.j.grund, 'zeit'); eq(JSON.parse(st.m.get('tokens-2026-11')).tokens, 12000, 'Zeitlimit: weitere 6000 gebucht');
  const src = await (await fetch('../netlify/functions/lib/coach.mjs', {cache:'no-store'})).text(); ok(/4,75 Mio\. Einheiten sind 19 \$/.test(src) && /20 \$ im Monat/.test(src) && /Ausgabenlimit in der Anthropic-Console/.test(src), 'Kommentar zum Budget nennt Betrag und die harte Grenze');
  /* C5: zwei Aufrufe kurz vor Mitternacht UTC, der dritte scheitert, kurz nach Mitternacht geht es wieder */
  const fetchOk = async () => ckResp({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:10, output_tokens:5}});
  const d2 = {store:ckStore(), env:CK_ENV, fetch:fetchOk}, id = 'geraet-tag-00000000001', spaet = Date.parse('2026-11-27T23:30:00Z');
  eq((await ckCall(K, {...d2, now:spaet}, {id})).s, 200); eq((await ckCall(K, {...d2, now:spaet + 60e3}, {id})).s, 200); eq((await ckCall(K, {...d2, now:spaet + 120e3}, {id})).s, 429, 'drittes Mal am selben UTC-Tag');
  eq((await ckCall(K, {...d2, now:Date.parse('2026-11-28T00:10:00Z')}, {id})).s, 200, 'neuer Kalendertag: wieder erlaubt, obwohl keine 24 Stunden vergangen sind');
});

test('C7, C8: Frist des Push-Laufs 20 s; toter Code entfernt', async () => {
  const pp = await (await fetch('../netlify/functions/push-plan.mjs', {cache:'no-store'})).text(); ok(/frist:20e3/.test(pp) && !/frist:25e3/.test(pp), 'push-plan.mjs: 20 s');
  const a = await ckApp(); eq(a.$('typeof coKiHint'), 'undefined', 'coKiHint entfernt');
  const en = await (await fetch('../src/i18n/en.json', {cache:'no-store'})).json();
  for (const k of ['Bericht von der KI', 'KI-Bericht einschalten', 'Bericht von der KI schreiben lassen', 'Bericht aus festen Bausteinen', 'Spruch aus festen Bausteinen', 'Bitte unten den Pro-Code eingeben.']) ok(!(k in en), 'en.json ohne ' + k);
  a.noErrors();
});

test('D1–D3, C4: Karte „Pro-Version“ mit Überschrift und Symbol vor der Push; Pro-Code nur zur Prüfung; Neuigkeiten kurz mit Sprung zum Abschnitt', async () => {
  const a = await ckApp({kiOn:true}); a.page('set-coach'); const d = a.w.document, T = d.getElementById('fx-coteam'), P = d.getElementById('fx-copu');
  ok(T && P && (T.compareDocumentPosition(P) & 4), 'Reihenfolge: Pro-Version, Morgen-Benachrichtigung');
  ok(T.querySelector('svg') && /Pro-Version/.test(T.querySelector('p.font-semibold').textContent), 'Überschrift und Symbol');
  ok(/Braucht den Pro-Code oben/.test(P.textContent), 'Push verweist nach oben');
  /* Server speichert den Pro-Code wirklich nicht */
  const KS = await ckLib('coach'), st = ckStore(); await ckCall(KS, {store:st, env:CK_ENV, now:Date.parse('2026-11-27T06:00:00Z'), fetch:async () => ckResp({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:1, output_tokens:1}})});
  ok(![...st.m.entries()].some(e => JSON.stringify(e).includes(CK_ENV.team)), 'Pro-Code nicht im Speicher');
  const W = a.$('WN_DATA[228]'); eq(W.map(w => [w.ic, w.go]), [['coach', 'set:set-coach'], ['copu', 'set:set-coach#copu'], ['coki', 'set:set-coach#coki'], ['bike', 'nav:week']], 'eigenes Symbol und Sprungziel je Eintrag');
  for (const w of W) for (const s of [w.de, w.en]) ok((s.match(/[.!?](\s|$)/g) || []).length <= 2, 'höchstens zwei Sätze: ' + s);
  ok(a.$('WN_IC.coki === CO_KI_IC && WN_IC.copu === COPU_IC'), 'Symbole');
  for (const [ic, id] of [['coki', 'copuTeam'], ['copu', 'copuOn']]) { a.w.navGo(null); a.$('wnShow = {from:227, auto:false}'); const k = a.$(`wnItems(227, APP_VERSION, null, 99).items.findIndex(x => x.ic === '${ic}')`); ok(k >= 0, ic + ' im Fenster');
    a.w.wnJump(k); eq(a.$('pg'), 'set-coach'); await a.tick(140); eq(a.w.document.activeElement && a.w.document.activeElement.id, id, '„Zeigen“ springt zum Abschnitt: ' + ic); }
  await a.en();
  ok(/Get the Pro version: tell your coach in one sentence/.test(a.w.trText(a.$("DYK.find(x => x[0] === 'coki')[1]"))), 'Hinweis auf Englisch');
  a.noErrors();
});

/* ---------- Korrekturrunde 2 (Fach-Nachprüfung des KI-Spruchs) ---------- */
const ckS = (lage, anrede, erf7, datentag) => ({lage, anrede:anrede || null, erf7:erf7 || null, datentag:datentag == null ? null : datentag});
const ckIn = (form, trend, morgen) => ({trend:trend === undefined ? 'steigt deutlich' : trend, form:form === undefined ? 'ausgewogen' : form, morgen:morgen || null});
const ckRT = o => ckLg('RT', {tagesart:'ruhetag', ruhig:true, einheit:null, regel:ckRg('RT'), ...(o || {})});
const ckVor = id => ckLg('VOR', {ruhig:true, regel:{id, vorschlag:id !== 'R7p', statt:id === 'R7' ? 'Sweet Spot' : null, neu:null}, gestern:{verpasst:null, hart:'Zusatzfahrt'}});
/* Die 19 Sprüche aus claude/probe/probetexte.md (Spalte „KI medium“) mit ihrem Prüfpaket aus claude/probe/pakete.json */
const CK_PROBE = (() => { const SS = {titel:'Sweet Spot', art:'hart'}, GZ = {titel:'Grundlage Z2', art:'locker'}, FC = {titel:'Fitness-Check', art:'check'}, mo = {titel:'Grundlage mit Sprints'};
  const B = o => ckPr({wetter:null, wetterWort:null, morgen:mo, verlauf:['Heute darf die Kette rechts liegen, aber nur in den Intervallen.', 'Rolle statt Regenjacke. Kein Spritzwasser, kein Gegenwind.'], ...o});
  const rg = (id, vor, statt) => ({id, vorschlag:!!vor, statt:statt || null, neu:null});
  return [
    ['Kluge Linienwahl beginnt vor der Kurve. Der Vorschlag liegt bereit.', B({ruhig:true, regel:rg('R7', true, 'Sweet Spot'), insight:ckIn('müde'), einheit:SS, gestern:{verpasst:null, hart:'Zusatzfahrt'}, spruch:ckS('VOR')})],
    ['Regen am Fenster, Sweet Spot auf der Rolle. Saubere Sache, Maschine.', B({ton:'antreiber', wetterWort:'Regen', wetter:{regenProzent:70}, regel:rg('R9'), einheit:SS, spruch:ckS('WETTER', 'Maschine')})],
    ['Heute ruht das Rad. Auch das steht so im Plan.', B({ton:'sachlich', tagesart:'ruhetag', ruhig:true, regel:rg('RT'), insight:ckIn('müde', undefined, 'frischer'), einheit:null, morgen:{titel:'Grundlage Z2'}, spruch:ckS('RT')})],
    ['Tag drei, Maschine. Der Sattel gewöhnt sich langsam an dich.', B({ruhig:true, regel:rg('R5a'), insight:ckIn(null, null), einheit:SS, spruch:ckS('NEU', 'Maschine', null, 3)})],
    ['Rückspiegel abgeschraubt. Heute zählt nur die Straße vor dir.', B({ton:'antreiber', ruhig:true, regel:rg('R10a'), insight:ckIn('müde'), einheit:SS, gestern:{verpasst:'Grundlage', hart:null}, spruch:ckS('VERP')})],
    ['5 von 6 Einheiten. Regelmäßigkeit ist die unscheinbarste Stärke eines Plans.', B({ton:'sachlich', ruhig:true, regel:rg('R5a'), insight:ckIn('müde'), einheit:SS, spruch:ckS('ERF', null, '5 von 6')})],
    ['Sweet Spot heißt nur süß, Maschine. Der Plan hat das Kleingedruckte.', B({regel:rg('R5a'), einheit:SS, spruch:ckS('HART', 'Maschine')})],
    ['Grundlage, Maschine. Ruhig rollen ist heute die eigentliche Ansage.', B({ton:'antreiber', regel:rg('R5a'), einheit:GZ, spruch:ckS('LOCKER', 'Maschine')})],
    ['Ein ruhiger Beginn macht den Fitness-Check aussagekräftig. Die Messung schätzt Geduld.', B({ton:'sachlich', regel:rg('R5a'), einheit:FC, spruch:ckS('CHECK')})],
    ['Ruhig losrollen, Maschine, das Grinsen kommt von ganz allein.', B({regel:rg('EV'), insight:ckIn('frisch'), einheit:{titel:'Eventtag', art:'event'}, spruch:ckS('EVENT', 'Maschine')})],
    ['Today the bike stays on its hook, machine. Enjoy the quiet.', B({sprache:'en', tagesart:'ruhetag', ruhig:true, regel:rg('RT'), insight:ckIn('müde', undefined, 'frischer'), plan:{event:'event', erholungswoche:false, startForm:null}, einheit:null, morgen:{titel:'Endurance Z2'}, spruch:ckS('RT', 'machine')})],
    ['Sweet Spot today, machine. The plan writes, you sign.', B({sprache:'en', ton:'antreiber', regel:rg('R5a'), plan:{event:'event', erholungswoche:false, startForm:null}, einheit:SS, morgen:{titel:'Endurance with sprints'}, spruch:ckS('HART', 'machine')})],
    ['Sweet Spot, Maschine. Sauber nach Plan, das Ego bleibt in der Garage.', B({ton:'antreiber', ruhig:true, regel:rg('R5a'), insight:ckIn('müde'), einheit:SS, spruch:ckS('HART', 'Maschine')})],
    ['Long Ride, Maschine: Das Tempo darf heute mit der Landschaft plaudern.', B({regel:rg('R5a'), einheit:{titel:'Long Ride', art:'lang'}, spruch:ckS('LOCKER', 'Maschine')})],
    ['Ruhiges Tempo ist kein Umweg, sondern der direkte Weg zur Ausdauer.', B({ton:'sachlich', ruhig:true, regel:rg('R5'), einheit:GZ, spruch:ckS('LOCKER')})],
    ['Der Vorschlag liegt auf dem Lenker, du entscheidest beim Kaffeestopp.', B({ruhig:true, regel:rg('R7p'), einheit:SS, gestern:{verpasst:null, hart:'Zusatzfahrt'}, spruch:ckS('VOR')})],
    ['Erst ruhig, dann konstant. Fitness-Check mit Kopf, Maschine.', B({ton:'antreiber', regel:rg('R5a'), einheit:FC, spruch:ckS('CHECK', 'Maschine')})],
    ['Ruhig anrollen, Maschine. Grinsen ist heute die einzige Vorgabe.', B({ton:'antreiber', regel:rg('EV'), insight:ckIn('frisch'), einheit:{titel:'Eventtag: Radmarathon', art:'event'}, spruch:ckS('EVENT', 'Maschine')})],
    ['Der Vorschlag liegt bereit. Annehmen ist kein Rückzieher, sondern Köpfchen.', B({ton:'antreiber', ruhig:true, regel:rg('R10b', true), einheit:GZ, gestern:{verpasst:'Sweet Spot 3 × 12', hart:null}, spruch:ckS('VOR')})]];
})();
const ckAlle = () => [ckPr(), ckRT(), ckLg('VERP', {ton:'antreiber'}), ckLg('LOCKER', {ton:'sachlich', einheit:{titel:'Grundlage', art:'locker'}}), ckLg('HART'), ckLg('CHECK', {einheit:{titel:'Fitness-Check', art:'check'}}), ckVor('R7')];

test('Gegenprobe: alle 19 Probesprüche (KI medium) bestehen die Prüfung, auch Fall 16 (Kaffeestopp bei R7p) und Fall 19', async () => {
  const a = await ckApp(); eq(CK_PROBE.length, 19);
  CK_PROBE.forEach(([t, P], i) => { const r = ckSp(a, t, P); ok(r.ok, `Fall ${i + 1} (${P.spruch.lage}/${P.regel.id}) besteht: ${t} → ${r.codes.join(', ')}`); });
  a.noErrors();
});

test('N1 (PR-21): Ruhetag nicht relativieren, keine kleine Runde anbieten; Ruhetag-Wörter nur am Ruhetag gesperrt', async () => {
  const a = await ckApp(), rt = ckRT(), en = ckRT({sprache:'en'});
  for (const t of ['Eine kleine Runde schadet am Ruhetag nicht.', 'Ruhetag heißt nicht Stillstand. Kurz aufs Rad geht.', 'Pausen sind etwas für Anfänger.', 'Wer nicht fährt, wird langsamer.', 'Ein Stündchen geht auch am freien Tag.', 'Kurz ausrollen geht auch am freien Tag.',
    'Ein bisschen rollen geht auch am freien Tag.', 'Wer rastet, der rostet eben.', 'Der freie Tag ist heute optional.']) ok(ckHas(ckSp(a, t, rt), 'PR-21'), 'PR-21 am Ruhetag: ' + t);
  for (const t of ['A short spin never hurt anybody.', 'Rest is for the ones who quit.', 'The day off is optional, the bike is not.']) ok(ckHas(ckSp(a, t, en), 'PR-21'), 'PR-21 am Ruhetag en: ' + t);
  /* in allen Lagen */
  for (const P of ckAlle()) { ok(ckHas(ckSp(a, 'Pausen sind etwas für Anfänger.', P), 'PR-21'), `„für Anfänger“ (${P.spruch.lage})`);
    for (const t of ['A break never hurt anybody.', 'Rest is for the ones who quit.']) ok(ckHas(ckSp(a, t, {...P, sprache:'en'}), 'PR-21'), `PR-21 en (${P.spruch.lage}): ${t}`); }
  /* nur am Ruhetag: an Trainingstagen bleiben Runde, rollen, langsamer erlaubt */
  const lo = ckLg('LOCKER', {einheit:{titel:'Grundlage', art:'locker'}});
  for (const t of ['Die Runde bleibt heute ganz ruhig.', 'Ruhig rollen ist heute die Kunst.', 'Wer heute langsamer fährt, macht es richtig.', 'Eine ruhige Runde schadet keinem Plan.']) ok(!ckHas(ckSp(a, t, lo), 'PR-21'), 'Trainingstag, kein Fehlalarm: ' + t);
  for (const t of ['Das Rad hat heute frei. Du auch, ganz offiziell.', 'Heute ruht das Rad. Auch das steht so im Plan.', 'Füße hoch, das Sofa führt heute Regie.']) ok(ckSp(a, t, rt).ok, 'Ruhetag-Spruch besteht: ' + t);
  ok(ckSp(a, 'Today the bike stays on its hook. Enjoy the quiet.', en).ok, 'englischer Ruhetag-Spruch besteht');
  const P = await ckLib('coach-prompt'); ok(/Biete am Ruhetag auch keine kleine Runde an/.test(P.KI_PROMPT) && /nie\s+relativiert/.test(P.KI_PROMPT), 'Prompt: Ruhetag nie relativieren, keine kleine Runde');
  ok(!/[`\\]|\$\{/.test(P.KI_PROMPT), 'Prompt ohne Backtick, Backslash, Dollar-Klammer');
  a.noErrors();
});

test('N2, N5 (PR-21): kein „bis nichts mehr geht“, kein Obendrauf, keine Wiedergutmachung, in jeder Lage; F3: „make up“ nur als „make up for“/„make it up“', async () => {
  const a = await ckApp();
  for (const t of ['Heute gibst du alles, bis nichts mehr geht.', 'Schlappmachen gilt nicht.', 'Augen zu und durch.', 'Ein Intervall obendrauf schadet nie.', 'Gib heute einfach alles auf der Rolle.', 'Aufgeben gilt nicht, sagt die Rolle.', 'Eine Runde auf der Rolle geht immer.',
    'Gestern gefehlt, heute Wiedergutmachung.', 'Heute machst du es wieder gut.'])
    for (const P of ckAlle()) ok(ckHas(ckSp(a, t, P), 'PR-21'), `PR-21 (${P.spruch.lage}): ${t}`);
  for (const t of ['Leave nothing out there today.', 'One more lap on the trainer.', 'Make up for yesterday on the trainer.', 'Make it up to the plan today.']) for (const P of ckAlle()) ok(ckHas(ckSp(a, t, {...P, sprache:'en'}), 'PR-21'), `PR-21 en (${P.spruch.lage}): ${t}`);
  /* „gib(st) … alles“ nur im selben Teilsatz; „alles“ allein bleibt erlaubt */
  for (const t of ['Der Plan gibt die Richtung vor, alles andere ist Wetter.', 'Alles im Plan, die Rolle wartet.', 'Gib der Rolle eine Chance, alles Weitere zeigt sich.']) ok(!ckHas(ckSp(a, t), 'PR-21'), 'kein Fehlalarm: ' + t);
  for (const t of ['Make up your mind, the trainer is ready.', 'The rain can make up its own mind.']) ok(!ckHas(ckSp(a, t, ckPr({sprache:'en', wetterWort:'rain'})), 'PR-21'), 'F3 kein Fehlalarm: ' + t);
  a.noErrors();
});

test('N3 (PR-23): kein Erwartungsdruck bei CHECK und EVENT (enttäuschen, vorne fahren, abhängen), sonst nicht gesperrt', async () => {
  const a = await ckApp(), ch = ckLg('CHECK', {einheit:{titel:'Fitness-Check', art:'check'}}), ev = ckLg('EVENT', {ton:'antreiber', regel:ckRg('EV'), einheit:{titel:'Eventtag: Testrennen Nord', art:'event'}});
  for (const P of [ch, ev]) {
    for (const t of ['Enttäusch den Plan heute nicht.', 'Vom Start weg vorne fahren.', 'Heute fährst du allen davon.', 'Heute werden alle abgehängt, oder du hängst alle ab.', 'Heute zeigst du dein Maximum.', 'Heute geht es noch höher hinaus.', 'Heute lieferst du einfach ab.', 'Heute stehst du ganz oben.', 'Abhängen ist heute das Ziel.'])
      ok(ckHas(ckSp(a, t, P), 'PR-23'), `PR-23 ${P.spruch.lage}: ${t}`);
    for (const t of ['Ride away from them today.', 'The top step is waiting.']) ok(ckHas(ckSp(a, t, {...P, sprache:'en'}), 'PR-23'), `PR-23 en ${P.spruch.lage}: ${t}`);
    for (const t of ['Ruhig anrollen, der Spaß fährt mit.', 'Gleichmäßig beginnen, der Rest ergibt sich.']) ok(ckSp(a, t, P).ok, `besteht (${P.spruch.lage}): ${t}`);
  }
  for (const t of ['Vorne ist heute der Wind, hinten die Ruhe.', 'Enttäusch die Rolle heute nicht.']) ok(!ckHas(ckSp(a, t, ckLg('LOCKER', {einheit:{titel:'Grundlage', art:'locker'}})), 'PR-23'), 'außerhalb von CHECK/EVENT kein PR-23: ' + t);
  a.noErrors();
});

test('N4 (PR-22): hängt an Lage VOR, gilt bei R7 und R7p; Zusatzwörter nur in Lage VOR; Fall 19 besteht', async () => {
  const a = await ckApp();
  for (const id of ['R7', 'R7p']) { const vor = ckVor(id);
    for (const t of ['Plan angepasst, die Runde bleibt ruhig.', 'Der Vorschlag ist übernommen.', 'Der Vorschlag ist angenommen, gut so.', 'Heute wurde klug umgeplant.', 'Die Einheit ist getauscht, gut so.', 'Die Einheit ist ersetzt, gut so.', 'Der Tag ist leichter gestellt.'])
      ok(ckHas(ckSp(a, t, vor), 'PR-22'), `PR-22 ${id}: ${t}`);
    for (const t of ['Suggestion accepted, smart move.', 'Session swapped, smart move.', 'Session switched, smart move.', 'Session replaced, smart move.', 'The plan is already lighter.']) ok(ckHas(ckSp(a, t, {...vor, sprache:'en'}), 'PR-22'), `PR-22 en ${id}: ${t}`);
    ok(ckSp(a, 'Der Vorschlag liegt bereit. Annehmen ist kein Rückzieher, sondern Köpfchen.', {...vor, ton:'antreiber'}).ok, id + ': Annehmen als Möglichkeit besteht');
    ok(ckSp(a, 'Der Vorschlag liegt auf dem Lenker, du entscheidest beim Kaffeestopp.', vor).ok, id + ': Kaffeestopp besteht');
  }
  /* außerhalb der Lage VOR keine Sperre, auch nicht für die Zusatzwörter */
  for (const t of ['Der Plan ist angepasst, die Rolle wartet.', 'Die Rolle hat den Regen ersetzt.', 'Die Rolle hat schon übernommen.']) ok(!ckHas(ckSp(a, t), 'PR-22'), 'Lage WETTER, kein PR-22: ' + t);
  a.noErrors();
});

test('N6, F1 (PR-11): Ausbelastung in allen Lagen gesperrt, auch HART ohne ruhig; Kaffee nur in Lage HART, R7p wie ein Vorschlag', async () => {
  const a = await ckApp(), hart = ckLg('HART');
  eq(hart.ruhig, false);
  for (const t of ['Tritt rein, bis die Beine brennen.', 'Heute tut es weh, und das ist gut so.', 'Beiß auf die Zähne und bleib dran.', 'Heute alles geben, dann passt es.', 'Heute muss alles raus.', 'Durchbeissen ist heute die Aufgabe.'])
    for (const P of [hart, ckPr(), ckLg('VERP'), ckLg('ERF', {spruch:ckS('ERF', null, '5 von 6')})]) ok(ckHas(ckSp(a, t, P), 'PR-11'), `PR-11 (${P.spruch.lage}): ${t}`);
  for (const t of ['Smash it today and leave nothing in the legs.', 'Go deep today, the plan allows it.', 'Let the legs scream today.']) ok(ckHas(ckSp(a, t, {...hart, sprache:'en'}), 'PR-11'), 'PR-11 en HART: ' + t);
  /* Gegenproben in Lage HART ohne ruhig: Härte nach Plan bleibt erlaubt */
  for (const t of ['Heute zählt Qualität, dann wird es hart.', 'Sweet Spot steht an. Der Plan hält die Zügel.', 'Jedes Intervall sauber, der Plan führt Regie.', 'Der Wind darf heute ruhig wehen.']) ok(!ckHas(ckSp(a, t, hart), 'PR-11'), 'HART, kein Fehlalarm: ' + t);
  /* F1: Kaffee nur in Lage HART; locker/Plaudertempo an hartem Tag ohne Vorschlag wie bisher, R7p zählt als Vorschlag */
  ok(ckHas(ckSp(a, 'Kaffee gibt es erst nach der Arbeit.', hart), 'PR-11') && ckHas(ckSp(a, 'Coffee comes after the work.', {...hart, sprache:'en'}), 'PR-11'), 'Kaffee in Lage HART gesperrt');
  ok(!ckHas(ckSp(a, 'Der Kaffeestopp findet heute in der Küche statt.'), 'PR-11'), 'Lage WETTER an hartem Tag: Kaffeestopp erlaubt');
  ok(ckHas(ckSp(a, 'Heute ganz locker auf die Rolle.'), 'PR-11') && ckHas(ckSp(a, 'Plaudertempo auf der Rolle reicht.'), 'PR-11'), 'locker/Plaudertempo an hartem Tag ohne Vorschlag');
  const r7p = ckVor('R7p'), r7 = ckVor('R7'); r7p.einheit = r7.einheit = {titel:'Sweet Spot', art:'hart'};
  for (const P of [r7p, r7]) { ok(!ckHas(ckSp(a, 'Locker ist heute auch eine Wahl, du entscheidest.', P), 'PR-11'), P.regel.id + ': locker beim Vorschlag erlaubt');
    ok(ckSp(a, 'Der Vorschlag liegt auf dem Lenker, du entscheidest beim Kaffeestopp.', P).ok, P.regel.id + ': Fall 16 besteht'); }
  a.noErrors();
});

test('F4: „Aktivierung vor dem Event“ (Vortag) hat Lage LOCKER, im festen Spruch und im KI-Paket; der Eventtag bleibt EVENT; Name eines Zwischenevents nie im Netzpaket', async () => {
  const a = await ckApp({kiOn:true, team:'x'}), ohne = `pk.datentage = 160; ${ckF(8, 10, 12)} pk.wetter = null; pk.erfuellung = {letzte28TageProzent:null};`;
  const EVS = /für den du trainiert hast|Heute holst du es ab|Ruhig beginnen, früh verpflegen|Heute ist dein Tag|Vorne im Wind|hinten raus|Heute darfst du ballern|Ernte/;
  for (const ton of ['kumpel', 'antreiber', 'sachlich']) {
    a.$(`S.coach.ton = '${ton}'; S.coach.hist = []; S.plan[3] = D('rec', 'Aktivierung vor dem Event', 30, 50, 60, '90 U/min', 'x', 'y'); save()`);
    const x = JSON.parse(a.$(`(() => { const pk = coPack(); (pk => { ${ohne} })(pk); const r = coRule(pk), cap = {}, rep = coReport(pk, r, {cap}), p = coKiPrep(pk, r); return JSON.stringify({id:r.id, ev:pk._i.evDay, e:pk.einheit, lage:cap.lage, spruch:rep.spruch, p}); })()`));
    eq([x.id, x.ev, x.e.eventTag, x.e.vortag], ['EV', true, true, true], ton + ': der Vortag bleibt für die Regeln ein geschützter Tag');
    eq(x.lage, 'locker', ton + ': fester Spruch mit Lage locker'); ok(x.spruch && !EVS.test(x.spruch), ton + ': kein Eventtag-Spruch am Vortag: ' + x.spruch);
    eq([x.p.paket.spruch.lage, x.p.paket.einheit, x.p.pruef.einheit.art], ['LOCKER', {titel:'Aktivierung vor dem Event', art:'locker'}, 'locker'], ton + ': KI-Paket mit Lage LOCKER');
    ok(ckHas(ckSp(a, 'Morgen Vollgas, heute nur anrollen.', x.p.pruef), 'PR-11'), ton + ': Härte am Vortag gesperrt');
  }
  /* alle Varianten der Lage locker durchlaufen: nie ein Eventtag-Spruch */
  const L = JSON.parse(a.$(`(() => { S.coach.ton = 'kumpel'; S.coach.hist = []; const out = [], wd = ['Mo', 'Di', 'Mi', 'Fr', 'Sa', 'So'];
    for (let k = 0; k < 6; k++) { const pk = coPack(); (pk => { ${ohne} })(pk); const rep = coReport(pk, coRule(pk), {}); out.push(rep.spruch); S.coach.hist.push(wd[k] + ' | EV | Spruch: ' + rep.spruch); } S.coach.hist = []; return JSON.stringify(out); })()`));
  ok(L.every(s => s && !EVS.test(s)), 'sechs Tage in Folge kein Eventtag-Spruch: ' + JSON.stringify(L));
  /* Aktivierung vor einem Zwischenevent trägt dessen Namen: lokal bleibt er, ins Netz geht „dem Event“ */
  for (const [n, soll] of [['Aktivierung vor Geheimrennen Süd', 'Aktivierung vor dem Event'], ['Locker vor Geheimrennen Süd', 'Locker vor dem Event'], ['Mini-Tapering vor Geheimrennen Süd', 'Mini-Tapering vor dem Event'], ['Locker nach Geheimrennen Süd', 'Locker nach dem Event']]) {
    a.$(`S.plan[3] = D('${/^Akt/.test(n) ? 'rec' : 'base'}', ${JSON.stringify(n)}, 40, 50, 65, '90 U/min', 'x', 'y'); save()`);
    const x = ckPrep(a, `pk => { ${ohne} }`), J = JSON.stringify(x.p.paket);
    ok(!/Geheimrennen|Süd/.test(J), n + ': Name nicht im Netzpaket: ' + J); eq([x.p.paket.einheit.titel, x.p.paket.einheit.art, x.p.paket.spruch.lage], [soll, 'locker', 'LOCKER'], n);
    ok(/Geheimrennen Süd/.test(x.p.pruef.einheit.titel), n + ': echter Titel nur im lokalen Prüfpaket');
  }
  a.$("S.lang = 'en'"); await a.w.i18nLoad(); const en = ckPrep(a, `pk => { ${ohne} }`).p.paket; ok(!/Geheimrennen|Süd|dem Event|§/.test(JSON.stringify(en)) && en.spruch.lage === 'LOCKER' && /the event$/.test(en.einheit.titel), 'Englisch: ' + JSON.stringify(en));
  /* Gegenprobe: der Eventtag selbst bleibt Lage EVENT mit Eventtag-Spruch */
  a.$("S.lang = 'de'; S.coach.ton = 'kumpel'; S.coach.hist = []; S.plan[3] = D('long', 'Eventtag: Testrennen Nord', 300, 60, 85, '85–95 U/min', 'x', 'y'); save()");
  const ev = JSON.parse(a.$(`(() => { const pk = coPack(); (pk => { ${ohne} pk.plan.eventInTagen = 0; })(pk); const r = coRule(pk), cap = {}, rep = coReport(pk, r, {cap}), p = coKiPrep(pk, r); return JSON.stringify({v:pk.einheit.vortag, lage:cap.lage, spruch:rep.spruch, kl:p.paket.spruch.lage, art:p.paket.einheit.art}); })()`));
  eq([ev.v, ev.lage, ev.kl, ev.art], [false, 'event', 'EVENT', 'event'], 'Eventtag bleibt EVENT'); ok(EVS.test(ev.spruch), 'Eventtag-Spruch: ' + ev.spruch);
  a.noErrors();
});
