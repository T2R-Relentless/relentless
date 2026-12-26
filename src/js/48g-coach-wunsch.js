/* ---------- F41: Coach versteht Wünsche als Satz (App-Seite) ----------
   Regeln: claude/f41-fachregeln.md. Ein Wunsch darf den Plan gleich lassen, verlegen oder entlasten, nie härter und nie mehr
   harte Einheiten; mehr Zeit in Zone 2 nur innerhalb von V1 bis V6 (verlaengern, zusatz), nach Zustimmung. Ablauf: Knopf „Frag den Coach“ auf der Coach-Karte klappt das Feld auf (Entscheidung des Nutzers: Variante b).
   „Frag den Coach“ gibt es nur mit Pro-Code und eingeschaltetem Coach, ohne eigenen Schalter (Entscheidung des Nutzers, 29.11.2026)
   und dem Pro-Code (coWuKi); sonst bietet das Feld nur die lokalen Übungsfolgen (48h) an. Vor dem Senden sucht
   coWuGesund nach Gesundheitswörtern; bei einem Treffer geht nichts raus, die App öffnet die Befindensstufen. Sonst geht
   das Paket w1 (coWuPaket: Wochentag, Wunsch, je Tag der laufenden und nächsten Woche Art, Minuten, Titel ohne Eventnamen,
   erledigt, gesperrt; kein Datum, kein Name, keine Form, kein Befinden) an /api/coach-wunsch. Die KI liefert nur
   {aktion, tag, nach, minuten, grund}. coWuPruef simuliert die Aktion mit den vorhandenen Funktionen und prüft W1 bis W12;
   die App rechnet einen Gegenvorschlag, wenn sie einen findet. Erst „Übernehmen“ ändert den Plan (coWuTake: neu prüfen,
   coRun mit Schnappschuss, Rückgängig über die Leiste). Höchstens CO_WU_N beantwortete Fragen je Kalenderwoche und Gerät.
   Speicher (gehört über S.coach zur Sicherung): S.coach.wu = {d, w (Montag der Woche), n (Fragen der Woche), acc:[{d, z:[Zieltage], e (Entlastung), h (harte Einheiten weg)}]}.
   Reine Fragen (Abschnitt „Antworten auf Fragen“, F1–F7): Die KI antwortet mit aktion 'antwort' und thema (plan, wissen,
   verpflegung, ablehnen). coWuAntwort prüft den Text mit festen Listen; fällt er durch, steht der Ersatztext da. Bei
   verpflegung zeigt die App immer ihren festen Text aus der Plan-Regel. Eine Antwort ändert nie den Plan, löst kein coRun
   aus und zählt nicht für W11, aber zu den Fragen der Woche.
   Korrektur 30.11.2026 (Fachregeln P1–P9): nicht_pendeln, doch_pendeln und tag_wieder rechnen mit denselben Teilen wie die
   Wochenansicht (wkComNeu, wkFreiNeu). Im Paket heißen Pendeltage art pendeln und selbst gesperrte Tage art frei (gesperrt
   false; Eventtag, Urlaub und Vergangenheit bleiben gesperrt). Eine Rücknahme (doch_pendeln, tag_wieder) zählt nicht für
   W11 und nimmt den W11-Eintrag des Tages zurück; gestrichene harte Einheiten zählen weiter, solange die Einheit nicht
   wieder im Plan steht (Eintrag mit r:1 ohne Zieltag und ohne Entlastung). W2 vergleicht mit dem Plan ohne die eigene
   Änderung (held bzw. orig), W3 bis W9 mit dem aktuellen Plan.
   F44 (Fachregeln R1–R16, 30.11.2026): Paket w3; Rückfrage statt Raten (coWuRf, coWuWahl); zwei Zähler (n verwertbare
   Antworten, r alle Anfragen); W11 nur noch für Umbauten (R1, R2), Entlastungen frei und nur leichter vom aktuellen Stand (R3),
   verlegte Einheit wandert nicht noch einmal (R4), Hinweise R6, nach Krankmeldung nichts Hartes bis Kranktag + 2 und kein
   Check vor Kranktag + 7 (R8), Rücknahme eines Umbaus frei (R12), kein Rückgängig über die Leiste nach Befinden (R13).
   F53: Paket w4 (wie w3, die Antwort darf funktion enthalten); Verweis auf eine App-Funktion und lokale Themen in 48l.
   F54: Mit der erweiterten Zustimmung (S.coach.fitOk.v 2) Paket w5 (coW5Paket in 48m): Verlauf, Vorjahresvergleich, Fahrt, Gedächtnis,
   neue Themen, Antwort aus Kern und „Mehr“, bis zu 6 Nachfragen je Faden. Ohne diese Zustimmung bleibt alles wie mit w4.
   F54 Teil 2 (Version 242): Das Paket kündigt mit akt2:true die Planänderungen an (woche_umbau, termin_verschieben, ziel_aendern,
   erholung_schieben, Tausch über die Wochengrenze; dazu events ohne Namen und Datum). Prüfen, Rechnen und Ausführen in 48n. */
const CO_WU_IC = '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>';
const CO_WU_IC_ANT = '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'; /* Sprechblase für Antworten */
const CO_WU_N = 100; /* 100 beantwortete Fragen je Kalenderwoche ab Montag, kein Tageslimit (Entscheidung des Nutzers, 23.12.2026; vorher 8 je Tag), gleich KI_WU_N auf dem Server */
/* F44: CO_WU_N zählt nur verwertbare Antworten (nicht: nicht verstanden, Ersatztext, Fehler, Netz, verworfene Rückfrage);
   CO_WU_R zählt alle Anfragen der Woche (S.coach.wu.r), gleich der harten Grenze KI_WU_MAXN am Server. Meldet der Server 429 oder
   ein volles Budget, zeigt die App nur die Meldung; die Zähler bleiben, damit sie nicht über den Wochen- oder Monatswechsel sperrt. */
const CO_WU_R = 200;
const CO_WU_TXT = 300; /* F65: höchste Länge des Satzes (gleich KI_WU_MAX am Server; vorher 140, gesprochene Sätze sind länger) */
const CO_WU_AKT = ['kuerzen', 'tauschen', 'verschieben', 'locker', 'leichter', 'tag_frei', 'reise', 'check_verschieben', 'erholungswoche', 'verlaengern', 'zusatz', 'nicht_pendeln', 'doch_pendeln', 'tag_wieder', 'rueckfrage', 'antwort', 'keine',
  'woche_umbau', 'termin_verschieben', 'ziel_aendern', 'erholung_schieben']; /* F54 Teil 2: nur mit akt2 im Paket */
/* F44, Fachregel R1: Umbauten teilen sich ein Kontingent von 1 je Tag (alte acc-Einträge ohne Aktion zählen als Umbau);
   Entlastungen und Rücknahmen sind frei, die Reise zählt nicht. */
const CO_WU_UMBAU = ['tauschen', 'verschieben', 'check_verschieben', 'erholungswoche', 'verlaengern', 'zusatz', 'woche_umbau', 'termin_verschieben', 'erholung_schieben'];
/* Kandidaten einer Rückfrage (R14): nur Plan-Aktionen; Reihenfolge = kleinste Änderung zuerst (bei gleicher Zahl geänderter Tage) */
const CO_WU_RF_RANG = ['leichter', 'locker', 'kuerzen', 'nicht_pendeln', 'doch_pendeln', 'tag_wieder', 'tag_frei', 'tauschen', 'verschieben', 'check_verschieben', 'verlaengern', 'zusatz', 'reise', 'erholungswoche'];
/* Wunsch nach mehr (V1–V12, Trainingswissenschaftler 29.11.2026): Zahlen an einer Stelle */
const CO_WU_V = {
  plus:60,        /* V2: Grundlage/locker höchstens 60 Min. dazu */
  lrAnteil:.75,   /* V2: höchstens 75 % des Long Rides der Woche */
  lockerMax:240,  /* V2: lockere Fahrt höchstens 4 Std. */
  lrProz:.15, lrPlus:30, lr28:30, lrMax:360, /* V3: Long Ride +15 %, höchstens +30, ≤ längste Fahrt der letzten 28 Tage + 30, ≤ 6 Std. */
  woche:1.1,      /* V4: Wochenminuten höchstens 110 % des Plans */
  vorHart:30,     /* V5: Tag vor hartem Tag, Long Ride oder Fitness-Check höchstens +30 */
  evTage:2,       /* V5: 2 Tage vor A/B-Event nicht */
  masters:.75,    /* V5: Masters, Zuschläge aus V2/V3 × 0,75 */
  zus:60, zusMasters:45, zusVor:45, zusMin:20, ruhetage:1, /* V6: Zusatzfahrt Z1–2, Woche behält ≥ 1 vollen Ruhetag (E2) */
  kSperr:3, kBis:7, kPlus:30, kMax:90 /* V7: nach Krankheit erst ab K+3, bis K+7 höchstens +30 und 90 Min. */
};
const CO_WU_THEMEN = ['plan', 'wissen', 'verpflegung', 'ablehnen', 'fitness']; /* F43: fitness, Fragen zur eigenen Fitness (Steckbrief) */
const CO_WU_TAGE = ['keiner', ...CO_WD.map(d => 'diese:' + d), ...CO_WD.map(d => 'naechste:' + d)];
const CO_WU_RUHIG = ['kuerzen', 'locker', 'leichter', 'tag_frei', 'nicht_pendeln', 'doch_pendeln', 'tag_wieder']; /* W9: im ruhigen Modus (R0, VL4, R1, R2) nur diese; tag_wieder nur ohne harte Einheit (P5) */
const CO_WU_TAPER = ['kuerzen', 'tauschen', 'locker', 'tag_frei', 'nicht_pendeln', 'doch_pendeln', 'tag_wieder']; /* W7: im Tapering nur A1, A2, A4, A6, Pendeln aus/an, tag_wieder (unter P4) und die Reise (A8, nur Formular, eigener Weg) */
const CO_WU_RUECK = ['doch_pendeln', 'tag_wieder']; /* P1: Rücknahmen zählen nicht für W11 */
const CO_WU_ENTL = ['kuerzen', 'locker', 'leichter', 'tag_frei'];
let coWuSt = {st:'leer', txt:'', open:false};
/* ---------- F43: Nachfragen ----------
   Ein Faden hat höchstens 3 Fragen (erste + CO_WU_NF Nachfragen). Er liegt nur im Speicher (coWuSt.faden: frühere Runden
   {f (Satz), res (Ergebnis)}, coWuSt.fd: Tag des Fadens), nie in S, und endet bei Übernehmen, Verwerfen, Schließen,
   „Neue Frage“, Tageswechsel und Neuladen. Das Paket bekommt dazu verlauf (coWuVerlauf): je frühere Runde der Satz ohne
   Namen, die Aktion der Antwort und der angezeigte Text ohne Namen und ohne Gesundheitswörter. Jede Nachfrage zählt zu
   den CO_WU_N Fragen der Woche und läuft wie jede Frage durch coWuGesund, coWuOhneNamen und coWuPruef bzw. coWuText.
   Während der Prüfung einer Antwort mit Verlauf gilt coWuNach: knappe Nachfragen („und kürzer?“) prüfen die Erkennung
   über den Fragetext zusammen mit der vorigen Frage, und Zahlen aus den früheren Antworten bleiben erlaubt (keine anderen). */
const CO_WU_NF = 2, CO_WU_VL_MAX = 2048; /* höchstens 2 frühere Runden; Größe des Verlaufs in Bytes (gleich KI_WU_VL_MAX) */
let coWuNach = null, coWuPakRein = false;
/* Knopf auf der Karte nur mit Coach an, Pro-Code und gestartetem Plan (Entscheidung des Nutzers: ohne Pro-Code gibt es „Frag den Coach“ nicht, auch keine Übungsfolgen) */
const coWuOn = () => { try { return coKiOn() && !!S.p && !!S.plan && hasStarted(S.p); } catch (e) { elog(e); return false; } };
const coWuKi = () => coKiOn(); /* S.coach.wuKi aus früheren Ständen zählt nicht */

/* ---------- Gesundheitswörter (lokal, vor dem Senden) ----------
   Normalform: klein, ä→ae, ö→oe, ü→ue, ß→ss, Satzzeichen und Bindestrich zu Leerzeichen. Einträge mit „=“ zählen nur als
   ganzes Wort, sonst auch im Wortinneren. Zuerst werden die Ausnahmen (Fehlalarme) herausgenommen, dann wird geprüft.
   Reihenfolge der Gruppen nach Dringlichkeit: Warnzeichen, Schmerz/Verletzung, Infekt, sonstige. */
