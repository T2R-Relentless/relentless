/* ---------- F90 „Passt der Plan noch?“: Anzeige ----------
   Alle Funktionen lesen nur den gespeicherten Stand (ppSt, 46c) und geben ohne Stand '' zurück: Karte auf „Heute“ (ppKarte, nur bei
   einem Vorschlag oder einer angenommenen Änderung), Zeile im Kasten „Plan:“ der Fahrtbewertung (ppZeile, ppZeileG), Wochenampel
   (ppAmpel) und Blockbilanz (ppBlockHtml).
   Absender: Vorschläge und Blockbilanz kommen von Caden, im Rahmen und mit der Kopfzeile seiner Karten (cocard, coNameZeile aus 48d,
   wie rccKarte in 31b). Die Sätze entstehen aus Regeln im Gerät, ohne KI und ohne Netz. Ist der Coach ausgeschaltet (coOn), steht
   derselbe Inhalt in einer neutralen Karte und „Ich“ wird zu „Die App“ (ppCa).
   Grafiken (ppG…): SVG, eckig, 1-px-Linien. Jede trägt die Klasse pp-g (eine Zeile in GA_REG, 27f): Teile mit pp-y wachsen nach oben,
   pp-x nach rechts, pp-e blenden am Ende ein. Zahlen und Beschriftungen stehen sofort. Beschriftungen in der Grafik kommen über ppL
   in der Sprache der App (data-noi18n), jede Grafik hat role="img" und ein aria-label mit den Werten.
   Wortlaut nach P-7: Zahlen ausgeschrieben, „Belastung“, „Fitness“, „Form“. Die Bedeutung steht immer im Wort, Farbe und
   Strichsymbol kommen nur dazu (Türkis, Blau, Navy; kein Gelb, kein Rot). ---------- */
