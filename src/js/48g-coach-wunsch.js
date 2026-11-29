/* ---------- F41: Coach versteht Wünsche als Satz (App-Seite) ----------
   Regeln: claude/f41-fachregeln.md. Ein Wunsch darf den Plan nur gleich lassen, verlegen oder entlasten, nie mehr, länger,
   härter. Ablauf: Knopf „Frag den Coach“ auf der Coach-Karte klappt das Feld auf (Entscheidung des Nutzers: Variante b).
   An die KI geht ein Satz nur mit den Schaltern S.coach.kiOn und S.coach.wuKi („Fragen an die KI senden“, Standard aus)
   und dem Team-Code (coWuKi); sonst bietet das Feld nur die lokalen Übungsfolgen (48h) an. Vor dem Senden sucht
   coWuGesund nach Gesundheitswörtern; bei einem Treffer geht nichts raus, die App öffnet die Befindensstufen. Sonst geht
   das Paket w1 (coWuPaket: Wochentag, Wunsch, je Tag der laufenden und nächsten Woche Art, Minuten, Titel ohne Eventnamen,
   erledigt, gesperrt; kein Datum, kein Name, keine Form, kein Befinden) an /api/coach-wunsch. Die KI liefert nur
   {aktion, tag, nach, minuten, grund}. coWuPruef simuliert die Aktion mit den vorhandenen Funktionen und prüft W1 bis W12;
   die App rechnet einen Gegenvorschlag, wenn sie einen findet. Erst „Übernehmen“ ändert den Plan (coWuTake: neu prüfen,
   coRun mit Schnappschuss, Rückgängig über die Leiste). Höchstens 3 Anfragen pro Tag und Gerät.
   Speicher (gehört über S.coach zur Sicherung): S.coach.wuKi (Schalter), S.coach.wu = {d, n (Anfragen heute), acc:[{d, z:[Zieltage], e (Entlastung), h (harte Einheiten weg)}]}.
   Reine Fragen (Abschnitt „Antworten auf Fragen“, F1–F7): Die KI antwortet mit aktion 'antwort' und thema (plan, wissen,
   verpflegung, ablehnen). coWuAntwort prüft den Text mit festen Listen; fällt er durch, steht der Ersatztext da. Bei
   verpflegung zeigt die App immer ihren festen Text aus der Plan-Regel. Eine Antwort ändert nie den Plan, löst kein coRun
   aus und zählt nicht für W11, aber zu den 3 Anfragen pro Tag. */
const CO_WU_IC = '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>';
const CO_WU_IC_ANT = '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'; /* Sprechblase für Antworten */
const CO_WU_N = 3;
const CO_WU_AKT = ['kuerzen', 'tauschen', 'verschieben', 'locker', 'leichter', 'tag_frei', 'reise', 'check_verschieben', 'erholungswoche', 'antwort', 'keine'];
const CO_WU_THEMEN = ['plan', 'wissen', 'verpflegung', 'ablehnen'];
const CO_WU_TAGE = ['keiner', ...CO_WD.map(d => 'diese:' + d), ...CO_WD.map(d => 'naechste:' + d)];
const CO_WU_RUHIG = ['kuerzen', 'locker', 'leichter', 'tag_frei']; /* W9: im ruhigen Modus (R0, VL4, R1, R2) nur diese */
const CO_WU_TAPER = ['kuerzen', 'tauschen', 'locker', 'tag_frei']; /* W7: im Tapering nur A1, A2, A4, A6 und die Reise (A8, nur Formular, eigener Weg) */
const CO_WU_ENTL = ['kuerzen', 'locker', 'leichter', 'tag_frei'];
let coWuSt = {st:'leer', txt:'', open:false};
/* Knopf auf der Karte: Coach an und Plan gestartet (Übungsfolgen gehen ohne KI). Fragen an die KI: zusätzlich beide Schalter und Team-Code. */
const coWuOn = () => { try { return coOn() && !!S.p && !!S.plan && hasStarted(S.p); } catch (e) { elog(e); return false; } };
const coWuKi = () => { try { return coKiOn() && !!(S.coach || {}).wuKi && !!coKiTeam(); } catch (e) { elog(e); return false; } };

/* ---------- Gesundheitswörter (lokal, vor dem Senden) ----------
   Normalform: klein, ä→ae, ö→oe, ü→ue, ß→ss, Satzzeichen und Bindestrich zu Leerzeichen. Einträge mit „=“ zählen nur als
   ganzes Wort, sonst auch im Wortinneren. Zuerst werden die Ausnahmen (Fehlalarme) herausgenommen, dann wird geprüft.
   Reihenfolge der Gruppen nach Dringlichkeit: Warnzeichen, Schmerz/Verletzung, Infekt, sonstige. */
