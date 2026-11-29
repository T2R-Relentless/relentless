/* ---------- F36: Impressum und Datenschutz ----------
   Erreichbar (wenn RL_LEGAL_ON) unter Mehr → Extras, unter Einstellungen → Datenschutz, aus der Statistik-Abfrage und vor der Planerstellung
   (Fußzeile der Planung). Als Fenster, damit es auch ohne Plan geht. Platzhalter sind gelb markiert und müssen vor der
   Veröffentlichung ersetzt werden; der Text ist ein Entwurf und juristisch zu prüfen.
   F37: Vorerst ausgeblendet (Entscheidung der Nutzerin bzw. des Nutzers). RL_LEGAL_ON = true schaltet alle Zugänge wieder ein:
   Mehr → Extras, Einstellungen → Datenschutz, Statistik-Abfrage, Fußzeile der Planung, Hinweis „priv“. */
const RL_LEGAL_ON = false;
let lglShow = null;
function lglOpen(k){ if (!RL_LEGAL_ON) return; if (!lglShow) { try { track('rechtliches-geoeffnet'); } catch (e) { elog(e); } } lglShow = k === 'ds' ? 'ds' : 'imp'; render(); }
function lglClose(){ lglShow = null; render(); }
const lglPh = t => `<mark style="background:#fff1a8;color:#5a4300;padding:0 3px;font-weight:600">[Platzhalter: ${t}]</mark>`;
const lglH = t => `<h4 class="hd mt-4 text-lg font-semibold">${t}</h4>`;
const lglP = t => `<p class="mt-1 text-sm" style="line-height:1.5">${t}</p>`;
function lglImp(){
  return lglH('Angaben nach § 5 Digitale-Dienste-Gesetz')
    + lglP('Jannik Lieb' + ' für Teamrelentlessriders (kein eingetragener Verein)')
    + lglP('Bergstraße 58<br>70771 Leinfelden-Echterdingen')
    + lglH('Kontakt') + lglP('E-Mail: jannik.lieb@googlemail.com')
    + lglH('Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV') + lglP('Jannik Lieb' + ', Bergstraße 58, 70771 Leinfelden-Echterdingen')
    + lglH('Hinweis zu den Trainingsplänen') + lglP('Die App erstellt Trainingsvorschläge automatisch. Sie ersetzen keine ärztliche Untersuchung und keine persönliche Trainingsberatung.');
}
function lglDs(){
  return lglH('1. Verantwortlich')
    + lglP('Jannik Lieb' + ' für Teamrelentlessriders, Bergstraße 58, 70771 Leinfelden-Echterdingen, E-Mail: jannik.lieb@googlemail.com' + '. Einen Datenschutzbeauftragten gibt es nicht.')
    + lglH('2. Grundsatz: Deine Daten bleiben im Gerät')
    + lglP('Die App hat kein Konto. Deine Pläne, Fahrten und Werte liegen im Speicher deines Browsers auf diesem Gerät (Local Storage und IndexedDB). Das ist nötig, damit die App funktioniert. Sicherungsdateien speicherst du selbst, sie gehen nirgendwohin. Daten verlassen das Gerät nur in den Fällen, die in den Abschnitten 3 bis 9 stehen. Die Abschnitte 4 bis 9 gelten nur, wenn du die jeweilige Funktion einschaltest oder, bei 7 und 8, den Team-Code einträgst.')
    + lglH('3. Bereitstellung der App (Netlify)')
    + lglP('Die App wird von Netlify, Inc. (USA) ausgeliefert. Beim Aufruf verarbeitet Netlify technisch notwendige Daten wie IP-Adresse, Zeitpunkt, aufgerufene Adresse und Browsertyp, um die Seite auszuliefern und vor Missbrauch zu schützen. Dazu gehört auch die regelmäßige Abfrage, ob es eine neue Version gibt. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO, unser Interesse an einem sicheren Betrieb. Für die Übermittlung in die USA gilt ' + lglPh('EU-US Data Privacy Framework bzw. Standardvertragsklauseln') + '. Speicherdauer bei Netlify: ' + lglPh('laut Netlify bzw. Tarif') + '.')
    + lglH('4. Anonyme Statistik (GoatCounter), nur mit Zustimmung')
    + lglP('Nur wenn du zustimmst, meldet die App einzelne Ereignisse wie „App geöffnet“ oder „Plan erstellt“ an GoatCounter (' + lglPh('Anbieter und Sitz') + '). Übertragen werden der Name des Ereignisses und die Bildschirmgröße, keine Trainingsdaten, keine Cookies. GoatCounter sieht dabei deine IP-Adresse und den Browsertyp. Ohne Zustimmung baut die App keine Verbindung zu GoatCounter auf. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG). Du kannst sie jederzeit unter Einstellungen → Datenschutz widerrufen. Speicherdauer: ' + lglPh('laut GoatCounter') + '.')
    + lglH('5. Wetter (Open-Meteo), nur wenn du es einschaltest')
    + lglP('Schaltest du unter Einstellungen das Wetter ein, schickt die App den eingegebenen Ort bzw. die Koordinaten an Open-Meteo (' + lglPh('Anbieter und Sitz') + '), um die Vorhersage zu holen. Dabei sieht Open-Meteo deine IP-Adresse. Den Standort deines Geräts fragt die App nur, wenn du darauf tippst. Rechtsgrundlage ist ' + lglPh('Art. 6 Abs. 1 lit. b bzw. f DSGVO') + '.')
    + lglH('6. Garmin Connect, nur wenn du es verbindest')
    + lglP('Deinen persönlichen Garmin-Schlüssel speichert die App nur auf diesem Gerät. Bei jedem Abruf schickt sie ihn verschlüsselt an den Vermittler dieser App (eine Funktion bei Netlify unter /api/garmin). Der Vermittler holt damit bei Garmin (' + lglPh('Garmin-Gesellschaft und Sitz') + ') deine Aktivitätsliste und die Originaldateien und gibt sie direkt an dein Gerät weiter. Er speichert weder Schlüssel noch Fahrten und schreibt sie in kein Protokoll. Nur ein kurzlebiges Zugangstoken von Garmin hält er bis zu seinem Ablauf im Arbeitsspeicher, zusammen mit einem Prüfwert des Schlüssels, nicht mit dem Schlüssel selbst. Für die Begrenzung zu vieler Abrufe zählt er kurz die Aufrufe je IP-Adresse.')
    + lglP('Die Fahrten enthalten Puls und Strecke. Puls kann ein Gesundheitsdatum sein. Rechtsgrundlage ist ' + lglPh('Art. 6 Abs. 1 lit. a bzw. b und Art. 9 Abs. 2 lit. a DSGVO') + '. Unter Einstellungen → Garmin Connect trennst du die Verbindung und löschst den Schlüssel. Widerrufe ihn zusätzlich bei Garmin.')
    + lglH('7. Spruch von der KI (Anthropic), nur mit Team-Code')
    + lglP('Trägst du unter Einstellungen → Persönlicher Coach den Team-Code deines Teams ein und ist der Coach an, schreibt eine KI (Claude von Anthropic, PBC, USA) den Spruch am Ende deines täglichen Berichts. Dafür schickt die App in der Regel höchstens zweimal am Tag ein kleines Paket an den Vermittler dieser App (eine Funktion bei Netlify unter /api/coach), der es an Anthropic weitergibt. Das Paket enthält: Sprache, Ton, Wochentag, ob Trainings- oder Ruhetag ist, Name und Art der heutigen Einheit, die Lage für den Spruch (zum Beispiel Ruhetag oder Wetter), dein gewähltes Anrede-Wort, bei passender Lage die Zahl der erledigten Einheiten der letzten sieben Tage oder den Tag seit dem Start mit der App, das Wetter als ein Wort, einen Merker, ob der Spruch zurückhaltend sein soll, den Spruch aus den festen Bausteinen als Vorlage und bis zu sieben frühere Sprüche.')
    + lglP('Nicht im Paket stehen: dein Name, Form und Fitness, Befinden, Morgenwerte, Gewicht, Alter, Geschlecht, Leistungswerte, Ort, Datum, der Name deines Events, dein Plan und deine Fahrten. Hast du Krankheit, Schmerzen oder eine Verletzung eingetragen, sendet die App nichts. Der Merker für einen zurückhaltenden Spruch kann unter anderem gesetzt sein, wenn die letzten Tage belastend waren. Er sagt nicht, warum.')
    + lglP('Zusätzlich verarbeitet der Vermittler deine IP-Adresse, den Team-Code und eine zufällige Geräte-Kennung, um Missbrauch und zu viele Abrufe zu verhindern. Er speichert weder das Paket noch den Spruch und schreibt sie in kein Protokoll. Dauerhaft speichert er nur einen Monatszähler der verbrauchten Rechenmenge ohne Bezug zu dir. Anthropic nutzt die Anfragen nach eigenen Angaben nicht zum Training seiner Modelle und speichert sie für ' + lglPh('Frist laut Anthropic') + ', um Missbrauch zu erkennen. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Du widerrufst sie, indem du den Team-Code löschst oder den Coach ausschaltest. Für die Übermittlung in die USA gilt ' + lglPh('EU-US Data Privacy Framework bzw. Standardvertragsklauseln') + '.')
    + lglH('8. Frag den Coach (Anthropic), nur mit Team-Code')
    + lglP('Mit eingetragenem Team-Code und eingeschaltetem Coach geht ein Satz, den du im Feld „Frag den Coach“ auf Heute absendest, über den Vermittler dieser App (eine Funktion bei Netlify unter /api/coach-wunsch) an die KI (Claude von Anthropic, PBC, USA). Die KI beantwortet die Frage oder schlägt eine Änderung am Plan vor. Die App prüft jede Antwort, und den Plan ändert erst dein Tipp auf „Übernehmen“. Höchstens dreimal am Tag schickt die App dafür ein Paket mit: Sprache, heutiger Wochentag, dein Satz (höchstens 140 Zeichen; dein Vorname und die Namen deiner Events werden vorher entfernt) und für jeden Tag dieser und der nächsten Woche Art, Minuten und Titel der Einheit sowie ob der Tag erledigt oder gesperrt ist.')
    + lglP('Nicht im Paket stehen: Datum, dein Name, Form und Fitness, Befinden, Morgenwerte und andere Gesundheitsangaben, Gewicht, Alter, Leistungswerte, Ort und deine Fahrten. Nennt dein Satz Schmerzen, Krankheit, Beschwerden oder ein anderes Gesundheitsthema, sendet die App nichts. Übungsfolgen bei Verspannung oder Steifheit stellt die App selbst zusammen, dafür verlässt nichts das Gerät.')
    + lglP('Für Kennung, Team-Code, IP-Adresse, Speicherung und Speicherdauer gilt dasselbe wie beim Spruch von der KI (Abschnitt 7): Der Vermittler speichert weder deinen Satz noch die Antwort und schreibt sie in kein Protokoll, dauerhaft nur den gemeinsamen Monatszähler ohne Bezug zu dir. Im Gerät bleiben nur die Zahl der Fragen des Tages und die Tage übernommener Vorschläge (höchstens 14 Tage), bei Übungsfolgen Datum und Körperbereich (höchstens 14 Tage). Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Du widerrufst sie, indem du den Team-Code löschst oder den Coach ausschaltest.')
    + lglH('9. Morgen-Benachrichtigung, nur wenn du sie einschaltest')
    + lglP('Schaltest du unter Einstellungen → Persönlicher Coach die Morgen-Benachrichtigung ein, speichert der Server dieser App (Netlify, USA) einen Eintrag für dein Gerät: die Push-Adresse deines Browsers mit den zugehörigen Schlüsseln, die gewünschte Stunde, deine Zeitzone, die Sprache und für die nächsten sieben Tage je einen kurzen Satz zur geplanten Einheit, zum Beispiel „Heute 90 Minuten locker, dein Bericht wartet“. Der Eintrag liegt unter einem Prüfwert einer zufälligen Geräte-Kennung. Name, Befinden und weitere Trainingsdaten speichert der Server nicht.')
    + lglP('Zugestellt wird die Benachrichtigung über den Push-Dienst deines Browsers bzw. Betriebssystems, je nach Gerät Apple, Google oder Mozilla, teils in den USA. Der Inhalt ist auf dem Weg dorthin verschlüsselt. Öffnest du die App sieben Tage nicht, kommt keine Benachrichtigung mehr. Nach 30 Tagen löscht der Server den Eintrag. Schaltest du die Benachrichtigung aus oder setzt du die App zurück, wird er gelöscht, sobald dein Gerät online ist. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG).')
    + lglH('10. Speicherdauer')
    + lglP('Daten im Gerät bleiben, bis du sie löschst: unter Einstellungen → Gefahrenzone mit „Alles zurücksetzen“ oder über die Browserdaten. Zur Speicherdauer bei Netlify, GoatCounter, Anthropic und für die Morgen-Benachrichtigung siehe oben.')
    + lglH('11. Deine Rechte')
    + lglP('Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21). Eine Einwilligung kannst du jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3). Deine Trainingsdaten liegen im Gerät, du kannst sie in der App selbst einsehen, sichern und löschen.')
    + lglH('12. Beschwerderecht')
    + lglP('Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO), zum Beispiel beim Landesbeauftragten für den Datenschutz und die Informationsfreiheit Baden-Württemberg, Lautenschlagerstraße 20, 70173 Stuttgart.')
    + lglP('Stand: ' + lglPh('Datum'));
}
function lglModal(){
  if (!RL_LEGAL_ON || !lglShow) return '';
  const ds = lglShow === 'ds';
  return `<div class="exov" onclick="if(event.target===this)lglClose()" role="dialog" aria-modal="true" aria-labelledby="lglH"><div class="exbox" style="max-width:560px" data-nogl>
    <div class="flex items-center gap-2"><h3 id="lglH" class="hd min-w-0 flex-1 text-2xl font-semibold">Impressum und Datenschutz</h3><button style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;background:none;border:0;color:var(--mute)" aria-label="Schließen" onclick="lglClose()">${icX()}</button></div>
    <div class="mt-2 flex flex-wrap gap-2">${chip('Impressum', !ds, "lglOpen('imp')")}${chip('Datenschutz', ds, "lglOpen('ds')")}</div>
    <p class="mt-3 p-2 text-xs" style="background:var(--tint);border:1px solid var(--line)">Entwurf: Gelb markierte Platzhalter werden vor der Veröffentlichung ersetzt, der Text wird rechtlich geprüft.</p>
    ${ds ? lglDs() : lglImp()}
    <button class="ghost mt-5 w-full" style="min-height:44px" onclick="lglClose()">Schließen</button></div></div>`;
}
/* Kleiner Verweis unter der Planung (auch vor dem ersten Plan) */
const lglLink = () => !RL_LEGAL_ON ? '' : `<p class="mt-2 text-center text-xs"><button class="underline" style="background:none;border:0;color:var(--mute);min-height:44px;padding:0 8px" onclick="lglOpen('imp')">Impressum und Datenschutz</button></p>`;
