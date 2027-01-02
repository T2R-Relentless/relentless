/* ---------- F42: Kleine Entlastungen automatisch (Entscheidung des Nutzers „Weg 2“, Fachregeln A-E1 bis A-E14) ----------
   Eine Entlastung macht genau eine Einheit am selben Tag leichter, nichts kommt woanders hinzu (A-E1). Automatisch nur für R4b,
   VL4, R7 (gestern ungeplant hart) und R6 mit einem zweiten Zeichen von heute (A-E2), dazu das Kürzen nach einer schweren Fahrt
   (exeSoften, A-E8), wenn die nächste harte Einheit heute oder morgen ist. Alles andere bleibt Vorschlag (A-E3, A-E4, A-E13).
   Nur heute und morgen der laufenden Woche, nie an erledigten, angepassten oder vom Nutzer bearbeiteten Einheiten, nie Check,
   Eventtag, Aktivierung, Rennen, Tapering oder 2 Tage vor einem A/B-Event (A-E5, A-E6). Höchstens 1 pro Tag, 2 pro Woche und
   eine harte Einheit pro Woche (A-E7). Rückgängig bleibt bis Tagesende bzw. bis die Einheit erledigt ist und stellt die
   vorige Einheit exakt wieder her, solange sie seitdem unverändert ist (A-E9); danach nicht wieder, am Tag auch kein Vorschlag
   (A-E10). Krankheit, Erkältung und Schmerzen laufen wie bisher (R0 vor allem anderen, A-E12).
   Auslöser: aeRun() beim Start, beim Zurückkehren in die App, nach Morgenwerten, Befinden und Fahrten-Import, nie in render.
   Speicher S.ae = {L:[{d, k:'Datum|Regel|Tag', r, src, pid, w, i, day, hard, vor:{i:Einheit}, nach:{i:Signatur}, alt, neu, m,
   kind, g, st:'on'|'undo', at}], no:[Schlüssel zurückgenommen], un:[Tage mit Rückgängig], ask:Datum der Frage}. Er ist Teil des
   Zustands und damit der Sicherungsdatei; ältere Stände ohne S.ae laden wie bisher. Schalter S.coach.auto (Standard an). */
