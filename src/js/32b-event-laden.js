/* ---------- F80: Kohlenhydrat-Laden mit Mitzählen (Präfix egKl, egLade) und Anforderungsprofil (egAnf) ----------
   Gezählt wird nur, was angetippt wird, und nur am vorletzten Tag und am Vortag eines Events mit efStrat().load (Fachregel a bis e).
   Gespeichert je Kalendertag, ohne Bezug zum Event: S.kl = {'JJJJ-MM-TT': {m:{Mahlzeit: .5|1|1.5}, x:{Eintrag: Anzahl}, g: eigene Gramm}}.
   Die Summe wird immer gerechnet, nie gespeichert. S.klAus = 1: Mitzählen ausgeblendet. Einträge älter als 30 Tage fallen weg.
   Steht nicht in den Schnappschüssen im Gerät (bkOhneKl in 29). Bleibt im Gerät (und in der eigenen Sicherungsdatei): kein track, nichts an den Coach, kein Einfluss auf Plan, Prognose oder Hinweise. */
const EG_MAHL = [
  ['f', 'Frühstück', 'Schüssel Haferflocken (100 g) mit Banane und 2 Löffeln Honig, großes Glas Saft', 130, 'Haferflocken mit Banane und Honig, großes Glas Saft'],
  ['v', 'Vormittag', '2 Laugenbrezeln, 500 ml Sportgetränk oder Saftschorle', 120],
  ['mi', 'Mittag', 'großer Teller Nudeln (150 g roh) mit Tomatensoße, 2 Scheiben Weißbrot', 150, 'großer Teller Nudeln mit Tomatensoße, Weißbrot'],
  ['n', 'Nachmittag', 'Milchreis (250 g) und eine Banane', 85, 'Milchreis und eine Banane'],
  ['a', 'Abend', 'Reis (125 g roh) mit Hähnchen oder Tofu und etwas Gemüse, Glas Saft', 130, 'Reis mit Hähnchen oder Tofu und etwas Gemüse, Glas Saft'],
  ['s', 'Später', '2 Toasts mit Marmelade', 50]];
/* Schnellauswahl: Portion und Kohlenhydrate, einzige Stelle für diese Werte (Fachregel b) */
const EG_KLX = [['fl', 'Saft oder Sportgetränk', '1 Flasche, 500 ml', 40], ['ba', 'Banane', '1 Stück', 25], ['gel', 'Gel', '1 Stück', 25], ['ri', 'Riegel', '1 Stück', 35],
  ['lb', 'Laugenbrezel', '1 Stück, etwa 80 g', 40], ['br', 'Brötchen mit Marmelade', '1 Stück', 40], ['re', 'Reis oder Nudeln', '1 Teller, 250 g gekocht', 60], ['gu', 'Gummibärchen', '50 g', 40]];
const EG_KLP = [[.5, 'halb'], [1, 'ganz'], [1.5, 'eineinhalb']], EG_KLN = 20, EG_KLG = 1500, EG_KLT = 30;
const egKl5 = v => Math.round(v / 5) * 5, egKlGr = v => v.toLocaleString('de-DE'), egWt = ds => SD[(dOnly(ds).getDay() + 6) % 7];
/* p, für den die Karte zuletzt gezeichnet wurde; egKlSel: gewählter Tag (nur am Vortag gibt es zwei); egKlFrag: Rückfrage vor dem Löschen; egKlPo: Mahlzeit mit offenen Portionen, die zuletzt angetippte */
let egLadeP = null, egKlSel = null, egKlFrag = false, egKlMsg = '', egKlPo = null, egLeiO = null;

