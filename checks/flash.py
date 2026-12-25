"""Steps through a program and counts WCAG general flashes (over 3 a second), per screen block and in the worst 10-degree window; the limit is a quarter of that window.
flash.py [program t0 t1] looks at one stretch; alone, at the stretches where most happens. Crash's ledge, which flashes on purpose, is in logic.py."""
from lib import *
JS="""async([prog,t0,t1,control])=>{const cv=document.querySelector('#c'),gl=cv.getContext('webgl2');
__sc.start(prog);if(t0)__sc.seek(t0);
const W=cv.width,H=cv.height,LV=6,w=W>>LV,h=H>>LV,tx=gl.createTexture(),fb=gl.createFramebuffer(),px=new Uint8Array(w*h*4);
const lin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};
let now=performance.now()+1000,n=0,prev=null;const B=w*h,ext=new Float32Array(B),dir=new Int8Array(B),hits=Array.from({length:B},()=>[]);
let win=0,winT=0,worstArea=0,worstT=0,maxJump=0,jumpT=0,minM=9,maxM=0;
while(__sc.s.mode===prog&&__sc.s.t<t1){now+=1000/60;const t=__sc.s.t;__sc.frame(now);n++;
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tx);gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(control&&n%12<6){gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT)}gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGB8,0,0,W,H,0);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,LV);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
 let m=0,area=0;for(let i=0;i<B;i++){const L=.2126*lin(px[i*4])+.7152*lin(px[i*4+1])+.0722*lin(px[i*4+2]);m+=L/B;
  if(n===1)ext[i]=L;const d=L-ext[i];
  if(dir[i]>=0&&d>0||dir[i]<=0&&d<0){if(Math.abs(d)>=.1&&dir[i]===0){dir[i]=Math.sign(d);hits[i].push(t);ext[i]=L}else if(dir[i]!==0)ext[i]=L}
  else if(Math.abs(d)>=.1){dir[i]=Math.sign(d);hits[i].push(t);ext[i]=L}
  while(hits[i].length&&hits[i][0]<t-1)hits[i].shift();if(hits[i].length>6)area++}
 for(let y=0;y+4<=h;y+=2)for(let x=0;x+5<=w;x+=2){let c=0;for(let j=0;j<4;j++)for(let i=0;i<5;i++)if(hits[(y+j)*w+x+i].length>6)c++;if(c/20>win){win=c/20;winT=t}} // 10 degrees of view, about 341x256 px
 if(area/B>worstArea){worstArea=area/B;worstT=t}
 if(prev!==null&&Math.abs(m-prev)>maxJump){maxJump=Math.abs(m-prev);jumpT=t}prev=m;minM=Math.min(minM,m);maxM=Math.max(maxM,m);
 if(n%240===0)await new Promise(r=>setTimeout(r,0))}
if(gl.getError()||maxM===0)throw Error('capture failed');return{prog,control,t0,frames:n,endT:+__sc.s.t.toFixed(1),mode:__sc.s.mode,blocksOver3FlashesPct:+(worstArea*100).toFixed(1),worstT,worstWindowPct:+(win*100).toFixed(0),winT:+winT.toFixed(1),maxMeanJump:+maxJump.toFixed(4),jumpT:+jumpT.toFixed(1),meanMin:+minM.toFixed(4),meanMax:+maxM.toFixed(4)}}"""
A=sys.argv[1:]; W=[(A[0],float(A[1]),float(A[2]),False)] if A else [("temple",10,38,False),("temple",112,140,False),("temple",142,170,False),("temple",190,220,False),("acid",10,38,False),("acid",125,155,False),("crash",40,70,False),("crash",150,180,False),("lock",95,109,False),("crash!",150,180,False),("crash!",195,225,False),("temple!",94,124,False),("acid",40,43,True)]
with browser() as b:
    for w in W:
        g=page(b,"#high"+"!"*w[0].endswith("!"),viewport={"width":1280,"height":720}); r=g.evaluate(JS,[w[0].strip("!"),*w[1:]]); n=r["worstWindowPct"]; g.close()
        if w[3]: ok("a strobe put in on purpose is caught",n>90,f"{n}%")
        else: ok(f"{w[0]} {w[1]:.0f}-{w[2]:.0f} s: no flashing",n<=25 and r["frames"]>60,f"worst window {n}% at {r['winT']} s, largest step in the mean {r['maxMeanJump']} at {r['jumpT']} s")
done()
