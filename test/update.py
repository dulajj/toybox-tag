# pretends one file is missing for the first two loads, like in the middle of an update: the page must recover by itself
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':900,'height':600}); n=[0]
    def gate(r):
        n[0]+=1; r.fulfill(status=404,body='no') if n[0]<=2 else r.continue_()
    g.route('**/toys.js',gate); g.goto('http://localhost:3111/'); g.wait_for_timeout(500); g.screenshot(path='/tmp/upd.png'); g.wait_for_function("window.__t&&!document.getElementById('go').disabled",polling=300,timeout=40000); print('recovered after',n[0]-1,'failed loads; counter',g.evaluate("sessionStorage.getItem('toytag-try')"))
