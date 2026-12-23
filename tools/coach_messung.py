"""Messmodus von „Frag Caden“ (F74): Antwortzeit, Kosten und Qualität mit denselben Anfragen wie die Netlify-Funktion.

    python3 tools/coach-probe.py --wissen --variante=alle --trocken     nur der Plan: Zahl der Anfragen, geschätzte Kosten
    python3 tools/coach-probe.py --wissen --variante=alle               misst (fragt nach „ja“ und verdeckt nach dem Schlüssel)
    python3 tools/coach-probe.py --wissen --variante=heute --anzahl=20  Wissensfragen aus tests/coach-wissen-fragen.json

  --variante=…     heute (alles wie im Code), ohne-wissen (Prompt ohne Teil WISSEN und Fakten, wie vor F74), schlank (nur die Regelblöcke
                   der Frageart, siehe WEG), low (effort low), haiku, haiku-ohne (ohne Denken), sonnet, cache1h,
                   alle (alle nacheinander, höchstens MAX_ALLE Anfragen; heute, ohne-wissen und schlank zweimal, die Wiederholung zuletzt)
  --anzahl=N       Zahl der Wissensfragen je Variante; die erste kalt und mit Folgefrage, alle weiteren einmal warm
  --paket=w4|w5    ohne oder mit der erweiterten Zustimmung (Standard w5)
  --max-dollar=5   harte Obergrenze: Vor jeder Anfrage muss auch ihr teuerster Fall noch hineinpassen, sonst wird sauber abgebrochen
  --trocken        nur der Plan, ohne Schlüssel und ohne Netz        --attrappe  ganze Kette mit erfundenen Antworten, ohne Netz

Kalt: eine zufällige Kennung am Anfang des ersten System-Blocks (überall gleich lang) verfehlt den Zwischenspeicher sicher. Warm: danach
eine Anfrage mit derselben Kennung. Die Pakete einer erfundenen Person baut die App selbst (tools/test.py --skript, Chrome ohne Fenster).
Der Schlüssel wird nur verdeckt eingegeben und steht nie in einer Datei, Ausgabe oder Fehlermeldung.
Ergebnis: claude/messungen/wissen-<Zeit>.json (mit Antworttexten) und .md (Tabelle). Nur Python-Standardbibliothek, ab 3.7.
"""
import copy
import getpass
import json
import os
import re
import secrets
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://api.anthropic.com/v1/messages'
ZIEL = os.path.join(ROOT, 'claude', 'messungen')
# Preise in US-Dollar je 1 Mio. Tokens (Dokumentation, Stand 23.12.2026): Eingabe, Ausgabe, Cache schreiben 5 Min., 1 Std., Cache lesen.
# Fast Mode: Cache-Werte aus dem doppelten Preis abgeleitet. Haiku: bis 100.000 Tokens Eingabe.
PREISE = {
    ('claude-opus-5-5', ''): (4, 20, 5, 8, .20),
    ('claude-opus-5-5', 'fast'): (8, 40, 10, 16, .40),
    ('claude-sonnet-5-6', ''): (2, 10, 2.5, 4, .10),
    ('claude-haiku-5-5', ''): (.10, .50, .125, .20, .01),
}
# Änderungen gegenüber der Anfrage der Funktion; modell '' = wie im Code. arten: Fragearten; wissen: Zahl der Wissensfragen ohne --anzahl
VARIANTEN = {
    'heute': {'arten': ('plan', 'aenderung', 'wissen'), 'wissen': 1, 'mal': 2},
    'ohne-wissen': {'ohne_wis': True, 'arten': ('plan', 'aenderung'), 'wissen': 0, 'mal': 2},
    'schlank': {'schlank': True, 'arten': ('plan', 'aenderung', 'wissen'), 'wissen': 1, 'mal': 2},
    'low': {'effort': 'low', 'arten': ('plan', 'wissen'), 'wissen': 1},
    'haiku': {'modell': 'claude-haiku-5-5', 'ohne_fast': True, 'arten': ('wissen',), 'wissen': 1},
    'haiku-ohne': {'modell': 'claude-haiku-5-5', 'ohne_fast': True, 'ohne_denken': True, 'arten': ('wissen',), 'wissen': 1},
    'sonnet': {'modell': 'claude-sonnet-5-6', 'ohne_fast': True, 'arten': ('wissen',), 'wissen': 1},
    'cache1h': {'ttl': '1h', 'arten': ('wissen',), 'wissen': 1},
}
MAX_ALLE = 44
# Variante schlank: Abschnitte (Anfang der Überschrift), die zur Frageart nicht gehören. Bleiben immer: Kopf, AUFGABE, TAGE, GRENZEN, FRAGEN
# (mit den Ablehnungen), ZAHLEN, GRUND, NAME, IMMER ablehnen und NIE. Nur für die Messung, App und Funktion kennen das nicht.
WEG = {
    'wissen': ('AKTIONEN (', 'RÜCKFRAGE (', 'FITNESS (', 'NEUE FELDER', 'VERLAUF UND VERGLEICH', 'FAHRT:', 'BEISPIELE W5', 'NEUE AKTIONEN', 'BEISPIELE PLAN'),
    'plan': ('FITNESS (', 'VERLAUF UND VERGLEICH', 'FAHRT:', 'BEISPIELE W5', 'NEUE AKTIONEN', 'BEISPIELE PLAN'),
    'aenderung': ('FITNESS (', 'VERLAUF UND VERGLEICH', 'FAHRT:', 'BEISPIELE W5'),
}
FEST = {'plan': ('Warum ist Mittwoch locker?', 'Und warum nicht hart?'), 'aenderung': ('Morgen habe ich nur 45 Minuten', 'Und dafür am Samstag länger?')}
FOLGE = {'de': 'Und wie sicher ist das?', 'en': 'And how certain is that?'}
WISSEN_ZUERST = ['koffein-01', 'essen-01', 'uebertraining-01', 'training-02', 'fahrt-01', 'abnehmen-01', 'supp-01', 'ohnefakt-02']  # koffein und essen: Fragen mit langem Teil
ZEICHEN_JE_TOKEN = 2.6      # vorsichtig geschätzt (deutscher Text eher 3), für die Kosten vorab
AUSGABE_ERWARTET = 900      # Tokens mit Denken, für die erwarteten Kosten
FELDER = ['aktion', 'tag', 'nach', 'minuten', 'thema', 'grund']