const coWuNorm = s => ' ' + String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[’‘`´]/g, "'")
  .replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
/* Nachträge 29.11.2026 (Fachprüfung F1, F4, F5): Warnzeichen erweitert ('=heart' ohne „heart rate“), medizinische Wörter
   ergänzt (Entscheidung B), Hals- und Gliederschmerzen zählen als Infekt (in schmerz ausgenommen), „temperature“ nur als
   Körpertemperatur („a temperature“, nicht „high temperatures“ beim Wetter), „Krankenhaus“ als sonstiges. */
const CO_WU_GES = [
  {g:'warn', w:['brust', 'herzstolpern', 'herzrasen', 'atemnot', 'ohnmacht', 'ohnmaech', 'schwindel', 'schwindlig', 'kollaps', 'kurzatmig', 'luftnot', 'atemproblem', 'schwarz vor augen', 'herzproblem', 'vorhofflimmern', 'herzrhythmus', '=herz', 'herzschlag', 'herzklopfen',
    'chest', 'palpitation', 'faint', 'dizz', 'lightheaded', 'light headed', 'short of breath', 'out of breath', 'passed out', 'blacked out', 'heart racing', 'irregular heartbeat', '=heart', 'heartbeat'],
    aus:['herzfrequenz', 'herzlich', 'brustwirbel', 'heart rate', 'heartrate'],
    /* „umgekippt“ nur von der Person („ich bin … umgekippt“), nicht „das Wetter ist umgekippt“ */
    rx:[/ (?:ich|bin)(?: [a-z]+){0,3} umgekippt /]},
  {g:'schmerz', w:['schmerz', 'weh tut', 'tut weh', '=weh', 'wehtu', 'verletz', 'zerrung', 'prellung', 'gebrochen', 'bruch', 'sehne', 'entzuend', 'gestuerzt', 'sturz', 'verstaucht', 'knie', 'ruecken', 'achilles', 'huefte', 'schulter', 'nacken', '=taub', 'taubheit', 'kribbel', 'sitzbeschwerden',
    'hexenschuss', 'ischias', 'bandscheib', 'geschwollen', 'schwellung', 'krampf', 'faserriss', 'baenderriss', 'gehirnerschuetterung', 'vom rad gefallen', 'sattelwunde', 'schuerfwunde', '=wunde',
    'pain', 'hurt', 'injur', 'sprain', 'strain', 'tendon', 'crash', 'fell off', 'came off', 'broken', 'knee', 'back pain', 'numb', '=ache', '=aches', '=aching', 'sore', 'cramp', 'swollen', '=torn', 'concussion', 'killing me'],
    aus:['knielinge', 'knieling', 'knieschoner', 'kniebeuge', 'rueckenwind', 'rueckentasche', 'rueckenuebung', 'nackenuebung', 'schulterblick', 'kopfschmerz', 'halsschmerz', 'gliederschmerz', 'sore throat', 'drueck', 'bruecke', 'knee warmer', 'back wheel', 'wind at my back', 'number', 'spain']},
  {g:'infekt', w:['krank', 'fieber', 'erkaelt', 'infekt', 'grippe', 'husten', 'schnupfen', '=hals', 'halsweh', 'halskratzen', 'halsschmerz', 'gliederschmerz', 'magen darm', 'durchfall', 'uebel', 'erbrech', 'schuettelfrost', 'bauchweh', 'corona', 'covid',
    'sick', '=ill', 'fever', '=flu', 'a cold', 'caught a cold', 'my cold', 'cold symptom', 'cough', 'sore throat', 'infection', 'stomach bug', 'diarrh', 'vomit', 'nause', 'a temperature', 'a high temperature', 'unwell', 'not feeling well'],
    aus:['reisefieber', 'lampenfieber', 'rennfieber', 'krankenhaus', "i'll", 'still', 'hill', 'cold weather']},
  {g:'sonst', w:['arzt', 'aerzt', 'physio', 'medikament', 'antibiotik', '=op', 'operation', 'schwanger', 'periode', 'zyklus', 'menstru', 'wechseljahr', 'migraene', 'kopfschmerz', 'kopfweh', 'zahnweh', 'asthma', 'blutdruck', 'diabetes', 'ruhepuls', '=hrv',
    'tablette', 'ibuprofen', 'paracetamol', 'aspirin', 'krankenhaus', 'notaufnahme', 'thrombose', 'allergi', 'zecke',
    'doctor', 'medication', '=meds', 'antibiotic', 'surgery', 'hospital', 'pregnan', 'my period', 'migraine', 'headache', 'thrombosis', 'allerg'],
    aus:['trainingsperiode', 'zyklus der woche', 'kooperation', 'training period']}];
/* Ergebnis {g, w} (Gruppe, gefundenes Wort) oder null. mob (Satz mit Anlasswort für eine Übungsfolge, U2 in 48h): in der
   Gruppe schmerz zählen ruecken, nacken, schulter und huefte nicht, dafür die Stoppwörter CO_WU_MOB_STOP. */
function coWuGesund(txt, mob){
  const n0 = coWuNorm(txt);
  for (const G of CO_WU_GES) {
    const sm = !!mob && G.g === 'schmerz', W = sm ? [...G.w.filter(w => !CO_WU_MOB_FREI.includes(w)), ...CO_WU_MOB_STOP] : G.w;
    const aus = (sm ? [...G.aus, ...CO_WU_MOB_AUS] : G.aus).map(coWuNorm).map(x => x.trim());
    const n = aus.reduce((s, a) => s.split(a).join(' '), n0);
    for (const w0 of W) { const ganz = w0[0] === '=', w = coWuNorm(ganz ? w0.slice(1) : w0).trim(); if (ganz ? n.includes(' ' + w + ' ') : n.includes(w)) return {g:G.g, w}; }
    const RX = [...(G.rx || []), ...(sm ? CO_WU_MOB_RX : [])], rx = RX.find(r => r.test(n)); if (rx) return {g:G.g, w:(n.match(rx) || [''])[0].trim()};
  }
  return null;
}

/* ---------- Paket w1 ---------- */
const coWuArt = x => !x || !(x.m > 0) || x.t === 'rest' ? 'ruhetag' : x.t === 'test' ? 'check' : x.t === 'race' || /^(Eventtag|A-Event|Zwischenevent)/.test(x.n || '') ? 'event' : HARD.includes(x.t) ? 'hart' : x.t === 'long' ? 'lang' : 'locker';
function coWuPh(w){ try { return phases(S.p).find(q => w >= q.from && w <= q.to) || {}; } catch (e) { elog(e); return {}; } }
const coWuTot = () => { try { return phases(S.p).slice(-1)[0].to; } catch (e) { elog(e); return S.wk; } };
/* Laufende und (falls im Plan) nächste Woche: {w, woche, cur, P, off} */
function coWuWochen(){
  const out = [{w:S.wk, woche:'diese', cur:true, P:S.plan, off:{}}];
  if (S.wk + 1 <= coWuTot()) { try { out.push({w:S.wk + 1, woche:'naechste', cur:false, P:genWeek(S.p, S.wk + 1), off:(S.ov && S.ov[S.wk + 1] && S.ov[S.wk + 1].off) || {}}); } catch (e) { elog(e); } }
  return out;
}
const coWuDone = (W, i) => !!W.cur && !!((S.done && S.done[i]) || (S.actual && S.actual[i]));
/* gesperrt: vorbei, gesperrter oder freigenommener Tag, Eventtag, Aktivierung, Rennen, Erholung nach dem Event, Urlaub */
const coWuFix = (W, i) => { const x = W.P[i]; return (W.cur && (i < todayIdx() || !!(S.blocked && S.blocked[i]))) || !!W.off[i] || mvLocked(x) || rzFix(x); };
/* Eventnamen und Vorname verlassen das Gerät nie (auch nicht im Wunsch selbst) */
function coWuOhneNamen(t, L){
  let out = String(t || ''); const wort = L === 'en' ? 'the event' : 'dem Event', vn = String((S.coach && S.coach.name) || '').trim();
  coKiNamen().forEach(n => { out = out.replace(new RegExp('((?:dem|den|das|the)\\s+)?' + coKiRx(n), 'giu'), (m, art) => art ? art + (L === 'en' ? 'event' : 'Event') : wort); });
  if (vn.length >= 2) out = out.replace(new RegExp('(?<![\\p{L}])' + coKiRx(vn) + '(?![\\p{L}])', 'giu'), '');
  return out.replace(/\s+/g, ' ').trim();
}
function coWuTitel(x, L){
  if (!x || !(x.m > 0)) return L === 'en' ? 'Rest day' : 'Ruhetag';
  const e = {t:x.t, titel:x.n}, evW = L === 'en' ? 'event' : 'Event';
  if (coKiEvT(e)) return evW;
  return coWuOhneNamen(coKiNetT(e, coTr(x.n, L) || x.n, L, evW), L).slice(0, 60);
}
function coWuPaket(txt){
  const L = lang() === 'en' ? 'en' : 'de', tage = [];
  coWuWochen().forEach(W => W.P.forEach((x, i) => { tage.push({wd:CO_WD[i], woche:W.woche, art:coWuArt(x), min:Math.max(0, Math.min(600, Math.round(x && x.m > 0 ? x.m : 0))), titel:coWuTitel(x, L), erledigt:coWuDone(W, i), gesperrt:coWuFix(W, i)}); }));
  return {v:'w1', sprache:L, heute:CO_WD[todayIdx()], wunsch:coWuOhneNamen(String(txt || '').trim(), L).slice(0, 140), tage};
}

/* ---------- Prüfung und Simulation (W1 bis W12) ---------- */
/* Form wie kiWuAntwort auf dem Server (sechs Felder; ohne thema, wie vor den Fragen, zählt es als 'plan') */
function coWuForm(a){
  if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
  const k = Object.keys(a).filter(x => x[0] !== '_'), th = 'thema' in a;
  if (k.length !== (th ? 6 : 5) || (th && !CO_WU_THEMEN.includes(a.thema)) || !CO_WU_AKT.includes(a.aktion) || !CO_WU_TAGE.includes(a.tag) || !CO_WU_TAGE.includes(a.nach) || !Number.isInteger(a.minuten) || a.minuten < 0 || a.minuten > 600 || typeof a.grund !== 'string') return null;
  return a;
}
const coWuHart = x => paHard(x) || rzHardT(x); /* W3/W5: Long Ride, Rennen und Fitness-Check zählen als hart */
const coWuH2 = x => !!x && x.m > 0 && (HARD.includes(x.t) || x.t === 'test' || x.t === 'race'); /* W2 (Zahl) und W4 (Abstand 2) */
const coWuMin = P => P.reduce((a, x) => a + (paRide(x) ? x.m : 0), 0);
const coWuDs = (W, i) => W.cur ? dstr(i) : addD(dstr(i), 7);
const coWuTagTxt = (W, i) => DAYS[i] + (W.cur ? '' : ' nächste Woche');
function coWuCalm(){ try { const r = coRule(coPack()); return !!r && (/^R0/.test(r.id) || ['VL4', 'R1', 'R2'].includes(r.id)); } catch (e) { elog(e); return false; } }
/* A- und B-Events (Saisonhöhepunkt und Zwischenevents mit Rang A oder B) */
function coWuEvDates(){ const p = S.p || {}, d = S.d || {}; return [p.goal === 'event' ? p.eventDate : null, ...[...(p.subs || []), ...(d.subs || [])].filter(s => s && (s.prio === 'A' || s.prio === 'B')).map(s => s.date)].filter(Boolean); }
/* Blockierende Grenzen für einen simulierten Wochenplan P gegen den bisherigen B. Ergebnis: Grund (Text) oder ''. */
function coWuGrenz(W, P, B){
  /* W2: Wochenminuten und Zahl harter Einheiten höchstens gleich */
  if (coWuMin(P) > coWuMin(B)) return 'Damit hätte die Woche mehr Trainingszeit als geplant. Der Coach lässt den Plan nur gleich oder entlastet ihn.';
  if (P.filter(coWuH2).length > B.filter(coWuH2).length) return 'Damit hätte die Woche mehr harte Einheiten als geplant.';
  /* W3/W5: keine zwei harten Tage hintereinander, auch über die Wochengrenze */
  const pr = (L, k) => coWuHart(L[k]) && coWuHart(L[k + 1]);
  for (let k = 0; k < 6; k++) if (pr(P, k) && !pr(B, k)) return `${DAYS[k]} und ${DAYS[k + 1]} wären dann zwei harte Tage hintereinander. Das ermüdet mehr, als es bringt.`;
  /* Nachbarwochen: Vorwoche (gespeichert oder neu erzeugt) und nächste Woche, für W3/W5 und W4 */
  let PW = [], NW = [];
  try {
    const p = S.p, tot = coWuTot();
    PW = (W.cur ? (S.prevPlan && S.prevPlan.w === S.wk - 1 ? S.prevPlan.plan : S.wk > 1 ? genWeek(p, S.wk - 1) : null) : S.plan) || [];
    NW = (W.w < tot ? genWeek(p, W.w + 1) : null) || [];
    if (coWuHart(P[0]) && !coWuHart(B[0]) && coWuHart(PW[6])) return `Sonntag der Vorwoche und ${DAYS[0]} wären dann zwei harte Tage hintereinander.`;
    if (coWuHart(P[6]) && !coWuHart(B[6]) && coWuHart(NW[0])) return `${DAYS[6]} und ${DAYS[0]} der nächsten Woche wären dann zwei harte Tage hintereinander.`;
  } catch (e) { elog(e); }
  /* W4: Masters (längere Erholung): keine harten Einheiten im Abstand von 2 Tagen, auch über die Wochengrenze (Fachprüfung F13).
     Reihe: Sa und So der Vorwoche, die Woche, Mo und Di der nächsten Woche. */
  try { if (gapOf(S.p)) {
    const E = L => [PW[5], PW[6], ...L, NW[0], NW[1]], EP = E(P), EB = E(B), p2 = (L, k) => coWuH2(L[k]) && coWuH2(L[k + 2]);
    const nm = k => k < 2 ? `${DAYS[k + 5]} der Vorwoche` : k > 8 ? `${DAYS[k - 9]} der nächsten Woche` : DAYS[k - 2];
    for (let k = 0; k < 9; k++) if (p2(EP, k) && !p2(EB, k)) return `${nm(k)} und ${nm(k + 2)} lägen dann nur zwei Tage auseinander. Bei deinem Erholungsrhythmus braucht es zwischen harten Einheiten mehr Abstand.`;
  } } catch (e) { elog(e); }
  /* W7: in den letzten 2 Tagen vor einem A- oder B-Event keine harte Einheit hinlegen (Long Ride zählt, Fachprüfung F8) */
  const ev = coWuEvDates();
  for (let j = 0; j < 7; j++) { if (!coWuHart(P[j]) || coWuHart(B[j])) continue; const ds = coWuDs(W, j); if (ev.some(e => { const n = ddiff(ds, e); return n >= 1 && n <= 2; })) return `In den zwei Tagen vor deinem Event lege ich keine harte Einheit hin. Am ${DAYS[j]} bleibt es ruhig.`; }
  return '';
}
/* W10 und weitere Hinweise aus paCheck (Wetter, letzter Ruhetag), ohne die harten Paare (die prüft coWuGrenz) */
function coWuHin(W, P, B, j){
  try { return paCheck(P, B, W.cur && j != null ? {day:j, w:W.w} : {w:W.w}).warns.filter(t => !/zwei harte Tage/.test(t)); } catch (e) { elog(e); return []; }
}
/* W11: höchstens ein übernommener Wunsch je Tag und Zieltag; Hinweis bei vielen Entlastungen bzw. gestrichenen harten Einheiten */
function coWuTag(){
  S.coach = S.coach || {}; const d = iso(0), u = S.coach.wu && typeof S.coach.wu === 'object' ? S.coach.wu : {};
  const acc = (Array.isArray(u.acc) ? u.acc : []).filter(a => a && typeof a.d === 'string' && a.d >= iso(-14));
  S.coach.wu = {d, n:u.d === d && u.n > 0 ? u.n : 0, acc};
  return S.coach.wu;
}
function coWuW11(z, entl, hw){
  const T = coWuTag(), d = iso(0), out = {block:'', hin:[]};
  if (T.acc.some(a => a.d === d)) { out.block = 'Heute hast du schon einen Vorschlag des Coachs übernommen. Morgen geht wieder einer.'; return out; }
  if (T.acc.some(a => (a.z || []).some(x => z.includes(x)))) { out.block = 'Für diesen Tag hast du schon einen Vorschlag des Coachs übernommen.'; return out; }
  if (entl && T.acc.filter(a => a.e && a.d > iso(-7)).length >= 2) out.hin.push('Das wäre die dritte Entlastung in sieben Tagen. Passt dein Zeitbudget noch? Sonst hilft eine Erholungswoche.');
  if (hw && T.acc.reduce((s, a) => s + (a.h || 0), 0) + hw >= 2) out.hin.push('Damit fallen in zwei Wochen zwei harte Einheiten weg. Pass dein Zeitbudget an oder plane eine Erholungswoche ein.');
  return out;
}
/* Begründung der KI: feste Wortlisten (wie beim Spruch); fällt sie durch, steht der feste Satz der App da */
const CO_WU_FIX = {kuerzen:'Kürzer, aber mit dem Kern der Einheit.', tauschen:'Die Einheiten tauschen die Tage, die Woche bleibt gleich.', verschieben:'Die Einheit wandert auf einen anderen Tag, die Woche bleibt gleich.',
  locker:'Heute locker statt hart, der Plan läuft danach normal weiter.', leichter:'Etwas leichter, damit du frisch bleibst.', tag_frei:'Der Tag wird frei, die App verlegt die Einheit oder lässt sie entfallen.',
  reise:'Trag deine Reise ein, dann passt die App die Tage unterwegs an.', check_verschieben:'Der Fitness-Check wandert auf einen anderen Tag.', erholungswoche:'Eine Erholungswoche mit etwa einem Drittel weniger Umfang.', keine:'Dafür finde ich keine passende Änderung am Plan.'};
/* beschreibend erlaubt: Namen harter Einheiten und „harte“ bzw. „Härte“ als ganzes Wort (nicht „härter“, Fachprüfung F3) */
const CO_WU_HART_OK = ['intervall', 'interval', 'schwelle', 'threshold', 'vo2', 'sweet spot', '=hart', 'harte', 'härte'];
const CO_WU_HART_DAZU = ['härter', 'härtest', '=harder', '=hardest'];
/* Texte der KI (Begründung eines Vorschlags und Antwort auf eine Frage) gehen durch denselben Filter coWuText.
   Begründung: coWuGrund (ein Satz mehr erlaubt als bei ablehnen); fällt sie durch, steht der feste Satz der App da. */
function coWuGrund(t, erl){ return coWuText(t, {erl}); }
/* ---------- Antworten auf Fragen (F5, eigener Weg neben coWuGrund) ----------
   Listen wie CO_KI_* ('=' ganzes Wort, '*' auch im Wortinneren, sonst Wortanfang). Titel des Pakets nimmt schutz vorher aus. */
const CO_WU_FORM = ['=form', 'deine form', 'formkurve', 'in form', 'fitter', '=fit', 'fortschritt', 'müde', 'erschöpft', 'erholt', 'überlast', 'übertrain', 'überforder', 'zu schwach',
  'your form', 'progress', 'tired', 'fatigue', 'overtrain', 'recovered'];
const CO_WU_TUN = ['ich verschieb', 'ich kürz', 'ich tausch', 'ich änder', 'ich plan', 'ich leg', 'ich mach', 'ich habe', 'ich hab', 'habe ich', 'hab ich', 'wird verschoben', 'wird gekürzt', 'schon verschoben', 'ist angepasst',
  "i'll move", 'i will', "i've", 'i have', 'i moved', 'i changed'];
const CO_WU_SUPP = ['supplement', 'nahrungsergänz', 'kreatin', 'koffein', 'kaffee', '*espresso', '=cola', 'energy drink', 'energydrink', 'energiedrink', 'nitrat', 'rote bete', 'beta-alanin', 'natron', 'bicarbonat', 'magnesium', 'vitamin', '=eisen', 'protein', 'eiweiß',
  'kalorie', 'kcal', 'abnehm', '*diät', 'fasten', 'nüchtern', 'creatine', 'caffeine', 'coffee', 'beetroot', '=iron', 'calorie', '=diet', 'fasted', 'weight loss'];
/* Fachprüfung F3, F9: mehr und länger, Ergebnisversprechen, Druck, Alter, Hitzetraining */
const CO_WU_MEHR = ['=länger', '=longer', 'mehr fahren', 'mehr trainieren', 'ride more', 'train more', 'more training'];
const CO_WU_ERG = ['schneller', 'faster', 'macht dich', 'makes you', 'garantiert', 'guarantee'];
/* Versprechen in Zukunftsform („du wirst … frisch sein“, „you will be fresh“); Zweck-Teilsätze mit „damit“ bzw. „so that“ bleiben erlaubt */
const CO_WU_ZUK = [/(?<![\p{L}])wirst(?![\p{L}])[^,;]*?(?<![\p{L}])frisch/u, /(?<![\p{L}])frisch[^,;]*?(?<![\p{L}])(?:sein|haben) wirst(?![\p{L}])/u, /(?<![\p{L}])(?:will|'ll|you'll)(?![\p{L}])[^,;]*?(?<![\p{L}])fresh/u];
const coWuZuk = low => low.split(/[,;.!?]/).some(k => !/(?<![\p{L}])(?:damit|so that)(?![\p{L}])/u.test(k) && CO_WU_ZUK.some(rx => rx.test(k)));
/* Getränke und Verpflegungsprodukte (Fachprüfung, Nachtrag): „Gel“ nur als Wort oder Wortende eines Produkts, nicht „Regel“, „Kegel“, „angel“ */
const CO_WU_TRINK = ['*radler', '*weizen', 'alkoholfrei', 'non alcoholic', 'non-alcoholic', 'shake', 'schokomilch', 'chocolate milk', 'isoton'];
const CO_WU_GEL = /(?<![\p{L}])(?:energie|energy|koffein|caffeine|sport|kohlenhydrat|carb|iso)?gel(?:s|e|en)?(?![\p{L}])/u;
const CO_WU_SONST = ['unbedingt', 'in deinem alter', 'für dein alter', 'at your age', 'for your age', 'sauna', 'hitzetrain', 'hitzeakklim', 'heat train', 'heat acclim'];
/* Ruhetag nicht kleinreden: CO_KI_RT, dazu „nicht so wichtig“; gilt, wenn Frage oder Text einen Ruhetag nennt (im Text vor dem
   Herausnehmen der Titel gesucht, denn „Ruhetag“ ist auch der Titel freier Tage) */
const CO_WU_RT = ['ruhetag', 'rest day', 'restday', '=pause', '=rest', 'day off', 'freie tag', 'freien tag', 'freier tag'];
const CO_WU_RT_KLEIN = ['nicht so wichtig', 'nicht wichtig', 'not that important', 'not important', '=egal'];
const CO_WU_URL = /\w\.(?:de|com|org|net|io)\b|https?:|www\./i;
/* Begriffe, deren Ziffern keine Zahl sind (PR-6 zählt sonst die 2 in „VO2max“) */
const CO_WU_BEGR = ['VO2max', 'VO2-max', 'VO2 max', 'VO2'];
/* F6 Ersatztext, F3 fester Verpflegungstext (Regel aus 05-plan-generator.js, deckungsgleich mit 46-wissen-ernaehrung.js: über 90 Min. ab der
   ersten Stunde 30–60 g pro Std., über 2,5 Std. bis 90 g pro Std. als Glukose-Fruktose-Mix) */
const CO_WU_ERSATZ = {de:'Darauf kann ich hier keine sichere Antwort geben. Tipp auf eine Einheit im Plan, dort stehen Ziel und Ablauf.',
  en:"I can't give a reliable answer to that here. Tap a session in your plan to see its goal and structure."};
const CO_WU_VERPF = {de:'Bei Fahrten über etwa 90 Minuten ab der ersten Stunde 30–60 g Kohlenhydrate pro Stunde, bei mehr als 2,5 Stunden bis 90 g als Glukose-Fruktose-Mix, regelmäßig trinken. Neues nur im Training testen. Für mehr frag eine Ernährungsfachkraft.',
  en:'On rides longer than about 90 minutes, take 30–60 g of carbohydrates per hour from the first hour, up to 90 g as a glucose–fructose mix on rides over 2.5 hours, and drink regularly. Only try new things in training. For more, ask a nutrition professional.'};
/* Betrifft die Frage einen Ruhetag? (Wort in der Frage oder heute bzw. morgen ist Ruhetag und die Frage nennt den Tag) */
function coWuRtFrage(frage){
  const n = coKiN(frage); if (coKiAny(n, ['ruhetag', 'rest day', '=frei', 'freie tag', 'freien tag', 'freier tag', 'day off', '=pause', '=rest', 'nichts fahren']).length) return true;
  try { const t = todayIdx(), rt = i => { const x = S.plan[i]; return !x || !(x.m > 0) || x.t === 'rest'; };
    return (rt(t) && coKiAny(n, ['=heute', '=today']).length > 0) || (t < 6 && rt(t + 1) && coKiAny(n, ['=morgen', '=tomorrow']).length > 0); } catch (e) { elog(e); return false; }
}
/* Minuten aus dem Paket (laufende und nächste Woche) */
const coWuErl = WS => new Set((WS || coWuWochen()).flatMap(W => W.P.map(x => Math.max(0, Math.min(600, Math.round(x && x.m > 0 ? x.m : 0))))));
/* Prüft einen Text der KI. o: {frage, ablehnen (dann höchstens ein Satz), erl (erlaubte Zahlen; Standard: Minuten aus dem Paket)}.
   Ergebnis: Text oder '' (dann Ersatztext bzw. fester Satz). */
function coWuText(t, o){
  o = o || {}; t = String(t || '').trim();
  if (!t || t.length > 220 || coKiSz(t).length > (o.ablehnen ? 1 : 2) || /[\r\n{}*#_`<>]/.test(t) || /\p{Extended_Pictographic}/u.test(t) || CO_WU_URL.test(t)) return '';
  if (coWuGesund(t)) return '';
  const WS = coWuWochen(), L = lang() === 'en' ? 'en' : 'de';
  const schutz = [...new Set([...WS.flatMap(W => W.P.flatMap(x => [x && x.n, x && coWuTitel(x, L)])), 'Fitness-Check', 'Fitness check', 'Erholungswoche', 'recovery week'].filter(x => x && x.length > 1))].sort((p1, p2) => p2.length - p1.length);
  const oh = coKiOhne(t, schutz), n = coKiN(oh), low = oh.toLowerCase(), vn = String((S.coach && S.coach.name) || '').trim();
  if (coKiAny(n, CO_KI_MEHR).length || CO_KI_MEHR_RX.some(rx => rx.test(low)) || coKiAny(n, CO_KI_AUS).length || coKiAny(n, [...CO_KI_HART.filter(w => !CO_WU_HART_OK.includes(w)), ...CO_WU_HART_DAZU]).length || coKiAny(n, CO_WU_MEHR).length) return '';
  if (coKiAny(n.replace(/gleichgewicht/g, ' '), CO_KI_ESS).length || CO_KI_BIER.test(n) || coKiAny(n, CO_KI_BAN).length || coKiAny(n, ['pflicht', 'verboten', '=musst', '=must']).length || coKiAny(n, CO_WU_SONST).length || coKiAny(n, CO_WU_TRINK).length || CO_WU_GEL.test(n)) return '';
  if (coKiAny(n, CO_KI_GETAN).length || coKiAny(n, CO_KI_ERG).length || coKiAny(n, CO_WU_ERG).length || coWuZuk(low) || coKiAny(n, CO_WU_FORM).length || coKiAny(n, CO_WU_TUN).length || coKiAny(n, CO_WU_SUPP.map(w => w.replace(/-/g, ' '))).length) return '';
  if (((o.frage != null && coWuRtFrage(o.frage)) || coKiAny(coKiN(t), CO_WU_RT).length) && (coKiAny(n, CO_KI_RT).length || coKiAny(n, CO_WU_RT_KLEIN).length)) return '';
  /* Zahlen wie PR-6: nur Minuten aus dem Paket bzw. die von der App gerechneten (Ziffern und Zahlwörter); keine Einheiten hinter einer Zahl */
  const erl = o.erl ? new Set(o.erl) : coWuErl(WS), oz = coKiOhne(oh, CO_WU_BEGR);
  if (coKiZahlen(oz).some(x => !erl.has(x)) || Object.keys(CO_KI_ZW).some(w => n.includes(' ' + w + ' ') && !erl.has(CO_KI_ZW[w]))) return '';
  if (/%/.test(oz) || /\d+(?:[.,]\d+)?\s*(?:g|mg|kg|km|bpm|kcal)(?![\p{L}\d])/u.test(oz.toLowerCase())) return '';
  if (vn.length >= 2 && new RegExp('(?<![\\p{L}])' + coKiRx(vn) + '(?![\\p{L}])', 'iu').test(t)) return '';
  return t;
}
const coWuAntwort = (t, o) => coWuText(t, o);
/* Ergebnis für aktion 'antwort': {ok:false, typ:'antwort', thema, grund (angezeigter Text), quelle 'ki'|'ersatz'|'verpflegung'} */
function coWuAntRes(a, frage){
  const L = lang() === 'en' ? 'en' : 'de', th = CO_WU_THEMEN.includes(a.thema) ? a.thema : 'plan', base = {ok:false, typ:'antwort', aktion:'antwort', thema:th, zeilen:[], hin:[], ant:a};
  if (th === 'verpflegung') return {...base, grund:CO_WU_VERPF[L], quelle:'verpflegung'};
  const t = coWuAntwort(a.grund, {frage, ablehnen:th === 'ablehnen'});
  return t ? {...base, grund:t, quelle:'ki'} : {...base, grund:CO_WU_ERSATZ[L], quelle:'ersatz'};
}
const coWuR5 = m => Math.round(m / 5) * 5;
/* Tag aus der Antwort ('diese:Mi') → {W, i} oder null */
function coWuDay(s, WS){ const m = /^(diese|naechste):(Mo|Di|Mi|Do|Fr|Sa|So)$/.exec(String(s || '')); if (!m) return null; const W = WS.find(x => x.woche === m[1]); return W ? {W, i:CO_WD.indexOf(m[2])} : null; }
/* Änderungszeile als Daten {i, cur, b, p}; der Text entsteht erst bei der Anzeige in der Sprache der App (coWuZl) */
const coWuKurz = x => x && x.m > 0 ? {n:x.n, m:x.m} : {n:'', blocked:!!(x && x.blocked)};
function coWuZl(z){
  if (typeof z === 'string') return `<li>${esc(z)}</li>`;
  const en = lang() === 'en', tag = en ? I_WD[DAYS[z.i]] + (z.cur ? '' : ' next week') : DAYS[z.i] + (z.cur ? '' : ' nächste Woche');
  const ein = x => x.n ? `${en ? trTxt(x.n) : x.n} (${en ? mm(x.m).replace(/ Std\.$/, ' h').replace(/ Min\.$/, ' min') : mm(x.m)})` : x.blocked ? (en ? 'Day off' : 'Tag frei') : (en ? 'Rest day' : 'Ruhetag');
  return `<li data-noi18n>${esc(`${tag}: ${ein(z.b)} → ${ein(z.p)}`)}</li>`;
}
function coWuZeilen(W, P, B){ const out = []; for (let i = 0; i < 7; i++) if (paSig(P[i]) !== paSig(B[i]) || !!P[i].blocked !== !!B[i].blocked) out.push({i, cur:!!W.cur, b:coWuKurz(B[i]), p:coWuKurz(P[i])}); return out; }
/* Prüft eine Antwort {aktion, tag, nach, minuten, grund} (intern auch _easy: Tag, der locker wird) gegen den heutigen Plan.
   Ergebnis {ok, typ:'plan'|'reise'|'keine', aktion, titel, grund, zeilen, hin, ex (Ausführung), sig, ant, gegen?}.
   ok false: nichts ändern, grund sagt warum; gegen ist ein von der App gerechneter, gültiger Gegenvorschlag. */
