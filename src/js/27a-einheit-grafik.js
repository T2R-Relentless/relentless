/* ---------- F24 (13.11.2026): Aufbau einer Einheit als Blockgrafik ----------
   Jede Rad-Einheit wird in Abschnitte zerlegt (wkBlocks): Breite = Dauer, Höhe = Zielleistung in % FTP. Bereiche (z. B. 88–94 %)
   stehen auf ihrem Mittelwert, der Bereich steht im Hinweis beim Antippen. Ein- und Ausfahren sind Rampen (Trapez).
   Die Zerlegung folgt derselben Logik wie die TSS-Schätzung (tssSegs in 08-belastung.js): Einfahren, Intervalle mit Pausen,
   Serienpausen, Ausfahren, Rest der Zeit locker. Zonengrenzen wie in der App (VZ_ZP, 27-grafiken.js): Z1 < 55 %, Z2 55–75 %,
   Z3 75–90 %, Z4 90–105 %, Z5 105–120 %, ab 120 % Z6 (rot). Farben angelehnt an die bekannte Workout-Darstellung aus Zwift
   (grau, blau, grün, gelb, orange, rot), als CSS-Variablen für Hell und Dunkel.
   Eine Zeichenfunktion für alle Stellen: wkSvg(x, {mode:'full'|'mini', h, T, ftp, act}). F70: top = feste obere Grenze in % FTP,
   minW = Mindestbreite je Block (0 = streng nach Dauer), damit mehrere Einheiten denselben Maßstab haben;
   crop = leeren Raum über FTP-Linie und höchstem Block wegschneiden (gleicher Maßstab, nur kleinerer Ausschnitt). */
const WK_Z = [[0, 56, 'Z1'], [56, 76, 'Z2'], [76, 91, 'Z3'], [91, 106, 'Z4'], [106, 121, 'Z5'], [121, 1e9, 'Z6']]; /* Paket C: Grenzen wie ZN */
const wkZi = pc => { const k = WK_Z.findIndex(z => pc < z[1]); return k < 0 ? 5 : k; };
const wkL = (de, en) => (typeof lang === 'function' && lang() === 'en' ? en : de);
/* Abschnitt: d = Dauer in Sekunden, a/b = % FTP am Anfang/Ende (gleich bei festen Blöcken), lo/hi = Zielbereich, k = Art */
const wkB = (d, a, b, lo, hi, k, extra) => ({d:Math.round(d), a, b, lo, hi, k, ...(extra || {})});
/* ---------- Steigerungen im Einfahren ----------
   Vor Schwellen- und VO2max-Intervallen (auch Sprints) steigt die Leistung am Ende des Einfahrens ein- oder zweimal je 1 Min. gleichmäßig von 70 auf
   100 % FTP, dazwischen 2 Min., vor dem ersten Intervall 3 Min. locker. Ab 13 Min. Einfahren zwei, ab 10 Min. eine, darunter keine. Nicht vor Tempo
   und Sweet Spot, dort wärmt der erste Block weiter auf. Nur für Anzeige und Export: x.iv, x.m, x.st und die TSS bleiben unberührt. */