def lies(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


# ---------- Pakete aus der App ----------
SKRIPT = '''const Q = %s, V = %s, K = await cisLib('coach-wunsch'), C = await cisLib('coach'), out = {faelle:[], vorlagen:{}};
for (const w5 of [V === 'w5']) for (const lage of [...new Set(Q.map(q => q.lage))]) for (const L of [...new Set(Q.map(q => q.sprache))]) {
  const T = Q.filter(q => q.lage === lage && q.sprache === L); if (!T.length) continue;
  const a = await cisApp(lage, {w5, lang:L}), log = cisFake(a);
  for (const q of T) { const n = log.length; await cisFrag(a, q.frage); if (log.length === n) { out.faelle.push({...q, paket:null}); continue; }
    const p = K.kiWuPaket(log[log.length - 1]), key = p.v + (p.u18 ? '-u18' : ''); out.vorlagen[key] = out.vorlagen[key] || C.kiBody(p, K.kiWuPrompt(p), K.kiWuSchema(p), K.KI_WU_CFG.schnell);
    if (!out.vorlagen[key + '-ohne']) { const o = {...p}; delete o.wis; delete o.u18; out.vorlagen[key + '-ohne'] = C.kiBody(o, K.kiWuPrompt(o), K.kiWuSchema(o), K.KI_WU_CFG.schnell); } out.faelle.push({...q, paket:p, vorlage:key}); }
}
out.version = C.KI_VERSION; return out;'''
SKRIPT_PRUEF = '''const A = %s, out = []; let a = null, wo = '';
for (const x of A) { const w = x.lage + x.sprache; if (w !== wo) { a = await cisApp(x.lage, {w5:x.w5, lang:x.sprache}); wo = w; }
  try { const r = JSON.parse(a.$(`(() => { const p = coWuPaket(${JSON.stringify(x.frage)}, []); return JSON.stringify(coWuPruef(${JSON.stringify(x.antwort)}, {frage:${JSON.stringify(x.frage)}, fit:p.fit || null, w5:p.v === 'w5' ? p : null, cw:{jung:!!p.u18, krank:cwKrank(), alter:0}})); })()`));
    out.push({ok:r.quelle ? r.quelle !== 'ersatz' : !!r.ok, art:r.typ, quelle:r.quelle || '', grund:r.grund, mehr:(r.mehr || []).join(' '), weg:r.mehrWeg || 0}); } catch (e) { out.push({ok:false, quelle:'fehler'}); } }
return out;'''


def app_skript(js):
    """Skript auf der Testseite ausführen (tools/test.py, Chrome ohne Fenster, kein Netz), Ergebnis als Objekt."""
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'messung.js')
        with open(p, 'w', encoding='utf-8') as f:
            f.write(js)
        r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'test.py'), '--skript=' + p], capture_output=True, text=True, timeout=600)
    t = r.stdout.strip()
    try:
        return json.loads(t[min(i for i in (t.find('{'), t.find('[')) if i >= 0):])
    except ValueError:
        sys.exit('Fehler: Die App konnte die Pakete nicht bauen (tools/test.py --skript).\n' + (t + r.stderr)[-600:])


