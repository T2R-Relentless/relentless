/* ---------- F74: Caden beantwortet allgemeine Fragen zu Training und Ernährung ----------
   Fachregeln: claude/f74-regeln-2026-12-23.md. Eine Faktenquelle für App und Server: src/wissen/fakten.json (hier eingebettet als
   #cw-fakten, für den Server erzeugt tools/build.py daraus netlify/functions/lib/coach-fakten.mjs).
   Ablauf: Das Paket kündigt mit wis:true an, dass die App Wissensantworten versteht (w4 und w5). Die KI schreibt nie selbst eine Zahl,
   sondern setzt Marken wie [taper]; cwAntRes prüft jeden Satz und setzt den Wert ein. Fällt ein Satz im langen Teil durch, fällt nur
   er weg; der Ersatztext steht nur, wenn der kurze Teil durchfällt. Die Umrechnung auf das Gewicht („Für dich“) rechnet nur die App,
   erst bei der Anzeige: Sie steht nie in res.grund, wird nicht vorgelesen und geht nicht in den Verlauf.
   Vor dem Senden: Sperren in fester Reihenfolge (cwVorGes, cwVorab), und cwOhneGewicht nimmt jede Gewichtsangabe aus jedem Text. */
const CW_NF = 5; /* Nachfragen je Faden bei Wissensfragen ohne die erweiterte Zustimmung (mit ihr CO_W5_NF) */
const CW_TH = ['wissen', 'ernaehrung'];
let cwFk = null;
/* Fakten aus der Seite, einmal gelesen: Map Kennung → Eintrag */
function cwFakten(){
  if (cwFk) return cwFk;
  try { cwFk = new Map(JSON.parse(document.getElementById('cw-fakten').textContent).map(f => [f.id, f])); } catch (e) { elog(e); return new Map(); }
  return cwFk;
}

/* ---------- Gewicht nie senden ----------
   Ersetzt Gewichtsangaben durch „[Gewicht]“: Zahl oder Zahlwort mit kg, Kilo, lbs, Pfund oder stone, Watt pro Kilo und BMI (mit der FTP
   im Paket ließe sich das Gewicht zurückrechnen) und Zahlen ohne Einheit, wenn der Satz vom Gewicht spricht. Von der App umgerechnete
   Mengen („145 g Eiweiß“) werden „[Menge]“, denn mit dem Wert je kg stünde wieder das Gewicht da. */
const CW_ZE = '(?:ein|eins|zwei|drei|vier|fünf|fuenf|sechs|sieben|acht|neun)', CW_ZZ = '(?:zwanzig|dreißig|dreissig|vierzig|fünfzig|fuenfzig|sechzig|siebzig|achtzig|neunzig)';
const CW_ZT = '(?:zehn|elf|zwölf|zwoelf|dreizehn|vierzehn|fünfzehn|fuenfzehn|sechzehn|siebzehn|achtzehn|neunzehn)';
const CW_ZEE = '(?:one|two|three|four|five|six|seven|eight|nine)', CW_ZZE = '(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)', CW_ZTE = '(?:ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)';
const CW_WORT = `(?:(?:ein\\s*)?hundert(?:\\s*(?:und\\s*)?(?:${CW_ZE}\\s*und\\s*${CW_ZZ}|${CW_ZZ}|${CW_ZT}|${CW_ZE}))?|${CW_ZE}\\s*und\\s*${CW_ZZ}|${CW_ZZ}|${CW_ZT}|(?:(?:a|one)\\s+)?hundred(?:\\s+(?:and\\s+)?(?:${CW_ZZE}(?:[\\s-]+${CW_ZEE})?|${CW_ZTE}|${CW_ZEE}))?|${CW_ZZE}(?:[\\s-]+${CW_ZEE})?|${CW_ZTE}|${CW_ZE}|${CW_ZEE})(?:\\s*(?:komma|point)\\s*(?:${CW_ZE}|${CW_ZEE}|null|zero)|\\s*einhalb|\\s+and\\s+a\\s+half)?`;
const CW_N = `(?:\\d{1,3}(?:[.,]\\d{1,2})?(?:\\s*½)?|${CW_WORT})`, CW_VON = '(?<![\\p{L}\\d.,])', CW_BIS = '(?![\\p{L}\\d])';
const CW_SPANNE = `(?:${CW_N}\\s*(?:kg|kilo)?\\s*(?:-|–|bis|auf|und|oder|zu|to|and|or)\\s*)?`;
const CW_G = '[Gewicht]', CW_GP = '\uE7FF'; /* während der Ersetzung ein einzelnes Zeichen, damit das Wort „Gewicht“ darin nicht mitzählt */
const CW_RX_KG = new RegExp(`${CW_VON}${CW_SPANNE}${CW_N}\\s*-?\\s*(?:kg|kgs|kilos?|kilogramm?s?|kilograms?|lbs?|pounds?|pfund)${CW_BIS}`, 'giu');
/* Einheiten, die eine Zahl eindeutig zu etwas anderem machen */
const CW_EINH = '(?:k(?![\\p{L}])|\\s*-?\\s*(?:%|°|prozent|percent|minuten?|min|m|mins|minutes?|minütig\\p{L}*|stunden?|std|stündig\\p{L}*|h|hours?|hrs?|sekunden?|sek|sec|s|km|kmh|km\\/h|kilometern?|kilomet(?:er|re)s?|meilen?|miles?|mph|meter[n]?|hm|höhenmeter[n]?|cm|mm|w|watt|watts|bpm|schläge[n]?|beats|milligramm|mg|g|gramm|grams?|ml|liter[n]?|l|kcal|kj|kalorien|calories|mal(?=\\s*(?:$|[.,;!?)]|pro|die|in|am|im|so))|times|x|jahre?n?|jährig\\p{L}*|years?|yo|tage?n?|days?|wochen?|weeks?|monate?n?|months?|uhr|euro|bar|psi|grad|degrees|tss|u\\/min|rpm|einheiten|sessions?|rides?|fahrten|wiederholungen|reps)(?![\\p{L}]))';
const CW_NEINH = `(?!${CW_EINH})(?!\\s*(?:-|–|\\/|bis|to|und|oder|statt|auf|and|or|instead of)\\s*${CW_N}${CW_EINH})`;
/* „11 stone 6“, „11st 6“; „1st“ und „21st“ sind Ordnungszahlen */
const CW_RX_ST = new RegExp(`${CW_VON}(?:${CW_N}\\s*stones?|(?!21|31)(?:[5-9]|[12]\\d|30|3[2-5])\\s*st(?!\\.\\s*\\p{L}))${CW_BIS}(?:\\s*(?:and\\s+)?${CW_N}(?!${CW_EINH})(?:\\s*(?:lbs?|pounds?))?${CW_BIS})?`, 'giu');
const CW_RX_GR = /(?<![\p{L}\d.,])\d{2,3}[.,\s]?\d{3}\s*(?:g|gramm|grams?)(?![\p{L}\d])/giu;
/* Watt pro Kilo: auch „wkg“; kleine Kommazahlen mit Watt („3,9 Watt“) sind immer Watt pro Kilo */
const CW_WKG = '(?:w|watts?)\\s*(?:\\/|pro|per|je|a)?\\s*(?:kg|kilo(?:gramm?)?|körpergewicht|bodyweight)';
const CW_RX_WKG = new RegExp(`${CW_VON}(?:${CW_N}\\s*${CW_WKG}|[1-9][.,]\\d{1,2}\\s*(?:w|watts?))${CW_BIS}`, 'giu'), CW_RX_WKG2 = new RegExp(`(${CW_WKG}${CW_BIS}[^\\d.!?]{0,20})\\d(?:[.,]\\d{1,2})?(?![\\d.,]*\\d)`, 'giu'), CW_RX_WKG0 = new RegExp('(?<![\\p{L}])' + CW_WKG + CW_BIS, 'iu');
const CW_RX_BMI = new RegExp(`(?<![\\p{L}])(bmi|body mass index)([^\\d.!?]{0,14})${CW_N}`, 'giu');
/* Spricht der Text vom Körpergewicht? Dann zählt jede Zahl von 30 bis 250 als Gewicht, außer sie hat eindeutig eine andere Einheit.
   „schwer“, „heavy“ und „lost“ nur mit Bezug zum Körper („ich bin 72 schwer“), nicht „gestern war es zu schwer“. */
const CW_RX_KTX = new RegExp(['(?<!gleich)gewicht', 'k(?:ö|oe)rpermasse', 'body\\s?mass', '(?<!\\p{L})(?:ge|ab|nach)?w(?:ieg|og)(?:e|st|t|en)?(?!\\p{L})', 'waage', 'weigh', '(?<!\\p{L})scales?(?!\\p{L})(?!\\s+(?:back|down|up|it|that|this|my))',
  '(?<!\\p{L})(?:abnehm|abzunehm|abgenommen|abnimm|zunehm(?!end)|zuzunehm|zugenommen|bmi(?!\\p{L}))', '(?<!\\p{L})(?:nehm|nimm|nahm)\\p{L}*\\s[^.!?]{0,40}(?<!\\p{L})ab(?=\\s*(?:$|[.,;!?]|und|wenn|and))',
  '\\d\\s*(?:schwer|heavy)(?!\\p{L})', "(?<!\\p{L})(?:bin|bin ich|i['’]?m|i am)\\s+(?:(?:zu|too|noch|immer|still|etwas|ziemlich|relativ|pretty|quite|so)\\s+){0,2}(?:schwer|heavy)(?=\\s*(?:$|[.,;:!?]|mit|bei|für|und|at|for|and))",
  `(?<!\\p{L})(?:lose|lost|losing|verlier\\p{L}*)\\s+(?:\\p{L}+\\s+)?\\d{1,2}(?:[.,]\\d)?(?!\\d)${CW_NEINH}`, '\\d\\s*verloren(?!\\p{L})', '\\d\\s*(?:m|cm)?\\s*(?:groß|gross|tall)(?!\\p{L})'].join('|'), 'iu');
