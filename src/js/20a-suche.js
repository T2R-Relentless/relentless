/* ---------- F64: Suche auf „Mehr“: eine Funktion oder Einstellung der App schnell finden ----------
   Quellen: Funktionskatalog des Coachs (CO_FN, Ziel und Verfügbarkeit über coFnZiel, Sprung über coFnGo wie beim Coach),
   Hinweise aus „Wusstest du schon?“ ohne Gegenstück im Katalog (DYK, nur die in SR_T benannten, Bedingung t[4]),
   Einstellungsseiten (SET_T), Zeilen von „Mehr“ und Export, Wissen (WGRP, Sprung über coFnWissen) und Übungen (EXI, openEx).
   Abgleich: klein, ä → ae, ß → ss; jedes Wort der Suche muss passen, Wortanfang zählt mehr als Wortmitte,
   Titel vor Synonymen (SR_SYN) vor Satz. Im Englischen enthält der Index zusätzlich die Übersetzung (trTxt).
   Unter 18 wie beim Coach (coFnWahl) keine Gewichts- und Mengenthemen. Beim Tippen wird nur die Trefferliste erneuert
   (kein render(), sonst verliert das Feld auf dem iPhone den Fokus). Der Suchtext lebt nur in srQ: nie gespeichert,
   nie gezählt (track), nie protokolliert (elog), verlässt nie das Gerät. */