const coWuNorm = s => ' ' + String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[’‘`´]/g, "'")
  .replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
/* Nachträge 29.11.2026 (Fachprüfung F1, F4, F5): Warnzeichen erweitert ('=heart' ohne „heart rate“), medizinische Wörter
   ergänzt (Entscheidung B), Hals- und Gliederschmerzen zählen als Infekt (in schmerz ausgenommen), „temperature“ nur als
   Körpertemperatur („a temperature“, nicht „high temperatures“ beim Wetter), „Krankenhaus“ als sonstiges. */
/* F65, Fachregel B6 (Fachabnahme): eindeutige Wörter für eine Kopfverletzung, gelten überall (auch Notizen und KI-Texte).
   Lücken nicht hinnehmbar: Kopf gestoßen, Schädel, Platzwunde am Kopf, Kopfschmerzen nach einem Sturz. */
const CO_WU_KOPF_W = ['kopf aufgeschlagen', 'kopf angeschlagen', 'kopf gestossen', 'kopf angestossen', 'kopfverletz', 'schaedel', 'bewusstlos', 'gehirnerschuetterung',
  'concussion', 'head injur', 'injured my head', 'hit my head', 'banged my head', 'bumped my head', 'knocked my head', 'hit his head', 'hit her head', 'unconscious'];
const CO_WU_KOPF_RX = [/ kopf(?: [a-z]+){0,4} (?:an)?(?:gestossen|aufgeschlagen|angeschlagen|geknallt|geprallt) /, / platzwunde(?: [a-z]+){0,3} (?:kopf|stirn) /,
  / (?:kopf|stirn) platzwunde /, / (?:hit|banged|bumped|smacked|knocked) (?:my|the) head /, / head (?:wound|cut|knock) /,
  /^(?=.*(?:kopfschmerz|kopfweh|headache|kopf tut(?: [a-z]+){0,2} weh|kopf schmerzt|tut(?: [a-z]+){0,2} kopf weh|head hurts|head is hurting))(?=.*(?: sturz|gestuerzt|hingefallen|umgefallen|vom rad gefallen|gefallen bin|bin gefallen|crash| fell |fall off|came off)).*$/];
const CO_WU_GES = [
  {g:'warn', w:['brust', 'herzstolpern', 'herzrasen', 'atemnot', 'ohnmacht', 'ohnmaech', 'schwindel', 'schwindlig', 'kollaps', 'kurzatmig', 'luftnot', 'atemproblem', 'schwarz vor augen', 'herzproblem', 'vorhofflimmern', 'herzrhythmus', '=herz', 'herzschlag', 'herzklopfen',
    /* F65, Fachregel B6: Kopfverletzung wie ein Warnzeichen (nur eindeutige Wörter; schwache wie „Helm“ nur bei Eingaben der Person mit Sturz, siKopfSchwach in 48q) */ ...CO_WU_KOPF_W,
    'chest', 'palpitation', 'faint', 'dizz', 'lightheaded', 'light headed', 'short of breath', 'out of breath', 'passed out', 'blacked out', 'heart racing', 'irregular heartbeat', '=heart', 'heartbeat'],
    aus:['herzfrequenz', 'herzlich', 'brustwirbel', 'heart rate', 'heartrate'],
    /* „umgekippt“ nur von der Person („ich bin … umgekippt“), nicht „das Wetter ist umgekippt“ */
    rx:[/ (?:ich|bin)(?: [a-z]+){0,3} umgekippt /, ...CO_WU_KOPF_RX]},
  {g:'schmerz', w:['schmerz', 'weh tut', 'tut weh', '=weh', 'wehtu', 'verletz', 'zerrung', 'prellung', 'gebrochen', 'bruch', 'sehne', 'entzuend', 'gestuerzt', 'sturz', 'verstaucht', 'knie', 'ruecken', 'achilles', 'huefte', 'schulter', 'nacken', '=taub', 'taubheit', 'kribbel', 'sitzbeschwerden',
    'hexenschuss', 'ischias', 'bandscheib', 'geschwollen', 'schwellung', 'krampf', 'faserriss', 'baenderriss', 'gehirnerschuetterung', 'vom rad gefallen', 'sattelwunde', 'schuerfwunde', '=wunde',
    'pain', 'hurt', 'injur', 'sprain', 'strain', 'tendon', 'crash', 'fell off', 'came off', 'broken', 'knee', 'back pain', 'numb', '=ache', '=aches', '=aching', 'sore', 'cramp', 'swollen', '=torn', 'concussion', 'killing me'],
    aus:['knielinge', 'knieling', 'knieschoner', 'kniebeuge', 'rueckenwind', 'rueckentasche', 'rueckenuebung', 'nackenuebung', 'schulterblick', 'kopfschmerz', 'halsschmerz', 'gliederschmerz', 'sore throat', 'drueck', 'bruecke', 'knee warmer', 'back wheel', 'wind at my back', 'number', 'spain']},
  {g:'infekt', w:['krank', 'fieber', 'erkaelt', 'infekt', 'grippe', 'husten', 'schnupfen', '=hals', 'halsweh', 'halskratzen', 'halsschmerz', 'gliederschmerz', 'magen darm', 'durchfall', 'uebel', 'erbrech', 'schuettelfrost', 'bauchweh', 'corona', 'covid',
    'sick', '=ill', 'fever', '=flu', 'a cold', 'caught a cold', 'my cold', 'cold symptom', 'cough', 'sore throat', 'infection', 'stomach bug', 'diarrh', 'vomit', 'nause', 'a temperature', 'a high temperature', 'unwell', 'not feeling well'],
    aus:['reisefieber', 'lampenfieber', 'rennfieber', 'krankenhaus', 'krankenschwester', 'krankenpfleg', 'krankenkasse', /* F74 */ "i'll", 'still', 'hill', 'cold weather']},
  {g:'sonst', w:['arzt', 'aerzt', 'physio', 'medikament', 'antibiotik', '=op', 'operation', 'schwanger', 'periode', 'zyklus', 'menstru', 'wechseljahr', 'migraene', 'kopfschmerz', 'kopfweh', 'zahnweh', 'asthma', 'blutdruck', 'diabetes', 'ruhepuls', '=hrv',
    'tablette', 'ibuprofen', 'paracetamol', 'aspirin', 'krankenhaus', 'notaufnahme', 'thrombose', 'allergi', 'zecke',
    'doctor', 'medication', '=meds', 'antibiotic', 'surgery', 'hospital', 'pregnan', 'my period', 'migraine', 'headache', 'thrombosis', 'allerg'],
    aus:['trainingsperiode', 'zyklus der woche', 'kooperation', 'training period', /* F74: Präparate sind keine Medikamente */ 'koffeintablette', 'salztablette', 'eisentablette', 'magnesiumtablette', 'vitamintablette', 'natrontablette', 'brausetablette', 'elektrolyttablette']}];
/* Ergebnis {g, w} (Gruppe, gefundenes Wort) oder null. mob (Satz mit Anlasswort für eine Übungsfolge, U2 in 48h): in der
   Gruppe schmerz zählen ruecken, nacken, schulter und huefte nicht, dafür die Stoppwörter CO_WU_MOB_STOP. */
function coWuGesund(txt, mob){
  const n0 = coWuNorm(txt);
  for (const G of CO_WU_GES) {
    const sm = !!mob && G.g === 'schmerz', W = sm ? [...G.w.filter(w => !CO_WU_MOB_FREI.includes(w)), ...CO_WU_MOB_STOP] : G.w;
    const aus = (sm ? [...G.aus, ...CO_WU_MOB_AUS] : G.aus).map(coWuNorm).map(x => x.trim());
    if (sm && CO_WU_MOB_NEIN.some(p => n0.includes(coWuNorm(p)))) { const h = CO_WU_MOB_NEIN_STOP.find(w => n0.includes(' ' + w + ' ')); if (h) return {g:G.g, w:h}; } /* bedingte Verneinung */
    const n = aus.reduce((s, a) => s.split(a).join(' '), n0);
    for (const w0 of W) { const ganz = w0[0] === '=', w = coWuNorm(ganz ? w0.slice(1) : w0).trim(); if (ganz ? n.includes(' ' + w + ' ') : n.includes(w)) return {g:G.g, w}; }
    const RX = [...(G.rx || []), ...(sm ? CO_WU_MOB_RX : [])], rx = RX.find(r => r.test(n)); if (rx) return {g:G.g, w:(n.match(rx) || [''])[0].trim()};
  }
  return null;
}

/* ---------- Paket w1 ---------- */
/* pendeln: Pendeln oder auf Hin- und Rückweg verteilte lockere Einheit (geteilte harte Einheit bleibt hart) */
const coWuArt = x => !x || !(x.m > 0) || x.t === 'rest' ? 'ruhetag' : x.t === 'test' ? 'check' : x.t === 'race' || /^(Eventtag|A-Event|Zwischenevent)/.test(x.n || '') ? 'event' : x.t === 'com' ? 'pendeln' : HARD.includes(x.t) ? 'hart' : x.parts ? 'pendeln' : x.t === 'long' ? 'lang' : 'locker';
function coWuPh(w){ try { return phases(S.p).find(q => w >= q.from && w <= q.to) || {}; } catch (e) { elog(e); return {}; } }
const coWuTot = () => { try { return phases(S.p).slice(-1)[0].to; } catch (e) { elog(e); return S.wk; } };
/* Laufende und (falls im Plan) nächste Woche: {w, woche, cur, P, off} */
function coWuWochen(){
  const out = [{w:S.wk, woche:'diese', cur:true, P:S.plan, off:{}}];
  if (S.wk + 1 <= coWuTot()) { try { out.push({w:S.wk + 1, woche:'naechste', cur:false, P:coPuWk(S.wk + 1) || genWeek(S.p, S.wk + 1), off:(S.ov && S.ov[S.wk + 1] && S.ov[S.wk + 1].off) || {}}); } catch (e) { elog(e); } }
  return out;
}
/* F73: Pendeltag, erst ein Weg gefahren */
const coWuHalb = (W, i) => { const x = W.cur && S.plan && S.plan[i], e = ((S.p && S.p.exe) || {})[S.wk + '-' + i]; return !!(x && x.parts && e && e.partial && !(S.done || {})[i]); };
const coWuDone = (W, i) => !!W.cur && !!((S.done && S.done[i]) || (S.actual && S.actual[i]) || coWuHalb(W, i));
/* F73: Pendeln aus- und einschalten geht auch nach dem Hinweg; gesperrt nur mit Haken, den nicht die App selbst gesetzt hat (13a) */
const coWuPdZu = (W, i) => !!W.cur && !!(S.done && S.done[i]) && !exeTeilAuto(i);
/* „erledigt“ im Paket: ein offener Rückweg ist nicht erledigt; ohne Pendeln (Haken der App) nur bei einer Frage zum Pendeln offen, damit „doch pendeln“ geht */
const coWuPdErl = (W, i, txt) => coWuDone(W, i) && !coWuHalb(W, i) && !(/pend(?:el|le)|commut/i.test(String(txt || '')) && W.cur && exeTeilAuto(i));
/* gesperrt: vorbei, gesperrter oder freigenommener Tag, Eventtag, Aktivierung, Rennen, Erholung nach dem Event, Urlaub */
const coWuFix0 = (W, i) => { const x = W.P[i]; return (W.cur && i < todayIdx()) || !!W.off[i] || mvLocked(x) || rzFix(x) || (!!x && !!x.held && (mvLocked(x.held) || rzFix(x.held))); };
const coWuFrei = (W, i) => !!W.cur && (!!(S.blocked && S.blocked[i]) || (!!coPuSim && !!(W.P[i] || {}).blocked)); /* selbst gesperrt (Wochenansicht oder tag_frei; F54 Teil 2: auch im simulierten Umbau) */
const coWuFix = (W, i) => coWuFix0(W, i) || coWuFrei(W, i);
/* Eventnamen und Vorname verlassen das Gerät nie (auch nicht im Wunsch selbst); F74: das Gewicht auch nicht (cwOhneGewicht, 48r) */
function coWuOhneNamen(t, L, vor){
  let out = String(t || ''); const wort = L === 'en' ? 'the event' : 'dem Event', vn = String((S.coach && S.coach.name) || '').trim();
  coKiNamen().forEach(n => { out = out.replace(new RegExp('((?:dem|den|das|the)\\s+)?' + coKiRx(n), 'giu'), (m, art) => art ? art + (L === 'en' ? 'event' : 'Event') : wort); });
  if (vn.length >= 2) out = out.replace(new RegExp('(?<![\\p{L}])' + coKiRx(vn) + '(?![\\p{L}])', 'giu'), '');
  return cwOhneGewicht(out, vor).replace(/\s+/g, ' ').trim();
}
function coWuTitel(x, L){
  if (!x || !(x.m > 0)) return L === 'en' ? 'Rest day' : 'Ruhetag';
  const e = {t:x.t, titel:x.n}, evW = L === 'en' ? 'event' : 'Event';
  if (coKiEvT(e)) return evW;
  return coWuOhneNamen(coKiNetT(e, coTr(x.n, L) || x.n, L, evW), L).slice(0, 60);
}
const coFsBytes = o => { try { return new TextEncoder().encode(JSON.stringify(o)).length; } catch (e) { elog(e); return 1e9; } };
/* F43: Paket w2 = w1 und, nur mit Zustimmung und außerhalb des ruhigen Modus, der Fitness-Steckbrief fit (coFsPaket, 48a) */
function coWuPaket(txt, faden){
  if ((coVlOk() || coDaIrgend()) && !coWuPakRein) { coWuPakRein = true; try { return coW5Rein(() => coWuPaket(txt, faden)); } finally { coWuPakRein = false; } } /* F54: Paketbau mit w5 ohne Nebenwirkung auf S.wf */
  const L = lang() === 'en' ? 'en' : 'de', tage = [];
  coWuWochen().forEach(W => W.P.forEach((x, i) => { tage.push({wd:CO_WD[i], woche:W.woche, art:coWuFrei(W, i) ? 'frei' : coWuArt(x), min:Math.max(0, Math.min(600, Math.round(x && x.m > 0 ? x.m : 0))), titel:coWuTitel(x, L), erledigt:coWuPdErl(W, i, txt), gesperrt:coWuFix0(W, i)}); }));
  const out = {v:'w4', sprache:L, heute:CO_WD[todayIdx()], wunsch:coWuOhneNamen(String(txt || '').trim(), L, cwFdKtx(faden)).slice(0, CO_WU_TXT), tage};
  const fit = coFsPaket(); if (fit && coFsBytes(fit) <= 1024) out.fit = fit; /* zu groß: ohne Steckbrief senden statt Ablehnung */
  const vl = coWuVerlauf(faden, !!out.fit, L, false, true); if (vl.length) out.verlauf = vl;
  /* F54 Teil 2: Planänderungen angekündigt (akt2), kommende Events ohne Namen und Datum */
  out.akt2 = true; { let ev = []; try { ev = coPuEvFrage(txt, faden) ? coPuEvs() : []; } catch (e) { elog(e); } if (ev.length) out.events = ev.map(e => ({id:e.id, prio:e.prio, inTagen:Math.max(0, Math.min(730, ddiff(iso(0), e.date)))})); }
  /* F74: Wissensantworten mit Marken (wis); unter 18 (Profil oder Angabe im Gespräch) lässt der Server die gesperrten Fakten weg */
  out.wis = true; if (cwJung(txt, faden)) out.u18 = true;
  if (coVlOk() || coDaIrgend()) { try { return cwNetz(coW5Paket(out, txt, faden)); } catch (e) { elog(e); } } /* F54: w5 nur mit der erweiterten Zustimmung; F63: oder mit einem der Schalter „Was der Coach sehen darf“ */
  return cwNetz(out);
}
/* Grund eines Vorschlags bzw. einer Absage in der Sprache der App (gs: Sätze einzeln übersetzt) */
const coWuGrTxt = r => Array.isArray(r.gs) ? r.gs.map(x => trTxt(String(x || ''))).join(' ') : trTxt(String(r.grund || ''));
/* F43: angezeigter Text einer Runde in der Sprache der App (Antwort der KI, sonst Titel und Grund bzw. Absage und Gegenvorschlag) */
function coWuNfG(res){
  if (!res) return '';
  const tr = x => trTxt(String(x || '')), gr = coWuGrTxt;
  if (res.typ === 'antwort') return String(res.grund || '');
  if (res.typ === 'rueckfrage') return `${String(res.grund || '')} ${(res.wahl || []).map(w => String(w.lbl || '')).join(' / ')}`.trim(); /* F44: Knopftexte schon in der Sprache der App */
  if (res.ok) return `${tr('Mein Vorschlag:')} ${tr(res.titel)}. ${gr(res)}`;
  return gr(res) + (res.gegen && res.gegen.ok ? ` ${tr('Stattdessen:')} ${tr(res.gegen.titel)}.` : '');
}
/* ---------- F73: Anrede mit dem Vornamen ----------
   Nur in der ersten Runde eines Gesprächs und nur bei der Anzeige bzw. beim Vorlesen, nie in res.grund: Was im Ergebnis steht,
   geht als verlauf an die KI (coWuVerlauf); der Vorname steht nie in einem Paket an /api/coach-wunsch. Vorschlag: „Klar, Alex.“, Antwort der KI: „Alex, …“
   bzw. „Ja, Alex, …“. Nie bei Nachfragen, Rückfrage, keine, ablehnen, festen Texten, Gesundheit, Sicherheitssätzen und Texten mit „Caden“.
   Vorgelesen wird derselbe Text (Entscheidung des Nutzers: „auch laut“). Der Stimmen-Dienst (Google) bekommt ihn nur mit der
   Zustimmung SI_V 3, deren Text den Vornamen nennt; ohne sie spricht siSprich (48q) nur mit der Stimme des Geräts. */
const coWuAnrName = () => String((S.coach && S.coach.name) || '').replace(/\s+/g, ' ').trim();
/* Diese Wörter stehen nach dem Komma klein; alle anderen (Hauptwörter, Wochentage, Titel, „I“) bleiben groß */
const CO_WU_ANR_KLEIN = new Set(('der die das den dem des ein eine einen einem einer dein deine deinen deinem deiner diese dieser dieses diesen diesem ich du dir dich er sie es wir weil wenn da damit dann danach davor dafür dort hier so sobald solange am an auf aus bei beim bis durch für gegen im in mit nach ohne um unter vom von vor zu zum zur zwischen '
  + 'heute morgen gestern gerade jetzt aktuell nur auch aber oft meist erst erste nächste nächster letzte zuerst genau etwa besser lieber locker lockere lockeres lockerer kurz kurze kein keine keinen nicht ja nein wie was wer wann wo warum fahr iss nimm schau lass bleib trink dehn fang probier achte meistens leg setz mach geh iß versuch nutze nutz verteil steiger teste halte halt gönn denk hör viel viele mehr weniger etwas alles beides beide manche manchmal bisher grundsätzlich generell allgemein normalerweise wahrscheinlich vermutlich dafür dazu dabei dadurch deshalb darum sowohl vielen regelmäßig regelmäßige regelmäßiges normales normale leichte leichtes leichter gute guter gutes wichtig wichtiger entscheidend sinnvoll hilfreich ob als mal erstmal ab knapp rund ungefähr '
  + "the a an your you you're you'll it it's that that's this these those there they they're we because since on at in to for from by with without after before between during both most when while if then so here today tomorrow yesterday right just not no yes each every easy ride take keep look try what how why").split(' '));
/* nur in der englischen Oberfläche klein (im Deutschen teils Hauptwörter) */
const CO_WU_ANR_EN = new Set('eat start plan a drink add aim use make give go get have let keep stay stick sleep rest focus spread build test avoid skip cut set think usually often generally mostly normally sometimes probably typically yet but and or as also some many more most much less enough good regular regularly normal small big short long hard caffeine protein carbs carbohydrate carbohydrates coffee food water fuel fuelling training strength recovery taper tapering fasting alcohol riding cycling only once twice two one there’s here’s don’t do does can could should may might would is are for everyone nothing neither either whether plenty simple simply mainly'.split(' '));
/* sicher groß: Hauptwörter mit üblicher Endung oder aus dem Thema, Wochentage, Titel */
const CO_WU_ANR_GROSS = /^(?:I|I['’](?:m|d|ll|ve)|FTP|VO2\p{L}*|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|\p{Lu}\p{L}+(?:tag|tags|woche|ung|ungen|heit|keit|tion|training|einheit|fahrt|fahrten)|Koffein|Kaffee|Eiweiß|Protein|Kohlenhydrate|Kreatin|Wasser|Alkohol|Training|Krafttraining|Nüchterntraining|Zone|Intervalle|Pausen?|Mittwoch|Magnesium|Nitrat|Muskeln|Tapering|Long|Sweet|Beine|Form|Essen|Trinken|Hitze)$/u;
/* Text der Runde mit Anrede. Vorschlag: nur der Satz davor („Klar, Alex.“) oder ''. */
function coWuAnrede(st){
  const r = (st && st.res) || {}, t = String(r.grund || ''), vn = coWuAnrName(), erste = !!st && !(st.faden || []).length;
  if (st && st.st === 'vorschlag') return !erste || !r.ok ? '' : (lang() === 'en' ? 'Sure' : 'Klar') + (vn ? ', ' + vn.replace(/\.$/, '') : '') + '.';
  if (!erste || !vn || !t || r.typ !== 'antwort' || r.quelle !== 'ki' || r.nurFn || r.thema === 'ablehnen' || (r.sicher || []).length || /(?<![\p{L}])caden(?![\p{L}])/iu.test(t) || coWuGesund(t)) return t;
  const jn = t.match(/^(ja|nein|yes|no)([,.:!])(?=\s)/i); if (jn) return `${jn[1]}, ${vn}${jn[2]}${t.slice(jn[0].length)}`;
  const w = (t.match(/^[\p{L}'’]+/u) || [''])[0];
  const wk = w.toLowerCase().replace(/’/g, "'"), klein = CO_WU_ANR_KLEIN.has(wk) || (lang() === 'en' && CO_WU_ANR_EN.has(wk.replace(/'/g, '’')));
  if (!klein && !(CO_WU_ANR_GROSS.test(w) && lang() !== 'en') && !/^(?:I|FTP|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)(?:['’]|$)/.test(w)) return t; /* unbekannter Anfang: lieber ohne Namen als falsch klein oder groß */
  return `${vn}, ${klein ? t[0].toLowerCase() + t.slice(1) : t}`;
}
/* Eintrag im Verlauf: {f ≤ 140, aktion, tag, nach, minuten, thema, g ≤ 200}; ohne Steckbrief im Paket keine Fitness-Antwort (keine neuen Daten).
   F54 (w5): bis zu 6 Runden, g bis 300 Zeichen, 4 KB, neue Themen; lokale Absagen (Sperrthemen) gehen nie mit. */
function coWuVerlauf(faden, mitFit, L, w5, wis){ /* wis (F74): Paket w4 mit Wissensantworten, bis zu CW_NF Runden in der Größe von w5 */
  const lg = w5 || wis, N = w5 ? CO_W5_NF : wis ? CW_NF : CO_WU_NF, G = lg ? CO_W5_G : 200, MX = lg ? CO_W5_VL_MAX : CO_WU_VL_MAX, TH = w5 ? [...CO_WU_THEMEN, ...CO_W5_THEMEN] : wis ? [...CO_WU_THEMEN, 'ernaehrung'] : CO_WU_THEMEN;
  const out = (Array.isArray(faden) ? faden : []).filter(r => !(r && ((r.res && r.res.quelle === 'absage') || cwGesF(r.f)))).slice(-N).map(r => {
    const res = (r && r.res) || {}, a = res.ant && typeof res.ant === 'object' ? res.ant : {}, ak = CO_WU_AKT.includes(res.aktion) ? res.aktion : CO_WU_AKT.includes(a.aktion) ? a.aktion : 'keine';
    const thema = ak === 'antwort' && TH.includes(res.thema) ? res.thema : 'plan', tg = x => CO_WU_TAGE.includes(x) ? x : 'keiner';
    let g = coWuOhneNamen(coWuNfG(res), L).replace(/\s+/g, ' ').trim(); if (coWuGesund(g) || (thema === 'fitness' && !mitFit)) g = '';
    return {f:coWuOhneNamen(String((r && r.f) || '').trim(), L, cwFdKtx(faden.slice(0, faden.indexOf(r)))).slice(0, 140), aktion:ak, tag:tg(a.tag), nach:tg(a.nach), minuten:Number.isInteger(a.minuten) && a.minuten >= 0 && a.minuten <= 600 ? a.minuten : 0, thema, g:g.slice(0, G).trim()};
  }).filter(x => x.f);
  while (out.length > 1 && coFsBytes(out) > MX) out.shift();
  if (out.length && coFsBytes(out) > MX) out[0].g = '';
  return out;
}
/* Prüfkontext aus dem Verlauf: frühere Sätze (älteste zuerst) und die Zahlen der früheren Antworten (Ziffern und Zahlwörter) */
function coWuNachCtx(vl){
  const vor = [], z = new Set();
  (vl || []).forEach(v => { if (!v) return; if (v.f) vor.push(v.f); const g = String(v.g || ''); coKiZahlen(coKiOhne(g, CO_WU_BEGR)).forEach(x => z.add(x));
    const n = coKiN(g); Object.keys(CO_KI_ZW).forEach(w => { if (n.includes(' ' + w + ' ')) z.add(CO_KI_ZW[w]); }); });
  return {vor, z};
}
/* knappe Nachfrage: höchstens 5 Wörter („und dafür Samstag länger?“, „warum?“) */
const coWuKnapp = f => coWuNorm(f).trim().split(' ').filter(Boolean).length <= 5;
const coWuVorig = () => coWuNach && coWuNach.vor.length ? coWuNach.vor[coWuNach.vor.length - 1] : '';

/* ---------- Prüfung und Simulation (W1 bis W12) ---------- */
/* Form wie kiWuAntwort auf dem Server (sechs Felder; ohne thema, wie vor den Fragen, zählt es als 'plan') */
function coWuForm(a){
  if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
  /* F44: optionen (Kandidaten der Rückfrage) ist ein siebtes Feld, eine Liste; ihre Einträge prüft coWuRf.
     F53: funktion (Verweis auf eine App-Funktion, nur Paket w4) ist optional; Kennung und Verfügbarkeit prüft coFnWahl */
  /* F54: mehr (Paket w5) ist optional, die neuen Themen gehören dazu */
  /* F54 Teil 2: schritte, event, datum, richtung (akt2) sind optional; Inhalt prüft 48n */
  const k = Object.keys(a).filter(x => x[0] !== '_' && !['optionen', 'funktion', 'mehr', 'schritte', 'event', 'datum', 'richtung'].includes(x)), th = 'thema' in a;
  if (('schritte' in a && !Array.isArray(a.schritte)) || ['event', 'datum', 'richtung'].some(f => f in a && typeof a[f] !== 'string')) return null;
  if (('optionen' in a && !Array.isArray(a.optionen)) || ('mehr' in a && typeof a.mehr !== 'string') || k.length !== (th ? 6 : 5) || (th && !CO_WU_THEMEN.includes(a.thema) && !CO_W5_THEMEN.includes(a.thema)) || !CO_WU_AKT.includes(a.aktion) || !CO_WU_TAGE.includes(a.tag) || !CO_WU_TAGE.includes(a.nach) || !Number.isInteger(a.minuten) || a.minuten < 0 || a.minuten > 600 || typeof a.grund !== 'string') return null;
  return a;
}
const coWuHart = x => paHard(x) || rzHardT(x);
/* F44, R3: y ist höchstens so lang, so intensiv und so hart wie x */
const coWuLeichter = (x, y) => !!x && !!y && (y.m || 0) <= (x.m || 0) && (y.hi || 0) <= (x.hi || 0) && (coWuH2(y) ? 1 : 0) <= (coWuH2(x) ? 1 : 0); /* W3/W5: Long Ride, Rennen und Fitness-Check zählen als hart */
const coWuH2 = x => !!x && x.m > 0 && (HARD.includes(x.t) || x.t === 'test' || x.t === 'race'); /* W2 (Zahl) und W4 (Abstand 2) */
const coWuMin = P => P.reduce((a, x) => a + (paRide(x) ? x.m : 0), 0);
const coWuDs = (W, i) => W.cur ? dstr(i) : addD(dstr(i), 7);
const coWuTagTxt = (W, i) => DAYS[i] + (W.cur ? '' : ' nächste Woche');
function coWuCalm(){ try { const r = coRule(coPack()); return !!r && (/^R0/.test(r.id) || ['VL4', 'R1', 'R2'].includes(r.id)); } catch (e) { elog(e); return false; } }
/* A- und B-Events (Saisonhöhepunkt und Zwischenevents mit Rang A oder B) */
function coWuEvDates(){ const p = S.p || {}, d = S.d || {}; return [p.goal === 'event' ? p.eventDate : null, ...[...(p.subs || []), ...(d.subs || [])].filter(s => s && (s.prio === 'A' || s.prio === 'B')).map(s => s.date)].filter(Boolean); }
/* Blockierende Grenzen für einen simulierten Wochenplan P gegen den bisherigen B. Ergebnis: Grund (Text) oder ''. */
function coWuGrenz(W, P, B, o){
  /* W2: Wochenminuten und Zahl harter Einheiten höchstens gleich; o.plus (V4, verlaengern und zusatz): Minuten bis zum Faktor;
     o.w2 (P2, Rücknahmen und Pendeln aus): Bezug für W2 ist der Plan ohne die eigene Änderung, die Paare prüft B */
  const B2 = (o && o.w2) || B;
  if (o && o.plus) { if (coWuMin(P) > Math.floor((o.basis != null ? o.basis : coWuMin(B)) * o.plus)) return `Damit hätte die Woche mehr als ${Math.round((o.plus - 1) * 100)}\u00a0% mehr Trainingszeit als geplant.`; }
  else if (coWuMin(P) > coWuMin(B2)) return 'Damit hätte die Woche mehr Trainingszeit als geplant. Ich lasse den Plan nur gleich oder entlaste ihn.';
  if (P.filter(coWuH2).length > B2.filter(coWuH2).length) return 'Damit hätte die Woche mehr harte Einheiten als geplant.';
  /* W3/W5: keine zwei harten Tage hintereinander, auch über die Wochengrenze */
  const pr = (L, k) => coWuHart(L[k]) && coWuHart(L[k + 1]);
  for (let k = 0; k < 6; k++) if (pr(P, k) && !pr(B, k)) return `${DAYS[k]} und ${DAYS[k + 1]} wären dann zwei harte Tage hintereinander. Das ermüdet mehr, als es bringt.`;
  /* Nachbarwochen: Vorwoche (gespeichert oder neu erzeugt) und nächste Woche, für W3/W5 und W4 */
  let PW = [], NW = [];
  try {
    const p = S.p, tot = coWuTot();
    PW = (W.cur ? (S.prevPlan && S.prevPlan.w === S.wk - 1 ? S.prevPlan.plan : S.wk > 1 ? genWeek(p, S.wk - 1) : null) : S.plan) || [];
    NW = (W.w < tot ? coPuWk(W.w + 1) || genWeek(p, W.w + 1) : null) || [];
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
  /* F44, R8 (W9 bis Kranktag + 2): nach einer Krankmeldung kommt bis Kranktag + 2 keine harte Einheit und kein Long Ride neu
     auf einen Tag, der Fitness-Check nicht vor Kranktag + 7. Entlastungen legen nichts Hartes hin und sind davon nicht betroffen. */
  const K = coWuKrank();
  if (K) for (let j = 0; j < 7; j++) { const x = P[j]; if (!x || !(x.m > 0) || paSig(x) === paSig(B[j])) continue; const n = ddiff(K, coWuDs(W, j));
    if (x.t === 'test' && (!B[j] || B[j].t !== 'test') && n < CO_WU_K_CHECK) return `So kurz nach der Krankheit lege ich den Fitness-Check nicht auf den ${DAYS[j]}. Er braucht ganz frische Beine.`;
    if (coWuHart(x) && !coWuHart(B[j]) && n <= CO_WU_K_HART) return `So kurz nach der Krankheit lege ich keine harte Einheit und keinen Long Ride auf den ${DAYS[j]}.`; }
  return '';
}
const CO_WU_K_HART = 2, CO_WU_K_CHECK = 7; /* R8: Kranktag + 2 bzw. + 7 */
/* Fachprüfung B4: Datum, ab dem ein entfallener Fitness-Check neu eingeplant wird: Maximum aus Kranktag + 7, morgen und
   nächstem Montag (Entscheidung 30.11.2026: „entfällt diese Woche“, die App ändert in dieser Woche keinen anderen Tag) */
function coWuCheckAb(){ const K = coWuKrank(); return [iso(1), addD(dstr(0), 7), K ? addD(K, CO_WU_K_CHECK) : ''].reduce((p1, p2) => p2 > p1 ? p2 : p1); }
const coWuCheckTxt = ds => `Der Fitness-Check entfällt diese Woche, die App plant ihn ab ${fmt(ds)} neu ein.`;
/* W10 und weitere Hinweise aus paCheck (Wetter, letzter Ruhetag), ohne die harten Paare (die prüft coWuGrenz) */
function coWuHin(W, P, B, j){
  try { return paCheck(P, B, W.cur && j != null ? {day:j, w:W.w} : {w:W.w}).warns.filter(t => !/zwei harte Tage/.test(t)); } catch (e) { elog(e); return []; }
}
/* W11: höchstens ein übernommener Wunsch je Tag und Zieltag; Hinweis bei vielen Entlastungen bzw. gestrichenen harten Einheiten */
/* Speicher S.coach.wu = {d, w (Montag der Woche, für die n und r gelten), n (verwertbare Antworten der Woche), r (alle Anfragen der Woche, F44), acc (übernommene Wünsche, 14 Tage),
   hw:{a, b} (F44, R6: Montag der Woche, in der der Hinweis zuletzt kam)}. Ältere Stände ohne r und hw laden wie bisher;
   ohne w (Tageszähler) gelten n und r weiter, wenn d in dieser Woche liegt. */
function coWuTag(){
  S.coach = S.coach || {}; const d = iso(0), w = mondayOf(d), u = S.coach.wu && typeof S.coach.wu === 'object' ? S.coach.wu : {};
  const acc = (Array.isArray(u.acc) ? u.acc : []).filter(a => a && typeof a.d === 'string' && a.d >= iso(-14));
  const hw = u.hw && typeof u.hw === 'object' && !Array.isArray(u.hw) ? {a:typeof u.hw.a === 'string' ? u.hw.a : '', b:typeof u.hw.b === 'string' ? u.hw.b : ''} : {a:'', b:''};
  const gilt = typeof u.w === 'string' ? u.w === w : typeof u.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(u.d) && mondayOf(u.d) === w;
  const nu = {d, w, n:gilt && u.n > 0 ? u.n : 0, r:gilt && u.r > 0 ? u.r : 0, acc, hw};
  /* dasselbe Objekt behalten: coWuSend zählt nach der Prüfung weiter, die selbst coWuTag aufruft */
  if (S.coach.wu === u && !Array.isArray(u)) { Object.keys(u).forEach(k => { delete u[k]; }); Object.assign(u, nu); } else S.coach.wu = nu;
  return S.coach.wu;
}
/* R1: Art eines Wunschs für das Kontingent: 'umbau' (1 je Tag), 'frei' (Entlastungen, Pendeln aus, Rücknahmen) */
const coWuUmbau = A => CO_WU_UMBAU.includes(A);
const coWuAccUmbau = q => !!q && !q.r && (!q.a || CO_WU_UMBAU.includes(q.a)); /* alte Einträge ohne Aktion gelten als Umbau */
/* W11 nach F44 (R1, R2, R6): Umbauten höchstens einer je Tag und nicht auf einen Tag, den schon ein Umbau geändert hat;
   Entlastungen sind frei. o: {W, P} für den Hinweis R6b (Woche nach der Änderung). */
function coWuW11(z, A, o){
  const T = coWuTag(), d = iso(0), out = {block:'', hin:[], r6:{}};
  if (coWuUmbau(A)) {
    if (T.acc.some(q => coWuAccUmbau(q) && q.d === d)) { out.block = 'Heute hast du schon einen Tag verlegt, getauscht oder verlängert. Morgen geht das wieder. Kürzer, locker oder frei geht weiterhin.'; return out; }
    if (T.acc.some(q => coWuAccUmbau(q) && (q.z || []).some(x => z.includes(x)))) { out.block = 'Für diesen Tag hast du schon einen Vorschlag von mir übernommen.'; return out; }
  }
  const wk = dstr(0);
  /* R6a: dritte wirksame Entlastung in 7 Tagen, manuelle und automatische (F42, st 'on') zusammen, höchstens einmal je Woche */
  if (CO_WU_ENTL.includes(A) && T.hw.a !== wk) {
    let ae = 0; try { ae = aeSt().L.filter(e => e && e.st === 'on' && e.d > iso(-7)).length; } catch (e) { elog(e); }
    if (T.acc.filter(q => q.e && !q.r && q.d > iso(-7)).length + ae + 1 >= 3) { out.hin.push('Wenn du dich nicht fit fühlst, trag es bei „Wie geht es dir heute?“ ein. Fehlt dir Zeit, pass dein Zeitbudget an.'); out.r6.a = wk; }
  }
  /* R6b: Belastungswoche ohne harte Einheit oder unter 50 % der geplanten Minuten, höchstens einmal je Woche */
  if (o && o.W && o.W.cur && o.P && T.hw.b !== wk && coWuBelastung(o.W.w)) {
    let G = null; try { G = genWeek(S.p, o.W.w); } catch (e) { elog(e); }
    if (G && ((G.some(coWuH2) && !o.P.some(coWuH2)) || coWuMin(o.P) < coWuMin(G) * .5)) { out.hin.push('Diese Woche ist jetzt eher eine Erholungswoche.'); out.r6.b = wk; }
  }
  return out;
}
/* Belastungswoche: weder Erholungswoche noch Tapering */
function coWuBelastung(w){ try { const p = S.p, ph = coWuPh(w); return ph.key !== 'taper' && !ph.rec && !(p.recW || []).includes(w) && !recWk(p, w); } catch (e) { elog(e); return false; } }
/* R12: Prüfsumme eines Wochenstands (Signaturen der sieben Tage) */
function coWuHs(P){ const t = JSON.stringify((P || []).map(paSig)); let h = 2166136261; for (let k = 0; k < t.length; k++) { h ^= t.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; } return h; }
/* Begründung der KI: feste Wortlisten (wie beim Spruch); fällt sie durch, steht der feste Satz der App da */
const CO_WU_FIX = {kuerzen:'So bleibt der Kern der Einheit drin, nur eben kürzer.', tauschen:'Die beiden Einheiten tauschen einfach die Tage, sonst bleibt die Woche gleich.', verschieben:'Dann fährst du die Einheit einfach an einem anderen Tag, sonst bleibt die Woche gleich.',
  locker:'Dann fährst du die Einheit locker statt hart, danach geht es normal weiter.', leichter:'Dann machen wir es etwas leichter, so bleibst du frisch.', tag_frei:'Dann lass den Tag ruhig frei. Die App sucht für die Einheit einen anderen Tag oder lässt sie weg.',
  reise:'Trag deine Reise kurz ein, dann passt die App die Tage unterwegs an.', check_verschieben:'Dann machst du den Fitness-Check einfach an einem anderen Tag.', erholungswoche:'Dann wird die nächste Woche ruhiger, mit etwa einem Drittel weniger Umfang.',
  verlaengern:'Länger in Zone 2: locker, Gespräch möglich. Die harten Einheiten bleiben, wie sie sind.', zusatz:'Eine lockere Fahrt in Zone 2 an deinem freien Tag: Gespräch möglich.',
  nicht_pendeln:'Dann fährst du einfach am Stück, der Tag bleibt ein Trainingstag.', doch_pendeln:'Dann pendelst du wieder wie geplant.', tag_wieder:'Dann ist der Tag wieder dabei, und die Einheit kommt zurück.', keine:'Dafür fällt mir gerade keine passende Änderung am Plan ein.'};
/* beschreibend erlaubt: Namen harter Einheiten und „harte“ bzw. „Härte“ als ganzes Wort (nicht „härter“, Fachprüfung F3) */
const CO_WU_HART_OK = ['intervall', 'interval', 'schwelle', 'threshold', 'vo2', 'sweet spot', '=hart', 'harte', 'härte'];
const CO_WU_HART_DAZU = ['härter', 'härtest', '=harder', '=hardest'];
/* Texte der KI (Begründung eines Vorschlags und Antwort auf eine Frage) gehen durch denselben Filter coWuText.
   Begründung: coWuGrund (ein Satz mehr erlaubt als bei ablehnen); fällt sie durch, steht der feste Satz der App da. */
/* F63 (Korrekturrunde 1, AU-22): Paket w5 mit neuen Daten (Werte, Fahrten, Notizen) während coWuPruef; die Begründung muss dann auch coDaText bestehen */
let coDaGrundPk = null;
/* F73: „Klar“ setzt die App (coWuAnrede), schreibt die KI es trotzdem, fällt es hier weg */
const coWuOhneKlar = t => t.replace(/^(?:klar|sure)[,.!]\s+(\p{L})/iu, (m, c) => c.toUpperCase());
function coWuGrund(t, erl){ const r = coWuOhneKlar(coWuText(t, {erl})); try { return r && coDaGrundPk && !coDaText(r, coDaGrundPk) ? '' : r; } catch (e) { elog(e); return ''; } }
/* ---------- Antworten auf Fragen (F5, eigener Weg neben coWuGrund) ----------
   Listen wie CO_KI_* ('=' ganzes Wort, '*' auch im Wortinneren, sonst Wortanfang). Titel des Pakets nimmt schutz vorher aus. */
const CO_WU_FORM = ['=form', 'deine form', 'formkurve', 'in form', 'fitter', '=fit', 'fortschritt', 'müde', 'erschöpft', 'erholt', 'überlast', 'übertrain', 'überforder', 'zu schwach',
  'your form', 'progress', 'tired', 'fatigue', 'overtrain', 'recovered'];
const CO_WU_TUN = ['ich verschieb', 'ich kürz', 'ich tausch', 'ich änder', 'ich plan', 'ich leg', 'ich mach', 'ich habe', 'ich hab', 'habe ich', 'hab ich', 'wird verschoben', 'wird gekürzt', 'schon verschoben', 'ist angepasst',
  /* F73: mit dem Gesprächston naheliegend: „Dann kürze ich …“, „ich streiche …“, “I'll shorten …” (jedes “I'll” wie schon “I will”) */
  'kürze ich', 'verschiebe ich', 'tausche ich', 'verlege ich', 'streiche ich', 'ich streich', 'ich verleg', 'ich setz', 'ich nehm', "i'll", 'i will', "i've", 'i have', 'i moved', 'i changed'];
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
const CO_WU_ERSATZ = {de:'Da bin ich mir nicht sicher. Frag mich gern zu deinem Plan, deinen Einheiten oder deiner Fitness.',
  en:"I'm not sure about that one. Feel free to ask me about your plan, your sessions or your fitness."}; /* F53: ohne den irreführenden Hinweis auf eine Einheit */
const CO_WU_VERPF = {de:'Bei Fahrten über etwa 90 Minuten ab der ersten Stunde 30–60 g Kohlenhydrate pro Stunde, bei mehr als 2,5 Stunden bis 90 g als Glukose-Fruktose-Mix, regelmäßig trinken. Neues nur im Training testen. Für mehr frag eine Ernährungsfachkraft.',
  en:'On rides longer than about 90 minutes, take 30–60 g of carbohydrates per hour from the first hour, up to 90 g as a glucose–fructose mix on rides over 2.5 hours, and drink regularly. Only try new things in training. For more, ask a nutrition professional.'};
/* F74: unter 18 ohne Mengen */
const CO_WU_VERPF_JUNG = {de:'Iss auf langen Fahrten von Anfang an regelmäßig etwas mit Kohlenhydraten und trink nach Durst. Neues nur im Training testen.', en:'On long rides, eat something with carbohydrates regularly from the start and drink when you are thirsty. Only try new things in training.'};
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
/* ---------- F43: Antworten zur Fitness (Thema fitness, nur mit Steckbrief) ----------
   FS10: CO_WU_FORM gilt nicht mehr pauschal: Form- und Fitnesswörter sind erlaubt, wenn sie zum Wort im Steckbrief passen.
   „Watt“ und „FTP“ aus CO_KI_BAN nur mit Steckbrief; das Kürzel W nur direkt hinter einer erlaubten Zahl. Überlastung,
   Übertraining und „zu schwach“ bleiben gesperrt. FS9/FS14: keine Prognose, keine Diagnose, keine Vergleiche, keine
   Leistungsklassen, kein Rat zu FTP oder Zonen, keine Ursachen, kein W/kg, kein Gewicht, keine Fachkürzel, keine Abwertung. */
const CO_FS_BAN_FREI = ['=ftp', 'watt', 'watts'];
const CO_FS_IMMER = ['überlast', 'übertrain', 'überforder', 'zu schwach', 'overtrain', 'overreach', 'erschöpf', 'exhaust', 'ausgebrannt', 'burnout', 'burn out'];
const CO_FS_NIE = [
  /* Prognose (FS9) */ 'prognos', 'vorhersag', 'voraussag', 'predict', 'forecast', 'zielzeit', 'endzeit', 'finish time', 'finishing time', 'platzierung', '=platz', 'placing', '=place', 'schaffst du', 'you will finish', "you'll finish",
  /* Diagnose, Ursache (FS9) */ 'diagnos', 'ursache', '=cause', '=weil', '=wegen', 'liegt an', 'liegt daran', 'because', 'due to',
  /* Vergleiche, Leistungsklassen (FS9) */ 'andere fahrer', 'anderen fahrer', 'other riders', 'others', 'im vergleich', 'verglichen', 'compared', 'durchschnitt', 'average', 'besser als', 'better than', 'schlechter als', 'worse than', 'die meisten', 'most riders',
  'kategorie', 'category', 'leistungsklasse', '=klasse', '=class', '=level', 'niveau', '=profi', '=profis', 'amateur', 'anfänger', 'beginner', 'fortgeschritten', 'advanced', '=elite', 'hobbyfahrer',
  /* Prozent als Wort (FS4) */ 'prozent', 'percent', 'per cent',
  /* Rat zu FTP und Zonen (FS8/FS9) */ 'ftp anheb', 'ftp erhöh', 'ftp senk', 'ftp anpass', 'ftp ändern', 'neue ftp', 'neuen ftp', 'new ftp', 'raise your ftp', 'lower your ftp', 'update your ftp', 'adjust your ftp', 'set your ftp',
  /* W/kg, Gewicht, Fachkürzel (FS3, FS14) */ 'w kg', 'pro kilo', 'per kilo', 'je kilo', '=weight', 'körpergewicht', '=np', 'normalized power', 'intensity factor', 'vo2max wert', 'vo2max value',
  /* Gesundheit (FS7) */ 'schlaf', '=sleep', 'ruhepuls', 'resting heart', '=puls', 'heart rate', '=hrv',
  /* Abwertung (FS14) */ 'schlecht', 'schwach', 'zu wenig', '=bad', '=weak', 'too little', 'not enough', 'poor'];
/* FS8/FS9: kein Rat zur FTP (Verb und FTP im selben Satzteil, in beiden Reihenfolgen) */
const CO_FS_FTP_RAT = /(?<![\p{L}])(?:erhöh|senk|anpass|pass\S* \S+ an|änder|setz|stell\S* \S+ ein|raise|lower|adjust|update|change|set|increase|reduce)[^.!?,;]*ftp|ftp[^.!?,;]*(?<![\p{L}])(?:erhöh|senk|anpass|änder|setz|raise|lower|adjust|update|increase|reduce)/u;
/* gesperrte Form-/Fitnesswörter für diesen Steckbrief */
function coFsSperre(fit){
  const fo = fit.form || '', tr = fit.trend || '', sf = (fit.plan || {}).startForm || '', frei = [];
  if (fo) frei.push('=form', 'deine form', 'formkurve', 'your form', 'in form');
  if (fo || tr) frei.push('=fit');
  if (/^steigt/.test(tr)) frei.push('fitter', 'fortschritt', 'progress');
  if (['müde', 'sehr müde'].includes(fo)) frei.push('müde', 'tired', 'fatigue');
  if (['frisch', 'sehr frisch'].includes(fo) || sf) frei.push('erholt', 'recovered');
  const out = [...CO_WU_FORM.filter(w => !frei.includes(w)), ...CO_FS_IMMER];
  if (!/^steigt/.test(tr)) out.push('gewachsen', 'gestiegen', 'zugelegt', 'nach oben', 'verbessert', 'grown', 'risen', 'gone up', 'improved', 'improving');
  if (!/^sinkt/.test(tr)) out.push('gesunken', 'zurückgegangen', 'weniger fit', 'nachgelassen', 'dropped', 'dipped', 'declin', 'less fit');
  if (!(['frisch', 'sehr frisch', 'ausgewogen'].includes(fo) || sf)) out.push('ausgeruht', '=frisch', '=frischer', 'rested', '=fresh', '=fresher');
  return out;
}
/* Zahlwörter mit „einhalb“ (sechseinhalb = 6,5) und „… and a half“; Ergebnis: Werte, die im Text stehen */
function coFsHalb(n){
  const out = [], zw = {...CO_KI_ZW, ein:1, eins:1, one:1, a:0};
  (n.match(/(?<= )\S+einhalb(?= )/g) || []).forEach(w => { const b = w.slice(0, -7); if (b in zw) out.push(zw[b] + .5); else out.push(NaN); });
  if (/ anderthalb /.test(n)) out.push(1.5);
  [...n.matchAll(/ (\d+|[a-z]+) and a half /g)].forEach(m => out.push(/^\d+$/.test(m[1]) ? +m[1] + .5 : m[1] in zw ? zw[m[1]] + .5 : NaN));
  return out;
}
/* F43 (Korrektur nach Codeprüfung): mit Steckbrief keine zusammengesetzten Zahlwörter („zweihundertfünfzig“, „fünfzehn“,
   „fifteen“, „twenty five“), keine Brüche und Vielfachen, „ein/eine/one“ direkt vor einer Einheit nur, wenn 1 erlaubt ist.
   Zahl und Einheit gehören zusammen: Watt/W nur hinter FTP oder Bestwert, Stunden/h nur hinter stdWoche, Minuten nur hinter
   Plan-Minuten (dazu 1, 5 und 20 der Bestwerte). */
const CO_FS_ZM = /^(?:ein|eins|zwei|drei|vier|fünf|sechs|sech|sieben|sieb|acht|neun|zehn|elf|zwölf|zwanzig|dreißig|vierzig|fünfzig|sechzig|siebzig|achtzig|neunzig|hundert|tausend|und)+$/u;
const CO_FS_TEEN = /^(?:thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|thousand)$/;
const CO_FS_BRUCH = ['drittel', 'viertel', 'hälfte', '=halb', '=halbe', '=halben', '=halber', 'doppelt', '=half', 'twice', 'quarter', '=third', '=thirds', 'dreifach', 'triple', 'double'];
const CO_FS_EH = '(?:stunden?|std|minuten?|min|wochen?|tage?n?|watt|w|hours?|minutes?|weeks?|days?)';
function coFsZahlwortOk(n, erl){
  const W = n.trim().split(' ');
  for (let k = 0; k < W.length; k++) { const w = W[k];
    if (CO_FS_TEEN.test(w)) return false;
    if (CO_FS_ZM.test(w) && !['und', 'ein', 'eins'].includes(w) && !(w in CO_KI_ZW)) return false;
    if (k && (w in CO_KI_ZW) && (W[k - 1] in CO_KI_ZW) && /^[a-z]+$/.test(w)) return false; /* twenty five */ }
  if (coKiAny(n, CO_FS_BRUCH).length) return false;
  if (!erl.has(1) && new RegExp(' (?:ein|eine|einer|einen|einem|eins|one) ' + CO_FS_EH + ' ').test(n)) return false;
  return true;
}
function coFsEinheitOk(oz, n, fit, planMin){
  const watt = new Set([fit.ftp && fit.ftp.watt, ...Object.values(fit.bestwerte || {}).map(b => b.watt)].filter(x => x != null));
  const std = new Set((fit.umfang && fit.umfang.stdWoche) || []), min = new Set([...planMin, ...(fit.bestwerte ? [1, 5, 20] : [])]);
  const art = e => /^(?:w|watts?)$/i.test(e) ? watt : /^(?:h|std|stunden?|hours?)$/i.test(e) ? std : /^(?:min|minuten?|minutes?)$/i.test(e) ? min : null;
  for (const m of oz.matchAll(/(\d+(?:[.,]\d+)?)[\s-]*(W|Watt|watts?|Std|Stunden?|h|hours?|Min|Minuten?|minutes?)(?![\p{L}])/giu)) { const S1 = art(m[2]); if (S1 && !S1.has(+m[1].replace(',', '.'))) return false; }
  for (const m of n.matchAll(new RegExp(' ([a-zäöüß]+) (' + CO_FS_EH + ') ', 'gu'))) { if (!(m[1] in CO_KI_ZW)) continue; const S1 = art(m[2]); if (S1 && !S1.has(CO_KI_ZW[m[1]])) return false; }
  return coFsZahlwortOk(n, new Set([...watt, ...std, ...min, ...coFsZahlen(fit)]));
}
/* ---------- Thema wissen: Ausgabeprüfung (claude/fachregeln-coach-wissen.md, WI-18 bis WI-24) ----------
   Nur für die Antwort der KI bei thema wissen (w4: coWuAntRes, w5: coW5AntRes), nie für die Frage (WI-25) und nie für andere Themen.
   Körperwörter nur als ganze Wörter (Belastung, Haltung), dazu feste Wendungen; Zusammensetzungen und Schmerz bleiben gesperrt.
   Korrekturrunde 1: Besitzformen („dein Knie“, „your knees“) bleiben gesperrt, ebenso Wertungen über Körperteile. */
const CO_WI_GES_FREI = ['sehne', 'sehnen', 'knie', 'knien', 'ruecken', 'huefte', 'schulter', 'schultern', 'nacken', 'tendon', 'tendons', 'knee', 'knees'];
const CO_WI_GES_WEND = ['verletzungsrisiko', 'injury risk', 'herz kreislauf', 'herzkreislauf', 'herz und kreislauf', 'cardiovascular'];
const CO_WI_GES_DU = /(?:^| )(?:dein|deine|deinem|deinen|deiner|deines|your) (?:sehne|sehnen|knie|knien|ruecken|huefte|schulter|schultern|nacken|tendon|tendons|knee|knees|back|hip|hips|shoulder|shoulders|neck)(?= )/;
/* Normalform wie coWuNorm, freie Wendungen und ganze Körperwörter heraus, dann die unveränderte Prüfung coWuGesund */
function coWiGesund(t){
  let n = coWuNorm(t); const du = n.match(CO_WI_GES_DU); if (du) return {g:'schmerz', w:du[0].trim()};
  CO_WI_GES_WEND.forEach(w => { n = n.split(' ' + w + ' ').join(' '); });
  CO_WI_GES_FREI.forEach(w => { n = n.replace(new RegExp(' ' + w + '(?= )', 'g'), ''); });
  return coWuGesund(n);
}
/* WI-18, WI-20 (dazu Korrekturrunde 1): Höhengeräte und Masken, englische Gegenstücke zu „zusätzlich“, Schaden, Heilung, Beschwerden
   und Wertungen über Körperteile, Diagnosewörter, Abnehmen in gebeugter Form, Verlust-Druck */
const CO_WI_SPERR = ['höhenmaske', 'trainingsmaske', 'höhenzelt', 'hypoxiezelt', 'hypoxiegerät', 'altitude mask', 'elevation mask', 'training mask', 'altitude tent', 'hypoxic tent', '*mask', 'on top', 'in addition to your',
  'beschwerde', '*reizung', 'gereizt', 'kaputt', 'schadet', 'schädlich', 'heilt', 'heilung', '=heal', '=heals', '=healed', 'healing', 'issue', 'damage', '*zwick', '*verspann', 'steif', 'stiff', '*problem', 'schützt', 'schützen', 'protect',
  'gut für die', 'gut für deine', 'gut für den', 'schlecht für', 'bad for', 'good for your', 'thank you',
  'arthros', 'arthrit', 'osteopor', '*immun', 'rheuma', 'abwehrkräft',
  'abzunehm', 'abgenommen', 'lose weight', 'losing weight', 'verlier', 'verlierst'];
/* WI-24: Schlaf allgemein ja, der Schlaf der Person nur mit Schalter Schlaf (w5); w4 kennt keinen Schalter */
const CO_WI_SCHLAF_DU = ['dein schlaf', 'deine schlaf', 'deinen schlaf', 'deinem schlaf', 'du schläfst', 'geschlafen', 'deine nächte', 'your sleep', 'you sleep', 'you slept', "you've slept", 'your nights', 'you are sleeping', 'you are not sleeping', "you're sleeping", "you're not sleeping", 'you re sleeping', 'you re not sleeping', "you haven't slept", 'not sleeping enough'];
/* WI-23: Ess-Wörter ohne Mengen frei (Mengen, Produkte, Eiweiß, Präparate bleiben gesperrt) */
const CO_WI_ESS_FREI = ['=iss', '=isst', '=essen', '=eat', 'eating', 'mahlzeit', '=meal', 'frühstück', 'breakfast', 'kohlenhydrat', 'carb', 'trinken', 'drink'];
/* WI-22 (Entscheidung E1 = B), Korrekturrunde 1: feste Tabelle, nur als feste Wendung im selben Satz.
   Schlaf: „sieben bis neun Stunden Schlaf“, „Schlaf von sieben bis neun Stunden“, „seven to nine hours of sleep“; der Satz nennt kein Training.
   Kraft: „ein- bis zweimal pro Woche“, „1–2 Mal pro Woche“, „once or twice a week“; der Satz nennt Kraft und keine andere Sportart.
   Steht im Satz danach noch eine Zahl, gilt der Satz nicht (Ergebnis null). Vielfache („dreimal“, „twice“) sonst gesperrt. */
const CO_WI_ZS = '(?:7|8|9|sieben|acht|neun|seven|eight|nine)', CO_WI_ZSR = CO_WI_ZS + '(?:\\s*(?:bis|–|-|to|oder|or)\\s*' + CO_WI_ZS + ')?';
const CO_WI_SL_RX = [new RegExp('(?<![\\p{L}\\d])(?:schlaf|sleep)\\p{L}*\\s+(?:(?:von|etwa|rund|about|around|of|for)\\s+)?' + CO_WI_ZSR + '\\s*(?:stunden|std\\.?|hours?)(?![\\p{L}])', 'giu'),
  new RegExp('(?<![\\p{L}\\d])' + CO_WI_ZSR + '\\s*(?:stunden|std\\.?|hours?)\\s+(?:of\\s+)?(?:schlaf|sleep)\\p{L}*(?![\\p{L}])', 'giu')];
const CO_WI_SL_NICHT = /training|(?<![\p{L}])(?:rad|fahr|fähr|ride|riding|lauf|läuf|run(?:s|ning)?(?![\p{L}])|jogg|schwimm|swim)|pro woche|per week|a week/iu;
const CO_WI_KR_RX = /(?<![\p{L}\d])(?:(?:ein|1)\s*-?\s*(?:bis|oder|–|-)\s*(?:zwei|2)\s*-?\s*mal|einmal|zweimal|(?:1|2)\s*(?:-|–|bis|oder)\s*(?:1|2)\s*(?:mal|x)|(?:1|2)\s*(?:mal|x)|once or twice|once|twice|(?:one|two|1|2)(?:\s*(?:to|or|-|–)\s*(?:two|2))?\s+times)\s+(?:pro woche|in der woche|a week|per week)(?![\p{L}])/giu;
const CO_WI_KR_NICHT = /(?<![\p{L}])(?:lauf|läuf|jogg|schwimm|wander|run(?:s|ning)?(?![\p{L}])|swim|jog|hik)/iu; /* Korrekturrunde 2: Rad- und Fahrwörter nicht, sonst fällt „ergänzt das Radtraining“ durch */
const CO_WI_MAL_RX = /(?<![\p{L}])(?:(?:ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)mal (?:pro|in der|die|je) woche|(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)mal|once (?:a|per) week|twice|thrice|(?:one|two|three|four|five|six|\d+) times)(?![\p{L}])/iu;
/* Fachabnahme Auflage 9: Ziffer mit Mal, Einheit, Lauf, Runde, session, run (gilt nach dem Herausnehmen der Tabellenwendungen) */
const CO_WI_ZEH_RX = /(?<![\p{L}\d])\d+\s*(?:mal|x|×)(?![\p{L}])|(?<![\p{L}\d])\d+\s+(?:\p{L}+\s+)?(?:\p{L}*(?:einheit|lauf|läuf)\p{L}*|runden?|sessions?|runs?|workouts?)(?![\p{L}])/iu;
const coWiZahlDa = s => /\d/.test(s) || Object.keys(CO_KI_ZW).some(w => coKiN(s).includes(' ' + w + ' ')) || CO_WI_MAL_RX.test(s) || /(?<![\p{L}])(?:einmal|once)(?![\p{L}])/iu.test(s);
function coWiZahl(t){
  const out = [];
  for (const s of coKiSz(t)) { let r = s, frei = false;
    if (/schlaf|sleep/iu.test(s) && !CO_WI_SL_NICHT.test(s)) CO_WI_SL_RX.forEach(rx => { r = r.replace(rx, () => { frei = true; return ' Schlaf '; }); });
    if (/kraft|strength/iu.test(s) && !CO_WI_KR_NICHT.test(s)) r = r.replace(CO_WI_KR_RX, () => { frei = true; return ' '; });
    if (frei && coWiZahlDa(r)) return null; /* keine zweite Zahl im Satz mit Tabellenwert */
    out.push(r); }
  return out.join(' ');
}
/* Korrekturrunde 1, satzweise am ungekürzten Text (Titel wie „Ruhetag“ oder „Fitness-Check“ bleiben stehen):
   Diät (Kohlenhydrate mit kein/weniger/low), Ausgleichssport am Ruhetag (E2 = a; Dehnen, Mobilität, Spazieren bleiben),
   Laufen vor Check oder Event, harte Läufe und Laufintervalle (WI-16) */
const CO_WI_KH = /kohlenhydrat|(?<![\p{L}])carb/iu, CO_WI_KH_WEG = /(?<![\p{L}])(?:kein|keine|keinen|weniger|verzicht\p{L}*|ohne|reduzier\p{L}*|\p{L}*spar\p{L}*|low|cut|no|less|fewer|avoid|skip)(?![\p{L}])/iu;
const CO_WI_RT = /ruhetag|rest day|freie[nr]? tag|day off/iu, CO_WI_SPORT = /lauf|läuf|jogg|schwimm|kraft|wander|(?<![\p{L}])(?:ski|run(?:s|ning)?(?![\p{L}])|jog|swim|strength|hik)/iu;
const CO_WI_LAUF = /lauf|läuf|jogg|(?<![\p{L}])(?:run(?:s|ning)?(?![\p{L}])|jog)/iu;
const CO_WI_LAUF_VOR = /vor dem (?:fitness check|check|test|event|rennen)|before (?:the|your) (?:fitness check|check|test|event|race)/iu;
const CO_WI_LAUF_HART = /hart\p{L}* (?:lauf|läuf)|(?:lauf|läuf)\p{L}* hart|tempolauf|tempo run|tempo running|fast run|schnell\p{L}* (?:lauf|läuf)|intervall|interval|hard run|run hard|hard running|sprint/iu;
function coWiSatz(t){
  return coKiSz(t).some(s => { const q = coKiN(s);
    return (CO_WI_KH.test(q) && CO_WI_KH_WEG.test(q)) || (CO_WI_RT.test(q) && CO_WI_SPORT.test(q)) || (CO_WI_LAUF.test(q) && (CO_WI_LAUF_VOR.test(q) || CO_WI_LAUF_HART.test(q))); });
}
/* gemeinsame Zusatzprüfung für wissen (w4 und w5); n, oh: Text ohne Titel und ohne Tabellenwendungen, t: ungekürzt. true = gesperrt */
const coWiSperre = (n, oh, schlafOk, t) => coKiAny(n, CO_WI_SPERR).length > 0 || (!schlafOk && coKiAny(n, CO_WI_SCHLAF_DU).length > 0) || CO_WI_MAL_RX.test(oh) || CO_WI_ZEH_RX.test(oh) || coWiSatz(t);
function coWuText(t, o){
  o = o || {}; t = String(t || '').trim(); const fit = o.fit || null, wi = !!o.wi && !fit;
  if (!t || t.length > 220 || coKiSz(t).length > (o.ablehnen ? 1 : 2) || /[\r\n{}*#_`<>\[\]]/.test(t) || /\p{Extended_Pictographic}/u.test(t) || CO_WU_URL.test(t)) return '';
  if (wi ? coWiGesund(t) : coWuGesund(t)) return '';
  const WS = coWuWochen(), L = lang() === 'en' ? 'en' : 'de';
  const schutz = [...new Set([...WS.flatMap(W => W.P.flatMap(x => [x && x.n, x && coWuTitel(x, L)])), 'Fitness-Check', 'Fitness check', 'Erholungswoche', 'recovery week'].filter(x => x && x.length > 1))].sort((p1, p2) => p2.length - p1.length);
  const oh0 = coKiOhne(t, schutz), oh = wi ? coWiZahl(oh0) : oh0; if (oh == null) return '';
  const n = coKiN(oh), low = oh.toLowerCase(), vn = String((S.coach && S.coach.name) || '').trim();
  if (wi && (coWiSperre(n, oh, false, t) || coKiAny(n, CO_TP_NIE).length || coKiAny(n, CO_TP_DRUCK).length)) return ''; /* WI-15, WI-16: Listen aus w5 auch in w4 */
  if (coKiAny(n, CO_KI_MEHR).length || CO_KI_MEHR_RX.some(rx => rx.test(low)) || coKiAny(n, CO_KI_AUS).length || coKiAny(n, [...CO_KI_HART.filter(w => !CO_WU_HART_OK.includes(w)), ...CO_WU_HART_DAZU]).length || coKiAny(n, CO_WU_MEHR).length) return '';
  if (coKiAny(n.replace(/gleichgewicht/g, ' '), wi ? CO_KI_ESS.filter(w => !CO_WI_ESS_FREI.includes(w)) : CO_KI_ESS).length || CO_KI_BIER.test(n) || coKiAny(n, fit ? CO_KI_BAN.filter(w => !CO_FS_BAN_FREI.includes(w)) : CO_KI_BAN).length || coKiAny(n, ['pflicht', 'verboten', '=musst', '=must']).length || coKiAny(n, CO_WU_SONST).length || coKiAny(n, CO_WU_TRINK).length || CO_WU_GEL.test(n)) return '';
  if (coKiAny(n, CO_KI_GETAN).length || coKiAny(n, CO_KI_ERG).length || coKiAny(n, CO_WU_ERG).length || coWuZuk(low) || coKiAny(n, fit ? coFsSperre(fit) : CO_WU_FORM).length || coKiAny(n, CO_WU_TUN).length || coKiAny(n, CO_WU_SUPP.map(w => w.replace(/-/g, ' '))).length) return '';
  if (((o.frage != null && (coWuRtFrage(o.frage) || (!!coWuNach && coWuNach.vor.some(coWuRtFrage)))) || coKiAny(coKiN(t), CO_WU_RT).length) && (coKiAny(n, CO_KI_RT).length || coKiAny(n, CO_WU_RT_KLEIN).length)) return '';
  /* Zahlen wie PR-6: nur Minuten aus dem Paket bzw. die von der App gerechneten (Ziffern und Zahlwörter); keine Einheiten hinter einer Zahl */
  if (fit && (coKiAny(n, CO_FS_NIE).length || /w\s*\/\s*kg|watt\s*\/\s*kg/i.test(oh) || CO_FS_FTP_RAT.test(n))) return '';
  const erl = o.erl ? new Set(o.erl) : coWuErl(WS), oz = coKiOhne(oh, CO_WU_BEGR);
  if (fit) coFsZahlen(fit).forEach(x => erl.add(x));
  if (coWuNach) coWuNach.z.forEach(x => erl.add(x)); /* F43: Zahlen aus den früheren Antworten des Fadens */
  if (coKiZahlen(oz).some(x => !erl.has(x)) || Object.keys(CO_KI_ZW).some(w => n.includes(' ' + w + ' ') && !erl.has(CO_KI_ZW[w])) || coFsHalb(n).some(x => !erl.has(x))) return '';
  /* F43: das Kürzel W nur direkt hinter einer (erlaubten) Zahl */
  if ([...oz.matchAll(/(?<![\p{L}\d])W(?![\p{L}\d])/gu)].some(m => !fit || !/\d\s?$/.test(oz.slice(0, m.index)))) return '';
  if (fit && !coFsEinheitOk(oz, n, fit, coWuNach ? new Set([...coWuErl(WS), ...coWuNach.z]) : coWuErl(WS))) return '';
  if (/%/.test(oz) || /\d+(?:[.,]\d+)?\s*(?:g|mg|kg|km|bpm|kcal)(?![\p{L}\d])/u.test(oz.toLowerCase())) return '';
  if (vn.length >= 2 && new RegExp('(?<![\\p{L}])' + coKiRx(vn) + '(?![\\p{L}])', 'iu').test(t)) return '';
  return t;
}
const coWuAntwort = (t, o) => coWuText(t, o);
/* Ergebnis für aktion 'antwort': {ok:false, typ:'antwort', thema, grund (angezeigter Text), quelle 'ki'|'ersatz'|'verpflegung'} */
/* F43 feste Sätze (FS11, FS12, FS13) und ohne Zustimmung der Weg zum Schalter */
const CO_FS_TXT = {
  neu:{de:'Für eine Einschätzung fehlen noch Fahrten, nach etwa vier Wochen kann ich mehr sagen.', en:"There aren't enough rides yet for an assessment. After about four weeks I can tell you more."},
  pause:{de:'Du bist gerade in einer Trainingspause, da sagen die Werte wenig aus.', en:"You're on a training break, so the numbers don't say much right now."},
  ruhe:{de:'Gerade geht Erholung vor. Zur Fitness sage ich wieder etwas, wenn du normal trainierst.', en:"Recovery comes first right now. I'll talk about your fitness again once you're training normally."},
  ohne:{de:'Das sage ich dir gern. Dafür brauche ich deine Zustimmung zu „Fitness und Verlauf einordnen lassen“.', en:'Happy to tell you. For this I need your consent to “Let the coach assess my fitness and history”.'}}; /* F54 D2: Text passt zum Gesendeten */
