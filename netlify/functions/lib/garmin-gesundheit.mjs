/* F55: Gesundheitswerte für den Garmin-Vermittler (Aktion health in ../garmin.mjs). Reine Logik: Adressen, Prüfung des
   Zeitraums, Stückelung, Verdichten. Kein Netz, kein Schlüssel, keine node:-Importe, deshalb im Browser testbar
   (tests/garmin-gesundheit.test.js). Felder und Grenzen: claude/garmin-gesundheit-datenvertrag.md.
   Zurück gehen nur Datum und Zahlen je Tag: keine IDs, Notizen, Einzelmesswerte oder Garmin-Bewertungen. */
export const GG_MAX_TAGE = 92, GG_PARALLEL = 4;
const TAG = 864e5;
export const ggDatumOk = s => { if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const t = Date.parse(s + 'T12:00:00Z'); return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === s; };
export const ggPlus = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * TAG).toISOString().slice(0, 10);
export const ggTage = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / TAG) + 1;
/* Höchstens GG_MAX_TAGE, nicht rückwärts, nicht in der Zukunft (ein Tag Luft für Zeitzonen vor UTC), höchstens gut ein Jahr zurück */
export function ggZeitraumOk(von, bis, jetzt){
  if (!ggDatumOk(von) || !ggDatumOk(bis) || von > bis || ggTage(von, bis) > GG_MAX_TAGE) return false;
  const heute = new Date(jetzt).toISOString().slice(0, 10);
  return bis <= ggPlus(heute, 1) && von >= ggPlus(heute, -400);
}
/* Zeitraum lückenlos und ohne Überschneidung in Stücke zu höchstens n Tagen teilen */
export function ggStuecke(von, bis, n){ const L = []; for (let a = von; a <= bis; a = ggPlus(a, n)) { const e = ggPlus(a, n - 1); L.push([a, e < bis ? e : bis]); } return L; }

/* Adressen je Teil. ohneGrenze (VO2max, Gewicht): Garmin nennt keine Grenze; lehnt es den Zeitraum mit 400 ab, geht es in Stücken zu
   28 Tagen weiter. HFV geht von vornherein in Stücken zu 28 Tagen. */
const ADR = {
  tage:(a, b) => `/usersummary-service/v2/dailysummaries?startDate=${a}&endDate=${b}`,
  schlaf:(a, b) => `/sleep-service/sleep/dailySleepSummariesByDate?startDate=${a}&endDate=${b}`,
  hfv:(a, b) => `/hrv-service/hrv/daily/${a}/${b}`,
  vo2:(a, b) => `/metrics-service/metrics/maxmet/daily/${a}/${b}`,
  gewicht:(a, b) => `/weight-service/weight/range/${a}/${b}?includeAll=false`,
  alter:(a, b) => `/fitnessage-service/fitnessage/v2/${b}`,
  /* F57: Einzeltag (nur heute und gestern): Body Battery beim Aufwachen, Laden im Schlaf, echter Ruhepuls; Body-Battery-Bericht (31 Tage) für die Kurve */
  tag:(a, b) => `/usersummary-service/usersummary/daily?calendarDate=${b}`,
  kurve:(a, b) => `/wellness-service/wellness/bodyBattery/reports/daily?startDate=${a}&endDate=${b}`
};
/* F57: Schlafwert und Schlafbedarf erst nach einem echten Abruf mit Schlafdaten: Schlüssel des Gesamtwerts in sleepScores und Einheit von
   sleepNeed.actual sind in Garmins Beschreibung nicht belegt. null = nicht lesen (nicht raten). */
export const GG_SS_KEY = null, GG_SB_MIN = false;
export function ggPlan(von, bis){
  const ein = (teil, a, b, ohneGrenze) => ({teil, a, b, weg:ADR[teil](a, b), ohneGrenze:!!ohneGrenze});
  return [ein('tage', von, bis), ...ggStuecke(von, bis, 31).map(([a, b]) => ein('schlaf', a, b)), ...ggStuecke(von, bis, 28).map(([a, b]) => ein('hfv', a, b)),
    ein('vo2', von, bis, true), ein('gewicht', von, bis, true), ein('alter', von, ggPlus(bis, -1)),
    ein('tag', bis, bis), ein('tag', ggPlus(bis, -1), ggPlus(bis, -1)), ein('kurve', ggPlus(bis, -1), bis)];
}

