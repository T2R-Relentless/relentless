/* /api/coach: Spruch des Coachs von der KI (Teil 18c, claude/coach-ki-regeln.md, claude/coach-konzept-technik.md §3–§4).
   POST mit Kopfzeilen x-coach-team (Team-Code) und x-coach-geraet (zufällige Geräte-Kennung), Körper: Paket v3.
   Antwort: {spruch} oder ein Fehlercode ohne Inhalte. Logik in lib/coach.mjs.
   Umgebung: ANTHROPIC_API_KEY, COACH_TEAM_CODE, optional COACH_BUDGET_TOKENS (Standard 3 Mio. Tokens je Monat, etwa 18 $, gemeinsam mit /api/coach-wunsch).
   Keine console-Ausgaben, kein Fehler verlässt die Funktion unbehandelt, nichts wird gespeichert außer dem Token-Zähler. */
import {kiAnfrage} from './lib/coach.mjs';
import {gmEnv, gmErr} from './lib/gemeinsam.mjs';
import {kiSpeicher} from './lib/speicher.mjs';

export default async (req, context) => {
  try {
    const env = {team:gmEnv('COACH_TEAM_CODE'), key:gmEnv('ANTHROPIC_API_KEY'), budget:gmEnv('COACH_BUDGET_TOKENS')};
    return await kiAnfrage(req, context, {store:kiSpeicher(), env});
  } catch (e) { return gmErr(500, 'server'); }
};
export const config = {path:'/api/coach'};
