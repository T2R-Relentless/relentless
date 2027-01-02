/* ---------- F76: Seite „Effizienz und Entkopplung“ nachvollziehbar ----------
   Fachregeln: f76-fachregeln (Trainingswissenschaftler, 23.12.2026), ergänzt f75-fachregeln. Erst die Rechnung, dann die Seite.
   Eine Quelle für beide Werte: ekAlle teilt die Fahrten der letzten 8 Wochen, ekFahrten (Entkopplung) und efTrend (Effizienz, beide 19) rechnen mit denselben L.
   Neue Fahrten speichern Watt und Puls beider Hälften exakt (eh, perfExt), ältere werden aus der Strecke genähert (ekHaelften) und nur gezeigt, wenn das zum gespeicherten Wert passt. */
const EK_TAGE = 56, EK_EIN = 600; /* EK_EIN: die ersten 10 Min. zählen nicht, wie perfExt */
const ekR1 = v => Math.round(v * 10) / 10 + 0;
/* Einheiten außerhalb von EXST (Intervalle, Test, Rennen) je Fahrt. Zusammengeführt (43d): rid ist die Gruppe, grp die einzelnen Fahrten */
function ekHart(){
  const p = S.p || {}, m = new Map();
  [...Object.values(p.exe || {}), ...Object.values(p.exeP || {}).flat()].forEach(q => { if (q && q.rid && q.x && q.x.t && !EXST.includes(q.x.t)) [q.rid, ...(q.grp || [])].forEach(id => m.set(id, q.x.t)); });
  Object.keys(zwfAlle()).forEach(id => { if (zwfIst(id)) m.set(id, 'race'); }); /* F95: auch als Zusatzfahrt */
  return m;
}
const ekZaehlt = (r, hart) => r.sec >= 3600 && r.dec != null && r.ef > 0 && !(r.tAvg >= 25) && !hart.has(r.id) && hbList(r).length < 2;
/* Warum eine Fahrt ab 60 Min. nicht zählt: genau ein Grund, Reihenfolge D1. Nur was die Daten belegen, sonst „Nicht auswertbar“ */
function ekGrund(r, hart){
  if (!(r.np > 0)) return 'Ohne Wattaufzeichnung';
  if (r.vi == null) return 'Wattaufzeichnung mit Lücken';
  if (r.hd > 0) return 'Pulsaufzeichnung mit Lücken';
  if (!(r.hrAvg > 0)) return 'Ohne Pulsaufzeichnung';
  if (r.tAvg >= 25) return `Im Schnitt ${Math.round(r.tAvg)} °C, ab 25 °C zählt eine Fahrt nicht`;
  const t = hart.get(r.id); if (t) return t === 'test' ? 'Fitness-Check' : t === 'race' ? 'Rennen' : 'Intervalleinheit';
  const n = hbList(r).length; if (n >= 2) return `${n} harte Abschnitte`;
  return r.vi > 1.15 ? 'Tempo zu wechselhaft' : 'Nicht auswertbar';
}
/* L zählbar (älteste zuerst), weg [Fahrt, Grund], kurz Anzahl unter 60 Min.: jede Fahrt genau einmal */
function ekAlle(){
  const hart = ekHart(), o = {L:[], weg:[], kurz:0};
  perfRides(EK_TAGE).forEach(r => { if (!(r.sec >= 3600)) o.kurz++; else if (ekZaehlt(r, hart)) o.L.push(r); else o.weg.push([r, ekGrund(r, hart)]); });
  return o;
}
/* Gibt es eine zählende Fahrt? Für den Hinweis (28), ohne Auswertung */
function ekGibt(){ const h = ekHart(); return [...(S.man || []), ...(S.hist || [])].some(r => r && r.day && daysAgo(r.day) <= EK_TAGE && ekZaehlt(r, h)); }
/* Schon bekannte Fahrt erneut eingelesen: nur die Hälften und die Pulsabdeckung übernehmen, und nur, wenn es dieselbe Rechnung ist */
function ekNach(alt, neu){ if (!alt || !neu || (alt.dec == null ? null : alt.dec) !== (neu.dec == null ? null : neu.dec)) return; ['eh', 'hd'].forEach(k => { if (neu[k] != null) alt[k] = neu[k]; }); }
/* Hälften aus der gespeicherten Strecke (27b), rein rechnerisch: Watt je 20-s-Feld, Puls der Streckenabschnitte nach Zeit. Leere Felder sind Pausen, Felder an einer Pause sind nur
   teilweise gefüllt und zählen halb (beidseits: ein Viertel). Dann wie perfExt: 10 Min. weg, nach Fahrzeit halbieren. Rückgabe null, wenn die Prüfung B2 nicht besteht:
   höchstens 1,0 Punkte neben dem gespeicherten Wert, Watt und Puls in jeder Hälfte zu 80 % da, Fahrzeit höchstens 3 % daneben */
