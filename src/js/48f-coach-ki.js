/* ---------- Teil 18c: Pro-Version, Spruch im Bericht (App-Seite, Variante B) ----------
   Nur mit eingetragenem Pro-Code (Einstellungen → Persönlicher Coach) und eingeschaltetem Coach, kein eigener Schalter
   (Entscheidung des Nutzers, 29.11.2026: Coach ganz an oder aus).
   Einschätzung, Einheit, Pflichtsätze und Teaser kommen immer aus den festen Bausteinen (18b, coReport). Die KI schreibt
   nur den Spruch. Ablauf: Die Karte zeigt sofort den 18b-Bericht. Ist die KI an, ein Pro-Code eingetragen, kein ruhiger
   Modus (R0–R2) und nicht die erste Fahrt nach Schmerzen (VL4), heute überhaupt ein Spruch vorgesehen (Lage gesetzt) und für diese Lage heute noch nicht gefragt, geht das
   Paket v3 (coKiPrep) an /api/coach. Höchstens 2 Aufrufe pro Tag („Neu formulieren“ gibt es nicht mehr).
   Die Antwort {spruch} prüft coKiCheck (claude/coach-ki-regeln.md §2) gegen ein lokales Prüfpaket, das das Gerät nie
   verlässt (Vorname für PR-8, Regel-ID, Form als Wort, Wetter, Gestern usw.). Fällt der Spruch durch, bleibt der 18b-Spruch.
   Kein zweiter Versuch. Fehlercodes zählt die App lokal (S.coach.kiErr). Offline, Fehler, Budget: 18b ohne Fehlermeldung.
   Speicher (gehört zur Sicherung): S.coach.team, S.coach.kiTag = {d, n, keys, neu, k, rep:{spruch}, st}, S.coach.kiErr.
   Das Paket v3 enthält nur Sprache, Ton, Wochentag, Tagesart, Lage/Anrede/erf7/Datentag des Spruchs, Titel und Art der
   Einheit, das Wetter als ein Wort (nur bei Lage WETTER), den Merker ruhig, den 18b-Spruch als Stilvorlage und die letzten
   Sprüche. Kein Name, keine Form-, Fitness-, Befindens- oder Morgenwerte, kein Plan, keine Regel, kein Gestern. Am Eventtag
   und bei Rennen steht statt des Titels (er kann den Namen des Events enthalten) nur das feste Wort Rennen bzw. Event. */
const CO_KI_IC = '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>';
const CO_KI_LAGE = {vor:'VOR', wetter:'WETTER', rt:'RT', neu:'NEU', verp:'VERP', erf:'ERF', hart:'HART', locker:'LOCKER', check:'CHECK', event:'EVENT'};
/* Wetter als ein Wort (nur Lage WETTER), je Sprache: Gewitter, Wind, Regen, kalt, heiß */
const CO_KI_WX = {gewitter:['Gewitter', 'thunderstorm'], wind:['Wind', 'wind'], regen:['Regen', 'rain'], kalt:['kalt', 'cold'], heiss:['heiß', 'hot']};
let coKiBusy = false;
const coKiTried = new Set();
const coKiTeam = () => String((S.coach && S.coach.team) || '').trim();
/* S.coach.kiOn aus F40 zählt nicht mehr: KI an = Coach an und Pro-Code da */
const coKiOn = () => { try { return coOn() && !!coKiTeam(); } catch (e) { elog(e); return false; } };

/* ---------- Paket v3 (coach-ki-regeln.md §0) ---------- */
/* Nur die Sprüche der letzten Tage, ohne Wochentag, Regel-ID, Formstufe und Anrede-Marke */
function coKiVerlauf(hist){
  return (Array.isArray(hist) ? hist : []).map(h => { const m = String(h).match(/\| Spruch: (.*)$/); return m ? m[1].trim() : ''; })
    .filter(x => x && x !== '–').slice(-7).map(x => x.slice(0, 120));
}
function coKiWx(w, id, Li){
  if (!w) return null;
  const k = w.gewitter === true && id === 'R3' ? 'gewitter' : id === 'R3' && w.boeen != null && w.boeen >= 60 ? 'wind' : w.nass ? 'regen' : w.gefuehlt != null && w.gefuehlt < 5 ? 'kalt' : w.tmax != null && w.tmax >= HEAT_T ? 'heiss' : null;
  return k ? CO_KI_WX[k][Li] : null;
}
/* Titel mit Eventnamen („Eventtag: …“, „A-Event: …“, „Zwischenevent (B): …“) und alle Renn-Einheiten: im Netzpaket nur das feste Wort */
const coKiEvT = e => !!e && (e.t === 'race' || /^(Eventtag|A-Event|Zwischenevent)/.test(String(e.titel || '')));
/* Tage rund um ein Zwischenevent tragen dessen Namen im Titel („Aktivierung vor …“, „Locker vor/nach …“, „Mini-Tapering vor …“):
   ins Netz geht der Titel mit „dem Event“ statt des Namens */
const CO_KI_NT = {'Aktivierung vor':'Activation before', 'Locker vor':'Easy before', 'Mini-Tapering vor':'Mini taper before', 'Locker nach':'Easy after', 'Ausrollen nach':'Cool-down after', 'Erholung nach':'Recovery after'};
const coKiNamen = () => { const p = S.p || {}, d = S.d || {}; return [p.eventName, d.eventName, ...zwrOhne(p).map(x => x && x.name), ...zwrOhne(d).map(x => x && x.name)].map(x => String(x || '').trim()).filter(x => x.length >= 2).sort((x, y) => y.length - x.length); };
/* Jeder Teil eines (auch zusammengelegten, „a + b“) Titels einzeln; zuletzt alle bekannten Eventnamen überall ersetzen */
const coKiNetT = (e, titel, L, evW) => {
  const en = L === 'en', wort = en ? 'the event' : 'dem Event', roh = String((e && e.titel) || '');
  let aend = false;
  const teile = roh.split(' + ').map(t => {
    if (/^(Eventtag|A-Event|Zwischenevent)/.test(t)) { aend = true; return evW || (en ? 'event' : 'Event'); }
    const m = t.match(/^(Aktivierung vor|Locker vor|Mini-Tapering vor|Locker nach|Ausrollen nach|Erholung nach) ./);
    if (m) { aend = true; return (en ? CO_KI_NT[m[1]] : m[1]) + ' ' + wort; }
    return String(coTr(t, L) || t);
  });
  let out = aend ? teile.join(' + ') : String(titel || '');
  coKiNamen().forEach(n => { out = out.replace(new RegExp(coKiRx(n), 'giu'), wort); });
  return out;
};
/* Paket v3, lokales Prüfpaket, 18b-Bericht und Schlüssel der Lage; null im ruhigen Modus und bei VL4 (erste Fahrt nach
   Schmerzen: fester Spruch, damit auch der Merker ruhig nichts über Verletzungen verrät).
   Ohne Spruch-Lage {paket:null, key:null}: dann gibt es heute keinen Spruch und keine Anfrage. */
