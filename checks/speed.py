"""In real time, with sound: 60 even pictures a second at 4K, and on a phone screen that changes between 120 and 60 Hz. Run it alone."""
from lib import *
LIVE="""async([m,t0,sec])=>{__sc.start(m);await new Promise(r=>setTimeout(r,300));const A=__sc.A,an=A.ac.createAnalyser();an.fftSize=2048;A.out.connect(an);const d=new Float32Array(2048);__sc.seek(t0);await new Promise(r=>setTimeout(r,1200));
const f=[];let l=0,st=performance.now(),sum=0,n=0,pk=0;await new Promise(res=>{const go=x=>{if(l)f.push(x-l);l=x;an.getFloatTimeDomainData(d);for(const v of d){sum+=v*v;n++;pk=Math.max(pk,Math.abs(v))}performance.now()-st<sec*1000?requestAnimationFrame(go):res()};requestAnimationFrame(go)});
f.sort((a,b)=>a-b);return{avg:+(f.reduce((a,b)=>a+b)/f.length).toFixed(2),late:f.filter(x=>x>25).length,peak:+pk.toFixed(2),dB:Math.round(10*Math.log10(sum/n+1e-12))}}"""
SCREEN="""{let q=[],hz=120,n=0;window.HZ=h=>hz=h;window.requestAnimationFrame=f=>{q.push(f);return ++n};let next=performance.now();const c=new MessageChannel();c.port1.onmessage=()=>{const t=performance.now();if(t>=next){next=Math.max(next+1000/hz,t-4);const r=q;q=[];for(const f of r)f(t)}setTimeout(()=>c.port2.postMessage(0),0)};c.port2.postMessage(0)}"""
with browser() as b:
    for m,t in(("temple",44),("temple",106),("temple",116),("acid",60),("acid",140),("crash",150),("crash",176),("endless",60)):
        g=page(b,"#same!",viewport={"width":3840,"height":2160}); r=g.evaluate(LIVE,[m,t,6]); ok(f"{m} {t} s at 4K",r["avg"]<17.2 and r["late"]<=2 and r["peak"]<1 and r["dB"]>-60,str(r)); g.close()
    g=page(b,"#same",init=SCREEN,**PHONE); g.evaluate("()=>{window.N=0;const s=__sc.Field.step;__sc.Field.step=function(d){N++;return s.call(this,d)};__sc.start('acid')}"); time.sleep(1); g.evaluate("__sc.seek(45)"); time.sleep(3)
    for hz in(120,60,120):
        g.evaluate(f"HZ({hz})"); time.sleep(1); a=g.evaluate("N"); t=time.time(); time.sleep(4); n=(g.evaluate("N")-a)/(time.time()-t); ok(f"a phone at {hz} Hz",56<n<64,f"{n:.0f} pictures a second")
done()
