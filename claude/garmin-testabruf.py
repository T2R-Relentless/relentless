#!/usr/bin/env python3
"""Testabruf: Welche Gesundheitsdaten liefert der persönliche Garmin-Schlüssel?

Der Schlüssel wird verdeckt abgefragt, nur an Garmin geschickt und nirgends gespeichert.
Ausgegeben und gespeichert werden nur Feldnamen, Datentypen und Lücken, keine Messwerte.
Start: python3 claude/garmin-testabruf.py   (Trockenlauf ohne Netz: --probe)
"""
import datetime as dt
import getpass
import json
import pathlib
import re
import subprocess
import sys
import time

BASE = 'https://personal.connectapi.garmin.com'
TOKEN = '/personalapitoken-service/personal-api/personal-api-key/token'
OUT = pathlib.Path(__file__).resolve().with_name('garmin-testabruf-ergebnis.txt')


def call(path, auth, method='GET'):
    """Abruf mit curl (das System-Python kann kein TLS 1.3). Der Anmeldekopf geht über die Standardeingabe,
    steht also nicht in der Prozessliste. curl folgt Weiterleitungen ohne -L nicht."""
    if re.search(r'["\\\\\r\n]', auth):
        return 'ungültige Zeichen', b''
    cfg = f'header = "Authorization: {auth}"\nheader = "Accept: */*"\n'
    cmd = ['/usr/bin/curl', '-q', '-sS', '--proto', '=https', '--max-time', '30', '-X', method, '-K', '-', '-w', '\n%{http_code}', BASE + path]
    r = subprocess.run(cmd, input=cfg.encode(), stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    if r.returncode:
        return f'curl-Fehler {r.returncode}', b''
    body, _, code = r.stdout.rpartition(b'\n')
    return int(code), body


def safe_key(k):
    """Schlüssel, die selbst Daten sein können (Datum, Nummern), unkenntlich machen."""
    return str(k) if re.fullmatch(r'[A-Za-z_][A-Za-z_0-9]{0,60}', str(k)) and not re.search(r'\d{4,}', str(k)) else '<Schlüssel>'


def kind(v):
    if isinstance(v, bool):
        return 'ja/nein'
    if isinstance(v, (int, float)):
        return 'Zahl'
    if isinstance(v, str):
        return 'Datum/Zeit als Text' if re.match(r'\d{4}-\d{2}-\d{2}', v) else 'Text'
    return type(v).__name__


def empty(v):
    return v is None or v == '' or v == [] or v == {}


def shape(vals, depth=0):
    """Aufbau mehrerer gleichartiger Werte: Feldname, Typ, wie oft gefüllt. Nie der Inhalt."""
    pad, out, total = '  ' * depth, [], len(vals)
    dicts = [v for v in vals if isinstance(v, dict)]
    if not dicts or depth > 6:
        return out
    fields = {}
    for d in dicts:
        for k, v in d.items():
            fields.setdefault(safe_key(k), []).append(v)
    for k, vs in sorted(fields.items()):
        full = [v for v in vs if not empty(v)]
        n = f'{len(full)} von {total}' if k != '<Schlüssel>' else f'{len(full)} Einträge'
        if not full:
            out.append(f'{pad}{k}: leer')
        elif isinstance(full[0], dict):
            out.append(f'{pad}{k}: Objekt, gefüllt {n}')
            out += shape(full, depth + 1)
        elif isinstance(full[0], list):
            items = [x for v in full if isinstance(v, list) for x in v]
            art = kind(items[0]) if items and not isinstance(items[0], (dict, list)) else 'Objekte' if items and isinstance(items[0], dict) else 'Listen'
            out.append(f'{pad}{k}: Liste mit {len(items)} ({art}), gefüllt {n}')
            out += shape([x for x in items if isinstance(x, dict)], depth + 1)
        else:
            out.append(f'{pad}{k}: {kind(full[0])}, gefüllt {n}')
    return out


def describe(body):
    if not body.strip():
        return ['  leere Antwort']
    try:
        j = json.loads(body)
    except ValueError:
        return ['  Antwort ist kein JSON']
    if isinstance(j, list):
        return [f'  Liste mit {len(j)} Einträgen'] + shape([x for x in j if isinstance(x, dict)], 1)
    return shape([j], 1) or ['  ' + ('leer' if empty(j) else kind(j))]


def night_info(body, day):
    """Zu welchem Datum zählt die Nacht? Nur Tagesabstände, keine Uhrzeiten."""
    try:
        s = json.loads(body).get('dailySleepDTO') or {}
        out = []
        for k in ('sleepStartTimestampLocal', 'sleepEndTimestampLocal'):
            if isinstance(s.get(k), (int, float)):
                d = dt.datetime.fromtimestamp(s[k] / 1000, dt.timezone.utc).date()
                out.append(f'  {k}: {(d - day).days:+d} Tage zum abgefragten Datum')
        return out
    except (ValueError, AttributeError, TypeError, OverflowError, OSError):
        return []


def checks(today):
    ago = lambda n: (today - dt.timedelta(days=n)).isoformat()
    t, y = today.isoformat(), ago(1)
    return [
        ('Schlaf heute', f'/sleep-service/sleep/dailySleep?date={t}'),
        ('Schlaf gestern', f'/sleep-service/sleep/dailySleep?date={y}'),
        ('Schlaf 31 Tage', f'/sleep-service/sleep/dailySleepSummariesByDate?startDate={ago(30)}&endDate={t}'),
        ('HFV heute', f'/hrv-service/hrv/{t}'),
        ('HFV 90 Tage', f'/hrv-service/hrv/daily/{ago(89)}/{t}'),
        ('Herzfrequenz gestern', f'/wellness-service/wellness/dailyHeartRate?date={y}'),
        ('Tagesübersichten 90 Tage', f'/usersummary-service/v2/dailysummaries?startDate={ago(89)}&endDate={t}'),
        ('Tagesübersichten 28 Tage', f'/usersummary-service/v2/dailysummaries?startDate={ago(27)}&endDate={t}'),
        ('Stress 28 Tage', f'/usersummary-service/stats/stress/daily/{ago(27)}/{t}'),
        ('Stress 7 Tage', f'/usersummary-service/stats/stress/daily/{ago(6)}/{t}'),
        ('Body Battery 28 Tage', f'/wellness-service/wellness/bodyBattery/reports/daily?startDate={ago(27)}&endDate={t}'),
        ('SpO2 gestern', f'/wellness-service/wellness/daily/spo2acclimation/{y}'),
        ('Schritte 28 Tage', f'/usersummary-service/stats/steps/daily/{ago(27)}/{t}'),
        ('Gewicht 90 Tage', f'/weight-service/weight/range/{ago(89)}/{t}?includeAll=true'),
        ('VO2max 90 Tage', f'/metrics-service/metrics/maxmet/daily/{ago(89)}/{t}'),
        ('Fitnessalter gestern', f'/fitnessage-service/fitnessage/v2/{y}'),
    ]


def probe():
    """Trockenlauf: erfundene Daten, kein Messwert darf in der Ausgabe stehen."""
    day = dt.date(2026, 12, 17)
    ms = lambda h: int(dt.datetime(2026, 12, 17, tzinfo=dt.timezone.utc).timestamp() * 1000) + h * 3600000
    demo = {'dailySleepDTO': {'sleepTimeSeconds': 98765, 'sleepStartTimestampLocal': ms(-1), 'sleepEndTimestampLocal': ms(7), 'note': 'GEHEIM'},
            '2026-12-17': {'x': 55555}, '123456789': 5, 'levels': [{'v': 77777}, {'v': None}], 'leer': []}
    b = json.dumps(demo).encode()
    txt = '\n'.join(describe(b) + night_info(b, day) + describe(b'[{"hrv":66666},{"hrv":null}]') + describe(b'') + describe(b'<html>'))
    print(txt)
    assert not re.search(r'98765|GEHEIM|55555|77777|66666|2026-12-17|123456789', txt), 'Messwert in der Ausgabe'
    assert '-1 Tage' in txt and '+0 Tage' in txt and 'hrv: Zahl, gefüllt 1 von 2' in txt
    assert len(checks(day)) == 16
    print('Trockenlauf in Ordnung.')


def main():
    if '--probe' in sys.argv:
        return probe()
    print('Garmin-Testabruf: Es werden nur Feldnamen und Lücken ausgegeben, keine Messwerte.')
    key = re.sub(r'\s', '', getpass.getpass('Garmin-Schlüssel einfügen (bleibt unsichtbar), dann Enter: '))
    if not key or not key.isascii():
        sys.exit('Kein gültiger Schlüssel eingegeben.')
    st, body = call(TOKEN, 'ApiKey ' + key, 'POST')
    del key
    if st != 200 or not body.strip():
        sys.exit(f'Anmeldung bei Garmin nicht möglich (Status {st}).')
    auth = 'Bearer ' + body.decode('ascii', 'ignore').strip()
    today, lines = dt.date.today(), []
    for name, path in checks(today):
        st, body = call(path, auth)
        lines.append(f'## {name}: Status {st}')
        if st == 200:
            lines += describe(body)
            if name.startswith('Schlaf') and 'Tage' not in name:
                lines += night_info(body, today if name.endswith('heute') else today - dt.timedelta(days=1))
        print(f'{name}: Status {st}')
        time.sleep(0.5)
    OUT.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(f'Fertig. Ergebnis ohne Messwerte: {OUT}')


if __name__ == '__main__':
    main()