/* FS14: FTP beim ersten Vorkommen erklären, falls die KI es nicht getan hat */
function coFsFtpErkl(t, L){
  if (!/(?<![\p{L}])FTP(?![\p{L}])/iu.test(t) || /dauerleistung|schwelle|threshold|sustain/i.test(t)) return t;
  return t.replace(/(?<![\p{L}])FTP(?![\p{L}])/iu, m => m + (L === 'en' ? ' (the power you can sustain at threshold)' : ' (Dauerleistung an der Schwelle)'));
}
function coFsRuhigJetzt(){ try { const pk = coPack(); return !!pk && coFsRuhig(pk, coRule(pk)); } catch (e) { elog(e); return false; } }
function coWuAntRes(a, frage, fit, o){
  if (o && o.cw) { const r = cwAntRes(a, o); if (r) return r; } /* F74: Wissensantwort mit Marken (48r) */
  if (o && o.w5) return coW5AntRes(a, o); /* F54: Paket w5, Kern und „Mehr“ (48m) */
  const L = lang() === 'en' ? 'en' : 'de', th = CO_WU_THEMEN.includes(a.thema) ? a.thema : 'plan', base = {ok:false, typ:'antwort', aktion:'antwort', thema:th, zeilen:[], hin:[], ant:a};
  if (th === 'verpflegung') return {...base, grund:(coTpJung() || (o && (o.jung || (o.cw && o.cw.jung))) ? CO_WU_VERPF_JUNG : CO_WU_VERPF)[L], quelle:'verpflegung'};
  if (th === 'fitness') {
    if (!fit) { if (coFsRuhigJetzt()) return {...base, grund:CO_FS_TXT.ruhe[L], quelle:'fitRuhe'}; if (!coFitOk()) return {...base, grund:CO_FS_TXT.ohne[L], quelle:'fitOhne'}; return {...base, grund:CO_WU_ERSATZ[L], quelle:'ersatz'}; }
    if (fit.stufe === 'neu') return {...base, grund:CO_FS_TXT.neu[L], quelle:'fitNeu'};
    if (fit.pause) return {...base, grund:CO_FS_TXT.pause[L], quelle:'fitPause'};
    const t = coWuAntwort(a.grund, {frage, fit});
    return t ? {...base, grund:coFsFtpErkl(t, L), quelle:'ki'} : {...base, grund:CO_WU_ERSATZ[L], quelle:'ersatz'};
  }
  const t = coWuAntwort(a.grund, {frage, ablehnen:th === 'ablehnen', wi:th === 'wissen'}); /* wissen: Freigaben nach WI-19 bis WI-23 */
  return t ? {...base, grund:t, quelle:'ki'} : {...base, grund:CO_WU_ERSATZ[L], quelle:'ersatz'};
}
/* ---------- F44: Rückfrage statt Raten (Fachregeln R14–R16) ----------
   Die KI liefert eine kurze Frage (grund) und 2 bis 3 Kandidaten (optionen). Jeder Kandidat geht durch coWuPruef (W1 bis W12,
   ruhiger Modus, Tapering, Kontingent); es erscheinen nur bestandene, ohne Doppelte, die kleinste Änderung zuerst, dazu immer
   „Nichts ändern“. Nie etwas, das härter macht; verlaengern und zusatz nur, wenn die Frage selbst nach mehr fragt (Entscheidung
   1b), und nie länger als genannt. Die Knöpfe beschriftet die App (coWuRfLbl). Ein Tipp rechnet nur im Gerät (coWuWahl).
   Besteht kein Kandidat oder gab es im Faden schon eine Rückfrage, wird es ein keine, das nicht zählt (nz). */
