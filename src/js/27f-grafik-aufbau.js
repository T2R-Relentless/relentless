/* ---------- F79: Aufbau-Effekt für alle Datengrafiken ohne eigenen Effekt (Präfix ga) ----------
   gaLauf() läuft genau einmal je render() (49) über die fertige Seite. Jede Grafik aus GA_REG baut sich einmal je Seitenaufruf auf, sobald
   sie sichtbar wird, höchstens GA_MS lang. Animiert wird nur das Anfangsbild (element.animate, fill 'backwards'): Nach dem Ende gilt das
   normale Bild, Klassen und pathLength der Laufzeit sind wieder weg. Texte und Achsen stehen immer sofort da, nichts zählt hoch.
   Ein render() mittendrin setzt an derselben Stelle fort; fertig bleibt fertig, auch mit neuen Daten. Verschwindet die Grafik (andere Seite,
   zugeklappt durch render), beginnt sie beim nächsten Mal neu. „Bewegung reduzieren“, ältere Browser, Druck, Fehler: sofort das Endbild.
   Neue Grafik: eine Zeile in GA_REG (bzw. mit Grund in GA_AUS), sonst nichts. */
const GA_MS = 900, GA_MAX = 110;
/* Arten: Anfangs-Keyframe, Klasse für den Fixpunkt, Beginn, Dauer, Staffelung aller Teile zusammen, Verlauf
   z durchgezogene Linie zeichnen (gestrichelte und non-scaling-stroke nur einblenden) · b Fläche einblenden · e Einzelheiten am Ende einblenden
   y Balken wächst nach oben (mit o.nul: unter der Nulllinie nach unten) · u wächst nach unten · x wächst nach rechts · n gestapelte Teile nacheinander, ohne Lücke
   m aus der Mitte der Grafik · k Kachel: nur Farbe einblenden, Text bleibt · s gefüllte Stufen färben sich nacheinander, die graue Spur steht */
const GA_KURVE = 'cubic-bezier(.3,.7,.2,1)', GA_ART = {
  z:[null, '', 0, 700, 0, 'ease-in-out'], b:[{opacity:0}, '', 0, 450, 0, 'ease-out'], e:[{opacity:0}, '', 500, 350, 0, 'ease-out'],
  y:[{transform:'scaleY(0)'}, 'ga-y', 0, 450, 400, GA_KURVE], u:[{transform:'scaleY(0)'}, 'ga-u', 0, 450, 400, GA_KURVE],
  x:[{transform:'scaleX(0)'}, 'ga-x', 0, 500, 200, GA_KURVE], n:[{transform:'scaleX(0)'}, 'ga-x', 0, 700, 0, 'linear'],
  m:[{transform:'scale(0)'}, 'ga-m', 0, 600, 150, GA_KURVE], s:[{backgroundColor:'var(--line)'}, '', 0, 250, 350, 'ease-out'], k:[{backgroundColor:'transparent', borderColor:'transparent'}, '', 0, 400, 300, 'ease-out']};
/* [Grafik, {Art: Teile}, Zusätze]: k Wert der Umschalter (ein Wechsel spielt neu ab), s ms Versatz zur Grafik davor (Zeilen untereinander),
   nul Nulllinie, v auch bei mehr als GA_MAX Teilen einzeln. Reihenfolge der Seite */