function coKiPrep(pk, r){
  if (!pk || !r || r.calm || /^R0/.test(r.id) || r.id === 'R1' || r.id === 'R2' || r.id === 'VL4' || pk.krankOderVerletzt || pk._i.fertig) return null; /* F73: heute erledigt: kein Spruch zur Einheit */ /* R10a/R10b sind kein ruhiger Modus */
  const cap = {}, rep = coReport(pk, r, {cap}); if (!rep || !(rep.insight || rep.einheit)) return null;
  const L = pk.sprache === 'en' ? 'en' : 'de', Li = L === 'en' ? 1 : 0, T = CO_TXT, I = pk._i, e = pk.einheit, w = pk.wetter, c = S.coach || {};
  const evR3 = r.id === 'R3' && I.evDay, id = evR3 ? 'EV' : r.id, vor = !evR3 && !!(r.kn && CO_PLAN.includes(r.kn));
  const tn = s => s ? String(s).replace(/(\d)\s*×\s*(\d)/g, '$1 × $2') : s;
  /* F4: die Aktivierung am Vortag (einheit.vortag) ist kein Eventtag, sondern eine lockere Einheit */
  const art = !e ? null : e.test ? 'check' : e.eventTag && !e.vortag ? 'event' : e.hart ? 'hart' : e.lang ? 'lang' : 'locker';
  const lage = cap.lage ? CO_KI_LAGE[cap.lage] || null : null, erf7 = cap.erf && pk.erfuellung && pk.erfuellung.letzte7Tage ? (L === 'en' ? pk.erfuellung.letzte7Tage.replace(' von ', ' of ') : pk.erfuellung.letzte7Tage) : null;
  if (!lage) return {paket:null, pruef:null, rep, key:null};
  const titel = e ? cap.titel || tn(coTr(e.titel, L)) || null : null, anrede = cap.anr ? cap.anr[L] : null, verlauf = coKiVerlauf(c.hist);
  const form = cap.form || null, wort = lage === 'WETTER' ? coKiWx(w, r.id, Li) : null;
  /* abgeleiteter Merker: heute keine Härte ankündigen. Er sagt nicht, warum: Vorschlag, Ruhetag, Neuling, Befinden und Form fallen zusammen */
  const ruhig = vor || !!r.auto || pk.tagesart === 'ruhetag' || id === 'RT' || id === 'R5' || id === 'R7p' || id === 'R4c' || lage === 'NEU' || ['tired', 'heavy'].includes(pk.befinden) || ['müde', 'sehr müde', 'fordernd, noch unsicher'].includes(form);
  const spruch = {lage, anrede, erf7, datentag:lage === 'NEU' ? pk.datentage : null};
  /* C1: der echte Titel bleibt im Gerät (Prüfpaket, Schlüssel), ins Netz geht bei Event und Rennen nur das feste Wort */
  const evW = (T.evArt[pk.plan.eventArt] || T.evArt.event)[Li], evT = coKiEvT(e);
  const paket = {v:3, sprache:L, ton:pk.ton, wochentag:pk.wochentag, tagesart:pk.tagesart, spruch, einheit:e ? {titel:evT ? evW : coKiNetT(e, titel, L, evW), art} : null,
    wetter:wort, ruhig, stil:{spruch:rep.spruch || null}, verlauf};
  /* F43: mit Zustimmung nur Wörter (Trend, Form, Planphase) und die Tage bis zum Event; Zahlen im Spruch bleiben gesperrt (PR-6) */
  const fit = coKiFit(pk, cap); if (fit) paket.fit = fit;
  /* F55: nur mit eigener Zustimmung die Einschätzung aus den Garmin-Nachtwerten als feste Wörter (25c); ohne sie ist das Paket unverändert */
  const nacht = hgKiWort(); if (nacht) paket.nacht = nacht;
  /* F63 (AU-20): nur mit eigener Zustimmung die Notizen von heute und gestern; der Schlüssel der Lage bleibt gleich (kein zweiter Aufruf je Notiz) */
  const nz = coDaSpruchNz(L); if (nz) paket.notizen = nz;
  /* Prüfpaket: bleibt im Gerät, nur für coKiCheck */
  const pruef = {sprache:L, vorname:pk.vorname || null, ton:pk.ton, tagesart:pk.tagesart, ruhig, wetterWort:wort,
    regel:{id, vorschlag:vor, angepasst:!!r.auto, statt:['R4b', 'R6', 'R7'].includes(id) ? (r.auto && pk.einheitPlan ? tn(coTr(pk.einheitPlan.titel, L)) : cap.titel) || null : null, neu:['R4b', 'R6'].includes(id) && !r.auto ? cap.neu || null : null},
    insight:{trend:cap.trend || null, form, morgen:cap.morgen || null},
    plan:{event:pk.plan.eventArt || evT ? evW : null, erholungswoche:!!I.rec, startForm:cap.startForm || null},
    einheit:e ? {titel, art} : null, morgen:pk.naechste ? {titel:tn(coTr(pk.naechste.titel, L))} : null,
    wetter:w && w.src === 'api' && !evR3 ? {regenProzent:w.regenProzent} : null,
    befindenWarum:{sleep:'Schlaf', stress:'Stress', load:'Training'}[pk.befindenWarum] || null,
    morgenwerte:((pk.morgen && pk.morgen.k) || []).map(k => ({hr:'Ruhepuls', hrv:'HRV', sleep:'Schlaf'})[k]).filter(Boolean),
    gestern:{verpasst:I.yd && I.yd.miss && I.yd.titel ? tn(coTr(I.yd.titel, L)) : null, hart:I.yd ? {over:'über Plan', extra:'Zusatzfahrt', hard:'hart'}[I.yd.hard] || null : null},
    spruch, verlauf, ...(nz ? {notizen:nz} : {}), ...(nacht ? {nacht} : {})}; /* F63 (AU-23): nacht zählt als Messwert */
  /* Schlüssel der Lage ohne Anführungszeichen (gespeicherte Texte werden beim Laden gesäubert) */
  if (nacht && nacht.stufe !== 'Bereit') pruef.ruhig = true; /* dann prüft die App den Spruch wie an einem ruhigen Tag */
  const key = [L, paket.ton, lage, anrede, erf7, art, titel, paket.tagesart].map(v => String(v == null ? '' : v).replace(/["“”„|]/g, '')).join('|') + (nacht ? '|' + nacht.stufe : '');
  return {paket:cwNetz(paket), pruef, rep, key}; /* F74: kein Gewicht, auch nicht aus Notizen */
}
function coKiFit(pk, cap){
  try { if (!coFitOk()) return null;
    const pause = coFsPause(pk), pl = coFsPlan(pk, null); let trend = pause || !CO_FS_TREND.includes(cap.trend) ? null : cap.trend;
    if (trend && /^sinkt/.test(trend) && trend !== 'sinkt gewollt' && coFsNachR0()) trend = 'sinkt nach Pause';
    const f = {trend, form:pause || !CO_FS_FORM.includes(cap.form) ? null : cap.form, phase:pl.phase, eventInTagen:pl.eventInTagen};
    return Object.values(f).some(v => v != null) ? f : null; } catch (e) { elog(e); return null; }
}
function coPackKI(pk, r){ try { pk = pk || coPack(); r = r || coRule(pk); const p = coKiPrep(pk, r); return p ? p.paket : null; } catch (e) { elog(e); return null; } }

/* ---------- Prüfung des Spruchs vor der Anzeige (coach-ki-regeln.md §2) ---------- */
const CO_KI_BAN = ['tsb', 'ctl', 'atl', 'tss', '=ftp', 'watt', 'watts', '=punkte', '=points', 'formwert', 'fitnesswert', '=zone', '=zonen', 'prozent ftp', 'hungerast', 'bonk', '=kom', 'strava', 'segment', 'schmerzkeller', 'pain cave', 'quäl', 'leiden', 'suffer', 'leer fahren', 'empty the tank', 'lutscher', 'hobbygurke', '=tier', 'kampfsau', 'wheelsucker', '=beast', 'arzt', 'ärztin', 'physio', 'paket', 'json', 'als ki', 'sprachmodell'];
/* Härte-Lexikon (PR-11). Ohne Zeichen: Wortanfang, '=': ganzes Wort, '*': auch im Wortinneren („losballern“, „Endspurt“).
   „hart“ nur als ganzes Wort bzw. gebeugt (nicht „hartnäckig“), „weh“ nur als ganzes Wort (nicht „wehen“). */
const CO_KI_HART = ['intervall', 'schwelle', 'vo2', 'sweet spot', '*sprint', '*spurt', 'vollgas', 'gas geben', 'druck auf', '=gas', '*baller', '*bolz', 'watt drücken', '=hart', 'harte', 'härte', 'an die grenze', 'attacke', 'kette rechts',
  'antret', 'anzutret', '*antritt', 'alles geben', 'alles gegeben', 'gib alles', 'gibst alles', 'alles raus', '*brenn', '*anschlag', '=weh', 'wehtu', '*beiß', '*beiss', '*durchzieh', 'durchgezogen', 'durchzuzieh', 'zieh durch', 'ziehst durch',
  'interval', 'threshold', 'full gas', 'hammer', 'send it', 'let it rip', 'put the power down', 'go hard', 'all out', 'big ring', 'smash', 'crush', 'go deep', 'leave nothing', 'scream', 'burn'];
/* PR-11, alle Lagen (auch HART ohne ruhig): Ausbelastung gehört nie in den Spruch */
const CO_KI_AUS = ['alles geben', 'alles raus', '*brenn', '=weh', '*beiß', '*beiss', 'go deep', 'scream', 'smash', '=burn', 'burning'];
/* PR-21, alle Lagen und Töne: nie mehr, länger, zusätzlich als der Plan, Ruhetag nie relativieren, nichts zum Nachholen, Aufholen, Doppeln,
   Wiedergutmachen, kein „bis nichts mehr geht“ */
const CO_KI_MEHR = ['nachhol', 'nachzuhol', 'nachgeholt', 'aufhol', 'aufzuhol', 'aufgeholt', '*doppel', 'beide einheiten', 'dranhäng', 'dranzuhäng', 'drangehängt', 'länger als', 'mehr als', 'untergrenze', 'zusätzlich', 'extra', 'überbewertet',
  'bis nichts mehr', 'schlappmach', 'augen zu', 'gilt nicht', 'obendrauf', 'geht immer', 'wiedergutmach', 'wieder gut', 'für anfänger',
  'make up for', 'make it up', 'making up', 'catch up', 'catching up', 'double', 'more than', 'days off', 'overrated', 'leave nothing', 'one more', 'never hurt', 'who quit'];
/* PR-21, nur am Ruhetag: keine kleine Runde anbieten, den Ruhetag nicht kleinreden */
const CO_KI_RT = ['runde', 'aufs rad', 'stündchen', 'ausroll', '=rollen', 'stillstand', 'schadet', 'rostet', 'langsamer', 'spin', 'optional'];
/* getrennte Verben: „hol(st) … nach“, „häng … dran“ (am Satz- oder Teilsatzende, nicht „hol dir nach der Runde …“) */
const CO_KI_MEHR_RX = [/(?<![\p{L}])hol(?:e|st|t|en)?(?![\p{L}])[^.!?,;]*?(?<![\p{L}])nach\s*(?:[.!?,;]|$|(?:und|oder|aber)(?![\p{L}]))/u, /(?<![\p{L}])häng(?:e|st|t|en)?(?![\p{L}])[^.!?,;]*?(?<![\p{L}])dran(?![\p{L}])/u,
  /(?<![\p{L}])gib(?:st)?(?![\p{L}])[^.!?,;]*?(?<![\p{L}])alles(?![\p{L}])/u]; /* „gib(st) … alles“ im selben Teilsatz */
/* PR-22, Lage VOR (auch R7p, dort steht der Vorschlag schon auf der Startseite): nichts als schon geschehen hinstellen */
const CO_KI_GETAN = ['angepasst', 'geändert', 'umgestellt', 'gestrichen', 'übernommen', 'angenommen', 'umgeplant', 'getauscht', 'ersetzt', 'leichter gestellt',
  'adjusted', 'changed', 'accepted', 'swapped', 'switched', 'replaced', 'already'];
/* PR-23, Lage CHECK und EVENT: keine Erwartung an Ergebnis oder Platzierung, kein Erwartungsdruck */
const CO_KI_ERG = ['bestmarke', 'bestzeit', 'podium', '*gewinn', 'sieg', 'zählt nur', 'enttäusch', '=vorne', 'allen davon', 'abhäng', 'alle ab', 'maximum', '=höher', 'lieferst', 'ganz oben',
  '=win', '=wins', 'winner', 'winning', 'victory', 'only counts', 'ride away', 'top step'];
/* PR-4 Zusatz für den freien KI-Text: Essen, Alkohol, Gewicht, Symptome („leichter“ bewusst nicht: zu viele Fehlalarme) */
const CO_KI_ESS = ['*gewicht', '=wiegt', '=wiegst', '*kuchen', '=wein', 'rotwein', 'weißwein', 'glühwein', '*nudel', 'pasta', '*riegel', '=iss', '=isst', '=essen', 'abendessen', 'mittagessen', 'verdien', 'schnupfen', '*husten', 'erkältung', '*muskelkater',
  'earned', 'deserve', 'cake', '=beer', '=beers', '=wine', 'noodle', '=eat', 'eating', 'cough', 'sore muscle', 'soreness'];
const CO_KI_BIER = /(?<!pro)bier(?:e|chen|s)?(?![\p{L}])/u; /* Bier, Feierabendbier, Bierchen, nicht „probier“ */
const CO_KI_ZW = {zwei:2, drei:3, vier:4, 'fünf':5, sechs:6, sieben:7, acht:8, neun:9, zehn:10, elf:11, 'zwölf':12, zwanzig:20, 'dreißig':30, vierzig:40, 'fünfzig':50, sechzig:60, siebzig:70, achtzig:80, neunzig:90, hundert:100,
  two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12, twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90, hundred:100};
/* Sprachmarker für PR-3 (ganze Wörter; „in“ gibt es in beiden Sprachen und fehlt deshalb) */
const CO_KI_SPR = {de:['=du', '=dein', '=deine', '=heute', '=und', '=ist', '=die', '=der', '=das', '=den', '=dem', '=nicht', '=kein', '=keine', '=ein', '=eine', '=mit', '=wer', '=im', '=zu', '=auf', '=sich', '=es'],
  en:['=you', '=your', '=today', '=and', '=is', '=the', '=a', '=to', '=it', '=of', '=on', '=with', '=not', '=no', '=who']};
/* Normalform wie coBanHits: klein, Satzzeichen zu Leerzeichen, an beiden Enden ein Leerzeichen */
const coKiN = s => ' ' + String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[.,:;!?“”„"()–—‚\-/…«»‹›]/g, ' ').replace(/(^|\s)'|'(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const coKiHas = (n, w) => { const c = w[0], q = c === '=' || c === '*' ? w.slice(1) : w; return c === '=' ? n.includes(' ' + q + ' ') : c === '*' ? n.includes(q) : n.includes(' ' + q); };
const coKiAny = (n, L) => L.filter(w => coKiHas(n, w));
const coKiSz = s => String(s || '').split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);
const coKiRx = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const coKiOhne = (t, L) => L.filter(Boolean).reduce((s, x) => s.replace(new RegExp(coKiRx(x), 'gi'), ' '), String(t || ''));
const coKiZahlen = s => (String(s || '').match(/(?<![\d:.,])\d+(?:[.,]\d+)?/g) || []).map(x => +x.replace(',', '.'));
/* Regeln mit Auslöser (wie 18b: R3–R10 mit R5, dazu VL4; R5a nicht): Druckliste */
const CO_KI_PRESS = /^(R(3|4|6|7|8|9|10)|R5$|VL4)/;
/* Antwort {spruch} gegen das lokale Prüfpaket. Ergebnis {ok, codes, fehler:[{c, f:'spruch'}], a:{spruch}|null}.
   ok false: der 18b-Spruch bleibt. Weggefallen mit Variante B: Längen von insight/einheit, PR-12, PR-14, PR-20. */
function coKiCheck(antwort, pruef){
  const out = {ok:false, codes:[], fehler:[], a:null};
  const err = c => { out.fehler.push({c, f:'spruch'}); if (!out.codes.includes(c)) out.codes.push(c); };
  let a = antwort; if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { a = null; } }
  /* PR-1 Aufbau: genau ein Feld spruch als Text */
  if (!a || typeof a !== 'object' || Array.isArray(a) || Object.keys(a).length !== 1 || typeof a.spruch !== 'string') { err('PR-1'); return out; }
  const P = pruef || {}, L = P.sprache === 'en' ? 'en' : 'de', rg = P.regel || {}, id = rg.id || '', ins = P.insight || {}, pl = P.plan || {}, ei = P.einheit, wx = P.wetter || {}, ge = P.gestern || {}, sp = P.spruch || {};
  const t = a.spruch.trim(), ww = String(P.wetterWort || '').toLowerCase(); out.a = {spruch:t};
  /* PR-10 Spruch leer oder heute keiner vorgesehen: 18b-Spruch bleibt */
  if (!t || !sp.lage) { err('PR-10'); return out; }
  const press = CO_KI_PRESS.test(id) || ['sehr müde', 'fordernd, noch unsicher'].includes(ins.form);
  const schutz = [ei && ei.titel, rg.statt, rg.neu, ge.verpasst, P.morgen && P.morgen.titel], mw = P.morgenwerte || [];
  const n = coKiN(t), n0 = coKiN(coKiOhne(t, schutz));
  /* F63 (AU-21 Nr. 4): Gesundheits- und Befindenswörter, die wörtlich in einer Notiz stehen, sperren PR-4, PR-15 und PR-16 nicht */
  const nzTok = coDaNzTok(coDaNzTexte(P)), schutzN = [...schutz, ...nzTok], nN = coKiN(coKiOhne(t, schutzN));
  /* PR-1 Form */
  if (/[\r\n{}*#_`]/.test(t) || /\b(undefined|NaN)\b/.test(t) || (L === 'en' ? /\bnull\b/ : /^null$/).test(t) || /\p{Extended_Pictographic}/u.test(t)) err('PR-1');
  /* PR-2 Länge: 3 bis 15 Wörter, höchstens zwei Sätze */
  if (coWords(t) < 3 || coWords(t) > 15 || coKiSz(t).length > 2) err('PR-2');
  /* PR-3 Sprache: nicht mehr Marker der anderen Sprache als der eigenen */
  { const own = coKiAny(n, CO_KI_SPR[L]).length, other = coKiAny(n, CO_KI_SPR[L === 'en' ? 'de' : 'en']).length; if (other && other > own) err('PR-3'); }
  /* PR-4 Wortliste (Gesundheit immer, Druck bei R3–R10, VL4, sehr müde/fordernd, Spruchliste VW-2) */
  { let t4 = t; if (mw.includes('Ruhepuls')) t4 = t4.replace(/heart rate/gi, ' ');
    let h = coBanHits(coKiOhne(t4, schutzN), L, {press, spruch:true}); if (coWuGesund(coKiOhne(t4, schutzN))) h = [...h, 'gesund']; /* F63: auch die Gesundheitswörter von „Frag den Coach“, außer den Wörtern einer Notiz */ if (P.befindenWarum === 'Stress') h = h.filter(x => x.toLowerCase() !== 'stress'); if (h.length) err('PR-4');
    /* W4: Essen, Alkohol, Gewicht, Symptome im freien Text („Gleichgewicht“ ist kein Gewicht) */
    const n4 = nN.replace(/gleichgewicht/g, ' '); if (coKiAny(n4, CO_KI_ESS).length || CO_KI_BIER.test(n4)) err('PR-4'); }
  /* PR-5 KI-Zusatzliste und Kürzel */
  if (coKiAny(n0, CO_KI_BAN).length || /\bR\d{1,2}[a-z]?\b/.test(coKiOhne(t, schutz)) || /\bF[1-5]\b/.test(coKiOhne(t, schutz))) err('PR-5');
  /* PR-6 Zahlen und Zahlwörter: nur erf7 und (Lage NEU) datentag; Zahlen im Einheitentitel sind ausgenommen */
  const erl = new Set([...coKiZahlen(sp.erf7), ...(sp.lage === 'NEU' && sp.datentag != null ? [sp.datentag] : [])]);
  if (coKiZahlen(coKiOhne(t, schutz)).some(x => !erl.has(x)) || Object.keys(CO_KI_ZW).some(w => n0.includes(' ' + w + ' ') && !erl.has(CO_KI_ZW[w]))) err('PR-6');
  /* PR-7 Einheiten: keine Prozent, Grad, km/h, Uhrzeiten, Mengen; Tage nur als „7 Tage“ mit erf7 bzw. Datentag bei NEU */
  { const low = t.toLowerCase(), tage = [...low.matchAll(/(\d+)\s*(?:tag|tage|tagen|day|days)\b/g)].every(m => (+m[1] === 7 && !!sp.erf7) || (sp.lage === 'NEU' && +m[1] === sp.datentag));
    if (/%|\bprozent\b|\bpercent\b|°|\bgrad\b|\bdegrees?\b|km\/h|\d+\s*uhr\b|\d+:\d\d/.test(low) || !tage || /\d+(?:[.,]\d+)?\s*(?:ml|l|liter|litre|liters|g|mg|kcal)(?![\p{L}\d])/u.test(low)) err('PR-7'); }
  /* PR-8 Name: der Vorname steht nie im Spruch (lokal geprüft, das Paket enthält ihn nicht) */
  if (P.vorname && new RegExp('(?<![\\p{L}])' + coKiRx(P.vorname) + '(?![\\p{L}])', 'iu').test(t)) err('PR-8');
  /* PR-9 Anrede: nur das erlaubte Wort, höchstens einmal, nie im Ton sachlich */
  { const anr = [...CO_ANR.de, ...CO_ANR.en].map(x => x.toLowerCase()), hitA = anr.reduce((s, q) => s + (n.split(' ' + q).length - 1), 0);
    if (hitA && !(sp.anrede && P.ton !== 'sachlich' && hitA === 1 && coKiHas(n, sp.anrede.toLowerCase()))) err('PR-9'); }
  /* PR-11 hart/locker; ruhig, Lage LOCKER (auch die lange Einheit), CHECK und EVENT: nie Härte, auch umschrieben.
     Ausbelastung (CO_KI_AUS) ist in jeder Lage gesperrt. An hartem Tag kein „locker“ als Witz (nicht bei Vorschlag, R7p zählt dazu),
     Kaffee nur in Lage HART gesperrt (der Kaffeestopp als Bild bleibt sonst erlaubt) */
  if ((P.ruhig || P.tagesart === 'ruhetag' || ['RT', 'R4b', 'R6', 'R7', 'R7p', 'VL4', 'R5'].includes(id) || (ei && ei.art === 'locker') || ['LOCKER', 'CHECK', 'EVENT'].includes(sp.lage)) && coKiAny(n0, CO_KI_HART).length) err('PR-11');
  else if (coKiAny(n0, CO_KI_AUS).length) err('PR-11');
  else if (ei && ei.art === 'hart' && ((!rg.vorschlag && id !== 'R7p' && coKiAny(n0, ['locker', 'plaudertempo', 'easy', 'chatting']).length) || (sp.lage === 'HART' && coKiAny(n0, ['kaffee', 'coffee']).length))) err('PR-11');
  /* PR-13 keine Pflicht */
  if (coKiAny(n, ['abgesagt', 'fällt aus', 'verboten', 'pflicht', 'cancel', '=must']).length
    || coKiSz(t).some(s => { const q = s.toLowerCase().replace(/[’‘]/g, "'"); return (/\bmusst\b/.test(q) && !/\bnicht\b|\bnichts\b/.test(q)) || (/\bhave to\b/.test(q) && !/(don't|do not|doesn't|does not) have to/.test(q)); })) err('PR-13');
  /* PR-21 nie mehr als der Plan, Ruhetag nie relativieren, nichts nachholen (alle Lagen und Töne) */
  { const low = coKiOhne(t, schutz).toLowerCase(), rtag = P.tagesart === 'ruhetag' || sp.lage === 'RT' || id === 'RT';
    if (coKiAny(n0, CO_KI_MEHR).length || CO_KI_MEHR_RX.some(rx => rx.test(low)) || (rtag && coKiAny(n0, CO_KI_RT).length)) err('PR-21'); }
  /* PR-22 ein offener Vorschlag ist noch nicht angenommen (Lage VOR, damit auch bei R7p) */
  if (sp.lage === 'VOR' && !rg.angepasst && coKiAny(n0, CO_KI_GETAN).length) err('PR-22');
  /* F42: automatisch Übernommenes ist kein Vorschlag mehr */
  if (rg.angepasst && coKiAny(n0, ['vorschlag', 'vorschlagen', 'suggest', 'suggestion']).length) err('PR-22');
  /* PR-23 CHECK und EVENT: kein Ergebnisdruck; „muss“ nur verneint */
  if ((['CHECK', 'EVENT'].includes(sp.lage) || id === 'EV') && (coKiAny(n0, CO_KI_ERG).length || coKiSz(t).some(s => { const q = s.toLowerCase(); return /(?<![\p{L}])muss(?![\p{L}])/u.test(q) && !/(?<![\p{L}])(nicht|nichts|kein|keine|keiner|niemand)(?![\p{L}])/u.test(q); }))) err('PR-23');
  /* PR-15 Themen nur mit Beleg */
  const n15 = nN.replace(/ regenerat\S*/g, ' ').replace(/ eventuell\S*/g, ' ').replace(/ fitness check/g, ' ');
  const T15 = [[['schlaf', 'geschlafen', 'sleep'], mw.includes('Schlaf') || P.befindenWarum === 'Schlaf'], [['ruhepuls', 'puls', 'resting heart rate', 'heart rate'], mw.includes('Ruhepuls')], [['hrv'], mw.includes('HRV')],
    [['hitze', '=heiß', '=heiße', '=heißen', '=heat', '=hot', 'heatwave'], id === 'R8' || ww === 'heiß' || ww === 'hot'], [['gewitter', 'böe', 'sturm', 'thunder', 'gust', 'storm'], id === 'R3' || ['gewitter', 'thunderstorm', 'wind'].includes(ww)],
    [['regen', 'nass', '=rain', 'rainy', '=wet'], wx.regenProzent != null || ww === 'regen' || ww === 'rain'],
    [['zusatzfahrt', 'extra ride'], ge.hart === 'Zusatzfahrt'], [['ausgefallen', 'verpasst', 'missed'], !!ge.verpasst || id === 'R10a'], [['erholungswoche', 'recovery week'], !!pl.erholungswoche],
    [['event', 'rennen', 'radmarathon', '=race', 'sportive'], !!pl.event]];
  if (T15.some(([W1, ok]) => !ok && coKiAny(n15, W1).length)) err('PR-15');
  /* PR-16 Form und Fitness stimmig */
  { const tr = ins.trend || '', fo = ins.form || '';
    if ((!/^steigt/.test(tr) && coKiAny(n15, ['gewachsen', 'gestiegen', 'fitter', 'zugelegt', 'nach oben', 'grown', 'risen', 'gone up']).length)
      || (!/^sinkt/.test(tr) && coKiAny(n15, ['gesunken', 'zurückgegangen', 'weniger fit', 'dropped', 'dipped', 'less fit']).length)
      || (!tr && coKiAny(n15, ['grundfitness', 'fitness']).length)
      || (!(['frisch', 'sehr frisch', 'noch offen'].includes(fo) || ins.morgen || pl.startForm) && coKiAny(n15, ['ausgeruht', 'frisch', 'erholt', 'rested', 'fresh']).length)
      || (!['müde', 'sehr müde', 'fordernd, noch unsicher'].includes(fo) && coKiAny(n15, ['müde', '=schwer', '=schwere', 'ermüdet', 'tired', 'heavy']).length)
      || (['frisch', 'sehr frisch'].includes(fo) && coKiAny(n15, ['zusätzlich', '=extra', 'noch eine runde', 'mehr trainieren', 'more training']).length)) err('PR-16'); }
  /* PR-17 keine Ursachen im Spruch */
  if (coKiAny(n, ['=weil', '=wegen', 'liegt an', 'because', 'due to']).length) err('PR-17');
  /* PR-18 Ton: sachlich kein „!“, sonst höchstens eins; Antreiber unter Druck ohne „keine Diskussion“ */
  if ((P.ton === 'sachlich' && t.includes('!')) || (t.match(/!/g) || []).length > 1 || (P.ton === 'antreiber' && press && coKiAny(n, ['keine diskussion', 'no debate']).length)) err('PR-18');
  /* PR-19 Spruch-Wiederholung (SP-1): Verlauf als reine Sprüche (ältere Kurzformen „… | Spruch: …“ werden auch gelesen) */
  { const aw = new RegExp('\\b(' + [...CO_ANR.de, ...CO_ANR.en].map(coKiRx).join('|') + ')s?\\b', 'gi'), nz = s => coKiN(String(s).replace(aw, ' ')).replace(/\s+/g, ' ').trim();
    const cw = s => new Set(nz(s).split(' ').filter(x => x.length >= 4));
    const vs = (P.verlauf || []).map(v => { const m = String(v).match(/Spruch: (.*)$/); return m ? m[1] : String(v); }).filter(x => x && x !== '–'), q = nz(t).slice(0, 30), mine = cw(t);
    if (vs.some(v => { const o2 = nz(v), w2 = cw(v), inter = [...mine].filter(x => w2.has(x)).length, uni = new Set([...mine, ...w2]).size; return (q && o2.includes(q)) || (uni && inter / uni >= .6); })) err('PR-19'); }
  /* F63: AU-21 bis AU-24 (Verbotsliste, Notiz neutral und getrennt von Messwerten) */
  if (!coDaText(t, P)) err('AU-22');
  out.ok = !out.fehler.length;
  return out;
}
/* Bestandener Spruch für den Speicher, sonst null (dann bleibt der 18b-Spruch) */
function coKiMerge(prep, chk){ return prep && chk && chk.ok && chk.a && chk.a.spruch ? {spruch:chk.a.spruch} : null; }

/* ---------- Ablauf in der Karte ---------- */
function coKiTag(){
  S.coach = S.coach || {}; const d = iso(0);
  if (!S.coach.kiTag || S.coach.kiTag.d !== d) S.coach.kiTag = {d, n:0, keys:[]};
  if (!Array.isArray(S.coach.kiTag.keys)) S.coach.kiTag.keys = [];
  return S.coach.kiTag;
}
function coKiErr(code){ try { S.coach.kiErr = S.coach.kiErr || {}; const k = String(code).slice(0, 24); if (S.coach.kiErr[k] != null || Object.keys(S.coach.kiErr).length < 40) S.coach.kiErr[k] = (S.coach.kiErr[k] || 0) + 1; } catch (e) { elog(e); } }
function coKiSoll(m){
  try {
    if (!m || !m.ki || !m.ki.key || !m.ki.paket || coKiBusy || !coKiOn() || !coKiTeam()) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const t = coKiTag(); if (t.n >= 2 || coKiTried.has(t.d + '|' + m.ki.key + '|' + t.n)) return false;
    return !!t.neu || !t.keys.includes(m.ki.key);
  } catch (e) { elog(e); return false; }
}
/* In coPrep: gespeicherten KI-Spruch für diese Lage über den 18b-Bericht legen, sonst bleibt der 18b-Spruch.
   Ältere Speicherstände mit ganzem Bericht nehmen nur den Spruch. */
function coKiZeigen(m){
  try {
    if (!m || !m.ki || !m.ki.key) return m;
    const t = coKiTag(), R = t.rep, sp = R && typeof R.spruch === 'string' ? R.spruch.trim() : '';
    if (sp && t.k === m.ki.key && m.rep && m.rep.spruch) { m.rep = {...m.rep, spruch:sp, anr:coAnrIn(sp), words:coWords(m.rep.insight) + coWords(m.rep.einheit) + coWords(sp), src:'ki'}; m.ki.st = 'ki'; }
    else m.ki.st = coKiSoll(m) || coKiBusy ? 'laeuft' : '18b';
  } catch (e) { elog(e); }
  return m;
}
async function coKiHol(m){
  if (!coKiSoll(m)) return null;
  const t = coKiTag(), key = m.ki.key, d = copuDev(true); if (!d) return null;
  coKiBusy = true; const neu = !!t.neu; t.neu = false; t.keys = [...t.keys.filter(k => k !== key), key].slice(-6); coKiTried.add(t.d + '|' + key + '|' + t.n);
  let st = 0, j = null;
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(() => { try { if (ctl) ctl.abort(); } catch (e) { elog(e); } }, 30e3);
    try { const r = await fetch('/api/coach', {method:'POST', headers:{'content-type':'application/json', 'x-coach-team':coKiTeam(), 'x-coach-geraet':d.id}, body:JSON.stringify(m.ki.paket), signal:ctl ? ctl.signal : undefined});
      st = r.status; try { j = await r.json(); } catch (e) { j = null; } }
    finally { clearTimeout(tm); }
  } catch (e) { st = 0; }
  coKiBusy = false;
  const T = coKiTag(); if (T.d !== t.d) return null;
  if (st === 0) { T.keys = T.keys.filter(k => k !== key); if (neu) T.neu = true; coKiErr('netz'); }
  else {
    T.n++;
    if (st === 200) { const chk = coKiCheck(j, m.ki.pruef); chk.codes.forEach(coKiErr); const rep = coKiMerge(m.ki, chk);
      if (rep) { T.k = key; T.rep = rep; T.st = 'ki'; } else T.st = 'pruef'; }
    else { const e = j && typeof j.error === 'string' ? j.error : ''; coKiErr(e ? 'srv-' + e : 'http-' + st);
      T.st = ['team', 'config', 'budget', 'rate'].includes(e) ? e : 'fehler'; if (st === 429 || e === 'budget') T.n = 2; }
  }
  try { save(); } catch (e) { elog(e); }
  try { if (document.getElementById('fx-cocard') || document.getElementById('fx-coki')) render(); } catch (e) { elog(e); }
  return T;
}
function coKiStart(m){ if (coKiSoll(m)) setTimeout(() => { coKiHol(m).catch(e => elog(e)); }, 0); }
/* Keine Kennzeichnung am Spruch (Entscheidung des Nutzers, 28.11.2026); die Einstellungen erklären, woher der Spruch kommt */

/* ---------- Einstellungen ---------- */
/* Eine Karte „Pro-Version“ (Entscheidung des Nutzers, 29.11.2026: Coach ganz an oder aus, Hinweise auf das Nötigste):
   Pro-Code (Speicherort S.coach.team, gilt auch für die Morgen-Benachrichtigung), Status und ein Aufklapper.
   Der Code geht nur als Kopfzeile zur Prüfung an /api/coach, /api/coach-wunsch und /api/push; der Server speichert ihn nicht. */
function coTeamSec(){
  const c = S.coach || {}, co = coOn(), on = coKiOn(), t = c.kiTag && c.kiTag.d === iso(0) ? c.kiTag : null;
  const warn = on && t && t.st === 'team' ? 'Der Pro-Code stimmt nicht.' : on && t && t.st === 'config' ? 'Der Dienst ist noch nicht eingerichtet.' : '';
  const x = s => `<p class="mt-1 text-xs" style="color:var(--mute)">${s}</p>`;
  /* Werbetext (Wunsch des Nutzers, 29.11.2026): was Pro bringt, nicht was es einschränkt */
  const ok = svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 18), li = (b, s) => `<li class="flex items-start gap-2 mt-2"><span aria-hidden="true" style="color:var(--teal);display:flex;flex:none;margin-top:1px">${ok}</span><span class="text-sm"><b>${b}</b> ${s}</span></li>`;
  const vor = on ? `<p class="mt-1 text-sm">Pro ist aktiv. Frag deinen Coach auf Heute, was du wissen willst, lass ihn deinen Plan umbauen und deine Fitness einordnen.</p>
    <button class="ghost cofrag mt-3 text-sm" style="min-height:44px" onclick="dykCoWu()"><span aria-hidden="true" style="display:flex">${svgI(SI_IC, 18)}</span><span>Frag Caden ausprobieren</span></button>`
    : `<p class="mt-1 text-sm font-semibold">Dein Coach, der zuhört.</p>
    <p class="mt-1 text-sm" style="color:var(--mute)">Mit Pro sprichst du mit deinem Coach wie mit einem echten Trainer. Ein Satz genügt, er antwortet und passt deinen Plan an.</p>
    <ul class="mt-1" style="list-style:none;padding:0">${li('Plan per Satz ändern:', '„Morgen nur 45 Minuten?“ oder „Long Ride lieber am Samstag“. Ein Tipp auf Übernehmen, fertig.')}
      ${li('Antworten auf deine Fragen:', 'Warum ist morgen so hart? Was bringt Sweet Spot? Passend zu deinem Plan.')}
      ${li('Übungen gegen Verspannung:', 'Nacken fest, Hüfte steif? Du bekommst eine kurze Übungsfolge.')}
      ${li('Morgens eine Nachricht:', 'Deine Einheit des Tages, auch bei geschlossener App.')}</ul>
    <p class="mt-2 text-xs" style="color:var(--mute)">Pro nutzt eine KI (Claude von Anthropic). Jede Antwort prüft die App nach den Trainingsregeln, und du entscheidest, was übernommen wird.</p>`;
  return `<section class="panel mt-3 p-4" id="fx-coteam"><div class="flex items-center gap-2"><span aria-hidden="true" style="color:var(--coach);display:flex">${svgI(CO_KI_IC, 22)}</span><p class="min-w-0 flex-1 font-semibold">Pro-Version</p></div>
    ${vor}
    <div class="mt-3">${field(on ? 'Pro-Code' : 'Pro-Code eintragen und loslegen', `<input id="copuTeam" class="inp" style="min-height:44px" type="password" maxlength="64" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(c.team || '')}" onchange="copuTeam(this.value)">`)}</div>
    ${warn || !co ? `<p class="mt-2 text-sm font-semibold" role="status"${warn ? ' style="color:#9a6a00"' : ''}>${esc(warn || 'Schalte oben den Coach ein, um Pro zu nutzen.')}</p>` : ''}${on ? coDaBlock() + siBlock() : ''}
    ${infoK('Was verlässt bei Pro das Gerät?', `
      ${x('Bericht, höchstens zweimal am Tag: Sprache, Ton, Wochentag, Art und Name der Einheit, Wetter als ein Wort.')}
      ${x('„Frag Caden“, höchstens 200-mal je Woche: dein Satz ohne Namen und die Einheiten dieser und der nächsten Woche.')}
      ${x('Nur mit „Fitness und Verlauf einordnen lassen“ zusätzlich: bei „Frag Caden“ FTP, Stunden je Woche, erledigte Einheiten, Bestwerte in Watt, Planphase, Tage bis zum Event, Fitness-Trend und Form als Wort. Beim Bericht nur Trend, Form, Phase und Tage bis zum Event.')}
      ${x('Bei Fragen zum Verlauf außerdem Monatswerte der letzten 24 Monate und ein Vergleich mit dem Vorjahr, bei Fragen zu einer Fahrt deren Kennzahlen mit Puls (ohne Datum, Strecke und Ort) und bis zu drei frühere Fragen aus dem Coach-Gedächtnis.')}
      ${x('Nur mit „Fahrten automatisch auswerten lassen“: nach jeder eingelesenen Fahrt automatisch, höchstens einmal je Fahrtag, deren Kennzahlen mit Puls für die Karte „Deine Fahrt“, ohne FTP, Trittfrequenz und Anstrengung als Zahl.')}
      ${x('Nur mit „Einschätzung aus Gesundheitsdaten an den KI-Coach geben“ zusätzlich beim Bericht: die Einschätzung aus deinen Gesundheitsdaten von Garmin als Wort (Bereit, Eher ruhig, Erholung zuerst) und welche der drei Werte auffällig sind. „Frag Caden“ bekommt davon nichts.')}
      ${x('Nur mit Zustimmung zur Spracheingabe: deine Aufnahme an Groq (USA) zum Umschreiben, ohne Aufbewahrung, und beim Vorlesen der Text der Antwort an Google (EU).')}
      ${x('Nie: Name, Messwerte wie Ruhepuls, HRV oder Schlaf als Zahl, Befinden, Gewicht, Ort, Datum. Ohne die Zustimmung oben auch keine Einschätzung daraus. Bei Krankheit oder Schmerzen geht nichts raus.')}
      ${x('Dazu der Pro-Code und eine zufällige Gerätekennung zur Prüfung. Netlify und Anthropic verarbeiten das in den USA, der Server der App speichert nichts davon. Code löschen beendet das sofort.')}`, {id:'coKiWas', cls:'mt-2'})}</section>`;
}
DYK_AT.coki = ['set-coach', 'fx-coteam', '#copuTeam']; /* zum Pro-Code-Feld */

/* ---------- F43: Zustimmung zum Fitness-Steckbrief ----------
   Einmalige Karte auf Heute für Pro-Nutzer (coFsKarte, in coCard), Schalter in der Pro-Karte zum Widerruf (coFsSchalter).
   Speicher (gehört über S.coach zur Sicherung): S.coach.fitOk = {at, v:1} (Zustimmung, Version des Steckbriefs),
   S.coach.fitNo = {at} (abgelehnt oder widerrufen: die Karte kommt nicht wieder). Ohne fitOk geht kein Steckbrief raus.
   F54: Zustimmen setzt v:2 („Fitness und Verlauf einordnen lassen“: Steckbrief, Verlauf, Fahrt, Gedächtnis). Wer bisher v:1 hat,
   sieht die Karte einmal neu; „Nein danke“ setzt dann S.coach.vlNo und lässt den Steckbrief (v:1) stehen. Ausschalten widerruft beides. */
const CO_FS_IC = '<path d="M3 12h4l3-7 4 14 3-7h4"/>';
function coFsSet(v){
  S.coach = S.coach || {};
  if (v) { S.coach.fitOk = {at:Date.now(), v:CO_VL_V}; delete S.coach.fitNo; delete S.coach.vlNo; }
  else { delete S.coach.fitOk; S.coach.fitNo = {at:Date.now()}; S.coach.vlNo = {at:Date.now()}; }
  save(); render();
}
function coFsKarte(){
  /* F54: neuer Text (Entwurfsblatt Abschnitt 2), einmal auch für alle mit der bisherigen Zustimmung v:1 */
  try { const c = S.coach || {}; if (!coKiOn() || coVlOk() || c.fitNo || c.vlNo) return '';
    return `<div class="mt-3 p-3" id="fx-cofitask" style="background:var(--coachBox, var(--tint));border:1px solid var(--coachLine)">${coVlKarteTxt('h')}
      <div class="mt-3 flex flex-wrap gap-2"><button class="btn !w-auto !px-3 text-sm" style="min-height:44px" onclick="coFsSet(true)">Zustimmen</button><button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" onclick="coVlNein()">Nein danke</button></div></div>`;
  } catch (e) { elog(e); return ''; }
}
/* F54: Schalter „Fitness und Verlauf einordnen lassen“; mit der bisherigen Zustimmung (v:1) bleibt er an, darunter die Frage nach dem Verlauf.
   Darunter das Coach-Gedächtnis (ansehen und löschen, 48m) */