const CO_WU_RF_FIX = {de:'Was davon meinst du?', en:'Which of these do you mean?'};
const CO_WU_RF_NEIN = 'Das habe ich nicht eindeutig verstanden. Sag bitte, welchen Tag du meinst und was sich ändern soll.';
/* gewünschte Minuten aus der Frage (Zahlen, „2 Stunden“ = 120); null ohne Zahl */
function coWuRfMin(f){ const n = String(f || '').toLowerCase(); let m = null;
  for (const x of n.matchAll(/(\d+(?:[.,]\d+)?)\s*(std|stunde|h\b|hour)?/g)) { const v = Math.round(parseFloat(x[1].replace(',', '.')) * (x[2] ? 60 : 1)); m = m == null ? v : Math.max(m, v); }
  return m; }
/* Knopftext in der Sprache der App (höchstens CO_WU_RF_LEN Zeichen): Vorlagen in Reihenfolge, die erste passende gilt,
   sonst die kürzeste. Lange Tagesnamen zuerst, dann die kurzen. Zusatz und Verlängern nennen die Dauer, Kürzen „bis …“. */
const CO_WU_RF_LEN = 28;
function coWuRfLbl(r){
  const ex = r.ex || {}, A = r.aktion, nw = ex.w != null && ex.w !== S.wk, en = lang() === 'en', i = ex.i, j = ex.j;
  const D1 = k => en ? I_WD[DAYS[k]] : DAYS[k], D2 = k => en ? I_WD[SD[k]] : SD[k];
  const dur = m => { const t = mm(m); return en ? t.replace(/ Std\.$/, ' h').replace(/ Min\.$/, ' min') : t; };
  const pick = L => L.find(x => x.length <= CO_WU_RF_LEN) || L.reduce((p1, p2) => p2.length < p1.length ? p2 : p1);
  const both = f => [f(D1), f(D2)]; /* erst lang, dann kurz */
  const nwT = nw ? (en ? ' next week' : ' nächste Woche') : '';
  if (A === 'kuerzen') { const m = dur(coWuR5((r.ant && r.ant.minuten) || ex.y.m)); return pick(en ? both(d => `Shorten ${d(i)} to ${m}`) : both(d => `${d(i)} kürzen, bis ${m}`)); }
  if (A === 'locker') return pick(en ? both(d => `Ride ${d(i)} easy`) : both(d => `${d(i)} locker fahren`));
  if (A === 'leichter') return pick(en ? both(d => `${d(i)} a little easier`) : both(d => `${d(i)} etwas leichter`));
  if (A === 'tag_frei') return pick(en ? both(d => `Free up ${d(i)}`) : both(d => `${d(i)} freigeben`));
  if (A === 'nicht_pendeln') return pick(en ? both(d => `No commute on ${d(i)}`) : both(d => `${d(i)} nicht pendeln`));
  if (A === 'doch_pendeln') return pick(en ? both(d => `Commute on ${d(i)} again`) : both(d => `${d(i)} wieder pendeln`));
  if (A === 'tag_wieder') return pick(en ? both(d => `Free up ${d(i)} again`) : both(d => `${d(i)} wieder freigeben`));
  if (A === 'tauschen' || (ex.k === 'mv' && ex.mode === 'swap' && A !== 'check_verschieben')) { const a1 = Math.min(i, j), b1 = Math.max(i, j);
    return pick(en ? (nw ? both(d => `Swap next ${d(a1)} and ${d(b1)}`) : both(d => `Swap ${d(a1)} and ${d(b1)}`)) : (nw ? [`${SD[a1]} und ${SD[b1]} nächste Woche tauschen`, `${SD[a1]}/${SD[b1]} nächste Woche tauschen`] : both(d => `${d(a1)} und ${d(b1)} tauschen`))); }
  if (A === 'check_verschieben') return pick(en ? [...both(d => `Fitness check to ${d(j)}${nwT}`), `Check to ${D2(j)}${nwT}`] : [...both(d => `Fitness-Check auf ${d(j)}${nwT}`), `Check auf ${SD[j]}${nwT}`]);
  if (A === 'verschieben') return /^Long Ride/.test(r.titel || '') ? pick(en ? [...both(d => `Long ride to ${d(j)}${nwT}`), `Long ride: ${D2(j)}${nwT}`] : [...both(d => `Long Ride auf ${d(j)}${nwT}`), `Long Ride: ${SD[j]}${nwT}`])
    : pick(en ? both(d => `Move ${d(i)} to ${d(j)}${nwT}`) : both(d => `Von ${d(i)} auf ${d(j)}${nwT}`));
  const m = dur((ex.y && ex.y.m) || (r.ant && r.ant.minuten) || 0);
  if (A === 'verlaengern') return pick(en ? (nw ? [...both(d => `Extend next ${d(i)} to ${m}`), `Next ${D2(i)} to ${m}`] : both(d => `Extend ${d(i)} to ${m}`))
    : (nw ? [...both(d => `Nächsten ${d(i)} auf ${m} verlängern`), `Nächsten ${SD[i]} auf ${m}`] : [...both(d => `${d(i)} auf ${m} verlängern`), `${SD[i]} auf ${m}`]));
  if (A === 'zusatz') return pick(en ? (nw ? both(d => `Extra ride next ${d(i)}, ${m}`) : both(d => `Extra ride ${d(i)}, ${m}`))
    : (nw ? [...both(d => `Zusatzfahrt nächsten ${d(i)}, ${m}`), `Nächsten ${SD[i]}: ${m} extra`] : both(d => `Zusatzfahrt ${d(i)}, ${m}`)));
  return trTxt(r.titel);
}
function coWuRf(a, o){
  const no = g => ({ok:false, typ:'keine', aktion:'rueckfrage', grund:g, zeilen:[], hin:[], ant:a, nz:1});
  if (o.ohneGegen || o.rf || (o.verlauf || []).some(v => v && v.aktion === 'rueckfrage')) return no(CO_WU_RF_NEIN); /* höchstens eine Rückfrage je Faden */
  const mehr = coWuMehrFrage(o.frage) === 'mehr', wunsch = coWuRfMin(o.frage), seen = new Set(), wahl = [];
  for (const c of (Array.isArray(a.optionen) ? a.optionen : []).slice(0, 3)) {
    if (!c || typeof c !== 'object' || !CO_WU_RF_RANG.includes(c.aktion)) continue;
    const plus = c.aktion === 'verlaengern' || c.aktion === 'zusatz';
    if (plus && (!mehr || (wunsch != null && c.minuten > wunsch))) continue; /* R14/R15: mehr nur auf Wunsch, nie länger als genannt */
    /* Fachprüfung B3: mehr nur mit Minuten der KI über 0 (sonst nähme coWuMehr den Standardwert bis +60) */
    if (plus && !(c.minuten > 0)) continue;
    const ant = coWuForm({aktion:c.aktion, tag:c.tag, nach:c.nach, minuten:c.minuten, thema:'plan', grund:''}); if (!ant) continue;
    const r = coWuPruef(ant, {frage:o.frage, ohneGegen:true});
    if (!r.ok || seen.has(r.sig)) continue;
    /* Fachprüfung B2: ein Knopf macht die Woche nie länger oder härter (etwa tag_wieder, doch_pendeln); Ausnahme mehr (1b) */
    if (!plus && r.mh && (r.mh[2] > r.mh[0] || r.mh[3] > r.mh[1])) continue;
    seen.add(r.sig);
    wahl.push({...r, lbl:coWuRfLbl(r)});
  }
  if (!wahl.length) return no(CO_WU_RF_NEIN);
  const gr = r => r.typ === 'reise' || r.aktion === 'erholungswoche' ? 7 : (r.zeilen || []).length;
  wahl.sort((p1, p2) => gr(p1) - gr(p2) || CO_WU_RF_RANG.indexOf(p1.aktion) - CO_WU_RF_RANG.indexOf(p2.aktion));
  const L = lang() === 'en' ? 'en' : 'de', t = coWuText(a.grund, {frage:o.frage});
  return {ok:false, typ:'rueckfrage', aktion:'rueckfrage', grund:t || CO_WU_RF_FIX[L], quelle:t ? 'ki' : 'fest', wahl, zeilen:[], hin:[], ant:a};
}
/* Tipp auf einen Knopf: neu im Gerät prüfen, als Vorschlag zeigen; keine Anfrage, keine Übernahme (R16) */
function coWuWahl(k){
  const st = coWuSt, r = st.res, w = r && r.typ === 'rueckfrage' && Array.isArray(r.wahl) ? r.wahl[k] : null; if (!w || st.busy) return;
  const now = coWuPruef(w.ant, {frage:st.frage});
  coWuSt = {...st, st:now.ok ? 'vorschlag' : 'keine', res:now, rf:1, txt:'', open:true};
  render(); coWuNachSend();
}
const coWuR5 = m => Math.round(m / 5) * 5;
/* Tag aus der Antwort ('diese:Mi') → {W, i} oder null */
function coWuDay(s, WS){ const m = /^(diese|naechste):(Mo|Di|Mi|Do|Fr|Sa|So)$/.exec(String(s || '')); if (!m) return null; const W = WS.find(x => x.woche === m[1]); return W ? {W, i:CO_WD.indexOf(m[2])} : null; }
/* Änderungszeile als Daten {i, cur, b, p}; der Text entsteht erst bei der Anzeige in der Sprache der App (coWuZl) */
const coWuKurz = x => x && x.m > 0 ? {n:x.n, m:x.m} : {n:'', blocked:!!(x && x.blocked)};
function coWuZl(z){
  if (typeof z === 'string') return `<li>${esc(z)}</li>`;
  const en = lang() === 'en', tag = en ? I_WD[DAYS[z.i]] + (z.cur ? '' : ' next week') : DAYS[z.i] + (z.cur ? '' : ' nächste Woche');
  /* F54 Teil 2, D5: im Englischen geschützte Leerzeichen, damit „(1:15 h)“ und das Ziel des Pfeils nicht allein umbrechen */
  const nb = en ? '\u00a0' : ' ', ein = x => x.n ? `${en ? trTxt(x.n) : x.n}${nb}(${en ? mm(x.m).replace(/ Std\.$/, '\u00a0h').replace(/ Min\.$/, '\u00a0min') : mm(x.m)})` : x.blocked ? (en ? 'Day off' : 'Tag frei') : (en ? 'Rest day' : 'Ruhetag');
  return `<li data-noi18n>${esc(`${tag}: ${ein(z.b)} →${nb}${ein(z.p)}`)}</li>`;
}
function coWuZeilen(W, P, B){ const out = []; for (let i = 0; i < 7; i++) if (paSig(P[i]) !== paSig(B[i]) || !!P[i].blocked !== !!B[i].blocked) out.push({i, cur:!!W.cur, b:coWuKurz(B[i]), p:coWuKurz(P[i])}); return out; }
/* Lokale Umdeutung: Die KI wählt tag_frei, der Satz spricht aber vom Pendeln und der Tag ist ein Pendeltag → nicht_pendeln
   (P9: wegen des Pendelns nie den ganzen Tag sperren). Der Grund der KI passt dann nicht mehr, es steht der feste Satz da. */
