/* ---------- F77: Seite „Ermüdungsresistenz“ nachvollziehbar ----------
   Fachregeln: f77-fachregeln (Trainingswissenschaftler, 23.12.2026), ergänzt f75-fachregeln. Erst die Rechnung, dann die Seite.
   Maßgeblich sind immer die gespeicherten Werte (m5, m5L, kj, kjkg) aus durab() (19). Die Kurve wird aus den 20-s-Feldern der Strecke (27b) genähert, liefert nur die Lage auf der
   Achse „Arbeit“ und erscheint nur, wenn sie zu den gespeicherten Werten passt. Aufklappen, Zeilen und Knöpfe wie auf der Seite „Effizienz und Entkopplung“ (19a). */
const ER_TAGE = 42, ER_FENSTER = 300;
/* Grenze einer Fahrt in kJ: 15 kJ je kg mit dem Gewicht beim Einlesen (r.kj / r.kjkg). Weicht es höchstens 0,5 % vom heutigen ab (Rundung von kjkg), gilt das heutige */
function erKg(r){
  const kg = (S.p && S.p.weight) || 75, k = r && r.kj > 0 && r.kjkg > 0 ? r.kj / r.kjkg : 0;
  return !(k > 0) || Math.abs(k / kg - 1) <= .005 ? kg : Math.round(k * 2) / 2;
}
/* Kurve einer Fahrt, rein rechnerisch: je 20-s-Feld der Schnitt der nächsten 5 Min. Fahrzeit (w) über der bis dahin geleisteten Arbeit in kJ (x). Leere Felder sind Pausen und fallen weg,
   Felder an einer Pause zählen halb (beidseits: ein Viertel), das letzte anteilig (wie ekHaelften). best: höchster Punkt ab grenze (kJ am Fensteranfang, wie m5L in perfExt).
   Rückgabe null, wenn der höchste Wert mehr als 5 % neben soll liegt oder die Arbeit mehr als 3 % neben r.kj; NaN fällt durch. h: Puls im besten Fenster, nur bei mindestens 80 % Abdeckung */