const WK_STG = {ab1:10, ab2:13, sek:60, zw:120, vor:180, lo:70, hi:100};
/* Ein- und Ausfahren für den Export: Rest der Zeit nach den Intervallen, im Verhältnis des Plans */
function wkWuCd(iv, total){ const rem = Math.max(10, total - ivCore(iv) - (iv.pad || 0)), w0 = iv.wu || 15, c0 = iv.cd || 10, wu = Math.max(5, Math.round(rem * w0 / (w0 + c0))); return {wu, cd:Math.max(5, rem - wu) + (iv.pad || 0)}; }
/* Anzahl der Steigerungen für die Intervalle iv (Einheit oder Teil eines Pendeltags). Das kürzere Einfahren aus Plan und Export zählt, so stimmen beide überein */
function wkStgN(x, iv, total){
  if (!x || !iv || !iv.reps || (x.t !== 'thr' && x.t !== 'vo2') || x.vo2t || x.test || wkNb(x)) return 0;
  const w = Math.min(iv.wu || 0, wkWuCd(iv, total).wu); return w >= WK_STG.ab2 ? 2 : w >= WK_STG.ab1 ? 1 : 0;
}
/* Einfahren über wu Minuten mit n Steigerungen; ein = gehört zum Einfahren */
function wkWuBl(wu, n){
  const G = WK_STG, L = [wkB(wu * 60 - n * G.sek - (n > 1 ? G.zw : 0) - (n ? G.vor : 0), 45, 70, 45, 70, 'wu')];
  for (let k = 1; k <= n; k++) L.push(wkB(G.sek, G.lo, G.hi, G.lo, G.hi, 'stg', {no:k, of:n, ein:1}), wkB(k < n ? G.zw : G.vor, 50, 50, 45, 55, 'rest', {ein:1}));
  return L;
}
/* Satz für Details und Kalender; q = Teil eines Pendeltags, de = immer deutsch */
function wkStgTxt(x, q, de){
  const n = q ? wkStgN(x, q.iv, q.m) : x && !x.parts ? wkStgN(x, x.iv, x.m) : 0; if (!n) return '';
  const d = n > 1 ? 'Beim Einfahren: 2 kurze Steigerungen (je 1 Min., von locker bis zügig), danach 3 Min. locker.' : 'Beim Einfahren: 1 kurze Steigerung (1 Min., von locker bis zügig), danach 3 Min. locker.';
  return de ? d : wkL(d, n > 1 ? 'During the warm-up: 2 short build-ups (1 min each, from easy to brisk), then 3 min easy.' : 'During the warm-up: 1 short build-up (1 min, from easy to brisk), then 3 min easy.');
}
function wkIv(iv, total, out, cad, stg){
  const w = (iv.lo + iv.hi) / 2, rlo = iv.rlo || 40, rhi = iv.rhi || 55, r = iv.rlo ? (iv.rlo + iv.rhi) / 2 : 50, sets = iv.sets || 1; let used = 0;
  const add = (m, b) => { if (m > 0) { out.push(b); used += m; } };
  if (iv.wu) { out.push(...wkWuBl(iv.wu, stg || 0)); used += iv.wu; }
  if (iv.seq) iv.seq.forEach((m, q) => { add(m, wkB(m * 60, w, w, iv.lo, iv.hi, 'work', {no:q + 1, of:iv.seq.length, cad})); if (q < iv.seq.length - 1) add(iv.rest || 0, wkB((iv.rest || 0) * 60, r, r, rlo, rhi, iv.rlo ? 'under' : 'rest')); });
  else for (let s = 0; s < sets; s++) {
    for (let k = 0; k < iv.reps; k++) {
      add(iv.work, wkB(iv.work * 60, w, w, iv.lo, iv.hi, 'work', {no:k + 1, of:iv.reps, set:sets > 1 ? s + 1 : 0, sets, cad}));
      if (k < iv.reps - 1) add(iv.rest, wkB(iv.rest * 60, r, r, rlo, rhi, iv.rlo ? 'under' : 'rest'));
    }
    if (s < sets - 1) add(iv.sr || 3, wkB((iv.sr || 3) * 60, 50, 50, 40, 55, 'sr'));
  }
  if (iv.cd) add(iv.cd, wkB(iv.cd * 60, 65, 45, 45, 65, 'cd'));
  if (iv.pad) add(iv.pad, wkB(iv.pad * 60, 60, 60, 55, 65, 'easy'));
  if (total > used + .5) out.push(wkB((total - used) * 60, 60, 60, 55, 65, 'easy'));
}
/* Fitness-Check ohne Intervall-Struktur: Ablauf wie im Text der Einheit (TESTX0/TESTX in 06-fitness-checks.js) */
function wkTest(x, out){
  const st = String(x.st || ''), wu = /^15 Min/.test(st) ? 15 : 20, hard = /30 Min\. so hart/.test(st) ? 30 : 20, cd = 10;
  out.push(wkB((wu - 8) * 60, 45, 65, 45, 65, 'wu'));
  for (let k = 0; k < 3; k++) { out.push(wkB(60, 105, 105, 100, 110, 'work', {no:k + 1, of:3, opener:1})); out.push(wkB(k < 2 ? 120 : 60, 55, 55, 45, 60, 'rest')); }
  out.push(wkB(5 * 60, 50, 50, 40, 55, 'rest'));
  out.push(wkB(hard * 60, 102, 102, x.lo || 95, x.hi || 105, 'test', {cad:x.cad}));
  out.push(wkB(cd * 60, 60, 45, 45, 60, 'cd'));
  const used = wu + 5 + hard + cd; if (x.m > used + .5) out.push(wkB((x.m - used) * 60, 55, 55, 50, 60, 'easy'));
}
/* Einheiten mit gesteigerter zweiter Hälfte (Text im Plangenerator): erste Hälfte lo–hi, zweite Hälfte lo–hi, Trittfrequenz je Hälfte */
const WK_SPLIT = {'Long Ride, negativer Split':[56, 68, 70, 75, '85–95 U/min', '90–100 U/min'], 'Grundlage, ruhiger Einstieg':[56, 65, 65, 75, '90–100 U/min', '90–100 U/min']};
/* ---------- F71: Sprints und Trittfrequenz als Abschnitte ----------
   Der Ablauf stand bisher nur im Text. wkAbl erkennt die Einheit am Namen (Zeilenende: Zusätze wie „(reduziert)“ fallen heraus),
   wkAblBl liefert die Abschnitte. Nur für Anzeige und Export: x.iv, x.m, x.t und die TSS bleiben unberührt.
   k 'spr' = Sprint (gezeichnet bei 150 %, nie als Ziel genannt), k 'tf' = schnelles Treten bei gleicher Leistung.
   tfm 'hoch'/'niedrig' = Streifen an der Oberkante, tfx = Trittfrequenz gehört zum Ziel und wird vorgelesen, zw = Abschnitt zwischen Serien bzw. Blöcken. */
function wkAbl(x){ return !x || !(x.m >= 45) || x.parts || (x.hi || 0) > 76 || wkNb(x) ? null : wkAblN(x); }
function wkAblN(x){
  if ((x.t !== 'base' && x.t !== 'long') || x.iv || x.fin || x.both) return null; const n = x.n || ''; if (n.includes(' + ')) return null; /* zwei Einheiten an einem Tag */ return /^Grundlage mit Sprints$/.test(n) ? 'spr' : /^Grundlage mit Trittfrequenz$|, mit Trittfrequenz$/.test(n) ? 'tf' : null;
}
/* Einheit ohne diese Abschnitte: neutraler Name, Text und Trittfrequenz, Dauer und Leistung bleiben. Immer vor dem Anhängen von Zusatz und Text
   aufrufen, sonst passt der Name nicht mehr. Andere Einheiten kommen unverändert zurück. */
function wkAblWeg(x){
  if (!x || !wkAblN(x)) return x; const y = {...x}, w = / Wiedereinstieg nach .*$/.exec(x.tip || ''); delete y.vk;
  return Object.assign(y, {n:x.t === 'long' ? 'Long Ride' : 'Grundlage Z2', cad:'85–95 U/min', st:'Gleichmäßig in Zone 2, Gespräch muss möglich sein.', tip:'Lieber zu leicht als zu hart.' + (w ? w[0] : '')});
}
/* Nur aus Zeitgründen auf m Minuten gekürzt: Ab 45 Min. bleibt der Ablauf, darunter entfällt er ganz */
const wkAblKurz = (x, m) => m < 45 && wkAblN(x) ? wkAblMerk(wkAblWeg(x), x.n) : x;
/* abn {n, o}: Diese Einheit hieße ohne den Wegfall o. paSig rechnet damit, solange der Name n unverändert ist. So bleiben vor Version 275
   gespeicherte Änderungen kommender Wochen gültig, und Pendeln ein und aus lässt sie nicht verfallen. */