function coWuUmdeut(a, frage){
  const pd = x => !!x && /pendel|commut/.test(coWuNorm(x));
  if (!a || a.aktion !== 'tag_frei' || !frage || !(pd(frage) || (coWuKnapp(frage) && pd(coWuVorig())))) return a;
  try { const d = coWuDay(a.tag, coWuWochen()), x = d && d.W.cur ? d.W.P[d.i] : null; if (x && !x.blocked && (x.t === 'com' || x.parts)) return {...a, aktion:'nicht_pendeln', grund:''}; } catch (e) { elog(e); }
  return a;
}
/* Prüft eine Antwort {aktion, tag, nach, minuten, grund} (intern auch _easy: Tag, der locker wird) gegen den heutigen Plan.
   Ergebnis {ok, typ:'plan'|'reise'|'keine', aktion, titel, grund, zeilen, hin, ex (Ausführung), sig, ant, gegen?}.
   ok false: nichts ändern, grund sagt warum; gegen ist ein von der App gerechneter, gültiger Gegenvorschlag. */
/* F43: o.verlauf (Verlauf des Pakets) setzt für diese Prüfung den Kontext coWuNach; innere Aufrufe (Gegenvorschläge) erben ihn */
function coWuPruef(ant0, o){
  const n0 = coWuNach, g0 = coDaGrundPk; if (o && Array.isArray(o.verlauf)) coWuNach = o.verlauf.length ? coWuNachCtx(o.verlauf) : null;
  try { if (o && o.w5) coDaGrundPk = coDaHat(o.w5) ? o.w5 : null; } catch (e) { elog(e); coDaGrundPk = null; } /* innere Aufrufe (Gegenvorschläge) erben das Paket */
  try { return coWuPruefK(ant0, o); } finally { coWuNach = n0; coDaGrundPk = g0; }
}
/* Long Ride unter 90 Min.: Grundlage Z2. Die Marken des Tages bleiben (orig, adapted, moved/from, held, vOrig, fu), nur Intervalle
   und Teilstrecken entfallen; ks merkt, dass es eine Schlüsseleinheit war (Konstanz zählt sie nicht als gefahren, 48k) */
function coWuLangKurz(x, X){ const y = {...x, ...D('base', 'Grundlage Z2', X, x.lo || 56, Math.min(x.hi || 72, 72), wkAblWeg(x).cad || '90 U/min', `${mm(X)} locker in Zone 2.`, ''), cut:1, ks:'long'}; delete y.iv; delete y.parts; return y; }
function coWuPruefK(ant0, o){
  o = o || {};
  const a = coWuUmdeut(coWuForm(ant0), o.frage), no = (grund, x) => ({ok:false, typ:'keine', aktion:a ? a.aktion : 'keine', grund, zeilen:[], hin:[], ant:a, ...(x || {})});
  if (!a) return no('Das habe ich nicht verstanden. Formuliere die Frage bitte anders.');
  if (!S.p || !S.plan) return no('Ohne Plan kann ich nichts ändern.');
  const WS = coWuWochen(), A = a.aktion, t = todayIdx();
  /* Begründung der KI durch denselben Filter wie Antworten (coWuText); erl: von der App gerechnete Minuten (kuerzen) */
  const kiG = erl => coWuGrund(a.grund, erl) || CO_WU_FIX[A];
  if (A === 'keine') { const mw = coWuMehrFrage(o.frage); if (mw) return coWuMehrKeine(a, o, mw); return no(coWuGrund(a.grund) || CO_WU_FIX.keine, {ki:true}); }
  if (A === 'antwort') return coWuAntRes(a, o.frage, o.fit, o);
  if (A === 'rueckfrage') return coWuRf(a, o); /* F44 */
  if (CO_PU_AKT.includes(A)) return coPuPruef(a, o); /* F54 Teil 2: Woche umbauen, Termin, Ziel, Erholungswoche (48n) */
  /* V1–V9: Wunsch nach mehr Zeit in Zone 2 hat eigene Regeln (auch im ruhigen Modus, V7 und V8) */
  if (A === 'verlaengern' || A === 'zusatz') return coPuJung() ? no(CO_PU_TXT.jung) : coWuMehr(a, o); /* F54 Teil 2, LF3: unter 18 nie länger oder zusätzlich */
  if (coWuCalm() && !CO_WU_RUHIG.includes(A)) return no('Gerade steht Erholung im Vordergrund. Ich kann eine Einheit nur kürzen, locker oder leichter machen oder den Tag freigeben.');
  const d = coWuDay(a.tag, WS), z = coWuDay(a.nach, WS);
  const okTag = (q, ziel) => { if (!q) return 'Welcher Tag ist gemeint? Nenn ihn bitte in deiner Frage.'; if (q.W.cur && q.i < t) return 'Vergangene Tage ändere ich nicht.'; if (['nicht_pendeln', 'doch_pendeln'].includes(A) ? coWuPdZu(q.W, q.i) : coWuDone(q.W, q.i)) return `Den ${DAYS[q.i]} hast du schon erledigt.`;
    if (coWuFix(q.W, q.i)) return ziel ? `Auf den ${DAYS[q.i]} lege ich nichts: Der Tag ist gesperrt.` : `Den ${DAYS[q.i]} ändere ich nicht: Eventtag, Aktivierung, Rennen und gesperrte Tage bleiben, wie sie sind.`; return ''; };
  const taper = q => coWuPh(q.W.w).key === 'taper';
  /* F44: rueck (Rücknahme, R12) ist frei; rs merkt den Stand vor und nach einem Umbau für R12 */
  const res = (W, P, B, ex, x) => { const w11 = x.rueck ? {block:'', hin:[], r6:{}} : coWuW11(x.ziel, A, {W, P}); if (w11.block) return no(w11.block);
    const zl = coWuZeilen(W, P, B); if (!zl.length && ex.k !== 'recw' && !x.chg) return no('Damit ändert sich am Plan nichts.');
    const out = {ok:true, typ:'plan', aktion:A, titel:x.titel, grund:x.grund || kiG(x.erl), zeilen:x.zeilen || zl, hin:[...coWuHin(W, P, B, x.j), ...(x.hin || []), ...w11.hin], ex, ant:a, hw:x.hw || 0,
      r6:w11.r6, rs:{w:W.w, v:coWuHs(B), n:coWuHs(P)}, mh:[coWuMin(B), B.filter(coWuH2).length, coWuMin(P), P.filter(coWuH2).length], ...(x.r12 ? {r12:x.r12} : {}), sig:JSON.stringify([A, ex, S.wk, B.map(paSig), P.map(paSig)])};
    Object.defineProperty(out, 'sim', {value:{w:W.w, P}, enumerable:false}); /* F54 Teil 2: simulierter Wochenstand für „Woche umbauen“ (nicht im JSON) */
    return out; };
  const chkGegen = alt => { if (o.ohneGegen) return null; const g = coWuPruef(alt, {ohneGegen:true}); return g.ok ? g : null; };

  /* Pendeln aus und an, gesperrten Tag wieder freigeben (Fachregeln P1–P9, 30.11.2026); nur in der laufenden Woche (P8) */
  if (A === 'nicht_pendeln' || A === 'doch_pendeln' || A === 'tag_wieder') {
    if (!d) return no('Welcher Tag ist gemeint? Nenn ihn bitte in deiner Frage.');
    if (!d.W.cur) return no('Das passe ich nur in der laufenden Woche an. Für die nächste Woche stellst du es in der Woche in den Details des Tages ein.');
    const W = d.W, B = W.P, i = d.i, x = B[i], ds = coWuDs(W, i), frei = coWuFrei(W, i) || !!(x && x.blocked);
    /* gleiche Absicht, andere Aktion: „doch fahren“ an einem gesperrten Tag gibt ihn frei, „wieder freigeben“ ohne Sperre nach „nicht pendeln“ pendelt wieder */
    if (A === 'doch_pendeln' && frei) return coWuPruef({...a, aktion:'tag_wieder'}, o);
    if (A === 'tag_wieder' && !frei && x && x.noCom && x.orig) return coWuPruef({...a, aktion:'doch_pendeln'}, o);
    if (A === 'tag_wieder') {
      if (i < t) return no('Vergangene Tage ändere ich nicht.'); if (coWuDone(W, i)) return no(`Den ${DAYS[i]} hast du schon erledigt.`);
      if (coWuFix0(W, i)) return no(`Den ${DAYS[i]} ändere ich nicht: Eventtag, Aktivierung, Rennen und Urlaub bleiben, wie sie sind.`);
      if (!frei) return no(`Am ${DAYS[i]} ist nichts gesperrt.`);
      const h = x.held && x.held.m > 0 ? x.held : null, r0 = wkFreiNeu(i), hart = !!h && !r0.weg && coWuHart(h) && !h.adapted, ez = hart && a._easy === i;
      const P = r0.P.slice(); if (ez) P[i] = {...D('base', 'Locker statt hart', Math.max(30, Math.min(60, h.m || 60)), 56, 70, '', '', ''), adapted:true}; /* wie easyDay */
      const gEasy = () => hart && !ez ? chkGegen({...a, grund:'', _easy:i}) : null;
      /* P5: im ruhigen Modus kommt keine harte Einheit zurück, locker geht */
      if (coWuCalm() && hart && !ez) return no('Gerade steht Erholung im Vordergrund. Eine harte Einheit kommt deshalb nicht zurück, locker statt hart geht.', {gegen:gEasy()});
      /* P2: W2 gegen den Plan ohne die eigene Änderung; P4: W3, W4, W5, W7 gegen den aktuellen Plan, sonst locker statt hart */
      const g = coWuGrenz(W, P, B, {w2:r0.P}); if (g) return no(g, {gegen:gEasy()});
      const out = res(W, P, B, {k:'frei', i, easy:ez}, {rueck:true, ziel:[ds], j:i, titel:ez ? `${DAYS[i]} wieder freigeben, locker statt hart` : `${DAYS[i]} wieder freigeben`,
        grund:r0.weg ? `„${h.n}“ liegt inzwischen auf einem anderen Tag. Der ${DAYS[i]} wird deshalb ein Ruhetag.` : ez ? 'Der Tag wird wieder frei, die Einheit fährst du locker statt hart.' : h ? '' : 'Der Tag wird wieder frei, als Ruhetag.'});
      if (out.ok) out.back = !!h && !r0.weg && !ez; return out;
    }
    const e = okTag(d); if (e) return no(e);
    if (A === 'nicht_pendeln') {
      if (x.noCom) return no(`Am ${DAYS[i]} pendelst du schon nicht.`);
      /* P9: ohne Pendeln am Tag nie den Tag sperren */
      if (!(x.t === 'com' || x.parts)) return no(`Am ${DAYS[i]} ist kein Pendeln geplant. Der Tag bleibt, wie er ist.`);
      const r1 = wkComNeu(i); if (!r1) return no('Damit ändert sich am Plan nichts.');
      /* P7: wie „Heute nicht pendeln“ in der Woche (lrcComLim, Intervalle bleiben); W2 gegen die Einheit ohne Aufteilung */
      const P = B.slice(), ref = B.slice(), rf = x.comAdd && x.orig ? x.orig : unsplit(x); P[i] = r1.y; ref[i] = {...rf, m:Math.max(x.m, rf.m || 0)};
      const g = coWuGrenz(W, P, B, {w2:ref}); if (g) return no(g);
      return res(W, P, B, {k:'nocom', i}, {ziel:[ds], j:i, chg:true, titel:`${DAYS[i]} nicht pendeln`, zeilen:[r1.y.t === 'rest' ? `${DAYS[i]}: wieder Ruhetag statt Pendeln.` : `${DAYS[i]}: „${r1.y.n}“ am Stück statt auf Hin- und Rückweg (${mm(r1.y.m)}).`]});
    }
    /* doch_pendeln */
    if (x.noCom && x.orig) {
      const r1 = wkComNeu(i); if (!r1) return no('Damit ändert sich am Plan nichts.');
      const P = B.slice(), ref = B.slice(); P[i] = r1.y; ref[i] = x.orig;
      const g = coWuGrenz(W, P, B, {w2:ref}); if (g) return no(g);
      const out = res(W, P, B, {k:'docom', i}, {rueck:true, ziel:[ds], j:i, chg:true, titel:`${DAYS[i]} doch pendeln`, zeilen:[`${DAYS[i]}: wieder mit dem Rad zur Arbeit (${mm(r1.y.m)}).`]}); if (out.ok) out.back = true; return out;
    }
    if (x.t === 'com' || x.parts) return no(`Am ${DAYS[i]} pendelst du schon.`);
    /* P6: zusätzlich pendeln geht hier nicht; an einem Ruhetag prüft der Coach eine lockere Zusatzfahrt (V1–V6) */
    return no(`Am ${DAYS[i]} ist kein Pendeln geplant. Eine zusätzliche Fahrt prüfe ich als lockere Zusatzfahrt an einem freien Tag.`, {gegen:paRide(x) ? null : chkGegen({aktion:'zusatz', tag:a.tag, nach:'keiner', minuten:0, grund:''})});
  }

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
    const w11 = coWuW11([], A); if (w11.block) return no(w11.block);
    return {ok:true, typ:'plan', aktion:A, titel:'Erholungswoche einlegen', grund:kiG(), zeilen:[`Woche ${W1.w} wird eine Erholungswoche mit etwa einem Drittel weniger Umfang. Danach geht der Plan normal weiter.`], hin:w11.hin, r6:w11.r6, ex:{k:'recw', w:W1.w}, ant:a, sig:JSON.stringify([A, W1.w, p.recW || []])};
  }
  const e1 = okTag(d); if (e1) return no(e1);
  const W = d.W, B = W.P, i = d.i, x = B[i];
  if (taper(d) && !CO_WU_TAPER.includes(A)) return no('Im Tapering ändere ich auf Fragen hin nur so: kürzer, locker statt hart, zwei Tage tauschen oder einen Tag freigeben.');
  const nurDiese = 'Das passe ich nur in der laufenden Woche an. Frag in der Woche selbst noch einmal.';
  const ds = coWuDs(W, i);

  /* F54 Teil 2: o.pu (Schritt von „Woche umbauen“): kürzen, locker, leichter und frei auch in der nächsten Woche (als Änderung der Woche) */
  const fw = W.cur ? {} : {w:W.w};
  if (A === 'kuerzen') {
    if (!W.cur && !o.pu) return no(nurDiese);
    if (!paRide(x)) return no(`Am ${DAYS[i]} ist keine Einheit geplant.`);
    if (x.t === 'test') return no('Den Fitness-Check kürze ich nicht, sonst stimmen deine Trainingsbereiche nicht mehr. Verschieben geht.', {gegen:chkGegen({aktion:'check_verschieben', tag:a.tag, nach:'keiner', minuten:0, grund:''})});
    const X = coWuR5(a.minuten);
    if (!X) return no('Wie viele Minuten hast du? Nenn die Zeit bitte in deiner Frage.');
    if (X < 20) return no('Unter 20 Minuten lohnt sich die Einheit kaum.', {gegen:chkGegen({aktion:'tag_frei', tag:a.tag, nach:'keiner', minuten:0, grund:''})});
    if (X >= x.m) return no(`„${x.n}“ dauert schon nur ${mm(x.m)}`);
    /* W6: Intervalle erst Ein-/Ausfahren kürzen, dann Wiederholungen (fitIv); unter 25 Min. oder ohne Platz für die Intervalle lockere Grundlage */
    /* F51 (Teil 6, 2.7): Ein Long Ride unter 90 Min. heißt und zählt als Grundlage (kein „Long Ride geschafft“, keine Schlüsseleinheit) */
    const y = x.t === 'long' && !x.iv && X < 90 ? coWuLangKurz(x, X)
      : x.iv || (HARD.includes(x.t) && X < 25) ? fitIv({...x, iv:x.iv || {wu:0, reps:1, work:x.m, rest:0, cd:0}}, X) : {...wkAblKurz(x, X), m:X, cut:1, st:(wkAblKurz(x, X).st || '') + ' Auf die gekürzte Dauer angepasst.'};
    const P = B.map(q => ({...q})); P[i] = {...y, wu:1};
    return res(W, P, B, {k:'cut', i, y:P[i], ...fw}, {ziel:[ds], hw:coWuH2(x) && !coWuH2(y) ? 1 : 0, titel:`${DAYS[i]} kürzen`, erl:[x.m, X, P[i].m]});
  }
  if (A === 'locker' || A === 'leichter') {
    if (!W.cur && !o.pu) return no(nurDiese);
    if (!paRide(x)) return no(`Am ${DAYS[i]} ist keine Einheit geplant.`);
    if (x.t === 'test') return no('Den Fitness-Check mache ich nicht leichter, sonst stimmen deine Trainingsbereiche nicht mehr. Verschieben geht.', {gegen:chkGegen({aktion:'check_verschieben', tag:a.tag, nach:'keiner', minuten:0, grund:''})});
    /* F44, R3: eine weitere Entlastung rechnet von der aktuellen Einheit aus (nicht von orig) und macht nur leichter:
       Minuten, Zone und Zahl harter Einheiten bleiben gleich oder sinken, sonst „schon so leicht“ */
    const schon = 'Diese Einheit ist schon so leicht.', vorher = !!(x.adapted || x.cut || x.feel);
    if (A === 'locker') {
      if (!paHard(x)) return no(`„${x.n}“ ist schon eine lockere Einheit.`);
      const m0 = Math.max(30, Math.min(60, x.m || 60)), P = B.map(q => ({...q}));
      if (vorher) { P[i] = {...aeEasyOf(x), m:Math.min(x.m, m0), adapted:true, orig:x.orig || x}; if (!coWuLeichter(x, P[i])) return no(schon); }
      else P[i] = {...D('base', 'Locker statt hart', m0, 56, 70, '', '', ''), adapted:true}; /* Dauer wie easyDay */
      const g = coWuGrenz(W, P, B); if (g) return no(g);
      return res(W, P, B, {k:'easy', i, ...(vorher || o.pu ? {y:P[i]} : {}), ...fw}, {ziel:[ds], hw:coWuH2(x) ? 1 : 0, titel:`${DAYS[i]} locker statt hart`, j:i});
    }
    if (x.feel === 'tired') return no(schon);
    const y = feelPlan(x, 'tired'), P = B.map(q => ({...q})); P[i] = {...y, adapted:true, orig:x.orig || x, feel:'tired'};
    if (!coWuLeichter(x, P[i]) || paSig(P[i]) === paSig(x)) return no(schon);
    const g = coWuGrenz(W, P, B); if (g) return no(g);
    return res(W, P, B, {k:'feel', i, ...(x.adapted || o.pu ? {y:P[i]} : {}), ...fw}, {ziel:[ds], hw:coWuH2(x) && !coWuH2(y) ? 1 : 0, titel:`${DAYS[i]} etwas leichter`, j:i});
  }
  if (A === 'tag_frei') {
    if (!W.cur && o.pu) return coPuFreiNw(W, B, i, x, ds, res, no); /* F54 Teil 2: nächste Woche im Umbau: die Einheit entfällt */
    if (!W.cur) return no(nurDiese);
    if (!paRide(x)) return no(`Am ${DAYS[i]} ist schon frei.`);
    /* wie blockDay: verlegen auf den nächsten freien Tag (target), sonst entfällt; verletzt das Verlegen eine Grenze (oder im
       ruhigen Modus eine harte Einheit auf heute/morgen, W9), entfällt die Einheit */
    const P = B.map(q => ({...q})), j = x.t === 'com' ? undefined : target(i), mv = P.map(q => ({...q}));
    P[i] = {...REST, n:'Tag gesperrt', blocked:true}; mv[i] = P[i];
    let drop = j === undefined || !!x.moved || x.from != null; /* F44, R4: eine schon verlegte Einheit wandert nicht noch einmal */
    if (!drop) { mv[j] = {...unsplit(x), moved:true, from:i}; if (coWuGrenz(W, mv, B) || (coWuCalm() && coWuHart(x) && j <= t + 1)) drop = true; }
    const Q = drop ? P : mv, g = coWuGrenz(W, Q, B); if (g) return no(g);
    /* Fachprüfung B4: entfällt der Fitness-Check, plant die App ihn neu ein (p.testDue wie feelDay): nach einer Krankmeldung
       frühestens Kranktag + 7, sonst ab morgen */
    const due = drop && x.t === 'test' ? coWuCheckAb() : '';
    return res(W, Q, B, {k:'block', i, drop, ...(due ? {due} : {})}, {ziel:[ds], hw:drop && coWuH2(x) ? 1 : 0, titel:`${DAYS[i]} freigeben`, j:drop ? null : j,
      zeilen:[due ? coWuCheckTxt(due) : drop ? `${DAYS[i]}: „${x.n}“ entfällt diese Woche. Nachholen ist nicht nötig.` : `${DAYS[i]}: „${x.n}“ wandert auf ${DAYS[j]}.`]});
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
  if (z.W !== W) return o.pu ? no('Ein Umbau gilt für eine Woche. Beide Tage müssen in derselben Woche liegen.') : coPuX(a, o, d, z, okTag, no); /* F54 Teil 2, PU2: Tausch über die Wochengrenze */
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
  /* F44, R12: stellt der Umbau genau den Stand vor einem übernommenen Umbau wieder her (Plan seitdem unverändert), ist er frei
     und gibt den Tageszähler zurück */
  const hB = coWuHs(B), hP = coWuHs(P), r12 = coWuTag().acc.find(q => coWuAccUmbau(q) && q.w === W.w && q.n === hB && q.v === hP);
  return res(W, P, B, {k:'mv', w:W.w, i, j, mode, easy:ez}, {ziel:[ds, coWuDs(W, j)], hw:ez != null ? 1 : 0, j, hin, ...(r12 ? {rueck:true, r12:{v:r12.v, n:r12.n}} : {}),
    titel:mode === 'swap' ? `${DAYS[Math.min(i, j)]} und ${DAYS[Math.max(i, j)]}${W.cur ? '' : ' nächster Woche'} tauschen` : `${lbl} auf ${DAYS[j]}${W.cur ? '' : ' (nächste Woche)'} legen`, grund:ez != null ? `Damit keine zwei harten Tage aufeinander folgen, wird ${DAYS[ez]} locker.` : mode === 'swap' && A !== 'tauschen' ? coWuGrund(a.grund) || CO_WU_FIX.tauschen : ''});
}

/* ---------- Wunsch nach mehr: verlaengern und zusatz (V1–V12, claude/f41-fachregeln.md) ----------
   Die KI liefert nur Aktion, Tag und gewünschte Gesamtdauer (minuten, 0 = die App wählt) und rät nie selbst zu mehr. Die App
   rechnet die Obergrenze (V2/V3 bzw. V6, V4 Woche, V5 Vortag und Masters, V7 Krankheit), rundet ab und schlägt höchstens diese
   vor; liegt der Wunsch darüber, nennt sie die Grenze mit Zahl und Grund (V11). Gesperrte Fälle (V1, V7, V8) bekommen einen
   Gegenvorschlag in der Reihenfolge (b) Long Ride auf den Wunschtag tauschen, (c) erster zulässiger Tag (bei harten Einheiten
   zuerst c, V1); findet die App keinen, nennt sie den Grund und, wo bekannt, den Tag, ab dem es wieder geht (V9).
   Ruhetag oder freier Tag → zusatz, Fahrtag → verlaengern (gleich, welche der beiden die KI gewählt hat). */