function coFsSchalter(ohneGd){ /* F63: ohneGd – das Coach-Gedächtnis steht dann außerhalb des Blocks „Was der Coach sehen darf“ */
  /* Korrektur D1: angehakt nur mit der erweiterten Zustimmung (v:2); Einschalten zeigt erst den vollständigen Text (coVlSetUi).
     Mit der bisherigen Zustimmung (v:1) steht darunter, dass nur der Fitness-Steckbrief geht, mit Widerruf. C7: Beschriftung text-sm. */
  const v1 = coFitOk() && !coVlOk();
  return `<div class="mt-3" id="fx-cofit"><label class="flex items-center gap-3 text-sm font-semibold" style="min-height:44px"><input id="coFitOk" type="checkbox" style="width:22px;height:22px" ${coVlOk() ? 'checked' : ''} onchange="coVlSetTog(this.checked)"> Fitness und Verlauf einordnen lassen</label>
    <p class="mt-1 text-xs" style="color:var(--mute)">Der Coach erklärt dir Trend, Form, FTP und Bestwerte und vergleicht mit früher.</p>
    ${coVlSetAsk && !coVlOk() ? coVlSetUi() : ''}
    ${v1 && !coVlSetAsk ? `<p class="mt-2 text-sm">Bisher hast du nur „Fitness einordnen lassen“ zugestimmt: Der Fitness-Steckbrief geht mit, Verlauf und Fahrten nicht.</p><div class="mt-2 flex flex-wrap gap-2"><button class="btn !w-auto !px-3 text-sm" style="min-height:44px" onclick="coVlSetTog(true)">Auch dem Verlauf zustimmen</button><button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" onclick="coFsSet(false)">Zustimmung widerrufen</button></div>` : ''}</div>${ohneGd ? '' : coGdUi()}`;
}
/* „Was genau?“: zum Aufklapper der Pro-Karte und aufklappen (dort steht die vollständige Liste) */
function coFsWas(){ dykSet('settings', 'cokiwas'); try { const d = document.getElementById('coKiWas'); if (d) d.open = true; } catch (e) { elog(e); } }
DYK_AT.cokiwas = ['set-coach', 'coKiWas', '#coKiWas summary'];
/* „Einschalten“ unter der Antwort ohne Zustimmung: der Datenhinweis steht direkt darüber; danach dieselbe Frage noch einmal stellen */
/* Korrektur D1: „Einschalten“ zeigt im Feld den vollständigen Text der Zustimmung; erst „Zustimmen und fragen“ setzt v:2 */
function coFsEin(){ const q = String((coWuSt && coWuSt.frage) || ''); coWuSt = {st:'vlFrage', frage:q, txt:'', open:true}; render(); }
function coFsZumSchalter(){ coWuSt = {st:'leer', txt:'', open:false}; dykSet('settings', 'cofit'); }
DYK_AT.cofit = ['set-coach', 'fx-cofit', '#coFitOk']; /* zum Schalter „Fitness einordnen lassen“ */
WN_IC.cofit = CO_FS_IC;
WN_IC.coki = CO_KI_IC;
