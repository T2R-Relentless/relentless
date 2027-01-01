/* ---------- Übersicht, Seiten, Startseite ---------- */
function rcPage(){
  rcArchSync(); const W = rcWeeks().filter(r => !r.live).map(wdAnz).reverse().slice(0, 8), M = [...new Set((S.arch || []).map(a => rcMonKey(a.d)))].sort().reverse().slice(0, 12), Y = [...new Set((S.arch || []).map(a => a.d.slice(0, 4)))].sort().reverse();
  const row = (on, t, sub) => `<button class="mrow" onclick="${on}"><span class="min-w-0 flex-1"><span class="block font-semibold">${t}</span><span class="block text-xs" style="color:var(--mute)">${sub}</span></span><span aria-hidden="true" style="color:var(--mute)">›</span></button>`;
  const ws = W.map(r => row(`rcSel.w=${ja(r.w)};goPg('rc-w')`, `Woche ${r.w}${r.rec ? ', Erholungswoche' : ''}`, `${fmt(r.from)} · ${rcNdAnz(r)}/${r.n} Einheiten · ${rcH(r.dm * 60)} Std.`)).join('');
  const ms = M.map(k => { const q = rcSum(rcRides(rcMonFrom(k), rcMonTo(k))); return row(`rcSel.m='${ja(k)}';goPg('rc-m')`, rcMonName(k), `${q.n} ${q.n === 1 ? 'Fahrt' : 'Fahrten'} · ${rcKm(q.km)} km · ${rcH(q.sec)} Std.`); }).join('');
  const ys = Y.map(y => { const q = rcSum(rcRides(y + '-01-01', y + '-12-31')); return row(`rcSel.y=${ja(y)};goPg('rc-y')`, 'Jahresrückblick ' + y, `${q.n} Fahrten · ${rcKm(q.km)} km · ${rcKm(q.hm)} hm`); }).join('');
  if (!ws && !ms) return stEmpty('Sobald die erste Woche abgeschlossen ist oder Fahrten da sind, findest du hier deine Wochen-, Monats- und Jahresrückblicke.');
  return (ys ? `<p class="eyebrow mb-2">Jahre</p><div class="mlist">${ys}</div>` : '') + (ms ? `<p class="eyebrow mb-2 mt-5">Monate</p><div class="mlist">${ms}</div>` : '') + (ws ? `<p class="eyebrow mb-2 mt-5">Wochen</p><div class="mlist">${ws}</div>` : '');
}
function rcWeekPage(){
  const r = rcWeeks().find(q => q.w === rcSel.w) || rcWeeks().filter(q => !q.live).pop(); if (!r) return stEmpty('Noch keine abgeschlossene Woche.');
  /* F86: Cadens Feedback steht unter dem Kopf; mit Karte entfallen die doppelten Ratschläge im Kopf (whBody, dritter Parameter) */
  const c = typeof rccKarte === 'function' ? rccKarte(r) : '';
  return `<section class="panel p-4"><p class="eyebrow">Woche ${r.w} · ${fmt(r.from)} bis ${fmt(r.to)}</p>${whBody(r, true, !!c)}</section>${c}${ppBlockHtml(r.w, {id:'fx-ppb'})}`; /* F90: Blockbilanz als eigene Karte von Caden unter seiner Wochenkarte (46d) */
}
/* F89: Jahres- und Monatsrückblick meldet jetzt die Zeile ganz oben auf der Startseite (rcHinweis); die früheren Karten an dieser
   Stelle entfallen, damit nichts doppelt steht. rcHome bleibt als Teil der Karte „rueckblick“ (HS_KARTEN, hsEditUi) bestehen. */
function rcHome(){ return ''; }
/* F89: Welcher Rückblick ist bereit? Höchstens einer: Jahr vor Monat vor Woche. Fenster: Jahr 26.12. bis 31.1., Monat Tag 1 bis 10 des
   Folgemonats, Woche die Folgewoche (wie reviewCard). Bedingungen wie die früheren Karten (Jahr ab 5 Fahrten, Monat ab 2, Woche mit Bilanz).
   Weggetippt steht in S.rcWeg ('j2026', 'm2026-12', 'w<Montag der Woche>'); das Öffnen allein blendet nichts aus (S.rcSeen, p.whSeen unberührt).
   Woche: Die Zeile erscheint nur, wenn die Wochenkarte (reviewCard) gerade nicht auf der Startseite steht, also die Karte „Wochenrückblick“
   ausgeblendet oder die Karte dieser Woche schon geschlossen ist (p.whSeen); sonst stünde derselbe Rückblick doppelt.
   Dezember: Der Jahres-Hinweis hat bis 31.1. Vorrang; nach dem Wegtippen erscheint vom 1. bis 10.1. der Monats-Hinweis für Dezember. */
function rcHinweisAkt(){
  if (!S.p || S.step !== 0) return null; rcArchSync();
  const t = iso(0), d = Number(t.slice(8, 10)), mon = Number(t.slice(5, 7)), y = Number(t.slice(0, 4)), weg = S.rcWeg || {};
  if ((mon === 12 && d >= 26) || mon === 1) { const yy = mon === 12 ? y : y - 1, k = 'j' + yy; if (!weg[k] && rcSum(rcRides(yy + '-01-01', yy + '-12-31')).n >= 5) return {k, pokal:1, txt:`Dein Jahresrückblick ${yy}`, on:`rcSel.y=${ja(yy)};goPg('rc-y')`}; }
  if (d <= 10) { const pk = rcPrevMon(t.slice(0, 7)), k = 'm' + pk; if (!weg[k] && rcSum(rcRides(rcMonFrom(pk), rcMonTo(pk))).n >= 2) return {k, txt:`Dein Rückblick ${RC_MON0[Number(pk.slice(5)) - 1]}`, on:`rcSel.m='${ja(pk)}';goPg('rc-m')`}; }
  const p = S.p, w = p.whNew, r = w && p.wh ? p.wh[w] : null;
  let karte = false; try { karte = !(p.whSeen || {})[w] && !hsAusL().includes('rueckblick'); } catch (e) { elog(e); }
  if (r && w === S.wk - 1 && p.start && !karte) { const k = 'w' + wkStart(p, w); if (!weg[k]) return {k, txt:'Dein Wochenrückblick', on:`rcSel.w=${ja(w)};goPg('rc-w')`}; }
  return null;
}
/* Schmale Zeile, erste Zeile der Startseite: ganze Zeile öffnet den Rückblick, daneben × zum Wegtippen. Blendet bei jedem Aufruf der
   Startseite sanft ein (hsAnimAb wie die Werte-Reihe; ein erneutes Zeichnen setzt die Einblendung fort statt sie neu zu starten). */