const wkAblMerk = (y, o) => y.n === o ? y : {...y, abn:{n:y.n, o}};
const wkAblSigN = x => x.abn && x.abn.n === x.n ? x.abn.o : x.n;
function wkAblBl(x){
  const art = wkAbl(x), out = []; if (!art) return out;
  const z2 = (d, e) => out.push(wkB(d, 65.5, 65.5, 56, 75, 'steady', {cad:'85–95 U/min', tfx:1, ...(e || {})}));
  z2((x.m < 60 ? 15 : 20) * 60);
  if (art === 'spr') for (let s = 1; s <= 2; s++) {
    for (let k = 1; k <= 3; k++) { out.push(wkB(10, 150, 150, 150, 150, 'spr', {no:k, of:3, set:s, sets:2, max:1, cad:'110–130 U/min', tfx:1})); if (k < 3) out.push(wkB(180, 47.5, 47.5, 40, 55, 'rest')); }
    if (s < 2) z2(600, {zw:1});
  }
  else for (let k = 1; k <= 5; k++) { out.push(wkB(120, 65.5, 65.5, 56, 75, 'tf', {no:k, of:5, tfm:'hoch', cad:'105–115 U/min', tfx:1})); if (k < 5) z2(180, {zw:1}); }
  z2(Math.round(x.m * 60) - out.reduce((s, b) => s + b.d, 0)); /* Rest: Summe bleibt genau die geplante Dauer */
  return out;
}
/* Intervalle mit vorgegebener Trittfrequenz: Angabe je Block statt Sammeltext. Erkennung über den Anfang von cad, das Logbuch kürzt den Text */
const WK_TW = [['85–95 U/min'], ['65–75 U/min', 'niedrig'], ['100–105 U/min', 'hoch']];
function wkIvTf(x, bl){
  const c = x.cad || '', ka = /^60–70 U\/min in/.test(c), tw = /Trittwechsel/.test(x.n || '') && /^Block 1: /.test(c), an = /^Antritte 100–110/.test(c); if (!ka && !tw && !an) return bl;
  bl.forEach(b => { const v = b.k === 'work' ? (ka ? ['60–70 U/min', 'niedrig'] : an ? ['100–110 U/min'] : WK_TW[b.no - 1] || WK_TW[0]) : b.k === 'under' && an ? ['85–95 U/min'] : null;
    if (v) { b.cad = v[0]; b.tfx = 1; if (v[1]) b.tfm = v[1]; } });
  return bl;
}
/* Trittfrequenz eines Intervallblocks als Schrittname für Garmin („TF 60-70“), sonst der übliche Name */
function wkTfName(x, k, no, sonst){ const b = wkIvTf(x, [{k, no}])[0]; return b.cad ? wkTfKurz(b.cad) : sonst; }
const wkTfKurz = c => 'TF ' + c.replace(' U/min', '').replace('–', '-');
/* glatt = 1: Abschnitte aus wkAbl und Steigerungen weglassen (Zuordnung von Fahrten, mfZoneSim: lockeres Durchfahren ist keine Abweichung);
   glatt = 2: nur die Steigerungen weglassen (Logbuch: frühere Fahrten bekommen kein nachträgliches Soll) */
function wkBlocks(x, glatt){
  const out = []; if (!x || !(x.m > 0) || x.t === 'rest') return out;
  const steady = (m, lo, hi, k, extra) => { lo = lo || 56; hi = hi || 72; const mid = (lo + hi) / 2; out.push(wkB(m * 60, mid, mid, lo, hi, k || 'steady', {cad:x.cad, ...(extra || {})})); };
  if (x.parts) x.parts.forEach((q, j) => { const n0 = out.length; if (q.iv) wkIv(q.iv, q.m, out, x.cad, glatt ? 0 : wkStgN(x, q.iv, q.m)); else steady(q.m, q.lo || x.lo, q.hi || x.hi); if (out[n0]) out[n0].part = q.lbl || (j ? 'Rückweg' : 'Hinweg'); });
  else if (x.vo2t && typeof vo2Blocks === 'function') vo2Blocks(x, out);
  else if (x.t === 'test' && x.ramp) { out.push(wkB(10 * 60, 50, 60, 45, 65, 'wu')); out.push(wkB(20 * 60, 50, 130, 50, 130, 'test', {cad:x.cad})); out.push(wkB(10 * 60, 55, 45, 45, 60, 'cd')); if (x.m > 40.5) out.push(wkB((x.m - 40) * 60, 55, 55, 50, 60, 'easy')); }
  else if (x.iv) wkIv(x.iv, x.m, out, x.cad, glatt ? 0 : wkStgN(x, x.iv, x.m));
  else if (x.t === 'test') wkTest(x, out);
  else if (x.zw) zwrSegs(x).forEach(q => out.push(q[2] === 'race' ? wkB(q[0] * 60, q[1], q[1], Math.round(q[1] - 5), Math.round(q[1] + 5), 'race', {zw:1}) : wkB(q[0] * 60, q[1], q[1], q[1] - 5, q[1] + 5, q[2]))); /* F91 */
  else if (x.t === 'race' || /^Eventtag/.test(x.n || '')) { const f = Math.max(.6, Math.min(1.02, ifEv(x.m))) * (x.subPrio === 'C' ? 93 : 100); out.push(wkB(x.m * 60, f, f, Math.round(f - 5), Math.round(f + 5), 'race')); }
  else if (x.t === 'long' && x.fin) { const f = x.fin, t = f.reps * f.work + (f.reps - 1) * f.rest, w = (f.lo + f.hi) / 2; steady(x.m - t, 56, 75);
    for (let k = 0; k < f.reps; k++) { out.push(wkB(f.work * 60, w, w, f.lo, f.hi, 'work', {no:k + 1, of:f.reps, cad:x.cad})); if (k < f.reps - 1) out.push(wkB(f.rest * 60, 55, 55, 50, 60, 'rest')); } }
  else if (x.t === 'long' && x.hi >= 82) { const t = Math.min(60, x.m * .25), a = Math.round((x.m - t) * .6); steady(a, 56, 75); out.push(wkB(t * 60, 83, 83, 76, 88, 'tempo', {cad:x.cad})); steady(x.m - t - a, 56, 75); }
  else if (WK_SPLIT[x.n]) { const v = WK_SPLIT[x.n], h = Math.round(x.m / 2);
    steady(h, v[0], v[1], 'steady', {cad:v[4], part:wkL('1. Hälfte', '1st half')}); steady(x.m - h, v[2], v[3], 'steady', {cad:v[5], part:wkL('2. Hälfte', '2nd half')}); }
  else if (glatt !== 1 && wkAbl(x)) out.push(...wkAblBl(x));
  else steady(x.m, x.lo, x.hi);
  return wkIvTf(x, out).filter(b => b.d > 0);
}
const wkMid = b => (b.a + b.b) / 2;
/* Zeit je Zone in Sekunden (Rampen anteilig nach ihrem Mittelwert) */
function wkZoneSec(bl){ const z = WK_Z.map(() => 0); bl.forEach(b => { z[wkZi(wkMid(b))] += b.d; }); return z; }

