/* ---------- F85: Grafiken und Vergleiche für Jahres- und Monatsrückblick (Präfix rg) ----------
   rcYear und rcMonth (31) setzen die Seiten nur zusammen; hier entstehen die einzelnen Abschnitte. Jede Zahl kommt aus den eigenen
   Daten (Fahrtenarchiv S.arch, Wochenbilanzen des Plans, Leistungsprofil S.mm, FTP-Verlauf). Fehlen die Daten für einen Abschnitt,
   liefert seine Funktion '' und der Abschnitt entfällt. Fachliche Regeln: f85-fachregeln (Trainingswissenschaftler).
   Gestaltung: Grafik zuerst, höchstens ein Satz. Farben über Klassen (rueckblicke.css), damit hell und dunkel stimmen; dunkle Blöcke
   nie über Hex im style-Attribut (darkFix würde sie umfärben). Aufbau: eine Zeile '.rg-g' in GA_REG (27f); Teile tragen rg-y (wächst
   nach oben), rg-x (nach rechts), rg-z (Linie zeichnen), rg-b (Fläche), rg-k (Kachel), rg-e (am Ende einblenden). Texte nie.
   Sprache: feste Beschriftungen stehen deutsch im Quelltext und in en.json; Sätze mit Namen und Zahlen kommen über rgT in der
   Sprache der App (data-noi18n), Zahlen darin über rgN. */
/* Berge: Höhe über dem Meer in m, Name, Genitiv für den Satz, englischer Name */
const RG_BERGE = [[8849, 'Mount Everest', 'des Mount Everest', 'Mount Everest'], [4806, 'Mont Blanc', 'des Mont Blanc', 'Mont Blanc'], [2962, 'Zugspitze', 'der Zugspitze', 'the Zugspitze'], [1141, 'Brocken', 'des Brockens', 'the Brocken']];
const RG_STILFS = 1850; /* Stilfser Joch von Prad aus, Höhenmeter des Anstiegs */
/* Routen als Folge von Städten aus CMP_CITY (28), Längen als Summe der Luftlinien (cmpKm). Gewählt wird die kürzeste, die reicht */
const RG_ROUTEN = [['Köln', 'Bonn'], ['Düsseldorf', 'Köln', 'Bonn'], ['Köln', 'Bonn', 'Frankfurt'], ['Hamburg', 'Hannover', 'Frankfurt'], ['München', 'Nürnberg', 'Leipzig', 'Berlin', 'Hamburg'],
  ['Kopenhagen', 'Hamburg', 'Frankfurt', 'Zürich', 'Mailand', 'Rom'], ['Hamburg', 'Paris', 'Barcelona', 'Madrid', 'Lissabon'], ['Lissabon', 'Madrid', 'Paris', 'Berlin', 'Warschau', 'Moskau'],
  ['Berlin', 'Moskau', 'Jekaterinburg', 'Nowosibirsk', 'Irkutsk', 'Peking'], ['Berlin', 'Istanbul', 'Teheran', 'Delhi', 'Bangkok', 'Singapur'], ['Berlin', 'Istanbul', 'Teheran', 'Delhi', 'Bangkok', 'Singapur', 'Sydney']];
/* Fünf Stufen des Rückblicks: fassen die acht Kategorien aus CMP_REF.cat zusammen (Grenzen 1, 3, 5, 7 aus mmBounds, keine eigenen W/kg-Zahlen).
   F88: Die unterste Stufe heißt immer „Einstieg“ (vorher „Untrainiert“, solange kein eigener Wert dort lag) */
const RG_STUFEN = [['Einstieg', 'Entry'], ['Hobby', 'Recreational'], ['Ambitioniert', 'Trained'], ['Elite', 'Elite'], ['Weltklasse', 'World class']];
/* F88: Gewicht, ab dem der Hinweis „Watt pro Kilogramm zählt am Berg“ erscheint (ohne Geschlecht wie Männer) */
const RG_SCHWER = {m:85, f:70};
/* Alpe d’Huez: Länge und Höhe in m; Rechnung nach Martin et al. 1998 (Wirkungsgrad Antrieb, 9 kg Rad und Ausrüstung, Rollwiderstand,
   Luftwiderstand ohne Wind). spitze: Tour-Spitze 2022 in Sekunden (39:12). wkF: Weltklasse Frauen, gerechnet mit 5,7 W/kg, in Minuten */
const RG_ANSTIEG = {L:13800, H:1100, eta:.975, rad:9, crr:.005, cda:.35, rho:1.05, spitze:39 * 60 + 12, jahr:2022, wkF:43, untrKg:75};
/* Alltag: Arbeit am Pedal in kJ ≈ NP × Sekunden × 0,92 / 1000; 1 kWh = 3.600 kJ; kcal ≈ kJ. Strom zuerst, Pizza nur im Jahr */
const RG_ALLTAG = {np:.92, pizza:850, strom:[[.7, 'Waschgänge', 'wash cycles'], [.5, 'E-Bike-Akkus', 'e-bike batteries'], [.1, 'Liter Wasser gekocht', 'litres of water boiled'], [.015, 'Smartphone-Ladungen', 'phone charges']]};

const rgEn = () => typeof lang === 'function' && lang() === 'en';
const rgL = (de, en) => rgEn() ? en : de;
const rgT = (de, en) => `<span data-noi18n>${rgL(de, en)}</span>`;
const rgN = (v, d = 0) => mmNum(v, d);
const rgMonN = i => (rgEn() ? RC_MON_EN : RC_MON0)[i];
const rgTag = ds => { const d = +ds.slice(8, 10), m = rgMonN(+ds.slice(5, 7) - 1); return rgEn() ? `${d} ${m}` : `${d}. ${m}`; };
/* Zeitraum im Kopf des Jahres: „1. Jan. bis 26. Dez. 2026“ / “1 Jan to 26 Dec 2026” */
const RG_MON_K = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
const rgSpanne = (a, b) => { const t = d => rgEn() ? `${+d.slice(8, 10)} ${RC_MON_EN[+d.slice(5, 7) - 1].slice(0, 3)}` : `${+d.slice(8, 10)}. ${RG_MON_K[+d.slice(5, 7) - 1]}`; return `<span data-noi18n>${t(a)} ${rgL('bis', 'to')} ${t(b)} ${b.slice(0, 4)}</span>`; };
const rgOrt = n => esc(rgEn() ? CMP_EN[n] || n : n);
const rgStd = () => rgL('Std.', 'h');
const rgDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const rgKlemm = (v, a, b) => Math.max(a, Math.min(b, v));
const rgR = v => (Math.round(v * 10) / 10).toString();
/* zwei gültige Stellen („etwa“) */
const rg2 = v => v > 0 ? Number(v.toPrecision(2)) : 0;
const rgSvg = (h, body, lab, vb) => `<svg class="rg-g" data-noi18n viewBox="0 0 ${vb || 320} ${h}" width="${vb ? rgR(vb / 3.2) + '%' : '100%'}" role="img" aria-label="${esc(lab)}">${body}</svg>`;
const rgAbs = (t, body, id) => `<section class="panel p-4"${id ? ` id="${esc(id)}"` : ''}><p class="eyebrow mb-2">${t}</p>${body}</section>`;
const rgDk = (t, body) => `<section class="rg-dk p-4"><p class="eyebrow mb-2">${t}</p>${body}</section>`;
const rgSatz = t => t ? `<p class="mt-3 text-sm">${t}</p>` : '';
const rgGross = (n, u, cls) => `<p class="hd font-semibold rg-big${cls ? ' ' + cls : ''}"><span class="rg-n">${n}</span>${u ? `<span class="rg-u">${u}</span>` : ''}</p>`;
const rgZahl = (n, u, sub) => `<p class="hd text-2xl font-semibold rg-zl">${n} <span class="rg-zu">${u}</span></p>${sub ? `<p class="mt-1 text-sm rg-mu">${sub}</p>` : ''}`;
const rgLeg = L => L.length ? `<div class="rg-leg mt-2 text-xs">${L.map(([c, t]) => `<span><i class="rg-lz ${c}"></i>${t}</span>`).join('')}</div>` : '';
const rgAchse = (y, n) => Array.from({length:12}, (_, i) => `<text x="${rgR(4 + 312 * (i + .5) / 12)}" y="${y}" text-anchor="middle">${rgMonN(i).slice(0, 1)}</text>`).join('') + (n || '');
/* Beschriftungen oben in höchstens zwei Reihen, ohne Überlappung und ohne Anschnitt am Rand. M: [{x, t}] → setzt .lx (Mitte) und .ly; ohne Platz bleibt .ly leer */
function rgReihen(M, bw, ys){
  const R = ys.map(() => -1e9);
  [...M].sort((a, b) => a.x - b.x).forEach(m => { const w = m.t.length * bw + 4, c = rgKlemm(m.x, w / 2, 320 - w / 2), r = R.findIndex(e => c - w / 2 >= e + 3); if (r < 0) return; R[r] = c + w / 2; m.lx = c; m.ly = ys[r]; });
  return M;
}