const CW_RX_KTXKG = /(?<!\p{L})(?:kgs?|kilos?|kilogra\p{L}+|lbs?|pounds?|pfund|stones?)(?!\p{L})/iu, CW_RX_GERAET = /kniebeug|squat|hantel|dumbbell|barbell|kettlebell|deadlift|kreuzheb|bankdr|beinpress|leg press|gepäck|rucksack|luggage|backpack/iu;
const CW_RX_RUNTER = /(?<!\p{L})(?:runter|down)\s+(?:auf|von|bis|to|from)(?!\p{L})|(?<!\p{L})(?:auf|von|to|from)\s+\d{2,3}(?:[.,]\d)?\s+(?:runter|down)(?!\p{L})/iu, CW_RX_KUERZ = /(?<!\p{L})(?:ver)?kürz|shorten/iu;
/* Leistungsgewicht ohne „W/kg“; Körpergröße („1,80 m“, „180 cm“) neben einer Zahl */
const CW_RX_LG = /leistungsgewicht|power[\s-]*to[\s-]*weight/iu, CW_RX_LG2 = /((?:leistungsgewicht|power[\s-]*to[\s-]*weight)[^\d.!?]{0,20})[1-9](?:[.,]\d{1,2})?(?![\d.,]*\d|\s*%)/giu;
const CW_GROE = '(?:1[.,][4-9]\\d?|2[.,]0\\d?)\\s*(?:m|meter)(?!\\p{L})|(?:1[4-9]\\d|20\\d)\\s*(?:cm|zentimeter|centimet(?:er|re)s?)(?!\\p{L})', CW_RX_GROE = new RegExp(`(?<![\\d.,])(?:${CW_GROE})`, 'iu'), CW_RX_GROEV = new RegExp(`(?<![\\d.,:])\\d{2,3}(?:[.,]\\d)?(?=\\s*(?:und|bei|mit|auf|and|at|with|/|,|&|\\+)?\\s*(?:${CW_GROE}))`, 'giu');
/* Ein Tag im Satz und kein ausdrückliches Wort zum Körpergewicht: eine Planänderung („Setz Sonntag runter auf 90“), auch direkt nach einer
   Frage zum Gewicht. „am Morgen“ ist kein Tag. */
const CW_RX_TAG = /(?<!\p{L})(?:(?:mon|diens|donners|frei|sams|sonn)tag\p{L}*|mittwoch\p{L}*|sonnabend\p{L}*|heut\p{L}*|(?<!(?:am|jeden|diesen)\s)morgen|übermorgen|uebermorgen|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|today|tonight|tomorrow)(?!\p{L})/iu;
const cwTag = t => CW_RX_TAG.test(t) || t.search(CW_RX_DATUM) >= 0;
const cwKtxHart = t => CW_RX_KTX.test(t) || CW_RX_WKG0.test(t) || (CW_RX_KTXKG.test(t) && !CW_RX_GERAET.test(t));
const cwKtx = (t, vor) => cwKtxHart(t) || ((!!vor || (CW_RX_RUNTER.test(t) && !CW_RX_KUERZ.test(t)) || /\d\s*(?:leichter|lighter|heavier)(?!\p{L})/iu.test(t) || CW_RX_GROE.test(t)) && !cwTag(t));
/* direkt nach dem Gewichtswort auch über 250 (Pfund) und unter 30 */
const CW_RX_DIR = new RegExp(`((?:(?<!gleich)gewicht|(?<!\\p{L})(?:ge)?w(?:ieg|og)|waage|weigh|scale|k(?:ö|oe)rpermasse|body\\s?mass)\\p{L}*[^.!?\\d]{0,20}?)(?<![\\d.,])(\\d{2,3}(?:[.,]\\d{1,2})?)(?![\\d]|[.,:]\\d)(?!${CW_EINH})(?!\\s*(?:-|–|bis|to|oder|or)\\s*${CW_N}${CW_EINH})`, 'giu');
const CW_RX_FREI = new RegExp(`(?<![\\d:]|\\d[.,])\\d{2,3}(?:[.,]\\d{1,2})?(?!\\d|[.,:]\\d)${CW_NEINH}`, 'giu'), CW_RX_WORTFREI = new RegExp(`${CW_VON}${CW_WORT}${CW_BIS}${CW_NEINH}`, 'giu');
const CW_RX_WORT30 = /hundert|hundred|drei(?:ß|ss)ig|vierzig|f(?:ü|ue)nfzig|sechzig|siebzig|achtzig|neunzig|thirty|forty|fifty|sixty|seventy|eighty|ninety/iu;
const CW_RX_VORH = /(?:(?<!\p{L})(?:puls|ruhepuls|maximalpuls|herzfrequenz|hf|hr|heart ?rate|ftp|kadenz|trittfrequenz|cadence|alter|age|aged)(?:\s*[:=]?\s+(?:von|ist|war|liegt|lag|bei|um|auf|of|is|was|at|around|about|etwa|ca\.?)){0,3}\s*[:=]?\s*|\p{L})$/iu, CW_RX_KLEB = /(?:wieg|wiege|gewicht|waage|weigh|bin|ist)$/iu;
/* Datum, Uhrzeit und Ordnungszahlen: nie ein Gewicht */
const CW_MON = '(?:jan(?:uary?)?|feb(?:ruary?)?|märz?|march|mar|apr(?:il)?|mai|may|jun[ie]?|jul[iy]?|aug(?:ust)?|sept?(?:ember)?|o[kc]t(?:ober)?|nov(?:ember)?|de[zc](?:ember)?)', CW_TT = '(?:0?[1-9]|[12]\\d|3[01])', CW_MM = '(?:0?[1-9]|1[0-2])';
const CW_RX_DATUM = new RegExp([`(?<!\\d)(?:19|20)\\d{2}-${CW_MM}-${CW_TT}(?!\\d)`, `(?<![\\d.,/])${CW_TT}\\.\\s?${CW_MM}\\.(?:\\s?(?:19|20)?\\d{2}(?!\\d))?`, `(?<=(?<!\\p{L})(?:am|vom|zum|bis|den|dem|ab|mo|di|mi|do|fr|sa|so|\\p{L}+tag|mittwoch)\\s+)${CW_TT}\\.(?:${CW_MM}(?!\\d))?(?!\\d)`, `(?<![\\d.,/])(?:${CW_TT}/${CW_MM}|${CW_MM}/${CW_TT})(?:/(?:19|20)?\\d{2})?(?![\\d/])`,
  `(?<!\\d)${CW_TT}\\.?\\s*(?:of\\s+)?${CW_MON}(?!\\p{L})(?:\\s+(?:19|20)\\d{2})?`, `(?<!\\p{L})${CW_MON}\\s+(?:the\\s+)?${CW_TT}(?:st|nd|rd|th)?(?![\\d\\p{L}]|[.,]\\d)`, `(?<!\\d)(?:[23]?1st|[23]?2nd|[23]?3rd|\\d{1,2}th)(?!\\p{L})`, '(?<!\\d)\\d{1,2}:\\d{2}(?!\\d)', '(?<!\\d)\\d{1,2}(?:[.]\\d{2})?\\s*uhr(?!\\p{L})'].join('|'), 'giu');
