/* ---------- F64: Logbuch-Filter: ältere Fahrten leichter finden ----------
   Suchfeld über der Liste (Name der Fahrt bzw. Einheit, Datum wie „12.03.“ oder „12.03.2026“, Monat wie „März“ oder „march“,
   Wochentag) und aufklappbarer Bereich „Filter“ mit Jahr und Monat. Wirkt nur auf die Liste, nicht auf die Grafik; Art-Chips
   (lbF) und Plan-Auswahl (lbPid) bleiben davor. Die Auswahl gilt nur für diesen Besuch der App (wie lbF), nichts wird gespeichert.
   Tippen und Auswahl erneuern nur die Liste (lbfUpd), damit das Feld auf dem iPhone den Fokus behält. lbPage legt dafür die
   ungefilterte Liste und ihren Aufbau in lbfMemo ab.
   F67: im Bereich „Filter“ zusätzlich Chip-Gruppen (Mehrfachauswahl, in einer Gruppe ODER, zwischen Gruppen UND) für Distanz,
   Dauer, Höhenmeter je 10 km, Belastung (TSS), Trainingsart und Bewertung sowie die Sortierung (Einzelauswahl). Stufen in LBF_ST,
   fachliche Regeln vom Trainingswissenschaftler (21.12.2026). Fehlende Werte passen zu keiner Stufe; Übungseinheiten fallen weg,
   sobald eine Gruppe oder eine andere Sortierung aktiv ist. Auch diese Auswahl gilt nur für den Besuch und wird nicht gespeichert. */