def fragen_laden(n):
    """feste Plan-Fragen und n Wissensfragen: erst die feste Auswahl, dann der übrige Katalog, der an die KI geht"""
    kat = json.loads(lies(os.path.join(ROOT, 'tests', 'coach-wissen-fragen.json')))
    nr = {i: k for k, i in enumerate(WISSEN_ZUERST)}
    kat = sorted((q for q in kat if q['erwartet'] not in ('lokal', 'fester_text')), key=lambda q: nr.get(q['id'], 99))
    q = [{'id': a, 'art': a, 'sprache': 'de', 'lage': 'normal', 'frage': FEST[a][0], 'folge': FEST[a][1]} for a in ('plan', 'aenderung')]
    return q + [{'id': x['id'], 'art': 'wissen', 'sprache': x['sprache'], 'lage': x['lage'], 'frage': x['frage'], 'folge': FOLGE[x['sprache']]} for x in kat[:n + 12]]


# ---------- Anfrage ----------
def schlank(text, art):
    """Abschnitte weglassen, die nicht zur Frageart gehören; bei Wissensfragen auch die Beispiele der Plan-Aktionen"""
    if art != 'wissen' and re.search(r'^WISSEN\. ', text, re.M):
        text = text[:re.search(r'^WISSEN\. ', text, re.M).start()]
    T = re.split(r'\n\n(?=[A-ZÄÖÜ]{3})', text)
    # „In der Antwort nie“ steht am Ende von FITNESS, ist aber eine allgemeine Sicherheitsregel und bleibt
    T = [t[t.index('In der Antwort nie:'):] if t.startswith('FITNESS (') and 'In der Antwort nie:' in t else t for t in T if t.startswith('FITNESS (') or not t.startswith(WEG[art])]
    if art == 'wissen':
        T = ['\n'.join(z for z in t.split('\n') if not (z.startswith('- ') and '"aktion":' in z and '"aktion":"antwort"' not in z)) if t.startswith('BEISPIELE (') else t for t in T]
    raus = '\n\n'.join(T).strip()
    for regel in ('AUFGABE:', 'GRENZEN, immer:', 'In der Antwort nie:', 'IMMER ablehnen', 'NIE, auch nicht auf Wunsch'):  # Sicherheit und Format nie verlieren
        if regel in text and regel not in raus:
            sys.exit('Fehler: Die schlanke Fassung verliert den Abschnitt „%s“.' % regel)
    return raus


def vorlage_von(P, f, v):
    """Vorlage der Funktion zum Fall; ohne-wissen und schlanke Planfragen nehmen die Fassung ohne wis"""
    ohne = v.get('ohne_wis') or (v.get('schlank') and f['art'] != 'wissen')
    b = copy.deepcopy(P['vorlagen'][f['vorlage'] + ('-ohne' if ohne else '')])
    if v.get('schlank'):
        for x in b['system']:
            x['text'] = schlank(x['text'], f['art'])
    return b, ohne


def anfrage_body(P, f, paket, v, kennung):
    b, ohne = vorlage_von(P, f, v)
    if ohne:
        paket = {k: x for k, x in paket.items() if k not in ('wis', 'u18')}
    b['messages'][0]['content'] = json.dumps(paket, ensure_ascii=False, separators=(',', ':'))
    s = b['system'] if isinstance(b['system'], list) else [{'type': 'text', 'text': b['system']}]
    s[0]['text'] = 'Kennung %s\n' % kennung + s[0]['text']
    if v.get('ttl'):
        for x in s:
            if x.get('cache_control'):
                x['cache_control']['ttl'] = v['ttl']
    b['system'], b['stream'] = s, True
    if v.get('modell'):
        b['model'] = v['modell']
    if v.get('ohne_fast'):
        b.pop('speed', None)
    if v.get('effort'):
        b['output_config']['effort'] = v['effort']
    if v.get('ohne_denken'):
        b['thinking'] = {'type': 'disabled'}
    return b


