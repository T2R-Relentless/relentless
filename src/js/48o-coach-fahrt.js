/* ---------- F59: „Deine Fahrt“ – Auswertung nach jeder eingelesenen Fahrt (Coach-Plan PR1) ----------
   Fachregeln: claude/fachregeln-f59-fahrt-auswertung.md (FA-1 bis FA-23). Grundsatz: Die App rechnet und entscheidet, die KI
   erklärt. Die Karte entsteht aus den gespeicherten Bewertungen (exeEval in S.p.exe, Zusatzfahrten in S.p.extra), also nach
   jedem Weg, auf dem eine Fahrt hereinkommt (Hochladen, Garmin-Abgleich beim Öffnen, Mehrfach-Upload). Angezeigt wird sie auf
   Heute in der Coach-Karte (F60: ein Teil von „Dein Coach“, dfxTeil, kein eigenes Feld mehr).
   Wann (FA-1 bis FA-6): nur Fahrten ab 20 Minuten; geplante Einheit immer, Pendeltag erst ganz (oder nach Tagesende); Zusatzfahrt
   nur ab 45 Minuten oder hart/zügig (xrClass); mehrere Fahrten am Tag = eine Karte (geplante Einheit vor Zusatzfahrt, die übrigen
   als ein Satz); ohne Watt und Puls nur Dauer und „nicht bewertbar“; Fahrten bis gestern voll, 2–3 Tage alt nur, wenn gerade
   eingelesen, und dann ohne Vorschlag; ältere nur im Logbuch. Fitness-Check und Rennen deutet die Karte nicht neu (FA-12).
   Text (FA-18): (1) was gefahren, (2) Einordnung, (3) „So geht’s weiter“ = adj der App wörtlich. Ohne Pro-Code oder ohne
   Zustimmung „Fitness und Verlauf einordnen lassen“ (coVlOk) stehen die Sätze der App da. Mit beidem formuliert die KI Absatz 1
   und 2 über die Anfrageart f1 (/api/coach-wunsch), höchstens ein Aufruf je Fahrtag. Jede Zahl wird gegen das Paket geprüft
   (dfxPruef, FA-19); fällt der Text durch, bleiben die Sätze der App. Im ruhigen Modus (R0, R1, R2, VL4) gibt es keinen KI-Aufruf.
   Vorschlag (FA-13 bis FA-17): nur über vorhandene Wege (mfSoften aus exeAdapt/aeSoft, paProp der Zusatzfahrt, addRecW,
   FTP-Knopf), vor jeder Anzeige und beim Tipp neu geprüft; was die App schon automatisch geändert hat (A-E8), steht mit
   „Rückgängig“ da. Die Karte ändert den Plan nie selbst.
   Speicher (Teil von S.coach und damit der Sicherung; ältere Stände ohne die Felder laden wie bisher):
   S.coach.df = {Fahrtag: {at, k (Bewertung), n (KI-Aufrufe), st, ki:{was, ein, spr, k, L, rp (Anstrengung, die die KI kannte)}, seen, th (1 | -1), vs:{t, st}}}, höchstens 14 Tage;
   S.coach.kz = {up, down, ja, nein, leer, ki, pruef} (lokale Kennzahlen, FA-23; nichts davon verlässt das Gerät).
   Korrekturrunde 1: eigene einmalige Zustimmung S.coach.dfOk = {at, v:1} (Nein: S.coach.dfNo = {at}), gefragt in der Karte,
   widerrufbar in den Coach-Einstellungen; ohne sie keine KI. An einem Tag mit f1-Aufruf (oder an dem eine frische, noch nicht
   bewertete Auswertung mit Zustimmung steht) kein KI-Tagesspruch (Nutzerentscheid „Auswertung ersetzt Spruch“, FA-21 neu).
   F60: Die Auswertung steht in der Coach-Karte und ersetzt dort die bisherige Fahrt-Rückmeldung (coFahrtRm/coFahrtUi). Nach dem
   Daumen oder ab dem zweiten Ansehen wandert sie unter „Mehr“ (offener Vorschlag und offene Frage halten sie sichtbar). Der
   Verweis im Spruch-Platz entfällt. */
const DFX_IC = '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l3.5-7h6l2.5 7M9.5 9L12 16H6M14 5.5h2.5l-1 3.5"/>';
const DFX_UP = '<path d="M7 11v9H4v-9z"/><path d="M7 11l4-7c1.4 0 2.4 1 2.1 2.5L12.6 10H19a2 2 0 0 1 2 2.3l-1.2 5.9A2 2 0 0 1 17.8 20H7"/>';
const DFX_DOWN = '<g transform="rotate(180 12 12)">' + DFX_UP + '</g>';
const DFX_MIN = 1200, DFX_XMIN = 2700; /* FA-1: 20 Minuten; FA-3: Zusatzfahrt ab 45 Minuten (sonst nur hart oder zügig) */
const DFX_KZ = ['up', 'down', 'ja', 'nein', 'leer', 'ki', 'pruef'];
let dfxBusy = false, dfxJetzt = null; /* dfxJetzt: Fahrtag, dessen Auswertung in dieser Sitzung zum ersten Mal sichtbar war */
let dfxLz = null; /* F60: Lage des letzten Aufbaus von dfxTeil {d, zu, neu, vor, frag, ka, spr} für die Coach-Karte */
const dfxTried = new Set();

/* ---------- Speicher ---------- */
function dfxSt(){
  S.coach = S.coach || {}; let s = S.coach.df;
  if (!s || typeof s !== 'object' || Array.isArray(s)) s = S.coach.df = {};
  Object.keys(s).forEach(d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !s[d] || typeof s[d] !== 'object' || Array.isArray(s[d])) delete s[d]; });
  return s;
}
function dfxClean(){ const s = dfxSt(), lim = iso(-14); Object.keys(s).forEach(d => { if (d < lim) delete s[d]; }); }
function dfxKzSt(){
  S.coach = S.coach || {}; let k = S.coach.kz;
  if (!k || typeof k !== 'object' || Array.isArray(k)) k = S.coach.kz = {};
  DFX_KZ.forEach(q => { const v = k[q]; k[q] = Number.isInteger(v) && v > 0 ? Math.min(v, 99999) : 0; });
  Object.keys(k).forEach(q => { if (!DFX_KZ.includes(q)) delete k[q]; });
  return k;
}
/* Kennzahl zählen (d: +1 oder −1); nur im Gerät (FA-23) */
function dfxKz(q, d){ try { if (!DFX_KZ.includes(q)) return; const k = dfxKzSt(); k[q] = Math.max(0, k[q] + (d || 1)); } catch (e) { elog(e); } }

/* ---------- Zustimmung zur automatischen Auswertung (eigene, einmalige Frage) ---------- */
const DFX_OK_V = 1;
const dfxOk = () => { try { return coKiOn() && !!(S.coach && S.coach.dfOk && S.coach.dfOk.v === DFX_OK_V); } catch (e) { elog(e); return false; } };
const dfxFrag = () => { try { return coKiOn() && !dfxOk() && !(S.coach && S.coach.dfNo); } catch (e) { elog(e); return false; } };
function dfxOkSet(ja){
  S.coach = S.coach || {};
  if (ja) { S.coach.dfOk = {at:Date.now(), v:DFX_OK_V}; delete S.coach.dfNo; } else { delete S.coach.dfOk; S.coach.dfNo = {at:Date.now()}; }
  save(); render(); if (ja) dfxRun();
}
const DFX_OK_KURZ = 'Dann geht nach jeder Fahrt höchstens einmal am Tag eine Zusammenfassung ohne Name, Datum und Ort an die KI (Anthropic, USA), jederzeit widerrufbar in den Coach-Einstellungen.';
/* Vollständige Liste der Felder von f1 (dfxPaket), gleich in Karte, Einstellungen und Datenschutzerklärung */
const DFX_OK_LISTE = 'Gesendet werden: wie viele Tage die Fahrt zurückliegt, Art und Dauer der geplanten Einheit, gefahrene Dauer, Höhenmeter, Normalized Power, mittlerer Puls, Pulsanstieg, ob der Puls oft über der Pulsgrenze lag und die Pulsgrenze, Temperatur laut Gerät, ob du auf der Rolle gefahren bist, Intervalle im Zielbereich, die Bewertung der App mit den geprüften Gründen (etwa Wärme oder Ermüdung) und als Wörter: ob die Dauer zur geplanten passte, die Art einer ungeplanten Fahrt, ob es sich härter angefühlt hat als erwartet, die Zahl weiterer Fahrten am Tag, Sprache, dein gewählter Ton und bei Personen unter 18 ein Hinweis darauf.';
const DFX_OK_NICHT = 'Nicht dabei: Name, Datum, Ort, Strecke, FTP, höchster Puls, Trittfrequenz, Anstrengung als Zahl.';
const dfxOkWas = id => `<details class="wsec mt-1 text-xs" id="${id}"><summary style="min-height:44px;padding:0;gap:6px;color:var(--coach)"><span style="text-decoration:underline">Was wird gesendet?</span><span class="wchev" aria-hidden="true" style="display:flex">${svgI('<path d="M6 9l6 6 6-6"/>', 16)}</span></summary><p class="mt-1">${DFX_OK_LISTE}</p><p class="mt-1">${DFX_OK_NICHT}</p></details>`;
/* Schalter in den Coach-Einstellungen (Pro-Bereich): Widerruf und spätere Zustimmung */
function dfxOkSchalter(){
  return `<div class="mt-3" id="fx-dfxok"><label class="flex items-center gap-3 text-sm font-semibold" style="min-height:44px"><input id="dfxOkI" type="checkbox" style="width:22px;height:22px" ${dfxOk() ? 'checked' : ''} onchange="dfxOkSet(this.checked)"> Fahrten automatisch auswerten lassen</label>
    <p class="mt-1 text-xs" style="color:var(--mute)">${DFX_OK_KURZ} Die KI schreibt daraus deine Auswertung im gewählten Ton.</p>${infoK('Was wird gesendet?', `<p>${DFX_OK_LISTE}</p><p>${DFX_OK_NICHT}</p>`, {id:'dfxOkWasS', cls:'mt-1'})}</div>`; /* F63: Infozeile wie die übrigen (türkis mit i) */
}

