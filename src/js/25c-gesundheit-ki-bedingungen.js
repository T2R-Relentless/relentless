/* ---------- F55, Teil 3: Nachtwerte für den KI-Coach (Präfix hgKi) und Hinweis zu Garmins Bedingungen (Präfix gmBed) ----------
   KI: eigene Zustimmung S.hgKi = {at, v:1}, Standard keine. Nur damit, mit Zustimmung zu den Nachtwerten (S.hgOk) und mit Pro-Code
   bekommt der tägliche Spruch (Paket v3, 48f) das Feld nacht = {stufe, auffaellig:[…]} aus festen Wörtern, nie Zahlen. „Frag den Coach“
   bekommt nichts. Nichts geht mit, wenn die Stufe aus dem Befinden kommt (müde, platt, krank gewesen), bei Krankheit oder Schmerzen,
   am Eventtag, ohne Einschätzung, in der Automatik (hgOhne) und nach Widerruf (hgWeg löscht S.hgKi). Der Server prüft das Feld gegen
   dieselben Wörter (lib/coach.mjs, KI_NACHT_STUFE, KI_NACHT_WERT).
   Bedingungen: S.gmBed = {at, v:1} hält fest, dass der Hinweis zu Garmins Bedingungen bestätigt ist. Ohne Bestätigung verbindet die
   App nicht und holt weder Fahrten noch Gesundheitswerte; wer schon verbunden ist, sieht den Hinweis einmal auf „Heute“ und in den
   Garmin-Einstellungen. Trennen löscht die Bestätigung. Sie steht im Zustand und damit in der Sicherungsdatei. */
const HG_KI_STUFE = {bereit:'Bereit', ruhig:'Eher ruhig', erholung:'Erholung zuerst'}, HG_KI_WERT = {sl:'Schlaf', hv:'HFV', rh:'Ruhepuls'};
const HG_KI_G = ['ok', 'schlafLeicht', 'hfvLeicht', 'fitWert', 'wert', 'mehrere']; /* nur Stufen, die allein aus den Nachtwerten kommen */
const hgKiOk = () => { try { return hgOk() && coKiOn() && !coDaU16() && !!(S.hgKi && typeof S.hgKi === 'object' && S.hgKi.v === 1); } catch (e) { elog(e); return false; } };
function hgKiSet(v){ if (v && hgOk() && !coDaU16()) S.hgKi = {at:Date.now(), v:1}; else delete S.hgKi; save(); render(); }
/* Feld nacht für das Spruch-Paket oder null */
function hgKiWort(){
  try { if (!hgKiOk()) return null; const r = hgHeute(); if (!r || !r.ausw || !HG_KI_STUFE[r.st] || !HG_KI_G.includes(r.g)) return null;
    return {stufe:HG_KI_STUFE[r.st], auffaellig:HG_KERN.filter(k => r.auf.includes(k)).map(k => HG_KI_WERT[k])}; } catch (e) { elog(e); return null; }
}
/* Schalter: auf der Seite „Gesundheitsdaten“ und in der Pro-Karte der Coach-Einstellungen. Nur mit Zustimmung zu den Nachtwerten und Pro-Code. */
function hgKiSchalter(id){
  try { if (!hgOk() || !coKiOn() || coDaU16()) return '';
    return `<div class="mt-3" id="${esc(id || 'fx-hgki')}"><label class="flex items-center gap-3 text-sm font-semibold" style="min-height:44px"><input class="hgKiOk" type="checkbox" style="width:22px;height:22px;flex:none" ${hgKiOk() ? 'checked' : ''} onchange="hgKiSet(this.checked)"> Einschätzung aus Gesundheitsdaten an den KI-Coach geben</label>
      <p class="mt-1 text-xs" style="color:var(--mute)">Dann bekommt der tägliche Spruch deines Coachs die Einschätzung als Wort (Bereit, Eher ruhig oder Erholung zuerst) und welche der drei Werte auffällig sind. Nie Zahlen. „Frag den Coach“ bekommt davon nichts. Netlify und Anthropic verarbeiten das in den USA. Ohne Haken bleibt alles im Gerät.</p></div>`; } catch (e) { elog(e); return ''; }
}

