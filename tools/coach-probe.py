#!/usr/bin/env python3
"""Probetexte für den Coach-Bericht von der KI (Teil 18c, Zwischenstand 1).

Ablauf (alles im Projektordner):
  1. python3 tests/serve.py  und im Browser  http://localhost:8765/tests/coach-probe.html  öffnen,
     „1. Pakete erzeugen“ tippen  ->  claude/probe/pakete.json  (9 Pakete v2: 3 Lagen x 3 Töne, je mit dem 18b-Bericht)
  2. Im eigenen Terminal den Schlüssel setzen und dieses Skript starten:
         export ANTHROPIC_API_KEY='…'
         python3 tools/coach-probe.py
     ->  claude/probe/antworten.json  (Antwort, Laufzeit, Tokens und Kosten je Paket)
  3. Auf derselben Seite „3. Auswerten“ tippen  ->  claude/probe/probetexte.md
     (je Fall 18b-Text und KI-Text nebeneinander, Wortzahl, Prüfergebnis PR-1 bis PR-20, Laufzeit, Kosten)

Systemprompt und Anfrage sind dieselben wie in der Netlify-Funktion: Der Prompt kommt aus
netlify/functions/lib/coach-prompt.mjs, Modell, API-Version und max_tokens aus netlify/functions/lib/coach.mjs.
Der Schlüssel wird nur aus der Umgebungsvariable ANTHROPIC_API_KEY gelesen, nie ausgegeben, nie gespeichert.

  --attrappe   ohne Schlüssel und ohne Netz eine erfundene Beispielantwort je Paket schreiben (prüft nur die Kette)

Nur Python-Standardbibliothek, Python ab 3.7.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(ROOT, 'netlify', 'functions', 'lib')
PROBE = os.path.join(ROOT, 'claude', 'probe')
URL = 'https://api.anthropic.com/v1/messages'
# Antwortform, gleich wie KI_ANTWORT_SCHEMA in lib/coach.mjs (der Browser-Test vergleicht beide)
SCHEMA = json.loads('''{"type":"object","properties":{"insight":{"type":"string"},"einheit":{"type":"string"},"spruch":{"type":"string"},"teaser":{"type":"string"}},"required":["insight","einheit","spruch","teaser"],"additionalProperties":false}''')
# Preise Claude Haiku 5.5 in US-Dollar je 1 Mio. Tokens (coach-konzept-technik.md §3)
PREIS_EIN, PREIS_AUS = 0.10, 0.50


def lies(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def prompt():
    s = lies(os.path.join(LIB, 'coach-prompt.mjs'))
    m = re.search(r'export const KI_PROMPT = `([^`]*)`;', s)
    if not m:
        sys.exit('Fehler: Systemprompt in netlify/functions/lib/coach-prompt.mjs nicht gefunden.')
    return m.group(1)


def konstanten():
    s = lies(os.path.join(LIB, 'coach.mjs'))
    k = {}
    for name in ('KI_MODELL', 'KI_VERSION'):
        m = re.search(r"export const %s = '([^']+)';" % name, s)
        if not m:
            sys.exit('Fehler: %s in netlify/functions/lib/coach.mjs nicht gefunden.' % name)
        k[name] = m.group(1)
    m = re.search(r'export const KI_MAX_TOKENS = (\d+);', s)
    if not m:
        sys.exit('Fehler: KI_MAX_TOKENS in netlify/functions/lib/coach.mjs nicht gefunden.')
    k['KI_MAX_TOKENS'] = int(m.group(1))
    return k


def body(paket, system, k):
    """Gleicher Aufbau wie kiBody() in lib/coach.mjs: kein thinking, keine temperature/top_p, kein Prompt-Caching."""
    return {'model': k['KI_MODELL'], 'max_tokens': k['KI_MAX_TOKENS'], 'system': system,
            'messages': [{'role': 'user', 'content': json.dumps(paket, ensure_ascii=False, separators=(',', ':'))}],
            'output_config': {'effort': 'medium', 'format': {'type': 'json_schema', 'schema': SCHEMA}}}


def kosten(u):
    return round((u.get('input_tokens', 0) * PREIS_EIN + u.get('output_tokens', 0) * PREIS_AUS) / 1e6, 6)


def auswerten(j):
    """Wie kiAufruf(): stop_reason prüfen, Denk-Blöcke überspringen, ersten Text-Block als JSON lesen."""
    if j.get('stop_reason') in ('refusal', 'max_tokens'):
        return None, j.get('stop_reason')
    for c in j.get('content') or []:
        if isinstance(c, dict) and c.get('type') == 'text' and isinstance(c.get('text'), str):
            try:
                a = json.loads(c['text'])
            except ValueError:
                return None, 'format'
            if isinstance(a, dict) and sorted(a) == ['einheit', 'insight', 'spruch', 'teaser'] and all(isinstance(a[x], str) for x in a):
                return a, None
            return None, 'format'
    return None, 'format'


def anfrage(paket, system, k, key):
    data = json.dumps(body(paket, system, k), ensure_ascii=False).encode('utf-8')
    req = urllib.request.Request(URL, data=data, method='POST', headers={
        'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': k['KI_VERSION']})
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            status, txt = r.status, r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        status, txt = e.code, e.read().decode('utf-8', 'replace')
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        return {'sekunden': round(time.perf_counter() - t0, 2), 'status': 0, 'fehler': 'netz: ' + type(e).__name__}
    sek = round(time.perf_counter() - t0, 2)
    try:
        j = json.loads(txt)
    except ValueError:
        return {'sekunden': sek, 'status': status, 'fehler': 'keine JSON-Antwort'}
    if status != 200:
        err = j.get('error') if isinstance(j.get('error'), dict) else {}
        return {'sekunden': sek, 'status': status, 'fehler': '%s: %s' % (err.get('type', 'http'), str(err.get('message', ''))[:200])}
    u = j.get('usage') or {}
    a, f = auswerten(j)
    out = {'sekunden': sek, 'status': status, 'stop_reason': j.get('stop_reason'),
           'usage': {'input_tokens': u.get('input_tokens', 0), 'output_tokens': u.get('output_tokens', 0)}, 'kosten_usd': kosten(u), 'antwort': a}
    if f:
        out['fehler'] = f
        texte = [c.get('text', '') for c in j.get('content') or [] if isinstance(c, dict) and c.get('type') == 'text']
        out['roh'] = (texte[0] if texte else '')[:1500]
    return out


def attrappe(paket):
    """Erfundene Antwort im richtigen Format, ohne Netz. Sie muss die Prüfung nicht bestehen."""
    en = paket.get('sprache') == 'en'
    n = paket.get('vorname')
    e = paket.get('einheit') or {}
    m = paket.get('morgen') or {}
    if en:
        ins = (n + ', ' if n else '') + 'your base fitness has grown over the last four weeks. The week is in your legs, which is normal in a build.'
        ein = 'Today: %s, %s minutes in total.' % (e.get('titel'), e.get('dauerMin')) if e else 'No training today. Your body adapts while you rest.'
        return {'insight': ins, 'einheit': ein, 'spruch': 'The trainer never complains about the weather.',
                'teaser': 'Tomorrow: %s, %s minutes.' % (m.get('titel'), m.get('dauerMin')) if m else ''}
    ins = (n + ', d' if n else 'D') + 'eine Grundfitness ist in den letzten vier Wochen gewachsen. Die Woche steckt in den Beinen, das gehört im Aufbau dazu.'
    ein = 'Heute %s, %s Minuten insgesamt.' % (e.get('titel'), e.get('dauerMin')) if e else 'Heute kein Training. Dein Körper passt sich in der Pause an.'
    return {'insight': ins, 'einheit': ein, 'spruch': 'Die Rolle hat sich noch nie über das Wetter beschwert.',
            'teaser': 'Morgen: %s, %s Minuten.' % (m.get('titel'), m.get('dauerMin')) if m else ''}


def main():
    probe = '--attrappe' in sys.argv[1:]
    key = os.environ.get('ANTHROPIC_API_KEY', '').strip()
    if not probe and not key:
        sys.exit('Fehler: Die Umgebungsvariable ANTHROPIC_API_KEY ist nicht gesetzt.\n'
                 'Bitte im eigenen Terminal setzen und das Skript erneut starten:\n'
                 "    export ANTHROPIC_API_KEY='…'\n    python3 tools/coach-probe.py\n"
                 'Der Schlüssel wird nur aus der Umgebung gelesen und nirgends gespeichert.\n'
                 'Zum Prüfen der Kette ohne Schlüssel: python3 tools/coach-probe.py --attrappe')
    pfad = os.path.join(PROBE, 'pakete.json')
    if not os.path.isfile(pfad):
        sys.exit('Fehler: claude/probe/pakete.json fehlt. Zuerst auf http://localhost:8765/tests/coach-probe.html „1. Pakete erzeugen“ tippen.')
    faelle = json.loads(lies(pfad))
    system, k = prompt(), konstanten()
    out = []
    for i, f in enumerate(faelle, 1):
        print('%d/%d %s, %s …' % (i, len(faelle), f.get('fall'), f.get('ton')), flush=True)
        if probe:
            r = {'sekunden': 0, 'status': 200, 'stop_reason': 'end_turn', 'usage': {'input_tokens': 0, 'output_tokens': 0}, 'kosten_usd': 0, 'antwort': attrappe(f['paket']), 'attrappe': True}
        else:
            r = anfrage(f['paket'], system, k, key)
        out.append({'fall': f.get('fall'), 'ton': f.get('ton'), **r})
        if r.get('fehler'):
            print('   Fehler: ' + r['fehler'], flush=True)
    os.makedirs(PROBE, exist_ok=True)
    with open(os.path.join(PROBE, 'antworten.json'), 'w', encoding='utf-8') as fh:
        json.dump({'modell': k['KI_MODELL'], 'attrappe': probe, 'zeit': time.strftime('%Y-%m-%d %H:%M'), 'antworten': out}, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    ein = sum(x.get('usage', {}).get('input_tokens', 0) for x in out)
    aus = sum(x.get('usage', {}).get('output_tokens', 0) for x in out)
    print('Fertig: claude/probe/antworten.json (%d Antworten, %d Tokens Eingabe, %d Ausgabe, %.4f $).' % (len(out), ein, aus, sum(x.get('kosten_usd', 0) for x in out)))
    print('Weiter: auf der Seite „3. Auswerten“ tippen.')


if __name__ == '__main__':
    main()