function coWuPruef(ant0, o){
  o = o || {};
  const a = coWuForm(ant0), no = (grund, x) => ({ok:false, typ:'keine', aktion:a ? a.aktion : 'keine', grund, zeilen:[], hin:[], ant:a, ...(x || {})});
  if (!a) return no('Das habe ich nicht verstanden. Formuliere die Frage bitte anders.');
  if (!S.p || !S.plan) return no('Ohne Plan kann ich nichts ändern.');
  const WS = coWuWochen(), A = a.aktion, t = todayIdx();
  /* Begründung der KI durch denselben Filter wie Antworten (coWuText); erl: von der App gerechnete Minuten (kuerzen) */
  const kiG = erl => coWuGrund(a.grund, erl) || CO_WU_FIX[A];
  if (A === 'keine') return no(coWuGrund(a.grund) || CO_WU_FIX.keine, {ki:true});
  if (A === 'antwort') return coWuAntRes(a, o.frage);
  if (coWuCalm() && !CO_WU_RUHIG.includes(A)) return no('Gerade steht Erholung im Vordergrund. Ich kann eine Einheit nur kürzen, locker oder leichter machen oder den Tag freigeben.');
  const d = coWuDay(a.tag, WS), z = coWuDay(a.nach, WS);
  const okTag = (q, ziel) => { if (!q) return 'Welcher Tag ist gemeint? Nenn ihn bitte in deiner Frage.'; if (q.W.cur && q.i < t) return 'Vergangene Tage ändere ich nicht.'; if (coWuDone(q.W, q.i)) return `Den ${DAYS[q.i]} hast du schon erledigt.`;
    if (coWuFix(q.W, q.i)) return ziel ? `Auf den ${DAYS[q.i]} lege ich nichts: Der Tag ist gesperrt.` : `Den ${DAYS[q.i]} ändere ich nicht: Eventtag, Aktivierung, Rennen und gesperrte Tage bleiben, wie sie sind.`; return ''; };
  const taper = q => coWuPh(q.W.w).key === 'taper';
  const res = (W, P, B, ex, x) => { const w11 = coWuW11(x.ziel, CO_WU_ENTL.includes(A), x.hw || 0); if (w11.block) return no(w11.block);
    const zl = coWuZeilen(W, P, B); if (!zl.length && ex.k !== 'recw') return no('Damit ändert sich am Plan nichts.');
    return {ok:true, typ:'plan', aktion:A, titel:x.titel, grund:x.grund || kiG(x.erl), zeilen:x.zeilen || zl, hin:[...coWuHin(W, P, B, x.j), ...(x.hin || []), ...w11.hin], ex, ant:a, hw:x.hw || 0,
      sig:JSON.stringify([A, ex, S.wk, B.map(paSig), P.map(paSig)])}; };
  const chkGegen = alt => { if (o.ohneGegen) return null; const g = coWuPruef(alt, {ohneGegen:true}); return g.ok ? g : null; };

  if (A === 'reise') {
    const e = okTag(d); if (e) return no(e);
    /* auch im Tapering (Entscheidung des Nutzers, W7): es öffnet nur das Reiseformular, den Plan ändert erst rzAccept */
    return {ok:true, typ:'reise', aktion:A, titel:'Reise eintragen', grund:kiG(), zeilen:[`Ab ${coWuTagTxt(d.W, d.i)}: Formular für deine Reise öffnen. Der Plan ändert sich erst, wenn du die Anpassung annimmst.`], hin:[], ex:{k:'reise', from:coWuDs(d.W, d.i)}, ant:a, sig:JSON.stringify([A, coWuDs(d.W, d.i)])};
  }
  if (A === 'erholungswoche') {
    const W1 = WS[1]; if (!W1) return no('Nach dieser Woche endet dein Plan, eine Erholungswoche passt nicht mehr hinein.');
    if (coWuPh(S.wk).key === 'taper' || coWuPh(W1.w).key === 'taper') return no('Im Tapering ist der Plan schon ruhiger. Eine Erholungswoche passt hier nicht.');
    const p = S.p; let rec = false; try { rec = (p.recW || []).includes(W1.w) || recWk(p, W1.w) || !!coWuPh(W1.w).rec; } catch (e) { elog(e); }
    if (rec) return no('Die nächste Woche ist schon eine Erholungswoche.');
    const w11 = coWuW11([], false, 0); if (w11.block) return no(w11.block);
    return {ok:true, typ:'plan', aktion:A, titel:'Erholungswoche einlegen', grund:kiG(), zeilen:[`Woche ${W1.w} wird eine Erholungswoche mit etwa einem Drittel weniger Umfang. Danach geht der Plan normal weiter.`], hin:w11.hin, ex:{k:'recw', w:W1.w}, ant:a, sig:JSON.stringify([A, W1.w, p.recW || []])};
  }
  const e1 = okTag(d); if (e1) return no(e1);
  const W = d.W, B = W.P, i = d.i, x = B[i];
  if (taper(d) && !CO_WU_TAPER.includes(A)) return no('Im Tapering ändere ich auf Fragen hin nur so: kürzer, locker statt hart, zwei Tage tauschen oder einen Tag freigeben.');
  const nurDiese = 'Das passe ich nur in der laufenden Woche an. Frag in der Woche selbst noch einmal.';
  const ds = coWuDs(W, i);

  if (A === 'kuerzen') {
    if (!W.cur) return no(nurDiese);
    if (!paRide(x)) return no(`Am ${DAYS[i]} ist keine Einheit geplant.`);
    if (x.t === 'test') return no('Den Fitness-Check kürze ich nicht, sonst stimmen deine Trainingsbereiche nicht mehr. Verschieben geht.', {gegen:chkGegen({aktion:'check_verschieben', tag:a.tag, nach:'keiner', minuten:0, grund:''})});
    const X = coWuR5(a.minuten);
    if (!X) return no('Wie viele Minuten hast du? Nenn die Zeit bitte in deiner Frage.');
    if (X < 20) return no('Unter 20 Minuten lohnt sich die Einheit kaum. Ich kann den Tag stattdessen freigeben.', {gegen:chkGegen({aktion:'tag_frei', tag:a.tag, nach:'keiner', minuten:0, grund:''})});
    if (X >= x.m) return no(`„${x.n}“ dauert schon nur ${mm(x.m)}`);
    /* W6: Intervalle erst Ein-/Ausfahren kürzen, dann Wiederholungen (fitIv); unter 25 Min. oder ohne Platz für die Intervalle lockere Grundlage */
    const y = x.iv || (HARD.includes(x.t) && X < 25) ? fitIv({...x, iv:x.iv || {wu:0, reps:1, work:x.m, rest:0, cd:0}}, X) : {...x, m:X, cut:1, st:(x.st || '') + ' Auf die gekürzte Dauer angepasst.'};
    const P = B.map(q => ({...q})); P[i] = {...y, wu:1};
    return res(W, P, B, {k:'cut', i, y:P[i]}, {ziel:[ds], hw:coWuH2(x) && !coWuH2(y) ? 1 : 0, titel:`${DAYS[i]} kürzen`, erl:[x.m, X, P[i].m]});
  }
  if (A === 'locker' || A === 'leichter') {
    if (!W.cur) return no(nurDiese);
    if (!paRide(x)) return no(`Am ${DAYS[i]} ist keine Einheit geplant.`);
    if (x.t === 'test') return no('Den Fitness-Check mache ich nicht leichter, sonst stimmen deine Trainingsbereiche nicht mehr. Verschieben geht.', {gegen:chkGegen({aktion:'check_verschieben', tag:a.tag, nach:'keiner', minuten:0, grund:''})});
    if (A === 'locker') {
      if (!paHard(x)) return no(`„${x.n}“ ist schon eine lockere Einheit.`);
      if (x.adapted) return no(`„${x.n}“ ist schon angepasst.`);
      const P = B.map(q => ({...q})); P[i] = {...D('base', 'Locker statt hart', Math.max(30, Math.min(60, x.m || 60)), 56, 70, '', '', ''), adapted:true}; /* Dauer wie easyDay */
      const g = coWuGrenz(W, P, B); if (g) return no(g);
      return res(W, P, B, {k:'easy', i}, {ziel:[ds], hw:coWuH2(x) ? 1 : 0, titel:`${DAYS[i]} locker statt hart`, j:i});
    }
    const b = x.adapted && x.orig ? x.orig : x, y = feelPlan(b, 'tired');
    const P = B.map(q => ({...q})); P[i] = {...y, adapted:true, orig:b, feel:'tired'};
    if (x.feel === 'tired') return no(`„${x.n}“ ist schon leichter gestellt.`);
    const g = coWuGrenz(W, P, B); if (g) return no(g);
    return res(W, P, B, {k:'feel', i}, {ziel:[ds], hw:coWuH2(x) && !coWuH2(y) ? 1 : 0, titel:`${DAYS[i]} etwas leichter`, j:i});
  }
  if (A === 'tag_frei') {
    if (!W.cur) return no(nurDiese);
    if (!paRide(x)) return no(`Am ${DAYS[i]} ist schon frei.`);
    /* wie blockDay: verlegen auf den nächsten freien Tag (target), sonst entfällt; verletzt das Verlegen eine Grenze (oder im
       ruhigen Modus eine harte Einheit auf heute/morgen, W9), entfällt die Einheit */
    const P = B.map(q => ({...q})), j = x.t === 'com' ? undefined : target(i), mv = P.map(q => ({...q}));
    P[i] = {...REST, n:'Tag gesperrt', blocked:true}; mv[i] = P[i];
    let drop = j === undefined;
    if (!drop) { mv[j] = {...unsplit(x), moved:true, from:i}; if (coWuGrenz(W, mv, B) || (coWuCalm() && coWuHart(x) && j <= t + 1)) drop = true; }
    const Q = drop ? P : mv, g = coWuGrenz(W, Q, B); if (g) return no(g);
    return res(W, Q, B, {k:'block', i, drop}, {ziel:[ds], hw:drop && coWuH2(x) ? 1 : 0, titel:`${DAYS[i]} freigeben`, j:drop ? null : j,
      zeilen:[drop ? `${DAYS[i]}: „${x.n}“ entfällt diese Woche. Nachholen ist nicht nötig.` : `${DAYS[i]}: „${x.n}“ wandert auf ${DAYS[j]}.`]});
  }
  /* tauschen, verschieben (auch Long Ride, A7), check_verschieben */
  if (A === 'check_verschieben' && x.t !== 'test') return no(`Am ${DAYS[i]} steht kein Fitness-Check.`);
  /* ohne Zieltag wählt die App den nächsten Tag, der alle Grenzen einhält (wie beim Gegenvorschlag; kein Dialog mit „Beide an diesem Tag“) */
  if (A === 'check_verschieben' && !z) {
    const C = [0, 1, 2, 3, 4, 5, 6].filter(c => c !== i).sort((p1, p2) => Math.abs(p1 - i) - Math.abs(p2 - i) || p2 - p1);
    for (const c of C) { const gg = coWuPruef({...a, nach:W.woche + ':' + CO_WD[c]}, {ohneGegen:true}); if (gg.ok) return {...gg, ant:a}; }
    return no('Für den Fitness-Check finde ich in dieser Woche keinen Tag, der passt. Er bleibt, wo er ist.');
  }
  if (!z) return no('Auf welchen Tag soll die Einheit? Nenn ihn bitte in deiner Frage.');
  if (z.W !== W) return no('Über die Wochengrenze verschiebe ich nichts. Beide Tage müssen in derselben Woche liegen.');
  const e2 = okTag(z, true); if (e2) return no(e2);
  const j = z.i; if (j === i) return no('Das ist derselbe Tag.');
  if (!paRide(x) && !(A === 'tauschen' && paRide(B[j]))) return no(`Am ${DAYS[i]} ist keine Einheit geplant.`);
  const mode = A === 'tauschen' || paRide(B[j]) ? 'swap' : 'move';
  const sim = ez => { const P = mvSimP(B, i, j, mode); if (ez != null && P[ez] && paHard(P[ez]) && P[ez].t !== 'test') P[ez] = mvEasy(P[ez]); return P; };
  const ez = Number.isInteger(a._easy) ? a._easy : null, P = sim(ez), g = coWuGrenz(W, P, B);
  const hin = []; if (W.cur && paRide(P[j]) && capOf(S.p, j) < P[j].m) hin.push(`Am ${DAYS[j]} hast du sonst nur ${mm(capOf(S.p, j))} eingeplant.`);
  if (g) {
    /* Gegenvorschlag: nächster zulässiger Tag (wie rzApply1), sonst die lockere Variante aus paCheck.easy (mvEasy) */
    let gegen = null;
    if (!o.ohneGegen) {
      if (A !== 'tauschen') { const C = [0, 1, 2, 3, 4, 5, 6].filter(c => c !== i && c !== j).sort((p1, p2) => Math.abs(p1 - j) - Math.abs(p2 - j) || p1 - p2);
        for (const c of C) { const gg = chkGegen({...a, nach:W.woche + ':' + CO_WD[c], grund:''}); if (gg) { gegen = gg; break; } } }
      if (!gegen) { let ez2 = null; try { ez2 = paCheck(P, B, W.cur ? {day:j, w:W.w} : {w:W.w}).easy; } catch (er) { elog(er); }
        if (ez2 != null) gegen = chkGegen({...a, grund:'', _easy:ez2}); }
    }
    return no(g, {gegen});
  }
  const lbl = A === 'check_verschieben' ? 'Fitness-Check' : x.t === 'long' ? 'Long Ride' : 'Einheit';
  return res(W, P, B, {k:'mv', w:W.w, i, j, mode, easy:ez}, {ziel:[ds, coWuDs(W, j)], hw:ez != null ? 1 : 0, j, hin,
    titel:mode === 'swap' ? `${DAYS[Math.min(i, j)]} und ${DAYS[Math.max(i, j)]}${W.cur ? '' : ' nächster Woche'} tauschen` : `${lbl} auf ${DAYS[j]}${W.cur ? '' : ' (nächste Woche)'} legen`, grund:ez != null ? `Damit keine zwei harten Tage aufeinander folgen, wird ${DAYS[ez]} locker.` : mode === 'swap' && A !== 'tauschen' ? coWuGrund(a.grund) || CO_WU_FIX.tauschen : ''});
}