let srQ = '', srHits = [], srIdxC = null;
const SR_LUPE = '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>';
const SR_MAX = 8;
const srNorm = s => String(s == null ? '' : s).toLowerCase().replace(/­/g, '').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '');
const srPlain = s => String(s || '').replace(/<[^>]*>/g, '').replace(/&shy;/g, '').replace(/­/g, '');
/* Titel der Funktionen (Katalog des Coachs und ausgewählte Hinweise); Hinweise ohne Eintrag hier erscheinen nicht in der Suche */
const SR_T = {
  tire:'Reifendruck', wvor:'Essen vor dem Training', wnach:'Essen nach dem Training', clo:'Kleidung für heute', wx:'Wetter', fuel:'Essen zur Einheit', feel:'Befinden',
  hr:'Puls eintragen', age:'Alter und Erholung', hk:'FTP und Gewicht eintragen', tb:'Zeitbudget je Jahreszeit', vac:'Urlaub ohne Rad', rz:'Reisemodus', shift:'Planstart verschieben',
  day:'Tag sperren', move:'Einheit verschieben', variant:'Andere Variante', woplan:'Tage tauschen', rd:'Lockere Zusatzfahrt', commute:'Pendeln', impcmp:'Wochenbilanz',
  ms:'Fitness-Checks', check:'Plan-Check', subs:'Rennen der Saison', evedit:'Events bearbeiten', lim:'Zeitlimit des Events', evall:'Einschätzung je Rennen', tpshort:'Zwei Rennen kurz nacheinander',
  form:'Formkurve', pb:'Bestwerte', mmprof:'Leistungsprofil', vo2:'VO2max', tsslb:'Trainingsbelastung (TSS)', logbook:'Logbuch', up:'Fahrt hochladen', trace:'Fahrtbewertung', route:'Höhenprofil',
  mfday:'Zwei Fahrten an einem Tag', ex:'Kraftübungen', mob:'Mobilitätsroutinen', seq:'Übungsablauf mit Tönen', sci:'Wissen', exp:'Training übertragen', fw:'Wochenpaket für Garmin', garmin:'Garmin Connect verbinden',
  imp:'Ältere Garmin-Fahrten importieren', backup:'Sicherung speichern', bkcloud:'Sicherung in der Cloud', plans:'Meine Pläne', coauto:'Automatische Entlastung', copu:'Morgennachricht des Coachs', coname:'Vorname für den Coach',
  wkprof:'Ablauf der Einheit als Grafik', seasonchk:'Saison-Check', sqk:'Takt bei Übungen', sqt:'Hinweise in der Übungssequenz', vo2h:'Bestwerte nachrechnen', rzday:'Tageswahl auf Reisen',
  dark:'Dunkles Design', inst:'App auf den Home-Bildschirm', v2r:'VO2max-Trend', gmdel:'Garmin trennen', fitmeld:'Wieder fit melden', coantw:'Dem Coach antworten', pulshin:'Pulshinweis',
  rzwp:'Reisen in der Woche', coach:'Coach Caden', coki:'Pro-Version', cowu:'Frag Caden', covl:'Vergleich mit früher', copla:'Woche umbauen lassen', cofit:'Fitness einordnen lassen',
  hg:'Gesundheitsdaten', hgab:'Body Battery und Stress', vo2g:'VO2max von Garmin', dfx:'Auswertung deiner Fahrt', rgjahr:'Jahresrückblick', rchinweis:'Hinweis auf deinen Rückblick', rccwoche:'Cadens Feedback zur Woche', cbf:'Cadens tägliche Analyse', comin:'Coach verkleinern', hs:'Startseite anpassen', hsl:'Werte-Reihe auf Heute', hswg:'Große Widgets und Darstellung', hsana:'Auswertungen auf der Startseite', ekweg:'Entkopplung nachrechnen', erweg:'Ermüdungsresistenz als Kurve', gz:'Gesamtplan als Zeitstrahl', ga:'Aufbau der Grafiken', egz:'Zielzeit-Check', psk:'FTP-Kurve im Plan-Check', pss:'Saison als Zeitstrahl', nvk:'Tage der Woche direkt öffnen', nvw:'Mit einem Wisch zurück', kl:'Kohlenhydrate mitzählen',
  lbf:'Fahrten im Logbuch finden', lbfx:'Fahrten filtern und sortieren', coda:'Was der Coach sehen darf', si:'Spracheingabe', fos:'Saison auf einen Blick', wotag:'Wochenansicht mit Tagesprofilen', wkabl:'Sprints und Trittfrequenz in der Grafik', wkstg:'Steigerungen beim Einfahren', ezweck:'Wozu diese Einheit?', karte:'Karte im Logbuch', ppabgl:'Passt der Plan noch?', zwr:'Zwift-Rennen im Plan', zwfr:'Fahrt als Rennen werten', ivstopp:'Intervalle draußen'
};
/* Einstellungsseiten: [Anker in DYK_AT (Sprung direkt zum Feld) oder null, kurzer Satz] */
const SR_SET = {
  'set-lang':['lang', 'Deutsch oder Englisch, hell oder dunkel, Hilfen und Fehlerprotokoll.'], 'set-ali':['ali', 'Trainingstage, Zeit pro Woche, Pendeln, Urlaub und Planstart.'],
  'set-hr':['hr', 'Maximale Herzfrequenz, Schwellenpuls und Wattmesser.'], 'set-wf':['wf', 'Körpergewicht und FTP, gemessen oder geschätzt.'], 'set-age':['age', 'Geburtsdatum für die Erholung nach Alter.'],
  'set-health':[null, 'Wichtiger Hinweis vor dem Training.'], 'set-sq':['sq', 'Töne, Ansagen und Übergänge der Übungen.'], 'set-wx':['wx', 'Ort für Wettervorhersage und Kleidungstipp.'],
  'set-gm':['gmc', 'Fahrten und Gesundheitsdaten von Garmin holen.'], 'set-priv':['priv', 'Anonyme Statistik und Karte im Logbuch ein- oder ausschalten.'], 'set-rz':[null, 'Plan für Reisen mit oder ohne Rad.'],
  'set-coach':[null, 'Tägliche Nachricht, Frag Caden und Pro.']
};
/* Wissen: Abschnitt → [Titel, Untertitel] wie auf der Seite Wissen */
const SR_W = {'w-calc':['Dein Verpflegungsrechner', 'Persönliche Mengen für heute und dein Event'], 'w-alltag':['Ernährung im Alltag', 'Kohlenhydrate nach Trainingslast, Eiweiß, Mikronährstoffe'],
  'w-vor':['Vor dem Training und am Renntag', 'Frühstück, Kohlenhydrat-Laden, Timing'], 'w-waehrend':['Während der Fahrt', 'Wie viel, was und wann: Kohlenhydrate, Trinken, Salz'],
  'w-nach':['Nach dem Training', 'Regeneration und Auffüllen'], 'w-supp':['Supplemente mit Evidenz', 'Koffein, Nitrat und worauf du achten solltest'],
  'w-sex':['Frauen und Männer', 'Was beim Training wirklich anders ist und was nicht'], 'w-energie':['Energieverfügbarkeit', 'Warum zu wenig essen der Leistung schadet'],
  'w-zeit':['Wenig Zeit?', 'Intensität statt Umfang und Hebel am Renntag'], 'w-train':['Trainingsgrundlagen', 'Belastung und Anpassung, Periodisierung, Intensitätsverteilung'],
  'w-zonen':['Zonen und Kennzahlen', 'Deine Wattbereiche und was FTP, TSS und CTL bedeuten'], 'w-erh':['Erholung und Schlaf', 'Was die Anpassung möglich macht'],
  'w-race':['Renntaktik und Pacing', 'Gleichmäßig fahren, Windschatten nutzen, richtig verpflegen']};
