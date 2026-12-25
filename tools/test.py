#!/usr/bin/env python3
"""Führt die Browser-Tests (tests/index.html) ohne Klicken und ohne Node aus: startet tests/serve.py und Chrome ohne
Fenster, wartet auf runAll() und gibt das Ergebnis aus. Gleiche Optionen und Ausgabe wie tools/test.mjs (das die CI nutzt).

    python3 tools/test.py               alle Tests
    python3 tools/test.py --nur=plan    nur Tests, deren Datei oder Name passt (wie ?nur= auf der Testseite)
    python3 tools/test.py --neu         Vergleichsstände neu schreiben (danach git diff tests/snapshots prüfen)
    python3 tools/test.py --skript=x.js eigenes Skript auf der Testseite statt der Tests, z. B. für Bildschirmfotos:
                                        const a = await boot(); a.page('logbuch'); return await shot(a, 'f34-logbuch');
                                        (Helfer aus tests/lib/harness.js; der Rückgabewert wird ausgegeben)

    python3 tools/test.py --finger      nur der Lauf mit echtem Finger (Ziehen und Wischen, F70/F83) und das Zurück des Browsers (F83)

Der Finger-Lauf gehört zum Lauf aller Tests (ohne --nur, --neu, --skript). Nur hier, nicht in tools/test.mjs: Bricht der Browser das
Ziehen auf dem Telefon ab, weil er scrollt (pointercancel), zeigen das künstliche Zeigerereignisse in tests/ nicht.

Rückgabewert: 0 bestanden, 1 Test oder Skript fehlgeschlagen, 2 Lauf abgebrochen.
Ohne Abhängigkeiten: Python ab 3.7 und Google Chrome oder Chromium (gesucht unter $CHROME, im macOS-Programmordner, im Pfad).
Beendet nur die selbst gestarteten Prozesse. Zeitzone wie in der CI Europe/Berlin, außer TZ ist gesetzt.
"""
import base64
import concurrent.futures
import json
import os
import shutil
import signal
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Zeitgrenzen in Sekunden wie tools/test.mjs: gefilterter Lauf 28 Min., alle Tests 60 Min., --skript ohne Grenze
GRENZE_NUR = 28 * 60
GRENZE_ALLE = 60 * 60


class Abbruch(Exception):
    pass


def chrome_pfad():
    for p in (os.environ.get('CHROME'), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
              '/Applications/Chromium.app/Contents/MacOS/Chromium'):
        if p and os.path.exists(p):
            return p
    for n in ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'):
        p = shutil.which(n)
        if p:
            return p
    raise Abbruch('Chrome nicht gefunden. Pfad über die Umgebungsvariable CHROME angeben.')


def freier_port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


def warte(fn, was, sek=30):
    ende = time.time() + sek
    while time.time() < ende:
        try:
            v = fn()
            if v:
                return v
        except (OSError, ValueError):
            pass
        time.sleep(.2)
    raise Abbruch('Zeitüberschreitung: ' + was)


def hole(url):
    with urllib.request.urlopen(url, timeout=5) as r:
        return r.read()


