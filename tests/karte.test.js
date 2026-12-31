/* F90: Fahrten im Logbuch auf einer Karte (27g-karte.js). Kacheln von OpenStreetMap, standardmäßig an (Version 303), abschaltbar
   unter Einstellungen → Datenschutz; Linie in Web-Mercator darüber, Zoom und Verschieben, Rückfall auf die Linie bei Ladefehlern,
   nichts in der Sicherung.
   WICHTIG: Kein Test lädt echte Kacheln. Dafür sorgt tests/lib/harness.js für alle Tests (Richtlinie des Rahmens, mapUrl ersetzt,
   Gegenprobe nach jedem Test). kaStub ersetzt mapUrl hier zusätzlich durch eine eigene data:-Adresse und zählt die Aufrufe in __u. */
R.file = 'karte';
const KA_KEY = 'relentless.karte.ok', KA_AUS = {[KA_KEY]:'0'}; /* KA_AUS: Speicher eines Geräts, das die Karte abgeschaltet hat */
const KA_GIF = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const KA_KAPUTT = 'data:image/png;base64,AAAA';
/* Erfundene Runde: Start bei 47,6° N / 9,6° O, nördlichster Punkt 47,65° N, östlichster 9,76° O. klein: wenige hundert Meter */
const KA_LAT0 = 47.6, KA_LON0 = 9.6, KA_NORD = 47.65, KA_OST = 9.76;
function kaRide({gps = true, pw = true, klein = false} = {}){
  const pts = [], t0 = 1794470400; let d = 0;
  for (let i = 0; i < 3600; i++) { d += 8; const km = d / 1000, ang = km / 9, f = klein ? .01 : 1, q = {t:t0 + i, d, a:300 + km, p:pw ? 180 : null, h:140};
    if (gps) { q.lat = KA_LAT0 + Math.sin(ang) * .05 * f; q.lon = KA_LON0 + (1 - Math.cos(ang)) * .08 * f; } pts.push(q); }
  return {pts, ses:[], name:'Testfahrt'};
}
const kaStub = (a, url = KA_GIF) => a.$(`window.__u = window.__u || []; mapUrl = (z, x, y) => { __u.push([z, x, y].join('/')); return ${JSON.stringify(url)}; }`);
const kaBreit = async (a, w) => { a.f.style.width = w + 'px'; a.f.parentNode.style.width = w + 'px'; await a.tick(60); };
/* Frische App mit Plan und einer Fahrt. mapUrl ist ab dem Start ersetzt. o.plan: Angaben zum Plan, o.store: Speicher eines früheren Laufs */
async function kaApp(o = {}){
  const a = await boot({now:at(2026, 11, 16), store:o.store || null}); kaStub(a, o.url);
  if (o.breite) await kaBreit(a, o.breite);
  makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-06-20', ftp:250, hours:8, ...(o.plan || {})});
  if (o.theme) a.$(`S.theme = ${JSON.stringify(o.theme)}; save(); themeApply();`);
  a.w.__r = kaRide(o); const id = a.$("(() => { const x = summarize(__r, 'test.fit'); S.man = [x]; return x.id; })()"); await a.tick(150);
  return {a, id, D:a.w.document};
}
/* Fahrtseite öffnen und warten, bis die Strecke aus IndexedDB gezeichnet ist */
async function kaAuf(a, id){ a.$(`lbOpenRide('${id}')`); await a.spurDa(); a.$('render()'); await a.tick(80); }
const kaBox = a => a.w.document.getElementById('map-box');
const kaAsk = a => a.w.document.getElementById('map-ask');
const kaImgs = a => [...a.w.document.querySelectorAll('#map-box .map-k img')];
const kaKnopf = (a, k) => a.w.document.querySelector(`#map-box [data-b="${k}"]`);
const kaZ = (a, id) => a.$(`mapV['${id}'].z`);
/* Karte steht und alle Kacheln sind geladen (mapChk misst die Breite kurz nach dem Zeichnen neu) */
async function kaDa(a){ await a.tick(80); await a.wenn(() => { const I = kaImgs(a); return I.length > 0 && I.every(i => i.complete && i.naturalWidth > 0); }); await a.tick(30); }
/* Früher der Tipp auf „Karte laden“. Die Karte ist jetzt ohne Nachfrage da: nur noch warten, bis sie steht */
async function kaLaden(a){ ok(!kaAsk(a) || !/Karte laden|Load map/.test(kaAsk(a).innerText), 'kein Kasten „Karte laden“ mehr'); await kaDa(a); }
/* Bilder mit Adresse außerhalb der App (http/https, anderer Ursprung) */
const kaFremd = a => [...a.w.document.querySelectorAll('img')].map(i => i.getAttribute('src') || '').filter(s => /^(https?:)?\/\//i.test(s) && new URL(s, a.w.document.baseURI).origin !== location.origin);
/* Tatsächliche Anfragen des Rahmens an den Kartendienst (Browser-Protokoll, unabhängig von mapUrl) */
const kaNetz = a => a.w.performance.getEntriesByType('resource').map(e => e.name).filter(n => /openstreetmap/i.test(n));
const kaMitte = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const kaSchnitt = (p, q) => p.left < q.right - .5 && q.left < p.right - .5 && p.top < q.bottom - .5 && q.top < p.bottom - .5;
/* Web-Mercator unabhängig von der App (Formel der OSM-Kachelnamen): Weltpixel bei Zoomstufe z */
const kaWelt = (lat, lon, z) => { const n = 256 * 2 ** z, r = lat * Math.PI / 180; return [(lon + 180) / 360 * n, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n]; };
/* Soll-Lage eines Orts am Bildschirm, hergeleitet nur aus dem Kartenbild: die Kachel, die den Ort enthält (Name z/x/y und ihr Rechteck,
   1 px Überlappung abgezogen). null, wenn der Ort auf keiner Kachel im DOM liegt (außerhalb des Ausschnitts) */
function kaSoll(a, lat, lon){
  const I = kaImgs(a), z = +I[0].dataset.k.split('/')[0], [wx, wy] = kaWelt(lat, lon, z), img = I.find(i => { const [, x, y] = i.dataset.k.split('/').map(Number); return Math.floor(wx / 256) === x && Math.floor(wy / 256) === y; });
  if (!img) return null; const [, x, y] = img.dataset.k.split('/').map(Number), r = img.getBoundingClientRect();
  return [r.left + (wx - x * 256) * (r.width - 1) / 256, r.top + (wy - y * 256) * (r.height - 1) / 256];
}
/* Punkte der gezeichneten Linie am Bildschirm (über die Abbildung des SVG, wie der Browser sie zeichnet) */
function kaLinie(a){
  const svg = kaBox(a).querySelector('.map-svg'), m = svg.getScreenCTM(), d = svg.querySelector('.trk-ln').getAttribute('d');
  return [...d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map(q => [m.a * +q[1] + m.e, m.d * +q[2] + m.f]);
}
/* Linie und Kacheln deckungsgleich: Startmarke am Ort des Starts, Nord- und Ostrand der Linie an ihrem Ort (jeweils, wenn im Ausschnitt).
   Liefert die Zahl der geprüften Orte */
function kaDeckung(a, wo, tol = 2, min = 1){
  const s = kaMitte(kaBox(a).querySelector('.map-svg .trk-s')), e = kaSoll(a, KA_LAT0, KA_LON0), L = kaLinie(a), nord = kaSoll(a, KA_NORD, KA_LON0 + .08), ost = kaSoll(a, KA_LAT0, KA_OST); let n = 0;
  if (e) { n++; near(s[0], e[0], tol, wo + ': Start x'); near(s[1], e[1], tol, wo + ': Start y'); }
  if (nord) { n++; near(Math.min(...L.map(p => p[1])), nord[1], tol, wo + ': nördlichster Punkt der Linie'); }
  if (ost) { n++; near(Math.max(...L.map(p => p[0])), ost[0], tol, wo + ': östlichster Punkt der Linie'); }
  near(L[0][0], s[0], .6, wo + ': Linie beginnt an der Startmarke (x)'); near(L[0][1], s[1], .6, wo + ': Linie beginnt an der Startmarke (y)');
  ok(n >= min, wo + ': mindestens ' + min + ' Ort(e) im Ausschnitt geprüft, waren ' + n); return n;
}
const kaZeiger = (a, t, x, y, o = {}) => (o.ziel || kaBox(a)).dispatchEvent(new a.w.PointerEvent(t, {bubbles:true, cancelable:true, clientX:x, clientY:y, pointerId:7, isPrimary:true, pointerType:'touch', ...o.ev}));

test('Standard an: neue Nutzer sehen die Karte ohne Nachfrage; abgeschaltet: keine Kachel-Adresse, kein fremdes Bild, nur die Linie ohne Kasten', async () => {
  const n = await kaApp(); eq(n.a.store()[KA_KEY], undefined, 'neue Nutzer: kein Schlüssel'); eq(n.a.$('mapOk()'), true, 'ohne Schlüssel ist die Karte an');
  await kaAuf(n.a, n.id); await kaDa(n.a); ok(kaBox(n.a) && kaImgs(n.a).length > 0, 'Karte ohne Tipp'); ok(!kaAsk(n.a), 'kein Kasten'); ok(!/Karte laden/.test(n.a.text()), 'kein Knopf „Karte laden“');
  ok(n.a.$('__u.length') > 0, 'Kachel-Adressen über mapUrl'); eq(n.a.store()[KA_KEY], undefined, 'Ansehen schreibt keinen Schlüssel'); eq(kaNetz(n.a), [], 'im Test keine echte Kachel'); n.a.noErrors();
  /* abgeschaltet */
  const {a, id, D} = await kaApp({store:KA_AUS}); eq(a.$('mapOk()'), false, 'Wert 0: Karte aus');
  await kaAuf(a, id); a.page(null); await kaAuf(a, id); /* auch beim zweiten Öffnen nichts */
  eq(a.$('__u'), [], 'mapUrl abgeschaltet nie aufgerufen'); eq(a.$('__kacheln'), [], 'auch nicht vor kaStub (Zähler der Testumgebung)'); eq(kaFremd(a), [], 'kein Bild mit fremder Adresse'); eq(kaNetz(a), [], 'keine Anfrage an den Kartendienst');
  ok(!kaBox(a) && !D.querySelector('.map-k'), 'keine Karte im DOM'); ok(!D.getElementById('app').innerHTML.includes('tile.openstreetmap.org'), 'Kachel-Adresse steht nirgends in der Seite');
  const ln = D.querySelector('#fx-trk svg.trk-l'); ok(ln && !ln.classList.contains('map-svg') && ln.getBoundingClientRect().height > 50, 'Streckenlinie sichtbar');
  ok(ln.querySelector('.trk-ln') && ln.querySelector('.trk-s') && ln.querySelector('.trk-e'), 'Linie mit Start und Ziel');
  ok(!kaAsk(a), 'abgeschaltet: kein Kasten'); const t = D.getElementById('fx-trk').innerText; ok(!/Karte laden|OpenStreetMap|IP-Adresse|Kartendienst|Erneut versuchen/.test(t), 'abgeschaltet: kein Knopf, kein Datenschutzsatz: ' + t.slice(-200));
  a.noErrors();
});

test('Kachel-Adresse: nur in mapUrl, OSM-Schema z/x/y.png über https, kein Vorabladen, kein no-referrer', async () => {
  const a = await boot(), src = await appSource();
  eq(a.$('__mapUrlEcht(12, 2157, 1436)'), 'https://tile.openstreetmap.org/12/2157/1436.png', 'Adresse nach dem OSM-Schema (echte Funktion der App, von der Testumgebung beiseitegelegt)');
  ok(/^data:image\//.test(a.$('mapUrl(12, 2157, 1436)')), 'Testumgebung: mapUrl liefert ab dem Start nur ein eingebettetes Bild');
  eq(src.split('tile.openstreetmap.org').length - 1, 1, 'Kachel-Host steht genau einmal in der App (mapUrl)');
  ok(!/<(img|link|script|iframe)[^>]+openstreetmap/i.test(src), 'kein festes Bild, kein Vorabladen, keine Fremdbibliothek von OpenStreetMap in der Seite');
  kaStub(a); const im = a.$("mapImg({k:'12/2157/1436', z:12, x:2157, y:1436, l:0, t:0}, 300)"); ok(/^<img /.test(im) && !/referrerpolicy|crossorigin|loading=/i.test(im), 'Kachelbild ohne referrerpolicy (OSM verlangt den Referer): ' + im.slice(0, 200));
  const m = a.w.document.querySelector('meta[name=referrer]'); ok(!m || !/no-referrer$/i.test(m.content.trim()), 'kein meta referrer no-referrer');
  eq(a.$('MAP_OK_KEY'), KA_KEY, 'Schlüssel der Wahl'); ok(!a.$('BK_SIDE').includes(KA_KEY), 'Schlüssel nicht in BK_SIDE');
  const sw = await (await fetch('../public/sw.js', {cache:'no-store'})).text(); ok(!/openstreetmap/i.test(sw), 'Service Worker legt keine Kacheln ab');
  eq(kaNetz(a), [], 'keine Anfrage'); a.noErrors();
});

test('Karte ohne Nachfrage: kein Schlüssel nötig, Kacheln im DOM (begrenzt), Quellenangabe sichtbar und frei, kein no-referrer', async () => {
  const {a, id, D} = await kaApp({breite:375}); await kaAuf(a, id); await kaLaden(a);
  eq(a.store()[KA_KEY], undefined, 'Standard: kein Schlüssel geschrieben'); eq(a.$('mapOk()'), true);
  const box = kaBox(a), I = kaImgs(a); ok(box && !kaAsk(a), 'Karte ohne Kasten'); ok(I.length >= 1 && I.length <= 20, 'Kachelzahl 1 bis 20: ' + I.length); ok(I.length <= 8, 'höchstens 8 Kacheln je Ansicht (Zusage in 27g): ' + I.length);
  ok(a.$('__u.length') >= I.length, 'Adressen nur über mapUrl'); ok(I.every(i => i.getAttribute('src') === KA_GIF), 'jede Kachel hat die Adresse aus mapUrl');
  eq(new Set(I.map(i => i.dataset.k)).size, I.length, 'keine Kachel doppelt'); const z = kaZ(a, id); ok(I.every(i => +i.dataset.k.split('/')[0] === z), 'alle Kacheln in einer Zoomstufe');
  ok(I.every(i => !i.hasAttribute('referrerpolicy') && !i.hasAttribute('crossorigin') && i.getAttribute('alt') === ''), 'Bilder ohne referrerpolicy, mit leerem alt');
  eq(kaNetz(a), [], 'im Test keine echte Kachel geladen');
  /* Quellenangabe */
  const at = box.querySelector('a.map-at'); ok(at, 'Quellenangabe da'); eq(at.textContent.trim(), '© OpenStreetMap-Mitwirkende'); eq(at.getAttribute('href'), 'https://www.openstreetmap.org/copyright');
  eq(at.getAttribute('target'), '_blank'); ok(/noopener/.test(at.getAttribute('rel') || ''), 'rel noopener');
  const sp = at.querySelector('span') || at, rs = sp.getBoundingClientRect(), rb = box.getBoundingClientRect(), ra = at.getBoundingClientRect();
  ok(rs.width > 60 && rs.height >= 10 && rs.left >= rb.left - .5 && rs.right <= rb.right + .5 && rs.top >= rb.top - .5 && rs.bottom <= rb.bottom + .5, 'Quellenangabe liegt ganz in der Karte');
  ok(parseFloat(a.w.getComputedStyle(sp).fontSize) >= 10, 'lesbare Schrift'); ok(ra.height >= 44, 'Tippfläche der Quellenangabe mindestens 44 pt');
  const bs = [...box.querySelectorAll('.map-b')]; eq(bs.length, 3, 'drei Knöpfe');
  bs.forEach(b => ok(!kaSchnitt(b.getBoundingClientRect(), ra), 'Knopf ' + b.dataset.b + ' überdeckt die Quellenangabe nicht'));
  box.scrollIntoView({block:'center', behavior:'instant'}); const [mx, my] = kaMitte(sp), top = D.elementFromPoint(mx, my); ok(top && (top === sp || top === at || at.contains(top)), 'über der Quellenangabe liegt nichts anderes');
  /* Knöpfe */
  bs.forEach(b => { const r = b.getBoundingClientRect(); ok(r.width >= 44 && r.height >= 44, 'Knopf ' + b.dataset.b + ' mindestens 44 pt: ' + r.width + '×' + r.height); ok(b.getAttribute('aria-label'), 'Knopf beschriftet'); ok(b.querySelector('svg') && !/\p{Extended_Pictographic}/u.test(b.textContent), 'SVG statt Emoji'); });
  eq(bs.map(b => b.getAttribute('aria-label')), ['Karte vergrößern', 'Karte verkleinern', 'Ganze Strecke zeigen']);
  ok(/Start/.test(D.getElementById('fx-trk').innerText) && /Ziel/.test(D.getElementById('fx-trk').innerText) && /Norden oben/.test(D.getElementById('fx-trk').innerText), 'Legende Start, Ziel, Norden oben');
  a.noErrors();
});

test('Lage: Linie liegt in Web-Mercator auf den Kacheln (unabhängig nachgerechnet), Start und Ziel im Ausschnitt', async () => {
  for (const w of [375, 700]) {
    const {a, id} = await kaApp({breite:w}); await kaAuf(a, id); await kaLaden(a);
    eq(kaDeckung(a, w + ' pt'), 3, w + ' pt: Start, Nord- und Ostrand geprüft');
    const box = kaBox(a), rb = box.getBoundingClientRect(), S0 = kaMitte(box.querySelector('.map-svg .trk-s')), E0 = kaMitte(box.querySelector('.map-svg .trk-e')), drin = p => p[0] >= rb.left + 5 && p[0] <= rb.right - 5 && p[1] >= rb.top + 5 && p[1] <= rb.bottom - 5;
    ok(drin(S0) && drin(E0), w + ' pt: Start und Ziel im Ausschnitt'); const L = kaLinie(a); ok(L.length > 20 && L.every(drin), w + ' pt: ganze Strecke im Ausschnitt');
    /* Korrekturrunde 1: Knopfspalte verdeckt die Strecke nicht; Ziel zuerst gezeichnet, Start kleiner darüber (bei Rundkursen sichtbar) – auch in der Linie ohne Karte */
    const kn = kaKnopf(a, 'p').getBoundingClientRect(); ok(L.every(p => p[0] < kn.left), w + ' pt: Strecke links der Knöpfe');
    const sv = box.querySelector('.map-svg'), eS = sv.querySelector('.trk-e'), sS = sv.querySelector('.trk-s'); ok(!!(eS.compareDocumentPosition(sS) & 4) && +sS.getAttribute('r') * 2 < +eS.getAttribute('width'), w + ' pt: Start liegt über dem Ziel und ist kleiner');
    { const h = a.w.trkLineSvg('x', a.w.trkDec(a.$(`trkC['${id}']`))); ok(h.indexOf('class="trk-e"') < h.indexOf('class="trk-s"') && h.indexOf('class="trk-e"') > 0, w + ' pt: Linie ohne Karte in derselben Reihenfolge'); }
    near(rb.height, 242, .6, w + ' pt: Kartenfläche genau 240 hoch plus Rand (Kacheln nicht gestreckt)');
    /* Ziel: letzter Punkt der Fahrt (28,8 km auf der Runde) */
    const ang = 28.8 / 9, ez = kaSoll(a, KA_LAT0 + Math.sin(ang) * .05, KA_LON0 + (1 - Math.cos(ang)) * .08); near(E0[0], ez[0], 2, w + ' pt: Ziel x'); near(E0[1], ez[1], 2, w + ' pt: Ziel y');
    /* größtmögliche Zoomstufe: eine Stufe näher passte die Strecke nicht mehr in den Ausschnitt mit Rand */
    const xs = L.map(p => p[0]), ys = L.map(p => p[1]), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    /* Korrekturrunde 1: rechts bleiben 60 px für die Knopfspalte frei (MAP_KNOPF), links 20 (MAP_RAND) */
    ok(bw * 2 > rb.width - 2 - 80 || bh * 2 > rb.height - 42, w + ' pt: Ausschnitt nicht unnötig weit weg (Strecke ' + Math.round(bw) + '×' + Math.round(bh) + ' in ' + Math.round(rb.width) + '×' + Math.round(rb.height) + ')');
    /* Kacheln lückenlos: jede Ecke und die Mitte des Ausschnitts liegt in einer Kachel */
    const R = kaImgs(a).map(i => i.getBoundingClientRect()), ind = (x, y) => R.some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
    ok([[rb.left + 2, rb.top + 2], [rb.right - 2, rb.top + 2], [rb.left + 2, rb.bottom - 2], [rb.right - 2, rb.bottom - 2], [rb.left + rb.width / 2, rb.top + rb.height / 2]].every(p => ind(p[0], p[1])), w + ' pt: Ausschnitt vollständig mit Kacheln belegt');
    near(rb.height, 240 * rb.width / a.$(`mapV['${id}'].W`), 3, w + ' pt: Seitenverhältnis der Karte'); a.noErrors();
  }
});

test('Zoom: Plus und Minus bis zu den Grenzen, Kachelzahl bleibt begrenzt, Linie bleibt deckungsgleich, „Ganze Strecke zeigen“ stellt zurück', async () => {
  const {a, id} = await kaApp({breite:375}); await kaAuf(a, id); await kaLaden(a);
  const z0 = kaZ(a, id), s0 = kaMitte(kaBox(a).querySelector('.map-svg .trk-s')), e0 = kaMitte(kaBox(a).querySelector('.map-svg .trk-e')), box0 = kaBox(a);
  const mitte = () => kaMitte(kaBox(a)), start = () => kaMitte(kaBox(a).querySelector('.map-svg .trk-s'));
  /* Ein Schritt näher: Abstand des Starts zur Kartenmitte verdoppelt sich */
  const c = mitte(); kaKnopf(a, 'p').click(); eq(kaZ(a, id), z0 + 1, 'Plus: eine Stufe näher'); await kaDa(a);
  near(start()[0] - c[0], 2 * (s0[0] - c[0]), 2.5, 'Zoom um die Kartenmitte (x)'); near(start()[1] - c[1], 2 * (s0[1] - c[1]), 2.5, 'Zoom um die Kartenmitte (y)');
  ok(kaBox(a) === box0, 'Karte wird beim Zoomen nicht neu aufgebaut (kein Flackern)'); ok(kaImgs(a).length <= 8 && kaImgs(a).every(i => +i.dataset.k.split('/')[0] === z0 + 1), 'nur Kacheln der neuen Stufe');
  kaKnopf(a, 'm').click(); eq(kaZ(a, id), z0, 'Minus: eine Stufe zurück'); near(start()[0], s0[0], 1.5, 'Plus und Minus heben sich auf (x)'); near(start()[1], s0[1], 1.5, 'Plus und Minus heben sich auf (y)');
  /* Start in die Kartenmitte schieben: Dann bleibt er auf jeder Stufe sichtbar und lässt sich gegen das Kartenbild prüfen */
  kaZeiger(a, 'pointerdown', c[0], c[1]); kaZeiger(a, 'pointermove', c[0] + (c[0] - s0[0]) / 2, c[1] + (c[1] - s0[1]) / 2); kaZeiger(a, 'pointermove', 2 * c[0] - s0[0], 2 * c[1] - s0[1]); kaZeiger(a, 'pointerup', 0, 0);
  near(start()[0], c[0], 1.5, 'Start in der Mitte (x)'); near(start()[1], c[1], 1.5, 'Start in der Mitte (y)');
  const lage = wo => { const I = kaImgs(a), z = kaZ(a, id); ok(I.length >= 1 && I.length <= 8, wo + ': Kachelzahl ' + I.length); ok(I.every(i => +i.dataset.k.split('/')[0] === z), wo + ': nur Kacheln der aktuellen Stufe'); eq(new Set(I.map(i => i.dataset.k)).size, I.length, wo + ': keine Kachel doppelt');
    const s = start(), e = kaSoll(a, ln0[0], ln0[1]); ok(e, wo + ': Kachel unter dem Start vorhanden'); near(s[0], e[0], 2, wo + ': Start x auf dem Kartenbild'); near(s[1], e[1], 2, wo + ': Start y auf dem Kartenbild');
  };
  /* Ein Zoomschritt: Abstand des Starts zur Mitte wird mit f gestreckt (Zoom um die Mitte), danach Start wieder in die Mitte schieben,
     sonst wandert er mit jeder Stufe weiter hinaus (ein halber Pixel Abstand verdoppelt sich je Stufe) */
  const schritt = (k, f) => { const v = start(); kaKnopf(a, k).click(); const n = start(), wo = (f > 1 ? 'näher ' : 'weiter ') + kaZ(a, id);
    near(n[0] - c[0], f * (v[0] - c[0]), 1.5, wo + ': Zoom um die Mitte (x)'); near(n[1] - c[1], f * (v[1] - c[1]), 1.5, wo + ': Zoom um die Mitte (y)'); lage(wo);
    kaZeiger(a, 'pointerdown', c[0], c[1]); kaZeiger(a, 'pointermove', 2 * c[0] - n[0], 2 * c[1] - n[1]); kaZeiger(a, 'pointerup', 0, 0); near(start()[0], c[0], 1.5, wo + ': verschoben (x)'); near(start()[1], c[1], 1.5, wo + ': verschoben (y)'); lage(wo + ' nach Verschieben'); };
  /* Bei starkem Zoom zählt jeder Meter: Soll ist der erste Punkt der abgelegten Strecke (höchstens rund 10 m vom echten Start) */
  const ln0 = a.$(`trkReg['${id}:l'].ln[0]`); near(ln0[0], KA_LAT0, 1e-4, 'abgelegter Start (Breite)'); near(ln0[1], KA_LON0, 1.4e-4, 'abgelegter Start (Länge)');
  lage('Stufe ' + z0);
  /* bis zur oberen Grenze */
  for (let k = 0; k < 30 && !kaKnopf(a, 'p').disabled; k++) schritt('p', 2);
  eq(kaZ(a, id), 18, 'obere Grenze: Stufe 18'); ok(kaKnopf(a, 'p').disabled && !kaKnopf(a, 'm').disabled, 'Plus an der Grenze gesperrt, Minus frei');
  a.$(`mapZoom('${id}', 1)`); eq(kaZ(a, id), 18, 'über die Grenze geht es nicht');
  /* bis zur unteren Grenze */
  for (let k = 0; k < 30 && !kaKnopf(a, 'm').disabled; k++) schritt('m', .5);
  eq(kaZ(a, id), 3, 'untere Grenze: Stufe 3'); ok(kaKnopf(a, 'm').disabled && !kaKnopf(a, 'p').disabled, 'Minus an der Grenze gesperrt, Plus frei');
  a.$(`mapZoom('${id}', -1)`); eq(kaZ(a, id), 3, 'unter die Grenze geht es nicht');
  ok(a.$('__u').every(k => { const [z, x, y] = k.split('/').map(Number); return z >= 3 && z <= 18 && x >= 0 && x < 2 ** z && y >= 0 && y < 2 ** z; }), 'alle angefragten Kacheln gültig (z 3–18, x und y im Bereich)');
  /* zurück auf die ganze Strecke */
  kaKnopf(a, 'f').click(); await kaDa(a); eq(kaZ(a, id), z0, '„Ganze Strecke zeigen“: Stufe wie am Anfang');
  near(start()[0], s0[0], 1, 'Start wieder am alten Platz (x)'); near(start()[1], s0[1], 1, 'Start wieder am alten Platz (y)'); const e1 = kaMitte(kaBox(a).querySelector('.map-svg .trk-e')); near(e1[0], e0[0], 1, 'Ziel x'); near(e1[1], e0[1], 1, 'Ziel y');
  eq(kaDeckung(a, 'nach Zurückstellen'), 3); ok(!kaKnopf(a, 'p').disabled && !kaKnopf(a, 'm').disabled, 'beide Zoom-Knöpfe wieder frei');
  eq(a.store()[KA_KEY], undefined); eq(kaNetz(a), [], 'keine echte Kachel'); a.noErrors();
});

test('Verschieben: Karte und Linie folgen dem Finger, Knöpfe und rechte Maustaste verschieben nicht, Stand bleibt beim Neuzeichnen', async () => {
  const {a, id} = await kaApp({breite:375}); await kaAuf(a, id); await kaLaden(a);
  const box = kaBox(a), [cx, cy] = kaMitte(box), start = () => kaMitte(kaBox(a).querySelector('.map-svg .trk-s')), s0 = start(), k0 = kaImgs(a)[0].dataset.k, kr = k => kaImgs(a).find(i => i.dataset.k === k).getBoundingClientRect(), t0 = kr(k0);
  eq(a.w.getComputedStyle(box).touchAction, 'pan-y', 'senkrechtes Wischen blättert weiter die Seite');
  kaZeiger(a, 'pointerdown', cx, cy); for (let k = 1; k <= 5; k++) kaZeiger(a, 'pointermove', cx - 12 * k, cy + 6 * k);
  near(start()[0], s0[0] - 60, 1.5, 'Linie folgt dem Finger (x)'); near(start()[1], s0[1] + 30, 1.5, 'Linie folgt dem Finger (y)');
  near(kr(k0).left, t0.left - 60, 1.5, 'Kachel folgt dem Finger (x)'); near(kr(k0).top, t0.top + 30, 1.5, 'Kachel folgt dem Finger (y)');
  kaDeckung(a, 'beim Verschieben'); ok(kaImgs(a).length <= 8, 'Kachelzahl begrenzt: ' + kaImgs(a).length); ok(kaBox(a) === box, 'kein Neuaufbau beim Verschieben');
  kaZeiger(a, 'pointerup', cx - 60, cy + 30); const s1 = start(); kaZeiger(a, 'pointermove', cx + 80, cy + 80); eq(start(), s1, 'nach dem Loslassen bewegt sich nichts mehr');
  /* anderer Zeiger während des Ziehens zählt nicht */
  kaZeiger(a, 'pointerdown', cx, cy); kaZeiger(a, 'pointermove', cx + 40, cy, {ev:{pointerId:9}}); eq(start(), s1, 'fremder Zeiger verschiebt nicht'); kaZeiger(a, 'pointercancel', cx, cy); kaZeiger(a, 'pointermove', cx + 40, cy); eq(start(), s1, 'nach Abbruch bewegt sich nichts');
  /* Zeiger auf einem Knopf oder der Quellenangabe, rechte Maustaste: kein Verschieben */
  const p = kaKnopf(a, 'p'), [px, py] = kaMitte(p); kaZeiger(a, 'pointerdown', px, py, {ziel:p}); kaZeiger(a, 'pointermove', px - 50, py); eq(start(), s1, 'Ziehen auf dem Knopf verschiebt nicht'); kaZeiger(a, 'pointerup', px, py);
  kaZeiger(a, 'pointerdown', cx, cy, {ev:{pointerType:'mouse', button:2}}); kaZeiger(a, 'pointermove', cx - 50, cy, {ev:{pointerType:'mouse'}}); eq(start(), s1, 'rechte Maustaste verschiebt nicht'); kaZeiger(a, 'pointerup', cx, cy);
  kaZeiger(a, 'pointerdown', cx, cy, {ev:{pointerType:'mouse', button:0}}); kaZeiger(a, 'pointermove', cx + 20, cy, {ev:{pointerType:'mouse', buttons:1}}); near(start()[0], s1[0] + 20, 1.5, 'linke Maustaste verschiebt');
  /* Korrekturrunde 1: Loslassen außerhalb verpasst (keine Taste mehr gedrückt): Karte klebt nicht an der Maus */
  kaZeiger(a, 'pointermove', cx + 60, cy, {ev:{pointerType:'mouse', buttons:0}}); near(start()[0], s1[0] + 20, 1.5, 'ohne gedrückte Taste keine Bewegung'); kaZeiger(a, 'pointermove', cx + 90, cy, {ev:{pointerType:'mouse', buttons:1}}); near(start()[0], s1[0] + 20, 1.5, 'Ziehen ist beendet'); kaZeiger(a, 'pointerup', cx, cy);
  /* weit über den Rand der Welt hinaus: kein Fehler, Kacheln bleiben gültig */
  for (let k = 0; k < 14; k++) kaKnopf(a, 'm').click(); kaZeiger(a, 'pointerdown', cx, cy); for (let k = 1; k <= 30; k++) kaZeiger(a, 'pointermove', cx + 150 * k, cy + 150 * k); kaZeiger(a, 'pointerup', cx, cy);
  ok(kaImgs(a).length <= 8, 'am Weltrand Kachelzahl begrenzt'); ok(a.$('__u').every(k => { const [z, x, y] = k.split('/').map(Number); return x >= 0 && x < 2 ** z && y >= 0 && y < 2 ** z; }), 'am Weltrand nur gültige Kacheln');
  /* Neuzeichnen der Seite behält den Ausschnitt, erneutes Öffnen der Fahrt auch */
  kaKnopf(a, 'f').click(); kaZeiger(a, 'pointerdown', cx, cy); kaZeiger(a, 'pointermove', cx - 30, cy); kaZeiger(a, 'pointerup', cx, cy); const s2 = start(); near(s2[0], s0[0] - 30, 1.5, 'nach Zurückstellen um 30 verschoben');
  a.$('render()'); await kaDa(a); near(start()[0], s2[0], 1, 'Ausschnitt bleibt beim Neuzeichnen (x)'); near(start()[1], s2[1], 1, 'Ausschnitt bleibt beim Neuzeichnen (y)'); kaDeckung(a, 'nach Neuzeichnen');
  kaKnopf(a, 'p').click(); const z = kaZ(a, id); a.$('render()'); await kaDa(a); eq(kaZ(a, id), z, 'Zoomstufe bleibt beim Neuzeichnen');
  a.page(null); await kaAuf(a, id); await kaDa(a); eq(kaZ(a, id), z, 'Zoomstufe bleibt beim erneuten Öffnen der Fahrt');
  a.noErrors();
});

test('Ladefehler: Rückfall auf die Linie mit Hinweis und „Erneut versuchen“, Karte bleibt eingeschaltet, danach wieder Karte', async () => {
  const {a, id, D} = await kaApp({url:KA_KAPUTT}); await kaAuf(a, id);
  ok(await a.wenn(() => !kaBox(a) && kaAsk(a)), 'Karte verschwindet, wenn keine Kachel lädt'); await a.tick(50); ok(a.$('__u.length') > 0, 'es wurde versucht');
  const ln = D.querySelector('#fx-trk svg.trk-l'); ok(ln && !ln.classList.contains('map-svg') && ln.querySelector('.trk-ln'), 'Linie wieder da');
  ok(/Die Karte ist gerade nicht erreichbar\./.test(kaAsk(a).innerText), 'Hinweis: ' + kaAsk(a).innerText);
  const rb = () => [...kaAsk(a).querySelectorAll('button')].find(b => b.textContent.trim() === 'Erneut versuchen'); ok(rb(), 'Knopf „Erneut versuchen“'); ok(rb().getBoundingClientRect().height >= 44, '44 pt');
  ok(!/Karte laden|IP-Adresse/.test(kaAsk(a).innerText), 'kein Knopf „Karte laden“, kein Datenschutzsatz'); eq(a.$('mapOk()'), true, 'Karte bleibt bei Ladefehler eingeschaltet'); eq(a.store()[KA_KEY], undefined, 'Ladefehler schreibt keinen Schlüssel'); eq(D.querySelectorAll('.map-k img').length, 0, 'keine Kachelreste');
  /* Neuzeichnen allein versucht es nicht endlos erneut */
  const n0 = a.$('__u.length'); a.$('render()'); await a.tick(60); eq(a.$('__u.length'), n0, 'kein neuer Ladeversuch ohne Tipp'); ok(kaAsk(a) && !kaBox(a), 'Hinweis bleibt');
  /* Erneut versuchen, Dienst weiter gestört */
  rb().click(); ok(a.$('__u.length') > n0, 'neuer Ladeversuch'); ok(await a.wenn(() => !kaBox(a) && kaAsk(a) && /nicht erreichbar/.test(kaAsk(a).innerText)), 'wieder Rückfall');
  /* Dienst wieder da */
  kaStub(a, KA_GIF); rb().click(); await kaDa(a); ok(kaBox(a) && kaImgs(a).length > 0 && !kaAsk(a), 'Karte nach erneutem Versuch'); kaDeckung(a, 'nach erneutem Versuch');
  eq(kaNetz(a), [], 'keine echte Kachel'); a.noErrors();
});

test('Ladefehler: nicht erreichbarer Dienst (Port ohne Dienst) und kein Netz – Linie statt Karte, keine Laufzeitfehler', async () => {
  const {a, id} = await kaApp({url:'http://127.0.0.1:1/x.png'}); await kaAuf(a, id);
  ok(await a.wenn(() => !kaBox(a) && kaAsk(a) && /nicht erreichbar/.test(kaAsk(a).innerText), 15000), 'Rückfall bei abgelehnter Verbindung'); a.noErrors();
  /* Ohne Netz gar nicht erst anfragen */
  const b = await kaApp(); b.a.$(`Object.defineProperty(navigator, 'onLine', {configurable:true, get:() => false})`); await kaAuf(b.a, b.id);
  ok(!kaBox(b.a) && /nicht erreichbar/.test(kaAsk(b.a).innerText) && b.D.querySelector('#fx-trk svg.trk-l'), 'ohne Netz: Linie mit Hinweis'); eq(b.a.$('__u'), [], 'ohne Netz keine Kachel-Adresse');
  b.a.$(`Object.defineProperty(navigator, 'onLine', {configurable:true, get:() => true})`); [...kaAsk(b.a).querySelectorAll('button')].find(x => x.textContent.trim() === 'Erneut versuchen').click(); await kaDa(b.a);
  ok(kaBox(b.a) && kaImgs(b.a).length > 0, 'wieder im Netz: Karte'); b.a.noErrors();
});

test('Teilweise Ladefehler: geladene Kacheln bleiben, die Karte fällt nicht zurück', async () => {
  const {a, id} = await kaApp(); a.$(`window.__n = 0; mapUrl = (z, x, y) => { __u.push([z, x, y].join('/')); return __n++ % 2 ? ${JSON.stringify(KA_KAPUTT)} : ${JSON.stringify(KA_GIF)}; }`);
  await kaAuf(a, id); await a.tick(400);
  ok(kaBox(a) && !kaAsk(a), 'Karte bleibt stehen'); ok(kaImgs(a).length >= 1 && kaImgs(a).every(i => i.naturalWidth > 0), 'nur geladene Kacheln im DOM (keine Bruchbilder)'); ok(kaBox(a).querySelector('a.map-at'), 'Quellenangabe bleibt'); a.noErrors();
});

/* Korrekturrunde 1: Sonst entstünde bei 403/429 eine Anfrage je Zeigerbewegung (mapLd entfernte die Kachel, mapPaint fügte sie wieder ein) */
test('Fehlgeschlagene Kachel wird beim Verschieben, Zoomen und Neuzeichnen nicht erneut angefragt, erst nach „Erneut versuchen“', async () => {
  /* Abgeschaltet öffnen und dann einschalten: So entsteht die Karte in genau einem Zeichnen (wie früher nach dem Tipp), die Zahl der Anfragen ist eindeutig */
  const {a, id} = await kaApp({store:KA_AUS}); a.$(`window.__bad = null; mapUrl = (z, x, y) => { const k = [z, x, y].join('/'); __u.push(k); if (__bad === null) __bad = k; return k === __bad ? ${JSON.stringify(KA_KAPUTT)} : ${JSON.stringify(KA_GIF)}; }`);
  await kaAuf(a, id); eq(a.$('__u'), [], 'abgeschaltet: keine Anfrage'); a.w.mapSet(true); await a.tick(400);
  const n = () => a.$('__u.filter(k => k === __bad).length'), imBild = () => a.$(`mapTiles(mapV['${id}']).some(t => t.k === __bad)`);
  ok(kaBox(a) && !kaAsk(a), 'Karte steht (übrige Kacheln geladen)'); eq(n(), 1, 'einmal angefragt'); eq(a.$('Object.keys(mapBad)'), [a.$('__bad')], 'als fehlgeschlagen gemerkt');
  ok(!kaImgs(a).some(i => i.dataset.k === a.$('__bad')), 'kein Bruchbild im DOM');
  const [cx, cy] = kaMitte(kaBox(a)); kaZeiger(a, 'pointerdown', cx, cy); for (let k = 1; k <= 12; k++) kaZeiger(a, 'pointermove', cx + k * 2, cy + k); kaZeiger(a, 'pointerup', cx + 24, cy + 12);
  ok(imBild(), 'Kachel liegt weiter im Ausschnitt'); eq(n(), 1, 'Verschieben fragt sie nicht erneut an');
  kaKnopf(a, 'p').click(); kaKnopf(a, 'm').click(); await a.tick(60); ok(imBild(), 'nach Plus und Minus wieder im Ausschnitt'); eq(n(), 1, 'Zoomen fragt sie nicht erneut an');
  a.$('render()'); await a.tick(150); ok(kaBox(a), 'Karte nach Neuzeichnen'); eq(n(), 1, 'Neuzeichnen fragt sie nicht erneut an');
  await kaBreit(a, 420); await a.tick(150); eq(n(), 1, 'andere Breite (mapChk) fragt sie nicht erneut an'); await kaBreit(a, 375);
  /* „Erneut versuchen“ ruft mapRetry; der Knopf selbst steht nur im Rückfall (Test „Ladefehler“) */
  a.$('__bad = "-"'); a.w.mapRetry(); await kaDa(a); eq(a.$('Object.keys(mapBad).length'), 0, 'Merker geleert'); ok(a.$('__u.length') > 0 && kaImgs(a).every(i => i.naturalWidth > 0), 'neuer Versuch lädt alle Kacheln');
  eq(kaNetz(a), [], 'keine echte Kachel'); a.noErrors();
});

test('Einstellungen → Datenschutz: Schalter ist ein Abschalter – Standard „Karte anzeigen“, „Keine Karte“ bleibt über den Neustart, danach keine Kachel', async () => {
  const {a, id, D} = await kaApp(); const t = a.page('set-priv');
  ok(/Karte im Logbuch/.test(t) && /OpenStreetMap/.test(t) && /IP-Adresse/.test(t), 'Abschnitt mit Erklärung'); ok(D.getElementById('fx-map'), 'Anker #fx-map');
  eq(D.querySelector('#fx-map p.mt-1').innerText.replace(/\s+/g, ' ').trim(), 'Die Karte im Logbuch kommt von OpenStreetMap. Dabei erfährt der Kartendienst deine IP-Adresse und den Kartenausschnitt. Hier kannst du sie abschalten.', 'Wortlaut der Erklärung');
  ok(!/Wenn du es erlaubst|Ohne Zustimmung/.test(D.getElementById('fx-map').innerText), 'kein Satz mehr über eine Zustimmung');
  const ch = d => [...d.querySelectorAll('#mapChips button')], an = (d = D) => ch(d).find(b => b.textContent.trim() === 'Karte anzeigen'), aus = (d = D) => ch(d).find(b => b.textContent.trim() === 'Keine Karte');
  eq(ch(D).map(b => b.textContent.trim()), ['Karte anzeigen', 'Keine Karte'], 'zwei Wahlknöpfe'); ok(ch(D).every(b => b.getBoundingClientRect().height >= 44), 'Wahlknöpfe mindestens 44 pt');
  const gew = b => /background:\s*var\(--ice\)/.test(b.getAttribute('style') || ''); /* gewählter Knopf wie überall in der App (chip): gefüllt */ ok(gew(an()) && !gew(aus()), 'Standard: „Karte anzeigen“ gewählt');
  eq(a.$('__u'), [], 'Einstellungen laden keine Kachel'); eq(a.store()[KA_KEY], undefined, 'Standard ohne Schlüssel');
  /* abschalten */
  aus().click(); eq(a.store()[KA_KEY], '0', 'Schalter schreibt „aus“'); eq(a.$('mapOk()'), false); ok(gew(aus()) && !gew(an()), '„Keine Karte“ gewählt'); eq(a.$('pg'), 'set-priv', 'bleibt auf der Seite');
  await kaAuf(a, id); ok(!kaBox(a) && D.querySelectorAll('.map-k img').length === 0, 'keine Karte'); ok(D.querySelector('#fx-trk svg.trk-l') && !kaAsk(a), 'nur die Linie, ohne Kasten');
  eq(a.$('__u'), [], 'abgeschaltet keine Kachel-Adresse'); eq(kaFremd(a), [], 'kein fremdes Bild');
  /* Die Wahl „aus“ gilt auch nach einem Neustart der App (Speicher übernommen) */
  const b = await kaApp({store:a.store()}); eq(b.a.$('mapOk()'), false, '„aus“ überlebt den Neustart'); await kaAuf(b.a, b.id); ok(!kaBox(b.a) && !kaAsk(b.a) && b.D.querySelector('#fx-trk svg.trk-l'), 'Neustart nach Abschalten: nur die Linie'); eq(b.a.$('__u'), []);
  b.a.page('set-priv'); ok(gew(aus(b.D)) && !gew(an(b.D)), 'nach dem Neustart ist „Keine Karte“ gewählt');
  /* wieder einschalten */
  an(b.D).click(); eq(b.a.store()[KA_KEY], '1', 'Schalter schreibt „an“'); ok(gew(an(b.D)) && !gew(aus(b.D)), '„Karte anzeigen“ gewählt'); eq(b.a.$('__u'), [], 'Einschalten allein lädt nichts');
  await kaAuf(b.a, b.id); await kaDa(b.a); ok(kaBox(b.a) && kaImgs(b.a).length > 0 && !kaAsk(b.a), 'Fahrt zeigt die Karte wieder');
  /* Abschalten bei offener Karte: Kacheln verschwinden sofort */
  b.a.w.mapSet(false); await b.a.tick(60); ok(!kaBox(b.a) && b.D.querySelectorAll('.map-k img').length === 0 && b.D.querySelector('#fx-trk svg.trk-l'), 'Abschalten räumt die Karte ab'); b.a.w.mapSet(true);
  const c = await kaApp({store:b.a.store()}); eq(c.a.$('mapOk()'), true, '„an“ überlebt den Neustart'); await kaAuf(c.a, c.id); await kaDa(c.a); ok(kaBox(c.a), 'Neustart: Karte sofort');
  a.noErrors(); b.a.noErrors(); c.a.noErrors();
});

test('Zurücksetzen der App stellt die Karte wieder an; nur der Wert „0“ schaltet ab', async () => {
  const {a, id} = await kaApp({store:KA_AUS}); eq(a.$('mapOk()'), false);
  a.w.doReset(); eq(a.store()[KA_KEY], undefined, '„Alles zurücksetzen“ löscht den Schlüssel'); eq(a.$('mapOk()'), true, 'Standard: an'); a.noErrors();
  a.w.mapSet(false); eq(a.$('mapOk()'), false); a.w.doReset(); eq(a.$('mapOk()'), true, 'auch die Wahl der laufenden Sitzung ist zurückgesetzt'); eq(a.store()[KA_KEY], undefined); a.noErrors();
  for (const v of ['1', 'ja', 'true', '']) { const b = await boot({store:{[KA_KEY]:v}}); eq(b.$('mapOk()'), true, 'Wert ' + JSON.stringify(v) + ' schaltet nicht ab'); }
  { const b = await boot({store:KA_AUS}); eq(b.$('mapOk()'), false, 'Wert "0" schaltet ab'); }
  /* Speicher gesperrt (z. B. privater Modus): Karte an; Abschalten gilt für die Sitzung, kein Fehler */
  const c = await kaApp(); c.a.$(`localStorage.setItem = () => { throw new Error('voll'); }`); await kaAuf(c.a, c.id); await kaDa(c.a); ok(kaBox(c.a), 'Karte auch bei gesperrtem Speicher');
  c.a.w.mapSet(false); await c.a.tick(60); eq(c.a.$('mapOk()'), false, 'Abschalten gilt für die Sitzung'); ok(!kaBox(c.a), 'Karte weg'); c.a.w.mapSet(true); await kaDa(c.a); ok(kaBox(c.a), 'und wieder an'); c.a.noErrors();
});

test('Sicherung: Wahl steht nicht in der Datei; fremde oder alte Sicherung schaltet die Karte weder ein noch ab', async () => {
  const {a, id} = await kaApp(); await kaAuf(a, id); await kaDa(a); a.w.mapSet(false); eq(a.store()[KA_KEY], '0'); await a.w.exportPlans();
  const txt = await a.w.__downloads.find(x => /\.json$/.test(x.name)).blob.text(), o = JSON.parse(txt), sd = o.side;
  ok(!(KA_KEY in sd), 'Schlüssel nicht unter side'); ok(!txt.includes(KA_KEY) && !/karte\.ok/.test(txt), 'Schlüssel nirgends in der Sicherungsdatei'); ok(!/tile\.openstreetmap/.test(txt), 'keine Kachel-Adresse in der Datei');
  const raw = s => JSON.stringify({state:JSON.stringify(o.state), lib:JSON.stringify(o.lib), side:s});
  /* Gerät im Standard (an), fremde Sicherung mit „aus“: schaltet nicht ab */
  const b = await boot(); kaStub(b); b.$(`bkWriteRaw(${raw({...sd, [KA_KEY]:'0'})})`); eq(b.$('mapOk()'), true, 'fremde Sicherung schaltet nicht ab'); eq(b.store()[KA_KEY], undefined, 'Schlüssel nicht geschrieben');
  const b2 = await boot({store:b.store()}); eq(b2.$('mapOk()'), true, 'auch nach dem Neustart nicht');
  /* Gerät mit „aus“, fremde Sicherung mit „an“ bzw. alte Sicherung ohne den Schlüssel: Wahl bleibt */
  const c = await boot(); kaStub(c); c.w.mapSet(false); c.$(`bkWriteRaw(${raw({...sd, [KA_KEY]:'1'})})`); eq(c.store()[KA_KEY], '0', '„aus“ bleibt trotz fremder Sicherung mit „an“'); eq(c.$('mapOk()'), false);
  const c1 = await boot({store:c.store()}); eq(c1.$('mapOk()'), false, '„aus“ auch nach dem Neustart');
  const c2 = await boot(); kaStub(c2); c2.w.mapSet(false); c2.$(`bkWriteRaw(${raw({...sd})})`); eq(c2.store()[KA_KEY], '0', '„aus“ bleibt beim Wiederherstellen einer alten Sicherung'); eq(c2.$('mapOk()'), false);
  /* Wiederherstellen über den Dialog. Die App lädt sich danach neu, der Rahmen beginnt dann wieder mit seinem Startspeicher:
     Ob der Schlüssel geschrieben würde, prüft bkWriteRaw oben; hier zählt, dass dabei keine Kachel angefragt wird */
  const d = await kaApp({store:KA_AUS}); d.a.$(`bkImp = {o:bkParse(${JSON.stringify(JSON.stringify({...o, side:{...sd, [KA_KEY]:'1'}}))}), name:'relentless-sicherung.json', full:true, n:1, date:''}`); d.a.w.render();
  const all = [...d.D.querySelectorAll('button')].find(x => /Alles wiederherstellen/.test(x.textContent)); ok(all, 'Knopf „Alles wiederherstellen“'); d.a.w.__alt = 1; all.click();
  /* Auf das Neuladen warten statt auf die Uhr: Auf dem CI-Rechner ist der Rahmen nach 100 ms noch mitten im Laden (mapOk fehlt dann) */
  ok(await d.a.wenn(() => { try { return d.a.w.__alt === undefined && typeof d.a.w.mapOk === 'function' && Array.isArray(d.a.w.__kacheln); } catch (e) { return false; } }, 20000), 'App hat sich nach dem Wiederherstellen neu geladen'); await d.a.tick(100);
  eq(d.a.$('mapOk()'), false, 'Wiederherstellen im Dialog schaltet die Karte nicht ein'); eq(d.a.store()[KA_KEY], '0'); eq(d.a.$('__kacheln'), [], 'dabei keine Kachel-Adresse (Zähler der Testumgebung, gilt auch nach dem Neuladen)'); eq(kaNetz(d.a), [], 'dabei keine Anfrage an den Kartendienst'); eq(kaFremd(d.a), [], 'kein fremdes Bild');
  a.noErrors(); b.noErrors(); c.noErrors(); c2.noErrors(); d.a.noErrors();
});

test('Fahrt ohne GPS und Altdaten ohne Strecke: keine Karte, kein Kasten – eingeschaltet wie abgeschaltet', async () => {
  for (const st of [null, KA_AUS]) {
    const {a, id, D} = await kaApp({gps:false, store:st}); await kaAuf(a, id); await a.tick(100);
    ok(!kaBox(a) && !kaAsk(a) && !D.querySelector('.map-k'), 'ohne GPS keine Karte und kein Kasten' + (st ? ' (abgeschaltet)' : ' (Standard)')); ok(!/Karte laden|OpenStreetMap|Erneut versuchen/.test(a.text()), 'kein Kartentext auf der Fahrtseite');
    eq(a.$('__u'), [], 'keine Kachel-Adresse'); a.noErrors();
    /* Altdaten: Fahrt mit GPS, deren Strecke nie abgelegt wurde (vor F25 eingelesen) */
    const b = await kaApp({store:st}); b.a.$(`trkC['${b.id}'] = null`); await kaAuf(b.a, b.id); ok(!kaBox(b.a) && !kaAsk(b.a), 'Fahrt ohne abgelegte Strecke: keine Karte, kein Knopf'); eq(b.a.$('__u'), []); b.a.noErrors();
  }
  eq(await (async () => { const a = await boot(); return a.$(`mapBlock('x', {line:[[47.6, 9.6]]})`); })(), '', 'ein einzelner GPS-Punkt ergibt keine Karte');
});

test('Ohne Leistungsmesser und sehr kurze Strecke: Karte wie sonst, Zoom höchstens Stufe 16, keine Fehler', async () => {
  const {a, id} = await kaApp({pw:false, plan:{ftp:''}}); await kaAuf(a, id); await kaLaden(a);
  ok(kaBox(a) && kaImgs(a).length > 0 && kaImgs(a).length <= 8, 'ohne Wattwerte: Karte'); kaDeckung(a, 'ohne Leistungsmesser'); a.noErrors();
  /* 1 % der Runde: rund 500 m */
  const k = await kaApp({klein:true}); await kaAuf(k.a, k.id); await kaDa(k.a);
  ok(kaBox(k.a), 'kurze Strecke: Karte'); ok(kaZ(k.a, k.id) <= 16, 'kurze Strecke: höchstens Stufe 16 beim Einpassen, erhalten ' + kaZ(k.a, k.id)); ok(kaZ(k.a, k.id) >= 14, 'kurze Strecke: nah herangezoomt'); ok(kaImgs(k.a).length <= 8, 'Kachelzahl begrenzt');
  const s = kaMitte(kaBox(k.a).querySelector('.map-svg .trk-s')), e = kaSoll(k.a, KA_LAT0, KA_LON0); ok(e, 'kurze Strecke: Start im Ausschnitt'); near(s[0], e[0], 2, 'kurze Strecke: Start x'); near(s[1], e[1], 2, 'kurze Strecke: Start y');
  const rb = kaBox(k.a).getBoundingClientRect(); ok(kaLinie(k.a).every(p => p[0] >= rb.left && p[0] <= rb.right && p[1] >= rb.top && p[1] <= rb.bottom), 'kurze Strecke ganz im Ausschnitt'); k.a.noErrors();
});

test('Englisch: Hinweise, Knöpfe der Karte, Quellenangabe, Einstellungen und Datenschutztext übersetzt', async () => {
  const {a, id, D} = await kaApp({breite:375}); a.w.__iMiss = new Map(); await a.en();
  await kaAuf(a, id); await kaDa(a); let t = D.getElementById('fx-trk').innerText; ok(!kaAsk(a) && !/Load map|Karte laden|IP address/.test(t), 'englisch: Karte ohne Kasten und ohne Knopf');
  const box = kaBox(a); eq(box.querySelector('a.map-at').textContent.trim(), '© OpenStreetMap contributors'); eq(box.querySelector('a.map-at').getAttribute('href'), 'https://www.openstreetmap.org/copyright');
  eq([...box.querySelectorAll('.map-b')].map(b => b.getAttribute('aria-label')), ['Zoom in', 'Zoom out', 'Show whole route']); eq(box.querySelector('.map-svg').getAttribute('aria-label'), 'Route on the map, north up');
  t = D.getElementById('fx-trk').innerText; ok(/Finish/.test(t) && /North up/.test(t) && !/Ziel|Norden/.test(t), 'Legende englisch');
  ok(D.documentElement.scrollWidth <= 376, 'englisch bei 375 pt: nichts läuft über'); { const rs = box.querySelector('a.map-at span').getBoundingClientRect(), rb = box.getBoundingClientRect(); ok(rs.left >= rb.left && rs.right <= rb.right + .5, 'englische Quellenangabe passt in die Karte'); }
  /* Ladefehler */
  kaStub(a, KA_KAPUTT); a.$('mapRetry()'); ok(await a.wenn(() => kaAsk(a) && !kaBox(a)), 'Rückfall'); t = kaAsk(a).innerText; ok(/The map can't be reached right now\./.test(t) && /Try again/.test(t), 'Fehlertext englisch: ' + t);
  /* Einstellungen */
  kaStub(a, KA_GIF); t = a.page('set-priv'); ok(/Map in the logbook/.test(t) && /The map in the logbook comes from OpenStreetMap\. The map service learns your IP address and the map section in the process\. You can switch it off here\./.test(t.replace(/\s+/g, ' ')) && !/If you allow it|Without consent/.test(D.getElementById('fx-map').innerText), 'Einstellungen englisch: ' + D.getElementById('fx-map').innerText);
  eq([...D.querySelectorAll('#mapChips button')].map(b => b.textContent.trim()), ['Show map', 'No map']);
  eq([...a.w.__iMiss.keys()].filter(k => /Karte|OpenStreetMap|Strecke|Kachel|Norden|Erneut/.test(k)), [], 'keine fehlende Übersetzung');
  const dy = a.$(`DYK.find(x => x[0] === 'karte')`); ok(a.w.trText(dy[1]) !== dy[1] && a.w.trText(dy[2]) === 'View map', 'Hinweis englisch'); eq(a.w.trText(dy[1]), 'In the logbook your rides are shown on a map from OpenStreetMap. You can switch it off under Settings → Privacy.', 'Hinweis englisch im Wortlaut');
  { const ro = a.$(`DYK.find(x => x[0] === 'route')`); ok(/Only the map images come from OpenStreetMap\./.test(a.w.trText(ro[1])) && !/allow/.test(a.w.trText(ro[1])), 'Hinweis „route“ englisch: ' + a.w.trText(ro[1])); }
  /* Datenschutztext 5a: lglDs liefert Deutsch, übersetzt wird beim Anzeigen (trText je Absatz) */
  const ds = a.w.lglDs(), ab = ds.slice(ds.indexOf('5a.')), teil = ab.slice(0, ab.indexOf('<h4') > 0 ? ab.indexOf('<h4') : ab.length), abs = [...teil.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(m => m[1].split(/<[^>]+>/).map(x => a.w.trText(x)).join(''));
  eq(a.w.trText('Karte im Logbuch (OpenStreetMap), abschaltbar'), 'Map in the logbook (OpenStreetMap), can be switched off'); ok(teil.includes('Karte im Logbuch (OpenStreetMap), abschaltbar'), 'Überschrift 5a'); ok(abs.length >= 2, 'Abschnitt 5a mit Absätzen');
  ok(/switched on by default/.test(abs[0]) && /You switch it off under Settings → Privacy\./.test(abs[0]) && !/consent/i.test(abs.join(' ')), 'Abschnitt 5a englisch: standardmäßig an, abschaltbar, keine Einwilligung: ' + abs[0].slice(-260));
  abs.forEach(e => { ok(!/Kartendienst|Kartenbilder|Zustimmung|Gerät|Einwilligung|widerrufen|Sicherungsdatei|Rechtsgrundlage|Platzhalter| die | und /.test(e), 'Datenschutzabsatz 5a übersetzt: ' + e.slice(0, 300)); });
  a.noErrors();
});

test('375 pt und 320 pt: nichts läuft über, Karte in voller Breite des Abschnitts; breite Fenster: Karte höchstens 760 breit gerechnet', async () => {
  for (const w of [375, 320]) {
    const {a, id, D} = await kaApp({breite:w}); await kaAuf(a, id);
    /* abgeschaltet: nur die Linie */
    a.w.mapSet(false); await a.tick(60); ok(D.documentElement.scrollWidth <= w + 1, w + ' pt abgeschaltet: Seite läuft nicht über (' + D.documentElement.scrollWidth + ')'); { const r = D.querySelector('#fx-trk svg.trk-l').getBoundingClientRect(); ok(!kaBox(a) && r.left >= 0 && r.right <= w + .5, w + ' pt: Linie im Bild'); }
    a.w.mapSet(true); await kaLaden(a); const box = kaBox(a), rb = box.getBoundingClientRect(), sec = D.getElementById('fx-trk').getBoundingClientRect();
    ok(D.documentElement.scrollWidth <= w + 1, w + ' pt mit Karte: Seite läuft nicht über (' + D.documentElement.scrollWidth + ')'); ok(rb.left >= 0 && rb.right <= w + .5, w + ' pt: Karte im Bild');
    near(rb.width, sec.width, 3, w + ' pt: Karte so breit wie der Abschnitt'); ok(rb.height >= 180, w + ' pt: Karte hoch genug (' + Math.round(rb.height) + ')'); eq(a.w.getComputedStyle(box).overflow, 'hidden', 'Kacheln ragen nicht aus der Karte');
    [...box.querySelectorAll('.map-b'), box.querySelector('a.map-at')].forEach(el => { const r = el.getBoundingClientRect(); ok(r.left >= rb.left - .5 && r.right <= rb.right + .5 && r.top >= rb.top - .5 && r.bottom <= rb.bottom + .5, w + ' pt: ' + (el.dataset.b || 'Quellenangabe') + ' in der Karte'); ok(r.height >= 44, w + ' pt: Tippfläche 44 pt'); });
    [...box.querySelectorAll('.map-b')].forEach(b => ok(!kaSchnitt(b.getBoundingClientRect(), box.querySelector('a.map-at').getBoundingClientRect()), w + ' pt: Knopf und Quellenangabe getrennt'));
    kaDeckung(a, w + ' pt'); a.noErrors();
  }
  const g = await kaApp({breite:1400}); await kaAuf(g.a, g.id); await kaLaden(g.a); ok(g.a.$(`mapV['${g.id}'].W`) <= 760, 'gerechnete Breite höchstens 760'); ok(kaImgs(g.a).length <= 8, 'breites Fenster: höchstens 8 Kacheln, erhalten ' + kaImgs(g.a).length); eq(kaDeckung(g.a, 'breit'), 3); g.a.noErrors();
});

test('Breite ändert sich (Drehen des Geräts): Karte bleibt deckungsgleich und im Bild', async () => {
  const {a, id, D} = await kaApp({breite:375}); await kaAuf(a, id); await kaLaden(a); kaDeckung(a, '375');
  await kaBreit(a, 667); await a.tick(60); kaDeckung(a, 'nach Verbreitern ohne Neuzeichnen', 3);
  a.$('render()'); await kaDa(a); kaDeckung(a, 'nach Verbreitern und Neuzeichnen'); const rb = kaBox(a).getBoundingClientRect(); ok(kaLinie(a).every(p => p[0] >= rb.left && p[0] <= rb.right && p[1] >= rb.top && p[1] <= rb.bottom), 'Strecke im Ausschnitt');
  ok(D.documentElement.scrollWidth <= 668, 'nichts läuft über'); a.noErrors();
});

test('Dunkel: Filter nur auf den Kacheln, Linie, Knöpfe und Quellenangabe ungefiltert; hell ohne Filter', async () => {
  const {a, id, D} = await kaApp({theme:'dark', breite:375}); eq(D.documentElement.dataset.theme, 'dark'); await kaAuf(a, id); await kaLaden(a);
  const cs = el => a.w.getComputedStyle(el), box = kaBox(a), fl = el => cs(el).filter;
  ok(fl(box.querySelector('.map-k')) !== 'none' && /invert/.test(fl(box.querySelector('.map-k'))), 'Kacheln abgedunkelt: ' + fl(box.querySelector('.map-k')));
  for (const q of ['.map-svg', '.map-svg .trk-ln', '.map-svg .trk-s', '.map-svg .trk-e', '.map-ctl', '.map-b', 'a.map-at', 'a.map-at span']) eq(fl(box.querySelector(q)), 'none', q + ' ohne Filter');
  for (let el = box; el && el !== D.documentElement; el = el.parentElement) eq(fl(el), 'none', 'kein Filter auf einem Vorfahren der Linie (' + (el.id || el.tagName) + ')');
  ok(!box.querySelector('.map-k').contains(box.querySelector('.map-svg')), 'Linie liegt nicht in der gefilterten Ebene');
  /* Linie in der Farbe der bisherigen Streckenlinie, Quellenangabe lesbar (heller Text auf dunklem Grund) */
  const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number), hell = s => { const [r, g, b] = rgb(s); return .299 * r + .587 * g + .114 * b; };
  ok(hell(cs(box.querySelector('a.map-at span')).color) > 150 && hell(cs(box.querySelector('a.map-at span')).backgroundColor) < 90, 'Quellenangabe dunkel hinterlegt, heller Text');
  ok(cs(box.querySelector('.map-svg .trk-ln')).stroke !== 'none' && parseFloat(cs(box.querySelector('.map-svg .trk-ln')).strokeWidth) >= 3, 'Linie kräftig genug');
  kaDeckung(a, 'dunkel'); a.noErrors();
  const h = await kaApp({theme:'light'}); await kaAuf(h.a, h.id); await kaLaden(h.a); eq(h.a.w.getComputedStyle(kaBox(h.a).querySelector('.map-k')).filter, 'none', 'hell: Kacheln unverändert');
  ok(hell(h.a.w.getComputedStyle(kaBox(h.a).querySelector('a.map-at span')).color) < 90, 'hell: Quellenangabe dunkler Text'); h.a.noErrors();
});

test('Wischen über das Höhenprofil: Punkt wandert auf der Karte an die passende Stelle der Linie', async () => {
  const {a, id, D} = await kaApp(); await kaAuf(a, id); await kaLaden(a);
  const reg = a.$(`trkReg['${id}:l']`); ok(reg && reg.Q && reg.ln && reg.Q.length === reg.ln.length, 'Linie der Karte für das Höhenprofil angemeldet');
  const svg = kaBox(a).querySelector('.map-svg'), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, q = reg.Q[0], s = kaMitte(svg.querySelector('.trk-s'));
  near(r.left + q[0] * r.width / vb.width, s[0], 1, 'erster angemeldeter Punkt = Startmarke'); ok(svg.querySelector('.trk-dot'), 'Punkt für das Höhenprofil vorhanden'); a.noErrors();
});

test('CSP (netlify.toml): img-src bekommt genau den Kachel-Host dazu, connect-src und übrige Quellen unverändert', async () => {
  const toml = await (await fetch('../netlify.toml', {cache:'no-store'})).text(), csp = (toml.match(/Content-Security-Policy\s*=\s*"([^"]*)"/) || [])[1] || ''; ok(csp, 'CSP gefunden');
  const dir = Object.fromEntries(csp.split(';').map(x => x.trim().split(/\s+/)).filter(x => x[0]).map(x => [x[0], x.slice(1)]));
  eq(dir['img-src'], ["'self'", 'data:', 'blob:', 'https://teamrelentlessriders.goatcounter.com', 'https://tile.openstreetmap.org'], 'img-src');
  eq(dir['connect-src'], ["'self'", 'https://api.open-meteo.com', 'https://geocoding-api.open-meteo.com'], 'connect-src unverändert');
  eq(dir['default-src'], ["'self'"]); eq(dir['script-src'], ["'self'", "'unsafe-inline'"], 'script-src unverändert (kein fremdes Skript, kein unsafe-eval)'); eq(dir['style-src'], ["'self'", "'unsafe-inline'"]); eq(dir['font-src'], ["'self'", 'data:']);
  eq(csp.split('openstreetmap').length - 1, 1, 'OpenStreetMap nur in img-src'); ok(!/\*/.test(csp), 'keine Platzhalter-Quellen');
  const a = await boot(); ok(dir['img-src'].includes(new URL(a.$('__mapUrlEcht(3, 1, 2)')).origin), 'Host aus mapUrl ist in img-src erlaubt');
  const rp = (toml.match(/Referrer-Policy\s*=\s*"([^"]*)"/) || [])[1] || ''; ok(rp && !/^no-referrer$|same-origin$/.test(rp) || rp === 'strict-origin-when-cross-origin', 'Referrer-Policy lässt den Referer zum Kartendienst zu: ' + rp);
});

test('„Wusstest du schon?“ und Neuigkeiten: Knopf führt zur Karte, Text nennt das Abschalten; Hinweis nur mit Fahrt draußen und eingeschalteter Karte', async () => {
  const {a, D} = await kaApp(); const dy = a.$(`DYK.find(x => x[0] === 'karte')`); ok(dy, 'Hinweis „karte“ vorhanden'); eq(dy[3], 'mapDyk()');
  eq(dy[1], 'Im Logbuch liegen deine Fahrten auf einer Karte von OpenStreetMap. Abschalten kannst du sie unter Einstellungen → Datenschutz.', 'Wortlaut'); ok(!/Karte laden/.test(dy[1]), 'kein „Karte laden“ mehr'); eq(dy[4](), true, 'mit Fahrt draußen und Karte an angeboten');
  eq(a.$('DYK.filter(x => x[0] === "karte").length'), 1, 'Hinweis nur einmal'); ok(!/\p{Extended_Pictographic}/u.test(dy[1] + dy[2]), 'kein Emoji');
  a.page(null); a.$(`dykGo(${JSON.stringify(dy[3])})`); ok(await a.wenn(() => kaBox(a) && kaBox(a).classList.contains('dyk-hit')), 'Knopf des Hinweises führt zur Karte und hebt sie hervor'); eq(a.$('pg'), 'lb-ride', 'auf der Fahrtseite'); ok(!kaAsk(a), 'kein Kasten');
  eq(a.store()[KA_KEY], undefined, 'der Hinweis schreibt keine Wahl');
  /* abgeschaltet: nicht mehr angeboten; der Knopf (z. B. aus den Neuigkeiten) führt zur Strecke, lädt aber nichts */
  a.w.mapSet(false); eq(a.$(`DYK.find(x => x[0] === 'karte')[4]()`), false, 'abgeschaltet nicht angeboten'); const u0 = a.$('__u.length');
  a.page(null); a.w.mapDyk(); await a.tick(400); eq(a.$('pg'), 'lb-ride', 'abgeschaltet: Fahrtseite'); ok(!kaBox(a) && !kaAsk(a) && D.querySelector('#fx-trk svg.trk-l'), 'abgeschaltet: Linie, keine Karte'); eq(a.$('__u.length'), u0, 'abgeschaltet lädt der Knopf nichts'); eq(a.store()[KA_KEY], '0', 'der Knopf schaltet die Karte nicht ein');
  a.w.mapSet(true); eq(a.$(`DYK.find(x => x[0] === 'karte')[4]()`), true, 'wieder an: wieder angeboten');
  /* Neuigkeiten */
  eq(a.$('APP_VERSION') >= 302, true); const wn = a.$(`WN_DATA['302']`); ok(wn && wn.length === 1 && wn[0].go === 'fn:mapDyk' && /OpenStreetMap/.test(wn[0].de) && /OpenStreetMap/.test(wn[0].en), 'Neuigkeiten-Eintrag 302 deutsch und englisch');
  ok(/Einstellungen → Datenschutz/.test(wn[0].de) && /Settings → Privacy/.test(wn[0].en) && !/Karte laden|Load map/.test(wn[0].de + wn[0].en), 'Neuigkeiten nennen das Abschalten, nicht „Karte laden“');
  ok(a.$(`!!WN_IC[WN_DATA['302'][0].ic]`), 'Symbol als SVG vorhanden'); ok(!/\p{Extended_Pictographic}/u.test(wn[0].de + wn[0].en), 'kein Emoji');
  a.page(null); a.$('wnShow = {from:301, auto:false}'); const k = a.$(`wnItems(301, APP_VERSION, null, 99).items.findIndex(x => x.go === 'fn:mapDyk')`); ok(k >= 0, 'Eintrag im Fenster'); a.w.wnJump(k);
  ok(await a.wenn(() => kaBox(a) && kaBox(a).classList.contains('dyk-hit')), 'Neuigkeiten-Knopf führt zur Karte und hebt sie hervor'); eq(a.$('pg'), 'lb-ride');
  /* Hinweis „route“ verspricht weder „ganz ohne Karte“ noch eine Zustimmung */
  { const ro = a.$(`DYK.find(x => x[0] === 'route')[1]`); ok(!/ganz ohne Karte|erlaubst|Zustimmung/.test(ro) && /Nur die Kartenbilder kommen von OpenStreetMap\./.test(ro), 'älterer Hinweis angepasst: ' + ro); } a.noErrors();
  /* Ohne jede Fahrt: Hinweis nicht angeboten, Knopf führt ins Logbuch, kein Fehler */
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Testrennen', eventDate:'2027-06-20'}); b.$('S.man = []; S.hist = []; S.arch = []'); eq(b.$(`DYK.find(x => x[0] === 'karte')[4]()`), false, 'ohne Fahrt nicht angeboten');
  b.$(`S.arch = [{id:'r1', d:'2026-11-10', n:'Rolle', km:30, sec:3600, in:1}]`); eq(b.$(`DYK.find(x => x[0] === 'karte')[4]()`), false, 'nur Fahrten auf der Rolle: nicht angeboten'); b.$('S.arch = []');
  b.w.mapDyk(); await b.tick(200); ok(b.$('pg') !== 'lb-ride', 'ohne Fahrten keine leere Fahrtseite'); b.noErrors();
});

test('Suche: „karte“ und „map“ führen zur Karte im Logbuch bzw. zum Schalter', async () => {
  const {a} = await kaApp(); const src = await appSource();
  ok(/karte map landkarte strecke route openstreetmap osm/.test(src), 'Suchwörter hinterlegt'); ok(a.$(`typeof mapSettings === 'function' && /id="fx-map"/.test(mapSettings())`), 'Anker des Schalters');
  a.noErrors();
});
