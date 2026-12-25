/* ---------- F80: Event-Seiten als Grafik (Präfix eg) ----------
   Zielzeit-Check (egZiel), Pacing-Plan (egPacePage) und Ernährung am Renntag (egFuelSvg). Laden und Anforderungsprofil: 32b. Diese Datei zeichnet nur: Alle Zahlen kommen aus
   planCheck, evProfile, courseTime, egPaceZ (auch Quelle von paceTxt) und egFuelD (auch Quelle von eventFuelPlan). */

/* Kalendertage bis zum Event (0 = heute, negativ = vorbei). Aufrunden über Millisekunden sprang mittags um einen Tag. */
const egTage = ds => Math.round((dOnly(ds) - dOnly(iso(0))) / 864e5);
/* Reiter der Ernährung: bis einschließlich Vortag „Vorbereitung“ (dort stehen die beiden Ladetage), Eventtag „Renntag“, danach „Danach“ */
const egReiter = ds => { const n = egTage(ds); return n > 0 ? 0 : n === 0 ? 1 : 2; };
function egOhneStrecke(was){
  if (!S.p || S.p.goal !== 'event') return '<section class="panel p-4"><p class="font-semibold">Kein Event im Plan</p><p class="mt-1 text-sm" style="color:var(--mute)">Diese Seite gehört zu Plänen mit einem Event als Ziel.</p></section>';
  return `<section class="panel p-4"><p class="font-semibold">Strecke eintragen</p><p class="mt-1 text-sm" style="color:var(--mute)">${was}</p><button class="btn mt-3" onclick="applyChk('editEv', 0, 'dash')">Distanz und Höhenmeter eintragen</button></section>`;
}
const egKachel = L => `<div class="eg-kv">${L.filter(Boolean).map(([l, v]) => `<div><span>${l}</span><b>${v}</b></div>`).join('')}</div>`;
/* Kachelwert, der auf Englisch kürzer ist als die allgemeine Übersetzung */
const egEn = (de, en) => `<em data-noi18n>${lang() === 'en' ? en : de}</em>`;

/* ---------- Für die Zielzeit nötige FTP am Eventtag ----------
   Gleicher Rechenweg wie das Urteil im Plan-Check: Dort wird aus der FTP die Zeit mit FTP · (1 − pen) · levMult gerechnet, hier umgekehrt.
   Deshalb gehören Renntag-Hebel und der Abzug für kurze Long Rides hinein. Eine Zahl für Event-Karte, Formular, Plan-Check und Event-Seite. */
function egNeed(p, tgt, tev, pen, dr){
  const r = evCheck({...p, targetTime:hm2(Math.round(tgt)), draft:dr || p.draft, _prec:true});
  return r ? Math.round(r.wkgNeed * r.kg / ((1 - pen) * levMult(p, tev))) : null;
}
/* Hauptevent aus Plan oder Entwurf */
function egNeedP(d, tgt){ const pv = d.start ? d : mkPrev(d), pr = evProfile(pv); return pr ? egNeed(pv, tgt, pr.tev, evPen(pr.tev, planStats(pv).maxL), egDraft(pv)) : null; }
/* Für Linien und Balken auf anderen Seiten: nur mit eigener Zielzeit und Leistungsmesser, sonst null */
const egNeedZ = p => p.goal === 'event' && !p.noPwr && !noPwr() && pcTgt(p) ? egNeedP(p, pcTgt(p)) : null;
const egDraft = p => evDraftOf(p, evKindOf(p, p.eventName), true);