function rcHinweis(){
  try {
    const h = rcHinweisAkt(); if (!h) return '';
    const an = typeof hsAnimAb === 'function' ? hsAnimAb('rc-hw') : -1;
    return `<div class="rc-hw${an >= 0 ? ' rc-hwan' : ''}" id="rc-hw" data-rck="${esc(h.k)}"${an > 0 ? ` style="--rcv:-${Math.round(an)}ms"` : ''}><button class="rc-hwb" onclick="${h.on}"><svg class="rc-hwi" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${h.pokal ? '<path d="M7 3.5h10v6l-3 4h-4l-3-4z"/><path d="M7 5.5H4v3l3 2.5M17 5.5h3v3l-3 2.5"/><path d="M12 13.5V17M8.5 17h7v3.5h-7z"/>' : '<path d="M4 5h16v15H4z"/><path d="M4 9h16M9 3v4M15 3v4"/><path d="M8 17l3-3 2 2 3-4"/>'}</svg><span class="rc-hwt">${h.txt}</span><svg class="rc-hwp" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><button class="rc-hwx" aria-label="Hinweis ausblenden" onclick="rcHinweisWeg('${ja(h.k)}')">${icX()}</button></div>`;
  } catch (e) { elog(e); return ''; }
}
/* Wegtippen: nur die jüngsten 30 Schlüssel bleiben (Wochen kämen sonst jedes Jahr 52 dazu) */
function rcHinweisWeg(k){ const o = {...(S.rcWeg && typeof S.rcWeg === 'object' ? S.rcWeg : {}), [k]:1}, ks = Object.keys(o); ks.slice(0, Math.max(0, ks.length - 30)).forEach(x => delete o[x]); S.rcWeg = o; save(); render(); }
/* F89: Konfetti. Ein fest stehendes Feld über dem ganzen Bildschirm (nimmt keine Tipper an, verschiebt nichts, für Vorleseprogramme
   unsichtbar), darin eckige Schnipsel (kleine Rechtecke und schmale Streifen) in Türkis, Blau und hellen Tönen (hell ohne Navy, dunkel ohne dunkle Töne), nie Gelb oder Rot.
   Die Bewegung ist reines CSS (rcKfFall, nur transform und opacity); Lage, Drift, Drehung, Dauer und Verzögerung je Schnipsel setzt JS als
   Custom Properties. Das Feld entfernt sich nach ms selbst. leicht = kurzer Auftakt des Jahresrückblicks (weniger Schnipsel, rund 1,8 s),
   sonst rund 2,9 s über die ganze Seite. Nie zwei Felder zugleich, nichts bei „Bewegung reduzieren“. Rückgabe: true, wenn es gestartet ist. */
let rcKonfAuf = false;
/* Aufleuchten zum Konfetti: Der Jahres-Hinweis (#rc-hw) bzw. der Kopf des Jahresrückblicks (#fx-rgk) leuchtet zweimal weich in Türkis auf
   (.rc-bl, reines CSS, rund 1 Hz, kein Flackern). Zeichnet die App währenddessen neu, geht es an derselben Stelle weiter. */
const RC_BL_MS = 2300; let rcBlT = -1e9, rcBlId = '';
function rcAufleuchten(id){ if (id) { rcBlId = id; rcBlT = performance.now(); } const v = performance.now() - rcBlT, e = v < RC_BL_MS ? document.getElementById(rcBlId) : null; if (!e || e.classList.contains('rc-bl')) return; e.style.setProperty('--rcb', (400 - Math.round(v)) + 'ms'); e.classList.add('rc-bl'); setTimeout(() => e.classList.remove('rc-bl'), RC_BL_MS - v); }
function rcKonfetti(leicht){
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (document.getElementById('rc-kf')) return false;
    const n = leicht ? 44 : 84, ms = leicht ? 1800 : 2900, vMax = leicht ? 350 : 800, H = Math.max(320, window.innerHeight || 0), z = (a, b) => a + Math.random() * (b - a);
    const o = document.createElement('div'); o.id = 'rc-kf'; o.className = 'rc-kf'; o.setAttribute('aria-hidden', 'true');
    let h = '';
    for (let i = 0; i < n; i++) {
      /* gleichmäßig über die Breite verteilt (ein Streifen je Schnipsel, darin zufällig), damit keine Lücken und Haufen entstehen */
      const x = ((i * 37 % n) + Math.random()) / n * 100, strich = i % 3 === 0, w = strich ? 2 : z(6, 10), ht = strich ? z(14, 20) : z(6, 10);
      const d = z(0, vMax), t = Math.min(ms - d - 40, leicht ? z(1050, 1400) : z(1500, 2050)), y = leicht ? z(.45, .8) * H : H + 30;
      h += `<i class="rc-kf${i % 5}" style="left:${x.toFixed(2)}%;width:${w.toFixed(1)}px;height:${ht.toFixed(1)}px;--y:${Math.round(y)}px;--x:${Math.round(z(-46, 46))}px;--r0:${Math.round(z(0, 180))}deg;--r:${Math.round(z(-340, 340))}deg;--k:${Math.round(z(360, 900))}deg;--d:${Math.round(d)}ms;--t:${Math.round(t)}ms"></i>`;
    }
    o.innerHTML = h; document.body.appendChild(o); setTimeout(() => { try { o.remove(); } catch (e) { elog(e); } }, ms);
    return true;
  } catch (e) { elog(e); return false; }
}
/* Nach jedem Zeichnen (render, 49): 1. Jahresrückblick offen: einmal je Öffnen der kurze Auftakt, nicht bei jedem Neuzeichnen der offenen
   Seite. 2. Startseite mit Jahres-Hinweis (data-rck „j<Jahr>“): Konfetti genau einmal je Jahr, Merker S.rcKonf {j2026:1}, gesetzt sobald es
   läuft. Liegt ein Fenster davor (wnBusy, z. B. „Neu in dieser Version“) oder ist die App im Hintergrund, wartet es auf das nächste Zeichnen. */
