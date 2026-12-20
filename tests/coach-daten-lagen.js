/* F63: Lagen für die Design-Prüfung (ganze Bildschirme 375 × 667, hell/dunkel, Englisch) mit Messwerten.
   Aufruf: python3 tools/test.py --skript=tests/coach-daten-lagen.js
   Bilder: claude/bilder/f63-<lage>-<hell|dunkel|en-…>.png
   a) Heute, erster Bildschirm mit Ruhepuls-Satz  b) Heute, erster Bildschirm mit FTP-Satz (je mit Vergleich ohne F63)
   c) Coach-Einstellungen: Block „Was der Coach sehen darf“ aufgeklappt (Ausschnitt Pro-Karte)  d) Notizfeld mit Zähler (290 Zeichen)
   Ausgabe je Lage: Beginn der Einheit des Tages (heroTop, mit und ohne F63), Kontrast (niedrigste 3), Tippflächen unter 44 pt, waagerechtes Scrollen, Laufzeitfehler. */
const out = [];
const dat = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:260, weight:75, hours:7, commuter:false, commute:[false,false,false,false,false,false,false]};
const tag = n => new Date(Date.parse('2026-11-12T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const mkHg = rh => { const hg = {}; for (let i = 0; i < 38; i++) hg[tag(-i)] = {sl:470 + (i % 3) * 10, hv:i % 2 ? 55 : 65, rh:rh && i <= 2 ? 57 : 50 + (i % 2)}; return hg; };
const KON = sel => `(()=>{const rgb=s=>s.match(/[\\d.]+/g).map(Number),lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};const bg=e=>{for(;e;e=e.parentElement){const b=rgb(getComputedStyle(e).backgroundColor);if(b.length<4||b[3]>0)return b}return[255,255,255]};const o=[];document.querySelectorAll('${sel}').forEach(c=>c.querySelectorAll('*').forEach(e=>{if(!e.offsetWidth||![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))return;const f=lum(rgb(getComputedStyle(e).color)),g=lum(bg(e));o.push([+((Math.max(f,g)+.05)/(Math.min(f,g)+.05)).toFixed(2),getComputedStyle(e).fontSize,e.textContent.trim().slice(0,28)])}));return JSON.stringify(o.sort((x,y)=>x[0]-y[0]).slice(0,3))})()`;
/* Tippflächen unter 44 pt (Häkchen stehen in einem 44 pt hohen Label und zählen nicht einzeln) */
const TAP = sel => `JSON.stringify([...document.querySelectorAll('${sel}')].flatMap(c=>[...c.querySelectorAll('button,summary,a,label,input,textarea')]).filter(b=>b.getClientRects().length&&!(b.type==='checkbox'&&b.closest('label'))).map(b=>{const r=b.getBoundingClientRect();return [b.tagName,(b.textContent||b.id).trim().slice(0,22),Math.round(r.width),Math.round(r.height)]}).filter(x=>x[3]<44))`;
async function app(th, en, rh, pro){
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, dat);
  a.$(`S.p.hrMax = 190; S.coach = {on:true, name:'Alex', ton:'kumpel', fitNo:1, vlNo:{at:1}${pro ? ", team:'Rot-Weiss-2027'" : ''}}; S.hlthOk = true; S.bkAt = Date.now(); S.bkSnooze = Date.now(); S.theme = '${th}';
    S.hgOk = {at:1, v:1}; S.hg = {v:1, last:Date.now(), d:${JSON.stringify(mkHg(rh))}}; save(); coDataDays = () => 160`);
  if (en) await a.en();
  a.f.style.width = '375px';
  return a;
}
const hero = a => a.$("(()=>{const h=document.querySelector('section.hero');return h?Math.round(h.getBoundingClientRect().top+scrollY):null})()");
const mess = (a, sel) => ({heroTop:hero(a),
  scrollX:a.$('document.documentElement.scrollWidth > document.documentElement.clientWidth'), kontrast:JSON.parse(a.$(KON(sel))), tipp:JSON.parse(a.$(TAP(sel))),
  text:a.$(`[...document.querySelectorAll('${sel}')].map(e=>e.innerText).join(' | ').replace(/\\n+/g,' | ').slice(0,500)`), fehler:a.errs()});
/* Vergleich: dieselbe Lage ohne Auffälligkeit (wie vor F63) */
const ohne = async a => { a.$("window.__auT = coDaAuTeile; coDaAuTeile = () => ({vor:'', nach:'', mehr:'', k:''}); render()"); await a.tick(60); const h = hero(a); a.$("coDaAuTeile = window.__auT; S.coach.au = {}; render()"); await a.tick(60); return h; };
/* nur ein Abschnitt im Bild: alle Geschwister auf dem Weg nach oben ausblenden */
const nur = (a, sel) => a.$(`(()=>{let e=document.querySelector('${sel}');while(e&&e.parentElement){[...e.parentElement.children].forEach(c=>{if(c!==e)c.style.display='none'});e=e.parentElement}})()`);
const S_ = (th, en) => (en ? 'en-' : '') + (th === 'light' ? 'hell' : 'dunkel');
for (const [th, en] of [['light', 0], ['dark', 0], ['light', 1], ['dark', 1]]) {
  const sfx = S_(th, en);
  /* a) Ruhepuls */
  let a = await app(th, en, true); a.page(null); await a.tick(80);
  const a0 = await ohne(a); a.page(null); await a.tick(80); window.scrollTo(0, 0); a.w.scrollTo(0, 0);
  out.push({lage:'a-rh', sfx, ohneF63:a0, ...mess(a, '#fx-cocard'), au:a.$("!!document.getElementById('fx-coau')"), bild:await shot(a, `f63-rh-${sfx}`, {height:667})});
  /* b) FTP */
  a = await app(th, en, false); a.$(`S.p.res = {...(S.p.res || {}), [S.wk]:{ftp:272, st:'ahead', lo:255, hi:268}}; S.coach.au = {}; save(); render()`); a.page(null); await a.tick(80);
  const b0 = await ohne(a); a.page(null); await a.tick(80);
  out.push({lage:'b-ftp', sfx, ohneF63:b0, ...mess(a, '#fx-cocard'), au:a.$("!!document.getElementById('fx-coau')"), bild:await shot(a, `f63-ftp-${sfx}`, {height:667})});
  /* c) Einstellungen: Block aufgeklappt, Ausschnitt Pro-Karte */
  a = await app(th, en, false, true); a.$(`coDaAuf = true; goPg('settings'); goPg('set-coach')`); await a.tick(60);
  const blk = a.$("(()=>{const e=document.getElementById('fx-coda');return e?Math.round(e.getBoundingClientRect().height):null})()");
  out.push({lage:'c-block', sfx, blockHoehe:blk, seite:a.$('document.documentElement.scrollHeight'), ...mess(a, '#fx-coda')});
  nur(a, '#fx-coteam'); await a.tick(40);
  out[out.length - 1].bild = await shot(a, `f63-block-${sfx}`);
  /* d) Notiz mit Zähler, 290 Zeichen */
  a = await app(th, en, false);
  a.$(`S.p.exe = S.p.exe || {}; S.p.exe[S.wk + '-2'] = {a:{n:'Runde am See', day:iso(-1), sec:5400, np:150}, day:iso(-1), sec:5400, np:150, hasP:true, verdict:'ok', dr:1, score:90, grade:'Sehr gut', x:{t:'base', n:'Grundlage Z2', m:90, lo:56, hi:75}, hrAvg:130, rid:'g1', at:Date.now() - 864e5, msgs:[], acts:[]};
    lbSync(false); lbSel = 'g1'; goPg('lb-ride')`); await a.tick(60);
  a.$(`coDaNzSpeichern(iso(-1), ${JSON.stringify((en ? 'Headwind on the way back, legs heavy after an hour. ' : 'Gegenwind auf dem Rückweg, nach einer Stunde schwere Beine. ').repeat(8))}.slice(0, 290))`); await a.tick(60);
  out.push({lage:'d-notiz', sfx, laenge:a.$("(document.getElementById('lbNz')||{value:''}).value.length"), zaehler:a.$("(document.getElementById('lbNzZ')||{}).textContent"), ...mess(a, '#fx-lbnz')});
  nur(a, '#fx-lbnz'); await a.tick(40);
  out[out.length - 1].bild = await shot(a, `f63-notiz-${sfx}`);
}
return JSON.stringify(out, null, 1);