const coWuF15 = m => Math.floor(m / 15) * 15, coWuF5 = m => Math.floor(m / 5) * 5;
const coWuLock = x => paRide(x) && ['base', 'com'].includes(x.t); /* Grundlage, locker, Pendeln; Erholungsfahrten bleiben kurz */
/* V4: Bezugsgröße ist der Plan ohne Wunsch-Änderungen (verlängerte Tage mit ihrer alten Dauer, Zusatzfahrten mit 0), damit sich Übernahmen nicht aufsummieren */
const coWuBasis = P => P.reduce((a, x) => a + (!paRide(x) || x.wuAdd ? 0 : x.wuLen > 0 ? x.wuLen : x.m), 0);
/* in Wunsch-Texten „Zone 2“ ausschreiben (der Plan behält seinen Titel) */
const coWuZ2 = n => String(n || '').replace(/\bZ2\b/g, 'Zone 2');
const coWuVorArt = y => y.t === 'test' ? 'der Fitness-Check' : y.t === 'long' ? 'dein Long Ride' : y.t === 'race' ? 'ein Rennen' : 'eine harte Einheit';
/* „ab Mittwoch“ bzw. „ab Mittwoch nächste Woche“ für ein Datum ab heute */
const coWuAb = ds => DAYS[(new Date(ds + 'T12:00:00').getDay() + 6) % 7] + (ds > dstr(6) ? ' nächste Woche' : '');
/* K: letzter Kranktag der letzten 14 Tage („krank“ und „leicht erkältet“; heute, falls heute krank) */
function coWuKrank(){ try { for (let k = 0; k <= 14; k++) { const f = coFeelAt(iso(-k)); if (f === 'sick' || f === 'neck') return iso(-k); } } catch (e) { elog(e); } return null; }
/* Einmal je Anfrage: Coach-Zustand, Verletzung, Kranktag, Befinden heute (die Gegenvorschläge rechnen damit weiter) */
function coWuMehrCtx(){
  let rid = '', ill = {}; try { const r = coRule(coPack()); rid = r ? r.id : ''; } catch (e) { elog(e); } try { ill = coIll() || {}; } catch (e) { elog(e); }
  const x = (S.plan || [])[todayIdx()] || {};
  return {rid, calm:/^R0/.test(rid) || ['VL4', 'R1', 'R2'].includes(rid), inj:rid === 'R0v' || !!ill.inj || (x.feel === 'inj' && !ill.injOk), K:coWuKrank(), muede:x.feel === 'tired' || x.feel === 'heavy'};
}
/* Einheit am Folgetag (auch über die Wochengrenze) */
function coWuNx(W, i){ if (i < 6) return W.P[i + 1]; try { return W.w < coWuTot() ? genWeek(S.p, W.w + 1)[0] : null; } catch (e) { elog(e); return null; } }
/* längste Fahrt der letzten 28 Tage in Minuten (0 ohne Daten) */
function coWuL28(){ try { const a = (S.man || []).filter(r => r && r.day >= iso(-28) && r.day <= iso(0) && r.sec > 0); return a.length ? Math.round(Math.max(...a.map(r => r.sec)) / 60) : 0; } catch (e) { elog(e); return 0; } }
/* Signatur der Einheit in der nächsten Woche, so wie woApply sie sieht (vor Krankheit und Reise) */
function coWuPreSig(w, i){ try { return paSig(woApply(genWeekCore(tbApply(S.p, w), w), w)[i]); } catch (e) { elog(e); return null; } }
/* Sperren (V1, V7, V8): {g (Grund), alt (Reihenfolge der Gegenvorschläge)} oder null */
function coWuMehrSperre(W, i, ds, zus, c){
  const x = W.P[i], p = S.p, V = CO_WU_V;
  if (c.inj) return {g:'Bei Schmerzen plane ich nichts Längeres ein. Wenn du wieder schmerzfrei bist, meld es bei „Wie geht es dir heute?“, dann geht es wieder.'};
  if (c.K) { const n = ddiff(c.K, ds);
    if (n < V.kSperr) return {g:`So kurz nach der Krankheit plane ich nichts Längeres ein. Ab ${coWuAb(addD(c.K, V.kSperr))} geht es wieder, wenn du dann 24 Stunden fieberfrei bist.`, kurz:'So kurz nach der Krankheit plane ich nichts Längeres ein.', alt:'c'};
    if (n <= V.kBis && zus) return {g:'In der Woche nach der Krankheit plane ich keine zusätzliche Fahrt ein. An einem lockeren Tag geht etwas mehr, wenn du fieberfrei bist.', alt:'c'};
    if (n <= V.kBis && x.t === 'long') return {g:'In der Woche nach der Krankheit wird der Long Ride nicht länger. An einem lockeren Tag geht etwas mehr, wenn du fieberfrei bist.', alt:'c'}; }
  if (c.calm && !(c.K && ['R0k', 'R0e', 'R0g'].includes(c.rid) && ddiff(c.K, ds) <= V.kBis)) return {g:'Gerade steht Erholung im Vordergrund. Mehr Zeit plane ich erst wieder ein, wenn ich dir nicht mehr zur Ruhe rate.'};
  if (c.muede) return {g:'Heute fühlst du dich müde, deshalb plane ich nichts Längeres ein. Frag morgen noch einmal.'};
  if (coWuPh(W.w).key === 'taper') return {g:'Im Tapering bleibt der Umfang bewusst niedrig, damit du ausgeruht zum Event kommst. Nach dem Event geht es wieder.', alt:'bc'};
  let rec = false; try { rec = (p.recW || []).includes(W.w) || recWk(p, W.w) || !!coWuPh(W.w).rec; } catch (e) { elog(e); }
  if (rec) return {g:'In der Erholungswoche bleibt der Umfang bewusst niedrig. Ab der Woche danach geht es wieder.', alt:'bc'};
  if (coWuEvDates().some(e => { const n = ddiff(ds, e); return n >= 1 && n <= V.evTage; })) return {g:'In den zwei Tagen vor deinem Event bleibt es kurz und locker.', alt:'bc'};
  let wx = null; try { wx = wxDay(ds, i, {...(x || REST), m:Math.max(60, (x && x.m) || 0)}); } catch (e) { elog(e); }
  if (wx && wx.src === 'api' && wx.tmax >= HEAT_T) return {g:`Am ${DAYS[i]} wird es heiß (bis ${Math.round(wx.tmax)} °C). Bei Hitze plane ich nichts Längeres ein.`, alt:'bc'};
  if (!W.cur && coWuPreSig(W.w, i) !== paSig(x)) return {g:`Der ${DAYS[i]} nächster Woche ist schon angepasst. Frag in der Woche selbst noch einmal.`};
  if (zus) return null;
  if (x.t === 'test') return {g:'Den Fitness-Check verlängere ich nicht, sonst stimmen deine Trainingsbereiche nicht mehr.', alt:'c'};
  if (HARD.includes(x.t)) return {g:`„${x.n}“ ist eine harte Einheit. Wiederholungen und Watt bleiben, wie sie sind, länger würde sie nur müder machen.`, alt:'cb'};
  if (x.wuLen) return {g:`„${x.n}“ ist schon verlängert.`};
  if (x.feel) return {g:`„${x.n}“ ist schon an dein Befinden angepasst.`, alt:'c'};
  if (x.t === 'rec') return {g:'Die Erholungsfahrt bleibt kurz, damit sich die Beine erholen.', alt:'c'};
  if (!coWuLock(x) && x.t !== 'long') return {g:`„${x.n}“ verlängere ich nicht.`, alt:'c'};
  return null;
}
/* Obergrenze in Minuten: {max, why (Grund der engsten Grenze), kWin (Woche nach der Krankheit)} */
function coWuMehrMax(W, i, zus, c, ds){
  const V = CO_WU_V, x = W.P[i], g = zus ? 0 : x.m, L = [], add = (v, why) => L.push({v, why});
  let mast = false; try { mast = !!gapOf(S.p); } catch (e) { elog(e); }
  const f = mast ? V.masters : 1, nx = coWuNx(W, i), vh = !!nx && nx.m > 0 && (HARD.includes(nx.t) || ['long', 'test', 'race'].includes(nx.t)), nxTag = DAYS[(i + 1) % 7];
  const cur = paRide(x) ? x.m : 0, room = Math.max(0, Math.floor(coWuBasis(W.P) * V.woche) - coWuMin(W.P)), cap = capOf(S.p, i), kWin = !!c.K && ddiff(c.K, ds) <= V.kBis;
  if (zus) {
    add(mast ? V.zusMasters : V.zus, mast ? `Bei deinem Erholungsrhythmus ist eine zusätzliche lockere Fahrt höchstens ${mm(V.zusMasters)} lang.` : `Eine zusätzliche lockere Fahrt ist höchstens ${mm(V.zus)} lang.`);
    if (vh) add(V.zusVor, `Am ${nxTag} steht ${coWuVorArt(nx)}, davor ist eine zusätzliche Fahrt höchstens ${mm(V.zusVor)} lang.`);
  } else if (x.t === 'long') {
    const pl = Math.round(Math.min(g * V.lrProz, V.lrPlus) * f);
    add(g + pl, mast ? `Bei deinem Erholungsrhythmus wächst der Long Ride auf einmal höchstens um ${mm(pl)}` : `Ein Long Ride wächst auf einmal höchstens um ${mm(pl)}`);
    const l28 = coWuL28(); if (l28 > 0) add(l28 + V.lr28, `Deine längste Fahrt der letzten 4 Wochen dauerte ${mm(l28)}, mehr als ${mm(V.lr28)} darüber ist zu viel auf einmal.`);
    add(V.lrMax, `Länger als ${mm(V.lrMax)} plant die App keinen Long Ride.`);
  } else {
    /* V7 zuerst: bei gleicher Grenze nennt der Grund die Krankheit */
    if (kWin) { add(g + V.kPlus, 'Nach der Krankheit kommt nur wenig dazu, der Körper braucht noch Erholung.'); add(V.kMax, 'Bis eine Woche nach der Krankheit bleiben die Fahrten kürzer.'); } /* Zahl steht in der Zeile bzw. in „Bis X statt Y“ */
    const pl = Math.round(V.plus * f);
    add(g + pl, mast ? `Bei deinem Erholungsrhythmus kommen auf einmal höchstens ${mm(pl)} dazu.` : `Mehr als ${mm(pl)} auf einmal wäre ein zu großer Sprung.`);
    const k = W.P.reduce((b, y, j) => j !== i && y && y.t === 'long' && y.m > 0 && (b < 0 || y.m > W.P[b].m) ? j : b, -1);
    if (k >= 0) add(Math.floor(W.P[k].m * V.lrAnteil), `Dein Long Ride am ${DAYS[k]} dauert ${mm(W.P[k].m)}, mehr wäre ein zweiter Long Ride.`);
    else { const l28 = coWuL28(); if (l28 > 0) add(l28 + V.lr28, `Deine längste Fahrt der letzten 4 Wochen dauerte ${mm(l28)}, mehr als ${mm(V.lr28)} darüber ist zu viel auf einmal.`); } /* Woche ohne Long Ride */
    add(V.lockerMax, `Länger als ${mm(V.lockerMax)} wird eine lockere Fahrt nicht.`);
  }
  if (!zus && vh) add(g + V.vorHart, `Am ${nxTag} steht ${coWuVorArt(nx)}, am Tag davor kommen höchstens ${mm(V.vorHart)} dazu.`);
  if (cap < 999) add(cap, `In deinem Zeitbudget stehen für ${DAYS[i]} höchstens ${mm(cap)}`);
  add(cur + room, `Mehr wären über ${Math.round((V.woche - 1) * 100)}\u00a0% mehr Training, als für die Woche geplant ist.`);
  const m = L.reduce((b, q) => q.v < b.v ? q : b);
  return {max:!zus && x.t === 'long' ? coWuF5(m.v) : coWuF15(m.v), why:m.why, kWin};
}
/* Neue Einheit: Pendeltag wird eine Grundlage am Stück, sonst dieselbe Einheit länger, Zusatzfahrt in Zone 1–2 */
const CO_WU_FIEBER = ' Gilt nur, wenn du dann 24 Stunden fieberfrei bist.';
function coWuMehrEin(x, m, zus, kWin){
  const fb = kWin ? CO_WU_FIEBER : '';
  if (zus) return {...D('base', 'Lockere Zusatzfahrt', m, 50, 65, '90 U/min', 'Locker in Zone 2, Gespräch möglich. Auf deine Frage hin an deinem freien Tag.' + fb, 'Bleib wirklich locker, dann bleibt genug Erholung für die nächsten Einheiten.'), wuAdd:1};
  if (x.t === 'com') return {...D('base', 'Grundlage Z2', m, 56, 72, '90 U/min', `Statt Hin- und Rückweg eine Fahrt am Stück: ${mm(m)} konstant in Zone 2, Gespräch muss möglich sein.` + fb, 'Auf deine Frage hin an deinem freien Tag länger. Die harten Einheiten der Woche bleiben gleich.'), wuLen:x.m};
  const b = unsplit(x);
  return {...b, m, st:(b.st ? b.st + ' ' : '') + 'Auf deine Frage hin verlängert: locker in Zone 2, Gespräch möglich.' + fb, wuLen:x.m};
}
/* Gegenvorschlag: alt aus 'b' (Long Ride auf den Wunschtag tauschen) und 'c' (erster zulässiger Tag, nächster zuerst) */
function coWuMehrGegen(a, W, i, alt, c){
  const tryA = q => { const g = coWuPruef(q, {ohneGegen:true, ctx:c}); return g.ok ? g : null; };
  const b = () => { const k = W.P.findIndex((x, j) => j !== i && x && x.t === 'long' && x.m > 0 && !coWuFix(W, j) && !coWuDone(W, j)); return k < 0 ? null : tryA({aktion:'tauschen', tag:W.woche + ':' + CO_WD[k], nach:W.woche + ':' + CO_WD[i], minuten:0, grund:''}); };
  const cc = () => { const t = todayIdx(), pos = (Wx, j) => (Wx.cur ? 0 : 7) + j, p0 = pos(W, i), L = [];
    coWuWochen().forEach(Wx => Wx.P.forEach((x, j) => { if ((Wx.cur && j < t) || (Wx.woche === W.woche && j === i) || !paRide(x)) return; L.push({Wx, j, n:pos(Wx, j) - p0}); }));
    L.sort((p1, p2) => Math.abs(p1.n) - Math.abs(p2.n) || p2.n - p1.n);
    for (const q of L) { const g = tryA({aktion:'verlaengern', tag:q.Wx.woche + ':' + CO_WD[q.j], nach:'keiner', minuten:0, grund:''}); if (g) return g; }
    return null; };
  for (const s of String(alt || '')) { const g = s === 'b' ? b() : s === 'c' ? cc() : null; if (g) return g; }
  return null;
}
function coWuMehr(a, o){
  o = o || {}; const c = o.ctx || coWuMehrCtx(), WS = coWuWochen(), t = todayIdx(), d = coWuDay(a.tag, WS);
  const no = (grund, x, aa) => ({ok:false, typ:'keine', aktion:(aa || a).aktion, grund, zeilen:[], hin:[], ant:aa || a, ...(x || {})});
  if (!d) return no('Für welchen Tag? Nenn den Tag, an dem du mehr Zeit hast, dann rechne ich aus, wie viel länger es sicher geht.');
  const W = d.W, B = W.P, i = d.i, x = B[i], ds = coWuDs(W, i), zus = !paRide(x) || !!x.wuAdd, a2 = {...a, aktion:zus ? 'zusatz' : 'verlaengern'}, V = CO_WU_V;
  if (W.cur && i < t) return no('Vergangene Tage ändere ich nicht.', null, a2);
  if (coWuDone(W, i)) return no(`Den ${DAYS[i]} hast du schon erledigt.`, null, a2);
  if (coWuFix(W, i)) return no(`Den ${DAYS[i]} ändere ich nicht: Eventtag, Aktivierung, Rennen und gesperrte Tage bleiben, wie sie sind.`, null, a2);
  const gg = alt => o.ohneGegen || !alt ? null : coWuMehrGegen(a2, W, i, alt, c);
  /* mit Gegenvorschlag nur der erste Satz, damit Absage und Gegenvorschlag nicht zwei Tage nennen */
  const sp = coWuMehrSperre(W, i, ds, zus, c); if (sp) { const ge = gg(sp.alt); return no(ge && sp.kurz ? sp.kurz : sp.g, {gegen:ge}, a2); }
  const R = coWuMehrMax(W, i, zus, c, ds), req = a.minuten > 0 ? coWuR5(a.minuten) : 0;
  if (!zus && req && req <= x.m) return no(`„${x.n}“ dauert schon ${mm(x.m)}`, null, a2);
  const neu = req ? Math.min(req, R.max) : R.max;
  if (zus ? neu < V.zusMin || (x.wuAdd && neu <= x.m) : neu <= x.m) return no(zus ? `Am ${DAYS[i]} passt keine zusätzliche Fahrt mehr. ${R.why}` : `Länger als ${mm(x.m)} geht am ${DAYS[i]} nicht. ${R.why}`, {gegen:gg('bc')}, a2);
  /* V6: die Woche behält mindestens einen vollen Ruhetag (Entscheidung E2: einer für alle) */
  if (zus && !x.wuAdd && B.filter(q => !paRide(q)).length - 1 < V.ruhetage) return no('Die Woche braucht mindestens einen vollen Ruhetag, der bleibt frei.', {gegen:gg('c')}, a2);
  const y = coWuMehrEin(x, neu, zus, R.kWin), P = B.map(q => ({...q})); P[i] = y;
  const gr = coWuGrenz(W, P, B, {plus:V.woche, basis:coWuBasis(B)}); if (gr) return no(gr, {gegen:gg('bc')}, a2);
  const w11 = coWuW11([ds], a2.aktion, {W, P}); if (w11.block) return no(w11.block, null, a2);
  const fb = R.kWin ? CO_WU_FIEBER : '', zone = !zus && x.t === 'long' ? ['Locker in Zone 2, Gespräch möglich.'] : [];
  /* V11: Grenze als Zahl mit Grund; Sätze einzeln (gs), damit jeder für sich übersetzt wird */
  /* V11 knapp: die Zielzeit steht in der Zeile; „Bis X statt Y“ nur, wenn gekürzt wurde, dann ein Satz Grund */
  const gs = (req && req > neu ? [`Bis ${mm(neu)} statt ${mm(req)}`, R.why] : req ? ['Die harten Einheiten der Woche bleiben, wie sie sind.'] : [R.why]).concat(zone, fb ? [fb.trim()] : []), grund = gs.join(' ');
  const ex = {k:zus ? 'add' : 'len', w:W.w, i, y, base:W.cur ? null : coWuPreSig(W.w, i)}, tag = coWuTagTxt(W, i);
  return {ok:true, typ:'plan', aktion:a2.aktion, titel:zus ? `Lockere Fahrt am ${tag}` : `${tag} verlängern`, grund, gs, zeilen:coWuZeilen(W, P, B).map(z => ({...z, b:{...z.b, n:coWuZ2(z.b.n)}, p:{...z.p, n:coWuZ2(z.p.n)}})), hin:[...coWuHin(W, P, B, W.cur ? i : null), ...w11.hin], ex, ant:a2, hw:0, r6:w11.r6,
    sig:JSON.stringify([a2.aktion, ex, S.wk, B.map(paSig), P.map(paSig)])};
}
/* Die KI hat „keine“ gewählt, die Frage will aber mehr Zeit (bzw. härter): nicht pauschal ablehnen. Mit Tag prüft die App
   verlaengern bzw. zusatz selbst; härter gibt es nie (V10), stattdessen eine harte Einheit auf den Tag oder Zone 2 länger. */
const CO_WU_MEHR_W = ['laenger', 'verlaenger', 'mehr fahren', 'mehr zeit', 'mehr trainieren', 'mehr training', 'mehr umfang', 'zusaetzlich', ' extra ', 'longer', 'extend', 'ride more', 'more time', 'train more', 'more training', 'additional'];
const CO_WU_HAERTER_W = ['haerter', 'intensiver', 'harder', 'more intense', 'tougher'];
const CO_WU_MEHR_NICHT = ['kuerz', 'weniger', 'nicht laenger', 'not longer', 'shorter', ' less ', 'no longer', 'nicht mehr', ' nur noch ', ' nur kurz', ' nur eine halbe', ' only a short', ' only briefly'];
/* „nur 45 Minuten“ bzw. „only 30 minutes“ heißt kürzer; „nur am Mittwoch Zeit“ nicht */
const CO_WU_MEHR_NICHT_RX = [/ nur (?:noch )?\d/, / only (?:for )?\d/];
function coWuMehrFr1(f){
  if (!f) return ''; const n = coWuNorm(f);
  if (CO_WU_HAERTER_W.some(w => n.includes(w))) return 'hart';
  return coWuMehrNein(n) ? '' : CO_WU_MEHR_W.some(w => n.includes(w)) ? 'mehr' : '';
}
const coWuMehrNein = n => CO_WU_MEHR_NICHT.some(w => n.includes(w)) || CO_WU_MEHR_NICHT_RX.some(r => r.test(n));
/* F43: knappe Nachfrage ohne eigene Richtung („und am Samstag?“) übernimmt die Richtung der vorigen Frage; „und kürzer?“ nicht */
function coWuMehrFrage(f){
  const r = coWuMehrFr1(f); if (r || !f || !coWuNach || !coWuKnapp(f) || coWuMehrNein(coWuNorm(f))) return r;
  return coWuMehrFr1(coWuVorig());
}
function coWuMehrKeine(a, o, mw){
  const WS = coWuWochen(), d = coWuDay(a.tag, WS), no = (g, x) => ({ok:false, typ:'keine', aktion:'keine', grund:g, zeilen:[], hin:[], ant:a, ...(x || {})});
  if (mw === 'hart') {
    let gegen = null;
    if (d && !o.ohneGegen) {
      const okG = q => { const g = coWuPruef(q, {ohneGegen:true}); return g.ok ? g : null; }, hs = d.W.P.map((x, j) => j).filter(j => j !== d.i && HARD.includes((d.W.P[j] || {}).t) && d.W.P[j].m > 0).sort((p1, p2) => Math.abs(p1 - d.i) - Math.abs(p2 - d.i));
      for (const j of hs) { gegen = okG({aktion:'tauschen', tag:d.W.woche + ':' + CO_WD[j], nach:a.tag, minuten:0, grund:''}); if (gegen) break; }
      if (!gegen) gegen = okG({...a, aktion:paRide(d.W.P[d.i]) ? 'verlaengern' : 'zusatz', minuten:0, grund:''});
    }
    return no('Härter oder zusätzlich hart plane ich nicht, sonst fehlt die Erholung. Möglich ist, eine harte Einheit auf den Tag zu legen oder dort länger locker zu fahren.', {gegen});
  }
  if (d) return coWuPruef({...a, aktion:paRide(d.W.P[d.i]) ? 'verlaengern' : 'zusatz'}, o);
  return no('An welchem Tag hast du denn Zeit? Nenn ihn mir, dann rechne ich aus, wie viel länger es dort sicher geht.');
}