function erKurve(rec, r, soll, grenze){
  const w = rec && rec.pw && rec.pw.p, b = (rec && rec.pw && rec.pw.b) || 20; if (!w || !w.length || !(soll > 0) || !(r.kj > 0)) return null;
  const n = w.length, T = rec.n && rec.t ? trkDecA(rec.t) : null, ende = T ? T[T.length - 1] : 0, F = []; let z = 0, E = 0, luecke = false;
  for (let j = 0; j < n; j++) { if (w[j] == null) { luecke = true; continue; }
    let g = b * (j && w[j - 1] == null ? .5 : 1) * (j < n - 1 && w[j + 1] == null ? .5 : 1);
    if (j === n - 1) { const a = j * b; if (T) { if (ende > a && ende < a + b) g *= (ende - a) / b; } else if (!luecke && r.sec > z && r.sec < z + b) g = r.sec - z; } /* ohne Distanz (Rolle): Rest aus der Fahrzeit */
    F.push({j, z, d:g, w:w[j], x:E}); z += g; E += w[j] * g / 1000; }
  if (!(Math.abs(E / r.kj - 1) <= .03 + 1e-9)) return null;
  const P = []; let k = 0;
  for (const f of F) { const e = f.z + ER_FENSTER; if (e > z + 1e-6) break; while (k < F.length - 1 && F[k].z + F[k].d < e) k++; P.push({x:f.x, w:(F[k].x + F[k].w * (e - F[k].z) / 1000 - f.x) * 1000 / ER_FENSTER, z:f.z}); }
  let best = null; P.forEach(p => { if (p.x >= grenze - 1e-9 && (!best || p.w > best.w)) best = p; });
  if (!best || !(Math.abs(best.w / soll - 1) <= .05 + 1e-9)) return null;
  return {P, E, best, h:T && rec.h ? erPuls(F, T, rec.h, b, best.z) : null};
}
/* Puls im Fenster ab Fahrzeit von: Streckenabschnitte (H mit Endzeiten T) nach Zeit auf die Felder verteilt */
function erPuls(F, T, H, b, von){
  let s = 0, c = 0, k = 0;
  for (const f of F) { const d = Math.min(von + ER_FENSTER, f.z + f.d) - Math.max(von, f.z); if (!(d > 0)) continue;
    const a = f.j * b, e = a + b; let hs = 0, hn = 0; while (k < T.length && T[k] <= a) k++;
    for (let i = k; i < T.length; i++) { const v = i ? T[i - 1] : 0; if (v >= e) break; const q = Math.min(e, T[i]) - Math.max(a, v); if (q > 0 && H[i] != null) { hs += H[i] * q; hn += q; } }
    if (hn > 0) { const g = d * Math.min(1, hn / (Math.min(e, T[T.length - 1]) - a)); s += hs / hn * g; c += g; } }
  return c >= .8 * ER_FENSTER && isFinite(s / c) ? s / c : null;
}
const ER_MERK = new WeakMap(); /* je Spur und Frage einmal rechnen; nachgeladene Spur = neues Objekt = neue Rechnung */
/* st: ok (k = Kurve) | laden | offen (nicht geholt) | ohne (keine Spur) | reicht (passt nicht zu den gespeicherten Werten). laden: Strecke holen, wenn sie noch nicht da ist (render folgt, trkGet) */
function erSpur(r, soll, grenze, laden){
  const rec = laden || r.id in trkC ? trkGet(r.id) : 0; if (rec === undefined) return {st:'laden'}; if (rec === 0) return {st:'offen'}; if (!rec) return {st:'ohne'};
  const q = [r.sec, r.kj, soll, grenze].join('|'); let m = ER_MERK.get(rec); if (!m) ER_MERK.set(rec, m = {});
  if (!(q in m)) { m[q] = null; try { m[q] = erKurve(rec, r, soll, grenze); } catch (e) { elog(e); } }
  return m[q] ? {st:'ok', k:m[q]} : {st:'reicht'};
}
/* Lange Fahrten, höchster Wert zuerst. Bei Gleichstand steht die von durab() gewählte (ältere) oben: sort ist stabil, perfRides liefert die älteste zuerst */
const erListe = () => perfRides(ER_TAGE).filter(r => r.m5L > 0).sort((a, b) => b.m5L - a.m5L);
/* Fahrt mit dem Bestwert, bei Gleichstand die jüngste */
const erFrisch = d => perfRides(ER_TAGE).filter(r => r.m5 === d.fresh).pop() || null;
/* Gibt es eine lange Fahrt? Für den Hinweis (28), ohne Auswertung */
const erGibt = () => [...(S.man || []), ...(S.hist || [])].some(r => r && r.day && r.m5L > 0 && daysAgo(r.day) <= ER_TAGE);

/* ---------- Grafik ---------- */
const erW = v => `${Math.round(v)} W`, erKj = v => hgZahl(Math.round(v), 0), erAb = v => wkL(`ab ${erKj(v)} kJ`, `from ${erKj(v)} kJ`), erDrunter = v => wkL(`${v} W darunter`, `${v} W below`), erBestT = q => wkL(`Bestwert ${erW(q.best)}`, `Best ${erW(q.best)}`);
const ER_BT = ekAk('e', 'er-t', 350, 450), erF = v => (+v).toFixed(1);
/* q: {w bester Wert ab der Grenze, best Bestwert (0 = keiner zum Vergleich), gr Grenze in kJ, H Höhe, id} */
const erSr = q => wkL(`Beste 5 Minuten ${erAb(q.gr)}: ${erW(q.w)}`, `Best 5 minutes ${erAb(q.gr)}: ${erW(q.w)}`) + (q.best ? wkL(`, Bestwert ${erW(q.best)}, ${erDrunter(q.best - q.w)}.`, `, best ${erW(q.best)}, ${erDrunter(q.best - q.w)}.`) : '.');
/* an: Aufbau (ekAnim), Kennung je Darstellung verschieden: er-g- Kurve, er-b- Balken, er-l- Balken beim Laden (ohne Aufbau). So läuft die Kurve auch nach dem Laden */
const erHuelle = (q, s, an) => `<div class="er-g${an.c}"${an.a}>${ekSvg(q.H, s, erSr(q))}</div>`;
/* Verlauf: Watt ab 0 über der Arbeit. Über der Zeichenfläche zwei Zeilen: ganz oben die Grenze, darunter der Bestwert; darunter die Achse mit eigener Titelzeile. So trifft keine feste
   Beschriftung auf eine andere; die Werte am Punkt setzt erOrte */