function rcKonfNach(){
  try {
    if (!S.p || S.step !== 0) { rcKonfAuf = false; return; }
    const jahr = pg === 'rc-y' && !!document.querySelector('#fx-rgk.rg-kopf');
    if (!jahr) rcKonfAuf = false;
    rcAufleuchten();
    if (document.hidden || (typeof wnBusy === 'function' && wnBusy())) return;
    if (jahr) { if (!rcKonfAuf) { rcKonfAuf = true; if (rcKonfetti(true) || document.getElementById('rc-kf')) rcAufleuchten('fx-rgk'); } return; }
    const el = document.getElementById('rc-hw'), k = el ? el.getAttribute('data-rck') || '' : '';
    if (!/^j\d{4}$/.test(k) || (S.rcKonf && S.rcKonf[k])) return;
    if (rcKonfetti(false)) { rcAufleuchten('rc-hw'); const m = {...(S.rcKonf && typeof S.rcKonf === 'object' ? S.rcKonf : {}), [k]:1}, ks = Object.keys(m); ks.slice(0, Math.max(0, ks.length - 10)).forEach(x => delete m[x]); S.rcKonf = m; save(); }
  } catch (e) { elog(e); }
}
/* „Wusstest du schon?“ (rchinweis): steht gerade ein Hinweis oben, dorthin; sonst zur Liste aller Rückblicke unter Status */
function rcHinweisDyk(){ let h = null; try { h = rcHinweisAkt(); } catch (e) { elog(e); } if (h) { navGo(); dykFocus('rc-hw'); } else { navGo('state'); goPg('rc'); } }
/* seit F89 ohne Aufrufer (die Karten mit „Gesehen“ sind entfallen, S.rcSeen wird nirgends mehr gelesen); bleibt für Altdaten stehen */
function rcDone(k, keep){ S.rcSeen = {...(S.rcSeen || {}), [k]:1}; save(); if (!keep) render(); }
const RC_PAGES = {rc:() => rcPage(), 'rc-w':() => rcWeekPage(), 'rc-m':() => { rcArchSync(); return rcMonth(rcSel.m || rcPrevMon(iso(0).slice(0, 7))); }, 'rc-y':() => { rcArchSync(); return rcYear(rcSel.y || Number(iso(0).slice(0, 4))); }};
const RC_T = {rc:'Rückblicke', 'rc-w':'Wochenrückblick', 'rc-m':'Monatsrückblick', 'rc-y':'Jahresrückblick'};
/* F52: Seitentitel der Rückblicke in Großbuchstaben passen bei 375 pt nicht in eine Zeile; statt mitten im Wort trennt ein
   weiches Trennzeichen an der Wortfuge („WOCHEN-RÜCKBLICK“). Schon übersetzt (Englisch hat ein Leerzeichen), darum data-noi18n. */