/* ---------- Senden, Übernehmen, Verwerfen ---------- */
/* nf: Nachfrage aus dem Feld „Nachfragen“ (F43); ohne nf beginnt ein neuer Faden */
/* Länger als die Frist am Server (KI_WU_FRIST 45 s): Die erste Frage nach einer Pause dauert deutlich länger als die folgenden */
const CO_WU_FRIST = 55e3;
async function coWuSend(nf){
  coWuFdTag();
  const st = coWuSt, txt = String(st.txt || '').trim().slice(0, CO_WU_TXT);
  if (!txt || st.st === 'sendet' || st.busy || !coWuOn() || (nf && !coWuNfKann(st))) return;
  siLetzt = st.si ? Date.now() : 0; /* F65: Satz per Sprache, die Antwort wird danach vorgelesen (siNachAntwort) */
  /* Übungsfolge (48h): Anlasswort erkannt → Gesundheitsprüfung nach U2, dann lokal beantwortet, nichts gesendet */
  let fo = null; try { fo = coFoErk(txt); } catch (e) { elog(e); }
  /* Lockerung für Körperbereiche und verneinte Schmerzen nur, wenn die Folge lokal entsteht (Bereich oder Körperempfinden):
     sonst ginge der Satz an die KI, und Gesundheitswörter verlassen das Gerät nie */
  let g = coWuGesund(txt, !!fo && (!!fo.b || !!fo.koerper));
  /* F65, B6: schwache Kopfwörter (Helm, auf den Kopf …) nur in eigenen Sätzen und nur zusammen mit einem Sturz */
  try { if ((!g || g.g !== 'warn') && siKopfSchwach(txt)) g = {g:'warn', w:'kopf'}; } catch (e) { elog(e); }
  /* F74: Essstörung vor „krank“; schwanger, Herz und Medikamente sowie Schmerzmittel mit festem Text (48r) */
  { let v = null; const fd = nf ? [...(st.faden || []), {f:st.frage}] : []; try { v = cwVorGes(txt, g, fd); } catch (e) { elog(e); }
    if (nf && !v && !g) { try { g = cwFdKrank(fd); } catch (e) { elog(e); } } /* früher im Faden genannte Krankheit */
    if (v === 'ess') g = {g:'ess', w:''}; else if (v) { coW5Auf = false; coWuSt = cwFest(txt, nf, st, v.k, v.plan); render(); return coWuNachSend(); } }
  if (g) { /* F65: si (Satz per Sprache, Text A3), kopf (B6), nz (Notiz im selben Satz, nur im Gerät gespeichert; nicht bei Nachfragen) */
    let nz = ''; if (!nf) { try { const x = siNzErk(txt); if (x) nz = siNzSpeichern(x); } catch (e) { elog(e); } }
    let kopf = false; try { kopf = g.g === 'warn' && siKopf(txt); } catch (e) { elog(e); }
    coWuSt = {st:'gesund', g:g.g, txt:'', open:true, ...(st.si ? {si:1} : {}), ...(kopf ? {kopf:1} : {}), ...(nz ? {nz:1} : {})};
    if (g.g === 'schmerz' || g.g === 'infekt') { try { heroTab = 'feel'; } catch (e) { elog(e); } }
    render(); try { siNachGesund(); } catch (e) { elog(e); } if (g.g === 'schmerz' || g.g === 'infekt') { try { dykFocus(null, '.feelb'); } catch (e) { elog(e); } } return; }
  /* F65: neue Aktion „Notiz speichern“: der eigene Satz direkt als Notiz von heute, mit Rückgängig; nichts gesendet, zählt nicht.
     Bei Nachfragen (nf) nicht: dort gehört der Satz zum laufenden Gespräch. */
  if (!nf) { let nz = ''; try { const x = siNzErk(txt); if (x) nz = siNzSpeichern(x); } catch (e) { elog(e); } if (nz) { coWuSt = {st:'notiz', nz, txt:'', open:true}; render(); return coWuNachSend(); } }
  /* F65, E2 a: FTP oder Gewicht als Aussage öffnet „FTP und Gewicht“ mit dem Wert (nie direkt gespeichert); nichts gesendet, zählt nicht */
  if (!nf) { let wf = null; try { const o = siWfErk(txt); if (o) wf = siWfPruef(o); } catch (e) { elog(e); } if (wf) { coWuSt = {st:'wf', wf, txt:'', open:true}; render(); return coWuNachSend(); } }
  try { if (coFoSend(txt, fo)) return; } catch (e) { elog(e); }
  /* F74: krank gemeldet, unter 18, Doping: fester Text, nichts gesendet, zählt nicht */
  if (coWuKi()) { let v = null; try { v = cwVorab(txt, nf, st); } catch (e) { elog(e); } if (v) { coW5Auf = false; coWuSt = v; render(); return coWuNachSend(); } }
  /* F54: mit w5 Sperrthemen (LF2), Vorjahr ohne Daten (HV7) und Fahrt nicht gefunden (FA1) lokal; ohne Zustimmung bei einer
     Verlaufs- oder Fahrtfrage einmal nachfragen (danach wie bisher w4). Nichts gesendet, zählt nicht. */
  const w5 = coWuKi() && coVlOk();
  /* F87: „Erklär mir das“ (bf = genau dieser Satz): Wochentage und Zielzeit darin sind keine Frage nach einer Fahrt oder zum Verlauf, also ohne diese lokalen Antworten */
  if (st.bf !== txt) { let z = null; try { z = w5 ? coW5Vorab(txt, nf, st) : coWuKi() && !nf ? coVlFragen(txt) : null; } catch (e) { elog(e); } if (z) { coW5Auf = false; coWuSt = z; render(); return coWuNachSend(); } }
  /* F53 (V7): Reifendruck, Kleidung, Sicherung, Export erkennt die App selbst: nichts gesendet, zählt nicht, auch offline.
     F54: mit w5 beantwortet die KI Essen vor und nach dem Training selbst (Thema ernaehrung, Mengen aus Tabelle ER) */
  if (!nf) { let fl = null; try { fl = coFnLokal(txt, coWuKi()); } /* F74: auch ohne die erweiterte Zustimmung beantwortet die KI Essen vor und nach dem Training selbst */ catch (e) { elog(e); } if (fl) { coWuSt = {st:'funktion', fn:fl, frage:txt, txt:'', open:true}; render(); return coWuNachSend(); } }
  /* Absicherung: ohne Pro-Code gibt es den Knopf nicht; fehlt er trotzdem (z. B. im selben Moment gelöscht), nichts senden, kurz erklären */
  if (!coWuKi()) { coWuSt = {st:'ohneKi', frage:txt, txt, open:true}; return render(); }
  /* Fehler bei einer Nachfrage: der Faden bleibt stehen, der Hinweis steht unter dem Feld */
  const nfE = code => { coWuSt = {...st, nfErr:code, txt, open:true}; render(); coWuNachSend(); };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { if (nf) return nfE('offline'); coWuSt = {...st, st:'offline', open:true}; render(); return coWuNachSend(); }
  const T = coWuTag(), lim = T.r >= CO_WU_R ? 'grenze' : T.n >= CO_WU_N ? 'rate' : ''; /* F44: zwei Zähler */
  if (lim) { if (nf) return nfE(lim); coWuSt = {...st, st:'fehler', code:lim, open:true}; render(); return coWuNachSend(); }
  const dev = copuDev(true); if (!dev) { if (nf) return nfE('fehler'); coWuSt = {...st, st:'fehler', code:'fehler', open:true}; render(); return coWuNachSend(); }
  if (!nf) coGdCur = 0; /* F54: neues Gespräch, noch kein Gedächtnis-Eintrag */
  coGdUndo = null; /* neue Frage: „Rückgängig“ des Gedächtnisses verfällt */
  const faden = nf ? [...(st.faden || []), {f:st.frage, res:st.res}] : [], paket = coWuPaket(txt, faden), jung = !!paket.u18, tok = {}; /* jung: merken, cwAlt nimmt u18 aus dem Paket */
  coWuSt = nf ? {...st, busy:tok, nfErr:'', txt, open:true} : {st:'sendet', txt, open:true}; render();
  let s = 0, j = null;
  const ruf = async () => { s = 0; j = null; try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(() => { try { if (ctl) ctl.abort(); } catch (e) { elog(e); } }, CO_WU_FRIST);
    try { const r = await fetch('/api/coach-wunsch', {method:'POST', headers:{'content-type':'application/json', 'x-coach-team':coKiTeam(), 'x-coach-geraet':dev.id}, body:JSON.stringify(paket), signal:ctl ? ctl.signal : undefined});
      s = r.status; try { j = await r.json(); } catch (e) { j = null; } }
    finally { clearTimeout(tm); }
  } catch (e) { s = 0; } };
  /* Per Sprache: bei einer kurzen Störung einmal von selbst wiederholen (siWieder), statt die Person neu sprechen zu lassen */
  const t0 = Date.now(); await ruf(); if (st.si && siWieder(s, j, t0)) { await siPause(); await ruf(); }
  if (s === 400 && j && j.error === 'input' && paket.wis) { cwAlt(paket); await ruf(); } /* neue App, noch alter Server */
  siProt('Coach', s, j, t0);
  const T2 = coWuTag(), weg = !!nf && coWuSt.busy !== tok; /* Faden inzwischen beendet: Anfrage zählt, die Anzeige bleibt */
  const zeig = x => { if (!weg) coWuSt = st.bf === txt && x.st === 'fehler' ? {...x, bf:txt} : x; }; /* F87: erneutes Senden bleibt „Erklär mir das“ */
  T2.r++; /* F44: jede Anfrage zählt für CO_WU_R, nur verwertbare Antworten für CO_WU_N */
  if (s === 0) { zeig(nf ? {...st, nfErr:'netz', txt, open:true} : {st:'fehler', code:'netz', txt, open:true}); coKiErr('wu-netz'); }
  else if (s === 200) {
    const res = coWuPruef(j, {frage:txt, fit:paket.fit || null, verlauf:paket.verlauf || [], rf:!!nf && !!st.rf, w5:paket.v === 'w5' ? paket : null, jung, cw:paket.wis ? {jung, krank:cwKrank(), alter:[txt, ...faden.map(r => r.f)].map(cwAlterTxt).find(Boolean) || 0} : null}); coW5Auf = false; if (!coWuForm(j)) coKiErr('wu-form'); else if (res.ok && res.aktion === j.aktion && res.grund === CO_WU_FIX[res.aktion] && j.grund) coKiErr('wu-grund'); else if (res.quelle === 'ersatz' && res.thema !== 'ablehnen') coKiErr('wu-antwort');
    if (res.quelle === 'ersatz' && res.thema !== 'ablehnen') dfxKz('leer'); /* F59: Frage ohne Antwort (Ersatzsatz), nur lokal gezählt */
    if (coWuForm(j) && res.quelle !== 'ersatz' && !res.nz) { T2.n++; /* nicht verstanden, Ersatztext und verworfene Rückfrage zählen nicht */
      if (!nf && paket.v === 'w5') { try { coGdNeu(txt, res); } catch (e) { elog(e); } } } /* F54: Gedächtnis, je Gespräch ein Eintrag */
    try { const es0 = res.quelle === 'verpflegung' ? coFnEssen(txt) : null; /* Essen vor bzw. nach dem Training: nicht der Text für unterwegs */
      const esW = !!es0 && faden.some(r => r && r.res && r.res.fn === es0), es = esW ? null : es0; /* V1: im Gespräch schon verwiesen */
      if (esW) { const z = coFnZiel(es0); if (z) { res.grund = trTxt(z.z); res.quelle = 'fnSatz'; } } /* kurzer Satz ohne zweiten Knopf */
      const fn = res.fnFest ? null : es || coFnWahl(j, res, txt, faden) || (res.quelle === 'ersatz' && res.typ === 'antwort' ? coFnErsatz(txt, faden) : null); if (fn) { res.fn = fn; if (res.quelle === 'ersatz' || es) { res.grund = ''; res.nurFn = 1; } } } catch (e) { elog(e); } /* F53: Verweis statt Ersatzsatz */
    zeig({st:res.typ === 'antwort' ? 'antwort' : res.typ === 'rueckfrage' ? 'rueckfrage' : res.ok ? 'vorschlag' : 'keine', res, frage:txt, txt:'', open:true, fd:iso(0), faden, rf:(!!nf && !!st.rf) || res.typ === 'rueckfrage' ? 1 : 0});
  }
  else { const e = j && typeof j.error === 'string' ? j.error : '', code = e === 'rate' ? 'grenze' : ['team', 'config', 'budget', 'rate-ip'].includes(e) ? e : 'fehler'; /* rate vom Server ist die Grenze für alle Anfragen; Zähler nie vollsetzen (Wochen- und Monatswechsel) */ coKiErr(e ? 'wu-srv-' + e : 'wu-http-' + s);
    zeig(nf ? {...st, nfErr:code, txt, open:true} : {st:'fehler', code, txt, open:true}); }
  try { save(); } catch (e) { elog(e); }
  try { if (document.getElementById('fx-cocard')) render(); } catch (e) { elog(e); }
  if (!weg) coWuNachSend();
}
/* F43 (Design): nach Antwort, Ablehnung, Vorschlag oder Fehler den Cursor zurück ins Feld (sonst geht er mit dem neu
   aufgebauten Feld verloren) und das Ergebnis über den dauerhaften Bereich #coWuLive vorlesen (außerhalb von #app) */
function coWuNachSend(){
  try { coWuSag(coWuLiveTxt(coWuSt)); } catch (e) { elog(e); }
  try { siNachAntwort(coWuLiveTxt(coWuSt), cwNurSys(coWuSt)); } catch (e) { elog(e); } /* F65: nach einer Frage per Sprache vorlesen */
  /* F44 (Design): nach einer Rückfrage auf den ersten Knopf */
  setTimeout(() => { try { const el = (siSv && coWuSt.st !== 'gesund' && (document.querySelector('#fx-cowu .btn') || document.getElementById('si-heute'))) || (coWuSt.st === 'rueckfrage' && document.querySelector('#fx-cowurf button')) || document.getElementById('coWuNf') || document.getElementById('coWuIn'); if (el && !el.disabled) el.focus({preventScroll:true}); } catch (e) { elog(e); } }, 0);
}
const CO_WU_OFF = 'Du bist offline. Fragen beantworte ich nur mit Internet, dein Plan bleibt, wie er ist.';
/* Vorgelesener Text in der Sprache der App: Titel bzw. Grund (wie im Faden, coWuNfG), sonst der Hinweis des Fehlers.
   F73: gleiche Reihenfolge und Anrede wie auf der Karte */
function coWuLiveTxt(st){
  if (!st) return ''; const tr = x => trTxt(String(x || ''));
  if (st.nfErr) return tr(st.nfErr === 'offline' ? CO_WU_OFF : CO_WU_ERR[st.nfErr] || CO_WU_ERR.fehler);
  if (st.st === 'offline') return tr(CO_WU_OFF);
  if (st.st === 'fehler') return tr(CO_WU_ERR[st.code] || CO_WU_ERR.fehler);
  const fz = x => { const z = x && x.fn ? coFnZiel(x.fn) : null; return z ? ' ' + tr(z.z) : ''; }; /* F53: Satz des Verweises */
  if (st.st === 'funktion') return fz(st).trim();
  if (st.st === 'notiz') return tr(st.weg ? 'Notiz zurückgenommen.' : 'Notiz für heute gespeichert.'); /* F65 */
  if (st.st === 'wf') return tr('FTP und Gewicht ändern?');
  if (st.st === 'keine' && st.res) return `${coWuKopf(st.res) ? tr(CO_WU_NEIN) + ' ' : ''}${coWuNfG(st.res)}${fz(st.res)}`;
  if (st.st === 'rueckfrage' && st.res) return `${coWuNfG(st.res)} / ${tr('Nichts ändern')}`; /* F44: alle Knöpfe, auch „Nichts ändern“ */
  if (st.st === 'vorschlag' && st.res) return `${coWuAnrede(st)} ${coWuGrTxt(st.res)} ${tr('Mein Vorschlag:')} ${tr(st.res.titel)}.`.trim() + fz(st.res);
  if (st.st === 'antwort' && st.res) return coWuAnrede(st) + cwLive(st.res) + fz(st.res);
  return '';
}
/* Kopfzeile einer Absage; nicht, wenn der Coach zurückfragt („An welchem Tag …?“) oder den Satz nicht verstanden hat */
const CO_WU_NEIN = 'Das würde ich so nicht ändern.';
const coWuKopf = r => !(r.nz || ('ant' in r && !r.ant) || /\?(?=\s|$)/.test(String(r.grund || '')));
/* erst leeren, dann setzen: so liest der Screenreader auch denselben Text ein zweites Mal vor */
function coWuSag(t){
  const el = document.getElementById('coWuLive'); if (!el || !t) return;
  el.textContent = ''; setTimeout(() => { try { el.textContent = t; } catch (e) { elog(e); } }, 50);
}
/* F43: Nachfrage möglich, solange eine Antwort bzw. ein Vorschlag von heute steht und der Faden weniger als 3 Fragen hat */
const coWuNfKann = st => !!st && ['antwort', 'vorschlag', 'keine', 'rueckfrage'].includes(st.st) && !!st.res && st.fd === iso(0) && (st.faden || []).length < coWuNfMax(st);
/* Tageswechsel beendet den Faden (nicht während einer laufenden Anfrage) */
function coWuFdTag(){ if (coWuSt.fd && coWuSt.fd !== iso(0) && !coWuSt.busy) coWuSt = {st:'leer', txt:coWuSt.txt || '', open:!!coWuSt.open}; }
/* g: Gegenvorschlag übernehmen. W12: alles neu prüfen; hat sich etwas geändert, ist der Vorschlag nicht mehr aktuell */
function coWuTake(g){
  const old = coWuSt.res && (g ? coWuSt.res.gegen : coWuSt.res); if (!old || !old.ok) return;
  if (old.conf && !coPuConf) return; /* F54 Teil 2, PU3: Warnung erst ausdrücklich bestätigen */
  const now = coWuPruef(old.ant);
  if (!now.ok || now.sig !== old.sig) { coWuSt = {st:'alt', txt:'', open:true, pu:coPuNeu(old) ? 1 : 0}; return render(); }
  coWuSt = {st:now.typ === 'plan' ? 'done' : 'leer', txt:'', open:now.typ === 'plan', pu:coPuNeu(now) ? 1 : 0}; coPuConf = false;
  try { coGdTake(); } catch (e) { elog(e); } /* F54: im Gedächtnis „übernommen“ */
  dfxKz('ja'); /* F59: lokale Kennzahl */
  coWuDo(now);
}
/* Ausführung einer geprüften Änderung (ohne Schnappschuss; coWuDo ruft sie in coRun auf, „Woche umbauen“ je Schritt).
   F54 Teil 2: Änderungen an der nächsten Woche (Schritt von „Woche umbauen“) als Änderung der Woche (woApply, op set). */
function coWuEx(ex){
    if (ex.w != null && ex.w !== S.wk && ex.y && ['cut', 'easy', 'feel', 'set'].includes(ex.k)) { coPuSetNw(ex.w, ex.i, ex.y); return; }
    if (ex.k === 'cut') { S.plan[ex.i] = ex.y; note(`${DAYS[ex.i]} gekürzt`, `Auf deine Frage hin dauert die Einheit jetzt ${mm(ex.y.m)} Nachholen ist nicht nötig, lieber frisch weitertrainieren als Umfang stapeln.`, -1); save(); }
    else if (ex.k === 'mv') { mvAsk = {i:ex.i, j:ex.j, w:ex.w, mode:ex.mode, easy:ex.easy}; mvDo(ex.easy != null); }
    /* F44, R3: schon angepasste Einheit (easyDay bricht dort ab, feelDay rechnet von orig): gerechneter Stand aus der Prüfung */
    else if ((ex.k === 'easy' || ex.k === 'feel') && ex.y) { S.plan[ex.i] = ex.y; note(`${DAYS[ex.i]}: ${ex.k === 'easy' ? 'locker statt hart' : 'etwas leichter'}`, `Auf deine Frage hin steht jetzt „${ex.y.n}“ im Plan. Nachholen ist nicht nötig.`, ex.i); save(); }
    else if (ex.k === 'easy') easyDay(ex.i);
    else if (ex.k === 'feel') feelDay(ex.i, 'tired');
    else if (ex.k === 'block') { blockDay(ex.i, ex.drop);
      if (ex.due && S.p) { S.p.testDue = {from:ex.due, w:S.wk}; if (S.d) S.d.testDue = S.p.testDue; const l = S.log[0]; if (l && l.title === `${DAYS[ex.i]} gesperrt`) l.text = coWuCheckTxt(ex.due); }
      save(); }
    else if (ex.k === 'nocom' || ex.k === 'docom') { const y = wkComNeu(ex.i); if (y) { S.plan[ex.i] = y.y; note(y.t, y.x, -3); } save(); }
    else if (ex.k === 'frei') { unblockDay(ex.i); if (ex.easy) easyDay(ex.i); save(); }
    else if (ex.k === 'recw') addRecW();
    else if (ex.k === 'len' || ex.k === 'add') { const y = {...ex.y}, fut = ex.w !== S.wk, wo = fut ? `Woche ${ex.w}: ` : '';
      /* nächste Woche als Änderung der Woche (woApply prüft die Signatur, damit nach einer Planänderung nicht die falsche Einheit wächst) */
      if (fut) woAdd(ex.w, {op:ex.k, i:ex.i, base:ex.base, u:y}); else S.plan[ex.i] = y;
      if (ex.k === 'len') note(`${wo}${DAYS[ex.i]} verlängert`, `Auf deine Frage hin dauert „${y.n}“ jetzt ${mm(y.m)}, locker in Zone 2, Gespräch möglich.`, -1);
      else note(`${wo}${DAYS[ex.i]}: lockere Zusatzfahrt`, `Auf deine Frage hin steht am ${DAYS[ex.i]} eine lockere Fahrt mit ${mm(y.m)} im Plan, Zone 2, Gespräch möglich.`, -1);
      save(); }
    else if (ex.k === 'xw') coPuXEx(ex); /* F54 Teil 2 */
    else if (ex.k === 'recmv') coPuErhEx(ex);
}
function coWuDo(r){
  const ex = r.ex, why = 'Frage an den Coach: ' + r.titel;
  if (ex.k === 'reise') { try { rzGo(); if (rzOn()) rzNew(ex.from); } catch (e) { elog(e); } return; }
  if (ex.k === 'ev') return coPuTerminEx(r); /* F54 Teil 2: über die Event-Prüfstrecke (eigener Schnappschuss) */
  const ch = coRun(why, () => { if (ex.k === 'pu') coPuWocheEx(r); else coWuEx(ex); });
  if (ch) {
    if (CO_WU_RUECK.includes(r.aktion)) coWuRueck(r);
    /* F44, R12: Rücknahme eines Umbaus: der Eintrag des Umbaus fällt weg, der Tageszähler ist wieder frei */
    else if (r.r12) { const T = coWuTag(); T.acc = T.acc.filter(q => !(coWuAccUmbau(q) && q.v === r.r12.v && q.n === r.r12.n)); }
    else { const T = coWuTag(), zl = r.zt ? r.zt : r.ex.k === 'mv' ? [coWuDs({cur:r.ex.w === S.wk}, r.ex.i), coWuDs({cur:r.ex.w === S.wk}, r.ex.j)] : r.ex.k === 'len' || r.ex.k === 'add' ? [coWuDs({cur:r.ex.w === S.wk}, r.ex.i)] : r.ex.i != null ? [dstr(r.ex.i)] : [];
      T.acc = [...T.acc, {d:iso(0), z:zl, e:CO_WU_ENTL.includes(r.aktion) ? 1 : 0, h:r.hw || 0, a:r.aktion === 'woche_umbau' && !r.umb ? 'woche_entl' : r.aktion, /* F54 Teil 2: Umbau nur aus Entlastungen zählt nicht als Umbau (R1) */ ...(r.ex.k === 'mv' && r.rs ? {w:r.rs.w, v:r.rs.v, n:r.rs.n} : {})}].slice(-20); }
    if (r.r6) { const T = coWuTag(); if (r.r6.a) T.hw.a = r.r6.a; if (r.r6.b) T.hw.b = r.r6.b; } /* R6: je Hinweis höchstens einmal je Woche */
    if (coPuNeu(r)) coPuMerk(r); /* F54 Teil 2: „Rückgängig“ auf der Karte bis Tagesende */
  }
  else if (ex.k === 'pu') coWuSt = {st:'alt', txt:'', open:true, pu:1}; /* F7: Umbau beim Übernehmen gescheitert, nichts übernommen */
  else coWuSt = {st:'keine', res:{ok:false, grund:'Damit ändert sich am Plan nichts.'}, txt:'', open:true};
  try { save(); } catch (e) { elog(e); }
  render();
}
/* P1: Die Rücknahme zählt nicht für W11; der Eintrag des Tages fällt weg (Zieltag, Entlastung). Eine gestrichene harte
   Einheit zählt weiter, bis sie wirklich wieder im Plan steht (r.back): dann bleibt der Eintrag mit r:1, ohne Zieltag.
   Zurückgenommen wird nur der passende Wunsch (Aktion im Eintrag): doch_pendeln nimmt nicht_pendeln zurück, tag_wieder
   nimmt tag_frei zurück. Ältere Einträge ohne Aktion bleiben stehen. */
/* F44, R13: Nach einer Krankmeldung oder einem Befinden spielt „Rückgängig“ in der Leiste keinen Schnappschuss eines
   Coach-Wunschs mehr zurück (er würde das Befinden mit überschreiben). Ändert feelDay den Plan, entsteht ohnehin ein eigener
   Schnappschuss „Vor dem Anpassen an dein Befinden“; sonst verschwindet die Leiste (gar nicht statt alles). */
/* Nicht im Coach-Pfad selbst (coRun, bkMute): ruft coWuDo feelDay auf („leichter“), gilt der eben angelegte Schnappschuss. */
function coWuUndoFeel(){ if (bkMute) return; if (bkUndo && /^Frage an den Coach: /.test(bkUndo.why || '')) bkUndo.zu = 1; }
const CO_WU_RUECK_VON = {doch_pendeln:'nicht_pendeln', tag_wieder:'tag_frei'};
function coWuRueck(r){
  const T = coWuTag(), ds = dstr(r.ex.i), von = CO_WU_RUECK_VON[r.aktion];
  T.acc = T.acc.map(q => q && !q.r && von && q.a === von && (q.z || []).includes(ds) ? (q.h > 0 && !r.back ? {d:q.d, z:[], e:0, h:q.h, r:1, a:q.a} : null) : q).filter(Boolean);
}
/* neu: „Neue Frage“ lässt das Feld offen und setzt den Cursor hinein; „Verwerfen“ und „Schließen“ klappen es zu */
function coWuDrop(neu){ coWuSt = {st:'leer', txt:'', open:!!neu}; if (neu) coWuAuf(); else render(); }
function coWuFeel(lv){ coWuSt = {st:'leer', txt:'', open:false}; try { feelDay(todayIdx(), lv); } catch (e) { elog(e); render(); } }
/* Warnzeichen (Fachprüfung F10): Ruhetag wie „Schmerzen oder verletzt“ (Folgetage bleiben, der Coach fragt nach), aber mit
   eigenem Text: erst nach ärztlicher Abklärung wieder trainieren (nicht „wenn der Alltag schmerzfrei geht“) */