/* ---------- Zielzeit-Check ---------- */
/* Vergleich nötig gegen Prognose. grenz: Watt und Urteil widersprechen sich, weil die Prognosezeit auf 5 Min. gerundet ist und das Urteil träge wechselt */
function egLage(need, mid, verdict){
  const d = need - mid, gut = verdict === 'ok';
  return gut === (d > 0) && d !== 0 || (!gut && d === 0) ? 'grenz' : Math.abs(d) <= Math.max(5, mid * .02) ? 'gleich' : d > 0 ? 'fehlt' : 'puffer';
}
/* Skala: oben/unten = Marken {v, t, s}; unten höchstens zwei, dürfen sich nicht überdecken; f = Flächen [von, bis, Klasse] (bis null = rechter Rand); rand = Marke am rechten Rand mit Pfeil */
function egSkala(o){
  const W = 320, H = o.oben.length ? 98 : 68, y0 = 98 - H, V = [...o.oben, ...o.unten].map(m => m.v).concat(o.f.flatMap(f => f.slice(0, 2))).filter(v => v !== null), mn = Math.min(...V), mx = Math.max(...V), pad = Math.max(o.pad, (mx - mn) * .15), a = mn - pad, b = mx + pad;
  const x = v => (v - a) / (b - a) * W, w = m => Math.max(trTxt(m.t).length * 8.4, trTxt(m.s).length * 6.6), kl = (c, m) => Math.max(w(m) / 2, Math.min(W - w(m) / 2, c));
  const P = o.unten.map(m => ({...m, c:kl(x(m.v), m)})).sort((q, r) => q.v - r.v);
  if (P.length === 2) { const [q, r] = P, need = (w(q) + w(r)) / 2 + 10; if (r.c - q.c < need) { const m = (q.c + r.c) / 2; q.c = kl(m - need / 2, q); r.c = Math.max(q.c + need, m + need / 2); if (r.c > W - w(r) / 2) { r.c = W - w(r) / 2; q.c = r.c - need; } } }
  const tx = (c, y, m) => `<text x="${c.toFixed(1)}" y="${y}" text-anchor="middle" class="eg-w">${m.t}</text><text x="${c.toFixed(1)}" y="${y + 14}" text-anchor="middle" class="eg-t">${m.s}</text>`, mk = (v, y, h) => `<rect x="${(x(v) - 1.5).toFixed(1)}" y="${y}" width="3" height="${h}" class="eg-mk"/>`;
  return `<svg viewBox="0 ${y0} ${W} ${H}" class="eg-sk" role="img" aria-label="${esc(o.al)}"><rect x="0" y="40" width="${W}" height="14" class="eg-spur"/>${o.f.map(([p, q, c]) => `<rect x="${x(p).toFixed(1)}" y="40" width="${Math.max(0, (q === null ? W : x(q)) - x(p)).toFixed(1)}" height="14" class="eg-sb ${c}"/>`).join('')}
    ${o.oben.map(m => tx(kl(x(m.v), m), 14, m) + (o.rand ? `<path d="M${W - 12},35L${W},47L${W - 12},59Z" class="eg-mk"/>` : mk(m.v, 33, 26))).join('')}${P.map(m => mk(m.v, 36, 24) + tx(m.c, 76, m)).join('')}</svg>`;
}
/* Watt-Skala: heute, Prognose, nötig. Ohne Spanne der FTP: „Knapp“ richtet sich nach der Spanne der Zeit, nicht nach der der FTP */
function egWatt(p, c, need, lage){
  const mid = c.base.mid, weit = need > mid * 1.3, nv = need ? (weit ? Math.round(mid * 1.3) : need) : 0, W = n => `${n} W`;
  const lo = need && nv < p.ftp ? nv : p.ftp;
  return egSkala({pad:8, rand:weit, oben:need ? [{v:nv, t:W(need), s:weit ? 'weit über der Prognose' : 'nötig'}] : [], unten:[{v:p.ftp, t:W(p.ftp), s:'heute'}, {v:mid, t:W(mid), s:'Prognose'}],
    f:[[lo, p.ftp, 'eg-f0'], [p.ftp, mid, 'eg-f1']].filter(f => f[1] > f[0]).concat(lage === 'fehlt' ? [[mid, weit ? null : nv, 'eg-f2']] : []), al:`FTP: heute ${p.ftp} W, Prognose am Eventtag ${mid} W${need ? `, nötig ${need} W` : ''}`});
}
/* Ohne Leistungsmesser: Zeit statt Watt, links ist schneller */
function egZeit(c, tgt){
  const r = c.rg, Z = v => `${hm2(v)} Std.`;
  return egSkala({pad:5, oben:tgt ? [{v:tgt, t:Z(tgt), s:'dein Ziel'}] : [], unten:[{v:r.mid, t:Z(r.mid), s:'Prognose'}], f:[[r.lo, r.hi, 'eg-f1']], al:`Fahrzeit: Prognose ${hm2(r.mid)} Std., Spanne ${hm2(r.lo)} bis ${hm2(r.hi)} Std.${tgt ? `, dein Ziel ${hm2(tgt)} Std.` : ''}`});
}
function egSatz(p, c, need, lage){
  if (lage === 'grenz') return Math.abs(need - c.base.mid) <= Math.max(5, c.base.mid * .02) ? 'Grenzfall: Prognose und Ziel liegen praktisch gleichauf. Die Prognosezeit ist auf 5 Minuten aufgerundet.'
    : need < c.base.mid ? 'Rechnerisch reicht es. Das Urteil bleibt vorsichtig, weil die App die Prognosezeit auf 5 Minuten aufrundet und das Urteil nicht bei jeder kleinen Änderung wechselt.' : 'Rechnerisch fehlt noch etwas. Das Urteil wechselt erst bei einer deutlicheren Änderung.';
  if (lage === 'gleich') return 'Prognose und Ziel liegen praktisch gleichauf.';
  const d = Math.abs(need - c.base.mid), vl = hkEst(p), kn = c.verdict !== 'mid' ? '' : c.rg && pcTgt(p) < c.rg.lo ? ' Dein Ziel ist schneller als die Prognose und liegt am Rand der Spanne der Fahrzeit.' : c.rg ? ` Dein Ziel ist schneller als die Prognose, liegt aber noch in der Spanne der Fahrzeit (${hm2(c.rg.lo)} bis ${hm2(c.rg.hi)} Std.).` : '';
  if (lage === 'fehlt') return (vl ? 'Nach der Prognose reicht es am Eventtag noch nicht.' : `Nach der Prognose fehlen am Eventtag etwa ${d} W.`) + kn;
  return vl ? 'Nach der Prognose hast du am Eventtag Puffer.' : `Nach der Prognose hast du am Eventtag etwa ${d} W Puffer.`;
}
/* „Was hilft“: Hebel einzeln, nie addiert (die Wirkung überschneidet sich). Koffein unter 18 nie. Gewicht steht bewusst nur im Plan-Check. */
function egHilft(p, c){
  const L = (c.levs || []).filter(x => x.k !== 'caf' || !kofJung(p)), t0 = c.sc[0].t, wi = c.sc.find(x => x.l === 'Mehr Windschatten');
  const Z = L.map(x => [LEV[x.k].ic, LEV[x.k].n, `${psLev(p, x.k)}.${x.k === 'caf' ? kofErw(p) : ''}`, x.on ? 'schon eingerechnet' : x.sv < 1 ? 'unter 1 Min.' : `etwa ${Math.round(x.sv)} Min.`, x.on]);
  if (wi && wi.t && wi.t < t0) Z.push(['repeat', 'Mehr Windschatten', 'im Hauptfeld bleiben (Fahrtechnik, Positionierung).', `${hm2(wi.t)} statt ${hm2(t0)} Std.`]);
  if (!Z.length) return '';
  return `<section class="panel mt-4 p-4"><h2 class="eyebrow">Was hilft</h2><div class="eg-li mt-1">${Z.map(([ic, n, d, v, on]) => `<div class="eg-ze"><span class="eg-ic">${fic(ic, 22)}</span><div class="min-w-0"><p class="font-semibold">${n}</p><p class="text-xs" style="color:var(--mute)">${d}</p></div><b class="eg-we${on ? ' eg-on' : ''}">${v}</b></div>`).join('')}</div>
    <p class="mt-2 text-xs" style="color:var(--mute)">Schätzwerte je Maßnahme. Nicht einfach zusammenzählen, die Wirkung überschneidet sich.</p><button class="ghost mt-3" style="min-height:44px" onclick="goPg('check')">Im Plan-Check übernehmen</button></section>`;
}
function egZiel(p){
  if (egTage(p.eventDate) < 0) return `<section class="panel p-5">${goalCard(true)}</section>`;
  const c = psC0(p, planCheck(p, true), true); /* genau ein Aufruf je Seite: schreibt das letzte Urteil in p.pcV */
  const kopf = `<section class="panel p-4">${goalCard(true)}</section>`;
  if (c.noDist || !c.rg) return kopf + '<div class="mt-4" id="fx-egz">' + egOhneStrecke('Sobald Distanz und Höhenmeter eingetragen sind, rechnet die App deine Zielzeit aus.') + '</div>';
  const np = noPwr(), tgt = pcTgt(p), ur = c.verdict ? chkHeadC(p, c)[0] : '', kl = c.ack ? 'mid' : c.verdict, need = tgt && c.verdict ? egNeed(p, tgt, c.tev, c.pen, egDraft(p)) : null, lage = need ? egLage(need, c.base.mid, c.verdict) : '';
  const vl = hkEst(p) && !np, r = c.rg;
  const skala = `<section class="panel mt-4 p-4" id="fx-egz"><div class="flex items-start justify-between gap-2"><div><p class="text-xs" style="color:var(--mute)">${tgt ? 'Deine Zielzeit' : 'Prognose'}</p><p class="eg-gr">${hm2(tgt || r.mid)} Std.</p></div>${ur ? `<span class="eg-ma eg-${esc(kl)}">${ur}</span>` : ''}</div>
    ${np ? `<p class="mt-3 text-xs" style="color:var(--mute)">Fahrzeit: links schneller, rechts langsamer</p>${egZeit(c, tgt)}` : `<p class="mt-3 text-xs" style="color:var(--mute)">FTP in Watt${vl ? ' · vorläufig, FTP geschätzt' : ''}</p>${egWatt(p, c, need, lage)}`}
    ${need && !np ? `<p class="mt-2 text-sm">${egSatz(p, c, need, lage)}</p>` : np && lage === 'grenz' ? `<p class="mt-2 text-sm">${egSatz(p, c, need, lage)}</p>` : ''}
    <p class="mt-2 text-sm"><b>Realistisch ${hm2(r.mid)} Std.,</b> <span class="eg-nb">Spanne ${hm2(r.lo)} bis ${hm2(r.hi)} Std.</span></p><p class="mt-1 text-xs" style="color:var(--mute)">${pcWhy(r)}</p>
    ${tgt ? '' : `<p class="mt-2 text-sm">Du hast keine eigene Zielzeit festgelegt. Deshalb zeigt die App nur die Prognose und kein Urteil.</p><button class="ghost mt-3" style="min-height:44px" onclick="pcSetTgt('${ja(hm2(r.mid))}', 'dash')">Zielzeit festlegen</button>`}</section>`;
  /* Erklärung und Zielzeit-Knöpfe wie bisher, zur selben Zielzeit wie die Skala */
  const alt = evHtml(tgt ? {...p, targetTime:hm2(tgt)} : p, c);
  return kopf + skala + egHilft(p, c) + (alt ? `<section class="panel mt-4 p-4">${alt}</section>` : '');
}
/* Unterzeile auf der Event-Seite, aus demselben planCheck wie die Zeile „Plan-Check“ */
function egZielSub(p, c, ch){
  if (egTage(p.eventDate) < 0) return ['Event vorbei', ''];
  if (!c || c.noDist || !c.rg) return ['Strecke eintragen', ''];
  const t = pcTgt(p); return t && c.verdict ? [`Ziel ${hm2(t)} Std.: <span>${ch[0]}</span>`, ch[1]] : [`Prognose etwa ${hm2(c.rg.mid)} Std.`, ''];
}

