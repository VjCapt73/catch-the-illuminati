"""Private HTTPS browser regression; two loopback TLS origins, no live endpoint traffic.
Usage: python telemetry/test_browser.py CERT.pem KEY.pem [CHROMIUM_EXECUTABLE]
Requires Python Playwright and an already available Chromium. Certificates are test-only.
"""
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import ssl, json, re, sys
root=Path(__file__).resolve().parents[1]
cert,key=sys.argv[1:3]
payloads=[]
ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);ctx.load_cert_chain(cert,key)
class Receiver(BaseHTTPRequestHandler):
    def do_POST(self):
        payloads.append(json.loads(self.rfile.read(int(self.headers['Content-Length']))))
        self.send_response(200);self.send_header('Content-Type','text/plain');self.end_headers();self.wfile.write(b'OK')
    def log_message(self,*a):pass
def server(handler):
    s=ThreadingHTTPServer(('127.0.0.1',0),handler)
    s.socket=ctx.wrap_socket(s.socket,server_side=True)
    Thread(target=s.serve_forever,daemon=True).start()
    return s
back=server(Receiver)
endpoint=f'https://127.0.0.1:{back.server_port}/exec'
html=(root/'Catch_The_Illuminati_QA.html').read_text()
# This test-only served copy substitutes a loopback receiver and changes only its address allowlist.
html=re.sub(r"const endpoint = '[^']*';",f"const endpoint = '{endpoint}';",html,count=1)
html=html.replace(r"/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint)",f"endpoint === '{endpoint}'")
# Parenthesize equality before protocol gate.
html=html.replace(f"const enabled = endpoint === '{endpoint}' &&",f"const enabled = (endpoint === '{endpoint}') &&")
assert "script.google.com/macros/" not in html
class Front(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers();self.wfile.write(html.encode())
    def log_message(self,*a):pass
front=server(Front)
try:
    with sync_playwright() as pw:
        kwargs={'args':['--no-sandbox']}
        if len(sys.argv)>3:kwargs['executable_path']=sys.argv[3]
        browser=pw.chromium.launch(**kwargs)
        for width,height in [(1280,720),(390,844),(844,390)]:
            count=len(payloads)
            page=browser.new_page(viewport={'width':width,'height':height},has_touch=width<900,ignore_https_errors=True)
            page.goto(f'https://127.0.0.1:{front.server_port}/game.html')
            assert page.evaluate('isSecureContext')
            assert page.locator('#home .telemetryNotice').is_visible()
            assert page.locator('#messages').count()==0
            box=page.locator('#home .telemetryNotice').bounding_box()
            assert 0<=box['y'] and box['y']+box['height']<=height,box
            page.locator('#start').click()
            assert page.locator('#pauseRun').inner_text()=='Pause (Esc)'
            assert not page.locator('#hint').is_visible()
            page.locator('#pauseRun').click()
            assert page.locator('#panelTitle').inner_text()=='RUN PAUSED'
            assert page.locator('#confirm').inner_text()=='End Run'
            assert page.locator('#close').inner_text()=='Resume'
            page.locator('#close').click()
            page.keyboard.press('Escape')
            assert page.locator('#panel').is_visible()
            page.keyboard.press('Escape')
            assert not page.locator('#panel').is_visible()
            page.evaluate("""()=>{begin(performance.now());for(let i=0;i<10;i++){hit(started+course[i]+(i===0?-5:12));if(i<9)begin(performance.now())}finish(performance.now())}""")
            page.wait_for_timeout(500)
            assert len(payloads)==count+1 and payloads[-1]['status']=='complete' and len(payloads[-1]['rounds'])==10
            assert payloads[-1]['rounds'][0]['reveal']=='full' and payloads[-1]['rounds'][0]['ms']==-5
            assert payloads[-1]['rounds'][1]['score']==988
            assert page.locator('#next').is_disabled()
            page.keyboard.press('Space');assert page.locator('#done').is_visible()
            page.wait_for_timeout(1600);page.locator('#next').click()
            page.evaluate("()=>{begin(performance.now());hit(started+course[0]+8)}")
            assert page.locator('#mine').inner_text()=='992'
            assert page.locator('#theirs').inner_text()=='1,005'
            assert page.locator('#lead').inner_text()=='13 BEHIND'
            page.locator('#pauseRun').click();page.locator('#confirm').click()
            page.wait_for_timeout(350)
            assert len(payloads)==count+2 and payloads[-1]['rounds'][0]['gap']==-13
            page.locator('#home .telemetryToggle').click()
            page.evaluate("()=>{start();begin(performance.now());hit(started+course[0]);warning();commit()}")
            page.wait_for_timeout(350);assert len(payloads)==count+2
            page.close()
            print(f'PASS {width}x{height}: actual browser HTTPS delivery, score HUD, result lock, handoff, abandon, opt-out')
        browser.close()
finally:
    front.shutdown();back.shutdown()