let lbfQ = '', lbfY = '', lbfM = '', lbfOpen = false, lbfMemo = null;
let lbfS = {km:[], du:[], hm:[], ts:[], art:[], bw:[]}, lbfSo = 'new', lbfInf = {}; /* lbfInf: aufgeklappte Erklärungen je Gruppe */
/* Stufen: [Schlüssel, Beschriftung, obere Grenze (ausschließlich), Bezeichnung für Vorlesehilfen]. Werte: km, Minuten, hm je 10 km, TSS */
const LBF_ST = {
  km:{h:'Distanz (km)', s:[['k1', 'unter 30', 30], ['k2', '30–60', 60], ['k3', '60–100', 100], ['k4', 'ab 100', Infinity]]},
  du:{h:'Dauer (h)', s:[['d1', 'unter 1', 60], ['d2', '1–2', 120], ['d3', '2–3', 180], ['d4', 'ab 3', Infinity]]},
  hm:{h:'Höhenmeter je 10 km', i:'Flach unter 50, wellig bis 99, hügelig bis 149, bergig ab 150. Erst ab 10 km, ohne Rolle.', s:[['h1', 'flach', 50], ['h2', 'wellig', 100], ['h3', 'hügelig', 150], ['h4', 'bergig', Infinity]]},
  ts:{h:'Belastung (TSS)', i:'TSS 100 = 1 Stunde an deiner Schwellenleistung (FTP). Gering unter 50, mittel bis 99, hoch bis 149, sehr hoch ab 150.', s:[['t1', 'gering', 50], ['t2', 'mittel', 100], ['t3', 'hoch', 150], ['t4', 'sehr hoch', Infinity]]},
  art:{h:'Trainingsart', s:[['rec', 'locker'], ['base', 'Grundlage'], ['thr', 'Schwelle'], ['iv', 'Intervalle'], ['race', 'Rennen'], ['test', 'Fitness-Check']]},
  /* Überschrift und Bestwert-Chip über wkL (englisch „Rating“ und „Personal best“, der vorhandene Schlüssel „Bewertung“ bleibt) */
  bw:{h:['Bewertung', 'Rating'], i:'Nur geplante Einheiten: darunter heißt kürzer oder lockerer als geplant, darüber länger oder härter als geplant, Bestwert heißt neuer Bestwert über mindestens eine Dauer (z. B. 5 Minuten).', s:[['under', 'darunter', 0, 'kürzer oder lockerer als geplant'], ['ok', 'wie geplant'], ['over', 'darüber', 0, 'länger oder härter als geplant'], ['pr', ['Bestwert', 'Personal best'], 0, 'neuer Bestwert über mindestens eine Dauer (z. B. 5 Minuten)']]}
};
const LBF_G = Object.keys(LBF_ST);
const LBF_SO = [['new', 'Neueste'], ['km', 'Distanz', 'sortiert nach Distanz'], ['du', 'Dauer', 'sortiert nach Dauer'], ['hm', 'Höhenmeter', 'sortiert nach Höhenmetern']];
/* Geplanter Typ (TYPES) bzw. Klasse der Zusatzfahrt → Trainingsart */
const LBF_ART_T = {rec:'rec', com:'rec', base:'base', long:'base', sst:'thr', thr:'thr', vo2:'iv', race:'race', test:'test'};
const LBF_WD_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/* Suchtext einer Zeile: Namen, Art, Datum in mehreren Schreibweisen, Monat und Wochentag auf Deutsch und Englisch */
function lbfHay(a){
  const l = (S.lb || {})[a.id], d = String(a.day || ''), y = d.slice(0, 4), m = d.slice(5, 7), dd = d.slice(8, 10), mi = +m - 1, wd = (new Date(d + 'T12:00:00').getDay() + 6) % 7;
  return srNorm([a.n, l && l.n, l && l.k === 'x' ? 'Zusätzliche Fahrt extra ride' : '', l && l.k === 'c' ? 'Anfahrt Pendeln commute' : '', a.sq ? 'Übungseinheit Kraft Mobilität strength mobility' : '',
    a.imp ? 'importiert imported' : '', a.in ? 'Rolle indoor' : '', ...(a.grp || []).map(g => g && g.n),
    `${dd}.${m}.${y}`, `${+dd}.${+m}.${y}`, d, `${dd}/${m}/${y}`, `${+dd}/${+m}/${y}`, I_MON[mi], I_MONEN[mi], DAYS[wd], LBF_WD_EN[wd]].filter(Boolean).join(' | '));
}
const lbfAdv = () => LBF_G.some(g => lbfS[g].length) || lbfSo !== 'new'; /* F67: Chip-Gruppe oder andere Sortierung aktiv */
const lbfN = () => (lbfY ? 1 : 0) + (lbfM ? 1 : 0) + LBF_G.filter(g => lbfS[g].length).length; /* aktive Filter im Bereich „Filter“ (Sortierung steht außerhalb und zählt nicht) */
const lbfOn = () => !!(lbfQ.trim() || lbfY || lbfM || lbfAdv());
/* Logbuch-Eintrag einer Zeile; zusammengeführte Fahrten: Eintrag der Gruppe, sonst der erste Abschnitt mit Eintrag */
const lbfLb = a => { const lb = S.lb || {}; return lb[a.id] || (a.grp ? a.grp.map(id => lb[id]).find(Boolean) : null) || null; };
/* TSS nur aus rideTss (FTP am Fahrtdatum, Puls, Garmin, alt); ohne Grundlage (src none) kein Wert, geschätzte zählen mit */
function lbfTss(a){
  if (a.grp) { const T = a.grp.map(id => typeof mfRide === 'function' ? mfRide(id) : null).filter(Boolean).map(rideTss).filter(t => t.src !== 'none'); return T.length ? T.reduce((q, t) => q + t.tss, 0) : null; }
  const t = a.tsr || rideTss(a); return !t || t.src === 'none' ? null : t.tss;
}
/* Wert einer Zeile für eine Stufen-Gruppe bzw. Sortierung (hmA: Höhenmeter absolut); null = kein Wert */
function lbfVal(a, g){
  const km = +a.km || 0, hm = +a.hm || 0;
  if (g === 'km') return a.in || !(km > 0) ? null : km; /* Rolle: virtuelle bzw. keine km */
  if (g === 'du') return +a.sec > 0 ? a.sec / 60 : null;
  if (g === 'hm') return a.in || km < 10 || !(hm > 0) ? null : hm / km * 10;
  if (g === 'hmA') return a.in || !(hm > 0) ? null : hm;
  if (g === 'ts') return lbfTss(a);
  return null;
}
const lbfStufe = (g, v) => { const s = LBF_ST[g].s.find(x => v < x[2]); return s ? s[0] : null; };
/* Markierungen einer Zusatzfahrt: gespeichert (cq/z5) oder, bei älteren Einträgen, nur zur Anzeige aus den Rohdaten der
   Zusatzfahrt im laufenden Plan (S.p.extra: ifv, zh, zp) abgeleitet, ohne etwas zu schreiben. Fehlen auch diese, bleibt es beim alten Verhalten. */
