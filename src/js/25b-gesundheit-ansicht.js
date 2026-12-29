/* ---------- F55: Gesundheitswerte aus Garmin, Teil 2: Karte auf „Heute“, Seite unter Fortschritt, Vorschläge (Präfix hg) ----------
   Daten und Regeln: 25a. Texte und Vorschläge nach claude/garmin-gesundheit-fachregeln.md.
   - Karte auf „Heute“ (hgKarte): Stufe mit Symbol und Wort (nie nur Farbe), ein Satz, höchstens ein Vorschlag mit „Plan so lassen“.
     Zeigt der Coach schon einen Vorschlag oder ist heute schon etwas angepasst, gibt es hier keinen Knopf. Sagt eine andere Regel
     „locker“, steht statt „Bereit“ die Überschrift „Werte der Nacht unauffällig“ mit dem Grund der anderen Regel.
   - Vorschläge ändern den Plan nur nach Tipp, über die vorhandenen Wege (easyDay, feelDay, feelPlan, mvAskGo) mit coSrc, nie über aeRun.
   - Festlegung 2: Gibt es heute eine Garmin-Einschätzung, erzeugen von Hand eingetragene Morgenwerte keine Vorschläge (hgErsetzt),
     und die Eingabekarte entfällt, solange Garmin die Nacht liefert (hgNachtDa). In hgOhne() (Automatik) gilt beides nicht.
   - S.hg.act = {d, k}: Vorschlag von heute angenommen oder „Plan so lassen“; S.hg.kq: Tag, an dem die Krankheitsfrage beantwortet wurde. */
let hgRng = 30, hgWAsk = false, hgNote = '', hgAuf = {}; /* hgAuf: offene Abschnitte der Seite (s Schlaf, b Body Battery und Stress, a Aktivität und Körper) */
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
  const T = {ok:'Deine Werte der Nacht sind unauffällig, der Plan passt.', schlafLeicht:'Dein Schlaf war kürzer als üblich, sonst ist nichts auffällig.',
    hfvLeicht:'Deine HFV liegt im 7-Tage-Schnitt etwas unter deinem Normalbereich, sonst ist nichts auffällig.',
    fitWert:`Du fühlst dich fit, aber ${w} ist heute auffällig. Achte beim Einfahren auf dein Gefühl.`, wert:`Heute ist ${w} deutlich auffällig, geh es etwas ruhiger an.`,
    muede:'Du fühlst dich müde, geh es heute etwas ruhiger an.', krankWar:'Du warst gerade krank, bleib heute noch locker.', mehrere:'Mehrere Werte der Nacht sind auffällig, heute geht Erholung vor.',
    muedeWert:`Du bist müde und ${w} ist auffällig, heute geht Erholung vor.`, platt:'Du fühlst dich platt, heute geht Erholung vor.',
    krank:'Du hast dich krank gemeldet, heute geht Erholung vor.', erkaeltet:'Du hast dich erkältet gemeldet, heute geht Erholung vor.', schmerzen:'Du hast Schmerzen gemeldet, heute geht Erholung vor.',
    nacht:'Keine Werte von heute, deshalb keine Einschätzung.', wenige:'Für eine Einschätzung fehlen heute noch Werte.',
    aufbau:`Normalbereich im Aufbau: ${r.nb} von 14 Nächten. Die letzten 7 Nächte zählen noch nicht mit.`, event:r.w && r.w.sl && r.w.sl.lv > 0 ? 'Eine kurze Nacht vor dem Rennen ist normal.' : 'Am Eventtag zeigt die App nur die Werte.'};
  return (T[r.g] || '') + (r.hoch ? ' Hohe HFV heißt nicht automatisch erholt.' : '');
}
/* Grund einer anderen Regel, die heute „locker“ sagt (Coach-Regel dieses Aufbaus). '' = kein Widerspruch */
const HG_GEGEN = {R7:'gestern war schon hart', R7p:'gestern war schon hart', R6:'die Belastung der letzten Tage ist hoch', R4p:'dein Puls lag bei der letzten Fahrt höher als sonst', VL4:'es ist die erste Fahrt nach deinen Schmerzen',
  R2:'mehrere Zeichen sprechen für zu wenig Erholung', R1:'du hattest eine längere Pause', R4a:'deine von Hand eingetragenen Morgenwerte sind auffällig', R4b:'deine von Hand eingetragenen Morgenwerte sind auffällig', R4c:'deine von Hand eingetragenen Morgenwerte sind auffällig', R5:'du hast dich müde gemeldet'};