/* ---------- Senden, Übernehmen, Verwerfen ---------- */
async function coWuSend(){
  const st = coWuSt, txt = String(st.txt || '').trim().slice(0, 140);
  if (!txt || st.st === 'sendet' || !coWuOn()) return;
  /* Übungsfolge (48h): Anlasswort erkannt → Gesundheitsprüfung nach U2, dann lokal beantwortet, nichts gesendet */
  let fo = null; try { fo = coFoErk(txt); } catch (e) { elog(e); }
  const g = coWuGesund(txt, !!fo);
  if (g) { coWuSt = {st:'gesund', g:g.g, txt:'', open:true};
    if (g.g === 'schmerz' || g.g === 'infekt') { try { heroTab = 'feel'; } catch (e) { elog(e); } }
    render(); if (g.g === 'schmerz' || g.g === 'infekt') { try { dykFocus(null, '.feelb'); } catch (e) { elog(e); } } return; }
  try { if (coFoSend(txt, fo)) return; } catch (e) { elog(e); }
  /* ohne Schalter „Fragen an die KI senden“ (oder ohne KI-Spruch bzw. Team-Code): nichts senden, kurz erklären */
  if (!coWuKi()) { coWuSt = {st:'ohneKi', frage:txt, txt, open:true}; return render(); }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { coWuSt = {...st, st:'offline', open:true}; return render(); }
  const T = coWuTag(); if (T.n >= CO_WU_N) { coWuSt = {...st, st:'fehler', code:'rate', open:true}; return render(); }
  const dev = copuDev(true); if (!dev) { coWuSt = {...st, st:'fehler', code:'fehler', open:true}; return render(); }
  const paket = coWuPaket(txt); coWuSt = {st:'sendet', txt, open:true}; render();
  let s = 0, j = null;
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(() => { try { if (ctl) ctl.abort(); } catch (e) { elog(e); } }, 30e3);
    try { const r = await fetch('/api/coach-wunsch', {method:'POST', headers:{'content-type':'application/json', 'x-coach-team':coKiTeam(), 'x-coach-geraet':dev.id}, body:JSON.stringify(paket), signal:ctl ? ctl.signal : undefined});
      s = r.status; try { j = await r.json(); } catch (e) { j = null; } }
    finally { clearTimeout(tm); }
  } catch (e) { s = 0; }
  const T2 = coWuTag();
  if (s === 0) { coWuSt = {st:'fehler', code:'netz', txt, open:true}; coKiErr('wu-netz'); }
  else {
    T2.n++;
    if (s === 200) { const res = coWuPruef(j, {frage:txt}); if (!coWuForm(j)) coKiErr('wu-form'); else if (res.ok && res.grund === CO_WU_FIX[res.aktion] && j.grund) coKiErr('wu-grund'); else if (res.quelle === 'ersatz' && res.thema !== 'ablehnen') coKiErr('wu-antwort');
      coWuSt = {st:res.typ === 'antwort' ? 'antwort' : res.ok ? 'vorschlag' : 'keine', res, frage:txt, txt:'', open:true}; }
    else { const e = j && typeof j.error === 'string' ? j.error : ''; coKiErr(e ? 'wu-srv-' + e : 'wu-http-' + s); if (s === 429 || e === 'budget') T2.n = CO_WU_N;
      coWuSt = {st:'fehler', code:['team', 'config', 'budget', 'rate'].includes(e) ? e : 'fehler', txt, open:true}; }
  }
  try { save(); } catch (e) { elog(e); }
  try { if (document.getElementById('fx-cocard')) render(); } catch (e) { elog(e); }
}
/* g: Gegenvorschlag übernehmen. W12: alles neu prüfen; hat sich etwas geändert, ist der Vorschlag nicht mehr aktuell */
function coWuTake(g){
  const old = coWuSt.res && (g ? coWuSt.res.gegen : coWuSt.res); if (!old || !old.ok) return;
  const now = coWuPruef(old.ant);
  if (!now.ok || now.sig !== old.sig) { coWuSt = {st:'alt', txt:'', open:true}; return render(); }
  coWuSt = {st:now.typ === 'plan' ? 'done' : 'leer', txt:'', open:now.typ === 'plan'};
  coWuDo(now);
}
function coWuDo(r){
  const ex = r.ex, why = 'Frage an den Coach: ' + r.titel;
  if (ex.k === 'reise') { try { rzGo(); if (rzOn()) rzNew(ex.from); } catch (e) { elog(e); } return; }
  const ch = coRun(why, () => {
    if (ex.k === 'cut') { S.plan[ex.i] = ex.y; note(`${DAYS[ex.i]} gekürzt`, `Auf deine Frage hin dauert die Einheit jetzt ${mm(ex.y.m)} Nachholen ist nicht nötig, lieber frisch weitertrainieren als Umfang stapeln.`, -1); save(); }
    else if (ex.k === 'mv') { mvAsk = {i:ex.i, j:ex.j, w:ex.w, mode:ex.mode, easy:ex.easy}; mvDo(ex.easy != null); }
    else if (ex.k === 'easy') easyDay(ex.i);
    else if (ex.k === 'feel') feelDay(ex.i, 'tired');
    else if (ex.k === 'block') { blockDay(ex.i, ex.drop); save(); }
    else if (ex.k === 'recw') addRecW();
  });
  if (ch) { const T = coWuTag(), zl = r.ex.k === 'mv' ? [coWuDs({cur:r.ex.w === S.wk}, r.ex.i), coWuDs({cur:r.ex.w === S.wk}, r.ex.j)] : r.ex.i != null ? [dstr(r.ex.i)] : [];
    T.acc = [...T.acc, {d:iso(0), z:zl, e:CO_WU_ENTL.includes(r.aktion) ? 1 : 0, h:r.hw || 0}].slice(-20); }
  else coWuSt = {st:'keine', res:{ok:false, grund:'Damit ändert sich am Plan nichts.'}, txt:'', open:true};
  try { save(); } catch (e) { elog(e); }
  render();
}
/* neu: „Neue Frage“ lässt das Feld offen und setzt den Cursor hinein; „Verwerfen“ und „Schließen“ klappen es zu */
function coWuDrop(neu){ coWuSt = {st:'leer', txt:'', open:!!neu}; if (neu) coWuAuf(); else render(); }
function coWuFeel(lv){ coWuSt = {st:'leer', txt:'', open:false}; try { feelDay(todayIdx(), lv); } catch (e) { elog(e); render(); } }
/* Warnzeichen (Fachprüfung F10): Ruhetag wie „Schmerzen oder verletzt“ (Folgetage bleiben, der Coach fragt nach), aber mit
   eigenem Text: erst nach ärztlicher Abklärung wieder trainieren (nicht „wenn der Alltag schmerzfrei geht“) */