const ppHm = m => { const n = Math.max(0, Math.round(+m || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const ppN = (x, d) => (typeof x === 'number' && isFinite(x) ? Math.round(x) : d);
const ppTag = j => DAYS[j >= 0 && j <= 6 ? Math.floor(j) : 0];
const PP_TYP = {sst:'Sweet Spot', thr:'Schwelle', vo2:'VO2max', long:'Long Ride', test:'Fitness-Check', race:'Rennen'};
/* Strichsymbole im eckigen Rahmen: ok (Haken), auge (beobachten), ab (Linie knickt nach unten weg), auf (Linie knickt nach oben weg), vor (Pfeil), aus (Strich) */
const PP_SYM = {
  ok:'<path d="M6.5 12.5l3.5 3.5 7.5-8"/>',
  auge:'<path d="M4.5 12c2-3.3 4.5-5 7.5-5s5.5 1.7 7.5 5c-2 3.3-4.5 5-7.5 5s-5.5-1.7-7.5-5z"/><circle cx="12" cy="12" r="2"/>',
  ab:'<path d="M5 9h6l6 7"/><path d="M17 11.5V16h-4.5"/><path d="M12.5 9H19" stroke-dasharray="1.5 2"/>',
  auf:'<path d="M5 15h6l6-7"/><path d="M17 12.5V8h-4.5"/><path d="M12.5 15H19" stroke-dasharray="1.5 2"/>',
  vor:'<path d="M6 12h11M13 8l4 4-4 4"/>',
  aus:'<path d="M7 12h10"/>'
};
const ppIco = k => `<svg class="pp-i" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><rect x=".75" y=".75" width="22.5" height="22.5"/>${PP_SYM[k] || PP_SYM.aus}</svg>`;
/* Richtung eines Zeichens: Pfeil nach unten (hinter), Strich (im Plan), Pfeil nach oben (voraus) – immer mit Wort */
const ppPfeil = r => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="square" aria-hidden="true">${r < 0 ? '<path d="M8 3v10M4 9l4 4 4-4"/>' : r > 0 ? '<path d="M8 13V3M4 7l4-4 4 4"/>' : '<path d="M3 8h10"/>'}</svg>`;

/* Grund eines Urteils als Satz (u.gr). Unbekannte Gründe ergeben keinen Satz. */
function ppGrund(u){
  const j = u.j, pz = 'Du hast den Umfang erhöht. Mit „Zurücknehmen“ gilt wieder der Plan wie vorher.', wt = 'Fahr die nächste harte Einheit nur, wenn du dich frisch fühlst, sonst locker.', G = {
    passt:'Zeit und Schlüsseleinheiten liegen im Plan.',
    zeit:'Du liegst etwas unter dem geplanten Umfang. Die App schaut weiter hin, zu tun ist nichts.',
    zeit2:'Du liegst deutlich unter dem geplanten Umfang. Die App schaut weiter hin, zu tun ist nichts.',
    mehr:'Du fährst etwas mehr als geplant. Die App schaut weiter hin, zu tun ist nichts.',
    unter:'Eine harte Einheit lag unter dem Ziel. Das kann ein einzelner Tag sein, die App schaut weiter hin.',
    last:'Deine Belastung liegt deutlich über dem Plan.',
    fit:'Deine Fitness ist in 7 Tagen sehr schnell gestiegen. Das kostet Erholung.',
    locker:'Die lockere Einheit entfällt. Der Plan läuft unverändert weiter.',
    long:'Der Long Ride entfällt. Der Plan läuft unverändert weiter.',
    schl:u.st === 'beob' ? 'Eine Schlüsseleinheit fehlt noch oder war deutlich kürzer.' : 'Eine Schlüsseleinheit ist ausgefallen.',
    wieder:j != null ? `Die Einheit ist ausgefallen. Der Reiz kommt am ${ppTag(j)} wieder, zu tun ist nichts.` : 'Die Einheit ist ausgefallen. Der Reiz kommt nächste Woche wieder, zu tun ist nichts.',
    mehrf:'In den letzten Wochen sind mehrere Einheiten ausgefallen.',
    block:'Die Blockbilanz zeigt: Training und Plan laufen auseinander.',
    f42:'Die App hat die nächste Einheit bereits entlastet. Mehr ist nicht nötig.',
    krank:'Du warst krank. Ausgefallene Einheiten zählen nicht, der Plan wird gerade nicht bewertet.',
    pause:'Nach einer längeren Pause gilt der Wiedereinstieg. Der Plan wird gerade nicht bewertet.',
    urlaub:'Im Urlaub zählen ausgefallene Einheiten nicht. Der Plan wird gerade nicht bewertet.',
    einstieg:'Im Wiedereinstieg wird der Plan nicht bewertet.',
    taper:'Im Tapering wird der Plan nicht bewertet. Jetzt zählt Erholung.',
    event:'In der Eventwoche wird der Plan nicht bewertet.',
    regen:'In der Regeneration nach dem Event wird der Plan nicht bewertet.',
    daten:'Noch zu wenig Daten für ein Urteil. Ab 28 Tagen mit Fahrten prüft die App, ob der Plan noch passt.'
  };
  /* hl: über 120 % Belastung in Tapering, Eventwoche oder Regeneration (P-30, nur Text); pz: nach angenommenem „+10 %“ der Verweis auf „Zurücknehmen“ */
  const g = G[u.gr] || (u.st === 'daten' ? G.daten : u.st === 'passt' ? G.passt : '');
  return u.hl && g ? `${G.last} ${g}` : u.pz && g ? `${g} ${pz}` : u.wt && g ? `${g} ${wt}` : g;
}
/* Zahlen zum Urteil als Paare [Bezeichnung, Wert] für die Zeile nach der Fahrt. Es erscheint nur, was gespeichert ist. */
function ppFakten(u){
  const out = [];
  if (u.pm > 0 && u.dm >= 0) out.push(['Zeit diese Woche', `${ppHm(u.dm)} von ${ppHm(u.pm)} Std., ${ppN(u.zp, Math.round(u.dm / u.pm * 100))} %`]);
  if (u.bp > 0) out.push(['Belastung diese Woche', `${ppN(u.bp, 0)} % des Plans`]);
  if (Array.isArray(u.sk) && u.sk[1] > 0) out.push(['Schlüsseleinheiten', `${ppN(u.sk[0], 0)} von ${ppN(u.sk[1], 0)} gefahren`]);
  return out;
}

/* ---------- Grafiken ---------- */
const ppEn = () => typeof lang === 'function' && lang() === 'en';
const ppL = (de, en) => ppEn() ? en : de;
const ppR = v => String(Math.round(v * 10) / 10);
const ppKl = (v, a, b) => Math.max(a, Math.min(b, v));
const ppName = n => { try { return ppEn() && typeof trS === 'function' ? trS(String(n || '')) : String(n || ''); } catch (e) { return String(n || ''); } };
const ppSvg = (w, h, body, lab, cls) => `<svg class="pp-g${cls ? ' ' + cls : ''}" data-noi18n viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(lab)}">${body}</svg>`;
/* Legende: [Zeichen (s Umriss, i gefüllt, b Planbereich, m Marke), Text] */
const ppLeg = (L, fest) => `<p class="pp-lg"${fest ? ' data-noi18n' : ''}>${L.map(([c, t]) => `<span>${c ? `<i class="pp-lz pp-lz-${c}" aria-hidden="true"></i>` : ''}${t}</span>`).join('')}</p>`;
/* Wochen von…bis aus den Wochenständen: Soll-Belastung als Umriss, Ist gefüllt. Ausnahmewochen und Wochen ohne Stand bleiben leer (P-29).
   mini: ohne Beschriftung (Wochenampel). Ohne eine einzige Woche mit Soll: '' */
function ppGWochen(von, bis, mini){
  const q = ppSt(); if (!q || !ppObj(q.w) || !(von > 0) || !(bis >= von) || bis - von > 7) return '';
  const L = []; for (let k = von; k <= bis; k++) { const r = ppObj(q.w[k]) ? q.w[k] : null, da = !!r && r.pt > 0 && !r.ausn; L.push({k, da, pt:da ? +r.pt : 0, dt:da && r.dt > 0 ? +r.dt : 0}); }
  if (!L.some(r => r.da)) return '';
  const n = L.length, W = mini ? 64 : 200, H = mini ? 30 : 100, base = mini ? 29.5 : 80.5, hoch = mini ? 26 : 60, slot = W / n, bw = mini ? Math.min(9, slot - 5) : Math.min(28, slot - 14), max = Math.max(...L.map(r => Math.max(r.pt, r.dt))) || 1;
  const teil = L.map((r, i) => { const x = Math.round(slot * i + (slot - bw) / 2) + .5, mx = ppR(x + bw / 2), lab = mini ? '' : `<text x="${mx}" y="${H - 6}" text-anchor="middle">${ppL('W', 'W')}${r.k}</text>`;
    if (!r.da) return `<path class="pp-soll pp-dz" d="M${x} ${base}h${bw}"/>${mini ? '' : `<text x="${mx}" y="${base - 6}" text-anchor="middle">–</text>`}${lab}`;
    const hs = Math.max(1, r.pt / max * hoch), hi = r.dt / max * hoch;
    return `${hi > 0 ? `<rect class="pp-ist pp-y" x="${x}" y="${ppR(base - hi)}" width="${bw}" height="${ppR(hi)}"/>` : ''}<rect class="pp-soll" x="${x}" y="${ppR(base - hs)}" width="${bw}" height="${ppR(hs)}"/>${mini ? '' : `<text class="pp-tb" x="${mx}" y="${ppR(base - Math.max(hs, hi) - 5)}" text-anchor="middle">${Math.round(r.dt / r.pt * 100)} %</text>`}${lab}`; }).join('');
  const aria = ppL('Belastung je Woche, gefahren gegen Plan: ', 'Load per week, ridden against plan: ') + L.map(r => `${ppL('Woche', 'week')} ${r.k} ${r.da ? Math.round(r.dt / r.pt * 100) + ' %' : ppL('nicht bewertet', 'not assessed')}`).join(', ');
  return ppSvg(W, H, `<path class="pp-ax" d="M0 ${base}H${W}"/>${teil}`, aria, mini ? 'pp-gm' : '');
}
/* Reihe kleiner Kästchen: a von b gefüllt. G: je Woche [gefüllt, gesamt]; passt die Summe, stehen die Wochen in Gruppen. */
function ppGKaest(a, b, G, lab){
  a = ppKl(Math.round(+a || 0), 0, 40); b = ppKl(Math.round(+b || 0), 0, 40); if (!b) return ''; a = Math.min(a, b);
  const gr = Array.isArray(G) && G.length && G.reduce((s, g) => s + g[1], 0) === b && G.reduce((s, g) => s + g[0], 0) === a ? G.filter(g => g[1] > 0) : [[a, b]];
  const lu = 10, br = n => n * 12 + (n - 1) * 4, ges = gr.reduce((s, g) => s + br(g[1]), 0) + (gr.length - 1) * lu, f = Math.min(1, 320 / ges); let x = 0, out = '';
  gr.forEach(g => { for (let i = 0; i < g[1]; i++) { const xx = ppR(x * f + .5), s = ppR(11 * f); out += `${i < g[0] ? `<rect class="pp-ist pp-e" x="${xx}" y=".5" width="${s}" height="${s}"/>` : ''}<rect class="pp-soll" x="${xx}" y=".5" width="${s}" height="${s}"/>`; x += 16; } x += lu - 4; });
  return ppSvg(320, 13, out, lab, 'pp-gk');
}
/* Schmale Skala lo…hi mit markiertem Planbereich a…b und einer Marke für den eigenen Wert. t: Beschriftung eines Werts */
function ppGSkala(lo, hi, a, b, val, t, lab, neben){
  if (!(hi > lo) || typeof val !== 'number' || !isFinite(val)) return '';
  const X = v => ppKl((v - lo) / (hi - lo), 0, 1) * 320, xa = Math.round(X(a)) + .5, xb = Math.round(X(b)) - .5, xv = ppKl(Math.round(X(val)), 1.5, 318.5);
  const tx = (x, s) => `<text x="${ppR(ppKl(x, 0, 320))}" y="30" text-anchor="${x < 14 ? 'start' : x > 306 ? 'end' : 'middle'}">${s}</text>`;
  return ppSvg(320, 32, `<path class="pp-ax" d="M0 10.5H320"/><rect class="pp-band pp-x" x="${xa}" y="6.5" width="${ppR(Math.max(1, xb - xa))}" height="8"/>${tx(xa, t(a))}${tx(xb, t(b))}<rect class="pp-mk pp-e" x="${ppR(xv - 1.5)}" y="1" width="3" height="19"/>`, lab, neben ? 'pp-gn' : '');
}
/* Balkenpaare je Zeile: bisher (Umriss) gegen neu (gefüllt), mit den Zeiten. L: [{l, von, auf}] in Minuten; w: [Wort für Umriss, Wort für gefüllt] */
function ppGPaare(L, w){
  L = (L || []).filter(r => r && r.von > 0 && r.auf > 0).slice(0, 4); if (!L.length) return '';
  const lb = L.some(r => r.l), x0 = lb ? 66 : .5, x1 = 272, max = Math.max(...L.map(r => Math.max(r.von, r.auf))), rh = 38, B = m => Math.max(2, Math.round(m / max * (x1 - x0)));
  const body = L.map((r, i) => { const y = i * rh + 4; return `${lb ? `<text x="0" y="${y + 18}">${esc(r.l)}</text>` : ''}<rect class="pp-soll" x="${x0}" y="${y + .5}" width="${B(r.von)}" height="10"/><text x="${ppR(x0 + B(r.von) + 6)}" y="${y + 9.5}">${ppHm(r.von)}</text><rect class="pp-ist pp-x" x="${x0}" y="${y + 16.5}" width="${B(r.auf)}" height="10"/><text class="pp-tb" x="${ppR(x0 + B(r.auf) + 6)}" y="${y + 25.5}">${ppHm(r.auf)}</text>`; }).join('');
  const aria = L.map(r => `${r.l ? r.l + ': ' : ''}${w[0]} ${ppHm(r.von)} ${ppL('Std.', 'h')}, ${w[1]} ${ppHm(r.auf)} ${ppL('Std.', 'h')}`).join('; ');
  return ppSvg(320, L.length * rh, body, aria) + ppLeg([['s', esc(w[0])], ['i', esc(w[1])], ['', ppL('Zeiten in Std.', 'Times in h')]], true);
}
/* Einheit vorher und nachher zu einem Vorschlag für einen einzelnen Tag (Entlastung, Ersatz). Nur gelesen, nichts wird geändert. */
function ppVorNach(v){
  try {
    if (!Array.isArray(S.plan) || (v.pw > 0 && v.pw !== S.wk) || !(v.j >= 0 && v.j <= 6)) return null;
    const x = S.plan[v.j]; if (!ppObj(x)) return null;
    if (v.st === 'ja') return ppObj(x.orig) && typeof v.sn === 'number' && aeSig(x) === v.sn ? {vor:x.orig, nach:x} : null;
    if (typeof v.sb === 'number' && aeSig(x) !== v.sb) return null;
    const n = v.art === 'ersatz' ? v.neu : v.lk && HARD.includes(x.t) ? mvEasy(x) : (exeSoftOf(x) || {}).x;
    return ppObj(n) && n.m > 0 ? {vor:x, nach:n} : null;
  } catch (e) { elog(e); return null; }
}
/* Wochenstreifen: sieben Tage als Balken nach Dauer (Schlüsseleinheiten gefüllt, lockere als Umriss), der geänderte Tag im Rahmen:
   vorher gestrichelt, nachher gefüllt. Darunter beide Fassungen mit Namen und Dauer. */
function ppGStreifen(v){
  const q = ppVorNach(v); if (!q) return '';
  const j = v.j, ja = v.st === 'ja', w = ja ? ['Vorher', 'Jetzt'] : ['Bisher', 'Vorschlag'], M = x => ppObj(x) && x.m > 0 && x.t !== 'rest' ? +x.m : 0;
  const max = Math.max(1, ...S.plan.map(M), M(q.vor), M(q.nach)), slot = 320 / 7, bw = 22, base = 62.5, H = m => Math.max(3, m / max * 48), kurz = i => ppL(DAYS[i].slice(0, 2), RC_WD_EN[i].slice(0, 3));
  const body = [0, 1, 2, 3, 4, 5, 6].map(i => { const x = Math.round(slot * i + (slot - bw) / 2) + .5, mx = ppR(x + bw / 2), t = `<text${i === j ? ' class="pp-tb"' : ''} x="${mx}" y="78" text-anchor="middle">${kurz(i)}</text>`;
    if (i === j) { const hv = H(M(q.vor)), hn = H(M(q.nach)); return `<rect class="pp-rahm" x="${ppR(slot * i + 1.5)}" y=".5" width="${ppR(slot - 3)}" height="83"/><rect class="pp-ist pp-y" x="${x}" y="${ppR(base - hn)}" width="${bw}" height="${ppR(hn)}"/><rect class="pp-soll pp-str" x="${x}" y="${ppR(base - hv)}" width="${bw}" height="${ppR(hv)}"/>${t}`; }
    const p = S.plan[i], m = M(p); if (!m) return `<path class="pp-soll pp-dz" d="M${x} ${base}h${bw}"/>${t}`;
    return `<rect class="${ppSchl(p) ? 'pp-ist pp-dz' : 'pp-soll pp-dz'}" x="${x}" y="${ppR(base - H(m))}" width="${bw}" height="${ppR(H(m))}"/>${t}`; }).join('');
  const zeit = x => `${ppHm(M(x))} ${ppL('Std.', 'h')}`, aria = `${ppL(DAYS[j], RC_WD_EN[j])}: ${ppL(w[0], ja ? 'before' : 'so far')} ${ppName(q.vor.n)}, ${zeit(q.vor)}; ${ppL(w[1], ja ? 'now' : 'suggestion')} ${ppName(q.nach.n)}, ${zeit(q.nach)}`;
  const zl = (c, l, x) => `<li><i class="pp-lz pp-lz-${c}" aria-hidden="true"></i><span class="pp-vl">${l}</span><span class="pp-vn">${esc(String(x.n || '').replace(/ \(reduziert\)$/, ''))}</span><b data-noi18n>${zeit(x)}</b></li>`;
  return ppSvg(320, 84, body, aria, 'pp-gs') + `<ul class="pp-vv">${zl('d', w[0], q.vor)}${zl('i', w[1], q.nach)}</ul>`;
}
/* Fortschritt der Woche neben der Zeile nach der Fahrt: gefahren von Soll (P-3) */
function ppZeileG(e, w, i){
  try {
    const u = ppU(); if (!u || u.an !== 'fahrt' || !e || u.pw !== w || u.ti !== i || !(u.pm > 0) || !(u.dm >= 0) || !['passt', 'beob', 'vor'].includes(u.st)) return '';
    const pz = ppN(u.zp, Math.round(u.dm / u.pm * 100)), b = ppKl(u.dm / u.pm, 0, 1) * 71;
    return `<span class="pp-zg">${ppSvg(72, 8, `${b > 0 ? `<rect class="pp-ist pp-x" x=".5" y=".5" width="${ppR(b)}" height="7"/>` : ''}<rect class="pp-soll" x=".5" y=".5" width="71" height="7"/>`, ppL(`Diese Woche ${ppHm(u.dm)} von ${ppHm(u.pm)} Std. gefahren, ${pz} %`, `This week ${ppHm(u.dm)} of ${ppHm(u.pm)} h ridden, ${pz} %`))}<span data-noi18n aria-hidden="true">${pz} %</span></span>`;
  } catch (er) { elog(er); return ''; }
}

/* ---------- Caden als Absender ---------- */
const ppCa = () => { try { return typeof coOn === 'function' && coOn() && typeof coNameZeile === 'function'; } catch (e) { return false; } };
/* Karte im Rahmen von Cadens Karten (wie rccKarte, 31b); ohne Coach eine neutrale Karte mit derselben Überschrift */
function ppRahmen(titel, inhalt, id, cls){
  const a = id ? ` id="${esc(id)}"` : '';
  return ppCa() ? `<section class="panel cocard pp-k px-4${cls ? ' ' + cls : ''}"${a}><div class="flex w-full items-center gap-2" style="min-height:52px">${coNameZeile(titel)}</div><div class="pb-4 text-sm">${inhalt}</div></section>`
    : `<section class="panel pp-k p-4${cls ? ' ' + cls : ''}"${a}><p class="eyebrow">${titel}</p><div class="mt-2 text-sm">${inhalt}</div></section>`;
}
/* Vorschlag: Sätze und Beschriftung des einen Knopfs */
function ppVorTxt(v){
  const T = PP_TYP, h = ppHm;
  if (v.art === 'entl' && v.lk && v.typ !== 'long') return `Fahr am ${ppTag(v.j)} locker in Zone 2 statt der harten Einheit.${zwfVIst(v) ? '' : ' Danach läuft der Plan normal weiter.'}`; /* F95: beim Rennen ohne den zweiten Satz */
  if (v.art === 'entl') return v.typ === 'long' ? `Fahr den Long Ride am ${ppTag(v.j)} etwa ein Viertel kürzer. Danach läuft der Plan normal weiter.` : `Fahr die Einheit am ${ppTag(v.j)} mit weniger Intervallen. Danach läuft der Plan normal weiter.`;
  if (v.art === 'ersatz') return T[v.typ] && T[v.statt] ? `${T[v.typ]} statt ${T[v.statt]} am ${ppTag(v.j)}. Die Zahl der harten Einheiten bleibt gleich.` : '';
  if (v.art === 'woche') return v.von > 0 && v.auf > 0 ? `${v.fw > 0 ? (v.fw === S.wk + 1 ? 'Nächste Woche' : v.fw === S.wk ? 'Diese Woche' : `Woche ${ppN(v.fw, 0)}:`) : v.pw > 0 && v.pw === S.wk ? 'Diese Woche' : 'Nächste Woche'} ${h(v.auf)} statt ${h(v.von)} Std. ${v.gz === 'u60' ? 'Das sind 60 % des Plans, weniger kürzt die App nicht.' : v.gz === 'mit' ? 'Das sind höchstens dreißig Prozent mehr als dein Schnitt der letzten vier Wochen.' : 'Das entspricht dem, was du zuletzt gefahren bist, plus höchstens 10 %.'} Harte Einheiten bleiben, lockere werden kürzer oder entfallen.` : '';
  if (v.art === 'block') return (v.n > 1 ? `Die nächsten ${ppN(v.n, 2)} Wochen richten sich nach dem, was du zuletzt gefahren bist, und steigen dann Woche für Woche wieder an.` : 'Die nächste Woche richtet sich nach dem, was du zuletzt gefahren bist.') + (v.ziel ? ' Bis zum Rennen sind es weniger als 8 Wochen. Prüf im Plan-Check auch dein Ziel.' : '');
  if (v.art === 'ftp') return v.st === 'ja' ? (v.tw > 0 ? `In Woche ${ppN(v.tw, 0)} ist ein Fitness-Check eingeplant. Danach richten sich die Vorgaben nach dem neuen Wert.` : 'Ein Fitness-Check ist eingeplant. Danach richten sich die Vorgaben nach dem neuen Wert.') : 'Prüf deinen FTP, damit die Vorgaben wieder stimmen. Der Knopf plant für nächste Woche einen Fitness-Check ein.';
  if (v.art === 'plus') return Array.isArray(v.wl) && v.wl.length > 1 ? `In den nächsten ${ppN(v.wl.length, 2)} Wochen etwa 10 % mehr Umfang, nur mehr Grundlage und Long Ride. Es kommt keine harte Einheit dazu.` : v.von > 0 && v.auf > 0 ? `${v.pw > 0 && v.pw === S.wk && !(Array.isArray(v.wl) && v.wl[0] && v.wl[0].pw !== S.wk) ? 'Diese Woche' : 'Nächste Woche'} ${h(v.auf)} statt ${h(v.von)} Std., nur mehr Grundlage. Es kommt keine harte Einheit dazu.` : '';
  return '';
}
/* Was Caden gesehen hat, bevor er vorschlägt: ein Satz in Zahlen. u: Urteil vom Tag des Vorschlags, b: zugehörige Blockbilanz */
function ppVorAnlass(v, u, b){
  const nw = b && b.von > 0 && b.bis >= b.von ? b.bis - b.von + 1 : PP_K.zWochen;
  if (zwfVIst(v)) return v.rd === iso(0) ? 'Du bist heute ein Rennen gefahren.' : v.rd === iso(-1) ? 'Du bist gestern ein Rennen gefahren.' : `Du bist am ${DAYS[(new Date(v.rd + 'T12:00:00').getDay() + 6) % 7]} ein Rennen gefahren.`; /* F95 */
  if (v.art === 'entl') return u && u.gr === 'fit' ? 'Deine Fitness ist in 7 Tagen sehr schnell gestiegen. Das kostet Erholung.' : u && u.bp > 0 ? `Deine Belastung liegt diese Woche bei ${ppN(u.bp, 0)} % des Plans.` : 'Deine Belastung liegt deutlich über dem Plan.';
  if (v.art === 'ersatz') return 'Letzte Woche ist eine Schlüsseleinheit ausgefallen.';
  if (v.art === 'woche') return 'In den letzten Wochen sind mehrere Einheiten ausgefallen. Das passiert.';
  if (v.art === 'block') return `Du bist in den letzten ${nw} Wochen unter dem Plan geblieben.`;
  if (v.art === 'ftp') return 'Deine harten Einheiten lagen zuletzt alle im Ziel.';
  if (v.art === 'plus') return `Du liegst in den letzten ${nw} Wochen über dem Plan.`;
  return '';
}
/* Grafik zum Vorschlag: Folgewochen als Balkenpaare, eine Woche als ein Paar, ein einzelner Tag als Wochenstreifen */
function ppVorG(v){
  try {
    const w = v.st === 'ja' ? [ppL('Vorher', 'Before'), ppL('Jetzt', 'Now')] : [ppL('Plan', 'Plan'), ppL('Vorschlag', 'Suggestion')], wo = n => `${ppL('Woche', 'Week')} ${ppN(n, 0)}`;
    if (v.art === 'block' || (v.art === 'plus' && Array.isArray(v.wl))) return ppGPaare(Array.isArray(v.wl) ? v.wl.filter(x => ppObj(x) && x.pw > 0).map(x => ({l:wo(x.pw), von:x.von, auf:x.auf})) : [], w);
    if (v.art === 'woche' || v.art === 'plus') return ppGPaare([{l:v.fw > 0 ? wo(v.fw) : v.pw > 0 ? wo(v.pw) : '', von:v.von, auf:v.auf}], w);
    if (v.art === 'entl' || v.art === 'ersatz') return ppGStreifen(v);
  } catch (e) { elog(e); }
  return '';
}
const PP_KN = {entl:'Einheit entlasten', ersatz:'Einheit tauschen', woche:'Folgewoche anpassen', block:'Folgewochen anpassen', ftp:'FTP prüfen', plus:'Umfang erhöhen'};
const ppKnTxt = v => v.art === 'woche' && !(v.fw > 0) && v.pw > 0 && v.pw === S.wk ? 'Woche anpassen' : v.art === 'entl' && v.lk && v.typ !== 'long' ? 'Einheit locker fahren' : PP_KN[v.art];
/* P-21: unter 8 Wochen bis zum Rennen führt „Ziel prüfen“ zum Plan-Check (nur ein Verweis, ändert nichts) */
const ppZielKn = (v, check) => v.art === 'block' && v.ziel && !check ? ppKnopf('ghost', 'ppZiel', 'Ziel prüfen') : ''; /* im Plan-Check selbst entfällt der Knopf: Er führte auf dieselbe Seite */
function ppZiel(){ try { dykSet('check', 'pc'); } catch (e) { elog(e); } }
const ppKnopf = (cls, fn, l) => `<button class="${cls} !w-auto !px-3" style="min-height:44px" onclick="${fn}()">${esc(l)}</button>`;
/* Vorschlag mit Grafik, genau einem Knopf und „Plan so lassen“; nach der Annahme „Zurücknehmen“. nurText: kein Knopf (P-25); check: Anzeige im Plan-Check. */
function ppVorHtml(v, nurText, check){
  const t = ppVorTxt(v); if (!t || (v.st !== 'ja' && v.st !== 'offen')) return '';
  const g = ppVorG(v), gr = g ? `<div class="pp-gw">${g}</div>` : '', ca = ppCa();
  /* Nach angenommenem „+10 %“ und zu viel Belastung oder schnellem Fitness-Anstieg (Urteil von heute): Hinweis auf „Zurücknehmen“, kein zweiter Vorschlag */
  const u = v.st === 'ja' && v.art === 'plus' ? ppU() : null, hz = u && u.pz && u.d === iso(0) ? `<p class="pp-s pp-hz">${esc(ppGrund(u))}</p>` : '';
  if (v.st === 'ja') return `<p class="pp-v"><b>${ca ? 'Ich habe das übernommen:' : 'Übernommen:'}</b> ${esc(t)}</p>${gr}${hz}<div class="pp-kn">${ppKnopf('ghost', 'ppZurueck', 'Zurücknehmen')}${ppZielKn(v, check)}</div>`;
  return `<p class="pp-v"><b>${ca ? 'Ich schlage vor:' : 'Vorschlag:'}</b> ${esc(t)}</p>${gr}${nurText ? '<p class="pp-s">Dazu gibt es heute schon einen anderen Hinweis. Deshalb steht hier kein Knopf.</p>' : `${zwfVIst(v) ? '' : '<p class="pp-s">Du entscheidest. Ohne deine Zustimmung bleibt der Plan, wie er ist.</p>'}<div class="pp-kn">${ppKnopf('btn', 'ppJa', ppKnTxt(v))}${ppKnopf('ghost', 'ppNein', 'Plan so lassen')}${ppZielKn(v, check)}</div>`}`;
}
const ppVLive = v => !!v && (typeof v.bis !== 'string' || v.bis >= iso(0));
/* Abstimmung mit den anderen Hinweisen (P-25), alles von außen gelesen: 2 = ganz still, 1 = nur Text, 0 = frei */
function ppStill(){
  try {
    if (gapInfo()) return 2;
    if (S.pending) return 1;
    /* Coach (von außen gelesen, nur während des Aufbaus der Seite gefüllt): R1 ganz still; R2, R10a, R10b und jeder Knopf des Coachs, der den Plan ändert (CO_PLAN, 48b): nur Text */
    const cr = typeof coMemo !== 'undefined' && coMemo && coMemo.r && !hsAusL().includes('coach') ? coMemo.r : null;
    if (cr && cr.id === 'R1') return 2;
    if (cr && ((cr.kn && !(typeof cr.kn === 'string' && !CO_PLAN.includes(cr.kn))) || ['R2', 'R10a', 'R10b'].includes(cr.id))) return 1;
    const today = iso(0); if (S.ae && Array.isArray(S.ae.L) && S.ae.L.some(e => e && e.d === today && e.st === 'on')) return 1;
    if (ovlCard()) return 1;
    if (zwfPropLive() || zwfDfxTut() || zwfKarteTut()) return 1; /* F95: ein anderer Knopf ändert den Plan */
  } catch (e) { elog(e); }
  return 0;
}
/* Karte auf „Heute“: nur bei einem offenen Vorschlag oder einer angenommenen Änderung („Zurücknehmen“), als Karte von Caden.
   „Beobachten“, „passt“, Ausnahmen und zu wenig Daten stehen nur in der Zeile nach der Fahrt und in der Wochenampel.
   Ohne Karte bleibt eine einzelne ruhige Zeile für den Ausfall ohne Vorschlag (P-6, P-9) und für „zurückgenommen“ am selben Tag. */
function ppKarte(){
  try {
    if (!ppSt() || !S.plan || !hasStarted(S.p)) return '';
    const today = iso(0), u0 = ppU(), v0 = ppV(), v = ppVLive(v0) && !(v0.st === 'offen' && zwfVWeg(v0)) ? v0 : null;
    /* Teil C: Eine angenommene Anpassung der Folgewochen steht nur in der Woche der Annahme auf „Heute“, danach in der Blockbilanz (Wochenrückblick, Plan-Check) */
    const vo = !!v && v.st === 'offen', pz = !!u0 && u0.d === today && !!u0.pz, vj = !!v && v.st === 'ja' && (!((v.art === 'block' || v.art === 'plus') && v.pw > 0 && v.pw !== S.wk) || (v.art === 'plus' && pz)), vz = !!v0 && v0.st === 'zurueck' && v0.zd === today;
    const u = u0 && u0.d === today ? u0 : null, zeile = vz ? 'Änderung zurückgenommen. Der Plan ist wieder wie vorher.' : u && u.st === 'aus' ? ppGrund(u) : '';
    if (!vo && !vj && !zeile) return '';
    const still = ppStill(); if (still === 2) return '';
    if (!vo && !vj) return `<div class="pp-a pp-beob pp-az" id="fx-ppk">${ppIco('aus')}<p class="pp-al min-w-0">${esc(zeile)}</p></div>`;
    const uv = u0 && u0.d === v.d ? u0 : u, b = v.bw > 0 ? ppB(v.bw) : null, inner = ppVorHtml(v, still === 1); if (!inner) return '';
    const Z = b ? ppZeichen(b).filter(z => z.haupt).slice(0, 2).map(z => `${z.l}: ${z.w}`) : [];
    return ppRahmen('Dein Plan', `<p>${esc(ppVorAnlass(v, uv, b))}</p>${Z.length ? `<p class="pp-s">${Z.map(z => `<span>${esc(z)}.</span>`).join(' ')}</p>` : ''}${inner}`, 'fx-ppk');
  } catch (e) { elog(e); return ''; }
}
/* Ruhige Zeile für den Kasten „Plan:“ der Fahrtbewertung. Nur für die Fahrt, zu der das letzte Urteil gehört (Planwoche w, Tag i). */
function ppZeile(e, w, i){
  try {
    const u = ppU(); if (!u || u.an !== 'fahrt' || !e || u.pw !== w || u.ti !== i) return '';
    const z = ppFakten(u), zahl = [];
    z.forEach(([a, b]) => { zahl.push(a === 'Zeit diese Woche' ? `Diese Woche ${b}.` : a === 'Belastung diese Woche' ? `Belastung ${b}.` : `${a}: ${b}.`); });
    const kopf = u.st === 'passt' ? 'Plan passt.' : u.st === 'beob' ? 'Beobachten.' : u.st === 'vor' ? 'Dazu gibt es einen Vorschlag auf der Startseite.' : '';
    const g = u.st === 'passt' || u.st === 'vor' ? (u.st === 'vor' ? ppGrund(u) : '') : ppGrund(u);
    return [kopf, g, u.st === 'ausn' || u.st === 'daten' ? '' : zahl.join(' ')].filter(Boolean).join(' ');
  } catch (er) { elog(er); return ''; }
}
/* Neutrale Sätze der Fahrtbewertung, die die Zeile in der Anzeige ersetzt; e.adj selbst bleibt unverändert (Logbuch, Coach) */
const PP_NEUTRAL = ['Der Plan läuft wie vorgesehen weiter.', 'Nachholen musst du nichts, der Plan läuft normal weiter.', 'Der Plan bleibt vorerst, wie er ist.'];
function ppAdj(e, w, i){
  const adj = e && e.adj ? String(e.adj) : ''; let z = '';
  try { z = ppZeile(e, w, i); } catch (er) { elog(er); }
  if (!z) return adj;
  let rest = adj; PP_NEUTRAL.forEach(n => { if (rest.startsWith(n)) rest = rest.slice(n.length).trim(); });
  return rest ? z + ' ' + rest : z;
}
/* Wochenampel im Wochenrückblick: Strichsymbol, Wort und Zeitraum, dazu die Wochen als kleine Balken (gefahren gegen Plan); nie ein Knopf (P-20) */
const PP_AMPW = {plan:['ok', 'im Plan'], beob:['auge', 'beobachten'], ab:['ab', 'weicht ab']};
function ppAmpel(w){
  try {
    const r = ppW(w); if (!r || !PP_AMP.includes(r.amp)) return '';
    const a = PP_AMPW[r.amp], az = Array.isArray(r.az) && r.az[0] > 0 && r.az[1] >= r.az[0] ? r.az : null, n = az ? az[1] - az[0] + 1 : PP_K.zWochen;
    const sub = [az ? `Woche ${ppN(az[0], 0)} bis ${ppN(az[1], 0)}` : '', r.zp > 0 ? `Belastung ${ppN(r.zp, 0)} % des Plans` : ''].filter(Boolean).map(t => `<span>${esc(t)}</span>`).join(' '), g = az ? ppGWochen(az[0], az[1], true) : '';
    return `<div class="pp-a pp-${r.amp}" id="fx-ppa">${ppIco(a[0])}<div class="min-w-0 flex-1"><p class="pp-al"><span>Letzte ${n} Wochen:</span> <b>${a[1]}</b></p>${sub ? `<p class="pp-s pp-as">${sub}</p>` : ''}</div>${g ? `<div class="pp-am">${g}</div>` : ''}</div>`;
  } catch (e) { elog(e); return ''; }
}
/* Zeichen Z1–Z6 einer Blockbilanz als Zeilen {k, l, w, r, haupt, n, a, b}. Zeichen ohne Richtung entfallen (P-28). */
const PP_ERGW = {plan:'im Plan', hinter:'hinter dem Plan', voraus:'vor dem Plan', beob:'beobachten', daten:'zu wenig Daten'};
/* Überschrift der Blockbilanz auf Englisch: dieselben Wörter wie in den Kästchen der Zeichen („on plan“) */
const PP_ERGEN = {plan:'On plan', hinter:'Behind plan', voraus:'Ahead of plan', beob:'Watching', daten:'Not enough data'};
function ppZeichen(b){
  const z = ppObj(b.z) ? b.z : {}, out = [], ok = k => ppObj(z[k]) && [-1, 0, 1].includes(z[k].r), dz = n => String(Math.abs(Math.round(n * 10) / 10)).replace('.', ppL(',', '.')), vz = n => (n > 0 ? '+' : n < 0 ? '−' : '') + dz(n);
  if (ok('z1')) out.push({k:'z1', l:'Belastung', w:`${ppN(z.z1.n, 0)} % des Plans`, r:z.z1.r, haupt:1, n:z.z1.n});
  if (ok('z2')) out.push({k:'z2', l:'Schlüsseleinheiten', w:`${ppN(z.z2.a, 0)} von ${ppN(z.z2.b, 0)} gefahren`, r:z.z2.r, haupt:1, a:z.z2.a, b:z.z2.b});
  if (ok('z3')) out.push({k:'z3', l:'Harte Einheiten', w:`${ppN(z.z3.a, 0)} von ${ppN(z.z3.b, 0)} im Ziel`, r:z.z3.r, haupt:1, a:z.z3.a, b:z.z3.b});
  if (ok('z4')) out.push({k:'z4', l:'FTP aus Fahrten', w:`${vz(+z.z4.n || 0)} %`, r:z.z4.r, haupt:1, n:+z.z4.n || 0});
  if (ok('z5')) out.push({k:'z5', l:'Puls zu Leistung', w:typeof z.z5.n === 'number' ? `${vz(z.z5.n)} %` : '', r:z.z5.r, haupt:0, n:z.z5.n});
  if (ok('z6')) out.push({k:'z6', l:'Entkopplung', w:typeof z.z6.n === 'number' ? `${dz(z.z6.n)} %` : '', r:z.z6.r, haupt:0, n:z.z6.n});
  return out;
}
/* Grafik zu einem Zeichen: Kästchen (Z2, Z3) oder Skala mit dem Planbereich aus PP_K (Z4 bis Z6) */
function ppZeichenG(q, b){
  const K = PP_K, R = {'-1':ppL('hinter', 'behind'), 0:ppL('im Plan', 'on plan'), 1:ppL('voraus', 'ahead')}, pz = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${String(Math.abs(v)).replace('.', ppL(',', '.'))} %`;
  const lab = `${ppL(q.l, {z2:'Key sessions', z3:'Hard sessions', z4:'FTP from rides', z5:'Heart rate to power', z6:'Decoupling'}[q.k])}: ${ppEn() ? q.w.replace(' von ', ' of ').replace(' gefahren', ' ridden').replace(' im Ziel', ' on target') : q.w}, ${R[q.r]}`;
  if (q.k === 'z2') { const st = ppSt(), G = []; if (st && ppObj(st.w) && b.von > 0 && b.bis >= b.von && b.bis - b.von < 8) for (let k = b.von; k <= b.bis; k++) { const r = st.w[k]; if (ppObj(r) && Array.isArray(r.sk) && r.sk[1] > 0 && !r.ausn) G.push([+r.sk[0] || 0, +r.sk[1]]); } return ppGKaest(q.a, q.b, G, lab); }
  if (q.k === 'z3') return ppGKaest(q.a, q.b, null, lab);
  if (q.k === 'z4') return ppGSkala(-10, 10, K.z4Minus, K.z4Plus, q.n, pz, lab);
  if (q.k === 'z5') return ppGSkala(-15, 15, -K.z5, K.z5, q.n, pz, lab, 1);
  if (q.k === 'z6') return ppGSkala(0, 20, 0, K.z6, Math.abs(q.n), v => `${v} %`, lab, 1);
  return '';
}
/* Blockbilanz als Karte von Caden: Ergebnis im Wort, Belastung je Woche als Balken (Plan als Umriss, gefahren gefüllt) mit der Summe
   in Prozent, Schlüsseleinheiten und harte Einheiten als Kästchen, die übrigen Zeichen als Skala; höchstens ein Vorschlag.
   w: Woche der Bilanz (ohne: die letzte); o.id: Anker, o.karte: mit Abstand nach unten (Plan-Check, dort die erste Karte), o.falt: einklappbar (Plan-Check: Kopf mit
   Ergebnis und Prozentzahl bleibt sichtbar; offen, solange dort ein Vorschlag wartet, sonst zu; Zustand in S.fold.ppb wie bei fold, 03). */
function ppBlockHtml(w, o){
  try {
    o = o || {}; const b = ppB(w); if (!b) return '';
    const Z = ppZeichen(b), R = {'-1':'hinter', 0:'im Plan', 1:'voraus'}, ca = ppCa(), nw = b.von > 0 && b.bis >= b.von ? b.bis - b.von + 1 : PP_K.zWochen, hin = ca ? 'Ich schaue weiter hin, ein Vorschlag folgt daraus nicht.' : 'Die App schaut weiter hin, ein Vorschlag folgt daraus nicht.';
    const E = {plan:`Die letzten ${nw} Wochen passen zum Plan. Mach genau so weiter.`, hinter:`Du bist in den letzten ${nw} Wochen unter dem Plan geblieben. Mindestens zwei Zeichen zeigen das. Der Plan kann sich danach richten.`, voraus:`Du liegst in den letzten ${nw} Wochen über dem Plan. Mindestens zwei Zeichen zeigen das.`, beob:`Die Zeichen zeigen nicht in dieselbe Richtung. ${hin}`, daten:'Noch zu wenig gültige Wochen für eine Bilanz.'};
    const ico = b.erg === 'plan' ? 'ok' : b.erg === 'hinter' ? 'ab' : b.erg === 'voraus' ? 'auf' : b.erg === 'beob' ? 'auge' : 'aus', cl = b.erg === 'plan' ? 'plan' : b.erg === 'hinter' || b.erg === 'voraus' ? 'ab' : 'beob';
    const zr = b.von > 0 && b.bis >= b.von ? `Woche ${ppN(b.von, 0)} bis ${ppN(b.bis, 0)}` : '';
    const chip = z => `<span class="pp-z3 pp-r${z.r < 0 ? 'm' : z.r > 0 ? 'p' : '0'}">${ppPfeil(z.r)}<span>${R[z.r]}</span></span>`;
    const TR = {steigt:'steigt', stabil:'stabil', faellt:'fällt'}, v = ppV(), vor = v && ppVLive(v) && v.bw === b.pw && (v.st === 'offen' || v.st === 'ja') ? ppVorHtml(v, v.st === 'offen' && ppStill() > 0, !!o.falt) : '';
    const z1 = Z.find(z => z.k === 'z1'), gw = ppGWochen(b.von, b.bis), rest = Z.filter(z => z.k !== 'z1'), skala = rest.some(z => ['z4', 'z5', 'z6'].includes(z.k)), neben = Z.some(z => !z.haupt);
    const last = z1 || gw ? `<div class="pp-bl">${gw ? `<div class="pp-blg">${gw}${ppLeg([['s', 'Plan'], ['i', 'gefahren']])}</div>` : ''}${z1 ? `<div class="pp-blz"><p class="pp-z1">Belastung</p><p class="pp-big hd" data-noi18n>${ppN(z1.n, 0)}<span> %</span></p><p class="pp-s">des Plans</p>${chip(z1)}</div>` : ''}</div>` : '';
    const fd = !!vor && v.st === 'offen', auf = !o.falt || isOpenF('ppb', fd), T = o.falt ? ['span', 'span'] : ['div', 'p'];
    const kopf = `<${T[0]} class="pp-h pp-${cl}">${ppIco(ico)}<${T[0]} class="min-w-0 flex-1"><${T[1]} class="pp-t" data-noi18n>${esc(ppL(PP_ERGW[b.erg].charAt(0).toUpperCase() + PP_ERGW[b.erg].slice(1), PP_ERGEN[b.erg]))}</${T[1]}>${zr ? `<${T[1]} class="pp-s">${zr}</${T[1]}>` : ''}${o.falt && z1 ? `<${T[1]} class="pp-s">Belastung ${ppN(z1.n, 0)} % des Plans</${T[1]}>` : ''}</${T[0]}>${o.falt ? chev(auf) : ''}</${T[0]}>`;
    if (!auf) return ppRahmen('Blockbilanz', `<button class="pp-fk" aria-expanded="false" onclick="foldTog('ppb', ${fd})">${kopf}</button>`, o.id, 'pp-b' + (o.karte ? ' mb-3' : ''));
    const inner = `${o.falt ? `<button class="pp-fk" aria-expanded="true" onclick="foldTog('ppb', ${fd})">${kopf}</button>` : kopf}
      <p class="pp-p">${E[b.erg]}</p>${last}
      ${rest.length ? `<ul class="pp-zl">${rest.map(z => `<li class="${z.haupt ? '' : 'pp-zn'}"><span class="pp-z1">${z.l}</span><span class="pp-z2">${esc(z.w)}</span>${chip(z)}<div class="pp-zg2">${ppZeichenG(z, b)}</div></li>`).join('')}</ul>` : ''}
      ${skala ? ppLeg([['b', 'Planbereich'], ['m', 'dein Wert']]) : ''}${TR[b.tr] ? `<p class="pp-s">Fitness in den letzten 28 Tagen: ${TR[b.tr]}.</p>` : ''}${neben ? '<p class="pp-s">Puls zu Leistung und Entkopplung zählen nur zusammen mit einem anderen Zeichen.</p>' : ''}
      ${b.erg === 'voraus' && b.hin === 'ovl' ? '<p class="pp-s">Gleichzeitig zeigen mehrere Zeichen viel Belastung und wenig Erholung. Dazu steht ein Hinweis auf der Startseite, einen weiteren Vorschlag gibt es hier nicht.</p>' : b.erg === 'voraus' && b.hin === 'mued' ? `<p class="pp-s">Ein Zeichen spricht gerade für Müdigkeit. ${hin}</p>` : ''}${vor}`;
    return ppRahmen('Blockbilanz', inner, o.id, 'pp-b' + (o.karte ? ' mb-3' : ''));
  } catch (e) { elog(e); return ''; }
}
/* P-27: Der Kasten zum ausgefallenen Training im Plan-Check bleibt und verweist auf den Vorschlag */
function ppVerweis(){
  try { const v = ppV(); return v && v.st === 'offen' && ppVLive(v) && (v.art === 'woche' || v.art === 'block') ? `<p class="mt-2 text-sm">${v.art === 'block' && ppB() && ppB().pw === v.bw ? 'Zum ausgefallenen Training gibt es oben auf dieser Seite einen Vorschlag.' : 'Zum ausgefallenen Training gibt es einen Vorschlag auf der Startseite.'}</p>` : ''; } catch (e) { elog(e); return ''; }
}
/* Plan-Check: Die Prognose rechnet mit dem ursprünglichen Plan; solange eine Senkung des Plan-Abgleichs wirkt, steht das dabei */
function ppPrognoseHin(){
  try { return ppSt() && ppGesenkt() ? '<p class="ps-xs">Die Prognose rechnet noch mit dem ursprünglichen Plan.</p>' : ''; } catch (e) { elog(e); return ''; }
}
/* „Wusstest du schon?“ und Neuigkeiten: direkt zur Blockbilanz im Wochenrückblick, sonst zur Wochenampel, zur Karte auf „Heute“ oder zum Plan-Check */
function ppDyk(){
  try {
    const q = ppSt(), W = rcWeeks().filter(r => !r.live), b = ppB(), hat = w => W.some(r => r.w === w);
    const auf = (w, id) => { rcSel.w = w; navGo('state'); goPg('rc'); goPg('rc-w'); dykFocus(id); };
    if (b && hat(b.pw)) return auf(b.pw, 'fx-ppb');
    if (b) return dykSet('check', 'pp');
    const a = q && ppObj(q.w) ? Object.keys(q.w).map(Number).filter(w => PP_AMP.includes((q.w[w] || {}).amp) && hat(w)).sort((x, y) => y - x)[0] : null;
    if (a) return auf(a, 'fx-ppa');
    if (ppKarte()) { navGo(); return dykFocus('fx-ppk'); }
    dykSet('check', 'pc');
  } catch (e) { elog(e); }
}
const ppDykOk = () => { try { return !!S.p && !!S.plan && hasStarted(S.p); } catch (e) { return false; } };
/* Knöpfe. Jede Planänderung geschieht nur hier, nach dem Tipp (ppTuJa, ppTuZurueck in 46c: Schnappschuss, Logbuch, Rückgängig). */
function ppJa(){
  try {
    const q = ppSt(true), v = ppV(); if (!q || !v || v.st !== 'offen') return render();
    if (!ppVLive(v) || !ppTuJa(q, v)) { v.st = 'alt'; save(); return render(); } /* nicht mehr aktuell: nichts ändern */
    v.st = 'ja'; zwfAntwort(v, 'ja'); if (!v.at) v.at = Date.now(); if (zwfVIst(v)) { mfUndo = null; bkUndo = null; } /* F95: ein Rückweg, „Zurücknehmen“ in der Karte; die Sicherung bleibt */ save(); render();
  } catch (e) { elog(e); render(); }
}
function ppNein(){
  try {
    const q = ppSt(true), v = ppV(); if (!q || !v || v.st !== 'offen') return render();
    v.st = 'nein'; zwfAntwort(v, 'nein'); if (v.art === 'entl') q.en = S.wk + '-' + v.j; /* dieselbe Entlastung nicht erneut anbieten; Ersatz und Woche sind über bw/cw gesperrt (P-11) */
    save(); render();
  } catch (e) { elog(e); render(); }
}
function ppZurueck(){
  try {
    const q = ppSt(true), v = ppV(); if (!q || !v || v.st !== 'ja') return render();
    if (!ppTuZurueck(q, v)) { v.st = 'alt'; save(); return render(); } /* seitdem geändert oder erledigt: bleibt, wie es ist */
    v.st = 'zurueck'; v.zd = iso(0); save(); render();
  } catch (e) { elog(e); render(); }
}