const rcTitelHy = t => `<span data-noi18n>${esc(trTxt(t)).replace(/^(Wochen|Monats|Jahres)(rückblick)$/, '$1&shy;$2')}</span>`;
Object.assign(IA_PAR, {rc:'state', 'rc-w':'rc', 'rc-m':'rc', 'rc-y':'rc'});
ST_ICO.rc = '<path d="M4 5h16v15H4z"/><path d="M4 9h16M9 3v4M15 3v4"/><path d="M8 13h3M8 16h6"/>';
function rcSub(){ try { const W = rcWeeks().filter(r => !r.live).map(wdAnz), last = W[W.length - 1], m = rcPrevMon(iso(0).slice(0, 7)); return [last ? `Woche ${last.w}: ${rcNdAnz(last)}/${last.n}` : '', (S.arch || []).some(a => rcMonKey(a.d) === m) ? RC_MON[Number(m.slice(5)) - 1] : '', 'Jahr'].filter(Boolean).join(' · '); } catch (e) { elog(e); return 'Woche, Monat, Jahr'; } }
/* Kurzer Ausblick für den Wochenrückblick auf der Startseite */
function rcNext(){ try { if (!S.plan) return ''; const L = S.plan.map((x, i) => [x, i]).filter(([x]) => x && x.m && (HARD.includes(x.t) || x.t === 'long' || x.t === 'race' || x.t === 'test')).slice(0, 2); return L.length ? `Diese Woche wichtig: ${L.map(([x, i]) => `„${rcN(x.n)}“ am ${DAYS[i]}`).join(', ')}.` : ''; } catch (e) { elog(e); return ''; } }
/* Bestehende Pläne: fehlender Start-Fitnesstest in der laufenden Woche nachtragen (einmalig) */
/* Gesperrter Tag: dort setzt die Automatik nie einen Fitness-Check ein (die Sperre sieht sonst wie ein freier Ruhetag aus) */
const tdSperre = j => !!((S.blocked || {})[j] || (S.plan[j] && S.plan[j].blocked));
/* Tage, die tdFix und t0Fix für den Check nehmen dürfen: frühestens morgen, nie gesperrt, mit Abstand nach krank, erkältet usw. */
const tdTagOk = (p, j) => j > todayIdx() && !tdSperre(j) && testFrei(addD(wkStart(p, S.wk), j));
/* Gestern nicht hart oder lang (sonst misst der Check zu niedrig); Montag zählt der Sonntag der Vorwoche */
function tdVortagOk(j){ const pp = S.prevPlan, y = j > 0 ? S.plan[j - 1] : pp && pp.w === S.wk - 1 ? (pp.plan || [])[6] : null; return !(y && (isHardS(y) || y.t === 'long')); }
/* Bis Version 244 konnte der Nachholtest eine Sperre überschreiben: Sperre ab heute wiederherstellen, der Check bleibt offen */
function tdSperreHeil(){
  let n = 0; const t = todayIdx();
  (S.plan || []).forEach((x, j) => {
    if (j < t || !x || x.t !== 'test' || !x.adapted || x.blocked || !(S.blocked || {})[j] || S.done[j] || (S.actual && S.actual[j])) return;
    S.plan[j] = {...REST, n:'Tag gesperrt', st:'Du hast diesen Tag für diese Woche gesperrt.', tip:'Du kannst ihn jederzeit wieder freigeben.', blocked:true, held:x.orig && x.orig.m > 0 ? x.orig : null};
    S.log = (S.log || []).filter(l => !(l.day === j && /^Fitness-Check (nachgeholt|eingeplant)$/.test(l.title || ''))); n++;
  });
  if (n) save();
}
function tdFix(p){
  try {
    if (!p || S.step !== 0 || !S.plan || !hasStarted(p)) return; tdSperreHeil();
    /* Vormerkung aus dem Sperren (16a) für einen älteren Check (alt): schon vorher gemacht, also nichts mehr offen */
    if (p.testDue && p.testDue.alt && testDoneSince(p, p.testDue.alt)) { delete p.testDue; if (S.d) delete S.d.testDue; save(); }
    if (p.owedSince == null) { p.owedSince = S.wk; save(); }
    const due = testOwed(p), dueOn = !!due && testDueWeek(p, S.wk);
    /* Testwoche, deren Plan noch ohne Fitness-Check erzeugt wurde (z. B. nur Pendeltage): einmalig nachtragen */
    const curOn = !dueOn && testsOn(p) && testWeeks(p).includes(S.wk) && !testDoneSince(p, S.wk) && !(p.testDue && p.testDue.w === S.wk) && !(p.tdCur || []).includes(S.wk);
    if ((!dueOn && !curOn) || S.plan.some(x => x && x.t === 'test')) return; const due0 = dueOn ? due : '';
    const ok = j => tdTagOk(p, j) && addD(p.start, (S.wk - 1) * 7 + j) >= (due0 || '') && !S.plan[j].parts && !S.done[j] && !(S.actual && S.actual[j]) && p.avail[j] && capOf(p, j) >= 55 && S.plan[j] && !S.plan[j].sub && S.plan[j].feel !== 'sick' && !/^Eventtag/.test(S.plan[j].n || '') && S.plan[j].fu == null;
    if (S.plan.some(x => x && (x.sub || /^Eventtag/.test(x.n || '')))) return;
    const c = [0, 1, 2, 3, 4, 5, 6].filter(ok), j = c.find(q => HARD.includes(S.plan[q].t)) ?? c.find(q => ['base', 'rec', 'tempo'].includes(S.plan[q].t) && tdVortagOk(q)) ?? c.find(q => S.plan[q].t === 'long') ?? c.find(q => !S.plan[q].m && tdVortagOk(q));
    if (curOn) { p.tdCur = [...(p.tdCur || []), S.wk]; save(); }
    if (j == null) return;
    S.plan[j] = {...TESTX(), ...(dueOn ? {n:p.testArt === 'ramp' ? 'Fitness-Check (nachgeholt): Rampentest' : 'Fitness-Check (nachgeholt): 20-Min-Test'} : {}), adapted:true, orig:S.plan[j].m ? S.plan[j] : undefined};
    S.log.unshift(dueOn ? {title:'Fitness-Check nachgeholt', day:j, text:`Der ausgefallene Fitness-Check steht jetzt am ${DAYS[j]}.`} : {title:'Fitness-Check eingeplant', day:j, text:`Der Fitness-Check dieser Woche fehlte im Plan. Er steht jetzt am ${DAYS[j]}.`}); flashIdx = j; save();
  } catch (e) { elog(e); }
}
function t0Fix(p){
  try {
    if (!p || !p.test0 || p.t0fix || !S.plan || S.step !== 0 || Object.keys(p.res || {}).length || !testWeeks(p).includes(S.wk) || S.wk > 2) return;
    if (S.plan.some(x => x && x.t === 'test')) { p.t0fix = 1; return; }
    const cand = S.plan.map((x, j) => ({x, j})).filter(({x, j}) => tdTagOk(p, j) && !S.done[j] && !(S.actual && S.actual[j]) && p.avail[j] && capOf(p, j) >= 55 && !x.sub && !/^Eventtag/.test(x.n || ''));
    const pick = cand.find(({x}) => HARD.includes(x.t)) || cand.find(({x, j}) => (x.t === 'base' || x.t === 'rec') && tdVortagOk(j)) || cand.find(({x}) => x.t === 'long') || cand.find(({x, j}) => !x.m && tdVortagOk(j));
    p.t0fix = 1;
    if (pick) { S.plan[pick.j] = {...TESTX(), orig:S.plan[pick.j].m ? S.plan[pick.j] : undefined}; S.log.unshift({title:'Fitnesstest eingeplant', day:pick.j, text:`Dein Fitnesstest zu Beginn fehlte in dieser Woche. Er steht jetzt am ${DAYS[pick.j]}.`}); }
    save();
  } catch (e) { elog(e); }
}
/* ---------- Anforderungsprofil für die ganze Saison ----------
   Jedes Event bekommt ein eigenes Profil (Typ, Dauer, Anforderungen). Die Saisonübersicht zeigt alle A- und B-Events
   nebeneinander und fasst zusammen, was die Saison insgesamt verlangt. Für jedes A-Event richtet sich das Training im
   Abschnitt davor nach dessen Profil (segP). */
