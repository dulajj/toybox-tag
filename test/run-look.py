# pictures of the run from the side (8 moments), other moves, and the highlights from both sides
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':900,'height':420}); g.set_default_timeout(60000); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:m.type=='error' and 'Failed to load' not in m.text and print(m.text[:900]))
    g.add_init_script("const q=requestAnimationFrame;let n=0;window.requestAnimationFrame=f=>n++<2?q(f):0"); g.goto('http://localhost:3111/'); g.wait_for_function("!document.getElementById('go').disabled",polling=300); g.add_style_tag(content='body>*:not(#c){display:none!important}')
    go="m=>{document.getElementById('quit').click();document.querySelector('[data-v=solo]').click();document.querySelector(`#smap [data-v=${m}]`).click();document.getElementById('go').click()}"
    g.evaluate(go,'bedroom'); g.wait_for_function("__t.match",polling=200); im=[]
    for i in range(8):
        # each toy in one row is one moment later in the same step
        g.evaluate("""i=>{const T=__t,A=T.actors,M=T.match;M.phase='gap';M.t=99;M.time=5;const air=i>=6;Object.assign(A[0].p,{x:6,z:7});A.forEach((a,k)=>{const x=3.7+k*.95;Object.assign(a.p,{x,y:0,z:7,face:i<6?Math.PI/2:.6,ground:true,vx:0,vz:0,vy:0});Object.assign(a.o,{x,y:0,z:7});if(a.tag)a.tag.scale.setScalar(1e-4)});T.set(0,.06,3.4);
         if(i<6){A.forEach(a=>{a.p.vx=8;a.v.ph=-(30*.0125*8*1.9)+i*1.0472});for(let q=0;q<30;q++)T.draw(.0125)}
         else{A.forEach((a,k)=>{a.p.hit=0;if(i===6){if(k===1){a.p.ground=false;a.p.vy=5;a.p.y=a.o.y=.5}if(k===2){a.p.ground=false;a.p.vy=-5;a.p.y=a.o.y=.5}if(k===3)a.p.sliding=!(a.p.ground=false);if(k===4){M.phase='play';M.give(M.players[4])}if(k===5)a.v.sq=-.3}else{a.p.sliding=false;a.p.vx=Math.sin(.6)*2.5;a.p.vz=Math.cos(.6)*2.5}});for(let q=0;q<(i===6?14:30);q++){if(i===6)A[5].v.sq=-.25;T.draw(.0125)}}}""",i); g.screenshot(path='/tmp/x.png'); im.append(Image.open('/tmp/x.png').convert('RGB'))
    W=Image.new('RGB',(1800,1680)); [W.paste(k,(i%2*900,i//2*420)) for i,k in enumerate(im)]; W.save('/tmp/run.png')
    im=[]
    for m,me,it,yaw in [('bedroom',(6,7),0,0),('bedroom',(6,7),1,0),('kitchen',(-3,14),0,.3),('kitchen',(-3,14),2,.3),('yard',(-20,-4),0,.1),('yard',(-20,-4),1,.1)]:
        g.evaluate(go,m); g.wait_for_function("m=>__t.match&&__t.mapId===m",arg=m,polling=200)
        g.evaluate("""([me,it,yaw])=>{const T=__t,M=T.match,A=T.actors;M.phase='play';M.give(M.players[it]);M.fuseMax=20;M.fuse=15;M.time=5;const P=[me,[me[0]+1,me[1]-10],[me[0]-1.6,me[1]-3],[me[0]+7,me[1]-16],[me[0]-7,me[1]-14],[me[0]+3,me[1]-20]];A.forEach((a,k)=>{Object.assign(a.p,{x:P[k][0],y:0,z:P[k][1],face:k*1.3,vx:k?Math.sin(k*1.3)*8:0,vz:k?Math.cos(k*1.3)*8:0,ground:true,heat:k===it?.25:0});Object.assign(a.o,{x:P[k][0],y:0,z:P[k][1]})});T.set(yaw,.2,5);for(let q=0;q<20;q++)T.draw(.02)}""",[me,it,yaw]); g.screenshot(path='/tmp/x.png'); im.append(Image.open('/tmp/x.png').convert('RGB'))
    W=Image.new('RGB',(1800,1260)); [W.paste(k,(i%2*900,i//2*420)) for i,k in enumerate(im)]; W.save('/tmp/hl.png')
