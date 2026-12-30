#!/bin/bash
set -eu
cd "$(dirname "$0")"
exec python3 - <<'PY'
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.request import urlopen
import os, subprocess
os.chdir('public')
def page(port):
    return f"http://127.0.0.1:{port}/tour/?view=district"
try:
    server=ThreadingHTTPServer(('127.0.0.1',8953),SimpleHTTPRequestHandler)
except OSError:
    try:
        for f in ['tour/viewer.js','tour/walk-stops.json','tour/estate.js','tour/court-water.js','tour/courtyard-lights.js','tour/packed.js','district/grade.mjs','district/perimeter.mjs','tour/flight.js','tour/sunlight-ui.js','district/navigation.mjs','district/blocks.mjs','district/north.mjs','district/quarter.js','district/housing.js','district/bank.mjs','district/court.js','district/scene.js','district/facades.js','district/structures.js','district/edge.js','district/skyline.js','district/park.mjs','tour/garden-lod.js','tour/scene-detail.js','tour/garden-indices.json','tour/index.html','district/panel.js','a3/tour.js']:
            with urlopen('http://127.0.0.1:8953/'+f,timeout=2) as response:
                if response.read()!=Path(f).read_bytes():raise ValueError('版本不同')
        subprocess.run(['open','-a','Google Chrome',page(8953)])
        raise SystemExit
    except (OSError,ValueError):
        server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
url=page(server.server_port)
print("观玺 · 周边沙盘",url,"\n关闭此窗口即可停止预览。",flush=True)
subprocess.Popen(['open','-a','Google Chrome',url])
try:server.serve_forever()
except KeyboardInterrupt:pass
finally:server.server_close()
PY