function lbfXm(id, l){
  if (l.cq === 0 || l.z5) return l; const e = S.p && S.p.extra && S.p.extra[id];
  try { return e && typeof xrMarks === 'function' ? xrMarks(e) : l; } catch (er) { elog(er); return l; }
}
/* Trainingsart: geplanter Typ zählt; Zusatzfahrt nach Klasse (ohne Leistung/Puls: keine; hart nur mit ≥5 min Zone 5 als Intervalle);
   Fahrten ohne Logbuch-Eintrag nur mit gemessener Leistung nach IF wie xrClass, sonst keine Einordnung */
function lbfArt(a){
  if (a.sq) return null; const l = lbfLb(a);
  if (l) { if (l.k === 'p') return LBF_ART_T[l.t || (l.px && l.px.t)] || null; if (l.k === 'c') return 'rec';
    if (l.k === 'x') { const m = lbfXm(S.lb && S.lb[a.id] === l ? a.id : (a.grp || []).find(id => S.lb[id] === l) || a.id, l);
      return m.cq === 0 ? null : l.cls === 'rec' ? 'rec' : l.cls === 'tempo' ? 'thr' : l.cls === 'hard' ? (m.z5 ? 'iv' : 'thr') : 'base'; }
    return null; }
  const t = a.tsr, IF = t && t.src === 'power' ? t.IF : 0; if (!(IF > 0)) return null; return IF >= .78 ? 'thr' : IF < .6 ? 'rec' : 'base';
}
/* Bewertung geplanter Einheiten (Reihenfolge nach Fachregel 5): (a) nicht bewertet → null (auch Rennen, auch über px.t erkannt,
   und alte Einträge ohne verdict und ohne Dauer-Vergleich); (b) wrong/under → darunter; (c) over → darüber; (d) Dauer am/sm <0,75 bzw. >1,3; (e) wie geplant */
function lbfBw(a){
  const l = lbfLb(a); if (!l || l.k !== 'p' || l.verdict === 'nodata' || l.score == null || (l.t || (l.px && l.px.t)) === 'race') return null;
  const hasD = +l.sm > 0 && +l.am > 0; if (!l.verdict && !hasD) return null;
  if (l.verdict === 'wrong' || l.verdict === 'under') return 'under'; if (l.verdict === 'over') return 'over';
  const dr = hasD ? l.am / l.sm : 1; return dr < .75 ? 'under' : dr > 1.3 ? 'over' : 'ok';
}
/* Bestwerte wie mmPr (nur gegenüber früheren Fahrten, gleicher Tag nach ID), aber einmal chronologisch mit laufendem Höchstwert:
   O(N·D) statt O(N²·D). Nur wenn der Chip aktiv ist, gemerkt in lbfMemo (neu bei jedem Aufbau der Seite). */