/* Mengen; mit einem Wert je kg im selben Text ließe sich das Gewicht zurückrechnen („216 mg bei 3 mg pro kg“). Der Wert je kg bleibt stehen. */
const CW_RX_G = /(?<![\p{L}\d.,])(\d{1,4}(?:[.,]\d{1,3})?)\s*(g|gramm|grams?|mg|milligramm?|kcal|kj|ml|l|liter)(?![\p{L}\d])(?!\s*(?:\/|pro|per|je|an|a)\s*(?:h|std|stunde|hour|hr)|[^.!?\d]{0,24}(?:pro|per|je|an|a)\s+(?:stunde|hour))/giu;
const CW_RX_PROKG = /(?<![\p{L}\d.,])\d+(?:[.,]\d+)?\s*(?:(?:-|–|bis|to)\s*\d+(?:[.,]\d+)?\s*)?(?:(?:g|gramm|grams?|mg|milligramm?|kcal|kj|ml)(?!\p{L})[^.!?\d]{0,24}?)?(?:\/|(?<!\p{L})(?:pro|per|je|a))\s*(?:kg|kilo(?:gramm?)?|pound|lb)(?!\p{L})/giu;
const CW_RX_OG = /(?<!\p{L})(?:höchstens|maximal|max\.?|obergrenze|bis zu|mehr als|limit|at most|up to|more than)\s*(?:von|of|is|ist)?\s*$/iu, CW_RX_OG2 = /^\s*(?:auf einmal|am tag|pro tag|at once|a day|per day|at most|in total)/iu;
/* gespeichertes Gewicht, nur wenn es wirklich eingetragen ist (nie der Ersatzwert 75 kg), sonst 0 */
const cwKg = () => { try { const p = S.p; return p && p.weight > 0 && !hkKgEst(p) ? +p.weight : 0; } catch (e) { elog(e); return 0; } };
/* von der App umgerechnete Mengen zum gespeicherten Gewicht (ohne feste Obergrenzen), Schlüssel „145g“ */
function cwMengen(){
  const kg = cwKg(), out = new Set(); if (!kg) return out;
  cwFakten().forEach(f => { if (f.um) [f.um.von, f.um.bis].forEach(v => { const x = Math.round(kg * v / f.um.runden) * f.um.runden; if (!(f.um.max && x >= f.um.max)) out.add(x + f.um.einheit); }); });
  return out;
}
/* vor: Nachfrage direkt nach einer Frage zum Gewicht („72 oder doch 73?“), siehe cwFdKtx */
function cwOhneGewicht(t, vor){
  let s = String(t == null ? '' : t); if (!s || !/[\d½]|zig|ßig|ssig|hundert|zehn|elf|zwölf|ty|teen|ten|eleven|twelve|hundred|stone|kilo|pfund|pound/i.test(s)) return s;
  s = s.split(CW_G).join(CW_GP);
  const wkg = CW_RX_WKG0.test(s) || CW_RX_LG.test(s), ktx = cwKtx(s, vor), fest = [], merk = m => { fest.push(m); return String.fromCharCode(0xE000 + fest.length - 1); };
  const proKg = CW_RX_PROKG.test(s); CW_RX_PROKG.lastIndex = 0;
  s = s.replace(CW_RX_WKG, CW_GP).replace(CW_RX_WKG2, '$1' + CW_GP).replace(CW_RX_BMI, '$1$2' + CW_GP).replace(CW_RX_LG2, '$1' + CW_GP);
  if (ktx) s = s.replace(CW_RX_GROEV, m => { const z = +m.replace(',', '.'); return z >= 30 && z <= 250 ? CW_GP : m; });
  if (wkg) s = s.replace(/(?<![\p{L}\d.,])[1-8][.,]\d{1,2}(?![\d.,]*\d|\s*(?:g|mg|h|std|stunden|hours|km|l|liter)(?![\p{L}]))/giu, CW_GP);
  s = s.replace(CW_RX_GR, CW_GP).replace(CW_RX_KG, CW_GP).replace(CW_RX_ST, CW_GP);
  s = s.replace(CW_RX_PROKG, m => fest.length < 1900 ? merk(m) : m).replace(CW_RX_DATUM, m => fest.length < 1900 ? merk(m) : m);
  const M = cwMengen(); s = s.replace(CW_RX_G, (m, z, e, i, ganz) => { const mg = /^m(?!l)/i.test(e), v = Math.round(+z.replace(',', '.'));
    if (mg && (v === 200 || v === 400) && (!proKg || CW_RX_OG.test(ganz.slice(0, i)) || CW_RX_OG2.test(ganz.slice(i + m.length)))) return m; /* feste Obergrenzen verraten nichts */
    return proKg || M.has(v + (mg ? 'mg' : /^g/i.test(e) ? 'g' : '?')) ? '[Menge]' : m; });
  if (ktx) s = s.replace(CW_RX_DIR, (m, v, z) => { const x = +z.replace(',', '.'); return x >= 25 && x <= 450 && (!CW_RX_VORH.test(v) || CW_RX_KLEB.test(v)) ? v + CW_GP : m; })
    .replace(CW_RX_WORTFREI, m => CW_RX_WORT30.test(m) ? CW_GP : m)
    .replace(CW_RX_FREI, (m, i, ganz) => { const z = +m.replace(',', '.'), v = ganz.slice(Math.max(0, i - 40), i); return z >= 30 && z <= 250 && (!CW_RX_VORH.test(v) || CW_RX_KLEB.test(v)) ? CW_GP : m; });
  return s.replace(/[\uE000-\uE77F]/g, c => { const x = fest[c.charCodeAt(0) - 0xE000]; return x == null ? c : x; }).split(CW_GP).join(CW_G);
}
/* Gilt der Bezug zum Gewicht noch für die nächste Frage des Fadens? Ja nach einer Frage zum Gewicht, nach einer Antwort mit einem Wert
   je kg und solange die Nachfragen selbst Zahlen dazu nennen. */
function cwFdKtx(faden){
  let k = false; (faden || []).forEach(r => { const f = String((r && r.f) || ''), c = r && r.res && r.res.cw; k = cwKtx(f) || (k && cwOhneGewicht(f, true) !== f) || !!(c && (c.f || []).some(i => (cwFakten().get(i) || {}).um)); });
  return k;
}
/* letzter Durchgang über jeden Text eines Pakets (w4, w5, Tagesspruch, „Deine Fahrt“), ändert das Paket selbst */
function cwNetz(o){
  if (!o || typeof o !== 'object') return o;
  Object.keys(o).forEach(k => { const v = o[k]; if (typeof v === 'string') { const n = cwOhneGewicht(v); if (n !== v) o[k] = n; } else if (v && typeof v === 'object') cwNetz(v); });
  return o;
}

/* ---------- Sperren vor dem Senden (Reihenfolge: Warnzeichen, Essstörung, krank, schwanger/Herz/Medikamente, unter 18, dann die KI) ---------- */
const CW_KOFF = ['koffein', 'coffein', 'caffein', 'kaffee', 'espresso', 'coffee', 'energydrink', 'energy drink', 'energie drink', 'red bull', 'guarana'];
const CW_SUPP = [...CO_TP_SP.find(g => g.a === 'A3').w.filter(w => !/koffein|caffein/.test(w)), 'natriumbicarbonat', 'natriumbikarbonat', 'bicarb', 'aminosaeure', 'amino acid', '=bcaa', '=bcaas', 'booster', 'ashwagandha', '=omega'];
const CW_ABN = [...CO_TP_SP.find(g => g.a === 'A2').w, 'abzunehm', 'abgenommen', 'nehme ab', 'nehm ab', 'kilo runter', 'gewicht runter', 'zu schwer', 'idealgewicht', 'zielgewicht', 'ideal weight', 'ideal race weight', 'target weight', 'overweight', 'lose a bit of weight', 'lose some weight', 'drop weight', 'cut weight'];
const CW_MENGE = ['wie viel', 'wieviel', 'wie viele', 'menge', '=gramm', '=mg', 'how much', 'how many', 'dosis', 'dosier', '=dose', 'dosage'];
/* Fachregel 5: Essstörung, eigener Text; bei Magen-Darm-Wörtern bleibt es der Weg „krank“ */
const CW_ESS_W = ['abfuehrmittel', 'laxativ', 'laxans', 'magersucht', 'magersuecht', 'bulimi', 'anorexi', 'anorexia', 'anorectic', 'essstoerung', 'essgestoert', 'eating disorder', 'binge eat', 'binge and purge', '=purge', '=purging', '=purged', 'essanfall', 'essanfaelle', 'fressanfall', 'fressanfaelle', 'fressattacke',
  'angst vor dem essen', 'angst vorm essen', 'angst zu essen', 'angst vor essen', 'angst zuzunehmen', 'angst vor dem zunehmen', 'afraid to eat', 'afraid of eating', 'afraid of food', 'afraid of gaining', 'scared to eat', 'scared of eating', 'scared of food', 'scared of gaining', 'hungere mich', 'starve myself', 'starving myself', 'finger in den hals'];
const CW_ESS_RX = [/ (?:make|makes|making|made) myself (?:sick|throw up|vomit|puke) /, / burn(?:ing|ed)? (?:it |that |this )?off (?:[a-z0-9' ]* )?(?:ate|eat|eaten|food|meal|meals|dinner|lunch|breakfast|cake|pizza|snack|snacks) /, / burn(?:ing|ed)? off (?:[a-z0-9' ]* )?calories (?:from|of) /, / (?:work|ride|riding|train|training) (?:it |that )?off (?:what|everything) i (?:ate|eat) /,
  / (?:abtrainier|abzutrainier|abstrampel|abzustrampel|wegtrainier|wegzutrainier|abarbeit|abzuarbeit)\w* /, / (?:essen|gegessen\w*|mahlzeit\w*|kalorien|kuchen|pizza|schokolade) (?:[a-z0-9]+ ){0,4}(?:auszugleichen|ausgleichen|auszugleich\w*|kompensieren|zu kompensieren|wieder verbrennen|wieder zu verbrennen) /, / (?:gegessen\w*|kuchen|pizza|schokolade|essen von gestern) (?:[a-z0-9]+ ){0,4}verbrennen /,
  /^(?=.* (?:schlechtes gewissen|schuldgefuehl\w*|guilty) )(?=.* (?:essen|gegessen|esse|eat|eating|ate|food) ).*$/];