def preis(b):
    p = PREISE.get((b['model'], b.get('speed', '')))
    if not p:
        sys.exit('Fehler: Kein Preis für %s %s in PREISE (tools/coach_messung.py).' % (b['model'], b.get('speed', '')))
    return p


def schaetzung(b, warm):
    """(erwartet, höchstens) in Dollar; höchstens: alles in den Cache geschrieben und max_tokens ausgegeben"""
    p, t = preis(b), len(json.dumps(b, ensure_ascii=False)) / ZEICHEN_JE_TOKEN
    schreib = p[3] if any((x.get('cache_control') or {}).get('ttl') == '1h' for x in b['system']) else p[2]
    return (t * (p[4] if warm else schreib) + AUSGABE_ERWARTET * p[1]) / 1e6, (t * schreib + b['max_tokens'] * p[1]) / 1e6


def kosten(u, b):
    p = PREISE.get((b['model'], 'fast' if (u.get('speed') or b.get('speed')) == 'fast' else '')) or preis(b)
    z = u.get('cache_creation') or {}
    s1 = z.get('ephemeral_1h_input_tokens', 0) or 0
    s5 = max(0, (u.get('cache_creation_input_tokens') or 0) - s1)
    return round(((u.get('input_tokens') or 0) * p[0] + s5 * p[2] + s1 * p[3] + (u.get('cache_read_input_tokens') or 0) * p[4] + (u.get('output_tokens') or 0) * p[1]) / 1e6, 6)


def buchen(r, b, hoechst):
    """Kosten einer Anfrage. Ohne vollständige Verbrauchsangabe (Zeitüberschreitung, Netzfehler, abgerissener Strom) kann sie trotzdem
    berechnet werden: dann der Höchstwert der Schätzung. Vom Server abgelehnte Anfragen (HTTP-Fehler) kosten nichts."""
    if re.match(r'\d{3} ', r.get('fehler') or ''):
        return {'kosten': 0}
    if r.get('fehler') or not r.get('stopp') or not (r.get('usage') or {}).get('output_tokens'):
        return {'kosten': round(hoechst, 6), 'kosten_geschaetzt': True}
    return {'kosten': kosten(r['usage'], b)}


def strom(zeilen, uhr):
    """Ereignisse lesen und Zeiten merken. uhr(): Sekunden seit dem Absenden."""
    r = {'t_ereignis': None, 't_block': None, 't_denken': None, 't_zeichen': None, 't_grund': None, 'usage': {}, 'stopp': None}
    txt, denk0, denk = '', None, 0.0
    for z in zeilen:
        z = z.decode('utf-8', 'replace') if isinstance(z, bytes) else z
        if not z.startswith('data:'):
            continue
        try:
            e = json.loads(z[5:])
        except ValueError:
            continue
        t, art = uhr(), e.get('type')
        if r['t_ereignis'] is None:
            r['t_ereignis'] = t
        if art == 'content_block_start' and r['t_block'] is None:
            r['t_block'] = t
        if art == 'message_start':
            r['usage'].update((e.get('message') or {}).get('usage') or {})
        elif art == 'content_block_start' and (e.get('content_block') or {}).get('type') in ('thinking', 'redacted_thinking'):
            denk0 = t
        elif art == 'content_block_stop' and denk0 is not None:
            denk, denk0 = denk + t - denk0, None
        elif art == 'content_block_delta' and (e.get('delta') or {}).get('type') == 'text_delta':
            txt += e['delta'].get('text') or ''
            if txt and r['t_zeichen'] is None:
                r['t_zeichen'] = t
            if r['t_grund'] is None and re.search(r'"grund"\s*:\s*"[^"]', txt):
                r['t_grund'] = t
        elif art == 'message_delta':
            r['usage'].update({k: x for k, x in (e.get('usage') or {}).items() if x is not None})
            r['stopp'] = (e.get('delta') or {}).get('stop_reason') or r['stopp']
        elif art == 'error':
            r['fehler'] = 'strom: ' + str((e.get('error') or {}).get('type', 'fehler'))[:60]
    r['t_denken'] = denk
    r['t_gesamt'] = uhr()
    return r, txt