const aeOn = () => coOn() && !(S.coach && S.coach.auto === false);
function aeSt(){
  if (!S.ae || typeof S.ae !== 'object' || Array.isArray(S.ae)) S.ae = {};
  const a = S.ae; ['L', 'no', 'un'].forEach(k => { if (!Array.isArray(a[k])) a[k] = []; }); return a;
}
/* Signatur als Zahl: Texte im Speicher laufen beim Laden durch secTxt (" → ”), deshalb vorher ebenso säubern und dann prüfsummen */
function aeSig(x){
  const t = secTxt(JSON.stringify(x ? [x.t, x.m, x.n, x.lo, x.hi, x.iv || null, (x.parts || []).map(q => [q.m, q.lo, q.hi, q.iv || null]), x.feel || null, x.feelWhy || null] : null));
  let h = 2166136261; for (let k = 0; k < t.length; k++) { h ^= t.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; } return h;
}
function aeClean(){ const a = aeSt(), lim = iso(-21); a.L = a.L.filter(e => e && e.d >= lim); a.no = a.no.filter(k => String(k).slice(0, 10) >= lim); a.un = a.un.filter(d => d >= iso(-14)); }
/* A-E5, A-E6: darf Tag i automatisch entlastet werden? */
function aeUnitOk(i){
  try {
    const p = S.p, t = todayIdx(); if (!p || !S.plan || S.step !== 0 || !hasStarted(p) || S.wk !== curWeek(p)) return false;
    if (zwfRuhe(i)) return false; /* F95: erst die Antwort zum Rennen (43h) */
    if (!(i === t || i === t + 1) || i > 6) return false;
    const x = S.plan[i]; if (!x || !(x.m > 0) || ['rest', 'test', 'race'].includes(x.t) || /^(Eventtag|Aktivierung)/.test(x.n || '')) return false;
    if (x.adapted || x.orig || x.feel || x.coSrc || x.moved || x.vOrig || x.ovk || x.wuLen || x.wuAdd || x.both || x.cycMoved || x.held || x.blocked) return false;
    const k = S.wk + '-' + i; if ((S.done || {})[i] || (S.actual || {})[i] || (p.exe || {})[k] || (p.exeP || {})[k] || (S.blocked || {})[i]) return false;
    const day = dstr(i); if (vacOn(p, day)) return false;
    const P = phases(p).find(z => S.wk >= z.from && S.wk <= z.to); if (P && P.key === 'taper') return false;
    const near = d => d && d >= day && d <= addD(day, 2);
    if ((p.goal === 'event' && near(p.eventDate)) || (p.subs || []).some(s => (s.prio === 'A' || s.prio === 'B') && near(s.date))) return false;
    return true;
  } catch (e) { elog(e); return false; }
}
/* A-E7: höchstens 1 automatische Änderung pro Tag, 2 pro Planwoche, eine harte Einheit pro Woche (Zurückgenommene zählen mit) */
function aeCapOk(hard){
  const a = aeSt(), today = iso(0), L = a.L.filter(e => e.pid === S.pid && e.w === S.wk);
  if (a.L.some(e => e.d === today) || L.length >= 2) return false;
  return !(hard && L.some(e => e.hard));
}
/* Zeichen für M9 (Erholungswoche anbieten): wirksame automatische Entlastungen der letzten 14 Tage */
const aeN14 = () => { try { const lim = iso(-13); return aeSt().L.filter(e => e.st === 'on' && e.d >= lim && (e.pid || null) === (S.pid || null)).length; } catch (e) { elog(e); return 0; } };
/* Leichtere Fassung einer Einheit wie „Heute locker statt hart“ (easyDay) */
const aeEasyOf = x => D('base', 'Locker statt hart', Math.max(30, Math.min(60, x.m || 60)), 56, 70, '90 U/min', 'Locker in Zone 2, so wie es sich heute gut anfühlt. Auf den Körper zu hören ist Teil des Trainings.', 'Die harte Einheit musst du nicht nachholen, der Plan läuft normal weiter.');
/* Kandidat aus der Coach-Regel (A-E2, A-E11: nur mit frischen Daten von heute) */
function aeCand(pk, r){
  if (!pk || !r || r.calm || r.auto || !pk.einheit) return null;
  const I = pk._i, t = I.t, x = S.plan[t]; if (I.act || !x) return null;
  if (pk.befinden === 'fit' || r.id === 'R4p') return null; /* F50 (3.8): bei „Fit und motiviert“ und aus dem Puls-Hinweis nie automatisch (aeRun prüft ohne Signal) */
  const mor = (() => { try { return !!morStat().today; } catch (e) { elog(e); return false; } })(), mk = mor ? ((pk.morgen && pk.morgen.k) || []) : [];
  const feel = ['tired', 'heavy'].includes(pk.befinden);
  let g = null;
  if (r.id === 'R4b') { const k = (r.mk || []).filter(z => mk.includes(z)); if (k.length >= 2) g = 'mo:' + ['hr', 'hrv', 'sleep'].filter(z => k.includes(z)).join('+'); else if (feel && k.length) g = 'mofeel'; }
  else if (r.id === 'VL4') g = 'vl4';
  else if (r.id === 'R7') {
    if (zwfTag(iso(-1))) return null; /* F95: Rennen, offene Frage oder „Nein“ gestern: nie automatisch */
    const y = coAt(iso(-1)), yo = y && y.o; if (y && y.x && y.x.moved) return null; /* selbst so verschoben */
    if (r.why === 'over' || r.why === 'extra') g = 'r7' + r.why; else if (r.why === 'hard' && !paHard(yo)) g = 'r7hard';
  } else if (r.id === 'R6') {
    /* Alter nach Fahrtdatum, nicht nach Zeitpunkt der Bewertung (Fachabnahme) */
    const under = (() => { try { const dy = e => (e.a && e.a.day) || e.day || '', L = Object.values(S.p.exe || {}).filter(e => e && e.x && HARD.includes(e.x.t) && e.verdict && dy(e) && !zwfSt(e.rid)).sort((a, b) => dy(b).localeCompare(dy(a)) || (b.at || 0) - (a.at || 0)); const d = L[0] ? dy(L[0]) : ''; return !!(L[0] && L[0].verdict === 'under' && d <= iso(0) && d >= iso(-3)); } catch (e) { elog(e); return false; } })();
    g = mk.length ? 'r6mo' : feel ? 'r6feel' : under ? 'r6under' : null; /* ohne zweites Zeichen bleibt R6 Vorschlag */
  }
  if (!g) return null;
  const k = iso(0) + '|' + r.id + '|' + dstr(t);
  if (aeSt().no.includes(k) || !aeUnitOk(t) || !aeCapOk(HARD.includes(x.t))) return null;
  return {i:t, r:r.id, k, g, src:'co', kind:'easy', mk:aeEasyOf};
}
/* Änderung ausführen: Schnappschuss über coRun (ohne die allgemeine Leiste, Rückgängig steht im Hinweis), Eintrag, Logbuch */
function aeApply(c){
  const i = c.i, x = S.plan[i]; if (!x) return false;
  const vor = JSON.parse(JSON.stringify(x)), u0 = bkUndo, hard = HARD.includes(x.t);
  const ch = coRun('Vor einer automatischen Anpassung', () => { S.plan[i] = {...c.mk(x), adapted:true, orig:x, aeSrc:1}; });
  bkUndo = u0; if (!ch) return false;
  const n = S.plan[i], e = {d:iso(0), k:c.k, r:c.r, src:c.src, pid:S.pid || null, w:S.wk, i, day:dstr(i), hard, vor:{[i]:vor}, nach:{[i]:aeSig(n)}, alt:vor.n, neu:n.n, m:n.m, kind:c.kind, g:c.g, dn:c.dn || 0, st:'on', at:Date.now()};
  const a = aeSt(); a.L.push(e);
  if (c.src === 'co') { S.coach = S.coach || {}; S.coach.act = {d:iso(0), r:c.r, k:'easy', auto:1}; }
  S.log.unshift({title:'Plan automatisch angepasst', day:i, text:`„${vor.n}“ am ${DAYS[i]} automatisch angepasst. ${aeGrund(e)} Rückgängig geht auf Heute, bis die Einheit erledigt oder der Tag vorbei ist.`}); if (S.log.length > 20) S.log.length = 20;
  flashIdx = i; try { lbSync(false); } catch (er) { elog(er); }
  return e;
}
/* Einstieg: Coach-Regel prüfen und höchstens eine kleine Entlastung übernehmen (idempotent).
   F55: rechnet ohne jedes Garmin-Gesundheitszeichen (hgOhne), daraus entstehen nur Vorschläge */
