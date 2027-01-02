/* F95: gefahrene Zwift-Rennen erkennen (src/js/43h-zwift-erkennung.js). Soll: claude/fachvorgaben-f95-zwift-erkennung.md.
   Alle Fahrten und Messwerte sind erfunden. Teil 1 prüft die reinen Funktionen (Name, Verdacht, 15 Beispielfahrten). */
R.file = 'zwift-erkennung';
const ZF_FTP = 250, zfP = pc => Math.round(ZF_FTP * pc / 100);
/* Beispielfahrten der Fachvorgabe: [Nr., Name, Minuten, Werte, erwartet]. w: if, m20, m1 in % FTP, c20, hb */
const ZF_15 = [
  [1, 'Zwift - Race: Stage 1 (C) on Volcano Circuit in Watopia', 38, {if:98}, 'ja'],
  [2, 'Zwift - Race: Category Enforcement Race // Zwift Test Event (B)', 30, {if:100}, 'ja'],
  [3, 'Zwift - Group Ride: Club Ride (D) on Downtown Dolphin in Crit City', 60, {if:78}, ''],
  [4, 'Zwift - Watopia', 65, {if:91, m20:98, m1:133, c20:5, hb:'400'}, 'frage'],
  [5, 'Zwift - W09 Di 29.12. VO2max 30/15 on Tempus Fugit in Watopia', 63, {if:84, c20:43}, ''],
  [6, 'Zwift - Watopia', 53, {if:85, m20:89, m1:114, c20:38}, ''],
  [7, 'Zwift - FTP Ramp Test', 32, {if:91, rmp:356}, ''],
  [8, 'Zwift - London', 45, {if:87, m20:103, m1:135, c20:0, hb:'1200'}, ''],
  [9, 'Zwift - Watopia', 60, {if:82, m20:82, m1:114, c20:4}, ''],
  [10, 'Zwift - ZRacing Halo', 35, {est:1}, 'ja'],
  [11, 'Zwift - Watopia', 40, {est:1}, ''],
  [12, 'Zwift - Race: Crit Club (B)', 24, {if:103}, 'ja'],
  [13, 'Zwift - Race: Crit Club (B)', 24, {if:103}, 'ja'],
  [14, 'Zwift - Race: Epic Club (C)', 80, {if:90}, 'ja'],
  [15, 'Zwift - Race: ZRL (D)', 12, {if:80}, 'ja']];
function zfA(n, min, w){ const a = {id:'m1', n, in:1, sec:min * 60}; if (w.est) a.est = 1; else { a.np = zfP(w.if); ['m20', 'm1'].forEach(k => { if (w[k]) a[k] = zfP(w[k]); }); ['c20', 'hb', 'rmp', 'm20h', 'h20'].forEach(k => { if (w[k] != null) a[k] = w[k]; }); } return a; }
const zfO = {ftp:ZF_FTP, hm:185};

