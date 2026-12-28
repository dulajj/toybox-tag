# someone who picked a toy that no longer exists must get Sprocket, with its button lit
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':900,'height':600}); e=[]; g.on('pageerror',lambda x:e.append(str(x)))
    g.add_init_script("localStorage.setItem('toytag','{\"toy\":\"bear\"}')"); g.goto('http://localhost:3111/'); g.wait_for_function("window.__t&&!document.getElementById('go').disabled",polling=300,timeout=60000)
    print(g.evaluate("[...document.querySelectorAll('#toyH button')].map(b=>[b.textContent,b.getAttribute('aria-pressed'),b.className])"), g.evaluate("__t.actors.map(a=>a.v.kind)"), e)