function aeRun(){ return hgOhne(aeRunKern); }
function aeRunKern(){
  try {
    if (!aeOn() || !S.p || S.step !== 0 || !S.plan || !hasStarted(S.p) || S.wk !== curWeek(S.p)) return false;
    const n0 = JSON.stringify(S.ae || null); aeClean();
    /* F50 (3.8): die Regeln so bewerten, als gäbe es das Puls-Signal nicht; das Signal allein ändert nie automatisch */
    const pk = coPack(), r = pk ? coRule(pk._i.hs ? {...pk, _i:{...pk._i, hs:null}} : pk) : null, c = aeCand(pk, r), e = c ? aeApply(c) : null;
    if (e || JSON.stringify(S.ae) !== n0) save();
    return !!e;
  } catch (er) { elog(er); return false; }
}
/* nach Morgenwerten, Befinden und Import: prüfen und bei Änderung neu aufbauen */
function aeAfter(){ try { if (aeRun()) render(); } catch (e) { elog(e); } try { dfxRun(); } catch (e) { elog(e); } } /* F59: Karte „Deine Fahrt“ anlegen, KI höchstens einmal je Fahrtag */
/* A-E8: Kürzen nach einer schweren Fahrt (exeAdapt „under“, exeFeel „heavy“, Mehrfach-Upload). Ergebnis: Tag oder -1.
   keep: Rückmeldung der Bewertung beim Vorschlag nicht überschreiben (Neubewertung im Mehrfach-Upload) */