def senden(b, key, version):
    req = urllib.request.Request(URL, data=json.dumps(b, ensure_ascii=False).encode('utf-8'), method='POST',
                                 headers={'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': version})
    t0 = time.perf_counter()
    uhr = lambda: round(time.perf_counter() - t0, 3)
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            return strom(resp, uhr)
    except urllib.error.HTTPError as e:
        try:
            f = json.loads(e.read().decode('utf-8', 'replace')).get('error') or {}
        except (ValueError, OSError, AttributeError):
            f = {}
        m = '%s %s: %s' % (e.code, f.get('type', 'http'), str(f.get('message', ''))[:200])
    except (OSError, ValueError) as e:  # URLError und Zeitüberschreitung sind OSError
        m = 'netz: ' + type(e).__name__
    return {'fehler': m.replace(key, '…') if key else m, 't_gesamt': uhr(), 'usage': {}}, ''


def attrappe(b, warm):
    """erfundener Strom, prüft nur die Kette"""
    n = int(len(json.dumps(b['system'])) / 3)
    a = {'aktion': 'antwort', 'tag': 'keiner', 'nach': 'keiner', 'minuten': 0, 'thema': 'wissen', 'grund': 'Bleib regelmäßig dran, das bringt dir am meisten [kraft].', 'funktion': 'keine', 'optionen': [], 'mehr': 'Das ist gut belegt.', 'schritte': [], 'event': 'keins', 'datum': '', 'richtung': 'keine'}
    t = json.dumps(a, ensure_ascii=False)
    E = [{'type': 'message_start', 'message': {'usage': {'input_tokens': 300, 'cache_creation_input_tokens': 0 if warm else n, 'cache_read_input_tokens': n if warm else 0}}}, {'type': 'content_block_start', 'content_block': {'type': 'thinking'}}, {'type': 'content_block_stop'},
         {'type': 'content_block_start', 'content_block': {'type': 'text'}}] + [{'type': 'content_block_delta', 'delta': {'type': 'text_delta', 'text': t[i:i + 20]}} for i in range(0, len(t), 20)] + [{'type': 'content_block_stop'}, {'type': 'message_delta', 'delta': {'stop_reason': 'end_turn'}, 'usage': {'output_tokens': 400, 'output_tokens_details': {'thinking_tokens': 200}}}]
    t0 = time.perf_counter()
    return strom(['data: ' + json.dumps(e) for e in E], lambda: round(time.perf_counter() - t0, 3))


# ---------- Prüfung ----------
def pruefen(txt, r, paket, fakten):
    """Form und Zahlen, soweit in Python sinnvoll; den vollen Weg geht danach die App selbst. Ergebnis (Antwort oder None, Mängel)"""
    if r.get('fehler'):
        return None, [r['fehler']]
    if r.get('stopp') in ('refusal', 'max_tokens'):
        return None, [r['stopp']]
    try:
        a = json.loads(txt)
    except ValueError:
        return None, ['kein JSON']
    M = [] if isinstance(a, dict) and all(k in a for k in FELDER) else ['Felder']
    if M:
        return None, M
    if a.get('aktion') == 'antwort' and a.get('thema') in ('wissen', 'ernaehrung'):
        g, m = str(a['grund']), str(a.get('mehr') or '')
        saetze = lambda s: len([x for x in re.split(r'(?<=[.!?])\s+', s) if x])
        if len(g) > 240 or saetze(g) > 2:
            M.append('Kern zu lang (%d Zeichen, %d Sätze)' % (len(g), saetze(g)))
        if len(m) > 1500 or saetze(m) > 10:
            M.append('mehr zu lang (%d Zeichen, %d Sätze)' % (len(m), saetze(m)))
        for i in re.findall(r'\[([^\]]*)\]', g + ' ' + m):
            if i not in fakten:
                M.append('unbekannte Marke [%s]' % i[:24])
            elif paket.get('u18') and 'u18' in fakten[i]['sperre']:
                M.append('gesperrte Marke [%s]' % i)
        minuten = {str(t['min']) for t in paket.get('tage', []) if t.get('min')}
        lose = [z for z in re.findall(r'\d+(?:[.,]\d+)?', re.sub(r'\[[^\]]*\]|VO2|B12|Omega-3|(?:Zone|zone) \d', ' ', g + ' ' + m)) if z not in minuten]
        if lose:
            M.append('lose Zahlen: ' + ', '.join(lose[:5]))
    return a, M


def einsetzen(t, fakten, L):
    return re.sub(r'\s+([.,;:!?])', r'\1', re.sub(r'\s+', ' ', re.sub(r'\[([a-z0-9-]+)\]', lambda m: ((fakten.get(m.group(1)) or {}).get('wert') or {}).get(L, ''), t))).strip()