const CO_WU_WARN_ST = 'Heute kein Training und keine Übungen. Bei Brustschmerz, ungewöhnlicher Atemnot, Herzstolpern, Herzrasen, Schwindel oder Ohnmacht erst nach ärztlicher Abklärung wieder trainieren.';
function coWuWarnRuhe(){
  coWuSt = {st:'leer', txt:'', open:false}; const i = todayIdx();
  try { feelDay(i, 'inj'); const x = S.plan[i];
    if (x && x.feel === 'inj') { S.plan[i] = {...x, n:'Ruhetag (Warnzeichen)', st:CO_WU_WARN_ST};
      const l = (S.log || []).find(q => q && q.user && q.d === i); if (l) l.text = 'Heute ist Ruhetag. Trainiere erst nach ärztlicher Abklärung wieder. Du kannst das jederzeit mit „Originaleinheit wiederherstellen“ zurücknehmen.'; }
    save(); } catch (e) { elog(e); }
  render();
}
/* Sprung zum Schalter „Fragen an die KI senden“ (bzw. zum KI-Spruch, solange der aus ist) */
function coWuZumSchalter(){ coWuSt = {st:'leer', txt:'', open:false}; dykSet('settings', coKiOn() ? 'cowuki' : 'coki'); }
function coWuAuf(){ coWuSt = {...coWuSt, open:true}; render(); setTimeout(() => { try { const el = document.getElementById('coWuIn'); if (el) el.focus(); } catch (e) { elog(e); } }, 0); }