function erGraf(q, k){
  const yb = q.H - 34, y0 = 40, top = Math.max(q.best, q.w, ...k.P.map(p => p.w)), X = v => 30 + v / k.E * 279, Y = v => yb - Math.max(0, v) / top * (yb - y0), st = [50, 100, 200, 500].find(s => top / s <= 4.5) || 1000, sx = [50, 100, 200, 250, 500, 1000, 2000, 5000].find(s => k.E / s <= 5.5) || 10000;
  const bx = X(q.gr), px = X(k.best.x), py = Y(q.w), yf = Y(q.best), d = k.P.map((p, i) => `${i ? 'L' : 'M'}${erF(X(p.x))} ${erF(Y(p.w))}`).join(''), gid = 'er-f-' + q.id;
  let s = `<defs><linearGradient id="${esc(gid)}" x1="0" y1="0" x2="0" y2="1"><stop class="er-s1" offset="0"/><stop class="er-s2" offset="1"/></linearGradient></defs><rect ${ekAk('e', 'er-be', 500, 900)} x="${erF(bx)}" y="4" width="${erF(309 - bx)}" height="${yb - 4}"/>`;
  for (let v = st; v <= top; v += st) s += `<path class="ek-li" d="M30 ${erF(Y(v))}H309"/>` + ekT(24, Y(v) + 4, v, EK_R);
  s += ekT(24, yb + 4, '0', EK_R) + ekT(0, 14, wkL('Watt', 'Watts'));
  for (let v = 0; v <= k.E; v += sx) { const x = X(v); s += `<path class="er-ti" d="M${erF(x)} ${yb}v4"/>` + ekT(x > 296 ? 311 : x, yb + 16, erKj(v), x > 296 ? EK_R : EK_MI); }
  s += `<path class="er-fl ek-ae" style="fill:url(#${esc(gid)});--d:1300ms;--l:700ms" d="${d}V${yb}H${erF(X(k.P[0].x))}Z"/><path ${ekAk('e', 'er-gr', 500, 900)} d="M${erF(bx)} 4V${yb}"/><path class="er-ax" d="M30 ${yb}H309"/>`
    + (bx + 92 <= 309 ? ekT(bx + 5, 14, erAb(q.gr), ekAk('e', 'er-ab', 500, 900)) : ekT(bx - 5, 14, erAb(q.gr), ekAk('e', 'er-ab', 500, 900) + ' ' + EK_R))
    + (q.best ? `<path ${ekAk('z', 'er-bw', 0, 600)} d="M30 ${erF(yf)}H309"/>` + (bx >= 140 ? ekT(30, yf - 6, erBestT(q), ER_BT) : ekT(309, yf - 6, erBestT(q), ER_BT + ' ' + EK_R)) : '')
    + `<path ${ekAk('z', 'er-ku', 300, 1100)} d="${d}"/>`;
  const o = erOrte(q, {bx, px, py, yf, K:k.P.map(p => [X(p.x), Y(p.w)])}), t = (p, txt, c) => ekT(p.x, p.y, txt, ekAk('e', c, 1800, 400) + (p.a ? ` text-anchor="${p.a}"` : ''));
  s += `${q.best ? `<path ${ekAk('z', 'er-kl', 1550, 350)} d="M${erF(px)} ${erF(yf)}V${erF(py)}"/>${py - yf > 12 ? `<path ${ekAk('e', 'er-kl', 1550, 200)} d="M${erF(px - 4)} ${erF(yf)}h8"/>` : ''}` + t(o.d, erDrunter(q.best - q.w), 'er-t er-d') : ''}<rect ${ekAk('e', 'er-p', 1350, 300)} x="${erF(px - 4)}" y="${erF(py - 4)}" width="8" height="8"/>${t(o.w, erW(q.w), 'er-t er-w')}` + ekT(309, q.H - 3, wkL('Arbeit seit dem Start (kJ)', 'Work since the start (kJ)'), EK_R);
  return erHuelle(q, s, ekAnim('er-g-' + q.id, 2200));
}
/* Orte für die Wattzahl (w) und den Abstand (d): Stellen der Reihe nach durchprobieren, die erste nehmen, deren Textfeld weder Kurve noch Grenzlinie, Bestwert-Linie, Klammer oder den anderen Text
   trifft. K: Kurve in Bildpunkten. Textbreiten geschätzt (15 pt fett bzw. 12 pt). Rückgabe je {x, y, a Ausrichtung} */
