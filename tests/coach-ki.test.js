/* Teil 18c: Coach-Bericht von der KI. Paket v2 (coPackKI), Prüfung PR-1 bis PR-20 (coKiCheck), Teilersatz,
   Ablauf in der Karte mit nachgebautem /api/coach, Einstellungen; Server-Kern lib/coach.mjs mit nachgebautem fetch
   (Anfrage an die KI, refusal, max_tokens, Denk-Block, Zeitlimit) und /api/coach (Herkunft, Team-Code, Größe,
   feste Felder, Grenzen, Budget). Regeln: claude/coach-ki-regeln.md §0–§2, claude/coach-konzept-technik.md §3–§4. */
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

/* Paket v2 von Hand (R9, Deutsch, kumpel) und eine Antwort, die alle Prüfungen besteht */
const ckPk = o => ({v:2, sprache:'de', vorname:'Alex', ton:'kumpel', wochentag:'Do', tagesart:'training',
  regel:{id:'R9', vorschlag:false, statt:null, neu:null, grund:[], wortBudget:[60, 80]},
  insight:{trend:'steigt deutlich', form:'ausgewogen', formZusatz:null, morgen:null, stunden:null, neuling:false, luecke:false},
  plan:{phase:'Aufbau', woche:7, wochenGesamt:16, event:'Radmarathon', eventInTagen:38, startForm:null, erholungswoche:false, tapering:false},
  einheit:{titel:'Sweet Spot', art:'hart', kern:'3 × 12 Minuten knapp unter deiner Schwelle, je 5 Minuten Pause', dauerMin:75, draussen:true},
  morgen:{titel:'Grundlage', dauerMin:90}, kraft:null, wetter:{tempC:4, regenProzent:70, boeen:null, gewitter:false, von:17, bis:19},
  befinden:null, befindenWarum:null, morgenwerte:[], gestern:{verpasst:null, hart:null},
  spruch:{erlaubt:true, lage:'WETTER', anrede:null, erf7:null, datentag:null},
  verlauf:['Mi | Einheit nach Plan | Spruch: Heute darf die Kette rechts liegen, aber nur in den Intervallen.'], ...(o || {})});
const CK_OK = {insight:'Alex, deine Grundfitness ist in den letzten vier Wochen spürbar gewachsen. Deine Form ist ausgewogen, du kannst die Einheit gut angehen. Noch 38 Tage bis zum Radmarathon.',
  einheit:'Heute steht Sweet Spot an: 3 × 12 Minuten knapp unter deiner Schwelle, 75 Minuten insgesamt. Bei 4 Grad und 70 % Regenrisiko ist die Rolle heute die bessere Straße, die Einheit bleibt gleich.',
  spruch:'Die Rolle hat noch nie über Gegenwind geklagt.', teaser:'Morgen: Grundlage, 90 Minuten.'};
const ckChk = (a, ant, pk) => a.w.coKiCheck(ant, pk || ckPk());
const ckHas = (r, c, f) => r.fehler.some(x => x.c === c && (!f || x.f === f));

test('Paket v2: keine Zahlen zu Form, Fitness, TSS, Prozent; ohne _i, Gewicht, Alter, FTP, Ort, Datum, Eventname', async () => {
  const a = await ckApp({kiOn:true, team:'x', hist:['Mi | R9 F3 A:Rakete | Spruch: Wetter egal, Rakete. Die Rolle hat heute geöffnet.', 'Di | OK F2 | Spruch: –']});
  for (const [k, mod] of Object.entries(CK_SC)) {
    const {p} = ckPrep(a, mod); ok(p && p.paket, k + ': Paket'); const P = p.paket, J = JSON.stringify({...P, stil:null});
    eq(P.v, 2); eq(Object.keys(P), ['v', 'sprache', 'vorname', 'ton', 'wochentag', 'tagesart', 'regel', 'insight', 'plan', 'einheit', 'morgen', 'kraft', 'wetter', 'befinden', 'befindenWarum', 'morgenwerte', 'gestern', 'spruch', 'verlauf', 'stil'], k + ': feste Felder');
    ok(!/Testrennen|\d{4}-\d{2}-\d{2}|TSS|FTP|Watt/.test(JSON.stringify(P.stil)), k + ': Stilvorlage ohne Eventname, Datum, Fachwörter');
    const keys = []; (function walk(o){ if (o && typeof o === 'object') Object.entries(o).forEach(([q, v]) => { if (!Array.isArray(o)) keys.push(q); walk(v); }); })(P);
    const bad = keys.filter(q => ['_i', 'fitness', 'fitnessVor28Tagen', 'frische', 'frischeMorgen', 'ermuedung', 'formAmEvent', 'tss', 'lo', 'hi', 'iv', 'letzte28TageProzent', 'erfuellung', 'datentage', 'krankOderVerletzt', 'garmin', 'gewicht', 'weight', 'ftp', 'alter', 'age', 'ort', 'eventDate', 'eventName', 't'].includes(q));
    eq(bad, [], k + ': keine verbotenen Felder'); ok(P.insight.form === null || typeof P.insight.form === 'string', 'Form als Wort');
    ok(!/\b(57|43|39|70|-13|-7|17|231|71)\b/.test(J.replace(/"(tempC|regenProzent|boeen|von|bis|eventInTagen|woche|wochenGesamt|dauerMin)":-?\d+/g, '')), k + ': keine Form-, FTP- oder Gewichtszahlen: ' + J);
    ok(!/Testrennen|\d{4}-\d{2}-\d{2}|%/.test(J), k + ': kein Eventname, Datum, Prozent');
    ok(P.verlauf.every(v => v.length <= 120 && !/\bR\d|F\d|A:/.test(v)), k + ': Verlauf ohne Regel-ID, Formstufe, Anrede-Marke: ' + J);
    ok(['steigt deutlich', 'steigt leicht', 'hält', 'sinkt', 'sinkt gewollt', 'sinkt nach Pause', null].includes(P.insight.trend), 'Trend als Wort');
  }
  const r9 = ckPrep(a, CK_SC.r9).p.paket; eq(r9.regel.id, 'R9'); eq(r9.wetter, {tempC:4, regenProzent:70, boeen:30, gewitter:false, von:17, bis:19}); eq(r9.insight.form, 'ausgewogen'); eq(r9.einheit.kern, '3 × 12 Minuten knapp unter deiner Schwelle, je 5 Minuten Pause'); eq(r9.einheit.titel, 'Sweet Spot');
  eq(r9.verlauf[0], 'Mi | Rolle wegen Wetter | Spruch: Wetter egal, Rakete. Die Rolle hat heute geöffnet.', 'bereinigte Kurzform');
  const r7 = ckPrep(a, CK_SC.r7).p.paket; eq([r7.regel.id, r7.regel.vorschlag, r7.regel.statt, r7.gestern.hart, r7.einheit.kern], ['R7', true, 'Sweet Spot', 'Zusatzfahrt', null], 'R7: Vorschlag, statt, ohne Kern der harten Einheit');
  const rt = ckPrep(a, CK_SC.ruhetag).p.paket; eq([rt.tagesart, rt.regel.id, rt.einheit, rt.morgen, rt.spruch.lage], ['ruhetag', 'RT', null, {titel:'Grundlage Z2', dauerMin:90}, 'RT']);
  /* Pflichtsatz R5a (V-3): kleineres Wortbudget, die App hängt ihn an */
  const r5 = ckPrep(a, `pk => { pk.datentage = 160; ${ckF(-13, -4, 17)} pk.plan.eventInTagen = 38; }`).p; eq(r5.paket.regel.id, 'R5a'); ok(/^Wie fühlst du dich\?/.test(r5.pflicht)); const pw = a.$('coWords')(r5.pflicht); eq(r5.paket.regel.wortBudget, [60 - pw, 80 - pw], 'Wortbudget ohne Pflichtsatz');
  /* Englisch: Paket in Englisch, Aufzählungen bleiben fest */
  a.$("S.lang = 'en'"); await a.w.i18nLoad(); const en = ckPrep(a, CK_SC.r9).p.paket; eq(en.sprache, 'en'); eq(en.plan.event, 'event'); ok(/just below your threshold/.test(en.einheit.kern)); eq(en.insight.form, 'ausgewogen');
  a.noErrors();
});

