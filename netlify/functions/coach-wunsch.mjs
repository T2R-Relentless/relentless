/* /api/coach-wunsch: Wunsch als Satz → eine Plan-Aktion von der KI (F41, claude/f41-fachregeln.md).
   POST mit Kopfzeilen x-coach-team (Team-Code) und x-coach-geraet (zufällige Geräte-Kennung), Körper: Paket w1.
   Antwort: {aktion, tag, nach, minuten, thema, grund} oder ein Fehlercode ohne Inhalte. Logik in lib/coach-wunsch.mjs.
   Umgebung wie /api/coach: ANTHROPIC_API_KEY, COACH_TEAM_CODE, optional COACH_BUDGET_TOKENS (gemeinsames Monatsbudget,
   Standard 4,75 Mio. Einheiten = 19 $).
   Keine console-Ausgaben, kein Fehler verlässt die Funktion unbehandelt, nichts wird gespeichert außer dem Token-Zähler. */
import {kiWuAnfrage} from './lib/coach-wunsch.mjs';
import {gmEnv, gmErr} from './lib/gemeinsam.mjs';
import {kiSpeicher} from './lib/speicher.mjs';

export default async (req, context) => {
  try {
    const env = {team:gmEnv('COACH_TEAM_CODE'), key:gmEnv('ANTHROPIC_API_KEY'), budget:gmEnv('COACH_BUDGET_TOKENS')};
    return await kiWuAnfrage(req, context, {store:kiSpeicher(), env});
  } catch (e) { return gmErr(500, 'server'); }
};
export const config = {path:'/api/coach-wunsch'};