function erOrte(q, {bx, px, py, yf, K}){
  const feld = (p, w, h) => { const l = p.a === 'end' ? p.x - w : p.a === 'middle' ? p.x - w / 2 : p.x; return [l, p.y - h, l + w, p.y + 2]; }, quer = (r, x) => x > r[0] - 2 && x < r[2] + 2;
  const frei = (r, T = []) => r[0] >= 30 && r[2] <= 310 && !quer(r, bx) && !(q.best && (quer(r, px) || (yf > r[1] - 3.5 && yf < r[3] + 1.5))) && !T.some(t => r[0] < t[2] + 3 && r[2] > t[0] - 3 && r[1] < t[3] + 3 && r[3] > t[1] - 3)
    && !K.some(([x2, y2], i) => { if (!i) return false; const [x1, y1] = K[i - 1], a = Math.max(x1, r[0] - 2), b = Math.min(x2, r[2] + 2); if (a > b) return false; const y = x => x2 > x1 ? y1 + (y2 - y1) * (x - x1) / (x2 - x1) : y2, A = y(a), B = y(b); return Math.max(A, B) > r[1] - 2 && Math.min(A, B) < r[3] + 2; });
  const re = {x:px + 7}, li = {x:px - 8, a:'end'}, vor = {x:bx - 5, a:'end'}, rand = {x:309, a:'end'}, suche = (X, Y, w, h, T) => { for (const y of Y) for (const x of X) { const p = {...x, y}; if (frei(feld(p, w, h), T)) return p; } return null; };
  const w1 = erW(q.w).length * 9.4, h = py - yf;
  if (!q.best) return {w:suche([{x:px, a:'middle'}, {x:bx + 5}, {x:309, a:'end'}, vor], [py - 10], w1, 11) || {x:Math.min(284, px), y:py - 10, a:'middle'}};
  const Y1 = [...(h >= 19 ? [py - 5] : []), ...[5, 9, 13, 17, 21, 25, 30, 35, 40, 45].map(v => py + v)], ok = px + 7 + 46 <= 309;
  const w = suche(ok ? [re] : [li], Y1.slice(0, 1), w1, 11) || suche(ok ? [re, li, vor] : [li, vor], Y1, w1, 11) || suche([rand, vor], Array.from({length:30}, (_, i) => py + 13 + i * 4).filter(y => y < q.H - 40), w1, 11) /* unter der Kurve */ || {...(ok ? re : li), y:h >= 19 ? py - 5 : py + 20};
  const w2 = erDrunter(q.best - q.w).length * (hsEn() ? 6.8 : 6.25), wb = erBestT(q).length * (hsEn() ? 7.1 : 6.6), W = [feld(w, w1, 11)], m = yf + h / 2 + 4, Y2 = []; for (let y = yf + 14; y <= py + 3; y += 3) Y2.push(y);
  /* sonst über der Bestwert-Linie, möglichst nah am Punkt, neben „Bestwert …“ (links, wenn die Grenze rechts liegt, sonst rechts) */
  const links = bx >= 140, a1 = bx + 4, a2 = (links ? 309 : 303 - wb) - w2, b1 = links ? 35 + wb : 30, z = a2 >= a1 ? {x:Math.min(a2, Math.max(a1, px - w2 / 2))} : bx - 4 - w2 >= b1 ? {x:bx - 4, a:'end'} : links ? {x:309, a:'end'} : {x:30};
  return {w, d:suche([re, li, vor], Y2.sort((a, b) => Math.abs(a - m) - Math.abs(b - m)), w2, 10, W) || {...z, y:yf - 6}};
}
/* Ohne passende Kurve und während des Ladens: zwei Balken ab 0 mit gleicher Skala, gleiche Höhe wie die Kurve */
function erBalken(q, laedt){
  const m = (q.H - 190) / 2 + 34, x = q.w / q.best * 309, y2 = m + 72;
  return erHuelle(q, `${ekT(0, m, wkL('Bestwert', 'Best'))}${ekT(309, m, erW(q.best), 'class="er-t er-w" text-anchor="end"')}<rect ${ekAk('x', 'er-b1', 0, 700)} x="0.5" y="${m + 9.5}" width="308" height="25"/>${ekT(0, y2, wkL(`Ab ${erKj(q.gr)} kJ`, `From ${erKj(q.gr)} kJ`))}${ekT(309, y2, erW(q.w), 'class="er-t er-w" text-anchor="end"')}<rect class="er-b0" x="0" y="${y2 + 9}" width="309" height="26"/><rect ${ekAk('x', 'er-b2', 350, 800)} x="0" y="${y2 + 9}" width="${erF(x)}" height="26"/><path ${ekAk('z', 'er-kl', 1150, 450)} d="M${erF(x)} ${y2 + 40}v5H309v-5"/>${ekT(309, y2 + 60, erDrunter(q.best - q.w), ekAk('e', 'er-t er-d', 1500, 400) + ' ' + EK_R)}`, laedt ? {c:'', a:` id="er-l-${esc(q.id)}"`} : ekAnim('er-b-' + q.id, 1900));
}
/* Grafik samt Zeile darunter; die Zeile hält immer zwei Zeilen Platz, damit beim Laden nichts springt. frisch (best 0): kein Vergleich, also keine Balken */
function erBild(q, z){
  if (!q.best && z.st !== 'ok') return z.st === 'laden' ? `<div class="er-leer" style="aspect-ratio:311/${esc(q.H)}"></div><p class="ek-m er-le">Aufzeichnung wird geladen …</p>` : '';
  return z.st === 'ok' ? erGraf(q, z.k) + '<p class="ek-m er-le">Jeder Punkt: Schnitt der nächsten 5 Minuten. Kurve aus der gespeicherten Aufzeichnung genähert.</p>'
    : erBalken(q, z.st === 'laden') + `<p class="ek-m er-le">${z.st === 'laden' ? 'Aufzeichnung wird geladen …' : 'Für diese Fahrt gibt es keine passende Kurve. Der Wert stimmt trotzdem.'}</p>`;
}

