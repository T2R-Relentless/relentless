/* ---------- F41: Übungsfolge auf Frage (App-Seite, ohne KI) ----------
   Regeln: claude/f41-fachregeln.md, Abschnitt „Übungsfolge auf Frage“ (U1–U5). Fragt jemand im Feld „Frag den Coach“ nach
   Mobilität für einen Bereich oder nennt eine Verspannung bzw. Steifheit, erkennt die App Bereich und Anlass selbst
   (Wortlisten, coFoErk). Der Satz geht nicht an die KI und zählt nicht zu den Anfragen des Tages. Vorher läuft die
   Gesundheitsprüfung mit der Ausnahme für Bereichswörter (coWuGesund(txt, true), U2). Die Folge besteht nur aus vorhandenen
   Übungen mit festen Dosis-Texten (CO_FO_B, U1), vor der Fahrt, vor einer harten Einheit oder bei Muskelkater mit
   eigenen dynamischen Listen (CO_FO_DYN, U1a; Tausch CO_FO_TAUSCH nur als Rückfall). Start wie rzSeqOpen: rtSel setzen, sqOpen('rt', -1). Der Plan ändert sich nicht, es
   gibt keinen Schnappschuss, die Folge zählt nicht für W11.
   Speicher (gehört über S.coach zur Sicherung): S.coach.fo = [{d, b}] (Datum und Bereich, höchstens 14 Tage, U4). */
const CO_FO_PF = 'Übe sanft und nur im schmerzfreien Bereich – bei Schmerz, Taubheit, Kribbeln oder Schwindel brich ab und lass es ärztlich abklären.';
const CO_FO_OFT = 'Kommt das immer wieder, lass es abklären und prüf deine Sitzposition auf dem Rad.';
/* U2: Bereichswörter, die mit einem Anlasswort nicht mehr als Schmerz zählen (knie bleibt), Stoppwörter, Ausnahme */
const CO_WU_MOB_FREI = ['ruecken', 'nacken', 'schulter', 'huefte'];
const CO_WU_MOB_STOP = ['ausstrahl', 'strahlt', 'zieht ins', 'zieht in den', 'zieht in die', 'stech', '=stich', 'sticht',
  /* Fachabnahme 29.11.2026: Warnzeichen bei Rückenbeschwerden (Finucane et al. 2020), Gelenk und Implantat */
  'wasserlassen', '=blase', 'stuhlgang', 'inkontinen', 'reithose', 'gefuehlsstoer', 'missempfind', 'ameisen', 'kein gefuehl', 'bladder', 'bowel', 'incontinen', 'saddle numb', 'saddle area', 'saddle anaesth', 'saddle anesth',
  '=tep', 'prothese', 'kuenstliche', 'implantat', 'ausgekugelt', 'luxation', 'gibt nach', 'knickt weg', 'klemmt', 'dick geworden', 'replacement', 'implant', 'dislocat', 'gives way', 'giving way', 'unstable', 'brennt', 'pocht', 'eingeschlafen', 'pelzig', 'gefuehllos', 'schwach', 'schwaeche', 'krampf',
  'blockier', 'blockade', 'hexenschuss', 'ischias', 'bandscheib', 'eingeklemmt', 'schiefhals', 'geschwollen', 'schwellung', 'bluterguss', 'instabil', 'ausgerenkt', 'arthrose', 'rheuma', 'operiert',
  'unfall', 'hingefallen', 'leiste', 'nicht drehen', 'kaum drehen', 'nicht bewegen', 'kaum bewegen', 'seit tagen', 'seit wochen', 'seit monaten', 'seit jahren', 'chronisch', 'staendig', 'dauernd',
  'immer wieder', 'schlimmer', 'nachts',
  '=ache', '=aching', 'sore', 'tingl', 'pins and needles', 'radiat', 'shooting', 'shoots', 'sharp', 'burning', 'throb', 'weak', 'swell', 'swollen', 'bruis', 'locked', 'pinched', 'sciatic', 'disc', 'slipped',
  'spasm', 'cramp', '=fall', '=fell', 'accident', 'surgery', 'whiplash', 'groin', 'achilles', "can't turn", 'cannot turn', "can't move", 'for days', 'for weeks', 'for months', 'chronic', 'constant',
  'keeps coming back', 'getting worse', 'at night',
  /* Nachtrag 29.11.2026 (Fachprüfung F2, F6, F7): Ausstrahlung, Kopfweh, Sturz, Thrombosezeichen, Dauer, Einschränkung */
  'kopfweh', 'bis in', 'bis ins', 'in den arm', 'ins bein', 'geroetet', 'ueberwaermt', 'rot und warm', 'warm und rot', 'flug', 'thrombose', 'schlafen ein', 'umknick', 'komisch',
  'came off', 'red and warm', 'warm and red', '=flight', '=flights', '=aches', 'cant turn', 'cant move', 'for years', '=rolled', 'feels funny', 'feels weird'];
