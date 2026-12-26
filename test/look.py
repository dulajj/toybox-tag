# Takes pictures of the main views with the draw loop paused. Usage: python3 test/look.py OUTDIR (server on port 3111)
import asyncio, sys
from playwright.async_api import async_playwright
O=sys.argv[1]
async def go():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for nm,w,h,t in [('pc',1100,640,False),('ph',740,360,True)]:
      c=await b.new_context(viewport={'width':w,'height':h},has_touch=t,is_mobile=t); g=await c.new_page(); g.set_default_timeout(90000)
      g.on('pageerror',lambda e:print(nm,'ERR',e)); g.on('console',lambda m:m.type=='error' and print(nm,m.text[:600]))
      await g.add_init_script("const q=requestAnimationFrame;let n=0;window.requestAnimationFrame=f=>n++<2?q(f):0")
      await g.goto('http://localhost:3111/'); await g.wait_for_function("!document.getElementById('go').disabled")
      await g.click('#toyH [data-v=bear]'); await g.evaluate("__t.draw(.02)")
      async def snap(n,js,k=6):
        await g.evaluate("()=>{"+js+f";for(let i=0;i<{k};i++)__t.draw(.03)}}"); await g.screenshot(path=f'{O}/{nm}{n}.png')
      await snap(0,"")
      await g.click('[data-v=solo]'); await g.click('#go'); 
      pre="const m=__t.match,P=m.players,A=__t.actors,put=(i,x,y,z,f)=>{Object.assign(P[i].p,{x,y,z,face:f,vx:0,vy:0,vz:0,ground:true});Object.assign(A[i].o,{x,y,z})};"
      await snap(1,"for(let i=0;i<185;i++)__t.tick();"+pre+"put(0,1,0,8,0);for(let i=1;i<6;i++)put(i,-3+i*1.5,0,5.6,.2);__t.set(0,.16,4.2)",30)
      await snap(2,pre+"put(0,-8,0,-6,2);__t.set(1.9,.12,6)",30)
      if not t:
        await snap(3,pre+"put(0,4,0,-4,3);__t.set(-.5,.1,6)",30)
        await snap(4,pre+"put(0,-3,8.4,-14,3);__t.set(2.6,.35,6)",30)
        await snap(5,pre+"m.give(P[1]);m.stun=0;put(0,3,0,9,0);put(1,2.6,0,6,3);P[1].p.heat=.8;for(let i=0;i<24;i++){A[1].o.x=P[1].p.x;P[1].p.x+=.13;P[1].p.vx=8;P[1].p.face=1.57;P[1].p.ground=true;__t.draw(.016)};A[1].v.hit=.2;__t.fx.swoosh(P[1].p.x,0,6,1.57,1);__t.set(0,.2,5)",2)
      await snap(6,pre+"put(0,3,0,10,0);put(2,4,0,6,3);__t.set(0,.2,6);__t.draw(.02);__t.heard({k:'boom',who:2,x:3,y:0,z:5})",3)
      if not t: await snap(7,"",16)
      await snap(8,pre+"m.players.forEach((o,i)=>{o.rank=i+1;o.alive=i<1});m.phase='over';for(let i=0;i<140&&!document.getElementById('menu').checkVisibility();i++)__t.tick();for(let i=0;i<60;i++)__t.draw(.05)",10)
      print(nm,await g.evaluate("[__t.R.info.render.calls,__t.R.info.render.triangles,__t.R.info.memory.textures]"))
      await c.close()
    await b.close()
asyncio.run(go())
