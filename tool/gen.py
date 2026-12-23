# every game over many seeds: does it build and draw, and how long does a frame take
import sys
from playwright.sync_api import sync_playwright
R=sys.argv[1]
html=open(R+'/index.html',encoding='utf-8').read().replace('  ranks();\n})();','  ranks();\nwindow.__t={run:()=>run,LV,TEST,rng,posed,shoot,shot};\n})();')
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:400])); pg.route('http://bench.test/',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8')); pg.goto('http://bench.test/'); pg.wait_for_timeout(12000)
    pg.screenshot(path=R+'/shot/top.png'); pg.screenshot(path=R+'/shot/home50.png',full_page=True)
    print(pg.evaluate('''()=>{const o=[];__t.LV.forEach((l,i)=>{let m=0,e='',d=0;for(let k=1;k<=12;k++){const t=performance.now();try{const G=l.make(__t.rng(k*7919+i*104729+13));G.info();if(G.tick)for(let n=0;n<3;n++)G.tick(1/120)}catch(x){e=x.message}m=Math.max(m,performance.now()-t)}try{const c=__t.shot(1200),G=__t.posed(i);__t.shoot(c,G);const t=performance.now();for(let n=0;n<10;n++)__t.shoot(c,G);c.getContext('2d').getImageData(0,0,1,1);d=(performance.now()-t)/10}catch(x){e+=' DRAW '+x.message}o.push(i+1+' '+l.name+' make '+Math.round(m)+' draw '+d.toFixed(1)+' '+e)});return o.join('\\n')}''')); print('errs',errs[:12]); b.close()
