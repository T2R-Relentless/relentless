/* ---------- F90: Fahrten im Logbuch auf einer Karte (Präfix map) ----------
   Eigene kleine Kartenanzeige ohne Fremdbibliothek: Kacheln von OpenStreetMap als <img>, darüber die Strecke als SVG in derselben
   Projektion (Web-Mercator), Zoom-Knöpfe und Verschieben mit Finger oder Maus.
   - Standard an (Entscheidung des Besitzers, Version 303): Die Karte lädt ohne Nachfrage, solange sie niemand abgeschaltet hat.
     Abschalten unter Einstellungen → Datenschutz (mapSettings); dann geht keine Anfrage an den Kartendienst und die Fahrtseite
     zeigt nur die Linie aus 27b. Die Wahl liegt unter relentless.karte.ok ('0' = aus; fehlt der Schlüssel oder steht dort etwas
     anderes, ist die Karte an) und gilt nur für dieses Gerät: Sie steht nicht in BK_SIDE (29), kommt also in keine Sicherung
     und wird aus keiner Sicherung übernommen. „Alles zurücksetzen“ (doReset, 14) löscht den Schlüssel: wieder Standard.
   - Kachel-Adresse: nur in mapUrl. Ein anderer Anbieter ist diese eine Zeile (plus img-src in netlify.toml und die Quellenangabe).
   - OSM-Richtlinie: sichtbare Quellenangabe mit Verweis, Referer geht mit (kein referrerpolicy an den Bildern), kein Vorabladen,
     keine eigene Ablage der Kacheln, höchstens 8 Kacheln je Ansicht (Breite höchstens 760, Höhe 240, Kachel 256).
   - Ohne Netz oder wenn die Kacheln nicht laden: zurück zur Linie mit einem Satz und „Erneut versuchen“.
   Maße: Die Karte rechnet in einer festen Breite W (Breite des Abschnitts beim Zeichnen) und Höhe MAP_H. Kacheln und Linie liegen
   in Prozent davon, die Anzeige bleibt also deckungsgleich, wenn sich die Breite danach ändert. */
