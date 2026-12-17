/* ---------- F55: Gesundheitswerte aus Garmin, Teil 2: Karte auf „Heute“, Seite unter Fortschritt, Vorschläge (Präfix hg) ----------
   Daten und Regeln: 25a. Texte und Vorschläge nach claude/garmin-gesundheit-fachregeln.md.
   - Karte auf „Heute“ (hgKarte): Stufe mit Symbol und Wort (nie nur Farbe), ein Satz, höchstens ein Vorschlag mit „Plan so lassen“.
     Zeigt der Coach schon einen Vorschlag oder ist heute schon etwas angepasst, gibt es hier keinen Knopf. Sagt eine andere Regel
     „locker“, steht statt „Bereit“ die Überschrift „Nachtwerte unauffällig“ mit dem Grund der anderen Regel.
   - Vorschläge ändern den Plan nur nach Tipp, über die vorhandenen Wege (easyDay, feelDay, feelPlan, mvAskGo) mit coSrc, nie über aeRun.
   - Festlegung 2: Gibt es heute eine Garmin-Einschätzung, erzeugen von Hand eingetragene Morgenwerte keine Vorschläge (hgErsetzt),
     und die Eingabekarte entfällt, solange Garmin die Nacht liefert (hgNachtDa). In hgOhne() (Automatik) gilt beides nicht.
   - S.hg.act = {d, k}: Vorschlag von heute angenommen oder „Plan so lassen“; S.hg.kq: Tag, an dem die Krankheitsfrage beantwortet wurde. */