/* ---------- Kopf: dunkler Block mit überlappenden Dreiecken, große Zahl, drei Werte, ein Satz ---------- */
function rgKopf(eb, ttl, n, u, K, sub){
  return `<section class="rg-dk rg-kopf" id="fx-rgk"><svg class="rg-deko" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon class="rg-d1" points="0,100 38,52 76,100"/><polygon class="rg-d2" points="34,100 68,30 100,96 100,100"/><polygon class="rg-d3" points="70,100 100,58 100,100"/></svg>`
    + `<div class="rg-rel"><p class="eyebrow">${eb}</p><p class="hd mt-1 text-xl font-semibold">${ttl}</p><div class="mt-4">${rgGross(n, u)}</div><div class="rg-kw mt-4">${K.map(x => `<div><b class="hd" data-noi18n>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>${sub ? `<p class="mt-3 text-sm rg-sub">${sub}</p>` : ''}</div></section>`;
}

/* ---------- Jahr: Woche für Woche ---------- */
/* Je Kalenderwoche des Jahres: Stunden aus dem Archiv und Stand im Plan. ok: mindestens 80 % der Einheiten (wie rcStreak), low: weniger,
   sick: Krankheitstag gemeldet, none: Woche ohne Plan, live: laufende Woche (zählt noch nicht), zu: liegt in der Zukunft.
   plan/okN: abgeschlossene Planwochen ohne Krankheitswochen und davon erfüllte (Krankheitswochen stehen weder im Zähler noch im Nenner).
   best/a/e: längste Serie und ihre erste und letzte Woche, gezählt wie rcStreak auf der Fortschritt-Seite: jede abgeschlossene Woche
   mit Einheiten zählt bei mindestens 80 % (erf 1) und bricht sonst ab (erf 0), auch eine Krankheitswoche; Wochen ohne Einheiten
   und die laufende Woche werden übersprungen (erf -1). Der Jahresrückblick zählt dabei nur die Wochen dieses Jahres. */
function rgWochenD(y, to){
  const from = y + '-01-01', end = y + '-12-31', sec = {}; rcRides(from, to).forEach(a => { const m = mondayOf(a.d); sec[m] = (sec[m] || 0) + a.sec; });
  const P = {}; rcWeeks().forEach(r => { P[mondayOf(addD(r.from, 3))] = r; });
  const L = []; for (let m = mondayOf(from); m <= end; m = addD(m, 7)) { const r = P[m];
    L.push({m, h:(sec[m] || 0) / 3600, st:m > to ? 'zu' : r && r.sick ? 'sick' : !r || !(r.n > 0) ? 'none' : r.live ? 'live' : r.nd / r.n >= .8 ? 'ok' : 'low',
      erf:m > to || !r || r.live || !(r.n > 0) ? -1 : r.nd / r.n >= .8 ? 1 : 0}); }
  let best = 0, a = -1, e = -1, cur = 0, ca = -1, big = -1; L.forEach((w, i) => { if (w.erf === 1) { if (!cur) ca = i; cur++; if (cur > best) { best = cur; a = ca; e = i; } } else if (w.erf === 0) cur = 0; if (w.h > 0 && (big < 0 || w.h > L[big].h)) big = i; });
  const K = []; L.forEach((w, i) => { if (w.st !== 'sick') return; const k = K[K.length - 1]; if (k && k[1] === i - 1) k[1] = i; else K.push([i, i]); });
  return {L, best, a, e, big, K, plan:L.filter(w => /^(ok|low)$/.test(w.st)).length, okN:L.filter(w => w.st === 'ok').length, mit:L.filter(w => w.h > 0).length, bis:L.filter(w => w.st !== 'zu').length};
}
function rgWochen(y, to){
  const D = rgWochenD(y, to), L = D.L, N = L.length; if (!D.mit && !D.plan) return '';
  const B = 134, st = 314 / N, bw = Math.min(3.4, st - 1.8), X = i => 3 + i * st, mx = Math.max(1, ...L.map(w => w.h)), sc = 100 / mx;
  const hh = L.map(w => w.st === 'zu' ? 0 : w.st === 'sick' ? (w.h > 0 ? Math.max(5, w.h * sc) : 1.5) : w.st === 'low' ? Math.max(3, w.h * sc) : w.h * sc), ser = D.best >= 2;
  let o = `<line class="rg-ax" x1="0" x2="320" y1="${B}" y2="${B}"/>`;
  L.forEach((w, i) => { const h = hh[i]; if (h <= 0) return; const x = X(i), gr = i === D.big && w.st !== 'sick';
    o += w.st === 'low' && !gr ? `<rect class="rg-y rg-ol" x="${rgR(x + .35)}" y="${rgR(B - h + .35)}" width="${rgR(bw - .7)}" height="${rgR(h - .35)}"/>`
      : `<rect class="rg-y ${gr ? 'rg-fg' : w.st === 'sick' ? 'rg-fr' : w.st === 'ok' ? 'rg-ft' : 'rg-fn'}" x="${rgR(x)}" y="${rgR(B - h)}" width="${rgR(bw)}" height="${rgR(h)}"/>`; });
  for (let i = 0; i < 12; i++) o += `<text x="${rgR(3 + st * rgDiff(L[0].m, y + '-' + String(i + 1).padStart(2, '0') + '-15') / 7)}" y="${B + 12}" text-anchor="middle">${rgMonN(i).slice(0, 1)}</text>`;
  /* größte Woche: Stundenzahl darüber */
  let bx = -99, by = 0; if (D.big >= 0) { bx = rgKlemm(X(D.big) + bw / 2, 31, 289); by = B - hh[D.big] - 6; o += `<text class="rg-ti rg-fw rg-t10" x="${rgR(bx)}" y="${rgR(by)}" text-anchor="middle">${rcH(L[D.big].h * 3600)} ${rgStd()}</text>`; }
  /* Krankheitspause: das Wort steht über dem höchsten Strich in seiner Breite und über der Stundenzahl, überdeckt also nichts */
  const kt = rgL('Krankheitspause', 'Sick break'), kw = kt.length * 5.6; let re = -1e9;
  D.K.forEach(([a, b]) => { const c = rgKlemm((X(a) + X(b) + bw) / 2, kw / 2, 320 - kw / 2), l = c - kw / 2 - 2, r = c + kw / 2 + 2; if (l < re) return; re = r;
    let top = B; L.forEach((w, i) => { if (hh[i] > 0 && X(i) + bw >= l && X(i) <= r) top = Math.min(top, B - hh[i]); }); if (r >= bx - 32 && l <= bx + 32) top = Math.min(top, by - 10);
    o += `<text class="rg-tr rg-t10" x="${rgR(c)}" y="${rgR(top - 4)}" text-anchor="middle">${kt}</text>`; });
  /* Klammer genau unter der längsten Serie, Beschriftung darunter */
  if (ser) { const x0 = X(D.a), x1 = X(D.e) + bw, t = rgL(`längste Serie: ${D.best} Wochen`, `longest streak: ${D.best} weeks`), tw = t.length * 5.4;
    o += `<path class="rg-e rg-kl" d="M${rgR(x0)} ${B + 20}v4H${rgR(x1)}v-4"/><text class="rg-tg rg-t10" x="${rgR(rgKlemm((x0 + x1) / 2, tw / 2, 320 - tw / 2))}" y="${B + 36}" text-anchor="middle">${t}</text>`; }
  const hat = k => L.some((w, i) => w.st === k && hh[i] > 0), leg = [hat('ok') ? ['rg-lz-ok', 'Plan erfüllt'] : null, hat('low') ? ['rg-lz-ol', 'weniger als geplant'] : null, hat('sick') ? ['rg-lz-kr', 'krank'] : null, hat('none') || hat('live') ? ['rg-lz-on', hat('live') ? (hat('none') ? 'ohne Plan oder laufende Woche' : 'laufende Woche') : 'ohne Plan'] : null].filter(Boolean);
  return rgAbs('Dein Jahr Woche für Woche', (D.plan ? rgGross(rgT(D.okN, D.okN), `von ${D.plan} Wochen im Plan`) : rgGross(rgT(D.mit, D.mit), `von ${D.bis} Wochen gefahren`))
    + `<div class="mt-4">${rgSvg(B + (ser ? 40 : 16), o, (D.plan ? rgL(`${D.okN} von ${D.plan} Wochen im Plan`, `${D.okN} of ${D.plan} weeks on plan`) : rgL(`${D.mit} von ${D.bis} Wochen gefahren`, `Rode in ${D.mit} of ${D.bis} weeks`)) + (D.big >= 0 ? rgL(`, größte Woche ${rcH(L[D.big].h * 3600)} Std.`, `, biggest week ${rcH(L[D.big].h * 3600)} h`) : ''))}</div>${rgLeg(leg)}` + rgSatz('Jeder Strich ist eine Woche, die Höhe sind deine Stunden.'));
}

/* ---------- Strecke als Linie ---------- */
function rgRouteD(km){
  const R = RG_ROUTEN.map(r => { let s = 0; return {st:r.map((n, i) => [n, i ? (s += cmpKm(r[i - 1], n)) : 0]), len:s}; }), r = R.find(x => x.len >= km) || R[R.length - 1];
  return {...r, km:Math.min(km, r.len), ueber:km > r.len};
}
function rgRoute(km, klein){
  if (!(km >= 10)) return ''; const D = rgRouteD(km), S0 = D.st, n = S0.length, X = k => 8 + 304 * k / D.len, A = S0[0][0], Z = S0[n - 1][0], xk = X(D.km);
  /* Beschriftung abwechselnd oben und unten; überlappt ein Zwischenort auf beiden Seiten, bleibt nur sein Strich */
  const kl = k => k ? rgN(Math.round(k / (D.len >= 1000 ? 100 : 10)) * (D.len >= 1000 ? 100 : 10)) + ' km' : 'Start', bel = [[], []], P = [];
  const setz = (i, s) => { const [nm, k] = S0[i], w = Math.max(rgOrt(nm).length * 5.8, kl(k).length * 5) + 4, x = X(k), l = i === 0 ? x : i === n - 1 ? x - w : rgKlemm(x - w / 2, 0, 320 - w), r = l + w;
    for (const q of [s, 1 - s]) if (!bel[q].some(e => l < e[1] + 4 && r > e[0] - 4)) { bel[q].push([l, r]); P[i] = {q, an:i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle', tx:i === 0 ? x : i === n - 1 ? x : l + w / 2}; return; } };
  setz(0, 0); setz(n - 1, (n - 1) % 2); for (let i = 1; i < n - 1; i++) setz(i, i % 2);
  let o = `<line class="rg-ax" x1="8" x2="312" y1="34" y2="34"/><rect class="rg-x rg-ft" x="8" y="33.25" width="${rgR(xk - 8)}" height="1.5"/>`;
  S0.forEach(([nm, k], i) => { const x = rgR(X(k)), da = k <= D.km + .5, p = P[i], up = p ? p.q === 0 : i % 2 === 0;
    o += `<line class="${da ? 'rg-st' : 'rg-sm'}" x1="${x}" x2="${x}" y1="${up ? 24 : 34}" y2="${up ? 34 : 44}"/>` + (p ? `<text class="rg-t10${da ? ' rg-ti' : ''}" x="${rgR(p.tx)}" y="${up ? 19 : 55}" text-anchor="${p.an}">${rgOrt(nm)}</text><text x="${rgR(p.tx)}" y="${up ? 7 : 67}" text-anchor="${p.an}">${kl(k)}</text>` : ''); });
  o += `<polygon class="rg-e rg-fg" points="${rgR(xk)},28 ${rgR(xk + 5)},34 ${rgR(xk)},40 ${rgR(xk - 5)},34"/>`;
  let i = 0; S0.forEach(([, k], j) => { if (k <= D.km + .5) i = j; }); const nx = S0[Math.min(n - 1, i + 1)], rest = Math.max(1, Math.round(nx[1] - D.km)), a = rgOrt(A), z = rgOrt(Z), p = rgOrt(S0[i][0]), q = rgOrt(nx[0]);
  const satz = D.ueber ? rgT(`Weiter als von ${a} nach ${z} über die gezeigten Orte, in Luftlinie.`, `Further than from ${a} to ${z} via the places shown, as the crow flies.`)
    : i === 0 ? rgT(`Von ${a} in Richtung ${q}: Es fehlen noch ${rgN(rest)} km Luftlinie.`, `From ${a} towards ${q}: ${rgN(rest)} km to go as the crow flies.`)
    : i >= n - 1 ? rgT(`Von ${a} bis ${z} über die gezeigten Orte, in Luftlinie.`, `From ${a} to ${z} via the places shown, as the crow flies.`)
    : rgT(`Von ${a} über ${p} hinaus: Bis ${q} fehlen noch ${rgN(rest)} km Luftlinie.`, `From ${a} past ${p}: ${rgN(rest)} km to ${q} as the crow flies.`);
  const lg = a.length > 10 ? ' rg-big-s' : a.length > 7 ? ' rg-big-m' : '';
  return rgAbs('So weit bist du gefahren', (klein ? rgZahl(rgT(rgN(km), rgN(km)), 'km') : rgGross(`<span data-noi18n>${a}</span>`, `<span data-noi18n>→ ${z}</span>`, lg.trim()))
    + `<div class="mt-3">${rgSvg(70, o, rgL(`Strecke von ${a} nach ${z}: ${rgN(km)} km gefahren`, `Route from ${a} to ${z}: ${rgN(km)} km ridden`))}</div>` + rgSatz(satz));
}

/* ---------- Höhenmeter als Berge ---------- */
function rgBerge(hm, klein){
  if (!(hm >= 300)) return ''; const b = RG_BERGE.find(x => hm >= x[0]) || RG_BERGE[RG_BERGE.length - 1], q = hm / b[0], n = Math.min(30, Math.floor(q)), fr = q - Math.floor(q), tl = fr > .02 || !n ? 1 : 0, tot = n + tl;
  const vb = tot <= 3 ? tot * 84 : 320, w = vb / (tot + .28), ov = w * .28; let o = '';
  for (let i = 0; i < tot; i++) { const x0 = i * w, x1 = x0 + w + ov, xm = (x0 + x1) / 2, yt = i % 2 ? 14 : 4, hh = 60 - yt;
    o += i < n ? `<polygon class="rg-y ${i % 2 ? 'rg-fg rg-o5' : 'rg-ft rg-o7'}" points="${rgR(x0)},60 ${rgR(xm)},${yt} ${rgR(x1)},60"/>`
      : `<polygon class="rg-e rg-od" points="${rgR(x0)},60 ${rgR(xm)},${yt} ${rgR(x1)},60"/><polygon class="rg-y rg-ft rg-o7" points="${rgR(x0)},60 ${rgR(x1)},60 ${rgR(x1 - (x1 - xm) * fr)},${rgR(60 - hh * fr)} ${rgR(x0 + (xm - x0) * fr)},${rgR(60 - hh * fr)}"/>`; }
  const sj = Math.floor(hm / RG_STILFS), mal = rgN(q, 1), hoehe = rgN(b[0]);
  const satz = rgT(`Das ist ${mal}-mal die Höhe ${b[2]} (${hoehe} m über dem Meer)${sj >= 2 ? `, oder ${rgN(sj)}-mal das Stilfser Joch von Prad aus` : ''}.`, `That is ${mal} times the height of ${b[3]} (${hoehe} m above sea level)${sj >= 2 ? `, or ${rgN(sj)} times the Stelvio Pass from Prato allo Stelvio` : ''}.`);
  const kopf = klein ? rgZahl(rgT(mal + ' ×', mal + ' ×'), `<span data-noi18n>${b[1]}</span>`, rgT(`${rgN(hm)} Höhenmeter`, `${rgN(hm)} m of climbing`)) : rgGross(rgT(mal + ' ×', mal + ' ×'), `<span data-noi18n>${b[1]}</span>`) + `<p class="mt-1 text-sm rg-mu">${rgT(`${rgN(hm)} Höhenmeter`, `${rgN(hm)} m of climbing`)}</p>`;
  return rgAbs('So hoch bist du geklettert', kopf + `<div class="mt-3">${rgSvg(62, o, rgL(`${mal}-mal ${b[1]}: ${rgN(hm)} Höhenmeter`, `${mal} times ${b[1]}: ${rgN(hm)} m of climbing`), tot <= 3 ? vb : 0)}</div>` + rgSatz(satz));
}

/* ---------- Fitnesskurve (Belastung der letzten sechs Wochen, CTL) ---------- */
/* Ein Durchlauf ab der ersten Fahrt. L: Tage im Zeitraum mit Wert c; vor: Wert am Tag vor dem Zeitraum; d0: erste Fahrt überhaupt */
function rgCtlReihe(from, to){
  const A = S.arch || []; if (!A.length) return null; const byD = {}; let d0 = A[0].d; A.forEach(a => { byD[a.d] = (byD[a.d] || 0) + (a.tss || 0); if (a.d < d0) d0 = a.d; });
  const L = []; let c = 0, vor = 0; for (let d = d0; d <= to; d = addD(d, 1)) { c += ((byD[d] || 0) - c) / 42; if (d < from) vor = c; else L.push({d, c}); }
  return {d0, vor, L};
}
/* o.bis: Ende der Zeitachse; o.jahr: Monatsachse und Marken für Rennen, Krankheitspause, Bestleistungen (Quadrate auf der Kurve) */
function rgFormSvg(from, to, o){
  /* braucht genug Fahrten im Zeitraum (Jahr 5, Monat 3) und mindestens eine Woche Verlauf, sonst sagt die Kurve nichts */
  const R = rcRides(from, to).length >= (o.jahr ? 5 : 3) ? rgCtlReihe(from, to) : null; if (!R || R.L.length < 7 || !(Math.max(...R.L.map(p => p.c)) >= 1)) return null;
  const h = o.jahr ? 132 : 112, top = 30, base = h - 14, n = rgDiff(from, o.bis), X = d => 4 + 312 * rgDiff(from, d) / Math.max(1, n), cs = R.L.map(p => p.c), mn = Math.max(0, Math.min(...cs) - 4), mx = Math.max(...cs) + 4, Y = v => base - (base - top) * (v - mn) / (mx - mn);
  const mitF = new Set((S.arch || []).map(a => mondayOf(a.d))), ein = addD(R.d0, 42), art = p => p.d < ein ? 'ein' : mitF.has(mondayOf(p.d)) ? 'ok' : 'leer', pt = p => rgR(X(p.d)) + ' ' + rgR(Y(p.c));
  /* Abschnitte gleicher Art: gezählte Wochen türkis, Wochen ohne Fahrt grau, die ersten sechs Wochen ab der ersten Fahrt gestrichelt */
  const G = []; R.L.forEach((p, i) => { if (!i) return; const a = art(p), g = G[G.length - 1]; if (g && g.a === a) g.P.push(p); else G.push({a, P:[R.L[i - 1], p]}); });
  let s = `<line class="rg-ax" x1="4" x2="316" y1="${base}" y2="${base}"/>`;
  G.forEach(g => { const d = g.P.map((p, i) => (i ? 'L' : 'M') + pt(p)).join('');
    s += g.a === 'ok' ? `<path class="rg-b rg-fl" d="${d}L${rgR(X(g.P[g.P.length - 1].d))} ${base}L${rgR(X(g.P[0].d))} ${base}Z"/><path class="rg-z rg-ln" d="${d}"/>` : `<path class="rg-e ${g.a === 'ein' ? 'rg-ld' : 'rg-lg'}" d="${d}"/>`; });
  const at = d => R.L.find(p => p.d === d), M = [], prs = rcPrs(from, to).filter(q => at(q.day));
  rcEvents(from, to).filter(e => e.date <= to).forEach(e => M.push({x:X(e.date), t:String(e.name || '').length > 18 ? String(e.name).slice(0, 17) + '…' : String(e.name || ''), c:'g'}));
  (o.krank || []).forEach(d => { if (d >= from && d <= to) M.push({x:X(d), t:rgL('Krankheitspause', 'Sick break'), c:'r'}); });
  if (!o.jahr) prs.forEach(q => M.push({x:X(q.day), t:rgL('Rekord ', 'Record ') + q.l, c:'g'}));
  rgReihen(M, 5.6, [10, 22]).forEach(m => { s += `<line class="rg-e ${m.c === 'r' ? 'rg-mr' : 'rg-mg'}" x1="${rgR(m.x)}" x2="${rgR(m.x)}" y1="${m.ly ? m.ly + 3 : 24}" y2="${base}"/>` + (m.ly ? `<text class="rg-t10 ${m.c === 'r' ? 'rg-tr' : 'rg-tg'}" x="${rgR(m.lx)}" y="${m.ly}" text-anchor="middle">${esc(m.t)}</text>` : ''); });
  prs.forEach(q => { const p = at(q.day); s += `<rect class="rg-e rg-fg" x="${rgR(X(p.d) - 2.5)}" y="${rgR(Y(p.c) - 2.5)}" width="5" height="5"/>`; });
  s += o.jahr ? rgAchse(h - 3) : `<text x="4" y="${h - 3}">${rgTag(from)}</text><text x="316" y="${h - 3}" text-anchor="end">${rgTag(o.bis)}</text>`;
  const hi = R.L.reduce((a, p) => p.c > a.c ? p : a);
  return {svg:rgSvg(h, s, rgL(`Verlauf deiner Fitness, höchster Wert ${Math.round(hi.c)} am ${rgTag(hi.d)}`, `Your fitness over time, highest value ${Math.round(hi.c)} on ${rgTag(hi.d)}`)), hi, c0:Math.round(R.vor), c1:Math.round(R.L[R.L.length - 1].c), prs:prs.length, ein:G.some(g => g.a === 'ein'), leer:G.some(g => g.a === 'leer')};
}
const rgFormLeg = F => rgLeg([F.prs ? ['rg-lz-pr', 'neue Bestleistung'] : null, F.leer ? ['rg-lz-lg', 'Woche ohne Fahrt'] : null, F.ein ? ['rg-lz-ld', 'erste sechs Wochen: Wert schwingt sich ein'] : null].filter(Boolean));
function rgForm(y, to, K){
  const from = y + '-01-01', F = rgFormSvg(from, to, {jahr:1, bis:y + '-12-31', krank:K}); if (!F) return '';
  return rgAbs('Deine Fitness übers Jahr', F.svg + rgFormLeg(F) + rgSatz(rgT(`Fitness ist deine Belastung der letzten sechs Wochen; höchster Wert: ${Math.round(F.hi.c)} am ${rgTag(F.hi.d)}.`, `Fitness is your load over the last six weeks; highest value: ${Math.round(F.hi.c)} on ${rgTag(F.hi.d)}.`)));
}
/* Einschwingphase: In den ersten sechs Wochen ab der ersten Fahrt ist der Wert noch nicht belastbar, ein Vergleich mit dem Monatsbeginn entfällt */
const rgEinschwing = from => { const A = S.arch || []; if (!A.length) return true; let d0 = A[0].d; A.forEach(a => { if (a.d < d0) d0 = a.d; }); return from < addD(d0, 42); };
function rgFormMonat(from, to, bis){
  const F = rgFormSvg(from, to, {bis}); if (!F) return ''; const d = F.c1 - F.c0;
  return rgAbs('Deine Fitness', rgZahl(rgT(F.c1, F.c1), rgEinschwing(from) ? rgT(`am ${rgTag(to)}`, `on ${rgTag(to)}`) : d ? rgT(`${d > 0 ? '+' : '−'}${Math.abs(d)} seit Monatsbeginn`, `${d > 0 ? '+' : '−'}${Math.abs(d)} since the start of the month`) : 'wie zu Monatsbeginn') + `<div class="mt-2">${F.svg}</div>` + rgFormLeg({...F, prs:0}) + rgSatz('Fitness ist deine Belastung der letzten sechs Wochen.'));
}

/* ---------- Gegen das Vorjahr: aufsummierte Kilometer ---------- */
/* pct: Veränderung gegenüber dem Vorjahr bis zum selben Kalendertag (abgeschlossenes Jahr: ganzes Vorjahr) */
function rgVorjahrD(y, to){
  const sum = (jahr, bis) => { const a0 = jahr + '-01-01', n = rgDiff(a0, bis) + 1, T = new Array(n).fill(0); rcRides(a0, bis).forEach(a => { T[rgDiff(a0, a.d)] += a.km; }); let s = 0; return T.map(v => (s += v)); };
  const vr = rcRides((y - 1) + '-01-01', (y - 1) + '-12-31'); if (vr.length < 3) return null;
  const C = sum(y, to), V = sum(y - 1, (y - 1) + '-12-31'), cur = C[C.length - 1], ganz = to === y + '-12-31', a0 = y + '-01-01', v0 = (y - 1) + '-01-01',
    /* Vorjahr am selben Kalendertag (Monat und Tag, 29. Februar → 28. Februar), nicht am selben Tagesindex: sonst verschiebt ein Schaltjahr ab März um einen Tag */
    vAm = i => { const d = addD(a0, i).slice(5); return V[rgKlemm(rgDiff(v0, (y - 1) + '-' + (d === '02-29' ? '02-28' : d)), 0, V.length - 1)]; }, vt = ganz ? V[V.length - 1] : vAm(C.length - 1);
  if (!(cur > 0) || !(V[V.length - 1] > 0)) return null;
  let seit = 0; C.forEach((v, i) => { if (v <= vAm(i)) seit = i + 1; });
  return {C, V, cur, vt, ganz, vor:V[V.length - 1], pct:vt > 0 ? Math.round(100 * (cur - vt) / vt) : null, seit};
}
function rgVorjahr(y, to){
  const D = rgVorjahrD(y, to); if (!D) return ''; const h = 124, top = 14, base = h - 14, mx = Math.max(D.cur, D.vor) * 1.06, X = i => 4 + 312 * i / 365, Y = v => base - (base - top) * v / mx;
  const pf = T => T.map((v, i) => (i ? 'L' : 'M') + rgR(X(i)) + ' ' + rgR(Y(v))).join(''), nC = D.C.length - 1, xc = X(nC), oben = D.cur >= D.vt, tc = `${y}: ${rgN(D.cur)} km`, tv = `${y - 1}: ${rgN(D.vor)} km`;
  /* Die höhere Linie trägt ihre Zahl darüber, die tiefere darunter: unter dem tiefsten Punkt der Linie in der Breite der Schrift */
  const end = xc > 150, wc = tc.length * 6.2, wv = tv.length * 5.4, iAb = (T, x) => rgKlemm(Math.round((x - 4) * 365 / 312), 0, T.length - 1), unter = (T, xl) => Math.min(base - 3, Y(T[iAb(T, xl)]) + 13);
  const yc = oben ? Math.max(9, Y(D.cur) - 6) : unter(D.C, end ? xc - wc : xc), yv = oben ? unter(D.V, 312 - wv) : Math.max(9, Y(D.vor) - 6);
  const s = `<line class="rg-ax" x1="4" x2="316" y1="${base}" y2="${base}"/>` + rgAchse(h - 3) + `<path class="rg-e rg-lv" d="${pf(D.V)}"/><path class="rg-z rg-ln rg-l13" d="${pf(D.C)}"/>`
    + `<text class="rg-ti rg-fw rg-t11" x="${rgR(end ? Math.min(xc, 314) : xc + 4)}" y="${rgR(yc)}" text-anchor="${end ? 'end' : 'start'}">${tc}</text><text class="rg-t10" x="314" y="${rgR(yv)}" text-anchor="end">${tv}</text>`;
  const d0 = y + '-01-01', mon = D.seit < D.C.length ? rgMonN(+addD(d0, D.seit).slice(5, 7) - 1) : '', diff = rgN(Math.abs(D.cur - D.vt));
  const satz = D.cur <= D.vt ? rgT(`${y - 1} warst du ${D.ganz ? 'am Jahresende' : 'an diesem Tag'} ${diff} km weiter.`, `In ${y - 1} you were ${diff} km further ${D.ganz ? 'at the end of the year' : 'on this day'}.`)
    : D.seit <= 7 ? rgT(`Du liegst seit Jahresbeginn vor ${y - 1}.`, `You have been ahead of ${y - 1} since the start of the year.`)
    : rgT(`Seit ${mon} liegst du durchgehend vor ${y - 1}.`, `Since ${mon} you have been ahead of ${y - 1} throughout.`);
  const gr = D.pct != null ? rgGross(rgT(`${D.pct >= 0 ? '+' : '−'}${Math.abs(D.pct)} %`, `${D.pct >= 0 ? '+' : '−'}${Math.abs(D.pct)}%`), D.ganz ? 'Kilometer' : 'km bis heute', D.pct >= 0 ? 'rg-tt' : '') : rgGross(rgT(`+${diff}`, `+${diff}`), 'Kilometer', 'rg-tt');
  return rgAbs('Gegen dein Vorjahr', gr + `<div class="mt-2">${rgSvg(h, s, rgL(`Kilometer im Jahresverlauf: ${tc}, ${tv}`, `Kilometres through the year: ${tc}, ${tv}`))}</div>` + rgSatz(satz));
}

/* ---------- Bestwerte im Vergleich: Skala Einstieg bis Weltklasse ---------- */
/* Stufe 0–4 und Lage 0–1 auf der Skala. Dieselbe lineare Rechnung wie das Leistungsprofil (mmBounds, 27c) */
function rgStufe(wkg, t, g){
  const B = mmBounds(t, g), T = [B.b[1], B.b[3], B.b[5], B.b[7], B.top], E = [T[0] * .6, ...T]; let i = 0; while (i < 4 && wkg >= T[i]) i++;
  return {i, f:rgKlemm((i + rgKlemm((wkg - E[i]) / (E[i + 1] - E[i]), 0, 1)) / 5, .02, .98)};
}
const rgStufeN = i => rgL(...RG_STUFEN[i]);
const rgStufenKopf = () => `<div class="rg-lt-h" data-noi18n>${RG_STUFEN.map(s => `<span>${rgL(...s)}</span>`).join('')}</div>`;
/* Eine Zeile: Dauer, Watt, mit Gewicht W/kg und Skala; ohne Gewicht nur Watt und Vorjahr. r: {lab, w, kg, t, vor, vj} */
function rgLeiter(r, g){
  const wkg = r.kg > 0 ? r.w / r.kg : 0, st = wkg ? rgStufe(wkg, r.t, g) : null;
  return `<div class="rg-lt"><div class="rg-lt-k"><span>${r.lab}</span><span data-noi18n><b class="hd">${rgN(r.w)} W</b>${wkg ? ` <i>${rgN(wkg, 1)} W/kg</i>` : r.vor ? ` <i>${r.vj}: ${rgN(r.vor)} W</i>` : ''}</span></div>`
    + (st ? `<div class="rg-g rg-lt-s">${RG_STUFEN.map((s, i) => `<i class="${i <= st.i ? 'rg-x rg-s' + i : 'rg-s-'}"></i>`).join('')}<i class="rg-e rg-lt-m" style="left:calc(${rgR(st.f * 100)}% - 1px)"></i></div><p class="rg-lt-n">${rgT(`Stufe <b>${rgStufeN(st.i)}</b>`, `Level <b>${rgStufeN(st.i)}</b>`)}</p>` : '') + `</div>`;
}
/* Schwelle zu einem Stichtag bekannt: FTP-Eintrag bis dahin oder Plan schon begonnen. Sonst fiele rcFtpAt auf die heutige FTP zurück
   (Rückblick auf ein Jahr mit nur importierten Fahrten zeigte dann heutige Schwelle, Stufe und Alpe-Zeit). */
const rgFtpDa = ds => { const p = S.p || {}; return (p.ftpH || []).some(h => h.d <= ds) || !!(p.start && p.start <= ds); };
/* Zeilen des Jahres: 5 s nur als echter Wert aus dem Leistungsprofil (nie abgeleitet), 1, 5 und 20 min, Schwelle = eingestellte FTP */
function rgBestD(y, from, to){
  const p = S.p || {}, kgOk = p.weight > 0, B = mmBest(from, to), V = mmBest((y - 1) + '-01-01', (y - 1) + '-12-31'), vj = rcRides((y - 1) + '-01-01', (y - 1) + '-12-31').length > 0;
  const R = [[5, 'Sekunden (Sprint)'], [60, 'Minute'], [300, 'Minuten'], [1200, 'Minuten']].map(([t, l]) => { const b = B[mmIx(t)], v = V[mmIx(t)]; if (!b || !(b.w > 0) || (t <= 60 && b.der)) return null;
    return {t, lab:(t < 60 ? t : t / 60) + ' ' + l, kurz:mmSayT(t), w:b.w, d:b.d, /* F89: Gewicht des Bestwerts (Stempel), wie im Leistungsprofil */ kg:kgOk ? mmKgVon(b) : 0, ke:kgOk && b.ke ? 1 : 0, vor:v && v.w > 0 && !(t <= 60 && v.der) ? v.w : 0, vj:y - 1}; }).filter(Boolean);
  const ftp = !p.noPwr && p.ftp > 0 && rgFtpDa(to) ? rcFtpAt(to) : 0, ftpV = ftp && vj && rgFtpDa((y - 1) + '-12-31') ? rcFtpAt((y - 1) + '-12-31') : 0, b20 = R.find(r => r.t === 1200);
  if (ftp > 0) R.push({t:3600, lab:'Schwelle (FTP)', kurz:rgL('an der Schwelle', 'at threshold'), w:ftp, kg:kgOk ? mmKgAt(to) : 0, vor:ftpV, vj:y - 1, ftp:1});
  return {R, ftp, ftpV, /* f0: Schwelle zu Jahresbeginn nur, wenn sie da schon bekannt war (sonst kein „seit Jahresbeginn“) */
    f0:ftp && rgFtpDa(from) ? rcFtpAt(from) : 0, /* alt: nur aus einem 20-Minuten-Bestwert der letzten 90 Tage vor dem Stichtag */
    alt:!!(ftp && b20 && b20.d >= addD(to, -90) && .95 * b20.w > 1.03 * ftp), kgOk, kg:kgOk ? mmKgAt(to) : 0, g:cmpGroup(p), alter:ageAt(p, to)};
}
function rgBestwerte(y, from, to){
  const D = rgBestD(y, from, to), R = D.R, g = D.g; if (!R.length) return '';
  const S5 = R.map(r => r.kg > 0 ? rgStufe(r.w / r.kg, r.t, g) : null), fr = R.find(r => r.ftp), fs = fr && fr.kg > 0 ? rgStufe(fr.w / fr.kg, 3600, g) : null, top = g ? mmBounds(3600, g).top : 0, gain = D.ftp && D.f0 ? D.ftp - D.f0 : 0;
  /* Kopf: Anteil an einem Weltklasse-Wert nur mit Gewicht und Vergleichsgruppe und oberhalb der untersten Stufe; sonst steht der eigene Fortschritt vorn */
  const um = (z, t, vor) => `<p class="hd rg-bw">${vor ? `<span class="rg-bw-t">${vor} </span>` : ''}<span class="rg-um" data-noi18n>${z}</span><span class="rg-bw-t"> ${t}</span></p>`;
  const kopf = fs && g && fs.i > 0 ? um(rgL(`${Math.round(100 * fr.w / fr.kg / top)} %`, `${Math.round(100 * fr.w / fr.kg / top)}%`), rgT(`eines Weltklasse-Werts pro Kilogramm (${rgN(top, 1)} W/kg)`, `of a world-class value per kilogram (${rgN(top, 1)} W/kg)`), rgT('etwa', 'about'))
    : gain > 0 ? um(`+${rgN(gain)} W`, 'Schwellenleistung seit Jahresbeginn') : D.ftp ? um(`${rgN(D.ftp)} W`, 'Schwellenleistung') : um(`${rgN(R[0].w)} W`, rgT(`über ${R[0].kurz}`, `over ${R[0].kurz}`));
  let bi = -1; S5.forEach((s, i) => { if (s && (bi < 0 || s.f > S5[bi].f)) bi = i; }); const mitV = R.filter(r => r.vor > 0), alle = mitV.length >= 2 && mitV.length === R.length && mitV.every(r => r.w > r.vor), vorn = S5.filter(Boolean).length >= 2 && bi >= 0;
  const wo = vorn ? (R[bi].ftp ? rgL('an der Schwelle', 'at threshold') : rgL('über ', 'over ') + R[bi].kurz) : '';
  const satz = vorn ? rgT(`Am weitesten vorn bist du ${wo}${alle ? `; alle Werte liegen über ${y - 1}` : ''}.`, `You are furthest ahead ${wo}${alle ? `; all values are above ${y - 1}` : ''}.`) : alle ? rgT(`Alle Werte liegen über ${y - 1}.`, `All values are above ${y - 1}.`) : '';
  /* Fußnoten, höchstens drei Absätze: Quelle (mit Altershinweis in derselben Zeile), geschätztes Gewicht (F89), kurze Bestwerte, FTP
     womöglich veraltet. F89: Die Fußnote zum geschätzten Gewicht fällt nie weg (sonst stünde geschätztes W/kg ohne Kennzeichnung); stehen
     sonst schon drei, weicht der Hinweis zu den kurzen Bestwerten (der Hinweis auf eine veraltete FTP ist der wichtigere). F88: Der allgemeine Gewichtshinweis hat die niedrigste Priorität. */
  const kgFn = mmKgFn(R), kurz = R.some(r => r.t <= 60), wer = g === 'm' ? ['Männer', 'men'] : g === 'f' ? ['Frauen', 'women'] : ['Erwachsene allgemein', 'adults in general'], schwer = D.kgOk && R.some(r => r.kg > 0) && D.kg >= (RG_SCHWER[g] || RG_SCHWER.m);
  const hin = [D.kgOk ? rgT(`Stufen für ${wer[0]} nach der Erfahrungstabelle von Allen, Coggan und McGregor${kurz ? '; Sprint und 1 Minute an Fahrdaten von Fahrern mit Wattmesser angepasst' : ''}.`, `Levels for ${wer[1]} from the experience-based table by Allen, Coggan and McGregor${kurz ? '; sprint and 1 minute adjusted to ride data from riders with power meters' : ''}.`)
      + (D.alter >= 40 ? ' Die Skala kennt kein Alter. Spitzenwerte sinken auch bei Trainierten um etwa 5 bis 10 % pro Jahrzehnt.' : '') : 'Mit deinem Gewicht ordnet die App deine Werte in Stufen ein (Einstellungen → Gewicht und FTP).',
    kgFn ? rgT(kgFn, kgFn) : '',
    kurz && D.kgOk && !(kgFn && D.alt) ? 'Kurze Bestwerte stammen meist nicht aus Vollgas-Versuchen. Mit einem gezielten Sprint oder einer Minute am Limit liegst du oft höher.' : '',
    D.alt ? 'FTP womöglich veraltet: Dein bester 20-Minuten-Wert spricht für eine höhere Schwelle.' : ''].filter(Boolean).slice(0, 3);
  if (schwer && hin.length < 3) hin.push('Watt pro Kilogramm zählt am Berg. In der Ebene und im Sprint zählen eher die Watt selbst.');
  return rgDk('Deine Bestwerte im Vergleich', kopf + (D.kgOk ? rgStufenKopf() : '') + R.map(r => rgLeiter(r, g)).join('') + (satz ? `<p class="mt-4 text-sm rg-sub">${satz}</p>` : '') + hin.map(t => `<p class="rg-fn2">${t}</p>`).join(''));
}

/* ---------- Alpe d’Huez: gerechnete Zeit aus Schwellenleistung und Gewicht ---------- */
/* Sekunden für den Anstieg. P = k × FTP: bis 60 min die volle Schwellenleistung, linear auf 90 % bei 120 min (vier Durchläufe) */
function rgBergSek(ftp, kg){
  const A = RG_ANSTIEG, th = Math.asin(A.H / A.L), m = kg + A.rad, zeit = k => { const P = k * ftp * A.eta; let lo = .1, hi = 15;
    for (let i = 0; i < 40; i++) { const v = (lo + hi) / 2; if (m * 9.81 * (Math.sin(th) + A.crr * Math.cos(th)) * v + .5 * A.rho * A.cda * v ** 3 > P) hi = v; else lo = v; } return A.L / lo; };
  let t = zeit(1); for (let i = 0; i < 4; i++) { const mi = t / 60; t = zeit(mi <= 60 ? 1 : mi >= 120 ? .9 : 1 - .1 * (mi - 60) / 60); } return t;
}
/* Zeiten einheitlich als Std.:Min. (0:39, 1:03, 1:50); „etwa“ steht im Satz darunter */
const rgMinTxt = mi => mi > 120 ? rgL('über 2:00', 'over 2:00') : `${Math.floor(mi / 60)}:${String(Math.round(mi) % 60).padStart(2, '0')}`;
function rgBergzeit(y, to){
  const p = S.p || {}, A = RG_ANSTIEG, g = cmpGroup(p); if (!(p.weight > 0) || p.noPwr || !(p.ftp > 0)) return '';
  if (!rgFtpDa(to)) return ''; const ftp = rcFtpAt(to), kg = mmKgAt(to); if (!(ftp > 0) || !(kg > 0)) return ''; const mi = Math.round(rgBergSek(ftp, kg) / 60), vE = (y - 1) + '-12-31';
  const mv = rcRides((y - 1) + '-01-01', vE).length && rgFtpDa(vE) ? Math.round(rgBergSek(rcFtpAt(vE), mmKgAt(vE)) / 60) : 0;
  const un = g === 'm' ? Math.round(rgBergSek(CMP_REF.untr.m * A.untrKg, A.untrKg) / 60) : 121, ref = g === 'f' ? A.wkF : A.spitze / 60;
  const Z = [[g === 'f' ? rgL('Weltklasse Frauen, gerechnet', 'World-class women, calculated') : rgL(`Tour-Spitze ${A.jahr}`, `Tour leaders ${A.jahr}`), rgMinTxt(Math.floor(ref)), ref],
    [rgL(`Du ${y}`, `You ${y}`), rgMinTxt(mi), mi, 1], mv ? [rgL(`Du ${y - 1}`, `You ${y - 1}`), rgMinTxt(mv), mv] : null, [rgL('Untrainiert, gerechnet', 'Untrained, calculated'), rgMinTxt(un), un]].filter(Boolean), mx = Math.max(...Z.map(z => Math.min(121, z[2])));
  const zeilen = `<div class="rg-rn" data-noi18n>${Z.map(z => `<div class="${z[3] ? 'rg-rn-i' : ''}"><span>${z[0]}</span><div class="rg-g rg-rn-b"><i class="rg-x" style="width:${rgR(100 * Math.min(121, z[2]) / mx)}%"></i></div><b>${z[1]}</b></div>`).join('')}</div>`;
  const d = Math.round(mi - ref), satz = mi > 120 ? '' : mv && mv > mi && mv <= 120 ? rgT(`Gegenüber ${y - 1} wärst du etwa ${mv - mi} Min. schneller oben.`, `Compared with ${y - 1} you would be about ${mv - mi} min faster to the top.`)
    : d > 0 ? (g === 'f' ? rgT(`Eine Weltklasse-Fahrerin wäre etwa ${d} Min. vor dir oben.`, `A world-class woman would reach the top about ${d} min ahead of you.`) : rgT(`Die Tour-Spitze ${A.jahr} war etwa ${d} Min. schneller oben.`, `The Tour leaders of ${A.jahr} reached the top about ${d} min faster.`)) : '';
  const gr = rgGross(rgT(rgMinTxt(mi), rgMinTxt(mi)), rgT('Std.', 'h'), 'rg-um');
  return rgDk(g === 'f' ? 'Alpe d’Huez: du und die Weltklasse' : 'Alpe d’Huez: du und die Tour-Spitze', `<p class="rg-kl2">${rgT(`${rgN(A.L / 1000, 1)} km, ${rgN(A.H)} Höhenmeter, mit deiner Schwellenleistung gerechnet, Zeiten in Std.:Min.`, `${rgN(A.L / 1000, 1)} km, ${rgN(A.H)} m of climbing, calculated from your threshold power, times in h:min`)}</p><div class="mt-3">${gr}</div>${zeilen}`
    + (satz ? `<p class="mt-4 text-sm rg-sub">${satz}</p>` : '') + `<p class="rg-fn2">Geschätzt aus deiner Schwellenleistung und deinem Gewicht, mit 9 kg Rad und Ausrüstung, ohne Wind.</p>`);
}

/* ---------- Monat für Monat: feine Balken mit einer Marke je Monat ---------- */
function rgMonate(y, to, M, K){
  const bis = +to.slice(5, 7), L = M.filter(m => m.i < bis), mx = Math.max(1, ...L.map(m => m.sec)), bm = L.reduce((a, b) => b.sec > a.sec ? b : a, L[0]); if (!bm || !bm.sec) return '';
  const zeile = m => { const a = rcMonFrom(m.mk), b = rcMonTo(m.mk), ev = rcEvents(a, b).filter(e => e.date <= to)[0], kr = (K || []).some(d => d >= a && d <= b), pr = rcPrs(a, b)[0], f0 = rcFtpAt(addD(a, -1)), f1v = rcFtpAt(b < to ? b : to);
    const tag = ev ? ['rg-mk-g', esc(ev.name)] : kr ? ['rg-mk-r', rgL('Krankheitspause', 'Sick break')] : pr ? ['rg-mk-g', rgL('Rekord ', 'Record ') + esc(pr.l)] : f0 && f1v && f0 !== f1v && !(S.p || {}).noPwr ? ['rg-mk-b', `FTP ${f1v} W`] : null;
    return `<span class="rg-mu">${rgMonN(m.i).slice(0, 3)}</span><div><i class="rg-x ${m === bm ? 'rg-bg' : 'rg-bt'}" style="width:${Math.round(130 * m.sec / mx)}px"></i><span>${m.sec ? Math.round(m.sec / 3600) + ' ' + rgStd() : '–'}</span>${tag ? `<span class="rg-mk ${tag[0]}">${tag[1]}</span>` : ''}</div>`; };
  return rgAbs('Monat für Monat', `<div class="rg-g rg-mo" data-noi18n>${L.map(zeile).join('')}</div>` + rgSatz(rgT(`Dein stärkster Monat war der <b>${rgMonN(bm.i)}</b> mit ${rcH(bm.sec)} Std.`, `Your strongest month was <b>${rgMonN(bm.i)}</b> with ${rcH(bm.sec)} h.`)));
}

/* ---------- Das steckt dahinter: Alltagsvergleiche, nur was die Daten hergeben ---------- */
function rgAlltag(rides, s){
  /* Kachel: Zahl groß, Wort kleiner in derselben Zeile (bricht bei 375 pt nicht um); Zeichenreihen: Quadrate (Tage) und Dreiecke (Pizzen) */
  const T = [], A = RG_ALLTAG, kachel = (z, w, t, extra) => T.push(`<div class="rg-al"><p class="hd font-semibold rg-al-z" data-noi18n><b>${z}</b>${w ? ` <span>${w}</span>` : ''}</p><p class="text-xs rg-mu">${t}</p>${extra || ''}</div>`);
  const q = (n, an) => `<div class="rg-g rg-qd">${Array.from({length:n}, (_, i) => `<i class="${i < an ? 'rg-e rg-q1' : 'rg-q0'}"></i>`).join('')}</div>`;
  const tri = n => `<div class="rg-g rg-qd">${'<i class="rg-e rg-q3"></i>'.repeat(n)}</div>`;
  const tage = s.sec / 86400, at = Math.round(s.sec / 28800);
  if (tage >= 1) kachel(rgN(tage, 1), rgL('Tage', 'days'), rgT(`am Stück im Sattel (${rcH(s.sec).split(':')[0]} Std.)`, `in the saddle non-stop (${rcH(s.sec).split(':')[0]} h)`), q(Math.min(40, Math.ceil(tage)), Math.round(tage)));
  if (at >= 2) kachel(rgN(at), rgL('Arbeitstage', 'working days'), 'zu je 8 Stunden');
  /* Arbeit am Pedal: nur Fahrten mit Watt; unter 80 % der Fahrzeit mit Zusatz */
  const mw = rides.filter(a => a.np > 0 && a.sec > 0), kj = mw.reduce((v, a) => v + a.np * a.sec * A.np / 1000, 0), teil = mw.reduce((v, a) => v + a.sec, 0) < .8 * s.sec, zus = teil ? rgL(', in deinen Fahrten mit Wattmesser', ', in your rides with a power meter') : '';
  if (kj >= 360) { const kwh = kj / 3600, st = A.strom.find(x => kwh / x[0] >= 10) || A.strom[A.strom.length - 1], kw = rgN(rg2(kwh), kwh < 10 ? 1 : 0);
    kachel(rgN(rg2(kwh / st[0])), rgL(st[1], st[2]), rgT(`etwa, gerechnet aus deiner Arbeit am Pedal (${kw} kWh)${zus}`, `roughly, calculated from your work at the pedals (${kw} kWh)${zus}`));
    /* Pizzen: höchstens 24 Zeichen, ein Zeichen steht für eine runde Anzahl */
    const pz = rg2(kj / A.pizza); if (pz >= 2) { const je = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(k => pz / k <= 24) || 5000, zz = je > 1 ? rgL(`, 1 Zeichen = ${rgN(je)}`, `, 1 symbol = ${rgN(je)}`) : '';
      kachel(rgN(pz), rgL('Pizzen', 'pizzas'), rgT(`Energie von etwa ${rgN(pz)} Pizzen Margherita (${rgN(rg2(kj))} kcal)${zus}${zz}`, `the energy of about ${rgN(pz)} margherita pizzas (${rgN(rg2(kj))} kcal)${zus}${zz}`), tri(Math.max(1, Math.round(pz / je)))); } }
  /* Kurbelumdrehungen: Trittfrequenz × Minuten, nur Fahrten mit Trittfrequenz */
  const mc = rides.filter(a => a.cad > 0 && a.sec > 0), um = mc.reduce((v, a) => v + a.cad * a.sec / 60, 0);
  if (um >= 1000) kachel(um >= 1e6 ? rgN(um / 1e6, 1) : rgN(rg2(um)), um >= 1e6 ? rgL('Mio.', 'million') : '', rgT(`Kurbelumdrehungen${mc.reduce((v, a) => v + a.sec, 0) < .8 * s.sec ? ', in deinen Fahrten mit Trittfrequenz' : ''}`, `pedal revolutions${mc.reduce((v, a) => v + a.sec, 0) < .8 * s.sec ? ', in your rides with cadence' : ''}`));
  /* ungerade Anzahl: die letzte Kachel steht flach über beide Spalten (keine verwaiste halbe Kachel); die Paare darüber sind gleich hoch */
  const ung = T.length % 2 === 1 ? T.pop().replace('class="rg-al"', 'class="rg-al rg-al-w"') : '';
  return T.length || ung ? rgAbs('Das steckt dahinter', (T.length ? `<div class="rg-al-g">${T.join('')}</div>` : '') + ung) : '';
}

/* ---------- Monat: Kalenderblatt mit Stunden je Tag ---------- */
function rgKalender(mk, to, rides, zusatz){
  const from = rcMonFrom(mk), n = +rcMonTo(mk).slice(8, 10), sec = {}; rides.forEach(a => { sec[a.d] = (sec[a.d] || 0) + a.sec; }); const mx = Math.max(1, ...Object.values(sec)), lg = [...rides].sort((a, b) => b.sec - a.sec)[0];
  const leer = (new Date(from + 'T12:00:00').getDay() + 6) % 7, wd = rgEn() ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const tag = i => { const d = mk + '-' + String(i).padStart(2, '0'), v = sec[d] || 0, k = v ? (v / mx > .75 ? 4 : v / mx > .5 ? 3 : v / mx > .25 ? 2 : 1) : 0;
    return `<div class="${v ? 'rg-k rg-k' + k : d > to ? 'rg-kz' : ''}${lg && lg.d === d ? ' rg-kx' : ''}"><b>${i}</b>${v ? `<span>${rgN(v / 3600, 1)} h</span>` : ''}</div>`; };
  const satz = lg ? rgT(`Deine größte Fahrt: <b>${rcH(lg.sec)} Std.</b> am ${rgTag(lg.d)}.`, `Your biggest ride: <b>${rcH(lg.sec)} h</b> on ${rgTag(lg.d)}.`) : '';
  return rgAbs('Tag für Tag', `<div class="rg-g rg-kal" data-noi18n>${wd.map(t => `<span>${t}</span>`).join('')}${'<span></span>'.repeat(leer)}${Array.from({length:n}, (_, i) => tag(i + 1)).join('')}</div>` + rgSatz(satz) + (zusatz ? `<p class="mt-2 text-sm">${zusatz}</p>` : ''));
}
/* ---------- Monat: Abschnitte gegen den Vormonat (Umriss) ---------- */
function rgWochenVgl(mk, to, rides, vorR){
  const n = +rcMonTo(mk).slice(8, 10), G = [[1, 7], [8, 14], [15, 21], [22, 28], [29, n]].filter(g => g[0] <= n), tag = a => +a.d.slice(8, 10), std = (R, g) => R.filter(a => tag(a) >= g[0] && tag(a) <= g[1]).reduce((v, a) => v + a.sec, 0) / 3600;
  const C = G.map(g => std(rides, g)), V = G.map(g => std(vorR, g)), mx = Math.max(1, ...C, ...V), sc = 62 / mx, B = 86, w = 320 / G.length, hatV = V.some(v => v > 0), bi = C.indexOf(Math.max(...C)), heute = +to.slice(8, 10);
  let s = '', mehr = 0, fertig = 0; G.forEach((g, i) => { const x = i * w + w / 2, c = C[i], v = V[i]; if (g[1] <= heute || to === rcMonTo(mk)) { fertig++; if (c > v) mehr++; }
    s += (hatV && v > 0 ? `<rect class="rg-y rg-ol" x="${rgR(x - 15)}" y="${rgR(B - v * sc)}" width="12" height="${rgR(v * sc)}"/>` : '') + (c > 0 ? `<rect class="rg-y ${i === bi ? 'rg-fg' : 'rg-ft'}" x="${rgR(x + 3)}" y="${rgR(B - c * sc)}" width="12" height="${rgR(c * sc)}"/><text class="rg-ti rg-fw rg-t10" x="${rgR(x + 9)}" y="${rgR(B - c * sc - 4)}" text-anchor="middle">${rgN(c, 1)}</text>` : '')
      + `<text x="${rgR(x)}" y="${B + 13}" text-anchor="middle">${rgEn() ? `${g[0]}–${g[1]}` : `${g[0]}.–${g[1]}.`}</text>`; });
  s += `<line class="rg-ax" x1="4" x2="316" y1="${B}" y2="${B}"/>`; const vm = rgMonN(+rcPrevMon(mk).slice(5, 7) - 1);
  const satz = !hatV || fertig < 1 ? 'Deine Stunden je Abschnitt des Monats.' : mehr === fertig && fertig >= 2 ? rgT(`In jedem Abschnitt warst du länger unterwegs als im ${vm} (Umriss).`, `In every stretch you rode longer than in ${vm} (outline).`)
    : rgT(`In ${mehr} von ${fertig} Abschnitten warst du länger unterwegs als im ${vm} (Umriss).`, `In ${mehr} of ${fertig} stretches you rode longer than in ${vm} (outline).`);
  return rgAbs('Woche für Woche', rgSvg(B + 16, s, rgL('Stunden je Abschnitt des Monats: ', 'Hours per stretch of the month: ') + C.map(c => rgN(c, 1)).join('; ')) + rgSatz(satz));
}
/* ---------- Monat: Bestwert mit Skala (nur wenn es im Monat eine neue Bestleistung gab) ---------- */
function rgBestMonat(from, to){
  const P = rcPrs(from, to).filter(q => q.w > 0); if (!P.length) return ''; const q = P.reduce((a, b) => (b.was > 0 ? b.w / b.was : 1) > (a.was > 0 ? a.w / a.was : 1) ? b : a), m = /^m(m?)(\d+)$/.exec(String(q.k || '')); if (!m) return '';
  const t = m[1] ? +m[2] : +m[2] * 60, p = S.p || {}, kt = p.weight > 0 ? mmKgTag({kg:q.kg, ke:q.ke, day:q.day}) : {kg:0, ke:0} /* F89 */, kg = kt.kg, kgFn = mmKgFn([kt]), g = cmpGroup(p), st = kg ? rgStufe(q.w / kg, t, g) : null, zeit = mmSayT(t);
  return rgDk('Dein Bestwert des Monats', `<p class="rg-kl2">${rgT(`${zeit} am ${rgTag(q.day)}`, `${zeit} on ${rgTag(q.day)}`)}</p><div class="mt-2">${rgGross(rgT(rgN(q.w), rgN(q.w)), rgT('W', 'W'), 'rg-um')}</div>` + (st ? rgStufenKopf(st.i === 0) : '') + rgLeiter({lab:rgT(zeit, zeit), w:q.w, kg, t}, g)
    + (q.was > 0 && q.w > q.was ? `<p class="mt-4 text-sm rg-sub">${rgT(`${rgN(q.w - q.was)} W mehr als dein alter Bestwert.`, `${rgN(q.w - q.was)} W more than your previous best.`)}</p>` : '') + (kgFn ? `<p class="rg-fn2">${rgT(kgFn, kgFn)}</p>` : ''));
}
/* „Wusstest du schon?“ und Neuigkeiten: zum Jahresrückblick, Fokus auf dem Kopf */
function rgDyk(){ rcArchSync(); const J = [...new Set((S.arch || []).map(a => +a.d.slice(0, 4)))].sort(), y = +iso(0).slice(0, 4); rcSel.y = J.includes(y) || !J.length ? y : J[J.length - 1]; navGo('state'); goPg('rc'); goPg('rc-y'); dykFocus('fx-rgk'); }