function segP(p, ev){
  if (!ev || ev.main) return p;
  const s = (p.subs || []).find(x => x.id === ev.id) || {name:ev.name, date:ev.date}, e = EVS.find(x => (x.n + (x.v ? ' ' + x.v : '')) === s.name);
  return {...p, evId:e ? e.id : '', eventName:s.name, eventDate:s.date, dist:Number(s.dist) || (e ? e.km : 0), hm:Number(s.hm) || (e && e.hm != null ? e.hm : 0), course:undefined, targetTime:'', fmt:undefined, startTime:undefined, _seg:1};
}
function seasonEvs(p){
  const A = [], main = {id:'main', name:p.eventName || 'Hauptevent', date:p.eventDate, prio:'A', main:true, pp:p};
  (p.subs || []).filter(s => s.date < p.eventDate).forEach(s => { const pp = segP(p, {id:s.id, name:s.name, date:s.date}); A.push({id:s.id, name:s.name, date:s.date, prio:s.prio || 'C', pp}); });
  return [...A, main].sort((a, b) => a.date.localeCompare(b.date)).map(x => ({...x, r:(() => { try { return evProfile(x.pp); } catch (e) { elog(e); return null; } })()}));
}
let epSel = 'main';
const EP_DIM = [['dur', 'Ausdauer'], ['lng', 'Lange Anstiege'], ['med', 'Mittlere Anstiege'], ['spr', 'Spritzigkeit'], ['tmp', 'Tempohärte']];
function epBars(sc){ return `<div class="ga-ep flex gap-1" aria-hidden="true">${EP_DIM.map(([k, l]) => `<span title="${esc(l)}" style="display:inline-block;width:10px;height:${esc(4 + (sc[k] || 0) * 5)}px;align-self:flex-end;background:${esc(sc[k] >= 3 ? 'var(--teal)' : sc[k] >= 2 ? 'var(--ice)' : 'var(--line)')}"></span>`).join('')}</div>`; }
function epPage(){
  const p = S.p, all = seasonEvs(p), multi = all.length > 1;
  if (!multi) return iaNoHead(evProfCard(p, false, 2)) || egOhneStrecke('Mit Distanz und Höhenmetern zeigt die App, was dein Event verlangt.');
  const L = all.filter(x => x.r), peaks = L.filter(x => x.prio === 'A'), focus = peaks.length ? peaks : L;
  if (!L.find(x => x.id === epSel)) epSel = 'main';
  /* 1. Saison im Überblick */
  const rows = L.map(x => `<button class="flex w-full items-center gap-2 py-2.5 text-left text-sm" style="background:none;border:0;border-top:1px solid var(--line)" onclick="epSel='${ja(x.id)}';render();setTimeout(()=>{const el=document.getElementById('ep-det');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})},40)">${prioBadge(x.prio)}<span class="min-w-0 flex-1"><b data-noi18n>${esc(x.name)}</b>${x.main ? ' <span class="text-xs" style="color:var(--teal)">Höhepunkt</span>' : ''}<br><span class="text-xs" style="color:var(--mute)"><span>${fmt(x.date)}</span> · <span>${EVTY[x.r.ty][0]}</span> · <span>${f1(x.pp.dist)} km${x.pp.hm ? ', ' + Number(x.pp.hm).toLocaleString('de-DE') + ' hm' : ''} · ca. ${hm2(x.r.tev)} Std.</span></span></span>${epBars(x.r.sc)}<span aria-hidden="true" style="color:var(--mute)">›</span></button>`).join('');
  const over = `<section class="panel p-4"><p class="eyebrow">Deine Saison im Überblick</p><p class="mt-1 text-sm" style="color:var(--mute)">${L.length} Events, davon ${peaks.length} ${peaks.length === 1 ? 'Formhöhepunkt' : 'Formhöhepunkte'}.</p>${infoK('Was zeigen die Balken?', 'Die Balken zeigen Ausdauer, lange Anstiege, mittlere Anstiege, Spritzigkeit und Tempohärte. Tippe auf ein Event für sein Profil.')}<div class="mt-2">${rows}</div></section>`;
  /* 2. Was die Saison verlangt */
  const mx = k => focus.reduce((a, x) => (x.r.sc[k] || 0) > (a ? a.r.sc[k] || 0 : -1) ? x : a, null);
  const dims = EP_DIM.map(([k, l]) => { const x = mx(k); return {k, l, v:x ? x.r.sc[k] || 0 : 0, x}; });
  const top = dims.filter(d => d.v >= 2).sort((a, b) => b.v - a.v), longest = focus.reduce((a, x) => x.r.tev > a.r.tev ? x : a), types = [...new Set(focus.map(x => x.r.ty))];
  const dots = v => `<span class="ga-pkt" aria-label="${esc(v)} von 3">${[1, 2, 3].map(i => `<span style="display:inline-block;width:14px;height:6px;margin-right:2px;background:${esc(i <= v ? 'var(--teal)' : 'var(--line)')}"></span>`).join('')}</span>`;
  const need = `<section class="panel p-4"><p class="eyebrow">Was deine Saison verlangt</p>
    <div class="mt-2 space-y-1.5">${dims.map(d => `<div class="flex items-center justify-between gap-2 text-sm"><span>${d.l}${d.v >= 2 && d.x ? ` <span class="text-xs" style="color:var(--mute)">(<span data-noi18n>${esc(d.x.name)}</span>)</span>` : ''}</span>${dots(d.v)}</div>`).join('')}</div>
    <p class="mt-3 text-sm">${types.length > 1 ? `Deine Formhöhepunkte sind unterschiedlich: ${types.map(t => EVTY[t][0]).join(', ')}. Deshalb richtet die App das Training vor jedem A-Event nach dessen eigenem Profil aus.` : `Alle Formhöhepunkte sind vom Typ <span>${EVTY[types[0]][0]}</span>. Das Training bleibt über die Saison gleich ausgerichtet und wird von Höhepunkt zu Höhepunkt schärfer.`} Dein längstes Event ist <b data-noi18n>${esc(longest.name)}</b> mit etwa ${hm2(longest.r.tev)} Std. In den Wochen davor werden deine Long Rides am längsten.</p>
    ${top.length ? `<p class="mt-2 text-sm">Am wichtigsten: ${top.slice(0, 2).map((d, i) => i && / /.test(d.l) ? d.l.charAt(0).toLowerCase() + d.l.slice(1) : d.l).join(' und ')}.</p>` : ''}</section>`;
  /* 3. Detail des gewählten Events */
  const x = L.find(q => q.id === epSel) || L[L.length - 1], chips = L.map(q => chip(q.main ? 'Höhepunkt' : q.name.length > 18 ? q.name.slice(0, 17) + '…' : q.name, q.id === x.id, `epSel='${ja(q.id)}';render()`)).join('');
  const role = x.main ? 'Dein Saisonhöhepunkt. Auf ihn läuft die ganze Saison hinaus.' : x.prio === 'A' ? 'Ein Formhöhepunkt. In den Wochen davor richtet sich das Training nach diesem Profil, danach folgt eine Woche Regeneration.' : x.prio === 'B' ? 'Ein B-Rennen: wichtig, aber kein Höhepunkt. Davor gibt es 2 bis 3 ruhigere Tage, danach Erholung. Das Training richtet sich nach dem nächsten A-Event.' : 'Ein C-Rennen: ein harter Trainingstag. Das Training richtet sich nach dem nächsten A-Event.';
  const card = x.prio === 'A' ? iaNoHead(evProfCard(x.pp, false, 2)) : `<section class="panel p-4">${iaNoHead(evProfCard(x.pp, true, 1)).replace('<div class="panel p-4"><p class="eyebrow mb-2">Anforderungsprofil des Events</p>', '').replace(/<\/div>$/, '')}</section>`;
  const det = `<div id="ep-det" class="mt-5"><p class="eyebrow mb-2">Profil je Event</p><div class="flex flex-wrap gap-2">${chips}</div><p class="mt-3 text-sm"><b data-noi18n>${esc(x.name)}</b>, ${fmt(x.date)}. ${role}</p>${!x.main && !x.pp.hm ? fnKlein('Ohne Höhenmeter geschätzt. Trag sie beim Event ein (Events bearbeiten), dann wird das Profil genauer.') : ''}<div class="mt-3">${card}</div></div>`;
  return over + `<div class="mt-4">${need}</div>` + det;
}
function epSub(p){ try { const all = seasonEvs(p).filter(x => x.r), A = all.filter(x => x.prio === 'A'); if (all.length < 2) return null; const ty = [...new Set(A.map(x => x.r.ty))]; return `<span>${A.length} ${A.length === 1 ? 'Formhöhepunkt' : 'Formhöhepunkte'}:</span> ${ty.map(t => `<span>${EVTY[t][0]}</span>`).join(', ')}`; } catch (e) { elog(e); return null; } }
/* ---------- Ernährung und Pacing für alle Events der Saison ----------
   Bei Saisonplänen wählt man oben das Event; Tabs, Mengen und Zeitpunkte richten sich nach dessen Dauer, Profil und
   Datum. Eine Saisonübersicht zeigt pro Event die Strategie und warnt bei kurzen Abständen. */