class Chrome:
    """Sehr kleiner WebSocket-Client für das DevTools-Protokoll: ein Befehl, dann auf genau diese Antwort warten."""

    def __init__(self, ws_url):
        u = urllib.parse.urlsplit(ws_url)
        self.s = socket.create_connection((u.hostname, u.port), timeout=120)
        schluessel = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall((f'GET {u.path} HTTP/1.1\r\nHost: {u.netloc}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                        f'Sec-WebSocket-Key: {schluessel}\r\nSec-WebSocket-Version: 13\r\n\r\n').encode())
        self.f = self.s.makefile('rb')
        if b' 101 ' not in self.f.readline():
            raise Abbruch('Chrome nimmt die Verbindung nicht an')
        while self.f.readline() not in (b'\r\n', b''):
            pass
        self.id, self.fehler = 0, []

    def _lies(self, n):
        b = self.f.read(n)
        if len(b) < n:
            raise Abbruch('Verbindung zu Chrome abgebrochen')
        return b

    def _rahmen(self, op, d):
        k, n = os.urandom(4), len(d)
        kopf = bytes([0x80 | op]) + (bytes([0x80 | n]) if n < 126 else bytes([0xFE]) + struct.pack('>H', n) if n < 65536
                                     else bytes([0xFF]) + struct.pack('>Q', n))
        self.s.sendall(kopf + k + bytes(c ^ k[i % 4] for i, c in enumerate(d)))

    def _empfang(self):
        teile = b''
        while True:
            a, b = self._lies(2)
            n = b & 127
            if n == 126:
                n = struct.unpack('>H', self._lies(2))[0]
            elif n == 127:
                n = struct.unpack('>Q', self._lies(8))[0]
            d, op = self._lies(n), a & 15
            if op == 9:
                self._rahmen(10, d)
            elif op == 8:
                raise Abbruch('Chrome hat die Verbindung geschlossen')
            elif op != 10:
                teile += d
                if a & 128:
                    return json.loads(teile.decode('utf-8'))

    def befehl(self, methode, **params):
        self.id += 1
        self._rahmen(1, json.dumps({'id': self.id, 'method': methode, 'params': params}).encode())
        while True:
            m = self._empfang()
            if m.get('method') == 'Runtime.exceptionThrown':
                d = m['params'].get('exceptionDetails', {})
                self.fehler.append((d.get('exception') or {}).get('description') or d.get('text') or '?')
            if m.get('id') == self.id:
                if 'error' in m:
                    raise Abbruch(f"{methode}: {m['error'].get('message')}")
                return m['result']

    def wert(self, ausdruck):
        r = self.befehl('Runtime.evaluate', expression=ausdruck, returnByValue=True)
        if 'exceptionDetails' in r:
            d = r['exceptionDetails']
            raise Abbruch((d.get('exception') or {}).get('description') or d.get('text'))
        return r['result'].get('value')

    def ergebnis(self, versprechen, sek):
        """Ergebnis eines Promise abfragen statt darauf zu warten (das Warten über awaitPromise bleibt sonst hängen). sek=None: ohne Grenze."""
        self.wert("window.__tp = null; Promise.resolve(%s).then(x => { window.__tp = {v: JSON.stringify(x ?? null)}; }, "
                  "e => { window.__tp = {f: String(e && (e.stack || e.message) || e)}; }); 1" % versprechen)
        ende = time.time() + sek if sek else None
        while ende is None or time.time() < ende:
            r = self.wert('window.__tp && JSON.stringify(window.__tp)')
            if r:
                return json.loads(r)
            time.sleep(.5)
        raise Abbruch(f'läuft länger als {sek // 60} Minuten, zuletzt: '
                      + str(self.wert("((document.querySelector('#list') || {}).lastChild || {}).textContent")))


def finger(c, basis):
    """Echte Berührungen (DevTools) in der App unter Test: Tageszeile halten und ziehen, wischen, Randwisch zurück (F83). Liefert [(Name, Fehler oder '')]."""
    c.befehl('Page.navigate', url=basis)
    warte(lambda: c.wert("typeof boot === 'function' && document.readyState === 'complete'"), 'Testseite lädt')
    c.befehl('Emulation.setDeviceMetricsOverride', width=390, height=844, deviceScaleFactor=1, mobile=True)
    c.befehl('Emulation.setTouchEmulationEnabled', enabled=True, maxTouchPoints=5)

    def beruehre(typ, *p):
        c.befehl('Input.dispatchTouchEvent', type=typ, touchPoints=[{'x': p[0], 'y': p[1]}] if p else [])

    def app(tage, woche=1):
        r = c.ergebnis("(async () => { const a = window.fA = await wtApp(%s); a.$('goWeek(%d)'); const s = a.f.parentNode; "
                       "s.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:844px;z-index:9999;opacity:1;visibility:visible;overflow:hidden'; "
                       "a.f.style.cssText = 'width:390px;height:844px;border:0'; await a.tick(300); })()" % (json.dumps(tage), woche), 60)
        if 'f' in r:
            raise Abbruch(r['f'])

    def zeile(i):
        return c.wert("(() => { const r = wtZ(fA)[%d].getBoundingClientRect(), f = fA.f.getBoundingClientRect(); return [f.left + r.left + 120, f.top + r.top + r.height / 2]; })()" % i)

    def zweiter(i, j):
        """Zeile i zu Zeile j ziehen, dann einen zweiten Finger aufsetzen und beide abheben"""
        (x, y), (_, z) = zeile(i), zeile(j)
        beruehre('touchStart', x, y)
        time.sleep(.6)
        for k in range(1, 9):
            beruehre('touchMove', x, y + (z - y) * k / 8)
            time.sleep(.02)
        an = c.wert("fA.$('mvZiehAn')")
        c.befehl('Input.dispatchTouchEvent', type='touchStart', touchPoints=[{'x': x, 'y': z, 'id': 0}, {'x': 60, 'y': 700, 'id': 1}])
        time.sleep(.1)
        beruehre('touchEnd')
        time.sleep(.6)
        return an

    def zieh(i, j):
        (x, y), (_, z) = zeile(i), zeile(j)
        beruehre('touchStart', x, y)
        time.sleep(.6)
        for k in range(1, 15):
            beruehre('touchMove', x, y + (z - y) * k / 14)
            time.sleep(.02)
        beruehre('touchEnd')
        time.sleep(.6)

    def stand():
        return c.wert("[fA.$('viewPlan.map(x => x.m)'), !!fA.$('mvAsk'), fA.w.scrollY > 0, fA.w.__errs.length]")
    W, aus = ['R', 'R', 'B60', 'R', 'L240', 'R', 'R'], []

    def pruef(name, ist, soll):
        aus.append((name, '' if ist == soll else f'erwartet {soll}, erhalten {ist}'))
    app(W)
    zieh(2, 4)
    pruef('Ziehen auf einen belegten Tag tauscht, die Seite scrollt nicht', stand(), [[0, 0, 240, 0, 60, 0, 0], False, False, 0])
    app(W)
    zieh(4, 3)
    pruef('Ziehen auf einen freien Tag verschiebt', stand(), [[0, 0, 60, 240, 0, 0, 0], False, False, 0])
    app(W)
    an = zweiter(2, 4)
    pruef('Zweiter Finger bricht das Ziehen ab, ohne zu tauschen', [an, c.wert("fA.$('mvZiehAn')"), stand()[:2]], [True, False, [[0, 0, 60, 0, 240, 0, 0], False]])
    app(W, 2)
    m = c.wert("fA.$('viewPlan.map(x => x.m)')")
    i, j = [k for k, v in enumerate(m) if v][0], [k for k, v in enumerate(m) if not v][-1]
    zieh(i, j)
    c.wert("fA.$('mvAsk') && fA.w.mvDo(false), 1")
    soll = list(m)
    soll[i], soll[j] = 0, m[i]
    pruef('Ziehen in der nächsten Woche', stand()[0], soll)
    app(W)
    x, y = zeile(4)
    beruehre('touchStart', x, y)
    for k in range(1, 16):
        beruehre('touchMove', x, y - 16 * k)
        time.sleep(.016)
    beruehre('touchEnd')
    time.sleep(.5)
    pruef('Wischen über die Zeilen scrollt und verschiebt nichts', stand(), [[0, 0, 60, 0, 240, 0, 0], False, True, 0])

    # F83: Wischen vom linken Rand geht einen Schritt zurück (nur installierte iPhone-App, hier mit zwBoot(true) eingeschaltet)
    app(W)
    c.wert("fA.w.document.documentElement.classList.add('sa-wrap'), fA.$('zwBoot(true)'), 1")

    def hin(js, y=0):
        """Ausgangslage per Aufruf herstellen, dann die Seite auf Scrollstand y"""
        c.wert('fA.$(%s), 1' % json.dumps("if (S.step) cancelEdit(); mvAsk = null; exOpen = null; wnShow = null; cheerShow = null; goalOpen = null; navGo(null); nvEnde(); " + js + "; nvEnde()"))
        time.sleep(.2)
        c.wert("fA.w.document.getElementById('sc').scrollTop = %d, 1" % y)
        time.sleep(.1)

    def wisch(x, y, x2, y2, n=10, pause=.016, halt=0, zweit=False, mitte=None):
        """Berührung von (x, y) nach (x2, y2); liefert, ob vor dem Loslassen das Zeichen am Rand stand"""
        beruehre('touchStart', x, y)
        time.sleep(halt)
        for k in range(1, n + 1):
            beruehre('touchMove', x + (x2 - x) * k / n, y + (y2 - y) * k / n)
            time.sleep(pause)
            if mitte and k == n // 2:
                c.wert(mitte)
            if zweit and k == n // 2:
                c.befehl('Input.dispatchTouchEvent', type='touchStart', touchPoints=[{'x': x + (x2 - x) * k / n, 'y': y, 'id': 0}, {'x': 300, 'y': 600, 'id': 1}])
                break
        ind = c.wert("!!fA.w.document.querySelector('.zw-ind')")
        beruehre('touchEnd')
        time.sleep(.45)
        return ind

    def ort():
        """Seite, Schritte im Verlauf, Zeichen noch da, Fehler"""
        return c.wert("[fA.$('pg'), fA.$('NV.length'), !!fA.w.document.querySelector('.zw-ind'), fA.w.__errs.length]")
    U = "navGo('state'); nvEnde(); goPg('sperf')"
    zurueck, bleibt = ['state', 0, False, 0], ['sperf', 1, False, 0]
    for name, weg, soll in [
            ('langer Wisch geht einen Schritt zurück', dict(x=6, y=300, x2=126, y2=300), zurueck),
            ('Start bei 28 px zählt noch', dict(x=28, y=300, x2=140, y2=300), zurueck),
            ('Start bei 34 px zählt nicht', dict(x=34, y=300, x2=160, y2=300), bleibt),
            ('kurz und schnell geht zurück', dict(x=6, y=300, x2=66, y2=300, n=3, pause=0), zurueck),
            ('kurz und langsam bleibt', dict(x=6, y=300, x2=56, y2=300, n=20, pause=.03), bleibt),
            ('langer Wisch über 1,2 s bleibt', dict(x=6, y=300, x2=126, y2=300, n=30, pause=.05), bleibt),
            ('schräg mit 45 Grad bleibt', dict(x=6, y=300, x2=126, y2=420), bleibt),
            ('zweiter Finger bricht ab', dict(x=6, y=300, x2=140, y2=300, zweit=True), bleibt),
            ('render() während der Geste stört nicht', dict(x=6, y=300, x2=126, y2=300, mitte='fA.w.render(), 1'), zurueck)]:
        hin(U, 100)
        wisch(**weg)
        pruef('Randwisch: ' + name, ort(), soll)
    hin(U)
    wisch(6, 600, 30, 250)
    pruef('Randwisch: senkrechter Bogen scrollt die Seite', [ort(), c.wert("fA.w.document.getElementById('sc').scrollTop > 100")], [bleibt, True])
    hin("navGo('state')")
    ind = wisch(6, 300, 140, 300)
    pruef('Randwisch: Hauptseite ohne Verlauf bleibt', [ind, ort()], [False, zurueck])
    hin(U + '; nvEnde(); edit()')
    ind = wisch(6, 300, 140, 300)
    pruef('Randwisch: in der Planung passiert nichts', [ind, c.wert("fA.$('S.step') > 0")], [False, True])
    hin(U + "; openEx(Object.keys(EXI)[0])")
    ind = wisch(6, 300, 140, 300)
    pruef('Randwisch: bei offenem Fenster passiert nichts', [c.wert("fA.$('wnBusy()')"), ind, ort()], [True, False, bleibt])
    # Diagramm bis an den Rand gezogen: dort gehört die Berührung der Grafik
    hin(U)
    c.wert("(() => { const d = fA.w.document, e = d.createElement('div'); e.className = 'pchart'; e.id = 'zwT'; e.style.cssText = 'position:fixed;left:0;top:250px;width:200px;height:100px;z-index:50'; d.body.appendChild(e); return 1; })()")
    ind = wisch(6, 300, 140, 300)
    pruef('Randwisch: Start im Diagramm bleibt', [ind, ort()], [False, bleibt])
    c.wert("fA.w.document.getElementById('zwT').remove(), 1")
    WO = "navGo(null); nvEnde(); nvMerk(true); goPg('week')"
    for halt, soll in ((0, [False, [None, 0, False, 0]]), (.6, [False, ['week', 1, False, 0]])):
        hin(WO)
        y = zeile(2)[1]
        an = c.wert("fA.$('JSON.stringify(viewPlan.map(x => x.m))')")
        ind = wisch(24, y, 150, y, halt=halt)
        pruef(f'Randwisch: Wochenzeile, {halt} s gehalten', [an != c.wert("fA.$('JSON.stringify((viewPlan || S.plan).map(x => x.m))')"), ort()], soll)
    # Tipp am Rand klickt weiter, auch gleich nach einer Geste; die Geste selbst löst keinen Klick aus
    knopf = "(() => { const d = fA.w.document, e = d.createElement('button'); e.id = 'zwT'; e.style.cssText = 'position:fixed;left:0;top:250px;width:200px;height:100px;z-index:50'; fA.w.__kl = 0; e.onclick = () => { fA.w.__kl++; }; d.body.appendChild(e); return 1; })()"
    hin(U)
    c.wert(knopf)
    wisch(6, 300, 140, 300)
    nach = c.wert('fA.w.__kl')
    beruehre('touchStart', 20, 300)
    beruehre('touchEnd')
    time.sleep(.3)
    pruef('Randwisch: kein Klick durch die Geste, Tipp am Rand klickt', [ort(), nach, c.wert('fA.w.__kl')], [zurueck, 0, 1])
    c.wert("fA.w.document.getElementById('zwT').remove(), 1")
    return aus


def verlauf(c, basis):
    """F83: Zurück des Browsers im obersten Fenster (public/index.html): echte Klicks, Rücksprung über den echten Verlauf.
    Nach jedem Schritt: #app hat sichtbaren Inhalt, Soll-Tiefe = history.state.d. Liefert [(Name, Fehler oder '')]."""
    url, aus = basis.replace('/tests/', '/public/index.html'), []
    c.befehl('Emulation.setTouchEmulationEnabled', enabled=False)
    c.befehl('Emulation.setDeviceMetricsOverride', width=390, height=844, deviceScaleFactor=1, mobile=True)
    c.befehl('Page.navigate', url='about:blank')
    ruhe = "typeof nvhAn !== 'undefined' && document.readyState === 'complete' && !!document.querySelector('#app *') && nvhZiel === null && !nvhBald"

    def eintrag():
        h = c.befehl('Page.getNavigationHistory')
        return h['currentIndex'], h['entries']

    def lade(neu=False):
        if neu:
            c.wert('window.__alt = 1')
            c.befehl('Page.reload')
        else:
            c.befehl('Page.navigate', url=url)
        warte(lambda: c.wert(f"!window.__alt && {ruhe}"), 'App lädt')
        time.sleep(.15)
        c.wert("wnShow = null, S.wnSeen = 999, cheerShow = null, goalOpen = null, 1")

    def klick(js):
        """Echter Klick (sonst überspringt Chrome die Einträge) auf einen Knopf, der js ausführt"""
        c.wert("(() => { let b = document.getElementById('nvT'); if (!b) { b = document.createElement('button'); b.id = 'nvT'; b.style.cssText = 'position:fixed;left:0;top:0;width:40px;height:40px;z-index:99999;opacity:.01'; document.body.appendChild(b); } b.onclick = () => { (0, eval)(%s); }; return 1; })()" % json.dumps(js))
        for t in ('mousePressed', 'mouseReleased'):
            c.befehl('Input.dispatchMouseEvent', type=t, x=10, y=10, button='left', clickCount=1)
        time.sleep(.04)
        warte(lambda: c.wert(ruhe), 'Verlauf ruht')

    def zurueck(d=-1):
        """Wie Zurück-Taste und Randwisch: über den Browser, nicht über JS"""
        i, L = eintrag()
        c.befehl('Page.navigateToHistoryEntry', entryId=L[i + d]['id'])
        time.sleep(.08)
        warte(lambda: c.wert("location.href === 'about:blank' || (%s)" % ruhe), 'Verlauf ruht')

    def st():
        """[Seite, Schritte im Verlauf der App, Planungsschritt], dazu immer: Inhalt sichtbar und Tiefe stimmt"""
        return c.wert("location.href === 'about:blank' ? 'verlassen' : (() => { const a = document.getElementById('app'), r = a.getBoundingClientRect(), d = nvhTiefe(), o = [pg, NV.length, S.step];"
                      " if (a.innerText.trim().length < 60 || r.height < 200 || !document.elementFromPoint(195, 400)) o.push('LEER'); if (d !== nvhSoll()) o.push('Tiefe ' + d + ' statt ' + nvhSoll()); return o; })()")

    def pruef(name, ist, soll):
        aus.append(('Browser-Zurück: ' + name, '' if ist == soll else f'erwartet {soll}, erhalten {ist}'))

    def hinweis():
        return c.wert("(document.querySelector('.nvh-h') || {}).textContent || ''")

    PLAN = "Object.assign(S.d, {goal:'event', mode:'full', eventName:'Testrennen', eventDate:iso(200), ftp:250, weight:75, hours:8, dist:120, hm:1500}); finish(); cheerShow = null; goalOpen = null; wnShow = null; save(); render()"
    lade()
    basis_i = eintrag()[0]
    pruef('erstes Einrichten legt keinen Eintrag an', [c.wert('S.step > 0'), eintrag()[0], len(eintrag()[1])], [True, basis_i, basis_i + 1])
    klick('nav(2)')
    klick('nav(3)')
    pruef('Schritte der ersten Einrichtung legen nichts an', [st()[1:], len(eintrag()[1])], [[0, c.wert('S.step')], basis_i + 1])
    klick(PLAN)
    pruef('Planabschluss: Tiefe 0, kein Eintrag, auch keiner nach vorn', [st(), eintrag()[0], len(eintrag()[1])], [[None, 0, 0], basis_i, basis_i + 1])
    klick("navGo('state')")
    klick("goPg('sperf')")
    zurueck()
    pruef('eine Unterseite, einmal zurück bleibt in der App', st(), ['state', 0, 0])
    klick("goPg('sperf')")
    klick('window.scrollTo(0, 200)')
    klick("goPg('pdu')")
    pruef('zwei Schritte, zwei Einträge', [st(), eintrag()[0] - basis_i], [['pdu', 2, 0], 2])
    zurueck()
    pruef('Schritt zurück mit Scrollstand', [st(), c.wert('Math.round(scrollY)')], [['sperf', 1, 0], 200])
    zurueck(1)
    pruef('Vorwärts wird abgewiesen', [st(), eintrag()[0] - basis_i], [['sperf', 1, 0], 1])
    klick("goPg('pdu')")
    zurueck(-2)
    pruef('zwei Schritte auf einmal', [st(), eintrag()[0] - basis_i], [['state', 0, 0], 0])
    klick("goPg('sperf')")
    klick("goPg('pdu')")
    klick('goBack()')
    pruef('Zurück-Knopf baut einen Eintrag ab', [st(), eintrag()[0] - basis_i], [['sperf', 1, 0], 1])
    klick('navGo(null)')
    pruef('untere Leiste leert den Verlauf', [st(), eintrag()[0] - basis_i], [[None, 0, 0], 0])
    klick("goPg('settings'); goPg('set-gm')")
    pruef('Doppelsprung ist ein Schritt', st(), ['set-gm', 1, 0])
    klick("navGo('week'); nvEnde(); goPg('settings'); nvEnde(); goPg('set-gm')")
    pruef('Abbau und Aufbau direkt nacheinander', st(), ['set-gm', 2, 0])
    lade(True)
    pruef('Neuladen in der Tiefe: „Heute“, Einträge abgebaut', [st(), eintrag()[0] - basis_i], [[None, 0, 0], 0])
    klick("goPg('settings')")
    zurueck()
    pruef('nach dem Neuladen weiter', st(), [None, 0, 0])
    # Sperren: Seite, Eingabe und Eintrag bleiben, der Hinweis nennt den Grund
    klick("goPg('settings')")
    klick("edit(); S.d.eventName = 'Halb getip'")
    for n in (1, 2):
        zurueck()
        pruef(f'Planung bleibt offen ({n})', [st(), c.wert('S.d.eventName'), hinweis()], [[None, 1, 1], 'Halb getip', 'Deine Eingaben sind noch offen. Nutze ‚Zurück‘ oder ‚Abbrechen‘ auf der Seite.'])
    klick('cancelEdit()')
    pruef('Planung abgebrochen: zurück am Ausgangsort', st(), ['settings', 1, 0])
    klick('edit()')
    lade(True)
    pruef('Planung neu geladen', st(), [None, 0, 1])
    klick('render()')
    zurueck()
    pruef('Planung nach dem Neuladen gesperrt', st(), [None, 0, 1])
    klick('finish(); goalOpen = null; cheerShow = null; render()')
    pruef('Planung abgeschlossen', [st(), eintrag()[0] - basis_i], [[None, 0, 0], 0])
    klick("goPg('plans'); nvEnde(); newPlan()")
    neu = st()
    zurueck()
    pruef('neuer Plan bleibt offen', [neu[2] > 0, neu, eintrag()[0] - basis_i, 'noch offen' in hinweis()], [True, st(), 1, True])
    klick('cancelNew(); goalOpen = null; cheerShow = null; render()')
    pruef('neuer Plan abgebrochen', c.wert('!!S.p && S.step === 0 && nvhTiefe() === nvhSoll()'), True)
    FELD = "document.getElementById('wfKg')"
    for was, an, weg, text in (
            ('Fenster', 'openEx(Object.keys(EXI)[0])', 'closeEx()', 'Schließe zuerst das offene Fenster.'),
            ('Eingabe', f"{FELD}.focus(); {FELD}.value = '7'", 'render()', 'Noch nicht gespeichert. Speichere zuerst; der Zurück-Knopf oben verwirft die Eingabe.'),
            ('Textfeld', "document.getElementById('app').insertAdjacentHTML('beforeend', '<textarea></textarea>'); document.querySelector('#app textarea').value = 'halb'", 'render()', 'Noch nicht gespeichert. Speichere zuerst; der Zurück-Knopf oben verwirft die Eingabe.'),
            ('Aufnahme', "document.body.insertAdjacentHTML('beforeend', '<div class=\"si-glow si-glow-hoert\" style=display:none></div>')", "document.querySelector('.si-glow').remove()", 'Beende zuerst die Aufnahme.'),
            ('Verschieben', 'mvZiehAn = true', 'mvZiehAn = false', '')):
        klick("(document.querySelector('.nvh-h') || {remove(){}}).remove(); navGo('more'); nvEnde(); goPg('settings'); nvEnde(); goPg('set-wf')")
        klick(an)
        zurueck()
        halb = c.wert(f"{FELD}.value") if was == 'Eingabe' else '7'
        pruef(f'{was} sperrt mit Hinweis', [st(), hinweis(), halb], [['set-wf', 2, 0], text, '7'])
        klick(weg)
        zurueck()
        pruef(f'{was} vorbei: zurück geht wieder', st(), ['settings', 1, 0])
    # Fehlschlag, Kette ohne Verlauf, viele Schritte
    klick("navGo(null)")
    klick("history.pushState = () => { throw new DOMException('x', 'SecurityError'); }; goPg('settings')")
    pruef('pushState schlägt fehl: Seite geht trotzdem auf', c.wert('[pg, nvhTiefe()]'), ['settings', 0])
    pruef('Fehlschlag steht im Fehlerprotokoll', c.wert("elogRead().map(x => x.n)"), ['SecurityError'])
    klick("elogClear(); delete history.pushState; goPg('set-gm')")
    pruef('fehlender Eintrag wird nachgeholt', [st(), eintrag()[0] - basis_i], [['set-gm', 2, 0], 2])
    klick("NV = []; pg = 'pef'; render()")
    zurueck()
    a = st()
    zurueck()
    pruef('ohne Verlauf über die übergeordneten Seiten', [a, st()], [['sperf', 0, 0], [None, 0, 0]])
    klick("for (let i = 0; i < 45; i++) { goPg(i % 2 ? 'check' : 'event'); nvEnde(); }")
    zurueck()
    pruef('45 Schritte: höchstens 30 gemerkt', st(), ['check', 29, 0])
    klick('navGo(null)')
    pruef('Hauptseite nach vielen Schritten', [st(), eintrag()[0] - basis_i], [[None, 0, 0], 0])
    fehler = c.wert('elogRead().map(x => x.m)') + c.fehler
    zurueck()
    pruef('erst von der Hauptseite aus verlässt Zurück die App', [st(), fehler], ['verlassen', []])
    zurueck(1)
    pruef('wieder vorwärts in die App', st(), [None, 0, 0])
    return aus


def finger_aus(c, basis, zweiter):
    """Beide Läufe gleichzeitig: der Finger im vorhandenen Browser, das Zurück des Browsers in einem zweiten mit eigenem Profil"""
    with concurrent.futures.ThreadPoolExecutor(1) as pool:
        v = pool.submit(lambda: verlauf(zweiter(), basis))
        r = finger(c, basis) + v.result()
    for name, f in r:
        if f:
            print(f'✗ finger › {name}\n    {f}')
    n = sum(1 for _, f in r if f)
    print(f"{'✗' if n else '✓'} Finger: {len(r) - n} bestanden, {n} fehlgeschlagen")
    return 1 if n else 0


def lauf(args, proz, profil):
    nur = next((a[6:] for a in args if a.startswith('--nur=')), '')
    skript = next((a[9:] for a in args if a.startswith('--skript=')), '')
    neu = '--neu' in args
    nur_finger = '--finger' in args
    fremd = [a for a in args if a not in ('--neu', '--finger') and not a.startswith(('--nur=', '--skript='))]
    if fremd:
        raise Abbruch('Unbekannte Option: ' + ' '.join(fremd))
    code = ''
    if skript:
        with open(skript, encoding='utf-8') as f:
            code = f.read()
    still = {'stdout': subprocess.DEVNULL, 'stderr': subprocess.DEVNULL}
    env = dict(os.environ)
    env.setdefault('TZ', 'Europe/Berlin')
    port = freier_port()
    basis = f'http://127.0.0.1:{port}/tests/'
    proz.append(subprocess.Popen([sys.executable, '-B', os.path.join(ROOT, 'tests', 'serve.py'), str(port)], **still))
    warte(lambda: hole(basis), 'Testserver startet')
    # Port 0: Chrome wählt selbst einen freien Port und schreibt ihn in sein Profil
    def browser(ordner):
        proz.append(subprocess.Popen([
            chrome_pfad(), '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + ordner, '--lang=de-DE',
            '--accept-lang=de-DE,de', '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--mute-audio', '--hide-scrollbars',
            '--autoplay-policy=no-user-gesture-required', *(['--no-sandbox'] if os.environ.get('CI') else []), 'about:blank'],
            env=env, **still))

        def seite():
            with open(os.path.join(ordner, 'DevToolsActivePort'), encoding='utf-8') as f:
                p = int(f.readline())
            return next((t for t in json.loads(hole(f'http://127.0.0.1:{p}/json/list')) if t['type'] == 'page'), None)
        c = Chrome(warte(seite, 'Chrome startet')['webSocketDebuggerUrl'])
        c.befehl('Runtime.enable')
        c.befehl('Page.enable')
        return c

    def zweiter():
        return browser(os.path.join(profil, 'zweiter'))  # im eigenen Profilordner, wird am Ende mit ihm gelöscht
    c = browser(profil)

    if nur_finger:
        return finger_aus(c, basis, zweiter)

    if skript:
        c.befehl('Page.navigate', url=basis)
        warte(lambda: c.wert("typeof boot === 'function' && document.readyState === 'complete'"), 'Testseite lädt')
        r = c.ergebnis('(async () => {\n%s\n})()' % code, None)
        if 'f' in r:
            print('Skript-Fehler:', r['f'], file=sys.stderr)
            return 1
        print(r['v'])
        return 0

    q = {'auto': 'neu' if neu else ''}
    if nur:
        q['nur'] = nur
    c.befehl('Page.navigate', url=basis + '?' + urllib.parse.urlencode(q))
    warte(lambda: c.wert('!!window.__run'), 'Testseite lädt')
    t0 = time.time()
    r = c.ergebnis('window.__run', GRENZE_NUR if nur else GRENZE_ALLE)
    if 'f' in r:
        raise Abbruch('runAll() ist abgebrochen: ' + r['f'])
    e = json.loads(r['v'])
    for x in e['results']:
        if not x['ok']:
            print(f"✗ {x['file']} › {x['name']}")
            if x.get('msg'):
                print('    ' + '\n    '.join(str(x['msg']).split('\n')[:12]))
    if e['failed'] and c.fehler:
        print(f'\nUnbehandelte Fehler in der Testseite ({len(c.fehler)}):\n  ' + '\n  '.join(list(dict.fromkeys(c.fehler))[:5]))
    print(f"\n{'✗' if e['failed'] else '✓'} {e['passed']} bestanden, {e['failed']} fehlgeschlagen ({time.time() - t0:.1f} s)"
          + (f' – Filter „{nur}“' if nur else '') + (' – Vergleichsstände neu geschrieben' if neu else ''))
    if not e['results']:
        print('Keine Tests gelaufen.')
        return 1
    f = finger_aus(c, basis, zweiter) if not nur and not neu else 0
    return 1 if e['failed'] or f else 0


def main():
    # Abbruch von außen (TERM, HUP): über sys.exit durch den finally-Block, damit Chrome und der eigene Profilordner verschwinden.
    # Aufgeräumt wird nur der selbst angelegte Ordner, nie fremde relentless-chrome-*-Ordner.
    for sig, rc in ((signal.SIGTERM, 143), (getattr(signal, 'SIGHUP', None), 129)):
        if sig is not None:
            signal.signal(sig, lambda *_, rc=rc: sys.exit(rc))
    proz, profil = [], tempfile.mkdtemp(prefix='relentless-chrome-')
    try:
        return lauf(sys.argv[1:], proz, profil)
    except (Abbruch, OSError) as e:
        print('Fehler:', e, file=sys.stderr)
        return 2
    except KeyboardInterrupt:
        return 130
    finally:
        for p in reversed(proz):
            p.kill()
            p.wait()
        for _ in range(5):  # Chrome-Hilfsprozesse schreiben nach dem Ende noch kurz ins Profil
            shutil.rmtree(profil, ignore_errors=True)
            if not os.path.exists(profil):
                break
            time.sleep(.3)


if __name__ == '__main__':
    sys.exit(main())
