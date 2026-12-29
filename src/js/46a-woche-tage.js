/* ---------- F70 (Entwurf A2): Wochenseite als Navy-Fläche mit sieben Tageszeilen, darunter EINE Tageskarte (Präfix wt) ----------
   - Fläche (wtHero, #fx-wkd): Zeit und TSS gefahren von geplant, darunter je Tag eine Zeile (Tag, Name, Profil, Dauer).
   - Maßstab: Jedes Profil füllt die Zeile, die Dauer steht rechts als Zahl (Wunsch 22.12.2026). Innerhalb einer Einheit ist die Breite
     streng nach Dauer, die Höhe je % FTP ab 0 ist in der ganzen Woche gleich (wtSkala). Farben, Rampen und Zerlegung kommen aus wkSvg/wkBlocks.
   - Zustand: open = „Details dieses Tages offen“ (wie bisher). wtSel = gewählter Tag {w, i}, nur im Speicher der Seite, nie gesichert.
     wtTag: offener Tag, sonst die Wahl derselben Woche, sonst der Standardtag (wtStd).
   - Markierung (wtInd): ein Element hinter den Zeilen. Es gleitet nur nach wtPick von der zuvor gewählten Zeile zur neuen;
     bei jedem anderen render() steht es sofort richtig, ebenso bei „Bewegung reduzieren“. */
