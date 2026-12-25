"""The interface, driven by real taps, keys and mouse, on a phone, a phone on its side, and a desktop."""
from lib import *
JS=lambda g,x:g.evaluate(x)
mode=lambda g:JS(g,"__sc.s.mode"); has=lambda g,s,c:JS(g,f"document.querySelector('{s}').classList.contains('{c}')"); hid=lambda g,s:JS(g,f"document.querySelector('{s}').hidden")
quiet=lambda g:JS(g,"+getComputedStyle(document.querySelector('#cap')).opacity<.01")
touch=lambda w,h:dict(viewport={"width":w,"height":h},has_touch=True,is_mobile=True)
LOCKS="""window.L=[];Object.defineProperty(navigator,'wakeLock',{value:{request:()=>new Promise(r=>setTimeout(()=>{const s={released:false,release(){this.released=true;return Promise.resolve()}};L.push(s);r(s)},60))}});window.held=()=>L.filter(s=>!s.released).length"""
with browser() as b:
    # phone
    g=page(b,**touch(448,851)); time.sleep(2); shot=lambda n:g.screenshot(path=OUT/n); shot("phone_menu.png"); g.tap("#cog"); time.sleep(.4); shot("phone_settings.png")
    for x in("#who","#capb","#stro"): a=g.inner_text(x); g.tap(x); ok(f"{x} changes",g.inner_text(x)!=a)
    g.tap("[data-p=temple]"); time.sleep(2); ok("the menu goes",hid(g,"#menu")); time.sleep(1.2); g.touchscreen.tap(200,300); time.sleep(.6); ok("a touch shows Stop",has(g,"#pill","on")); shot("phone_pill.png"); time.sleep(3.8); ok("which goes by itself",not has(g,"#pill","on"))
    g.touchscreen.tap(200,300); time.sleep(.6); g.tap("#stopb"); time.sleep(.2); ok("Stop stops",mode(g)=="menu"); time.sleep(1.8); ok("and the sound sleeps",JS(g,"__sc.A.ac.state")=="suspended")
    g.tap("[data-p=lab]"); time.sleep(2.2); g.tap("[data-g=acid]"); time.sleep(1.5); shot("phone_lab.png"); g.tap("[data-a=hide]"); time.sleep(.6); ok("the Lab hides, and writes nothing",hid(g,"#lab") and quiet(g)); g.touchscreen.tap(200,200); time.sleep(.2); ok("a tap brings it back",not hid(g,"#lab"))
    JS(g,"{window.K=[];const s=__sc.Field.step;__sc.Field.step=function(d){K.push([__sc.Field.X.kind,__sc.Field.X.world]);return s.call(this,d)}}"); time.sleep(1.5); g.tap("[data-g=temple]"); time.sleep(4); k=JS(g,"K"); ok("one place leaves before the next comes",k[-1][0]==0 and k[-1][1]>.9 and all(q[1]<.03 for p,q in zip(k,k[1:]) if p[0]!=q[0]))
    g.tap("[data-a=exit]"); time.sleep(.3); ok("the Lab stops",mode(g)=="menu")
    g.tap("[data-p=sleep]"); time.sleep(1); JS(g,"__sc.seek(__sc.P0.len-.5)"); time.sleep(1.5); ok("Sleep ends in the dark",mode(g)=="dark"); g.touchscreen.tap(200,300); time.sleep(.3); ok("one tap leaves it",mode(g)=="menu")
    g.tap("[data-p=lock]"); time.sleep(1); JS(g,"__sc.seek(__sc.P0.len-.5)"); time.sleep(2); ok("Lock-in ends in the menu",mode(g)=="menu" and not has(g,"#menu","away"))
    g.set_viewport_size({"width":851,"height":390}); time.sleep(1.5); shot("side_menu.png"); g.tap("#cog"); time.sleep(.4); shot("side_settings.png"); g.tap("[data-p=lab]"); time.sleep(2.2); shot("side_lab.png"); g.close()
    # desktop, and what a remote can do
    g=page(b,init=LOCKS,viewport={"width":1600,"height":900}); time.sleep(2); shot("desk_menu.png"); g.keyboard.press("ArrowRight"); g.keyboard.press("ArrowRight"); ok("arrows move",JS(g,"document.activeElement.dataset.p")=="temple"); JS(g,"document.activeElement.blur()"); time.sleep(4)
    fall=lambda: JS(g,"__sc.Field.S.fall"); a=fall(); g.hover("[data-p=crash]"); time.sleep(2); c=fall(); g.mouse.move(800,300); time.sleep(2.5); ok("the static moves like what you point at, and stops",c>.9 and abs(fall()-a)<.05 and JS(g,"__sc.Field.X.world")==0,f"{a:.2f} {c:.2f} {fall():.2f}")
    g.keyboard.press("ArrowRight"); g.keyboard.press("ArrowRight"); JS(g,"window.B=new Set()")
    for i in range(8): g.keyboard.down("Enter"); time.sleep(.03); JS(g,"B.add(__sc.A.body)")
    g.keyboard.up("Enter"); time.sleep(.3); ok("holding Enter starts it once",JS(g,"B.size")==1); JS(g,"__sc.stop();__sc.start('temple');__sc.stop();__sc.start('temple')"); time.sleep(.4); ok("one screen lock while playing",JS(g,"held()")==1); JS(g,"__sc.stop()"); time.sleep(.3); ok("none in the menu",JS(g,"held()")==0); time.sleep(1.5)
    g.click("#cog"); time.sleep(.3); shot("desk_settings.png"); g.click("[data-p=endless]"); time.sleep(2); g.keyboard.press("Tab"); ok("Tab cannot reach a hidden Stop",JS(g,"document.activeElement.id")!="stopb"); g.keyboard.press("c"); time.sleep(.3); ok("c writes nothing",quiet(g)); g.keyboard.press("c")
    g.mouse.move(100,100); g.mouse.move(300,300); time.sleep(.6); shot("desk_pill.png"); q=g.locator("#fs").bounding_box(); g.mouse.move(q["x"]+9,q["y"]+9); time.sleep(5); ok("Stop waits under the pointer",has(g,"#pill","on")); g.click("#fs"); time.sleep(.6); ok("full screen",JS(g,"!!document.fullscreenElement")); JS(g,"document.exitFullscreen()"); time.sleep(.6); ok("Endless goes on after it",mode(g)=="endless"); g.keyboard.press("Escape"); ok("Esc stops",mode(g)=="menu"); time.sleep(1.8)
    g.click("[data-p=lab]"); time.sleep(2.2); shot("desk_lab.png"); g.keyboard.press("h"); time.sleep(.3); h=hid(g,"#lab"); g.mouse.move(600,600); time.sleep(.2); ok("the mouse brings the Lab back",h and not hid(g,"#lab")); g.close()
    # no wakeLock on a plain http page: the hidden film does it
    g=page(b,init="Object.defineProperty(navigator,'wakeLock',{value:undefined});{const c=document.createElement.bind(document);document.createElement=(t,...a)=>{const e=c(t,...a);if(t==='video')window.film=e;return e}}"); JS(g,"__sc.start('temple')"); time.sleep(2.5); ok("without wakeLock a film plays",JS(g,"!!window.film&&!film.paused&&film.videoWidth===16")); JS(g,"__sc.stop()"); time.sleep(.2); ok("and stops",JS(g,"film.paused")); g.close()
    # losing the graphics
    for m,want in(("endless","endless"),("temple","menu")):
        g=page(b); JS(g,f"__sc.start('{m}')"); time.sleep(1); JS(g,"window.X1=document.querySelector('#c').getContext('webgl2').getExtension('WEBGL_lose_context');X1.loseContext()"); time.sleep(.6)
        try: JS(g,"X1.restoreContext()")
        except Exception: pass
        time.sleep(3.5); ok(f"{m} comes back from a lost GPU as {want}",mode(g)==want); g.close()
with browser(autoplay=False) as b:   # asking the page anything counts as a touch, so it keeps its own notes until the end
    g=page(b,"#endless",ready=False,init="window.notes=[];setInterval(()=>window.__sc?.A&&notes.push([performance.now(),__sc.A.ac.state,__sc.s.t]),100);addEventListener('keydown',()=>window.pressed=performance.now(),true)"); time.sleep(6); g.keyboard.press("ArrowRight"); time.sleep(1); n,at=JS(g,"[notes,pressed]"); q=[x for x in n if x[0]<at]
    ok("the link starts by itself, at full speed though unheard",mode(g)=="endless" and q[-1][1]=="suspended" and q[-1][2]-q[-21][2]>1.7,f"{q[-1][2]-q[-21][2]:.2f} s in 2"); ok("any key gives it sound",n[-1][1]=="running",str(at-n[0][0]))
done()