function lbfPrSet(){
  if (lbfMemo && lbfMemo.pr) return lbfMemo.pr; const out = new Set();
  try { const E = Object.entries(mmAll()).filter(([, q]) => q && q.d).sort(([i, p], [j, q]) => p.d < q.d ? -1 : p.d > q.d ? 1 : i < j ? -1 : i > j ? 1 : 0);
    const prev = MM_D.map(() => 0); let any = false;
    E.forEach(([id, r]) => { if (any && r.s === 'f' && !r.x && MM_D.some((t, i) => mmCounts(r, i) && prev[i] > 0 && r.v[i] > prev[i])) out.add(id);
      MM_D.forEach((t, i) => { if (mmCounts(r, i) && r.v[i] > prev[i]) { prev[i] = r.v[i]; any = true; } }); });
  } catch (e) { elog(e); }
  if (lbfMemo) lbfMemo.pr = out; return out;
}
/* Passt die Zeile zu allen aktiven Chip-Gruppen? */
function lbfHit(a){
  for (const g of ['km', 'du', 'hm', 'ts']) { if (!lbfS[g].length) continue; const v = lbfVal(a, g); if (v == null || !lbfS[g].includes(lbfStufe(g, v))) return false; }
  if (lbfS.art.length && !lbfS.art.includes(lbfArt(a))) return false;
  if (lbfS.bw.length) { const b = lbfBw(a), P = lbfS.bw.includes('pr') ? lbfPrSet() : null;
    if (!((b && lbfS.bw.includes(b)) || (P && (P.has(a.id) || (a.grp || []).some(id => P.has(id)))))) return false; }
  return true;
}
/* Andere Sortierung: größter Wert zuerst, fehlende Werte ans Ende, Gleichstand bleibt nach Datum (neueste zuerst, stabile Sortierung) */
function lbfSortL(L){
  const g = lbfSo === 'hm' ? 'hmA' : lbfSo, V = new Map(L.map(a => [a, lbfVal(a, g)]));
  return L.slice().sort((a, b) => { const x = V.get(a), y = V.get(b); return x == null ? (y == null ? 0 : 1) : y == null ? -1 : y - x; });
}
function lbfApply(L){
  if (!lbfOn()) return L;
  const toks = srNorm(lbfQ).trim().split(/\s+/).filter(Boolean), adv = lbfAdv();
  const R = L.filter(a => { const d = String(a.day || ''); if (lbfY && d.slice(0, 4) !== lbfY) return false; if (lbfM && d.slice(5, 7) !== lbfM) return false;
    if (adv && (a.sq || !lbfHit(a))) return false;
    if (!toks.length) return true; const h = lbfHay(a); return toks.every(t => h.includes(t)); });
  return lbfSo !== 'new' ? lbfSortL(R) : R;
}
function lbfListH(L){
  if (L.length) return lbfMemo ? lbfMemo.list(L, lbfSo !== 'new') : '';
  const val = ['km', 'du', 'hm', 'ts', 'art', 'bw'].some(g => lbfS[g].length);
  return `<section class="panel p-4"><p class="text-sm" style="color:var(--mute)">Keine Fahrten für diese Suche. Ändere den Suchbegriff oder setze die Filter zurück.${val ? ' Fahrten ohne diesen Wert (z. B. Garmin-Importe ohne Leistung und Puls) fallen heraus.' : ''}</p><button class="ghost mt-3 !w-auto text-sm" style="min-height:44px" onclick="lbfReset()" aria-label="Suche und Filter zurücksetzen">Zurücksetzen</button></section>`;
}
function lbfCnt(n0, n){
  if (!lbfOn() || !n0) return ''; /* leere Liste schon vor der Suche: darunter steht „Keine Fahrten für diesen Filter.“ */
  const so = lbfSo !== 'new' ? LBF_SO.find(x => x[0] === lbfSo) : null;
  return `<p class="lbf-cnt text-sm"><span>${n} von ${n0} ${n0 === 1 ? 'Eintrag' : 'Einträgen'}</span>${so ? `<span aria-hidden="true"> · </span><span>${so[2]}</span>` : ''}<span style="white-space:nowrap"><span aria-hidden="true"> · </span><button class="lbf-rs" onclick="lbfReset()" aria-label="Suche und Filter zurücksetzen">Zurücksetzen</button></span></p>`;
}
const lbfNTxt = () => lbfN() ? ` (${lbfN()})` : '';
/* F67: Chip-Gruppen im Bereich „Filter“. Erklärungen hinter einem Info-Knopf (aria-expanded), umgeschaltet ohne render().
   Texte als [Deutsch, Englisch] stehen außerhalb des Wörterbuchs (data-noi18n), damit vorhandene Schlüssel unverändert bleiben. */
