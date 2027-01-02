/* ---------- Backlog 07.11.2026, Punkt 3 (F9): Einheit auf einen anderen Tag verschieben ----------
   Wege: „Verschieben“ in der Tageskarte (Tag als Chip), langes Drücken und Ziehen der Tageszeilen in der Woche, „Andere Einheit heute
   fahren“ auf der Startseite. Ist der Zieltag belegt: Tauschen oder beide an diesem Tag. Danach prüft die App den Plan
   (zwei harte Tage in Folge, Ruhetag weg, Wetter) und macht einen Vorschlag; geändert wird erst nach Bestätigung, mit
   Schnappschuss vorher und „Rückgängig“. Ein Garmin-Workout ist eine Datei ohne Datum: exportiert wird immer die Einheit
   des jeweiligen Tages, sie wandert also mit. Die Bewertung ordnet eine Fahrt der Einheit am Fahrtag zu. */
let mvAsk = null, mvToday = false;
const mvHardish = x => paHard(x);
const mvRide = x => !!x && x.m > 0 && x.t !== 'rest';
/* Zieltage: ab heute, nicht gesperrt, nicht erledigt */
/* B4: Verschieben auch in kommenden Wochen. Woche des Dialogs: mvAsk.w (aktuelle oder kommende Woche) */
const mvFut = w => w != null && S.wk && w > S.wk;
const mvW = () => mvAsk && mvAsk.w != null ? mvAsk.w : S.wk;
const mvPlan = w => mvFut(w) ? genWeek(S.p, w) : S.plan;
const mvLocked = x => !x || x.t === 'race' || /^(Eventtag|Aktivierung)/.test(x.n || '');
const mvTargets = (i, w) => { w = w == null ? (mvAsk && mvAsk.i === i ? mvW() : (typeof strWeek === 'number' ? strWeek : S.wk)) : w;
  if (mvFut(w)) { const P = mvPlan(w), off = (S.ov && S.ov[w] && S.ov[w].off) || {}; return mvLocked(P[i]) ? [] : [0, 1, 2, 3, 4, 5, 6].filter(j => j !== i && !off[j] && !mvLocked(P[j])); }
  return [0, 1, 2, 3, 4, 5, 6].filter(j => j !== i && j >= todayIdx() && !S.blocked[j] && !S.done[j]); };
/* Plan nach dem Verschieben (ohne zu speichern) */
function mvSim(i, j, mode){ return mvSimP(mvPlan(mvW()), i, j, mode); }
function mvSimP(P0, i, j, mode){
  const P = P0.map(x => ({...x})), x = P0[i], y = P0[j];
  if (mode === 'swap') { P[j] = {...unsplit(x), moved:true, from:i}; P[i] = {...unsplit(y), moved:true, from:j}; }
  else if (mode === 'both') { const a = HARD.includes(x.t) || !mvRide(y) ? x : y, o = a === x ? y : x, A = wkAblWeg(a), O = wkAblWeg(o); /* F71: hintereinander ohne Sprints und Trittfrequenzblöcke, both behält die Originale */
    P[j] = wkAblMerk({...wkAblWeg(unsplit(a)), m:a.m + o.m, n:`${A.n} + ${O.n}`, st:`${A.st || ''} Danach ${O.n} anhängen (${mm(o.m)}).`, moved:true, from:i, both:{a:{...a}, b:{...o}}}, `${wkAblSigN(a)} + ${wkAblSigN(o)}`); delete P[j].comRest; /* F70: Pendeln aus darf die andere Einheit nicht löschen */ P[i] = {...REST}; }
  else { P[j] = {...unsplit(x), moved:true, from:i}; P[i] = {...REST}; }
  [i, j].forEach(k => { if (P[k] && P[k].wpRep) { P[k] = {...P[k]}; delete P[k].wpRep; } }); /* F45: Ersatzvermerk gilt nur am Platz der Sperre */
  return P;
}
/* Prüfung als Vorschlag: neue harte Doppeltage, wegfallender Ruhetag, Wetter am neuen Tag */
function mvCheck(i, j, mode){ const w = mvW(); return paCheck(mvSim(i, j, mode), mvPlan(w), mvFut(w) ? {w} : {day:j, w}); }
function mvAskGo(i){ mvAsk = {i, step:'day', w:typeof strWeek === 'number' ? strWeek : S.wk}; render(); }
function mvClose(){ mvAsk = null; render(); }
function mvPickDay(i, j){
  if (!mvAsk || mvAsk.i !== i) mvAsk = {i, w:typeof strWeek === 'number' ? strWeek : S.wk};
  mvAsk.j = j;
  if (mvRide(mvPlan(mvW())[j])) { mvAsk.step = 'occ'; return render(); }
  mvMode('move');
}
/* F70: Eigenes Verschieben (Ziehen, „Verschieben“, „Andere Einheit heute“) prüft mit den vollen Regeln (wpSwapCheck: Fitness-Check, Abstand,
   Tapering, Krankheit, Sperren) und führt mit wpDoSwap aus (a.wp); Vorschläge des Coachs (a.co) weiter mit mvCheck und mvDo. */
