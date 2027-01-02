#!/usr/bin/env python3
"""Probesprüche für den Spruch des Coachs von der KI (Teil 18c, Variante B).

Ablauf (alles im Projektordner):
  1. python3 tests/serve.py  und im Browser  http://localhost:8765/tests/coach-probe.html  öffnen,
     „1. Pakete erzeugen“ tippen  ->  claude/probe/pakete.json  (ein Paket v3 je Spruch-Lage, je mit dem 18b-Spruch
     und dem lokalen Prüfpaket; geschickt wird nur das Paket v3)
  2. Im eigenen Terminal den Schlüssel setzen und dieses Skript starten:
         export ANTHROPIC_API_KEY='…'
         python3 tools/coach-probe.py
     ->  claude/probe/antworten.json  (je Paket ein Lauf mit Modell und effort der Funktion: Antwort, Laufzeit,
     Tokens und Kosten)
  3. Auf derselben Seite „3. Auswerten“ tippen  ->  claude/probe/probetexte.md
     (je Lage Spruch 18b | KI-Spruch, Prüfergebnis, Tokens, Kosten, Laufzeit)

Systemprompt und Anfrage sind dieselben wie in der Netlify-Funktion: Der Prompt kommt aus
netlify/functions/lib/coach-prompt.mjs, Modell, effort, API-Version und max_tokens aus netlify/functions/lib/coach.mjs.
Der Schlüssel wird nur aus der Umgebungsvariable ANTHROPIC_API_KEY gelesen, nie ausgegeben, nie gespeichert.

  --attrappe        ohne Schlüssel und ohne Netz eine erfundene Beispielantwort je Paket schreiben (prüft nur die Kette)
  (ohne Angabe)     ein Lauf je Lage mit dem Modell und dem effort der Funktion (KI_MODELL, KI_EFFORT)
  --effort=low      stattdessen mit einem anderen effort (low, medium oder high), zum Vergleich
  --modelle         Modellvergleich: Haiku, Sonnet und Opus, je effort medium
  --wunsch          F41 „Wünsche als Satz“: claude/probe/pakete-wunsch.json (Knopf „Wunsch-Pakete erzeugen“) mit dem
                    Prompt aus netlify/functions/lib/coach-wunsch-prompt.mjs und dem Antwortschema der Funktion schicken
                    ->  claude/probe/antworten-wunsch.json; lokal abgefangene Sätze (Gesundheitswörter) gehen nicht raus.
                    Dazu die 8 Probefragen (F7, aktion antwort) mit eigener Testwoche (heute Mittwoch) und 13 Fragen zur
                    Fitness (F43, Paket w2 mit Fitness-Steckbrief, eigene App mit 170 Tagen Fahrten).
                    Dazu 8 Nachfragen (F43, Paket w2 mit verlauf): das Paket geht unverändert mit verlauf an die KI.
                    Danach auf der Seite „Wunsch auswerten“ tippen -> claude/probe/probetexte-wunsch.md. Mit --attrappe
                    ohne Schlüssel und ohne Netz.
  --wissen          F74: Antwortzeit, Kosten und Qualität von „Frag Caden“ messen (Varianten, kalt und warm, Fragenkatalog
                    tests/coach-wissen-fragen.json). Schlüssel nur per verdeckter Eingabe. Alles dazu in tools/coach_messung.py:
                        python3 tools/coach-probe.py --wissen --variante=alle --trocken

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
SCHEMA = json.loads('''{"type":"object","properties":{"spruch":{"type":"string"}},"required":["spruch"],"additionalProperties":false}''')
# Antwortform des Wunsch-Wegs (F41), gleich wie KI_WU_SCHEMA in lib/coach-wunsch.mjs (der Browser-Test vergleicht beide)
SCHEMA_WU = json.loads('''{"type":"object","properties":{"aktion":{"type":"string","enum":["kuerzen","tauschen","verschieben","locker","leichter","tag_frei","reise","check_verschieben","erholungswoche","verlaengern","zusatz","nicht_pendeln","doch_pendeln","tag_wieder","rueckfrage","antwort","keine"]},"tag":{"type":"string","enum":["keiner","diese:Mo","diese:Di","diese:Mi","diese:Do","diese:Fr","diese:Sa","diese:So","naechste:Mo","naechste:Di","naechste:Mi","naechste:Do","naechste:Fr","naechste:Sa","naechste:So"]},"nach":{"type":"string","enum":["keiner","diese:Mo","diese:Di","diese:Mi","diese:Do","diese:Fr","diese:Sa","diese:So","naechste:Mo","naechste:Di","naechste:Mi","naechste:Do","naechste:Fr","naechste:Sa","naechste:So"]},"minuten":{"type":"integer"},"thema":{"type":"string","enum":["plan","wissen","verpflegung","ablehnen","fitness"]},"grund":{"type":"string"},"funktion":{"type":"string","enum":["keine","tire","wvor","wnach","clo","wx","fuel","feel","hr","age","hk","tb","vac","rz","shift","day","move","variant","woplan","rd","commute","impcmp","ms","check","subs","evedit","lim","evall","tpshort","form","pb","mmprof","vo2","tsslb","logbook","up","trace","route","mfday","ex","mob","seq","sci","exp","fw","garmin","imp","backup","bkcloud","plans","coauto","copu","zwfr","zwr"]},"optionen":{"type":"array","items":{"type":"object","properties":{"aktion":{"type":"string","enum":["kuerzen","tauschen","verschieben","locker","leichter","tag_frei","reise","check_verschieben","erholungswoche","verlaengern","zusatz","nicht_pendeln","doch_pendeln","tag_wieder"]},"tag":{"type":"string","enum":["keiner","diese:Mo","diese:Di","diese:Mi","diese:Do","diese:Fr","diese:Sa","diese:So","naechste:Mo","naechste:Di","naechste:Mi","naechste:Do","naechste:Fr","naechste:Sa","naechste:So"]},"nach":{"type":"string","enum":["keiner","diese:Mo","diese:Di","diese:Mi","diese:Do","diese:Fr","diese:Sa","diese:So","naechste:Mo","naechste:Di","naechste:Mi","naechste:Do","naechste:Fr","naechste:Sa","naechste:So"]},"minuten":{"type":"integer"}},"required":["aktion","tag","nach","minuten"],"additionalProperties":false}}},"required":["aktion","tag","nach","minuten","thema","grund","funktion","optionen"],"additionalProperties":false}''')
# Denkaufwand: Standard ist KI_EFFORT aus lib/coach.mjs; andere Werte nur mit --effort=… zum Vergleich
EFFORTS = ('low', 'medium', 'high')
# Preise Claude Opus 5.5 in US-Dollar je 1 Mio. Tokens
PREIS_EIN, PREIS_AUS = 4.00, 20.00
# Modellvergleich (--modelle): Kennung -> (Modell, effort, Preis Eingabe, Preis Ausgabe je 1 Mio. Tokens, max_tokens)
VARIANTEN = {'haiku-medium': ('claude-haiku-5-5', 'medium', 0.10, 0.50, 4000),
             'sonnet-medium': ('claude-sonnet-5-5', 'medium', 2.00, 10.00, 4000),
             'opus-medium': ('claude-opus-5-5', 'medium', 4.00, 20.00, 4000)}


def lies(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def prompt():
    s = lies(os.path.join(LIB, 'coach-prompt.mjs'))
    m = re.search(r'export const KI_PROMPT = `([^`]*)`;', s)
    if not m:
        sys.exit('Fehler: Systemprompt in netlify/functions/lib/coach-prompt.mjs nicht gefunden.')
    return m.group(1)


def prompt_wu():
    s = lies(os.path.join(LIB, 'coach-wunsch-prompt.mjs'))
    m = re.search(r'export const KI_WU_PROMPT = `([^`]*)`;', s)
    if not m:
        sys.exit('Fehler: Systemprompt in netlify/functions/lib/coach-wunsch-prompt.mjs nicht gefunden.')
    return m.group(1)


def konstanten():
    s = lies(os.path.join(LIB, 'coach.mjs'))
    k = {}
    for name in ('KI_MODELL', 'KI_VERSION', 'KI_EFFORT'):
        m = re.search(r"export const %s = '([^']+)';" % name, s)
        if not m:
            sys.exit('Fehler: %s in netlify/functions/lib/coach.mjs nicht gefunden.' % name)
        k[name] = m.group(1)
    m = re.search(r'export const KI_MAX_TOKENS = (\d+);', s)
    if not m:
        sys.exit('Fehler: KI_MAX_TOKENS in netlify/functions/lib/coach.mjs nicht gefunden.')
    k['KI_MAX_TOKENS'] = int(m.group(1))
    return k


def body(paket, system, k, effort, schema=None):
    """Gleicher Aufbau wie kiBody() in lib/coach.mjs: kein thinking, keine temperature/top_p. Das Prompt-Caching (cache_control am Systemprompt, F54) lässt die Probe weg: Sie misst die Tokens ohne Zwischenspeicher."""
    v = VARIANTEN.get(effort)
    return {'model': v[0] if v else k['KI_MODELL'], 'max_tokens': v[4] if v else k['KI_MAX_TOKENS'], 'system': system,
            'messages': [{'role': 'user', 'content': json.dumps(paket, ensure_ascii=False, separators=(',', ':'))}],
            'output_config': {'effort': v[1] if v else effort, 'format': {'type': 'json_schema', 'schema': schema or SCHEMA}}}


def kosten(u, effort=None):
    v = VARIANTEN.get(effort)
    ein, aus = (v[2], v[3]) if v else (PREIS_EIN, PREIS_AUS)
    return round((u.get('input_tokens', 0) * ein + u.get('output_tokens', 0) * aus) / 1e6, 6)


def form_wu(a):
    """Wie kiWuAntwort() in lib/coach-wunsch.mjs: genau acht Felder (F44: optionen als Liste, F53: funktion aus dem Katalog), Aufzählungen, ganze Minuten 0 bis 600."""
    p = SCHEMA_WU['properties']
    return (isinstance(a, dict) and sorted(a) == sorted(SCHEMA_WU['required']) and a['aktion'] in p['aktion']['enum']
            and a['tag'] in p['tag']['enum'] and a['nach'] in p['nach']['enum'] and isinstance(a['minuten'], int)
            and not isinstance(a['minuten'], bool) and 0 <= a['minuten'] <= 600 and a['thema'] in p['thema']['enum']
            and isinstance(a['grund'], str) and isinstance(a.get('optionen'), list) and a.get('funktion') in p['funktion']['enum'])


def auswerten(j, wunsch=False):
    """Wie kiAufruf(): stop_reason prüfen, Denk-Blöcke überspringen, ersten Text-Block als JSON lesen."""
    if j.get('stop_reason') in ('refusal', 'max_tokens'):
        return None, j.get('stop_reason')
    for c in j.get('content') or []:
        if isinstance(c, dict) and c.get('type') == 'text' and isinstance(c.get('text'), str):
            try:
                a = json.loads(c['text'])
            except ValueError:
                return None, 'format'
            if wunsch:
                return (a, None) if form_wu(a) else (None, 'format')
            if isinstance(a, dict) and sorted(a) == ['spruch'] and isinstance(a['spruch'], str):
                return a, None
            return None, 'format'
    return None, 'format'


def anfrage(paket, system, k, key, effort, wunsch=False):
    data = json.dumps(body(paket, system, k, effort, SCHEMA_WU if wunsch else None), ensure_ascii=False).encode('utf-8')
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
    a, f = auswerten(j, wunsch)
    out = {'sekunden': sek, 'status': status, 'stop_reason': j.get('stop_reason'),
           'usage': {'input_tokens': u.get('input_tokens', 0), 'output_tokens': u.get('output_tokens', 0)}, 'kosten_usd': kosten(u, effort), 'antwort': a}
    if f:
        out['fehler'] = f
        texte = [c.get('text', '') for c in j.get('content') or [] if isinstance(c, dict) and c.get('type') == 'text']
        out['roh'] = (texte[0] if texte else '')[:1500]
    return out


def attrappe(paket, effort):
    """Erfundene Antwort im richtigen Format, ohne Netz. Sie muss die Prüfung nicht bestehen."""
    en = paket.get('sprache') == 'en'
    lage = (paket.get('spruch') or {}).get('lage') or ''
    if en:
        return {'spruch': 'The trainer never complains, %s or not (%s).' % (lage.lower(), effort)}
    return {'spruch': 'Die Rolle beschwert sich nie, Lage %s hin oder her (%s).' % (lage, effort)}


def attrappe_wu(paket, frage=False, fit=False):
    """Erfundene Wunsch-Antwort im richtigen Format, ohne Netz (prüft nur die Kette). Bei Probefragen aktion antwort,
    bei Fitnessfragen (F43) thema fitness."""
    en = paket.get('sprache') == 'en'
    return {'aktion': 'antwort' if frage else 'keine', 'tag': 'keiner', 'nach': 'keiner', 'minuten': 0, 'thema': 'fitness' if fit else 'plan',
            'grund': 'Mock answer without AI.' if en else 'Attrappe ohne KI.', 'funktion': 'keine', 'optionen': []}


def main_wunsch(probe, key):
    pfad = os.path.join(PROBE, 'pakete-wunsch.json')
    if not os.path.isfile(pfad):
        sys.exit('Fehler: claude/probe/pakete-wunsch.json fehlt. Zuerst auf http://localhost:8765/tests/coach-probe.html „Wunsch-Pakete erzeugen“ tippen.')
    faelle = json.loads(lies(pfad))
    if any(f.get('paket') and f['paket'].get('v') not in ('w1', 'w2', 'w3', 'w4') for f in faelle):
        sys.exit('Fehler: claude/probe/pakete-wunsch.json enthält keine Pakete w1 bis w4. Bitte „Wunsch-Pakete erzeugen“ neu tippen.')
    system, k = prompt_wu(), konstanten()
    eff = k['KI_EFFORT']
    out = []
    for i, f in enumerate(faelle, 1):
        if not f.get('paket'):
            print('%d/%d %s: lokal abgefangen, nichts gesendet' % (i, len(faelle), f.get('satz')), flush=True)
            out.append({'satz': f.get('satz'), 'lokal': f.get('lokal'), 'lauf': None})
            continue
        print('%d/%d %s …' % (i, len(faelle), f.get('satz')), flush=True)
        if probe:
            r = {'sekunden': 0, 'status': 200, 'stop_reason': 'end_turn', 'usage': {'input_tokens': 0, 'output_tokens': 0}, 'kosten_usd': 0, 'antwort': attrappe_wu(f['paket'], f.get('frage') is True, f.get('fit') is True), 'attrappe': True}
        else:
            r = anfrage(f['paket'], system, k, key, eff, wunsch=True)
        if r.get('fehler'):
            print('   Fehler: ' + r['fehler'], flush=True)
        out.append({'satz': f.get('satz'), 'lauf': r})
    os.makedirs(PROBE, exist_ok=True)
    with open(os.path.join(PROBE, 'antworten-wunsch.json'), 'w', encoding='utf-8') as fh:
        json.dump({'modell': k['KI_MODELL'], 'effort': eff, 'max_tokens': k['KI_MAX_TOKENS'], 'attrappe': probe, 'zeit': time.strftime('%Y-%m-%d %H:%M'), 'antworten': out}, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    L = [x['lauf'] for x in out if x.get('lauf')]
    ein = sum(x.get('usage', {}).get('input_tokens', 0) for x in L)
    aus = sum(x.get('usage', {}).get('output_tokens', 0) for x in L)
    print('Wunsch, effort %s: %d Antworten, %d Tokens Eingabe, %d Ausgabe, %.4f $.' % (eff, len(L), ein, aus, sum(x.get('kosten_usd', 0) for x in L)))
    print('Fertig: claude/probe/antworten-wunsch.json. Weiter: auf der Seite „Wunsch auswerten“ tippen.')


def main():
    args = sys.argv[1:]
    if '--wissen' in args:  # F74: Antwortzeit, Kosten und Qualität messen, eigener Schlüsselweg (verdeckte Eingabe)
        sys.path.insert(0, os.path.join(ROOT, 'tools'))
        import coach_messung
        return coach_messung.main(args)
    probe = '--attrappe' in args
    wahl = next((a[9:] for a in args if a.startswith('--effort=')), '')
    if wahl and wahl not in EFFORTS:
        sys.exit('Fehler: --effort=low, --effort=medium oder --effort=high (ohne Angabe: effort der Funktion).')
    modelle = '--modelle' in args
    key = os.environ.get('ANTHROPIC_API_KEY', '').strip()
    if not probe and not key:
        sys.exit('Fehler: Die Umgebungsvariable ANTHROPIC_API_KEY ist nicht gesetzt.\n'
                 'Bitte im eigenen Terminal setzen und das Skript erneut starten:\n'
                 "    export ANTHROPIC_API_KEY='…'\n    python3 tools/coach-probe.py\n"
                 'Der Schlüssel wird nur aus der Umgebung gelesen und nirgends gespeichert.\n'
                 'Zum Prüfen der Kette ohne Schlüssel: python3 tools/coach-probe.py --attrappe')
    if '--wunsch' in args:
        return main_wunsch(probe, key)
    pfad = os.path.join(PROBE, 'pakete.json')
    if not os.path.isfile(pfad):
        sys.exit('Fehler: claude/probe/pakete.json fehlt. Zuerst auf http://localhost:8765/tests/coach-probe.html „1. Pakete erzeugen“ tippen.')
    faelle = json.loads(lies(pfad))
    if any((f.get('paket') or {}).get('v') != 3 for f in faelle):
        sys.exit('Fehler: claude/probe/pakete.json enthält keine Pakete v3. Bitte „1. Pakete erzeugen“ neu tippen.')
    system, k = prompt(), konstanten()
    efforts = tuple(VARIANTEN) if modelle else (wahl or k['KI_EFFORT'],)
    out = []
    for i, f in enumerate(faelle, 1):
        laeufe = {}
        for eff in efforts:
            print('%d/%d %s, %s, effort %s …' % (i, len(faelle), f.get('fall'), f.get('ton'), eff), flush=True)
            if probe:
                r = {'sekunden': 0, 'status': 200, 'stop_reason': 'end_turn', 'usage': {'input_tokens': 0, 'output_tokens': 0}, 'kosten_usd': 0, 'antwort': attrappe(f['paket'], eff), 'attrappe': True}
            else:
                r = anfrage(f['paket'], system, k, key, eff)
            laeufe[eff] = r
            if r.get('fehler'):
                print('   Fehler: ' + r['fehler'], flush=True)
        out.append({'fall': f.get('fall'), 'ton': f.get('ton'), 'lage': (f.get('paket') or {}).get('spruch', {}).get('lage'), 'laeufe': laeufe})
    os.makedirs(PROBE, exist_ok=True)
    with open(os.path.join(PROBE, 'antworten.json'), 'w', encoding='utf-8') as fh:
        json.dump({'modell': k['KI_MODELL'], 'max_tokens': k['KI_MAX_TOKENS'], 'efforts': list(efforts), 'attrappe': probe, 'zeit': time.strftime('%Y-%m-%d %H:%M'), 'antworten': out}, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    for eff in efforts:
        L = [x['laeufe'][eff] for x in out]
        ein = sum(x.get('usage', {}).get('input_tokens', 0) for x in L)
        aus = sum(x.get('usage', {}).get('output_tokens', 0) for x in L)
        print('effort %s: %d Antworten, %d Tokens Eingabe, %d Ausgabe, %.4f $.' % (eff, len(L), ein, aus, sum(x.get('kosten_usd', 0) for x in L)))
    print('Fertig: claude/probe/antworten.json. Weiter: auf der Seite „3. Auswerten“ tippen.')


if __name__ == '__main__':
    main()