const lbfTx = t => Array.isArray(t) ? `<span data-noi18n>${esc(wkL(t[0], t[1]))}</span>` : esc(t);
const LBF_INFO = '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>';
function lbfChipsH(){
  const ch = (g, k, t, on, al) => `<button type="button" class="lbf-ch ${on ? 'btn' : 'ghost'} !w-auto !px-3 !py-1 text-sm" data-g="${g}" data-k="${k}" aria-pressed="${on}"${al ? ` aria-label="${esc(al)}"` : ''} onclick="lbfTog('${g}','${k}')">${lbfTx(t)}</button>`;
  const grp = (g, h, i, cs) => `<div class="lbf-g" role="group" aria-labelledby="lbf-h-${g}"><div class="lbf-hr"><p class="lbf-h" id="lbf-h-${g}">${lbfTx(h)}</p>${i ? `<button type="button" class="lbf-ib" aria-expanded="${!!lbfInf[g]}" aria-controls="lbf-i-${g}" aria-labelledby="lbf-ibl-${g} lbf-h-${g}" onclick="lbfInfo('${g}')"><span class="sr-only" id="lbf-ibl-${g}">Erklärung</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false">${LBF_INFO}</svg></button>` : ''}</div>${i ? `<p class="lbf-i" id="lbf-i-${g}"${lbfInf[g] ? '' : ' hidden'}>${esc(i)}</p>` : ''}<div class="lbf-cs">${cs}</div></div>`;
  return LBF_G.map(g => { const G = LBF_ST[g]; return grp(g, G.h, G.i, G.s.map(s => ch(g, s[0], s[1], lbfS[g].includes(s[0]), s[3])).join('')); }).join('');
}
/* Erklärung einer Gruppe auf- und zuklappen, Fokus bleibt auf dem Knopf */
function lbfInfo(g){
  if (!LBF_ST[g] || !LBF_ST[g].i) return; lbfInf[g] = !lbfInf[g];
  const p = document.getElementById('lbf-i-' + g), b = document.querySelector(`#fx-lbf .lbf-ib[aria-controls="lbf-i-${g}"]`);
  if (p) p.hidden = !lbfInf[g]; if (b) b.setAttribute('aria-expanded', String(lbfInf[g]));
}
/* Zähler steht immer direkt unter der Zeile „Filter (n)“: offen im Bereich über den Chips, zugeklappt gleich darunter */
function lbfCntPos(){
  const d = document.getElementById('fx-lbf'), c = document.getElementById('lbf-cnt'); if (!d || !c) return; const sm = d.querySelector('summary');
  if (d.open && sm) { if (sm.nextElementSibling !== c) sm.after(c); } else if (d.nextElementSibling !== c) d.after(c);
}
/* Chips an Ort und Stelle umschalten, damit der Fokus auf dem angetippten Chip bleibt */
function lbfChipSync(){
  document.querySelectorAll('#fx-lbf .lbf-ch').forEach(b => { const g = b.dataset.g, k = b.dataset.k, on = !!(lbfS[g] && lbfS[g].includes(k));
    b.setAttribute('aria-pressed', String(on)); b.classList.toggle('btn', on); b.classList.toggle('ghost', !on); });
  const so = document.getElementById('lbf-so'); if (so && so.value !== lbfSo) so.value = lbfSo;
}
function lbfTog(g, k){
  if (g === 'so') lbfSo = LBF_SO.some(s => s[0] === k) ? k : 'new';
  else if (LBF_ST[g] && LBF_ST[g].s.some(s => s[0] === k)) { const A = lbfS[g]; lbfS[g] = A.includes(k) ? A.filter(x => x !== k) : A.concat(k); }
  lbfUpd();
}
function lbfUi(L0, L, Y){
  const ys = [...new Set((Y || L0).map(a => String(a.day || '').slice(0, 4)).filter(y => /^\d{4}$/.test(y)).concat(lbfY ? [lbfY] : []))].sort().reverse();
  const mn = lang() === 'en' ? I_MONEN : I_MON, o = (v, t, s, ni) => `<option value="${esc(v)}"${s ? ' selected' : ''}${ni ? ' data-noi18n' : ''}>${esc(t)}</option>`;
  const yS = `<select id="lbf-y" class="inp lbf-sel" aria-label="Jahr" onchange="lbfSet('y',this.value)"><option value="">Alle Jahre</option>${ys.map(y => o(y, y, y === lbfY)).join('')}</select>`;
  const mS = `<select id="lbf-m" class="inp lbf-sel" aria-label="Monat" onchange="lbfSet('m',this.value)"><option value="">Alle Monate</option>${mn.map((t, i) => o(String(i + 1).padStart(2, '0'), t, String(i + 1).padStart(2, '0') === lbfM, 1)).join('')}</select>`;
  const cnt = `<div id="lbf-cnt" aria-live="polite">${lbfCnt(L0.length, L.length)}</div>`;
  return `<div id="fx-lbfs" class="mt-3"><label class="srf"><span class="srf-i">${svgI(SR_LUPE, 20)}</span><input type="search" id="lbf-q" class="inp" value="${esc(lbfQ)}" placeholder="Name, Datum oder Monat" aria-label="Fahrten durchsuchen" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="60" oninput="lbfIn(this.value)"></label>
    <div class="lbf-sor mt-2"><label for="lbf-so" class="lbf-sol">Sortieren</label><select id="lbf-so" class="inp lbf-sel" onchange="lbfTog('so',this.value)">${LBF_SO.map(([k, t]) => `<option value="${k}"${lbfSo === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
    <details id="fx-lbf" class="lbf-d mt-1"${lbfOpen ? ' open' : ''} ontoggle="lbfOpen=this.open;lbfCntPos()"><summary class="lbf-sum"><span class="flex-1"><span>Filter</span><span id="lbf-n" data-noi18n>${lbfNTxt()}</span></span><span class="mr-chv" aria-hidden="true" style="display:flex">${svgI(MR_CHV, 18)}</span></summary>${lbfOpen ? cnt : ''}
    <div class="lbf-row mt-2">${yS}${mS}</div>${lbfChipsH()}</details>${lbfOpen ? '' : cnt}</div>`;
}
/* Nur Liste, Zähler und Titel erneuern */
function lbfUpd(){
  lbfChipSync(); const n0 = document.getElementById('lbf-n'); if (n0) n0.textContent = lbfNTxt();
  if (!lbfMemo) return; const el = document.getElementById('lbf-list'); if (!el) return; const L = lbfApply(lbfMemo.L0);
  el.innerHTML = lbfListH(L); const c = document.getElementById('lbf-cnt'); if (c) c.innerHTML = lbfCnt(lbfMemo.L0.length, L.length);
  try { postRender(el); darkFix(el); if (c) postRender(c); } catch (e) { elog(e); }
}
function lbfIn(v){ lbfQ = String(v || '').slice(0, 60); lbfUpd(); }
function lbfSet(k, v){ if (k === 'y') lbfY = /^\d{4}$/.test(v) ? v : ''; else if (k === 'm') lbfM = /^\d{2}$/.test(v) ? v : ''; lbfUpd(); }
function lbfReset(){ lbfQ = ''; lbfY = ''; lbfM = ''; lbfS = {km:[], du:[], hm:[], ts:[], art:[], bw:[]}; lbfSo = 'new'; render(); } /* Sortierung gehört mit dazu */
/* Hinweis „Wusstest du schon?“: Logbuch öffnen, Cursor ins Suchfeld */
function lbfDyk(){ navGo('logbook'); dykFocus('fx-lbfs', '#lbf-q'); }
DYK_FN.lbfDyk = () => lbfDyk();
/* F67: Hinweis zu den neuen Filtern: Bereich „Filter“ aufklappen, Fokus auf den ersten Chip */
function lbfxDyk(){ lbfOpen = true; navGo('logbook'); dykFocus('fx-lbf', '#fx-lbf .lbf-ch'); }
DYK_FN.lbfxDyk = () => lbfxDyk();