/* ---------- Daten ---------- */
/* Geprüfter Stand: nur gültige Tage der letzten 30 Tage, bekannte Kennungen und erlaubte Werte */
function egKlSt(){
  const o = S.kl, r = {}, ab = iso(-EG_KLT); if (!o || typeof o !== 'object' || Array.isArray(o)) return r;
  Object.keys(o).forEach(d => { const q = o[d]; if (!hgTagOk(d) || d < ab || !q || typeof q !== 'object') return; const e = {m:{}, x:{}, g:0};
    EG_MAHL.forEach(([k]) => { const v = q.m && q.m[k]; if (EG_KLP.some(t => t[0] === v)) e.m[k] = v; });
    EG_KLX.forEach(([k]) => { const v = q.x && q.x[k]; if (Number.isInteger(v) && v > 0 && v <= EG_KLN) e.x[k] = v; });
    if (Number.isFinite(q.g) && q.g > 0 && q.g <= EG_KLG) e.g = egKl5(q.g);
    if (Object.keys(e.m).length || Object.keys(e.x).length || e.g) r[d] = e; });
  return r;
}
/* Teile eines Tages: [Kennung, Name, Gramm]; Summe = Teile */
function egKlTeile(e){
  if (!e) return [];
  return EG_MAHL.filter(q => e.m[q[0]]).map(q => [q[0], q[1], egKl5(q[3] * e.m[q[0]])]).concat(EG_KLX.filter(q => e.x[q[0]]).map(q => ['x' + q[0], q[1], q[3] * e.x[q[0]]]), e.g ? [['g', 'Eigene Angabe', e.g]] : []);
}
const egKlSum = ds => egKlTeile(egKlSt()[ds]).reduce((s, q) => s + q[2], 0);
/* Zielbereich je Ladetag (10 bis 12 g pro kg) und „Gut versorgt“ ab 8 g pro kg, wie angezeigt auf 5 g gerundet */
function egKlZiel(p){ const kg = kgOf(p); return {kg, ok:egKl5(kg * 8), lo:egKl5(kg * 10), hi:egKl5(kg * 12)}; }
const egKlBer = z => `${egKlGr(z.lo)} bis ${egKlGr(z.hi)} g`;
const egKlBelegt = ds => { try { return seasonEvs(S.p).some(q => q.date === ds); } catch (e) { elog(e); return false; } };
/* Ladetage eines Events: D[0] vorletzter Tag, D[1] Vortag; offen: heute antippbar (am Vortag auch der Tag davor), nie der Tag eines anderen Events */
function egKlTag(ev){
  const n = egTage(ev), D = [addD(ev, -2), addD(ev, -1)]; return {ev, n, D, offen:egKlBelegt(iso(0)) ? [] : (n === 2 ? [D[0]] : n === 1 ? D : []).filter(d => !egKlBelegt(d))}; /* am Tag eines anderen Events auch kein Nachtragen */
}
const egLadetag = ev => [1, 2].includes(egTage(ev)) && !egKlBelegt(iso(0));
const egKlAn = p => !kofJung(p) && !S.klAus;
/* Nächstes Event, für das heute ein Ladetag ist */
function egKlHeute(){
  if (!S.p || S.p.goal !== 'event') return null;
  const x = efList(S.p).filter(q => { const n = egTage(q.date); return (n === 1 || n === 2) && efStrat(q).load; }).sort((a, b) => a.date.localeCompare(b.date))[0];
  return x && !egKlBelegt(iso(0)) ? {x, ...egKlTag(x.date)} : null;
}
/* Ist dieser Tag jetzt antippbar? Der Knopf trägt sein Datum: Nach Mitternacht landet nichts am falschen Tag */
const egKlDarf = ds => egKlAn(S.p) && efList(S.p).some(q => efStrat(q).load && egKlTag(q.date).offen.includes(ds));
/* Speichern und nur die Karte neu zeichnen; klappt das Speichern nicht, die ganze Seite, denn nur dort steht die Warnung */
function egKlSich(ds, leer){ save(); if (storeErr) render(); else egKlNeu(ds, leer); }
function egKlSetz(ds, fn, leer){
  egKlFrag = false; egKlMsg = ''; if (!egKlDarf(ds)) return render();
  const st = egKlSt(), e = st[ds] || {m:{}, x:{}, g:0}; fn(e);
  if (Object.keys(e.m).length || Object.keys(e.x).length || e.g) st[ds] = e; else delete st[ds];
  if (Object.keys(st).length) S.kl = st; else delete S.kl; egKlSel = ds; /* auch nach Mitternacht den Tag zeigen, der angetippt wurde */ egKlSich(ds, leer);
}