/* ---------- Welche Fahrt, welche Karte (FA-1 bis FA-6, FA-12) ---------- */
const dfxTag = e => (e && (e.day || (e.a && e.a.day))) || '';
const dfxSec = e => +((e && (e.sec || (e.a && e.a.sec))) || 0);
/* Zusatzfahrt mit Puls? (vzKeep speichert die Pulszonen zh, wenn genug Pulswerte da sind) */
const dfxXHr = x => !!(x && Array.isArray(x.zh) && x.zh.reduce((q, v) => q + (+v || 0), 0) > 0);
/* Karte für einen Tag: {d, k, e, extra, zus, nodata, fest} oder null */
function dfxFall(d){
  const p = S.p; if (!p) return null;
  /* bewusst ohne exeGet: dessen Pulsabgleich (exeHrSync) schriebe beim Rendern alle Bewertungen neu (Korrekturrunde 2, Punkt 8) */
  const E = Object.entries(p.exe || {}).filter(([, e]) => e && e.x && dfxTag(e) === d && dfxSec(e) >= DFX_MIN && !(e.partial && d >= iso(0)))
    .sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  const X = Object.values(p.extra || {}).filter(x => x && x.day === d && x.sec >= DFX_MIN && (x.sec >= DFX_XMIN || ['hard', 'tempo'].includes(x.cls)))
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  if (E.length) { const [k, e] = E[0]; return {d, k, e, extra:false, zus:X.length, nodata:e.verdict === 'nodata' || (!e.hasP && !e.hrAvg && !e.hr), fest:['test', 'race'].includes(e.x.t) || zwfSperrt(e.rid)}; /* F95: auch bei offener Frage */ }
  if (X.length) { const x = X[0]; return {d, k:'x-' + x.id, e:x, extra:true, zus:X.length - 1, nodata:!x.hasP && !dfxXHr(x), fest:zwfSperrt(x.id)}; }
  return null;
}
/* Aktuelle Karte: die neueste Fahrt bis gestern; 2–3 Tage alt nur, wenn sie seit gestern eingelesen wurde (FA-6) */
function dfxAkt(){
  try {
    if (!S.p || S.step !== 0 || !coOn()) return null;
    for (let k = 0; k <= 3; k++) {
      const f = dfxFall(iso(-k)); if (!f) continue; if (zwfOffenE(f.e)) return null; /* F95: Urteil erst nach der Antwort */
      if (k >= 2) { const at = f.e.at ? lstr(new Date(f.e.at)) : ''; if (at < iso(-1)) return null; }
      f.vt = k; return f;
    }
  } catch (e) { elog(e); }
  return null;
}
/* Ruhiger Modus (R0, R1, R2, VL4) für Vorschlag und KI (FA-16, coach-ki-regeln V-4) */
function dfxRegel(){ try { if (coMemo && coMemo.r) return coMemo.r; const pk = coPack(); return pk ? coRule(pk) : null; } catch (e) { elog(e); return null; } }
const dfxR0 = r => { try { if (r && /^R0/.test(r.id)) return true; const i = coIll(); return !!(i.lv || i.inj); } catch (e) { elog(e); return false; } };
const dfxRuhig = r => dfxR0(r) || !!(r && (r.calm || ['R1', 'R2', 'VL4'].includes(r.id)));

/* ---------- Vorschlag: nur vorhandene Wege, vor jeder Anzeige neu geprüft (FA-13 bis FA-17) ---------- */
/* Abweichung vom Ziel als Anteil (FA-13: unter 10 % nur bestätigen) */
function dfxAbw(e){
  try {
    const q = e.ivT, iv = Array.isArray(e.iv) ? e.iv : null;
    if (q && iv && iv.length) {
      if (e.verdict === 'over') { const ok = iv.filter(f => f.st !== 'miss'); const m = ok.reduce((s, f) => s + f.pct, 0) / Math.max(1, ok.length); return m / q.hi - 1; }
      if (e.verdict === 'under') { const m = iv.reduce((s, f) => s + (f.pct || 0), 0) / iv.length; return 1 - m / q.lo; }
    }
    const x = e.x || {}, ftp = (S.p && S.p.ftp) || 0;
    if (e.hasP && e.np && ftp && x.hi) { const pc = e.np / ftp * 100; return e.verdict === 'over' ? pc / x.hi - 1 : x.lo ? 1 - pc / x.lo : 1; }
  } catch (er) { elog(er); }
  return 1;
}
/* Darf an Tag j der laufenden Woche ein Vorschlag stehen? (FA-16: Check, Eventtag, Aktivierung, Taper, 2 Tage vor A/B-Event, Urlaub) */
function dfxTagOk(j){
  try {
    const p = S.p, x = S.plan && S.plan[j]; if (!x || j < todayIdx() || (S.done || {})[j]) return false;
    if (['test', 'race'].includes(x.t) || /^(Eventtag|Aktivierung)/.test(x.n || '')) return false;
    const day = dstr(j); if (vacOn(p, day)) return false;
    const near = d => d && d >= day && d <= addD(day, 2);
    return !((p.goal === 'event' && near(p.eventDate)) || (p.subs || []).some(s => (s.prio === 'A' || s.prio === 'B') && near(s.date)));
  } catch (e) { elog(e); return false; }
}
/* Taper oder A/B-Event in den nächsten 2 Tagen: gar kein Vorschlag (auch keine Erholungswoche, kein FTP) */
function dfxSperre(){
  try { const p = S.p, P = phases(p).find(z => S.wk >= z.from && S.wk <= z.to); if (P && P.key === 'taper') return true;
    const t = iso(0), near = d => d && d >= t && d <= addD(t, 2);
    return (p.goal === 'event' && near(p.eventDate)) || (p.subs || []).some(s => (s.prio === 'A' || s.prio === 'B') && near(s.date)); } catch (e) { elog(e); return true; }
}
/* Rückgängig für ein in der Karte übernommenes Kürzen: nur derselbe Plan, dieselbe Woche, derselbe Tag und unveränderte Einheit
   (Signatur aeSig beim Übernehmen); ohne Signatur (ältere Einträge) kein Knopf. S.ae bleibt unberührt (aeCapOk). */