/* Stoppmuster auf der Normalform (coWuNorm): Zahl oder „letzte“ mit Zeitraum, „kann … nicht heben/drehen/bewegen“ */
const CO_WU_MOB_RX = [/ seit (?:\d+|einer|einem|zwei|drei|vier|fuenf|sechs|ein paar|mehreren|letzte[mnr]?|vorletzte[mnr]?) (?:tag|woche|monat|jahr)/, / since last (?:week|month|year)/,
  / for (?:\d+|a|one|two|three|four|five|six|a few|several|a couple of) (?:day|week|month|year)/, / kann [a-z' ]*nicht (?:heben|drehen|bewegen|strecken|beugen)/, / (?:can't|cant|cannot) (?:lift|turn|move|raise)/,
  /* Sturz nur als „vom … gefallen“ (hingefallen und gestürzt stehen in den Listen), Ausstrahlung „down/into my“ nur mit Körperteil oder Verb */
  / vom (?:[a-z]+ ){0,2}gefallen /, / (?:down|into) my (?:leg|legs|arm|arms|hand|hands|foot|feet|fingers|back|butt|glute|glutes|neck|shoulder|shoulders|hip|calf|knee) /, / (?:runs|run|shoots|shooting|goes|going|radiates|travels) (?:down|into) /];
/* Verneinte Schmerzen („keine Schmerzen“, „tut nicht weh“) zählen bei einer Übungsfolge nicht als Schmerz. Gilt nur in der
   Gruppe schmerz und nur bei erkanntem Anlass; andere Schmerz- und Stoppwörter (Knie, stechend, taub …) sperren weiter.
   Längere Wendungen zuerst, weil die Treffer der Reihe nach herausgenommen werden. */
const CO_WU_MOB_NEIN = ['schmerzen habe ich keine', 'schmerzen hab ich keine', 'keinerlei schmerzen', 'keine schmerzen', 'ohne schmerzen', 'kein schmerz', 'schmerzfrei',
  'tut aber nicht weh', 'tut nicht weh', 'tun nicht weh', 'nicht weh', 'no pain', 'pain free', 'without pain', 'not painful', "doesn't hurt", 'doesnt hurt', 'does not hurt', "don't hurt", 'dont hurt', "isn't painful", 'isnt painful', 'not in pain'];
/* Fachabnahme 29.11.2026: Eine Verneinung mit Einschränkung („keine Schmerzen, außer beim Gehen“, „no pain unless I run“) zählt
   nicht als schmerzfrei. Diese Wörter sperren nur, wenn eine Verneinung im Satz steht (ganze Wörter). */
const CO_WU_MOB_NEIN_STOP = ['ausser', 'nur bei', 'nur wenn', 'wenn ich', 'beim', 'bei belastung', 'in ruhe', 'solange', 'sobald', 'im moment', 'momentan', 'gerade', 'zurzeit', 'meistens', 'eigentlich',
  'unless', 'except', 'only when', 'when i', 'while', 'at rest', 'right now', 'at the moment', 'usually', 'mostly'];
const CO_WU_MOB_AUS = ['muscle soreness', 'ausflug', ...CO_WU_MOB_NEIN];
/* E (Anlass); davon Körperempfinden: ohne Bereich geht der Satz trotzdem nicht an die KI. „fest“ und „tight“ sind dafür zu
   mehrdeutig („steht fest“, „tight schedule“) und zählen nur zusammen mit einem Bereich. */
const CO_FO_E = ['verspann', 'steif', '=fest', 'unbeweglich', 'eingerostet', 'verhaertet', 'muskelkater', 'mobilit', 'beweglich', 'dehn', 'lockern', 'uebung',
  'tight', '=tense', 'stiff', '=doms', 'muscle soreness', 'mobility', 'stretch', 'loosen', 'exercise', 'routine']; /* „Übungen“ ohne Bereich: geht an die KI wie bisher */
