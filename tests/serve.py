#!/usr/bin/env python3
"""Lokaler Testserver für Relentless.

Startet einen Webserver im Projektordner (nicht nur public/), damit die Testseite die App laden kann:

    python3 tests/serve.py            # dann http://localhost:8765/tests/ öffnen

Bildschirmfotos für Berichte nimmt er als PUT /claude/bilder/<name>.png entgegen (nur PNG, nur von 127.0.0.1).
Zusätzlich nimmt er Vergleichsstände (Snapshots) der Tests entgegen: PUT /tests/snapshots/<name>.json schreibt die
Datei. Das geht nur von diesem Rechner aus (127.0.0.1) und nur für Dateinamen aus Buchstaben, Ziffern und Bindestrich.
Für die Probetexte des Coachs (tests/coach-probe.html) nimmt er PUT /claude/probe/pakete.json, antworten.json und
probetexte.md entgegen (F41: dazu pakete-wunsch.json, antworten-wunsch.json, probetexte-wunsch.md), ebenfalls nur von 127.0.0.1.
Ohne Abhängigkeiten, Python ab 3.7.
"""
import http.server
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SNAP_DIR = os.path.join(ROOT, 'tests', 'snapshots')
SNAP_RE = re.compile(r'^/tests/snapshots/([a-z0-9-]{1,60})\.json$')
SHOT_DIR = os.path.join(ROOT, 'claude', 'bilder')
SHOT_RE = re.compile(r'^/claude/bilder/([a-z0-9-]{1,80})\.png$')
PROBE_DIR = os.path.join(ROOT, 'claude', 'probe')
PROBE_RE = re.compile(r'^/claude/probe/(pakete(?:-wunsch)?\.json|antworten(?:-wunsch)?\.json|probetexte(?:-wunsch)?\.md)$')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765


class Handler(http.server.SimpleHTTPRequestHandler):
    # Server-Kern der Netlify-Funktionen (.mjs) lädt die Testseite als Modul: braucht einen JavaScript-Typ
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript'}

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        # Beim Testen immer den aktuellen Stand laden
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        # Teilabrufe (Range) für Videos: Browser spulen nur, wenn der Server Bereiche liefert (wie die echte Website)
        m = re.match(r'^bytes=(\d*)-(\d*)$', self.headers.get('Range') or '')
        path = self.translate_path(self.path)
        if not m or not path.endswith('.mp4') or not os.path.isfile(path):
            return super().do_GET()
        size = os.path.getsize(path)
        a = int(m.group(1)) if m.group(1) else max(0, size - int(m.group(2) or 0))
        b = min(int(m.group(2)), size - 1) if m.group(1) and m.group(2) else size - 1
        if a > b or a >= size:
            self.send_response(416); self.send_header('Content-Range', f'bytes */{size}'); self.end_headers(); return
        self.send_response(206)
        self.send_header('Content-Type', 'video/mp4'); self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {a}-{b}/{size}'); self.send_header('Content-Length', str(b - a + 1))
        self.end_headers()
        with open(path, 'rb') as f:
            f.seek(a); self.wfile.write(f.read(b - a + 1))

    def do_PUT(self):
        shot = SHOT_RE.match(self.path)
        if shot and self.client_address[0] in ('127.0.0.1', '::1'):
            n = int(self.headers.get('Content-Length') or 0)
            body = self.rfile.read(n) if 0 < n <= 20_000_000 else b''
            if not body.startswith(b'\x89PNG'):
                self.send_error(400, 'Kein PNG')
                return
            os.makedirs(SHOT_DIR, exist_ok=True)
            with open(os.path.join(SHOT_DIR, shot.group(1) + '.png'), 'wb') as f:
                f.write(body)
            self.send_response(204)
            self.end_headers()
            return
        probe = PROBE_RE.match(self.path)
        if probe and self.client_address[0] in ('127.0.0.1', '::1'):
            n = int(self.headers.get('Content-Length') or 0)
            if n <= 0 or n > 5_000_000:
                self.send_error(413, 'Ungültige Größe')
                return
            body = self.rfile.read(n)
            try:
                text = body.decode('utf-8')
                if probe.group(1).endswith('.json'):
                    json.loads(text)
            except ValueError:
                self.send_error(400, 'Ungültiger Inhalt')
                return
            os.makedirs(PROBE_DIR, exist_ok=True)
            with open(os.path.join(PROBE_DIR, probe.group(1)), 'w', encoding='utf-8') as f:
                f.write(text)
            self.send_response(204)
            self.end_headers()
            return
        m = SNAP_RE.match(self.path)
        if not m or self.client_address[0] not in ('127.0.0.1', '::1'):
            self.send_error(403, 'Nicht erlaubt')
            return
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > 20_000_000:
            self.send_error(413, 'Ungültige Größe')
            return
        body = self.rfile.read(n)
        try:
            data = json.loads(body.decode('utf-8'))
        except ValueError:
            self.send_error(400, 'Kein gültiges JSON')
            return
        os.makedirs(SNAP_DIR, exist_ok=True)
        path = os.path.join(SNAP_DIR, m.group(1) + '.json')
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=1, sort_keys=True)
            f.write('\n')
        self.send_response(204)
        self.end_headers()

    def log_message(self, fmt, *args):
        if self.command == 'PUT' or (len(args) > 1 and str(args[1])[0] in '45'):
            super().log_message(fmt, *args)


if __name__ == '__main__':
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    http.server.ThreadingHTTPServer.request_queue_size = 128  # Chrome lädt viele Testdateien parallel, sonst gehen Verbindungen verloren
    with http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler) as srv:
        print(f'Relentless-Tests: http://localhost:{PORT}/tests/  (Beenden mit Ctrl+C)', flush=True)
        srv.serve_forever()