/* ---------- Pacing-Plan ---------- */
/* Grenzen in % FTP, eine Quelle für paceTxt und die Grafik. Ab 6 Std. (lang): Anstiege bis zur Hälfte c1, danach c2 */
function egPaceZ(pr){
  const tev = pr && pr.tev ? pr.tev : 180, ifs = Math.max(.6, ifEv(tev)), hi = Math.round(ifs * 100);
  return {tev, hi, lo:hi - 8, cl:Math.min(100, hi + 10), lang:tev >= 360, c1:Math.min(85, hi + 8), c2:Math.min(85, hi + 3)};
}
/* Obergrenze am Anstieg zur Fahrzeit t (Min.): erste Stunde hi, danach cl bzw. ab 6 Std. c1 und ab der Hälfte c2 */
const egGrenze = (z, t) => t < 60 ? z.hi : !z.lang ? z.cl : t < z.tev / 2 ? z.c1 : z.c2;
/* F82: im Feld (Windschatten) nur bei Rennen und Jedermann, nicht bei Fahrweise „Solo“. src: evSrc(p, x) */
const egFeld = (kind, src) => (kind === 'race' || kind === 'jed') && !(src && src.draft === 'solo');
/* F82: Zeilen des Pacings, eine Quelle für Event-Karte und Pacing-Seite, alles aus egPaceZ. Prozent der FTP; art: von = Spanne, bis = Obergrenze (lo 0),
   kurz = nur kurz. k feld/fuehr/antr nur im Feld: Ø IF − 25 bis IF − 15 (Windschatten, McCole et al. 1990), Führung und Antritte nur unter 6 Std. */
