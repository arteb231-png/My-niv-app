# engine/kitserve.py — local static server (kit root) + one headless Chromium on SwiftShader. Used by render.py and make_character.py
import os, sys, threading, functools, http.server, socketserver, contextlib
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sys.exit('playwright is not installed: run ./setup.sh (or pip install -r requirements.txt && python3 -m playwright install chromium)')
if not os.path.exists(os.path.join(ROOT,'node_modules','three','build','three.module.js')):
    sys.exit('three.js is missing: run ./setup.sh (or npm install in the package root)')
class _Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.mjs':'text/javascript','.json':'application/json'}
@contextlib.contextmanager
def serve():
    h=functools.partial(_Q,directory=ROOT); s=socketserver.ThreadingTCPServer(('127.0.0.1',0),h); s.daemon_threads=True
    t=threading.Thread(target=s.serve_forever,daemon=True); t.start()
    try: yield f'http://127.0.0.1:{s.server_address[1]}'
    finally: s.shutdown(); s.server_close()
@contextlib.contextmanager
def browser():
    with sync_playwright() as p:
        exe=os.environ.get('STICKMAN_CHROMIUM') or None   # optional: path to an existing Chrome/Chromium
        b=p.chromium.launch(executable_path=exe,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        try: yield b
        finally: b.close()
def open_page(b,url,w,h,logs):
    pg=b.new_page(viewport={'width':w,'height':h})
    pg.on('console',lambda m: logs.append(m.text)); pg.on('pageerror',lambda e: logs.append('ERR '+str(e)))
    pg.goto(url)
    try: pg.wait_for_function('window.READY===true',timeout=180000)
    except Exception:
        print('\n'.join(logs)); raise
    return pg