/* ---------- Hinweis zu Garmins Bedingungen ---------- */
const gmBedOk = () => !!(S.gmBed && typeof S.gmBed === 'object' && S.gmBed.v === 1);
/* still: ohne Neuaufbau (das Schlüsselfeld daneben behält seinen Inhalt), nur die Knöpfe freigeben */
function gmBedSet(v, still){
  if (v) S.gmBed = {at:Date.now(), v:1}; else delete S.gmBed; save();
  if (still) { try { document.querySelectorAll('[data-gmbed]').forEach(b => { b.disabled = !v || gmBusy; }); } catch (e) { elog(e); } return; }
  if (v) { try { gmAuto(true); hgAuto(500); } catch (e) { elog(e); } } render();
}
const GM_BED_T = '<p class="mt-1 text-sm">Garmin sieht den persönlichen API-Schlüssel nur für eigene Anwendungen zum eigenen Gebrauch vor. Garmin kann den Schlüssel sperren. Das gilt auch, wenn die App damit nur deine Fahrten holt.</p><p class="mt-1 text-sm">Lies Garmins Bedingungen zum Schlüssel, bevor du ihn hier verwendest: <a class="underline" target="_blank" rel="noopener" href="https://connect.garmin.com/app/settings/personalApiToken">connect.garmin.com → Einstellungen → Persönlicher API-Schlüssel</a>. Ob du ihn mit dieser App nutzt, entscheidest du.</p>';
/* Vor dem Verbinden: Hinweis mit Haken; der Knopf „Verbinden“ (data-gmbed) bleibt bis dahin gesperrt */
function gmBedBox(){
  return `<div class="gmbed mt-3 p-3" id="fx-gmbed"><p class="text-sm font-semibold">Hinweis zu Garmins Bedingungen</p>${GM_BED_T}
    <label class="mt-2 flex items-center gap-3 text-sm font-semibold" style="min-height:44px"><input class="gmBedC" type="checkbox" style="width:22px;height:22px;flex:none" ${gmBedOk() ? 'checked' : ''} onchange="gmBedSet(this.checked, true)"> Gelesen, ich möchte Garmin mit dieser App nutzen</label></div>`;
}
/* Schon verbunden, Hinweis noch nicht bestätigt: einmalige Karte. Bis zur Bestätigung ruht der Abgleich. */
function gmBedOffen(){ try { return !!gmMode() && !gmBedOk(); } catch (e) { elog(e); return false; } }
/* Kurzfassung für „Heute“; der ganze Hinweis mit dem Verweis auf Garmins Bedingungen steht in den Einstellungen */
const GM_BED_KURZ = '<p class="mt-1 text-sm">Garmin sieht den persönlichen API-Schlüssel nur für eigene Anwendungen zum eigenen Gebrauch vor und kann ihn sperren. <button class="underline" style="min-height:44px;background:none;border:0;padding:0;color:inherit" onclick="gmBedMehr()">Ganzen Hinweis in den Einstellungen lesen</button></p>';
function gmBedMehr(){ navGo('more'); goPg('settings'); goPg('set-gm'); dykFocus(null, '#fx-gmbedk'); }
function gmBedTrennen(){ gmWipeAsk = true; navGo('more'); goPg('settings'); goPg('set-gm'); dykFocus(null, '[role=alertdialog]'); }
function gmBedKarte(inSet){
  if (!gmBedOffen()) return '';
  return `<${inSet ? 'div' : 'section'} class="${inSet ? 'gmbed mt-3 p-3' : 'panel gmbed p-4'}" id="fx-gmbedk" tabindex="-1" role="group" aria-label="Hinweis zu Garmins Bedingungen"><p class="font-semibold">Hinweis zu Garmins Bedingungen</p>${inSet ? GM_BED_T : GM_BED_KURZ}
    <p class="mt-1 text-sm">Bis du das bestätigst, holt die App keine Fahrten und keine Werte aus Garmin.</p>
    <div class="mt-3 flex flex-wrap gap-2"><button class="btn lbl !w-auto !py-2" style="min-height:44px" onclick="gmBedSet(true)">Verstanden, weiter abgleichen</button>${inSet ? '' : '<button class="ghost lbl !py-2" style="min-height:44px" onclick="gmBedTrennen()">Verbindung trennen</button>'}</div></${inSet ? 'div' : 'section'}>`;
}
