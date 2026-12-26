import asyncio
from playwright.async_api import async_playwright
U='http://127.0.0.1:8787/'
async def go():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    P=[]
    for nm,w,h,t in [('a',900,560,False),('b',740,360,True)]:
      c=await b.new_context(viewport={'width':w,'height':h},has_touch=t,is_mobile=t); g=await c.new_page(); g.set_default_timeout(60000); P.append(g)
      g.on('pageerror',lambda e,nm=nm:print(nm,'ERR',e)); g.on('console',lambda m,nm=nm:m.type=='error' and print(nm,m.text[:200]))
      # keep the slow software renderer from starving the page
      await g.add_init_script("window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),600)")
    a,b2=P
    await a.goto(U); await a.wait_for_function("!document.getElementById('make').disabled"); await a.screenshot(path='t0.png',timeout=90000)
    await a.fill('#name','Dulaj'); await a.click('#make'); await a.wait_for_function("!document.getElementById('room').hidden"); code=await a.inner_text('#rcode'); print('room',code,a.url)
    await b2.goto(U+'?r='+code); await b2.wait_for_function("!document.getElementById('join').disabled"); await b2.fill('#name','Friend'); await b2.screenshot(path='t1.png',timeout=90000); await b2.click('#join'); await b2.wait_for_function("!document.getElementById('room').hidden")
    await asyncio.sleep(1.5); await a.screenshot(path='t2.png',timeout=90000); await b2.screenshot(path='t3.png',timeout=90000)
    await a.click('#rstart'); await b2.wait_for_function("__t.match&&__t.match.phase==='play'")
    await asyncio.sleep(3); await a.screenshot(path='t4.png',timeout=90000); await b2.screenshot(path='t5.png',timeout=90000)
    for g in P: print(await g.evaluate("({id:__t.net.id,n:__t.actors.map(a=>a.name),it:__t.match.it,me:[__t.me.x,__t.me.z],oth:__t.actors.map(a=>[+a.p.x.toFixed(1),+a.p.z.toFixed(1)]),ping:__t.net.ping|0})"))
    await a.wait_for_function("!document.getElementById('over').hidden",timeout=150000); await a.screenshot(path='t6.png',timeout=90000); await a.click('#again'); await asyncio.sleep(6); await a.screenshot(path='t7.png',timeout=90000)
    await b.close()
asyncio.run(go())
