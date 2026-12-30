#!/bin/bash
set -eu
cd "$(dirname "$0")"
exec python3 - <<'PY'
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import subprocess, os, urllib.request
os.chdir('public')
port=8953
url="http://127.0.0.1:%d/a3/" % port
try:
    server=ThreadingHTTPServer(('127.0.0.1',port),SimpleHTTPRequestHandler)
except OSError:
    try:
        with urllib.request.urlopen(url+'tour.js',timeout=2) as f:
            if f.read()==open('a3/tour.js','rb').read():
                subprocess.run(['open','-a','Google Chrome',url])
                raise SystemExit
    except Exception: pass
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    url="http://127.0.0.1:%d/a3/"%server.server_port
print("观玺 A3 本机预览",url,"\n关闭此窗口即可停止本次预览。",flush=True)
subprocess.Popen(['open','-a','Google Chrome',url])
try:server.serve_forever()
except KeyboardInterrupt:pass
finally:server.server_close()
PY