/* ---------- Texte ---------- */
const wkMin = s => { const m = s / 60; return m < 1 ? wkL(Math.round(s) + ' Sek.', Math.round(s) + ' sec') : m % 1 ? wkL(f1(m) + ' Min.', (Math.round(m * 10) / 10) + ' min') : wkL(m + ' Min.', m + ' min'); };
const wkMinSay = s => { const m = Math.round(s / 60 * 10) / 10; return s < 60 ? wkL(Math.round(s) + ' Sekunden', Math.round(s) + ' seconds') : wkL(String(m).replace('.', ',') + (m === 1 ? ' Minute' : ' Minuten'), m + (m === 1 ? ' minute' : ' minutes')); };
const WK_KN = {wu:['einfahren', 'warm-up'], cd:['ausfahren', 'cool-down'], work:['Intervall', 'interval'], rest:['locker', 'easy'], under:['knapp unter der Schwelle', 'just below threshold'], sr:['Serienpause', 'set break'], easy:['locker', 'easy'], steady:['gleichmäßig', 'steady'], tempo:['Tempo', 'tempo'], race:['Renntempo', 'race pace'], test:['Testabschnitt', 'test effort'], spr:['Sprint', 'sprint'], tf:['schnell treten', 'fast pedalling'], stg:['Steigerung', 'build-up']};
const wkKn = k => { const v = WK_KN[k] || WK_KN.steady; return wkL(v[0], v[1]); };
/* Zielangabe: Watt (aus FTP), sonst Puls (ohne Wattmesser), sonst Empfinden */
/* Lauf und Laufband (Reisemodus): Grafik, Beschreibung und Kennzahlen ohne FTP-Anteil, dafür Puls oder Empfinden */
const wkNb = x => !!(x && (x.nb || (typeof rzNoBike === 'function' && rzNoBike(x))));
const wkPace = () => wkL('siehe Pacing-Plan', 'see pacing plan'); /* F82: Eventtag ohne eigenen Bereich */
const wkPaceB = b => b && b.zw ? wkL('nach Gefühl', 'by feel') : wkPace(); /* F91: Zwift-Rennen hat keinen Pacing-Plan */
function wkTgt(b, ftp, x){
  if (b.k === 'race') return wkPaceB(b);
  if (b.max) return typeof noPwr === 'function' && noPwr() ? wkL('maximal, nach Gefühl', 'all-out, by feel') : wkL('maximal, ohne Wattziel', 'all-out, no power target');
  if (b.k === 'stg' && typeof noPwr === 'function' && noPwr()) return wkL('von locker bis zügig, am Ende etwa 7 von 10', 'from easy to brisk, about 7 out of 10 at the end'); /* 1 Min. ist für den Puls zu kurz */
  if (wkNb(x)) { const a = Math.min(b.lo, b.hi), c = Math.max(b.lo, b.hi), h = typeof hrRng === 'function' ? hrRng(a, c) : null; return h ? wkL('Puls ', 'HR ') + hrTxt(h) : b.k === 'work' || b.k === 'steady' ? wkL('Empfinden ', 'RPE ') + rpeTxt(x) : wkL('locker', 'easy'); }
  const np = typeof noPwr === 'function' && noPwr(), lo = Math.min(b.lo, b.hi), hi = Math.max(b.lo, b.hi), pc = `${Math.round(lo)}–${Math.round(hi)} % FTP`;
  if (np && b.k === 'tf') return wkTgt({...b, k:'steady'}, ftp, x) + wkL(' · Puls darf etwas steigen, das Gefühl bleibt locker', ' · heart rate may rise a little, it should still feel easy');
  if (np) { const h = typeof hrRng === 'function' ? hrRng(lo, hi) : null; return h ? wkL('Puls ', 'HR ') + hrTxt(h) + ' · ' + pc : wkL('Empfinden ', 'RPE ') + rpeTxt(x || {t:'base'}) + ' · ' + pc; }
  return ftp ? `${Math.round(ftp * lo / 100)}–${Math.round(ftp * hi / 100)} W · ${pc}` : pc;
}
/* Trittfrequenz zum Vorlesen: „mit 105 bis 115 Umdrehungen“ */
const wkCadSay = c => String(c).replace(' U/min', '').replace('–', wkL(' bis ', ' to '));
const wkRpm = c => wkL(` mit ${wkCadSay(c)} Umdrehungen pro Minute`, ` at ${wkCadSay(c)} revolutions per minute`);
/* Zusammenfassung für VoiceOver: „Einheit 75 Minuten: 15 Minuten einfahren, 3 mal 12 Minuten bei 88 bis 94 Prozent FTP mit 5 Minuten Pause, 10 Minuten ausfahren“ */
function wkIvSay(g){
  const w = g.filter(b => b.k === 'work').map(b => b.cad), u = g.find(b => b.k === 'under' && b.tfx), L = [...new Set(w)];
  if (u) return wkL(', im Antritt', ', in the surges') + wkRpm(w[0]) + wkL(`, dazwischen ${wkCadSay(u.cad)}`, `, ${wkCadSay(u.cad)} in between`);
  return L.length < 2 ? ',' + wkRpm(w[0]) : wkL(', Trittfrequenz je Block: ', ', cadence per block: ') + w.map(wkCadSay).join(', ') + wkL(' Umdrehungen pro Minute', ' revolutions per minute');
}
function wkSay(x, bl){
  bl = bl || wkBlocks(x); if (!bl.length) return '';
  const nb = wkNb(x), pct = b => { if (nb) { const h = typeof hrRng === 'function' ? hrRng(Math.min(b.lo, b.hi), Math.max(b.lo, b.hi)) : null; return h ? wkL(`bei Puls ${h[0]} bis ${h[1]}`, `at heart rate ${h[0]} to ${h[1]}`) : wkL('nach Gefühl', 'by feel'); } return wkL(`bei ${Math.round(b.lo)} bis ${Math.round(b.hi)} Prozent FTP`, `at ${Math.round(b.lo)} to ${Math.round(b.hi)} percent FTP`); }, out = []; let i = 0;
  while (i < bl.length) {
    const b = bl[i];
    if (b.k === 'spr' || b.k === 'tf') { let j = i; while (j < bl.length && (bl[j].k === b.k || bl[j].k === 'rest' || bl[j].zw)) j++; const g = bl.slice(i, j), zw = g.find(q => q.zw), rs = g.find(q => q.k === 'rest');
      out.push(b.k === 'spr' ? wkL(`${b.sets} Serien mit je ${b.of} Sprints über ${wkMinSay(b.d)}, ${wkTgt(b)}`, `${b.sets} sets of ${b.of} sprints of ${wkMinSay(b.d)}, ${wkTgt(b)}`) + ',' + wkRpm(b.cad) + wkL(`, zwischen den Sprints ${wkMinSay(rs.d)} ganz locker, zwischen den Serien ${wkMinSay(zw.d)} in Zone 2`, `, ${wkMinSay(rs.d)} very easy between sprints, ${wkMinSay(zw.d)} in zone 2 between sets`)
        : wkL(`${b.of} mal ${wkMinSay(b.d)} schnell treten`, `${b.of} times ${wkMinSay(b.d)} fast pedalling`) + wkRpm(b.cad) + ' ' + pct(b) + wkL(`, dazwischen ${wkMinSay(zw.d)}`, `, ${wkMinSay(zw.d)} in between`) + wkRpm(zw.cad));
      i = j; continue; }
    if (b.k === 'wu' && bl[i + 1] && bl[i + 1].ein) { let j = i + 1; while (j < bl.length && bl[j].ein) j++; const g = bl.slice(i, j), n = bl[i + 1].of, d = wkMinSay(bl[i + 1].d);
      out.push(`${wkMinSay(g.reduce((s, q) => s + q.d, 0))} ${wkKn('wu')}, ` + (n > 1 ? wkL(`darin ${n} Steigerungen über je ${d}`, `including ${n} build-ups of ${d} each`) : wkL(`darin eine Steigerung über ${d}`, `including one build-up of ${d}`))); i = j; continue; }
    if (b.k === 'work') { let j = i, n = 0, rest = null; while (j < bl.length && (bl[j].k === 'work' || bl[j].k === 'rest' || bl[j].k === 'under' || bl[j].k === 'sr') && (bl[j].k !== 'work' || (bl[j].d === b.d && bl[j].lo === b.lo))) { if (bl[j].k === 'work') n++; else if (!rest && bl[j].k !== 'sr') rest = bl[j]; j++; }
      while (j > i + 1 && bl[j - 1].k !== 'work') j--;
      const sets = b.sets > 1 ? b.sets : 0, reps = sets ? n / sets : n;
      out.push((sets ? wkL(`${sets} Serien mit je `, `${sets} sets of `) : '') + wkL(`${reps} mal ${wkMinSay(b.d)} ${pct(b)}`, `${reps} times ${wkMinSay(b.d)} ${pct(b)}`) + (rest ? wkL(` mit ${wkMinSay(rest.d)} ${rest.k === 'under' ? 'knapp unter der Schwelle' : 'Pause'}`, ` with ${wkMinSay(rest.d)} ${rest.k === 'under' ? 'just below threshold' : 'recovery'}`) : '') + (b.tfx ? wkIvSay(bl.slice(i, j)) : ''));
      i = Math.max(j, i + 1); continue; }
    if (b.k === 'rest' || b.k === 'sr') { i++; continue; }
    out.push(b.k === 'wu' || b.k === 'cd' ? `${wkMinSay(b.d)} ${wkKn(b.k)}` : `${wkMinSay(b.d)} ${wkKn(b.k)}${b.k === 'race' ? ', ' + wkPaceB(b) : ' ' + pct(b)}${b.tfx ? wkRpm(b.cad) : ''}`);
    i++;
  }
  return wkL(`Einheit ${wkMinSay(x.m * 60)}: `, `Workout ${wkMinSay(x.m * 60)}: `) + out.join(', ');
}