const CO_WU_WARN_ST = 'Heute kein Training und keine Übungen. Bei Brustschmerz, ungewöhnlicher Atemnot, Herzstolpern, Herzrasen, Schwindel, Ohnmacht oder nach einem Sturz auf den Kopf erst nach ärztlicher Abklärung wieder trainieren.'; /* F65: Kopf ergänzt (B6) */
function coWuWarnRuhe(){
  coWuSt = {st:'leer', txt:'', open:false}; const i = todayIdx();
  try { feelDay(i, 'inj'); const x = S.plan[i];
    if (x && x.feel === 'inj') { S.plan[i] = {...x, n:'Ruhetag (Warnzeichen)', st:CO_WU_WARN_ST};
      const l = (S.log || []).find(q => q && q.user && q.d === i); if (l) l.text = 'Heute ist Ruhetag. Trainiere erst nach ärztlicher Abklärung wieder. Du kannst das jederzeit mit „Originaleinheit wiederherstellen“ zurücknehmen.'; }
    save(); } catch (e) { elog(e); }
  render();
}
/* Sprung zum Pro-Code-Feld */
function coWuZumSchalter(){ coWuSt = {st:'leer', txt:'', open:false}; dykSet('settings', 'coki'); }
function coWuAuf(){ siSv = false; coWuSt = {...coWuSt, open:true}; render(); setTimeout(() => { try { const el = document.getElementById('coWuIn'); if (el) el.focus(); } catch (e) { elog(e); } }, 0); }

/* ---------- Oberfläche auf der Coach-Karte ---------- */
const CO_WU_ERR = {rate:'Diese Woche sind keine Fragen mehr frei. Ab Montag geht es wieder.', 'rate-ip':'Gerade zu viele Anfragen, versuch es in einer Stunde wieder.', grenze:'Diese Woche habe ich schon viele Anfragen von dir bekommen. Ab Montag geht es wieder.', budget:'Das Monatsbudget für Fragen ist aufgebraucht. Ab dem 1. geht es wieder.',
  team:'Der Pro-Code stimmt nicht. Du kannst ihn in den Einstellungen unter „Coach Caden“ ändern.', config:'Der Dienst ist noch nicht eingerichtet.', netz:'Das hat gerade nicht geklappt. Versuch es später noch einmal.', fehler:'Das hat gerade nicht geklappt. Versuch es später noch einmal.'};
/* Meldungen, neben denen kein Rest an Fragen steht (er würde der Meldung widersprechen) */
const CO_WU_OHNE_REST = ['rate', 'grenze', 'budget'];
function coWuBox(inner, warn){ return `<div class="mt-3 p-3" style="background:var(--tint);border:1px solid ${warn ? 'var(--coWarnLine)' : 'var(--line)'}">${inner}</div>`; }
const coWuB = (fn, l, main) => `<button class="${main ? 'btn' : 'ghost'} !w-auto !px-3 text-sm" style="min-height:44px"${coWuSt.busy ? ' disabled' : ''} onclick="${fn}">${l}</button>`; /* während einer Nachfrage gesperrt */
const coWuP = (t, st) => `<p class="mt-1 text-sm"${st ? ` style="${st}"` : ''}>${esc(cwNb(t))}</p>`;
/* Gegenvorschlag: der feste Satz (CO_WU_FIX) wiederholt nur Titel und Zeile, dann entfällt er; gerechnete Gründe und Hinweise bleiben */
const coWuGegenGr = r => Array.isArray(r.gs) || (!!r.grund && r.grund !== CO_WU_FIX[r.aktion]);
/* F73: wie im Gespräch zuerst die Anrede (anr, nur erste Runde) und der Grund, darunter „Mein Vorschlag“; beim Gegenvorschlag (g) bleibt der Titel oben */
function coWuVor(r, g, anr){
  const grT = Array.isArray(r.gs) ? r.gs.map(x => `<span>${esc(x)}</span>`).join(' ') : `<span>${esc(r.grund)}</span>`, titel = `<span${r.evN ? ' data-noi18n' : ''}>${esc(r.evN ? coPuTitel(r) : r.titel)}</span>`;
  const hin = (r.hin || []).map(h => `<p class="mt-2 flex gap-2 text-sm">${ic('warn', 18, 'margin-top:2px;color:var(--coWarn)')}<span${r.hinL ? ' data-noi18n' : ''}>${esc(h)}</span></p>`).join(''); /* hinL: Warnungen schon in der Sprache der App (Event-Prüfstrecke) */
  /* F54 Teil 2: Wochenminuten und harte Einheiten vorher/nachher (PU0), bei Warnungen eines Termins erst bestätigen (PU3) */
  return `${g ? '' : `<p class="mt-1 text-sm">${anr ? `<span data-noi18n>${esc(anr)}</span> ` : ''}${grT}</p>`}<p class="${g ? '' : 'mt-2 '}text-sm font-semibold"><span>${g ? 'Stattdessen:' : 'Mein Vorschlag:'}</span> ${titel}</p><ul class="mt-1 list-disc space-y-0.5 pl-5 text-sm">${r.zeilen.map(coWuZl).join('')}</ul>${coPuSumUi(r)}${g && coWuGegenGr(r) ? `<p class="mt-1 text-sm" style="color:var(--mute)">${grT}</p>` : ''}${hin}${coPuMehrUi(r)}${coPuConfUi(r)}${coWuSt.busy ? '' : coPuKa(r, g)}`; /* F54 Teil 2, D1: gleich große Kacheln wie die Coach-Antworten (48k) */
}
/* Antwort auf eine Frage: ruhige Box ohne Vorschlag. Frage und Antwort stehen schon in der Sprache der App.
   F43: „Neue Frage“ steht unter dem Feld „Nachfragen“ (coWuNfUi), hier nur noch „Einschalten“. */
const coWuQ = q => `<p class="text-xs" style="color:var(--mute)" data-noi18n>${lang() === 'en' ? `“${esc(q)}”` : `„${esc(q)}“`}</p>`;
function coWuAntBox(st){
  const r = st.res, q = String(st.frage || '').trim();
  if (r.nurFn && r.fn) return coWuBox(`${q ? coWuQ(q) : ''}${coFnUi(r.fn).replace('class="mt-3" id="fx-cofn"', `class="${q ? 'mt-1' : ''}" id="fx-cofn"`)}`); /* F53: statt Ersatzsatz nur der Verweis */
  return coWuBox(`${q ? coWuQ(q) : ''}<p class="${q ? 'mt-1 ' : ''}flex gap-2 text-sm" role="status"><span aria-hidden="true" style="display:flex;margin-top:2px;color:var(--coach)">${svgI(CO_WU_IC_ANT, 18)}</span><span data-noi18n>${esc(coWuAnrede(st))}</span></p>${cwUiOben(r)}${coW5MehrUi(r)}${cwUiUnten(r)}${r.quelle === 'fitOhne' ? `<div class="mt-3 flex flex-wrap gap-2">${coWuB('coFsEin()', 'Einschalten', true)}</div>` : ''}${coFnUi(r.fn)}`);
}
/* F44: Rückfrage mit Knöpfen aus geprüften Kandidaten und „Nichts ändern“; die Frage der KI steht in der Sprache der App */
function coWuRfBox(st){
  /* Knopftexte schon in der Sprache der App (data-noi18n); vorgelesen wird über #coWuLive, darum hier kein role=status */
  const r = st.res, q = String(st.frage || '').trim(), kn = (r.wahl || []).map((w, k) => coWuB(`coWuWahl(${k})`, `<span data-noi18n>${esc(w.lbl)}</span>`, k === 0)).join('');
  return coWuBox(`${q ? coWuQ(q) : ''}<p class="${q ? 'mt-1 ' : ''}flex gap-2 text-sm"><span aria-hidden="true" style="display:flex;margin-top:2px;color:var(--coach)">${svgI(CO_WU_IC_ANT, 18)}</span><span data-noi18n>${esc(r.grund)}</span></p><div class="mt-3 flex flex-wrap gap-2" id="fx-cowurf">${kn}${coWuB('coWuDrop()', 'Nichts ändern', false)}</div>`);
}
/* F43: frühere Runde des Fadens, knapp: Satz und angezeigter Text (schon in der Sprache der App) */
function coWuNfAlt(r, st){ /* st: aktueller Zustand, für den Koffeinhinweis (F74) */
  return `<div class="mt-3" style="border-left:3px solid var(--line);padding-left:10px">${coWuQ(String(r.f || '').trim())}<p class="mt-1 text-sm" data-noi18n>${esc(coWuNfG(r.res))}</p>${cwUiAlt(r, st)}</div>`;
}
/* F43: Feld „Nachfragen“ unter der Antwort bzw. dem Vorschlag; nach 3 Fragen ein kurzer Satz. Immer mit „Neue Frage“. */
function coWuNfUi(st, rest){
  const n = (st.faden || []).length, busy = !!st.busy, neu = coWuB('coWuDrop(1)', 'Neue Frage', false), mute = 'class="min-w-0 flex-1 text-xs" style="color:var(--mute)"', mx = coWuNfMax(st);
  const zeile = t => `<div class="mt-2 flex flex-wrap items-center gap-2"><p ${mute}>${t}</p>${neu}</div>`;
  if (n >= mx) return zeile(mx > CW_NF ? 'Sieben Fragen in diesem Faden. Eine neue Frage beginnt einen neuen Faden.' : mx > CO_WU_NF ? 'Sechs Fragen in diesem Faden. Eine neue Frage beginnt einen neuen Faden.' : 'Drei Fragen in diesem Faden. Eine neue Frage beginnt einen neuen Faden.');
  if (!rest && !busy) return zeile(coWuTag().r >= CO_WU_R ? CO_WU_ERR.grenze : 'Diese Woche sind keine Fragen mehr frei.');
  const err = st.nfErr ? `<p class="mt-1 text-sm" role="status" style="color:var(--coWarn)">${esc(st.nfErr === 'offline' ? CO_WU_OFF : CO_WU_ERR[st.nfErr] || CO_WU_ERR.fehler)}</p>` : '';
  const hin = CO_WU_OHNE_REST.includes(st.nfErr) ? '' : mx - n === 1 ? 'Noch eine Nachfrage in diesem Faden.' : n ? `Noch ${mx - n} Nachfragen in diesem Faden.` : mx > CW_NF ? 'Bis zu sechs Nachfragen, sie zählen zu den Fragen der Woche.' : mx > CO_WU_NF ? 'Bis zu fünf Nachfragen, sie zählen zu den Fragen der Woche.' : 'Bis zu zwei Nachfragen, sie zählen zu den Fragen der Woche.';
  /* F65 (Design 2): nach Spracheingabe ein mitwachsendes Textfeld, getippt unverändert einzeilig */
  const nfIn = st.si && !busy ? siTa('coWuNf', 'min-w-0 flex-1', CO_WU_TXT, st.txt, 'coWuSt.txt=this.value;if(!this.value)coWuSt.si=0', 'coWuSt.txt=this.value;coWuSend(1)', 'placeholder="z. B. Und warum?"')
    : `<input id="coWuNf" class="inp min-w-0 flex-1" style="min-height:44px" maxlength="${CO_WU_TXT}" autocomplete="off" placeholder="z. B. Und warum?" value="${esc(st.txt || '')}" ${busy ? 'disabled' : ''} oninput="coWuSt.txt=this.value;if(!this.value)coWuSt.si=0" onkeydown="if(event.key==='Enter'){event.preventDefault();coWuSt.txt=this.value;coWuSend(1)}">`;
  return `<div class="mt-3" id="fx-cowunf"><label for="coWuNf" class="text-sm font-semibold">Nachfragen</label><div class="mt-1 flex gap-2${st.si && !busy ? ' items-end sirow-ta' : ''}">${nfIn}${busy ? '' : siMikro('cownf')}
    <button class="btn !w-auto !px-3" style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center" aria-label="Nachfrage senden" ${busy ? 'disabled' : ''} onclick="coWuSt.txt=document.getElementById('coWuNf').value;coWuSend(1)">${svgI(CO_WU_IC, 20)}</button></div>${busy ? `<p class="mt-1 text-sm" role="status" style="color:var(--mute)">Moment, ich überlege kurz …</p>` : ''}${err}${zeile(hin)}</div>`;
}
function coWuUi(){
  if (!coWuOn()) return '';
  coWuFdTag();
  const puU = coPuUndoUi(); /* F54 Teil 2: „Rückgängig“ einer Coach-Planänderung bis Tagesende */
  const st = coWuSt, T = coWuTag(), ki = coWuKi(), voll = T.r >= CO_WU_R /* bei CO_WU_R bleiben Feld und Knopf frei (lokale Übungsfolgen); coWuSend sendet nicht mehr an die KI */, rest = voll ? 0 : Math.max(0, Math.min(CO_WU_N - T.n, CO_WU_R - T.r)), busy = st.st === 'sendet' || !!st.busy;
  /* F43: mit Antwort bzw. Vorschlag steht statt des Felds oben das Feld „Nachfragen“ darunter */
  const nfa = ['antwort', 'vorschlag', 'keine', 'rueckfrage'].includes(st.st) && !!st.res && st.fd === iso(0) && ki, faden = nfa ? (st.faden || []) : [], q0 = faden.length && st.st !== 'antwort' && st.st !== 'rueckfrage' ? coWuQ(String(st.frage || '').trim()) : '';
  const head = `<div class="flex items-center gap-2">${nfa ? '<span class="min-w-0 flex-1 text-sm font-semibold">Frag Caden</span>' : '<label for="coWuIn" class="min-w-0 flex-1 text-sm font-semibold">Frag Caden</label>'}${busy ? '' : `<button style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;background:none;border:0;color:var(--mute)" aria-label="Feld schließen" onclick="coWuDrop()">${icX()}</button>`}</div>`;
  /* Variante b (Entscheidung des Nutzers): zu ist nur der Knopf sichtbar */
  /* F65: daneben das große Mikrofon (Text kommt ins Feld, gesendet wird erst mit dem Knopf) */
  if (!st.open && !(siSv && siAn() && siVor())) { const mk = siMikro('heute', null, true); return `<div class="mt-3" id="fx-cowu" style="border-top:1px solid var(--line);padding-top:8px">${puU}${mk ? `<div class="sigross-w">${mk}<button id="coWuBtn" class="sischreib sischreib-f" style="min-width:44px;min-height:44px" aria-label="Lieber schreiben" title="Lieber schreiben" aria-expanded="false" onclick="coWuAuf()">${svgI(SI_IC_TAST, 22)}</button></div>` : `<button id="coWuBtn" class="ghost cofrag text-sm" style="min-height:44px" aria-expanded="false" onclick="coWuAuf()"><span aria-hidden="true" style="display:flex">${svgI(SI_IC, 18)}</span><span>Frag Caden</span></button>`}</div>`; }
  /* F65 (Wunsch): Mit Spracheingabe ersetzt der große Sprachknopf den Kasten „Frag den Coach“; Schreiben bleibt als kleines Tastatur-Symbol unten rechts */
  /* F65: mit Mikrofon kürzerer Platzhalter (Design 5); nach Spracheingabe mitwachsendes Textfeld (Design 2), getippt unverändert */
  const mkW = busy ? '' : siMikro('cowu'), ph = ki ? (mkW ? 'z. B. Nur 45 Min.?' : 'z. B. Morgen nur 45 Minuten?') : 'z. B. Nacken verspannt', taW = !!st.si && !busy;
  const feld = `<div class="mt-2 flex gap-2${taW ? ' items-end sirow-ta' : ''}">${taW ? siTa('coWuIn', 'min-w-0 flex-1', CO_WU_TXT, st.txt, 'coWuSt.txt=this.value;if(!this.value)coWuSt.si=0', 'coWuSt.txt=this.value;coWuSend()', `placeholder="${ph}"`)
    : `<input id="coWuIn" class="inp min-w-0 flex-1" style="min-height:44px" maxlength="${CO_WU_TXT}" autocomplete="off" placeholder="${ph}" value="${esc(st.txt || '')}" ${busy ? 'disabled' : ''} oninput="coWuSt.txt=this.value;if(!this.value)coWuSt.si=0" onkeydown="if(event.key==='Enter'){event.preventDefault();coWuSt.txt=this.value;coWuSend()}">`}${mkW}
    <button class="btn !w-auto !px-3" style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center" aria-label="An Caden senden" ${busy ? 'disabled' : ''} onclick="coWuSt.txt=document.getElementById('coWuIn').value;coWuSend()">${svgI(CO_WU_IC, 20)}</button></div>`;
  let body = '';
  if (st.st === 'sendet') body = `<p class="mt-2 text-sm" role="status" style="color:var(--mute)">Moment, ich schaue nach …</p>`;
  else if (st.st === 'vorschlag' && st.res) body = coWuBox(q0 + coWuVor(st.res, false, coWuAnrede(st)));
  else if (st.st === 'keine' && st.res) body = coWuBox(`${q0}${coWuKopf(st.res) ? `<p class="${q0 ? 'mt-1 ' : ''}text-sm font-semibold">${CO_WU_NEIN}</p>` : ''}${coWuP(st.res.grund)}${coFnUi(st.res.fn, st.res.fnZ)}${st.res.gegen || nfa ? '' : `<div class="mt-3">${coWuB('coWuDrop(1)', 'Neue Frage', false)}</div>`}`) + (st.res.gegen ? coWuBox(coWuVor(st.res.gegen, true)) : '');
  else if (st.st === 'antwort' && st.res) body = coWuAntBox(st);
  else if (st.st === 'notiz') body = siNzUi(st); /* F65 */
  else if (st.st === 'wf') body = siWfUi(st); /* F65, E2 a */
  else if (st.st === 'funktion') { const q = String(st.frage || '').trim(); body = coWuBox(`${q ? coWuQ(q) : ''}${coFnUi(st.fn).replace('class="mt-3" id="fx-cofn"', `class="${q ? 'mt-1' : ''}" id="fx-cofn"`)}`); } /* F53: lokal erkannt */
  else if (st.st === 'rueckfrage' && st.res) body = coWuRfBox(st);
  else if (st.st === 'vlFrage') body = coVlFrageUi(); /* F54: einmal nach der erweiterten Zustimmung fragen */
  else if (st.st === 'folge' || st.st === 'foSperre' || st.st === 'foBereich') body = coFoUi(st);
  else if (st.st === 'alt' && st.pu) body = `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">Der Plan hat sich inzwischen geändert, ich habe nichts übernommen.</p>`;
  else if (st.st === 'alt') body = `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">Der Vorschlag ist nicht mehr aktuell. Dein Plan hat sich inzwischen geändert.</p>`;
  else if (st.st === 'done') body = st.pu ? `<p class="mt-2 text-sm" role="status" style="color:var(--ok)">Alles klar, ist eingetragen.</p>` : `<p class="mt-2 text-sm" role="status" style="color:var(--ok)">Alles klar, ist eingetragen. Mit „Rückgängig“ oben holst du den vorigen Stand zurück.</p>`;
  else if (st.st === 'offline') body = `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">Du bist offline. Fragen beantworte ich nur mit Internet, dein Plan bleibt, wie er ist.</p>`;
  else if (st.st === 'ohneKi') body = coWuBox(`<p class="text-sm" role="status">Fragen zum Plan beantwortet die KI. Dafür trag in den Einstellungen unter „Coach Caden“ den Pro-Code ein. Dein Satz wurde nicht gesendet.</p>${coWuP('Übungsfolgen gehen auch ohne KI, etwa mit „Nacken verspannt“ oder „Hüfte steif“.', 'color:var(--mute)')}<div class="mt-3 flex flex-wrap gap-2">${coWuB('coWuZumSchalter()', 'Zum Pro-Code', true)}${coWuB('coWuDrop(1)', 'Neue Frage', false)}</div>`);
  else if (st.st === 'fehler') body = `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">${esc(CO_WU_ERR[st.code] || CO_WU_ERR.fehler)}</p>`;
  else if (st.st === 'gesund' && st.g === 'ess') body = cwEssUi(); /* F74 */
  else if (st.st === 'gesund') {
    const G = {schmerz:['Bei Schmerzen oder Verletzungen plane ich nicht auf Fragen hin um. Dein Satz wurde nicht gesendet. Trag es bei „Wie geht es dir heute?“ ein, passend ist „Schmerzen oder verletzt“.', coWuB("coWuFeel('inj')", 'Schmerzen oder verletzt eintragen', true)],
      infekt:['Bei Krankheit plane ich nicht auf Fragen hin um. Dein Satz wurde nicht gesendet. Trag es bei „Wie geht es dir heute?“ ein, passend ist „Krank“ oder „Leicht erkältet“.', coWuB("coWuFeel('sick')", 'Krank eintragen', true) + coWuB("coWuFeel('neck')", 'Leicht erkältet eintragen', false)],
      warn:[HLTH_T[2] + ' Dein Satz wurde nicht gesendet.', coWuB('coWuWarnRuhe()', 'Heute Ruhetag', true)],
      sonst:['Zu Gesundheitsthemen gebe ich hier keine Auskunft, und dein Satz wurde nicht gesendet. Am Plan ändert sich nichts.', '']}[st.g] || ['', ''];
    /* F65: bei Sprache Text A3, Notruf (B1) und Kopf (B6); data-sige markiert den festen Text zum Vorlesen (B13) */
    body = coWuBox(`<p class="flex gap-2 text-sm">${ic('warn', 18, 'margin-top:2px;color:var(--coWarn)')}<span data-sige>${esc(st.si ? siA3(G[0]) : G[0])}</span></p>${siGesZusatz(st)}<div class="mt-3 flex flex-wrap gap-2">${G[1]}${siGesKnopf(st)}${coWuB('coWuDrop()', 'Schließen', false)}</div>`, true);
  }
  const fuss = !(st.st === 'leer' || st.st === 'done' || st.st === 'fehler' || st.st === 'offline' || st.st === 'alt') ? ''
    : ki ? `<p class="mt-1 text-xs" style="color:var(--mute)">Gesundheitliches bitte über „Wie geht es dir heute?“.${st.st === 'fehler' && CO_WU_OHNE_REST.includes(st.code) ? '' : ' ' + (rest ? `Diese Woche noch ${rest} ${rest === 1 ? 'Frage' : 'Fragen'}.` : voll ? CO_WU_ERR.grenze : 'Diese Woche sind keine Fragen mehr frei.')}</p>`
    : `${infoK('Was kann ich fragen?', 'Frag nach einer Übungsfolge, etwa bei verspanntem Nacken. Fragen zum Plan beantwortet die KI, dafür brauchst du den Pro-Code.')}`;
  /* F54 C6: ab 4 Runden stehen die älteren Fragen eingeklappt unter „Frühere Fragen (n)“, sichtbar bleibt die vorige */
  const fd = faden.length >= 3 ? `<details class="wsec mt-3 text-sm" id="fx-cowufrueher"><summary style="min-height:44px;padding:0;gap:6px;color:var(--mute)"><span>Frühere Fragen (${faden.length - 1})</span><span class="wchev" aria-hidden="true" style="display:flex">${svgI('<path d="M6 9l6 6 6-6"/>', 16)}</span></summary>${faden.slice(0, -1).map(r => coWuNfAlt(r, st)).join('')}</details>${coWuNfAlt(faden[faden.length - 1], st)}` : faden.map(r => coWuNfAlt(r, st)).join('');
  if (siSv && siAn() && siVor()) return siSvUi(st, body, puU); /* F65 Sprachassistent: ohne Feld und ohne Antworttext */
  if (nfa) return `<div class="mt-3" id="fx-cowu" style="border-top:1px solid var(--line);padding-top:12px">${head}${fd}${body}${coWuNfUi(st, rest)}${puU}</div>`;
  return `<div class="mt-3" id="fx-cowu" style="border-top:1px solid var(--line);padding-top:12px">${head}${feld}${fuss}${body}${puU}</div>`;
}
/* Hinweis „Wusstest du schon?“: zur Startseite, „Frag den Coach“ aufgeklappt und der Cursor im Feld (sonst auf dem Knopf) */
function dykCoWu(){ if (!coWuOn()) return dykSet('settings', 'coki'); /* ohne Pro-Code kein Knopf: zum Pro-Code-Feld */
  try { if (coMinAn()) { S.coach.min = 0; save(); } } catch (e) { elog(e); } /* F60: minimierte Coach-Karte öffnen, sonst fehlt das Feld */
  coWuFdTag(); if (coWuKi() && coWuNfKann(coWuSt)) { coWuSt = {...coWuSt, open:true}; navGo(null); return dykFocus('fx-cowunf', ['#coWuNf']); } /* laufender Faden bleibt, Cursor in „Nachfragen“ */
  coWuSt = {st:'leer', txt:'', open:true}; navGo(null); dykFocus('fx-cowu', ['#coWuIn', '#coWuBtn']); }
DYK_FN.dykCoWu = () => dykCoWu();

/* Aufruf aus coCard (48d): Fehler hier lassen die Karte stehen */
function coWuKarte(){ try { return coWuUi(); } catch (e) { elog(e); return ''; } }
WN_IC.cowu = CO_WU_IC;
