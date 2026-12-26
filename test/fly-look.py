from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for q in ['high','low']:
        g=b.new_page(viewport={'width':700,'height':420}); g.set_default_timeout(40000); g.on('pageerror',lambda e:print('ERR',e))
        g.add_init_script("const q=requestAnimationFrame;let n=0;window.requestAnimationFrame=f=>n++<2?q(f):0;localStorage.setItem('toytag-gfx','"+q+"')")
        g.goto('http://localhost:3111/'); g.wait_for_function("!document.getElementById('go').disabled",polling=300); g.add_style_tag(content='body>*:not(#c){display:none!important}')
        for m in ['bedroom','yard']:
            g.evaluate("m=>{document.querySelector('[data-v=solo]').click();document.querySelector(`#smap [data-v=${m}]`).click();document.getElementById('go').click()}",m); g.wait_for_function("m=>__t.match&&__t.mapId===m",arg=m,polling=200)
            print(g.evaluate("""()=>{const T=__t,M=T.match,A=T.actors;M.phase='play';M.fuse=20;M.fuseMax=24;M.give(M.players[1]);A.forEach((a,i)=>{const p=a.p;Object.assign(p,{x:[0,-1.4,1.3,.2,20,20][i],y:[0,0,1.2,2.1,0,0][i],z:[6,5,5.4,5,0,0][i],face:.3,ground:true,vx:0,vy:0,vz:0});if(i===2||i===3)p.mode='fly';Object.assign(a.o,{x:p.x,y:p.y,z:p.z})});T.stars[0].m.visible=true;T.stars[0].m.position.set(2.4,1,5);T.stars[0].y=1;T.stars[0].m.position.x=2.4;T.set(0,.1,3.4);for(let i=0;i<12;i++)T.draw(.03);const ks={};let und=0;T.R.info.programs.forEach(x=>{ks[x.usedTimes]=1});return T.R.info.programs.length}""")); g.screenshot(path=f'/tmp/fly_{q}_{m}.png'); g.evaluate("document.getElementById('quit').click()")
        g.close()