function egPaceRows(z, feld){
  const R = [], n = (k, l, lo, hi, art) => R.push({k, l, lo, hi, art});
  if (feld) { const lo = Math.max(50, z.hi - 25); n('feld', 'Im Feld (Ø)', lo, Math.max(lo + 5, z.hi - 15), 'von'); if (!z.lang) { n('fuehr', 'Führung, Lücken schließen', 95, 105, 'kurz'); n('antr', 'Antritte, kurze Rampen (unter 1 Min.)', 110, 130, 'kurz'); } }
  n('h1', z.tev > 60 ? 'Erste Stunde, auch am Anstieg' : 'Ganze Strecke, auch am Anstieg', 0, z.hi, 'bis'); n('flach', feld ? 'Flach, allein im Wind' : 'Flach', z.lo, z.hi, 'von');
  if (z.tev > 60) { if (z.lang) { n('c1', 'Anstiege bis zur Hälfte', 0, z.c1, 'bis'); n('c2', 'Anstiege ab der Hälfte', 0, z.c2, 'bis'); } else n('cl', 'Anstiege nach der 1. Stunde', 0, z.cl, 'bis'); }
  return R;
}
const EG_FELDK = ['feld', 'fuehr', 'antr'], egPaceWert = (w, r) => r.art === 'bis' ? w.bis(r.hi) : r.art === 'kurz' && w.np ? 'kurz hart' : w.von(r.lo, r.hi);
const egFeldSatz = lang => 'Obergrenzen gelten für gleichmäßiges Fahren.' + (lang ? '' : ' Führung und Antritte dürfen kurz darüber liegen.');
/* Strecke in lückenlose Abschnitte teilen: Anstiege ab 3 Min. (findClimbs), Abfahrten ab 2 % Gefälle und 1 km (spiegelbildlich, Unterbrechung bis 500 m),
   der Rest „flach und wellig“. Fahrzeit aus dem Rechenmodell mit konstanter Arbeitsleistung, passend zur Eventdauer. Bei mehreren Runden: eine Runde (runde).
   Dasselbe gilt für 24-Stunden-Rennen, deren Strecke nur eine Runde ist (unter 10 km/h im Schnitt): Dort sind Zeiten je Abschnitt unbekannt (ohneZeit). */