function dfxSundoOk(vs){
  try {
    if (!vs || vs.t !== 'soft' || vs.st !== 'ok' || vs.j == null || !vs.sig || !S.plan) return false;
    const j = vs.j, x = S.plan[j];
    return (vs.pid || null) === (S.pid || null) && vs.w === S.wk && vs.day === dstr(j) && !!(x && x.adapted && x.orig) && aeSig(x) === vs.sig && j >= todayIdx() && !(S.done || {})[j];
  } catch (e) { elog(e); return false; }
}
/* {t: 'undo'|'soft'|'sundo'|'prop'|'xundo'|'recw'|'ftp', l: Text, …} oder null */
function dfxVor(f, r){
  try {
    if (!f || !S.plan) return null; const e = f.e;
    /* FA-15: schon automatisch geändert (A-E8) → nur „Rückgängig“, keine zweite Änderung */
    if (!f.extra && e.aeK) { const a = aeSt().L.find(z => z.k === e.aeK); if (a && aeLive(a)) return {t:'undo', k:a.k, l:aeWas(a)}; }
    /* in der Karte übernommenes Kürzen: „Rückgängig“, solange der Tag offen ist */
    const vs0 = (dfxSt()[f.d] || {}).vs; if (!f.extra && dfxSundoOk(vs0)) { const x = S.plan[vs0.j]; return {t:'sundo', j:vs0.j, l:`„${x.orig.n}“ am ${DAYS[vs0.j]} reduziert.`}; }
    if (f.vt > 1 || f.nodata || f.fest || dfxR0(r) || dfxSperre()) return null; /* FA-6, FA-5, FA-12, FA-16 */
    const ruhig = dfxRuhig(r);
    if (f.extra) { const pr = e.prop, a = pr && pr.alts && pr.alts[pr.sel || 0];
      /* übernommene Anpassung der Zusatzfahrt: „Rückgängig“ über xrUndo, solange der angepasste Tag offen ist */
      if (pr && pr.st === 'ok' && !e.undone && e.adjDay >= todayIdx() && !(S.done || {})[e.adjDay] && e.w === S.wk) return {t:'xundo', id:e.id, l:e.adj || pr.text || ''};
      if (ruhig || !a || pr.st !== 'open' || !paLive(pr) || !Object.keys(a.d).every(d => dfxTagOk(+d))) return null;
      return {t:'prop', id:e.id, l:a.t}; }
    const w = +String(f.k).split('-')[0];
    if (e.verdict === 'ok' || dfxAbw(e) < .1) return null; /* FA-13 */
    /* Korrekturrunde 2: Hat der Coach oben heute schon den Plan geändert (R7 „Heute locker statt hart“, Verschieben …), schlägt die
       Auswertung derselben Fahrt gar kein Kürzen vor (nicht doppelt entlasten) */
    const ca = aeCoHeute(f.d); /* dieselbe Fahrt: vor heute (aeCoHeute in 48i) */
    for (const a of ca || zwfTagSperrt(f.d) || zwfVOffen() /* F95 */ ? [] : e.acts || []) {
      const m = /^mfSoften\((\d+)\)$/.exec(a[1] || ''); if (!m) continue; const j = +m[1], x = S.plan[j];
      if (w === S.wk && x && !x.adapted && HARD.includes(x.t) && exeSoftOf(x) && dfxTagOk(j)) return {t:'soft', j, l:`„${x.n}“ am ${DAYS[j]} ${aeSoftWas(x)}`, voll:`Vorschlag: „${x.n}“ am ${DAYS[j]} ${aeSoftWas(x)}.`};
    }
    if (ruhig) return null; /* ruhiger Modus: nur Kürzen (CO_WU_RUHIG) */
    for (const a of e.acts || []) {
      if (a[1] === 'addRecW()' && !zwfVOffen()) { const nw = Math.min(phases(S.p).slice(-1)[0].to, S.wk + 1); if (!(S.p.recW || []).includes(nw)) return {t:'recw', l:'Erholungswoche einlegen'}; }
      const m = /^setFtpNow\((\d+)\)$/.exec(a[1] || ''); if (!m) continue; const v = +m[1], ftp = S.p.ftp;
      if (v < ftp) return {t:'ftp', v, l:`FTP auf ${v} W senken`};
      /* FA-11: härter empfunden als erwartet → kein FTP hoch */
      const x = e.x || {}, hart = e.rpe && RPEX[x.t] && e.rpe > RPEX[x.t][1] + 1;
      if (v > ftp && !hart) return {t:'ftp', v, l:`FTP auf ${v} W setzen`};
    }
  } catch (er) { elog(er); }
  return null;
}
const dfxVorSig = v => v ? [v.t, v.k || '', v.j != null ? v.j : '', v.id || '', v.v || ''].join('|') : '';
/* Übernehmen: neu prüfen, nur bei gleichem Vorschlag den vorhandenen Weg ausführen */
function dfxTake(sig){
  const f = dfxAkt(), v = f ? dfxVor(f, dfxRegel()) : null, ent = f ? dfxSt()[f.d] : null;
  if (!v || dfxVorSig(v) !== sig || !ent) { dfxMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  dfxMsg = '';
  if (v.t === 'undo') { ent.vs = {t:'undo', st:'ok'}; aeUndo(v.k); return; } /* Rückgängig zählt weder als übernommen noch als „Plan so gelassen“ */
  if (v.t === 'xundo') { ent.vs = {t:'xundo', st:'ok'}; xrUndo(v.id); return; }
  if (v.t === 'sundo') {
    if (!dfxSundoOk(ent.vs) || ent.vs.j !== v.j) { dfxMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); } /* vor dem Ausführen erneut prüfen */
    bkPre('Vor dem Zurücknehmen einer Reduzierung'); S.plan[v.j] = S.plan[v.j].orig;
    S.log.unshift({title:'Bewertung: Reduzierung zurückgenommen', day:v.j, text:'Die Einheit läuft wieder wie geplant.'}); if (S.log.length > 20) S.log.length = 20;
    ent.vs = {t:'sundo', st:'ok'}; save(); render(); return; }
  ent.vs = {t:v.t, st:'ok'}; dfxKz('ja');
  if (v.t === 'soft') { mfSoften(v.j); const x = S.plan[v.j];
    if (x && x.adapted) ent.vs = {t:'soft', st:'ok', j:v.j, w:S.wk, pid:S.pid || null, day:dstr(v.j), sig:aeSig(x)}; }
  else if (v.t === 'prop') paAccept(v.id);
  else if (v.t === 'recw') addRecW();
  else if (v.t === 'ftp') setFtpNow(v.v);
  try { save(); } catch (e) { elog(e); } render();
}
function dfxLass(sig){
  const f = dfxAkt(), v = f ? dfxVor(f, dfxRegel()) : null, ent = f ? dfxSt()[f.d] : null; if (!ent) return;
  ent.vs = {t:v ? v.t : '', st:'no'}; dfxKz('nein'); dfxMsg = '';
  if (v && v.t === 'prop' && dfxVorSig(v) === sig) { paDecline(v.id); return; }
  save(); render();
}
let dfxMsg = '';

/* ---------- KI: Paket f1 (gleiche Daten wie w5.fahrt, ohne Zahlen, die nie in den Text dürfen; FA-19) ---------- */
const DFX_DAUER = dr => dr == null ? null : dr < .5 ? 'abgebrochen' : dr < .75 ? 'deutlich_kuerzer' : dr < .9 ? 'kuerzer' : dr > 1.3 ? 'laenger' : 'passt'; /* FA-7 */
const DFX_UNGEPLANT = {hard:'hart', tempo:'zuegig', z2:'locker', rec:'erholung'};
function dfxPaket(f){
  if (!f) return null;
  return coW5Rein(() => {
    const L = lang() === 'en' ? 'en' : 'de', e = f.e, A = coVlArch(), id = f.extra ? e.id : e.rid, a = (id && A.find(x => x.id === id)) || null;
    const b = coFwBlock({e:f.extra ? {...e, x:null, verdict:null} : e, a, d:f.d}); if (!b) return null;
    /* nur Felder, die die Einordnung braucht (Liste DFX_OK_LISTE); vortage und form stecken als ermuedung in gruende, tempMax als hitze */
    const x = {...b.fahrt, ftp:null, if:null, pulsMax:null, pulsMaxPct:null, kadenz:null, anteile:null, f50:null, rpe:null, vortage:null, form:null, tempMax:null};
    if (x.geplant) x.geplant = {...x.geplant, ifMax:null};
    /* FA-10: Entkopplung nur bei lockerer Einheit ab 60 Minuten, wenn die Watt passten */
    if (f.extra || e.verdict !== 'ok' || !e.hasP) x.drift = null;
    let G = (x.gruende || []).filter(g => g !== 'keiner' && (g !== 'drift' || x.drift));
    if (!f.extra && e.verdict === 'over' && e.hasP && !G.includes('haerter')) G.unshift('haerter');
    x.gruende = G.length ? G.slice(0, 5) : ['keiner'];
    x.iv = !f.extra && Array.isArray(e.iv) && e.iv.length && !exeIvTeil(e) ? {n:e.iv.filter(q => q.st === 'in').length, N:Math.min(40, e.iv.length)} : null;
    const ex = e.x || {}, rp = !f.extra && e.rpe && RPEX[ex.t] ? (e.rpe > RPEX[ex.t][1] + 1 ? 'haerter' : 'passt') : null;
    const pk = {v:'f1', sprache:L, ton:CO_TON.includes((S.coach || {}).ton) ? S.coach.ton : 'kumpel', fahrt:x, dauer:f.extra ? null : DFX_DAUER(e.dr),
      ungeplant:f.extra ? DFX_UNGEPLANT[e.cls] || 'locker' : null, zusatz:Math.max(0, Math.min(5, f.zus || 0)), rpe:rp};
    if (coTpJung()) pk.u18 = true; /* FA-17 */
    const nz = coDaFahrtNz(f.d, L); if (nz) pk.notiz = nz; /* F63 (AU-20): Notiz des Fahrtags, nur mit eigener Zustimmung */
    return cwNetz(pk); /* F74: nie ein Gewicht, auch nicht aus der Notiz */
  });
}
/* Darf für diese Karte die KI gefragt werden? Pro-Code, Zustimmung zu Fahrten, bewertbar, kein Check/Rennen, kein ruhiger Modus,
   höchstens ein Aufruf je Fahrtag (FA-4), online */