const MAP_OK_KEY = 'relentless.karte.ok', MAP_T = 256, MAP_H = 240, MAP_ZMIN = 3, MAP_ZMAX = 18, MAP_ZFIT = 16, MAP_RAND = 20;
function mapUrl(z, x, y){ return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`; }
const MAP_QUELLE = 'https://www.openstreetmap.org/copyright';
let mapSes = null /* Wahl dieser Sitzung (true/false), falls der Speicher gesperrt ist; null = Speicher fragen */, mapFail = false, mapSt = {ok:0, err:0}, mapV = {}, mapGeo = {}, mapDrag = null, mapBad = {}, mapCur = null;
const MAP_KNOPF = 60; /* Rand rechts beim Einpassen: Die Knopfspalte (8 + 44 px) soll die Strecke nicht verdecken */
function mapOk(){ if (mapSes !== null) return mapSes; try { return localStorage.getItem(MAP_OK_KEY) !== '0'; } catch (e) { elog(e); return true; } }
function mapSet(on){
  mapSes = null; mapFail = false; mapBad = {}; mapSt = {ok:0, err:0}; if (!on) mapV = {};
  try { localStorage.setItem(MAP_OK_KEY, on ? '1' : '0'); } catch (e) { elog(e); mapSes = !!on; /* nicht speicherbar: Wahl gilt für diese Sitzung */ }
  render();
}
function mapRetry(){ mapFail = false; mapBad = {}; mapSt = {ok:0, err:0}; render(); }
const mapOffline = () => { try { return navigator.onLine === false; } catch (e) { return false; } };
/* Web-Mercator, auf 0 bis 1 normiert (x nach Osten, y nach Süden) */
const mapMx = lon => (lon + 180) / 360;
const mapMy = lat => { const s = Math.sin(Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
const mapCl = (v, a, b) => Math.max(a, Math.min(b, v));
/* Ausschnitt, der die ganze Strecke mit etwas Rand zeigt */
function mapFit(M, W){
  const xs = M.map(p => p[0]), ys = M.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const z = mapCl(Math.floor(Math.log2(Math.min((W - MAP_RAND - MAP_KNOPF) / (MAP_T * Math.max(1e-9, x1 - x0)), (MAP_H - 2 * MAP_RAND) / (MAP_T * Math.max(1e-9, y1 - y0))))), MAP_ZMIN, MAP_ZFIT);
  /* Mitte der Strecke in die Mitte der freien Fläche links der Knöpfe */
  return {z, x:(x0 + x1) / 2 + (MAP_KNOPF - MAP_RAND) / 2 / (MAP_T * 2 ** z), y:(y0 + y1) / 2, W, fit:1};
}
/* Linke obere Ecke des Ausschnitts in Kartenpixeln der Zoomstufe (ganzzahlig, damit Kacheln scharf bleiben) */
const mapOrg = v => { const s = MAP_T * 2 ** v.z; return {s, l:Math.round(v.x * s - v.W / 2), t:Math.round(v.y * s - MAP_H / 2)}; };
function mapTiles(v){
  const n = 2 ** v.z, o = mapOrg(v), out = [];
  for (let ty = Math.floor(o.t / MAP_T); ty * MAP_T < o.t + MAP_H; ty++) { if (ty < 0 || ty >= n) continue;
    for (let tx = Math.floor(o.l / MAP_T); tx * MAP_T < o.l + v.W; tx++) out.push({k:v.z + '/' + tx + '/' + ty, z:v.z, x:((tx % n) + n) % n, y:ty, l:tx * MAP_T - o.l, t:ty * MAP_T - o.t}); }
  return out;
}
const mapPos = (t, W) => `left:${(t.l / W * 100).toFixed(3)}%;top:${(t.t / MAP_H * 100).toFixed(3)}%`;
/* Ein Pixel Überlappung: keine feinen Fugen, wenn die Anzeige nicht genau W breit ist */
const mapImg = (t, W) => `<img alt="" draggable="false" decoding="async" data-k="${t.k}" src="${esc(mapUrl(t.z, t.x, t.y))}" style="${mapPos(t, W)};width:calc(${(MAP_T / W * 100).toFixed(3)}% + 1px);height:calc(${(MAP_T / MAP_H * 100).toFixed(3)}% + 1px)" onload="mapLd(1)" onerror="mapLd(0,this)">`;
/* Kachel geladen oder nicht. Eine fehlgeschlagene Kachel merkt sich mapBad: Sie wird beim Verschieben, Zoomen und Neuzeichnen nicht
   noch einmal angefragt (sonst entstünde bei 403/429 eine Anfrage je Zeigerbewegung), erst nach „Erneut versuchen“, erneutem Einschalten
   oder auf einer anderen Fahrtseite. Lädt keine Kachel der Ansicht und steht keine mehr aus, zeigt die Fahrtseite wieder die Linie */
function mapLd(ok, el){
  if (ok) { mapSt.ok++; return; }
  mapSt.err++;
  try {
    if (!el) return; const box = el.closest('#map-box'); if (el.dataset && el.dataset.k) mapBad[el.dataset.k] = 1; el.remove();
    if (box && box.isConnected && !mapSt.ok && !mapFail && !box.querySelector('.map-k img')) { mapFail = true; mapDrag = null; render(); }
  } catch (e) { elog(e); }
}
/* Strecke in den Koordinaten des Ausschnitts */
function mapLine(id){
  const v = mapV[id], g = mapGeo[id], o = mapOrg(v), Q = g.M.map(p => [p[0] * o.s - o.l, p[1] * o.s - o.t]);
  trkReg[id + ':l'] = {ln:g.ln, Q};
  return {Q, d:Q.map((q, k) => (k ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(''), a:Q[0], b:Q[Q.length - 1]};
}
const MAP_IC = {p:'<path d="M12 5v14M5 12h14"/>', m:'<path d="M5 12h14"/>', f:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'};
const mapIc = k => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true" focusable="false">${MAP_IC[k]}</svg>`;
function mapHtml(id){
  const v = mapV[id], W = v.W, L = mapLine(id), i = ja(id);
  const kn = (k, t, fn, off) => `<button type="button" class="map-b" data-b="${k}" aria-label="${esc(trTxt(t))}" title="${esc(trTxt(t))}" ${off ? 'disabled' : ''} onclick="${fn}">${mapIc(k)}</button>`;
  return `<div class="map-box" id="map-box" data-id="${esc(id)}" style="padding-top:calc((100% - 2px) * ${(MAP_H / W).toFixed(5)})" onpointerdown="mapPd(event)" onpointermove="mapPm(event)" onpointerup="mapPu(event)" onpointercancel="mapPu(event)">
    <div class="map-k" aria-hidden="true">${mapTiles(v).filter(t => !mapBad[t.k]).map(t => mapImg(t, W)).join('')}</div>
    <svg viewBox="0 0 ${W} ${MAP_H}" class="trk-l map-svg" role="img" aria-label="${esc(trTxt('Strecke auf der Karte, Norden oben'))}"><path d="${L.d}" class="trk-ln0"/><path d="${L.d}" class="trk-ln"/>
      <rect x="${(L.b[0] - 6).toFixed(1)}" y="${(L.b[1] - 6).toFixed(1)}" width="12" height="12" class="trk-e"/><circle cx="${L.a[0].toFixed(1)}" cy="${L.a[1].toFixed(1)}" r="3.5" class="trk-s"/><circle class="trk-dot" r="5.5" cx="0" cy="0" style="display:none"/></svg>
    <div class="map-ctl">${kn('p', 'Karte vergrößern', `mapZoom('${i}',1)`, v.z >= MAP_ZMAX)}${kn('m', 'Karte verkleinern', `mapZoom('${i}',-1)`, v.z <= MAP_ZMIN)}${kn('f', 'Ganze Strecke zeigen', `mapReset('${i}')`, false)}</div>
    <a class="map-at" href="${MAP_QUELLE}" target="_blank" rel="noopener"><span>${esc(trTxt('© OpenStreetMap-Mitwirkende'))}</span></a></div>`;
}
/* Nach Zoomen oder Verschieben: vorhandene Kacheln behalten und nur verschieben, fehlende ergänzen, Linie neu setzen */
function mapPaint(id){
  try {
    const box = document.getElementById('map-box'), v = mapV[id]; if (!box || !v || box.dataset.id !== id) return;
    const lay = box.querySelector('.map-k'), have = {}; lay.querySelectorAll('img').forEach(el => { have[el.dataset.k] = el; });
    mapTiles(v).forEach(t => { const el = have[t.k]; if (!el) { if (mapBad[t.k]) return; lay.insertAdjacentHTML('beforeend', mapImg(t, v.W)); return; } delete have[t.k]; el.style.left = (t.l / v.W * 100).toFixed(3) + '%'; el.style.top = (t.t / MAP_H * 100).toFixed(3) + '%'; });
    Object.values(have).forEach(el => el.remove());
    const L = mapLine(id), svg = box.querySelector('.map-svg'), set = (q, o) => { const el = svg.querySelector(q); if (el) Object.entries(o).forEach(([k, w]) => el.setAttribute(k, w)); };
    set('.trk-ln0', {d:L.d}); set('.trk-ln', {d:L.d}); set('.trk-s', {cx:L.a[0].toFixed(1), cy:L.a[1].toFixed(1)}); set('.trk-e', {x:(L.b[0] - 6).toFixed(1), y:(L.b[1] - 6).toFixed(1)});
    const dot = svg.querySelector('.trk-dot'); if (dot) dot.style.display = 'none';
    const bp = box.querySelector('[data-b="p"]'), bm = box.querySelector('[data-b="m"]'); if (bp) bp.disabled = v.z >= MAP_ZMAX; if (bm) bm.disabled = v.z <= MAP_ZMIN;
  } catch (e) { elog(e); }
}
function mapZoom(id, d){ const v = mapV[id]; if (!v) return; const z = mapCl(v.z + d, MAP_ZMIN, MAP_ZMAX); if (z === v.z) return; v.z = z; v.fit = 0; mapPaint(id); }
function mapReset(id){ const g = mapGeo[id], v = mapV[id]; if (!g || !v) return; mapV[id] = mapFit(g.M, v.W); mapPaint(id); }
/* Verschieben: waagerecht beginnen. Senkrechtes Wischen bleibt beim Blättern der Seite (touch-action: pan-y) */
function mapPd(ev){
  try {
    if (ev.target.closest('button,a') || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    const box = ev.currentTarget, id = box.dataset.id, v = mapV[id]; if (!v || !box.clientWidth) return;
    mapDrag = {id, pid:ev.pointerId, x:ev.clientX, y:ev.clientY, vx:v.x, vy:v.y, k:v.W / box.clientWidth}; try { box.setPointerCapture(ev.pointerId); } catch (e) { /* ohne Fang geht es weiter, solange der Zeiger über der Karte bleibt */ }
  } catch (e) { elog(e); }
}
function mapPm(ev){
  const g = mapDrag; if (!g || g.pid !== ev.pointerId) return; const v = mapV[g.id]; if (!v) return;
  if (ev.pointerType === 'mouse' && !(ev.buttons & 1)) { mapDrag = null; return; } /* Loslassen außerhalb verpasst: nicht an der Maus kleben */
  const s = MAP_T * 2 ** v.z; v.x = mapCl(g.vx - (ev.clientX - g.x) * g.k / s, 0, 1); v.y = mapCl(g.vy - (ev.clientY - g.y) * g.k / s, 0, 1); v.fit = 0; mapPaint(g.id);
}
function mapPu(ev){ if (mapDrag && mapDrag.pid === ev.pointerId) mapDrag = null; }
/* Breite des Abschnitts: beim ersten Zeichnen geschätzt, danach gemessen (mapChk) */
function mapW(){ let w = 0; try { const bx = document.getElementById('map-box'), el = document.getElementById('fx-trk'); w = bx ? bx.clientWidth : el ? el.clientWidth - 2 : 0; /* 2 = Rand der Karte */ if (!(w > 0)) w = (window.innerWidth || 375) - 68; } catch (e) { elog(e); } return mapCl(Math.round(w || 309), 200, 760); }
function mapChk(id){
  try {
    const box = document.getElementById('map-box'), v = mapV[id], g = mapGeo[id]; if (!box || !v || !g || box.dataset.id !== id || mapDrag) return;
    const w = mapCl(Math.round(box.clientWidth), 200, 760); if (!box.clientWidth || Math.abs(w - v.W) < 2) return;
    if (v.fit) mapV[id] = mapFit(g.M, w); else v.W = w;
    box.outerHTML = mapHtml(id);
  } catch (e) { elog(e); }
}
/* Abschnitt „Strecke“ der Fahrtseite (Aufruf aus trkBlock, 27b): Karte; abgeschaltet nur die Linie; bei Ladefehler Linie mit „Erneut versuchen“ */
function mapBlock(id, d){
  try {
    if (!d.line || d.line.length < 2) return '';
    const kasten = (txt, kn, fn) => `<div class="mt-2 p-3 text-sm" id="map-ask" style="border:1px solid var(--line)"><p>${esc(trTxt(txt))}</p><button type="button" class="ghost mt-2 !py-2 text-sm" style="min-height:44px" onclick="${fn}">${esc(trTxt(kn))}</button></div>`;
    if (!mapOk()) return trkLineSvg(id, d);
    if (mapCur !== id) { mapCur = id; mapFail = false; mapBad = {}; } /* andere Fahrt: ein neuer Versuch */
    if (mapFail || mapOffline()) return trkLineSvg(id, d) + kasten('Die Karte ist gerade nicht erreichbar.', 'Erneut versuchen', 'mapRetry()');
    const rec = trkC[id]; /* trkDec baut d bei jedem Zeichnen neu: am gespeicherten Satz erkennen, ob es dieselbe Strecke ist */
    if (!mapGeo[id] || mapGeo[id].rec !== rec) { mapGeo[id] = {rec, M:d.line.map(q => [mapMx(q[1]), mapMy(q[0])])}; delete mapV[id]; }
    mapGeo[id].ln = d.line;
    if (!mapV[id]) mapV[id] = mapFit(mapGeo[id].M, mapW());
    if (!mapTiles(mapV[id]).some(t => !mapBad[t.k])) { mapFail = true; return trkLineSvg(id, d) + kasten('Die Karte ist gerade nicht erreichbar.', 'Erneut versuchen', 'mapRetry()'); } /* alle Kacheln des Ausschnitts fehlgeschlagen: keine leere Fläche */
    mapSt = {ok:0, err:0}; /* je Aufbau neu zählen: Lädt jetzt keine Kachel, kommt die Linie zurück */
    setTimeout(() => mapChk(id), 0);
    return `${mapHtml(id)}<div class="trk-lg text-xs"><span><i class="trk-s"></i>${wkL('Start', 'Start')}</span><span><i class="trk-e"></i>${wkL('Ziel', 'Finish')}</span><span>${esc(trTxt('Norden oben'))}</span></div>`;
  } catch (e) { elog(e); return trkLineSvg(id, d); }
}
/* Einstellungen → Datenschutz: Schalter für die Karte (Aufruf aus privSettings, 26) */
function mapSettings(){
  const on = mapOk();
  return `<div id="fx-map"><p class="mt-4 text-sm font-semibold">Karte im Logbuch</p><p class="mt-1 text-sm">Die Karte im Logbuch kommt von <a class="underline" target="_blank" rel="noopener" href="https://www.openstreetmap.org">OpenStreetMap</a>. Dabei erfährt der Kartendienst deine IP-Adresse und den Kartenausschnitt. Hier kannst du sie abschalten.</p>
    <div id="mapChips" class="mt-3 flex flex-wrap gap-2">${chip('Karte anzeigen', on, 'mapSet(true)')}${chip('Keine Karte', !on, 'mapSet(false)')}</div></div>`;
}
/* „Wusstest du schon?“, Neuigkeiten und Suche: zur Karte der letzten Fahrt mit Strecke (die Karte selbst bzw. der Kasten
   „Erneut versuchen“). Zuerst wie dykTrack zum Abschnitt der Strecke. Die Strecke kommt erst aus IndexedDB: Sobald Karte oder
   Kasten gezeichnet sind und die Fahrtseite noch offen ist, dorthin blättern und hervorheben. Karte abgeschaltet: Es bleibt beim
   Abschnitt der Strecke */
const mapDykDa = () => [...(S.man || []), ...(S.arch || [])].some(q => q && !q.in); /* es gibt eine Fahrt draußen (ob ihre Strecke abgelegt ist, weiß erst IndexedDB) */
function mapDyk(){
  const R = typeof lbRides === 'function' ? lbRides() : [], a = R.find(q => !q.in && trkC[q.id] && trkC[q.id] !== 'busy' && trkC[q.id].la) || R.find(q => !q.in) || R[0];
  if (!a) { navGo('logbook'); return; }
  lbOpenRide(a.id); dykFocus('fx-trk'); if (!mapOk()) return; let n = 0;
  const go = () => { try {
    if (pg !== 'lb-ride' || lbSel !== a.id) return; const el = document.getElementById('map-ask') || document.getElementById('map-box'); if (!el) { if (n++ < 20) setTimeout(go, 100); return; }
    el.scrollIntoView({block:'center'}); const f = el.querySelector('button'); if (f && el.id === 'map-ask') f.focus({preventScroll:true});
    el.classList.add('dyk-hit'); setTimeout(() => el.classList.remove('dyk-hit'), 1800);
  } catch (e) { elog(e); } };
  setTimeout(go, 120);
}