const CO_FO_KOERPER = ['verspann', 'steif', 'unbeweglich', 'eingerostet', 'verhaertet', 'muskelkater', '=tense', 'stiff', '=doms', 'muscle soreness'];
const CO_FO_KATER = ['muskelkater', '=doms', 'muscle soreness'];
/* Bereichswörter in Prüfreihenfolge (die genaueren zuerst; Treffer werden herausgenommen). '^' = Wortanfang. */
const CO_FO_BW = [
  ['bws', ['=bws', 'brustwirbel', 'oberer ruecken', 'oberen ruecken', 'obere ruecken', 'schulterblatt', '^upper back', '^thoracic']],
  ['lws', ['=lws', 'lendenwirbel', 'unterer ruecken', 'unteren ruecken', 'untere ruecken', '=kreuz', '^lower back']],
  ['hintere_kette', ['beinrueckseite', 'oberschenkelrueckseite', '^hamstring']],
  ['beine', ['=beine', '=beinen', '=bein', '=legs', '=leg']],
  ['nacken', ['nacken', '=hws', 'halswirbel', '^neck']],
  ['schulter', ['schulter', '^shoulder']],
  ['huefte', ['huefte', 'hueft', 'gesaess', '=po', 'oberschenkel', '^hip', '^glute']],
  ['waden', ['wade', 'sprunggelenk', 'knoechel', '^calf', '^calves', '^ankle']],
  ['haende', ['unterarm', 'handgelenk', '=hand', 'haende', '^forearm', '^wrist', '=hands']],
  ['ganzkoerper', ['ganzkoerper', 'ganzer koerper', 'ganzen koerper', 'ueberall', '^full body', '^whole body']],
  ['ruecken', ['ruecken', '^my back']]];
