/* ---------- Plan-Check: reicht der Plan für das Ziel? Hinweise, Maßnahmen, Ergebnisausblick ---------- */
const sdLim = d => { const e = d.goal === 'event' ? d.eventDate : d.endDate; return e ? addD(mondayOf(e), -51 * 7) : null; };
const sd40 = (d, sd) => { const l = sdLim(d); return l && sd < l ? l : sd; };
function mkPrev(d){
  const keepS = !!(S.edit && S.p && hasStarted(S.p)), sd0 = sd40(d, d.startDate && d.startDate > iso(0) ? d.startDate : iso(0));
  const cmu = !!d.commuter, dm = [...d.dayMin], tot = d.avail.reduce((q, a, i) => q + (a ? (dm[i] || 0) : 0), 0);
  return {...d, avail:[...d.avail], commuter:cmu, commute:cmu ? [...d.commute] : d.commute.map(() => false), dayMin:dm, perDay:!!d.perDay, weight:rngClamp('weight', d.weight, 75), ftp:rngClamp('ftp', d.ftp, 200), hours:d.perDay ? Math.max(.5, tot / 60) : Math.max(rngClamp('hours', d.hours, 6), comSum(d) / 60), commuteMin:d.commuteMin > 0 ? d.commuteMin : 20, start:keepS ? S.p.start : mondayOf(sd0), startDate:keepS ? S.p.startDate : sd0};
}
const _psC = new Map();
function planStats(p){
  const key = JSON.stringify({...p, course:p.course ? p.course.hm + ':' + p.course.seg.length + ':' + (p.course.laps || 1) : 0, rz:rzPlanTrips()}); /* angenommene Reisen ändern genWeek, stehen aber nicht in p */
  if (_psC.has(key)) return _psC.get(key);
  const ph = phases(p), tot = ph[ph.length - 1].to, tpS = (ph.find(x => x.key === 'taper') || {from:tot + 1}).from; let sum = 0, n = 0, maxL = 0, maxL10 = 0, wkT = 0, weT = 0, L2 = 0; const wm = []; /* F68: geplante Minuten je Woche für die Saison-Skyline (Fortschritt) */
  for (let w = 1; w <= tot; w++) {
    const pl = genWeek(p, w, true), k = (ph.find(x => w >= x.from && w <= x.to) || {}).key, ev = x => /^(Eventtag|Deine Zieltour)/.test(x.n || '');
    wm[w] = pl.reduce((q, x) => q + (ev(x) || (x.sub && !x.zw /* F91: ein Zwift-Rennen ist Training der Woche */) ? 0 : x.m || 0), 0); /* ohne Eventtag und Zwischenevent, die Fahne kennzeichnet das Event */
    if (k !== 'taper' && w > 1) { sum += pl.reduce((q, x) => q + (x.m || 0), 0); n++; }
    pl.forEach(x => { if (x.t === 'long' && !ev(x)) { maxL = Math.max(maxL, x.m); if (w < tpS && w >= tpS - 10) maxL10 = Math.max(maxL10, x.m); } });
    /* Paket C, Punkt 4: stärkste Woche und stärkstes Wochenende (Sa + So) vor dem Tapering */
    if (k !== 'taper' && w < tpS) { const T = pl.map(x => ev(x) || (x.sub && !x.zw) ? 0 : tss(x)); wkT = Math.max(wkT, T.reduce((q, v) => q + v, 0)); weT = Math.max(weT, T[5] + T[6]); if (w >= tpS - 10) for (let j = 0; j < 6; j++) { const a = pl[j], b = pl[j + 1]; if (a && b && a.m >= 120 && b.m >= 120 && !ev(a) && !ev(b)) L2 = Math.max(L2, a.m + b.m); } }
  }
  const out = {tot, hAvg:n ? sum / n / 60 : p.hours, maxL, maxL10, wkT, weT, tpS, L2, wm}; if (_psC.size > 30) _psC.clear(); _psC.set(key, out); return out;
}
/* FTP-Prognose: Faustmodell. Möglicher Zuwachs G (in %) hängt von den Wochenstunden und vom Leistungsniveau ab und nähert sich mit der Zeit einem Plateau. */
function ftpProj(p, h, weeks){
  const wkg = p.ftp / kgOf(p), lvl = wkg < 2.5 ? 1.4 : wkg < 3.2 ? 1 : wkg < 4 ? .7 : wkg < 4.5 ? .5 : .35;
  if (p.intF && h < 8) h += Math.min(2, (8 - h) * .4);
  let G = Math.min(20, Math.max(4, 1.5 * h)) * lvl; if (p.startH > 0 && h > p.startH) G *= 1 + .3 * Math.min(1, (h - p.startH) / p.startH);
  const g = G * (1 - Math.exp(-Math.max(0, weeks) / 12)) / 100;
  return {mid:Math.round(p.ftp * (1 + g)), lo:Math.round(p.ftp * (1 + g * .6)), hi:Math.round(p.ftp * (1 + g * 1.4)), g, lvl, G};
}
function hRec(p, tev){
  if (p.goal === 'event') { const pr = evProfile(p); if (pr && pr.ty === 'ultra') return [10, 15]; return tev <= 180 ? [5, 8] : tev <= 360 ? [7, 10] : [9, 13]; }
  return p.goal === 'ftp' ? [6, 10] : [4, 8];
}
function evTime(p, ftp, kg, dr){ /* M2: die erreichbare Zeit hängt nicht von der Zielzeit ab, ohne Zielzeit mit Platzhalter rechnen */ const r = evCheck({...p, targetTime:tMin(p.targetTime) ? p.targetTime : '5:00', ftp, weight:kg || p.weight, draft:dr || p.draft}); return r && r.real ? r.real : null; }
/* Wenig Zeit: Intensität statt Umfang (sinnvoll für FTP-Ziele, „schneller werden“ und Events bis etwa 3 Std.) */
const intOk = (p, tev) => p.goal === 'ftp' || (p.goal === 'fitness' && p.ffocus === 'speed') || (p.goal === 'event' && tev > 0 && tev <= 180);
/* Renntag-Hebel: Annahmen als Faktor auf die haltbare Dauerleistung */
const LEV = {
  fuel:{n:'Verpflegung nach Plan', d:'60 bis 90 g Kohlenhydrate pro Stunde, ab jetzt bei jedem Long Ride trainiert (Darmtraining)', a:tev => tev > 150 ? 3 : tev > 90 ? 1.5 : 0, ic:'gel'},
  pace:{n:'Pacing nach Plan', d:'erste Stunde kontrolliert, gleichmäßig fahren, Anstiege nicht überziehen. Dein Pacing-Plan kommt auf den Eventtag und in die Eventsimulationen', a:tev => tev >= 60 ? 1.5 : 0, ic:'gauge'},
  caf:{n:'Koffein am Renntag', d:'2 bis 3 mg pro kg, höchstens 200 mg, 60 Min. vor dem Start, vorher in einer Eventsimulation getestet', a:() => 2, ic:'bolt'}
};
/* Hebel, die zur Person passen: Koffein nicht unter 18, außer es ist schon übernommen (dann abschaltbar) */
const levKeys = p => Object.keys(LEV).filter(k => k !== 'caf' || (p.lev && p.lev.caf) || !kofJung(p));
const levMult = (p, tev) => Object.keys(LEV).reduce((m, k) => m * (p.lev && p.lev[k] ? 1 + LEV[k].a(tev) / 100 : 1), 1);
function paceTxt(p, pr){
  const {hi, lo, cl, lang:lg, c1, c2} = egPaceZ(pr), W = x => Math.round(p.ftp * x / 100); /* F80: Grenzen auch für die Grafik (32a) */
  /* Paket C, Punkt 5: ab 6 Std. Anstiege in der ersten Hälfte höchstens IF + 8, im letzten Drittel IF + 3, nie über 85 % */
  if (lg) {
    return `Pacing-Plan: erste Stunde höchstens ${hi} % FTP, im Flachen ${lo} bis ${hi} %, an Anstiegen in der ersten Hälfte höchstens ${c1} %, im letzten Drittel höchstens ${c2} % (mit deinem heutigen FTP ${W(lo)} bis ${W(hi)} W, am Berg bis ${W(c1)} W, später bis ${W(c2)} W, nach einem neuen FTP-Test anpassen). In der zweiten Hälfte nur steigern, wenn es sich gut anfühlt.`; }
  return `Pacing-Plan: erste Stunde höchstens ${hi} % FTP, im Flachen ${lo} bis ${hi} %, an Anstiegen höchstens ${cl} % (mit deinem heutigen FTP ${W(lo)} bis ${W(hi)} W, am Berg bis ${W(cl)} W, nach einem neuen FTP-Test anpassen). In der zweiten Hälfte nur steigern, wenn es sich gut anfühlt.`;
}
/* ---------- Paket C, Punkt 3: ehrliche Prognose (Fachregeln 3.1 bis 3.8) ---------- */
/* Eigene Zielzeit: nur Eingabe oder Übernahme per Knopf (tgtMan) bzw. die eigene Zielzeit beim Event (evMyT), nie die von der App gesetzte */
const pcTgt = p => p && p.goal === 'event' ? (p.tgtMan ? tMin(p.targetTime) : p.evMyT > 0 ? +p.evMyT : 0) : 0;
/* Spanne s = √(s_proj² + (k_F·u_F)² + (k_kg·u_kg)² + m²) */
function pcRange(p, t0, F, kg, dr){
  if (!t0 || !t0.t) return null; const t = t0.t;
  const sP = t0.tl && t0.th ? (t0.th - t0.tl) / 2 / t : 0;
  const tF = evTime(p, F * .95, kg, dr), tK = evTime(p, F, kg * 1.05, dr), kF = tF ? Math.abs(tF / t - 1) / .05 : 1, kK = tK ? Math.abs(tK / t - 1) / .05 : .5;
  const hk = hkDerive(p).ftpHk, last = Object.values(p.res || {}).filter(r => r && r.adopted && r.date).map(r => r.date).sort().pop();
  const lowRide = hk === 'geschaetzt' && p.ftpSrc === 'data', uF = hk === 'gemessen' ? (last && last >= addD(iso(0), -56) ? .03 : .05) : hk === 'eingegeben' ? .07 : lowRide ? .10 : .15, uK = hkKgEst(p) ? .12 : .02;
  const e = EVS.find(x => x.id === p.evId), hmOpen = !(+p.hm > 0) && !(e && e.hm != null && e.hm > 0);
  let first = ''; try { first = allActs().map(a => a.day).filter(Boolean).sort()[0] || ''; } catch (x) { elog(x); }
  const m = (p.course && p.course.seg ? .05 : hmOpen ? .12 : .08) + (!first || first > addD(iso(0), -28) ? .03 : 0);
  const s = Math.sqrt(sP * sP + (kF * uF) ** 2 + (kK * uK) ** 2 + m * m), r5 = x => Math.round(x / 5) * 5;
  return {mid:r5(t), lo:r5(t * (1 - s)), hi:r5(t * (1 + s)), s, rough:s > .15, hk, kgE:hkKgEst(p), route:p.course && p.course.seg ? 'gpx' : hmOpen ? 'open' : 'hm'};
}
const PC_FTP = {gemessen:'gemessen', eingegeben:'eingegeben', geschaetzt:'geschätzt'};
const pcWhy = r => `Aus FTP (${PC_FTP[r.hk]}), ${r.kgE ? 'Gewicht (Standardwert)' : 'Gewicht'} und ${r.route === 'gpx' ? 'Streckenprofil' : r.route === 'open' ? 'Distanz ohne Höhenmeter' : 'Distanz und Höhenmetern'}, ohne Pausen.`;
/* Zeitlimit (3.8): nur mit Limit des Veranstalters; Pausen bei Marathons und RTF 3 Min. pro Std. über 3 Std., bei Rennen keine */
function pcLimit(p, r, pr){
  const lim = +p.evLim || 0; if (!lim || !r) return null;
  const P = t => pr && pr.race ? 0 : Math.round(3 * Math.max(0, (t - 180) / 60)), slow = r.hi + P(r.hi), mid = r.mid + P(r.mid), gap = (lim - slow) / lim;
  const e = EVS.find(x => x.id === p.evId), short = e ? EVS.filter(x => x.n === e.n && x.id !== e.id && x.km < e.km).sort((a, b) => b.km - a.km)[0] : null;
  const k = mid > lim ? 'no' : slow > lim && mid > lim * .95 ? 'hard' : slow > lim ? 'risk' : gap < .1 ? 'tight' : 'ok'; /* langsame Prognose über dem Limit, Mitte knapp darunter: stark gefährdet */
  return {k, lim, slow, mid, pause:P(r.hi), short};
}
/* Der Nutzer entscheidet: bewusst beibehaltenes Ziel (gilt nur für genau diesen Zielwert) */
const tgtSig = p => p.goal === 'event' ? 'e|' + p.targetTime : 'f|' + p.ftpTarget;
const ackOn = p => !!(p && p.tgtAck && p.tgtAck === tgtSig(p));
function planCheck(p, live){
  const st = planStats(p), cw = live && hasStarted(p) ? curWeek(p) : 1, weeks = Math.max(0, st.tot - cw + 1), h = st.hAvg, pr = p.goal === 'event' ? evProfile(p) : null;
  const tev = pr ? pr.tev : 0, rec = hRec(p, tev), notes = [], kg = kgOf(p), nah = psNah(p), aus0 = live ? psAusfall(p) : '', leer = aus0 === 'leer', aus = leer ? '' : aus0, zu = nah || !!aus; /* F81: ab 14 Tagen vor dem Termin und nach einem Trainingsausfall keine Werbung für mehr Training */
  const lRec = p.goal !== 'event' ? (p.goal === 'fitness' ? (p.ffocus === 'endur' && p.ftour ? Math.min(300, Math.round(p.ftour * .8 / 15) * 15) : p.ffocus === 'health' || p.ffocus === 'restart' ? 90 : p.ffocus === 'speed' ? 120 : 150) : 150) : tev <= 180 ? 150 : Math.min(360, Math.round(.7 * Math.min(tev, 420) / 15) * 15);
  /* Paket C: Abschlag d (ifEv) und pen zusammen höchstens 10 % gegenüber IF(T), sonst würde doppelt abgezogen */
  const pen = p.goal === 'event' ? evPen(tev, st.maxL) : 0;
  const base = ftpProj(p, h, weeks), b0 = live ? psBase0(p, base) : base; /* b0: nur für Texte, am Zieltag die heutige FTP */
  const ratio = hAv(p) > 0 && h > 0 ? Math.min(1, h / hAv(p)) : .85, toH = x => Math.min(20, Math.ceil(x / ratio * 2) / 2);
  const boost = (hA, L, why) => { const H = toH(hA); if (H <= hAv(p) + .1 && !(L && p.perDay && (p.dayMin[p.longDay] || 0) < L)) return null; const dm = p.perDay ? boostDays(p, H, L) : null, nh = dm ? dsum({...p, dayMin:dm}) / 60 : H;
    const diff = dm ? SD.map((x, i) => p.avail[i] && dm[i] > (p.dayMin[i] || 0) ? `${x} +${dm[i] - (p.dayMin[i] || 0)}` : null).filter(Boolean).join(', ') + ' Min.' : '';
    return ['boost', nh + '|' + (L || 0), `${why}: ${hStd(nh)} statt ${hStd(hAv(p))} Std. pro Woche${diff ? ' (' + diff + ')' : ''}`, 1]; };
  if (!zu && hAv(p) < rec[0] * .9) notes.push({lv:2, t:`Mehr Umfang würde helfen: Du hast ${hStd(hAv(p))} Std. pro Woche verfügbar. Für ${p.goal === 'event' ? 'ein Event dieser Dauer' : 'dieses Ziel'} sind ${rec[0]} bis ${rec[1]} Std. üblich.`, acts:[boost(rec[0] * ratio, 0, 'In den Plan übernehmen')].filter(Boolean), hint:'Übernimm das nur, wenn du die Zeit im Alltag wirklich hast.'});
  if (!zu && st.maxL < lRec - 15) {
    const ld = p.longDay, capL = p.perDay && p.dayMin ? (p.dayMin[ld] || 0) : 999;
    notes.push({lv:pen > .02 ? 2 : 1, t:`Beim Long Ride steckt noch Potenzial: Der längste Ride im Plan dauert ${mm(st.maxL)}${tev ? `, das Event etwa ${hm2(tev)} Stunden` : ''}. Empfohlen sind mindestens ${mm(lRec)} am ${DAYS[ld] || 'Wochenende'}.`,
      act:capL < lRec ? ['longDay', lRec, `Zeit am ${DAYS[ld]} auf ${mm(lRec)} setzen`] : !p.longPri ? ['longPri', 1, 'Long Ride priorisieren'] : null, hint:p.longPri && capL >= lRec ? 'Der Long Ride ist schon priorisiert. Mehr Wochenstunden verlängern ihn weiter.' : ''});
  }
  if (p.goal === 'event' && tev > 300 && st.tot < 10) notes.push({lv:1, t:`Kurze Vorbereitung: ${st.tot} Wochen bis zum Event. Für mehr als 5 Std. Renndauer sind 12 bis 16 Wochen ideal. Der Plan holt das Beste aus der Zeit heraus, große Leistungssprünge sind aber nicht zu erwarten.`});
  if (p.goal === 'event') zwrOhne(p).forEach(s => { const dd = Math.round((new Date(p.eventDate) - new Date(s.date)) / 864e5); if (dd <= 0) notes.push({lv:1, t:`Zwischenevent „${esc(s.name)}“ liegt nicht vor dem Hauptevent (${fmt(s.date)}) und wird im Plan nicht berücksichtigt. Entferne es oder ändere das Datum.`, act:['subDel', s.id, 'Zwischenevent entfernen']}); else if (s.prio === 'B' && dd < 21) notes.push({lv:1, t:`Zwischenevent „${esc(s.name)}“ liegt nur ${dd} Tage vor dem Hauptevent. Fahre es besser als C-Rennen (kontrolliert, ohne volle Ausbelastung), damit du frisch ins Hauptevent gehst.`, act:['subC', s.id, 'Als C-Rennen einplanen']}); });
  if (p.startH > 0 && hAv(p) > p.startH * 1.6) notes.push({lv:1, t:`Großer Sprung im Umfang: bisher ${hStd(p.startH)} Std., geplant ${hStd(hAv(p))} Std. pro Woche. Der Plan steigert schrittweise, achte trotzdem auf Schlaf und Erholung.`});
  const sc = [];
  let verdict = null, gap = null, relaxed = false, rg = null, lmt = null, gapC = null;
  if (p.goal === 'event') {
    const tgt = pcTgt(p);
    const lm = levMult(p, tev), dr0 = evDraftOf(p, evKindOf(p, p.eventName), true), row = (l, eff, pj, pn, w, dr = dr0) => { const t = evTime(p, pj.mid * (1 - pn) * lm, w, dr), tl = evTime(p, pj.hi * (1 - pn) * lm, w, dr), th = evTime(p, pj.lo * (1 - pn) * lm, w, dr); return {l, eff, ftp:pj, t, tl, th}; };
    sc.push(row('Dein Plan', `${hStd(hAv(p))} Std. pro Woche verfügbar, längster Ride ${mm(st.maxL)}`, base, pen));
    const p2 = ftpProj(p, h + 2 * ratio, weeks), leicht = !!(pr && pr.hk >= 10 && kg >= 62 && !kofJung(p) && !nah && !['krank', 'akut'].includes(aus)); /* F81: unter 18, kurz vor dem Event und nach Krankheit kein Vorschlag, leichter zu werden */ if (!zu) sc.push(row('Mehr Umfang', '+2 Std. pro Woche', p2, pen));
    if (!zu && pen > 0) sc.push(row('Long Ride nach Empfehlung', `Long Ride bis ${mm(lRec)}`, base, 0));
    if (!zu && intOk(p, tev) && !p.intF) sc.push(row('Mehr Intensität', '2 bis 3 harte Einheiten, gleiche Wochenzeit', ftpProj({...p, intF:true}, h, weeks), pen));
    if (leicht) sc.push(row('Leichter am Berg', '−2 kg Körpergewicht', base, pen, kg - 2));
    if (pr && pr.race && pr.hk < 15 && !['pel', 'solo'].includes(p.draft || 'grp') && evKindOf(p, p.eventName) !== 'tt' /* im Einzelzeitfahren verboten */) sc.push(row('Mehr Windschatten', 'im Hauptfeld bleiben (Fahrtechnik, Positionierung)', base, pen, kg, 'pel'));
    if (!zu && sc.length > 2) sc.push(row('Alles kombiniert', 'alle Maßnahmen oben', p2, 0, leicht ? kg - 2 : kg, sc.some(x => x.l === 'Mehr Windschatten') ? 'pel' : dr0)); /* F81: nur, was oben auch steht */
    const t0 = sc[0];
    if (!t0.t) notes.unshift({lv:3, t:'Für die Zielzeit-Prognose fehlen noch Distanz und Höhenmeter deines Events. Trag sie ein, dann prüft die App, ob deine Zielzeit zum Plan passt.', act:['editEv', 0, 'Strecke eintragen']});
    rg = pcRange(p, t0, base.mid * (1 - pen) * lm, kg, dr0); lmt = pcLimit(p, rg, pr);
    /* Stufen (Fachregel 3): Z ≥ Mitte → Auf Kurs, schnelle Grenze ≤ Z < Mitte → Knapp, darunter → Ziel gefährdet. Ein Wechsel braucht mehr als 1 % und 3 Min. */
    if (tgt && rg) { const st = Z => Z >= rg.mid ? 0 : Z >= rg.lo ? 1 : 2, prev = p.pcV, mg = Math.max(rg.mid * .01, 3); let r = st(tgt);
      if (prev != null && prev !== r && prev >= 0 && prev <= 2) { const up = r < prev, B = up ? (prev === 2 ? rg.lo : rg.mid) : (prev === 0 ? rg.mid : rg.lo); if (up ? tgt < B + mg : tgt >= B - mg) r = prev; }
      if (S.p && p === S.p) p.pcV = r; verdict = ['ok', 'mid', 'high'][r]; }
    /* Punkt 4 (Fachregeln 4.1 bis 4.6): Vorbereitung auf die Eventdauer. Längste Fahrt der letzten 10 Wochen vor dem Tapering und
       stärkste Woche bzw. stärkstes Wochenende im Verhältnis zur Eventtag-Belastung (erst ab 4 Std. Eventdauer). Nur Hinweis, nie automatisch. */
    if (tev > 0 && t0.t) {
      const Ls = tev > 420 ? 300 : lRec, L = st.maxL10 || st.maxL, gL = L >= Ls - 15 || (tev > 420 && st.L2 >= .8 * tev) ? 0 : L >= .8 * Ls ? 1 : 2; /* über 7 Std. reichen auch zwei lange Tage hintereinander (Fachregel 4.2) */
      const evT = tss(D('long', 'Eventtag: x', tev, 60, 85)), rT = evT ? st.wkT / evT : 9, rW = evT ? st.weT / evT : 9, gT = tev < 240 ? 0 : rT >= 1 || rW >= .7 ? 0 : rT >= .75 || rW >= .5 ? 1 : 2;
      gapC = {L, Ls, gL, gT, evT, wkT:Math.round(st.wkT), weT:Math.round(st.weT)};
      if (gL || gT) {
        const i = notes.findIndex(n => /^Beim Long Ride steckt/.test(n.t)), old = i >= 0 ? notes.splice(i, 1)[0] : null, e = EVS.find(x => x.id === p.evId), short = e ? EVS.filter(x => x.n === e.n && x.id !== e.id && x.km < e.km).sort((a, b) => b.km - a.km)[0] : null;
        const we = !zu && p.avail && ((p.avail[5] && p.avail[6]) || (p.avail[6] && p.avail[0]));
        if (!zu || short) notes.push({lv:Math.max(gL, gT) === 2 ? 2 : 1, gap:1, t:`<b>Vorbereitung auf die Eventdauer:</b> ${gL ? `Längste Fahrt ${hm2(L)} von empfohlenen ${hm2(Ls)} Std.` : `Längste Fahrt ${hm2(L)} Std., das passt.`}${gT ? ` Stärkste Woche etwa ${Math.round(Math.max(st.wkT, st.weT))}, Eventtag etwa ${evT} Belastungspunkte (TSS).` : ''} Das ist ein Hinweis zur Vorbereitung, kein Verletzungsrisiko.`,
          acts:[old && old.act, we && !p.wkBlk && blkWorks(p) ? ['wkBlk', 1, '2–3 lange Wochenend-Blöcke einplanen'] : null, short ? ['evShort', short.id, `Kürzere Strecke: ${short.v || short.km + ' km'}`] : null].filter(Boolean),
          hint:zu ? '' : 'Wochenend-Block: Samstag lang (mindestens 3 Std.), Sonntag 2 bis 2:30 Std. ruhig, einmal pro Belastungsblock, höchstens 3, nicht in Entlastungs- und Taperwochen. Blockwochen sind bis zu ein Viertel länger als deine übliche Wochenzeit.'});
      }
    }
    if (verdict && verdict !== 'ok') {
      const tP = x => evTime(p, ftpProj(p, x, weeks).mid * lm, null, dr0), hMax = Math.min(rec[1] * ratio, Math.max(h * 1.5, rec[0] * ratio)), L = pen > 0 || st.maxL < lRec - 15 ? lRec : 0;
      let hb = null; for (let x = Math.ceil(h * 2) / 2 + .5; x <= hMax; x += .5) { const t = tP(x); if (t && t <= tgt) { hb = x; break; } }
      const tM = hb ? null : tP(hMax); if (tM && tM <= tgt) hb = hMax; /* Obergrenze liegt nicht immer auf dem halben Stundenraster */
      const hu = hb || hMax, tb = tP(hu), b = !zu && tb && t0.t && tb < t0.t - 4 ? boost(hu, L, hb ? 'Plan so anpassen, dass das Ziel erreichbar wird' : 'Plan bestmöglich verbessern') : null;
      const tx = b ? ` <b>${hb ? 'Erreichbar' : 'Bestmöglich'} mit Anpassung:</b> etwa ${hm2(tb)} Std. erwartet, wenn du ${hStd(+b[1].split('|')[0])} Std. pro Woche zur Verfügung hast${L ? ' und der Long Ride Vorrang bekommt' : ''}.${L && +b[1].split('|')[0] > hAv(p) + .1 && t0.t - tb > Math.max(0, ...sc.slice(1).filter(x => x.t && x.l !== 'Alles kombiniert').map(x => t0.t - x.t)) /* sonst wirkt es neben den gerundeten Balken widersprüchlich */ ? ` Beides zusammen bringt etwa ${Math.round(t0.t - tb)} Min.` : ''} Schrittweise steigern.` : '', txW = b ? `Wegen Aufbau- und Entlastungswochen trainierst du davon im Schnitt etwa ${hStd(hu)} Std.` : '';
      if (b) notes.forEach(n => { if (n.acts && n.acts[0] && n.acts[0][0] === 'boost') n.acts = []; });
      const tI = !zu && intOk(p, tev) && !p.intF ? evTime(p, ftpProj({...p, intF:true}, h, weeks).mid * (1 - pen) * lm, null, dr0) : null, aI = tI && t0.t && tI < t0.t - 1 ? ['intF', 1, `Intensität statt Umfang: gleiche Zeit, erwartet etwa ${hm2(tI)} Std.`, b ? 0 : 1] : null;
      const lvT = levKeys(p).filter(k => !(p.lev && p.lev[k]) && LEV[k].a(tev) > 0).length ? ' Prüfe auch die Renntag-Hebel weiter unten.' : '';
      const lgT = !zu && tev > 180 && !(p.lev && Object.keys(p.lev).every(k => p.lev[k])) ? 'Bei mehr als 3 Std. Renndauer kommt die Ausdauer vor allem aus langen Fahrten, darum hilft hier der Long Ride mehr als zusätzliche Intervalle.' : '';
      /* „Knapp“ mit nötiger FTP über der Spanne: auch ein gut laufendes Training reicht rechnerisch nicht */
      const ueber = verdict === 'mid' && egNeed(p, tgt, tev, pen, dr0) > base.hi, nm = [leicht ? 'Gewicht' : '', sc.some(x => x.l === 'Mehr Windschatten') ? 'Windschatten' : ''].filter(Boolean);
      notes.unshift({lv:verdict === 'high' ? 2 : 1, t:`Zielzeit ${hm2(pcTgt(p))} Std.: ${ueber ? 'ambitioniert, aber nicht ausgeschlossen' : verdict === 'mid' ? nah ? 'in Reichweite' : 'in Reichweite, wenn das Training gut läuft' : 'mit dem aktuellen Plan noch nicht ganz drin'}. Aktuell zeichnen sich etwa ${t0.t ? hm2(t0.t) : '–'} Std.${tx}${!zu && !b && sc.slice(1).some(x => x.t && x.t <= tgt) ? ' Mit den Maßnahmen unten wird sie realistischer.' : ''}${lvT}`, w:[txW, lgT].filter(Boolean).join(' '),
        acts:[b, aI, t0.t ? ['target', hm2(Math.ceil(t0.t / 5) * 5), `${b || aI ? 'Stattdessen ' : ''}Zielzeit auf ${hm2(Math.ceil(t0.t / 5) * 5)} setzen (passt zum aktuellen Plan)`] : null].filter(Boolean),
        hint:b ? 'Mehr Umfang nur übernehmen, wenn du die Zeit im Alltag wirklich hast.' + (nm.length > 1 ? ' Gewicht und Windschatten aus dem Ausblick sind keine Planänderungen und werden nicht übernommen.' : nm.length ? ` ${nm[0]} aus dem Ausblick ist keine Planänderung und wird nicht übernommen.` : '') : ''});
    }
    if (tgt && t0.t && verdict && verdict !== 'ok' && ackOn(p)) {
      const i = notes.findIndex(n => n.t.startsWith(`Zielzeit ${hm2(pcTgt(p))} Std.:`)), need = egNeed(p, tgt, tev, pen, dr0); /* F80: gleiche Zahl wie auf Event-Karte und Event-Seite */
      const an = {lv:1, t:`<b>Dein Ziel, deine Entscheidung:</b> Du hältst an ${hm2(pcTgt(p))} Std. fest. Mit diesem Plan erwartet die App etwa ${hm2(t0.t)} Std.${need && !noPwr() ? ` Für dein Ziel brauchst du am Eventtag etwa ${need} W FTP, erwartet sind etwa ${b0.mid} W.` : ''} Was das für dich bedeutet: Pacing-Plan und Verpflegung richten sich nach deiner Zielzeit. Fährst du dieses Tempo von Anfang an, kann die zweite Hälfte sehr hart werden. Entscheide unterwegs nach Gefühl und Watt, ob du es hältst.`, acts:[['ack', 0, 'Optionen wieder ansehen']]};
      if (i >= 0) notes[i] = an; else notes.unshift(an);
    }
    if (tgt && t0.t && tgt > (rg ? rg.hi : t0.t) * 1.05) {
      let xl = null; for (let x = 1.5; x < h; x += .25) { const t = evTime(p, ftpProj(p, x, weeks).mid * (1 - pen) * lm, null, dr0); if (t && t <= tgt * .97) { xl = x; break; } }
      const Hl = xl ? Math.max(toH(xl), rec[0]) : null, less = Hl && Hl < hAv(p) - .4, tE = hm2(Math.ceil(t0.t / 5) * 5); relaxed = true;
      notes.unshift({lv:0, t:`<b>Dein Ziel hat Puffer:</b> ${hm2(pcTgt(p))} Std. ist entspannter als die etwa ${hm2(t0.t)} Std., die dein Plan erwarten lässt. Das ist völlig in Ordnung, du entscheidest. Was das bedeutet: Dein Training bleibt auf dein Leistungspotenzial ausgelegt, du kommst also voraussichtlich früher ins Ziel. Pacing-Plan und Verpflegung richten sich nach deiner Zielzeit: ruhiger fahren und für eine längere Fahrzeit verpflegen.${less ? ` Für dein Ziel würden auch etwa ${hStd(Hl)} statt ${hStd(hAv(p))} Std. pro Woche reichen. Weniger empfiehlt die App für ein Event dieser Dauer nicht, damit du die Strecke gut durchstehst.` : ''}`,
        acts:[less ? ['setH', Hl, `Weniger trainieren: ${hStd(Hl)} statt ${hStd(hAv(p))} Std. pro Woche`] : null, nah ? null : ['target', tE, `Ehrgeiziger: Zielzeit ${tE} (passt zum aktuellen Plan)`]].filter(Boolean)});
    }
    gap = tgt;
  } else {
    const p2 = ftpProj(p, h + 2 * ratio, weeks), p4 = ftpProj(p, h, weeks + 6);
    sc.push({l:'Dein Plan', eff:`${hStd(hAv(p))} Std. pro Woche verfügbar${p.intF ? ', mehr Intensität' : ''}`, ftp:base}, ...(zu ? [] : [{l:'Mehr Umfang', eff:'+2 Std. pro Woche', ftp:p2}]), {l:'Mehr Zeit', eff:'Zieltermin 6 Wochen später', ftp:p4});
    if (!zu && intOk(p, 0) && !p.intF) sc.push({l:'Mehr Intensität', eff:'2 bis 3 harte Einheiten, gleiche Wochenzeit', ftp:ftpProj({...p, intF:true}, h, weeks)});
    if (p.goal === 'ftp') {
      verdict = base.mid >= p.ftpTarget ? 'ok' : base.hi >= p.ftpTarget ? 'mid' : 'high';
      let hn = null; if (!zu) for (let x = h; x <= Math.min((rec[1] + 2) * ratio, Math.max(h * 1.6, rec[1] * ratio)); x += .25) if (ftpProj(p, x, weeks).mid >= p.ftpTarget) { hn = x; break; }
      if (verdict !== 'ok') notes.unshift({lv:verdict === 'high' ? 2 : 1, t:`Ziel-FTP ${p.ftpTarget} W: ${verdict === 'mid' ? nah ? 'in Reichweite' : 'in Reichweite, wenn das Training gut läuft' : 'mit dem aktuellen Plan noch nicht ganz drin'}. Aktuell zeichnen sich ${b0 !== base ? `etwa ${b0.mid}` : `${base.lo} bis ${base.hi}`} W.${hn ? ` Mit etwa ${hStd(toH(hn))} Std. pro Woche verfügbarer Zeit wird es realistisch.` : aus && !nah ? '' : ' Für diesen Sprung ist die Zeit bis zum Termin kurz. Ein Zwischenziel bringt dich trotzdem klar voran.'}${!hn && p4.mid >= p.ftpTarget ? ' Mit 6 Wochen mehr Zeit wird es realistisch.' : ''}`,
        acts:[!zu && intOk(p, 0) && !p.intF && ftpProj({...p, intF:true}, h, weeks).mid > base.mid ? ['intF', 1, `Intensität statt Umfang: gleiche Zeit, erwartet etwa ${ftpProj({...p, intF:true}, h, weeks).mid} W`, hn ? 0 : 1] : null, hn ? (notes.forEach(n => { if (n.acts && n.acts[0] && n.acts[0][0] === 'boost') n.acts = []; }), boost(hn, 0, 'Plan so anpassen, dass das Ziel erreichbar wird')) : null, p4.mid >= p.ftpTarget || (!hn && p4.mid > base.mid) ? ['endDate', addD(p.endDate, 42), `Zieltermin um 6 Wochen verschieben (${fmt(addD(p.endDate, 42))})`, hn ? 0 : 1] : null, ['ftpTarget', b0.mid, `${hn ? 'Stattdessen ' : ''}Ziel auf ${b0.mid} W setzen`]].filter(Boolean),
        hint:hn ? 'Mehr Umfang nur übernehmen, wenn du die Zeit im Alltag wirklich hast.' : ''});
      if (verdict !== 'ok' && ackOn(p)) { const i = notes.findIndex(n => n.t.startsWith(`Ziel-FTP ${p.ftpTarget} W:`)), an = {lv:1, t:`<b>Dein Ziel, deine Entscheidung:</b> Du hältst an ${p.ftpTarget} W fest. Erwartet sind etwa ${b0.mid} W${b0 !== base ? '' : ` (${base.lo} bis ${base.hi} W)`}. Was das für dich bedeutet: Deine Trainingsbereiche richten sich weiter nach deinem aktuellen FTP, der Plan wird dadurch nicht härter. Und jedes Watt mehr ist ein Fortschritt, auch wenn es am Ende nicht ganz ${p.ftpTarget} W werden.`, acts:[['ack', 0, 'Optionen wieder ansehen']]}; if (i >= 0) notes[i] = an; else notes.unshift(an); }
      if (p.ftpTarget > 0 && p.ftpTarget < base.lo) {
        let xl = null; for (let x = 1.5; x < h; x += .25) if (ftpProj(p, x, weeks).mid >= p.ftpTarget * 1.02) { xl = x; break; }
        const Hl = xl ? Math.max(toH(xl), rec[0] * .75) : null, less = Hl && Hl < hAv(p) - .4; relaxed = true;
        notes.unshift({lv:0, t:`<b>Dein Ziel hat Puffer:</b> ${p.ftpTarget} W liegen unter den etwa ${base.mid} W, die dein Plan erwarten lässt. Das ist völlig in Ordnung, du entscheidest. Was das bedeutet: Der Plan trainiert weiter auf dein Potenzial, du wirst dein Ziel voraussichtlich übertreffen.${less ? ` Für dein Ziel würden auch etwa ${hStd(Hl)} statt ${hStd(hAv(p))} Std. pro Woche reichen.` : ''}`,
          acts:[less ? ['setH', Hl, `Weniger trainieren: ${hStd(Hl)} statt ${hStd(hAv(p))} Std. pro Woche`] : null, nah ? null : ['ftpTarget', base.mid, `Ehrgeiziger: Ziel-FTP ${base.mid} W (passt zum aktuellen Plan)`]].filter(Boolean)});
      }
    }
  }
  /* Paket C, Punkt 1: geschätzte Startwerte offen nennen */
  { const fE = hkEst(p) && !noPwr(), kE = hkKgEst(p) && p.goal === 'event', tw = fE && p.test0 ? t0W(p) : 0;
    if (fE || kE) notes.push({lv:0, hk:1, t:`<b>Prognose mit Schätzwerten:</b> ${fE ? `Dein FTP (${p.ftp} W) ist geschätzt.` : ''}${fE && kE ? ' ' : ''}${kE ? `Dein Gewicht (${f1(kgOf(p))} kg) ist ein Standardwert.` : ''} ${nah && fE ? '' : tw && tw >= cw ? `Nach deinem Fitnesstest in Woche ${tw} wird die Prognose genauer.` : fE && kE ? 'Mit einem Fitness-Check und deinem Gewicht wird die Prognose genauer.' : fE ? 'Mit einem Fitness-Check wird die Prognose genauer.' : 'Mit deinem Gewicht wird die Prognose genauer.'}`}); }
  let levs = [];
  if (p.goal === 'event' && sc[0] && sc[0].t) { const lm0 = levMult(p, tev), pf = base.mid * (1 - pen), dr = egDraft(p); /* F80: Windschatten wie in der Prognose */
    levs = levKeys(p).filter(k => LEV[k].a(tev) > 0).map(k => { const on = !!(p.lev && p.lev[k]), f = 1 + LEV[k].a(tev) / 100, pp = {...p, _prec:1}, a = evTime(pp, pf * (on ? lm0 / f : lm0), null, dr), b2 = evTime(pp, pf * (on ? lm0 : lm0 * f), null, dr); return {k, on, sv:a && b2 ? Math.max(0, a - b2) : 0, pct:LEV[k].a(tev)}; }); }
  return {st, h, weeks, rec, lRec, pen, base, aus, leer, notes, sc, verdict, tev, pr, levs, intOn:!!p.intF && intOk(p, tev), relaxed, rg, lmt, gapC, prog:p.goal === 'event' && !pcTgt(p) && !!(sc[0] && sc[0].t), noDist:p.goal === 'event' && !(sc[0] && sc[0].t), ack:!!verdict && verdict !== 'ok' && ackOn(p)};
}
/* Zusätzliche Zeit auf die Tage verteilen: zuerst Long-Ride-Tag, dann Wochenende, dann Wochentage (mit Obergrenzen) */
function boostDays(p, H, L){
  const a = [...(p.dayMin || [])], idx = [0, 1, 2, 3, 4, 5, 6].filter(i => p.avail[i]); if (!idx.length) return a;
  const ld = p.avail[p.longDay] ? p.longDay : idx[idx.length - 1], lim = i => i === ld ? 420 : i >= 5 ? 240 : 150;
  if (L && (a[ld] || 0) < L) a[ld] = Math.ceil(L / 15) * 15;
  let left = Math.round(H * 60) - idx.reduce((q, i) => q + (a[i] || 0), 0);
  const order = [ld, ...idx.filter(i => i !== ld).sort((x, y) => (y >= 5) - (x >= 5) || (a[x] || 0) - (a[y] || 0))];
  while (left >= 15) { let any = false; for (const i of order) { if (left < 15) break; if ((a[i] || 0) + 15 > lim(i)) continue; a[i] = (a[i] || 0) + 15; left -= 15; any = true; } if (!any) break; }
  return a;
}
function chOf(t, kind, val){ return tbScale(t, chOf0(t, kind, val)); }
function chOf0(t, kind, val){
  const ch = {};
  if (kind === 'hours') ch.hours = val;
  if (kind === 'longPri') ch.longPri = true;
  if (kind === 'longDay') { const a = [...(t.dayMin || [60, 60, 60, 60, 60, 180, 240])]; a[t.longDay] = Math.max(a[t.longDay] || 0, val); ch.dayMin = a; ch.longPri = true; }
  if (kind === 'target') { ch.targetTime = val; ch.tgtMan = true; }
  if (kind === 'boost') { const [H, L] = String(val).split('|').map(Number); ch.longPri = true; if (t.perDay) { ch.dayMin = boostDays(t, H, L); ch.hours = dsum({...t, dayMin:ch.dayMin}) / 60; } else ch.hours = H; }
  if (kind === 'endDate') ch.endDate = val;
  if (kind === 'intF') ch.intF = !!val;
  if (kind === 'lev') ch.lev = {...(t.lev || {}), [val]:!(t.lev && t.lev[val])};
  if (kind === 'ftpTarget') ch.ftpTarget = val;
  if (kind === 'ftpTarget' || kind === 'target') ch.ftpTargetManual = true;
  if (kind === 'subDel') ch.subs = (t.subs || []).filter(x => x.id !== val);
  if (kind === 'subC') ch.subs = (t.subs || []).map(x => x.id === val ? {...x, prio:'C'} : x);
  if (kind === 'levOn') ch.lev = {...(t.lev || {}), [val]:true};
  if (kind === 'wkBlk') ch.wkBlk = !t.wkBlk;
  if (kind === 'evShort') { const e = EVS.find(x => x.id === val); if (e) Object.assign(ch, {evId:e.id, eventName:e.n + (e.v ? ' ' + e.v : ''), dist:e.km, hm:e.hm || 0, course:undefined, noBuiltin:false, targetTime:'', tgtMan:false}); }
  if (kind === 'ack') ch.tgtAck = val ? tgtSig(t) : null;
  if (kind === 'setH') { const H = +val; if (t.perDay) { const f = H * 60 / Math.max(1, dsum(t)); ch.dayMin = t.dayMin.map((m, i) => t.avail[i] ? Math.max(30, Math.round(m * f / 15) * 15) : m); ch.hours = dsum({...t, dayMin:ch.dayMin}) / 60; } else ch.hours = H; }
  return ch;
}
function applyChk(kind, val, mode){
  if (kind === 'editEv') { edit(); scrollTop0(); return; }
  const t = mode === 'dash' ? S.p : S.d, ch = chOf(t, kind, val);
  /* Paket C: Wochenend-Blöcke in einem laufenden Plan erst ab der Folgewoche; vor jeder Übernahme ein Schnappschuss */
  if (kind === 'wkBlk' && ch.wkBlk) ch.wkBlkFrom = mode === 'dash' ? (S.wk || 1) + 1 : (t.start && hasStarted(t) ? curWeek(t) + 1 : 1); /* auch beim Bearbeiten eines laufenden Plans erst ab der Folgewoche */
  if (mode === 'dash' && Object.keys(ch).some(k => JSON.stringify(t[k]) !== JSON.stringify(ch[k]))) { try { bkPre('Vor dem Übernehmen aus dem Plan-Check'); } catch (e) { elog(e); } } /* nur bei echter Änderung */
  Object.assign(S.d, ch);
  if (mode === 'dash') { Object.assign(S.p, JSON.parse(JSON.stringify(ch))); if (S.p.perDay) S.p.hours = Math.max(.5, dsum(S.p) / 60); S.blocked = {}; S.plan = keepT(genWeek(S.p, S.wk)); ppJaPruef(); /* F90 */ analyze(); note('Plan-Check übernommen', 'Der Plan wurde mit der Empfehlung aus dem Plan-Check neu berechnet.', -2); }
  save(); render();
}
/* ---------- Zielabweichung: alle Optionen, klare Empfehlung, Entscheidung beim Nutzer (Pop-up) ---------- */
let goalOpen = null, goalCache = null, goalMsg = '';
function simP(p, acts){ const q = JSON.parse(JSON.stringify(p)); acts.forEach(([k, v]) => { Object.assign(q, chOf(q, k, v)); if (q.perDay) q.hours = Math.max(.5, dsum(q) / 60); }); return q; }
function actTxt(p, [k, v]){
  if (k === 'boost') { const H = +String(v).split('|')[0], L = +String(v).split('|')[1]; if (p.perDay) { const dm = boostDays(p, H, L), nh = dsum({...p, dayMin:dm}) / 60; return `${hStd(nh)} statt ${hStd(hAv(p))} Std. pro Woche (${SD.map((x, i) => p.avail[i] && dm[i] > (p.dayMin[i] || 0) ? x + ' +' + (dm[i] - (p.dayMin[i] || 0)) : null).filter(Boolean).join(', ')} Min.)`; } return `${hStd(H)} statt ${hStd(hAv(p))} Std. pro Woche verfügbar`; }
  if (k === 'setH') return `${hStd(+v)} statt ${hStd(hAv(p))} Std. pro Woche`;
  return {intF:'2 bis 3 harte Einheiten pro Woche bei gleicher Wochenzeit', levOn:LEV[v] ? LEV[v].n + (psNah(p) ? '' : ' (wird im Training geübt)') : '', longPri:'Long Ride bekommt Vorrang', longDay:`${DAYS[p.longDay]} auf ${mm(v)} für den Long Ride`, endDate:`Zieltermin auf ${fmt(v)} verschieben`, target:`Zielzeit auf ${v} Std. setzen`, ftpTarget:`Ziel-FTP auf ${v} W setzen`}[k] || '';
}
function goalOpts(p, live){
  const c0 = planCheck(p, live); if (!c0.verdict || c0.verdict === 'ok') return null;
  const ev = p.goal === 'event', tev = c0.tev, tgt = ev ? pcTgt(p) : +p.ftpTarget;
  const res = q => { const c = psC0(q, planCheck(q, live), live); return {t:ev ? c.sc[0].t : null, ftp:c.base.mid}; }, ok = r => ev ? !!(r.t && r.t <= tgt) : r.ftp >= tgt, r0 = res(p);
  const levA = ev ? levKeys(p).filter(k => !(p.lev && p.lev[k]) && LEV[k].a(tev) > 0).map(k => ['levOn', k]) : [], nah = psNah(p), zu = nah || !!c0.aus, intA = !zu && intOk(p, tev) && !p.intF ? [['intF', 1]] : []; /* F81: ab 14 Tagen vorher und nach einem Ausfall nur Hebel, Termin und Zwischenziel */
  const longNeed = !zu && c0.st.maxL < c0.lRec - 15 && !p.longPri, longA = longNeed ? (p.perDay && (p.dayMin[p.longDay] || 0) < c0.lRec ? [['longDay', c0.lRec]] : [['longPri', 1]]) : [];
  const ratio = hAv(p) > 0 && c0.h > 0 ? Math.min(1, c0.h / hAv(p)) : .85, hCap = Math.min(c0.rec[1] * ratio, Math.max(c0.h * 1.5, c0.rec[0] * ratio));
  const quick = (q, x) => ev ? evTime(q, ftpProj(q, x, c0.weeks).mid * levMult(q, tev), null, egDraft(q)) : ftpProj(q, x, c0.weeks).mid;
  const volFor = pre => { if (zu) return null; const q = simP(p, pre); let hit = null; for (let x = Math.ceil(c0.h * 2) / 2 + .5; x <= hCap + 1e-9; x += .5) { const r = quick(q, x); if (ev ? r && r <= tgt : r >= tgt) { hit = x; break; } } const x = hit || hCap; if (x <= c0.h + .25) return null; return [['boost', Math.min(20, Math.ceil(x / ratio * 2) / 2) + '|' + (longNeed ? c0.lRec : 0)]]; };
  const O = [], add = (id, title, acts, why, base) => { if (!acts.length || O.some(o => JSON.stringify(o.acts) === JSON.stringify(acts))) return; const q = simP(p, acts), r = res(q), dh = Math.max(0, hAv(q) - hAv(p)); O.push({id, title, acts, why, r, ok:ok(r), dh, cost:base + dh * 10 + (acts.some(a => a[0] === 'intF') ? 3 : 0) + acts.filter(a => a[0] === 'levOn').length + (longA.length && acts.some(a => a[0] === longA[0][0]) ? 1 : 0), tgtNew:(acts.find(a => a[0] === 'target' || a[0] === 'ftpTarget') || [])[1]}); };
  add('lev', 'Renntag-Hebel nutzen', levA, 'Kostet keine zusätzliche Trainingszeit. ' + (kofJung(p) ? 'Verpflegung und Pacing sind gut untersucht, die App rechnet mit vorsichtigen Mittelwerten.' : 'Verpflegung, Pacing und Koffein sind gut untersucht, die App rechnet mit vorsichtigen Mittelwerten. Koffein nur, wenn du es gut verträgst.'), 0);
  add('int', 'Intensität statt Umfang', intA, `Bei ${ev ? 'Events bis etwa 3 Std.' : 'FTP-Zielen'} ersetzen gezielte Intervalle fehlenden Umfang zu einem großen Teil. Die Wochenzeit bleibt gleich, die Wochen werden aber anstrengender. Mehr als 3 harte Einheiten pro Woche plant die App bewusst nicht, damit genug Erholung bleibt. Gut schlafen und genug essen macht den Unterschied.`, 0);
  add('long', 'Long Ride priorisieren', longA, 'Bei langen Events entscheidet die Ermüdungsresistenz, also wie viel Leistung nach Stunden noch da ist. Sie entsteht vor allem durch lange Fahrten. Die Zeit verlagert sich dafür aufs Wochenende.', 0);
  const v1 = volFor(longA); if (v1) add('vol', 'Mehr Trainingszeit', [...longA, ...v1], 'Mehr Umfang ist der verlässlichste Weg zu mehr Ausdauerleistung. Er hilft aber nur, wenn du die Zeit über Wochen wirklich hast. Am meisten bringt der Umfang, den du über Wochen entspannt durchhältst.', 0);
  if (!nah && !ev && p.endDate) add('time', 'Mehr Zeit bis zum Ziel', [['endDate', addD(p.endDate, 42)]], 'Mehr Wochen bedeuten mehr Anpassung bei gleichem Aufwand pro Woche. Gut, wenn der Termin nicht feststeht.', 6);
  const free = [...levA, ...intA, ...longA]; let combo = free.slice(); if (free.length && !ok(res(simP(p, free)))) { const v2 = volFor(free); if (v2) combo = [...free, ...v2]; }
  if (combo.length > 1) add('combo', 'Kombination', combo, 'Verbindet die Maßnahmen, die ohne oder mit wenig Mehraufwand wirken, und ergänzt nur so viel Trainingszeit wie nötig.', 0);
  const tgtA = r => ev ? ['target', hm2(Math.ceil(r.t / 5) * 5)] : ['ftpTarget', r.ftp];
  if (free.length) { const r = res(simP(p, free)); if (!ok(r) && (!ev || r.t)) add('tgt2', 'Zwischenziel mit allen Hebeln', [...free, tgtA(r)], 'Nimmt alles mit, was ohne zusätzliche Trainingszeit wirkt, und setzt ein Zwischenziel, das du sicher erreichst. Dein großes Ziel bleibt das nächste Kapitel.', 40); }
  if (!ev || r0.t) add('tgt', 'Zwischenziel setzen', [tgtA(r0)], 'Der Plan bleibt, wie er ist. Ein Ziel in Reichweite hält die Motivation hoch, und alles darüber ist Bonus.', 50);
  const reach = O.filter(o => o.ok && o.dh <= 3).sort((a, b) => a.cost - b.cost), rec = reach[0] || O.find(o => o.id === 'tgt2') || O.find(o => o.id === 'tgt') || O[0];
  const why = !rec ? '' : nah ? `Kurz vor dem Termin zählt Erholung, nicht mehr Training. ${rec.ok && rec.id === 'lev' ? 'Mit den Renntag-Hebeln ist dein Ziel trotzdem erreichbar.' : 'Darum empfiehlt die App ein Zwischenziel, das du sicher erreichst.'}` : c0.aus && !rec.ok ? psSpaeterT(c0.aus) + ' Darum empfiehlt die App ein Zwischenziel, das du sicher erreichst.' : rec.ok ? (c0.aus ? psSpaeterT(c0.aus) + ' ' : '') + `Sie erreicht dein Ziel mit dem geringsten Mehraufwand${rec.dh > 0 ? ` (${hStd(rec.dh)} Std. mehr pro Woche)` : ', ohne zusätzliche Trainingszeit'}.${ev && tev > 180 ? ' Bei einem langen Event zählen Ausdauer über Stunden und ein gut geplanter Renntag mehr als zusätzliche Intervalle.' : ev ? ' Bei einem Event dieser Dauer wirken Intensität und Renntag-Hebel besonders gut.' : ''}`
    : `Dein Ziel ist ein großer Schritt. Mit einem Mehraufwand, der neben Beruf und Alltag gut machbar ist (höchstens 3 Std. mehr pro Woche), reicht es bis zum Termin noch nicht ganz${O.some(o => o.ok) ? '. Mit deutlich mehr Trainingszeit ginge es, das würde dich aber eher überfordern als schneller machen' : ''}. Darum empfiehlt die App, alles mitzunehmen, was ohne Mehraufwand wirkt, und ein Zwischenziel zu setzen, das du sicher erreichst. Jeder Schritt dorthin macht dich stärker für dein großes Ziel.`;
  return {ev, tgt, r0, O, rec, why, tev};
}
function openGoal(mode){ const p = mode === 'dash' ? S.p : mkPrev(S.d); try { goalCache = goalOpts(p, mode === 'dash'); } catch (e) { elog(e); goalCache = null; } goalOpen = goalCache ? mode : null; goalMsg = ''; render(); }
const goalKey = p => JSON.stringify([p.goal, p.targetTime, p.ftpTarget, p.hours, p.tb && p.tb.on ? p.tb : 0, p.eventDate, p.endDate, p.lev, p.intF, p.longPri]);
function keepGoal(){ const t = goalOpen === 'dash' ? S.p : S.d, sg = tgtSig(t); S.d.tgtAck = sg; if (goalOpen === 'dash' && S.p) { S.p.tgtAck = sg; S.goalSeen = goalKey(S.p); } goalMsg = 'Dein Ziel bleibt, wie du es gewählt hast. Im Plan-Check siehst du, was das bedeutet.'; goalOpen = null; goalCache = null; save(); render(); }
function closeGoal(){ if (goalOpen === 'dash' && S.p) S.goalSeen = goalKey(S.p); goalOpen = null; goalCache = null; save(); render(); }
function pickGoal(i){
  const g = goalCache, o = g && g.O[i], mode = goalOpen; if (!o) return;
  const t = mode === 'dash' ? S.p : S.d;
  o.acts.forEach(([k, v]) => { const ch = chOf(t, k, v); Object.assign(S.d, ch); if (mode === 'dash') Object.assign(S.p, JSON.parse(JSON.stringify(ch))); });
  if (mode === 'dash') { if (S.p.perDay) S.p.hours = Math.max(.5, dsum(S.p) / 60); S.blocked = {}; S.plan = keepT(genWeek(S.p, S.wk)); ppJaPruef(); /* F90 */ analyze(); note('Option übernommen: ' + o.title, o.acts.map(a => actTxt(t, a)).filter(Boolean).join(', ') + '.', -2); S.goalSeen = goalKey(S.p); }
  goalMsg = `Übernommen: ${o.title}. ${g.ev ? `Erwartet jetzt etwa ${o.r.t ? hm2(o.r.t) : '–'} Std.` : `Erwartete FTP jetzt etwa ${o.r.ftp} W.`}`;
  goalOpen = null; goalCache = null; save(); render();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && goalOpen) closeGoal(); });
