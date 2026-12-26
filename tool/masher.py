# a player with no eyes: random keys, clicks, drags and mouse moves, 6 a second, for the whole time limit. Also: a player who does nothing.
import sys
from playwright.sync_api import sync_playwright
R=sys.argv[1]
html=open(R+'/index.html',encoding='utf-8').read().replace('  ranks();\n})();','  ranks();\nwindow.__t={run:()=>run,LV,TEST,rng,far,held:()=>held,begin,drop:()=>{run=null}};\n})();')
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.route('http://bench.test/',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8')); pg.goto('http://bench.test/'); pg.wait_for_timeout(500)
    for i in range(50):  # the 2D games; for the 3D ones see tool/3d/play.py ... mash
        r=pg.evaluate('''i=>{const out=[__t.LV[i].name],K=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"," ","d","f","j","k"];for(const mode of["idle","mash","mash","mash"]){__t.begin(i);const R=__t.run(),L=__t.LV[i];R.wait=0;R.t0=performance.now();const G=R.game,rnd=(a,b)=>a+Math.random()*(b-a);let win=null;try{for(let n=0;n<L.limit*120&&!R.over;n++){if(mode==="mash"&&n%20===0){const k=Math.random();if(G.key&&(k<.7||!G.down)){const c=K[Math.floor(Math.random()*K.length)];for(const q of K)delete __t.held()[q];if(Math.random()<.5)__t.held()[c]=true;G.key(c)}else if(G.down){const x=rnd(0,1200),y=rnd(0,640);G.down(x,y,0);if(!R.over&&G.move)G.move(rnd(0,1200),rnd(0,640));if(!R.over&&G.up)G.up(x,y)}if(L.hover&&!R.over)G.move(rnd(0,1200),rnd(0,640))}if(!R.over&&G.tick)G.tick(1/120);if(R.over)win=Math.round(n/120)}}catch(e){out.push("ERR "+e.message)}out.push(R.over?"WIN "+win+"s":Math.round(100*__t.far(L.name,G))+"%");__t.drop()}return out.join(" | ")}''',i)
        if 'WIN' in r or 'ERR' in r or i%50==0: print(i+1,r)
        else: print(i+1,r)
    print('errs',errs[:5]); b.close()
