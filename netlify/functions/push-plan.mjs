/* Stündlicher Lauf des Morgen-Push (Teil 18d). Netlify führt ihn zur vollen Stunde (UTC) aus, nur auf der
   veröffentlichten Seite. Er ruft keine KI auf, sondern verschickt nur den gespeicherten Satz des Tages
   (sonst „Guten Morgen, dein Bericht wartet.“). F59: Ist die Karte „Deine Fahrt“ noch ungesehen, schickt die App für diesen Tag
   den festen Satz „Deine Auswertung wartet.“ (COPU_TXT.fahrt in src/js/48e-coach-push.js) als Teaser mit, nie Fahrdaten; der Server kennt den Satz nicht gesondert. Auswahl, Fristen und Löschen: lib/push.mjs (puAuswahl, puLauf).
   Keine console-Ausgaben, alle Fehler abgefangen, Antwort nur mit Zählern. */
import {puLauf} from './lib/push.mjs';
import {wpSend} from './lib/webpush.mjs';
import {gmEnv, gmJson} from './lib/gemeinsam.mjs';
import {puSpeicher} from './lib/speicher.mjs';

export default async () => {
  try {
    const vapid = {publicKey:gmEnv('VAPID_PUBLIC_KEY'), privateKey:gmEnv('VAPID_PRIVATE_KEY'), subject:gmEnv('VAPID_SUBJECT')};
    if (!vapid.publicKey || !vapid.privateKey || !vapid.subject) return gmJson(200, {ok:false, error:'config'});
    const z = await puLauf({store:puSpeicher(), send:(s, p) => wpSend(s, p, vapid), frist:20e3});
    return gmJson(200, {ok:true, ...z});
  } catch (e) { return gmJson(200, {ok:false, error:'server'}); }
};
export const config = {schedule:'0 * * * *'};