/* ---------- Antippen ---------- */
let egKlAz = ['', 0]; /* Doppeltipp auf „ändern“ darf die Mahlzeit nicht abwählen: danach liegt dort die Zeile selbst */
function egKlTog(ds, k){ if (egKlAz[0] === k && Date.now() - egKlAz[1] < 500) return; if (EG_MAHL.some(q => q[0] === k)) egKlSetz(ds, e => { if (e.m[k]) { delete e.m[k]; if (egKlPo === k) egKlPo = null; } else { e.m[k] = 1; egKlPo = k; } }); }
function egKlAuf(ds, k){ egKlAz = [k, Date.now()]; egKlSel = ds; egKlPo = k; egKlFrag = false; egKlNeu(); }
function egKlTeil(ds, k, v){ egKlAz = ['', 0]; if (EG_MAHL.some(q => q[0] === k) && EG_KLP.some(q => q[0] === v)) egKlSetz(ds, e => { e.m[k] = v; egKlPo = k; }); }
function egKlPlus(ds, k, n){ if (EG_KLX.some(q => q[0] === k)) egKlSetz(ds, e => { const v = Math.min(EG_KLN, Math.max(0, (e.x[k] || 0) + n)); if (v) e.x[k] = v; else delete e.x[k]; }); }
/* Eigene Zahl: 1 bis 300 g je Eintrag, auf 5 g gerundet. Text null: zurücknehmen */
function egKlG(ds, txt){
  if (txt === null) return egKlSetz(ds, e => { e.g = 0; });
  const t = String(txt).trim().replace(',', '.'), v = /^\d{1,3}(\.\d{1,2})?$/.test(t) ? +t : 0;
  if (!(v >= 1 && v <= 300)) { egKlMsg = 'Bitte eine Zahl von 1 bis 300 eintragen.'; return egKlNeu(ds); }
  egKlSetz(ds, e => { e.g = Math.min(EG_KLG, e.g + Math.max(5, egKl5(v))); }, 1);
}
function egKlTagW(ds){ egKlSel = ds; egKlPo = null; egKlFrag = false; egKlMsg = ''; egKlNeu(ds); }
/* Zählung löschen: auch aus den Schnappschüssen im Gerät. hgSnapWeg entfernt dort auch die anderen Felder aus HG_SNAP (Gesundheitswerte, Zustimmungen,
   Notizen). Das ist folgenlos, denn Wiederherstellen nimmt sie immer vom Stand von jetzt (hgSnapFuer) */
function egKlWeg(ja){ if (!ja) { egKlFrag = !egKlFrag; return egKlNeu(); } egKlFrag = false; egKlPo = null; delete S.kl; egKlSich(); hgSnapWeg().catch(e => elog(e)); }
function egKlAus(v){ egKlFrag = false; if (v) S.klAus = 1; else delete S.klAus; egKlSich(); }

/* ---------- Anzeige ---------- */
/* Nur die Karte neu zeichnen: kein render(), kein Sprung, kein neuer Aufbau. Offene Abschnitte, Eingabe und Fokus bleiben, das angetippte Element behält seinen Platz.
   leer: Eingabe übernommen, Feld leeren */