function dfxKiDarf(f, ent){
  try {
    if (!f || !ent || f.nodata || f.fest || (f.e && f.e.tg) || f.vt > 3 || (ent.n || 0) >= 1 || dfxBusy || !coKiOn() || !coKiTeam() || !dfxOk()) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    if (dfxTried.has(f.d + '|' + f.k) || dfxRuhig(dfxRegel()) || (ent.seen && ent.th)) return false; /* schon gesehen und bewertet (etwa nach Netzfehler): kein Aufruf mehr */
    return true;
  } catch (e) { elog(e); return false; }
}
/* Nach Import, Morgenwerten, Befinden und beim Zurückkehren in die App (über aeAfter) und beim Start: Karte anlegen, KI fragen */
function dfxRun(){
  try {
    if (!S.p || S.step !== 0 || !coOn()) return;
    const f = dfxAkt(); if (!f) return;
    const st = dfxSt(); let ent = st[f.d], ch = false;
    if (!ent) { ent = st[f.d] = {at:Date.now(), k:f.k, n:0}; dfxClean(); ch = true; }
    else if (ent.k !== f.k) { ent.k = f.k; ch = true; } /* z. B. geplante Einheit nach der Zusatzfahrt: Karte zur Einheit */
    if (ch) save();
    if (dfxKiDarf(f, ent)) { dfxTried.add(f.d + '|' + f.k); setTimeout(() => { dfxHol(f).catch(e => elog(e)); }, 0); }
  } catch (e) { elog(e); }
}
async function dfxHol(f){
  const pk = dfxPaket(f), dev = copuDev(true); if (!pk || !dev) return null;
  dfxBusy = true; let s = 0, j = null;
  try { if (document.getElementById('fx-dfx')) render(); } catch (e) { elog(e); }
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(() => { try { if (ctl) ctl.abort(); } catch (e) { elog(e); } }, 30e3);
    try { const r = await fetch('/api/coach-wunsch', {method:'POST', headers:{'content-type':'application/json', 'x-coach-team':coKiTeam(), 'x-coach-geraet':dev.id}, body:JSON.stringify(pk), signal:ctl ? ctl.signal : undefined});
      s = r.status; try { j = await r.json(); } catch (e) { j = null; } }
    finally { clearTimeout(tm); }
  } catch (e) { s = 0; }
  dfxBusy = false;
  const ent = dfxSt()[f.d];
  if (ent) {
    if (s === 0) { ent.st = 'netz'; coKiErr('f1-netz'); } /* zählt nicht: beim nächsten Öffnen neu */
    else {
      ent.n = (ent.n || 0) + 1; ent.kiTag = iso(0); /* FA-21 neu: an diesem Tag kein KI-Tagesspruch */
      if (s === 200) { const r = dfxPruef(j, pk); if (r) { ent.ki = {was:r.was, ein:r.ein, spr:r.spr || '', k:f.k, L:pk.sprache, rp:pk.rpe || ''}; ent.st = 'ki'; dfxKz('ki'); } else { ent.st = 'pruef'; dfxKz('pruef'); coKiErr('f1-pruef'); } }
      else { const er = j && typeof j.error === 'string' ? j.error : ''; ent.st = 'fehler'; coKiErr(er ? 'f1-srv-' + er : 'f1-http-' + s); }
    }
  }
  try { save(); } catch (e) { elog(e); }
  try { if (document.getElementById('fx-dfx')) render(); } catch (e) { elog(e); }
  return ent;
}

/* ---------- Prüfung des KI-Texts (FA-19, FA-20 mit PR-4, PR-5, PR-11, PR-13, PR-15, PR-17, PR-21) ---------- */
/* zusätzlich zu coTpText (Thema fahrt): Kürzel und Kennzahlen, die nie in den Text gehören, Ursachenwörter, Vorschläge, Themen ohne Beleg */
const DFX_BAN = [...CO_KI_BAN.filter(w => !['watt', 'watts'].includes(w)), '=np', '=if', '=hf', '=hr', '=bpm', '=rpe', '=min', '=std', '=km', '=kilometer', '=kilometern', '=kilometers', '=kilometres', 'km/h', '=vo2max', 'vo2', '=kcal',
  '=weil', '=wegen', 'liegt an', 'because', 'due to', 'mehr als', 'länger als', 'more than', 'longer than', 'vorschlag', 'vorschlagen', 'schlage', 'suggest', 'empfehl', 'recommend', 'solltest', '=should',
  'schlaf', '=sleep', 'ruhepuls', 'resting heart', '=hrv', 'herzfrequenzvariab', 'stress', 'regen', '=rain', 'getrunken', 'gegessen', '=trinken', '=essen', '=drink', '=drinking', '=eat', '=eating', 'infekt', 'krank', '=ill', '=sick'];
const DFX_HITZE = ['hitze', '=heiß', '=heißen', '=heat', '=hot', '=warm', '=wärme', 'warmth'];
/* erlaubte Zahlen: nur die des Pakets (coW5Zahlen); keine Stunden, keine Kilometer (FA-19) */
const dfxZahlen = pk => coW5Zahlen({fahrt:pk.fahrt});
function dfxText(t, pk, Z){
  const L = pk.sprache === 'en' ? 'en' : 'de';
  if (!coTpText(t, {prof:'fahrt', mehr:true, pk:{fahrt:pk.fahrt, ...(pk.notiz ? {notiz:pk.notiz} : {})}, Z})) return false;
  /* F63 (AU-21 Nr. 4): Gesundheitswörter, die wörtlich in der Notiz stehen, sperren FA-20 nicht; AU-21 bis AU-24 prüft coDaText */
  const nzTok = coDaNzTok(coDaNzTexte(pk)), tN = coKiOhne(t, nzTok);
  if (!coDaText(t, pk)) return false;
  const n = coKiN(tN);
  if (coKiAny(n, DFX_BAN).length || /\bR\d{1,2}[a-z]?\b/.test(t)) return false;
  if (!(pk.fahrt.gruende || []).includes('hitze') && coKiAny(n, DFX_HITZE).length) return false;
  if (coBanHits(tN.replace(/gewichtet\p{L}*/giu, 'gw').replace(/normalized power/gi, 'np-wert').replace(/(?:average |mean )?heart rate/gi, 'puls'), L, {}).length) return false; /* „heart rate“ ist ein Messwert, kein Warnzeichen (wie 48g) */ /* „gewichtete Leistung“ ist kein Körpergewicht (wie coTpText) */
  const own = coKiAny(n, CO_KI_SPR[L]).length, other = coKiAny(n, CO_KI_SPR[L === 'en' ? 'de' : 'en']).length; if (other && other > own) return false;
  if ((t.match(/!/g) || []).length > (pk.ton === 'sachlich' ? 0 : 1)) return false;
  return true;
}
/* Antwort {was, einordnung} → {was, ein} oder null (dann bleiben die Sätze der App) */
/* Spruch (Absatz 3): ein kurzer Satz im Ton, ohne Zahl; nie über Gewicht, Körper, Alter, Geschlecht oder Gesundheit (coach-anforderungen) */
const DFX_SPR_BAN = ['gewicht', '=kilo', 'körper', '=bauch', '=figur', 'aussehen', 'speck', '=dick', '=dünn', '=alt', '=alter', '=jung', '=oma', '=opa', '=frau', '=mann', '=mädchen', '=junge', 'gesund', 'krank', '=herz', '=knie', 'rücken',
  '=weight', '=body', '=belly', '=fat', '=skinny', '=old', '=age', '=young', '=girl', '=boy', '=woman', '=man', '=health', '=heart', '=knee', '=back'];