let efSel = null;
function efList(p){ try { return seasonEvs(p).filter(x => x.r); } catch (e) { elog(e); return []; } }
function efPick(p){ const L = efList(p); if (!L.length) return null; let x = L.find(q => q.id === efSel); if (!x) { x = L.find(q => q.date >= iso(0)) || L[L.length - 1]; efSel = x.id; } return x; }
function efChips(L, x){ return `<div class="flex flex-wrap gap-2">${L.map(q => chip(`${q.prio} · ${q.main ? '<span>Höhepunkt</span>' : '<span data-noi18n>' + esc(q.name.length > 16 ? q.name.slice(0, 15) + '…' : q.name) + '</span>'}`, q.id === x.id, `efSel='${q.id}';evFT=null;render()`)).join('')}</div>`; }
function efStrat(q){
  const t = q.r.tev, gh = t > 150 ? 80 : t > 75 ? 45 : 30, load = (q.prio === 'A' || (q.prio === 'B' && t > 150)) && t > 90;
  return {gh, load, txt:`${t > 75 ? `${gh} g Kohlenhydrate pro Stunde` : 'Ein Gel oder Sportgetränk reicht'}${load ? ', 36 bis 48 Std. vorher Kohlenhydrate laden (10 bis 12 g pro kg und Tag)' : q.prio === 'C' ? ', normal essen wie an einem harten Trainingstag' : ', am Vortag kohlenhydratreich essen'}`};
}
function efOverview(L){
  const rows = L.map((q, i) => { const s = efStrat(q), nx = L[i + 1], gap = nx ? Math.round((new Date(nx.date) - new Date(q.date)) / 864e5) : 99;
    return `<div class="py-2.5 text-sm" style="border-top:1px solid var(--line)"><div class="flex items-center gap-2">${prioBadge(q.prio)}<b class="min-w-0 flex-1" data-noi18n>${esc(q.name)}</b><span class="text-xs" style="color:var(--mute)">${fmt(q.date)}</span></div><p class="mt-1">ca. ${hm2(q.r.tev)} Std.: ${s.txt}.</p>${gap <= 21 ? `<p class="mt-1 text-xs" style="color:#9a6a00">Nur ${gap} ${gap === 1 ? 'Tag' : 'Tage'} bis zum nächsten Event: Nach diesem Rennen die Speicher schnell wieder füllen (in den ersten 4 Stunden 1–1,2 g Kohlenhydrate pro kg und Stunde plus Eiweiß) und in den Tagen danach nicht wenig essen.</p>` : ''}</div>`; }).join('');
  return `<section class="panel p-4"><p class="eyebrow">Ernährung über die Saison</p><div class="mt-2">${rows}</div></section>`;
}
function efFuelPage(){
  const p = S.p, L = efList(p); if (L.length < 2) return null;
  const x = efPick(p), pp = x.pp, days = egTage(x.date);
  if (evFT === null) evFT = egReiter(x.date);
  const tabs = ['Vorbereitung', 'Renntag', 'Danach'].map((t, k) => chip(t, evFT === k, `evFT=${ja(k)};render()`)).join('');
  const s0 = efStrat(x); let body = ''; evFTon = true; try { body = eventFuelPlan(s0.load ? pp : {...pp, _noLoad:1}); } catch (e) { elog(e); } evFTon = false; if (evFT !== 1 && body.indexOf('<!--st-->') > 0) body = body.slice(body.indexOf('<!--st-->'));
  const note = x.prio === 'C' ? '<p class="mt-2 p-2.5 text-xs" style="background:var(--tint)">C-Rennen: Kein Kohlenhydratladen nötig. Iss am Vortag normal und nutze das Rennen, um deine Verpflegung für die wichtigen Events zu testen.</p>' : x.prio === 'B' && x.r.tev <= 150 ? '<p class="mt-2 p-2.5 text-xs" style="background:var(--tint)">B-Rennen unter 2,5 Std.: Ein kohlenhydratreicher Vortag reicht, richtiges Laden lohnt sich erst bei längeren Rennen.</p>' : '';
  return efOverview(L) + `<section class="panel mt-4 p-4" id="ef-det"><p class="eyebrow mb-2">Plan für ein Event</p>${efChips(L, x)}<p class="mt-3 text-sm"><b data-noi18n>${esc(x.name)}</b>, ${fmt(x.date)}${days > 0 ? `, in ${days} ${days === 1 ? 'Tag' : 'Tagen'}` : days ? '' : ', heute'}</p>${note}<div class="mt-3 flex flex-wrap gap-2">${tabs}</div><div class="mt-3 text-sm">${body}</div></section>`;
}
/* ---------- F17: Zielzeit, Form und Pacing für jedes Event der Saison ----------
   Je Event (A, B, C und Hauptevent) rechnet die App mit denselben Modellen wie beim Hauptevent:
   - FTP am Eventtag: ftpProj (Faustmodell des Plan-Checks) mit dem Mittel der geplanten Stunden über die Wochen bis dorthin.
   - Zielzeit: Leistungsbilanz nach Martin et al. 1998 (evTime) mit dieser FTP, Gewicht, Distanz, Höhenmetern und dem
     Windschatten der Event-Art: Rennen/Jedermann im Feld (Peloton), RTF in der Gruppe, Zeitfahren solo.
   - Ambitioniert: das Höhere aus oberem empfohlenem Wochenumfang (wie ambTarget, höchstens 14 Std.) und der oberen
     Spanne der FTP-Prognose (gutes Ansprechen auf das Training).
   - Form am Eventtag: Fitness (CTL) und Form (TSB) aus der Formkurve (vzRows), sobald genug Fahrten vorliegen.
   - Pacing (F82): heutige FTP und Fahrzeit aus evProfile, dieselben Zeilen wie auf der Pacing-Seite (egPaceRows). Haltbarer Anteil der FTP über die Dauer, IF = 1 − 0,10 · ln(Std.); im Flachen IF − 8 bis IF,
     am Berg bis IF + 10 Prozentpunkte. Ohne Wattmesser Puls in % des Schwellenpulses (Friel: Zone 2 81–89 %,
     Zone 3 90–93 %, Zone 4 94–99 %), gewählt nach der Dauer.
   Fehlen Distanz oder Höhenmeter, fragt die App einmal danach (Karte in der Saisonübersicht) und rät nicht. */