function egKlNeu(ds, leer){
  const el = document.getElementById('eg-lade'); if (!el || !egLadeP) return render();
  const tp = window.event && window.event.target && window.event.target.closest ? window.event.target.closest('#eg-lade [data-f]') : null, tf = tp && tp.getAttribute('data-f'), ty = tp ? tp.getBoundingClientRect().top : 0, lei = !!el.querySelector('.eg-lei.on');
  const f = document.activeElement && el.contains(document.activeElement) ? document.activeElement.getAttribute('data-f') : null, auf = [...el.querySelectorAll('details[data-f]')].filter(d => d.open).map(d => d.getAttribute('data-f')), alt = el.querySelector('#egKlGi'), wert = !leer && alt ? alt.value : '';
  gaR.filter(r => el.contains(r.el)).forEach(gaEnde);
  el.innerHTML = egLadeIn(egLadeP); postRender(el); darkFix(el);
  const q = k => [...el.querySelectorAll('[data-f]')].find(d => d.getAttribute('data-f') === k); auf.forEach(k => { const d = q(k); if (d) d.open = true; });
  if (wert) { const i = el.querySelector('#egKlGi'); if (i) i.value = wert; }
  if (f) { const b = q(f) || q('kopf'); if (b) b.focus({preventScroll:true}); }
  if (lei) { const b = el.querySelector('.eg-lei'); if (b) b.classList.add('on'); } egLeiste();
  if (tf) { const m = /^[po]([a-z]+)/.exec(tf), b = q(tf) || (m && q('m' + m[1])), d = b ? b.getBoundingClientRect().top - ty : 0; if (Math.abs(d) > .5) (scEl() || window).scrollBy({top:d, behavior:'instant'}); }
  const l = document.getElementById('eg-kls'); if (l) { const s = ds ? egKlSum(ds) : 0; l.textContent = egKlMsg ? trTxt(egKlMsg) : s ? trTxt(`${egKlGr(s)} g gezählt`) : ''; }
}
/* Zusammengesetzter Balken von 0 bis zum oberen Rand des Zielbereichs. T: [Kennung, Name, Gramm]; luecke: gestrichelter Rest im Beispiel */
function egKlBalken(T, z, luecke, aria){
  const W = 340, y = 18, h = 32, X = v => Math.min(W, v / z.hi * W); let v0 = 0;
  const seg = T.map(([, , g], i) => { const a = X(v0), b = X(v0 + g); v0 += g; const w = b - a; if (w < .5) return ''; const t = String(g), tw = t.length * 7 + 4, pas = w >= tw && Math.abs((a + b) / 2 - X(z.lo)) > tw / 2 + 1; /* keine Zahl unter dem Strich des Zielbereichs */
    return `<rect x="${a.toFixed(1)}" y="${y}" width="${Math.max(.5, w - 1).toFixed(1)}" height="${h}" class="eg-sb eg-f0"/>${pas ? `<text x="${((a + b) / 2).toFixed(1)}" y="${y + 20}" text-anchor="middle" class="eg-pl eg-pi">${t}</text>` : ''}`; }).join('');
  const re = luecke && z.lo > v0 ? (a => { const b = X(z.lo), t = String(z.lo - v0); return `<rect x="${(a + .5).toFixed(1)}" y="${y + .5}" width="${(b - a - 2).toFixed(1)}" height="${h - 1}" class="eg-rest"/>${b - a >= t.length * 7 + 4 ? `<text x="${((a + b) / 2).toFixed(1)}" y="${y + 20}" text-anchor="middle" class="eg-t">${t}</text>` : ''}`; })(X(v0)) : '';
  const l = X(z.lo);
  return `<svg viewBox="0 0 ${W} 74" class="eg-kb" role="img" aria-label="${aria}"><rect x="0" y="${y}" width="${W}" height="${h}" class="eg-spur"/>${re}${seg}<rect x="${(l - 1).toFixed(1)}" y="${y - 5}" width="2" height="${h + 10}" class="eg-mk"/><rect x="${W - 2}" y="${y - 5}" width="2" height="${h + 10}" class="eg-mk"/>
    <text x="${W}" y="10" text-anchor="end" class="eg-t">Zielbereich</text><text x="0" y="${y + h + 18}" class="eg-t">0</text><text x="${(l + 6).toFixed(1)}" y="${y + h + 18}" text-anchor="end" class="eg-t">${egKlGr(z.lo)}</text><text x="${W}" y="${y + h + 18}" text-anchor="end" class="eg-t">${egKlGr(z.hi)} g</text></svg>`;
}
/* Beide Ladetage und das Frühstück am Eventtag. zahl: gezählte Stände zeigen, jung: ohne Gramm */
function egKlTage(p, t, z, zahl, jung){
  const hin = d => { const n = egTage(d); return n === 0 ? 'heute' : n === -1 ? 'gestern' : n === 1 ? 'morgen' : fmt(d); }, ev = [egKl5(z.kg * 1.5), egKl5(z.kg * 2.5)];
  const zeile = (d, txt, w, heute, voll) => `<div class="eg-tz${heute ? ' eg-hk' : ''}"><div><b>${egWt(d)}</b><span>${hin(d)}</span></div><div class="min-w-0">${jung ? '' : `<div class="eg-tb" style="width:${voll}%" aria-hidden="true">${w > 0 ? `<i style="width:${Math.min(100, w).toFixed(1)}%"></i>` : ''}</div>`}<p>${txt}</p></div></div>`;
  return `<div class="eg-ta">${t.D.map((d, i) => { const s = zahl ? egKlSum(d) : 0, n = egTage(d), nr = `<span>Ladetag ${i + 1} von 2</span>`;
    const txt = egKlBelegt(d) ? '<span>Eventtag, hier zählt die App nicht</span>' : jung ? nr : zahl && n < 0 ? `${nr} · <span>${s ? egKlGr(s) + ' g gezählt' : 'nicht gezählt'}</span>` : s ? `${nr} · <span>${egKlGr(s)} g gezählt</span>` : `${nr} · <span>Ziel ${egKlBer(z)}</span>`;
    return zeile(d, txt, egKlBelegt(d) ? 0 : s / z.hi * 100, n === 0, 100); }).join('')}${zeile(t.ev, `<span>nur Frühstück</span>${jung ? '' : ` · <span>${ev[0]} bis ${ev[1]} g</span>`}`, 0, t.n === 0, Math.round(ev[1] / z.hi * 100))}</div>`;
}
/* Satz zum Beispieltag (Fachregel 5.2) */
function egKlBspSatz(z, sum){
  if (sum > z.hi) return 'Für dich reicht weniger, lass eine Zwischenmahlzeit weg.'; if (sum >= z.lo) return 'Das reicht für dich.';
  const f = z.lo - sum, n = Math.ceil(f / 40);
  return n >= 4 ? `Im Beispiel fehlen für dich etwa ${f} g. Am einfachsten sind größere Portionen bei jeder Mahlzeit, dazu Saft oder Sportgetränk.` : n === 1 ? `Im Beispiel fehlen für dich etwa ${f} g: Eine zusätzliche Flasche Saft oder Sportgetränk ist der einfachste Weg.` : `Im Beispiel fehlen für dich etwa ${f} g: ${n} zusätzliche Flaschen Saft oder Sportgetränk über den Tag sind der einfachste Weg.`;
}
/* Kopf des laufenden Ladetags: Texte ohne Lob und Tadel, ab 8 g pro kg kein „noch“ mehr (Fachregel a) */
function egKlLage(s, z, stunde){ return s > z.hi ? 'Das reicht für heute. Mehr bringt keinen Vorteil.' : s >= z.lo ? 'Im Zielbereich' : s >= z.ok ? 'Gut versorgt' : stunde >= 20 ? 'Iss, was dir guttut. Nichts erzwingen.' : `noch etwa ${egKlGr(z.lo - s)} g bis zum Zielbereich`; }
/* Schmale Summenleiste, solange der Kopf nach oben aus dem Bild ist. Eigene Höhe 0 (.eg-lei), deshalb verschiebt sie beim Ein- und Ausblenden nichts */
function egLeiste(){
  if (egLeiO) { egLeiO.disconnect(); egLeiO = null; }
  const l = document.querySelector('#eg-lade .eg-lei'), k = document.querySelector('#eg-lade .eg-kf .eg-gr'); if (!l || !k || !window.IntersectionObserver) return;
  const rootMargin = `-${nvOben()}px 0px 0px 0px`; /* F83: unter der haftenden Zeile zählt als nicht sichtbar */
  const f = E => E.forEach(e => { l.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < innerHeight / 2); });
  try { egLeiO = new IntersectionObserver(f, {root:document, rootMargin}); } catch (e) { egLeiO = new IntersectionObserver(f, {rootMargin}); } egLeiO.observe(k);
}
/* Karte „Kohlenhydrate laden“ in eventFuelPlan (46). An den zwei Ladetagen mit eigener Überschrift auf voller Breite */
function egLaden(p){ egLadeP = p; egKlFrag = false; egKlMsg = ''; const n = egTage(p.eventDate); return `${egLadetag(p.eventDate) ? `<p class="text-xs font-semibold" style="color:var(--teal)">Ladetag ${3 - n} von 2</p><h3 class="hd text-xl font-semibold">Kohlenhydrate laden</h3>` : ''}<p class="sr-only" role="status" id="eg-kls"></p><div id="eg-lade">${egLadeIn(p)}</div>`; }
function egLadeIn(p){
  const z = egKlZiel(p), t = egKlTag(p.eventDate), jung = kofJung(p), est = hkKgEst(p), an = egKlAn(p), offen = an ? t.offen : [], vorbei = t.n <= 0, bsp = EG_MAHL.reduce((s, q) => s + q[3], 0);
  const P = (x, c) => `<p class="${c || 'mt-2'}">${x}</p>`, kl = x => P(x, 'mt-2 text-xs eg-mu'), st = egKlSt(), hatG = !!Object.keys(st).length;
  const alt = `<p class="mt-3">Weniger Salat, Vollkorn und Fett, damit Platz bleibt. 1 bis 2 kg mehr auf der Waage sind normal: gespeicherte Energie und Wasser.</p>`;
  const info = `<details class="eg-dt" data-f="info"><summary data-f="infos">Gut zu wissen</summary><p>Wenn Essen und Gewicht dich belasten, sprich mit einer Ärztin, einem Arzt oder einer Ernährungsfachkraft.</p>${jung ? '' : '<p class="mt-2">Der Zielbereich sind 10 bis 12 g Kohlenhydrate pro kg Körpergewicht und Tag. Ab etwa 8 g pro kg bist du schon gut versorgt.</p><p class="mt-2">Portionen schwanken leicht um ein Drittel. Alle Mengen sind auf 5 g gerundet.</p>'}</details>`;
  const loesch = hatG ? egKlFrag ? `<div class="mt-2"><p>Alle gezählten Tage löschen?</p><div class="mt-2 flex gap-2"><button class="ghost flex-1 !py-2" style="min-height:44px" data-f="ja" onclick="egKlWeg(1)">Ja, löschen</button><button class="ghost flex-1 !py-2" style="min-height:44px" data-f="weg" onclick="egKlWeg()">Abbrechen</button></div></div>` : '<button class="eg-lk" data-f="weg" onclick="egKlWeg()">Zählung löschen</button>' : '';
  const fuss = `<div class="eg-fz">${loesch}${jung || egKlFrag ? '' : S.klAus ? '<button class="eg-lk" data-f="aus" onclick="egKlAus()">Mitzählen einblenden</button>' : '<button class="eg-lk" data-f="aus" onclick="egKlAus(1)">Mitzählen ausblenden</button>'}</div>`;
  const zeilen = L => `<div class="eg-li mt-2">${L}</div>`;
  if (jung) return `${P('Iss an den zwei Tagen vorher öfter Nudeln, Reis, Brot und trink Saft dazu.', '')}${egKlTage(p, t, z, false, true)}<h4 class="eyebrow mt-4">Ideen für einen Ladetag</h4>${zeilen(EG_MAHL.map(q => `<div class="eg-bz"><b>${q[1]}</b><span>${q[4] || q[2]}</span></div>`).join(''))}${alt}${info}${fuss}`;
  const gew = est ? `<div class="mt-2"><p>Trag dein Gewicht ein, dann stimmt dein Ziel.</p><button class="ghost mt-2 !py-2 text-sm" style="min-height:44px" data-f="kg" onclick="dykSet('settings', 'wf')">Gewicht eintragen</button></div>` : '';
  const ziel = `${P(est ? 'Dein Ziel je Ladetag, vorläufig' : `Dein Ziel je Ladetag (${f1(z.kg)} kg)`, 'text-xs eg-mu')}<p class="eg-gr">${egKlBer(z)}</p>`, erw = ageOf(p) >= 18 ? '' : kl('Für Erwachsene gedacht.'), zahl = !S.klAus, dia = kl('Gerundete Richtwerte, nicht für Diabetes-Berechnungen geeignet.');
  /* Vor den Ladetagen, am Eventtag, danach und ohne Mitzählen: nur ansehen */
  if (!offen.length) {
    const gez = zahl && t.n <= 1 && t.D.some(d => st[d]);
    return `${vorbei && gez ? '' : ziel}${vorbei ? "" : gew}${egKlTage(p, t, z, zahl && t.n <= 1, false)}${vorbei && gez ? kl('Nicht alles angetippt? Kein Problem.') : ''}${vorbei ? '' : `<h4 class="eyebrow mt-4">Beispiel für einen Ladetag: <span class="eg-nb">≈ ${bsp} g</span></h4>${egKlBalken(EG_MAHL.map(q => [q[0], q[1], q[3]]), z, true, `Beispiel für einen Ladetag: etwa ${bsp} g, Zielbereich ${egKlBer(z)}`)}${P(egKlBspSatz(z, bsp))}${kl(zahl && t.n > 1 ? 'Vorschlag zum Nachmachen. An den zwei Ladetagen tippst du hier an, was du gegessen hast.' : 'Vorschlag zum Nachmachen.')}${zeilen(EG_MAHL.map(q => `<div class="eg-bz"><b>${q[1]}</b><b class="eg-we">≈ ${q[3]} g</b><span>${q[2]}</span></div>`).join(''))}`}${erw}${dia}${alt}${info}${fuss}`;
  }
  const ds = offen.includes(egKlSel) ? egKlSel : offen[offen.length - 1], heute = ds === iso(0), e = st[ds] || {m:{}, x:{}, g:0}, T = egKlTeile(e), s = T.reduce((q, x) => q + x[2], 0);
  const kopf = !s ? `${P(heute ? (est ? 'Ziel heute, vorläufig' : `Ziel heute (${f1(z.kg)} kg)`) : `<span>${egWt(ds)}</span>: <span>nicht gezählt</span>`, 'text-xs eg-mu')}<p class="eg-gr">${egKlBer(z)}</p>${P('Tippe an, was du gegessen hast.', 'mt-1')}`
    : heute ? `<p class="eg-gr">${egKlGr(s)} g</p><p class="eg-mu">${est ? `Ziel heute, vorläufig: ${egKlBer(z)}` : `von ${egKlBer(z)} heute`}</p>${est ? '' : `<p class="mt-1 font-semibold">${egKlLage(s, z, new Date().getHours())}</p>`}`
    : `<p class="eg-gr"><span>${egWt(ds)}</span>: <span>${egKlGr(s)} g gezählt</span></p>${P('Nicht alles angetippt? Kein Problem.', 'mt-1 eg-mu')}`;
  const wahl = offen.length > 1 ? `<div class="mt-3 flex flex-wrap gap-2">${offen.slice().reverse().map(d => { const on = d === ds; return `<button class="eg-kn${on ? ' on' : ''}" aria-pressed="${on}" data-f="t${d}" onclick="egKlTagW('${d}')"><span>${egWt(d)}</span> <span>${d === iso(0) ? 'heute' : 'nachtragen'}</span></button>`; }).join('')}</div>` : '';
  const mahl = EG_MAHL.map(([k, n, was, g]) => { const v = e.m[k], zu = v && egKlPo !== k, gr = `<b class="eg-we">≈ ${egKl5(g * (v || 1))} g</b>`; return `<div class="eg-kz${zu ? ' eg-zu' : ''}"><button class="eg-ha" aria-pressed="${!!v}" data-f="m${k}" onclick="egKlTog('${ds}', '${k}')"><i class="${v ? 'on' : ''}" aria-hidden="true">${v ? svgI(FIC.check, 16) : ''}</i><span class="min-w-0"><b>${n}</b><span>${was}</span></span>${zu ? '' : gr}</button>${zu ? `<button class="eg-oe" data-f="o${k}" onclick="egKlAuf('${ds}', '${k}')">${gr}<span><span>${v === 1.5 ? '1½' : EG_KLP.find(q => q[0] === v)[1]}</span> · <span>ändern</span></span></button>` : v ? `<div class="eg-po" role="group" aria-label="Portion">${EG_KLP.map(([x, l]) => `<button class="eg-kn${x === v ? ' on' : ''}" aria-pressed="${x === v}" data-f="p${k}${x}" onclick="egKlTeil('${ds}', '${k}', ${x})">${l}</button>`).join('')}</div>` : ''}</div>`; }).join('');
  const extra = EG_KLX.map(([k, n, por, g]) => { const v = e.x[k] || 0; return `<div class="eg-xz"><span class="min-w-0"><b>${n}</b><span><span>${por}</span> · <span>≈ ${g} g</span></span></span><div><button class="eg-kn" aria-label="${n}: eins weniger" data-f="w${k}"${v ? '' : ' aria-disabled="true"'} onclick="egKlPlus('${ds}', '${k}', -1)">−</button><b aria-hidden="true">${v || ''}</b><button class="eg-kn" aria-label="${n}: eins mehr" data-f="h${k}" onclick="egKlPlus('${ds}', '${k}', 1)">+</button></div></div>`; }).join('');
  const eigen = `<div class="eg-eg"><label for="egKlGi">Gramm Kohlenhydrate (nicht Gewicht des Essens)</label><div class="flex gap-2"><input id="egKlGi" data-f="gi" class="inp min-w-0 flex-1" inputmode="decimal" maxlength="6" autocomplete="off"${egKlMsg ? ' aria-invalid="true" aria-describedby="egKlGm"' : ''} onkeydown="if(event.key==='Enter')egKlG('${ds}', this.value)"><button class="ghost !w-auto !px-4" style="min-height:44px" data-f="gp" onclick="egKlG('${ds}', document.getElementById('egKlGi').value)">Dazuzählen</button></div>${egKlMsg ? `<p id="egKlGm" class="mt-1 text-xs">${egKlMsg}</p>` : ''}${e.g ? `<div class="flex items-center justify-between gap-2"><span><span>Eigene Angabe</span>: <b>≈ ${egKlGr(e.g)} g</b></span><button class="eg-lk" data-f="gn" onclick="egKlG('${ds}', null)">Zurücknehmen</button></div>` : ''}</div>`;
  const lei = s ? `<div class="eg-lei" aria-hidden="true"><div><p><b>${egKlGr(s)} g</b>${heute ? ` · <span>${est ? `Ziel vorläufig ${egKlBer(z)}` : `von ${egKlBer(z)}`}</span>` : ' <span>gezählt</span>'}</p><i><i style="width:${Math.min(100, s / z.hi * 100).toFixed(1)}%"></i></i></div></div>` : '';
  return `${lei}<div tabindex="-1" data-f="kopf" class="eg-kf">${kopf}</div>${gew}${egKlBalken(T, z, false, s ? `${egKlGr(s)} g gezählt, Zielbereich ${egKlBer(z)}` : `Zielbereich ${egKlBer(z)}`)}${wahl}
    <h4 class="eyebrow mt-4">Deine Ladetage</h4>${egKlTage(p, t, z, true, false)}<h4 class="eyebrow mt-4">Mahlzeiten</h4>${bsp > z.hi ? P('Alle Mahlzeiten zusammen wären mehr, als du brauchst. Such dir aus, was dir schmeckt.') : ''}
    <div class="eg-li mt-1">${mahl}</div><details class="eg-dt" data-f="mehr"><summary data-f="mehrs">Etwas anderes gegessen</summary>${extra}${eigen}</details>
    ${kl('Gezählt wird nur, was du antippst. Es bleibt auf deinem Gerät.')}${erw}${dia}${alt}${info}${fuss}`;
}