function egAbschn(p, r){
  const c = p.course; if (!c || !c.seg || !c.seg.length || !r) return null;
  const seg = c.seg, n = seg.length, L = c.laps || 1, z = egPaceZ(r), kg = kgOf(p), m = kg + MODEL.extra, cda = MODEL.cda0 * Math.pow(kg / 75, .312) * (DRAFT[p.draft] || DRAFT.grp)[0];
  let lo = 5, hi = 1500; for (let i = 0; i < 40; i++) { const q = (lo + hi) / 2; if (courseTime(q, p, kg).sec > r.tev * 60) lo = q; else hi = q; }
  const ohneZeit = L === 1 && p.dist / (r.tev / 60) < 10, runde = L > 1 || ohneZeit, D = [0], T = [0], E = [c.e0 || 0], vC = {};
  seg.forEach(([l, g], i) => { const v = vC[g] || (vC[g] = g <= -20 ? spdAt(0, g / 1000, m, cda) : Math.min(spdAt(hi, g / 1000, m, cda), MODEL.vmax)); D.push(D[i] + l); T.push(T[i] + l / v); E.push(E[i] + l * g / 1000); });
  const f = r.tev / L / T[n]; for (let i = 0; i <= n; i++) T[i] *= f; /* auf die Eventdauer genau */
  const idx = d => { let i = 0; while (i < n && D[i] < d - 1) i++; return i; }, K = Array(n).fill('f');
  (r.climbs || []).filter(k => k.min >= 3).forEach((k, j) => { for (let i = idx(k.km * 1000), e = idx(k.km * 1000 + k.len); i < e; i++) K[i] = 'c' + j; });
  { let a = -1, e = -1; const zu = () => { if (a >= 0 && D[e] - D[a] >= 1000) for (let i = a; i < e; i++) K[i] = 'd' + a; a = -1; };
    for (let i = 0; i < n; i++) { const g = seg[i][1]; if (K[i] !== 'f') zu(); else if (g <= -20) { if (a < 0) a = i; e = i + 1; } else if (a >= 0 && !(g < 30 && D[i + 1] - D[e] <= 500)) zu(); } zu(); }
  /* Zwischenstücke unter 500 m neben einer Abfahrt gehören zu ihr, sonst zerfällt die Liste */
  for (let i = 0; i < n;) { let j = i; while (j < n && K[j] === K[i]) j++; if (K[i] === 'f' && D[j] - D[i] < 500) { const k = i && K[i - 1][0] === 'd' ? K[i - 1] : j < n && K[j][0] === 'd' ? K[j] : ''; if (k) for (let q = i; q < j; q++) K[q] = k; } i = j; }
  /* Als Abfahrt zählt nur, was auch im Mittel mindestens 2 % fällt (Ötztaler km 0 bis 31: im Mittel 1,8 %, dort wird getreten) */
  for (let i = 0; i < n;) { let j = i; while (j < n && K[j] === K[i]) j++; if (K[i][0] === 'd' && (E[j] - E[i]) / (D[j] - D[i]) > -.02) K.fill('f', i, j); i = j; }
  const A = []; for (let i = 0; i < n;) { let j = i; while (j < n && K[j] === K[i]) j++; A.push({k:K[i][0], a:i, b:j}); i = j; }
  const out = [], neu = (k, a, b, o) => out.push({k, a, b, km0:D[a] / 1000, km1:D[b] / 1000, min:T[b] - T[a], t0:T[a], hm:E[b] - E[a], g:(E[b] - E[a]) / (D[b] - D[a]), ...o});
  A.forEach(({k, a, b}) => {
    if (k === 'd') return neu(k, a, b, {});
    if (k === 'f') { const up = []; for (let i = a; i < b; i++) if (seg[i][1] >= 20) up.push(T[i]); const ph = t => t < 60 ? 0 : !z.lang || t < z.tev / 2 ? 1 : 2;
      return neu(k, a, b, {z:z.hi, kurz:runde ? (up.length ? [1] : []) : [0, 1, 2].filter(q => up.some(t => ph(t) === q))}); }
    if (runde) return neu(k, a, b, {z:z.tev <= 60 ? z.hi : z.lang ? z.c1 : z.cl}); /* Runden: Zeitgrenzen stehen als Satz über der Liste */
    /* Zeitgrenzen im Anstieg: teilen, wenn beide Teile mindestens 5 Min. dauern, sonst gilt der Wert des längeren */
    const S = [a, ...[60, z.lang ? z.tev / 2 : 0].filter(t => t > T[a] && t < T[b]).map(t => { let i = a; while (T[i] < t) i++; return i > a && t - T[i - 1] < T[i] - t ? i - 1 : i; }), b], Q = [];
    for (let i = 0; i + 1 < S.length; i++) if (S[i + 1] > S[i]) Q.push({a:S[i], b:S[i + 1], z:egGrenze(z, (T[S[i]] + T[S[i + 1]]) / 2)});
    for (let i; Q.length > 1 && (i = Q.findIndex(q => T[q.b] - T[q.a] < 5)) >= 0;) { const N = [i - 1, i + 1].filter(j => Q[j]).sort((x, y) => T[Q[y].b] - T[Q[y].a] - T[Q[x].b] + T[Q[x].a])[0], q = Q[N], w = Q[i]; q.a = Math.min(q.a, w.a); q.b = Math.max(q.b, w.b); Q.splice(i, 1); }
    Q.forEach((q, i) => neu(k, q.a, q.b, {z:q.z, teil:Q.length > 1 ? i + 1 : 0, erst:T[q.b] <= 60.5 || z.tev <= 60}));
  });
  return {A:out, D, E, T, z, L, runde, ohneZeit, P:hi};
}
const egZone = v => { const q = znRow(v); return {q, c:'wkz' + q.k.slice(1)}; };
/* Anzeige einer Grenze: Watt oder, ohne Leistungsmesser, der Zonenname */
function egPw(p){ const np = noPwr(), est = !np && hkEst(p), W = v => Math.round(p.ftp * v / 100), vor = est ? '≈ ' : '';
  return {np, est, bis:v => np ? `bis ${egZone(v).q.n}` : `bis ${vor}${W(v)} W`, von:(a, b) => np ? egZone(b).q.n : `${vor}${W(a)}–${W(b)} W`, rpe:v => np || est ? `Empfinden ${egZone(v).q.rpe} von 10` : ''}; }