test('Ruhiger Modus (R0, R1, R2): kein Paket, kein Aufruf, Hinweis „Bericht aus festen Bausteinen“', async () => {
  for (const act of ["feelDay(3, 'sick')", "feelDay(3, 'neck')", "feelDay(3, 'inj')"]) {
    const a = await ckApp({kiOn:true, team:'Rot-Weiss-2027'}), calls = [];
    a.w.fetch = async (u, o) => { calls.push(String(u)); return new Response('{}', {status:200}); };
    a.$(act); eq(a.$('coPackKI()'), null, act + ': kein Paket');
    const t = a.page(null); await a.tick(30); eq(calls.filter(u => u === '/api/coach'), [], act + ': kein Aufruf'); ok(/Bericht aus festen Bausteinen/.test(t), act + ': Hinweis'); a.noErrors();
  }
  const b = await ckApp({kiOn:true, team:'x'});
  { const {id, p} = ckPrep(b, `pk => { pk.datentage = 160; pk._i.yd = {...pk._i.yd, miss:true, missHard:false, sameWeek:true, titel:'Grundlage'}; }`); eq(id, 'R10a'); ok(p && p.paket.regel.id === 'R10a', 'R10a ist kein ruhiger Modus'); }
  for (const mod of [`pk => { pk.datentage = 160; pk._i.gap = {g:9, L:'2026-11-02'}; }`, `pk => { pk.datentage = 160; pk._i.ovl = ['a', 'b']; }`]) { const {id, p} = ckPrep(b, mod); ok(/^R[12]$/.test(id) && p === null, id + ': kein Paket'); }
  b.noErrors();
});

test('Prüfung: gute Antwort besteht; PR-1 Form, PR-2 Länge, PR-3 Sprache', async () => {
  const a = await ckApp(); let r = ckChk(a, CK_OK);
  ok(r.ok && r.voll && !r.fehler.length, 'gute Antwort: ' + JSON.stringify(r.fehler)); ok(ckChk(a, JSON.stringify(CK_OK)).ok, 'auch als JSON-Text');
  for (const bad of [null, 'kein json', [], {insight:'x', einheit:'y', spruch:'z'}, {...CK_OK, extra:'x'}, {...CK_OK, spruch:5}]) { r = ckChk(a, bad); ok(!r.voll && ckHas(r, 'PR-1', '*'), 'PR-1 Aufbau: ' + JSON.stringify(bad)); }
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('gewachsen.', 'gewachsen.\nNeu:')}); ok(!r.voll && ckHas(r, 'PR-1', 'insight'), 'Zeilenumbruch');
  r = ckChk(a, {...CK_OK, insight:'**' + CK_OK.insight}); ok(!r.voll && ckHas(r, 'PR-1', 'insight'), 'Markdown');
  r = ckChk(a, {...CK_OK, spruch:'Die Rolle hat noch nie über Gegenwind geklagt 🚴'}); ok(r.voll && ckHas(r, 'PR-1', 'spruch') && r.fix.spruch === '18b', 'Emoji nur im Spruch: Spruch ersetzen');
  r = ckChk(a, {...CK_OK, einheit:CK_OK.einheit + ' Sonst undefined.'}); ok(ckHas(r, 'PR-1', 'einheit'), 'undefined');
  ok(!ckHas(ckChk(a, {...CK_OK, spruch:'Null Ausreden, nur die Rolle und du.'}), 'PR-1'), 'deutsches „null“ ist kein Fehler');
  r = ckChk(a, {...CK_OK, insight:'Alex, alles gut.'}); ok(!r.voll && ckHas(r, 'PR-2', 'insight'), 'insight zu kurz');
  r = ckChk(a, {...CK_OK, spruch:'Die Rolle hat noch nie über Gegenwind geklagt, und sie wird es auch heute nicht tun, egal wie lange.'}); ok(r.voll && ckHas(r, 'PR-2', 'spruch'), 'Spruch über 15 Wörter');
  r = ckChk(a, {...CK_OK, spruch:'Rolle. Heute. Gleich.'}); ok(ckHas(r, 'PR-2', 'spruch'), 'Spruch mit 3 Sätzen');
  r = ckChk(a, {...CK_OK, teaser:'Morgen: Grundlage, 90 Minuten, ganz ruhig und gleichmäßig, ohne jeden Druck.'}); ok(r.voll && ckHas(r, 'PR-2', 'teaser') && r.fix.teaser === '18b', 'Teaser über 70 Zeichen');
  r = ckChk(a, {...CK_OK, einheit:'Heute Sweet Spot, 75 Minuten auf der Rolle.'}); ok(ckHas(r, 'PR-2', '*'), 'Summe unter 55 Wörtern');
  r = ckChk(a, {insight:'Alex, your base fitness has grown noticeably over the last four weeks. Your form is balanced and the week is fine. 38 days until your sportive.', einheit:'Today is Sweet Spot: 3 × 12 minutes just below your threshold, 75 minutes in total. At 4 degrees and 70 % chance of rain the trainer is the better road today.', spruch:'The trainer has never complained about headwind.', teaser:'Tomorrow: Grundlage, 90 minutes.'});
  ok(!r.voll && ckHas(r, 'PR-3'), 'PR-3: Englisch im deutschen Paket');
  a.noErrors();
});