/* ---------- Heute ---------- */
/* Zeile nur an den zwei Ladetagen: neutral, ohne „noch x g“; unter 18 ohne Gramm, ausgeblendet ohne Zählstand */
function egLadeHeute(){
  try {
    if (S.kl && Object.keys(S.kl).some(d => d < iso(-EG_KLT))) { const st = egKlSt(); if (Object.keys(st).length) S.kl = st; else delete S.kl; save(); } /* nur wenn etwas zu alt war, also höchstens einmal am Tag */
    const h = egKlHeute(); if (!h) return ''; const z = egKlZiel(h.x.pp), s = egKlAn(S.p) ? egKlSum(iso(0)) : 0, nr = `<span>Ladetag ${3 - h.n} von 2</span>`;
    const txt = kofJung(S.p) ? nr : s ? `<span>${egKlGr(s)} g gezählt</span>, <span>Ziel ${egKlBer(z)}</span>` : `${nr} · <span>Ziel heute ${egKlBer(z)}</span>`;
    return `<button class="panel flex w-full items-center gap-3 p-4 text-left" id="eg-lh" onclick="egLadeGo('${ja(h.x.id)}')"><span class="mi">${svgI(EV_ICO.fuel, 20)}</span><span class="min-w-0 flex-1"><span class="block font-semibold">Kohlenhydrat-Laden</span><span class="block text-sm" style="color:var(--mute)">${txt}</span></span><span aria-hidden="true" class="text-xl">›</span></button>`;
  } catch (e) { elog(e); return ''; }
}
function egLadeGo(id){ nvMerk(); efSel = id || null; evFT = 0; egKlSel = null; goPg('event'); goPg('ev-fuel'); dykFocus('fx-laden'); }
/* „Wusstest du schon?“: nächstes Event mit Ladetagen */
const egLadeEv = () => S.p && S.p.goal === 'event' ? efList(S.p).filter(q => egTage(q.date) > 0 && efStrat(q).load).sort((a, b) => a.date.localeCompare(b.date))[0] || null : null;
function egDyk(){ const x = egLadeEv(); if (x) egLadeGo(x.id); else goPg('ev-fuel'); }