/* ---------- Oberfläche auf der Coach-Karte ---------- */
const CO_WU_ERR = {rate:'Für heute sind keine Fragen mehr frei. Morgen geht es wieder.', budget:'Der Coach kann gerade keine Fragen annehmen. Versuch es später noch einmal.',
  team:'Der Team-Code stimmt nicht. Du kannst ihn in den Einstellungen unter „Persönlicher Coach“ ändern.', config:'Der Dienst ist noch nicht eingerichtet.', netz:'Das hat gerade nicht geklappt. Versuch es später noch einmal.', fehler:'Das hat gerade nicht geklappt. Versuch es später noch einmal.'};
function coWuBox(inner, warn){ return `<div class="mt-3 p-3" style="background:var(--tint);border:1px solid ${warn ? '#d9a400' : 'var(--line)'}">${inner}</div>`; }
const coWuB = (fn, l, main) => `<button class="${main ? 'btn' : 'ghost'} !w-auto !px-3 text-sm" style="min-height:44px" onclick="${fn}">${l}</button>`;
const coWuP = (t, st) => `<p class="mt-1 text-sm"${st ? ` style="${st}"` : ''}>${esc(t)}</p>`;
function coWuVor(r, g){
  const hin = (r.hin || []).map(h => `<p class="mt-2 flex gap-2 text-sm">${ic('warn', 18, 'margin-top:2px;color:#9a6a00')}<span>${esc(h)}</span></p>`).join('');
  return `<p class="text-sm font-semibold"><span>${g ? 'Stattdessen:' : 'Vorschlag:'}</span> <span>${esc(r.titel)}</span></p><ul class="mt-1 list-disc space-y-0.5 pl-5 text-sm">${r.zeilen.map(coWuZl).join('')}</ul>${coWuP(r.grund, 'color:var(--mute)')}${hin}
    <div class="mt-3 flex flex-wrap gap-2">${coWuB(`coWuTake(${g ? 1 : 0})`, r.typ === 'reise' ? 'Reise eintragen' : 'Übernehmen', true)}${coWuB('coWuDrop()', 'Verwerfen', false)}</div>`;
}
/* Antwort auf eine Frage: ruhige Box ohne Vorschlag, nur „Neue Frage“. Frage und Antwort stehen schon in der Sprache der App. */
function coWuAntBox(st){
  const r = st.res, q = String(st.frage || '').trim();
  return coWuBox(`${q ? `<p class="text-xs" style="color:var(--mute)" data-noi18n>${lang() === 'en' ? `“${esc(q)}”` : `„${esc(q)}“`}</p>` : ''}<p class="${q ? 'mt-1 ' : ''}flex gap-2 text-sm" role="status"><span aria-hidden="true" style="display:flex;margin-top:2px;color:var(--teal)">${svgI(CO_WU_IC_ANT, 18)}</span><span data-noi18n>${esc(r.grund)}</span></p><div class="mt-3">${coWuB('coWuDrop(1)', 'Neue Frage', false)}</div>`);
}
function coWuUi(){
  if (!coWuOn()) return '';
  const st = coWuSt, T = coWuTag(), ki = coWuKi(), rest = Math.max(0, CO_WU_N - T.n), busy = st.st === 'sendet';
  const head = `<div class="flex items-center gap-2"><span aria-hidden="true" style="color:var(--teal);display:flex">${svgI(CO_WU_IC, 18)}</span><label for="coWuIn" class="min-w-0 flex-1 text-sm font-semibold">Frag den Coach</label>${busy ? '' : `<button style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;background:none;border:0;color:var(--mute)" aria-label="Feld schließen" onclick="coWuDrop()">${icX()}</button>`}</div>`;
  /* Variante b (Entscheidung des Nutzers): zu ist nur der Knopf sichtbar */
  if (!st.open) return `<div class="mt-3" id="fx-cowu" style="border-top:1px solid var(--line);padding-top:8px"><button id="coWuBtn" class="ghost !w-auto !px-3 text-sm" style="min-height:44px;display:inline-flex;flex-direction:row;align-items:center;gap:8px;white-space:nowrap" aria-expanded="false" onclick="coWuAuf()"><span aria-hidden="true" style="display:flex;color:var(--teal)">${svgI(CO_WU_IC, 18)}</span><span>Frag den Coach</span></button></div>`;
  const feld = `<div class="mt-2 flex gap-2"><input id="coWuIn" class="inp min-w-0 flex-1" style="min-height:44px" maxlength="140" autocomplete="off" placeholder="${ki ? 'z. B. Morgen nur 45 Minuten?' : 'z. B. Nacken verspannt'}" value="${esc(st.txt || '')}" ${busy ? 'disabled' : ''} oninput="coWuSt.txt=this.value" onkeydown="if(event.key==='Enter'){event.preventDefault();coWuSt.txt=this.value;coWuSend()}">
    <button class="btn !w-auto !px-3" style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center" aria-label="An den Coach senden" ${busy ? 'disabled' : ''} onclick="coWuSt.txt=document.getElementById('coWuIn').value;coWuSend()">${svgI(CO_WU_IC, 20)}</button></div>`;
  let body = '';
  if (busy) body = `<p class="mt-2 text-sm" role="status" style="color:var(--mute)">Der Coach prüft deine Frage …</p>`;
  else if (st.st === 'vorschlag' && st.res) body = coWuBox(coWuVor(st.res));
  else if (st.st === 'keine' && st.res) body = coWuBox(`<p class="text-sm font-semibold">Das ändere ich so nicht</p>${coWuP(st.res.grund)}${st.res.gegen ? '' : `<div class="mt-3">${coWuB('coWuDrop(1)', 'Neue Frage', false)}</div>`}`) + (st.res.gegen ? coWuBox(coWuVor(st.res.gegen, true)) : '');
  else if (st.st === 'antwort' && st.res) body = coWuAntBox(st);
  else if (st.st === 'folge' || st.st === 'foSperre' || st.st === 'foBereich') body = coFoUi(st);
  else if (st.st === 'alt') body = `<p class="mt-2 text-sm" role="status" style="color:#9a6a00">Der Vorschlag ist nicht mehr aktuell. Dein Plan hat sich inzwischen geändert.</p>`;
  else if (st.st === 'done') body = `<p class="mt-2 text-sm" role="status" style="color:var(--ok)">Übernommen. Mit „Rückgängig“ oben holst du den vorigen Stand zurück.</p>`;
  else if (st.st === 'offline') body = `<p class="mt-2 text-sm" role="status" style="color:#9a6a00">Du bist offline. Fragen an den Coach gehen nur mit Internet, dein Plan bleibt, wie er ist.</p>`;
  else if (st.st === 'ohneKi') body = coWuBox(`<p class="text-sm" role="status">${coKiOn() ? 'Fragen zum Plan beantwortet die KI. Dafür schalte in den Einstellungen unter „Persönlicher Coach“ den Schalter „Fragen an die KI senden“ ein.' : 'Fragen zum Plan beantwortet die KI. Dafür schalte in den Einstellungen unter „Persönlicher Coach“ zuerst den Spruch von der KI und dann „Fragen an die KI senden“ ein.'}${coKiTeam() ? '' : ' Du brauchst auch den Team-Code deines Teams.'} Dein Satz wurde nicht gesendet.</p>${coWuP('Übungsfolgen gehen auch ohne KI, etwa mit „Nacken verspannt“ oder „Hüfte steif“.', 'color:var(--mute)')}<div class="mt-3 flex flex-wrap gap-2">${coWuB('coWuZumSchalter()', 'Zum Schalter', true)}${coWuB('coWuDrop(1)', 'Neue Frage', false)}</div>`);
  else if (st.st === 'fehler') body = `<p class="mt-2 text-sm" role="status" style="color:#9a6a00">${esc(CO_WU_ERR[st.code] || CO_WU_ERR.fehler)}</p>`;
  else if (st.st === 'gesund') {
    const G = {schmerz:['Bei Schmerzen oder Verletzungen plant der Coach nicht auf Fragen hin um. Dein Satz wurde nicht gesendet. Trag es bei „Wie geht es dir heute?“ ein, passend ist „Schmerzen oder verletzt“.', coWuB("coWuFeel('inj')", 'Schmerzen oder verletzt eintragen', true)],
      infekt:['Bei Krankheit plant der Coach nicht auf Fragen hin um. Dein Satz wurde nicht gesendet. Trag es bei „Wie geht es dir heute?“ ein, passend ist „Krank“ oder „Leicht erkältet“.', coWuB("coWuFeel('sick')", 'Krank eintragen', true) + coWuB("coWuFeel('neck')", 'Leicht erkältet eintragen', false)],
      warn:[HLTH_T[2] + ' Dein Satz wurde nicht gesendet.', coWuB('coWuWarnRuhe()', 'Heute Ruhetag', true)],
      sonst:['Zu Gesundheitsthemen gibt der Coach hier keine Auskunft, und dein Satz wurde nicht gesendet. Am Plan ändert sich nichts.', '']}[st.g] || ['', ''];
    body = coWuBox(`<p class="flex gap-2 text-sm">${ic('warn', 18, 'margin-top:2px;color:#9a6a00')}<span>${esc(G[0])}</span></p><div class="mt-3 flex flex-wrap gap-2">${G[1]}${coWuB('coWuDrop()', 'Schließen', false)}</div>`, true);
  }
  const fuss = !(st.st === 'leer' || st.st === 'done' || st.st === 'fehler' || st.st === 'offline' || st.st === 'alt') ? ''
    : ki ? `<p class="mt-1 text-xs" style="color:var(--mute)">Frag zu deinem Plan oder lass ihn anpassen, du entscheidest. Gesundheitliches bitte über „Wie geht es dir heute?“, das geht nicht an die KI. ${rest ? `Heute noch ${rest} ${rest === 1 ? 'Frage' : 'Fragen'}.` : 'Für heute sind keine Fragen mehr frei.'}</p>`
    : `<p class="mt-1 text-xs" style="color:var(--mute)">Frag nach einer Übungsfolge, etwa bei verspanntem Nacken. Fragen zum Plan gehen erst an die KI, wenn du das in den Einstellungen einschaltest.</p>`;
  return `<div class="mt-3" id="fx-cowu" style="border-top:1px solid var(--line);padding-top:12px">${head}${feld}${fuss}${body}</div>`;
}
/* ---------- Einstellungen: Schalter „Fragen an die KI senden“ (Standard aus), unter dem KI-Spruch ---------- */
function coWuKiSet(v){ S.coach = S.coach || {}; S.coach.wuKi = !!v; if (!v && coWuSt.st === 'ohneKi') coWuSt = {st:'leer', txt:'', open:false}; save(); render(); }
function coWuSec(){
  const c = S.coach || {}, ko = coKiOn(), on = ko && !!c.wuKi;
  const x = s => `<p class="mt-1 text-xs" style="color:var(--mute)">${s}</p>`;
  return `<section class="panel mt-3 p-4" id="fx-cowuki"><div class="flex items-center gap-2"><span aria-hidden="true" style="color:var(--teal);display:flex">${svgI(CO_WU_IC_ANT, 22)}</span><p class="min-w-0 flex-1 font-semibold">Fragen an die KI</p></div>
    <p class="mt-1 text-sm" style="color:var(--mute)">Mit „Frag den Coach“ auf Heute fragst du zu deinem Plan oder bittest um eine Änderung, etwa „Morgen nur 45 Minuten?“. Die KI schlägt vor, die App prüft jeden Vorschlag, und den Plan ändert erst dein Tipp auf „Übernehmen“. Übungsfolgen bei Verspannung kommen aus der App und gehen auch ohne diesen Schalter.</p>
    <p class="mt-2 text-sm">Dafür gehen höchstens dreimal am Tag dein Satz und die Tage dieser und der nächsten Woche an Netlify und Anthropic in den USA. Der Server der App speichert davon nichts.</p>
    <label class="mt-3 flex items-center gap-3 font-semibold" style="min-height:44px${ko ? '' : ';opacity:.55'}"><input id="coWuKiOn" type="checkbox" style="width:22px;height:22px" ${on ? 'checked' : ''} ${ko ? '' : 'disabled'} onchange="coWuKiSet(this.checked)"> Fragen an die KI senden</label>
    ${ko ? '' : '<p class="text-sm" style="color:var(--mute)">Zuerst oben den Spruch von der KI einschalten.</p>'}${on && !coKiTeam() ? '<p class="mt-2 text-sm" role="status" style="color:#9a6a00">Bitte oben den Team-Code eingeben.</p>' : ''}
    <details class="mt-3"><summary class="text-sm font-semibold" style="min-height:44px;display:flex;align-items:center;gap:6px;cursor:pointer;list-style:none"><span>Was verlässt dabei das Gerät?</span><span aria-hidden="true" style="display:flex;color:var(--mute)">${svgI('<path d="M7 10l5 5 5-5"/>', 16)}</span></summary>
      ${x('Nur wenn du das einschaltest und auf Senden tippst: die Sprache, der heutige Wochentag, dein Satz (höchstens 140 Zeichen, ohne deinen Vornamen und ohne Namen deiner Events) und für jeden Tag dieser und der nächsten Woche Art, Minuten und Titel der Einheit sowie ob er erledigt oder gesperrt ist.')}
      ${x('Nicht dabei: Datum, dein Name, Form und Fitness, Befinden und andere Gesundheitsangaben, FTP und Leistungswerte, Ort, Fahrtdateien. Nennt dein Satz Schmerzen, Krankheit oder ein anderes Gesundheitsthema, geht er nicht raus. Übungsfolgen bleiben ganz im Gerät.')}
      ${x('Kopfzeilen, Speicherung und Monatszähler wie beim Spruch von der KI: Der Server der App reicht das Paket nur weiter und speichert es nicht. Ausschalten beendet das sofort.')}</details></section>`;
}
DYK_AT.cowuki = ['set-coach', 'fx-cowuki', '#coWuKiOn'];
/* Hinweis „Wusstest du schon?“: zur Startseite, „Frag den Coach“ aufgeklappt und der Cursor im Feld (sonst auf dem Knopf) */
function dykCoWu(){ coWuSt = {st:'leer', txt:'', open:true}; navGo(null); dykFocus('fx-cowu', ['#coWuIn', '#coWuBtn']); }
DYK_FN.dykCoWu = () => dykCoWu();

/* Aufruf aus coCard (48d): Fehler hier lassen die Karte stehen */
function coWuKarte(){ try { return coWuUi(); } catch (e) { elog(e); return ''; } }
WN_IC.cowu = CO_WU_IC;