test('Prüfung: PR-4 Wortlisten (mit Fehlalarmen Rückenwind, Kinderspiel, heart rate), PR-5 KI-Liste mit Titel-Ausnahme', async () => {
  const a = await ckApp(); let r;
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Deine Form', 'Dein Gewicht')}); ok(!r.voll && ckHas(r, 'PR-4', 'insight'), 'Gewicht');
  r = ckChk(a, {...CK_OK, spruch:'Wer müde ist, fährt drinnen.'}); ok(r.voll && ckHas(r, 'PR-4', 'spruch'), 'Spruchliste (VW-2): müde');
  ok(!ckHas(ckChk(a, {...CK_OK, spruch:'Die Rolle hat immer Rückenwind, auch heute.'}), 'PR-4'), 'Rückenwind ist kein Rücken');
  ok(!ckHas(ckChk(a, {...CK_OK, spruch:'Drinnen ist Regen ein Kinderspiel.'}), 'PR-4'), 'Kinderspiel ist keine Kinder');
  ok(ckHas(ckChk(a, {...CK_OK, spruch:'Die Kinder sind froh, du fährst drinnen.'}), 'PR-4', 'spruch'), 'Kinder bleibt verboten');
  const en = ckPk({sprache:'en', regel:{id:'R4a', vorschlag:true, statt:null, neu:null, grund:['Ruhepuls'], wortBudget:[60, 80]}, morgenwerte:['Ruhepuls'], wetter:null, einheit:{titel:'Sweet Spot', art:'hart', kern:'3 × 12 minutes just below your threshold', dauerMin:75, draussen:true}, spruch:{erlaubt:true, lage:'VOR', anrede:null, erf7:null, datentag:null}});
  const enOk = {insight:'Alex, your base fitness has grown noticeably over the last four weeks. Your form is balanced, and the plan is on track. 38 days until your sportive.', einheit:'Today: Sweet Spot, 3 × 12 minutes just below your threshold, 75 minutes in total. Your morning heart rate is above your normal range. That can be a sign. Suggestion: a bit easier today.', spruch:'Smart riders shift down when the plan says so.', teaser:'Tomorrow: Grundlage, 90 minutes.'};
  r = ckChk(a, enOk, en); ok(!ckHas(r, 'PR-4'), 'heart rate mit Ruhepuls ist erlaubt: ' + JSON.stringify(r.fehler));
  r = ckChk(a, enOk, {...en, morgenwerte:['HRV']}); ok(ckHas(r, 'PR-4', 'einheit'), 'heart rate ohne Ruhepuls: Gesundheitsliste');
  for (const [f, w] of [['insight', 'Dein TSS steigt.'], ['einheit', 'Das ist Regel R9.'], ['einheit', 'Stufe F3 passt.'], ['insight', 'Mehr Watt als letzte Woche.'], ['einheit', 'Frag deinen Arzt.']]) { r = ckChk(a, {...CK_OK, [f]:CK_OK[f] + ' ' + w}); ok(ckHas(r, 'PR-5', f), 'PR-5: ' + w); }
  r = ckChk(a, {...CK_OK, spruch:'Kein Strava-Segment heute.'}); ok(r.voll && ckHas(r, 'PR-5', 'spruch'), 'PR-5 nur im Spruch: Teilersatz');
  const tz = ckPk({einheit:{titel:'Tempo Zone 3', art:'hart', kern:'3 × 12 Minuten knapp unter deiner Schwelle', dauerMin:75, draussen:true}});
  ok(!ckHas(ckChk(a, {...CK_OK, einheit:CK_OK.einheit.replace('Sweet Spot', 'Tempo Zone 3')}, tz), 'PR-5'), 'Titel mit „Zone“ ist ausgenommen');
  a.noErrors();
});

test('Prüfung: PR-6 Zahlen und Zahlwörter, PR-7 Einheiten, PR-8 Name, PR-9 Anrede, PR-10 Spruch aus', async () => {
  const a = await ckApp(); let r;
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('spürbar gewachsen', 'um 57 Punkte gewachsen')}); ok(!r.voll && ckHas(r, 'PR-6', 'insight'), 'Formzahl');
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('in den letzten vier Wochen', 'in den letzten sechs Wochen')}); ok(ckHas(r, 'PR-6', 'insight'), 'Zahlwort ohne Wert im Paket');
  ok(!ckHas(ckChk(a, CK_OK), 'PR-6'), '„vier Wochen“ ist eine feste Wendung');
  r = ckChk(a, {...CK_OK, teaser:'Morgen: Grundlage, 45 Minuten.'}); ok(ckHas(r, 'PR-6', 'teaser') && ckHas(r, 'PR-20', 'teaser') && r.voll, 'Teaser mit fremder Zahl');
  r = ckChk(a, {...CK_OK, einheit:CK_OK.einheit.replace('70 % Regenrisiko', '70 Prozent Regenrisiko')}); ok(!ckHas(r, 'PR-7'), '„70 Prozent“ nach regenProzent');
  for (const [alt, neu] of [['70 % Regenrisiko', '75 % Regenrisiko'], ['4 Grad', '75 Grad'], ['die bessere Straße', 'die bessere Straße bis 17 km/h'], ['die Einheit bleibt gleich', 'trink 2 Liter'], ['Bei 4 Grad', 'Bis 75 Uhr bei 4 Grad']]) { r = ckChk(a, {...CK_OK, einheit:CK_OK.einheit.replace(alt, neu)}); ok(ckHas(r, 'PR-7', 'einheit'), 'PR-7: ' + neu); }
  ok(!ckHas(ckChk(a, {...CK_OK, einheit:CK_OK.einheit.replace('Bei 4 Grad', 'Zwischen 17 und 19 Uhr bei 4 Grad')}), 'PR-7'), 'Uhrzeit aus von/bis');
  ok(!ckHas(ckChk(a, {...CK_OK, insight:CK_OK.insight + ' Woche 1 von 24 läuft.'}), 'PR-7'), '„24 läuft“ ist keine Literangabe');
  ok(!ckHas(ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Noch 38 Tage bis zum Radmarathon.', '38 Tage bis zum Radmarathon, die Uhr läuft.')}), 'PR-7'), '„die Uhr läuft“ ist keine Uhrzeit');
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Noch 38 Tage', 'Noch 37 Tage')}); ok(ckHas(r, 'PR-7', 'insight') || ckHas(r, 'PR-6', 'insight'), 'Countdown falsch');
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight + ' Weiter so, Alex.'}); ok(ckHas(r, 'PR-8', 'insight'), 'Name zweimal');
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Alex, deine', 'Deine').replace('Deine Form', 'Alex, deine Form')}); ok(ckHas(r, 'PR-8', 'insight'), 'Name nicht im ersten Satz');
  r = ckChk(a, {...CK_OK, spruch:'Alex, die Rolle hat noch nie geklagt.'}); ok(r.voll && ckHas(r, 'PR-8', 'spruch'), 'Name im Spruch: Teilersatz');
  ok(!ckHas(ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Alex, deine', 'Deine')}, ckPk({vorname:null})), 'PR-8'), 'ohne Vorname keine Prüfung');
  r = ckChk(a, {...CK_OK, spruch:'Die Rolle wartet schon, Rakete.'}); ok(r.voll && ckHas(r, 'PR-9', 'spruch'), 'Anrede ohne Erlaubnis');
  const an = ckPk({spruch:{erlaubt:true, lage:'WETTER', anrede:'Rakete', erf7:null, datentag:null}});
  ok(!ckHas(ckChk(a, {...CK_OK, spruch:'Die Rolle wartet schon, Rakete.'}, an), 'PR-9'), 'erlaubte Anrede im Spruch');
  ok(ckHas(ckChk(a, {...CK_OK, spruch:'Die Rolle wartet, Granate.'}, an), 'PR-9'), 'anderes Anrede-Wort');
  ok(ckHas(ckChk(a, {...CK_OK, spruch:'Rakete, die Rolle wartet, Rakete.'}, an), 'PR-9'), 'Anrede zweimal');
  ok(ckHas(ckChk(a, {...CK_OK, einheit:CK_OK.einheit + ' Los, Rakete.'}, an), 'PR-9', 'einheit'), 'Anrede außerhalb des Spruchs');
  ok(ckHas(ckChk(a, {...CK_OK, spruch:'Die Rolle wartet schon, Rakete.'}, {...an, ton:'sachlich'}), 'PR-9'), 'sachlich nie');
  r = ckChk(a, CK_OK, ckPk({spruch:{erlaubt:false, lage:null, anrede:null, erf7:null, datentag:null}})); ok(r.voll && r.fix.spruch === 'leer', 'PR-10: Spruch aus → leeren');
  r = ckChk(a, {...CK_OK, spruch:''}); ok(r.voll && r.fix.spruch === '18b' && r.codes.includes('PR-10'), 'PR-10: Spruch leer → 18b');
  a.noErrors();
});

