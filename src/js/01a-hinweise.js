/* ---------- Hinweise: Info-Knopf (aufklappbar) und Sternchen-Fußnote ----------
   infoK(titel, text, o): kleiner Info-Knopf auf <details>-Basis. Der Inhalt bleibt im DOM, die Tippfläche ist 44 pt hoch.
     o.id = id des <details>, o.sid = id der <summary>, o.cls = weitere Klassen, o.open = offen ausgeben.
   fnStern(text): kleine Fußnote am Kartenende, fnMark() setzt das Sternchen an Bezugswort, Feldnamen oder Überschrift.
     Jede Fußnote mit Stern braucht eine Marke davor und umgekehrt (tests/hints.test.js).
   fnKlein(text): dieselbe kleine Zeile ohne Stern, wenn es keinen eindeutigen Bezug gibt. */
function infoK(titel, text, o){
  o = o || {};
  return `<details class="infok${o.cls ? ' ' + o.cls : ''}"${o.id ? ` id="${o.id}"` : ''}${o.open ? ' open' : ''}><summary${o.sid ? ` id="${o.sid}"` : ''}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg><span>${titel || 'Mehr dazu'}</span></summary><div class="infok-b">${text}</div></details>`;
}
function fnMark(){ return '<span class="fnm" aria-hidden="true">*</span>'; }
function fnKlein(text, cls){ return text ? `<p class="fnst${cls ? ' ' + cls : ''}">${text}</p>` : ''; }
function fnStern(text, cls){ return text ? `<p class="fnst${cls ? ' ' + cls : ''}"><span class="fnm" aria-hidden="true">*</span> <span>${text}</span></p>` : ''; }
