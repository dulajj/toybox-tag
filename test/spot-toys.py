from playwright.sync_api import sync_playwright
import sys,io,numpy as np
from PIL import Image, ImageCms
pre=sys.argv[1]; q=sys.argv[2] if len(sys.argv)>2 else 'high'
V={'bedroom':[(6,0,11,.45,.16),(-12,0,9,-.9,.16)],'kitchen':[(-8,0,14,.0,.16),(-19,0,-4,-1.35,.16)],'tub':[(15,0,8,1.0,.16),(-16,0,-9,3.9,.2)],'yard':[(-3,0,18,.35,.14),(24,0,2,1.45,.14)]}
def lab(a):
    a=a.astype(np.float32)/255; a=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92); x=a@np.array([[.4124,.2126,.0193],[.3576,.7152,.1192],[.1805,.0722,.9505]],np.float32)/np.array([.9505,1,1.089],np.float32); f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116); return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':1100,'height':620}); g.set_default_timeout(40000); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:m.type=='error' and 'Failed to load' not in m.text and print(m.text[:900]))
    g.add_init_script("const q=requestAnimationFrame;let n=0;window.requestAnimationFrame=f=>n++<2?q(f):0;localStorage.setItem('toytag-gfx','"+q+"')")
    g.goto('http://localhost:3111/'); g.wait_for_function("!document.getElementById('go').disabled",polling=300); g.add_style_tag(content='body>*:not(#c){display:none!important}'); A=[]
    for m in V:
        g.evaluate("m=>{document.querySelector('[data-v=solo]').click();document.querySelector('#bots [data-v=\"7\"]').click();document.querySelector(`#smap [data-v=${m}]`).click();document.getElementById('go').click()}",m); g.wait_for_function("m=>__t.match&&__t.mapId===m",arg=m,polling=200)
        for i,(x,y,z,yaw,pit) in enumerate(V[m]):
            im=[]
            for hide in (0,1):
                g.evaluate("""async([x,y,z,a,b,m,hide])=>{const T=__t,M=T.match,S=await import('./sim.js');M.phase='gap';M.t=99;M.time=5;S.useMap(m,5);Object.assign(T.me,{x,y,z,face:a+3.1,vx:0,vy:0,vz:0});Object.assign(T.actors[0].o,{x,y,z});
                 if(!hide){let s=5;const R=()=>(s=s*16807%2147483647)/2147483647,B=S.M.boxes,c=Math.cos(a),n=Math.sin(a),cx=x,cz=z,P=window.PP=[];for(let k=0;k<20000&&P.length<7;k++){const d=5+19*R(),w=(R()-.5)*d*1.3,px=x+w*c-d*n,pz=z-w*n-d*c;if(Math.abs(px)>S.ROOM.x-1.5||Math.abs(pz)>S.ROOM.z-1.5||B.some(b=>!b.hide&&px>b.x0-.6&&px<b.x1+.6&&pz>b.z0-.6&&pz<b.z1+.6&&b.y0<1.6)||S.inGrass({x:px,y:0,z:pz}))continue;const e=[cx-px,1.6,cz-pz],l=Math.hypot(...e);if(S.rayDist({x:px,y:.8,z:pz},{x:e[0]/l,y:e[1]/l,z:e[2]/l},l,.1)<l-.3)continue;if(P.some(q=>Math.hypot(q[0]-px,q[1]-pz)<2.2))continue;P.push([px,pz])}}
                 T.actors.forEach((q,i)=>{if(i){const k=PP[i-1];Object.assign(q.p,{x:k?k[0]:0,y:hide||!k?-60:0,z:k?k[1]:0,face:a+i,ground:true,mode:'toy'});Object.assign(q.o,{x:q.p.x,y:q.p.y,z:q.p.z});if(q.tag)q.tag.scale.set(1e-4,1e-4,1)}});T.set(a,b,5);if(hide)T.draw(0);else for(let i=0;i<14;i++)T.draw(.03)}""",[x,y,z,yaw,pit,m,hide]); im.append(np.array(Image.open(io.BytesIO(g.screenshot())).convert('RGB')))
            Image.fromarray(im[0]).save(f'/tmp/{pre}_{m}{i}.png'); L=[lab(k) for k in im]; d=np.sqrt(((L[0]-L[1])**2).sum(-1)); d[:, :][300:,430:670]=0; mk=d>7; A.append((m,i,round(float(d[mk].mean()),1),int(mk.sum()),round(float(np.hypot(L[1][...,1],L[1][...,2]).mean()),1)))
            c=lambda q:np.hypot(q[...,1],q[...,2]); print(*A[-1],'toy strength',round(float(c(L[0])[mk].mean()),1)); TS=globals().setdefault('TS',[]); TS.append(float(c(L[0])[mk].mean())); RS=globals().setdefault('RS',[]); far=c(L[1])[200:340]; RS.append(float(far.mean()))
        g.evaluate("document.getElementById('quit').click()")
    print('toy',round(np.mean(TS),1),'room where toys stand',round(np.mean(RS),1),'ratio',round(np.mean(TS)/np.mean(RS),2)); print('mean contrast',round(np.mean([a[2] for a in A]),1),'room colour strength',round(np.mean([a[4] for a in A]),1))
W=Image.new('RGB',(2200,2480))
for j,m in enumerate(V):
    for i in (0,1): W.paste(Image.open(f'/tmp/{pre}_{m}{i}.png'),(i*1100,j*620))
W.save(f'/tmp/{pre}.png')