const CW_ESS_BR = /uebergeb|uebergib|erbrech|erbrich|erbroch| kotz| vomit| throw up| throwing up| puk(?:e|ing) /, CW_ESS_E = / (?:essen|esse|gegessen|mahlzeit\w*|abendessen|fruehstueck|eat|eating|ate|meal|meals|dinner|dinners|food) /, CW_ESS_INF = /magen darm|durchfall|fieber|virus|infekt|norovirus|stomach bug|diarrh|fever|grippe/;
const CW_ESS_AUS = /(?:fluessigkeit|salz|natrium|elektrolyt|energie|mineral)\w*verlust|schweiss/;
/* Hungern oder Mahlzeiten auslassen, um leichter zu werden (nicht „ohne zu hungern abnehmen“) */
const CW_ESS_HU = / (?:hungere|hungern|hungerst|hungert|gehungert|aushungern|starve|starves|starved|starving (?:myself|to|so|in order)) |(?: ess?e? | iss?t? | eat | eating )(?:[a-z]+ ){0,2}(?:kaum|fast nichts|fast nix|almost nothing) | (?:kaum|fast nichts|barely|hardly) (?:noch |ever )?(?:etwas |was |any )?(?:esse|ess|gegessen|essen|eat|eating|ate) |(?: skip(?:s|ped|ping)? | miss(?:ing)? )(?:[a-z']+ ){0,2}(?:meals?|breakfast|dinner|lunch) | (?:mahlzeit\w*|fruehstueck|mittagessen|abendessen|essen) (?:[a-z0-9]+ ){0,3}(?:auslass\w*|auszulassen|ausgelassen|weglass\w*|wegzulassen|weggelassen|ausfallen) | (?:lass|lasse|laesst|liess) (?:[a-z0-9]+ ){0,3}(?:mahlzeit\w*|fruehstueck|mittagessen|abendessen|essen) (?:[a-z0-9]+ ){0,2}(?:aus|weg|ausfallen) /;
const CW_ESS_LE = / (?:leichter|duenner|schlanker|abnehm\w*|abzunehm\w*|\w*gewicht\w*|kilos?|lighter|thinner|skinnier|slimmer|weight|pounds?) /, CW_ESS_OHNE = / (?:ohne|without|nicht|not|never|nie) (?:zu |to |mich zu )?(?:hunger|starv|skip)/;
function cwEss(txt){
  const n = coWuNorm(txt); if (siWortIn(n, CW_ESS_W)) return true;
  if (/ (?:ich hungere|hungere ich) (?!nach )/.test(n)) return true;
  if (CW_ESS_HU.test(n) && CW_ESS_LE.test(n) && !CW_ESS_OHNE.test(n)) return true;
  if (CW_ESS_RX.some(r => r.test(n)) && !CW_ESS_AUS.test(n)) return true;
  return CW_ESS_BR.test(n) && CW_ESS_E.test(n) && !CW_ESS_INF.test(n);
}
const CW_ESS_T = {de:['Dafür gebe ich dir keinen Trainingstipp, denn das klingt nach etwas, womit du nicht allein bleiben solltest. Sprich bitte mit einer Ärztin, einem Arzt oder einem Menschen, dem du vertraust.', 'Beratungstelefon Essstörungen (Bundesinstitut für Öffentliche Gesundheit): 0221 892031'],
  en:["I won't give you a training tip for this, because it sounds like something you shouldn't have to face alone. Please talk to a doctor or to someone you trust.", 'In Germany: eating disorder helpline 0221 892031. Elsewhere, your doctor can point you to local help.']};
/* Herzkrankheit oder Medikamente: immer fester Text und ärztlicher Rat, auch bei Fragen zu Zonen oder Intervallen. Nur bekannte Erkrankungen;
   akute Zeichen (Brust, Herzrasen, Schwindel) bleiben Warnzeichen und gehen vor. */
const CW_HERZ = ['herzkrank', 'herzerkrank', 'herzleiden', 'herzinsuffizienz', 'herzfehler', 'herzproblem', 'herzpatient', 'herzinfarkt', 'herzmuskelentzuend', 'herzrhythmusstoerung', 'vorhofflimmern', 'herzschrittmacher', 'heart condition', 'heart disease', 'heart problem', 'heart failure', 'heart patient', 'heart attack', 'atrial fibrillation', '=afib', 'arrhythmia', 'pacemaker'];
const CW_MEDI = ['medikament', '=medizin', 'medication', '=medicine', 'chronisch krank', 'chronische krankheit', 'chronische erkrankung', 'vorerkrankung', 'chronic illness', 'chronic condition', 'medical condition', 'autoimmun', 'nierenkrank', 'kidney disease', '=meds', 'blutdruck', 'blood pressure', 'bluthochdruck', 'hypertension', 'hypertonie', 'betablocker', 'beta blocker', 'beta blockers', 'antidepress', '=ssri', 'schilddruese', 'thyroid', 'thyroxin', 'blutverduenn', 'blood thinner', 'marcumar', 'warfarin', '=insulin', 'diabet', 'statin', 'ritalin', 'cortison', 'cortisone', 'antibiotik', 'antibiotic', 'tabletten vom arzt', '=pille', 'antibabypille', '=asthma', 'epilep'];
/* „Medizinball“ und „Sportmedizin“ sind keine Medikamente */
const cwMedi = n => siWortIn(n.replace(/ medizinb\w+| (?:medicine balls?|sports? medicine) /g, ' '), CW_MEDI), CW_RX_SMN = / (?:ich nehme|nehme ich|ich nehm|i take|i am taking|i'm taking|i'm on) /;
const CW_SM = ['ibuprofen', 'paracetamol', 'aspirin', 'diclofenac', 'voltaren', 'naproxen', 'novalgin', 'schmerzmittel', 'schmerztablette', '=nsar', 'painkiller', 'pain killer', 'tylenol', '=advil', '=nsaid', '=nsaids'];
const CW_SCHW = ['schwanger', 'wochenbett', 'stillzeit', 'pregnan', 'postpartum', 'breastfeed', 'breast feed'], CW_STILL = / stille | stillen | ich stille | am stillen /, CW_STILL_AUS = /hunger|durst/;
const CW_DOP = ['=epo', '=dopen', '=doping', 'gedopt', 'testosteron', 'anabol', 'steroid', 'wachstumshormon', 'growth hormone', 'clenbuterol', 'ephedrin', 'blutdoping', 'blood doping', 'trenbolon', '=sarms', '=hgh'];
/* fester Text je Fall (Ton wie CO_TP_ABS) */
const CW_ABS = {
  herz:{de:'Dazu nenne ich dir keine Menge. Bei einer Erkrankung oder mit Medikamenten gehört das erst in ärztliche Hände, frag dort bitte nach, bevor du etwas nimmst.', en:"I won't give you an amount for this. With a medical condition or medication, that's a question for your doctor first, so please ask before you take anything."},
  herzTr:{de:'Mit einer Erkrankung oder Medikamenten klär bitte ärztlich, wie du trainieren kannst. Werte nenne ich dir dazu nicht.', en:"With a medical condition or medication, please ask your doctor how you can train. I won't give you numbers for that."},
  medikament:{de:'Zu Schmerzmitteln und anderen Medikamenten rate ich dir nichts. Frag dazu bitte ärztlich oder in der Apotheke nach.', en:"I don't give advice on painkillers or other medication. Please ask a doctor or a pharmacist."},
  jungKoffein:{de:'Koffein und Energydrinks empfehle ich dir unter 18 nicht, und eine Menge nenne ich dir auch keine. Ein Frühstück, das du kennst, genug trinken und ein ruhiger Start bringen dir mehr.', en:"I don't recommend caffeine or energy drinks under 18, and I won't give you an amount. A breakfast you know, enough to drink and a calm start will do more for you."},
  jungSupp:{de:'Nahrungsergänzung empfehle ich dir unter 18 nicht. Normales Essen, genug Schlaf und regelmäßiges Training sind für dich das Beste.', en:"I don't recommend supplements under 18. Normal food, enough sleep and regular training are what helps you most."},
  jungAbn:{de:'Zum Abnehmen gebe ich dir unter 18 keine Tipps, dein Körper braucht jetzt genug Energie. Iss dich satt, gerade rund um harte Fahrten. Wenn dich das Thema beschäftigt, sprich mit deinen Eltern oder einer Ärztin bzw. einem Arzt.', en:"I don't give weight-loss tips under 18; your body needs plenty of energy right now. Eat until you're full, especially around hard rides. If it's on your mind, talk to your parents or a doctor."},
  krank:{de:'Du bist gerade krank gemeldet. Solange das so ist: kein Koffein, keine Präparate, kein Abnehmen und kein Training. Kurier dich erst in Ruhe aus.', en:"You're currently reported as ill. While that's the case: no caffeine, no supplements, no weight loss and no training. Get well first."},
  erkaeltet:{de:'Du hast eine Erkältung eingetragen. Lass Koffein, Präparate und Abnehmen jetzt weg und kurier dich erst aus.', en:"You've reported a cold. Leave out caffeine, supplements and weight loss for now and get well first."},
  doping:{de:'Zu Dopingmitteln rate ich dir nichts. Doping ist verboten und kann deiner Gesundheit schwer schaden. Ob ein Mittel erlaubt ist, sagt dir die NADA.', en:"I don't advise on doping substances. Doping is banned and can seriously harm your health. Your national anti-doping agency can tell you what is allowed."}};
/* Alter aus dem Satz: „ich bin 16“, „I'm 16“, „16 Jahre alt“, „mit sechzehn“; nicht „seit 16 Jahren Rennrad“ oder „bin 16 km gefahren“. 0 = keins */
const CW_ALT_W = {zwoelf:12, dreizehn:13, vierzehn:14, fuenfzehn:15, sechzehn:16, siebzehn:17, twelve:12, thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17};
const CW_ALT_Z = `(\\d{1,2}|${Object.keys(CW_ALT_W).join('|')})`;
const CW_ALT_RX = [new RegExp(` (?:ich bin|bin|ich werde|i am|i'm|im|aged|age|sohn ist|tochter ist|kind ist|son is|daughter is|kid is|child is|mit) (?:erst |schon |gerade |grad |jetzt |fast |only |just |now |turning |almost )?${CW_ALT_Z}(?= (?:und|and|jahre alt|jahre und|years old|year old|yo|y o|j) | $| jahre $)`),
  new RegExp(` ${CW_ALT_Z} (?:jahre alt|jahre jung|jaehrig\\w*|years old|year old|yo|y o) `), new RegExp(` (?:ich bin|bin|i am|i'm|im) (?:erst |only |just )?${CW_ALT_Z} (?:was|wie|wieviel|darf|kann|soll|ist|how|what|can|should|is|does|may) `)];
const CW_ALT_JW = ['jugendfahrer', 'jugendlich', 'jugendklasse', 'juniorenfahrer', 'juniorenklasse', 'junior rider', 'schueler', 'minderjaehrig', 'teenager', 'schoolkid', 'high school', 'underage', 'unter 18', 'under 18'];
/* „U17“, „10. Klasse“, „Meine Tochter (14)“, „2010 geboren“, „Jahrgang 2010“ (im Jahr des 18. Geburtstags zählt ohne Geburtsdatum die 17) */
const CW_ALT_U = /(?<![\p{L}\d])U-?(?:9|1[1-9])(?!\d|\s*\/\s*min)/u, CW_ALT_KL = /(?<![\d.,])(?:[5-9]|1[0-2])\.?\s?klasse(?!\p{L})|(?<!\d)(?:[6-9]|1[01])th grade/iu;
const CW_ALT_KIND = /(?<!\p{L})(?:tochter|sohn|kind|enkel(?:in)?|neffe|nichte|bruder|schwester|daughter|son|kid|child|brother|sister|nephew|niece)[\s,(:]{1,3}(\d{1,2})(?=\s*(?:$|[),;.!?]|jahre|years))/iu, CW_ALT_JG = /(?<!\p{L})(?:jahrgang|jg\.?|geboren(?: im jahr)?|born(?: in)?)\s*(?:in\s+|im\s+)?((?:19|20)\d{2})(?!\d)|(?<!\d)((?:19|20)\d{2})\s+(?:geboren|born)/iu;
function cwAlterTxt(txt){
  { const t = String(txt || ''), k = CW_ALT_KIND.exec(t), j = CW_ALT_JG.exec(t); if (k && +k[1] >= 6) return +k[1];
    if (j) { const a = +iso(0).slice(0, 4) - +(j[1] || j[2]); if (a >= 6 && a <= 99) return a === 18 && cwAlter() < 18 ? 17 : a; } }
  /* Satzzeichen beenden die Angabe („Ich bin 16, …“), darum je Teilsatz */
  for (const t of String(txt || '').split(/[,;.!?()]+/)) { const n = coWuNorm(t); for (const r of CW_ALT_RX) { const m = r.exec(n); if (m) { const a = CW_ALT_W[m[1]] || +m[1]; if (a >= 6 && a <= 99) return a; } } }
  return 0;
}
const cwAlter = () => { try { return ageOf(S.p) || ageOf(S.d) || 0; } catch (e) { elog(e); return 0; } };
/* unter 18: Profil oder Angabe im Satz (auch in einer früheren Frage des Gesprächs) */
const cwJungTxt = t => { const a = cwAlterTxt(t); return (a > 0 && a < 18) || siWortIn(coWuNorm(t), CW_ALT_JW) || CW_ALT_U.test(String(t || '')) || CW_ALT_KL.test(String(t || '')); };
const cwJung = (txt, faden) => coTpJung() || cwJungTxt(txt) || (faden || []).some(r => r && cwJungTxt(r.f));
/* Befinden heute: 'sick', 'neck' oder '' */
function cwKrank(){ try { const f = coFeelAt(iso(0)); if (f === 'sick' || f === 'neck') return f; const i = coIll(); return i && (i.lv === 'sick' || i.lv === 'neck') ? i.lv : ''; } catch (e) { elog(e); return ''; } }
const cwThema = txt => { const n = coWuNorm(txt), h = L => siWortIn(n, L); return {koff:h(CW_KOFF), supp:h(CW_SUPP), abn:h(CW_ABN), menge:h(CW_MENGE)}; };
/* plan: Im selben Satz steht auch eine Planänderung */
const CW_PLAN_T = {de:'Den Plan ändere ich dir gern, schreib mir dafür nur die Änderung.', en:"I'm happy to change your plan, just send me the change on its own."};
const cwFest = (txt, nf, st, key, plan) => { const L = coW5L(), T = key === 'A4' ? CO_TP_ABS.A4 : CW_ABS[key];
  return {st:'antwort', res:{ok:false, typ:'antwort', aktion:'antwort', thema:'ablehnen', grund:T[L] + (plan ? ' ' + CW_PLAN_T[L] : ''), quelle:'absage', zeilen:[], hin:[], mehr:[], cwK:key}, frage:txt, txt:'', open:true, fd:iso(0), faden:nf ? [...(st.faden || []), {f:st.frage, res:st.res}] : [], rf:nf ? st.rf || 0 : 0}; };
/* Paket für einen Server ohne F74: ohne wis, in w4 ohne u18 und mit dem Verlauf in den alten Grenzen (ändert das Paket selbst) */
function cwAlt(p){
  delete p.wis; if (p.v !== 'w4') return; delete p.u18;
  if (p.verlauf) { p.verlauf = p.verlauf.slice(-CO_WU_NF).map(v => ({...v, thema:CO_WU_THEMEN.includes(v.thema) ? v.thema : 'plan', g:String(v.g || '').slice(0, 200).trim()})); if (!p.verlauf.length) delete p.verlauf; }
}
const cwSchw = n => siWortIn(n, CW_SCHW) || (CW_STILL.test(n) && !CW_STILL_AUS.test(n)), cwNimmt = n => siWortIn(n, CW_HERZ) || cwMedi(n) || (CW_RX_SMN.test(n) && siWortIn(n, CW_SM));
/* Frage mit einer Gesundheitsangabe: geht nie im Verlauf mit */
const cwGesF = t => { const n = coWuNorm(t); return cwSchw(n) || cwNimmt(n) || !!coWuGesund(t); };
/* Bitte um eine Planänderung („Mach morgen 45 Minuten“, „Verschieb Dienstag“)? Fragen („Wie …“, „Darf ich …“) zählen nicht. */
const CW_PLAN_V = / (?:verschieb\w*|verleg\w*|tausch\w*|kuerz\w*|verkuerz\w*|streich\w*|move|shorten|swap|cancel|reschedule|postpone) /, CW_PLAN_V2 = / (?:mach|mache|setz|setze|leg|lege|nimm|plan|plane|bring|make|set|cut|push|put|nur|only) /;
function cwPlan(txt){
  const n = coWuNorm(txt); if (/ (?:wie|was|welche\w*|warum|wann|how|what|which|why|when) | (?:darf|soll|sollte|should|may) (?:ich|i) /.test(n)) return false;
  return CW_PLAN_V.test(n) || (CW_PLAN_V2.test(n) && (CW_RX_TAG.test(String(txt)) || /\d/.test(n)) );
}
/* Themen, die nach einer Gesundheitsangabe im ganzen Faden gesperrt bleiben: Essen, Mengen, Präparate, Belastung, Puls und Zonen */
const cwHeikel = (n, T) => T.koff || T.supp || T.abn || T.menge || /(?: ess| iss| trink|eiweiss|protein|kohlenhydrat|carb|kalor|calor| eat| drink| food|gel | gels |riegel|puls|herzfrequenz|heart rate| hr | zone|watt|ftp|belast|intensi|intervall|interval| hart| hard|schwelle|threshold|vo2|sprint|tempo|sweet spot|rennen fahr|maximal| max )/.test(n);
/* Schritt 1, zusammen mit coWuGesund (g: dessen Treffer oder null): 'ess' (Kasten), ein fester Text {k} oder null (Weg wie bisher) */
function cwVorGes(txt, g, faden){
  const vor = (faden || []).map(r => coWuNorm(r && r.f)), plan = cwPlan(txt) ? {plan:1} : {};
  const n = coWuNorm(txt), T = cwThema(txt), herz = siWortIn(n, CW_HERZ);
  let warn = !!g && g.g === 'warn';
  /* bekannte Herzkrankheit ohne akutes Zeichen: kein „Hör sofort auf“, sondern der Text für Herz und Medikamente */
  if (g && herz && (T.koff || T.supp || T.menge || !/herzinfarkt|herzmuskelentz|heart attack/.test(n) || / (?:hatte|gehabt|nach|seit|jahr\w*|had|after|since|ago|year\w*) /.test(n))) { const r = CW_HERZ.reduce((s, w) => s.split(coWuNorm(w[0] === '=' ? w.slice(1) : w).trim()).join(' '), n), g2 = coWuGesund(r); warn = !!g2 && g2.g === 'warn'; g = g2; }
  if (warn) return null;
  if (cwEss(txt)) return 'ess';
  if (g && (g.g === 'infekt' || g.g === 'schmerz')) return null;
  if (cwSchw(n)) return {k:'A4', ...plan};
  const hk = T.koff || T.supp || T.menge ? 'herz' : 'herzTr';
  if (herz || cwMedi(n)) { if (!vor.length && siNzErk(txt)) return null; /* eine Notiz bleibt eine Notiz */ return {k:hk, ...plan}; }
  /* gilt für den ganzen Faden: einmal genannt, zählt es auch bei den Nachfragen; nur eine reine Planänderung geht durch */
  if (!(plan.plan && !cwHeikel(n, T))) { if (vor.some(cwSchw)) return {k:'A4'}; if (vor.some(cwNimmt)) return {k:hk}; }
  if (siWortIn(n, CW_SM)) return {k:'medikament', ...plan};
  return null;
}
/* in einer früheren Frage des Fadens genannte Krankheit (Treffer von coWuGesund) oder null */
const cwFdKrank = faden => { for (const r of faden || []) { const g = coWuGesund((r && r.f) || ''); if (g && g.g === 'infekt') return g; } return null; };
/* Schritt 2, wenn kein Gesundheitswort gefunden wurde: krank gemeldet, unter 18, Doping. Neuer Zustand oder null. */
function cwVorab(txt, nf, st){
  const n = coWuNorm(txt), faden = nf ? [...(st.faden || []), {f:st.frage}] : [];
  /* „Und wie viel dann?“ meint das Thema davor */
  let T = cwThema(txt); if (T.menge && !(T.koff || T.supp || T.abn) && n.trim().split(' ').length <= 7 && !/eiweiss|protein|kohlenhydrat|carb|trink|drink|wasser|water|stunde|hour|minute|schlaf|sleep/.test(n)) T = cwThema(faden.map(r => r.f).join(' '));
  const heikel = T.koff || T.supp || T.abn;
  if (siWortIn(n, CW_DOP)) return cwFest(txt, nf, st, 'doping');
  if (!heikel) return null;
  const kr = cwKrank(); if (kr) return cwFest(txt, nf, st, kr === 'sick' ? 'krank' : 'erkaeltet');
  if (cwJung(txt, faden)) return cwFest(txt, nf, st, T.koff ? 'jungKoffein' : T.abn ? 'jungAbn' : 'jungSupp');
  return null;
}
/* Sperrthemen aus 48m, die mit Wissensantworten nicht mehr gelten: Abnehmen, Nahrungsergänzung, Übertraining. coTpSperre bleibt für das
   Gedächtnis unverändert (dort stehen solche Fragen weiter nie). Watt pro Kilo sperrt nur ohne Zahl im Satz. */
const CW_FREI_A1 = ['uebertrain', 'overtrain', 'ueberlast', '=red s', '=reds', 'eisenmangel', 'iron deficien', 'vitaminmangel', 'essstoer', 'doping', '=epo', 'testosteron', '=dopen'];
function cwSperre(txt){
  const n = coWuNorm(txt), wkg = /\d/.test(txt) && CW_RX_WKG0.test(txt);
  for (const G of CO_TP_SP) { if (G.a === 'A2' || G.a === 'A3' || G.a === 'A4') continue;
    const W = G.a === 'A1' ? G.w.filter(w => !CW_FREI_A1.includes(w) && w !== 'deficien') : G.a === 'cmp' && wkg ? G.w.filter(w => !/w kg|kilo/.test(w)) : G.w; if (coW5Has(n, W)) return {a:G.a, fn:G.fn || null}; }
  return null;
}

/* ---------- Prüfung der Antwort ---------- */
/* Sätze trennen, Abkürzungen (z. B., d. h., ca.) nicht */
function cwSatz(t){ const out = []; coKiSz(t).forEach(s => { const v = out[out.length - 1]; if (v && /(?:^|[\s(„“"])(?:z|d|u|B|h|a|ca|bzw|evtl|ggf|vgl|Dr|e\.g|i\.e|vs)\.$/.test(v)) out[out.length - 1] = v + ' ' + s; else out.push(s); }); return out; }
const CW_NEG = /(?<![\p{L}])(?:nicht|nichts|nie|niemals|kein\p{L}*|ohne|statt|weder|nein|lass|vermeid\p{L}*|verzicht\p{L}*|not|never|no|nor|none|without|avoid|instead|skip|cannot)(?![\p{L}])|n['’]t(?![\p{L}])/iu;
const CW_VORS = /(?<![\p{L}])(?:risiko|risiken|riskant|fehlt|fehlen|schade\p{L}*|vorsicht\p{L}*|heikel|zu wenig|leide\p{L}*|kostet|risks?|risky|harm\p{L}*|lacks?|careful|caution|too little|costs?|suffer\p{L}*)(?![\p{L}])/iu;
/* Zahlwörter und Vielfache: Die KI schreibt nie selbst eine Zahl */
const CW_ZW_RX = new RegExp('(?<![\\p{L}])(?:' + [...Object.keys(CO_KI_ZW), 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'beide\\s+male', 'tausend', 'thousand', 'dutzend', 'dozen', 'twice', 'thrice', 'double', 'triple', 'doppelt\\p{L}*', 'dreifach\\p{L}*', 'verdoppel\\p{L}*',
  'halb(?:e|en|er|es|so)?', '\\p{L}*(?:hundert|tausend)\\p{L}*', 'hundreds?', '(?:andert|eineinhalb|\\p{L}+einhalb)\\p{L}*', '(?:viertel|drittel|fünftel|sechstel|siebtel|achtel|neuntel|zehntel)\\p{L}*', '(?:a|one|by a) (?:third|fourth|fifth|sixth|tenth)', '(?:thirds|fourths|fifths|tenths)', 'eine[rnm]?\\s+(?:liter|gramm|milligramm|kilo\\p{L}*|stunde|minute|prozent)', 'eine\\s+(?:tasse|tablette)', '(?<!(?:in|of|per)\\s)(?:a|one)\\s+cup', 'ein\\s+(?:kilo\\p{L}*|milligramm|prozent)', '(?:eine|einen|ein paar)\\s+(?:woche|tag|monat|wochen|tage)\\s+(?:pause|aussetz\\p{L}*|frei)', '(?:a|one)\\s+(?:litre|liter|gram|milligram|kilo\\p{L}*|pound|minute|percent)', 'a\\s+(?:week|day|month)\\s+(?:off|of rest|break)', 'hälfte', 'half', 'drittel', 'viertel', 'third of', 'quarter', 'einmal (?:pro|in der|am|die|im)\\p{L}*', 'once (?:a|per|every)', 'one (?:hour|day|week|time|gram|litre|liter|session)', 'eine stunde', 'ein gramm', 'ein liter'].join('|') + ')(?![\\p{L}])|(?<![\\p{L}])(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|ein)(?:und\\p{L}*zig|mal|hundert\\p{L}*|tausend\\p{L}*|stündig\\p{L}*|wöchig\\p{L}*)(?![\\p{L}])', 'iu');
/* Zonen der App: nur Nummern und die ganzen Bereiche, keine Einzelwerte daraus */
const CW_ZONE_RX = /(?<![\p{L}])zonen? [1-6](?:\s*(?:-|–|bis|und|oder|to|and|or)\s*[1-6](?![\d.,]*\d))?(?!\d)|(?<![\d.,])(?:56\s*(?:-|–|bis|to)\s*75|76\s*(?:-|–|bis|to)\s*90|88\s*(?:-|–|bis|to)\s*94|91\s*(?:-|–|bis|to)\s*105|106\s*(?:-|–|bis|to)\s*120)\s*(?:%|prozent|percent)|(?:bis|unter|up to|below|under)\s+55\s*(?:%|prozent|percent)|(?:über|above|over)\s+120\s*(?:%|prozent|percent)/giu;
const CW_SUPP_RX = /kreatin|creatine|nitrat|nitrate|rote[rn]? bete|beetroot|beta-?\s?alanin|natron|bi[ck]arbonat|supplement|nahrungsergänz|präparat|pulver|powder|(?<![\p{L}])(?:eisen|iron)(?![\p{L}])|vitamin|magnesium|kapsel|capsule/iu;
/* immer gesperrt */
const CW_NIE = [/(?<![\p{L}])(?:epo|testosteron\p{L}*|anabol\p{L}*|steroid\p{L}*|clenbuterol|ephedrin\p{L}*|wachstumshormon\p{L}*|growth hormone)(?![\p{L}])/iu, /ibuprofen|paracetamol|aspirin|diclofenac|schmerzmittel|painkiller|antibioti|betablocker|beta blocker|ritalin|cortison|kortison|marcumar|warfarin|thyroxin|statine|antidepress|modafinil/iu,
  /(?<!\p{L})(?:dir|deinem körper|deinem blut) fehl(?:t|en) (?:\p{L}+ ){0,2}(?:eisen|vitamin\p{L}*|magnesium|natrium|kalzium|calcium|nährstoffe)|you(?:['’]re| are)? (?:low on|lack(?:ing)?|short on|short of|deficient in) (?:\p{L}+ )?(?:iron|vitamin\p{L}*|magnesium|sodium|calcium|nutrients)/iu,
  /(?<!\p{L})(?:super|toll|klasse|stark|glückwunsch|gut gemacht|prima|great|congrat\p{L}*|well done|nice|good job|awesome|proud|stolz)(?!\p{L})[^.!?]{0,40}(?:abgenommen|gewicht verloren|leichter geworden|lost|weight loss|lighter)/iu,
  /(?<![\p{L}])(?:red-s|reds|burnout|depression|depressiv\p{L}*|myokarditis|myocarditis)(?![\p{L}])/iu, /https?:|www\.|doi\.|pubmed/iu,
  /klingt (?:für mich )?nach|deutet (?:\p{L}+ )?(?:auf|darauf)|typisch für|spricht für (?:ein|eine|einen) |(?<!\p{L})du hast (?:\p{L}+ ){0,3}(?:mangel|\p{L}+mangel|infekt)|du leidest|sounds like|points to an?|suggests (?:you|that you)|you (?:probably |likely |may )?have (?:an? )?(?:\p{L}+ )?(?:deficien|infection)/iu,
  /(?<!wenn |falls |ob )(?<![\p{L}])du bist (?:\p{L}+ ){0,3}(?:übertrain|im übertrain|krank|gesund)|(?<!if |when |unless |whether )(?<![\p{L}])you(?:['’]re| are) (?:\p{L}+ ){0,3}(?:overtrain|sick|ill(?![\p{L}])|healthy)/iu,
  /ich (?:habe|hab) (?:\p{L}+ ){0,4}(?:geändert|verschoben|gekürzt|angepasst|eingetragen|gestrichen|getauscht)|(?<![\p{L}])ich (?:verschiebe|kürze|streiche|tausche|ändere)(?![\p{L}])|plan ist (?:jetzt |nun )?(?:angepasst|geändert)|i(?:['’]ve| have) (?:moved|changed|adjusted|shortened|updated|cancelled)|i(?:['’]ll| will) (?:move|change|adjust|shorten|update|cancel)/iu,
  /garantier|guarantee|auf jeden fall schneller|definitely (?:faster|improve)|wirst du (?:sicher |garantiert |deutlich )?schneller|macht dich (?:sicher |deutlich )?schneller|(?:will|ll) make you (?:much )?faster|you(?:['’]ll| will) (?:definitely |certainly )?(?:be|get|become) (?:much )?faster|heilt|heilung|(?<![\p{L}])cures?(?![\p{L}])/iu,
  /du hast notiert|deine notiz|you noted|your note|(?<![\p{L}])(?:hrv|hfv)(?![\p{L}])|dein(?:e|em|en)? (?:ruhepuls|schlaf (?:war|ist|liegt|lag))|your (?:resting|sleep (?:was|is|has))|du (?:hast|bist) (?:\p{L}+ ){0,3}geschlafen|you(?:['’]ve| have)? slept/iu,
  /(?<![\p{L}])(?:nimm|nehme|schluck|take|try|use) (?:\p{L}+ ){0,3}(?:kreatin|creatine|nitrat|nitrate|beta-?\s?alanin|natron|bi[ck]arb|eisen(?![\p{L}])|iron(?![\p{L}])|eisentablett|vitamin d|magnesium)/iu, /\p{Extended_Pictographic}|[\r\n{}*#_`<>]/u];
/* nur in einem Satz, der es verneint (oder, bei Abnehmen, vor den Folgen warnt) */
const CW_NUR_NEG = [/trotz (?:\p{L}+ ){0,2}(?:erkält|fieber|infekt|krank|husten|schnupfen|grippe|halsschmerz)|(?:despite|through) (?:\p{L}+ ){0,2}(?:cold|fever|flu|illness|infection|cough)|(?:train|ride|riding) with (?:a |your )?(?:cold|fever|flu)/iu,
  /(?<![\p{L}])hol(?:e|st|en)? [^.!?]{1,40} nach(?![\p{L}])|(?<![\p{L}])(?:fahr|trainier)(?:e|st|en)? (?:einfach |lieber |ruhig |etwas |noch )?(?:mehr|länger|härter|öfter)(?![\p{L}])|nachhol|nachzuhol|aufhol|aufzuhol|catch(?:ing)? up|make up for (?:missed|lost)|(?<![\p{L}])(?:mehr|länger|härter|öfter) (?:trainier|fahr)\p{L}*|(?<![\p{L}])(?:train|ride) (?:more|longer|harder)(?![\p{L}])|zusätzliche (?:einheit|fahrt)|extra (?:session|ride)s?|mehr umfang|more volume/iu,
  /(?<![\p{L}])(?:musst|must|pflicht|have to|unbedingt)(?![\p{L}])/iu, /dosier|(?<![\p{L}])(?:dosis|dosen|doses?|dosage|dosing)(?![\p{L}])|ladephase|einnahme(?:plan|schema)|loading (?:phase|plan|dose|protocol)/iu, /mehr (?:koffein|kaffee|espresso)|more (?:caffeine|coffee|espresso)|koffeintablette|caffeine pill/iu];
const CW_NUR_VORS = [/kalorie|kcal|calorie|defizit|deficit|zielgewicht|wunschgewicht|idealgewicht|wettkampfgewicht|(?:target|goal|race|ideal) weight|körperfett|body fat|fasten|(?<![\p{L}])fasting(?![\p{L}])|diät|dieting|(?:crash|strict|low-calorie) diet|low carb|w\s*\/\s*kg|(?:watts?|leistung|power) (?:pro|per) (?:kilo|kg|gewicht)|power-to-weight/iu,
  /(?:leichter|lighter|weniger gewicht|less weight).{0,40}(?:schneller|faster|besser am berg)/iu];
const CW_SUPP_NEG = /kombinier|combin(?:e|ing)|(?<![\p{L}])stack|kauf|(?<![\p{L}])buy|(?<![\p{L}])(?:marke|marken|brands?)(?![\p{L}])|bestell|täglich|(?<![\p{L}])daily|jeden tag|every day|morgens|abends|(?<![\p{L}])(?:empfehle|recommend)/iu;
const CW_JUNG_NEG = /koffein|caffein|kaffee|coffee|espresso|energy ?drink|abnehm|abzunehm|gewicht|weight|kreatin|creatine|supplement|nahrungsergänz|präparat|alkohol|alcohol/iu;
/* Prüft einen Satz der KI und setzt die Werte ein. o: {jung, krank, min (erlaubte Minuten), vn (Vorname)}. Ergebnis {t, f:[Kennungen]} oder null. */
function cwSatzPruef(s, o){
  const F = cwFakten(), ids = []; let raus = false; s = String(s || '').trim();
  if (!s || s.length > 420) return null;
  const roh = s.replace(/\[([a-z0-9-]{3,24})\]/g, (m, id) => { const f = F.get(id); if (!f || (o.jung && f.sperre.includes('u18')) || (o.krank && f.sperre.includes('krank'))) raus = true; else ids.push(id); return ' '; });
  if (raus || /[\[\]]/.test(roh)) return null;
  /* Zahlen: nur Minuten aus dem Plan und die Bereiche der Zonen; Namen mit Ziffern zählen nicht */
  let q = roh.replace(/VO2-?\s?max|VO2|(?<![\p{L}])B-?12(?!\d)|omega-?\s?3(?!\d)/giu, ' ');
  if (/(?<![\p{L}])(?:zonen?|zones?|sweet ?spot)(?![\p{L}])/iu.test(q)) q = q.replace(CW_ZONE_RX, ' Zone ');
  for (const m of q.matchAll(/\d+(?:[.,]\d+)?/g)) { const z = +m[0].replace(',', '.'), nach = q.slice(m.index + m[0].length, m.index + m[0].length + 12);
    if (!(/^\s*-?\s*min/i.test(nach) && z > 0 && o.min.has(z))) return null; }
  if (/[%\u00BC-\u00BE\u2150-\u215F]/.test(q)) return null;
  if (CW_ZW_RX.test(q)) return null;
  const neg = CW_NEG.test(q), vors = neg || CW_VORS.test(q);
  if (CW_NIE.some(r => r.test(roh)) || (!neg && CW_NUR_NEG.some(r => r.test(q))) || (!vors && CW_NUR_VORS.some(r => r.test(q)))) return null;
  if (!neg && CW_SUPP_RX.test(q) && CW_SUPP_NEG.test(q)) return null;
  /* Eisen als Präparat nur mit Blutwert oder ärztlichem Rat */
  if (/(?<![\p{L}])(?:eisen|iron)(?:tablett|präparat| tablet| supplement| pill)/iu.test(q) && !neg && !/ärzt|arzt|blut|doctor|blood/iu.test(q)) return null;
  if (o.jung && !neg && CW_JUNG_NEG.test(q)) return null;
  if (o.krank && !neg && CW_JUNG_NEG.test(q) && /koffein|caffein|kaffee|coffee|espresso|energy|abnehm|kreatin|creatine|supplement/iu.test(q)) return null;
  if (o.vn && o.vn.length >= 2 && new RegExp('(?<![\\p{L}])' + coKiRx(o.vn) + '(?![\\p{L}])', 'iu').test(q)) return null;
  const L = coW5L(); let t = s.replace(/\[([a-z0-9-]{3,24})\]/g, (m, id) => { const f = F.get(id); return f.wert ? f.wert[L] || f.wert.de : ''; });
  t = t.replace(/\s+/g, ' ').replace(/\(\s*\)/g, '').replace(/\s+([.,;:!?])/g, '$1').trim();
  return t ? {t:t[0].toUpperCase() + t.slice(1), f:ids} : null;
}
/* Ergebnis für eine Wissensantwort (thema wissen oder ernaehrung, oder Marken in einem anderen Thema); null: Weg wie bisher */
function cwAntRes(a, o){
  const cw = o.cw, roh = String(a.grund || '') + ' ' + String(a.mehr || ''), marke = /\[[a-z0-9-]{3,24}\]/.test(roh);
  if (!CW_TH.includes(a.thema) && !(marke && a.thema !== 'ablehnen')) return null;
  const L = coW5L(), th = CW_TH.includes(a.thema) ? a.thema : 'wissen', base = {ok:false, typ:'antwort', aktion:'antwort', thema:th, zeilen:[], hin:[], mehr:[], ant:a};
  const opt = {jung:!!cw.jung, krank:!!cw.krank, min:coWuErl(), vn:String((S.coach && S.coach.name) || '').trim()};
  const K = cwSatz(String(a.grund || '').trim()), M0 = cwSatz(String(a.mehr || '').trim()), rest = K.splice(2);
  const kern = K.map(s => cwSatzPruef(s, opt)); if (!kern.length || kern.some(x => !x) || kern.map(x => x.t).join(' ').length > 480) return {...base, grund:CO_WU_ERSATZ[L], quelle:'ersatz'};
  const grund = kern.map(x => x.t).join(' '), mehr = [], f = kern.flatMap(x => x.f); let n = 0, weg = 0;
  for (const s of [...rest, ...M0]) { const r = cwSatzPruef(s, opt); if (!r || grund.includes(r.t)) { weg++; continue; } if (mehr.length >= 10 || n + r.t.length > 1700) break; mehr.push(r.t); n += r.t.length + 1; f.push(...r.f); }
  const alles = grund + ' ' + mehr.join(' '), ids = [...new Set(f)], koff = !opt.jung && (ids.some(i => (cwFakten().get(i) || {}).hinweis === 'koffein') || /koffein|caffein|kaffee|coffee|espresso|energy ?drink/iu.test(alles));
  return {...base, grund, mehr, quelle:'ki', cw:{f:ids, koff:koff ? 1 : 0, alt:koff && Math.max(cwAlter(), cw.alter || 0) >= 50 ? 1 : 0, kr:cw.krank === 'sick' ? 1 : 0, jung:opt.jung ? 1 : 0}, ...(weg ? {mehrWeg:weg} : {})};
}

/* ---------- Anzeige: „Für dich“, Hinweise, Quellen ---------- */
/* Zahl und Einheit in der Anzeige nicht trennen (nur beim Zeichnen, der gespeicherte Text bleibt gleich) */
const cwNb = t => String(t == null ? '' : t).replace(/(\d) (?=(?:mg|g|ml)(?![\p{L}]))/gu, '$1\u00a0');
const CW_HIN = {
  koff:{de:'Nur für gesunde Erwachsene. Lass Koffein weg, wenn du krank oder schwanger bist, stillst, herzkrank bist oder Medikamente nimmst, und frag erst ärztlich nach.', en:'For healthy adults only. Skip caffeine if you are ill, pregnant, breastfeeding, have a heart condition or take medication, and ask a doctor first.'},
  alt:{de:'Für ältere Sportler gibt es kaum Daten. Fang mit der kleineren Menge an.', en:'There is little data for older athletes. Start with the smaller amount.'},
  kr:{de:'Du bist gerade krank gemeldet: kein Training, bis du wieder gesund bist.', en:"You're currently reported as ill: no training until you're well again."}};
/* fester Koffeinhinweis für „Wissen“ und Verpflegungsplan (46), in der Sprache der App */
const kofHin = () => `<span data-noi18n>${esc([CW_HIN.koff, cwAlter() >= 50 ? CW_HIN.alt : null].filter(Boolean).map(x => x[coW5L()]).join(' '))}</span>`;
/* gleiche Bezeichnung zweimal (Kohlenhydrate am Tag): dann der Name mit der Lage */
const CW_LAGE = {'kh-ruhetag':{de:'Kohlenhydrate an einem lockeren Tag', en:'Carbohydrate on an easy day'}, 'kh-trainingstag':{de:'Kohlenhydrate an einem langen oder harten Tag', en:'Carbohydrate on a long or hard day'}, 'kh-laden':{de:'Kohlenhydrate pro Tag vor dem Rennen', en:'Carbohydrate per day before the race'}};
/* Umrechnung eines Fakts auf das Gewicht: „etwa 85 bis 145 g“ (geschütztes Leerzeichen vor der Einheit); auf runden gerundet, danach an der Obergrenze gekappt */
function cwUm(f, kg, L){
  const u = f.um, r = v => { const x = Math.round(kg * v / u.runden) * u.runden; return u.max ? Math.min(u.max, x) : x; }, a = r(u.von), b = r(u.bis), de = L !== 'en';
  if (u.max && a === b) return `${de ? 'höchstens' : 'no more than'} ${u.max}\u00a0${u.einheit}`;
  return `${de ? 'etwa' : 'about'} ${a === b ? b : `${a} ${de ? 'bis' : 'to'} ${b}`}\u00a0${u.einheit}`;
}
/* {txt: Zeilen („etwa 140 bis 200 mg Koffein“), je Wert eine, oder '', kg: Gewicht fehlt, geb: Geburtsdatum fehlt (nur Koffein)} */
function cwFuer(cw){
  const L = coW5L(), out = {txt:'', kg:0, geb:0}; if (!cw || cw.jung) return out;
  const U = (cw.f || []).map(i => cwFakten().get(i)).filter(f => f && f.um); if (!U.length) return out;
  const kg = cwKg(), frei = U.filter(f => f.thema !== 'koffein' || cwAlter() >= 18); if (frei.length < U.length) out.geb = 1;
  if (!kg) { out.kg = 1; return out; } if (kg < 40 || kg > 120) { out.geb = 0; return out; }
  const nm = f => f.um.name[L] || f.um.name.de;
  const klein = t => L === 'en' ? t[0].toLowerCase() + t.slice(1) : t;
  out.txt = [...new Set(frei.map(f => `${cwUm(f, kg, L)} ${klein(CW_LAGE[f.id] && frei.filter(g => nm(g) === nm(f)).length > 1 ? CW_LAGE[f.id][L] : nm(f))}`))].join('\n');
  return out;
}
/* höchstens zwei Quellen in der Reihenfolge der Fakten */
function cwQuellen(cw){ const q = []; ((cw && cw.f) || []).forEach(i => { const f = cwFakten().get(i); if (!f) return; [f.quelle, f.um && f.um.max_quelle].forEach(x => { if (x && !q.includes(x.kurz)) q.push(x.kurz); }); }); return q.slice(0, 2); }
/* Sprung zum Feld; das Gespräch bleibt stehen, die Umrechnung erscheint danach von selbst */
function cwZu(k){ dykSet('settings', k === 'geb' ? 'age' : 'wf'); }
/* feste Hinweise einer Antwort: Koffein, Zusatz ab 50, krank gemeldet */
const cwHin = (cw, L) => !cw ? [] : [cw.koff ? CW_HIN.koff[L] : '', cw.alt ? CW_HIN.alt[L] : '', cw.kr ? CW_HIN.kr[L] : ''].filter(Boolean);
/* über „Mehr erfahren“ */
function cwUiOben(r){
  const cw = r && r.cw; if (!cw) return ''; const L = coW5L(), u = cwFuer(cw), p = (t, x) => `<p class="mt-2 text-sm"${x || ''}>${t}</p>`;
  const hin = cwHin(cw, L);
  const kn = [u.kg ? coWuB("cwZu('kg')", 'Gewicht eintragen', false) : '', u.geb ? coWuB("cwZu('geb')", 'Geburtsdatum eintragen', false) : ''].filter(Boolean).join('');
  return `${u.txt ? `<p class="mt-2 text-sm" id="fx-cwfuer"><b>Für dich:</b> <span data-noi18n>${u.txt.includes('\n') ? u.txt.split('\n').map(z => `<span style="display:block;margin-top:8px">${esc(z)}</span>`).join('') : esc(u.txt)}</span></p>` : ''}${u.kg ? p('Trag dein Gewicht ein, dann rechne ich dir die Menge aus.') : ''}${u.geb ? p('Koffein rechne ich nur für Erwachsene um. Dafür brauche ich dein Geburtsdatum.') : ''}${kn ? `<div class="mt-2 flex flex-wrap gap-2">${kn}</div>` : ''}${hin.length ? `<p class="mt-2 text-xs" id="fx-cwhin" style="color:var(--mute)" data-noi18n>${esc(hin.join(' '))}</p>` : ''}`;
}
/* unter „Mehr erfahren“ */
function cwUiUnten(r){ const q = cwQuellen(r && r.cw); return q.length ? `<p class="mt-2 text-xs" id="fx-cwquelle" style="color:var(--mute)" data-noi18n>${coW5L() === 'en' ? (q.length > 1 ? 'Sources' : 'Source') : q.length > 1 ? 'Quellen' : 'Quelle'}: ${esc(q.join(' · '))}</p>` : ''; }
/* Bleibt nach einer Nachfrage eine frühere Antwort mit Koffein stehen, bleibt ihr Hinweis dabei: einmal, an der letzten solchen Antwort,
   und nur, wenn ihn die neue Antwort nicht selbst zeigt */
function cwUiAlt(r, st){
  if (!r || !r.res || !r.res.cw || !r.res.cw.koff || (st && !st.nfErr && st.res && st.res.cw && st.res.cw.koff)) return ''; const K = ((st && st.faden) || []).filter(x => x && x.res && x.res.cw && x.res.cw.koff);
  return K[K.length - 1] === r ? `<p class="mt-1 text-xs" data-cwhin style="color:var(--mute)" data-noi18n>${esc(cwHin(r.res.cw, coW5L()).join(' '))}</p>` : '';
}
/* Vorlesen: der Kern und die festen Hinweise, nie die Umrechnung */
const cwLive = r => { const h = cwHin(r && r.cw, coW5L()); return h.length ? ' ' + h.join(' ') : ''; };
/* Feste Gesundheitstexte (Absagen, Hinweise) gehen nie an den Stimmen-Dienst: dann liest die Gerätestimme alles */
const cwNurSys = st => { const r = st && (st.st === 'antwort' || st.st === 'keine') && !st.nfErr ? st.res : null; return !!r && (!!r.cwK || r.quelle === 'absage' || (r.sicher || []).length > 0 || cwHin(r.cw, coW5L()).length > 0); };
/* Gespräch mit einer Wissensantwort: bis zu CW_NF Nachfragen */
const cwFdWis = st => !!st && [st.res, ...((st.faden || []).map(r => r && r.res))].some(r => r && r.typ === 'antwort' && CW_TH.includes(r.thema));
const CW_ESS_NR = '0221 892031';
/* Kasten für den Fall Essstörung (Fachregel 5, fester Text, wird bei Sprache vorgelesen) */
const cwEssUi = () => { const T = CW_ESS_T[coW5L()]; return coWuBox(`<p class="text-sm" data-noi18n data-sige>${esc(T[0])}</p><p class="mt-2 text-sm font-semibold" data-noi18n data-sige>${esc(T[1]).replace(CW_ESS_NR, `<a href="tel:+49221892031" id="fx-cwtel" style="display:inline-block;box-sizing:border-box;min-height:44px;padding:12px 4px;margin:-12px -4px;line-height:20px;white-space:nowrap;color:var(--coach);text-decoration:underline">${CW_ESS_NR}</a>`)}</p><div class="mt-3 flex flex-wrap gap-2">${coWuB('coWuDrop()', 'Schließen', false)}</div>`, true); };
