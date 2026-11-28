/* /api/push: Morgen-Push des Coachs an- und abmelden (Teil 18d, claude/coach-konzept-technik.md §3–§5).
   GET liefert den öffentlichen VAPID-Schlüssel. POST mit Kopfzeilen x-coach-team (Team-Code) und x-coach-geraet
   (zufällige Geräte-Kennung) und einer der Aktionen an, aktualisieren, ab, test. Logik in lib/push.mjs.
   Keine console-Ausgaben, kein Fehler verlässt die Funktion unbehandelt, Antworten ohne Inhalte. */
import {puAnfrage} from './lib/push.mjs';
import {gmEnv, gmErr} from './lib/gemeinsam.mjs';
import {puSpeicher} from './lib/speicher.mjs';

export default async (req, context) => {
  try {
    const env = {team:gmEnv('COACH_TEAM_CODE'), pub:gmEnv('VAPID_PUBLIC_KEY'), priv:gmEnv('VAPID_PRIVATE_KEY'), subject:gmEnv('VAPID_SUBJECT')};
    return await puAnfrage(req, context, {store:puSpeicher(), env});
  } catch (e) { return gmErr(500, 'server'); }
};
export const config = {path:'/api/push'};