/* Körperstellen ohne eigene Folge (U1: kein Bereich für Fuß, Kiefer und Zehen): keine Folge, auch nicht „Ganzer Körper“ */
const CO_FO_OHNE_B = ['fuss', 'fuesse', '=zeh', '=zehe', '=zehen', 'ferse', 'kiefer', '^foot', '^feet', '=toe', '=toes', '^heel', '^jaw'];
/* U1: Bereich → Anzeige, kurz (k, etwa 5 Min.) und lang (l, etwa 10 Min.); Dosis-Texte wie in MOB/MOB_RT */
const CO_FO_NACKEN_K = [['chintuck', '10 Wiederholungen'], ['neck', '5 pro Seite'], ['thread', '6 pro Seite'], ['doorpec', '30 Sek. pro Seite']];
const CO_FO_SCHULTER_L = [['catcow', '8 langsame Wiederholungen'], ['chintuck', '10 Wiederholungen'], ['tspine', '8 pro Seite'], ['thread', '6 pro Seite'], ['openbook', '6 pro Seite'], ['doorpec', '45 Sek. pro Seite'], ['child', '60 Sek.']];
const CO_FO_B = {
  nacken:{n:'Nacken', k:CO_FO_NACKEN_K,
    l:[['chintuck', '10 Wiederholungen'], ['neck', '5 pro Seite'], ['tspine', '6 pro Seite'], ['thread', '6 pro Seite'], ['openbook', '6 pro Seite'], ['doorpec', '45 Sek. pro Seite'], ['child', '45 Sek.']]},
  schulter:{n:'Schultern und Brust', k:[['tspine', '6 pro Seite'], ['thread', '6 pro Seite'], ['openbook', '6 pro Seite'], ['doorpec', '30 Sek. pro Seite']], l:CO_FO_SCHULTER_L},
  bws:{n:'Oberer Rücken (Brustwirbelsäule)', k:[['catcow', '8 langsame Wiederholungen'], ['tspine', '6 pro Seite'], ['thread', '6 pro Seite'], ['openbook', '6 pro Seite']],
    l:[['catcow', '10 langsame Wiederholungen'], ['tspine', '8 pro Seite'], ['thread', '6 pro Seite'], ['openbook', '6 pro Seite'], ['sphinx', '45 Sek.'], ['doorpec', '45 Sek. pro Seite'], ['child', '45 Sek.']]},
  lws:{n:'Unterer Rücken', k:[['catcow', '8 langsame Wiederholungen'], ['hipflex', '45 Sek. pro Seite'], ['fig4', '45 Sek. pro Seite'], ['child', '45 Sek.']],
    l:[['catcow', '10 langsame Wiederholungen'], ['hipflex', '45 Sek. pro Seite'], ['ham', '45 Sek. pro Bein'], ['fig4', '45 Sek. pro Seite'], ['sphinx', '45 Sek.'], ['child', '60 Sek.']]},
  huefte:{n:'Hüfte und Gesäß', k:[['hipcar', '5 pro Seite'], ['hip9090', '8 Wiederholungen'], ['hipflex', '45 Sek. pro Seite'], ['fig4', '45 Sek. pro Seite']],
    l:[['hipcar', '5 pro Seite'], ['hip9090', '8 Wiederholungen'], ['wgs', '4 pro Seite'], ['hipflex', '45 Sek. pro Seite'], ['fig4', '45 Sek. pro Seite'], ['addrock', '10 pro Seite']]},
  hintere_kette:{n:'Beinrückseite', k:[['hamfloss', '10 pro Seite'], ['ham', '45 Sek. pro Bein'], ['fig4', '45 Sek. pro Seite']],
    l:[['catcow', '8 langsame Wiederholungen'], ['wgs', '4 pro Seite'], ['hamfloss', '10 pro Seite'], ['ham', '45 Sek. pro Bein'], ['fig4', '45 Sek. pro Seite'], ['calfwall', '10 pro Seite'], ['child', '45 Sek.']]},
  /* „Beine“ allgemein (etwa Muskelkater in den Beinen): Folgen der Beinrückseite, sie decken Oberschenkelrückseite, Waden und Hüfte ab; Titel passend zum Satz */
  beine:{n:'Beine (Rückseite, Waden, Hüfte)', k:null, l:null},
  waden:{n:'Waden und Sprunggelenk', k:[['anklecar', '8 pro Seite'], ['calfwall', '10 pro Seite'], ['ham', '45 Sek. pro Bein'], ['squathold', '30 Sek.']],
    l:[['anklecar', '8 pro Seite'], ['calfwall', '10 pro Seite'], ['legswing', '10 pro Seite'], ['hamfloss', '10 pro Seite'], ['ham', '45 Sek. pro Bein'], ['squathold', '30 Sek.'], ['wgs', '4 pro Seite']]},
  /* nur eine eigene Übung (wrist): lang ist die Liste schulter-lang mit wrist an erster Stelle */
  haende:{n:'Unterarme und Hände', k:[['wrist', '30 Sek.'], ['chintuck', '10 Wiederholungen'], ['doorpec', '30 Sek. pro Seite'], ['thread', '6 pro Seite']], l:[['wrist', '30 Sek.'], ...CO_FO_SCHULTER_L]},
  /* MOB_RT.pre (kurz) bzw. MOB_RT.post (lang), Variante weiter über S.mobRot wie rtOpen */
  ganzkoerper:{n:'Ganzer Körper', rt:{k:'pre', l:'post'}}};
/* Vor der Fahrt, vor harter Einheit, bei Muskelkater: Halteübung → dynamisch; steht der Ersatz schon in der Folge, entfällt sie */
const CO_FO_TAUSCH = {hipflex:['lungetw', '6 pro Seite'], couch:['hamfloss', '10 pro Seite'], ham:['hamfloss', '10 pro Seite'], fig4:['hip9090', '8 Wiederholungen'], pigeon:['hip9090', '8 Wiederholungen'],
  seatfig4:['hip9090', '8 Wiederholungen'], doorpec:['openbook', '6 pro Seite'], child:['catcow', '8 langsame Wiederholungen'], sphinx:['catcow', '8 langsame Wiederholungen'], squathold:['calfwall', '10 pro Seite']};
/* U1a (Nachtrag 29.11.2026): eigene dynamische Listen je Bereich statt des Tauschs. kurz etwa 5, lang etwa 10 Min. auch bei
   5 bis 20 s Übergang (sqMin). ganzkoerper kurz bleibt MOB_RT.pre mit Varianten, lang ist eine feste Liste (S.mobRot unverändert).
   Der Tausch CO_FO_TAUSCH bleibt nur Rückfall für Listen ohne eigene dynamische Fassung. */