const GA_REG = [
  /* Einheit (27a): Blöcke, Streifen, gefahrene Leistung; Zonenleiste; Leistung nach Zonen; Ablauf Kraft und Mobilität */
  ['.wk.pchart,.wk.wk-mini', {y:'rect[class^=wkz],path[class^=wkz]', z:'.wk-act', e:'.wk-tf'}],
  ['.wk-zb', {n:':scope>i'}],
  ['.wk-box>svg.wk:not(.pchart)', {n:':scope>rect'}],
  /* Bewertung einer Fahrt (27) */
  ['.vzc', {b:'.vz-el,.vz-band', z:'.vz-hr,.vz-pw', e:'rect[fill-opacity],.vz-ceil'}],
  ['.vz-zb', {x:':scope>i'}, {s:40}],
  ['.vz-stk', {n:':scope>i'}],
  /* Formkurve (27) */
  ['.vz-main', {b:'.vz-fut', z:'.vz-ctl:not(.vz-dash),.vz-atl:not(.vz-dash)', e:'.vz-dash,.vz-pk'}, {k:() => vzRng()}],
  ['.vz-tsb', {y:'[class^=vzt]:not(.vzt-neg)', u:'.vzt-neg'}, {k:() => vzRng(), nul:'.vz-zero'}],
  /* Strecke (27b) */
  ['.trk', {b:'path:not(.trk-ov)', z:'.trk-ov'}, {k:() => trkOv}],
  ['.trk-l', {z:'.trk-ln0,.trk-ln', e:'.trk-s,.trk-e'}],
  /* Leistungsprofil (27c) */
  ['.mm-net', {m:'.mm-pa,.mm-p8', e:'.mm-dot'}, {k:() => [mmPer, mmUnit, mmCf, mmCt]}],
  ['.mm-cv', {z:'.mm-pa,.mm-p8', e:'.mm-ftp'}, {k:() => [mmPer, mmUnit, mmCf, mmCt]}],
  ['.mm-seg', {s:':scope>i.on'}, {s:40}],
  /* VO2max (27d), Gesundheit (25b) */
  ['.v2-ch', {b:'.v2-tb', z:'.v2-tr:not(.v2-F):not(.v2-FR):not(.v2-GAl)', e:'.v2-F.v2-tr,.v2-GAl,.v2-fw:not(.v2-aus),.v2-gw:not(.v2-aus)>g,:scope>g:not(.v2-fw):not(.v2-gw)'}, {k:() => [vo2RngNow(), vo2Unit_]}],
  ['.hg-ch', {b:'.hg-band,.hg-bandl,.hg-ref', y:'.hg-bar', z:'.hg-ln', e:'.hg-gap,.hg-pt,.hg-end'}, {k:() => hgRng, v:1}],
  ['.hg-stp', {n:':scope>rect'}],
  /* Fortschritt: Verlauf und Umfang (20), Gewicht und FTP (38), Kacheln (30a), Fitness-Checks (06) */
  ['.ga-ftp', {b:'.band', z:'.ftpl', e:'.goal,.tdot'}],
  ['.ga-vol', {y:'.bp,.bd', z:'.ctll'}],
  ['.ga-wf', {z:'path', e:'circle'}],
  ['.fo-sp', {b:'.fo-band', z:'.fo-ln', e:'.fo-lnd,.fo-pt'}],
  ['.fo-mb', {x:':scope>i'}],
  ['.ga-ms', {b:'polygon', z:'polyline', e:'line,circle'}],
  /* Einfache Balken (Ziel, Schritte der Planung, Stunden je Monat, Notanzeige), Wochenbilanz (16), Stunden der letzten 12 Wochen (14) */
  ['.ga-b', {x:':scope>*'}, {s:30}],
  ['.wb-bar', {n:':scope>span'}],
  ['.ga-h', {y:':scope>div>div'}],
  /* Gesamtplan: Wochen in aufgeklappten Phasen (46b); die offene Phase hat ihren eigenen Aufbau */
  ['details.gz-ka .gz-ws', {y:'.gz-ba i'}],
  /* Rückblicke (31), Events (05, 32), Reisen (43b), zwei Fahrten am Tag (43d), Streckenprofil der Planung (10) */
  /* F85: alle Grafiken in Jahres- und Monatsrückblick (31a); die Teile tragen ihre Art als Klasse */
  ['.rg-g', {b:'.rg-b', y:'.rg-y', x:'.rg-x', z:'.rg-z', k:'.rg-k', e:'.rg-e'}, {k:() => [rcSel.y, rcSel.m]}],
  /* F90: Plan-Abgleich (46d): Wochenbalken, Balkenpaare, Wochenstreifen, Kästchen, Skalen */
  ['.pp-g', {y:'.pp-y', x:'.pp-x', e:'.pp-e'}, {s:40}],
  ['.ga-ep', {y:':scope>span'}],
  ['.ga-pkt', {s:':scope>span[style*=teal]'}, {s:40}],
  ['.rzbar', {x:':scope>span'}],
  ['.ga-mf', {b:'path'}],
  ['.ga-el', {b:'polygon', z:'polyline'}],
  /* Event-Seiten (32a): Zielzeit-Skala, Höhenprofil (nur einblenden, sonst zeigt es kurz ein falsches Gelände), Regeln, Kohlenhydrate je Stunde */
  ['.eg-sk', {n:'.eg-sb', e:'.eg-mk'}],
  ['.eg-prof', {b:'.eg-fl'}, {k:() => efSel}],
  ['.eg-rb', {x:':scope>i'}, {s:40, k:() => efSel}],
  ['.eg-fu', {y:'.eg-bar', e:'.eg-zl,.eg-sy,.eg-pi'}, {k:() => efSel}],
  /* Kohlenhydrat-Laden und Anforderungsprofil (32b); beim Antippen zeichnet egKlNeu ohne Aufbau */
  ['.eg-kb', {n:'.eg-sb', e:'.eg-rest,.eg-pi'}, {k:() => efSel}],
  ['.eg-tb', {x:':scope>i'}, {s:40, k:() => efSel}],
  ['.eg-an', {s:':scope>i.on'}, {s:40, k:() => epSel}],
  /* Saison und Events (32c): Fitness bisher zeichnen, Gestricheltes und Fahnen nur einblenden */
  ['.ps-sai', {n:'.ps-ph', b:'.ps-fl', z:'.ps-ist', e:'.ps-pl,.ps-st,.ps-he'}],
  ['.ps-ftp', {b:'.ps-ba', z:'.ps-fi', e:'.ps-fp,.ps-zl,.ps-pe'}],
  ['.ps-sp', {x:':scope>i'}, {s:40}],
  /* Kacheln: Woche (20, 22), Zyklus (15) */
  ['.wstrip', {x:'.bar'}],
  ['.ga-zy', {b:'circle'}],
  ['.cyc-w', {k:':scope>.cyc-c'}, {s:40}]
];
/* Eigener, abgenommener Aufbau (hs-anim, lbc-anim, wt-anim, fo-anim, gz-an, ekAnim): hier nie anfassen */
const GA_ALT = '#hg-wz,.lbc,#wt-l,#fo-sky,.gz-bar,.gz-fe,.ek-g,.er-ba';
/* Bewusst ohne Aufbau: [Grafik, Grund] */
const GA_AUS = [
  ['.mm-bar', 'Fortschritt einer laufenden Nachberechnung: zeigt echte Arbeit, soll nicht bei 0 neu beginnen'],
  ['[role=progressbar]', 'Fortschritt eines laufenden Imports: zeigt echte Arbeit'],
  ['#sqRing', 'Uhr der Übungssequenz, läuft mit der Zeit'],
  ['.ga-note', 'fester Ring um die Note, stellt keinen Wert dar'],
  ['.rg-deko', 'Dreiecke im Kopf der Rückblicke: Schmuck, stellt keinen Wert dar'],
  ['.exf svg,.exmedia,video', 'Übungsbilder und -videos'],
  ['.hg-lz,.wk-leg svg,.v2-lgk svg,.v2-chip svg', 'Zeichen in Legenden und Knöpfen'],
  ['svg[viewBox="0 0 24 24"],svg[viewBox="0 0 28 28"],svg[viewBox="0 0 38 24"]', 'Symbole']
];
/* Zustand je Grafik: Schlüssel → {t: null wartet, Zahl Startzeit, −1 fertig; ms Dauer}. gaR laufende und wartende Grafiken, gaO Beobachter */
const gaZ = new Map(); let gaR = [], gaO = [], gaW = [];
const gaRuhe = () => { try { return !window.IntersectionObserver || !Element.prototype.animate || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return true; } };
/* Ansicht: Seite, Woche, auf der Tageskarte der gewählte Tag, Dialog, nächste feste id (Zähler wie vz1, wk1 zählen nicht) */
function gaOrt(el){
  let q = el.closest('[id]'); while (q && /^(vz|wk)\d/.test(q.id)) q = q.parentElement && q.parentElement.closest('[id]');
  return `${S.p && S.step === 0 ? pg : 'plan'}|${vw}|${el.closest('#fx-wkt') ? wtAkt : ''}|${el.closest('[role=dialog]') ? 'd' : ''}|${q ? q.id : ''}`;
}
function gaLauf(){
  try {
    gaR.forEach(r => clearTimeout(r.T)); gaR = []; gaZu(); /* die alten Elemente sind mit dem neuen Inhalt weg */
    if (gaRuhe()) return gaZ.clear();
    const app = document.getElementById('app'), jetzt = performance.now(), da = new Set(), nr = {}, neu = [];
    GA_REG.forEach(([sel, T, o]) => { const L = app.querySelectorAll(sel); if (!L.length) return; const um = o && o.k ? String(o.k()) : '';
      L.forEach(el => { if (el.closest(GA_ALT)) return;
        const ort = gaOrt(el) + '|' + sel, n = nr[ort] = (nr[ort] || 0) + 1, key = ort + '|' + n + '|' + um; da.add(key);
        let z = gaZ.get(key); if (!z) gaZ.set(key, z = {t:null, ms:0}); if (z.t === -1) return;
        const v = z.t === null ? 0 : jetzt - z.t; if (z.t !== null && v >= z.ms) { z.t = -1; return; }
        const r = gaBau(el, T, o || {}, n - 1); if (!r) { z.t = -1; return; }
        r.z = z; z.ms = r.ms; gaR.push(r); if (z.t === null) neu.push(r); else gaStart(r, v); }); });
    gaZ.forEach((z, k) => { if (!da.has(k)) gaZ.delete(k); });
    if (neu.length) gaBeob(neu);
  } catch (e) { elog(e); gaFertig(); }
}
/* Animationen einer Grafik anlegen, angehalten bei 0. n: wievielte Grafik dieser Art an diesem Ort */
function gaBau(el, T, o, n){
  let G = Object.keys(T).map(a => [a, [...el.querySelectorAll(T[a])]]).filter(g => g[1].length); if (!G.length) return null;
  if (!o.v && G.reduce((s, g) => s + g[1].length, 0) > GA_MAX) G = [['b', G.flatMap(g => g[1])]]; /* sehr viele Teile: gemeinsam einblenden, Achsen und Zahlen stehen */
  const r = {el, A:[], weg:[], ms:0, T:0, aus:false}, vs = Math.min(n, 8) * (o.s || 0), nl = o.nul && el.querySelector(o.nul), y0 = nl ? +nl.getAttribute('y1') - .05 : null;
  try { G.forEach(([a, L]) => { const [kf, cls, d0, l, st, ea] = GA_ART[a], m = L.length, sch = m > 1 ? Math.min(60, st / (m - 1)) : 0;
    /* gestapelt: jeder Teil beginnt, wo der vorige endet, seine Dauer entspricht seiner Breite */
    const B = a === 'n' ? L.map(p => parseFloat(p.style.width) || +p.getAttribute('width') || 0) : null, sum = B ? B.reduce((s, b) => s + b, 0) || 1 : 0; let vor = 0;
    L.forEach((p, i) => { let d = d0 + vs + sch * i, w = l, k = cls, f = kf && [{...kf, offset:0}];
      if (B) { d = vs + vor; w = Math.max(1, l * B[i] / sum); vor += l * B[i] / sum; }
      if (a === 'y' && y0 != null && +p.getAttribute('y') >= y0) k = 'ga-u';
      if (a === 'z') { const pl = p.getAttribute('pathLength'); p.setAttribute('pathLength', '1'); r.weg.push(() => pl === null ? p.removeAttribute('pathLength') : p.setAttribute('pathLength', pl)); f = [{strokeDasharray:'1 1.1', strokeDashoffset:1.05}, {strokeDasharray:'1 1.1', strokeDashoffset:0}] /* etwas über 1: sonst steht am Linienende ein Punkt */; }
      if (k) { const c = p.hasAttribute('class'); p.classList.add(k); r.weg.push(() => { p.classList.remove(k); if (!c) p.removeAttribute('class'); }); }
      const an = p.animate(f, {duration:w, delay:d, easing:ea, fill:'backwards'}); r.A.push(an); an.pause(); an.currentTime = 0; r.ms = Math.max(r.ms, d + w); }); });
  } catch (e) { gaEnde(r); throw e; }
  return r;
}
function gaStart(r, v){ if (r.aus) return; r.z.t = performance.now() - v; r.A.forEach(a => { a.currentTime = v; if (v < a.effect.getComputedTiming().endTime) a.play(); }); /* play() spult Fertiges auf den Anfang zurück */ r.T = setTimeout(() => gaEnde(r), Math.max(0, r.ms - v) + 40); }
/* Endbild einer Grafik; auch beim Berühren, solange sie sich aufbaut */
function gaEnde(r){ if (r.aus) return; r.aus = true; clearTimeout(r.T); r.A.forEach(a => { try { a.cancel(); } catch (e) { elog(e); } }); r.weg.forEach(f => f()); if (r.z) r.z.t = -1; gaR = gaR.filter(q => q !== r); }
function gaZu(){ gaW.forEach(clearTimeout); gaW = []; gaO.forEach(o => o.disconnect()); gaO = []; }
/* Alles sofort fertig zeigen */
function gaFertig(){ gaZu(); gaR.slice().forEach(gaEnde); }
/* Start, sobald sichtbar. Auf der Seite zählen die untersten 60 pt (dort liegt die Leiste) und die haftende Zeile oben (F83) nicht, im Dialog schon */
function gaBeob(L){
  const f = (E, O) => { clearTimeout(O.gaT); E.forEach(e => { if (!e.isIntersecting) return; O.unobserve(e.target); const r = gaR.find(q => q.el === e.target); if (r && r.z.t === null) gaStart(r, 0); }); };
  [[L.filter(r => !r.el.closest('[role=dialog]')), `-${nvOben()}px 0px -60px 0px`], [L.filter(r => r.el.closest('[role=dialog]')), '0px']].forEach(([R, rootMargin]) => { if (!R.length) return;
    const o = {threshold:.3, rootMargin}; let O; try { O = new IntersectionObserver(f, {...o, root:document}); } catch (e) { O = new IntersectionObserver(f, o); } /* ältere Safari kennen document als root nicht */
    gaO.push(O); gaW.push(O.gaT = setTimeout(() => R.filter(r => r.z.t === null).forEach(gaEnde), 1500)); R.forEach(r => O.observe(r.el)); }); /* der Beobachter meldet sich immer gleich einmal; bleibt das aus, sofort alles zeigen */
}
try {
  window.addEventListener('beforeprint', gaFertig);
  document.addEventListener('pointerdown', ev => { gaR.filter(r => r.el.hasAttribute('onpointermove') && r.el.contains(ev.target)).forEach(gaEnde); }, true);
  const q = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)'); if (q && q.addEventListener) q.addEventListener('change', () => { if (q.matches) gaFertig(); });
} catch (e) { elog(e); }
/* „Wusstest du schon?“ und Neuigkeiten: zur Formkurve */
/* Ohne Fahrten gibt es noch keine Formkurve: dann zu den Einheiten der Woche */
function gaDyk(){ navGo('state'); goPg('sform'); if (document.getElementById('fx-vzk')) return dykFocus('fx-vzk'); navGo('week'); dykFocus('fx-wkd'); }