const EV_KIND = {race:['Rennen', 'pel'], jed:['Jedermann', 'pel'], rtf:['RTF', 'grp'], tt:['Zeitfahren', 'solo']};
const evKindOf = (s, name) => s && EV_KIND[s.kind] ? s.kind : /zeitfahren|\bezf\b|\bitt\b|time trial/i.test(name || '') ? 'tt' : /\brtf\b|radtourenfahrt|tour\b/i.test(name || '') ? 'rtf' : /jedermann|marathon|gran fondo|granfondo|sportive/i.test(name || '') ? 'jed' : 'race';
function evSrc(p, x){ return x.main ? p : (p.subs || []).find(s => s.id === x.id) || null; }
/* Puls-Pacing nach Dauer (Minuten) in % des Schwellenpulses */
/* Gemeinsame Annahmen für Plan-Check und Saisonprognose (F17: Werte dürfen sich nicht unterscheiden):
   Windschatten: eigene Wahl (draft) zuerst, sonst die gewählte Event-Art; beim Hauptevent ohne beides „Gruppe“ wie bisher im Plan-Check.
   Long-Ride-Abschlag: wie im Plan-Check bis zu 5 % weniger Dauerleistung bei Events über 3 Std., wenn der längste Ride kurz ist.
   Trainingswochen bis zum Event: einschließlich der laufenden Woche. */