const CO_FO_SCHULTER_DL = [['catcow', '10 langsame Wiederholungen'], ['chintuck', '10 Wiederholungen'], ['tspine', '8 pro Seite'], ['thread', '8 pro Seite'], ['openbook', '8 pro Seite'], ['lungetw', '6 pro Seite'], ['wgs', '4 pro Seite']];
const CO_FO_DYN = {
  nacken:{k:[['chintuck', '10 Wiederholungen'], ['neck', '5 pro Seite'], ['tspine', '6 pro Seite'], ['thread', '6 pro Seite']],
    l:[['catcow', '10 langsame Wiederholungen'], ['chintuck', '10 Wiederholungen'], ['neck', '5 pro Seite'], ['tspine', '8 pro Seite'], ['thread', '8 pro Seite'], ['openbook', '8 pro Seite'], ['wgs', '4 pro Seite']]},
  schulter:{k:[['chintuck', '10 Wiederholungen'], ['tspine', '6 pro Seite'], ['thread', '6 pro Seite'], ['openbook', '6 pro Seite']],
    l:CO_FO_SCHULTER_DL},
  bws:{k:[['catcow', '8 langsame Wiederholungen'], ['tspine', '6 pro Seite'], ['thread', '6 pro Seite'], ['openbook', '6 pro Seite']],
    l:[['catcow', '10 langsame Wiederholungen'], ['tspine', '8 pro Seite'], ['thread', '8 pro Seite'], ['openbook', '8 pro Seite'], ['lungetw', '6 pro Seite'], ['wgs', '5 pro Seite']]},
  lws:{k:[['catcow', '8 langsame Wiederholungen'], ['hip9090', '8 Wiederholungen'], ['lungetw', '6 pro Seite'], ['hamfloss', '10 pro Seite']],
    l:[['catcow', '10 langsame Wiederholungen'], ['hipcar', '5 pro Seite'], ['hip9090', '10 Wiederholungen'], ['lungetw', '6 pro Seite'], ['openbook', '6 pro Seite'], ['hamfloss', '12 pro Seite'], ['addrock', '10 pro Seite']]},
  huefte:{k:[['legswing', '10 pro Seite'], ['hipcar', '5 pro Seite'], ['hip9090', '8 Wiederholungen'], ['lungetw', '6 pro Seite']],
    l:[['legswing', '10 pro Seite'], ['hipcar', '5 pro Seite'], ['hip9090', '10 Wiederholungen'], ['lungetw', '6 pro Seite'], ['wgs', '5 pro Seite'], ['addrock', '10 pro Seite'], ['catcow', '8 langsame Wiederholungen']]},
  hintere_kette:{k:[['legswing', '10 pro Seite'], ['hamfloss', '10 pro Seite'], ['wgs', '4 pro Seite'], ['calfwall', '10 pro Seite']],
    l:[['catcow', '8 langsame Wiederholungen'], ['legswing', '10 pro Seite'], ['hamfloss', '12 pro Seite'], ['wgs', '5 pro Seite'], ['lungetw', '6 pro Seite'], ['addrock', '10 pro Seite'], ['calfwall', '12 pro Seite']]},
  waden:{k:[['anklecar', '8 pro Seite'], ['calfwall', '10 pro Seite'], ['legswing', '10 pro Seite'], ['hamfloss', '10 pro Seite']],
    l:[['anklecar', '8 pro Seite'], ['calfwall', '12 pro Seite'], ['legswing', '10 pro Seite'], ['hamfloss', '12 pro Seite'], ['hipcar', '5 pro Seite'], ['lungetw', '6 pro Seite'], ['wgs', '5 pro Seite']]},
  haende:{k:[['wrist', '30 Sek.'], ['chintuck', '10 Wiederholungen'], ['tspine', '6 pro Seite'], ['thread', '6 pro Seite'], ['openbook', '6 pro Seite']],
    l:[['wrist', '30 Sek.'], ...CO_FO_SCHULTER_DL]},
  ganzkoerper:{l:[['catcow', '8 langsame Wiederholungen'], ['legswing', '10 pro Seite'], ['hipcar', '5 pro Seite'], ['lungetw', '6 pro Seite'], ['wgs', '4 pro Seite'], ['hip9090', '8 Wiederholungen'], ['hamfloss', '10 pro Seite'], ['tspine', '6 pro Seite'], ['thread', '6 pro Seite']]}};