/* ---------- Zeichnen ---------- */
/* Zeitachse mit Mindestbreite je Block: kurze Blöcke (z. B. 15 Sek. bei 30/15 in einer langen Einheit) werden auf minW
   verbreitert, die übrigen Blöcke anteilig schmaler. Die Achse folgt derselben Abbildung (Zeit → x), dadurch bleiben
   Markierungen und Blöcke deckungsgleich. */
function wkScale(bl, W, T, minW){
  const tot = bl.reduce((s, b) => s + b.d, 0), TT = Math.max(tot, T || 0); let k = W / TT, wide = new Set();
  for (let it = 0; it < 4; it++) { const small = bl.map((b, i) => i).filter(i => bl[i].d * k < minW); small.forEach(i => wide.add(i)); const fixed = wide.size * minW, rest = TT - [...wide].reduce((s, i) => s + bl[i].d, 0); if (rest <= 0) break; const k2 = (W - fixed) / rest; if (Math.abs(k2 - k) < 1e-6) break; k = k2; }
  const xs = [0]; bl.forEach((b, i) => xs.push(xs[i] + (wide.has(i) ? minW : b.d * k)));
  const ts = [0]; bl.forEach((b, i) => ts.push(ts[i] + b.d));
  const X = t => { if (t >= tot) return xs[bl.length] + (t - tot) * k; let i = 0; while (i < bl.length && ts[i + 1] < t) i++; const f = bl[i] && bl[i].d ? (t - ts[i]) / bl[i].d : 0; return xs[i] + f * (xs[i + 1] - xs[i]); };
  return {xs, ts, X, wide, tot, TT};
}
let wkReg = {}, wkN = 0;
const wkCls = k => 'wkz' + (k + 1);
/* F71: Streifen an der Oberkante eines Blocks: durchgehend = schnell treten, gestrichelt = langsam treten. Der Block endet WK_SH + WK_SG tiefer,
   mit dem Streifen bleibt die Gesamthöhe gleich; der Spalt trennt den Streifen auf jeder Zonenfarbe. */
