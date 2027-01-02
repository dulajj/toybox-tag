# pictures: dark round near and far, swimmers, hot floor, trail, podium, curtain, scores page; and that the swimming view never flips
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':900,'height':480}); g.set_default_timeout(90000); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:m.type in('error','warning') and 'Failed to load' not in m.text and 'GPU stall' not in m.text and print(m.text[:700]))
    g.add_init_script("const q=requestAnimationFrame;let n=0;window.requestAnimationFrame=f=>n++<2?q(f):0"); g.goto('http://localhost:3111/'); g.wait_for_function("!document.getElementById('go').disabled",polling=300); g.click('#tab [data-v=solo]'); im=[]
    def shot(): g.screenshot(path='/tmp/x.png'); im.append(Image.open('/tmp/x.png').convert('RGB')); im[-1].save(f'/tmp/f{len(im)}.png'); print('shot',len(im),flush=True)
    def start(m): g.evaluate("m=>{document.getElementById('quit').click();document.querySelector(`#smap [data-v=${m}]`).click();document.getElementById('go').click()}",m); g.wait_for_function("m=>__t.match&&__t.mapId===m&&__t.match.phase==='count'",arg=m,polling=200)
    SET="""o=>{const T=__t,M=T.match,A=T.actors,L=M.players;M.twist=o.tw||'';M.phase='play';M.time=5;M.lead=-1;L.forEach(q=>{q.p.it=false});M.H.forEach(h=>h.it=-1);M.give(L[o.it]);M.fuseMax=20;M.fuse=9;A.forEach((a,k)=>{const P=o.P[k]||[o.P[0][0]+15,0,o.P[0][2]-14];Object.assign(a.p,{x:P[0],y:P[1],z:P[2],face:P[3]??Math.PI,vx:P[4]||0,vz:0,vy:0,ground:true,heat:a.p.it?.55:0});Object.assign(a.o,{x:P[0],y:P[1],z:P[2]})});if(o.hot)L[o.hot-1].hot=.8;T.set(o.yaw||0,o.pitch??.22,5);document.getElementById('card').getAnimations().forEach(a=>a.cancel());for(let q=0;q<(o.n||30);q++){if(o.run)A[o.it].o.x=A[o.it].p.x+=o.run;T.draw(.04)}}"""
    for m,o in [('bedroom',dict(tw='dark',it=1,P=[[6,0,8],[6.6,0,3],[4,0,5]])),('bedroom',dict(tw='dark',it=1,P=[[6,0,8],[7,0,-3],[4,0,-4]])),('bedroom',dict(tw='dark',it=0,P=[[6,0,8],[7.4,0,3.4],[3,0,-4]])),('bedroom',dict(it=0,run=.16,yaw=-1.2,P=[[-2,0,8],[7,0,2],[4,0,-4]])),('bedroom',dict(it=1,hot=1,P=[[6,0,8],[9,0,-3],[4,0,-4]])),('yard',dict(tw='dark',it=1,P=[[6,0,4],[7,0,1]]))]:
        start(m); g.evaluate(SET,o); shot()
    # bathtub, filled: swimmers from above, then bobbing at the worst angle
    start('tub'); W="()=>{const T=__t,M=T.match;let t=0;for(;t<80;t+=.25){T.S.useMap('tub',t);if(T.S.level>5.5)break}window.LV=t;M.time=t}"
    g.evaluate(W); lv=g.evaluate("()=>__t.S.level"); print('water',lv)
    for o in [dict(it=1,pitch=.3,P=[[6,lv-.75,0],[7.4,lv-.75,-3.4],[4,lv-.75,-2]]),dict(tw='dark',it=1,pitch=.3,P=[[6,lv-.75,0],[7.4,lv-.75,-3.4],[4,lv-.75,-2]]),dict(it=1,pitch=-.16,P=[[6,lv-.75,0],[7.4,lv-.75,-3.4],[4,lv-.75,-2]])]:
        g.evaluate(SET.replace("M.time=5","M.time=window.LV"),o); shot()
    for pov in (False,True):
        r=g.evaluate("""pov=>{const T=__t,o=T.actors[0],RR=T.R.render;T.R.render=()=>{};T.cfg.pov=pov;T.match.pov=pov;let worst=0,jump=0;for(let pi=-.6;pi<.6;pi+=.1){T.set(0,pi);let n=0,w=null,py=null;for(let i=0;i<120;i++){const y=T.S.level-.75+Math.sin(i/6)*.3;o.p.y=o.o.y=y;T.draw(1/60);const c=T.cam.position.y,u=c<T.S.level;if(i>20){if(w!==null&&u!==w)n++;if(py!==null)jump=Math.max(jump,Math.abs(c-py))}w=u;py=c}worst=Math.max(worst,n)}T.R.render=RR;T.cfg.pov=false;return [worst,jump.toFixed(3)]}""",pov); print('view flips while bobbing, first person' if pov else 'view flips while bobbing',r)
    o=dict(it=0,yaw=3.1,pitch=.1,P=[[18.5,7.6,12.5],[7.4,8,-3.4],[4,8,-2]]); g.evaluate(SET.replace("M.time=5","M.time=window.LV"),o); shot()
  
    # podium, with the holder in third
    start('bedroom'); g.evaluate("()=>{const T=__t,M=T.match;M.phase='play';M.give(M.players[2]);M.players[2].p.heat=.6;for(let i=0;i<5;i++)T.draw(.05);M.score=null;M.of=1;M.end();M.players[2].rank=3;M.players[0].rank=1;M.players[1].rank=2;M.players.slice(3).forEach((o,i)=>o.rank=4+i);}"); g.evaluate("()=>{const T=__t,RR=T.R.render;for(let i=0;i<330;i++)T.tick();for(let i=0;i<20;i++)T.draw(.04)}"); print('podium',g.evaluate("()=>!!__t.pod")); shot()
    g.evaluate("()=>document.getElementById('quit2').click()"); g.click('#tab [data-v=live]'); R=lambda n,me,p:dict(name=n,me=me,pts=p,wins=p//5,rounds=p//3+1,games=4,cups=p//20,**{'pass':p//2},boom=5,back=3,hold=11.42,close=.38)
    d=dict(week=[R('Thila',False,61),R('Dulaj',True,48),R('TheCHARITH',False,30),R('<b>Knight',False,9)],all=[]); import json; g.route('**/stats',lambda r:r.fulfill(body=json.dumps(d),content_type='application/json')); g.click('#home [data-stats]'); g.wait_for_timeout(500); shot(); g.click('#stT [data-v=all]'); g.wait_for_timeout(200); shot()
    N=len(im); W=Image.new('RGB',(1800,480*((N+1)//2))); [W.paste(k,(i%2*900,i//2*480)) for i,k in enumerate(im)]; W.save('/tmp/fix.png'); print(N)