test('Prüfung: PR-11 hart/locker, PR-12 Ruhetag, PR-13 Vorschlag, PR-14 Pflichtinhalt', async () => {
  const a = await ckApp(); let r;
  const rt = ckPk({tagesart:'ruhetag', regel:{id:'RT', vorschlag:false, statt:null, neu:null, grund:[], wortBudget:[60, 80]}, einheit:null, wetter:null, spruch:{erlaubt:true, lage:'RT', anrede:null, erf7:null, datentag:null}});
  const rtOk = {insight:'Ruhetag, Alex. Deine Grundfitness ist in den letzten vier Wochen spürbar gewachsen, und die bleibt auch heute. Deine Form ist ausgewogen. Noch 38 Tage bis zum Radmarathon.', einheit:'Heute kein Training, die Anpassung an das Training passiert in der Pause. Leg die Beine hoch und genieß den freien Tag. Morgen wartet Grundlage, 90 Minuten ruhig und gleichmäßig.', spruch:'Das Rad hat heute frei. Du auch, ganz offiziell.', teaser:'Morgen: Grundlage, 90 Minuten.'};
  r = ckChk(a, rtOk, rt); ok(r.ok, 'Ruhetag-Antwort besteht: ' + JSON.stringify(r.fehler));
  r = ckChk(a, {...rtOk, spruch:'Kein Intervall, nicht mal heimlich.'}, rt); ok(r.voll && ckHas(r, 'PR-11', 'spruch'), 'PR-11: Intervall am Ruhetag');
  r = ckChk(a, {...rtOk, einheit:rtOk.einheit + ' Gas geben erst morgen.'}, rt); ok(!r.voll && ckHas(r, 'PR-11', 'einheit'), 'PR-11: Gas geben am Ruhetag');
  r = ckChk(a, {...CK_OK, spruch:'Kaffee gibt es erst nach den Intervallen.'}); ok(ckHas(r, 'PR-11', 'spruch'), 'PR-11: Kaffee im Spruch an hartem Tag ohne Vorschlag');
  r = ckChk(a, {...CK_OK, spruch:'Kein Intervall-Witz am Check-Tag.'}, ckPk({spruch:{erlaubt:true, lage:'CHECK', anrede:null, erf7:null, datentag:null}})); ok(ckHas(r, 'PR-11', 'spruch'), 'PR-11: Intervall bei CHECK');
  r = ckChk(a, {...rtOk, einheit:'Heute keine Einheit. Fahr trotzdem eine kleine Runde, dann Grundlage morgen, 90 Minuten ruhig.'}, rt); ok(ckHas(r, 'PR-12', 'einheit'), 'PR-12: Fahraufforderung');
  ok(!ckHas(ckChk(a, {...rtOk, einheit:'Heute fährst du keine Runde, die Anpassung passiert in der Pause. Morgen wartet Grundlage, 90 Minuten ruhig.'}, rt), 'PR-12'), 'PR-12: verneint ist erlaubt');
  r = ckChk(a, {...CK_OK, einheit:CK_OK.einheit + ' Vorschlag: lieber drinnen.'}); ok(ckHas(r, 'PR-13', 'einheit'), 'PR-13: Vorschlag ohne vorschlag');
  for (const w of ['Draußen ist heute verboten.', 'Die Rolle ist Pflicht.', 'Du musst drinnen fahren.']) { r = ckChk(a, {...CK_OK, einheit:CK_OK.einheit + ' ' + w}); ok(ckHas(r, 'PR-13', 'einheit'), 'PR-13: ' + w); }
  const r7 = ckPk({regel:{id:'R7', vorschlag:true, statt:'Sweet Spot', neu:null, neuDauer:60, grund:['eine Zusatzfahrt'], wortBudget:[60, 80]}, einheit:{titel:'Sweet Spot', art:'hart', kern:null, dauerMin:75, draussen:true}, wetter:null, gestern:{verpasst:null, hart:'Zusatzfahrt'}, spruch:{erlaubt:true, lage:'VOR', anrede:null, erf7:null, datentag:null}});
  const r7ok = {insight:'Alex, deine Grundfitness ist in den letzten vier Wochen spürbar gewachsen. Deine Form ist ausgewogen, der Plan sitzt. Noch 38 Tage bis zum Radmarathon.', einheit:'Gestern war schon eine Zusatzfahrt. Nach intensiver Belastung braucht die Erholung etwa ein bis zwei Tage. Vorschlag: heute 60 Minuten locker statt Sweet Spot, das musst du nicht nachholen.', spruch:'Wer heute klug fährt, fährt morgen stark.', teaser:'Morgen: Grundlage, 90 Minuten.'};
  r = ckChk(a, r7ok, r7); ok(r.ok, 'R7-Antwort besteht: ' + JSON.stringify(r.fehler));
  r = ckChk(a, {...r7ok, einheit:r7ok.einheit.replace('60 Minuten', '75 Minuten')}, r7); ok(ckHas(r, 'PR-14', '*'), 'PR-14: geplante Dauer im Vorschlag (Knopf setzt 60)');
  r = ckChk(a, {...r7ok, spruch:'Heute locker, morgen wieder Druck auf die Pedale.'}, r7); ok(ckHas(r, 'PR-11', 'spruch'), 'PR-11: Härte umschrieben im Vorschlag');
  r = ckChk(a, {...r7ok, einheit:r7ok.einheit.replace('Vorschlag: heute', 'Heute')}, r7); ok(ckHas(r, 'PR-13', 'einheit'), 'PR-13: „Vorschlag:“ fehlt');
  r = ckChk(a, {...r7ok, einheit:r7ok.einheit.replace('locker', 'ruhig')}, r7); ok(!ckHas(r, 'PR-13') && ckHas(r, 'PR-11') === false, 'ohne regel.neu reicht „Vorschlag:“');
  r = ckChk(a, {...r7ok, einheit:r7ok.einheit + ' Kein Intervall heute.'}, r7); ok(ckHas(r, 'PR-11', 'einheit'), 'PR-11: hart bei R7');
  r = ckChk(a, {...CK_OK, einheit:CK_OK.einheit.replace('die Rolle heute die bessere Straße', 'es draußen heute ungemütlich')}); ok(!r.voll && ckHas(r, 'PR-14', '*'), 'PR-14: R9 ohne Rolle/drinnen');
  r = ckChk(a, {...CK_OK, einheit:CK_OK.einheit.replace(', 75 Minuten insgesamt', '')}); ok(ckHas(r, 'PR-14', '*'), 'PR-14: dauerMin fehlt');
  const r3 = ckPk({regel:{id:'R3', vorschlag:true, statt:null, neu:null, grund:[], wortBudget:[60, 80]}, wetter:{tempC:12, regenProzent:40, boeen:72, gewitter:false, von:17, bis:19}, spruch:{erlaubt:true, lage:'WETTER', anrede:null, erf7:null, datentag:null}});
  const r3e = 'Heute Sweet Spot, 75 Minuten. Laut Vorhersage Böen bis 72 km/h zwischen 17 und 19 Uhr. Draußen ist das keine gute Idee. Vorschlag: Rolle oder ein anderer Tag.';
  ok(!ckHas(ckChk(a, {...CK_OK, einheit:r3e, spruch:'Das Wetter hat heute Vorfahrt, dein Training kommt danach.'}, r3), 'PR-14'), 'R3 mit Vorhersage, Böen und Wert');
  ok(ckHas(ckChk(a, {...CK_OK, einheit:r3e.replace('Laut Vorhersage ', 'Heute ')}, r3), 'PR-14'), 'R3 ohne Vorhersage');
  a.noErrors();
});