function ekHaelften(rec, sek, dec){
  const w = rec && rec.pw && rec.pw.p, b = (rec && rec.pw && rec.pw.b) || 20, H = rec && rec.h; if (!w || !w.length || !rec.n || !H || !rec.t || !(sek >= 3600) || dec == null) return null;
  const T = trkDecA(rec.t), n = w.length, F = [], ende = T[T.length - 1]; let z = 0, k = 0;
  for (let j = 0; j < n; j++) { if (w[j] == null) continue;
    const a = j * b, e = a + b; let hs = 0, hn = 0;
    while (k < T.length && T[k] <= a) k++;
    for (let i = k; i < T.length; i++) { const v = i ? T[i - 1] : 0; if (v >= e) break; const d = Math.min(e, T[i]) - Math.max(a, v); if (d > 0 && H[i] != null) { hs += H[i] * d; hn += d; } }
    let g = b * (j && w[j - 1] == null ? .5 : 1) * (j < n - 1 && w[j + 1] == null ? .5 : 1); if (j === n - 1 && ende > a && ende < e) g *= (ende - a) / b;
    F.push({a:z, d:g, w:w[j], h:hn > 0 ? hs / hn : null}); z += g; }
  if (!(z > EK_EIN) || !(Math.abs(z / sek - 1) <= .03)) return null; /* alle Prüfungen so, dass NaN aus einer beschädigten Spur durchfällt */
  const mid = EK_EIN + (z - EK_EIN) / 2, mw = (von, bis) => { let ps = 0, hs = 0, c = 0; F.forEach(f => { const d = Math.min(bis, f.a + f.d) - Math.max(von, f.a); if (d > 0 && f.h != null) { ps += f.w * d; hs += f.h * d; c += d; } }); return c > 0 ? {w:ps / c, h:hs / c, c:c / (bis - von)} : null; };
  const A = mw(EK_EIN, mid), B = mw(mid, z); if (!A || !B || !(A.c >= .8) || !(B.c >= .8) || !(A.w > 0) || !(B.w > 0)) return null;
  if (!(Math.abs(((A.w / A.h) / (B.w / B.h) - 1) * 100 - dec) <= 1 + 1e-9)) return null;
  /* Kurve: 5-Min.-Mittel; ein Rest unter 1 Min. fällt weg */
  const K = []; for (let v = 0; v + 60 <= z; v += 300) { const q = mw(v, Math.min(z, v + 300)); K.push({t:(v + Math.min(z, v + 300)) / 2, w:q && isFinite(q.w) ? q.w : null, h:q && isFinite(q.h) ? q.h : null}); }
  return {w1:A.w, h1:A.h, w2:B.w, h2:B.h, K, mid, z};
}
const EK_MERK = new WeakMap(); /* je Spur einmal rechnen; nachgeladene Spur = neues Objekt = neue Rechnung */
function ekSpur(rec, r){ const m = EK_MERK.get(rec); if (m && m.sec === r.sec && m.dec === r.dec) return m.v; let v = null; try { v = ekHaelften(rec, r.sec, r.dec); } catch (e) { elog(e); } EK_MERK.set(rec, {sec:r.sec, dec:r.dec, v}); return v; }
/* Sichtbare Werte: eine Nachkommastelle, alles Weitere aus diesen Zahlen, damit die gezeigte Rechnung aufgeht. satz 1 bis 4 nach A2, 0 = genähert und nahe 5 % (nicht sicher zuzuordnen) */
function ekWerte(x, ex){
  const [w1, h1, w2, h2] = x.map(ekR1), d = ekR1(((w1 / h1) / (w2 / h2) - 1) * 100), dw = ekR1((w2 / w1 - 1) * 100), dh = ekR1((h2 / h1 - 1) * 100);
  return {st:'ok', ex, w1, h1, w2, h2, d, dw, dh, satz:!ex && Math.abs(dw) >= 4 && Math.abs(dw) <= 6 ? 0 : dw >= 5 ? 4 : dw > -5 ? 1 : dh <= -3 ? 2 : 3} /* genau −5 % zählt wie in ekZahl als „mindestens 5 % weniger“ */;
}
/* Hälften einer Fahrt. laden: Strecke holen, wenn sie noch nicht da ist (render folgt, trkGet). st: ok | laden | offen (nicht geholt) | ohne (nur Ergebnis) | reicht (Aufzeichnung reicht nicht) */
function ekHalb(r, laden){
  const x = String(r.eh || '').split(',').map(Number), ex = x.length === 4 && x.every(v => v > 0 && v < 3000) && Math.abs(((x[0] / x[1]) / (x[2] / x[3]) - 1) * 100 - r.dec) <= .5;
  const rec = laden || r.id in trkC ? trkGet(r.id) : 0, v = rec ? ekSpur(rec, r) : null, lad = rec === undefined;
  if (ex) return {...ekWerte(x, true), k:v, lad};
  if (v) return {...ekWerte([v.w1, v.h1, v.w2, v.h2], false), k:v};
  return {st:lad ? 'laden' : rec === 0 ? 'offen' : rec && rec.n ? 'reicht' : 'ohne'};
}
/* Satz über den Schnitt (A3): gezählt wird nur, was sicher zuzuordnen ist */
function ekZahl(H){ const s = H.filter(h => h.st === 'ok' && h.satz); return {n:s.length, von:H.length, w:s.filter(h => h.dw <= -5).length, gl:s.filter(h => h.satz === 1).length, laden:H.some(h => h.st === 'laden')}; }