/* ---------- Seite ---------- */
/* Puls (3): ungleich streng, ungerundet verglichen; nur hier, ohne Einfluss auf duLage, Kachel und Sicherheit */
function erPulsT(h){
  if (h == null) return ''; const hm = (S.p && S.p.hrMax) || (S.d && S.d.hrMax) || 0, p = hm ? h / hm : 0;
  return `<p class="mt-1 text-sm">${hm ? ekQ(`Puls dabei: ${Math.round(h)}, ${Math.round(p * 100)} % deines Maximalpulses.`, `Heart rate: ${Math.round(h)}, ${Math.round(p * 100)}% of your maximum.`) + ` <span>${p < .8 ? 'Das spricht eher gegen volle Anstrengung.' : p < .88 ? 'Das lässt offen, ob du voll gefahren bist.' : 'Das passt zu hoher Anstrengung. Nach langer Fahrt ist der Puls aber oft ohnehin höher.'}</span>` : ekQ(`Puls dabei: ${Math.round(h)}`, `Heart rate: ${Math.round(h)}`)}</p>`;
}
/* oben: die Fahrt, die den Wert bestimmt; ihre Kurve ist die Hauptgrafik und steht nicht noch einmal in der Zeile */
function erFahrt(r, d, oben, fr, i){
  const ba = fr ? null : ekAnim('er-z-' + r.id, 1200), w = maxEvid(r), gr = 15 * erKg(r), k = 'er-' + r.id;
  return ekZeile(k, `<span class="ek-n" data-noi18n>${esc(r.n || wkL('Fahrt', 'Ride'))}</span><span class="ek-m"><span data-noi18n>${ekD(r.day)} · ${ekStd(r.sec)}</span>${r.in ? ' · <span>drinnen</span>' : ''}${r.tAvg >= 25 ? ` · <span data-noi18n>${Math.round(r.tAvg)} °C</span>` : ''}${oben && !fr ? ' · <b class="er-best">bestimmt den Wert</b>' : ''}</span>${fr ? '' : `<span class="er-ba${ba.c}"${ba.a} aria-hidden="true"><i class="ek-ax" style="width:${esc(Math.min(100, r.m5L / d.fresh * 100).toFixed(1))}%;--d:${i % 5 * 90}ms;--l:700ms"></i></span>`}`, `<b class="ek-w" data-noi18n>${erW(r.m5L)}</b>`, () => {
    const z = erSpur(r, r.m5L, gr, true), lb = lbRides().some(a => a.id === r.id), weg = z.st === 'ohne' ? ekWegArt(r, 'ohne', lb) : '';
    const rat = weg === 'garmin' ? 'Öffnest du die Fahrt im Logbuch, lädt die App die Strecke von Garmin nach. Reicht sie aus, steht danach hier die Kurve.' : weg ? 'Lade die Datei noch einmal hoch, dann kann die App die Kurve zeichnen.' : '';
    return `<div class="ek-i"><p class="text-sm">Hinweis auf volle Anstrengung: <span>${w || 'keiner'}</span></p>${z.st === 'ok' ? erPulsT(z.k.h) : ''}${oben ? (z.st === 'ok' ? '<p class="ek-m mt-1">Die Grafik oben zeigt diese Fahrt.</p>' : '') : erBild({w:r.m5L, best:fr ? 0 : d.fresh, gr, H:170, id:r.id.replace(/[^\w-]/g, '_')}, z)}${rat ? `<p class="mt-1 text-sm">${rat}</p>` : ''}${lb ? `<button class="ek-l" onclick="lbOpenRide('${ja(r.id)}')">Fahrt im Logbuch öffnen ›</button>` : ''}</div>`; });
}
/* Satz zum Wert (5): „voll“ steht vor der Grafik, die übrigen auch; nie eine Note. b: Fahrt mit dem Bestwert */
function erSatz(d, la, b){
  if (la === 'voll') return 'Wahrscheinlich bist du dort nicht voll gefahren. Auf einer ruhigen Fahrt ist das normal und keine Schwäche.';
  if (d.ratio < .88) return 'Auf dieser Fahrt hast du nach langer Arbeit deutlich weniger geschafft. Hitze, wenig Essen und harte Abschnitte davor können dazu beitragen.';
  return (d.ratio >= .95 ? 'Nach langer Arbeit hast du fast so viel geschafft wie in deinen besten 5 Minuten.' : 'Nach langer Arbeit hast du etwas weniger geschafft als in deinen besten 5 Minuten.') + (b && !maxEvid(b) ? ' War dein Bestwert nicht voll gefahren, fällt der Vergleich zu gut aus.' : '');
}
/* Weg zu einem aussagekräftigen Wert; offen, solange der Wert nichts sagt oder fehlt. Kein Knopf, der etwas in den Plan stellt */
function erTipps(offen){
  if (!('ertipp' in ekAuf)) ekAuf.ertipp = offen; const kj = 15 * kgOf(S.p), h = hgZahl(Math.round(kj / 325) / 2, 1);
  return ekZeile('ertipp', '<b>So bekommst du einen aussagekräftigen Wert</b>', '', () => `<div class="ek-i text-sm"><ol class="er-ol"><li>Fahr an einem Tag ausgeruht und gut eingefahren 5 Minuten so stark, wie du sie gleichmäßig durchhältst.</li><li data-noi18n>${wkL(`Fahr an einem anderen Tag nach etwa ${erKj(kj)}\u00a0kJ (rund ${h}\u00a0Std. ruhig) noch einmal 5 Minuten so. Am besten am gleichen Anstieg oder beide Male drinnen.`, `On another day, after about ${erKj(kj)}\u00a0kJ (roughly ${h}\u00a0h easy), do the same 5 minutes again. Ideally on the same climb, or indoors both times.`)}</li><li>Gib danach ehrlich dein Empfinden an. Ab 8 von 10 wertet die App die Fahrt als hart.</li></ol><p class="mt-2">Nur gesund und erholt, statt einer anderen harten Einheit und nicht in der Woche vor einem Event. Iss und trink wie gewohnt.</p></div>`);
}
function erErkl(d){
  const kg = d.best ? erKg(d.best) : kgOf(S.p), g = 15 * kg, gl = Math.abs(g - Math.round(g)) < 1e-6 ? '=' : '≈';
  return ekZeile('erwie', 'Wie wird das berechnet?', '', () => `<div class="ek-i ek-er"><p data-noi18n>15 kJ × ${hgZahl(kg, 1)} kg ${gl} <b>${erKj(g)} kJ</b></p><p>Die App sucht die besten 5 Minuten, die nach 15 kJ je kg Körpergewicht beginnen, und teilt sie durch deinen 5-Minuten-Bestwert der letzten 6 Wochen.</p><p>Die 15 kJ je kg sind ein in Studien üblicher Wert, keine Grenze, ab der jeder müde ist: Nach ruhiger Fahrt ließ die 5-Minuten-Leistung in Studien kaum nach, nach harter stärker (${pLink('Evans et al. 2025', 'evans')}).</p><p>Pausen sind in der Kurve nicht zu sehen, können aber erholen. Drinnen, draußen, Hitze, Essen und verschiedene Wattmesser verändern den Wert.</p><p>95 % und 88 % sind Orientierungswerte der App.</p></div>`)
    + ekZeile('erwarum', 'Warum ist das wichtig?', '', () => `<div class="ek-i ek-er"><p>Ermüdungsresistenz (Durability) gilt neben VO2max, Effizienz und Schwelle als vierte Säule der Ausdauerleistung. Bei langen Rennen entscheidet sie oft, wer vorn bleibt. Die Messmethoden sind noch nicht einheitlich, Ernährung und Hitze haben großen Einfluss (${pLink('Hunter et al. 2025', 'hunter')}).</p></div>`);
}
function erSeite(){
  const d = durab(), la = duLage(d), fr = la === 'frisch', kjA = erKj(15 * kgOf(S.p)), std = hStd(15 * kgOf(S.p) / 650);
  if (!d.best) return `<section class="panel p-4" id="fx-er"><p class="text-sm" data-noi18n>${wkL(`Dafür braucht es lange Fahrten mit Leistungsdaten, in denen du nach etwa ${kjA} kJ Arbeit (15 kJ pro kg, bei dir rund ${std} Std. ruhiges Fahren) noch einmal 5 Minuten hart fährst, z. B. am letzten Anstieg.`, `This needs long rides with power data in which, after about ${kjA} kJ of work (15 kJ per kg, for you around ${std} h of steady riding), you ride hard for 5 minutes once more, e.g. on the last climb.`)}</p><div class="mt-4">${erTipps(true)}${erErkl(d)}</div></section>`;
  const r = d.best, gr = 15 * erKg(r), L = erListe(), n = L.length, b = fr ? null : erFrisch(d), z = erSpur(r, r.m5L, gr, true), pz = Math.round(d.ratio * 100);
  const kopf = fr ? `<p class="text-sm">Zum Vergleich fehlt ein frischer Bestwert: Deine besten 5 Minuten (${r.m5L} W, <span data-noi18n>${esc(r.n)}</span>) stammen selbst aus dem späten Teil einer langen Fahrt.</p><p class="mt-1 text-sm">Sobald du 5 Minuten ausgeruht noch stärker gefahren bist, zeigt die App hier den Vergleich.</p>`
    : `<div class="flex flex-wrap items-center justify-between gap-2"><p class="ek-gr" data-noi18n>${pz}${hsEn() ? '%' : ' %'}</p>${confPill(d.conf)}</div><p class="mt-1 text-sm">${ekQ(`So viel deiner besten 5 Minuten hast du nach ${erKj(d.kj)} kJ noch gefahren: <b class="ek-nw">${r.m5L} von ${d.fresh} W</b>.`, `How much of your best 5 minutes you rode after ${erKj(d.kj)} kJ: <b class="ek-nw">${r.m5L} of ${d.fresh} W</b>.`)}</p><p class="mt-2 text-sm">${erSatz(d, la, b)}</p>`;
  const wo = b ? erSpur(b, b.m5, 0, true) : null, kj0 = wo && wo.st === 'ok' ? Math.round(wo.k.best.x / 10) * 10 : 0;
  const rech = fr ? '' : `<p class="er-re text-sm" data-noi18n>${wkL('Rechnung:', 'Calculation:')} <span class="ek-nw">${r.m5L} ÷ ${d.fresh} = <b>${pz}${hsEn() ? '%' : ' %'}</b></span></p>`;
  const best = b ? `<p class="ek-m mt-1" data-noi18n>${wkL('Dein Bestwert:', 'Your best:')} ${d.fresh} W, ${esc(b.n || wkL('Fahrt', 'Ride'))}, <span class="er-nw">${ekD(b.day)}</span>${kj0 ? `, <span class="er-nw">${wkL(`nach etwa ${erKj(kj0)} kJ`, `after about ${erKj(kj0)} kJ`)}</span>` : ''}</p>` : '';
  return `<section class="panel p-4" id="fx-er">${kopf}${erBild({w:r.m5L, best:fr ? 0 : d.fresh, gr, H:200, id:'haupt'}, z)}${rech}${best}
    <h2 class="ek-h">Lange Fahrten der letzten 6 Wochen</h2>${L.slice(0, ekAuf.eralle ? n : 5).map((q, i) => erFahrt(q, d, !i, fr, i)).join('')}${n > 5 ? `<button class="ek-l" id="ek-eralle" aria-expanded="${!!ekAuf.eralle}" onclick="ekTog('eralle')">${ekAuf.eralle ? 'Weniger anzeigen' : `Alle ${n} anzeigen`}</button>` : ''}
    <p class="ek-m er-ul">Watt: beste 5 Minuten nach der langen Arbeit.${fr ? '' : ` <span class="er-nw" data-noi18n>${wkL(`Balken: 0 bis ${d.fresh} W.`, `Bars: 0 to ${d.fresh} W.`)}</span>`}</p>
    ${erTipps(la === 'voll')}${erErkl(d)}</section>`;
}
/* „Wusstest du schon?“ und Neuigkeiten: zur Seite, Fokus auf der ersten Fahrt */
function erDyk(){ navGo('state'); goPg('sperf'); goPg('pdu'); dykFocus('fx-er', '#fx-er .ek-k'); }