/* Text zur tatsächlichen Änderung: Intervalle weniger, ohne Intervalle auf dem Rückweg oder ein Viertel kürzer */
const aeSoftWas = (x, r) => { r = r || exeSoftOf(x); return x && x.parts ? 'ohne Intervalle auf dem Rückweg' : r && r.dn === 1 ? 'mit einem Intervall weniger' : r && r.dn > 1 ? `mit ${r.dn} Intervallen weniger` : 'ein Viertel kürzer'; };
/* F60 Korrekturrunde 2: Hat der Coach heute schon den Plan geändert (S.coach.act von heute aus CO_PLAN, z. B. R7 „Heute locker“ oder
   Verschieben), entlastet dieselbe Fahrt (vor heute, auf ihr beruht die Entscheidung) nicht ein zweites Mal. Ohne Fahrtdatum: vorsichtig wie vor heute */
function aeCoHeute(day){
  try { const a = S.coach && S.coach.act; return !!(a && a.d === iso(0) && CO_PLAN.includes(a.k) && !(day && day >= iso(0))); } catch (e) { elog(e); return false; }
}
function aeSoft(ev, i, src, keep){
  const zs = zwfSt(ev && ev.rid); if (zs === 'ja' || zs === 'frage' || zwfTagSperrt(dstr(i))) return -1; /* F95: wegen dieser Fahrt und einer weiteren am selben Tag keine Automatik, nach „Nein“ nur der Vorschlag */
  const j = exeSoftIdx(i); if (j < 0) return -1;
  const x = S.plan[j], t = todayIdx(), g = src === 'feel' ? 'softfeel' : 'softunder', k = iso(0) + '|soft|' + dstr(j), so = exeSoftOf(x);
  if (!so) { if (!keep) ev.adj = 'Die nächste harte Einheit ist schon kurz. Der Plan bleibt, wie er ist.'; return -1; } /* ändert sich nichts, wird nichts übernommen */
  const auto = !zs && !aeCoHeute((ev && (ev.day || (ev.a && ev.a.day))) || '') && aeOn() && j <= t + 1 && aeUnitOk(j) && aeCapOk(true) && !aeSt().no.includes(k);
  if (auto) {
    const e = aeApply({i:j, r:'soft', k, g, src:'exe', kind:x.parts ? 'softp' : 'soft', dn:so.dn, mk:() => { exeSoften(j); return S.plan[j]; }});
    if (e) { ev.adj = `Deshalb hat die App „${e.alt}“ am ${DAYS[j]} angepasst: ${aeSoftWas(e.vor[j], so)}. Rückgängig auf Heute.`; ev.aeK = e.k; flashIdx = j; return j; }
  }
  /* Vorschlag: Knopf an der Bewertung, geändert wird erst nach Tipp (mfSoften) */
  const fn = `mfSoften(${j})`;
  if (!(ev.acts || []).some(a => a[1] === fn)) (ev.acts = ev.acts || []).push([`„${x.n}“ am ${DAYS[j]} kürzen`, fn, 0]);
  if (!keep && !/^Vorschlag:/.test(ev.adj || '')) ev.adj = `Vorschlag: „${x.n}“ am ${DAYS[j]} ${aeSoftWas(x, so)}. Geändert wird erst, wenn du zustimmst.`;
  return -1;
}
/* Hinweis noch gültig? Gleicher Plan, gleiche Woche, Tag nicht vorbei, Einheit nicht begonnen oder erledigt, seitdem unverändert */
function aeLive(e){
  try { if (!e || e.st !== 'on' || !S.p || !S.plan || (e.pid || null) !== (S.pid || null) || e.w !== S.wk || e.day < iso(0)) return false;
    const i = e.i, k = S.wk + '-' + i; if ((S.done || {})[i] || (S.actual || {})[i] || (S.p.exe || {})[k] || (S.p.exeP || {})[k]) return false;
    return aeSig(S.plan[i]) === e.nach[i]; } catch (er) { elog(er); return false; }
}
/* Heute vom Coach automatisch angepasst? Dann zeigt die Karte „Angepasst:“ statt eines Vorschlags */
function aeHeute(){ try { if (!S.ae || !S.plan) return null; const t = todayIdx(), d = iso(0); return aeSt().L.find(e => e.src === 'co' && e.d === d && e.i === t && aeLive(e)) || null; } catch (e) { elog(e); return null; } }
let aeWhy = null, aeMsg = '';
/* A-E9, A-E10: gezielt zurücknehmen (nicht bkRestore) */
function aeUndo(k){
  const a = aeSt(), e = a.L.find(z => z.k === k);
  if (!e || !aeLive(e)) { aeMsg = 'Rückgängig nicht mehr möglich: Einheit geändert oder erledigt.'; return render(); }
  const i = e.i; S.plan[i] = JSON.parse(JSON.stringify(e.vor[i])); e.st = 'undo'; e.und = Date.now(); aeMsg = ''; aeWhy = null;
  if (!a.no.includes(k)) a.no.push(k); a.un.push(iso(0));
  if (e.src === 'co') { S.coach = S.coach || {}; S.coach.act = {d:iso(0), r:e.r, k:'keep', ae:1}; } /* zählt wie „Plan so lassen“, ohne Vorschlags-Satz */
  const fix = v => { if (v && v.aeK === k) v.adj = 'Die Kürzung hast du zurückgenommen. Der Plan läuft wie vorgesehen.'; };
  Object.values(S.p.exe || {}).forEach(fix); Object.values(S.p.exeP || {}).forEach(arr => (arr || []).forEach(fix));
  S.log.unshift({title:'Automatische Anpassung zurückgenommen', day:i, text:`„${e.alt}“ am ${DAYS[i]} läuft wieder wie geplant.`}); if (S.log.length > 20) S.log.length = 20;
  flashIdx = i; try { lbSync(false); } catch (er) { elog(er); }
  save(); render();
}
/* zweimal in 14 Tagen zurückgenommen: einmal fragen, ob die Automatik aus soll */
const aeAskNow = () => { const a = S.ae; return !!(a && aeOn() && !a.ask && Array.isArray(a.un) && a.un.filter(d => d >= iso(-13)).length >= 2); };
function aeAskAns(off){ const a = aeSt(); a.ask = iso(0); if (off) { S.coach = S.coach || {}; S.coach.auto = false; } save(); render(); }
/* Texte: „Plan angepasst: [was]. Grund: [Alltagssprache].“ (A-E14), aus dem Eintrag gebaut, damit „heute/morgen“ stimmt */
const AE_G = {
  'mo:hr+hrv':'Grund: Ruhepuls und Herzfrequenz-Variabilität sind heute auffällig.', 'mo:hr+sleep':'Grund: Ruhepuls und Schlaf sind heute auffällig.',
  'mo:hrv+sleep':'Grund: Herzfrequenz-Variabilität und Schlaf sind heute auffällig.', 'mo:hr+hrv+sleep':'Grund: Ruhepuls, Herzfrequenz-Variabilität und Schlaf sind heute auffällig.',
  mofeel:'Grund: Du bist müde, und deine Morgenwerte sind auffällig.', vl4:'Grund: Es ist die erste Fahrt nach deinen Schmerzen.',
  r7over:'Grund: Du bist gestern schon über Plan gefahren.', r7extra:'Grund: Du hattest gestern schon eine Zusatzfahrt.', r7hard:'Grund: Gestern bist du schon hart gefahren.',
  r6mo:'Grund: Viel Belastung zuletzt, dazu auffällige Morgenwerte.', r6feel:'Grund: Viel Belastung zuletzt, und du fühlst dich müde.',
  r6under:'Grund: Viel Belastung zuletzt, und die letzte harte Einheit lief schwer.',
  softunder:'Grund: Die letzte harte Einheit lief schwerer als geplant.', softfeel:'Grund: Die letzte Fahrt fühlte sich sehr hart an.'};
