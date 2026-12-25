"""Pictures that must follow from one another: no jumps while quality changes, none when a world is entered again, and a sea that doesn't slide."""
from lib import *
# compares pictures at 14x29, so that grain doesn't count
EYE="""window.eye=(()=>{const cv=document.querySelector('#c'),mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';return[c,x]},[c,x]=mk(112,232),[,y]=mk(14,29);let p=null;return{diff(){x.drawImage(cv,0,0,112,232);y.drawImage(c,0,0,14,29);const d=y.getImageData(0,0,14,29).data;let e=0,m=0;for(let i=0;i<d.length;i++){if(i%4===3)continue;m+=d[i];if(p)e+=Math.abs(d[i]-p[i])}p=d;return[e/1218,m/1218]}}})();"""
JUMP="""async([m,a,z,seed])=>{sameDice(seed);const F=__sc.Field;__sc.start(m);__sc.seek(a);let n=0,D=[];const at=()=>__sc.s.t;while(at()<z&&__sc.s.mode===m){const i=n++%150===149?n/150%4:-1;if(i===0)F.tier=F.tier?0:2;else if(i>0)F.near=[0,3,5,1][i];next();const[e]=eye.diff();if(n>30)D.push([e,at(),i]);if(n%100===0)await new Promise(r=>setTimeout(r,0))}
const lone=D.map((q,i)=>[q[0]-Math.max(D[i-1]?.[0]??9,D[i+1]?.[0]??9,.5),q[1],q[2]]).sort((a,b)=>b[0]-a[0]);__sc.stop();return lone[0]}"""
AGAIN="""async([first,second])=>{const F=__sc.Field,go=name=>{__sc.start(name);F.nears[0]=F.nears[1]=4},look=()=>{let o=[];while(__sc.s.t<5){next(1000/60);const m=eye.diff()[1];if(F.X.world>.001)o.push(m)}return o.slice(0,20)};F.tier=3;next();
 go(second);const clean=look();__sc.stop();await run(.5);go(first);__sc.seek(38);await run(14);const w=F.X.world;__sc.stop();await run(2);go(second);const dirty=look();return[w,Math.max(...dirty)-Math.max(...clean)]}"""
SEA="""async()=>{sameDice(77);const cv=document.querySelector('#c'),o=[];__sc.start('acid');__sc.seek(44);await run(15,i=>{if(i>=60&&i%5===0)o.push(cv.toDataURL('image/jpeg',.9))});return o}"""
def speed(I):
    from PIL import ImageChops,ImageStat
    V=[]
    for a,c in zip(I,I[1:]):
        P=[]
        for x,y in((40,180),(100,180),(160,180),(60,240),(140,240)):
            t=a.crop((x-20,y-20,x+20,y+20)); P.append(min((ImageStat.Stat(ImageChops.difference(t,c.crop((x-20+i,y-20+j,x+20+i,y+20+j)))).mean[0],abs(i)+abs(j),i,j) for i in range(-10,11) for j in range(-10,11))[2:])
        V.append((sum(p[0]**2+p[1]**2 for p in P)/len(P))**.5*12)
    return sum(V)/len(V),max(V)
with browser() as b:
    g=page(b,init=STEP,viewport={"width":400,"height":831}); JS=EYE+"0"; g.evaluate(JS)
    for m,a,z in(("temple",5,60),("temple",95,150),("temple",165,225),("acid",5,60),("acid",100,150),("acid",180,235)):
        e,t,i=g.evaluate(JUMP,[m,a,z,a*97+11]); ok(f"{m} {a}-{z} s: no lone jump",e<4,f"largest {e:.1f} at {t:.1f} s")
    g.close(); g=page(b,"#!",init=STEP,viewport={"width":400,"height":831}); g.evaluate(JS)
    for m,a,z in(("crash",146,215),("temple",92,125)):
        e,t,i=g.evaluate(JUMP,[m,a,z,a*97+11]); ok(f"{m} {a}-{z} s, the other way: no lone jump",e<4,f"largest {e:.1f} at {t:.1f} s")
    g.close()
    for x,y in(("temple","temple"),("acid","temple"),("acid","acid")):
        g=page(b,"#same",init=STEP,viewport={"width":400,"height":831}); g.evaluate(JS); w,d=g.evaluate(AGAIN,[x,y]); ok(f"{y} after stopping in {x}: nothing of it is left",w>.9 and d<4,f"{d:+.1f}"); g.close()
    g=page(b,"#same",init=STEP,viewport={"width":400,"height":831}); mean,top=speed([picture(x).convert("L").resize((200,416)) for x in g.evaluate(SEA)]); ok("the sea hardly slides",mean<14 and top<30,f"{mean:.0f} px/s, at most {top:.0f}")
done()