function goalModal(){
  const g = goalCache; if (!goalOpen || !g) return '';
  const res = (o) => { const r = o.r, nt = o.tgtNew; if (g.ev) { if (!r.t) return 'nicht berechenbar'; const tg = nt ? tMin(nt) : g.tgt, d = r.t - tg; return `Erwartet etwa <b>${hm2(r.t)} Std.</b> ${nt ? `<span style="color:var(--ok)">✓ neues Ziel ${nt} Std.</span>` : d <= 0 ? '<span style="color:var(--ok)">✓ Ziel erreichbar</span>' : `<span style="color:#9a6a00">noch ${hm2(d)} bis zum Ziel</span>`}`; }
    return `Erwartet etwa <b>${r.ftp} W</b> ${nt ? `<span style="color:var(--ok)">✓ neues Ziel ${nt} W</span>` : r.ftp >= g.tgt ? '<span style="color:var(--ok)">✓ Ziel erreichbar</span>' : `<span style="color:#9a6a00">noch ${g.tgt - r.ftp} W bis zum Ziel</span>`}`; };
  const eff = o => o.dh > 0 ? `+${hStd(o.dh)} Std. pro Woche` : o.acts.some(a => a[0] === 'endDate') ? 'gleicher Aufwand, späterer Termin' : o.acts.some(a => a[0] === 'intF') ? 'keine Zusatzzeit, härtere Wochen' : o.acts.some(a => a[0] === 'target' || a[0] === 'ftpTarget') && o.acts.length === 1 ? 'kein Mehraufwand' : 'keine zusätzliche Trainingszeit';
  const p = goalOpen === 'dash' ? S.p : S.d, i0 = g.O.indexOf(g.rec);
  const card = (o, i, main) => `<div class="${esc(main ? 'mt-3 p-4' : 'p-3')}" style="border:${esc(main ? '2px solid var(--ice)' : '1px solid var(--line)')};background:${esc(main ? '#e6f7f6' : '#fff')}">
      ${main ? '<p class="eyebrow" style="color:var(--teal)">Empfehlung der App</p>' : ''}<p class="hd ${esc(main ? 'text-2xl' : 'text-lg')} font-semibold leading-tight">${esc(o.title)}</p>
      <p class="mt-1 text-sm">${res(o)}</p><p class="text-xs" style="color:var(--mute)">${eff(o)}</p>
      <ul class="mt-2 list-disc space-y-0.5 pl-5 text-sm">${o.acts.map(a => actTxt(p, a)).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${main ? `<p class="mt-2 text-sm"><b>Warum:</b> ${g.why}</p><p class="mt-1 text-sm" style="color:var(--mute)">${o.why}</p>` : `<details class="mt-1 text-sm" style="color:var(--mute)"><summary class="cursor-pointer">Einordnung</summary><p class="mt-1">${o.why}</p></details>`}
      <button class="${esc(main ? 'btn' : 'ghost !py-1.5 text-sm')} mt-3" onclick="pickGoal(${ja(i)})">${main ? 'Empfehlung übernehmen' : 'Diese Option wählen'}</button></div>`;
  return `<div class="exov" onclick="if(event.target===this)closeGoal()" role="dialog" aria-modal="true" aria-label="Ziel wieder erreichbar machen"><div class="exbox">
    <div class="flex items-start gap-3"><h3 class="hd flex-1 text-2xl font-semibold">Ziel wieder erreichbar machen</h3><button class="ghost !px-3 !py-1.5" onclick="closeGoal()" aria-label="Schließen" style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center">${icX()}</button></div>
    <p class="mt-1 text-sm">${g.ev ? `Dein Ziel: <b>${hm2(pcTgt(p))} Std.</b> Erwartet mit dem aktuellen Plan: <b>${g.r0.t ? hm2(g.r0.t) : '–'} Std.</b>` : `Dein Ziel: <b>${g.tgt} W</b>. Erwartet mit dem aktuellen Plan: <b>${g.r0.ftp} W</b>.`}</p>
    ${g.rec ? card(g.rec, i0, true) : ''}
    ${psErst(p)}${g.O.length > 1 ? '<p class="mt-4 font-semibold">Weitere Optionen</p>' : ''}<div class="mt-2 space-y-2">${g.O.map((o, i) => i === i0 ? '' : card(o, i, false)).join('')}</div>
    <div class="mt-4"><button class="ghost lbl w-full" onclick="keepGoal()">Mein Ziel beibehalten</button><p class="mt-2 text-xs" style="color:var(--mute)">Du entscheidest. Behältst du dein Ziel, zeigt dir die App im Plan-Check, was das bedeutet, und erinnert dich nicht mehr. Jede Option lässt sich später wieder ändern. Prognosen sind Schätzungen mit etwa ±10 % Unsicherheit.</p></div></div></div>`;
}
function levHtml(c, mode){
  if (!c.levs || !c.levs.length) return '';
  const tot = c.levs.filter(x => !x.on).reduce((q, x) => q + x.sv, 0);
  return `<p class="mt-4 font-semibold">Renntag-Hebel: schneller ohne mehr Training</p><p class="mt-1 text-sm" style="color:var(--mute)">${tot >= 2 ? `Zusammen etwa <b>${Math.round(tot)} Min.</b> schneller, wenn du alle offenen Hebel übernimmst.` : 'Übernommene Hebel sind in der erwarteten Zielzeit schon eingerechnet.'}</p>
    <ul class="mt-2 space-y-2">${c.levs.map(x => `<li class="flex items-start gap-3 p-3" style="background:${esc(x.on ? '#e3f6f0' : 'var(--tint)')};border:1px solid ${esc(x.on ? '#0a8f6a' : 'var(--line)')}"><span style="color:var(--teal);margin-top:2px">${fic(LEV[x.k].ic, 22)}</span><span class="min-w-0 flex-1 text-sm"><b>${LEV[x.k].n}</b>${x.sv >= 1 ? ` <span style="color:var(--ok)">${x.on ? 'eingerechnet: ' : ''}etwa ${Math.round(x.sv)} Min.</span>` : ''}<br><span style="color:var(--mute)">${psLev(mode === 'dash' ? S.p : S.d, x.k)}.${x.k === 'caf' ? kofErw(mode === 'dash' ? S.p : S.d) : ''} Annahme: +${f1(x.pct)} % Dauerleistung.</span><br><button class="${esc(x.on ? 'ghost' : 'btn !w-auto')} lbl mt-2 !py-1.5" onclick="applyChk('lev', '${ja(x.k)}', '${ja(mode)}')">${x.on ? '✓ Im Plan · zurücknehmen' : 'In den Plan übernehmen'}</button></span></li>`).join('')}</ul>
    <details class="mt-2 text-xs" style="color:var(--mute)"><summary class="cursor-pointer font-semibold">Woher die Annahmen kommen</summary><p class="mt-2">Kohlenhydrate während langer Belastungen verbessern die Leistung gegen Ende messbar, wenn der Darm daran gewöhnt ist. ${kofJung(S.p) ? '' : 'Koffein (2 bis 3 mg pro kg, höchstens 200 mg) verbessert die Zeitfahrleistung in Meta-Analysen im Mittel um wenige Prozent, nicht bei allen gleich.'} Gleichmäßiges Pacing ist bei langen Ausdauerbelastungen effizienter als ein zu schneller Start. Die Prozentwerte sind bewusst vorsichtige Mittelwerte, keine Garantie. Übernommen heißt: Die App plant das Üben dafür in dein Training ein und rechnet den Effekt in die Zielzeit ein.</p></details>`;
}
/* Zeitlimit: Abstand der langsamen Prognose (mit Pausen) zum Limit */
/* „Zielzeit festlegen“: Eingabefeld mit der Prognose-Mitte vorbelegen, übernehmen musst du selbst */
function pcSetTgt(v, mode){
  if (mode === 'dash' && typeof evOpen === 'function') { goPg('event'); evOpen('main'); if (evF) evF.myT = v; render(); dykFocus(null, '#evMyT'); return; }
  S.d.targetTime = v; S.d.tgtMan = false; save(); nav(5); setTimeout(() => { const e = document.getElementById('tt'); if (e) { e.focus(); e.select && e.select(); } }, 80);
}
function pcLimHtml(l){
  if (!l) return ''; const col = {ok:['#e3f6f0', '#0a8f6a'], tight:['#fff6dc', '#d9a400'], risk:['#fff1e6', '#c2410c'], hard:['#fdeceb', '#c0392b'], no:['#fdeceb', '#c0392b']}[l.k];
  const t = {ok:'Deutlich im Zeitlimit.', tight:'Knapp im Zeitlimit: Pausen kurz halten.', risk:'Risiko beim Zeitlimit: Mit einem schwachen Tag wird es eng.', hard:'Zeitlimit stark gefährdet: Die Prognose liegt nur knapp darunter, mit Pausen und einem schwachen Tag wird es nicht reichen.', no:'Das Zeitlimit ist wahrscheinlich nicht erreichbar.'}[l.k];
  return `<div class="mt-2 p-2.5 text-sm" style="background:${esc(col[0])};border-left:3px solid ${esc(col[1])}"><p><b>${t}</b> Limit ${hm2(l.lim)} Std., langsame Prognose mit Pausen ${hm2(l.slow)} Std.${l.pause ? ` (davon etwa ${l.pause} Min. Pausen)` : ''}.</p>${l.k === 'no' && l.short ? `<p class="mt-1">Eine kürzere Strecke desselben Events wäre realistischer: <span data-noi18n>${esc(l.short.n + (l.short.v ? ' ' + l.short.v : ''))}</span>.</p>` : ''}</div>`;
}
function checkCard(p, mode){
  const c = psC0(p, planCheck(p, mode === 'dash'), mode === 'dash'), C = {ok:['#e3f6f0', '#0a8f6a', 'Auf Kurs'], mid:['#fff6dc', '#9a6a00', p.goal === 'event' ? 'Knapp' : 'Ziel in Reichweite'], high:['#fff1e6', '#c2410c', p.goal === 'event' ? 'Ziel gefährdet' : 'Ziel braucht Anpassung']};
  const v = c.noDist ? ['var(--tint)', 'var(--teal)', 'Zielzeit noch offen'] : c.prog ? ['var(--tint)', 'var(--teal)', 'Prognose'] : c.ack ? C.mid : c.verdict ? C[c.verdict] : c.notes.some(n => n.lv === 2) ? C.high : c.notes.filter(n => !n.hk).length ? C.mid : C.ok;
  const vl = p.goal === 'event' && (hkEst(p) || hkKgEst(p)) ? ' (vorläufig)' : ''; /* Fachregel 3: geschätzte Werte */
  const head = c.noDist ? 'Zielzeit noch offen' : c.prog ? 'Prognose' + vl : c.ack ? 'Ziel bewusst gewählt' : c.verdict ? v[2] + (p.goal === 'event' ? vl : '') : c.notes.filter(n => !n.hk).length ? 'Feinschliff möglich' : 'Plan passt zum Ziel';
  const nts = c.notes.filter(n => mode !== 'dash' || n.lv !== 3).map(n => `<li class="p-3" style="background:${esc(n.lv === 2 ? '#fff1e6' : n.lv === 0 ? '#e3f6f0' : n.lv === 3 ? 'var(--tint)' : '#fff6dc')};border-left:3px solid ${esc(n.lv === 2 ? '#c2410c' : n.lv === 0 ? '#0a8f6a' : n.lv === 3 ? 'var(--ice)' : '#d9a400')}"><p class="text-sm">${n.t}${n.w && mode !== 'dash' ? ' ' + n.w : ''}</p>${n.w && mode === 'dash' ? `<details class="ps-wr"><summary>Warum?</summary><p>${n.w}</p></details>` : ''}${n.hint ? `<p class="mt-1 text-xs" style="color:var(--mute)">${n.hint}</p>` : ''}${(n.acts || (n.act ? [n.act] : [])).map(a => `<button class="${esc(a[3] && mode !== 'dash' ? 'btn !w-auto' : 'ghost')} lbl mt-2 mr-2 !py-1.5" onclick="applyChk('${ja(a[0])}', ${typeof a[1] === 'string' ? `'${ja(a[1])}'` : ja(a[1])}, '${ja(mode)}')">${a[2]}</button>`).join('')}</li>`).join('');
  const isEv = p.goal === 'event', sai = isEv ? seasonCheck(p, c) : null;
  const ohneW = mode === 'dash' && noPwr() && p.goal !== 'ftp', gew = '<p class="mt-2 text-xs" style="color:var(--mute)">Gewicht nur reduzieren, wenn es gesundheitlich sinnvoll ist, und nie auf Kosten der Energiezufuhr fürs Training.</p>';
  const tbl = `<div class="mt-2 overflow-x-auto"><table class="w-full text-sm"><thead><tr style="color:var(--mute)" class="text-left text-xs"><th class="pr-2">Szenario</th>${ohneW ? '' : `<th class="pr-2">FTP am ${isEv ? 'Eventtag' : 'Zieltermin'}</th>`}${isEv && !c.noDist ? '<th>Zielzeit</th>' : ''}</tr></thead><tbody>${c.sc.map((s, i) => `<tr style="border-top:1px solid var(--line)${esc(i === 0 ? ';font-weight:600' : '')}"><td class="py-1.5 pr-2">${s.l}<br><span class="text-xs font-normal" style="color:var(--mute)">${s.eff}</span></td>${ohneW ? '' : `<td class="nw pr-2">${s.ftp.lo}–${s.ftp.hi} W</td>`}${isEv && !c.noDist ? `<td class="nw">${s.t ? hm2(s.t) : '–'} Std.<br><span class="text-xs font-normal" style="color:var(--mute)">${s.tl && s.th ? hm2(s.tl) + ' bis ' + hm2(s.th) : ''}</span></td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  const how = `<details class="mt-3 text-xs" style="color:var(--mute)"><summary class="cursor-pointer font-semibold">So rechnet der Plan-Check</summary>
    ${mode === 'dash' && c.rg ? `<p class="mt-2">${pcWhy(c.rg)}${c.rg.rough && !psNah(p) ? ' Grobe Schätzung: Mit einem Fitness-Check und deinem Gewicht wird sie deutlich genauer.' : ''}</p>` : ''}
    <p class="mt-2"><b>Umfang:</b> Du hast ${hStd(hAv(p))} Std. pro Woche verfügbar${p.tb && p.tb.on ? ' (Mittel aus deinem Zeitbudget für Winter und Sommer)' : ''}. Der Plan nutzt sie nicht jede Woche voll: ${rhyOf(p) === '2:1' ? 'Er steigert sich über zwei Wochen und entlastet in der dritten, damit du dich erholst.' : 'Er steigert sich über drei Wochen und entlastet in der vierten, damit du dich erholst.'} Im Schnitt aller Wochen (ohne Startwoche und Tapering) trainierst du deshalb etwa ${hStd(c.h)} Std. pro Woche. Mit diesem tatsächlichen Wert rechnet die Prognose. Üblich für dein Ziel sind ${c.rec[0]} bis ${c.rec[1]} Std. verfügbare Zeit pro Woche (Erfahrungswerte aus der Trainingspraxis).</p>
    <p class="mt-2"><b>FTP-Prognose:</b> Möglicher Zuwachs = min(20 %, 1,5 % × Wochenstunden; mit „Intensität statt Umfang“ zählen unter 8 Std. bis zu 2 Std. zusätzlich) × Niveau-Faktor ${f1(c.base.lvl)} (je höher deine W/kg, desto kleiner), angenähert über die verbleibenden ${c.weeks} Wochen mit 1 − e^(−Wochen/12). Mehr Stunden als bisher trainiert erhöhen den Zuwachs leicht. Ergebnis: +${f1(c.base.g * 100)} %, Spanne 60 bis 140 % davon, weil Menschen sehr unterschiedlich auf Training reagieren. Das ist ein Faustmodell, keine Studie.</p>
    ${isEv ? `<p class="mt-2"><b>Long Ride:</b> Empfohlen sind etwa 70 % der Eventdauer, höchstens 6 Std. (${mm(c.lRec)}). Fehlt Länge, rechnet der Check bei Events über 3 Std. mit bis zu 5 % weniger Dauerleistung am Ende (Ermüdungsresistenz)${c.pen ? `, bei dir ${f1(c.pen * 100)} %` : ''}.</p>
    <p class="mt-2"><b>Zielzeit:</b> Leistungsbilanz nach Martin et al. 1998 mit der prognostizierten FTP, wie im Zielzeit-Check. Die Spanne ergibt sich aus der FTP-Spanne.</p>` : ''}</details>`;
  const lev = (() => { const lh = levHtml(c, mode); if (!lh) return ''; const tot = c.levs.filter(x => !x.on).reduce((q, x) => q + x.sv, 0), on = c.levs.filter(x => x.on).length; return `<details class="ckd"><summary><span>Renntag-Hebel<em>${tot >= 2 ? `bis zu ${Math.round(tot)} Min. schneller ohne mehr Training` : 'Schneller ohne mehr Training'}${on ? ` · ${on} übernommen` : ''}</em></span></summary><div class="ckb">${lh.replace(/<p class="mt-4 font-semibold">Renntag-Hebel[^<]*<\/p>/, '')}</div></details>`; })();
  const fuss = `${kofJung(p) || psNah(p) || ['krank', 'akut'].includes(c.aus) ? '' : gew}${fnKlein('Prognosen sind Schätzungen. Krankheit, Stress, Schlaf und Wetter am Eventtag haben großen Einfluss.')}`;
  if (mode === 'dash') return (p === S.p ? ppBlockHtml(null, {id:'fx-pp', karte:1, falt:1}) : '') + psCheck(p, c, {sai, nts, lev, tbl, how:fuss + how}); /* F81: 32c; F90: Cadens Blockbilanz (46d) steht ganz oben */
  const inner = `<div id="fx-pc" class="p-3" style="background:${esc(v[0])};border:1px solid ${esc(v[1])}"><p class="hd text-xl font-semibold" style="color:${esc(v[1])}">${head}</p><p class="mt-1 text-sm">${isEv ? `${c.sc[0].t ? `Erwartete Zielzeit mit deinem Plan: <b>${hm2(c.sc[0].t)} Std.</b>${c.rg ? ` (${hm2(c.rg.lo)} bis ${hm2(c.rg.hi)} Std.)` : ''}, ` : ''}FTP am Eventtag etwa ${c.base.mid} W (heute ${p.ftp} W).` : `Erwartete FTP am Zieltermin: <b>${c.base.mid} W</b> (${c.base.lo} bis ${c.base.hi} W, heute ${p.ftp} W).`}</p>${c.rg ? `<p class="mt-1 text-xs" style="color:var(--mute)">${pcWhy(c.rg)}${c.rg.rough ? ' Grobe Schätzung: Mit einem Fitness-Check und deinem Gewicht wird sie deutlich genauer.' : ''}</p>` : ''}${pcLimHtml(c.lmt)}<p class="mt-1 text-sm">${c.noDist ? 'Sobald Distanz und Höhenmeter eingetragen sind, rechnet die App deine Zielzeit aus.' : c.prog ? 'Du hast keine eigene Zielzeit festgelegt. Deshalb zeigt die App nur die Prognose und kein Urteil.' : c.ack ? 'Du kennst die Prognose und gehst es trotzdem an. Die App unterstützt dich dabei, und du kannst jederzeit umentscheiden.' : c.verdict === 'high' ? 'Kein Grund zur Sorge: Unten findest du Wege, wie du dein Ziel erreichst oder ein starkes Zwischenziel setzt.' : c.verdict === 'mid' ? 'Du bist nah dran. Mit den Hinweisen unten machst du es sicherer.' : c.relaxed ? 'Dein Ziel hat Puffer. Du entscheidest, ob du ihn nutzt oder weniger trainierst.' : 'Bleib dran: Regelmäßigkeit bringt dich am sichersten ans Ziel.'}</p></div>
    ${c.verdict && c.verdict !== 'ok' ? `<button class="btn mt-3" onclick="openGoal('${ja(mode)}')">Optionen mit Empfehlung ansehen</button>` : ''}${c.prog && c.rg ? `<button class="ghost mt-3" style="min-height:44px" onclick="pcSetTgt('${ja(hm2(c.rg.mid))}', '${ja(mode)}')">Zielzeit festlegen</button>` : ''}${goalMsg ? `<p class="mt-2 text-sm" style="color:var(--ok)">✓ ${esc(goalMsg)}</p>` : ''}
    ${c.intOn ? `<div class="mt-3 flex flex-wrap items-center gap-2 p-3 text-sm" style="background:var(--tint);border:1px solid var(--line)"><span class="flex-1"><b>Aktiv: Intensität statt Umfang.</b> 2 bis 3 harte Einheiten pro Woche bei gleicher Wochenzeit, dafür weniger lockere Grundlage.</span><button class="ghost !py-1.5 text-sm" onclick="applyChk('intF', 0, '${ja(mode)}')">Zurücknehmen</button></div>` : ''}
    ${seasonCheckHtml(p, mode, sai)}${nts ? `<p class="mt-3 font-semibold">${sai ? `Hinweise und Maßnahmen zum Saisonhöhepunkt <span data-noi18n>${esc(p.eventName || '')}</span>` : 'Hinweise und Maßnahmen'}</p><ul class="mt-2 space-y-2">${nts}</ul>` : '<p class="mt-3 text-sm" style="color:var(--ok)">✓ Umfang und Long Ride passen zum Ziel.</p>'}
    ${lev}
    <details class="ckd"><summary><span>Ergebnisausblick<em>Zielzeit je nach Szenario: Umfang, Intensität, Gewicht, Windschatten</em></span></summary><div class="ckb">${tbl}
    ${fuss}${how}</div></details>`;
  return `<div class="panel p-4"><p class="eyebrow mb-2">Plan-Check vor dem Start</p>${inner}</div>`;
}


/* ---------- Zielzeit oder Zieldurchschnittsgeschwindigkeit, mit realistischem Vorschlag ---------- */
const tMin = t => { const m = /^(\d+):(\d{1,2})$/.exec(String(t || '').trim()); return m ? +m[1] * 60 + +m[2] : 0; };
const spdOf = d => { const t = tMin(d.targetTime); return t && d.dist > 0 ? d.dist / (t / 60) : 0; };
function setSpeed(v){
  const s = Number(String(v).replace(',', '.')); if (!(s > 3) || !(S.d.dist > 0)) return;
  S.d.targetTime = hm2(Math.round(S.d.dist / s * 60)); S.d.tgtMan = true; save();
  const e = document.getElementById('tt'); if (e) e.value = S.d.targetTime; evUpd();
}
function setTT(v){ S.d.tgtMan = true; draft('targetTime', v); }
function tgtSuggest(d){
  if (d.goal !== 'event' || !(d.dist > 0)) return null;
  let ana = null; try { ana = (S.hist || []).length ? anaCalc() : null; } catch (e) { elog(e); }
  const hist = !!(ana && ana.ftpV), ftp = hist ? ana.ftpV : (d.ftp > 0 ? d.ftp : 200), base = {...d, ftp, targetTime:'5:00'};
  const now = evTime(base, ftp); let fut = null, fftp = null;
  try { const pv = mkPrev({...d, ftp, targetTime:'5:00'}), st = planStats(pv), pj = ftpProj(pv, st.hAvg, st.tot); fftp = pj.mid; fut = evTime(pv, pj.mid); } catch (e) { elog(e); }
  const r5 = m => m ? Math.ceil(m / 5) * 5 : null;
  return {hist, ftp, kg:kgOf(d), now:r5(now), fut:r5(fut), fftp};
}
function tgtSugHtml(d){
  let a = null; try { a = ambTarget(d); } catch (e) { elog(e); }
  if (!a || !a.t) return '';
  let hist = null; try { hist = (S.hist || []).length ? anaCalc() : null; } catch (e) { elog(e); }
  const kmh = m => f1(d.dist / (m / 60)), cur = tMin(d.targetTime);
  const btn = (m, l) => `<button class="ghost mt-2 mr-2 !py-1.5 text-sm" onclick="setTarget('${ja(hm2(m))}')">${l}</button>`;
  const cmp = !cur ? '' : cur < a.t * .97 ? '<p class="mt-2 text-sm" style="color:#c2410c"><b>Dein Ziel ist ein großer Schritt, schneller als das, was die App bis zu diesem Termin erwartet.</b> Der Vorschlag oben ist ein starkes Zwischenziel. Details im Zielzeit-Check weiter unten.</p>' : cur < a.t ? '<p class="mt-2 text-sm" style="color:#9a6a00">Dein Ziel ist sehr ehrgeizig: Es braucht ambitioniertes Training und einen guten Tag.</p>' : a.tPlan && cur < a.tPlan ? '<p class="mt-2 text-sm" style="color:#9a6a00">Dein Ziel ist mit ambitioniertem Training realistisch, mit dem bisher geplanten Umfang eher knapp.</p>' : a.tPlan && cur > a.tPlan * 1.05 ? `<p class="mt-2 text-sm" style="color:var(--ok)"><b>Dein Ziel hat Puffer:</b> Mit deinem Plan sind etwa ${hm2(a.tPlan)} Std. drin. Das ist deine Entscheidung. Pacing und Verpflegung richten sich nach deiner Zielzeit, und im Plan-Check siehst du, ob dafür auch weniger Training reicht.</p>` : '<p class="mt-2 text-sm" style="color:var(--ok)">Dein Ziel liegt im realistischen Bereich.</p>';
  return `<div class="p-3" style="background:var(--tint);border:1px solid var(--line)"><p class="text-sm font-semibold">Vorschlag für ein realistisches Ziel</p>
    <p class="mt-1 text-sm">Mit ambitioniertem Training bis zum Event: etwa <b>${hm2(a.t)} Std.</b> (Ø ${kmh(a.t)} km/h). Dafür rechnet die App mit etwa ${hStd(a.hv)} Std. pro Woche verfügbarer Zeit über ${a.weeks} Wochen und einem FTP von etwa ${a.ftp} W am Eventtag (heute ${d.ftp > 0 ? d.ftp : 200} W).</p>
    ${a.tPlan && a.tPlan > a.t ? `<p class="mt-1 text-sm">Mit deiner bisher geplanten Zeit (${hStd(a.hPlanV)} Std. pro Woche): etwa ${hm2(a.tPlan)} Std. (Ø ${kmh(a.tPlan)} km/h).</p>` : ''}
    ${fnKlein(`Grundlage: FTP ${d.ftp > 0 ? d.ftp : 200} W bei ${f1(kgOf(d))} kg${hist && hist.ftpV ? `, deine Trainingshistorie schätzt ${hist.ftpV} W` : ' (in Schritt 2 anpassen oder dort alte Fahrten hochladen)'}, Strecke ${d.course ? 'nach Streckenprofil' : 'aus Distanz und Höhenmetern'}, Fahrweise ${(DRAFT[d.draft] || DRAFT.grp)[1]}. Der Wochenumfang aus Schritt 3 ist eingerechnet.`)}
    ${btn(a.t, 'Ambitioniertes Ziel übernehmen')}${a.tPlan && a.tPlan > a.t ? btn(a.tPlan, 'Ziel für geplanten Umfang übernehmen') : ''}${cmp}</div>`;
}

function finish(){
  const st0 = editState(), md0 = S.d && S.d.mode; /* Art der Änderung: für Sicherungs-Erinnerung und Statistik */
  if (S.d && S.d.goal === 'event' && S.d.season === false && (S.d.subs || []).some(s => !zwrIs(s))) S.d.subs = S.d.subs.filter(zwrIs); /* F91: Zwift-Rennen gehören nicht zur Frage „ein einzelnes Event“ und bleiben */
  try { zwrSerPutz(S.d); } catch (e) { elog(e); }
  goalMsg = ''; if (S.d.goal === 'event' && !String(S.d.eventName || '').trim()) S.d.eventName = 'Mein Event';
  { const es = editState(); if (es === 'new' || es === 'goal') { S.d.ftpStart = rngClamp('ftp', S.d.ftp, 0); delete S.d.res; delete S.d.xTests; delete S.d.recW; delete S.d.recMv; if (S.p) delete S.p.recMv; /* F54 Teil 2: verschobene Erholungswoche gehört zum alten Plan */ } else if (S.p && !S.d.ftpStart) S.d.ftpStart = S.p.ftpStart || S.p.ftp; try { hkFinish(S.d, es); } catch (e) { elog(e); } }
  const d = S.d, oldAuto = S.p ? planName(S.p) : null, keepP = editState() === 'adj' && S.p && hasStarted(S.p), oldPlan = keepP ? S.plan : null;
  const keepS = !!(S.edit && S.p && hasStarted(S.p)), sd0 = sd40(d, d.startDate && d.startDate > iso(0) ? d.startDate : iso(0));
  const cmu = !!d.commuter, dm = [...d.dayMin], tot = d.avail.reduce((q, a, i) => q + (a ? (dm[i] || 0) : 0), 0);
  /* Offene Fitness-Checks und Folgetage nach Krankheit gehören zum laufenden Plan und bleiben beim Anpassen erhalten */
  const carry = keepS ? Object.fromEntries(['testDue', 'testDone', 'owedSince', 't0fix', 'tdCur', 'sickNext'].filter(k => S.p[k] != null).map(k => [k, S.p[k]])) : {};
  S.p = {...d, avail:[...d.avail], commuter: cmu, commute: cmu ? [...d.commute] : d.commute.map(() => false), dayMin: dm, perDay: !!d.perDay, weight: rngClamp('weight', d.weight, 75), ftp: rngClamp('ftp', d.ftp, 200), hours: d.perDay ? Math.max(.5, tot / 60) : Math.max(rngClamp('hours', d.hours, 6), comSum(d) / 60), commuteMin: d.commuteMin > 0 ? d.commuteMin : 20, tb: d.tb ? JSON.parse(JSON.stringify(d.tb)) : d.tb, start: keepS ? S.p.start : mondayOf(sd0), startDate: keepS ? S.p.startDate : sd0};
  Object.keys(carry).forEach(k => { if (S.p[k] == null) S.p[k] = carry[k]; });
  if (keepP) { S.wk = curWeek(S.p); const nw = genWeek(S.p, S.wk), t = todayIdx(); S.plan = nw.map((x, i) => i <= t && oldPlan && oldPlan[i] ? (i === t ? {...oldPlan[i], kept:1} : oldPlan[i]) : oldPlan && ppBleibt(oldPlan[i], x) ? oldPlan[i] : x); ppJaPruef(); /* F90: mit Zustimmung angepasste offene Einheit bleibt (46c) */ S.blocked = {}; note('Plan angepasst', 'Deine Änderungen sind übernommen und gelten ab morgen. Das heutige Training, bisherige Einheiten und dein Fortschritt bleiben erhalten.', -2); }
  else { S.strDone = {}; S.mobDone = {}; S.wk = curWeek(S.p); S.plan = genWeek(S.p, S.wk); S.blocked = {}; S.log = []; S.done = {}; S.note = ''; } vw = null;
  S.edit = false; S.step = 0; S.newFrom = null; pg = null; NV = []; nvEdit = null; if (!S.pid) { S.pid = uid(); S.pname = planName(S.p); } else if (!S.pnameManual && (S.pname === oldAuto || isAutoName(S.pname))) S.pname = planName(S.p); analyze(); save();
  try { const v = planCheck(S.p, true).verdict; if ((v === 'high' || v === 'mid') && !ackOn(S.p) && S.goalSeen !== goalKey(S.p)) { goalCache = goalOpts(S.p, true); goalOpen = goalCache ? 'dash' : null; } } catch (e) { elog(e); }
  render();
  if (S.step === 0 && st0 !== 'same') { bkMarkChange(); try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { elog(e); } }
  if (S.step === 0) track(st0 === 'new' || st0 === 'goal' ? (md0 === 'light' ? 'plan-erstellt-schnell' : 'plan-erstellt-ausfuehrlich') : st0 === 'same' ? 'plan-unveraendert' : 'plan-angepasst');
}
function editCopy(){ return {...S.p, tb:S.p.tb ? JSON.parse(JSON.stringify(S.p.tb)) : S.p.tb, avail:[...S.p.avail], commute:[...S.p.commute], commuter: isComm(S.p), dayMin:[...(S.p.dayMin || [60,60,60,60,60,180,240])], subs:[...(S.p.subs || [])]}; }
function cancelEdit(sonst){ if (S.p) S.d = editCopy(); S.edit = false; S.step = 0; save(); nvEditZu(nvEdit, sonst || null); }
/* Einzelne Bereiche gezielt anpassen, ohne die ganze Planung zu durchlaufen */
function editOnly(step){ edit(); S.only = step; S.step = step; save(); render(); scrollTop0(); }
function onlyApply(){ const z = nvEdit; S.only = null; finish(); if (S.step === 0) { goalMsg = ''; nvEditZu(z, 'settings'); } }
function onlyCancel(){ S.only = null; cancelEdit('settings'); }
function edit(){ if (!S.edit || !nvEdit) nvEdit = {ort:nvOrt(), nv:NV}; S.only = null; pg = null; goalMsg = ''; S.d = {...S.p, tb:S.p.tb ? JSON.parse(JSON.stringify(S.p.tb)) : S.p.tb, avail:[...S.p.avail], commute:[...S.p.commute], commuter: isComm(S.p), dayMin:[...(S.p.dayMin || [60,60,60,60,60,180,240])]}; S.edit = true; S.step = 1; save(); render(); }
function tgl(k, i){ if (k === 'commute' && comWe(i)) return; /* F45/F46: am Wochenende kein Pendeln */
  if (k === 'avail' && i === S.d.longDay) return;
  S.d[k][i] = !S.d[k][i]; if (k === 'commute' && S.d[k][i]) S.d.avail[i] = true; if (k === 'commute') comToggled(S.d, i, S.d.commute[i]);
  if (k === 'avail' && !S.d.avail[i]) S.d.commute[i] = false;
  if (k === 'avail' && S.d.perDay) { if (S.d.avail[i] && !(S.d.dayMin[i] > 0)) S.d.dayMin[i] = 60; S.d.hours = dsum(S.d) / 60; }
  save(); render();
}
function setCommuter(v){ if (!v) S.d.commute.forEach((c, i) => { if (c && S.d.avail[i]) comToggled(S.d, i, false); }); S.d.commuter = v; if (!v) S.d.commute = S.d.commute.map(() => false); save(); render(); }
/* Konsistenz: Gesamtzeit = Summe der Tage. Beim Umschalten wird der jeweils andere Wert aus dem aktuellen abgeleitet. */
const dsum = d => d.avail.reduce((q, a, i) => q + (a ? (d.dayMin[i] || 0) : 0), 0);
const hStd = h => { const m = Math.round((h || 0) * 60); return m % 60 ? hm2(m) : String(m / 60); };
const comSum = d => d.commuter && !d.perDay ? d.commute.filter((c, i) => c && d.avail[i] && !comWe(i)).length * 2 * (d.commuteMin > 0 ? d.commuteMin : 20) : 0;
function togglePerDay(){
  const d = S.d; d.perDay = !d.perDay;
  if (d.perDay) { if (Math.abs(dsum(d) - (d.hours || 0) * 60) > 5) d.dayMin = spreadH(d, d.hours > 0 ? d.hours : 6); d.hours = dsum(d) / 60; }
  else d.hours = Math.round(dsum(d) / 15) / 4;
  save(); render();
}
function setDayMin(i, v){ S.d.dayMin[i] = Math.max(0, Number(v) || 0); S.d.hours = dsum(S.d) / 60; save(); const e = document.getElementById('dtot'); if (e) { e.innerHTML = dayTotal(S.d); postRender(e); } }
const dayTotal = d => { const t = dsum(d); return `${SD.map((x, i) => d.avail[i] ? x + ' ' + (d.dayMin[i] || 0) : null).filter(Boolean).join(' + ')} Min. = ${hm2(t)} Std. pro Woche`; };
function setLong(i){ S.d.longDay = i; S.d.avail[i] = true; save(); render(); }
function goWeek(n){ const t = phases(S.p).slice(-1)[0].to; n = Math.min(t, Math.max(1, n)); vw = n === S.wk ? null : n; open = null; wtSel = null; /* F70 */ render(); }
const wd = (p, w) => new Date(dOnly(p.start).getTime() + (w - 1) * 6048e5).toLocaleDateString('de-DE', {day:'2-digit', month:'2-digit'});
const fmt = x => dOnly(x).toLocaleDateString('de-DE', {day:'2-digit', month:'2-digit', year:'numeric'});
const SD = ['Mo','Di','Mi','Do','Fr','Sa','So'];
const lstr = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dstr = i => { const d = new Date(S.p.start + 'T12:00:00'); d.setDate(d.getDate() + (S.wk - 1) * 7 + i); return lstr(d); };
const rel = a => { const n = Math.round((new Date(lstr(new Date()) + 'T12:00:00') - new Date(a.day + 'T12:00:00')) / 864e5); return n <= 0 ? 'heute' : n === 1 ? 'gestern' : `vor ${n} Tagen`; };

