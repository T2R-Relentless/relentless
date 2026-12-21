/* /api/sprache/text und /api/sprache/stimme: Spracheingabe und Vorlesen (F65). Logik in lib/sprache.mjs.
   POST mit Kopfzeilen x-coach-team (Pro-Code) und x-coach-geraet (zufällige Geräte-Kennung).
   Umgebung: GROQ_API_KEY (Umschrift), GOOGLE_TTS_API_KEY (Stimme), COACH_TEAM_CODE, optional SPRACHE_BUDGET_CENT
   (Monatsbudget in Cent, Standard 500). Die Aufnahme liegt nur im Arbeitsspeicher und wird nie gespeichert.
   Keine console-Ausgaben, kein Fehler verlässt die Funktion unbehandelt, gespeichert wird nur der Monatszähler in Cent. */
import {spAnfrage} from './lib/sprache.mjs';
import {gmEnv, gmErr} from './lib/gemeinsam.mjs';
import {kiSpeicher} from './lib/speicher.mjs';

export default async (req, context) => {
  try {
    const env = {team:gmEnv('COACH_TEAM_CODE'), groq:gmEnv('GROQ_API_KEY'), google:gmEnv('GOOGLE_TTS_API_KEY'), budget:gmEnv('SPRACHE_BUDGET_CENT')};
    return await spAnfrage(req, context, {store:kiSpeicher(), env});
  } catch (e) { return gmErr(500, 'server'); }
};
export const config = {path:['/api/sprache/text', '/api/sprache/stimme']};