function hgGegen(){
  try { const m = typeof coMemo !== 'undefined' && coMemo;
    /* auf „Heute“ die Regel dieses Aufbaus (coMemo), auf der Seite und in der Zeile unter Fortschritt frisch gerechnet */
    const r = m ? m.r : coOn() && S.p && S.plan && hasStarted(S.p) ? coRule(coPack()) : null; if (!r || /^R0/.test(r.id)) return '';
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
/* Heute angenommen oder „Plan so lassen“. Ein angenommener Vorschlag gilt nur, solange die Einheit von heute noch so markiert ist (hgSrc):
   nach „Rückgängig“ ist die Markierung weg, die Karte sagt dann nicht mehr „Übernommen“, und der Vorschlag erscheint wieder. */
function hgActHeute(){
  try { const a = S.hg && S.hg.act; if (!a || a.d !== iso(0)) return null; if (a.k === 'keep') return a;
    const x = S.plan && S.plan[todayIdx()]; return x && x.hgSrc ? a : null; } catch (e) { elog(e); return null; }
}
/* Darf die Karte heute einen Knopf zeigen? Höchstens ein Vorschlag pro Tag über alle Karten */
function hgKnopfFrei(){
  try { if (hgActHeute()) return false; const c = S.coach && S.coach.act; if (c && c.d === iso(0) && c.k !== 'keep' && c.k !== 'ack') return false;
    const m = typeof coMemo !== 'undefined' && coMemo, r = m && m.r; if (r && (r.calm || r.auto || (!hsAusL().includes('coach') && CO_PLAN.includes(r.kn)))) return false; /* F61: ausgeblendeter Coach zeigt keinen Plan-Vorschlag; R0–R2 und automatische Entlastung sperren immer */
    if (typeof aeHeute === 'function' && aeHeute()) return false; return true; } catch (e) { elog(e); return false; }
}
function hgTake(kn){
  const r = hgHeute(), v = hgVorschlag(r), t = todayIdx(); hgNote = '';
  if (kn === 'keep') { if (S.hg) { hgSt().act = {d:iso(0), k:'keep'}; save(); } return render(); }
  if (!v || v.kn !== kn || !hgKnopfFrei()) { hgNote = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  if (kn === 'mvtest') { S.coach = S.coach || {}; mvAskGo(t); if (typeof mvAsk !== 'undefined' && mvAsk) { mvAsk.co = 'mvtest'; mvAsk.cor = 'HG'; render(); } return; }
  const x0 = S.plan[t];
  const ch = coRun('Nach deinen Werten der Nacht: ' + HG_KN[kn], () => {
    if (kn === 'easy') easyDay(t);
    else if (kn === 'light') feelDay(t, 'tired');
    else { const y = feelPlan(x0, 'tired'); ['feel', 'feelWhy'].forEach(k => { delete y[k]; }); S.plan[t] = {...y, adapted:true, orig:x0};
      note(`${DAYS[t]}: etwas kürzer`, `Statt „${x0.n}“ (${mm(x0.m)}) steht jetzt „${y.n}“ (${mm(y.m)}) im Plan. Deine Werte der Nacht sprechen heute für Erholung. Nachholen ist nicht nötig.`, t); }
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
let hgOvlAus = 0;
/* Während fn zählt das Garmin-Zeichen nicht (hgOvl liefert null, es gelten die Handwerte): Paket des KI-Coachs ohne S.hgKi (48a) */
function hgOhneOvl(fn){ hgOvlAus++; try { return fn(); } finally { hgOvlAus--; } }
function hgOvl(){
  try { if (hgAus || hgOvlAus || !hgOk()) return null; const d = hgSt().d, t = iso(0); if (!hgHat2(d, t)) return null;
    /* weniger als 3 der letzten 5 Tage mit Garmin-Schlaf: Garmin kann das Zeichen nicht tragen, dann gelten die Handwerte */
    let m = 0; for (let k = 0; k < 5; k++) if (hgWert(d, addD(t, -k), 'sl') != null) m++; if (m < 3) return null;
    let n = 0; for (let k = 0; k < 5; k++) { const w = hgStufe(d, addD(t, -k)).w; if (w.rh.lv === 2 || w.sl.lv > 0) n++; } return n >= 3; } catch (e) { elog(e); return null; }
}

/* ---------- Karte auf „Heute“ ---------- */
/* Überschrift der Stufe. Widerspruch mit einer anderen Regel: ohne auffälligen Wert „Nachtwerte unauffällig“, mit auffälligem Wert
   neutral „Heute lieber locker“ (kein grüner Haken). Wettkampftag: „Eventtag“. */
function hgTitel(r, gegen){
  if (r.st === 'bereit' && gegen) return r.n > 0 ? 'Heute lieber locker' : 'Werte der Nacht unauffällig';
  return HG_NAME[r.st] || (r.g === 'event' ? 'Eventtag' : 'Keine Einschätzung');
}
const hgNeutral = (r, gegen) => r.st === 'bereit' && !!gegen && r.n > 0;
function hgKopf(r, gegen){
  const k = hgNeutral(r, gegen) ? 'ruhig' : r.st || 'none';
  /* F58: groß als Kopf, sportlich-kräftig (Symbol auf kantiger Kachel in der Farbe der Stufe, Wort fett in der Schrift der Überschriften); Wort und Symbol tragen die Bedeutung */
  return `<span class="hg-ic hg-ict" aria-hidden="true">${hgIc(k, 26)}</span><span class="min-w-0 flex-1"><span class="hg-eb block text-xs">Gesundheitsdaten</span><span class="hd hg-stw block" id="hg-stufe">${hgTitel(r, gegen)}</span></span>`;
}
function hgText(r, gegen){
  if (r.st === 'bereit' && gegen) return r.n ? `Grund: ${gegen}.${r.wert === 'sl' ? ' Außerdem war dein Schlaf kürzer als üblich.' : r.wert === 'hv' ? ' Außerdem liegt deine HFV etwas unter deinem Normalbereich.' : ''}` : `Deine Werte der Nacht sind unauffällig, aber ${gegen}, deshalb heute lieber locker.`;
  return hgSatz(r);
}
/* Krankheitsfrage noch offen? Gestellt wird sie nur mit Einschätzung (nicht am Eventtag, nicht bei gemeldeter Krankheit) */
const hgKfOffen = r => !!(r && r.kf && r.z >= 4 && !(S.hg && S.hg.kq === r.tag));
const hgOkZeile = t => `<p class="hg-okz mt-2 text-sm" role="status"><span aria-hidden="true">${hgIc('ok', 16)}</span><span>${t}</span></p>`;
/* ---------- F58: gemeinsame Bauteile der Grafiken (Ring, glatte Linie, einmaliges Aufzeichnen) ---------- */
/* F79: Das Aufzeichnen beim Öffnen läuft jetzt für alle Grafiken in 27f (gaLauf) */
/* Bogen von a bis b (Anteile 0–1) auf dem 270°-Ring um (32|32), Öffnung unten */
function hgBogen(a, b, r){
  const P = x => { const w = (135 + 270 * x) * Math.PI / 180; return `${(32 + r * Math.cos(w)).toFixed(2)} ${(32 + r * Math.sin(w)).toFixed(2)}`; };
  return `M${P(a)}A${r} ${r} 0 ${(b - a) * 270 > 180 ? 1 : 0} 1 ${P(b)}`;
}
/* F62: Werte-Reihe filigran. Form je Wert (Entscheidung 19.12.2026): dünner Vollring für Füllwerte (Schlaf, Body Battery, Woche),
   feine 7-Tage-Linie für Verläufe (HFV, Ruhepuls, Form), sonst nur die Zahl. Farbe fest je Messgröße (--hgm) nur auf Ring, Linie und Punkt,
   Zahl neutral; nie nach Wert. Ohne gültigen Wert (Zahl „–“): gestrichelt und blass, nie wie Null. */
const HG_RF = {sl:'r', bb:'r', wo:'r', hv:'s', rh:'s', tsb:'s'};
/* Vollkreis-Bogen ab 12 Uhr im Uhrzeigersinn bis zum Anteil f (0–1); Mittelpunkt 28|28, Radius 24 */
function hgRingBogen(f){
  if (f >= .9995) return 'M28 4A24 24 0 1 1 28 52A24 24 0 1 1 28 4';
  const w = 2 * Math.PI * f; return `M28 4A24 24 0 ${f > .5 ? 1 : 0} 1 ${(28 + 24 * Math.sin(w)).toFixed(2)} ${(28 - 24 * Math.cos(w)).toFixed(2)}`;
}
/* Ein Wert der Reihe (Farbe je Messgröße k). o: zahl, einh, nm Beschriftung (kurz: sichtbare Kurzform bei 4 je Reihe, voll für Vorleseprogramme),
   srE Einheit nur für Vorleseprogramme (Schlaf), zus Zusatz („normal“, „im Aufbau“ …), f Füllung 0–1 (nur Ring), spark fertige Linie (hgSpark), sr Vorlesetext zum Verlauf (hgSparkSr), auf
   (hohler Punkt, Wort im Zusatz). Reihenfolge im Text: Beschriftung, Zahl, Zusatz, Verlauf (für Vorleseprogramme); die Grafik ist aria-hidden. */
/* F66: Darstellung je Platz der Werte-Reihe (hsWgKlein, 20b): hsFoAkt = {k, f, sp} ersetzt für diesen Wert die Form aus HG_RF; sp() liefert
   die 7-Tage-Linie für Werte, die sonst keine haben (Schlaf, Body Battery, Fitness …). Ohne hsFoAkt bleibt alles wie in F62. */
function hgRing(k, o){
  const ov = typeof hsFoAkt !== 'undefined' && hsFoAkt && hsFoAkt.k === k ? hsFoAkt : null;
  const leer = o.zahl === '–', fo = (ov && ov.f) || HG_RF[k] || 'z', c = n => Math.max(0, Math.min(1, n));
  let g = '';
  if (fo === 'r') g = `<svg class="hg-rgs" viewBox="0 0 56 56" aria-hidden="true"><circle class="hg-rgt${leer ? ' hg-rgl' : ''}" cx="28" cy="28" r="24"/>${!leer && o.f > 0 ? `<path class="hg-rgf" pathLength="1" d="${hgRingBogen(Math.max(.01, c(o.f)))}"/>` : ''}</svg>`;
  else if (fo === 's') { const sp = !leer && (o.spark || (ov && ov.sp ? ov.sp() : '')); g = sp || '<svg class="hg-rgs hg-sps" viewBox="0 0 64 18" aria-hidden="true"><path class="hg-spl0" d="M3 9H61"/></svg>'; }
  const st = x => /\*$/.test(x) ? `${x.slice(0, -1)}<span aria-hidden="true">*</span>` : x, sch = /\*$/.test(o.nm) ? '<span class="sr-only">, Schätzung</span>' : '';
  const nm = o.kurz ? `<span class="hg-nml" aria-hidden="true">${st(o.nm)}</span><span class="hg-nmk" aria-hidden="true">${st(o.kurz)}</span><span class="sr-only">${o.nm.replace(/\*$/, '')}</span>` : st(o.nm);
  return `<span class="hg-w hg-rg hg-k-${k} hg-f${fo}${o.auf ? ' auf' : ''}${leer ? ' leer' : ''}">${g}<span class="hg-rgn">${nm}${sch}</span> <b class="hg-rgz" data-noi18n>${o.zahl}${o.einh ? `<small> ${o.einh}</small>` : ''}</b>${o.srE ? `<span class="sr-only"> ${o.srE}</span>` : ''}${o.zus ? ` <span class="hg-rgx"${o.zusNo ? ' data-noi18n' : ''}>${o.zus}</span>` : ''}${leer ? '' : o.sr || ''}</span>`;
}
/* F62: feine 7-Tage-Linie (64 × 18, ohne Achsen). pts: [{i 0–6 (6 = heute), v}] nur gültige Tage, x gleichmäßig je Tag, Lücken bleiben als Abstand
   und werden wie in F58 (hgLinienGlatt) blass gepunktet überbrückt; nichts wird erfunden. o: lo/hi festes Grundfenster (Mindestspanne), dehnt sich
   nur, wenn ein Punkt herausfällt (mit kleinem Rand); cap: äußerste Grenzen (Werte darüber am Rand); band [a, b] Normalbereich; nul: Nulllinie;
   hohl: heutiger Punkt hohl („auffällig“). Linie erst ab 3 Punkten, sonst nur der heutige Punkt. Werte im selben Raum wie lo/hi (HFV in ln). */
function hgSpark(pts, o){
  const W = 64, f = x => x.toFixed(1), X = i => 3.5 + i * 57 / 6, vs = pts.map(q => q.v), pd = (o.hi - o.lo) * .08;
  let lo = o.lo, hi = o.hi; if (vs.length) { lo = Math.min(lo, Math.min(...vs) - pd); hi = Math.max(hi, Math.max(...vs) + pd); }
  if (o.cap) { lo = Math.max(lo, o.cap[0]); hi = Math.min(hi, o.cap[1]); }
  const Y = v => 3 + 12 * (1 - (Math.max(lo, Math.min(hi, v)) - lo) / Math.max(1e-9, hi - lo));
  let s = '';
  if (o.band) s += `<rect class="hg-spb" x="0" y="${f(Y(o.band[1]))}" width="${W}" height="${f(Math.max(1, Y(o.band[0]) - Y(o.band[1])))}"/>`;
  if (o.nul != null) s += `<path class="hg-sp0" d="M0 ${f(Y(o.nul))}H${W}"/>`;
  if (pts.length >= 3) s += hgLinienGlatt(pts, X, Y, f, () => {}, 1, false, 'hg-spl');
  const h = pts.find(q => q.i === 6); if (h) s += `<circle class="hg-spd${o.hohl ? ' hohl' : ''}" cx="${f(X(6))}" cy="${f(Y(h.v))}" r="${o.hohl ? 2.5 : 2.4}"/>`;
  return `<svg class="hg-rgs hg-sps" viewBox="0 0 ${W} 18" aria-hidden="true">${s}</svg>`;
}
/* Vorlesetext zum Verlauf: ältester vorhandener Wert im Fenster mit Tag („vor 6 Tagen 58 ms“), reine Beschreibung ohne Trendwertung */
function hgSparkSr(pts, fm){ const q = pts.find(p => p.i < 6); if (!q) return ''; const n = 6 - q.i; return `<span class="sr-only">, <span>${n === 1 ? 'gestern' : `vor ${n} Tagen`}</span> <span data-noi18n>${fm(q.v)}</span></span>`; }
/* F62: Werte der 7-Tage-Linie bis tag (i 6 = tag). HFV: 7-Tage-Schnitt je Tag aus hgStufe (der Tag selbst hat einen Wert, mindestens 4 Nächte),
   Ruhepuls: nur echte Tageswerte (hgWert, nie das Tagesminimum), Form: tsb der Formkurve (ohne Prognose). Fehlt ein Tag, fehlt der Punkt. */
/* F66: n Tage (Standard 7, i n − 1 = tag) für den Verlauf 28 T; Fitness (ctl) wie Form aus der Formkurve; bw Body Battery beim Aufwachen */
function hgReihe7(k, d, tag, n){
  const P = [], L = (n || 7) - 1;
  if (k === 'tsb' || k === 'ctl') { const R = hsVz(), j = R ? R.rows.findIndex(x => x.day === tag) : -1; if (j < 0) return P;
    for (let q = Math.max(0, j - L); q <= j; q++) { const x = R.rows[q], i = L - (j - q); if (x && !x.f && x.day === addD(tag, i - L)) P.push({i, v:x[k]}); } return P; }
  for (let i = 0; i <= L; i++) { const day = addD(tag, i - L);
    if (k === 'hv') { const w = hgStufe(d, day).w.hv; if (w.v != null && w.ns >= 4 && w.s != null) P.push({i, v:w.s}); }
    else { const v = hgWert(d, day, k === 'bb' ? 'bw' : k); if (v != null) P.push({i, v}); } } /* bb: Body Battery wie hgRingK (eine Stelle für alle Battery-Plätze) */
  return P;
}
/* Glatte Linie durch Punkte [{x, y}] (x aufsteigend) ohne Überschwingen: monotone kubische Interpolation (Fritsch-Carlson mit
   harmonischem Mittel); zwischen zwei Punkten liegt die Kurve immer zwischen deren y-Werten. Ergebnis: Pfad-Daten. */
function hgGlatt(P){
  const f = x => x.toFixed(1), n = P.length; if (!n) return ''; if (n === 1) return `M${f(P[0].x)} ${f(P[0].y)}`;
  const dx = [], m = [], t = []; for (let i = 0; i < n - 1; i++) { dx.push(P[i + 1].x - P[i].x); m.push((P[i + 1].y - P[i].y) / (dx[i] || 1e-9)); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : 3 * (dx[i - 1] + dx[i]) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  if (n === 2) t[0] = t[1] = m[0];
  let d = `M${f(P[0].x)} ${f(P[0].y)}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${f(P[i].x + h)} ${f(P[i].y + t[i] * h)} ${f(P[i + 1].x - h)} ${f(P[i + 1].y - t[i + 1] * h)} ${f(P[i + 1].x)} ${f(P[i + 1].y)}`; }
  return d;
}
/* Ringe auf „Heute“ (Fachregel F58): Schlaf, HFV (7-Tage-Schnitt), Ruhepuls, Body Battery beim Aufwachen. Dieselben Werte wie die Stufe.
   F61: ein Ring je Wert (hgRingK), damit die frei belegbare Werte-Reihe (hsWidgets, 20a) dieselbe Rechnung nutzt. B: hgBase (wird sonst berechnet) */
function hgRingK(k, r, ev, B){
  const d = hgSt().d, w = r.w, auf = q => w[q].lv > 0 && !ev;
  /* Schlaf: Skalenende 8 Std., nie „Ziel“ */
  /* F62: im Ring nur „7:12“ (Einheit nur vorgelesen), Zusatz „letzte Nacht“; ohne Wert „kein Wert“ */
  if (k === 'sl') { const sl = w.sl; return hgRing('sl', sl.v == null ? {nm:'Schlaf', zahl:'–', zus:'kein Wert'} : {nm:'Schlaf', zahl:hgH(sl.v), srE:'Stunden', f:Math.min(sl.v / 480, 1), auf:auf('sl'), zus:auf('sl') ? 'auffällig' : !sl.ok ? 'im Aufbau' : 'letzte Nacht'}); }
  /* HFV (F62): Linie = 7-Tage-Schnitt je Tag (hgReihe7), Band = Normalbereich des Schnitts (Mittel − 0,5 sd bis + 1 sd, ln), Grundfenster
     Mittel − 2 sd bis + 2,5 sd. Ohne Basis und im Tapering kein Band und kein Wort, Fenster Mittel der Punkte ± 15 %, mindestens ± 5 ms */
  if (k === 'hv') { const hv = w.hv, hNm = 'HFV · 7 Tage', ta = hgLage().taper; B = B || hgBase(d, r.tag);
    /* fehlt nur der heutige Wert (sonst mindestens 4 Nächte in der Woche): „heute kein Wert“ statt „zu wenige Werte“ */
    if (hv.v == null && hv.ns >= 4) return hgRing('hv', {nm:hNm, kurz:'HFV', zahl:'–', zus:'heute kein Wert'});
    if (hv.v == null || hv.ns < 4) return hgRing('hv', {nm:hNm, kurz:'HFV', zahl:'–', zus:'zu wenige Werte'});
    const P = hgReihe7('hv', d, r.tag), sr = hgSparkSr(P, v => `${v} ms`);
    if (ta || !hv.ok || B.hv.m == null) { const mw = hgMean(P.map(q => q.v)), h = Math.max(.15 * mw, 5); return hgRing('hv', {nm:hNm, kurz:'HFV', zahl:String(hv.s), einh:'ms', zus:ta ? 'Tapering' : 'im Aufbau', spark:hgSpark(P, {lo:mw - h, hi:mw + h}), sr}); }
    /* Wort nur aus den Stufen (lv, hoch); „hoch“ ist keine Wertung. Eventtag: kein Wort, kein hohler Punkt, Band bleibt */
    const m = B.hv.m, s = B.hv.sd, tief = auf('hv'), L = P.map(q => ({i:q.i, v:Math.log(q.v)}));
    return hgRing('hv', {nm:hNm, kurz:'HFV', zahl:String(hv.s), einh:'ms', spark:hgSpark(L, {lo:m - 2 * s, hi:m + 2.5 * s, band:[m - .5 * s, m + s], hohl:tief}), auf:tief, zus:ev ? '' : tief ? 'niedrig' : hv.hoch ? 'hoch' : 'normal', sr}); }
  /* Ruhepuls (F62): Linie = echte Tageswerte, Band Mittel − 5 bis + 4, Grundfenster Mittel ± 10/min; ohne Basis Mittel der Punkte ± 5/min */
  if (k === 'rh') { const rh = w.rh;
    /* F62: Grund des leeren Platzes. „ohne Schlaf“: Tageswert da, aber nicht gültig, oder heute Werte von der Uhr, aber kein gültiger Schlaf
       (gespeichert bleibt ein ungültiger Ruhepuls nicht, nur der Merker rx aus hgGruppe, auch beim Tagesminimum); sonst „kein Wert“ */
    if (rh.v == null) { const x = d[r.tag]; return hgRing('rh', {nm:'Ruhepuls', zahl:'–', zus:x && (x.rx === 1 || hgV('rh', x.rh) != null || hgV('sl', x.sl) == null) ? 'ohne Schlaf' : 'kein Wert'}); }
    const P = hgReihe7('rh', d, r.tag), sr = hgSparkSr(P, v => `${Math.round(v)} /min`), z = String(Math.round(rh.v));
    if (!rh.ok || rh.m == null) { const mw = hgMean(P.map(q => q.v)); return hgRing('rh', {nm:'Ruhepuls', zahl:z, einh:'/min', zus:'im Aufbau', spark:hgSpark(P, {lo:mw - 5, hi:mw + 5}), sr}); }
    const hoch = auf('rh'); return hgRing('rh', {nm:'Ruhepuls', zahl:z, einh:'/min', spark:hgSpark(P, {lo:rh.m - 10, hi:rh.m + 10, band:[rh.m - 5, rh.m + 4], hohl:hoch}), auf:hoch, zus:ev ? '' : hoch ? 'erhöht' : rh.v < rh.m - 5 ? 'niedrig' : 'normal', sr}); }
  /* Body Battery (und HFV): sichtbar kurz „Battery*“ bzw. „HFV“, wenn 4 Werte in einer Reihe stehen (CSS), sonst voll; vorgelesen immer voll */
  /* Aktuell: letzter Punkt der Kurve (von heute, höchstens 3 Std. alt, Uhr-Tag) mit Uhrzeit bzw. „jetzt“ (bis 20 Min.); sonst der Aufwachwert „morgens“ */
  if (k === 'bb') { const ak = hgUhrTag(d, iso(0)) ? hgKurveFrisch() : null;
    if (ak) { const v = Math.max(0, Math.min(100, Math.round(ak.v))), t = new Date(ak.ms), uz = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
      return hgRing('bb', {nm:'Body Battery*', kurz:'Battery*', zahl:String(v), f:v / 100, zus:`<span class="sr-only">aktuell, Stand </span>${Date.now() - ak.ms <= 20 * 60e3 ? 'jetzt' : `<span data-noi18n>${uz}</span>`}`}); }
    const bw = hgV('bw', (d[r.tag] || {}).bw); return hgRing('bb', bw == null ? {nm:'Body Battery*', kurz:'Battery*', zahl:'–', zus:'kein Wert'} : {nm:'Body Battery*', kurz:'Battery*', zahl:String(Math.round(bw)), f:bw / 100, zus:'morgens'}); }
  return '';
}
/* Body Battery gibt es auf dem Gerät: Garmin hat sie in den letzten 14 Tagen geliefert */
function hgBbDa(tag){ const d = hgSt().d; for (let i = 0; i < 14; i++) if (hgV('bw', (d[addD(tag, -i)] || {}).bw) != null) return true; return false; }
/* F61: Die Ringe stehen nicht mehr in dieser Karte, sondern in der eigenen Werte-Reihe (hsWidgets, 20a); die Karte ist die Einschätzung */
function hgKarte(){
  try {
    const p = S.p; if (!p || !hasStarted(p) || !hgOk()) return ''; const r = hgHeute(); if (!r || !hgHat2(hgSt().d, r.tag)) return '';
    const gegen = hgGegen(), v = hgVorschlag(r), frei = hgKnopfFrei(), act = hgActHeute(), kfOffen = hgKfOffen(r);
    /* Solange die Krankheitsfrage offen ist, steht nur sie da; die Vorschlagsknöpfe kommen erst nach „Nein“ */
    const kn = v && v.kn && frei && !kfOffen ? `<div class="hg-kn mt-3 flex gap-2"><button class="btn lbl !w-auto !px-3 !py-2" style="min-height:44px" onclick="hgTake('${ja(v.kn)}')">${HG_KN[v.kn]}</button><button class="ghost lbl !px-3 !py-2" style="min-height:44px" onclick="hgTake('keep')">Plan so lassen</button></div>` : '';
    const zus = v && v.txt ? `<p class="mt-1 text-sm">${v.txt}</p>` : '';
    const fertig = act && act.k !== 'keep' ? hgOkZeile('Übernommen. Rückgängig geht über die Leiste unten.') : '';
    const kf = kfOffen ? `<div class="hg-kf mt-3 p-3" role="group" aria-label="Krankheitsfrage"><p class="text-sm font-semibold">Deine Werte weichen heute deutlich ab: Fühlst du dich krank?</p><div class="mt-2 flex gap-2"><button class="ghost lbl !px-3 !py-2" style="min-height:44px" onclick="hgKf(true)">Ja, Befinden eintragen</button><button class="ghost lbl !px-3 !py-2" style="min-height:44px" onclick="hgKf(false)">Nein</button></div></div>` : '';
    return `<section class="panel hgk hg-${hgNeutral(r, gegen) ? 'none' : r.st || 'none'} p-4" id="fx-hgk"><button class="hg-kopf" onclick="goPg('shg')" aria-label="Gesundheitsdaten: ${hgTitel(r, gegen)}. Öffnen">${hgKopf(r, gegen)}<span aria-hidden="true" class="text-xl" style="color:var(--mute)">›</span></button>
      <p class="mt-3 text-sm" id="hg-satz">${hgText(r, gegen)}</p>${zus}${kf}${kn}${fertig}${hgNote ? `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">${esc(hgNote)}</p>` : ''}</section>`;
  } catch (e) { elog(e); return ''; }
}

/* ---------- Verlauf (eigene SVG) ---------- */
const HG_M = {sl:['Schlaf', 'Std.'], hv:['HFV', 'ms'], rh:['Ruhepuls', 'Schläge/Min.'], st:['Stress im Tagesmittel', ''], bx:['Body Battery, höchster Wert', ''], re:['Atmung, Tagesmittel', 'Atemzüge/Min.'], ox:['Sauerstoffsättigung (SpO2), Tagesmittel', '%'], sp:['Schritte', ''], kg:['Gewicht', 'kg'], vo:['VO2max (Garmin)', ''],
  bw:['Body Battery beim Aufwachen', ''], ss:['Schlafwert (Garmin)', ''], it:['Intensitätsminuten', 'Min.']};
/* Zahlen in der Schreibweise der Sprache (Deutsch 72,4 und 11.800, Englisch 72.4 und 11,800). Die Zahl steht in einem data-noi18n-Element. */
const hgZahl = (v, st) => Number(v).toLocaleString(lang() === 'en' ? 'en-US' : 'de-DE', {minimumFractionDigits:0, maximumFractionDigits:st || 0});
const hgFmt = (k, v) => k === 'sl' ? hgH(v) : k === 'kg' || k === 're' ? hgZahl(v, 1) : hgZahl(v, 0);
const hgNo = t => `<span data-noi18n>${t}</span>`;
const HG_FORT = ['kg'];
/* Echter Ruhepuls (F57, Regel wie hgGruppe): nur mit gültigem Schlaf am selben Tag und nicht das Tagesminimum */
const hgRhEcht = x => !!x && x.rh != null && hgV('sl', x.sl) != null && !x.rm;
/* Wert k eines Tages x; it: Intensitätsminuten mäßig + intensiv (F57), nur wenn einer davon da ist */
function hgWk(x, k){ if (k === 'rh' && !hgRhEcht(x)) return null; if (k !== 'it') return hgV(k, x[k]); const a = hgV('im', x.im), b = hgV('iv', x.iv); return a == null && b == null ? null : (a || 0) + (b || 0); }
/* F58: runde Hilfslinien zwischen a und b: Schritt 1, 2, 2,5 oder 5 × 10^k, höchstens 4 Abschnitte; Achse auf die äußeren Linien */
function hgTicks(a, b, o){
  /* Achse: Bereich der Werte mit wenig Luft (o.lo/o.hi: Ende fest, ohne Luft); Hilfslinien auf runden Werten darin, 3 bis 4 Linien (sonst 2 bis 5);
     o.min: Schritte in Minuten ab o.min (Schlaf); o.dz: Nachkommastellen der Beschriftung (keine Schritte, die gerundet falsch dastünden) */
  /* Werte ab 0 (auch Höchstwert 0): Achse beginnt nie unter 0 */
  o = o || {}; const ab0 = a >= 0; if (!(b > a)) { a = ab0 ? Math.max(0, a - 1) : a - 1; b += 1; } const pd = (b - a) * .06, lo = o.lo ? a : ab0 ? Math.max(0, a - pd) : a - pd, hi = o.hi ? b : b + pd, mg = Math.pow(10, Math.floor(Math.log10(hi - lo))) / 10, L = st => { const v = []; for (let x = Math.ceil(lo / st - 1e-9) * st; x <= hi + 1e-9; x += st) v.push(Math.round(x * 1e6) / 1e6 + 0); return v; }; /* + 0: nie „−0“ */
  const dz = o.dz == null ? 9 : o.dz, ok = st => Math.abs(st * 10 ** dz - Math.round(st * 10 ** dz)) < 1e-6; /* nur Schritte, die sich mit dz Nachkommastellen genau schreiben lassen */
  const C = (o.min ? [30, 60, 120, 180, 240].filter(x => x >= o.min) : [1, 2, 2.5, 5, 10, 20, 25, 50].map(x => x * mg).filter(ok)).map(L); const v = C.find(q => q.length >= 3 && q.length <= 4) || C.find(q => q.length >= 2 && q.length <= 5) || C[C.length - 1];
  return {lo, hi, v};
}
/* F58: Datumsmarken unter dem Verlauf, vom heutigen Tag rückwärts (7 Tage: jeder zweite Tag, 30: wöchentlich, 90: alle 3 Wochen) */
function hgXMarks(n, t, X, y0, xr, f){
  const st = n <= 7 ? 2 : n <= 31 ? 7 : 21; let s = '';
  for (let i = n - 1; i >= 0; i -= st) { const x = X(i), an = x > xr - 18 ? 'end' : x < 40 ? 'start' : 'middle'; s += `<line class="hg-ax" x1="${f(x)}" x2="${f(x)}" y1="${y0}" y2="${y0 + 4}"/><text class="tx hg-tx2" x="${f(an === 'end' ? xr : x)}" y="${y0 + 18}" text-anchor="${an}">${fmt(addD(t, i - n + 1)).slice(0, 6)}</text>`; }
  return s;
}
/* F58: Reihe Q ({i, v}) als glatte Linie je Lauf (hgGlatt, ohne Überschwingen). Ein Lauf: Abstand höchstens st Tage (oder immer, wenn der Wert
   fortgilt); über größere Lücken wie in F56 eine gepunktete gerade Verbindung (luecke() meldet sie für die Legende). Jeder Lauf ein eigener Pfad. */
function hgLinienGlatt(Q, X, Y, f, luecke, st, fort, cls){
  const runs = [], o = []; let blass = '';
  const nah = (p, q) => typeof st === 'function' ? st(p, q) : q.i - p.i <= (st || 1);
  Q.forEach((q, j) => { if (j && (fort || nah(Q[j - 1], q))) runs[runs.length - 1].push(q); else { if (j) { const p = Q[j - 1]; blass += `M${f(X(p.i))} ${f(Y(p.v))}L${f(X(q.i))} ${f(Y(q.v))}`; luecke(); } runs.push([q]); } });
  if (blass) o.push(`<path class="hg-gap" d="${blass}"/>`);
  runs.filter(R0 => R0.length > 1).forEach(R0 => o.push(`<path class="${cls || 'hg-ln hg-ln7'}" pathLength="1" d="${hgGlatt(R0.map(q => ({x:X(q.i), y:Y(q.v)})))}"/>`));
  return o.join('');
}
/* F58: Wertschild am letzten Wert (x|y). Gesucht wird die nächstgelegene freie Stelle höchstens HG_SCH_R Einheiten vom Endpunkt entfernt
   (kürzester Abstand Schild–Endpunkt): frei heißt, das Schild verdeckt weder den Endpunkt (Kreis er plus 4 Rand) noch Punkte (pts) noch
   Linienstücke (seg: [{x, y}, {x, y}]) noch Balken (bars: {x, y, w, h}, 3 Rand) und liegt ganz in der Zeichenfläche (xl–xr, yt–yb).
   Ohne freie Stelle: '' (der Aufrufer nennt den Wert dann in der Überschriftzeile, der Endpunkt bleibt hervorgehoben). */
const HG_SCH_R = 48;
function hgSchild(x, y, tx, pts, xl, xr, yt, yb, seg, bars, er, frei0){ /* frei0: nur die Zahl, ohne Fläche (19, morChart) */
  const w = 12 + tx.length * 7, h = 20, f = q => q.toFixed(1), y0 = Math.max(0, yt - 8), y1 = Math.max(y0, yb - h), eR = (er == null ? 5.5 : er) + 4;
  const inR = (px, py, bx, by, m) => px > bx - m && px < bx + w + m && py > by - m && py < by + h + m;
  /* kürzester Abstand vom Endpunkt zum Schild */
  const ab = (bx, by) => Math.hypot(Math.max(bx - x, 0, x - bx - w), Math.max(by - y, 0, y - by - h));
  const frei = (bx, by) => ab(bx, by) > eR && !pts.some(p => inR(p.x, p.y, bx, by, 5))
    && !(bars || []).some(r => r.x < bx + w + 3 && r.x + r.w > bx - 3 && r.y < by + h + 3 && r.y + r.h > by - 3)
    && !(seg || []).some(([p, q]) => { const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 2)); for (let i = 0; i <= n; i++) if (inR(p.x + (q.x - p.x) * i / n, p.y + (q.y - p.y) * i / n, bx, by, 3)) return true; return false; });
  /* Kandidaten im Raster von 2 Einheiten um den Endpunkt, innerhalb der Fläche; der nächstgelegene freie gewinnt (bei Gleichstand oben vor unten) */
  let c = null; const X0 = Math.max(xl, x - w - HG_SCH_R), X1 = Math.min(xr - w, x + HG_SCH_R), Y0 = Math.max(y0, y - h - HG_SCH_R), Y1 = Math.min(y1, y + HG_SCH_R);
  const K = []; for (let by = Y0; by <= Y1 + 1e-9; by += 2) for (let bx = X0; bx <= X1 + 1e-9; bx += 2) { const d = ab(bx, by); if (d <= HG_SCH_R && d > eR) K.push([bx, by, d]); }
  K.sort((p, q) => p[2] - q[2] || p[1] - q[1]); c = K.find(q => frei(q[0], q[1])) || null;
  return !c ? '' : (frei0 ? '' : `<rect class="hg-chip" x="${f(c[0])}" y="${f(c[1])}" width="${w}" height="${h}"/>`) + `<text class="${frei0 ? 'mo-w' : 'hg-chipt'}" x="${f(c[0] + w / 2)}" y="${f(c[1] + 14.5)}" text-anchor="middle">${tx}</text>`;
}
/* Letzter Wert in der Überschriftzeile, wenn kein Schild in die Grafik passt */
const hgZul = (k, tx) => `<span class="hg-zul text-xs hg-k-${HG_FARBE[k] || k}"><span>zuletzt</span> <b data-noi18n>${tx}</b></span>`;
/* Kurze Einheit im Wertschild */
const HG_EINH = {sl:'Std.', hv:'ms', rh:'/min', re:'/min', ox:'%', kg:'kg', it:'Min.'};
/* Einheiten stehen in Elementen ohne Übersetzung (data-noi18n): englisch hier gesetzt */
const hgEinh = k => (lang() === 'en' ? {sl:'h', it:'min'}[k] : null) || HG_EINH[k] || '';
/* Diagramm für Wert k über n Tage im Stil F58 (höher, volle Breite, Hilfslinien, Datumsmarken, glatte Linie, Wertschild, kurze Legende).
   null: zu wenige Werte in diesem Zeitraum (der Aufrufer nennt das einmal je Abschnitt).
   Jeder vorhandene Wert ist ein Punkt. Nachtwerte: Linie nur zwischen aufeinanderfolgenden Tagen, über Lücken eine gepunktete Verbindung.
   Das Gewicht gilt fort, bis ein neuer Wert kommt: durchgehend verbunden. HFV: Punkte = einzelne Nächte, Linie = 7-Tage-Schnitt
   (bei 90 Tagen ein Schnitt je Woche, der nächstgelegene vorhandene, damit die Linie ruhig bleibt; die Werte sind dieselben). Normalbereich als Band bei HFV und Ruhepuls
   (wie das Bogenstück auf „Heute“), beim Schlaf eine Linie „üblich“, sonst keiner. Garmins VO2max steht in der VO2max-Grafik (F56).
   Ruhepuls: Ein Wert zählt wie in der Einschätzung nur mit gültigem Schlaf und nie als Tagesminimum (hgWert); alle anderen sind
   hohle Punkte (Ring), solange es daneben zählende gibt. Die Achse folgt den zählenden Werten, Werte außerhalb stehen als Dreieck
   am Rand, die Legende nennt ihre Spanne. Ergebnis {n, html, wenig, vor}; html null: zu wenige Werte. */
function hgWoche(M, n){
  let MW = M, stM = 1;
  if (n > 31 && M.length) { const W7 = new Set(); for (let z = n - 1; z >= 0; z -= 7) { let bq = null; M.forEach(q => { const dd = Math.abs(q.i - z); if (dd <= 3 && (!bq || dd < Math.abs(bq.i - z))) bq = q; }); if (bq) W7.add(bq); }
    W7.add(M[M.length - 1]); MW = M.filter(q => W7.has(q));
    stM = (p, q) => M.filter(m => m.i >= p.i && m.i <= q.i).every((m, j, A) => !j || m.i - A[j - 1].i <= 7); }
  return {MW, stM};
}
function hgChart(k, n){
  const d = hgSt().d, t = iso(0), W = 310, H = 214, R = 9, T = 12, B = 30, P = []; let L = 30;
  for (let i = n - 1; i >= 0; i--) { if (k === 'it' && !i) continue; const day = addD(t, -i), x = d[day], v = x ? hgWk(x, k) : null; if (v != null) P.push({i:n - 1 - i, day, v, rm:k === 'rh' && hgWert(d, day, 'rh') == null}); }
  if (P.length < 2) return {n:P.length, html:null};
  const b = HG_KERN.includes(k) ? hgStufe(d, t).w[k] : null, ref = [], bar = k === 'sp' || k === 'it', fort = HG_FORT.includes(k);
  if (b && b.ok) { if (k === 'sl') ref.push(b.u); if (k === 'hv') ref.push(b.lo, b.hi); if (k === 'rh') ref.push(b.m - 5, b.m + 4); }
  /* HFV: gewertet wird der Schnitt aus dem Tag und den 6 Tagen davor (mindestens 4 Nächte), deshalb ist er die kräftige Linie */
  const M = []; if (k === 'hv') for (let i = n - 1; i >= 0; i--) { const day = addD(t, -i); if (hgWert(d, day, 'hv') == null) continue; const l = []; for (let q = 0; q <= 6; q++) { const x = hgWert(d, addD(day, -q), 'hv'); if (x != null) l.push(Math.log(x)); } if (l.length >= 4) M.push({i:n - 1 - i, v:Math.exp(hgMean(l))}); }
  /* 90 Tage: je 7-Tage-Fenster (ab heute rückwärts) der vorhandene Schnitt, der der Fenstermitte am nächsten liegt, und immer der jüngste;
     so fällt die Linie bei einzelnen fehlenden Nächten nicht auseinander. Unterbrochen wird sie nur, wenn der Schnitt über mehr als 7 Tage fehlt. */
  const {MW, stM} = hgWoche(M, n);
  /* Z: zählende Werte (bestimmen Achse und Linie). Zählt keiner, tragen die hohlen Punkte das Diagramm. */
  const zz = P.filter(q => !q.rm), nurHohl = !zz.length && P.some(q => q.rm), Z = zz.length ? zz : P;
  /* Zählt kein Wert (z. B. Uhr nur bei Fahrten getragen), bestimmen einzelne Ausreißer die Achse nicht: nur für die Darstellung
     gilt die übliche Ausreißergrenze (Quartile ± 1,5 × Quartilsabstand, mindestens ± 3); was außerhalb liegt, steht als Dreieck am Rand */
  let A = Z; if (nurHohl && P.length >= 5) { const o = P.map(q => q.v).sort((x, y) => x - y), qu = p => o[Math.min(o.length - 1, Math.max(0, Math.round(p * (o.length - 1))))], w = Math.max(3, 1.5 * (qu(.75) - qu(.25))); A = P.filter(q => q.v >= qu(.25) - w && q.v <= qu(.75) + w); }
  const vals = A.map(q => q.v), vs = vals.concat(ref, M.map(q => q.v)), lo0 = Math.min(...vals), hi0 = Math.max(...vals), mn = k === 'sl' ? 60 : k === 'kg' || k === 're' ? 1 : 4;
  /* Achse: Schritte und Intensitätsminuten ab 0 (Balken), SpO2 85 bis 100 %, sonst der Bereich der Werte; runde Hilfslinien */
  let a0 = bar ? 0 : k === 'ox' ? Math.min(85, lo0) : Math.min(...vs), b0 = k === 'ox' ? 100 : Math.max(...vs); if (!bar && k !== 'ox' && b0 - a0 < mn) { const m = (a0 + b0) / 2, p0 = a0 >= 0; a0 = m - mn / 2; b0 = m + mn / 2; if (p0 && a0 < 0) { b0 -= a0; a0 = 0; } }
  const tk = hgTicks(a0, b0, {lo:bar || k === 'ox', hi:k === 'ox', min:k === 'sl' ? 30 : 0, dz:k === 'kg' || k === 're' ? 1 : 0}), lo = tk.lo, hi = tk.hi;
  L = Math.max(30, 10 + Math.max(...tk.v.map(v => hgFmt(k, v).length)) * 6.6); /* Platz für lange Beschriftungen (Schritte) */
  const bw = bar ? Math.max(1.5, Math.min(16, (W - L - R) / n * .62)) : 0, X = i => L + bw / 2 + (n === 1 ? .5 : i / (n - 1)) * (W - L - R - bw), Y = v => T + (H - T - B) * (1 - (v - lo) / Math.max(1e-9, hi - lo)), f = x => x.toFixed(1);
  let s = tk.v.map(v => `<line class="hg-gl" x1="${L}" x2="${W - R}" y1="${f(Y(v))}" y2="${f(Y(v))}"/><text class="tx hg-tx2" x="${L - 5}" y="${f(Y(v) + 4)}" text-anchor="end">${hgFmt(k, v)}</text>`).join('') + `<line class="hg-ax" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>`;
  /* Band (Normalbereich) mit sichtbarer Kante: HFV Mittel − 0,5 sd bis + 1 sd, Ruhepuls Mittel − 5 bis + 4 (wie das Bogenstück); Schlaf: Linie „üblich“ */
  const band = (a, z) => `<rect class="hg-band" x="${L}" y="${f(Y(z))}" width="${W - L - R}" height="${f(Math.max(1, Y(a) - Y(z)))}"/><line class="hg-bandl" x1="${L}" x2="${W - R}" y1="${f(Y(z))}" y2="${f(Y(z))}"/><line class="hg-bandl" x1="${L}" x2="${W - R}" y1="${f(Y(a))}" y2="${f(Y(a))}"/>`;
  if (b && b.ok && k === 'hv') s += band(b.lo, b.hi);
  if (b && b.ok && k === 'rh') s += band(b.m - 5, b.m + 4);
  if (b && b.ok && k === 'sl') s += `<line class="hg-ref" x1="${L}" x2="${W - R}" y1="${f(Y(b.u))}" y2="${f(Y(b.u))}"/>`;
  let luecke = false; const lk = () => { luecke = true; };
  /* ein Punktradius je Zeitraum */
  const r = n <= 31 ? 3 : 2, K = {o:[], u:[]}, pts = [], bars = [];
  let end = null, LN = [], zul = '';
  if (bar) { P.forEach(q => { const y = Y(q.v); s += `<rect class="hg-bar" x="${f(X(q.i) - bw / 2)}" y="${f(y)}" width="${f(bw)}" height="${f(Math.max(1, H - B - y))}"/>`; pts.push({x:X(q.i), y}); bars.push({x:X(q.i) - bw / 2, y, w:bw, h:Math.max(1, H - B - y)}); }); end = P[P.length - 1]; }
  else if (k === 'hv') { P.forEach(q => { s += `<circle class="hg-pale hg-pt" cx="${f(X(q.i))}" cy="${f(Y(q.v))}" r="${r}"/>`; pts.push({x:X(q.i), y:Y(q.v)}); }); s += hgLinienGlatt(MW, X, Y, f, lk, stM); LN = MW; if (M.length === 1) s += `<circle class="hg-dot" cx="${f(X(M[0].i))}" cy="${f(Y(M[0].v))}" r="2"/>`; if (M.length > 1) end = M[M.length - 1]; }
  else { const LQ = nurHohl ? A : Z; s += hgLinienGlatt(LQ, X, Y, f, lk, 1, fort, 'hg-ln'); LN = LQ;
    /* Hohl nur, wenn zählende und nicht zählende Werte gemischt sind; zählt keiner, sind alle gefüllt (der Satz darüber erklärt es) */
    P.forEach(q => { const x = X(q.i), y = Y(q.v), ring = q.rm && !nurHohl;
      if (q.rm && (y < T - 1 || y > H - B + 1)) { const o = y < T; (o ? K.o : K.u).push(q.v); s += `<path class="${ring ? 'hg-rm' : 'hg-dot'} hg-pt hg-kap" d="M${f(x - 3.6)} ${f(o ? T + 3 : H - B - 3)}L${f(x + 3.6)} ${f(o ? T + 3 : H - B - 3)}L${f(x)} ${f(o ? T - 3 : H - B + 3)}Z"/>`; pts.push({x, y:o ? T : H - B}); }
      else { s += `<circle class="${ring ? 'hg-rm' : 'hg-dot'} hg-pt" cx="${f(x)}" cy="${f(y)}" r="${r}"/>`; pts.push({x, y}); } });
    end = LQ[LQ.length - 1]; }
  /* letzter Wert: großer Punkt (nicht bei Balken) und Schild mit der Zahl; das Schild verdeckt keine Punkte */
  if (end) { const x = X(end.i), y = Y(Math.max(lo, Math.min(hi, end.v))), tx = `${k === 'hv' ? Math.round(end.v) : hgFmt(k, end.v)}${hgEinh(k) ? ' ' + hgEinh(k) : ''}`;
    if (!bar) s += `<circle class="hg-end" cx="${f(x)}" cy="${f(y)}" r="5.5"/>`; const seg = LN.slice(1).map((q, j) => [{x:X(LN[j].i), y:Y(LN[j].v)}, {x:X(q.i), y:Y(q.v)}]);
    const sch = hgSchild(x, y, tx, pts.filter(p => Math.hypot(p.x - x, p.y - y) > .5).concat(MW.map(q => ({x:X(q.i), y:Y(q.v)})).filter(p => Math.hypot(p.x - x, p.y - y) > .5)), L, W - R, T, H - B, seg, bars, bar ? 0 : 5.5);
    if (sch) s += sch; else zul = tx; }
  s += hgXMarks(n, t, X, H - B, W - R, f);
  /* Legende: lange Sätze hinter dem Info-Knopf, sichtbar nur eine kurze Symbolzeile */
  const ring = k === 'rh' && !nurHohl && P.some(q => q.rm), LG = [], I = [];
  const kap = (L0, wort, grenze) => { if (!L0.length) return; const a = Math.min(...L0), z = Math.max(...L0); LG.push(a === z ? `Dreieck: Wert ${wort} ${hgFmt(k, grenze)} (${hgFmt(k, a)})` : `Dreieck: Werte ${wort} ${hgFmt(k, grenze)} (${hgFmt(k, a)} bis ${hgFmt(k, z)})`); };
  if (k === 'hv') { if (b && b.ok) { LG.push(`Band: Normalbereich für deinen 7-Tage-Schnitt, ${b.lo} bis ${b.hi} ms. Einzelne Nächte schwanken stärker.`); I.push('band'); } LG.push(n > 31 ? 'Linie: 7-Tage-Schnitt, im Zeitraum 90 Tage wöchentlich' : 'Linie: 7-Tage-Schnitt'); LG.push('Graue Punkte: einzelne Nächte'); I.push('ln7', 'nacht'); }
  else if (b && b.ok && k === 'sl') { LG.push(`Gestrichelt: üblich ${hgH(b.u)} Std.`); I.push('ref'); }
  else if (b && b.ok && k === 'rh') { LG.push(`Band: dein Normalbereich, ${b.m - 5} bis ${b.m + 4}. Ab ${b.m + 5} gilt der Ruhepuls als auffällig.`); I.push('band'); }
  if (luecke) { LG.push('Gepunktete Verbindung: Tage ohne Wert'); I.push('gap'); }
  if (ring) { LG.push('Ring: zählt nicht (Tag ohne Schlafwert)'); I.push('ring'); }
  kap(K.o, 'über', hi0); kap(K.u, 'unter', lo0); if (K.o.length || K.u.length) I.push('kap');
  /* Vorlesetext: Mittel und Spanne nur aus zählenden Werten; zählt keiner, alle Werte und der erklärende Satz */
  const av = Z.map(q => q.v), mean = av.reduce((a, c) => a + c, 0) / av.length, u = HG_M[k][1], nz = nurHohl ? 0 : P.length - Z.length;
  const nb = !b || !b.ok ? '' : k === 'sl' ? ` Üblich: ${hgH(b.u)} Std.` : k === 'hv' ? ` Normalbereich für den 7-Tage-Schnitt: ${b.lo} bis ${b.hi} ms.` : ` Üblich: ${b.m}, auffällig ab ${b.m + 5}.`;
  return {n:P.length, zul, wenig:P.length < n * .25 ? `Werte an ${P.length} von ${n} Tagen` : '', vor:nurHohl ? HG_OHNE_SL : '',
    html:`<svg class="hg-ch hg-neu hg-k-${HG_FARBE[k] || k}${n > 31 ? ' hg-dicht' : ''}" data-noi18n viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="hg-cl-${k}">${s}</svg><p class="sr-only" id="hg-cl-${k}"><span>${HG_M[k][0]}</span>${u ? ` (${u})` : ''}, ${n} Tage, ${P.length} Werte. Mittel: ${hgNo(hgFmt(k, mean))}. Kleinster Wert: ${hgNo(hgFmt(k, Math.min(...av)))}. Größter Wert: ${hgNo(hgFmt(k, Math.max(...av)))}.${nb ? `<span>${nb}</span>` : ''}${nz ? ` <span>${nz} Werte zählen nicht.</span>` : ''}${nurHohl ? ` <span>${HG_OHNE_SL}</span>` : ''}</p>${hgLegKurz(k, I, LG, b)}`};
}
/* Farbe je Messgröße (Markenfamilie, nie nach Wert): Schlaf und Schlafwert Navy, HFV Teal, Ruhepuls und Atmung Navy-Blau, Body Battery und Stress Ice dunkel,
   Bewegung Teal, Körper Navy-Blau */
const HG_FARBE = {sl:'sl', ss:'sl', hv:'hv', rh:'rh', re:'rh', ox:'rh', kg:'rh', bw:'bb', bx:'bb', st:'bb', sp:'hv', it:'hv'};
/* Kurze Legende in einer Zeile: nur Zeichen, die im Diagramm vorkommen; die Sätze (LG) stehen hinter „So liest du die Grafik“ */
function hgLegKurz(k, I, LG, b){
  if (!I.length) return '';
  const Z0 = (cls, d) => `<svg class="hg-lz" width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">${d.replace('@', `class="${cls}"`)}</svg>`, ln = cls => Z0(cls, '<line @ x1="1" x2="15" y1="6" y2="6"/>');
  const T0 = {band:[Z0('hg-band hg-bandz', '<rect @ x="1" y="2" width="14" height="8"/>'), 'Normalbereich'], ln7:[ln('hg-ln hg-ln7'), 'Ø 7 Tage'], nacht:[Z0('hg-pale', '<circle @ cx="8" cy="6" r="3"/>'), 'Nacht'], tag:[Z0('hg-pale', '<rect @ x="5" y="3" width="6" height="6"/>'), 'Tag'],
    ref:[ln('hg-ref'), `üblich ${b && b.u != null ? hgH(b.u) : ''}`], gap:[ln('hg-gap'), 'Lücke'], ring:[Z0('hg-rm', '<circle @ cx="8" cy="6" r="3"/>'), 'zählt nicht'], kap:[Z0('hg-dot', '<path @ d="M4 9L12 9L8 3Z"/>'), 'außerhalb']};
  return `<p class="hg-lg hg-lgk text-xs hg-neu hg-k-${HG_FARBE[k] || k}">${I.map(x => T0[x]).map(x => `<span class="hg-le">${x[0]}<span>${x[1]}</span></span>`).join('')}</p>${LG.length ? infoK('So liest du die Grafik', `<ul class="hg-lgi">${LG.map(x => `<li>${x}</li>`).join('')}</ul>`) : ''}`;
}
const HG_OHNE_SL = 'Diese Werte zählen nicht für die Einschätzung, weil an den Tagen Schlafdaten fehlen. Trag die Uhr nachts, dann zählen sie.';
/* Verläufe eines Abschnitts. Schlaf und HFV ganz ohne Werte: eigener Satz (Garmin liefert sie nur nachts); was sonst im Zeitraum
   zu wenige Werte hat, steht einmal am Ende */
function hgVerlaeufe(L){
  const ohne = [], null0 = [], h = L.map(k => { const c = hgChart(k, hgRng); if (!c.html) { if (!c.n && (k === 'sl' || k === 'hv')) null0.push(k); else ohne.push(HG_M[k][0]); return ''; }
    return `<div class="mt-3"><p class="hg-vt text-sm"><span class="font-semibold">${HG_M[k][0]}${HG_M[k][1] ? ` <span class="font-normal" style="color:var(--mute)">(${HG_M[k][1]})</span>` : ''}</span>${c.wenig ? `<span class="hg-wenig text-xs" style="color:var(--mute)">${c.wenig}</span>` : ''}${c.zul ? hgZul(k, c.zul) : ''}</p>${c.vor ? `<p class="hg-vor mt-1 text-sm">${c.vor}</p>` : ''}${c.html}</div>`; }).join('');
  const kein = null0.length === 2 ? 'Schlaf und HFV: keine Werte. Garmin liefert sie nur, wenn du die Uhr nachts trägst.' : null0[0] === 'sl' ? 'Schlaf: keine Werte. Garmin liefert ihn nur, wenn du die Uhr nachts trägst.' : null0[0] === 'hv' ? 'HFV: keine Werte. Garmin liefert sie nur, wenn du die Uhr nachts trägst.' : '';
  return h + (kein ? `<p class="hg-kein mt-3 text-sm" style="color:var(--mute)">${kein}</p>` : '') + (ohne.length ? `<p class="mt-3 text-sm" style="color:var(--mute)">Zu wenige Werte in diesem Zeitraum: ${ohne.map(n => `<span>${n}</span>`).join(', ')}</p>` : '');
}
const hgRngUi = () => `<div class="flex flex-wrap gap-2" role="group" aria-label="Zeitraum">${[7, 30, 90].map(n => `<button class="${hgRng === n ? 'btn' : 'ghost'} !w-auto !px-3 !py-2 text-sm" style="min-height:44px" aria-pressed="${hgRng === n}" onclick="hgRng=${n};render()">${n} Tage</button>`).join('')}</div>`;

/* ---------- Seite ---------- */
const HG_HINWEIS = ['Garmin sieht den persönlichen API-Schlüssel nur für eigene Anwendungen zum eigenen Gebrauch vor. Garmin kann den Schlüssel sperren.',
  'Beim Abruf laufen deine Werte über den Vermittler dieser App bei Netlify. Dort werden sie nicht gespeichert.',
  'Die Werte liegen in diesem Gerät und stehen in jeder Sicherungsdatei.',
  'Sobald Garmin deine Morgenwerte liefert, entlastet die App nicht mehr automatisch aus Morgenwerten. Aus den Werten der Nacht macht sie nur Vorschläge, du entscheidest.'];
function hgZeile(k, r){
  const w = r.w[k], nm = {sl:'Schlaf', hv:'HFV (über Nacht)', rh:'Ruhepuls'}[k], ev = r.z === 2, lv = ev ? null : w.lv, val = w.v == null ? '–' : k === 'sl' ? hgH(w.v) + ' Std.' : k === 'hv' ? Math.round(w.v) + ' ms' : Math.round(w.v) + ' Schläge/Min.';
  const bau = `Normalbereich im Aufbau: ${w.n} von 14 Nächten. Die letzten 7 Nächte zählen noch nicht mit.`;
  const norm = !w.ok ? '' : k === 'sl' ? `Üblich: ${hgH(w.u)} Std.` : k === 'hv' ? `7-Tage-Schnitt ${w.s} ms, Normalbereich ${w.lo} bis ${w.hi} ms` : `Üblich: ${w.m}, auffällig ab ${w.m + 5}`;
  /* Wettkampftag (Zeile 2 der Stufentabelle): nur Werte, keine Wertung und kein Warnzeichen */
  const st = ev && w.v != null ? ['leer', 'am Eventtag nicht gewertet'] : lv === 2 ? ['warn', 'deutlich auffällig'] : lv === 1 ? ['warn', 'leicht auffällig'] : lv === 0 ? ['ok', 'unauffällig'] : k === 'rh' && w.rm ? ['leer', 'nur Tagesminimum, zählt nicht'] : w.v == null ? ['leer', 'kein Wert von heute'] : !w.ok ? ['leer', 'noch ohne Bewertung'] : k === 'hv' && hgLage().taper ? ['leer', 'im Tapering nicht gewertet'] : k === 'hv' ? ['leer', 'zu wenige Nächte in dieser Woche'] : ['leer', 'heute nicht gewertet'];
  return `<div class="hg-z${lv > 0 ? ' auf' : ''}${st[0] === 'leer' ? ' leer' : ''}" id="hg-z-${k}"><div class="flex items-baseline gap-2"><span class="min-w-0 flex-1 font-semibold">${nm}</span><b class="hd text-xl">${val}</b></div>
    <p class="hg-st mt-1 text-sm"><span aria-hidden="true">${hgIc(st[0], 16)}</span><span>${st[1]}</span></p><p class="mt-1 text-xs" style="color:var(--mute)">${w.ok ? norm : bau}</p></div>`;
}
/* Letzter vorhandener Wert eines Felds: {v, day} oder null */
/* ab: erster Tag zurück (1 = gestern: Tageswerte gelten erst für den abgeschlossenen Tag, Fachregel F57) */
function hgLetzt(k, max, ab){ const d = hgSt().d, t = iso(0); for (let i = ab || 0; i < (max || 90); i++) { const day = addD(t, -i), x = d[day], v = x ? hgWk(x, k) : null; if (v != null) return {v, day}; } return null; }
const hgWz = (nm, val, day) => `<div class="hg-kv"><span class="min-w-0 flex-1">${nm}</span><b>${val}</b><span class="text-xs" style="color:var(--mute)">${hgTagT(day)}</span></div>`;
function hgStand(){
  const h = hgSt(), m = hgMsg, kann = hgKann();
  const T = {voll:'Der Speicher ist voll. Die neuen Werte wurden nicht gespeichert.', auth:'Garmin hat deinen API-Schlüssel abgelehnt. Erstelle unter Mehr → Garmin Connect einen neuen.', nokey:'Es ist kein Garmin-API-Schlüssel eingetragen.', rate:'Zu viele Abrufe in kurzer Zeit. Bitte in einer Minute noch einmal versuchen.', tool:'Der Vermittler dieser App kennt die Gesundheitswerte noch nicht. Versuch es nach dem nächsten Update noch einmal.'};
  const msg = !m ? '' : m.ok ? hgOkZeile('Werte geholt.' + (m.fehlt && m.fehlt.length ? ' Ein Teil fehlt noch, die App holt ihn beim nächsten Mal.' : '')) : `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">${T[m.code] || 'Garmin ist gerade nicht erreichbar. Versuch es später noch einmal.'}</p>`;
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
    <p><b>Stufen:</b> Zwei auffällige Werte heißen „Erholung zuerst“, ein deutlich auffälliger Wert „Eher ruhig“. Dein Befinden zählt mit: müde oder platt geht vor. „Bereit“ heißt nur: nichts Auffälliges in den ausgewerteten Werten der Nacht. Die App ändert den Plan dadurch nie selbst, sie schlägt nur vor.</p>
    <p><b>Grenzen:</b> Das ist keine Diagnose und kein Medizinprodukt. Für Atmung und SpO2 zeigt die App nur den Verlauf, ohne Grenze und ohne Entwarnung. Alle Werte außer Schlaf, HFV und Ruhepuls sind nur zur Ansicht und zählen nicht in die Stufe. Zyklus, Alkohol, Hitze, Höhe und neue Medikamente können die Werte verschieben. ${HLTH_T[0]}</p>
    <p class="text-xs" style="color:var(--mute)">Die Grenzen für Schlaf und die Stufe „deutlich“ bei der HFV sind Annahmen der App. Die Grenze beim Ruhepuls (+5 Schläge) ist ein Erfahrungswert, die 14 Nächte eine Annahme der App. Grundlagen: HFV als 7-Tage-Schnitt (<a class="underline" target="_blank" rel="noopener" href="https://doi.org/10.3390/ijerph181910299">Manresa-Rocamora 2021</a>), einzelne HFV-Nächte nicht bewerten (<a class="underline" target="_blank" rel="noopener" href="https://doi.org/10.3389/fphys.2014.00073">Buchheit 2014</a>), Befinden reagiert empfindlich auf Belastung (<a class="underline" target="_blank" rel="noopener" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4789708">Saw 2016</a>).</p></div></details>`;
}
function hgHinweisBox(){ return `<ul class="mt-2 list-disc space-y-1 pl-5 text-sm" id="hg-hinweis">${HG_HINWEIS.map(t => `<li>${t}</li>`).join('')}</ul>`; }
function hgWeg2(){ hgWAsk = false; hgWiderruf(); }
function hgWNein(){ hgWAsk = false; render(); dykFocus(null, '#hgWB'); }
function hgWFrag(){ hgWAsk = true; render(); dykFocus(null, '#fx-hgwask'); }
function hgWiderrufUi(){
  if (!hgWAsk) return `<button id="hgWB" class="ghost mt-3 !w-auto text-sm" style="min-height:44px;border-color:#c0392b;color:#c0392b" onclick="hgWFrag()">Zustimmung widerrufen und Werte löschen</button>`;
  return `<div class="mt-3 p-3 text-sm" id="fx-hgwask" tabindex="-1" role="alertdialog" aria-label="Zustimmung widerrufen" style="border:1px solid #c0392b"><p class="text-sm font-semibold">Zustimmung widerrufen und Gesundheitswerte löschen?</p><p class="mt-1 text-sm">Die App löscht alle Gesundheitswerte aus Garmin auf diesem Gerät, auch in den automatischen Schnappschüssen, und holt keine neuen. An den KI-Coach geht dann nichts mehr dazu. Deine Fahrten und die Garmin-Verbindung bleiben. Früher gespeicherte Sicherungsdateien enthalten die Werte weiter.</p>
    <div class="mt-2 flex flex-wrap gap-2"><button class="btn !w-auto" style="min-height:44px;background:#c0392b;border-color:#c0392b;color:#fff!important" onclick="hgWeg2()">Ja, löschen</button><button class="ghost" style="min-height:44px" onclick="hgWNein()">Abbrechen</button></div></div>`;
}
/* Zeile zu den von Hand eingetragenen Morgenwerten (Unterseite pmor); steht in jedem Zustand der Seite, auch ohne Garmin */
function hgHandZeile(oben){
  const x = (S.mo || {})[lstr(new Date())] || {}, da = !!(x.hr || x.hrv || x.sleep);
  return `<div class="mlist ${oben ? 'mb-4' : 'mt-4'}" id="fx-hghand">${ppRow('pmor', da ? 'Für heute eingetragen' : 'Ruhepuls, HFV und Schlaf selbst eintragen', '')}</div>`;
}
function hgSeite(){
  const kopf = '<p class="text-sm" style="color:var(--mute)">Schlaf, Herzfrequenz-Variabilität (HFV) und Ruhepuls aus Garmin Connect, verglichen mit deinem eigenen Normalbereich. Daraus entsteht eine Einschätzung für heute: Bereit, Eher ruhig oder Erholung zuerst. Dazu zeigt die App weitere Werte von Garmin wie Schlafphasen, Body Battery, Stress und Intensitätsminuten, nur zur Ansicht.</p>';
  if (gmInClaude()) return `${hgHandZeile(true)}<section class="panel p-4" id="fx-hg">${kopf}<p class="mt-2 text-sm">Die Gesundheitsdaten gibt es nur in der Web-App. In der Claude-Desktop-App holt die Erweiterung nur Fahrten.</p></section>`;
  if (!hgOk()) return `${hgHandZeile(true)}<section class="panel p-4" id="fx-hg">${kopf}<p class="mt-3 font-semibold">Bevor du zustimmst</p>${hgHinweisBox()}
    <p class="mt-2 text-sm" style="color:var(--mute)">Die App liest nur, sie schreibt nichts in dein Garmin-Konto. Die Zustimmung kannst du hier jederzeit widerrufen, dann löscht die App die Werte.</p>
    <button id="hgJaB" class="btn mt-3 !w-auto" style="min-height:44px" onclick="hgJa()">Einverstanden, Werte holen</button>${gmMode() === 'web' ? '' : '<p class="mt-2 text-sm">Garmin ist noch nicht verbunden. Nach der Zustimmung verbindest du Garmin unter Mehr → Garmin Connect.</p>'}</section>${hgErkl()}`;
  const h = hgSt(), r = hgHeute(), hat = hgHat2(h.d, r.tag), gegen = hgGegen();
  const oben = hat ? `<section class="panel hgk hg-${hgNeutral(r, gegen) ? 'none' : r.st || 'none'} p-4" id="fx-hg"><div class="flex items-center gap-3">${hgKopf(r, gegen)}</div><p class="mt-2 text-sm">${hgText(r, gegen)}</p><p class="mt-2 text-sm" id="hg-kd">Das ist keine Diagnose und kein Medizinprodukt.</p>${hgKfOffen(r) ? '<p class="mt-2 text-sm font-semibold" id="hg-kfs">Deine Werte weichen heute deutlich ab: Fühlst du dich krank?</p>' : ''}${hgStand()}</section>`
    : `<section class="panel p-4" id="fx-hg"><p class="font-semibold">${h.last ? 'Keine Werte der Nacht gefunden' : 'Noch keine Werte'}</p><p class="mt-1 text-sm">${h.last ? 'Garmin liefert für dein Konto in den letzten 14 Tagen weder Schlaf noch HFV noch Ruhepuls. Für diese Werte brauchst du eine Garmin-Uhr, die du auch nachts trägst und die mit Garmin Connect abgleicht. Werte aus Radfahrten zählen hier nicht. Eine Einschätzung gibt es erst mit mindestens zwei der drei Werte.' : 'Hol die Werte jetzt ab, dann siehst du, was Garmin für dein Konto liefert.'}</p>${infoK('Was sind Gesundheitsdaten?', kopf)}${hgStand()}</section>`;
  const kern = hat ? `<section class="panel p-4 mt-4" id="fx-hgkern"><p class="eyebrow mb-2">Letzte Nacht</p><div class="hg-zl">${HG_KERN.map(k => hgZeile(k, r)).join('')}</div></section>` : '';
  /* Verlauf der drei Kernwerte nur, wenn es überhaupt einen gibt (ohne Uhr: keine leeren Diagramme) */
  const hatW = Object.keys(h.d).some(k => { const x = h.d[k]; return hgV('sl', x.sl) != null || hgV('hv', x.hv) != null || hgRhEcht(x); });
  /* Verlauf der Kernwerte aufklappbar (zugeklappt), damit die Seite kürzer bleibt; id bleibt fx-hgverl */
  const verl = hatW ? `<details class="wsec panel mt-4" id="fx-hgverl"${hgAuf.v ? ' open' : ''} ontoggle="hgAuf['v']=this.open"><summary style="min-height:44px"><span class="font-semibold">Verlauf</span><span class="wchev" aria-hidden="true">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary><div class="px-4 pb-4">${hgRngUi()}${hgVerlaeufe(HG_KERN)}</div></details>` : '';
  const ds = `<section class="panel p-4 mt-4" id="fx-hgds"><p class="font-semibold">Deine Daten</p>${infoK('Was passiert mit meinen Werten?', hgHinweisBox())}${hgKiSchalter('fx-hgki')}${hgWiderrufUi()}</section>`;
  return oben + hgHandZeile() + hgNeuHinweis() + kern + verl + hgAbSchlaf() + hgAbBb() + hgAbAkt() + hgErkl() + ds;
}
/* ---------- F57: weitere Werte in aufklappbaren Abschnitten (nur Ansicht, nie in Einschätzung, Plan oder Coach-Paket) ----------
   Fachregeln: claude/garmin-gesundheit-fachregeln.md, Abschnitt F57. Keine Ampelfarben, keine Ziele, keine Garmin-Texte.
   Tageswerte (Stressdauer, geladen/entladen, Intensitätsminuten, Schritte, Stress, Spanne) gelten für den letzten vollständigen Tag. */
const HG_PFLICHT = 'Schätzungen von Garmin, nur zur Ansicht. Sie zählen nicht in die Einschätzung.';
/* 7-Tage-Mittel bis einschließlich ende: nur aus mindestens 4 vorhandenen Werten, sonst null */
function hgM7(k, ende){ const d = hgSt().d, L = []; for (let i = 0; i < 7; i++) { const x = d[addD(ende, -i)], v = x ? hgWk(x, k) : null; if (v != null) L.push(v); } return L.length >= 4 ? hgMean(L) : null; }
/* Schlafphasen einer Nacht nur, wenn tief + leicht + REM höchstens 15 Min. von der Schlafdauer abweicht */
function hgPhOk(x){ if (!x || hgV('sl', x.sl) == null || !HG_PH.slice(0, 3).every(k => hgV(k, x[k]) != null)) return false; return Math.abs(x.pt + x.pl + x.pr - x.sl) <= 15; }
/* Schraffur für „Aktivität“ in der Stressdauer (unterscheidbar ohne Farbe); einmal je Seite, die Legende nutzt dasselbe Muster */
const HG_SCHRAFF = '<defs><pattern id="hg-sx5" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="hg-s5g" width="5" height="5"/><line class="hg-s5l" x1="0" y1="0" x2="0" y2="5"/></pattern></defs>';
/* Gestapelter Balken: T = [[Name, Minuten, Klasse]], Teile mit 0 fallen weg. Darunter die Legende mit Minuten; Vorlesetext im role="img" */
function hgStapel(T, id){
  const L = T.filter(q => q[1] > 0), sum = L.reduce((a, q) => a + q[1], 0); if (!sum) return '';
  const W = 340, H = 26; let x = 0, r = L.some(q => q[2] === 'hg-s5') ? HG_SCHRAFF : '';
  L.forEach(q => { const w = q[1] / sum * W; r += `<rect class="${q[2]}" x="${x.toFixed(1)}" y="0" width="${Math.max(.5, w).toFixed(1)}" height="${H}"/>`; x += w; });
  const txt = L.map(q => `${q[0]} ${hgH(q[1])} Std.`).join(', ');
  return `<svg class="hg-stp" data-noi18n viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-labelledby="${id}">${r}</svg><p class="sr-only" id="${id}">${txt}</p>
    <p class="hg-lg text-xs" aria-hidden="true">${L.map(q => `<span class="hg-le"><svg class="hg-lz" width="12" height="12" viewBox="0 0 12 12"><rect class="${q[2]}" width="12" height="12"/></svg><span>${q[0]}</span> <b data-noi18n>${hgH(q[1])}</b></span>`).join('')}</p>`;
}
/* Aufklappbarer Abschnitt; Pflichtsatz immer als erste Zeile */
function hgAb(id, k, titel, inhalt){
  if (!inhalt) return '';
  return `<details class="wsec panel mt-4" id="${id}"${hgAuf[k] ? ' open' : ''} ontoggle="hgAuf['${k}']=this.open"><summary style="min-height:44px"><span class="font-semibold">${titel}</span><span class="wchev" aria-hidden="true">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary><div class="px-4 pb-4"><p class="hg-pfl text-sm" style="color:var(--mute)">${HG_PFLICHT}</p>${inhalt}</div></details>`;
}
const hgVerlKopf = () => `<p class="eyebrow mt-4 mb-2">Verlauf</p>${hgRngUi()}`;
function hgAbSchlaf(){
  const d = hgSt().d, t = iso(0); let o = '';
  /* letzte Nacht mit stimmigen Phasen, höchstens 7 Tage zurück */
  let tag = null; for (let i = 0; i < 7 && !tag; i++) if (hgPhOk(d[addD(t, -i)])) tag = addD(t, -i);
  if (tag) { const x = d[tag], aw = hgV('aw', x.aw);
    o += `<div class="hg-kv"><span class="min-w-0 flex-1">Schlafphasen${fnMark()}</span><span class="text-xs" style="color:var(--mute)">${hgTagT(tag)}</span></div>`
      + hgStapel([['Tiefschlaf', x.pt, 'hg-p1'], ['Leichtschlaf', x.pl, 'hg-p2'], ['REM', x.pr, 'hg-p3'], ['Wach', hgV('pw', x.pw) || 0, 'hg-p4']], 'hg-ph-txt')
      + fnStern('Schlafphasen kann die Uhr nur ungefähr erkennen.')
      + (aw != null ? `<p class="mt-1 text-sm">Aufgewacht: ${Math.round(aw)}-mal</p>` : '');
    const m = HG_PH.map(k => { const L = []; for (let i = 0; i < 7; i++) { const y = d[addD(tag, -i)]; if (hgPhOk(y) && hgV(k, y[k]) != null) L.push(y[k]); } return L.length >= 4 ? hgMean(L) : null; });
    if (m.slice(0, 3).every(v => v != null)) o += `<p class="mt-1 text-xs" style="color:var(--mute)">7-Tage-Mittel: tief ${hgNo(hgH(m[0]))}, leicht ${hgNo(hgH(m[1]))}, REM ${hgNo(hgH(m[2]))}${m[3] != null ? `, wach ${hgNo(hgH(m[3]))}` : ''} Std.</p>`; }
  const ss = hgLetzt('ss', 7); if (ss) { const m = hgM7('ss', t); o += hgWz('Schlafwert (Garmin)', String(Math.round(ss.v)) + (m != null ? ` <span class="font-normal text-xs" style="color:var(--mute)">· 7-Tage-Mittel ${Math.round(m)}</span>` : ''), ss.day); }
  const sb = hgLetzt('sb', 7); if (sb) o += hgWz('Schlafbedarf laut Garmin', hgH(sb.v) + ' Std.', sb.day);
  const re = hgLetzt('re', 90, 1), ox = hgLetzt('ox', 90, 1);
  if (re) o += hgWz('Atmung, Tagesmittel', hgNo(hgFmt('re', re.v)) + ' Atemzüge/Min.', re.day);
  if (ox) o += hgWz('Sauerstoffsättigung (SpO2), Tagesmittel', Math.round(ox.v) + ' %', ox.day);
  if (re || ox) o += `<p class="mt-2 text-sm">Atmung und SpO2: kein Medizinprodukt, keine Grenze, keine Entwarnung.</p>`;
  const V = ['ss', 're', 'ox'].filter(k => hgLetzt(k, hgRng));
  if (!o) return '';
  if (V.length) o += hgVerlKopf() + hgVerlaeufe(V);
  return hgAb('fx-hgschlaf', 's', 'Schlaf', o);
}
const hgVz = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));
function hgAbBb(){
  const d = hgSt().d, t = iso(0), g = iso(-1); let o = '';
  const bw = hgLetzt('bw', 7); if (bw) { const m = hgM7('bw', t); o += hgWz('Body Battery beim Aufwachen', String(Math.round(bw.v)) + (m != null ? ` <span class="font-normal text-xs" style="color:var(--mute)">· 7-Tage-Mittel ${Math.round(m)}</span>` : ''), bw.day); }
  const bs = hgLetzt('bs', 2); if (bs) o += hgWz('Geladen im Schlaf', hgNo(hgVz(bs.v)), bs.day);
  const xg = d[g] || {}, bc = hgV('bc', xg.bc), bd = hgV('bd', xg.bd);
  if (bc != null || bd != null) o += hgWz('Geladen / verbraucht', hgNo(`${bc != null ? '+' + Math.round(bc) : '–'} / ${bd != null ? '−' + Math.round(bd) : '–'}`), g);
  const bx = hgLetzt('bx', 7, 1), bn = bx && d[bx.day] ? hgV('bn', d[bx.day].bn) : null;
  if (bx) o += hgWz('Body Battery, Spanne', bn != null ? `${Math.round(bn)} bis ${Math.round(bx.v)}` : String(Math.round(bx.v)), bx.day);
  o += hgKurveSvg();
  const st = hgLetzt('st', 7, 1); if (st) o += hgWz('Stress im Tagesmittel', Math.round(st.v), st.day);
  /* Stressdauer des letzten vollständigen Tags mit Werten (höchstens 7 Tage zurück) */
  let sd = null; for (let i = 1; i <= 7 && !sd; i++) { const x = d[addD(t, -i)]; if (x && HG_SX.some(k => x[k] > 0)) sd = addD(t, -i); }
  if (sd) { const x = d[sd];
    o += `<div class="hg-kv"><span class="min-w-0 flex-1">Stressdauer</span><span class="text-xs" style="color:var(--mute)">${hgTagT(sd)}</span></div>`
      + hgStapel(['Ruhe', 'Niedrig', 'Mittel', 'Hoch', 'Aktivität', 'Keine Messung'].map((nm, j) => [nm, hgV(HG_SX[j], x[HG_SX[j]]) || 0, 'hg-s' + (j + 1)]), 'hg-sd-txt');
    const m = hgM7('xr', g); if (m != null) o += `<p class="mt-1 text-xs" style="color:var(--mute)">Ruhe im 7-Tage-Mittel: ${hgNo(hgH(m))} Std.</p>`; }
  if (!o) return '';
  const V = [hgLetzt('bw', hgRng) ? 'bw' : bx ? 'bx' : null, st ? 'st' : null].filter(Boolean);
  if (V.length) o += hgVerlKopf() + hgVerlaeufe(V);
  return hgAb('fx-hgbb', 'b', 'Body Battery und Stress', o);
}
/* Tageskurve der Body Battery aus dem letzten Abruf (nur im Arbeitsspeicher, letzte 24 Std.) */
function hgKurveSvg(){
  const k = hgKurve; if (!k || !Array.isArray(k.p) || k.p.length < 2 || !hgUhrTag(hgSt().d, iso(0))) return '';
  /* F58: Stil wie die Verläufe: Hilfslinien 0/50/100, glatte Linie (ohne Überschwingen) in der Farbe der Body Battery, Wertschild am letzten Wert */
  const P = k.p, t0 = P[0][0], t1 = P[P.length - 1][0], W = 310, H = 150, L = 30, R = 9, T = 10, B = 12; if (!(t1 > t0)) return '';
  const X = ms => L + (ms - t0) / (t1 - t0) * (W - L - R), Y = v => T + (H - T - B) * (1 - v / 100), f = x => x.toFixed(1);
  const lo = Math.min(...P.map(q => q[1])), hi = Math.max(...P.map(q => q[1])), z = P[P.length - 1];
  const sch = hgSchild(X(z[0]), Y(z[1]), String(Math.round(z[1])), [], L, W - R, T, H - B, P.slice(1).map((q, j) => [{x:X(P[j][0]), y:Y(P[j][1])}, {x:X(q[0]), y:Y(q[1])}]));
  const s = [0, 50, 100].map(v => `<line class="hg-gl" x1="${L}" x2="${W - R}" y1="${f(Y(v))}" y2="${f(Y(v))}"/><text class="tx hg-tx2" x="${L - 5}" y="${f(Y(v) + 4)}" text-anchor="end">${v}</text>`).join('') + `<line class="hg-ax" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>`
    + `<path class="hg-ln" pathLength="1" d="${hgGlatt(P.map(q => ({x:X(q[0]), y:Y(q[1])})))}"/><circle class="hg-end" cx="${f(X(z[0]))}" cy="${f(Y(z[1]))}" r="5.5"/>` + sch;
  return `<p class="hg-vt mt-3 text-sm"><span class="font-semibold">Body Battery, letzte 24 Stunden</span>${sch ? '' : hgZul('bb', String(Math.round(z[1])))}</p><svg class="hg-ch hg-neu hg-k-bb" data-noi18n viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="hg-bk-txt">${s}</svg><p class="hg-bkx text-xs" aria-hidden="true"><span>vor 24 Std.</span><span>zuletzt</span></p><p class="sr-only" id="hg-bk-txt">Body Battery der letzten 24 Stunden: kleinster Wert ${hgNo(lo)}, größter Wert ${hgNo(hi)}, zuletzt ${hgNo(P[P.length - 1][1])}.</p>`;
}
function hgAbAkt(){
  const d = hgSt().d, t = iso(0), h = hgSt(); let o = '';
  /* Intensitätsminuten: Summe der letzten 7 vollständigen Tage, mäßig und intensiv getrennt, ohne Ziel */
  let im = 0, iv = 0, n = 0; for (let i = 1; i <= 7; i++) { const x = d[addD(t, -i)]; if (!x || hgWk(x, 'it') == null) continue; n++; im += hgV('im', x.im) || 0; iv += hgV('iv', x.iv) || 0; }
  if (n) o += `<div class="hg-kv"><span class="min-w-0 flex-1">Intensitätsminuten, letzte 7 Tage</span><b>${hgNo(hgZahl(im + iv, 0))}</b><span class="text-xs" style="color:var(--mute)">bis gestern</span></div><p class="text-sm">Mäßig ${hgNo(hgZahl(im, 0))} Min., intensiv ${hgNo(hgZahl(iv, 0))} Min.${n < 7 ? ` <span style="color:var(--mute)">Werte an ${n} von 7 Tagen.</span>` : ''}</p>`;
  const sp = hgLetzt('sp', 90, 1); if (sp) o += hgWz('Schritte', hgNo(hgZahl(sp.v, 0)), sp.day);
  const kg = hgLetzt('kg'); if (kg) o += hgWz('Gewicht', hgNo(hgFmt('kg', kg.v)) + ' kg', kg.day);
  const vo = hgLetzt('vo'); if (vo) o += hgWz('VO2max (Garmin, Rad)', String(Math.round(vo.v)), vo.day) + '<button class="ghost lbl !w-auto !px-3 !py-2 mb-2 text-sm" id="hgVo2B" style="min-height:44px" onclick="dykVo2g()">Verlauf in der VO2max-Grafik ansehen</button>';
  if (h.fa != null) o += `<div class="hg-kv"><span class="min-w-0 flex-1">Fitnessalter (Garmin)</span><b>${Math.round(h.fa)}</b><span class="text-xs" style="color:var(--mute)">Spielwert</span></div>`;
  if (kg || vo) o += `<p class="mt-2 text-xs" style="color:var(--mute)">${kg && vo ? 'Gewicht und VO2max' : kg ? 'Gewicht' : 'VO2max'}: ohne Einfluss auf Plan, FTP oder Watt pro Kilogramm.</p>`;
  if (!o) return '';
  const V = [n ? 'it' : null, sp ? 'sp' : null, kg ? 'kg' : null].filter(Boolean);
  if (V.length) o += hgVerlKopf() + hgVerlaeufe(V);
  return hgAb('fx-hgakt', 'a', 'Aktivität und Körper', o);
}
/* Einmaliger Hinweis auf die weiteren Werte für alle, die schon vor F57 zugestimmt haben (S.hgHw = {at}: gesehen und geschlossen) */
function hgNeuHinweis(){
  if (S.hgHw) return '';
  return `<section class="panel p-4 mt-4" id="fx-hgneu" role="status"><p class="font-semibold">Neu: weitere Werte von Garmin</p><p class="mt-1 text-sm">Neu von Garmin: Schlafphasen, Body Battery, Stressdauer und Intensitätsminuten. Sie sind nur zur Ansicht, bleiben nur auf diesem Gerät und gehen nicht an den KI-Coach.</p>
    <div class="mt-2 flex flex-wrap gap-2">${RL_LEGAL_ON ? `<button class="ghost !w-auto !px-3 !py-2 text-sm" style="min-height:44px" onclick="lglOpen('ds')">Datenschutzerklärung, Abschnitt 6a</button>` : ''}<button class="btn !w-auto !px-3 !py-2 text-sm" style="min-height:44px" onclick="hgNeuZu()">Verstanden</button></div></section>`;
}
function hgNeuZu(){ S.hgHw = {at:Date.now()}; save(); render(); }
/* Sprungziel „Body Battery und Stress“; fehlt der Abschnitt (keine Werte), die Seite selbst (fx-hg gibt es immer) */
function dykHgAb(){ navGo('state'); goPg('shg'); hgAuf.b = true; render(); const da = !!document.getElementById('fx-hgbb'); dykFocus(da ? 'fx-hgbb' : 'fx-hg', da ? '#fx-hgbb > summary' : null); }
function dykHg(){ navGo('state'); goPg('shg'); dykFocus('fx-hg', '#hgJaB'); }
/* Zeile unter Fortschritt */
function hgSub(){
  try { if (!hgOk()) return 'Schlaf, HFV und Ruhepuls, aus Garmin oder von Hand'; const r = hgHeute(); if (!r || !hgHat2(hgSt().d, r.tag)) return 'Noch keine Werte'; return r.st ? hgTitel(r, hgGegen()) : r.g === 'event' ? 'Nur Werte am Eventtag' : 'Keine Einschätzung für heute'; } catch (e) { elog(e); return ''; }
}