/* ---------- Anforderungsprofil ---------- */
/* Nur was das Event verlangt (Stufen 0 bis 3 aus evProfile), kein Vergleich mit dir. plan: Satz zum Trainingsplan, nur bei A-Events */
const EG_ANF = [['lng', 'Lange Anstiege (Schwelle)', 'Lange Anstiege'], ['dur', 'Grundlagenausdauer', 'Grundlagenausdauer'], ['med', 'Mittlere Anstiege (VO2max)', 'mittlere Anstiege'], ['tmp', 'Tempohärte im Feld', 'Tempohärte im Feld'], ['spr', 'Spritzigkeit (Antritte, Rampen)', 'Spritzigkeit']];
const EG_STU = ['kaum gefragt', 'etwas', 'wichtig', 'entscheidend'];
function egAnfTop(sc){ const m = Math.max(...EG_ANF.map(q => sc[q[0]] || 0)); return m < 2 ? [] : EG_ANF.filter(q => (sc[q[0]] || 0) === m).slice(0, 2); }
function egAnf(r, plan){
  const L = EG_ANF.map(q => [q[1], Math.min(3, Math.max(0, r.sc[q[0]] || 0))]).sort((a, b) => b[1] - a[1]), top = egAnfTop(r.sc), satz = EVTY[r.ty][1], ti = top.map(q => q[2]).join(' und ');
  return `<h3 class="eyebrow mt-4">Das verlangt dein Event</h3><div class="eg-anl">${L.map(([l, v]) => `<div><p><b>${l}</b><span class="${v >= 2 ? '' : 'eg-mu'}">${EG_STU[v]}</span></p><div class="eg-an" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= v ? 'on' : ''}"></i>`).join('')}</div></div>`).join('')}</div>
    <div class="eg-da"><h3 class="eyebrow">Darauf kommt es an</h3>${top.length ? `<p class="mt-1 text-lg font-semibold">${ti.charAt(0).toUpperCase() + ti.slice(1)}</p><p class="mt-1 text-sm eg-mu">${satz}</p>` : '<p class="mt-1 text-lg font-semibold">Kein Bereich sticht heraus</p>'}${plan ? `<p class="eg-pz">In der Aufbauphase setzt dein Plan auf ${EVMIX[r.ty].build}.</p>` : ''}<button class="eg-lk" onclick="goPg('sprof')">Deine Bestwerte ansehen ›</button></div>`;
}
