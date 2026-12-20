/* ---------- F64: Logbuch-Filter: ältere Fahrten leichter finden ----------
   Suchfeld über der Liste (Name der Fahrt bzw. Einheit, Datum wie „12.03.“ oder „12.03.2026“, Monat wie „März“ oder „march“,
   Wochentag) und aufklappbarer Bereich „Filter“ mit Jahr und Monat. Wirkt nur auf die Liste, nicht auf die Grafik; Art-Chips
   (lbF) und Plan-Auswahl (lbPid) bleiben davor. Die Auswahl gilt nur für diesen Besuch der App (wie lbF), nichts wird gespeichert.
   Tippen und Auswahl erneuern nur die Liste (lbfUpd), damit das Feld auf dem iPhone den Fokus behält. lbPage legt dafür die
   ungefilterte Liste und ihren Aufbau in lbfMemo ab. */
let lbfQ = '', lbfY = '', lbfM = '', lbfOpen = false, lbfMemo = null;
const LBF_WD_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/* Suchtext einer Zeile: Namen, Art, Datum in mehreren Schreibweisen, Monat und Wochentag auf Deutsch und Englisch */
function lbfHay(a){
  const l = (S.lb || {})[a.id], d = String(a.day || ''), y = d.slice(0, 4), m = d.slice(5, 7), dd = d.slice(8, 10), mi = +m - 1, wd = (new Date(d + 'T12:00:00').getDay() + 6) % 7;
  return srNorm([a.n, l && l.n, l && l.k === 'x' ? 'Zusätzliche Fahrt extra ride' : '', l && l.k === 'c' ? 'Anfahrt Pendeln commute' : '', a.sq ? 'Übungseinheit Kraft Mobilität strength mobility' : '',
    a.imp ? 'importiert imported' : '', a.in ? 'Rolle indoor' : '', ...(a.grp || []).map(g => g && g.n),
    `${dd}.${m}.${y}`, `${+dd}.${+m}.${y}`, d, `${dd}/${m}/${y}`, `${+dd}/${+m}/${y}`, I_MON[mi], I_MONEN[mi], DAYS[wd], LBF_WD_EN[wd]].filter(Boolean).join(' | '));
}
const lbfN = () => (lbfY ? 1 : 0) + (lbfM ? 1 : 0); /* aktive Filter im Bereich „Filter“ */
const lbfOn = () => !!(lbfQ.trim() || lbfY || lbfM);
function lbfApply(L){
  if (!lbfOn()) return L;
  const toks = srNorm(lbfQ).trim().split(/\s+/).filter(Boolean);
  return L.filter(a => { const d = String(a.day || ''); if (lbfY && d.slice(0, 4) !== lbfY) return false; if (lbfM && d.slice(5, 7) !== lbfM) return false;
    if (!toks.length) return true; const h = lbfHay(a); return toks.every(t => h.includes(t)); });
}
function lbfListH(L){
  if (L.length) return lbfMemo ? lbfMemo.list(L) : '';
  return `<section class="panel p-4"><p class="text-sm" style="color:var(--mute)">Keine Fahrten für diese Suche. Ändere den Suchbegriff oder setze die Filter zurück.</p><button class="ghost mt-3 !w-auto text-sm" style="min-height:44px" onclick="lbfReset()" aria-label="Suche und Filter zurücksetzen">Zurücksetzen</button></section>`;
}
function lbfCnt(n0, n){
  if (!lbfOn() || !n0) return ''; /* leere Liste schon vor der Suche: darunter steht „Keine Fahrten für diesen Filter.“ */
  return `<p class="lbf-cnt text-sm"><span>${n} von ${n0} ${n0 === 1 ? 'Eintrag' : 'Einträgen'}</span><span aria-hidden="true"> · </span><button class="lbf-rs" onclick="lbfReset()" aria-label="Suche und Filter zurücksetzen">Zurücksetzen</button></p>`;
}
const lbfNTxt = () => lbfN() ? ` (${lbfN()})` : '';
function lbfUi(L0, L, Y){
  const ys = [...new Set((Y || L0).map(a => String(a.day || '').slice(0, 4)).filter(y => /^\d{4}$/.test(y)).concat(lbfY ? [lbfY] : []))].sort().reverse();
  const mn = lang() === 'en' ? I_MONEN : I_MON, o = (v, t, s, ni) => `<option value="${esc(v)}"${s ? ' selected' : ''}${ni ? ' data-noi18n' : ''}>${esc(t)}</option>`;
  const yS = `<select id="lbf-y" class="inp lbf-sel" aria-label="Jahr" onchange="lbfSet('y',this.value)"><option value="">Alle Jahre</option>${ys.map(y => o(y, y, y === lbfY)).join('')}</select>`;
  const mS = `<select id="lbf-m" class="inp lbf-sel" aria-label="Monat" onchange="lbfSet('m',this.value)"><option value="">Alle Monate</option>${mn.map((t, i) => o(String(i + 1).padStart(2, '0'), t, String(i + 1).padStart(2, '0') === lbfM, 1)).join('')}</select>`;
  const mk = siMikro('lbfq'); /* F65: Suchbegriff per Sprache */
  return `<div id="fx-lbfs" class="mt-3">${mk ? '<div class="flex items-center gap-2">' : ''}<label class="srf${mk ? ' min-w-0 flex-1' : ''}"><span class="srf-i">${svgI(SR_LUPE, 20)}</span><input type="search" id="lbf-q" class="inp" value="${esc(lbfQ)}" placeholder="${mk ? 'Name oder Datum' : 'Name, Datum oder Monat'}" aria-label="Fahrten durchsuchen" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="60" oninput="lbfIn(this.value)"></label>${mk ? mk + '</div>' : ''}
    <details id="fx-lbf" class="lbf-d mt-2"${lbfOpen || lbfN() ? ' open' : ''} ontoggle="lbfOpen=this.open"><summary class="lbf-sum"><span class="flex-1"><span>Filter</span><span id="lbf-n" data-noi18n>${lbfNTxt()}</span></span><span class="mr-chv" aria-hidden="true" style="display:flex">${svgI(MR_CHV, 18)}</span></summary>
    <div class="lbf-row mt-2">${yS}${mS}</div></details><div id="lbf-cnt" aria-live="polite">${lbfCnt(L0.length, L.length)}</div></div>`;
}
/* Nur Liste, Zähler und Titel erneuern */
function lbfUpd(){
  if (!lbfMemo) return; const L = lbfApply(lbfMemo.L0);
  const el = document.getElementById('lbf-list'); if (!el) return;
  el.innerHTML = lbfListH(L); const c = document.getElementById('lbf-cnt'); if (c) c.innerHTML = lbfCnt(lbfMemo.L0.length, L.length);
  const n = document.getElementById('lbf-n'); if (n) n.textContent = lbfNTxt();
  try { postRender(el); darkFix(el); if (c) postRender(c); } catch (e) { elog(e); }
}
function lbfIn(v){ lbfQ = String(v || '').slice(0, 60); lbfUpd(); }
function lbfSet(k, v){ if (k === 'y') lbfY = /^\d{4}$/.test(v) ? v : ''; else if (k === 'm') lbfM = /^\d{2}$/.test(v) ? v : ''; lbfUpd(); }
function lbfReset(){ lbfQ = ''; lbfY = ''; lbfM = ''; render(); }
/* Hinweis „Wusstest du schon?“: Logbuch öffnen, Cursor ins Suchfeld */
function lbfDyk(){ navGo('logbook'); dykFocus('fx-lbfs', '#lbf-q'); }
DYK_FN.lbfDyk = () => lbfDyk();