function dfxSpruch(t, pk, Z){
  t = String(t || '').trim(); if (!t || /\d/.test(t) || coWords(t) > 16 || coKiSz(t).length > 2) return '';
  return !coKiAny(coKiN(t), DFX_SPR_BAN).length && dfxText(t, pk, Z) ? t : '';
}
/* Antwort {was, einordnung, spruch} → {was, ein, spr} oder null (dann bleiben die Sätze der App); fällt nur der Spruch durch,
   steht der feste Schlusssatz der App da (dfxSprLokal) */
function dfxPruef(a, pk){
  try {
    if (!a || typeof a !== 'object' || Array.isArray(a) || !pk || !pk.fahrt || typeof a.was !== 'string' || typeof a.einordnung !== 'string') return null;
    const ks = Object.keys(a); if (!(ks.length === 3 && typeof a.spruch === 'string') && ks.length !== 2) return null;
    const was = a.was.trim(), ein = a.einordnung.trim(), Z = dfxZahlen(pk), spr = dfxSpruch(a.spruch, pk, Z), w = coWords(was) + coWords(ein);
    if (!was || !ein || w < 35 || w + coWords(spr) > 95 || coKiSz(was).length > 2 || coKiSz(ein).length > 3) return null;
    return dfxText(was, pk, Z) && dfxText(ein, pk, Z) ? {was, ein, spr} : null;
  } catch (e) { elog(e); return null; }
}
/* Fester Schlusssatz je Ton und Lage für die Karte ohne KI (und wenn der KI-Spruch durchfällt); nie im ruhigen Modus, nie ohne Daten */
/* Lagen: ok, over (zu hart nach Leistung), puls (nur der Puls über der Grenze, neutral), kurz (Dauer unter 0,9 der geplanten),
   verfehlt (Vorgabe bei voller Dauer nicht erreicht), anders (anderes Training), x (Zusatzfahrt). Bei kurz und verfehlt trösten,
   nie Ausreden unterstellen, nie nachholen. */
const DFX_SPR = {
  kumpel:{ok:[['Der Kaffeestopp wäre stolz auf dieses Tempo.', 'The coffee stop would be proud of that pace.'], ['Die Kette hat heute nichts zu meckern.', 'Your chain had nothing to complain about today.']],
    over:[['Der Plan hat gewunken, du warst schon weg.', 'The plan waved, but you were already gone.'], ['Übermut ist auch eine Trittfrequenz.', 'Enthusiasm is a cadence too.']],
    puls:[['Puls notiert, der Plan rollt weiter.', 'Heart rate noted, the plan rolls on.'], ['Die Kette läuft, der Puls ist notiert.', 'The chain runs, the heart rate is logged.']],
    kurz:[['Manche Tage rollen kürzer, das Rad nimmt es dir nicht übel.', 'Some days roll shorter, your bike doesn’t hold a grudge.'], ['Auch eine kurze Runde hält die Kette in Bewegung.', 'A short spin still keeps the chain moving.']],
    verfehlt:[['Nicht jeder Tag trifft die Vorgabe, das Rad trägt es mit Fassung.', 'Not every day hits the target, your bike takes it in stride.'], ['Der Plan bleibt dein Freund, auch an zähen Tagen.', 'The plan is still your friend, even on sticky days.']],
    anders:[['Anders gefahren als geplant, das Rad hat sich nicht beschwert.', 'Not what was planned, your bike didn’t complain.'], ['Planänderung auf eigene Faust, das Rad war dabei.', 'A change of plan on your own, your bike was in.']],
    x:[['Ungeplant, aber das Rad hat sich gefreut.', 'Unplanned, but your bike was happy.'], ['Spontan aufs Rad: Die Ausrede hatte heute keine Chance.', 'A spontaneous ride: the excuse never stood a chance.']]},
  antreiber:{ok:[['Abgehakt. Genau so.', 'Done. Exactly like that.'], ['Vorgabe getroffen, keine Diskussion.', 'Target hit, no discussion.']],
    over:[['Zielbereich heißt Zielbereich, nicht Startlinie für Ehrgeiz.', 'Target zone means target zone, not a launch pad for ambition.'], ['Stark. Nur eben nicht das, was im Plan stand.', 'Strong. Just not what the plan said.']],
    puls:[['Puls notiert. Weiter im Plan.', 'Heart rate noted. On with the plan.'], ['Notiert, abgehakt, weiter.', 'Noted, ticked off, onwards.']],
    kurz:[['Kurzer Tag. Passiert. Nächste Einheit, nächste Chance.', 'Short day. Happens. Next session, next chance.'], ['Abhaken, durchatmen, weiterrollen.', 'Tick it off, breathe, roll on.']],
    verfehlt:[['Nicht getroffen. Abgehakt. Die nächste kommt.', 'Missed it. Done. The next one is coming.'], ['Zäher Tag, ehrlich gefahren.', 'A tough day, honestly ridden.']],
    anders:[['Eigener Plan heute. Notiert.', 'Your own plan today. Noted.'], ['Anders gefahren, sauber notiert. Weiter geht’s.', 'Ridden differently, logged. On we go.']],
    x:[['Extra-Runde notiert. Der Plan hat’s gesehen.', 'Extra ride logged. The plan saw it.'], ['Ungeplant gefahren, sauber notiert.', 'Unplanned ride, neatly logged.']]},
  sachlich:{ok:[['Der Reiz sitzt, wenn die Vorgabe sitzt.', 'The stimulus lands when the target does.'], ['Gleichmäßigkeit ist die unterschätzte Trainingsmethode.', 'Consistency is the underrated training method.']],
    over:[['Über der Vorgabe steigt die Ermüdung schneller als der Nutzen.', 'Above the target, fatigue rises faster than the benefit.'], ['Im Zielbereich wirkt eine Einheit am besten.', 'A session works best within its target zone.']],
    puls:[['Ein Tag mit höherem Puls ist ein Datenpunkt.', 'A day with a higher heart rate is a data point.'], ['Einzelne Pulswerte zeigen erst über mehrere Fahrten ein Bild.', 'Single heart rate values only form a picture over several rides.']],
    kurz:[['Ein kurzer Tag ist ein Datenpunkt, kein Urteil.', 'A short day is a data point, not a verdict.'], ['Konstanz entsteht über Wochen, nicht an einem Tag.', 'Consistency is built over weeks, not in a day.']],
    verfehlt:[['Eine verfehlte Vorgabe ist ein Datenpunkt, kein Urteil.', 'A missed target is a data point, not a verdict.'], ['Die Wirkung entsteht über viele Einheiten, nicht über eine.', 'The effect builds over many sessions, not one.']],
    anders:[['Ein anderes Training ist ein anderer Reiz, kein verlorener Tag.', 'A different session is a different stimulus, not a lost day.'], ['Der Plan bleibt die Richtschnur, ein Tag verschiebt ihn nicht.', 'The plan stays the guide, one day doesn’t shift it.']],
    x:[['Zusatzfahrten zählen in die Wochenbelastung mit.', 'Extra rides count towards the weekly load.'], ['Auch ungeplante Kilometer sind Training.', 'Unplanned kilometres are training too.']]}};
function dfxLage(f){
  const e = f.e; if (f.extra) return 'x'; if (f.fest) return 'ok';
  if (e.dr != null && e.dr < .9) return 'kurz';
  if (e.verdict === 'over') return e.hasP ? 'over' : 'puls';
  if (e.verdict === 'wrong') return 'anders';
  if (e.verdict === 'under') return 'verfehlt';
  if (e.hrc && e.hrc.flag) return 'puls';
  return 'ok';
}
function dfxSprLokal(f, L){
  try {
    if (!f || f.nodata || (f.e && f.e.tg) || dfxRuhig(dfxRegel())) return '';
    const ton = DFX_SPR[(S.coach || {}).ton] ? S.coach.ton : 'kumpel', A = DFX_SPR[ton][dfxLage(f)], h = [...String(f.d)].reduce((q, c) => q + c.charCodeAt(0), 0);
    return A[h % A.length][L ? 1 : 0];
  } catch (er) { elog(er); return ''; }
}

/* ---------- Karte auf Heute ---------- */
const DFX_TXT = {
  zus1:['Dazu kam eine weitere Fahrt.', 'There was one more ride as well.'], zusN:['Dazu kamen {n} weitere Fahrten.', 'There were {n} more rides as well.']};