CO_FO_B.beine.k = CO_FO_B.hintere_kette.k; CO_FO_B.beine.l = CO_FO_B.hintere_kette.l; CO_FO_DYN.beine = CO_FO_DYN.hintere_kette;
const CO_FO_OHNE = ['dislocate', 'couch', 'pigeon']; /* nie in einer Coach-Folge */
const CO_FO_VOR = ['vor der fahrt', 'vor dem fahren', 'vor der ausfahrt', 'vor der tour', '=gleich', 'aufwaerm', 'before my ride', 'before the ride', 'before ride', 'before riding', 'warm up', 'warmup'];
const CO_FO_NACH = /(?:^| )(?:nach (?:der|dem|meiner|meinem) (?:[a-z]+ )?(?:fahrt|ausfahrt|tour|runde|training|einheit)|after (?:my|the|a) (?:[a-z]+ )?(?:ride|training|session)|ruhetag|rest day)(?= |$)/;

/* Wortliste auf Normalform n (coWuNorm): '=' ganzes Wort, '^' Wortanfang, sonst auch im Wortinneren. Ergebnis: Treffer oder '' */
function coFoHit(n, L){
  for (const w0 of L) { const k = w0[0] === '=' || w0[0] === '^' ? w0[0] : '', w = coWuNorm(k ? w0.slice(1) : w0).trim();
    if (k === '=' ? n.includes(' ' + w + ' ') : k === '^' ? n.includes(' ' + w) : n.includes(w)) return w0; }
  return '';
}
/* Bereich aus dem Satz: einer → dieser, zwei oder mehr → ganzkoerper, „Rücken“ ohne oben/unten → lws. '' ohne Bereich. */
function coFoBereich(txt){
  let n = coWuNorm(txt); const aus = ((CO_WU_GES.find(G => G.g === 'schmerz') || {}).aus || []).map(a => coWuNorm(a).trim());
  n = aus.reduce((s, a) => s.split(a).join(' '), n);
  const found = [];
  for (const [b, L] of CO_FO_BW) {
    let hit = coFoHit(n, L);
    while (hit) { if (!found.includes(b)) found.push(b); const k = hit[0] === '=' || hit[0] === '^' ? 1 : 0, w = coWuNorm(hit.slice(k)).trim(); n = n.split(w).join(' '); hit = coFoHit(n, L); }
  }
  if (found.includes('beine') && found.includes('hintere_kette')) found.splice(found.indexOf('beine'), 1);
  const B = found.map(b => b !== 'ruecken' ? b : /(?:^| )(?:oben|obere[nrs]?)(?= |$)/.test(coWuNorm(txt)) ? 'bws' : 'lws').filter((b, i, a) => a.indexOf(b) === i);
  return !B.length ? '' : B.includes('ganzkoerper') || B.length > 1 ? 'ganzkoerper' : B[0];
}
/* Erkennung für coWuSend. Ergebnis: null (kein Anlasswort) oder {e (Anlasswort), koerper (Körperempfinden), b (Bereich oder ''), ohne (Stelle ohne Folge), len 'k'|'l', dyn, kater} */
function coFoErk(txt){
  const n = coWuNorm(txt), e = coFoHit(n, CO_FO_E); if (!e) return null;
  const kater = !!coFoHit(n, CO_FO_KATER), vor = !!coFoHit(n, CO_FO_VOR), nach = CO_FO_NACH.test(n);
  /* Minuten: Standard kurz; lang bei „10“, „länger“, „Ruhetag“; andere Minutenwerte auf 5 oder 10 gesetzt */
  const mi = /(?:^| )(\d{1,3}) ?(?:min|mins|minute|minuten|minutes)(?= |$)/.exec(n);
  const lang = mi ? +mi[1] >= 8 : / (?:10|zehn|ten) /.test(n) || / (?:laenger|longer) /.test(n) || /(?:^| )(?:ruhetag|rest day)(?= |$)/.test(n);
  let heute = false;
  try { const t = todayIdx(), x = S.plan && S.plan[t]; heute = ['hart', 'check', 'event'].includes(coWuArt(x)) && !coWuDone({cur:true}, t); } catch (er) { elog(er); }
  const b = coFoBereich(txt);
  return {e, koerper:!!coFoHit(n, CO_FO_KOERPER), b, ohne:!b && !!coFoHit(n, CO_FO_OHNE_B), len:lang ? 'l' : 'k', dyn:kater || vor || (!nach && heute), kater};
}
/* Nächste Variante einer Routine wie rtOpen, ohne Varianten mit Übungen, die nicht in eine Coach-Folge gehören */
function coFoVar(kind){
  const r = MOB_RT[kind], last = Number.isInteger((S.mobRot || {})[kind]) ? S.mobRot[kind] : -1;
  for (let j = 1; j <= r.v.length; j++) { const v = (last + j) % r.v.length; if (!r.v[v].some(([id]) => CO_FO_OHNE.includes(id))) return v; }
  return 0;
}
/* Folge bauen: {b, len, dyn, n (Bereich), ex:[[id, Name, Dosis]], m (Minuten wie sqMin), v (Variante bei ganzkoerper)} */
function coFoBau(b, len, dyn){
  const B = CO_FO_B[b]; if (!B) return null; let L, v = null;
  const DL = dyn && CO_FO_DYN[b] && CO_FO_DYN[b][len];
  if (DL) L = DL;
  else if (B.rt) { const kind = B.rt[len]; v = coFoVar(kind); L = MOB_RT[kind].v[v].map(([id, , d]) => [id, d]); }
  else L = B[len] || B.k;
  L = L.filter(([id]) => !CO_FO_OHNE.includes(id));
  if (dyn && !DL) { const out = [];
    L.forEach(([id, d]) => { const t = CO_FO_TAUSCH[id];
      if (!t) { if (!out.some(q => q[0] === id)) out.push([id, d]); return; }
      if (out.some(q => q[0] === t[0]) || L.some(q => q[0] === t[0])) return;
      out.push(t); });
    L = out; }
  const ex = L.filter(([id]) => EXI[id] && EXP[id]).map(([id, d]) => [id, EXI[id].t, d]);
  return {b, len, dyn, n:B.n, ex, v, m:sqMin({n:B.n, ex}, len === 'l' ? 10 : 5)};
}
/* U4: Bereich mit Anlasswort an 3 Tagen innerhalb von 14 → Zusatzsatz. Gespeichert nur Datum und Bereich, höchstens 14 Tage. */
function coFoZaehl(b){
  S.coach = S.coach || {}; const d = iso(0), L = (Array.isArray(S.coach.fo) ? S.coach.fo : []).filter(x => x && typeof x.d === 'string' && x.d > iso(-14) && x.d <= d && CO_FO_B[x.b]);
  if (!L.some(x => x.d === d && x.b === b)) L.push({d, b});
  S.coach.fo = L.slice(-60);
  const k = x => x === 'beine' ? 'hintere_kette' : x; /* U4: Beine und Beinrückseite zählen gemeinsam */
  return new Set(L.filter(x => k(x.b) === k(b)).map(x => x.d)).size >= 3;
}
/* Aufruf aus coWuSend nach der Gesundheitsprüfung: true, wenn die App den Satz selbst beantwortet hat (dann nichts senden) */
function coFoSend(txt, fo){
  if (!fo) return false;
  if (!fo.b) { if (!fo.koerper && !fo.ohne) return false; coWuSt = {st:'foBereich', ohne:!!fo.ohne, frage:txt, txt, open:true}; render(); return true; }
  /* U2: heute „Krank“ oder „Schmerzen oder verletzt“ eingetragen → keine Folge, der Ruhetag-Text sagt schon „keine Übungen“ */
  let lv = ''; try { const x = S.plan && S.plan[todayIdx()]; lv = x && (x.feel === 'sick' || x.feel === 'inj') ? x.feel : ''; } catch (er) { elog(er); }
  if (lv) { coWuSt = {st:'foSperre', lv, txt:'', open:true}; render(); return true; }
  coFoZeig(txt, fo.b, fo.len, fo.dyn);
  return true;
}
function coFoZeig(txt, b, len, dyn){
  let oft = false; try { oft = coFoZaehl(b); save(); } catch (er) { elog(er); }
  coWuSt = {st:'folge', fo:{b, len, dyn, oft}, frage:txt, txt:'', open:true}; render();
}
/* „Folge für den ganzen Körper“ aus der Rückfrage nach dem Bereich */
function coFoGanz(){ const st = coWuSt; if (st.st !== 'foBereich' || st.ohne) return; const fo = coFoErk(st.frage || '') || {len:'k', dyn:false}; coFoZeig(st.frage || '', 'ganzkoerper', fo.len, fo.dyn); }
function coFoLen(){ const st = coWuSt; if (st.st !== 'folge' || !st.fo) return; coWuSt = {...st, fo:{...st.fo, len:st.fo.len === 'l' ? 'k' : 'l'}}; render(); }
/* Start im vorhandenen Ablauf wie rzSeqOpen; ganzkoerper rückt die Variante weiter wie rtOpen */
function coFoStart(){
  const st = coWuSt; if (st.st !== 'folge' || !st.fo) return;
  const f = coFoBau(st.fo.b, st.fo.len, st.fo.dyn); if (!f || !f.ex.length) return;
  if (f.v != null) { S.mobRot = S.mobRot && typeof S.mobRot === 'object' ? S.mobRot : {}; S.mobRot[CO_FO_B[f.b].rt[f.len]] = f.v; try { save(); } catch (er) { elog(er); } }
  rtSel = {n:f.n, sn:trTxt('Übungsfolge: ' + f.n), get m(){ return sqMin(this, f.m); }, intro:'', ex:f.ex, rt:'coach-' + f.b + '-' + f.len + (f.dyn ? '-dyn' : ''), rv:f.v || 0, pf:CO_FO_PF};
  sqOpen('rt', -1);
}

