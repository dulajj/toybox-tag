# whole matches in real pages: practice, then online with a host and a guest
from playwright.sync_api import sync_playwright
from PIL import Image
U='http://localhost:3111/'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def page(w=640,h=400,url=U,touch=False):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch); g=c.new_page(); g.set_default_timeout(90000); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:m.type=='error' and 'Failed to load' not in m.text and print(m.text[:500])); g.goto(url); g.wait_for_function("!document.getElementById('go').disabled",polling=300); g.evaluate("()=>{const r=__t.R.render.bind(__t.R);let n=0;__t.R.render=(...a)=>{if(n++%25===0)r(...a)}}"); return g
    g=page(); g.click('#tab [data-v=solo]'); g.evaluate("document.querySelector('#roundsS [data-v=\"3\"]').click()"); g.evaluate("document.querySelector('#smap [data-v=random]').click()"); g.evaluate("document.getElementById('go').click()"); seen=[]
    for r in (1,2,3):
        g.wait_for_function("r=>__t.match&&__t.match.n===r&&__t.match.phase==='play'",arg=r,polling=100); seen.append(g.evaluate("[__t.match.n,__t.match.twist,__t.mapId,__t.match.lead,__t.match.pts.join('/')]")); g.evaluate("()=>{const M=__t.match;for(const h of [...M.H])if(h.it>=0){M.players[h.it].p.it=false;h.it=-1}M.players.forEach((o,i)=>{if(i>1){o.alive=false;o.rank=i+1;o.p.mode='fly'}});M.give(M.players[1]);M.fuse=.05}")
        if r<3: g.wait_for_function("!document.getElementById('score').hidden",polling=100); g.wait_for_timeout(5500); g.screenshot(path=f'/tmp/s{r}.png')
    g.wait_for_function("!document.getElementById('over').hidden",polling=100); g.wait_for_timeout(1500); g.screenshot(path='/tmp/s3.png'); print('practice',seen,g.evaluate("[document.getElementById('ovT').textContent,document.getElementById('rank').innerText.replace(/\\n+/g,' ')]"))
    g.evaluate("document.getElementById('again').click()"); g.wait_for_function("__t.match&&__t.match.n===1&&__t.match.phase==='count'",polling=100); print('again starts fresh',g.evaluate("__t.match.pts.join('/')")); g.evaluate("document.getElementById('quit').click()"); g.close()
    h=page(); h.evaluate("document.getElementById('make').click()"); h.wait_for_function("!document.getElementById('room').hidden&&document.getElementById('rcode').textContent.length===4",polling=200); code=h.evaluate("document.getElementById('rcode').textContent")
    u=page(390,780,U+'?r='+code,True); u.evaluate("document.getElementById('join').click()"); u.wait_for_function("!document.getElementById('room').hidden",polling=200)
    for q in ("#rbots [data-v='0']","#roundsR [data-v='3']","#fuseR [data-v='10']"): h.evaluate("q=>document.querySelector(q).click()",q); h.wait_for_timeout(500)
    u.wait_for_timeout(600); u.screenshot(path='/tmp/room.png',full_page=False); h.evaluate("document.getElementById('rstart').click()"); log=[]
    for r in (1,2,3):
        for q in (h,u): q.wait_for_function("r=>__t.match&&__t.match.n===r&&__t.match.phase==='play'",arg=r,polling=100)
        a,c=[q.evaluate("[__t.match.n,__t.match.twist,__t.mapId,__t.match.lead,__t.match.pts.join('/')]") for q in (h,u)]; log.append(a); 
        if a!=c: print('DIFFERENT',a,c)
        if r==1: u.evaluate("document.getElementById('bEmo').click()"); u.wait_for_timeout(300); u.screenshot(path='/tmp/ph.png'); u.evaluate("document.querySelector('#emos [data-e=\"2\"]').click()"); h.wait_for_function("__t.actors.some(a=>a.emo)",polling=50); print('guest dance seen by host')
        if r<3: u.wait_for_function("!document.getElementById('score').hidden",polling=100); u.wait_for_timeout(5000); u.screenshot(path=f'/tmp/ps{r}.png')
    for q in (h,u): q.wait_for_function("!document.getElementById('over').hidden",polling=100)
    print('online',log,[q.evaluate("document.getElementById('ovT').textContent") for q in (h,u)]); 
    for q in (h,u): q.evaluate("document.getElementById('again').click()")
    h.wait_for_function("!document.getElementById('rstart').disabled&&!__t.net.info.live",polling=200); h.evaluate("document.getElementById('rstart').click()"); 
    for q in (h,u): q.wait_for_function("__t.match&&__t.match.phase==='play'",polling=100)
    h.evaluate("dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP'}))"); u.evaluate("document.getElementById('bPause').click()"); print('end button: host',h.evaluate("!document.getElementById('endM').hidden"),'guest',u.evaluate("!document.getElementById('endM').hidden")); h.evaluate("document.querySelector('#endM button').click()")
    for q in (h,u): q.wait_for_function("!document.getElementById('room').hidden",polling=100)
    print('ended for both')
    W=Image.new('RGB',(1930,1590)); [W.paste(Image.open(f'/tmp/s{i+1}.png'),(i*645,0)) for i in range(3)]; [W.paste(Image.open(f'/tmp/{n}.png').resize((390,780)),(i*400,405)) for i,n in enumerate(['room','ph','ps1','ps2'])]; W.save('/tmp/flow.png')