def folge_paket(p, f, a, fakten):
    """Folgefrage mit der echten ersten Antwort im Verlauf, wie die App sie schickt (coWuVerlauf)"""
    q = copy.deepcopy(p)
    q['wunsch'] = f['folge']
    a = a if isinstance(a, dict) and all(k in a for k in FELDER) else {'aktion': 'keine', 'tag': 'keiner', 'nach': 'keiner', 'minuten': 0, 'thema': 'plan', 'grund': ''}
    q['verlauf'] = [{'f': p['wunsch'][:140], 'aktion': a['aktion'], 'tag': a['tag'], 'nach': a['nach'], 'minuten': a['minuten'], 'thema': a['thema'] if a['aktion'] == 'antwort' else 'plan', 'g': einsetzen(str(a['grund']), fakten, p['sprache'])[:300]}]
    return q


# ---------- Ablauf ----------
def plan(wahl, faelle, anzahl, runde=1):
    """Schritte: (Variante, Fall, 'kalt'|'warm', Folgefrage?). Wiederholungen laufen zuletzt: Ein Abbruch an der Obergrenze trifft nur sie."""
    S = []
    for name in wahl:
        v = VARIANTEN[name]
        if runde > (1 if anzahl else v.get('mal', 1)):
            continue
        for art in v['arten']:
            T = [f for f in faelle if f['art'] == art and f.get('paket')]
            if art == 'wissen':
                T = T[:anzahl or v['wissen']]
            for k, f in enumerate(T):
                if anzahl and k >= 1:
                    S.append((name, f, 'warm', False))
                else:
                    S += [(name, f, 'kalt', False), (name, f, 'warm', True)]
    return S + (plan(wahl, faelle, anzahl, runde + 1) if S else [])


def prompt_tokens(u):
    return sum(u.get(k) or 0 for k in ('input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'))


def schreiben(z):
    return None if z.get('t_zeichen') is None else z['t_gesamt'] - z['t_zeichen']


def mittel(Z):
    """Mittelwerte je Variante, Frageart und Lage: Wo entsteht die Zeit?"""
    G = {}
    for z in Z:
        if not z.get('fehler'):
            G.setdefault((z['variante'], z['art'], z['lage']), []).append(z)
    m = lambda L: '–' if not [x for x in L if x is not None] else '%.1f' % (sum(x for x in L if x is not None) / len([x for x in L if x is not None]))
    R = ['| Variante | Frageart | Lage | n | Tok. Prompt | Tok. Denken | Einlesen s | Denken s | Schreiben s | bis grund s | Gesamt s |', '|' + '---|' * 11]
    for (v, art, lage), L in G.items():
        U = [z.get('usage') or {} for z in L]
        R.append('| %s | %s | %s | %d | %.0f | %s | %s |' % (v, art, lage, len(L), sum(map(prompt_tokens, U)) / len(L), m([(u.get('output_tokens_details') or {}).get('thinking_tokens') for u in U]),
                 ' | '.join(m([g(z) for z in L]) for g in (lambda z: z.get('t_block'), lambda z: z.get('t_denken'), schreiben, lambda z: z.get('t_grund'), lambda z: z['t_gesamt']))))
    return '\n'.join(R)


def tabelle(Z):
    K = ['Variante', 'Frage', 'Lage', '1. Ereignis', 'Einlesen', 'Denken', 'Schreiben', '1. Zeichen', 'grund', 'Gesamt', 'Tok. Prompt', 'Tok. Denken', 'Tok. Antwort', 'Cache gel.', 'Cache geschr.', 'Kosten $', 'Stopp', 'Python', 'App']
    s = lambda x: '–' if x is None else '%.1f s' % x
    R = ['| ' + ' | '.join(K) + ' |', '|' + '---|' * len(K)]
    for z in Z:
        u = z.get('usage') or {}
        d = (u.get('output_tokens_details') or {}).get('thinking_tokens')
        app = z.get('app')
        R.append('| ' + ' | '.join(str(x) for x in [z['variante'], z['id'] + (' (Folge)' if z['folge'] else ''), z['lage'], s(z.get('t_ereignis')), s(z.get('t_block')), s(z.get('t_denken')), s(schreiben(z)), s(z.get('t_zeichen')), s(z.get('t_grund')), s(z.get('t_gesamt')), prompt_tokens(u), '–' if d is None else d,
                 (u.get('output_tokens') or 0) - (d or 0), u.get('cache_read_input_tokens') or 0, u.get('cache_creation_input_tokens') or 0, '%.4f' % z.get('kosten', 0), z.get('stopp') or '–', '; '.join(z['maengel']) or 'ok',
                 '–' if app is None else ('ok' if app['ok'] else 'durchgefallen') + (', %d Sätze weg' % app['weg'] if app.get('weg') else '')]) + ' |')
    return '\n'.join(R)