/* ---------- Oberfläche (in coWuUi) ---------- */
function coFoUi(st){
  const pf = `<p class="mt-2 flex gap-2 text-sm">${ic('warn', 18, 'margin-top:2px;color:var(--coWarn)')}<span>${esc(CO_FO_PF)}</span></p>`;
  if (st.st === 'foSperre') return coWuBox(`<p class="flex gap-2 text-sm" role="status">${ic('warn', 18, 'margin-top:2px;color:var(--coWarn)')}<span>${esc(feelPlan({}, st.lv).st)}</span></p><div class="mt-3 flex flex-wrap gap-2">${coWuB('coWuDrop()', 'Schließen', false)}</div>`, true);
  if (st.st === 'foBereich' && st.ohne) return coWuBox(`<p class="text-sm" role="status">Für diese Stelle hat der Coach keine Übungsfolge. Kommt das öfter oder tut es weh, lass es abklären. Dein Satz wurde nicht gesendet.</p><div class="mt-3 flex flex-wrap gap-2">${coWuB('coWuDrop(1)', 'Neue Frage', false)}${coWuB('coWuDrop()', 'Schließen', false)}</div>`);
  if (st.st === 'foBereich') return coWuBox(`<p class="text-sm" role="status">Für welchen Bereich soll die Übungsfolge sein? Nenn ihn in deiner Frage, zum Beispiel Nacken, oberer Rücken, Hüfte oder Waden. Dein Satz wurde nicht gesendet.</p><div class="mt-3 flex flex-wrap gap-2">${coWuB('coFoGanz()', 'Ganzer Körper', true)}${coWuB('coWuDrop()', 'Schließen', false)}</div>`);
  const fo = st.fo, f = coFoBau(fo.b, fo.len, fo.dyn), o = coFoBau(fo.b, fo.len === 'l' ? 'k' : 'l', fo.dyn); if (!f) return '';
  const q = String(st.frage || '').trim(), alt = o && JSON.stringify(o.ex) !== JSON.stringify(f.ex);
  return coWuBox(`${q ? `<p class="text-xs" style="color:var(--mute)" data-noi18n>${lang() === 'en' ? `“${esc(q)}”` : `„${esc(q)}“`}</p>` : ''}<p class="${q ? 'mt-1 ' : ''}text-sm font-semibold" role="status">Übungsfolge: ${esc(f.n)}, etwa ${f.m} Minuten</p>
    ${fo.dyn ? '<p class="mt-0.5 text-xs" style="color:var(--mute)">In Bewegung, ohne langes Halten.</p>' : ''}<ol class="mt-1 list-decimal space-y-0.5 pl-5 text-sm" id="fx-cofo">${f.ex.map(x => `<li>${esc(x[1])}</li>`).join('')}</ol>${pf}
    ${fo.oft ? `<p class="mt-2 flex gap-2 text-sm">${ic('warn', 18, 'margin-top:2px;color:var(--coWarn)')}<span>${esc(CO_FO_OFT)}</span></p>` : ''}
    <div class="mt-3 flex flex-wrap gap-2">${coWuB('coFoStart()', `<span class="inline-flex items-center gap-2">${ic('play', 18)}<span>Folge starten</span></span>`, true)}${alt ? coWuB('coFoLen()', (fo.len === 'l' ? 'Kürzer' : 'Länger') + (o.m !== f.m ? ` (${o.m} Min.)` : ''), false) : ''}${coWuB('coWuDrop(1)', 'Neue Frage', false)}</div>`);
}