let wtSel = null, wtAkt = 0, wtGl = null, wtIndP = 0, wtRO = null;
const WT_PY = .26, WT_HMAX = 44; /* Pixel je % FTP; größte Profilhöhe in px */
const WT_IC = {ok:'<path d="M4 12l5 5L20 6"/>', adj:'<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.5"/><circle cx="8" cy="16" r="2.5"/>', lock:'<rect x="5" y="11" width="14" height="9"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', plus:'<path d="M12 5v14M5 12h14"/>', reise:'<rect x="4" y="8" width="16" height="12"/><path d="M9 8V4h6v4M9 8v12M15 8v12"/>', ask:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.6v.2"/>', str:MINI.str, mob:MINI.mob, stab:MINI.stab};
const wtIc = (k, t, c) => `<span class="wt-i${c ? ' ' + c : ''}">${svgI(WT_IC[k], 15)}<span class="sr-only">, </span><span class="sr-only">${t}</span></span>`;

/* ---------- Auswahl ---------- */
/* Standardtag: laufende Woche heute (auch Ruhetag), sonst der erste Tag mit Rad-Einheit (Woche 1 erst ab dem Planstart), sonst Montag */
function wtStd(w, cur, plan){
  if (cur) return todayIdx(); const so = w === 1 ? startOff(S.p) : 0;
  return Math.max(0, plan.findIndex((x, i) => i >= so && x && x.m > 0));
}
function wtTag(w, cur, plan){ return open != null ? open : wtSel && wtSel.w === w ? wtSel.i : wtStd(w, cur, plan); }
const wtW = () => vw ?? S.wk;
function wtPick(i){ if (i === wtAkt) return; wtGl = wtIndPos(); if (open != null) open = i; wtSel = {w:wtW(), i}; render(); }
/* Neuer Tag bei offener App (render in 49-start.js): Eine Auswahl von gestern gilt nicht mehr, auch nicht über den Wochenwechsel. Hat gerade jemand
   einen Tag gewählt (wtSel ist seit dem letzten Aufbau neu), bleibt er. */
let wtAlt = null;
function wtTagNeu(neu){ if (neu && vw != null && S.p && S.p.start && vw === curWeek(S.p)) vw = null; /* die offene kommende Woche ist jetzt die laufende */
  if (neu && vw == null && wtSel === (wtAlt && wtAlt.s) && open === (wtAlt && wtAlt.o)) { wtSel = null; open = null; } }
function wtMerk(){ wtAlt = {s:wtSel, o:open}; }
/* Tag der laufenden Woche zeigen (Hinweise, Verschieben); offene Details wechseln mit */
function wtZeig(i, det){ vw = null; wtSel = {w:S.wk, i}; if (det || open != null) open = i; }

/* Zieltag nach dem Verschieben oder Tauschen zeigen, auch in der gerade gezeigten kommenden Woche */
function wtZiel(w, i){ if (w === S.wk) wtZeig(i); else if (wtW() === w) { wtSel = {w, i}; if (open != null) open = i; } }

/* ---------- Zahlen ---------- */
/* Laufende Woche: dieselbe Tagesregel wie hsTz auf „Heute“ (alle Fahrten des Tages, sonst geplanter Wert bei „Erledigt“).
   Vergangene Wochen: alle gespeicherten Fahrten. Kommende Wochen und Wochen ohne Fahrten: nur geplant (null). */
function wtIst(w, cur){
  if (cur) { const z = hsTz(); if (!z) return null; let t = 0;
    S.plan.forEach((x, i) => { if (i > z.t) return; const a = hsTagIst(i); t += a ? a.tss || 0 : S.done && S.done[i] ? tss(x) : 0; });
    return {min:z.sum, tss:Math.round(t), k:'plan'}; }
  if (!(w < S.wk)) return null;
  const L = blWeekRides(w); if (!L.length) return null;
  return {min:Math.round(L.reduce((s, a) => s + (a.sec || 0), 0) / 60), tss:Math.round(L.reduce((s, a) => s + (a.tss || 0), 0)), k:'alle'};
}
/* Echte Fahrzeit des Tages in Minuten (vergangene Wochen: der bewerteten Einheit; 0 = keine Fahrt; ein Haken allein zählt nicht) */
function wtFahrt(w, i, cur){ const a = cur ? hsTagIst(i) : w < S.wk ? exeGet(w, i) : null; return a && a.sec > 0 ? a.sec / 60 : 0; }
function wtDone(w, i, cur){ if (cur) return !!(S.done && S.done[i]) && !exeKommt(i); return w < S.wk && !!(exeGet(w, i) || (S.prevPlan && S.prevPlan.w === w && S.prevPlan.done && S.prevPlan.done[i])); }
/* Offene Rückfrage zur Zuordnung an diesem Tag (gleiche Bedingungen wie die Karte mfDayCard) */
function wtOffen(w, i){
  try { const m = mfMf(), day = wkDay(w, i), g = m.sug && m.sug[day], q = m.ask && m.ask[day];
    if (g && mfRide(g[0]) && mfRide(g[1])) return true;
    if (q && q.open && !q.done && mfUnits(day).some(u => u.key === q.unit)) return true;
    return Object.values(m.stale || {}).some(s => s && ((s.k === 'soft' && w === S.wk) || (s.k === 'x' && s.rec && s.rec.day === day))) && mfDayCard(w, i) != null;
  } catch (e) { elog(e); return false; }
}

/* ---------- Zeilen ---------- */
/* Gemeinsamer Höhenmaßstab der Woche: Pixel je % FTP */
function wtSkala(plan){
  const mx = Math.max(100, ...plan.map(x => wtMax(x)));
  return Math.min(WT_PY, WT_HMAX / mx);
}
const wtMax = x => Math.max(0, ...wkBlocks(x).map(b => Math.max(b.a, b.b)));
/* Profil eines Tages: Zeichenfläche nur so hoch wie der höchste Block, Pixel je % FTP überall gleich (2 px Luft oben zieht wkSvg ab) */
function wtProfil(x, py, ist){
  const mx = wtMax(x); if (!mx) return ''; const M = wkBlocks(x).reduce((s, b) => s + b.d, 0) / 60 || x.m, pc = (m, g) => Math.min(100, m * 100 / g).toFixed(2); let t = 0; /* M = gezeichnete Minuten; nach dem Kürzen durch den Coach kann x.m kleiner sein als die Teile */
  const tr = x.parts ? x.parts.slice(0, -1).map(q => { t += q.m; return `<i class="wt-tr" style="left:${pc(t, M)}%"></i>`; }).join('') : '';
  return `<span class="wt-g" aria-hidden="true"><span class="wt-pf">${wkSvg(x, {mode:'mini', T:M * 60, top:mx, minW:0, h:+(mx * py + 2).toFixed(2)})}${tr}</span>${ist > 0 ? `<i class="wt-ist" style="width:${pc(ist, x.m)}%"></i>` : ''}</span>`;
}
/* Zeile lässt sich ziehen: Einheit ab heute bzw. in einer kommenden Woche, nicht erledigt, kein Event- oder Kranktag */
const wtZieh = (x, i, w, cur) => x.m > 0 && !!S.wk && (cur || w > S.wk) && !mvLocked(x) && !wpSick(x) && !(cur && (i < todayIdx() || S.done[i]));
function wtRow(x, i, w, cur, sel, py){
  const ride = x.m > 0, sm = strMap[i], mb = mobMap[i], heute = cur && i === todayIdx(), day = wkDay(w, i), ist = wtFahrt(w, i, cur);
  const dn = ride && wtDone(w, i, cur), zus = xrOfDay(w, i).length > 0 || mfDayRides(day).some(a => mfIsCommute(a.id)), offen = wtOffen(w, i);
  const mk = !mb ? '' : mb.n === 'Mobilität' ? 'mob' : 'stab', mbN = mk && /^(Mobilität|Stabilität)$/.test(mb.n) ? mb.n : 'Übungen'; /* andere Namen („Ruhetag“, „Nach der Fahrt“) sagen in der Zeile nichts */
  const ic = [dn ? wtIc('ok', 'erledigt', 'wt-iok') : '',
    x.blocked || (!cur && wpOvOff(w, i)) ? wtIc('lock', 'gesperrt') : x.feel === 'sick' ? wtIc('adj', 'Krank') : x.adapted || x.cut || x.soft || x.moved || x.varOf ? wtIc('adj', 'Angepasst') : '',
    ride && sm ? wtIc('str', 'Kraft') : '', ride && mb ? wtIc(mk, mbN) : '', rzBadge(x, day) || rzWpMark(day) ? wtIc('reise', 'Reise') : '', zus ? wtIc('plus', 'Zusätzliche Fahrt') : ''].join('');
  const frei = `<span>${esc(sm && x.n === 'Ruhetag' ? 'Radfrei' : x.n)}</span>${sm ? ` · <span>Kraft ${mm(sm.m)}</span>` : ''}${mb ? ` · <span>${mbN} ${mm(mb.m)}</span>` : ''}`;
  const zieh = wtZieh(x, i, w, cur); /* 37: lange drücken und ziehen; data-ziel = Tag als Ziel, geprüft mit wpZiele */
  return `<button type="button" class="wt-row${heute ? ' wt-heute' : ''}${ride ? '' : ' wt-frei'}${cur && flashIdx === i ? ' flash' : ''}" data-day="${zieh ? i : ''}" data-ziel="${i}" aria-pressed="${sel === i}" style="--b:${i * 60}ms" onclick="wtPick(${ja(i)})"><span class="wt-d"><span aria-hidden="true">${SD[i]}</span><span class="sr-only">${DAYS[i]}</span>${heute ? '<span class="sr-only">, </span><span class="sr-only">Heute</span>' : ''}<span class="sr-only">: </span></span><span class="wt-m"><span class="wt-n"><span class="wt-nm">${ride ? esc(x.n) : frei}</span>${ic}${offen ? `<span class="wt-of">${svgI(WT_IC.ask, 14)}<span class="sr-only">, </span><span>Zuordnung offen</span></span>` : ''}</span>${ride ? wtProfil(x, py, ist) : ''}</span><span class="wt-z">${ride ? `<span class="sr-only">, </span><span aria-hidden="true">${impHm(x.m)}</span><span class="sr-only">${mm(x.m)}</span>` : '<span aria-hidden="true">–</span>'}</span></button>`;
}
/* Pendelzeile unter den Tagen, nur für Pendler: ein Tipp schaltet den Tag um (16a wpComSt). Sa/So nur, solange dort noch Pendeln an ist.
   Ohne umschaltbaren Tag keine Zeile. */
function wtCom(w, plan){
  const L = plan.map((x, i) => ({i, ...wpComSt(w, i, x)})); if (!L.some(q => q.ok)) return '';
  return `<div class="wt-com" role="group" aria-label="Pendeln"><span class="wt-com-l">Pendeln</span>${L.filter(q => q.i < 5 || (q.on && q.ok)).map(q => `<button type="button" class="wt-cb" aria-pressed="${q.on}" onclick="${q.fn}"${q.ok ? '' : ' disabled'}><span class="wt-cp" aria-hidden="true">${q.on ? svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 12) : ''}<span>${SD[q.i]}</span></span><span class="sr-only">${DAYS[q.i]}: Pendeln</span></button>`).join('')}</div>`;
}
function wtHero(p, w, plan, cur, sel, tm, tt){
  const z = wtIst(w, cur), py = wtSkala(plan), an = hsAnimAb('wt-l'), linie = plan.some((x, i) => x.m > 0 && wtFahrt(w, i, cur) > 0);
  const kopf = z ? `<p class="wt-kl">${z.k === 'plan' ? 'Gefahren oder erledigt, mit Zusatzfahrten' : 'Alle Fahrten der Woche, mit Zusatzfahrten'}</p><div class="wt-k"><p><b class="wt-gr">${hgH(z.min)}</b> <span>von ${impHm(tm)} Std.</span></p><p><b>${z.tss}</b> <span>von ~${tt} TSS</span></p></div>`
    : `<p class="wt-kl">Geplant</p><div class="wt-k"><p><b class="wt-gr">${impHm(tm)}</b> <span>Std.</span></p><p><b>~${tt}</b> <span data-noi18n>TSS</span></p></div>`;
  wtAkt = sel;
  return `<div class="wt-hero" id="fx-wkd">${kopf}<div class="wt-l${an >= 0 ? ' wt-anim' : ''}" id="wt-l" role="group" aria-label="Tage der Woche"${an > 0 ? ` style="--hsv:-${Math.round(an)}ms"` : ''}>${wtIndH()}${plan.map((x, i) => wtRow(x, i, w, cur, sel, py)).join('')}</div>${wtCom(w, plan)}<p class="wt-leg"><span>Höhe: % FTP</span> · <span>Farbe: Zone</span>${linie ? ' · <span>Linie: gefahren</span>' : ''}</p>${wkTfLeg(plan.flatMap(x => wkBlocks(x)), 'wt-leg wt-leg2')}${plan.some((x, i) => wtZieh(x, i, w, cur)) ? '<p class="wt-leg wt-leg2">Halten und ziehen: verschieben oder tauschen</p>' : ''}</div>`;
}