const AE_W = {
  R4b:'Liegen mehrere Morgenwerte außerhalb deines Normalbereichs, ist die Erholung oft noch nicht durch. Eine harte Einheit bringt dann wenig und kostet viel.',
  VL4:'Nach Schmerzen fährst du die erste Einheit besser locker. Wird es beim Fahren schlimmer, hör auf.',
  R7:'Nach intensiver Belastung braucht die Erholung etwa ein bis zwei Tage. Zwei harte Tage hintereinander ermüden mehr, als sie bringen.',
  R6:'Die Belastung der letzten Tage ist hoch, und heute spricht ein weiteres Zeichen für Erholung. Locker fahren erhält die Form, hart fahren würde dich weiter ermüden.',
  soft:'Lief eine harte Einheit deutlich schwerer als geplant, hilft eine etwas kürzere nächste Einheit, wieder in den Rhythmus zu kommen. Die Intensität bleibt gleich.'};
const aeGrund = e => AE_G[e.g] || '';
const aeYdWhy = g => ({r7over:'over', r7extra:'extra', r7hard:'hard'})[g] || null; /* Grund des Eintrags für den Text von R7 */
function aeWas(e){
  const tag = e.i === todayIdx() ? 'heute' : 'morgen';
  if (e.kind === 'easy') return `Plan angepasst: ${tag} ${e.m} Minuten locker statt „${e.alt}“.`;
  if (e.kind === 'softp') return `Plan angepasst: „${e.alt}“ ${tag} ohne Intervalle auf dem Rückweg.`;
  if (e.dn > 0) return `Plan angepasst: „${e.alt}“ ${tag} ${e.dn === 1 ? 'mit einem Intervall weniger' : `mit ${e.dn} Intervallen weniger`}.`;
  return `Plan angepasst: „${e.alt}“ ${tag} ein Viertel kürzer.`;
}
/* F51 (D2): Erklärung hinter „Warum?“ (Kasten und Kachelgruppe der Coach-Karte nutzen dieselbe) */
const aeWarum = e => `<p class="mt-2">${esc(AE_W[e.r] || '')}</p><p class="mt-1 text-xs" style="color:var(--mute)">Kleine Entlastungen übernimmt die App selbst, mehr oder härter schlägt sie nur vor. Abschalten kannst du das unter Einstellungen → Coach Caden.</p><button class="mt-1 text-sm font-semibold" style="background:none;border:0;color:var(--teal);min-height:44px;padding:0" onclick="dykSet('settings','coauto')">Zur Einstellung</button>`;
/* F51 (D2): automatische Anpassung von heute in der Coach-Karte, wenn der Kernsatz sie schon nennt: kein Kasten mit demselben
   Satz, sondern unter dem Kernsatz der Grund und die Kachelgruppe „Rückgängig“ · „Warum?“ (gleich große Kacheln, coKa) */