const WK_SH = 2.5, WK_SG = 1.5;
function wkStreif(x0, w, y, art){
  const n = art === 'niedrig' ? Math.max(2, Math.round((w + 2) / 5)) : 1, d = Math.max(.6, (w - 2 * (n - 1)) / n); /* fein gestrichelt, damit fünf kurze Blöcke nicht wie „langsam“ aussehen */
  return `<path class="wk-tf" d="${Array.from({length:n}, (_, k) => `M${(x0 + k * (d + 2)).toFixed(2)},${y.toFixed(2)}h${d.toFixed(2)}v${WK_SH}h-${d.toFixed(2)}z`).join('')}"/>`;
}
/* Legende dazu, nur für vorkommende Streifen; bl = Abschnitte einer oder mehrerer Einheiten */
function wkTfLeg(bl, cls, blass){
  const L = [['hoch', wkL('schnell treten', 'pedal fast')], ['niedrig', wkL('langsam treten', 'pedal slowly')]].filter(v => bl.some(b => b.tfm === v[0])); if (!L.length) return '';
  return `<p class="wk-leg ${cls || ''}" data-noi18n><span>${wkL('Streifen:', 'Stripes:')}</span> ${L.map(v => `<span><svg class="wk" viewBox="0 0 21 ${WK_SH}" width="21" height="${WK_SH}" aria-hidden="true" focusable="false"${blass ? ' opacity=".4"' : ''}>${wkStreif(0, 21, 0, v[0])}</svg>${v[1]}</span>`).join(' ')}</p>`;
}
function wkSvg(x, o = {}){
  try {
    const bl = o.blocks || wkBlocks(x); if (!bl.length) return '';
    const mini = o.mode === 'mini', W = mini ? 300 : 340, H = mini ? (o.h || 28) : (o.h || 132), L = mini ? 0 : 30, R = mini ? 0 : 6, T = mini ? 2 : 8, B = mini ? 0 : 18, pw = W - L - R, ph = H - T - B;
    const act = o.act && o.act.p && o.act.p.some(v => v != null) ? o.act : null, aTot = act ? act.p.length * act.b : 0;
    const sc = wkScale(bl, pw, Math.max(o.T || 0, aTot), o.minW === 0 && bl.some(b => b.k === 'spr') ? 2 : o.minW != null ? o.minW : mini ? 1.2 : 1.6), nk = o.minW === 0 ? 3 : 1, mx = Math.max(...bl.map(b => Math.max(b.a, b.b, b.hi * .97)));
    const top = o.top || Math.max(mini ? 125 : 130, mx * 1.08), Y = v => T + ph * (1 - Math.min(v, top) / top), base = T + ph;
    const ftp = o.ftp || (S.p && S.p.ftp) || 0, id = 'wk' + (++wkN); if (wkN > 400) { wkReg = {}; wkN = 1; }
    const op = act ? .38 : 1; /* Soll hinter der Fahrt blass; Sprints voll, sonst wird der schmale Strich blassrosa */
    const tfs = []; /* Streifen liegen über den Blöcken */
    const shapes = bl.map((b, i) => { const x0 = L + sc.xs[i], x1 = L + sc.xs[i + 1], c = wkCls(wkZi(wkMid(b))), g = mini ? 0 : Math.min(.6, (x1 - x0) * .15), st = b.tfm ? WK_SH + WK_SG : 0; if (st) tfs.push(wkStreif(x0 + g / 2, x1 - x0 - g, Y(b.a), b.tfm));
      return b.a === b.b ? `<rect x="${(x0 + g / 2).toFixed(nk)}" y="${(Y(b.a) + st).toFixed(nk)}" width="${Math.max(o.minW === 0 ? 0 : .6, x1 - x0 - g).toFixed(nk)}" height="${(base - Y(b.a) - st).toFixed(nk)}" class="${c}" fill-opacity="${b.k === 'spr' ? 1 : op}"/>`
        : `<path d="M${x0.toFixed(nk)},${base.toFixed(nk)}L${x0.toFixed(nk)},${Y(b.a).toFixed(nk)}L${(x1 - g).toFixed(nk)},${Y(b.b).toFixed(nk)}L${(x1 - g).toFixed(nk)},${base.toFixed(nk)}Z" class="${c}" fill-opacity="${op}"/>`; }).join('') + (act && tfs.length ? `<g opacity=".4">${tfs.join('')}</g>` : tfs.join('')); /* Streifen blasser als die Fahrtlinie */
    const say = esc(wkSay(x, bl) || (x && x.n) || '');
    let axes = '', line = '';
    if (!mini) {
      const np = typeof noPwr === 'function' && noPwr(), y100 = Y(100), step = sc.TT > 4 * 3600 ? 3600 : sc.TT > 2 * 3600 ? 1800 : sc.TT > 5400 ? 1200 : sc.TT > 2400 ? 900 : 600, xt = [];
      for (let t = 0; t <= sc.TT + 1; t += step) xt.push(t);
      const tl = t => t === 0 ? '0' : t % 3600 === 0 ? t / 3600 + ' h' : t >= 3600 ? Math.floor(t / 3600) + ':' + String(t % 3600 / 60).padStart(2, '0') : t / 60 + "'";
      const nb = wkNb(x), lt = nb && typeof lthrOf === 'function' ? lthrOf() : 0, mid = nb ? ((x.lo || 56) + (x.hi || 68)) / 2 : 0, yM = nb ? Y(mid) : 0, tx = (y, s) => `<text x="${L - 4}" y="${(y + 3).toFixed(1)}" text-anchor="end" class="tx">${s}</text>`;
      /* Lauf und Laufband: Achse in Pulsschlägen (Schwellenpuls gestrichelt), ohne eingetragenen Puls das Empfinden */
      const yAx = nb ? (lt ? `<line x1="${L}" x2="${W - R}" y1="${y100.toFixed(1)}" y2="${y100.toFixed(1)}" class="wk-ftp"/>` + tx(T + 3, wkL('Puls', 'HR')) + tx(y100, lt) + (Math.abs(yM - y100) > 10 ? tx(yM, Math.round(lt * hrPct(mid) / 100)) : '') : tx(yM, rpeTxt(x)))
        : `<line x1="${L}" x2="${W - R}" y1="${y100.toFixed(1)}" y2="${y100.toFixed(1)}" class="wk-ftp"/>` + tx(y100, np ? 'LTHR' : 'FTP') + tx(Y(50), '50 %');
      axes = `<line x1="${L}" x2="${W - R}" y1="${base}" y2="${base}" class="wk-ax"/>` + yAx
        + bl.map((b, i) => { const x0 = L + sc.xs[i], x1 = L + sc.xs[i + 1]; return b.part && b.k === 'steady' && x1 - x0 > 70 ? `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${(Y(Math.max(b.a, b.b)) - 5).toFixed(1)}" text-anchor="middle" class="tx wk-pl" data-noi18n>${esc(b.part === 'Hinweg' ? wkL('Hinweg', 'Outbound') : b.part === 'Rückweg' ? wkL('Rückweg', 'Return') : b.part)} · ${Math.round(b.lo)}–${Math.round(b.hi)} %</text>` : ''; }).join('')
        + xt.map(t => { const tx = L + sc.X(t), an = tx > W - R - 12 ? 'end' : 'middle'; return `<text x="${(an === 'end' ? W - R : tx).toFixed(1)}" y="${H - 5}" text-anchor="${an}" class="tx">${tl(t)}</text>`; }).join('');
    }
    if (act && ftp) { const k = Math.max(1, Math.round(20 / act.b)), sm = typeof vzSmooth === 'function' ? vzSmooth(act.p, k) : act.p; let d = '', on = false;
      sm.forEach((v, i) => { if (v == null) { on = false; return; } const t = (i + .5) * act.b; d += (on ? 'L' : 'M') + (L + sc.X(t)).toFixed(1) + ',' + Y(v / ftp * 100).toFixed(1); on = true; });
      line = `<path d="${d}" class="wk-act"/>`; }
    if (!mini) wkReg[id] = {bl, xs:sc.xs.map(v => v + L), ts:sc.ts, wide:sc.wide, ftp, x:x ? {t:x.t, cad:x.cad, ...(wkNb(x) ? {nb:1} : {})} : null, act:act && ftp ? {p:act.p, b:act.b} : null, X:null, sc};
    const y0 = o.crop && !mini && !wkNb(x) ? Math.max(0, Math.floor(Math.min(Y(100) - 8, Y(Math.max(...bl.map(b => Math.max(b.a, b.b)))) - 16))) : 0;
    const svg = `<svg viewBox="0 ${y0} ${W} ${H - y0}" ${mini ? `preserveAspectRatio="none" style="width:100%;height:${H}px;display:block"` : ''} class="wk ${mini ? 'wk-mini' : 'pchart'}"${mini && bl.some(b => b.k === 'tf') ? ' shape-rendering="crispEdges"' : '' /* gleich hohe Nachbarblöcke ohne Haarlinien */} ${mini && !o.label ? 'aria-hidden="true" focusable="false"' : `role="img" aria-label="${say}"`}${mini ? '' : ` data-wk="${id}" onpointerdown="wkTip(event,'${id}')" onpointermove="wkTip(event,'${id}')"`}>${shapes}${axes}${line}${mini ? '' : `<line class="wk-cur" x1="0" x2="0" y1="${T}" y2="${base}" style="display:none"/>`}</svg>`;
    if (mini) return `<span class="wk-mw" data-noi18n>${svg}</span>`;
    const tip = `<p class="wk-tip text-xs" id="${id}-t" aria-live="polite">${esc(wkL('Tippe oder wische über die Grafik für Details zu jedem Abschnitt.', 'Tap or swipe across the chart for details on each section.'))}</p>`;
    return `<div class="wk-box" data-noi18n>${svg}${wkTfLeg(bl, '', !!act)}${tip}${o.noSum ? '' : wkSum(x, bl, act)}</div>`;
  } catch (e) { elog(e); return ''; }
}
/* Kennzahlen und Zonenleiste unter der Grafik */
function wkSum(x, bl, act){
  const zs = wkZoneSec(bl), tot = zs.reduce((s, v) => s + v, 0); if (!tot) return '';
  const IF = typeof tssIF === 'function' ? tssIF(x) : 0, ts = typeof tss === 'function' ? tss(x) : 0;
  const bar = zs.map((v, k) => v ? `<i class="${wkCls(k)}" style="width:${(v / tot * 100).toFixed(1)}%"></i>` : '').join('');
  const lg = zs.map((v, k) => v / tot >= .04 ? `<span><i class="${wkCls(k)}"></i>${WK_Z[k][2]} ${wkMin(Math.round(v / 60) * 60)}</span>` : '').join('');
  return `<p class="mt-1 text-xs" style="color:var(--mute)">${wkMin(x.m * 60)} · TSS ~${ts}${wkNb(x) ? '' : ` · IF ${IF ? IF.toFixed(2).replace('.', wkL(',', '.')) : '–'}`}${act ? ' · ' + wkL('Linie: gefahrene Leistung (20 Sek. geglättet)', 'Line: power ridden (20 s smoothed)') : ''}</p><div class="wk-zb" aria-hidden="true">${bar}</div><div class="wk-zl">${lg}</div>`;
}
/* Antippen bzw. Wischen: Abschnitt unter dem Finger beschreiben und Markierung setzen */
function wkTip(ev, id){
  try {
    const g = wkReg[id], svg = ev.currentTarget || document.querySelector(`[data-wk="${id}"]`); if (!g || !svg) return;
    const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, p0 = (ev.clientX - r.left) / r.width * vb.width;
    /* Sprints sind nur ein Strich: In ihrer Nähe rastet der Finger ein, höchstens 5 Einheiten bzw. 30 % der Pause */
    const mi = k => (g.xs[k] + g.xs[k + 1]) / 2, sp = g.bl.map((b, k) => k).filter(k => g.bl[k].k === 'spr' && Math.abs(mi(k) - p0) <= Math.max((g.xs[k + 1] - g.xs[k]) / 2, Math.min(5, .3 * (g.xs[k + 2] - g.xs[k + 1])))).sort((a, b) => Math.abs(mi(a) - p0) - Math.abs(mi(b) - p0))[0], px = sp != null ? mi(sp) : p0;
    let i = g.xs.findIndex((v, k) => k < g.bl.length && px >= v && px < g.xs[k + 1]); if (i < 0) i = px < g.xs[0] ? 0 : g.bl.length - 1;
    const b = g.bl[i], cur = svg.querySelector('.wk-cur'); if (cur) { cur.setAttribute('x1', px.toFixed(1)); cur.setAttribute('x2', px.toFixed(1)); cur.style.display = ''; }
    const at = Math.round(g.ts[i] / 60), name = b.k === 'work' ? (b.opener ? wkL('Kurz zügig', 'Short opener') : wkL('Intervall', 'Interval')) + ` ${b.no}/${b.of}` + (b.set ? wkL(` · Serie ${b.set}/${b.sets}`, ` · set ${b.set}/${b.sets}`) : '') : b.k === 'spr' ? `Sprint ${b.no}/${b.of}` + wkL(` · Serie ${b.set}/${b.sets}`, ` · set ${b.set}/${b.sets}`) : b.k === 'tf' || b.k === 'stg' ? wkKn(b.k).replace(/^./, c => c.toUpperCase()) + (b.of > 1 ? ` ${b.no}/${b.of}` : '') : b.part && b.k === 'steady' ? b.part : wkKn(b.k).replace(/^./, c => c.toUpperCase());
    const ramp = b.a !== b.b && !(b.k === 'stg' && typeof noPwr === 'function' && noPwr()) ? wkL(` · steigt von ${Math.round(b.a)} auf ${Math.round(b.b)} %`, ` · from ${Math.round(b.a)} to ${Math.round(b.b)} %`).replace(/steigt von (\d+) auf (\d+)/, (m, a, c) => +a > +c ? `sinkt von ${a} auf ${c}` : m) : '';
    let ist = '';
    if (g.act) { const f = (px - g.xs[0]) / (g.xs[g.bl.length] - g.xs[0]), sec = g.ts[i] + Math.max(0, Math.min(1, (px - g.xs[i]) / Math.max(.01, g.xs[i + 1] - g.xs[i]))) * b.d, k = Math.floor(sec / g.act.b), v = g.act.p[k]; if (v != null && isFinite(f)) ist = wkL(` · gefahren ${Math.round(v)} W`, ` · ridden ${Math.round(v)} W`); }
    const t = `${name} · ${wkL('ab Min.', 'from min')} ${at} · ${wkMin(b.d)} · ${wkTgt(b, g.ftp, g.x)}${ramp}${b.cad && b.k !== 'rest' && b.k !== 'sr' ? wkL(' · Trittfrequenz ', ' · cadence ') + b.cad.replace(' U/min', wkL(' U/min', ' rpm')) : ''}${ist}${g.wide.has(i) ? wkL(' · Block zur besseren Sichtbarkeit breiter gezeichnet', ' · drawn wider so it stays visible') : ''}`;
    const el = document.getElementById(id + '-t'); if (el) el.textContent = t;
  } catch (e) { elog(e); }
}
/* Zusätzliche (ungeplante) Fahrt: gefahrene Leistung als Fläche, jede Spalte in der Farbe ihrer Zone */
function wkActSvg(ser, ftp){
  try {
    if (!ser || !ser.p || !ftp || !ser.p.some(v => v != null)) return '';
    const W = 340, H = 120, L = 30, R = 6, T = 8, B = 18, pw = W - L - R, ph = H - T - B, n = ser.p.length, k = Math.max(1, Math.round(20 / ser.b)), p = typeof vzSmooth === 'function' ? vzSmooth(ser.p, k) : ser.p;
    const pv = p.filter(v => v != null).sort((a, b) => a - b), top = Math.max(130, (pv[Math.floor(pv.length * .99)] || 0) / ftp * 108), Y = v => T + ph * (1 - Math.min(v, top) / top), base = T + ph, cw = pw / n;
    const cols = p.map((v, i) => v == null ? '' : `<rect x="${(L + i * cw).toFixed(1)}" y="${Y(v / ftp * 100).toFixed(1)}" width="${(cw + .3).toFixed(2)}" height="${(base - Y(v / ftp * 100)).toFixed(1)}" class="${wkCls(wkZi(v / ftp * 100))}"/>`).join('');
    const zs = WK_Z.map(() => 0); p.forEach(v => { if (v != null) zs[wkZi(v / ftp * 100)] += ser.b; }); const tot = zs.reduce((s, v) => s + v, 0);
    const say = wkL(`Gefahrene Leistung, ${wkMinSay(n * ser.b)}. `, `Power ridden, ${wkMinSay(n * ser.b)}. `) + zs.map((v, z) => v / tot >= .05 ? `${WK_Z[z][2]} ${Math.round(v / tot * 100)} %` : '').filter(Boolean).join(', ');
    return `<div class="wk-box" data-noi18n><p class="text-xs font-semibold" style="color:var(--mute)">${wkL('Leistung nach Zonen', 'Power by zone')}</p><svg viewBox="0 0 ${W} ${H}" class="wk pchart" role="img" aria-label="${esc(say)}">${cols}<line x1="${L}" x2="${W - R}" y1="${Y(100).toFixed(1)}" y2="${Y(100).toFixed(1)}" class="wk-ftp"/><text x="${L - 4}" y="${(Y(100) + 3).toFixed(1)}" text-anchor="end" class="tx">FTP</text><line x1="${L}" x2="${W - R}" y1="${base}" y2="${base}" class="wk-ax"/></svg><div class="wk-zb" aria-hidden="true">${zs.map((v, z) => v ? `<i class="${wkCls(z)}" style="width:${(v / tot * 100).toFixed(1)}%"></i>` : '').join('')}</div></div>`;
  } catch (e) { elog(e); return ''; }
}