function mvMode(mode){ const a = mvAsk; if (!a || (a.co && mode === 'both')) return; a.mode = mode; /* F39: aus dem Coach nie „beide an einem Tag“ (V4) */
  const c = a.co ? mvCheck(a.i, a.j, mode) : wpSwapCheck(mvW(), a.i, a.j, mode === 'both'); a.wp = !a.co; if (c.no) { a.step = 'no'; a.t = c.no; return render(); } if (!c.warns.length) return mvDo(false); a.step = 'warn'; a.warns = c.warns; a.easy = c.easy; render(); }
const mvEasy = o => ({...D('base', 'Grundlage Z2', Math.min(75, o.m), 56, 72, '90 U/min', `Locker in Zone 2 statt „${o.n}“, weil sonst zwei harte Tage aufeinander folgen.`, 'Zwei harte Tage hintereinander kosten mehr, als sie bringen.'), adapted:true, orig:o});
function mvDo(easy){
  const a = mvAsk; if (!a) return; if (a.wp && a.mode !== 'both') { const w = mvW(); mvAsk = null; mvToday = false; return wpDoSwap(w, a.i, a.j, a.mode, easy && a.easy != null ? a.easy : null); }
  const w = mvW(), P0 = mvPlan(w), x = P0[a.i], y = P0[a.j];
  bkPre(a.co && typeof CO_KN !== 'undefined' ? 'Vom Coach vorgeschlagen: ' + CO_KN[a.co] : 'Vor dem Verschieben einer Einheit');
  /* F39: Coach-Vorschlag gilt erst mit der Ausführung als genutzt (ein Vorschlag pro Tag), Abbrechen verbraucht ihn nicht */
  if (a.co && S.coach) { S.coach.act = {d:iso(0), r:a.cor || '', k:a.co}; if (a.co === 'mvmiss') S.coach.r10w = S.wk; }
  const txt = a.mode === 'swap' ? `„${x.n}“ und „${y.n}“ haben die Tage getauscht (${DAYS[a.i]} ↔ ${DAYS[a.j]}).` : a.mode === 'both' ? `„${x.n}“ wurde von ${DAYS[a.i]} auf ${DAYS[a.j]} gelegt, zusammen mit „${y.n}“.` : `„${x.n}“ wurde von ${DAYS[a.i]} auf ${DAYS[a.j]} verschoben.`;
  if (mvFut(w)) {
    /* kommende Woche: als Änderung dieser Woche speichern, wird bei jedem Erzeugen der Woche wieder angewendet */
    woAdd(w, {op:'mv', i:a.i, j:a.j, mode:a.mode, easy:easy && a.easy != null ? a.easy : null, a:coWuPreSig(w, a.i), b:coWuPreSig(w, a.j), n:x.n}); /* F45: Signatur */
    note(`Woche ${w}: ${DAYS[a.i]} verschoben`, txt + (easy && a.easy != null ? ` ${DAYS[a.easy]} ist dann locker.` : ''), -1);
  } else {
    const P = mvSim(a.i, a.j, a.mode);
    if (easy && a.easy != null) P[a.easy] = mvEasy(P[a.easy]);
    S.plan = P; flashIdx = a.j; woClearCur();
    note(`${DAYS[a.i]} verschoben`, txt + (easy && a.easy != null ? ` ${DAYS[a.easy]} ist jetzt locker.` : ''), -1);
  }
  wtZiel(w, a.j); mvAsk = null; mvToday = false; save(); render();
}
/* Gemeinsamer Rahmen der Dialoge (auch wpModal in 16a) */
const mvBtn = (fn, l, main) => `<button class="${main ? 'btn' : 'ghost'} lbl" style="width:100%;min-height:44px;text-align:center" onclick="${fn}">${l}</button>`;
const mvBox = (t, body, zu, end = 'Abbrechen') => `<div class="exov" role="dialog" aria-modal="true" aria-label="${esc(t)}" onclick="if(event.target===this)${zu}"><div class="exbox"><div class="flex items-start gap-2"><p class="hd flex-1 text-xl font-semibold">${esc(t)}</p><button class="ghost !px-3 !py-1" style="min-width:44px;min-height:44px" aria-label="Schließen" onclick="${zu}">${ic('close', 22)}</button></div>${body}<button class="mt-3 text-sm" style="color:var(--mute);background:none;border:0;min-height:44px" onclick="${zu}">${end}</button></div></div>`;
/* Dialog (Woche und Startseite) */
function mvModal(){
  const a = mvAsk; if (!a || !S.plan) return ''; const MP = mvPlan(mvW()); if (!MP[a.i]) return '';
  const x = MP[a.i], btn = mvBtn;
  if (a.step === 'no') return mvBox('Einheit verschieben', `<p class="mt-2 text-sm">${esc(a.t)}</p>`, 'mvClose()', 'Schließen');
  if (a.step === 'warn' && a.wp && a.mode !== 'both') return mvBox(a.mode === 'swap' ? `${DAYS[a.i]} und ${DAYS[a.j]} tauschen?` : `${DAYS[a.i]} auf ${DAYS[a.j]} verschieben?`, wpWarnUi(a, 'mvDo'), 'mvClose()');
  let body = '';
  if (a.step === 'day') { const L0 = a.co ? mvTargets(a.i, mvW()) : wpZiele(a.i, mvW()), LZ = zwfCheckZiele(mvW(), a.i, L0), L = LZ || L0; /* F95: Fitness-Check nach einem Rennen */
    body = `<p class="mt-2 text-sm">${x.t === 'test' && lang() === 'en' ? '<span data-noi18n>Move fitness check to which day?</span>' : `Auf welchen Tag soll „<span data-noi18n>${esc(x.n)}</span>“?`}</p><div class="mt-3 flex flex-wrap gap-2">${L.map(j => `<button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" onclick="mvPickDay(${ja(a.i)},${ja(j)})">${SD[j]}${mvRide(MP[j]) ? ' · belegt' : ' · frei'}</button>`).join('') || `<span class="text-sm" style="color:var(--mute)">${LZ ? 'Lass ihn aus.' : 'Diese Woche ist kein Tag mehr frei.'}</span>`}</div>`; }
  else if (a.step === 'occ') { const y = MP[a.j];
    body = `<p class="mt-2 text-sm">Am ${DAYS[a.j]} steht schon „<span data-noi18n>${esc(y.n)}</span>“ (${mm(y.m)}).</p><div class="mt-3 space-y-2">${btn("mvMode('swap')", `Tauschen: „${esc(y.n)}“ auf ${DAYS[a.i]}`, true)}${a.co ? '' : btn("mvMode('both')", 'Beide an diesem Tag', false)}</div>`; }
  else if (a.step === 'warn') {
    body = `<div class="mt-2 space-y-2 text-sm">${a.warns.map(w => `<p class="flex gap-2">${ic('warn', 18, 'margin-top:2px;color:var(--teal)')}<span>${w}</span></p>`).join('')}</div><div class="mt-3 space-y-2">${a.easy != null ? btn('mvDo(true)', `Verschieben und ${DAYS[a.easy]} locker fahren`, true) : ''}${btn('mvDo(false)', 'Trotzdem so verschieben', a.easy == null)}</div>`; }
  return mvBox('Einheit verschieben', body, 'mvClose()');
}
/* Startseite: andere Einheit heute fahren */
function mvTodayCard(){
  const p = S.p; if (!p || !hasStarted(p) || !S.plan) return '';
  const t = todayIdx(); if (S.done[t] || S.blocked[t]) return '';
  const L = [0, 1, 2, 3, 4, 5, 6].filter(j => j > t && mvRide(S.plan[j]) && !S.done[j]); if (!L.length) return '';
  return `<section class="panel p-3"><button class="flex w-full items-center gap-2 text-left text-sm font-semibold" style="background:none;border:0;min-height:44px;color:var(--teal)" aria-expanded="${!!mvToday}" onclick="mvToday=!mvToday;render()"><span class="flex-1">Andere Einheit heute fahren</span>${ic(mvToday ? 'chevD' : 'chevR', 20)}</button>${mvToday ? `<div class="mt-1 space-y-2">${L.map(j => `<button class="ghost lbl w-full" style="min-height:44px" onclick="mvAsk={i:${ja(j)},w:S.wk};mvPickDay(${ja(j)},${ja(t)})">${SD[j]} · <span data-noi18n>${esc(S.plan[j].n)}</span> ${mm(S.plan[j].m)}</button>`).join('')}</div>` : ''}</section>`;
}
/* Woche: Tageszeile gedrückt halten und auf einen anderen Tag ziehen (F70). Freier Tag: verschieben; belegter Tag: tauschen, mit denselben
   Prüfungen wie im Dialog (mvMode, wpSwapCheck) und „Rückgängig“. „Beide an einem Tag“ gibt es weiter über „Verschieben“ in der Tageskarte.
   Auf dem Telefon beginnt der Browser beim Bewegen sonst zu scrollen und bricht die Zeigerereignisse ab (pointercancel). Deshalb hält mvZieh das
   Scrollen an, solange gezogen wird; der Handler muss nicht passiv sein und schon vor dem Berühren an der Liste hängen (iOS). */
let mvZiehAn = false;
function mvZieh(l){ if (l) l.addEventListener('touchmove', e => { if (mvZiehAn && e.cancelable) e.preventDefault(); }, {passive:false}); }
/* Hinweis in der gehobenen Zeile: was beim Loslassen passiert (sie verdeckt das Ziel). Direkt gesetzt, ohne render(), deshalb hier zweisprachig. */
function mvZielTxt(j, voll){ return lang() === 'en' ? `${voll ? 'swap with' : 'move to'} ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][j]}` : voll ? `mit ${SD[j]} tauschen` : `auf ${SD[j]} verschieben`; }
(function(){
  /* pid: nur der Finger, der begonnen hat, zählt; jeder weitere bricht ab */
  let tm = null, row = null, src = null, ziele = [], voll = [], sx = 0, sy = 0, sc = 0, px = 0, py = 0, raf = 0, just = false, pid = null, bew = false; /* bew: erst nach echter Bewegung gibt es ein Ziel und Rand-Scrollen */
  const w = () => typeof strWeek === 'number' ? strWeek : S.wk;
  /* In der installierten App scrollt #sc (18 scEl), im Browser das Fenster */
  const lage = () => { const s = scEl(); return s ? s.scrollTop : scrollY; };
  /* Zieltag unter dem Finger, dieselben Ziele wie „Verschieben“ in der Tageskarte (wpZiele), also auch freie Tage */
  const ziel = () => { if (!bew) return null; const t = document.elementFromPoint(px, py), c = t && t.closest && t.closest('[data-ziel]'); return c && ziele.includes(+c.dataset.ziel) ? c : null; };
  const zeig = () => {
    if (!row) return; row.style.transform = `translateY(${Math.round(py - sy + lage() - sc)}px)`; const c = ziel(); document.querySelectorAll('[data-ziel].wt-hin').forEach(q => { if (q !== c) q.classList.remove('wt-hin'); }); if (c) c.classList.add('wt-hin');
    let h = row.querySelector('.wt-was'); if (!c) { if (h) h.remove(); return; }
    if (!h) { h = document.createElement('span'); h.className = 'wt-was'; h.setAttribute('data-noi18n', ''); row.appendChild(h); } const j = +c.dataset.ziel, t = mvZielTxt(j, voll[j]); if (h.textContent !== t) h.textContent = t;
  };
  /* am Rand mitscrollen, damit auch weiter entfernte Tage erreichbar sind: oben unter der Statusleiste, unten über der Menüleiste */
  const lauf = () => { if (!mvZiehAn) return; const s = scEl(), n = document.querySelector('.bnav'), o = nvOben() || (s ? s.getBoundingClientRect().top : 0), u = n ? n.getBoundingClientRect().top : innerHeight;
    const d = !bew ? 0 : py > u - 40 ? 8 : py < o + 90 ? -8 : 0; if (d) { if (s) s.scrollTop += d; else window.scrollBy(0, d); zeig(); } raf = requestAnimationFrame(lauf); };
  const aus = () => { clearTimeout(tm); tm = null; pid = null; bew = false; cancelAnimationFrame(raf); mvZiehAn = false; if (row) { row.classList.remove('wt-zieh'); row.style.transform = ''; const h = row.querySelector('.wt-was'); if (h) h.remove(); } row = null; document.querySelectorAll('.wt-hin,.wt-nein').forEach(q => q.classList.remove('wt-hin', 'wt-nein')); };
  document.addEventListener('pointerdown', e => { if (pid !== null && e.pointerId !== pid) return aus(); const c = e.target.closest && e.target.closest('[data-day]'); if (!c || c.dataset.day === '' || e.isPrimary === false || e.button > 0) return; aus(); pid = e.pointerId; src = +c.dataset.day; sx = px = e.clientX; sy = py = e.clientY; sc = lage();
    tm = setTimeout(() => { tm = null; if (!c.isConnected) return; mvZiehAn = true; row = c; ziele = wpZiele(src, w()); ziele = zwfCheckZiele(w(), src, ziele) || ziele; voll = mvPlan(w()).map(x => mvRide(x)); c.classList.add('wt-zieh'); document.querySelectorAll('[data-ziel]').forEach(q => { if (q !== c && !ziele.includes(+q.dataset.ziel)) q.classList.add('wt-nein'); }); try { navigator.vibrate && navigator.vibrate(15); } catch (er) { elog(er); } raf = requestAnimationFrame(lauf); }, 350); }, {passive:true});
  document.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; if (!mvZiehAn) { if (tm && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) aus(); return; } px = e.clientX; py = e.clientY; if (Math.hypot(px - sx, py - sy) > 10) bew = true; zeig(); });
  /* B3: Den folgenden Klick nur unterdrücken, wenn wirklich auf einen anderen Tag gezogen wurde. Langes Drücken ohne Ziehen bleibt ein normaler Tipp. */
  document.addEventListener('pointerup', e => { if (e.pointerId !== pid) return; if (!mvZiehAn) return aus(); px = e.clientX; py = e.clientY; const c = ziel(), i = src; aus();
    if (c) { const j = +c.dataset.ziel; just = true; setTimeout(() => { just = false; }, 400); mvAsk = {i, j, w:w()}; mvMode(mvRide(mvPlan(mvW())[j]) ? 'swap' : 'move'); } });
  document.addEventListener('pointercancel', e => { if (e.pointerId === pid) aus(); });
  /* App verlassen (Anruf, Mitteilung, Wechsel): sonst bliebe das Scrollen angehalten */
  document.addEventListener('visibilitychange', () => { if (document.hidden) aus(); });
  window.addEventListener('blur', aus);
  document.addEventListener('click', e => { if (just) { e.stopPropagation(); e.preventDefault(); just = false; } }, true);
  document.addEventListener('contextmenu', e => { if ((mvZiehAn || tm) && e.target.closest && e.target.closest('[data-day]')) e.preventDefault(); });
})();