const zahl = v => { const n = typeof v === 'number' ? v : typeof v === 'string' && /^\s*-?\d{1,15}(\.\d+)?\s*$/.test(v) ? Number(v) : NaN; return isFinite(n) ? Math.round(n * 100) / 100 : null; };
const minu = v => { const n = zahl(v); return n == null ? null : Math.round(n / 6e4); };
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
/* Eintrag mit Datum und nur den gefüllten Zahlen; ohne gültiges Datum oder ohne Zahl: null */
const satz = (d, w) => { if (typeof d === 'string') d = d.slice(0, 10); if (!ggDatumOk(d)) return null; const o = {d}; let n = 0; for (const k of Object.keys(w)) if (w[k] != null) { o[k] = w[k]; n++; } return n ? o : null; };
/* Schlafende: Millisekunden (Zahl oder Text) oder ISO-Text, sonst nichts */
const ende = v => { const t = typeof v === 'number' && isFinite(v) ? String(Math.round(v)) : typeof v === 'string' ? v.trim() : ''; return /^\d{13}$/.test(t) || /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})?$/.test(t) ? t : null; };
class GgForm extends Error {}
const liste = v => { if (v == null) return []; if (!Array.isArray(v)) throw new GgForm('format'); return v.map(obj); };
const rumpf = v => { if (v == null) return {}; if (typeof v !== 'object' || Array.isArray(v)) throw new GgForm('format'); return v; };
/* Antworten von Garmin auf die nötigen Felder verdichten. Leere Antwort (204, null) ist kein Fehler, ein fremder Aufbau schon. */
export const ggDicht = {
  tage:v => liste(rumpf(v).data).map(t => { const h = obj(t.heartRate), b = obj(t.bodyBattery), rh = zahl(h.restingValue), mn = zahl(h.minValue);
    /* rm: Ruhepuls gleich Tagesminimum, Herkunft unklar (Garmin setzt ohne echten Ruhepuls das Minimum ein) */
    const s = obj(t.stress), im = obj(t.intensityMinutes);
    /* F57: Stressdauer je Stufe in Minuten, geladen/entladen, Intensitätsminuten (je Tag; das Wochenziel nicht) */
    return satz(t.calendarDate, {rh, rm:rh != null && rh === mn ? 1 : null, st:zahl(s.avgLevel), bx:zahl(b.maxValue), bn:zahl(b.minValue), re:zahl(obj(t.respiration).avgValue), ox:zahl(obj(t.pulseOx).avgValue), sp:zahl(obj(obj(t.movement).steps).value),
      bc:zahl(b.chargedValue), bd:zahl(b.drainedValue), xr:minu(s.restDurationInMillis), xl:minu(s.lowStressDurationInMillis), xm:minu(s.mediumStressDurationInMillis), xh:minu(s.highStressDurationInMillis),
      xa:minu(s.activityDurationInMillis), xu:minu(s.uncategorizedDurationInMillis), im:zahl(im.moderate), iv:zahl(im.vigorous)}); }).filter(Boolean),
  schlaf:v => liste(v).map(t => { const sl = zahl(t.sleepTimeSeconds); if (sl == null) return null;
    const sc = GG_SS_KEY ? obj(obj(t.sleepScores)[GG_SS_KEY]) : {}, ss = sc.qualifierKey === 'INVALID' ? null : zahl(sc.value);
    /* F57: Schlafphasen in Sekunden, Aufwachen; Schlafwert und Schlafbedarf nur mit belegtem Schlüssel bzw. Einheit */
    const o = satz(t.calendarDate, {s:sl, pt:zahl(t.deepSleepSeconds), pl:zahl(t.lightSleepSeconds), pr:zahl(t.remSleepSeconds), pw:zahl(t.awakeSleepSeconds), aw:zahl(t.awakeCount), ss, sb:GG_SB_MIN ? zahl(obj(t.sleepNeed).actual) : null}), e = ende(t.sleepEndTimestampLocal); if (o && e) o.e = e; return o; }).filter(Boolean),
  hfv:v => liste(rumpf(v).hrvSummaries).map(t => satz(t.calendarDate, {v:zahl(t.lastNightAvg)})).filter(Boolean),
  vo2:v => liste(v).map(t => { const c = obj(t.cycling), g = zahl(c.vo2MaxPreciseValue); return satz(c.calendarDate, {v:g != null ? g : zahl(c.vo2MaxValue)}); }).filter(Boolean),
  gewicht:v => liste(rumpf(v).dailyWeightSummaries).map(t => satz(t.summaryDate, {v:zahl(obj(t.latestWeight).weight)})).filter(Boolean),
  alter:v => { const a = zahl(rumpf(v).fitnessAge); return a == null ? [] : [{v:a}]; },
  /* F57: Einzeltag; Datum aus der Antwort, sonst der abgefragte Tag. rr = restingHeartRate, rn = minHeartRate derselben Antwort (zum Vergleich: gleich dem Minimum heißt Herkunft unklar) */
  tag:(v, d) => { const t = rumpf(v), o = satz(ggDatumOk(String(t.calendarDate || '').slice(0, 10)) ? t.calendarDate : d, {bw:zahl(t.bodyBatteryAtWakeTime), bs:zahl(t.bodyBatteryDuringSleep), rr:zahl(t.restingHeartRate), rn:zahl(t.minHeartRate)}); return o ? [o] : []; },
  /* F57: Body-Battery-Kurve als [Zeit in ms, Wert]; Spalten nur über die mitgelieferte Spaltenliste, ohne sie nichts.
     Nur die letzten 24 Std. vor dem jüngsten Punkt, höchstens ein Punkt je 15 Min. */
  kurve:v => {
    const P = [];
    liste(v).forEach(t => { const D = Array.isArray(t.bodyBatteryValueDescriptorDTOList) ? t.bodyBatteryValueDescriptorDTOList : [], ix = k => { const x = D.find(q => q && q.bodyBatteryValueDescriptorKey === k); return x && Number.isInteger(x.bodyBatteryValueDescriptorIndex) ? x.bodyBatteryValueDescriptorIndex : -1; };
      const it = ix('timestamp'), il = ix('bodyBatteryLevel'); if (it < 0 || il < 0 || !Array.isArray(t.bodyBatteryValuesArray)) return;
      t.bodyBatteryValuesArray.forEach(r => { if (!Array.isArray(r)) return; const ms = r[it], lv = r[il]; if (typeof ms === 'number' && ms > 1e12 && ms < 1e13 && typeof lv === 'number' && lv >= 0 && lv <= 100) P.push([Math.round(ms), Math.round(lv)]); }); });
    if (!P.length) return []; P.sort((a, b) => a[0] - b[0]); const ab = P[P.length - 1][0] - 864e5, out = []; let last = -Infinity;
    P.forEach(q => { if (q[0] >= ab && q[0] - last >= 9e5) { out.push(q); last = q[0]; } }); return out;
  }
};