/* ---------- Kraft, Stabilität, Mobilität: schlichte Zeitleiste der Übungen (Übung · Pause · Übung) ---------- */
function wkSeqSvg(kind, i){
  try {
    if (typeof sqSession !== 'function') return '';
    const se = sqSession(kind, i); if (!se || !se.items || !se.items.length) return '';
    const st = sqSteps(se, {...sqCfg(), voice:false, hints:false}).filter(s => s.t === 'ex' || s.t === 'tr' || s.t === 'rr');
    const segs = st.map(s => ({ex:s.t === 'ex', d:s.t === 'ex' ? (s.dur ? s.dur / 1000 : sqEst(s.d)) : s.dur / 1000, n:s.n || ''})), tot = segs.reduce((a, s) => a + s.d, 0); if (!tot) return '';
    const W = 340, H = 22; let x = 0;
    const rects = segs.map((s, k) => { const w = s.d / tot * W, r = `<rect x="${x.toFixed(1)}" y="${s.ex ? 2 : 8}" width="${Math.max(.8, w - .8).toFixed(1)}" height="${s.ex ? 18 : 6}" class="${s.ex ? 'wk-sx' + (se.items.findIndex(q => q.n === s.n) % 2) : 'wk-sp'}"/>`; x += w; return r; }).join('');
    const nEx = segs.filter(s => s.ex).length, say = wkL(`Ablauf ${wkMinSay(tot)}: ${se.items.length} Übungen, ${nEx} Durchgänge mit Pausen dazwischen. `, `Sequence ${wkMinSay(tot)}: ${se.items.length} exercises, ${nEx} efforts with breaks in between. `) + se.items.map(q => q.n).join(', ');
    return `<div class="wk-box" data-noi18n><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:${H}px;display:block" class="wk" role="img" aria-label="${esc(say)}">${rects}</svg><p class="mt-1 text-xs" style="color:var(--mute)">${wkL('Ablauf etwa', 'About')} ${wkMin(Math.round(tot / 60) * 60)} · ${wkL('dunkle Balken = Übungen, schmale Balken = Pausen', 'dark bars = exercises, thin bars = breaks')}</p></div>`;
  } catch (e) { elog(e); return ''; }
}