test('F95 Namensregel: alle Namensformen', async () => {
  const a = await boot(), f = (n, e) => a.w.eval('zwfName')(n, e), soll = (L, v) => L.forEach(n => eq(f(n), v, n));
  soll(['Zwift - Race: Stage 1 (C) on Volcano Circuit in Watopia', 'Race: Category Enforcement Race // Zwift Test Event (B)', 'Zwift - Race: SZR After Work Party (E) on Downtown Dolphin in Crit City', 'Zwift - ZRacing Halo', 'ZRL Division 1', 'WTRL TTT', 'Zwift Racing League', 'Team Time Trial',
    'Crit Club B', 'Zwift - Epic Club', 'TT Club', 'Crit Race', 'Mein Rennen am Abend', 'races', 'RACE'], 'ja');
  soll(['Zwift - Group Ride: Club Ride (D) on Downtown Dolphin in Crit City', 'Zwift - Group Ride: Race the Sun', 'Group Workout: Race', 'Pace Partner Ride: Race', 'Zwift - RoboPacer Coco'], 'gruppe');
  soll(['Zwift - Pre-Race', 'Race Prep', 'Race Simulation', 'Race Day', 'Race Pace', 'Race Opener', 'Race Warm-up', 'Race Recon', 'Race Practice', 'Race Workout', 'Zwift - FTP Ramp Test', 'Crit Group Ride', 'Racing 101', 'Pacer Race', 'Race Meetup', 'Gran Fondo', 'Warmup Race', 'Cooldown ZRL', 'Cool-down', 'Openers', 'Race Intervals',
    'Race Training', 'Post-Race', 'After Race', 'Locker vor dem Rennen', 'Ausfahren nach dem Rennen', 'Rennsimulation'], 'aus');
  soll(['Crit', 'Zwift - Crit Night', 'Criterium', 'Time Trial', 'Zeitfahren', 'Racing Team'], 'frage');
  soll(['Zwift - Watopia', 'Zwift - Hammie Hammer', 'Zwift - Steady Zone 2 Block', 'Zwift - Norwegian Method Endurance', 'Zwift - Glasgow Crit Circuit in Scotland', 'Neokyo Crit Course', 'Crit City', 'Zwift - Zone 2 on Innsbruckring in New York', 'Zwift - Zone 2 on Glasgow Crit Circuit in Scotland',
    'Zwift - Freie Fahrt am Nachmittag on Downtown Dolphin in Crit', 'Traceur', 'Racer', 'Erennen', ''], '');
  soll(['Zwift - W09 Di 29.12. VO2max 30/15', 'W9 Mo Race', 'relentless-w09-di-race', 'Relentless_Woche_9'], 'eigen');
  eq(f('Zwift - Sweet Spot 3×12 on Tempus Fugit in Watopia', ['Sweet Spot 3×12']), 'eigen', 'Name einer geplanten Einheit'); eq(f('Race 3x5', ['Race 3x5']), 'eigen'); a.noErrors();
});
test('F95 Erkennung: die 15 Beispielfahrten', async () => {
  const a = await boot(), f = a.w.eval('zwfPruef');
  ZF_15.forEach(([nr, n, min, w, v]) => { [n, n.slice(0, 60)].forEach(x => eq(f(zfA(x, min, w), zfO).st, v, `Beispiel ${nr}: ${x}`)); });
  const r4 = zfA(...ZF_15[3].slice(1, 4)); eq(f({...r4, in:0}, zfO).st, '', 'draußen nie'); eq(f({...zfA(...ZF_15[0].slice(1, 4)), in:0}, zfO).st, '', 'Name nur auf der Rolle');
  eq(f(zfA('ZRL', 9, {if:100}), zfO).st, '', 'unter 10 Minuten'); eq(f(zfA('ZRL', 151, {if:80}), zfO).st, '', 'über 150 Minuten'); eq(f(zfA('ZRL', 10, {est:1}), zfO).st, 'ja', 'ohne Leistung zählt der Name');
  eq(f(zfA('Time Trial', 30, {if:84}), zfO).st, '', 'unklarer Name unter 0,85'); eq(f(zfA('Time Trial', 30, {if:85}), zfO).st, 'frage'); eq(f(zfA('Time Trial', 30, {est:1}), zfO).st, 'frage', 'ohne Leistung fragt der unklare Name');
  a.noErrors();
});
test('F95 Verdacht: jede Grenze einzeln, Gegenbeweis, passende Einheit', async () => {
  const a = await boot(), f = a.w.eval('zwfPruef'), b = {if:91, m20:98, m1:133, c20:5, hb:'400'}, s = (w, o, min) => f(zfA('Zwift - Watopia', min || 65, {...b, ...w}), {...zfO, ...o}).st;
  eq(s({}), 'frage'); eq([s({}, {}, 19), s({}, {}, 20), s({}, {}, 100), s({}, {}, 101)], ['', 'frage', 'frage', ''], 'Dauer');
  eq([s({if:84}), s({if:85}), s({m20:94}), s({m20:95, m1:130}), s({m20:131, m1:170})], ['', 'frage', '', 'frage', ''], 'Intensität, beste 20 Minuten');
  eq([s({c20:15}), s({c20:16}), s({c20:null}), s({m1:122}), s({m1:123})], ['frage', '', '', '', 'frage'], 'durchgehend, Spitzen');
  eq([s({hb:'300,899'}), s({hb:'300,900'}), s({hb:''}), s({rmp:300})], ['frage', '', 'frage', ''], 'langer Block, Rampentest');
  eq([s({m20h:147}), s({m20h:148}), s({h20:140}), s({m20h:147}, {hm:0})], ['', 'frage', '', 'frage'], 'Puls nur als Gegenbeweis');
  eq([s({}, {noP:true}), s({}, {ftp:0}), s({}, {tag:true}), s({}, {passt:() => true}), s({}, {passt:() => false})], ['', '', '', '', 'frage'], 'ohne Leistungsmesser, ohne FTP, markiertes Rennen am Tag, passende Einheit');
  let n = 0; f(zfA('Zwift - Watopia', 60, {if:70}), {...zfO, passt:() => { n++; return false; }}); eq(n, 0, 'die Einheit wird nur bei Verdacht gerechnet'); a.noErrors();
});