/* ---------- Seite ---------- */
let ekAuf = {}; /* was aufgeklappt ist, nur im Speicher, auch für die Seite „Ermüdungsresistenz“ (19b); goPg('pef') und goPg('pdu') leeren es */
function ekTog(k){ ekAuf[k] = !ekAuf[k]; render(); }
const ekN = (v, n) => (v < 0 ? '−' : '') + Math.abs(v).toLocaleString(hsEn() ? 'en-US' : 'de-DE', {minimumFractionDigits:n, maximumFractionDigits:n, useGrouping:false});
const ekP = (v, plus) => `${plus && v > 0 ? '+' : ''}${ekN(v, 1)}${hsEn() ? '%' : ' %'}`; /* geschütztes Leerzeichen */
const ekD = d => hsEn() ? dOnly(d).toLocaleDateString('en-GB', {day:'numeric', month:'short'}).replace(' ', '\u00a0') : fmt(d).slice(0, 6);
const ekStd = s => `${hgH(Math.round(s / 60))} ${wkL('Std.', 'h')}`;
const ekQ = (de, en) => `<span data-noi18n>${wkL(de, en)}</span>`;
const ekKopf = (t, c) => `<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="font-semibold">${t}</h2>${c ? confPill(c) : ''}</div>`;
/* Aufklappbare Zeile. k Schlüssel, zugleich Kennung für den Fokus nach render (fkAfter); id ohne Sonderzeichen */
function ekZeile(k, kopf, wert, inhalt){
  const id = 'ek-' + k.replace(/[^\w-]/g, '_'), auf = !!ekAuf[k];
  return `<div class="ek-z"><button class="ek-k" id="${esc(id)}" aria-expanded="${auf}" aria-controls="${esc(id)}-i" onclick="ekTog('${ja(k)}')"><span>${kopf}</span>${wert || ''}<svg class="ek-pf" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div id="${esc(id)}-i"${auf ? '' : ' hidden'}>${auf ? inhalt() : ''}</div></div>`;
}
/* Sätze A2: immer genau einer, nie eine Ursache in Prozent */
const EK_SATZ = [
  'Der Unterschied bei den Watt liegt nahe 5 % und lässt sich hier nicht sicher einordnen.',
  'Du bist beide Hälften etwa gleich stark gefahren. Der Wert zeigt hier vor allem den Puls.',
  'Du bist später ruhiger gefahren, der Puls ging mit zurück. Der Wert kommt hier wahrscheinlich zum großen Teil vom Tempo.',
  'Du bist später weniger Watt gefahren, der Puls ging kaum zurück. Das Tempo allein erklärt das nicht; Ermüdung, Hitze, wenig Trinken oder Pausen sind möglich.',
  'Du bist später stärker gefahren. Der Wert fällt dadurch eher zu niedrig aus.'
];
const EK_GENAU = '≈: Die App rechnet mit genaueren Werten, als hier stehen.';
function ekFahrt(r, h){
  const k = 'r-' + r.id, neb = h.st === 'ok' ? ekQ(`${h.ex ? '2. Hälfte:' : '2. Hälfte etwa:'} <span class="ek-np">Watt ${ekP(h.dw, 1)},</span> <span class="ek-np">Puls ${ekP(h.dh, 1)}</span>`, `${h.ex ? '2nd half:' : '2nd half, approx.:'} <span class="ek-np">watts ${ekP(h.dw, 1)},</span> <span class="ek-np">heart rate ${ekP(h.dh, 1)}</span>`) : h.st === 'laden' ? 'Strecke wird geladen …' : h.st === 'offen' ? '' : 'ohne Hälften';
  return ekZeile(k, `<span class="ek-n" data-noi18n>${esc(r.n || wkL('Fahrt', 'Ride'))}</span><span class="ek-m" data-noi18n>${ekD(r.day)} · ${ekStd(r.sec)}</span>${neb ? `<span class="ek-m">${neb}</span>` : ''}`, `<b class="ek-w" data-noi18n>${ekP(r.dec)}</b>`, () => `<div class="ek-i">${ekFahrtI(r, h)}</div>`);
}
/* Was hilft, wenn die Hälften fehlen? Nur sagen, was wirklich geht: Dieselbe Datei erneut hochladen ergänzt eh (ekNach; über 42 Tage alte Fahrten nur, wenn sie in S.hist stehen).
   Garmin: Bekannte Fahrten holt der Abgleich nicht noch einmal, aber das Logbuch lädt eine fehlende Strecke nach (trkBlock), daraus wird die Näherung */
function ekWegArt(r, st, lb){
  if (r.gid || r.src === 'garmin') return st === 'ohne' && lb && !r.in && r.gid && gmMode() && gmBedOk() && !trkTried[r.id] && !(trkC[r.id] && trkC[r.id].x === 1) ? 'garmin' : '';
  return r.src === 'file' && (daysAgo(r.day) < 42 || (S.hist || []).some(q => q && q.id === r.id)) ? 'datei' : '';
}
const ekWegZu = (r, h, lb) => (a => a === 'garmin' ? 'Öffnest du die Fahrt im Logbuch, lädt die App die Strecke von Garmin nach. Reicht sie aus, stehen danach hier beide Hälften.' : a === 'datei' ? 'Lade die Datei noch einmal hoch, dann zeigt die App beide Hälften.' : '')(ekWegArt(r, h.st, lb));
function ekFahrtI(r, h){
  const lb = lbRides().some(a => a.id === r.id) ? `<button class="ek-l" onclick="lbOpenRide('${ja(r.id)}')">Fahrt im Logbuch öffnen ›</button>` : '';
  if (h.st !== 'ok') return `<p class="text-sm">${h.st === 'ohne' ? 'Für diese Fahrt ist nur das Ergebnis gespeichert.' : h.st === 'reicht' ? 'Die Aufzeichnung reicht zum Nachrechnen nicht aus.' : 'Strecke wird geladen …'}</p>${(t => t ? `<p class="mt-1 text-sm">${t}</p>` : '')(h.st === 'ohne' || h.st === 'reicht' ? ekWegZu(r, h, !!lb) : '')}${lb}`;
  const z = v => ekN(v, 1), q = (a, b) => `<span class="ek-nw">(${z(a)} ÷ ${z(b)})</span>`, gl = h.d === r.dec;
  const tab = `<table class="ek-t"><thead><tr><td></td>${[wkL('1. Hälfte', '1st half'), wkL('2. Hälfte', '2nd half')].map(t => `<th scope="col" data-noi18n>${t}</th>`).join('')}<th scope="col">Änderung</th></tr></thead><tbody>${[[`<span data-noi18n>${wkL('Watt', 'Watts')}</span>`, h.w1, h.w2, h.dw], ['Puls', h.h1, h.h2, h.dh]].map(([n, a, b, d]) => `<tr><th scope="row">${n}</th><td data-noi18n>${z(a)}</td><td data-noi18n>${z(b)}</td><td data-noi18n>${ekP(d, 1)}</td></tr>`).join('')}</tbody></table>`;
  const erg = h.ex ? `${gl ? '=' : '≈'} <b>${ekP(r.dec)}</b>` : `= ${wkL('etwa', 'about')} <b>${ekP(h.d)}</b>`;
  const note = h.ex ? (gl ? '' : EK_GENAU) : gl ? 'Aus der gespeicherten Strecke genähert.' : ekQ(`Aus der gespeicherten Strecke genähert, genau berechnet ${ekP(r.dec)}.`, `Approximated from the saved route, exact calculation ${ekP(r.dec)}.`);
  return `<p class="text-sm">${EK_SATZ[h.satz]}</p>${tab}<p class="mt-4 text-sm" data-noi18n>${wkL('Rechnung:', 'Calculation:')} ${q(h.w1, h.h1)} ÷ ${q(h.w2, h.h2)} <span class="ek-nw">− 1</span> <span class="ek-nw">${erg}</span></p>${note ? `<p class="ek-m mt-1">${note}</p>` : ''}${h.k ? ekGFahrt(r, h) : h.lad ? '<p class="ek-m mt-2">Strecke wird geladen …</p>' : ''}${lb}`;
}
/* ---------- F77: Aufbau-Effekt der Grafiken auf „Effizienz und Entkopplung“ und „Ermüdungsresistenz“ (19b) ----------
   Gleicher Gedanke wie hsAnimAb (20b): Steht das Element id noch nicht auf der Seite, beginnt der Aufbau neu, also bei jedem Seitenaufruf und jedem Aufklappen. Er startet aber erst, wenn die Grafik
   sichtbar wird; bis dahin steht sie im Anfangsbild (ek-wart, angehalten). Ein render() mittendrin setzt ihn an derselben Stelle fort (--anv, negative Verzögerung), danach steht alles still.
   Die Regeln in app.css füllen nur rückwärts: Nach dem Ende gilt das normale Bild. Ohne IntersectionObserver, bei „Bewegung reduzieren“ und im Fehlerfall gibt es keinen Aufbau */
