/* ---------- F78: Gesamtplan als Zeitstrahl (Präfix gz) ----------
   Seite „overview“: Kopf mit Woche, Restzeit und Fortschritt, darunter die Phasen von oben nach unten bis zum Event. Die aktuelle Phase
   (vor dem Start: die erste) ist offen, jede andere klappt über <details> auf, ohne render(). Ein Tipp auf eine Woche öffnet sie.
   Keine neue Rechnung: Stunden aus foWochen (30a, wie die Saison-Skyline), Phasen und Farben aus phases(p), Erholung wie im
   Plan-Generator (genWeekCore), Stunden je Monat aus tbSeason (41). Alles eckig. Der Aufbau-Effekt läuft bei jedem Aufruf der Seite
   (hsAnimAb), dauert höchstens 1,75 s (unter HS_ANIM_MS), ändert nur Deckkraft und Maßstab und fehlt bei „Bewegung reduzieren“. */
let gzAuf = {}, gzMon = false; /* Aufgeklapptes: beim Öffnen der Seite zu (goPg), bei „Zurück“ (goBack) wie verlassen */
const gzRec = (p, w, P) => (recWk(p, w) || (p.recW || []).includes(w) || !!P.rec) && P.key !== 'taper';
function gzZu(w){ nvMerk(true); goWeek(w); goPg('week'); }
const gzTag = ds => dOnly(ds).toLocaleDateString('de-DE', {day:'numeric', month:'long'});
const gzFahne = s => svgI('<path d="M5 21V4h12l-2.5 4 2.5 4H5"/>', s);
function gzLage(p){
  const D = foWochen(p), ev = p.goal === 'event', vorbei = iso(0) > endOf(p), live = D.live && !vorbei, cw = live ? D.cw : 0;
  const wo = ds => Math.floor(absDay(p, ds) / 7) + 1, we = ev ? wo(endOf(p)) : 0; /* Woche nach Kalendertagen: absDay rundet, die Zeitumstellung verschiebt nichts */
  /* Wochen mit Event immer mit dem Planwert ohne Eventtag (planStats.wm), auch laufend und vergangen: Sonst wüchse der Balken in der Eventwoche und alle anderen schrumpften */
  const oe = o => o.w === Math.min(we, D.tot) || (p.goal === 'fitness' && p.ftour > 0 && o.w === D.tot) || (ev && subsInWeek(p, o.w).some(s => !zwrIs(s)) /* F91: Zwift-Rennen sind kein Event der Saison */), out = D.out.map(o => oe(o) && D.st.wm ? {...o, pm:D.st.wm[o.w] || 0} : o);
  const L = {p, ev, vorbei, live, cw, we, viel:D.ph.length > 8, tot:D.tot, out, mx:Math.max(1, ...out.map(o => o.pm)), rest:Math.max(0, wo(endOf(p)) - wo(iso(0))), an:hsAnimAb('gz-tl')};
  /* Reihenfolge am Zeitstrahl: Phasen, nach der letzten Phase vor einem weiteren A-Event dessen Zeile, am Ende das Hauptevent bzw. Planende */
  L.zl = []; D.ph.forEach((P, k) => { const n = D.ph[k + 1]; L.zl.push({P}); if (P.ev && !P.ev.main && (!n || n.ev !== P.ev)) L.zl.push({A:P.ev}); });
  L.zl.push({A:{date:endOf(p), name:ev ? p.eventName || '' : '', main:true}});
  L.s = Math.min(240, 900 / L.zl.length); return L;
}
function gzKopf(L){
  const {p, cw, tot, rest} = L, zu = L.ev ? 'zum Event' : 'zum Planende', fert = L.vorbei ? tot : L.live ? cw - 1 : 0; /* geschafft = abgeschlossene Wochen */
  const t = L.vorbei ? (L.ev ? 'Event geschafft' : 'Plan geschafft') : L.live ? `Woche ${cw}` : `Start am ${fmt(p.startDate || p.start).slice(0, 6)}`;
  const noch = rest ? `noch ${rest} ${rest === 1 ? 'Woche' : 'Wochen'} bis ${zu}` : L.ev ? 'Event diese Woche' : 'Plan endet diese Woche';
  const u = L.vorbei ? `<span>${tot} Wochen</span>` : L.live ? `<span>von ${tot}</span> · <span>${noch}</span>`
    : L.we > tot ? `<span>${tot} Wochen Training</span> · <span>${noch}</span>` : `<span>${tot} Wochen Training bis ${zu}</span>`; /* der Plan hat höchstens 52 Wochen, das Event kann später liegen */
  const A = L.ev && !L.vorbei ? seasonA(p).find(a => !a.main && a.date >= iso(0)) : null;
  const bar = L.zl.filter(z => z.P).map(({P}) => `<i style="flex:${P.weeks};--c:${esc(P.color)}"><b style="width:${Math.round(100 * Math.min(1, Math.max(0, (fert - P.from + 1) / P.weeks)))}%"></b></i>`).join('');
  return `<section class="panel gz-kopf"><div class="gz-kz"><p class="gz-gr" data-nogl>${t}</p><div class="gz-fs"><div class="gz-bar" aria-hidden="true">${bar}</div><p class="gz-kl">${Math.round(100 * fert / tot)} % geschafft</p></div></div>
    <p class="gz-un">${u}</p>${A ? `<p class="gz-kl gz-na"><span>Nächstes A-Event</span>: <b data-noi18n>${esc(A.name)}</b> <span>am ${gzTag(A.date)}</span></p>` : ''}</section>`;
}
/* Spalten so, dass jede Woche bei 375 pt mindestens 44 pt breit ist: höchstens 6 je Zeile, möglichst gleich volle Zeilen */
const gzSp = n => n <= 6 ? Math.max(4, n) : Math.ceil(n / Math.ceil(n / 6));
function gzWochen(P, L, akt){
  const {p} = L, os = L.out.slice(P.from - 1, P.to), n = os.length; let er = false, fa = false;
  const z = os.map((o, i) => { const w = o.w, rec = gzRec(p, w, P), cur = w === L.cw, sb = L.ev ? subsInWeek(p, w).filter(s => !zwrIs(s)).concat(w === L.we ? [{name:p.eventName}] : []) : []; er = er || rec; fa = fa || sb.length > 0;
    const nm = sb.map(s => String(s.name || '').replace(/[„“”]/g, '')).filter(Boolean).join(', ').slice(0, 88);
    /* fertig in der gewählten Sprache (data-noi18n am Knopf): Die Übersetzung würde sonst auch den Eventnamen übersetzen */
    const h = String(f1(o.pm / 60)), say = wkL(`Woche ${w}, ${h} Std. geplant${rec ? ', Erholungswoche' : ''}${nm ? `, Event: „${nm}“` : sb.length ? ', Event' : ''}`, `Week ${w}, ${h.replace(',', '.')} h planned${rec ? ', recovery week' : ''}${nm ? `, event: “${nm}”` : sb.length ? ', event' : ''}`);
    return `<button class="gz-w${rec ? ' gz-er' : ''}${cur ? ' gz-cu' : ''}${w < L.cw ? ' gz-al' : ''}" data-noi18n onclick="gzZu(${ja(w)})" aria-label="${esc(say)}"${cur ? ' aria-current="true"' : ''}><span class="gz-ba"><i style="height:${Math.max(2, Math.round(52 * o.pm / L.mx))}px${akt ? `;--b:${Math.round(i * Math.min(30, 150 / n))}ms` : ''}"></i></span><span class="gz-nr">${sb.length ? gzFahne(11) : ''}${w}</span></button>`; }).join('');
  return `<div class="gz-ws" style="--n:${gzSp(n)}">${z}</div><p class="gz-kl gz-lg" data-nogl><span>Balkenhöhe: geplante Stunden.</span>${er ? ' <span>Gestrichelt: Erholungswoche.</span>' : ''}${fa ? ' <span>Fahne: Event.</span>' : ''}</p>`;
}
function gzPhase(P, L, j){
  const {p, cw} = L, done = L.vorbei || (L.live && P.to < cw), now = L.live && P.from <= cw && cw <= P.to, erst = !L.live && !L.vorbei && P.from === 1, fest = now || erst;
  const os = L.out.slice(P.from - 1, P.to), avg = os.reduce((a, o) => a + o.pm, 0) / os.length / 60;
  const re = now ? '<span class="gz-hi">Du bist hier</span>' : `<span class="gz-kl">${done ? 'geschafft' : `ab ${P.from === 1 ? fmt(p.startDate || p.start).slice(0, 6) : wd(p, P.from)}`}</span>`;
  const kopf = `<span class="gz-z1"><span class="gz-nm">${P.name}</span>${re}</span><span class="gz-kl gz-z2"><span>Woche ${P.from === P.to ? P.from : `${P.from} bis ${P.to}`}</span>${P.key === 'taper' ? '' : ` · <span>im Schnitt ${f1(avg)} Std. pro Woche</span>`}</span>${done ? '' : `<span class="gz-de">${P.prep ? 'Grundlage, Kraft und Technik' : P.desc}</span>`}`;
  const go = now ? `<button class="btn gz-go" id="gz-go" onclick="gzZu(${ja(cw)})"><span>Woche ${cw} ansehen</span>${ic('chevR', 16)}</button>` : erst ? `<button class="btn gz-go" id="gz-go" onclick="gzZu(1)"><span>Startwoche ansehen</span>${ic('chevR', 16)}</button>` : '';
  const card = fest ? `<div class="gz-ka gz-fe"><div class="gz-ti" data-nogl>${kopf}</div>${gzWochen(P, L, now || erst)}${go}</div>`
    : `<details class="gz-ka"${gzAuf[P.from] ? ' open' : ''} ontoggle="gzAuf[${ja(P.from)}]=this.open"><summary data-nogl><span class="gz-ti">${kopf}</span>${ic('chevR', 16)}</summary>${gzWochen(P, L, false)}</details>`;
  return `<li class="gz-se${now ? ' gz-now' : done ? '' : ' gz-fu'}"${now ? ' id="gz-hier"' : ''} style="--c:${esc(P.color)};--d:${Math.round(100 + j * L.s)}ms"><span class="gz-ln" aria-hidden="true"></span><span class="gz-kn" aria-hidden="true">${done ? gzHaken : ''}</span>${card}</li>`;
}
const gzHaken = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"><path d="M5 12l5 5 9-10"/></svg>';
function gzEvent(A, L, j){
  const da = L.vorbei || A.date < iso(0);
  return `<li class="gz-se gz-ev${A.main ? ' gz-end' : ''}${L.ev ? ' gz-ek' : ''}" style="--c:var(--ink);--d:${Math.round(100 + j * L.s)}ms"><span class="gz-ln" aria-hidden="true"></span><span class="gz-kn" aria-hidden="true">${da ? gzHaken : ''}</span>${L.ev ? `<button class="gz-et nv-k nv-p" title="Event öffnen" onclick="${A.main ? "goPg('event')" : `nvEvKarte('${ja(A.id)}')`}">` : '<div class="gz-et">'}${gzFahne(18)}<span><span class="gz-nm">${L.ev ? 'Event' : 'Planende'} am ${gzTag(A.date)}</span>${A.name ? `<span class="gz-kl" data-noi18n>${esc(A.name)}</span>` : ''}</span>${L.ev ? '</button>' : '</div>'}</li>`;
}
const gzMonate = () => tbSeason();
function gzSeite(p){
  const L = gzLage(p);
  return `<div id="fx-gz" class="${L.an >= 0 ? 'gz-an' : ''}${L.viel ? ' gz-viel' : ''}" style="--l:${Math.round(L.s)}ms;--dm:${Math.round(100 + L.zl.length * L.s)}ms${L.an > 0 ? `;--gzv:-${Math.round(L.an)}ms` : ''}">${gzKopf(L)}<ol class="gz-tl" id="gz-tl" role="list">${L.zl.map((z, j) => z.P ? gzPhase(z.P, L, j) : gzEvent(z.A, L, j)).join('')}</ol>${gzMonate()}</div>`;
}
/* „Wusstest du schon?“, Neuigkeiten und Suche: zur aktuellen Phase, Fokus auf ihrem Knopf */
function gzDyk(){ navGo('state'); goPg('overview'); dykFocus(document.getElementById('gz-hier') ? 'gz-hier' : 'fx-gz', '#gz-go'); }