const evDraftOf = (src, kind, main) => src && src.draft ? src.draft : main && !(src && src.kind) ? 'grp' : EV_KIND[kind][1];
/* Paket C: Abschlag d (ifEv) und pen zusammen höchstens 10 % gegenüber IF(T), sonst würde doppelt abgezogen */
const evPen = (tev, maxL) => tev > 180 ? Math.max(0, Math.min(.05, (.7 - maxL / Math.min(tev, 420)) * .25, 1 - .9 * ifEv(tev, 0) / ifEv(tev))) : 0;
const evWeeks = (p, ds, cw) => Math.max(0, seasWk(p, ds) - cw + 1);
const evHrPct = t => t > 300 ? [78, 85] : t > 180 ? [81, 89] : t > 90 ? [85, 92] : [90, 96];
/* F68: o = {cw, ftp} rechnet die Prognose wie zum Planstart nach (Woche 1, FTP zu Beginn); ohne o unverändert. R0: schon geholte Formreihe (formRows), damit eine Seite sie nur einmal rechnet */
function seasonForecast(p, o0, R0){
  if (!p || p.goal !== 'event') return [];
  let L = []; try { L = seasonEvs(p); } catch (e) { elog(e); return []; }
  const st = planStats(p), live = hasStarted(p), cw = o0 && o0.cw ? o0.cw : live ? curWeek(p) : 1, kg = kgOf(p), today = iso(0), pf = o0 && o0.ftp > 0 ? {...p, ftp:o0.ftp} : p;
  let R = R0 || null; if (!o0 && !R) try { R = formRows(p); } catch (e) { elog(e); } /* gemeinsame Formreihe: Formkurve, sonst Planrechnung (11-saison-check.js) */
  const rt = hAv(p) > 0 && st.hAvg > 0 ? Math.min(1, st.hAvg / hAv(p)) : .87;
  return L.map(x => {
    const src = evSrc(p, x), pp = x.pp, kind = evKindOf(src, x.name), dr = evDraftOf(src, kind, x.main), past = x.date < today;
    const miss = !(pp.dist > 0) ? 'dist' : !(pp.hm > 0) && !(src && src.hm0) ? 'hm' : '';
    const o = {id:x.id, name:x.name, date:x.date, prio:x.prio, main:!!x.main, kind, past, miss, dist:pp.dist || 0, hm:pp.hm || 0, days:Math.round((dOnly(x.date) - dOnly(today)) / 864e5)};
    if (past) return o;
    const weeks = evWeeks(p, x.date, cw), tev = x.r ? x.r.tev : 180, pen = evPen(tev, st.maxL);
    try { const pj = ftpProj(pf, st.hAvg, weeks); o.ftp = Math.round(pj.mid); o.ftpLo = Math.round(pj.lo); o.ftpHi = Math.round(pj.hi); } catch (e) { elog(e); }
    if (!miss && o.ftp) {
      try { const lm = levMult(pp, tev), q = {...pp, targetTime:'5:00', draft:dr};
        const t = evTime({...q, _prec:true}, o.ftp * (1 - pen) * lm, kg, dr); if (t) { o.tRaw = Math.round(t * 10) / 10; o.t = Math.ceil(t / 5) * 5; o.kmh = pp.dist / (o.t / 60); }
        /* ambitioniert: oberer empfohlener Umfang oder obere Spanne der FTP-Prognose (gutes Ansprechen auf Training), das Höhere */
        const hv = Math.min(14, Math.max(hAv(p), hRec(pp, tev)[1])), pa = ftpProj(pf, hv * rt, weeks), ta = evTime(q, Math.max(pa.mid, o.ftpHi || 0) * (1 - pen) * lm, kg, dr);
        if (ta && (!o.t || ta < o.t)) o.tAmb = Math.floor(ta / 5) * 5; } catch (e) { elog(e); }
    }
    /* F31, F82: Pacing je Art mit heutiger FTP und der Fahrzeit der Pacing-Seite, nie mit Prognose oder Zielzeit; ohne Strecke keins */
    o.pace = x.r ? evPace(kind, x.r.tev, pp.ftp, src && src.draft) : null; if (x.r) { o.pTev = x.r.tev; o.pFtp = pp.ftp; }
    const lt = p.lthr || 0; if (x.r && p.noPwr && lt) { const h = evHrPct(x.r.tev); o.hr = {lo:Math.round(lt * h[0] / 100), hi:Math.round(lt * h[1] / 100)}; }
    const row = R && R.rows.find(r => r.day === x.date); if (row) o.form = {ctl:Math.round(row.ctl), ctl0:Math.round(row.ctl0), tsb:Math.round(row.tsb)};
    o.taper = x.main ? 'volles Tapering (1 bis 2 Wochen weniger Umfang)' : x.prio === 'A' ? 'Tapering über 3 Tage, danach eine lockere Woche' : x.prio === 'B' ? 'kurzes Tapering (3 Tage)' : 'kein Tapering, normal weiter trainieren';
    return o;
  });
}
/* Eingaben aus der Saisonübersicht: Event-Art, fehlende Distanz/Höhenmeter (einmal fragen) */
function evSet(id, k, v){
  const p = S.p; if (!p) return; const tgt = id === 'main' ? [p, S.d] : [(p.subs || []).find(s => s.id === id), ((S.d && S.d.subs) || []).find(s => s.id === id)];
  tgt.forEach(s => { if (!s) return;
    if (k === 'kind' && EV_KIND[v]) s.kind = v;
    if (k === 'dist') { const n = Math.round(wfNum(v) * 10) / 10; if (n > 0 && n < 2000) s.dist = n; }
    if (k === 'hm') { const n = Math.round(wfNum(v)); if (n >= 0 && n < 20000) { s.hm = n; s.hm0 = n === 0; } }
    if (k === 'skip') s.askSkip = 1; });
  save(); render();
}
function evSeasonPage(){
  const p = S.p, F = seasonForecast(p); if (!F.length) return '';
  const ask = F.find(o => !o.past && o.miss && !(evSrc(p, o) || {}).askSkip);
  const askCard = ask ? `<section class="panel p-4" style="border-left:3px solid var(--teal)"><p class="font-semibold">Angaben zu <span data-noi18n>${esc(ask.name)}</span>${fnMark()}</p>${fnStern(`Für Zielzeit und Pacing braucht die App ${ask.miss === 'dist' ? 'Distanz und Höhenmeter' : 'die Höhenmeter'}. Sie schätzt sie nicht. Die Dauer des Eventtags im Plan richtet sich danach.`)}
    <div class="mt-3 grid grid-cols-2 gap-3">${field('Distanz (km)', `<input type="text" inputmode="decimal" class="inp" style="min-height:44px" value="${esc(ask.dist || '')}" onchange="evSet('${ja(ask.id)}','dist',this.value)">`)}${field('Höhenmeter', `<input type="text" inputmode="numeric" class="inp" style="min-height:44px" value="${esc(ask.hm || '')}" onchange="evSet('${ja(ask.id)}','hm',this.value)">`)}</div>
    <button class="ghost mt-3 !w-auto !px-3 text-sm" style="min-height:44px" onclick="evSet('${ja(ask.id)}','skip')">Später</button></section>` : '';
  const noForm = (() => { const R = formRows(p); return ''; })();
  return askCard + `<section class="panel p-4"><p class="eyebrow">Alle Events der Saison${fnMark()}</p>${infoK('Wie rechnet die App?', 'Die Zielzeit rechnet mit deiner erwarteten FTP am Eventtag, das Pacing mit deiner heutigen. Die Art des Events bestimmt den Windschatten: Rennen und Jedermann im Feld, RTF in der Gruppe, Zeitfahren solo.')}<div class="evlist mt-3">${(L => F.map(o => evCard(o, L)).join(''))(efList(p))}</div>${F.some(o => o.form && !o.past) ? `<p class="ps-xs" data-noi18n>${evFit0T()}</p>` : ''}${evAddBtn()}${noForm}
    ${fnStern('Modell: Leistungsbilanz nach Martin et al. 1998, etwa ±10 %. FTP-Prognose: Faustmodell des Plan-Checks. Pacing: haltbarer Anteil der FTP über die Dauer.')}</section>`;
}