/* Höhenprofil, eingefärbt nach der Zone der Obergrenze (dieselbe Farbe wie in der Liste). Nummern der Abschnitte direkt über der Fläche, wo sie in die Breite passen */
function egProfil(X){
  const W = 340, H = 168, l = 34, re = 6, T = 20, B = 18, pw = W - l - re, ph = H - T - B, km = X.D[X.D.length - 1] / 1000, lo = Math.floor((Math.min(...X.E) - 5) / 10) * 10, hi = Math.max(lo + 80, Math.ceil((Math.max(...X.E) + 5) / 10) * 10);
  const x = d => l + d / km * pw, y = v => T + ph * (1 - (v - lo) / (hi - lo)), base = T + ph, st = Math.max(1, Math.ceil(X.D.length / 300)); let s = '', t = '';
  X.A.forEach((q, i) => { let d = `M${x(q.km0).toFixed(1)},${base}`; for (let k = q.a; k <= q.b; k++) { if (k === q.a || k === q.b || k % st === 0) d += `L${x(X.D[k] / 1000).toFixed(1)},${y(X.E[k]).toFixed(1)}`; }
    s += `<path d="${d}L${x(q.km1).toFixed(1)},${base}Z" class="eg-fl ${q.k === 'd' ? 'eg-ab' : egZone(q.z).c}"/>`;
    const b = x(q.km1) - x(q.km0), tx = String(i + 1), tw = tx.length * 6.4 + 1, xm = (x(q.km0) + x(q.km1)) / 2; if (b < tw) return;
    let mx = -1e9; for (let k = q.a; k <= q.b; k++) if (Math.abs(x(X.D[k] / 1000) - xm) <= Math.max(tw / 2, .6 * km / pw)) mx = Math.max(mx, X.E[k]); if (mx < -1e8) mx = X.E[Math.round((q.a + q.b) / 2)];
    t += `<text x="${xm.toFixed(1)}" y="${Math.max(11, y(mx) - 4).toFixed(1)}" text-anchor="middle" class="eg-pl">${tx}</text>`; });
  const sch = km > 160 ? 50 : km > 80 ? 25 : km > 40 ? 10 : km > 16 ? 5 : km > 8 ? 2 : 1, xt = []; for (let v = 0; v <= km && x(v) < W - re - 58; v += sch) xt.push(v);
  return `<svg viewBox="0 0 ${W} ${H}" class="eg-prof" role="img" aria-label="Höhenprofil mit Leistungsbereich je Abschnitt">${[lo, Math.round((lo + hi) / 20) * 10, hi].map(v => `<line x1="${l}" x2="${W - re}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="eg-gl"/><text x="${l - 4}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" class="eg-t">${v}</text>`).join('')}${s}${t}
    ${xt.map(v => `<text x="${x(v).toFixed(1)}" y="${H - 4}" text-anchor="${v ? 'middle' : 'start'}" class="eg-t">${v}</text>`).join('')}<text x="${W - re}" y="${H - 4}" text-anchor="end" class="eg-t">${Math.round(km)} km</text></svg>`;
}
function egLegende(L, ab){ const da = [...new Map(L.map(v => [egZone(v).c, egZone(v).q.n])).entries()].sort(); return `<div class="eg-leg">${da.map(([c, n]) => `<span><i class="${c}"></i><span>${n}</span></span>`).join('')}${ab ? '<span><i class="eg-ab"></i><span>rollen lassen</span></span>' : ''}</div>`; }
function egListe(X, w, feld){
  const min = v => v < 1 ? 'unter 1 Min.' : v >= 59.5 ? `etwa ${hm2(Math.round(v))} Std.` : `etwa ${Math.round(v)} Min.`, km = v => f1(v), z = X.z;
  return `<div class="eg-li">${X.A.map((q, i) => {
    const kz = q.kurz || [], ks = kz.includes(1) || kz.includes(2) ? `<span>Kurze Anstiege</span> ${[kz.includes(1) ? (kz.includes(0) ? '<span>nach der 1. Stunde</span> ' : '') + `<span>${w.bis(z.lang ? z.c1 : z.cl)}</span>` : '', kz.includes(2) ? (kz.length > 1 ? '<span>ab der Hälfte</span> ' : '') + `<span>${w.bis(z.c2)}</span>` : ''].filter(Boolean).join(', ')}` : '';
    const zu = q.k === 'd' ? '' : [q.k === 'f' ? ks : q.teil && q.erst ? 'Noch in der 1. Stunde' : '', w.rpe(q.z)].filter(Boolean).map(t => `<span>${t}</span>`).join(' · ');
    return `<div class="eg-ze eg-se"><i class="${q.k === 'd' ? 'eg-ab' : egZone(q.z).c}"></i><span class="eg-nr">${i + 1}</span><div class="min-w-0"><p class="font-semibold">${q.k === 'c' ? 'Anstieg' : q.k === 'd' ? 'Abfahrt' : feld ? 'Flach und wellig, allein im Wind' : 'Flach und wellig'}${q.teil ? `, Teil ${q.teil}` : ''}</p><p class="text-xs" style="color:var(--mute)"><span>km ${km(q.km0)}–${km(q.km1)}</span>${q.k === 'c' ? ` · <span>${lang() === 'en' ? f1(q.g * 100).replace(',', '.') + '%' : f1(q.g * 100) + ' %'}</span>` : ''}${X.ohneZeit ? '' : ` · <span class="eg-nb">${min(q.min)}</span>`}</p>${zu ? `<p class="text-xs" style="color:var(--mute)">${zu}</p>` : ''}</div><b class="eg-we${q.k === 'd' ? ' eg-mu' : ''}">${q.k === 'd' ? 'rollen' : q.k === 'c' ? w.bis(q.z) : w.von(z.lo, z.hi)}</b></div>`; }).join('')}</div>`;
}
/* Ohne Streckenprofil: die Regeln als Balken auf einer Skala von 0 bis 100 % FTP */
function egRegeln(z, w, feld){
  const R = egPaceRows(z, feld).filter(r => !EG_FELDK.includes(r.k)).map(r => [r.l, r.lo, r.hi, egPaceWert(w, r)]); /* Feldzeilen stehen darüber als Text, die Skala endet bei 100 % */
  return `<div class="eg-re">${R.map(([l, a, b, t]) => `<div><div class="flex items-baseline justify-between gap-2"><span class="text-sm">${l}</span><b>${t}</b></div><div class="eg-rb" aria-hidden="true"><i class="${egZone(b).c}" style="left:${a}%;width:${b - a}%"></i></div>${w.rpe(b) ? `<p class="mt-1 text-xs" style="color:var(--mute)">${w.rpe(b)}</p>` : ''}</div>`).join('')}</div>`;
}
/* Fertig übersetzten Text (data-noi18n) an Zahlen nicht umbrechen: „1 Min.“, „6–8 von 10“ */
const egNb = t => t.replace(/(\d) (von|of) (?=\d)/g, '$1\u00a0$2\u00a0').replace(/(\d) (?=min\b)/gi, '$1\u00a0');
/* Feldzeilen über Höhenprofil oder Regelbalken */
const egFeldZ = (z, w) => `<div class="mt-3">${egPaceRows(z, true).filter(r => EG_FELDK.includes(r.k)).map(r => `<div class="eg-bz"><p class="text-sm" data-noi18n>${esc(egNb(trTxt(r.l)))}</p><b>${egPaceWert(w, r)}</b>${r.art === 'von' && w.rpe(r.hi) ? `<span>${w.rpe(r.hi)}</span>` : ''}</div>`).join('')}</div>`;
/* x: Event der Saison (efPick) oder {main, pp, r} des Hauptevents */
function egPace(x){
  const p = x.pp, r = x.r, z = egPaceZ(r), w = egPw(p), X = egAbschn(p, r), S0 = S.p, tgt = x.main ? pcTgt(p) : 0, src = x.main ? S0 : evSrc(S0, x), kind = evKindOf(src, x.name), lt = p.lthr || 0, hr = lt && (w.np || pwMix()) ? evHrPct(r.tev).map(v => Math.round(lt * v / 100)) : null;
  const L = X ? X.L : 1, W = [z.hi].concat(X ? X.A.filter(q => q.z).map(q => q.z) : z.tev <= 60 ? [] : z.lang ? [z.c1, z.c2] : [z.cl]), P = (t, c) => `<p class="${c || 'mt-2 text-sm'}">${t}</p>`;
  const satz = paceTxt(p, r), felder = egFeld(kind, src), ohneW = felder ? '<b>Ohne Windschatten:</b> ' : '';
  const info = `${w.np ? `<p><b>Für Fahrten mit Leistungsmesser:</b> ${ohneW}<span>${satz}</span></p>` : ''}<p${w.np ? ' class="mt-2"' : ''}>Grundlage: haltbarer Anteil der FTP über die erwartete Fahrzeit (IF ≈ 1 − 0,10 · ln Std., ab 3 Std. mit Abschlag für nachlassende Ermüdungsresistenz).${x.prio === 'C' ? ' Bei einem C-Rennen darfst du ruhig mutiger fahren und testen, was geht.' : ''}</p>${X ? '<p class="mt-2">Einzeln stehen Anstiege ab etwa 3 Min. und Abfahrten ab 1 km mit mindestens 2 % Gefälle. Die Fahrzeiten je Abschnitt rechnet die App mit gleichmäßiger Leistung, passend zur erwarteten Eventdauer. Die Farbe zeigt die Leistungszone der Obergrenze.</p>' : ''}`;
  return `<div>${egKachel([[tgt ? 'Zielzeit' : w.np ? 'Fahrzeit nach heutigem Stand' : 'Fahrzeit mit heutigem FTP', `${hm2(tgt || r.tev)} Std.`], ['Strecke', `${f1(p.dist)} km`], p.hm ? ['Höhenmeter', egEn(`${Number(p.hm).toLocaleString('de-DE')} hm`, `${Number(p.hm).toLocaleString('en-US')} m`)] : null])}</div>
    ${tgt && Math.abs(tgt - r.tev) > 2 ? P(`Der Pacing-Plan rechnet mit etwa ${hm2(r.tev)} Std. Fahrzeit.`, 'mt-2 text-xs') : ''}${w.est ? P('Vorläufig, FTP geschätzt', 'mt-2 text-xs font-semibold') : ''}
    ${felder ? egFeldZ(z, w) : ''}
    ${X ? `${X.runde ? P(L > 1 ? `Höhenprofil einer Runde, gefahren werden ${L} Runden` : 'Höhenprofil einer Runde', 'mt-3 text-xs') : ''}${egProfil(X)}<p class="mt-1 text-xs" style="color:var(--mute)">Zahlen = Abschnitte unten</p>${egLegende(W, X.A.some(q => q.k === 'd'))}` : egRegeln(z, w, felder) + egLegende(W)}
    ${w.np ? P('Ohne Leistungsmesser fährst du nach Zone und Empfinden (0 bis 10).') : P(`${ohneW}<span>${satz}</span>`)}
    ${hr ? P(`<b>Puls über das ganze Event: ${hr[0]} bis ${hr[1]} bpm.</b> Steigt der Puls spät bei gleichem Tempo, zählt dein Empfinden.`) : ''}
    ${felder ? P(egFeldSatz(z.lang)) : ''}
    ${X ? '' : fnKlein(x.main ? 'Mit der GPX-Datei der Strecke zeigt die App hier das Höhenprofil mit einer Obergrenze für jeden Anstieg. Du lädst sie beim Bearbeiten des Events hoch.' : 'Das Höhenprofil gibt es nur für den Saisonhöhepunkt.')}
    ${X ? `<h3 class="eyebrow mt-5">Abschnitte</h3>${X.runde && z.tev > 60 ? P(`In der ersten Stunde auch am Anstieg nur <span>${w.bis(z.hi)}</span>.${z.lang ? ` Ab der Hälfte der Fahrzeit am Anstieg nur <span>${w.bis(z.c2)}</span>.` : ''}`, 'mt-1 text-sm') : ''}${X.A.some(q => q.k === 'd') ? P('Abfahrten: rollen lassen, bei Bedarf locker mittreten.', 'mt-1 text-sm') : ''}${egListe(X, w, felder)}${p.course.builtin ? fnKlein('Das Profil ist aus Pass- und Ortsdaten rekonstruiert, einzelne Abschnitte können abweichen.') : ''}` : ''}
    ${infoK('Wie wird das berechnet?', info)}`;
}
function egPacePage(){
  const p = S.p, L = efList(p), r = evProfile(p);
  if (L.length < 2) return r ? `<section class="panel p-4">${egPace({main:true, name:p.eventName, prio:'A', pp:p, r})}</section>` : egOhneStrecke('Mit Distanz und Höhenmetern rechnet die App aus, wie du dir die Kraft einteilst.');
  const x = efPick(p);
  return `<section class="panel p-4"><p class="eyebrow mb-2">Pacing je Event</p>${efChips(L, x)}<p class="mt-3 text-sm"><b data-noi18n>${esc(x.name)}</b>, <span>${fmt(x.date)}</span> · <span>${EVTY[x.r.ty][0]}</span>, <span>ca. ${hm2(x.r.tev)} Std.</span></p><div class="mt-3">${egPace(x)}</div></section>`;
}

/* ---------- Ernährung am Renntag ---------- */
/* Mengen je Stunde, eine Quelle für Tabelle, Packliste und Grafik. art: was in der Stunde dran ist (Riegel .5 = halber Riegel oder halbe Banane) */
function egFuelD(p, pr){
  const tev = pr.tev, hrs = Math.max(1, Math.ceil(tev / 60)), tgt = tev > 150 ? 80 : tev > 75 ? 45 : 20;
  /* Gramm pro Stunde laut Tabelle, letzte angefangene Stunde anteilig: Gesamtmenge = Summe der Tabelle */
  const hG = h => { const full = tgt < 60 ? (h === 1 ? 30 : 45) : h === 1 ? 65 : 80, fr = Math.min(1, Math.max(0, tev - (h - 1) * 60) / 60); return Math.round(full * fr / 5) * 5; };
  const H = Array.from({length:hrs}, (_, k) => k + 1), tot = Math.round(H.map(hG).reduce((q, x) => q + x, 0) / 10) * 10;
  const art = h => ({fl:1, gel:tgt >= 60 && (h === 1 || h % 3 !== 0) ? 1 : 0, bar:tgt < 60 || h === 1 ? 0 : h % 3 === 0 ? 1 : .5}), sum = k => H.reduce((q, h) => q + art(h)[k], 0);
  return {tev, hrs, tgt, hG, H, tot, art, gelsN:sum('gel'), bars:Math.ceil(sum('bar'))};
}
function egFuelSvg(D, st){
  const n = Math.min(12, D.hrs), W = 340, l = 54, b0 = 98, mx = 90, bw = (W - l) / n, Y = v => b0 - v / mx * 78, H = D.H.slice(0, n), K = [['bottle', 'fl', 'Flasche'], ['gel', 'gel', 'Gel'], ['bar', 'bar', 'Riegel']].filter(([, k]) => H.some(h => D.art(h)[k])), hh = b0 + 24 + K.length * 24, jede = Math.ceil(38 / bw), z = Math.min(18, bw - 3);
  const sym = (k, x, y, s) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s / 24).toFixed(3)})" class="eg-sy">${FIC[k]}</g>`;
  return `<div class="eg-rt">${egKachel([[egEn('Kohlenhydrate', 'Carbs'), `≈ ${D.tot} g`], ['Füllungen', D.hrs], ['Je Stunde', `${D.tgt} g`]])}
    <p class="mt-3 text-xs" style="color:var(--mute)">Gramm je Stunde, darunter was dran ist</p>
    <svg viewBox="0 0 ${W} ${hh}" class="eg-fu" role="img" aria-label="Kohlenhydrate je Stunde, insgesamt etwa ${D.tot} g">${[0, 40, 80].map(v => `<line x1="${l}" x2="${W}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="eg-gl"/><text x="${l - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="eg-t">${v}</text>`).join('')}
      ${H.map((h, i) => { const g = D.hG(h), x = l + i * bw; return `<rect x="${(x + 2).toFixed(1)}" y="${Y(g).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${(b0 - Y(g)).toFixed(1)}" class="eg-bar"/><text x="${(x + bw / 2).toFixed(1)}" y="${(b0 - Y(g) >= 18 ? Y(g) + 13 : Y(g) - 4).toFixed(1)}" text-anchor="middle" class="eg-pl${b0 - Y(g) >= 18 ? ' eg-pi' : ''}">${g}</text>${i % jede || x + 32 > W ? '' : `<text x="${(x + 2).toFixed(1)}" y="${b0 + 14}" class="eg-t">${tAdd(st, i * 60)}</text>`}`; }).join('')}
      <line x1="${l}" x2="${W}" y1="${Y(D.tgt).toFixed(1)}" y2="${Y(D.tgt).toFixed(1)}" class="eg-zl"/>
      ${K.map(([ic, k, name], j) => { const y = b0 + 24 + j * 24, su = k === 'gel' ? D.gelsN : k === 'bar' ? D.bars : 0; return `<text x="0" y="${y + 13}" class="eg-t">${su ? `${su} ${k === 'gel' && su > 1 ? 'Gels' : name}` : name}</text>${H.map((h, i) => { const a = D.tev - (h - 1) * 60 < 20 && h > 1 ? 0 : D.art(h)[k] /* unter 20 Min. Rest: nichts mehr */, x = l + i * bw + bw / 2; return !a ? '' : a === 1 ? sym(ic, x - z / 2, y, z) : `<text x="${x.toFixed(1)}" y="${y + 14}" text-anchor="middle" class="eg-pl">½</text>`; }).join('')}`; }).join('')}</svg>
    <div class="eg-leg"><span><i class="eg-lz"></i><span>Ziel pro Stunde</span></span>${D.bars ? `<span>½ = halber Riegel oder halbe Banane</span>` : ''}</div>
    ${D.tev > 150 ? '<p class="mt-2 text-sm"><b>Salz:</b> bei Hitze regelmäßig etwas Salziges, zum Beispiel Sportgetränk, Brezeln oder Salztabletten nach Packungsangabe.</p>' : ''}${D.hrs > 12 ? `<p class="mt-2 text-sm">Ab der 13. Stunde weiter wie oben, etwa ${D.tgt} g pro Stunde.</p>` : ''}</div>`;
}
/* Ein Schritt des Renntags als aufklappbare Zeile: Uhrzeit, was, Menge */
const egSchritt = (when, title, what, ic, menge) => `<details class="eg-st"><summary><span class="eg-ic">${ic ? fic(ic, 22) : ''}</span><span class="min-w-0"><span class="block text-xs" style="color:var(--mute)">${when}</span><span class="block font-semibold">${title}</span></span><b class="eg-we">${menge || ''}</b><span class="eg-pf" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></span></summary><div class="eg-in">${what}</div></details>`;
