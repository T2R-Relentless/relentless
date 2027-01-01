/* Tageswechsel bei geöffneter App: neu aufbauen, sobald ein neuer Tag beginnt oder die App wieder sichtbar wird */
let _rDay = null;
function dayTick(){ const d = lstr(new Date()); if (d === _rDay) return; const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !document.hidden) return; render(); ppNach('tag'); /* F90: nach dem Tageswechsel prüfen, ob der Plan noch passt (nie in render) */ }
setInterval(dayTick, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) dayTick(); }); window.addEventListener('focus', dayTick); window.addEventListener('pageshow', dayTick);
function render(){
  const _fk = fkOf(document.activeElement), _fs = (() => { try { const a = document.activeElement; return a && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null; } catch (e) { elog(e); return null; } })();
  { const d = lstr(new Date()); wtTagNeu(_rDay && _rDay !== d); _rDay = d; } /* F70 */
  if (S && S.lang == null) S.lang = /^de/i.test(navigator.language || 'de') ? 'de' : 'en';
  themeApply(); try { if (S.p && S.step === 0) ftpTrack(); } catch (e) { elog(e); }
  syncNames();
  try { normDays(S.d); if (S.p) normDays(S.p); } catch (e) { elog(e); }
  if (S.d && S.d.perDay && S.d.mode !== 'light' && S.d.dayMin && S.d.avail) S.d.hours = Math.max(.5, dsum(S.d) / 60);
  if (S.p && S.p.perDay && S.p.dayMin && S.p.avail) S.p.hours = Math.max(.5, dsum(S.p) / 60);
  if (S.p && S.step === 0) { S.blocked = S.blocked || {}; const w = curWeek(S.p); whSnap(w); if (S.wk !== w || !S.plan || S.v !== 3 || S.plan.some(x => HARD.includes(x.t) && !x.iv && !x.adapted)) { S.v = 3; S.blocked = {}; if (S.plan && S.wk && S.wk !== w) { S.prevPlan = {w:S.wk, plan:S.plan, done:S.done || {}, pid:S.pid || null}; /* pid: prevPlan bleibt beim Planwechsel stehen (nicht in PLAN_KEYS), 13a prüft die Zugehörigkeit */ try { lgArchive(); } catch (e) { elog(e); } } S.wk = w; S.plan = genWeek(S.p, w); S.done = {}; S.log = []; S.note = ''; S.actual = {}; save(); } }
  try { if (S.p && S.step === 0 && typeof rccFest === 'function' && rccFest()) save(); } catch (e) { elog(e); } /* F86: Lage und Tagesstatus der Vorwoche festhalten (31b) */
  exeTeilSync(); /* F73: Pendeln nach einer Fahrt aus- oder wieder eingeschaltet (13a) */
  /* F51: Hinweise oben (.topb) liegen vor dem Kopf, ohne dass er sie überdeckt; die Rückgängig-Leisten schweben unten (.ubars)
     und werden nach der Seite aufgebaut, damit die Coach-Karte ihre eigene Kachel melden kann (bkUndoKarte) */
  bkUndoKarte = 0; evUndoKarte = 0; const _pg = (S.p && S.step === 0) ? dashboard() : onboarding(), _ub = bkUndoBar() + mfUndoBar() + evUndoBar() + siLeiste(); /* F65: Aufnahme und Hinweise der Spracheingabe */
  document.getElementById('app').innerHTML = updBanner() + storeBanner() + (formMsg && S.step ? `<div role="alert" class="topb text-sm" style="background:#fdecea;color:#7a1f17;padding:10px 16px">${esc(formMsg)}</div>` : '') + _pg + (_ub ? `<div class="ubars">${_ub}</div>` : '') + wkModal() + exModal() + sqView() + siModal() + wnModal() + goalModal() + (S.p && S.step === 0 ? evModal() : '') + (exeShow ? exeModal() : (nextCheer(), (m => m || bkModal() || gtModal())(lglModal() || trAskModal() || cheerModal()))); glHide(); postRender(document.getElementById('app')); darkFix(document.getElementById('app')); try { nvKopfAn(); } catch (e) { elog(e); } /* F83: vor den Beobachtern messen */ gaLauf(); /* F79: Aufbau der Grafiken */ exAnimStart(); if (S.wx) setTimeout(() => wxFetch(), 0);
  try { document.documentElement.classList.toggle('modal-open', !!document.querySelector('#app .exov')); } catch (e) { elog(e); }
  flashIdx = null; wtMerk(); fkAfter(_fk, _fs);
  try { nvhSoon(); } catch (e) { elog(e); } /* F83: Browser-Verlauf an die Tiefe der Seite angleichen (18) */
  try { egLeiste(); } catch (e) { elog(e); } /* F80: haftende Summe beim Kohlenhydrat-Laden (32b) */
  try { rcKonfNach(); } catch (e) { elog(e); } /* F89: Konfetti zum Jahresrückblick, erst nach dem Zeichnen (32) */
  try { copuSoon(); } catch (e) { elog(e); } /* 18d: Push-Sätze nach Start und Planänderung abgleichen (gebündelt) */
}
(function(){ try { const lib = readLib(), ids = Object.keys(lib.plans);
  if (!S.p && !S.newFrom && ids.length && S.step === 1) { const e = lib.plans[lib.active] || lib.plans[ids[0]]; applySnap(e.snap); S.pid = e.id; S.pname = e.name; S.step = 0; }
  if (S.p && !S.pid) { S.pid = uid(); S.pname = planName(S.p); } dnRein(); save();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { elog(e); } })();
render();
try { if (aeRun()) render(); } catch (e) { elog(e); } /* F42: kleine Entlastungen beim Start, nie in render */
try { dfxRun(); } catch (e) { elog(e); } /* F59: Auswertung der letzten Fahrt beim Öffnen */
ppNach('start'); /* F90: Plan-Abgleich beim Start (46c), nie in render */
try { document.addEventListener('visibilitychange', () => { if (!document.hidden) { aeAfter(); ppNach('tag'); } }); } catch (e) { elog(e); }
gmAuto();
try { trkAuto(); } catch (e) { elog(e); } /* fehlende Strecken still nachladen (27b) */
hgAuto(); /* F55: Gesundheitswerte, nur mit Zustimmung */
try { trInit(); } catch (e) { elog(e); }
try { gtInit(); } catch (e) { elog(e); }
try { updInit(); } catch (e) { elog(e); }
try { wnBoot(); setTimeout(wnCheck, 1500); } catch (e) { elog(e); }
try { bkInit(); } catch (e) { elog(e); }
if ("serviceWorker" in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register("/sw.js").catch(() => {});