let hgRng = 30, hgWAsk = false, hgNote = '';
const HG_NAME = {bereit:'Bereit', ruhig:'Eher ruhig', erholung:'Erholung zuerst'};
const HG_IC = {bereit:'<circle cx="12" cy="12" r="9"/><path d="M7.5 12.5l3 3 6-6.5"/>', ruhig:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>', erholung:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>', none:'<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/>',
  seite:'<path d="M12 21c-4-3-8-6-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5-4 8-8 11z"/>', ok:'<path d="M5 12l5 5L20 7"/>', warn:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>', leer:'<path d="M6 12h12"/>'};
const HG_WN = {sl:'dein Schlaf', hv:'deine HFV', rh:'dein Ruhepuls'};
const HG_KN = {light:'Heute etwas leichter', easy:'Heute locker statt hart', kurz:'Etwas kürzer', mvtest:'Fitness-Check verschieben'};
const hgH = m => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;
const hgTagT = d => d === iso(0) ? 'heute' : d === iso(-1) ? 'gestern' : fmt(d).slice(0, 6);
const hgIc = (k, s) => svgI(HG_IC[k], s || 20);

/* ---------- Sätze ---------- */
function hgSatz(r){
  const w = HG_WN[r.wert] || 'ein Wert';
  const T = {ok:'Deine Nachtwerte sind unauffällig, der Plan passt.', schlafLeicht:'Dein Schlaf war kürzer als üblich, sonst ist nichts auffällig.',
    hfvLeicht:'Deine HFV liegt im 7-Tage-Schnitt etwas unter deinem Normalbereich, sonst ist nichts auffällig.',
    fitWert:`Du fühlst dich fit, aber ${w} ist heute auffällig. Achte beim Einfahren auf dein Gefühl.`, wert:`Heute ist ${w} deutlich auffällig, geh es etwas ruhiger an.`,
    muede:'Du fühlst dich müde, geh es heute etwas ruhiger an.', krankWar:'Du warst gerade krank, bleib heute noch locker.', mehrere:'Mehrere Nachtwerte sind auffällig, heute geht Erholung vor.',
    muedeWert:`Du bist müde und ${w} ist auffällig, heute geht Erholung vor.`, platt:'Du fühlst dich platt, heute geht Erholung vor.',
    krank:'Du hast dich krank gemeldet, heute geht Erholung vor.', erkaeltet:'Du hast dich erkältet gemeldet, heute geht Erholung vor.', schmerzen:'Du hast Schmerzen gemeldet, heute geht Erholung vor.',
    nacht:'Keine Werte von heute, deshalb keine Einschätzung.', wenige:'Für eine Einschätzung fehlen heute noch Werte.',
    aufbau:`Normalbereich im Aufbau: ${r.nb} von 14 Nächten. Die letzten 7 Nächte zählen noch nicht mit.`, event:'Eine kurze Nacht vor dem Rennen ist normal.'};
  return (T[r.g] || '') + (r.hoch ? ' Hohe HFV heißt nicht automatisch erholt.' : '');
}
/* Grund einer anderen Regel, die heute „locker“ sagt (Coach-Regel dieses Aufbaus). '' = kein Widerspruch */
const HG_GEGEN = {R7:'gestern war schon hart', R7p:'gestern war schon hart', R6:'die Belastung der letzten Tage ist hoch', R4p:'dein Puls lag bei der letzten Fahrt höher als sonst', VL4:'es ist die erste Fahrt nach deinen Schmerzen',
  R2:'mehrere Zeichen sprechen für zu wenig Erholung', R1:'du hattest eine längere Pause', R4a:'deine Morgenwerte sind auffällig', R4b:'deine Morgenwerte sind auffällig', R4c:'deine Morgenwerte sind auffällig', R5:'du hast dich müde gemeldet'};
function hgGegen(){
  try { const m = typeof coMemo !== 'undefined' && coMemo, r = m && m.r; if (!r || /^R0/.test(r.id)) return '';
    const lock = r.auto || ['easy', 'light', 'calmer', 'recw', 'reent'].includes(r.kn) || ['R5', 'R7p'].includes(r.id) || (r.id === 'R4p' && !r.ok);
    return lock ? HG_GEGEN[r.id] || 'eine andere Regel rät heute zur Ruhe' : ''; } catch (e) { elog(e); return ''; }
}
/* ---------- Vorschlag ---------- */
/* {kn, txt}: Knopf (HG_KN) und/oder Zusatzsatz nach der Tabelle der Fachregeln; null: nichts */
function hgVorschlag(r){
  try {
    const p = S.p; if (!r || !['ruhig', 'erholung'].includes(r.st) || r.z < 4 || !p || !S.plan || S.step !== 0 || !hasStarted(p) || S.wk !== curWeek(p)) return null;
    const t = todayIdx(), x = S.plan[t], er = r.st === 'erholung'; if (!x || !(x.m > 0) || x.t === 'rest') return null;
    if (hgErledigt() || x.adapted || x.orig || (S.blocked || {})[t]) return null;
    if (hgLage().taper || /^Aktivierung/.test(x.n || '')) return {kn:null, txt:''};
    if (x.t === 'test') return {kn:'mvtest', txt:''};
    if (x.t === 'rec' || x.t === 'com' || x.parts) return {kn:null, txt:er ? 'Auslassen ist in Ordnung.' : ''};
    if (HARD.includes(x.t) || x.t === 'long' || x.m >= 150) return {kn:er ? 'easy' : 'light', txt:''};
    return er ? (x.m >= 60 ? {kn:'kurz', txt:''} : {kn:null, txt:''}) : {kn:null, txt:'Bleib heute wirklich locker.'};
  } catch (e) { elog(e); return null; }
}
const hgActHeute = () => { const a = S.hg && S.hg.act; return a && a.d === iso(0) ? a : null; };
/* Darf die Karte heute einen Knopf zeigen? Höchstens ein Vorschlag pro Tag über alle Karten */
function hgKnopfFrei(){
  try { if (hgActHeute()) return false; const c = S.coach && S.coach.act; if (c && c.d === iso(0) && c.k !== 'keep' && c.k !== 'ack') return false;
    const m = typeof coMemo !== 'undefined' && coMemo, r = m && m.r; if (r && (r.calm || r.auto || CO_PLAN.includes(r.kn))) return false;
    if (typeof aeHeute === 'function' && aeHeute()) return false; return true; } catch (e) { elog(e); return false; }
}
function hgTake(kn){
  const r = hgHeute(), v = hgVorschlag(r), t = todayIdx(); hgNote = '';
  if (kn === 'keep') { if (S.hg) { hgSt().act = {d:iso(0), k:'keep'}; save(); } return render(); }
  if (!v || v.kn !== kn || !hgKnopfFrei()) { hgNote = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  if (kn === 'mvtest') { S.coach = S.coach || {}; mvAskGo(t); if (typeof mvAsk !== 'undefined' && mvAsk) { mvAsk.co = 'mvtest'; mvAsk.cor = 'HG'; render(); } return; }
  const x0 = S.plan[t];
  const ch = coRun('Nach deinen Nachtwerten: ' + HG_KN[kn], () => {
    if (kn === 'easy') easyDay(t);
    else if (kn === 'light') feelDay(t, 'tired');
    else { const y = feelPlan(x0, 'tired'); ['feel', 'feelWhy'].forEach(k => { delete y[k]; }); S.plan[t] = {...y, adapted:true, orig:x0};
      note(`${DAYS[t]}: etwas kürzer`, `Statt „${x0.n}“ (${mm(x0.m)}) steht jetzt „${y.n}“ (${mm(y.m)}) im Plan. Deine Nachtwerte sprechen heute für Erholung. Nachholen ist nicht nötig.`, t); }
  });
  if (ch && S.plan[t]) { S.plan[t].coSrc = 1; S.plan[t].hgSrc = 1; S.coach = S.coach || {}; S.coach.act = {d:iso(0), r:'HG', k:'easy'}; hgSt().act = {d:iso(0), k:kn}; }
  save(); render();
}
function hgKf(ja){ if (S.hg) { hgSt().kq = iso(0); save(); } if (ja) { try { navGo(null); } catch (e) { elog(e); } heroTab = 'feel'; render(); try { dykFocus(null, '.feelb'); } catch (e) { elog(e); } return; } render(); }

/* ---------- Festlegung 2 und Überlastungszeichen ---------- */
/* Heute gibt es eine Garmin-Einschätzung: Handwerte erzeugen keine Vorschläge. In der Automatik (hgOhne) immer false. */
function hgErsetzt(){ try { const r = hgHeute(); return !!(r && r.ausw); } catch (e) { elog(e); return false; } }
/* Garmin hat die Nacht von heute geliefert: keine Eingabekarte für Morgenwerte */
function hgNachtDa(){ try { return !hgAus && hgOk() && hgWert(hgSt().d, iso(0), 'sl') != null; } catch (e) { elog(e); return false; } }
/* „Viel Belastung, wenig Erholung“: null = Garmin zählt nicht (dann gelten die Handwerte), sonst ob an 3 der letzten 5 Tage
   der Ruhepuls (ab Mittel + 5, nie das Tagesminimum) oder der Schlaf auffällig war. Höchstens ein Zeichen. */
function hgOvl(){
  try { if (hgAus || !hgOk()) return null; const d = hgSt().d, t = iso(0); if (!hgHat2(d, t)) return null;
    let n = 0; for (let k = 0; k < 5; k++) { const w = hgStufe(d, addD(t, -k)).w; if (w.rh.lv === 2 || w.sl.lv > 0) n++; } return n >= 3; } catch (e) { elog(e); return null; }
}

/* ---------- Karte auf „Heute“ ---------- */
function hgKopf(r, gegen){
  const k = r.st || 'none', name = r.st === 'bereit' && gegen ? 'Nachtwerte unauffällig' : HG_NAME[r.st] || (r.g === 'event' ? 'Nachtwerte' : 'Keine Einschätzung');
  return `<span class="hg-ic" aria-hidden="true">${hgIc(k, 24)}</span><span class="min-w-0 flex-1"><span class="block text-xs" style="color:var(--mute)">Nachtwerte aus Garmin</span><span class="hd block text-xl font-semibold" id="hg-stufe">${name}</span></span>`;
}
function hgText(r, gegen){
  if (r.st === 'bereit' && gegen) return r.n ? `Heute lieber locker: ${gegen}.` : `Deine Nachtwerte sind unauffällig, aber ${gegen}, deshalb heute lieber locker.`;
  return hgSatz(r);
}
function hgKarte(){
  try {
    const p = S.p; if (!p || !hasStarted(p) || !hgOk()) return ''; const r = hgHeute(); if (!r || !hgHat2(hgSt().d, r.tag)) return '';
    const gegen = hgGegen(), v = hgVorschlag(r), frei = hgKnopfFrei(), act = hgActHeute();
    const kn = v && v.kn && frei ? `<div class="mt-3 flex flex-wrap gap-2"><button class="btn lbl !w-auto !py-2" style="min-height:44px" onclick="hgTake('${ja(v.kn)}')">${HG_KN[v.kn]}</button><button class="ghost lbl !py-2" style="min-height:44px" onclick="hgTake('keep')">Plan so lassen</button></div>` : '';
    const zus = v && v.txt ? `<p class="mt-1 text-sm">${v.txt}</p>` : '';
    const fertig = act && act.k !== 'keep' ? '<p class="mt-2 text-sm" style="color:var(--ok)">Übernommen. Rückgängig geht über die Leiste unten.</p>' : '';
    const kf = r.kf && r.z >= 4 && !(S.hg && S.hg.kq === r.tag) ? `<div class="hg-kf mt-3 p-3" role="group" aria-label="Krankheitsfrage"><p class="text-sm font-semibold">Deine Werte weichen heute deutlich ab: Fühlst du dich krank?</p><div class="mt-2 flex flex-wrap gap-2"><button class="ghost lbl !py-2" style="min-height:44px" onclick="hgKf(true)">Ja, Befinden eintragen</button><button class="ghost lbl !py-2" style="min-height:44px" onclick="hgKf(false)">Nein</button></div></div>` : '';
    const werte = HG_KERN.map(k => { const w = r.w[k]; return w.v == null ? '' : `<span class="hg-w${w.lv > 0 ? ' auf' : ''}"><span>${{sl:'Schlaf', hv:'HFV', rh:'Ruhepuls'}[k]}</span> <b>${k === 'sl' ? hgH(w.v) + ' Std.' : k === 'hv' ? Math.round(w.v) + ' ms' : Math.round(w.v)}</b>${w.lv > 0 ? `<span class="sr-only">, auffällig</span>${hgIc('warn', 14)}` : ''}</span>`; }).join('');
    return `<section class="panel hgk hg-${r.st || 'none'} p-4" id="fx-hgk"><button class="hg-kopf" onclick="goPg('shg')" aria-label="Nachtwerte aus Garmin öffnen">${hgKopf(r, gegen)}<span aria-hidden="true" class="text-xl" style="color:var(--mute)">›</span></button>
      <p class="mt-2 text-sm" id="hg-satz">${hgText(r, gegen)}</p>${zus}${werte ? `<div class="hg-wz mt-2">${werte}</div>` : ''}${kf}${kn}${fertig}${hgNote ? `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">${esc(hgNote)}</p>` : ''}</section>`;
  } catch (e) { elog(e); return ''; }
}

/* ---------- Verlauf (eigene SVG) ---------- */
const HG_M = {sl:['Schlaf', 'Std.'], hv:['HFV', 'ms'], rh:['Ruhepuls', 'Schläge'], st:['Stress', ''], bx:['Body Battery, höchster Wert', ''], re:['Atmung', 'Atemzüge/Min.'], ox:['SpO2', '%'], sp:['Schritte', ''], kg:['Gewicht', 'kg'], vo:['VO2max (Garmin)', '']};
const hgFmt = (k, v) => k === 'sl' ? hgH(v) : k === 'sp' ? String(Math.round(v)) : k === 'kg' || k === 're' || k === 'vo' ? String(Math.round(v * 10) / 10).replace('.', ',') : String(Math.round(v));
function hgChart(k, n){
  const d = hgSt().d, t = iso(0), W = 340, H = 118, L = 30, R = 8, T = 8, B = 18, P = [];
  for (let i = n - 1; i >= 0; i--) { const day = addD(t, -i), x = d[day], v = x ? hgV(k, x[k]) : null; if (v != null) P.push({i:n - 1 - i, day, v, rm:k === 'rh' && !!x.rm}); }
  if (P.length < 2) return `<p class="mt-1 text-sm" style="color:var(--mute)">In diesem Zeitraum gibt es zu wenige Werte.</p>`;
  const b = HG_KERN.includes(k) ? hgStufe(d, t).w[k] : null, ref = [];
  if (b && b.ok) { if (k === 'sl') ref.push(b.u); if (k === 'hv') ref.push(b.lo, b.hi); if (k === 'rh') ref.push(b.m, b.m + 5); }
  const vs = P.map(q => q.v).concat(ref), bar = k === 'sl' || k === 'sp', lo0 = Math.min(...vs), hi0 = Math.max(...vs), pad = Math.max((hi0 - lo0) * .12, k === 'sl' ? 20 : 1), lo = bar ? Math.max(0, lo0 - pad * 3) : lo0 - pad, hi = hi0 + pad;
  const X = i => L + (n === 1 ? .5 : i / (n - 1)) * (W - L - R), Y = v => T + (H - T - B) * (1 - (v - lo) / Math.max(1e-9, hi - lo)), f = x => x.toFixed(1);
  let s = `<line class="hg-ax" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/><text class="tx" x="${L - 4}" y="${f(Y(hi0) + 3)}" text-anchor="end">${hgFmt(k, hi0)}</text><text class="tx" x="${L - 4}" y="${f(Y(lo0) + 3)}" text-anchor="end">${hgFmt(k, lo0)}</text>`;
  if (b && b.ok && k === 'hv') s += `<rect class="hg-band" x="${L}" y="${f(Y(b.hi))}" width="${W - L - R}" height="${f(Math.max(1, Y(b.lo) - Y(b.hi)))}"/>`;
  if (b && b.ok && k === 'sl') s += `<line class="hg-ref" x1="${L}" x2="${W - R}" y1="${f(Y(b.u))}" y2="${f(Y(b.u))}"/>`;
  if (b && b.ok && k === 'rh') s += `<line class="hg-ref" x1="${L}" x2="${W - R}" y1="${f(Y(b.m))}" y2="${f(Y(b.m))}"/><line class="hg-ref hg-ref2" x1="${L}" x2="${W - R}" y1="${f(Y(b.m + 5))}" y2="${f(Y(b.m + 5))}"/>`;
  if (bar) { const bw = Math.max(1.5, Math.min(14, (W - L - R) / n * .7)); P.forEach(q => { s += `<rect class="hg-bar" x="${f(X(q.i) - bw / 2)}" y="${f(Y(q.v))}" width="${f(bw)}" height="${f(Math.max(1, H - B - Y(q.v)))}"/>`; }); }
  else { let pth = ''; P.forEach((q, j) => { pth += (j && q.i - P[j - 1].i <= 3 ? 'L' : 'M') + f(X(q.i)) + ' ' + f(Y(q.v)); }); s += `<path class="hg-ln" d="${pth}"/>`; if (n <= 31) P.forEach(q => { s += `<circle class="${q.rm ? 'hg-rm' : 'hg-dot'}" cx="${f(X(q.i))}" cy="${f(Y(q.v))}" r="2.4"/>`; }); }
  s += `<text class="tx" x="${L}" y="${H - 5}">${fmt(addD(t, 1 - n)).slice(0, 6)}</text><text class="tx" x="${W - R}" y="${H - 5}" text-anchor="end">${fmt(t).slice(0, 6)}</text>`;
  const lg = !b || !b.ok ? '' : k === 'sl' ? `Gestrichelt: üblich ${hgH(b.u)} Std.` : k === 'hv' ? `Band: dein Normalbereich ${b.lo} bis ${b.hi} ms.` : `Gestrichelt: üblich ${b.m} und Grenze ${b.m + 5}.`;
  const vals = P.map(q => q.v), mean = vals.reduce((a, c) => a + c, 0) / vals.length;
  return `<svg class="hg-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${HG_M[k][0]}, ${n} Tage: ${P.length} Werte, Mittel ${hgFmt(k, mean)}, von ${hgFmt(k, Math.min(...vals))} bis ${hgFmt(k, Math.max(...vals))}">${s}</svg>${lg ? `<p class="text-xs" style="color:var(--mute)">${lg}</p>` : ''}`;
}
function hgVerlauf(k){ return `<div class="mt-3"><p class="text-sm font-semibold">${HG_M[k][0]}${HG_M[k][1] ? ` <span class="font-normal" style="color:var(--mute)">(${HG_M[k][1]})</span>` : ''}</p>${hgChart(k, hgRng)}</div>`; }
const hgRngUi = () => `<div class="flex flex-wrap gap-2" role="group" aria-label="Zeitraum">${[7, 30, 90].map(n => `<button class="${hgRng === n ? 'btn' : 'ghost'} !w-auto !px-3 !py-2 text-sm" style="min-height:44px" aria-pressed="${hgRng === n}" onclick="hgRng=${n};render()">${n} Tage</button>`).join('')}</div>`;

/* ---------- Seite ---------- */
const HG_HINWEIS = ['Garmin sieht den persönlichen API-Schlüssel nur für eigene Anwendungen zum eigenen Gebrauch vor. Garmin kann den Schlüssel sperren.',
  'Beim Abruf laufen deine Werte über den Vermittler dieser App bei Netlify. Dort werden sie nicht gespeichert.',
  'Die Werte liegen in diesem Gerät und stehen in jeder Sicherungsdatei.',
  'Sobald Garmin deine Morgenwerte liefert, entlastet die App nicht mehr automatisch aus Morgenwerten. Aus den Nachtwerten macht sie nur Vorschläge, du entscheidest.'];
function hgZeile(k, r){
  const w = r.w[k], nm = {sl:'Schlaf', hv:'HFV (Nachtwert)', rh:'Ruhepuls'}[k], val = w.v == null ? '–' : k === 'sl' ? hgH(w.v) + ' Std.' : k === 'hv' ? Math.round(w.v) + ' ms' : String(Math.round(w.v));
  const bau = `Normalbereich im Aufbau: ${w.n} von 14 Nächten. Die letzten 7 Nächte zählen noch nicht mit.`;
  const norm = !w.ok ? '' : k === 'sl' ? `Üblich: ${hgH(w.u)} Std.` : k === 'hv' ? `7-Tage-Schnitt ${w.s} ms, Normalbereich ${w.lo} bis ${w.hi} ms` : `Üblich: ${w.m}, auffällig ab ${w.m + 5}`;
  const st = w.lv === 2 ? ['warn', 'deutlich auffällig'] : w.lv === 1 ? ['warn', 'leicht auffällig'] : w.lv === 0 ? ['ok', 'unauffällig'] : k === 'rh' && w.rm ? ['leer', 'nur Tagesminimum, zählt nicht'] : w.v == null ? ['leer', 'kein Wert von heute'] : !w.ok ? ['leer', 'noch ohne Bewertung'] : k === 'hv' && hgLage().taper ? ['leer', 'im Tapering nicht gewertet'] : k === 'hv' ? ['leer', 'zu wenige Nächte in dieser Woche'] : ['leer', 'heute nicht gewertet'];
  return `<div class="hg-z${w.lv > 0 ? ' auf' : ''}" id="hg-z-${k}"><div class="flex items-baseline gap-2"><span class="min-w-0 flex-1 font-semibold">${nm}</span><b class="hd text-xl">${val}</b></div>
    <p class="hg-st mt-1 text-sm"><span aria-hidden="true">${hgIc(st[0], 16)}</span><span>${st[1]}</span></p><p class="mt-1 text-xs" style="color:var(--mute)">${w.ok ? norm : bau}</p></div>`;
}
/* Letzter vorhandener Wert eines Felds: {v, day} oder null */
function hgLetzt(k, max){ const d = hgSt().d, t = iso(0); for (let i = 0; i < (max || 90); i++) { const day = addD(t, -i), x = d[day], v = x ? hgV(k, x[k]) : null; if (v != null) return {v, day}; } return null; }
const hgWz = (nm, val, day) => `<div class="hg-kv"><span class="min-w-0 flex-1">${nm}</span><b>${val}</b><span class="text-xs" style="color:var(--mute)">${hgTagT(day)}</span></div>`;
function hgStand(){
  const h = hgSt(), m = hgMsg, kann = hgKann();
  const T = {voll:'Der Speicher ist voll. Die neuen Werte wurden nicht gespeichert.', auth:'Garmin hat deinen API-Schlüssel abgelehnt. Erstelle unter Einstellungen → Garmin Connect einen neuen.', nokey:'Es ist kein Garmin-API-Schlüssel eingetragen.', rate:'Zu viele Abrufe in kurzer Zeit. Bitte in einer Minute noch einmal versuchen.', tool:'Der Vermittler dieser App kennt die Gesundheitswerte noch nicht. Versuch es nach dem nächsten Update noch einmal.'};
  const msg = !m ? '' : m.ok ? `<p class="mt-2 text-sm" role="status" style="color:var(--ok)">Werte geholt.${m.fehlt && m.fehlt.length ? ' Ein Teil fehlt noch, die App holt ihn beim nächsten Mal.' : ''}</p>` : `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">${T[m.code] || 'Garmin ist gerade nicht erreichbar. Versuch es später noch einmal.'}</p>`;
  return `<div class="mt-3" id="fx-hgholen"><p class="text-xs" style="color:var(--mute)">${h.last ? `Zuletzt geholt: ${fmt(lstr(new Date(h.last)))}, ${new Date(h.last).toTimeString().slice(0, 5)} Uhr.` : 'Noch keine Werte geholt.'}</p>
    ${kann ? `<button class="ghost mt-2 !w-auto !py-2 text-sm" style="min-height:44px" ${hgBusy ? 'disabled' : ''} onclick="hgHolen()">${hgBusy ? 'Holt Werte …' : 'Jetzt holen'}</button>` : gmBedOffen() ? gmBedKarte(true) : `<p class="mt-2 text-sm">Garmin ist auf diesem Gerät nicht verbunden. Neue Werte kommen erst nach dem Verbinden.</p><button class="ghost mt-2 !w-auto !py-2 text-sm" style="min-height:44px" onclick="goPg('set-gm')">Garmin verbinden</button>`}${msg}</div>`;
}
function hgHolen(){ const p = hgSync(); render(); Promise.resolve(p).then(() => render()).catch(e => { elog(e); render(); }); }
function hgJa(){ const p = hgZustimmen(); render(); Promise.resolve(p).then(() => render()).catch(e => { elog(e); render(); }); }
function hgErkl(){
  return `<details class="wsec panel mt-4" id="fx-hgerkl"><summary style="min-height:44px"><span class="font-semibold">Wie wird das berechnet?</span><span class="wchev" aria-hidden="true">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary><div class="px-4 pb-4 text-sm space-y-2">
    <p>Die App vergleicht jede Nacht mit deinem eigenen Normalbereich. Er entsteht aus den Garmin-Nächten der Tage 8 bis 37 zurück, je Wert getrennt. Dafür braucht es mindestens 14 gültige Nächte.</p>
    <p><b>Schlaf:</b> auffällig bei unter 6 Stunden und mindestens 30 Minuten weniger als üblich, oder bei unter 7 Stunden und mindestens 90 Minuten weniger als üblich. Deutlich auffällig bei unter 5 Stunden oder wenn auch die Nacht davor auffällig war.</p>
    <p><b>HFV:</b> Es zählt der Schnitt aus heute und den 6 Tagen davor, nie eine einzelne Nacht. Leicht auffällig unter Mitte minus halbe Streuung, deutlich unter Mitte minus ganze Streuung. Eine hohe HFV wertet die App nie als besonders fit. Im Tapering zählt die HFV nicht.</p>
    <p><b>Ruhepuls:</b> auffällig ab 5 Schlägen über deinem Mittel. Meldet Garmin nur das Tagesminimum, zählt der Wert nicht.</p>
    <p><b>Stufen:</b> Zwei auffällige Werte heißen „Erholung zuerst“, ein deutlich auffälliger Wert „Eher ruhig“. Dein Befinden zählt mit: müde oder platt geht vor. „Bereit“ heißt nur: nichts Auffälliges in den ausgewerteten Nachtwerten. Die App ändert den Plan dadurch nie selbst, sie schlägt nur vor.</p>
    <p><b>Grenzen:</b> Das ist keine Diagnose und kein Medizinprodukt. Für Atmung und SpO2 zeigt die App nur den Verlauf, ohne Grenze und ohne Entwarnung. Stress und Body Battery sind Schätzungen von Garmin und zählen nicht in die Stufe. Zyklus, Alkohol, Hitze, Höhe und neue Medikamente können die Werte verschieben. ${HLTH_T[0]}</p>
    <p class="text-xs" style="color:var(--mute)">Die Grenzen für Schlaf und die Stufe „deutlich“ bei der HFV sind Annahmen der App. Grundlagen: HFV als 7-Tage-Schnitt (<a class="underline" target="_blank" rel="noopener" href="https://doi.org/10.3390/ijerph181910299">Manresa-Rocamora 2021</a>), einzelne HFV-Nächte nicht bewerten (<a class="underline" target="_blank" rel="noopener" href="https://doi.org/10.3389/fphys.2014.00073">Buchheit 2014</a>), Befinden reagiert empfindlich auf Belastung (<a class="underline" target="_blank" rel="noopener" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4789708">Saw 2016</a>).</p></div></details>`;
}
function hgHinweisBox(){ return `<ul class="mt-2 list-disc space-y-1 pl-5 text-sm" id="hg-hinweis">${HG_HINWEIS.map(t => `<li>${t}</li>`).join('')}</ul>`; }
function hgWeg2(){ hgWAsk = false; hgWiderruf(); }
function hgWiderrufUi(){
  if (!hgWAsk) return `<button id="hgWB" class="ghost mt-3 !w-auto text-sm" style="min-height:44px" onclick="hgWAsk=true;render()">Zustimmung widerrufen und Werte löschen</button>`;
  return `<div class="hg-kf mt-3 p-3" role="alertdialog" aria-label="Zustimmung widerrufen"><p class="text-sm font-semibold">Zustimmung widerrufen und Gesundheitswerte löschen?</p><p class="mt-1 text-sm">Die App löscht alle Gesundheitswerte aus Garmin auf diesem Gerät, auch in den automatischen Schnappschüssen, und holt keine neuen. An den KI-Coach geht dann nichts mehr dazu. Deine Fahrten und die Garmin-Verbindung bleiben. Früher gespeicherte Sicherungsdateien enthalten die Werte weiter.</p>
    <div class="mt-2 flex flex-wrap gap-2"><button class="btn lbl !w-auto !py-2" style="min-height:44px" onclick="hgWeg2()">Ja, löschen</button><button class="ghost lbl !py-2" style="min-height:44px" onclick="hgWAsk=false;render()">Abbrechen</button></div></div>`;
}
function hgSeite(){
  const kopf = '<p class="text-sm" style="color:var(--mute)">Schlaf, Herzfrequenz-Variabilität (HFV) und Ruhepuls aus Garmin Connect, verglichen mit deinem eigenen Normalbereich. Daraus entsteht eine Einschätzung für heute: Bereit, Eher ruhig oder Erholung zuerst.</p>';
  if (gmInClaude()) return `<section class="panel p-4" id="fx-hg">${kopf}<p class="mt-2 text-sm">Die Gesundheitswerte gibt es nur in der Web-App. In der Claude-Desktop-App holt die Erweiterung nur Fahrten.</p></section>`;
  if (!hgOk()) return `<section class="panel p-4" id="fx-hg">${kopf}<p class="mt-3 font-semibold">Bevor du zustimmst</p>${hgHinweisBox()}
    <p class="mt-2 text-sm" style="color:var(--mute)">Du brauchst eine Garmin-Uhr, die du nachts trägst. Die App liest nur, sie schreibt nichts in dein Garmin-Konto. Die Zustimmung kannst du hier jederzeit widerrufen, dann löscht die App die Werte.</p>
    <button id="hgJaB" class="btn mt-3 !w-auto" style="min-height:44px" onclick="hgJa()">Einverstanden, Werte holen</button>${gmMode() === 'web' ? '' : '<p class="mt-2 text-sm">Garmin ist noch nicht verbunden. Nach der Zustimmung verbindest du Garmin unter Einstellungen → Garmin Connect.</p>'}</section>${hgErkl()}`;
  const h = hgSt(), r = hgHeute(), hat = hgHat2(h.d, r.tag), gegen = '';
  const oben = hat ? `<section class="panel hgk hg-${r.st || 'none'} p-4" id="fx-hg"><div class="flex items-center gap-3">${hgKopf(r, gegen)}</div><p class="mt-2 text-sm">${hgSatz(r)}</p>${r.kf && r.z >= 4 ? '<p class="mt-2 text-sm font-semibold">Deine Werte weichen heute deutlich ab: Fühlst du dich krank?</p>' : ''}${hgStand()}</section>`
    : `<section class="panel p-4" id="fx-hg">${kopf}<p class="mt-3 font-semibold">${h.last ? 'Keine Nachtwerte gefunden' : 'Noch keine Werte'}</p><p class="mt-1 text-sm">${h.last ? 'Garmin liefert für dein Konto in den letzten 14 Tagen weder Schlaf noch HFV. Dafür brauchst du eine Garmin-Uhr, die du nachts trägst und die mit Garmin Connect abgleicht. Eine Einschätzung gibt es erst mit mindestens zwei der drei Werte.' : 'Hol die Werte jetzt ab, dann siehst du, was Garmin für dein Konto liefert.'}</p>${hgStand()}</section>`;
  const kern = hat ? `<section class="panel p-4 mt-4" id="fx-hgkern"><p class="eyebrow mb-2">Nachtwerte von heute</p><div class="hg-zl">${HG_KERN.map(k => hgZeile(k, r)).join('')}</div></section>` : '';
  const st = hgLetzt('st', 7), bx = hgLetzt('bx', 7), bn = bx && h.d[bx.day] ? hgV('bn', h.d[bx.day].bn) : null;
  const gs = st || bx ? `<section class="panel p-4 mt-4" id="fx-hggs"><p class="eyebrow mb-2">Garmins Schätzung</p>${st ? hgWz('Stress im Tagesmittel', Math.round(st.v), st.day) : ''}${bx ? hgWz('Body Battery', bn != null ? `${Math.round(bn)} bis ${Math.round(bx.v)}` : String(Math.round(bx.v)), bx.day) : ''}<p class="mt-2 text-xs" style="color:var(--mute)">Beide Werte schätzt Garmin vor allem aus der HFV. Sie zählen deshalb nicht in die Einschätzung. Werte von heute sind noch unvollständig.</p></section>` : '';
  const W = [['re', 'Atmung', v => hgFmt('re', v) + ' Atemzüge/Min.'], ['ox', 'SpO2', v => Math.round(v) + ' %'], ['sp', 'Schritte', v => Math.round(v).toLocaleString('de-DE')], ['kg', 'Gewicht', v => hgFmt('kg', v) + ' kg'], ['vo', 'VO2max (Garmin, Rad)', v => hgFmt('vo', v)]].map(([k, nm, f]) => { const q = hgLetzt(k); return q ? {k, h:hgWz(nm, f(q.v), q.day)} : null; }).filter(Boolean);
  const fa = h.fa != null ? `<div class="hg-kv"><span class="min-w-0 flex-1">Fitnessalter (Garmin)</span><b>${hgFmt('vo', h.fa)}</b><span class="text-xs" style="color:var(--mute)">Spielwert</span></div>` : '';
  const mehr = W.length || fa ? `<details class="wsec panel mt-4" id="fx-hgmehr"><summary style="min-height:44px"><span class="font-semibold">Weitere Werte</span><span class="wchev" aria-hidden="true">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary><div class="px-4 pb-4">${W.map(q => q.h).join('')}${fa}
    <p class="mt-2 text-xs" style="color:var(--mute)">Nur zur Ansicht, ohne Wertung und ohne Einfluss auf Plan, FTP oder Watt pro Kilogramm. Atmung und SpO2: kein Medizinprodukt, keine Grenze, keine Entwarnung.</p>${W.map(q => hgVerlauf(q.k)).join('')}</div></details>` : '';
  const hatW = Object.keys(h.d).length > 0;
  const verl = hatW ? `<section class="panel p-4 mt-4" id="fx-hgverl"><p class="eyebrow mb-2">Verlauf</p>${hgRngUi()}${HG_KERN.map(hgVerlauf).join('')}${st ? hgVerlauf('st') : ''}${bx ? hgVerlauf('bx') : ''}</section>` : '';
  const ds = `<section class="panel p-4 mt-4" id="fx-hgds"><p class="font-semibold">Deine Daten</p>${hgHinweisBox()}${hgKiSchalter('fx-hgki')}${hgWiderrufUi()}</section>`;
  return oben + kern + gs + verl + mehr + hgErkl() + ds;
}
function dykHg(){ navGo('state'); goPg('shg'); dykFocus('fx-hg', '#hgJaB'); }
/* Zeile unter Fortschritt */
function hgSub(){
  try { if (!hgOk()) return 'Schlaf, HFV und Ruhepuls aus Garmin'; const r = hgHeute(); if (!r || !hgHat2(hgSt().d, r.tag)) return 'Noch keine Nachtwerte'; return HG_NAME[r.st] || (r.g === 'event' ? 'Nur Werte am Eventtag' : 'Keine Einschätzung für heute'); } catch (e) { elog(e); return ''; }
}