const ekAnT = {}; let ekAnO = null, ekAnW = false, ekAnR = 0;
/* id der Grafik, ms Gesamtdauer. Rückgabe {c Klassen, a Attribute} für das äußere Element */
function ekAnim(id, ms){
  const o = {c:'', a:` id="${esc(id)}"`};
  try { if (!window.IntersectionObserver || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return o;
    if (!document.getElementById(id)) ekAnT[id] = null; const t = ekAnT[id]; if (t === undefined) return o;
    if (t === null) { if (!ekAnW) { ekAnW = true; Promise.resolve().then(ekAnBeob); } /* nach dem laufenden render() */ return {c:' ek-an ek-wart', a:o.a}; }
    const v = performance.now() - t; return v < ms ? {c:' ek-an', a:`${o.a} style="--anv:-${Math.round(v)}ms"`} : o; } catch (e) { elog(e); return o; }
}
function ekAnBeob(){
  ekAnW = false;
  try { if (ekAnO) ekAnO.disconnect(); clearTimeout(ekAnR); const L = [...document.querySelectorAll('.ek-wart')]; if (!L.length) return;
    const f = E => { clearTimeout(ekAnR); E.forEach(e => { if (!e.isIntersecting) return; ekAnO.unobserve(e.target); if (!e.target.classList.contains('ek-wart')) return; ekAnT[e.target.id] = performance.now(); e.target.classList.remove('ek-wart'); }); }, o = {threshold:.3, rootMargin:`-${nvOben()}px 0px -60px 0px`} /* unten liegt die Leiste, oben die Zeile mit „Zurück“ */;
    try { ekAnO = new IntersectionObserver(f, {...o, root:document}); } catch (e) { ekAnO = new IntersectionObserver(f, o); } /* ältere Safari kennen document als root nicht */
    L.forEach(e => ekAnO.observe(e)); ekAnR = setTimeout(ekAnFertig, 1500); /* der Beobachter meldet sich immer gleich einmal; bleibt das aus, sofort alles zeigen */
  } catch (e) { elog(e); ekAnFertig(); }
}
/* Alles sofort fertig zeigen */
function ekAnFertig(){ clearTimeout(ekAnR); if (ekAnO) ekAnO.disconnect(); document.querySelectorAll('.ek-an').forEach(e => { ekAnT[e.id] = -1e9; e.classList.remove('ek-an', 'ek-wart'); }); }
/* Klasse und Zeiten eines Teils: z Linie zeichnen (dazu pathLength="1"), e einblenden, x von links wachsen; d Beginn, l Dauer in ms */
const ekAk = (k, c, d, l) => `class="${c} ek-a${k}" style="--d:${Math.round(d)}ms;--l:${Math.round(l)}ms"${k === 'z' ? ' pathLength="1"' : ''}`;
const ekStufe = n => Math.min(110, 1000 / Math.max(1, n - 1)); /* Abstand zwischen zwei Fahrten: höchstens 1 s für alle */

/* Diagramme: Breite 311 = Inhalt der Karte bei 375 pt. Alle aria-hidden, daneben ein Satz für Vorleser */
const ekT = (x, y, t, o = '') => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" ${o}>${t}</text>`, EK_R = 'text-anchor="end"', EK_MI = 'text-anchor="middle"';
const ekSvg = (h, s, sr, an) => `<svg class="ek-g${an ? an.c : ''}"${an ? an.a : ''} viewBox="0 0 311 ${h}" aria-hidden="true" data-noi18n>${s}</svg><p class="sr-only" data-noi18n>${sr}</p>`;
const ekSpanne = L => Math.max(14, daysAgo(L[0].day));
/* Zeitachse über den Zeitraum der vorhandenen Fahrten (nie fest 8 Wochen: ältere hochgeladene Fahrten sind oft nicht mehr da), mindestens 14 Tage */
function ekZeit(L){
  const sp = ekSpanne(L), X = r => 40 + (sp - daysAgo(r.day)) * 261 / sp, tag = n => { const d = new Date(lstr(new Date()) + 'T12:00:00'); d.setDate(d.getDate() - n); return ekD(lstr(d)); };
  return {X, a:y => ekT(30, y, tag(sp)) + ekT(170.5, y, tag(Math.round(sp / 2)), EK_MI) + ekT(309, y, wkL('heute', 'today'), EK_R)};
}
function ekGDec(L, nz){
  const V = L.map(r => r.dec), mx = Math.max(15, ...V), mn = Math.min(0, ...V), st = [5, 10, 20, 50, 100].find(s => (mx - mn) / s <= 6) || 200, lo = Math.floor(mn / st) * st, hi = Math.ceil(mx / st) * st, Y = v => 112 - (v - lo) / (hi - lo) * 98, {X, a} = ekZeit(L);
  let s = ''; for (let v = lo; v <= hi; v += st) s += `<path class="${v ? 'ek-li' : 'ek-li ek-l0'}" d="M30 ${Y(v).toFixed(1)}H309"/>` + ekT(24, Y(v) + 4, ekN(v, 0), EK_R);
  s += `<path ${ekAk('e', 'ek-5', 300, 700)} d="M30 ${Y(5).toFixed(1)}H309"/>`;
  const sf = ekStufe(L.length);
  L.forEach((r, i) => { const z = i >= L.length - nz, x = X(r).toFixed(1), y = Y(r.dec), y0 = Y(0), r4 = z || Math.abs(y - y0) < 4 ? 0 : y < y0 ? 4 : -4; s += `<path ${ekAk('z', 'ek-st' + (z ? ' ek-stz' : ''), i * sf, 500)} d="M${x} ${y0.toFixed(1)}V${(y + r4).toFixed(1)}"/><circle ${ekAk('e', 'ek-pu' + (z ? ' ek-puz' : ''), i * sf + 350, 350)} cx="${x}" cy="${y.toFixed(1)}" r="4"/>`; });
  return ekSvg(132, s + a(129), wkL('Entkopplung je Fahrt: ', 'Decoupling per ride: ') + L.map(r => `${ekD(r.day)} ${ekP(r.dec)}`).join(', ') + '.', ekAnim('ek-gd', 1000 + (L.length - 1) * sf))
    + `<p class="ek-m mt-1.5">${nz ? '<span class="ek-nw"><i class="ek-p ek-pz"></i><span>zählt für den Wert</span></span> ' : ''}${L.length > nz ? `<span class="ek-nw"><i class="ek-p"></i><span>${nz ? 'frühere Fahrten' : 'gleichmäßige Fahrten'}</span></span>` : ''}</p><p class="ek-m">Angaben in Prozent. Gepunktet: 5 %, Erfahrungswert, keine Grenze</p>`;
}
function ekGEf(e){
  const L = e.rs, V = L.map(r => r.ef), m = V.reduce((q, v) => q + v, 0) / V.length, mn = Math.min(m * .9, ...V), mx = Math.max(m * 1.1, ...V), st = [.1, .2, .5, 1, 2].find(s => (mx - mn) / s <= 5) || 5, Y = v => 112 - (v - mn) / (mx - mn) * 98, {X, a} = ekZeit(L);
  const sf = ekStufe(L.length), t1 = (L.length - 1) * sf + 350; let s = ''; for (let v = Math.ceil(mn / st - 1e-9) * st; v <= mx + 1e-9; v += st) s += `<path class="ek-li" d="M30 ${Y(v).toFixed(1)}H309"/>` + ekT(24, Y(v) + 4, ekN(v, 1), EK_R);
  L.forEach((r, i) => { s += `<circle ${ekAk('e', 'ek-pu' + (i < e.a.n || i >= e.n - e.b.n ? ' ek-puz' : ''), i * sf, 400)} cx="${X(r).toFixed(1)}" cy="${Y(r.ef).toFixed(1)}" r="4"/>`; });
  /* Gruppenmittel nur über dem Zeitraum der Gruppe; Zahl der höheren Gruppe über allen Punkten in ihrer Nähe, der tieferen darunter */
  const g = (q, ob, t) => { const x1 = Math.max(30, X(q.L[0]) - 7), x2 = Math.min(309, X(q.L[q.n - 1]) + 7), xm = Math.min(282, Math.max(57, (x1 + x2) / 2)), N = L.filter(r => Math.abs(X(r) - xm) < 32).map(r => Y(r.ef)).concat(Y(q.ef)); return `<path ${ekAk('z', 'ek-mi', t, 500)} d="M${x1.toFixed(1)} ${Y(q.ef).toFixed(1)}H${x2.toFixed(1)}"/>` + ekT(xm, ob ? Math.max(10, Math.min(...N) - 9) : Math.min(111, Math.max(...N) + 17), `Ø ${ekN(q.ef, 2)}`, ekAk('e', 'ek-mt', t1 + 700, 400) + ' ' + EK_MI); };
  return ekSvg(132, s + g(e.a, e.a.ef >= e.b.ef, t1) + g(e.b, e.a.ef < e.b.ef, t1 + 200) + a(129), wkL('Watt pro Herzschlag je Fahrt: ', 'Watts per heartbeat per ride: ') + L.map(r => `${ekD(r.day)} ${ekN(r.ef, 2)}`).join(', ') + '.', ekAnim('ek-ge', t1 + 1150))
    + `<p class="ek-m mt-1.5"><span class="ek-nw"><i class="ek-p ek-pz"></i><span>im Vergleich</span></span>${e.n > e.a.n + e.b.n ? ' <span class="ek-nw"><i class="ek-p"></i><span>dazwischen</span></span>' : ''}</p><p class="ek-m">Die Achse beginnt nicht bei 0.</p>`;
}
/* Eine Fahrt: Watt und Puls untereinander mit eigenen Achsen und gleicher Zeitachse (Fahrzeit ohne Pausen) */
function ekGFahrt(r, h){
  const {K, mid, z} = h.k, X = t => 30 + t / z * 279, x0 = X(EK_EIN), xm = X(mid);
  const feld = (f, m1, m2, y0, nm, c, S0) => { const V = K.map(q => q[f]).filter(v => v != null).concat(m1, m2), mn = Math.min(...V), mx = Math.max(...V), st = S0.find(s => Math.floor(mn / s) * s + 2 * s >= mx) || Math.ceil(mx / 2), lo = Math.floor(mn / st) * st, Y = v => y0 + 44 - (v - lo) / (2 * st) * 44;
    const zug = (A, k, t, l) => { let d = '', an = false; A.forEach(q => { if (q[f] == null) { an = false; return; } d += `${an ? 'L' : 'M'}${X(q.t).toFixed(1)} ${Y(q[f]).toFixed(1)}`; an = true; }); return d ? `<path ${ekAk('z', `ek-k${c}${k}`, t, l)} d="${d}"/>` : ''; }, n0 = K.filter(q => q.t < EK_EIN).length;
    return ekT(30, y0 - 7, nm) + [lo, lo + st, lo + 2 * st].map(v => `<path class="ek-li" d="M30 ${Y(v).toFixed(1)}H309"/>` + ekT(25, Y(v) + 4, v, EK_R)).join('') + zug(K.slice(0, n0 + 1), ' ek-bl', 0, 200) + zug(K.slice(n0), '', 200, 1100) + [[m1, x0, xm - 2], [m2, xm + 2, 309]].map(([v, a, b]) => `<path ${ekAk('z', 'ek-mi', 1300, 450)} d="M${a.toFixed(1)} ${Y(v).toFixed(1)}H${b.toFixed(1)}"/>`).join(''); };
  const s = ekT((x0 + xm) / 2, 10, wkL('1. Hälfte', '1st half'), EK_MI) + ekT((xm + 309) / 2, 10, wkL('2. Hälfte', '2nd half'), EK_MI) + `<path class="ek-tr" d="M${xm.toFixed(1)} 2V152"/>` + feld('w', h.w1, h.w2, 32, wkL('Watt', 'Watts'), 'w', [5, 10, 20, 40, 50, 100, 200, 500]) + feld('h', h.h1, h.h2, 106, wkL('Puls', 'Heart rate'), 'p', [10, 20, 30, 40, 50, 100]) + ekT(30, 168, '0:00') + ekT(309, 168, ekStd(r.sec), EK_R);
  return ekSvg(172, s, wkL(`Verlauf der Fahrt: Watt im Schnitt ${ekN(h.w1, 1)}, dann ${ekN(h.w2, 1)}; Puls im Schnitt ${ekN(h.h1, 1)}, dann ${ekN(h.h2, 1)}.`, `Course of the ride: average watts ${ekN(h.w1, 1)}, then ${ekN(h.w2, 1)}; average heart rate ${ekN(h.h1, 1)}, then ${ekN(h.h2, 1)}.`), ekAnim('ek-gf-' + r.id, 1800)) + '<p class="ek-m mt-1">Gerader Strich: Durchschnitt der Hälfte. Die ersten 10 Minuten (blass) zählen nicht.</p>';
}
const ekZahlN = (n, a, b) => `<span>${n} ${n === 1 ? a : b}</span>`;
function ekWeg(al){
  const W = [...al.weg].reverse(), n = W.length; if (!n && !al.kurz) return '';
  const sub = n && al.kurz ? `${n} ${n === 1 ? 'Fahrt' : 'Fahrten'} ab 1 Stunde, ${al.kurz} kürzere` : n ? `${n} ${n === 1 ? 'Fahrt' : 'Fahrten'} ab 1 Stunde` : `${al.kurz} ${al.kurz === 1 ? 'kürzere Fahrt' : 'kürzere Fahrten'}`;
  return ekZeile('weg', `Nicht gezählt<span class="ek-m">${sub}</span>`, '', () => `<div class="ek-i text-sm">${n ? '<p>Diese Fahrten sind nicht schlechter, sie eignen sich nur nicht für diese Rechnung.</p>' : ''}${W.slice(0, ekAuf.wegalle ? n : 5).map(([r, g]) => `<p class="ek-weg"><span data-noi18n><b>${ekD(r.day)}</b> ${esc(r.n || wkL('Fahrt', 'Ride'))}</span><span class="ek-m">${g}</span></p>`).join('')}${n > 5 ? `<button class="ek-l" id="ek-wegalle" aria-expanded="${!!ekAuf.wegalle}" onclick="ekTog('wegalle')">${ekAuf.wegalle ? 'Weniger anzeigen' : `Alle ${n} anzeigen`}</button>` : ''}${al.kurz ? '<p class="mt-2">Fahrten unter 1 Stunde sind zu kurz, um zwei Hälften zu vergleichen.</p>' : ''}</div>`);
}
/* Abschnitt Entkopplung */
function ekSecA(al, z){
  const zl = z.L.slice(-z.nz).reverse(), HZ = z.alt ? [] : zl.map(r => ekHalb(r, !r.eh || ekAuf['r-' + r.id])), fr = z.alt ? [...z.L].reverse() : z.L.slice(0, -z.nz || undefined).reverse(), ok = z.v != null;
  let kopf;
  if (!ok) kopf = `<p class="mt-2 text-sm">${z.alt ? 'Deine letzte gleichmäßige Fahrt ist mehr als 28 Tage her.' : `Dafür braucht die App mindestens 2 gleichmäßige Fahrten ab 60 Minuten mit Watt und Puls (bisher ${z.n}).`}</p>`;
  else { const c = ekZahl(HZ), n = z.nz;
    kopf = `<p class="mt-2 ek-gr" data-noi18n>${ekP(z.v)}</p><p class="mt-1 text-sm">${z.v === 0 ? `In beiden Hälften hast du gleich viel Puls je Watt gebraucht, im Schnitt deiner letzten ${n} gleichmäßigen Fahrten.` : `So viel ${z.v > 0 ? 'mehr' : 'weniger'} Puls hast du in der zweiten Hälfte je Watt gebraucht, im Schnitt deiner letzten ${n} gleichmäßigen Fahrten.`}</p>`
      + (z.v < -5 ? '<p class="mt-2 text-sm">Dein Puls war im Verhältnis zur Leistung in der zweiten Hälfte niedriger. Meist liegt das am Tempo oder an Pausen, über deine Ausdauer sagt der Wert dann wenig.</p>' : '')
      + (c.laden || !c.n ? '' : `<p class="mt-2 text-sm">${c.n === c.von ? `Bei ${c.w} von ${c.n} Fahrten bist du in der 2. Hälfte mindestens 5 % weniger Watt gefahren.` : `Bei ${c.w} von ${c.n} ${c.n === 1 ? 'Fahrt' : 'Fahrten'} mit eindeutigem Vergleich bist du in der 2. Hälfte mindestens 5 % weniger Watt gefahren.`}</p>`)
      + (!c.laden && c.gl >= 2 && z.v > 10 ? '<p class="mt-2 text-sm">Mehr lange, ruhige Fahrten können helfen.</p>' : ''); }
  const teil = (r, i) => i ? `${r.dec < 0 ? '−' : '+'} ${ekN(Math.abs(r.dec), 1)}` : ekN(r.dec, 1);
  return `<section class="panel p-4" id="fx-ek">${ekKopf('Entkopplung', z.si)}${kopf}${z.n ? ekGDec(z.L, ok ? z.nz : 0) : ''}
    ${zl.length && !z.alt ? `<h3 class="ek-h">${ok ? 'Diese Fahrten zählen' : 'Gleichmäßige Fahrten bisher'}</h3>${zl.map((r, i) => ekFahrt(r, HZ[i])).join('')}` : '<div class="mt-4"></div>'}
    ${ok ? `<div class="ek-z ek-s"><p class="text-sm" data-noi18n>${wkL('Schnitt:', 'Average:')} (${zl.map(teil).join(' ')}) ÷ ${z.nz} = <b class="ek-nw">${ekP(z.v)}</b></p></div>` : ''}
    ${fr.length ? ekZeile('frueh', `Früher, nicht im Schnitt<span class="ek-m">${ekZahlN(fr.length, 'Fahrt', 'Fahrten')}</span>`, '', () => `<div class="ek-in">${fr.map(r => ekFahrt(r, ekHalb(r, ekAuf['r-' + r.id]))).join('')}</div>`) : ''}${ekWeg(al)}
    ${ekZeile('wieA', 'Wie wird das berechnet?', '', () => `<div class="ek-i ek-er"><p>Die ersten 10 Minuten zählen nicht. Den Rest teilt die App nach Fahrzeit in zwei Hälften. Pausen, in denen die Aufzeichnung stoppt, zählen nicht mit. Verglichen wird, wie viel Watt du je Herzschlag gefahren bist.</p><p>Es zählen gleichmäßige Fahrten ab 60 Minuten mit Watt und Puls und unter 25 °C, höchstens 8 Wochen alt. Der Wert ist der Schnitt der letzten bis zu 3 Fahrten.</p><p>Intervallfahrten zählen nicht: Nach harten Abschnitten sinkt die Leistung, das sähe wie ein Pulsanstieg aus.</p><p>Warum sich das Verhältnis ändert, zeigt der Wert nicht. Tempo, Ermüdung, Hitze, wenig Trinken und Pausen wirken zusammen.</p><p>Die 5 % sind ein Erfahrungswert aus der Praxis, keine Grenze und kein Ziel.</p></div>`)}</section>`;
}
/* Leistung der beiden Gruppen mindestens 5 % verschieden (aus den gezeigten Watt)? Dann sagt der Vergleich wenig, die Sicherheit ist gering (efTrend) */
const ekNpAb = (a, b) => a.np > 0 && b.np > 0 && Math.abs(b.np / a.np - 1) >= .05;
/* Satz zur Effizienz (C4): erst die Größe, dann die Leistung der Gruppen, dann die Richtung; nie ein Rat zur Erholung */
function ekSatzEf(e){
  if (Math.abs(e.ch) < 5) return 'Kaum verändert. So kleine Unterschiede entstehen schon durch Tagesform, Temperatur und Tempo.';
  if (!e.a.np || !e.b.np) return '';
  if (ekNpAb(e.a, e.b)) return e.b.np < e.a.np ? 'Du bist zuletzt auch mit weniger Watt gefahren. Der Vergleich sagt deshalb wenig über deine Form.' : 'Du bist zuletzt auch mit mehr Watt gefahren. Der Vergleich sagt deshalb wenig über deine Form.';
  return e.ch < 0 ? 'Bei ähnlicher Leistung war dein Puls zuletzt höher. Mögliche Gründe: Wärme, Müdigkeit, wenig Schlaf oder eine Trainingspause.' : 'Bei ähnlicher Leistung war dein Puls zuletzt niedriger. Das passt zu einer besseren Ausdauer, ist aber kein Beweis.';
}
function ekSecB(e){
  const bis = q => `${ekD(q.L[0].day)} ${wkL('bis', 'to')} ${ekD(q.L[q.n - 1].day)}`, da = e.n >= 4, erkl = () => {
    const gr = q => `<p data-noi18n>${bis(q)}: (${q.L.map(r => ekN(r.ef, 2)).join(' + ')}) ÷ ${q.n} = <b>${ekN(q.ef, 2)}</b></p>`;
    return `<div class="ek-i ek-er"><p>Für jede Fahrt: Leistung ÷ Durchschnittspuls. Der Wert einer Gruppe ist der Mittelwert ihrer Fahrten.</p>${da ? gr(e.a) + gr(e.b) + `<p data-noi18n>${wkL('Änderung:', 'Change:')} ${ekN(e.b.ef, 2)} ÷ ${ekN(e.a.ef, 2)} − 1 = <b>${ekP(e.ch, 1)}</b></p>` : ''}<p>Leistung hier gewichtet (NP), bei der Entkopplung einfacher Durchschnitt. Die beiden Werte sind deshalb nicht vergleichbar.</p><p>Es sind dieselben Fahrten wie bei der Entkopplung, mindestens 4.</p>
      <p>Leistung bei festgelegtem Puls ist ein zuverlässiger Fitnessmarker (${pLink('Lamberts et al. 2011', 'lamberts')}). Der Puls schwankt aber auch von Tag zu Tag (${pLink('Achten und Jeukendrup 2003', 'achten')}). Training hat eine äußere (Watt) und eine innere Seite (Puls, Empfinden), erst beides zusammen zeigt die Anpassung (${pLink('Impellizzeri et al. 2019', 'impell')}).</p></div>`; };
  const alle = () => { let un = false; const Z = [...e.rs].reverse().map(r => { const zr = r.np > 0 && r.hrAvg > 0, un1 = zr && Math.round(r.np / r.hrAvg * 100) / 100 !== r.ef; un = un || un1; return `<tr><th scope="row"><span data-noi18n>${ekD(r.day)} ${esc(r.n || wkL('Fahrt', 'Ride'))}</span>${r.in ? ' <span class="ek-m2">drinnen</span>' : ''}</th><td data-noi18n class="ek-nw">${zr ? `${r.np} ÷ ${r.hrAvg}` : '–'}</td><td data-noi18n class="ek-nw"><b>${un1 ? '≈ ' : ''}${ekN(r.ef, 2)}</b></td></tr>`; }).join('');
    return `<table class="ek-t ek-ta"><thead><tr>${['Fahrt', 'Leistung ÷ Puls', 'Watt pro Herzschlag'].map(t => `<th scope="col"><span class="sr-only">${t}</span></th>`).join('')}</tr></thead><tbody>${Z}</tbody></table>${un ? `<p class="ek-m ek-i">${EK_GENAU}</p>` : ''}`; };
  const vgl = !da ? '' : `<h3 class="ek-h">Der Vergleich im Einzelnen</h3><table class="ek-t"><thead><tr><td></td>${[e.a, e.b].map(q => `<th scope="col" data-noi18n>${bis(q)}</th>`).join('')}</tr></thead><tbody>${[['Fahrten', q => q.n], ['Leistung (NP)', q => q.np ? q.np + ' W' : '–'], ['Puls', q => q.hr || '–']].map(([n, f]) => `<tr><th scope="row">${n}</th><td data-noi18n>${f(e.a)}</td><td data-noi18n>${f(e.b)}</td></tr>`).join('')}<tr class="ek-b"><th scope="row" data-noi18n>${wkL('Watt pro Herzschlag', 'Watts per heartbeat')}</th><td data-noi18n>${ekN(e.a.ef, 2)}</td><td data-noi18n>${ekN(e.b.ef, 2)}</td></tr></tbody></table>`;
  const kopf = !da ? `<p class="mt-2 text-sm">Dafür braucht die App mindestens 4 gleichmäßige Fahrten ab 60 Minuten mit Watt und Puls (bisher ${e.n}).</p>`
    : `<p class="mt-2 ek-gr" data-noi18n>${ekP(e.ch, 1)}</p><p class="mt-1 text-sm" data-noi18n>${wkL(`Von ${ekN(e.a.ef, 2)} auf ${ekN(e.b.ef, 2)} Watt pro Herzschlag: deine ersten ${e.a.n} gegen deine letzten ${e.b.n} gleichmäßigen Fahrten vom ${ekD(e.rs[0].day)} bis ${ekD(e.rs[e.n - 1].day)}`, `From ${ekN(e.a.ef, 2)} to ${ekN(e.b.ef, 2)} watts per heartbeat: your first ${e.a.n} against your last ${e.b.n} steady rides from ${ekD(e.rs[0].day)} to ${ekD(e.rs[e.n - 1].day)}.`)}</p>${(t => t ? `<p class="mt-2 text-sm">${t}</p>` : '')(ekSatzEf(e))}${ekGEf(e)}`;
  return `<section class="panel p-4 ek-ef" id="fx-ekef">${ekKopf('Aerobe Effizienz', da ? e.conf : '')}${kopf}${vgl}<div class="mt-3">${e.n ? ekZeile('alle', `${e.n === 1 ? '1 Fahrt' : `Alle ${e.n} Fahrten`}<span class="ek-m">Leistung ÷ Puls je Fahrt</span>`, '', alle) : ''}${ekZeile('wieB', 'Wie wird das berechnet?', '', erkl)}</div></section>`;
}
function ekSeite(){ const al = ekAlle(), z = ekFahrten(al); return ekSecA(al, z) + ekSecB(efTrend(z)); }
/* „Wusstest du schon?“ und Neuigkeiten: zur Seite, Fokus auf der ersten Fahrt */
function ekDyk(){ navGo('state'); goPg('sperf'); goPg('pef'); dykFocus('fx-ek', '#fx-ek .ek-k'); }