/* ---------- Markierung des gewählten Tages (Muster lbcIndSync, senkrecht) ---------- */
function wtIndH(){ if (!wtIndP) { wtIndP = 1; Promise.resolve().then(() => { wtIndP = 0; wtIndSync(); }); } return '<span class="wt-ind" aria-hidden="true"></span>'; }
/* Aktuelle Lage der Markierung, auch mitten im Gleiten */
function wtIndPos(){ const l = document.getElementById('wt-l'), i = l && l.querySelector('.wt-ind'); if (!i) return null; const a = l.getBoundingClientRect(), b = i.getBoundingClientRect(); return b.height ? {y:b.top - a.top, h:b.height} : null; }
function wtIndSync(){
  try {
    const von = wtGl; wtGl = null; if (wtRO) { wtRO.disconnect(); wtRO = null; }
    const l = document.getElementById('wt-l'); if (l && !l._mvz) { l._mvz = 1; mvZieh(l); } const ind = l && l.querySelector('.wt-ind'), R = l ? l.querySelectorAll('.wt-row') : [], z = R[wtAkt]; if (!ind || !z) return;
    const set = r => { ind.style.transform = `translateY(${r.offsetTop}px)`; ind.style.height = r.offsetHeight + 'px'; }, fest = () => { ind.style.transition = 'none'; set(z); };
    let red = false; try { red = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { elog(e); }
    if (von && !red) { ind.style.transition = 'none'; ind.style.transform = `translateY(${von.y}px)`; ind.style.height = von.h + 'px'; void ind.offsetHeight; ind.style.transition = ''; set(z); } else fest();
    /* Größenänderung (Drehen, Schrift geladen): neu setzen; der erste Aufruf nach observe() ist keine Änderung */
    if (typeof ResizeObserver === 'function') { let g = l.offsetWidth + 'x' + l.offsetHeight; wtRO = new ResizeObserver(() => { const n = l.offsetWidth + 'x' + l.offsetHeight; if (n !== g) { g = n; fest(); } }); wtRO.observe(l); }
  } catch (e) { elog(e); }
}
/* „Wusstest du schon?“ und Neuigkeiten: Woche öffnen, Fokus auf dem gewählten Tag */
function wtDyk(){ navGo('week'); dykFocus('fx-wkd', '#wt-l .wt-row[aria-pressed=true]'); }
DYK_FN.wtDyk = () => wtDyk();
/* Hinweise „Verschieben“ (mvAskGo) und „Andere Variante“ (vaOpen): nächster Tag ab heute mit dieser Aktion, sonst in der nächsten Woche; Details offen, Fokus auf dem Knopf */
function wtDykAkt(fn){
  navGo('week'); const tot = phases(S.p).slice(-1)[0].to, st = hasStarted(S.p);
  for (const w of [S.wk, S.wk + 1]) {
    if (w > tot) break; if (w !== S.wk) goWeek(w); const cur = w === S.wk && st;
    const i = viewPlan.findIndex((x, k) => x && x.m > 0 && !(cur && (k < todayIdx() || S.done[k])) && ctl(x, k, cur).includes(`"${fn}(${k})"`));
    if (i >= 0) { wtSel = {w, i}; open = i; dtab[w + '-' + i] = 'ride'; dayAdjOpen = i; render(); return dykFocus('fx-wkt', `#fx-wkt button[onclick="${fn}(${i})"]`); }
  }
  navGo('week'); dykFocus('fx-wkd', '#wt-l .wt-row[aria-pressed=true]');
}
DYK_FN.wtDykAkt = a => wtDykAkt(a);
/* F71, Hinweis „wkabl“ und Neuigkeiten: erster Tag ab heute (sonst nächste Woche) mit Sprints oder vorgegebener Trittfrequenz, Fokus auf der Grafik */
function wtAblTag(stg){
  if (!S.p || !S.plan || !S.wk) return null; const st = hasStarted(S.p), tot = phases(S.p).slice(-1)[0].to;
  for (const w of [S.wk, S.wk + 1]) { if (w > tot) break; const cur = w === S.wk, i = (cur ? S.plan : genWeek(S.p, w)).findIndex((x, k) => x && x.m > 0 && !(cur && st && (k < todayIdx() || (S.done && S.done[k]))) && wkBlocks(x).some(b => stg ? b.k === 'stg' : b.k === 'spr' || b.tfm)); if (i >= 0) return {w, i}; }
  return null;
}
function wtDykAbl(stg){ const z = wtAblTag(stg); navGo('week'); if (!z) return dykFocus('fx-wkd', '#wt-l .wt-row[aria-pressed=true]'); if (z.w !== S.wk) goWeek(z.w); wtSel = z; open = null; render(); dykFocus('fx-wkt', '#fx-wkt .wt-gk'); }
DYK_FN.wtDykAbl = a => wtDykAbl(a); /* a = 'stg', Hinweis „wkstg“: erster Tag mit Steigerungen im Einfahren */