function aeKarte(e){
  const g = aeGrund(e), k = ja(e.k);
  return `<div id="fx-ae" role="status" aria-live="polite">${g ? `<p class="mt-2 text-sm">${esc(g)}</p>` : ''}${coKa([coKaBtn(`aeUndo('${k}')`, 'Rückgängig', false), coKaBtn(`aeWhy=aeWhy==='${k}'?null:'${k}';render()`, 'Warum?', false, `aria-expanded="${aeWhy === e.k}" `)], {aria:'Plan angepasst'})}${aeWhy === e.k ? `<div class="text-sm" id="fx-aew">${aeWarum(e)}</div>` : ''}</div>`;
}
/* Hinweis auf Heute: im Coach-Bericht (inner) oder allein; im ruhigen Modus nicht (A-E12). ohne: Kennung eines Eintrags, den die
   Coach-Karte selbst zeigt (aeKarte) */
function aeBox(inner, ohne){
  try {
    if (!S.p || !S.plan || !S.ae) return '';
    /* nur bei Krankheit, Erkältung, Schmerzen kein Hinweis (A-E12); bei Pause oder Überlastung bleibt Rückgängig erreichbar */
    const calm = coMemo && coMemo.r ? /^R0/.test(coMemo.r.id) : (() => { try { const ill = coIll(); return !!(ill.lv || ill.inj); } catch (e) { elog(e); return false; } })();
    if (calm) return '';
    const A = aeSt().L, L = A.filter(aeLive).filter(e => !ohne || e.k !== ohne).sort((a, b) => a.i - b.i).slice(0, 2), ask = aeAskNow(), today = iso(0);
    const back = A.some(e => e.st === 'undo' && e.und && lstr(new Date(e.und)) === today && (e.pid || null) === (S.pid || null)) && !L.length;
    if (!L.length && !ask && !aeMsg && !back) return '';
    const bt = (fn, l, main) => `<button class="${main ? 'btn' : 'ghost'} !w-auto !px-3 text-sm" style="min-height:44px" onclick="${fn}">${l}</button>`;
    const one = e => `<div class="${inner ? 'mt-2 ' : ''}p-2.5 text-sm" style="background:var(--tint);border:1px solid var(--line);border-left:3px solid var(--coach)"><p>${esc(aeWas(e))} ${esc(aeGrund(e))}</p>
      <div class="mt-2 flex flex-wrap gap-2">${bt(`aeUndo('${ja(e.k)}')`, 'Rückgängig', false)}<button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" aria-expanded="${aeWhy === e.k}" onclick="aeWhy=aeWhy==='${ja(e.k)}'?null:'${ja(e.k)}';render()">Warum?</button></div>
      ${aeWhy === e.k ? aeWarum(e) : ''}</div>`;
    const q = ask ? `<div class="${inner ? 'mt-2 ' : ''}p-2.5 text-sm" style="background:var(--tint);border:1px solid var(--line);border-left:3px solid var(--coWarnLine)"><p>Du hast automatische Anpassungen zweimal zurückgenommen. Sollen sie künftig nur noch als Vorschlag kommen?</p><div class="mt-2 flex flex-wrap gap-2">${bt('aeAskAns(false)', 'Nein, so lassen', true)}${bt('aeAskAns(true)', 'Ja, nur Vorschläge', false)}</div></div>` : '';
    const m = aeMsg ? `<p class="mt-2 text-sm" style="color:var(--coWarn)">${esc(aeMsg)}</p>` : back ? `<p class="${inner ? 'mt-2 ' : ''}text-sm" style="color:var(--ok)">Zurückgenommen, Plan wie vorgesehen.</p>` : '';
    const body = L.map(one).join(inner ? '' : '<div class="mt-2"></div>') + q + m;
    return inner ? `<div id="${ohne ? 'fx-ae2' : 'fx-ae'}" role="status" aria-live="polite">${body}</div>` : `<section class="panel p-4" id="fx-ae" role="status" aria-live="polite">${body}</section>`;
  } catch (e) { elog(e); return ''; }
}
DYK_AT.coauto = ['set-coach', 'fx-coach', '#coAuto'];