/* Synonyme (Deutsch und Englisch, schon in Suchform: klein, ae statt ä): [Schlüssel der Einträge], Wörter */
const SR_SYN = [
  [['hr', 'set-hr', 'pulshin'], 'puls herzfrequenz hf hfmax heart rate hr bpm schwellenpuls lthr'],
  [['backup', 'bkcloud'], 'backup sicherung sichern datensicherung daten restore wiederherstellen'],
  [['backup'], 'plaene und sicherung'], /* früherer Name (bis F84) */
  [['dark', 'set-lang'], 'dark dunkel darkmode nachtmodus design hell light theme'],
  [['tire', 'tool-tire'], 'reifen tire tyre luftdruck psi'],
  [['ex', 'mob', 'seq', 'sqk', 'sqt'], 'knie knee ruecken back dehnen stretching kraft strength gym'],
  [['hk', 'set-wf'], 'gewicht weight kg ftp watt'],
  [['set-lang'], 'sprache language english englisch deutsch german'],
  [['garmin', 'set-gm', 'imp', 'fw', 'gmdel', 'hg'], 'garmin connect uhr watch'],
  [['vac', 'rz', 'set-rz', 'rzday'], 'urlaub vacation holiday reise travel ferien'],
  [['exp', 'exp-ics'], 'kalender calendar ical ics termine'],
  [['exp', 'exp-zwo'], 'zwift rolle indoor trainer'],
  [['wx', 'clo', 'set-wx'], 'wetter weather regen kaelte kleidung clothing anziehen'],
  [['age', 'set-age'], 'alter age geburtsdatum birthday'],
  [['shift', 'vac'], 'pause krank krankheit sick'],
  [['move', 'day', 'woplan'], 'tauschen verschieben swap move'], [['day', 'woplan'], 'tag nicht moeglich sperren woche planen block plan week'],
  [['coach', 'cowu', 'set-coach', 'coki', 'copu'], 'coach ki ai assistent fragen pro caden persoenlicher personal trainer'],
  [['check', 'seasonchk'], 'ziel goal zielzeit'],
  [['form', 'tsslb'], 'ctl atl tsb fitness ermuedung fatigue'],
  [['vo2', 'v2r', 'vo2g'], 'vo2max sauerstoff oxygen'],
  [['up', 'rides', 'trace'], 'upload hochladen fit gpx tcx datei file'],
  [['logbook', 'lbf', 'lbfx', 'route'], 'logbuch logbook fahrten rides history verlauf filter sortieren sort'],
  [['karte', 'route', 'set-priv'], 'karte map landkarte strecke route openstreetmap osm'],
  [['ppabgl', 'impcmp'], 'plan passt abgleich blockbilanz bilanz ausfall ausgefallen anpassen folgewochen review adjust missed'],
  [['set-priv'], 'datenschutz privacy statistik tracking'],
  [['wvor', 'wnach', 'fuel', 'w-calc', 'w-waehrend'], 'essen ernaehrung food nutrition kohlenhydrate carbs riegel gel trinken'],
  [['pmor'], 'morgens morning ruhepuls puls resting heart rate hr hfv hrv schlaf sleep manuell eintragen eingeben von hand enter manually'],
  [['hg', 'hgab'], 'schlaf sleep hfv hrv ruhepuls body battery stress'],
  [['commute'], 'arbeitsweg commute arbeit'],
  [['hs', 'hsl', 'hswg'], 'startseite home heute karten widgets gross groesse darstellung verlauf balken bereitschaft'],
  [['hsana'], 'effizienz drift aerobe efficiency ermuedungsresistenz durability fatigue resistance empfinden anstrengung effort exertion rpe entkopplung decoupling widgets'],
  [['erweg'], 'ermuedungsresistenz ermuedung durability fatigue resistance lange fahrt bestwert 5 minuten kj kurve curve'],
  [['egz'], 'zielzeit skala prognose noetig watt target time forecast'],
  [['psk'], 'plan check kurve ftp verlauf prognose szenario curve forecast'],
  [['pss'], 'saison events zeitstrahl phasen fitness season timeline'],
  [['kl'], 'kohlenhydrat laden carboloading carb loading ladetag mitzaehlen zaehlen essen counting'],
  [['ga'], 'animation animiert aufbau grafik diagramm bewegung reduzieren charts animated build up reduce motion'],
  [['gz'], 'gesamtplan zeitstrahl phasen basis aufbau spitze tapering erholungswoche timeline full plan phases recovery week'],
  [['ekweg'], 'entkopplung effizienz drift decoupling efficiency aerobe rechnung haelften watt pro herzschlag puls calculation'],
  [['nvk'], 'zurueck navigation karten antippen tag oeffnen diese woche back tap cards day open'],
  [['nvw'], 'wischen wischgeste zurueck geste rand navigation swipe back gesture edge'],
  [['inst'], 'installieren install homescreen'],
  [['fos'], 'saison fortschritt countdown meilensteine skyline prognose zielzeit watt pro kilo season progress milestones'],
  [['ivstopp'], 'stopp ampel pause outdoor traffic light stop interval'],
  [['zwr'], 'zwift rennen race rolle indoor trainer serie rennserie series kriterium zrl wtrl'],
  [['zwfr'], 'zwift rennen race erkennen markieren gefahren rolle indoor zrl wtrl detect mark'],
  [['wotag'], 'woche wochenplan tag tage einheit profil dauer week day profile'],
  [['si'], 'sprache mikrofon diktieren sprechen voice microphone speech dictate'],
  [['set-sq', 'seq', 'sqk', 'sqt'], 'toene ton sound ansage voice'],
  /* F84: frühere Namen */
  [['export', 'exp'], 'export exportieren'], [['rides', 'up'], 'fahrten analysieren auswerten analyse'], [['set-ali'], 'alltag wochenstunden daily life'], [['set-hr'], 'leistungsmesser powermeter power meter'],
  [['set-sq'], 'uebungsablauf exercise sequence'], [['set-lang'], 'hilfe hilfen begriffe tipps fehler fehlerprotokoll help error log']
];
/* Hinweise, die bewusst nicht in der Suche stehen (Test suche.test.js: jeder Hinweis mit Knopf ist im Katalog, in SR_T oder hier) */
const SR_OHNE = {
  mover:'Die Seite „Morgenwerte“ steht schon als eigener Eintrag in der Suche',
  pcp:'Plan-Check-Maßnahmen, über „Plan-Check“ (check) erreichbar', f37:'Fortschritt → Plan, über Plan-Check und Formkurve erreichbar',
  team:'externer Link zur Team-Seite', cofahrt:'Coach-Rückmeldung zur Fahrt, über „Auswertung deiner Fahrt“ (dfx) erreichbar',
  cowumehr:'Variante von „Frag den Coach“ (cowu)', cowunach:'Variante von „Frag den Coach“ (cowu)', cowis:'Variante von „Frag den Coach“ (cowu)', cowuwo:'Variante von „Frag den Coach“ (cowu)', cofn:'Variante von „Frag den Coach“ (cowu)',
  mehr:'Hinweis auf den Aufbau von „Mehr“ selbst', cowurf:'Variante von „Frag den Coach“ (cowu)', srch:'Hinweis auf die Suche selbst',
  zwro:'Variante von „Zwift-Rennen im Plan“ (zwr) für Pläne ohne harte Einheit'
};
const SR_JUNG = ['kl', 'hk', 'wnach', 'mmprof', 'set-wf', 'w-nach']; /* F54, LF3: unter 18 keine Gewichts- und Mengenthemen, auch nicht als Verweis */
const SR_RANG = {fn:0, set:1, pg:1, w:2, ex:3};
const SR_IC = {fn:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/>'};
const srIco = h => (h.ty === 'set' && typeof IA_ICO !== 'undefined' && IA_ICO[h.ic]) || (typeof ICO !== 'undefined' && ICO[h.ic]) || SR_IC.fn;
/* Index aus allen Quellen, einmal je Aufbau der Seite „Mehr“ */
function srIndex(){
  if (srIdxC) return srIdxC;
  const out = [], p = S.p, jung = (() => { try { return coTpJung(); } catch (e) { elog(e); return false; } })(), syn = {};
  SR_SYN.forEach(([ks, w]) => ks.forEach(k => { syn[k] = (syn[k] || '') + ' ' + w; }));
  const add = (k, ty, t, s, go, ic) => { if (jung && SR_JUNG.includes(k)) return; out.push({k, ty, t:srPlain(t), s:srPlain(s), go, ic:ic || k}); };
  /* Funktionen aus dem Katalog des Coachs: gleiche Ziele, gleiche Verfügbarkeit */
  if (typeof CO_FN !== 'undefined') Object.keys(CO_FN).forEach(id => { let z = null; try { z = coFnZiel(id); } catch (e) { elog(e); } if (z && SR_T[id]) add(id, 'fn', SR_T[id], z.z, () => { const y = coFnZiel(id); if (y) coFnGo(y); }, CO_FN[id].tab ? 'week' : id); });
  /* Hinweise ohne Gegenstück im Katalog */
  (typeof DYK !== 'undefined' ? DYK : []).forEach(t => { if (!t || !SR_T[t[0]] || !t[3] || (typeof CO_FN !== 'undefined' && CO_FN[t[0]])) return; let da = false; try { da = !!t[4](); } catch (e) { da = false; }
    if (da) add(t[0], 'fn', SR_T[t[0]], t[1], () => String(t[3]).split(';').map(x => x.trim()).filter(Boolean).forEach(dykRun)); });
  /* Einstellungsseiten, mit Anker direkt zum Feld */
  Object.keys(SET_PAGES).forEach(k => { const d = SR_SET[k]; if (!d || !SET_T[k]) return;
    add(k, 'set', SET_T[k], d[1], () => { navGo('more'); if (d[0] && DYK_AT[d[0]]) dykSet('settings', d[0]); else { goPg('settings'); goPg(k); } }, k.slice(4)); });
  /* Zeilen von „Mehr“ und „Training übertragen“ */
  const pgs = [['rides', 'Fahrten hochladen', 'Fahrt hochladen und analysieren lassen'], ['ex', 'Übungen', 'Kraft, Mobilität und Stabilität mit Grafik'], ['plans', 'Meine Pläne', 'Plan anpassen, speichern und wechseln'],
    p && p.goal === 'event' ? ['event', 'Mein Event', 'Zielzeit, Strecke und Zwischenevents'] : null, ['export', 'Training übertragen', 'In Kalender, Zwift oder Garmin-Gerät'], ['settings', 'Einstellungen', 'Alle Einstellungen der App'],
    ['backup', 'Datensicherung', 'Sicherung speichern, laden und auf ein anderes Gerät bringen'],
    ['tool-tire', 'Reifendruck', 'Startwert vorn und hinten für dein Rad'], ['science', 'Wissen', 'Ernährung, Training, Gesundheit'],
    testsOn(p) && testWeeks(p).length ? ['ms', 'Fitness-Checks', 'Messen deinen Stand, danach passt die App die Werte an.'] : null, cycOn(p) ? ['cycle', 'Zyklus', 'Training passend zu deinem Zyklus'] : null,
    ['exp-ics', 'Kalender', 'Einheiten in deinen Kalender übernehmen', 'export'], ['exp-zwo', 'Zwift', 'Workouts für Zwift als Datei', 'export'], ['exp-fit', 'Garmin-Gerät', 'Workouts aufs Garmin-Gerät laden', 'export']];
  pgs.filter(Boolean).forEach(([k, t, s, par]) => add(k, 'pg', t, s, () => { navGo('more'); if (par) goPg(par); goPg(k); }, par || k));
  add('pmor', 'pg', 'Morgenwerte', 'Ruhepuls, HFV und Schlaf selbst eintragen', () => { navGo('state'); goPg('shg'); goPg('pmor'); }, 'hg');
  /* Wissen: Gruppe wählen, Abschnitt aufklappen und hervorheben */
  WGRP.forEach(g => g[2].forEach(id => { const w = SR_W[id]; if (w) add(id, 'w', w[0], id === 'w-supp' && kofJung(S.p) ? 'Worauf du achten solltest' : w[1], () => coFnWissen(id), 'science'); }));
  /* Übungen mit Grafik */
  Object.entries(EXI).forEach(([id, e]) => { if (e && e.t) add('ex-' + id, 'ex', e.t, e.m ? 'Trainiert: ' + e.m : '', () => openEx(id), 'ex'); });
  const en = lang() === 'en', tr = s => en ? s + ' ' + trTxt(s) : s;
  out.forEach(h => { h.nt = srNorm(tr(h.t)); h.nx = [h.t, en ? trTxt(h.t) : h.t].map(s => srNorm(s).trim()); h.nw = srNorm(syn[h.k] || ''); h.ns = srNorm(tr(h.s)); });
  return (srIdxC = out);
}
const srEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* Punkte je Wort: Titel 10, Synonym 6, Satz 3 am Wortanfang; in der Wortmitte (ab 4 Zeichen, z. B. „druck“ in „Reifendruck“) 4, 2, 1 */
function srScore(h, toks, q){
  let sum = 0;
  for (const tk of toks) {
    const re = new RegExp('(?:^|[^a-z0-9])' + srEsc(tk)), mid = tk.length >= 4;
    const v = re.test(h.nt) ? 10 : re.test(h.nw) ? 6 : re.test(h.ns) ? 3 : mid && h.nt.includes(tk) ? 4 : mid && h.nw.includes(tk) ? 2 : mid && h.ns.includes(tk) ? 1 : 0;
    if (!v) return 0; sum += v;
  }
  return sum + (h.nt.startsWith(q) ? 5 : 0) + (h.nx.includes(q) ? 50 : 0); /* genauer Name zuerst */
}
function srFind(q){
  const n = srNorm(q).trim(); if (!n) return [];
  const toks = n.split(/[\s,;/]+/).filter(Boolean), seen = new Set();
  return srIndex().map((h, i) => ({h, i, sc:srScore(h, toks, n)})).filter(x => x.sc > 0)
    .sort((a, b) => b.sc - a.sc || SR_RANG[a.h.ty] - SR_RANG[b.h.ty] || a.i - b.i)
    .filter(x => { const k = srNorm(x.h.t); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, SR_MAX).map(x => x.h);
}
function srResH(){
  if (!srQ.trim()) { srHits = []; return ''; }
  let hits = []; try { hits = srFind(srQ); } catch (e) { elog(e); }
  srHits = hits;
  if (!hits.length) return `<p class="mt-2 px-1 text-sm" style="color:var(--mute)">Nichts gefunden. Versuche ein anderes Wort, etwa „Puls“, „Sicherung“ oder „Urlaub“.</p>`;
  return `<div class="sr-list mt-2">${hits.map((h, i) => `<button class="mrow" onclick="srGo(${ja(i)})"><span class="mi">${svgI(srIco(h))}</span><span class="min-w-0 flex-1"><span class="block font-semibold">${esc(h.t)}</span>${h.s ? `<span class="sr-s text-xs" style="color:var(--mute)">${esc(h.s)}</span>` : ''}</span><span aria-hidden="true" style="color:var(--mute)">›</span></button>`).join('')}</div>`;
}
/* Sichtbare Zeile „N Treffer“ über der Liste (trennt Treffer und Menü); ohne Treffer nur für Screenreader, darunter steht „Nichts gefunden“ */
const srCls = () => srHits.length ? 'sr-cnt' : 'sr-only';
const srCntTxt = () => { const n = srHits.length; return !srQ.trim() ? '' : n === 1 ? 'Ein Treffer' : n ? `${n} Treffer` : 'Keine Treffer'; };
/* Suchfeld oben auf „Mehr“; der Index entsteht neu, sobald die Seite neu aufgebaut wird (Sprache, Plan, Verfügbarkeit) */
function srUi(){
  srIdxC = null; const res = srResH();
  return `<div id="fx-srch" class="srb"><label class="srf"><span class="srf-i">${svgI(SR_LUPE, 20)}</span><input type="search" id="sr-q" class="inp" value="${esc(srQ)}" placeholder="Funktion oder Einstellung suchen" aria-label="Funktion oder Einstellung suchen" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="60" oninput="srIn(this.value)"></label>
    <p id="sr-cnt" class="${srCls()}" aria-live="polite">${srCntTxt()}</p><div id="sr-res">${res}</div></div>`;
}
/* Tippen: nur die Trefferliste erneuern (Fokus bleibt im Feld) */
function srIn(v){
  srQ = String(v || '').slice(0, 60);
  const el = document.getElementById('sr-res'); if (!el) return;
  el.innerHTML = srResH(); try { postRender(el); darkFix(el); } catch (e) { elog(e); }
  const c = document.getElementById('sr-cnt'); if (c) { c.className = srCls(); c.textContent = srCntTxt(); try { i18nDom(c); } catch (e) { elog(e); } }
}
function srGo(i){ const h = srHits[+i]; if (!h) return; nvMerk(true); try { h.go(); } catch (e) { elog(e); } }
/* Hinweis „Wusstest du schon?“: zum Suchfeld auf „Mehr“, Cursor im Feld */
function srDyk(){ navGo('more'); dykFocus('fx-srch', '#sr-q'); }