/* Alle Teile abrufen, höchstens GG_PARALLEL gleichzeitig. hole(weg) → {status, body} (body: gelesenes JSON oder null) oder Fehler
   mit code ('timeout', 'garmin', 'format'). Ergebnis {tage, schlaf, hfv, vo2, gewicht, alter, fehlt:[Teil], code}; code nur, wenn
   nichts gelang: 'auth', 'rate', 'timeout' oder 'garmin'. Ein einzelnes 401 oder 403 kennzeichnet nur diesen Teil als fehlend;
   erst wenn nichts gelingt und drei verschiedene Teile 401 melden, bricht der Abruf als Anmeldefehler ab (das Token ist dann ungültig). */
export async function ggAbruf(hole, von, bis, parallel){
  const offen = ggPlan(von, bis), out = {tage:[], schlaf:[], hfv:[], vo2:[], gewicht:[], alter:[], tag:[], kurve:[]}, fehlt = new Set(), codes = [];
  let gut = 0, auth = false; const t401 = new Set();
  const eins = async q => {
    try {
      const r = await hole(q.weg);
      if (r.status === 401) { fehlt.add(q.teil); codes.push('auth'); t401.add(q.teil); if (t401.size >= 3 && !gut) auth = true; return; }
      if (r.status === 400 && q.ohneGrenze && ggTage(q.a, q.b) > 28) { ggStuecke(q.a, q.b, 28).forEach(([a, b]) => offen.push({teil:q.teil, a, b, weg:ADR[q.teil](a, b)})); return; }
      if (r.status < 200 || r.status > 299) { fehlt.add(q.teil); codes.push(r.status === 403 ? 'auth' : r.status === 429 ? 'rate' : 'garmin'); return; }
      out[q.teil].push(...ggDicht[q.teil](r.status === 204 ? null : r.body, q.b)); gut++;
    } catch (e) { fehlt.add(q.teil); codes.push(e && e.code === 'timeout' ? 'timeout' : 'garmin'); }
  };
  /* Wellen aus Läufern; nachgeschobene Stücke nimmt ein Läufer auf oder die nächste Welle */
  const lauf = async () => { while (offen.length && !auth) await eins(offen.shift()); };
  while (offen.length && !auth) await Promise.all(Array.from({length:parallel || GG_PARALLEL}, lauf));
  if (auth && !gut) return {code:'auth'};
  const res = {von, bis, ...out, fehlt:[...fehlt]};
  if (!gut) res.code = ['rate', 'timeout', 'garmin'].find(c => codes.includes(c)) || 'auth';
  return res;
}