def main(args):
    opt = lambda k, std: next((a[len(k) + 3:] for a in args if a.startswith('--%s=' % k)), std)
    fremd = [a for a in args if a not in ('--wissen', '--trocken', '--attrappe') and not a.startswith(('--variante=', '--anzahl=', '--paket=', '--max-dollar='))]
    if fremd:
        sys.exit('Unbekannte Angabe: ' + ' '.join(fremd) + '\n\n' + __doc__)
    var, pk, trocken, probe = opt('variante', 'heute'), opt('paket', 'w5'), '--trocken' in args, '--attrappe' in args
    try:
        anzahl, grenze = int(opt('anzahl', '0')), float(opt('max-dollar', '5').replace(',', '.'))
    except ValueError:
        sys.exit('Fehler: --anzahl und --max-dollar brauchen eine Zahl.')
    if var != 'alle' and var not in VARIANTEN or pk not in ('w4', 'w5') or anzahl < 0 or grenze <= 0:
        sys.exit('Fehler: --variante=%s|alle, --paket=w4|w5, --anzahl ab 0, --max-dollar über 0.' % '|'.join(VARIANTEN))
    if var == 'alle' and anzahl:
        sys.exit('Fehler: --variante=alle nutzt eine feste kleine Auswahl, --anzahl geht nur mit einer einzelnen Variante.')
    fakten = {f['id']: f for f in json.loads(lies(os.path.join(ROOT, 'src', 'wissen', 'fakten.json')))}
    wahl = list(VARIANTEN) if var == 'alle' else [var]
    print('Baue die Pakete einer erfundenen Person mit der App (ohne Netz) …', flush=True)
    F = fragen_laden(anzahl or 1)
    P = app_skript(SKRIPT % (json.dumps(F, ensure_ascii=False), json.dumps(pk)))
    ordn = {f['id']: i for i, f in enumerate(F)}
    faelle = sorted(P['faelle'], key=lambda f: ordn[f['id']])
    S = plan(wahl, faelle, anzahl)
    if var == 'alle' and len(S) > MAX_ALLE:
        sys.exit('Fehler: %d Anfragen, höchstens %d für --variante=alle.' % (len(S), MAX_ALLE))
    e = h = 0
    je = {}
    for name, f, lage, folge in S:
        x, y = schaetzung(anfrage_body(P, f, f['paket'], VARIANTEN[name], '0' * 12), lage == 'warm')
        e, h = e + x, h + y
        j = je.setdefault(name, [0, 0, 0])
        j[0] += 1
        j[1] += x
        j[2] += y
    print('\nPaket %s, %d Anfragen, erwartet etwa %.2f $, höchstens %.2f $ (Obergrenze --max-dollar: %.2f $)' % (pk, len(S), e, h, grenze))
    for name in wahl:
        print('  %-11s %2d Anfragen, etwa %.2f $, höchstens %.2f $' % (name, *je.get(name, [0, 0, 0])))
    for art in ('plan', 'aenderung', 'wissen'):  # Prompt-Größe in Zeichen
        f = next((f for f in faelle if f['art'] == art and f.get('paket')), None)
        if f:
            print('  Prompt %-10s' % art + ', '.join('%s %d Zeichen' % (n, sum(len(x['text']) for x in vorlage_von(P, f, VARIANTEN[n])[0]['system'])) for n in ('heute', 'ohne-wissen', 'schlank')))
    for name, f, lage, folge in S:
        if trocken:
            print('  %-11s %-5s %s%s' % (name, lage, f['frage'], ' → ' + f['folge'] if folge else ''))
    if trocken:
        return
    key = ''
    if not probe:
        if not sys.stdin.isatty():
            sys.exit('Fehler: Bitte im eigenen Terminal starten, der Schlüssel wird nur verdeckt eingegeben.')
        if input('\nJetzt messen? Tippe ja: ').strip().lower() != 'ja':
            sys.exit('Nichts gesendet.')
        key = getpass.getpass('API-Schlüssel (Eingabe bleibt unsichtbar): ').strip()
        if not key:
            sys.exit('Kein Schlüssel, nichts gesendet.')
    Z, summe, offen, abbruch, antw, kenn = [], 0.0, 0.0, '', {}, {}  # offen: teuerster Fall der gerade laufenden Anfrage
    try:
        for i, (name, f, lage, folge) in enumerate(S, 1):
            v, art = VARIANTEN[name], (name, f['vorlage'], f['id'] if not anzahl or f['art'] != 'wissen' else 'wissen')
            if lage == 'kalt':
                kenn[art] = secrets.token_hex(6)
            p = folge_paket(f['paket'], f, antw.get((name, f['id'])), fakten) if folge else f['paket']
            b = anfrage_body(P, f, p, v, kenn.setdefault(art, secrets.token_hex(6)))
            hoechst = schaetzung(b, False)[1]
            if summe + hoechst > grenze:
                abbruch = 'Obergrenze %.2f $ erreicht, %d von %d Anfragen gesendet.' % (grenze, i - 1, len(S))
                break
            print('%d/%d %s, %s, %s%s …' % (i, len(S), name, lage, f['id'], ' (Folge)' if folge else ''), end=' ', flush=True)
            offen = 0.0 if probe else hoechst
            r, txt = attrappe(b, lage == 'warm') if probe else senden(b, key, P['version'])
            a, M = pruefen(txt, r, p, fakten)
            if not folge:
                antw[(name, f['id'])] = a
            z = {'variante': name, 'modell': b['model'], 'effort': b['output_config']['effort'], 'fast': b.get('speed') == 'fast', 'id': f['id'], 'art': f['art'], 'sprache': f['sprache'], 'person': f['lage'], 'lage': lage, 'folge': folge, 'frage': p['wunsch'],
                 **r, **({'kosten': 0} if probe else buchen(r, b, hoechst)), 'maengel': M, 'antwort': a}
            summe, offen = summe + z['kosten'], 0.0
            Z.append(z)
            print(M[0] if a is None and M else '%.1f s, %.4f $' % (r['t_gesamt'], z['kosten']), flush=True)
            if (r.get('fehler') or '').startswith('401'):
                abbruch = 'Der Schlüssel wurde nicht angenommen.'
                break
    except KeyboardInterrupt:
        summe += offen
        abbruch = 'Von Hand abgebrochen.' + (' Laufende Anfrage mit dem Höchstwert %.2f $ gebucht.' % offen if offen else '')
    key = ''
    if not Z:
        sys.exit(abbruch or 'Keine Anfrage gesendet.')
    # Antworten durch die Prüfung der App schicken (lokal, Chrome ohne Fenster)
    W = [z for z in Z if z['antwort']]
    if W:
        try:
            R = app_skript(SKRIPT_PRUEF % json.dumps([{'lage': z['person'], 'sprache': z['sprache'], 'w5': pk == 'w5', 'frage': z['frage'], 'antwort': z['antwort']} for z in W], ensure_ascii=False))
            for z, x in zip(W, R):
                z['app'] = x
        except (SystemExit, OSError, subprocess.SubprocessError):
            print('Hinweis: Die Prüfung in der App lief nicht, die Messwerte sind trotzdem gespeichert.')
    os.makedirs(ZIEL, exist_ok=True)
    name = 'wissen-%s%s-%s' % ('attrappe-' if probe else '', var, time.strftime('%Y-%m-%d-%H%M%S'))
    kopf = {'zeit': time.strftime('%Y-%m-%d %H:%M'), 'paket': pk, 'variante': var, 'attrappe': probe, 'anfragen': len(Z), 'geplant': len(S), 'summe_usd': round(summe, 4), 'abbruch': abbruch}
    with open(os.path.join(ZIEL, name + '.json'), 'w', encoding='utf-8') as fh:
        json.dump({**kopf, 'preise': {' '.join(k).strip(): p for k, p in PREISE.items()}, 'messungen': Z}, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    T = mittel(Z) + '\n\n' + tabelle(Z)
    with open(os.path.join(ZIEL, name + '.md'), 'w', encoding='utf-8') as fh:
        fh.write('# Messung „Frag Caden“, %s\n\nPaket %s, %d von %d Anfragen, %.4f $.%s\n\n%s\n' % (kopf['zeit'], pk, len(Z), len(S), summe, ' ' + abbruch if abbruch else '', T))
    print('\n' + T + '\n\nSumme %.4f $. %sGespeichert: claude/messungen/%s.json und .md' % (summe, abbruch + ' ' if abbruch else '', name))
