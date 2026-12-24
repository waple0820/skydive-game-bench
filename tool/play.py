# usage: play.py <dir> <seed> [level,level…|all] [lag seconds] [time limit per level]
import sys,time,json
from playwright.sync_api import sync_playwright
R,seed=sys.argv[1],sys.argv[2]; only=sys.argv[3] if len(sys.argv)>3 else 'all'; lag=float(sys.argv[4]) if len(sys.argv)>4 else 0; cap=float(sys.argv[5]) if len(sys.argv)>5 else 150; O=R+'/shot/s'+seed+'_'
html=open(R+'/index.html',encoding='utf-8').read(); tail='  ranks();\n})();'; assert html.count(tail)==1 and html.count('var SEED = 1;')==1; html=html.replace('var SEED = 1;',f'var SEED = {int(seed)};')
html=html.replace(tail,'  ranks();\nwindow.__t={run:()=>run,LV,TEST,rng};\n})();').replace('</body>','<script>'+open(R+'/tool/bots.js',encoding='utf-8').read()+'</script></body>')
MOCK='window.__db=[];window.artifactData={collection:()=>({list:async()=>({records:__db.map(value=>({value})),nextCursor:null}),create:async v=>{__db.push(v)}})}'
mids={'02':5,'30':.1,'34':.15,'35':.2,'36':.2,'37':.1,'38':.1,'39':.1,'40':.05,'28':.3,'48':.1,'33':.2,'50':2,'19':8}
def play(pg,name):
    t=time.time(); n=0; held=set(); info=''; miss=0; mid=False
    while time.time()-t<cap:
        st=pg.evaluate('()=>{const r=__t.run();if(!r)return {gone:1};const b=document.getElementById("cv").getBoundingClientRect();return {over:r.over,wait:r.wait>0,far:r.over?r.res[r.i].state:"",steps:r.steps,miss:r.miss,info:r.game.info(),a:r.over?null:__o.next(),b:[b.left,b.top,b.width/1200]}}')
        if st.get('gone') or st['over']:
            for x in held: pg.keyboard.up(x)
            return st.get('far')=='pass',time.time()-t,st.get('steps'),n,st.get('miss'),info
        if st['wait']: t=time.time(); pg.wait_for_timeout(20); continue
        info=st['info']; a=st['a']; X,Y,k=st['b']; c=lambda q:(X+q[0]*k,Y+q[1]*k)
        if not mid and time.time()-t>mids.get(name,4): mid=True; pg.screenshot(path=O+name+'_mid.png')
        if 'h' in a:
            for x in held-set(a['h']): pg.keyboard.up(x)
            for x in set(a['h'])-held: pg.keyboard.down(x); n+=1
            held=set(a['h'])
            if 'k' in a: pg.keyboard.press(a['k']); n+=1
            else: pg.wait_for_timeout(5)
            continue
        if 'w' in a: pg.wait_for_timeout(5 if not lag else int(lag*400)); continue
        if lag: pg.wait_for_timeout(int(lag*1000))
        if 'c' in a: pg.mouse.click(*c(a['c'])); n+=1
        elif 'm' in a: pg.mouse.move(*c(a['m']))
        elif 'k' in a: pg.keyboard.press(a['k']); n+=1
        elif 'd' in a: pg.mouse.move(*c(a['d'][:2])); pg.mouse.down(); pg.mouse.move(*c(a['d'][2:]),steps=2); pg.mouse.up(); n+=1
    pg.screenshot(path=O+name+'_stuck.png'); return False,time.time()-t,st['steps'],n,st['miss'],info
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]; pg.add_init_script(MOCK)
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.route('http://bench.test/',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8')); pg.goto('http://bench.test/'); pg.evaluate(f'window.__lag={lag}*1.3||.03'); pg.wait_for_timeout(6000); pg.screenshot(path=O+'home.png',full_page=True)
    names=pg.evaluate('__t.LV.map(l=>l.name)'); print(names if only=='all' else '')
    todo=range(len(names)) if only=='all' else [int(x)-1 for x in only.split(',')]
    if only=='all': pg.click('#go')
    for i in todo:
        if only!='all': pg.evaluate('i=>{document.querySelectorAll(".lib button")[i].click()}',i)
        pg.wait_for_timeout(900); pg.screenshot(path=O+f'{i+1:02d}.png'); r=play(pg,f'{i+1:02d}')
        print(i+1,names[i],'PASS' if r[0] else 'FAIL','%.1fs'%r[1],'steps',r[2],'sent',r[3],'miss',r[4],r[5],flush=True)
        if not r[0]: pg.click('#skip'); pg.click('#skip')
        try: pg.wait_for_function(f'()=>{{const r=__t.run();return !r||r.i!=={i}}}',timeout=9000)
        except Exception as e: print('no advance',e)
    if only=='all':
        pg.wait_for_timeout(300); print(pg.inner_text('#sum').replace('\n',' ')); pg.click('#send'); print(pg.inner_text('#msg')); pg.fill('#name','Test machine'); pg.click('#send'); pg.wait_for_timeout(300); print(pg.inner_text('#msg'),len(json.dumps(pg.evaluate('__db[0]')))); pg.screenshot(path=O+'over.png',full_page=True); pg.click('#tohome'); pg.click('.more'); pg.wait_for_timeout(300); pg.screenshot(path=O+'rank.png',full_page=True)
    print('errs',errs); b.close()
