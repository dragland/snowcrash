"""Not a test: a row of pictures from one visit, always the same one. stills.py out.png program t... ; PAGE=other.html to compare with another page."""
from lib import *
from PIL import Image
out,m,T=sys.argv[1],sys.argv[2],[float(x) for x in sys.argv[3:]]
JS="""async([m,T,first])=>{if(first){sameDice(+SEED);__sc.start(m);__sc.seek(Math.max(0,T-6))}while(__sc.s.t<T){__sc.Field.near=2;next(1000/60)}return document.querySelector('#c').toDataURL('image/jpeg',.92)}"""
JS=JS.replace("SEED",os.environ.get("SEED","77"))
with browser() as b:
    g=page(b,os.environ.get("LINK","#same"),init=STEP,viewport={"width":400,"height":831},device_scale_factor=1.7); time.sleep(1); I=[picture(g.evaluate(JS,[m,t,i==0])) for i,t in enumerate(T)]
s=Image.new("RGB",(400*len(I),831))
for i,x in enumerate(I): s.paste(x.resize((400,831)),(i*400,0))
s.save(out)
