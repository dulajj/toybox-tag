# Pictures of every map. Usage: python3 test/maps.py OUTDIR map[,map] (server on port 3111)
import asyncio, sys
from playwright.async_api import async_playwright
O,M=sys.argv[1],sys.argv[2].split(',')
V={'kitchen':[(2,(0,0,13.4,3.1),.15,.32,9),(6.5,(-12,8,-13,1.6),-.55,.3,7),(1,(-14,0,3,2),1,.25,8),(8.6,(10,8,-13,1.6),.35,.28,8),(3,(-20,8,-13,1.5),2.6,.3,8)],
 'tub':[(3,(2,0,3,3.1),-1.1,.3,9),(22,(-4,3.2,3,3),1.2,.3,9),(30,(-1,4.7,3,2),1.3,.3,9),(33,(0,8.1,2,3),1.1,.5,9),(42,(4,3,2,1.6),-1.2,.45,9)],
 'yard':[(3,(4,0,2,3.1),.2,.3,9),(5,(-12,7,-4,3),-.9,.3,9),(2,(16,0,-2,3),-.3,.12,9),(4,(-3,0,14,1.6),-1.3,.3,9),(6,(19,16.6,-9,3),.6,.45,9)],'bedroom':[(3,(0,0,8,3),.1,.25,8)]}
async def go():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=await b.new_context(viewport={'width':1000,'height':600}); g=await c.new_page(); g.set_default_timeout(120000)
    g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:m.type=='error' and print(m.text[:900]))
    await g.add_init_script("const q=requestAnimationFrame;let n=0;window.requestAnimationFrame=f=>n++<2?q(f):0")
    await g.goto('http://localhost:3111/'); await g.wait_for_function("!document.getElementById('go').disabled",polling=300); await g.evaluate("document.querySelector('[data-v=solo]').click()")
    for m in M:
      t=await g.evaluate(f"()=>{{const t=performance.now();document.querySelector('#smap [data-v={m}]').click();__t.draw(.02);return performance.now()-t}}"); await g.screenshot(path=f'{O}/{m}m.png')
      await g.evaluate("document.getElementById('go').click()"); await g.wait_for_function("__t.match",polling=300)
      for i,(tm,(x,y,z,f),yaw,pit,d) in enumerate(V[m]):
        await g.evaluate(f"()=>{{const m=__t.match,P=m.players,A=__t.actors;m.phase='count';m.t=99;m.time={tm};__t.S.useMap('{m}',{tm});const put=(i,x,y,z,f)=>{{Object.assign(P[i].p,{{x,y,z,face:f,vx:0,vy:0,vz:0,ground:true}});Object.assign(A[i].o,{{x,y,z}})}};put(0,{x},{y},{z},{f});for(let i=1;i<P.length;i++)put(i,{x}+Math.cos(i*1.7)*3,{y},{z}+Math.sin(i*1.7)*3,i);__t.set({yaw},{pit},{d});for(let i=0;i<26;i++)__t.draw(.03)}}")
        await g.screenshot(path=f'{O}/{m}{i}.png')
      print(m,'build ms',round(t),await g.evaluate("[__t.R.info.render.calls,__t.R.info.render.triangles]"))
      await g.evaluate("()=>{__t.tick();document.getElementById('bPause').click();document.getElementById('quit').click()}")
    await b.close()
asyncio.run(go())