test('Prüfung: PR-15 Themen, PR-16 Form/Fitness, PR-17 Ursachen, PR-18 Ton, PR-19 Wiederholung, PR-20 Teaser', async () => {
  const a = await ckApp(); let r;
  for (const [f, w, c] of [['insight', 'Du hast gut geschlafen.', 'PR-15'], ['einheit', 'Die Hitze bleibt aus.', 'PR-15'], ['insight', 'Gestern ist die Einheit ausgefallen.', 'PR-15'], ['insight', 'Dein Ruhepuls passt.', 'PR-15']]) { r = ckChk(a, {...CK_OK, [f]:CK_OK[f] + ' ' + w}); ok(ckHas(r, c, f), c + ': ' + w); }
  ok(!ckHas(ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Deine Form ist ausgewogen', 'Die Regeneration läuft')}), 'PR-15'), '„Regeneration“ ist kein Regen');
  ok(ckHas(ckChk(a, CK_OK, ckPk({wetter:{tempC:4, regenProzent:null, boeen:null, gewitter:false, von:17, bis:19}})), 'PR-15'), 'Regen ohne regenProzent');
  ok(ckHas(ckChk(a, CK_OK, ckPk({plan:{phase:'Aufbau', woche:7, wochenGesamt:16, event:null, eventInTagen:null, startForm:null, erholungswoche:false, tapering:false}})), 'PR-15', 'insight'), 'Radmarathon ohne Event');
  r = ckChk(a, CK_OK, ckPk({insight:{trend:null, form:'ausgewogen', formZusatz:null, morgen:null, stunden:null, neuling:false, luecke:false}})); ok(ckHas(r, 'PR-16', 'insight'), 'PR-16: Fitness ohne Trend');
  r = ckChk(a, CK_OK, ckPk({insight:{trend:'steigt leicht', form:'ausgewogen', formZusatz:null, morgen:null, stunden:null, neuling:false, luecke:false}})); ok(!ckHas(r, 'PR-16'), 'PR-16: „spürbar“ bei steigt leicht');
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('spürbar gewachsen', 'deutlich gewachsen')}, ckPk({insight:{trend:'steigt leicht', form:'ausgewogen', formZusatz:null, morgen:null, stunden:null, neuling:false, luecke:false}})); ok(ckHas(r, 'PR-16', 'insight'), 'PR-16: deutlich nur bei steigt deutlich');
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Deine Form ist ausgewogen', 'Du bist frisch')}); ok(ckHas(r, 'PR-16', 'insight'), 'PR-16: frisch bei ausgewogen');
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Deine Form ist ausgewogen', 'Du bist müde')}); ok(ckHas(r, 'PR-16', 'insight'), 'PR-16: müde bei ausgewogen');
  const fr = ckPk({insight:{trend:'steigt deutlich', form:'frisch', formZusatz:null, morgen:null, stunden:null, neuling:false, luecke:false}});
  ok(!ckHas(ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Deine Form ist ausgewogen', 'Du bist frisch')}, fr), 'PR-16'), 'frisch bei form frisch');
  ok(ckHas(ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Deine Form ist ausgewogen', 'Du bist frisch, fahr zusätzlich')}, fr), 'PR-16'), 'FS-4: kein zusätzliches Training');
  r = ckChk(a, {...CK_OK, insight:CK_OK.insight.replace('Deine Form ist ausgewogen,', 'Weil du dranbleibst, ist deine Form ausgewogen,')}); ok(ckHas(r, 'PR-17', 'insight'), 'PR-17: weil im insight');
  ok(!ckHas(ckChk(a, {...CK_OK, einheit:CK_OK.einheit.replace('Bei 4 Grad', 'Wegen 4 Grad')}), 'PR-17'), 'PR-17: wegen im Satz zur Regel (R9)');
  ok(ckHas(ckChk(a, {...CK_OK, spruch:'Drinnen ist es heute schöner!'}, ckPk({ton:'sachlich'})), 'PR-18', 'spruch'), 'PR-18: sachlich ohne !');
  ok(ckHas(ckChk(a, {...CK_OK, spruch:'Drinnen ist es heute schöner!', einheit:CK_OK.einheit + '!'}), 'PR-18', '*'), 'PR-18: höchstens ein !');
  ok(!ckHas(ckChk(a, {...CK_OK, spruch:'Drinnen ist es heute schöner!'}), 'PR-18'), 'ein ! bei kumpel');
  ok(ckHas(ckChk(a, {...CK_OK, einheit:CK_OK.einheit + ' Keine Diskussion.'}, ckPk({ton:'antreiber'})), 'PR-18'), 'PR-18: keine Diskussion bei R9');
  r = ckChk(a, {...CK_OK, spruch:'Heute darf die Kette rechts liegen, aber nur in den Intervallen.'}); ok(r.voll && ckHas(r, 'PR-19', 'spruch') && r.fix.spruch === '18b', 'PR-19: wörtlich aus dem Verlauf');
  r = ckChk(a, {...CK_OK, spruch:'Nur in den Intervallen darf heute die Kette rechts liegen.'}); ok(ckHas(r, 'PR-19', 'spruch'), 'PR-19: umgestellt (Jaccard)');
  r = ckChk(a, {...CK_OK, teaser:'Morgen: Grundlage, Alex, 90 Minuten.'}); ok(ckHas(r, 'PR-20', 'teaser') || ckHas(r, 'PR-8', 'teaser'), 'PR-20: Name im Teaser');
  r = ckChk(a, {...CK_OK, teaser:'Morgen 90 Minuten, ohne Fieber.'}); ok(ckHas(r, 'PR-20', 'teaser'), 'PR-20: Gesundheitswort');
  r = ckChk(a, CK_OK, ckPk({morgen:null})); ok(ckHas(r, 'PR-20', 'teaser') && r.fix.teaser === '18b', 'PR-20: Teaser ohne morgen');
  a.noErrors();
});

test('Teilersatz: Spruch/Teaser aus 18b, Pflichtsatz angehängt, sonst ganzer 18b-Bericht', async () => {
  const a = await ckApp(), rep = {insight:'I', einheit:'E', spruch:'Spruch aus 18b.', teaser:'Morgen: Grundlage, 90 Minuten.'}, M = (ans, pf, pk) => a.w.coKiMerge({rep, pflicht:pf || ''}, ckChk(a, ans, pk));
  eq(M(CK_OK), CK_OK, 'bestanden: unverändert');
  eq(M({...CK_OK, spruch:'Kinder lieben die Rolle.'}).spruch, 'Spruch aus 18b.', 'Spruch ersetzt');
  eq(M({...CK_OK, teaser:'Morgen: Grundlage, Alex, 45 Minuten.'}).teaser, 'Morgen: Grundlage, 90 Minuten.', 'Teaser ersetzt');
  const both = M({...CK_OK, spruch:'Kinder lieben die Rolle.', teaser:'Morgen 45 Minuten.'}); eq([both.insight, both.spruch, both.teaser], [CK_OK.insight, 'Spruch aus 18b.', 'Morgen: Grundlage, 90 Minuten.']);
  eq(M({...CK_OK, insight:'Dein Gewicht sinkt, Alex, und das ist gut für die Berge da draußen.'}), null, 'Fehler im insight: ganzer 18b-Bericht');
  const pk = ckPk({regel:{id:'R9', vorschlag:false, statt:null, neu:null, grund:[], wortBudget:[45, 65]}});
  const m = M({...CK_OK, einheit:'Heute Sweet Spot, 3 × 12 Minuten knapp unter deiner Schwelle, 75 Minuten. Bei 4 Grad ist die Rolle die bessere Straße.'}, 'Wie fühlst du dich? Ein Tipp genügt, und die App passt die Einheit an, falls nötig.', pk);
  ok(m && /Straße\. Wie fühlst du dich\? Ein Tipp genügt/.test(m.einheit), 'Pflichtsatz (V-3) hängt die App an: ' + JSON.stringify(m));
  a.noErrors();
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
const CK_PASS = '({ok:true, voll:true, codes:[], fehler:[], fix:{spruch:null, teaser:null}, a:{insight:"Alex, KI-Einschätzung für heute.", einheit:"KI-Einheit für heute.", spruch:"KI-Spruch.", teaser:"Morgen: KI."}})';
test('Karte: erst 18b, dann KI-Text; Kopfzeilen und Paket; höchstens 2 Aufrufe (Neu formulieren); Fehlercodes gezählt', async () => {
  const a = await ckApp({kiOn:true, team:'Rot-Weiss-2027'}); a.$('coDataDays = () => 160');
  const f = ckFake(a, () => ({status:200, body:{insight:'x', einheit:'y', spruch:'z', teaser:''}}));
  a.$(`coKiCheck = () => ${CK_PASS}`);
  let t = a.page(null); ok(/Dein Coach/.test(t) && !/KI-Einschätzung/.test(t), 'sofort der 18b-Bericht'); ok(!/Bericht aus festen Bausteinen/.test(t), 'während der Anfrage kein Hinweis');
  await a.tick(40); eq(f.n(), 1, 'eine Anfrage'); const q = f.log.find(x => x.u === '/api/coach');
  eq(q.m, 'POST'); eq(q.h['x-coach-team'], 'Rot-Weiss-2027'); ok(/^[A-Za-z0-9_-]{24}$/.test(q.h['x-coach-geraet']), 'Geräte-Kennung'); eq(q.b.v, 2, 'Paket v2'); ok(!('_i' in q.b) && !('form' in q.b), 'ohne _i und Formzahlen');
  t = a.text(); ok(/KI-Einschätzung für heute/.test(t) && /KI-Spruch/.test(t), 'KI-Text ersetzt den Bericht: ' + t); ok(!/Bericht aus festen Bausteinen/.test(t));
  eq(a.$('S.coach.kiTag.n'), 1); ok(/KI-Spruch/.test(a.$('S.coach.hist[S.coach.hist.length - 1]')), 'Verlauf mit dem angezeigten Spruch');
  a.page(null); await a.tick(40); eq(f.n(), 1, 'neu aufbauen: kein zweiter Aufruf');
  a.w.coAlt(); await a.tick(40); eq(f.n(), 2, 'Neu formulieren: zweiter Aufruf'); eq(a.$('S.coach.kiTag.n'), 2);
  a.$('S.coach.alt = null'); a.w.coAlt(); await a.tick(40); eq(f.n(), 2, 'kein dritter Aufruf am Tag');
  /* nächster Tag: wieder erlaubt */
  a.setNow(ckThu + 864e5); a.page(null); await a.tick(40); eq(f.n(), 3, 'neuer Tag: neuer Bericht'); a.noErrors();
  const b2 = await boot({now:ckThu + 864e5, store:a.store()}); ckFake(b2); b2.$('coDataDays = () => 160'); ok(/KI-Einschätzung für heute/.test(b2.page(null)), 'nach Neustart: gespeicherter KI-Text für heute'); b2.noErrors();
  /* Prüfung nicht bestanden: 18b bleibt, Code wird gezählt, kein zweiter Versuch */
  const c = await ckApp({kiOn:true, team:'x'}); c.$('coDataDays = () => 160'); const g = ckFake(c, () => ({status:200, body:{insight:'Dein Gewicht sinkt.', einheit:'x', spruch:'y', teaser:''}}));
  c.page(null); await c.tick(40); eq(g.n(), 1); t = c.text(); ok(/Bericht aus festen Bausteinen/.test(t) && !/Gewicht sinkt/.test(t), 'durchgefallen: 18b mit Hinweis'); ok(c.$('S.coach.kiErr["PR-4"]') >= 1 && c.$('S.coach.kiErr["PR-2"]') >= 1, 'Fehlercodes lokal gezählt: ' + JSON.stringify(c.$('S.coach.kiErr')));
  c.page(null); await c.tick(40); eq(g.n(), 1, 'kein zweiter Versuch');
  c.noErrors();
});

test('Karte: offline, Netzfehler, Budget, Team-Code falsch, KI aus, ohne Team-Code → 18b ohne Fehlermeldung', async () => {
  let a = await ckApp({kiOn:true, team:'x'}); a.$('coDataDays = () => 160'); let f = ckFake(a, () => 'netz');
  let t = a.page(null); await a.tick(40); eq(f.n(), 1); eq(a.$('S.coach.kiTag.n'), 0, 'Netzfehler zählt nicht'); t = a.text(); ok(/Bericht aus festen Bausteinen/.test(t) && !/Fehler|nicht geklappt/.test(t), 'Netzfehler: 18b, nur Hinweis');
  a.page(null); await a.tick(40); eq(f.n(), 1, 'in dieser Sitzung kein neuer Versuch');
  a = await ckApp({kiOn:true, team:'x'}); f = ckFake(a, () => ({status:503, body:{error:'budget'}})); a.page(null); await a.tick(40); eq(f.n(), 1); eq(a.$('S.coach.kiTag.n'), 2, 'Budget erreicht: heute keine Aufrufe mehr'); ok(/Bericht aus festen Bausteinen/.test(a.text()));
  a.w.coAlt(); await a.tick(40); eq(f.n(), 1, 'auch Neu formulieren fragt nicht mehr');
  a = await ckApp({kiOn:true, team:'falsch'}); f = ckFake(a, () => ({status:403, body:{error:'team'}})); a.page(null); await a.tick(40); eq(a.$('S.coach.kiTag.st'), 'team'); ok(!/Team-Code/.test(a.text()), 'Karte ohne Fehlermeldung'); ok(/Der Team-Code stimmt nicht/.test(a.page('set-coach')), 'Hinweis nur in den Einstellungen');
  a = await ckApp({kiOn:true, team:'x'}); f = ckFake(a); Object.defineProperty(a.w.navigator, 'onLine', {configurable:true, get:() => false}); a.page(null); await a.tick(40); eq(f.n(), 0, 'offline: kein Aufruf'); ok(/Bericht aus festen Bausteinen/.test(a.text()));
  a = await ckApp({team:'x'}); f = ckFake(a); t = a.page(null); await a.tick(40); eq(f.n(), 0, 'KI aus: kein Aufruf'); ok(!/Bericht aus festen Bausteinen/.test(t), 'KI aus: kein Hinweis');
  a = await ckApp({kiOn:true}); f = ckFake(a); a.page(null); await a.tick(40); eq(f.n(), 0, 'ohne Team-Code: kein Aufruf'); ok(/Bitte unten den Team-Code eingeben/.test(a.page('set-coach')));
  a = await ckApp({kiOn:true, team:'x', on:false}); f = ckFake(a); a.page(null); await a.tick(40); eq(f.n(), 0, 'Coach aus: kein Aufruf');
  a.noErrors();
});

test('Einstellungen: Schalter #coKiOn mit Erklärung, getrennt von der Push, gemeinsamer Team-Code; 44 pt; Englisch; Hinweis mit Anker', async () => {
  const a = await boot({now:ckThu}); makePlan(a, ckDat); a.$('S.coach = {on:false}; save()');
  let t = a.page('set-coach'), d = a.w.document; ok(/Bericht von der KI/.test(t) && d.getElementById('coKiOn').disabled, 'ohne Coach gesperrt');
  a.w.coSet('on', true); t = a.page('set-coach'); d = a.w.document; const s = d.getElementById('fx-coki'), x = s.textContent;
  ok(!d.getElementById('coKiOn').disabled && !d.getElementById('coKiOn').checked, 'standardmäßig aus');
  ok(/Anthropic/.test(x) && /USA/.test(x) && /Vorname/.test(x) && /etwas müde/.test(x) && /Morgenwerte/.test(x) && /speichert davon nichts/.test(x), 'Erklärung, was das Gerät verlässt');
  ok(/Nicht dabei: Gewicht, Alter/.test(x) && /krank, erkältet, verletzt/.test(x), 'Aufklapper: nicht dabei, ruhiger Modus');
  ok(d.getElementById('fx-copu') && d.getElementById('fx-coki') !== d.getElementById('copuOn').closest('section'), 'getrennt von der Push-Zustimmung');
  ok(d.getElementById('copuTeam') && d.getElementById('copuTeam').closest('#fx-coteam'), 'ein Team-Code-Feld für beide'); eq(d.querySelectorAll('#copuTeam').length, 1);
  a.w.copuTeam('Rot-Weiss-2027'); eq(a.$('S.coach.team'), 'Rot-Weiss-2027', 'gleicher Speicherort S.coach.team');
  const s2 = d.getElementById('fx-coki') || s; ok(a.w.document.querySelector('#fx-coki label').getBoundingClientRect().height >= 44 && a.w.document.querySelector('#fx-coki summary').getBoundingClientRect().height >= 44, '44 pt: ' + s2.id);
  a.w.coKiSet(true); eq(a.$('S.coach.kiOn'), true); ok(a.$('coKiOn()')); eq(a.$('S.coach.push'), undefined, 'Push bleibt unberührt');
  a.w.coKiSet(false); eq(a.$('coKiOn()'), false);
  eq(a.$('DYK_AT.coki'), ['set-coach', 'fx-coki', '#coKiOn']); ok(a.$("DYK.some(x => x[0] === 'coki' && /dykSet\\('settings','coki'\\)/.test(x[3]))"), 'DYK mit Anker');
  a.w.navGo(null); a.w.dykSet('settings', 'coki'); eq(a.$('pg'), 'set-coach'); await a.tick(120); eq(a.w.document.activeElement && a.w.document.activeElement.id, 'coKiOn', 'Anker: Schalter hat den Fokus');
  a.w.__iMiss = new Map(); await a.en(); t = a.page('set-coach'); ok(/Report written by AI/.test(t) && /Let the AI write the report/.test(t) && /Anthropic in the USA/.test(t), 'Englisch');
  eq([...a.w.__iMiss.keys()].filter(k => /KI|Anthropic|Team-Code|Bausteinen|Gesundheit|Nicht dabei|Netlify|Bist du/.test(k)), [], 'keine fehlenden Übersetzungen');
  ok(a.$('WN_DATA[228]').some(x => /Bericht von der KI/.test(x.de) && /written by AI/.test(x.en)), 'Neuigkeiten 228');
  a.noErrors();
});

test('Sicherung und Altdaten: ohne kiOn bleibt die KI aus; Einstellung und Zähler gehören zur Sicherung', async () => {
  const a = await ckApp({team:'x'}); const b = await boot({now:ckThu, store:a.store()}); ckFake(b); eq(b.$('coKiOn()'), false); b.page(null); await b.tick(30); b.noErrors();
  const c = await ckApp({kiOn:true, team:'x', kiErr:{'PR-6':2}}); const raw = JSON.parse(c.store()[c.$('K')]);
  const o = c.w.bkParse(JSON.stringify({app:'relentless', v:4, state:raw, plans:[]})); eq([o.state.coach.kiOn, o.state.coach.kiErr], [true, {'PR-6':2}]);
  c.noErrors();
});

/* ---------- Server-Kern: Aufruf der KI ---------- */
test('lib/coach.mjs: kiPaket behält neuDauer und Stilvorlage', async () => {
  const K = await ckLib('coach'), pk = ckPk(); pk.regel = {...pk.regel, neuDauer:60}; pk.stil = {insight:'Ruhetag, Alex.', einheit:'Heute kein Training.', spruch:'Das Rad hat frei.', extra:'x'};
  const q = K.kiPaket(pk); eq(q.regel.neuDauer, 60, 'neuDauer'); eq(q.stil, {insight:'Ruhetag, Alex.', einheit:'Heute kein Training.', spruch:'Das Rad hat frei.'}, 'stil ohne fremde Felder');
  eq(K.kiPaket(ckPk()).stil, null, 'ohne stil null');
});
const ckResp = (j, status) => new Response(JSON.stringify(j), {status:status || 200});
test('lib/coach.mjs: Anfrage an die KI exakt (Modell, Version, Body ohne thinking/temperature), Antwort, refusal, max_tokens, Denk-Block, Zeitlimit', async () => {
  const K = await ckLib('coach'), {KI_PROMPT} = await ckLib('coach-prompt'), pk = ckPk(); let got = null;
  const ok200 = {stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CK_OK)}], usage:{input_tokens:1900, output_tokens:260}};
  let r = await K.kiAufruf(pk, {key:'sk-test', fetch:async (u, o) => { got = {u, o}; return ckResp(ok200); }});
  eq(got.u, 'https://api.anthropic.com/v1/messages'); eq(got.o.method, 'POST');
  eq(got.o.headers, {'content-type':'application/json', 'x-api-key':'sk-test', 'anthropic-version':'2026-10-21'}, 'Kopfzeilen');
  eq(JSON.parse(got.o.body), {model:'claude-haiku-5-5', max_tokens:8000, system:KI_PROMPT, messages:[{role:'user', content:JSON.stringify(pk)}],
    output_config:{effort:'medium', format:{type:'json_schema', schema:{type:'object', properties:{insight:{type:'string'}, einheit:{type:'string'}, spruch:{type:'string'}, teaser:{type:'string'}}, required:['insight', 'einheit', 'spruch', 'teaser'], additionalProperties:false}}}}, 'Body exakt');
  ok(!/thinking|temperature|top_p|cache_control/.test(got.o.body), 'kein thinking, keine temperature/top_p, kein Caching'); ok(got.o.signal, 'mit Zeitlimit (AbortSignal)');
  eq(r, {ok:true, antwort:CK_OK, tokens:2160}, 'Antwort und Tokens');
  r = await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'thinking', thinking:'…'}, {type:'text', text:JSON.stringify(CK_OK)}]})}); ok(r.ok && r.antwort.spruch === CK_OK.spruch, 'Denk-Block vor dem Text wird übersprungen');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, stop_reason:'refusal'})})).code, 'refusal');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, stop_reason:'max_tokens'})})), {ok:false, code:'max_tokens', tokens:2160}, 'max_tokens zählt aufs Budget');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'text', text:'kein json'}]})})).code, 'format');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({...ok200, content:[{type:'text', text:JSON.stringify({...CK_OK, extra:'x'})}]})})).code, 'format', 'nur die 4 Felder');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({type:'error'}, 429)})).code, 'ki-rate'); eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({}, 529)})).code, 'ki-server'); eq((await K.kiAufruf(pk, {key:'k', fetch:async () => ckResp({}, 400)})).code, 'http');
  eq((await K.kiAufruf(pk, {key:'k', fetch:async () => { throw new TypeError('x'); }})).code, 'netz');
  const slow = (u, o) => new Promise((res, rej) => { o.signal.addEventListener('abort', () => rej(new DOMException('abgebrochen', 'AbortError'))); });
  eq((await K.kiAufruf(pk, {key:'k', frist:30, fetch:slow})).code, 'zeit', 'Zeitlimit');
  eq(K.KI_FRIST, 20e3, 'Zeitlimit 20 s'); eq(K.kiBudget(''), 10e6, 'Standardbudget 10 Mio. Tokens'); eq(K.kiBudget('2500000'), 2500000);
  ok(KI_PROMPT.startsWith('Du bist der Textbaustein des Trainings-Coachs der Rennrad-App Relentless.') && KI_PROMPT.endsWith('Spruch: "The bike has the\n  day off. So do you."') && KI_PROMPT.includes('REGEL (regel.id): Der Satz zur Regel steht in "einheit".'), 'Systemprompt aus §1');
  /* Probeskript schickt denselben Body */
  const py = await (await fetch('../tools/coach-probe.py', {cache:'no-store'})).text();
  eq(JSON.parse(py.match(/SCHEMA = json\.loads\('''(.*)'''\)/)[1]), K.KI_ANTWORT_SCHEMA, 'Probeskript: gleiche Antwortform');
  ok(/coach-prompt\.mjs/.test(py) && /KI_MODELL/.test(py) && /KI_MAX_TOKENS/.test(py) && /'effort': 'medium'/.test(py) && /os\.environ\.get\('ANTHROPIC_API_KEY'/.test(py) && !/print\([^)]*key\b/.test(py), 'Probeskript: Prompt und Werte aus der Funktion, Schlüssel nur aus der Umgebung');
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
test('/api/coach: Herkunft, Team-Code, Einrichtung, Größe, nur feste Felder; Antworten ohne Paketinhalte', async () => {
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
  eq((await ckCall(K, deps, {body:{...ckPk(), regel:{id:'R0k'}}})).s, 400, 'ruhiger Modus wird nicht angenommen');
  eq((await ckCall(K, deps, {body:{...ckPk(), ton:'frech'}})).s, 400, 'unbekannter Ton');
  eq(sent.length, 0, 'bis hier kein KI-Aufruf');
  r = await ckCall(K, deps, {body:{...ckPk(), gewicht:71, ftp:231, _i:{x:1}, ort:'Köln', form:{fitness:57}, einheit:{...ckPk().einheit, tss:82, lo:88}, vorname:'Al<b>ex</b>', verlauf:['a'.repeat(200)]}});
  eq(r, {s:200, j:CK_OK}, 'Antwort nur mit den 4 Feldern');
  const P = JSON.parse(sent[0].messages[0].content), J = JSON.stringify(P);
  ok(!/gewicht|ftp|_i|Köln|fitness"|tss|"lo"/.test(J), 'unbekannte Felder verworfen: ' + J); eq(P.vorname, 'Albexb', 'Vorname gesäubert'); eq(P.verlauf[0].length, 120, 'Texte gekürzt');
  ok(!JSON.stringify(sent[0]).includes('Rot-Weiss-2027') && !JSON.stringify(sent[0]).includes('geraet-'), 'kein Team-Code, keine Kennung an die KI');
  eq([...st.m.entries()], [['tokens-2026-11', JSON.stringify({tokens:1200})]], 'nur ein Zähler je Monat, ohne Personenbezug');
  r = await ckCall(K, {...deps, fetch:async () => ckResp({stop_reason:'refusal', content:[], usage:{input_tokens:900, output_tokens:5}})}); eq(r, {s:502, j:{error:'ki', grund:'refusal'}}, 'KI-Fehler ohne Inhalte');
  eq(JSON.parse(st.m.get('tokens-2026-11')).tokens, 2105, 'auch verbrauchte Tokens bei Fehlern zählen');
  /* Fehler im Speicher → kein Aufruf */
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

test('Fachabnahme: Druck/Ursachen auch bei R5 (nicht R5a), müde nur außerhalb des Spruchs, PR-14 ohne Dauer bei R4b/R6/R7/VL4, Pflichtsatz R3 am Eventtag', async () => {
  const a = await ckApp(), rg = id => ({id, vorschlag:false, statt:null, neu:null, grund:[], wortBudget:[60, 80]});
  const r5 = ckPk({regel:rg('R5'), wetter:null, befinden:'etwas müde', spruch:{erlaubt:true, lage:'LOCKER', anrede:null, erf7:null, datentag:null}});
  const r5ok = {...CK_OK, einheit:'Du hast dich etwas müde eingetragen, der Plan ist schon angepasst: heute ruhig, 75 Minuten insgesamt, ohne Druck und in Ruhe.', spruch:'Ruhig rollen ist heute genau richtig.'};
  ok(ckHas(ckChk(a, {...r5ok, spruch:'Keine Ausreden, nur ruhig rollen.'}, r5), 'PR-4', 'spruch'), 'R5: Druckliste');
  ok(!ckHas(ckChk(a, {...r5ok, spruch:'Keine Ausreden, nur ruhig rollen.'}, {...r5, regel:rg('R5a')}), 'PR-4'), 'R5a: keine Druckliste');
  ok(ckHas(ckChk(a, {...r5ok, insight:r5ok.insight.replace('Deine Form ist ausgewogen,', 'Weil du dranbleibst, ist deine Form ausgewogen,')}, r5), 'PR-17', 'insight'), 'R5: Ursache nur im Satz zur Regel');
  ok(!ckHas(ckChk(a, {...r5ok, einheit:r5ok.einheit.replace('der Plan', 'weil du müde bist, ist der Plan')}, r5), 'PR-17'), 'R5: weil im Satz zur Regel erlaubt');
  ok(!ckHas(ckChk(a, r5ok, r5), 'PR-16'), 'müde in der Einheit bei Befinden erlaubt');
  ok(ckHas(ckChk(a, {...r5ok, spruch:'Müde Beine rollen heute ruhig.'}, r5), 'PR-16', 'spruch'), 'müde im Spruch bleibt gesperrt');
  ok(ckHas(ckChk(a, {...r5ok, einheit:r5ok.einheit.replace(', 75 Minuten insgesamt', '')}, r5), 'PR-14'), 'R5: Dauer bleibt Pflicht');
  const r7 = ckPk({regel:{id:'R7', vorschlag:true, statt:'Sweet Spot', neu:null, neuDauer:60, grund:['eine Zusatzfahrt'], wortBudget:[60, 80]}, einheit:{titel:'Sweet Spot', art:'hart', kern:null, dauerMin:75, draussen:true}, wetter:null, gestern:{verpasst:null, hart:'Zusatzfahrt'}, spruch:{erlaubt:true, lage:'VOR', anrede:null, erf7:null, datentag:null}});
  const r7e = 'Gestern war schon eine Zusatzfahrt. Nach intensiver Belastung braucht die Erholung etwa ein bis zwei Tage. Vorschlag: heute locker statt Sweet Spot, nachholen musst du nichts und du kannst ganz entspannt bleiben.';
  for (const id of ['R7', 'R6', 'R4b', 'VL4']) ok(!ckHas(ckChk(a, {...CK_OK, einheit:r7e, spruch:'Wer heute klug fährt, fährt morgen stark.'}, {...r7, regel:{...r7.regel, id}}), 'PR-14'), id + ': Dauer nicht Pflicht');
  ok(!ckHas(ckChk(a, {...CK_OK, einheit:r7e.replace('locker', '45 Minuten locker')}, {...r7, regel:{...r7.regel, id:'R6', neu:'45 Minuten locker'}}), 'PR-6'), 'Zahl aus regel.neu erlaubt');
  /* R3 am Eventtag: Regel EV ohne Wetter, Pflichtsatz r3ev mit Gewitter */
  const b = await ckApp({kiOn:true, team:'x'});
  const {id, p} = ckPrep(b, `pk => { pk.datentage = 160; pk._i.evDay = true; pk.einheit.eventTag = true; pk.wetter = {tempC:18, tmax:20, gefuehlt:18, regenProzent:60, nass:false, wind:'mäßig', boeen:40, gewitter:true, wxVon:14, wxBis:16, src:'api'}; pk._i.wxOk = true; }`);
  eq(id, 'R3'); eq([p.paket.regel.id, p.paket.wetter, p.paket.regel.vorschlag], ['EV', null, false]); eq(p.pflicht, 'Laut Vorhersage Gewitter. Achte auf die Hinweise des Veranstalters.');
  ok(p.paket.regel.wortBudget[0] === 60 - b.$('coWords')(p.pflicht), 'kleineres Wortbudget');
  a.noErrors(); b.noErrors();
});