const dfxL = () => lang() === 'en' ? 1 : 0;
/* Sätze der App (immer da): Absatz 1 und 2 */
function dfxLokal(f){
  const e = f.e, m = Array.isArray(e.msgs) ? e.msgs.filter(Boolean) : [];
  if (f.nodata) return {a:`${mm(Math.round(dfxSec(e) / 60))}${e.km > 0 ? ` · ${lang() === 'en' ? String(e.km) : String(e.km).replace('.', ',')} km` : ''}`, b:'Ohne Watt- und Pulsdaten ist die Fahrt nicht bewertbar.', t:''};
  if (f.extra) return {a:m[0] || '', b:m.slice(1, 3).filter(z => !(e.zw && z === m[m.length - 1])).join(' '), t:''}; /* F95: der Satz zum Rennen steht nur unter „So geht’s weiter“ */
  if (e.tg) return {a:m[0] || '', b:m.slice(1).join(' '), t:''}; /* F73: erledigt ohne Note (13a) */
  const warn = e.hrk && e.hrk.l === 'warn' ? e.hrk.t : '';
  return {a:e.grade || '', t:(e.zwg || (e.x && e.x.zw) || e.plan === 'Zwift-Rennen') ? trTxt(e.plan || e.x.n) : e.plan || (e.x && e.x.n) || '', s:e.score, b:[...m.slice(0, e.ivz || e.ivh || (Array.isArray(e.iv) && e.iv.some(q => q.kz)) ? 3 : 2), warn].filter(Boolean).join(' ')};
}
/* „So geht’s weiter“: adj der App wörtlich (FA-18); bei Zusatzfahrten Anpassung oder der letzte Satz der Auswertung */
function dfxWeiter(f, v){
  const e = f.e;
  if (f.extra) return e.adj || (v && v.t === 'prop' ? '' : (e.msgs || []).slice(-1)[0] || '');
  let a = String(e.adj || '');
  /* FTP-Erhöhung nur, wenn die Karte den FTP-Knopf zeigt (FA-11, FA-16); nie Nachholen (FA-20) */
  if (/^Übernimmst du den höheren FTP/.test(a) && !(v && v.t === 'ftp' && v.v > ((S.p && S.p.ftp) || 0))) return '';
  if (/\bhol\b[^.]*\bnach\b/i.test(a)) a = coKiSz(a).map(z => !/\bhol\b[^.]*\bnach\b/i.test(z) ? z : /^Hol ihn\b/.test(z) ? 'Plane ihn an einem ausgeruhten Tag neu ein.' : '').filter(Boolean).join(' '); /* „hol sie … nach“ raus, „Nachholen musst du nichts“ bleibt */
  return a;
}
const DFX_WT = [['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'], ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']];
const dfxTagTxt = f => `<span data-noi18n>${f.vt === 0 ? ['Heute', 'Today'][dfxL()] : f.vt === 1 ? ['Gestern', 'Yesterday'][dfxL()] : DFX_WT[dfxL()][(new Date(f.d + 'T12:00:00').getDay() + 6) % 7]}</span>`; /* je Sprache, auch in der eingeklappten Zeile */
/* Wird die Karte gerade gezeigt (für die Zusatzfahrt-Karte xrHome)? */
function dfxZeigt(id){ try { const f = dfxAkt(); if (!(f && f.extra && f.e.id === id)) return false; const v = dfxVor(f, dfxRegel()); return !!(v && (v.t === 'prop' || v.t === 'xundo')); } catch (e) { elog(e); return false; } }
/* „Normalized Power“ im KI-Text mit Glossar-Erklärung wie Sweet Spot (glDom erreicht data-noi18n nicht); im Deutschen beim ersten Mal „(gewichtete Leistung)“ */
function dfxGl(h, L){
  try { if (S.gloss === false) return h; const i = GL[lang()].findIndex(g => g[0].test('Normalized Power')); let done = false;
    return h.replace(/Normalized Power/, m => { done = true; return `<span class="gl" tabindex="0" role="button" data-g="${i}">${m}</span>${L || /gewichtete Leistung/.test(h) ? '' : ' (gewichtete Leistung)'}`; }); } catch (e) { elog(e); return h; }
}
/* F60: Inhalt der Auswertung für die Coach-Karte (coCard, 48d; ohne Coach-Karte dfxSolo). Die Kennung fx-dfx bleibt am Block.
   Setzt dfxLz: zu (steht unter „Mehr“), neu (noch nicht gesehen), vor (offener Vorschlag), frag (Zustimmungsfrage), ka (eigene Kacheln),
   mehr (Einordnung und Schlusssatz für „Mehr“, wenn der Block offen steht).
   o.warte: die Coach-Karte hat schon eigene Knöpfe (je Karte eine Kachelgruppe); Vorschlag, „Rückgängig“ und Frage warten dann mit einem Satz.
   Korrekturrunde 1: offen nur die Kurzfassung (was gefahren, Anstrengung, Vorschlag mit Knöpfen, Daumen); Einordnung und Schlusssatz
   stehen unter „Mehr“. „Zur Fahrt-Bewertung“ ist ein Link in der Kopfzeile. */
function dfxTeil(o){
  o = o || {};
  dfxLz = null;
  try {
    const f = dfxAkt(); if (!f) return '';
    const st = dfxSt(); let ent = st[f.d]; if (!ent) { ent = st[f.d] = {at:Date.now(), k:f.k, n:0}; dfxClean(); }
    const L = dfxL(), r = dfxRegel(), v = dfxVor(f, r), lok = dfxLokal(f);
    /* FA-11: Hat die Anstrengung „härter als erwartet“ ergeben, nachdem die KI formuliert hat, gilt ihr Text nicht mehr (Sätze der App) */
    let ki = ent.ki && ent.ki.k === f.k && ent.ki.L === (L ? 'en' : 'de') ? ent.ki : null; if (ki && dfxRpHart(f) && ki.rp !== 'haerter') ki = null;
    const p = (t, gl) => t ? `<p class="mt-2 text-sm">${gl ? dfxGl(esc(t), L) : esc(t)}</p>` : '';
    const zus = !f.extra && f.zus > 0 ? (f.zus === 1 ? DFX_TXT.zus1[L] : DFX_TXT.zusN[L].replace('{n}', f.zus)) : '';
    const kopf = lok.t ? `<span data-noi18n>${esc(lok.t)}</span>: <span>${esc(lok.a)}</span>${lok.s != null ? ` <span data-noi18n>(${esc(lok.s)}/100)</span>` : ''}` : `<span>${esc(lok.a)}</span>`;
    /* Absatz 3: Spruch der KI im gewählten Ton, sonst der feste Schlusssatz der App (wie der Spruch der Coach-Karte gesetzt) */
    const spr = (ki && ki.spr && !dfxRuhig(r) ? ki.spr : '') || dfxSprLokal(f, L), sp = spr ? `<p class="mt-2 text-sm" data-noi18n lang="${L ? 'en' : 'de'}" style="font-style:italic;color:var(--mute)">${esc(spr)}</p>` : '';
    const lg = `data-noi18n lang="${L ? 'en' : 'de'}"`;
    const was = ki ? `<div ${lg}>${p(ki.was + (zus ? ' ' + zus : ''), 1)}</div>` : `<p class="mt-2 text-sm">${kopf}${zus ? ` <span data-noi18n>${esc(zus)}</span>` : ''}</p>`;
    const ein = ki ? `<div ${lg}>${p(ki.ein, !/Normalized Power/.test(ki.was))}</div>` : p(lok.b);
    const busy = dfxBusy && !ki ? `<p class="mt-2 text-xs" role="status" style="color:var(--mute)">Der Coach formuliert die Auswertung …</p>` : '';
    const vs = ent.vs && ent.vs.st ? ent.vs : null, wt = dfxWeiter(f, v); /* je Karte eine Entscheidung */
    /* adj wörtlich; ein „Vorschlag: …“ der Bewertung steht hier nur als Vorschlagszeile mit Kacheln (und nur, wenn dfxVor ihn zulässt) */
    const weiter = wt && !/^Vorschlag:/.test(wt) && !(v && ['undo', 'sundo', 'xundo'].includes(v.t)) ? `<p class="mt-3 text-sm"><b>So geht’s weiter:</b> <span>${esc(wt)}</span></p>` : '';
    let vor = '';
    if (v && v.t === 'undo') vor = ''; /* automatische Änderung: „Rückgängig“ steht schon in „Dein Coach“ bzw. im Hinweis darüber */
    else if (v && (v.t === 'sundo' || v.t === 'xundo') && o.warte) vor = `<p class="mt-2 text-sm">${esc(v.l)}</p><p class="mt-1 text-sm" id="fx-dfxwarte" style="color:var(--mute)">„Rückgängig“ erscheint hier, sobald du oben entschieden hast.</p>`;
    else if (v && (v.t === 'sundo' || v.t === 'xundo')) vor = `${vs && vs.st === 'ok' ? '<p class="mt-2 text-sm" role="status" style="color:var(--ok)">Übernommen.</p>' : ''}<p class="mt-2 text-sm">${esc(v.l)}</p>${coKa([coKaBtn(`dfxTake('${ja(dfxVorSig(v))}')`, 'Rückgängig', false)], {id:'fx-dfxvor', aria:'Plan angepasst'}).replace('class="cokach', 'style="--cokn:1" class="cokach')}`;
    else if (vs) vor = ['undo', 'xundo', 'sundo'].includes(vs.t) ? '' : `<p class="mt-2 text-sm" role="status" style="color:${vs.st === 'ok' ? 'var(--ok)' : 'var(--mute)'}">${vs.st === 'ok' ? 'Übernommen.' : 'Der Plan bleibt, wie er ist.'}</p>`;
    else if (v && o.warte) vor = `<p class="mt-3 text-sm" id="fx-dfxwarte" style="color:var(--mute)">Zu dieser Fahrt gibt es noch einen Vorschlag. Er erscheint, sobald du oben entschieden hast.</p>`;
    else if (v) vor = `<p class="mt-2 text-sm font-semibold">${v.voll ? esc(v.voll) : `<span>Vorschlag:</span> <span>${esc(v.l)}</span>`}</p>${coKa([coKaBtn(`dfxTake('${ja(dfxVorSig(v))}')`, 'Übernehmen', true), coKaBtn(`dfxLass('${ja(dfxVorSig(v))}')`, 'Plan so lassen', false)], {id:'fx-dfxvor', aria:'Vorschlag'}).replace('class="cokach', 'style="--cokn:2" class="cokach')}`;
    const msg = dfxMsg ? `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">${esc(dfxMsg)}</p>` : '';
    const th = ent.th === 1 ? 1 : ent.th === -1 ? -1 : 0;
    /* F60: Daumen als kleine Icon-Zeile (je Karte nur eine Kachelgruppe); Tippfläche 44 pt, Name über aria-label */
    const dau = (k, ico, l) => `<button class="dfxth" aria-label="${l}" title="${l}" aria-pressed="${th === k}" onclick="dfxDaumen(${k})" style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;background:none;border:0;padding:0;color:${th === k ? 'var(--coach)' : 'var(--mute)'}"><span aria-hidden="true" style="display:flex">${svgI(ico, 20)}</span></button>`;
    /* Korrekturrunde 2: rechtsbündig; folgt „Mehr“ direkt, steht es links in derselben Zeile (app.css, #fx-dfx.dfxdau + #fx-comehr) */
    const daumen = `<div class="dfxthz mt-1 flex items-center justify-end gap-1" role="group" aria-labelledby="dfxThL"><span class="min-w-0 text-right text-xs" id="dfxThL" style="color:var(--mute)">War das hilfreich?</span>${dau(1, DFX_UP, 'Hilfreich')}${dau(-1, DFX_DOWN, 'Nicht hilfreich')}</div>`;
    /* gesehen: einmal in der offenen Coach-Karte sichtbar gewesen (für die Morgen-Push FA-22 und den Spruch FA-21); minimiert nie.
       Der Zeitgeber prüft erst nach dem Aufbau, ob die Karte offen ist (sie kann im selben Aufbau aufgehen) */
    if (!ent.seen) { try { if (typeof document === 'undefined' || document.visibilityState !== 'hidden') setTimeout(() => { try { const q = dfxSt()[f.d], el = document.getElementById('fx-dfx');
      if (q && !q.seen && el && !coMinAn() && el.getClientRects().length && document.visibilityState !== 'hidden') { q.seen = Date.now(); dfxJetzt = f.d; save(); } } catch (e) { elog(e); } }, 0); } catch (e) { elog(e); } }
    /* Zustimmung (einmalig, mit Pro-Code): ohne Ja nur die Sätze der App */
    const frag = dfxFrag() && !f.nodata && !f.fest && !o.warte ? `<div class="mt-3 p-3" id="fx-dfxfrag" style="background:var(--tint);border:1px solid var(--line)"><p class="text-sm font-semibold">Soll der Coach deine Fahrten automatisch auswerten?</p><p class="mt-1 text-xs">${DFX_OK_KURZ}</p>${dfxOkWas('dfxOkWasK')}
      ${coKa([coKaBtn('dfxOkSet(true)', 'Ja, auswerten', true), coKaBtn('dfxOkSet(false)', 'Nein, danke', false)], {aria:'Fahrten automatisch auswerten'}).replace('class="cokach', 'style="--cokn:2" class="cokach')}</div>` : '';
    /* Korrekturrunde 1 (FA-11): Anstrengung der geplanten Einheit bis 1 Tag nach der Fahrt; als Kacheln, wenn die Karte sonst keine
       Kachelgruppe hat, sonst als Zeile mit Sprung zum Feld in der Fahrt-Bewertung */
    /* unter „Mehr“: nach dem Daumen oder ab dem zweiten Ansehen (frühere Sitzung oder früherer Tag); offener Vorschlag und offene Frage halten sie sichtbar */
    const offen = !!(v && !vs && v.t !== 'undo') || !!frag || !!dfxMsg;
    const zu = !offen && (!!th || !!(ent.seen && (dfxJetzt !== f.d || lstr(new Date(ent.seen)) < iso(0))));
    /* steht die Auswertung unter „Mehr“, nur die Zeile (die Kacheln wären verborgen und hielten die Antworten der Karte zurück) */
    const rpeF = dfxRpeFrag(f), rpeKa = rpeF && !zu && !o.warte && !frag && !/class="cokach/.test(vor);
    const rpe = !rpeF ? '' : rpeKa ? `<div id="fx-dfxrpe"><p class="mt-3 text-sm font-semibold">Wie anstrengend war’s?</p>${coKa(['l', 'p', 'h'].map(k => coKaBtn(`dfxRpeSet('${ja(k)}')`, CO_RPE_L[k], false, 'aria-pressed="false" ')), {eng:true, aria:'Wie anstrengend war’s?'}).replace('class="cokach', 'style="--cokn:3" class="cokach')}</div>`
      : `<p class="mt-1 text-sm" id="fx-dfxrpe" style="margin-bottom:-6px"><span>Wie anstrengend war’s?</span> <button class="colink" style="min-height:44px;display:inline-flex;align-items:center;gap:2px;vertical-align:middle;text-decoration:none;color:var(--coach)" onclick="dfxRpeSprung()"><span>Eintragen</span><span aria-hidden="true" style="display:flex">${svgI('<path d="M9 6l6 6-6 6"/>', 16)}</span></button></p>`;
    const kz = !f.extra ? coRpeKzUi({e:f.e}, L) : '';
    dfxLz = {d:f.d, zu, neu:!ent.seen && !f.nodata, vor:offen && !!(v && !vs && !['undo', 'sundo', 'xundo'].includes(v.t)) ? dfxVorSig(v) : '', frag:!!frag, ka:/class="cokach/.test(vor + frag + rpe), spr:!!spr, mehr:''};
    const tag = dfxTagTxt(f);
    const link = `<button class="colink" style="min-height:44px;display:inline-flex;align-items:center;gap:2px;text-decoration:none;color:var(--coach)" aria-label="Zur Fahrt-Bewertung" onclick="dfxZurBew()"><span>Bewertung</span><span aria-hidden="true" style="display:flex">${svgI('<path d="M9 6l6 6-6 6"/>', 16)}</span></button>`;
    const kopfz = `<div class="flex items-center gap-2" style="margin:-10px 0"><span aria-hidden="true" style="color:var(--coach);display:flex">${svgI(DFX_IC, 20)}</span><span class="min-w-0 flex-1 text-sm"><b id="dfxH">Deine Fahrt</b> <span aria-hidden="true" style="color:var(--mute)">·</span> <span style="color:var(--mute)">${tag}</span></span>${link}</div>`;
    const ende = `${frag ? '' : daumen}`;
    if (zu) return `<div class="mt-3 pt-3${ende ? ' dfxdau' : ''}" id="fx-dfx" role="group" aria-labelledby="dfxH" style="border-top:1px solid var(--line)">${kopfz}
      ${was}${ein}${sp}${busy}${frag}${weiter}${rpe}${kz}${vor}${msg}${ende}</div>`;
    dfxLz.mehr = ein + sp ? `<div id="fx-dfxmehr">${ein}${sp}</div>` : '';
    return `<div class="mt-3 pt-3${ende ? ' dfxdau' : ''}" id="fx-dfx" role="group" aria-labelledby="dfxH" style="border-top:1px solid var(--line)">${kopfz}
      ${was}${busy}${frag}${weiter}${rpe}${kz}${vor}${msg}${ende}</div>`;
  } catch (e) { elog(e); dfxLz = null; return ''; }
}
/* Anstrengung („Wie war’s?“) fragen: geplante Einheit, höchstens 1 Tag alt, noch ohne rpe, kein offener Teil */
function dfxRpeFrag(f){ try { return !!(f && !f.extra && f.vt <= 1 && f.e && !f.e.rpe && !f.e.partial && f.e.x && /^\d+-\d+$/.test(String(f.k))); } catch (e) { elog(e); return false; } }
/* härter als erwartet (FA-11, wie dfxPaket und exeFeel) */
function dfxRpHart(f){ try { const e = f && !f.extra ? f.e : null, x = (e && e.x) || {}; return !!(e && e.rpe && RPEX[x.t] && e.rpe > RPEX[x.t][1] + 1); } catch (er) { elog(er); return false; } }
/* Anstrengung aus der Karte schreiben: vorhandenes Feld rpe über exeFeel (Woche und Tag der Fahrt, auch gestern in der Vorwoche);
   exeFeel rechnet Entlastung, FTP-Knopf und Erholungswoche neu, render() die Auswertung und den Vorschlag */
function dfxRpeSet(k){
  const f = dfxAkt(); if (!dfxRpeFrag(f) || !CO_RPE_L[k]) return;
  const [w, i] = String(f.k).split('-').map(Number); dfxMsg = ''; coMsg = '';
  try { coGedAw('rpe:' + k); } catch (e) { elog(e); }
  exeFeel(w, i, 'rpe', coRpeWert(f.e, k));
}
/* Sprung direkt zum Feld „Wie anstrengend war die Einheit?“ in der Fahrt-Bewertung */
function dfxRpeSprung(){ const f = dfxAkt(); if (!f || f.extra) return; exeShow = f.k; render(); dykFocus('fx-exerpe', ['#fx-exerpe button']); }
/* F60: Ohne Coach-Karte (kein fertiger Bericht) steht die Auswertung im selben Rahmen „Dein Coach“, mit demselben Minimieren */
function dfxSolo(){
  try {
    if (!coOn()) return ''; const h = dfxTeil(), I = dfxLz; if (!h || !I) return '';
    coMinFall([I.vor ? 'dv:' + I.d + ':' + I.vor : '', I.frag ? 'df:frag' : '']);
    if (coMinAn()) return coMinZeile(I.vor ? 'vor' : I.neu ? 'neu' : '', '');
    const Lc = lang() === 'en' ? 'en' : 'de';
    return `<section class="panel cocard p-4" id="fx-cocard">${coMinKopf()}${I.zu ? coMehrUi('', Lc, h) : h + (I.mehr ? coMehrUi('', Lc, I.mehr) : '')}</section>`;
  } catch (e) { elog(e); return ''; }
}
/* Daumen hoch/runter (FA-23): nur zählen; ein zweiter Tipp auf denselben Daumen nimmt ihn zurück */
function dfxDaumen(k){
  const f = dfxAkt(), ent = f ? dfxSt()[f.d] : null; if (!ent || (k !== 1 && k !== -1)) return;
  const alt = ent.th === 1 ? 1 : ent.th === -1 ? -1 : 0;
  if (alt) dfxKz(alt === 1 ? 'up' : 'down', -1);
  if (alt === k) delete ent.th; else { ent.th = k; dfxKz(k === 1 ? 'up' : 'down'); }
  if (!ent.seen) ent.seen = Date.now();
  save(); render();
}
function dfxZurBew(){
  const f = dfxAkt(); if (!f) return;
  if (f.extra) { try { lbOpenRide(f.e.id); } catch (e) { elog(e); } return; }
  exeShow = f.k; render();
}

/* ---------- FA-21: Auswertungstag ohne KI-Tagesspruch ----------
   F60: Der Verweis im Spruch-Platz entfällt (die Auswertung steht in derselben Karte). Die Regel bleibt: Steht eine frische, noch
   nicht bewertete Auswertung mit Zustimmung da, holt die Coach-Karte an diesem Tag keinen KI-Tagesspruch (gemerkt in S.coach.dfV). */
function dfxSpruchTag(pk, r){
  try {
    if (!pk || !r || !dfxOk() || dfxRuhig(r) || (pk._i && pk._i.evDay)) return false;
    const f = dfxAkt(); if (!f || f.vt > 1 || f.nodata || f.fest) return false;
    const ent = dfxSt()[f.d]; return !(ent && ent.seen && ent.th);
  } catch (e) { elog(e); return false; }
}
/* FA-21 neu (Nutzerentscheid Budget): An einem Tag, an dem f1 gelaufen ist oder der Verweis stand, holt die Coach-Karte keinen
   KI-Tagesspruch; es bleibt der Spruch aus Bausteinen (oder ein schon geholter); steht die Auswertung mit Schlusssatz da, entfällt er. */
function dfxSpruchAus(){
  try { const t = iso(0); if (S.coach && S.coach.dfV === t) return true; if (Object.values(dfxSt()).some(e => e && e.kiTag === t)) return true;
    if (dfxBusy) return true; const f = dfxAkt(), ent = f ? dfxSt()[f.d] || {n:0} : null; if (f && dfxTried.has(f.d + '|' + f.k)) return true; return !!(f && dfxKiDarf(f, ent)); /* f1 läuft gleich: kein Tagesspruch dazu */ } catch (e) { elog(e); return false; }
}
function dfxVerweisMerk(){ try { const t = iso(0); if (S.coach && S.coach.dfV !== t) { S.coach.dfV = t; setTimeout(() => { try { save(); } catch (e) { elog(e); } }, 0); } } catch (e) { elog(e); } }
/* ---------- FA-22: Morgen-Push „Deine Auswertung wartet“ nur bei ungesehener Karte (fester Satz, keine Fahrdaten) ---------- */
function dfxPushWartet(datum){
  try { const f = dfxAkt(); if (!f || f.nodata) return false; const ent = dfxSt()[f.d]; if (!ent || ent.seen) return false;
    const dd = ddiff(f.d, datum); return dd >= 0 && dd <= 1; } catch (e) { elog(e); return false; }
}

/* ---------- Frag den Coach: Kennzahlen (angenommen, Plan so lassen, ohne Antwort) ---------- */
function dfxWuLass(){ dfxKz('nein'); coWuDrop(); }

/* ---------- Lokale Kennzahlen (Einstellungen → Persönlicher Coach; unter Datenschutz nur ein Verweis) ---------- */
function dfxKzUi(){
  try {
    const k = dfxKzSt(); if (!coOn() && !DFX_KZ.some(q => k[q])) return '';
    const row = (l, v) => `<div class="flex items-center justify-between text-sm" style="min-height:32px;border-top:1px solid var(--line)"><span>${l}</span><b data-noi18n>${esc(v)}</b></div>`;
    return `<div class="mt-4 pt-3" id="fx-dfxkz" style="border-top:1px solid var(--line)"><p class="text-sm font-semibold">Coach</p><p class="mt-1 text-xs" style="color:var(--mute)">Zählt nur auf diesem Gerät. Nichts davon verlässt es.</p><div class="mt-2">
      ${row('Auswertungen hilfreich', k.up)}${row('Auswertungen nicht hilfreich', k.down)}${row('Vorschläge übernommen', k.ja)}${row('Plan so gelassen', k.nein)}${row('Fragen ohne Antwort', k.leer)}</div></div>`;
  } catch (e) { elog(e); return ''; }
}
function dfxKzVerweis(){
  return `<p class="mt-3 text-xs" style="color:var(--mute)">Die Coach-Kennzahlen (Daumen, Vorschläge, Fragen ohne Antwort) zählt die App nur auf diesem Gerät: <button class="underline" style="min-height:44px;background:none;border:0;padding:0;color:var(--teal);font:inherit" onclick="dykSet('settings', 'dfxkz')">Coach Caden</button></p>`;
}
DYK_AT.dfxkz = ['set-coach', 'fx-dfxkz'];
/* Hinweis „Wusstest du schon?“: zur Auswertung in der Coach-Karte auf Heute; ohne aktuelle Fahrt zu den Kennzahlen */
/* F60: Karte vorher öffnen; steht die Auswertung unter „Mehr“, „Mehr“ aufklappen. Anker: die Daumen */
function dykDfx(){
  if (dfxAkt()) { try { if (coMinAn()) { S.coach.min = 0; save(); } } catch (e) { elog(e); } navGo(null); if (dfxLz && dfxLz.zu) { coMehrAuf = true; render(); }
    return dykFocus('fx-dfx', ['#fx-dfx .dfxth', '#fx-dfx button']); }
  dykSet('settings', 'dfxkz');
}
DYK_FN.dykDfx = () => dykDfx();
WN_IC.dfx = DFX_IC;
