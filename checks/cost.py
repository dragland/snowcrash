"""Not a test: ms of GPU per picture at a phone's shape, at quality steps 0 2 4 6. cost.py [page...] compares pages."""
from lib import *
import lib
JS="""async([m,T,n])=>{const F=__sc.Field;__sc.start(m);__sc.seek(T-1);let k=performance.now()+1e4;for(let i=0;i<60;i++){k+=1000/60;__sc.frame(k)}F.tier=0;F.near=n;F.cost(3);const r=[];for(let i=0;i<5;i++)r.push(F.cost(24));return +r.sort((a,b)=>a-b)[2].toFixed(2)}"""
with browser() as b:
    for u in sys.argv[1:] or [os.environ["PAGE"]]:
        lib.PAGE="file://"+str(pathlib.Path(u).resolve())
        for m,T in(("temple",24),("temple",122),("acid",24),("acid",140)):
            g=page(b,"#same",**PHONE); time.sleep(1); print(u[-40:],m,T,[g.evaluate(JS,[m,T,n]) for n in(0,2,4,6)],flush=True); g.close()
