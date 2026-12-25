"""The scripts and the rules behind them, with no pictures: timelines, Endless, the ledge, and how quality follows the device."""
from lib import *
VISITS="""()=>{const S=__sc,R={};for(const m in S.PROG){let odd=0,bad=0,late=0,off=0,len=[],same=0,stage=S.PROG[m].wait.map(()=>[]),prev='';const ids=l=>l.map(x=>x[1]).filter(x=>!x.startsWith('b_'));for(let n=0;n<200;n++){const v=S.visit(m,n);len.push(v.len);
 for(const k of['keys','cues','forms'])v[k].forEach((x,i)=>{if(!(x[0]>=0&&x[0]<=v.len)||i&&x[0]<v[k][i-1][0])bad++});v.cues.forEach(([t,id],i)=>{const c=v.cycles.find(c=>Math.abs(c.t-t)<.01||Math.abs(c.t+c.pat[0][0]-t)<.01);if(id.startsWith('b_')&&!c)bad++;if(i&&v.cues[i-1][0]+S.VBUF()[v.cues[i-1][1]].duration-.2>t)late=Math.max(late,v.cues[i-1][0]+S.VBUF()[v.cues[i-1][1]].duration-.2-t)});const O=v.odd?S.PROG[m].maybe.keys:[];odd+=!!v.odd;const E=[...new Set([...O,...S.PROG[m].keys,...S.PROG[m].cues,...S.PROG[m].forms].map(x=>x[0]))].sort((a,b)=>a-b);E.forEach((t,i)=>{if(i&&v.at(t)<=v.at(E[i-1]))bad++});S.PROG[m].wait.forEach(([t],i)=>stage[i].push(v.at(t)-v.at(t-.001)));if(Math.abs(v.len-S.PROG[m].len)>S.PROG[m].len*.08+.01)bad++;
 for(const c of v.cycles){const L=c.pat.reduce((a,x)=>a+x[0],0);if(Math.abs(L-(c.end-c.t))>.01)off++}
 if(m==='crash')for(const[t,f]of v.forms)if(+f&&t&&!v.cycles.some(c=>Math.abs(c.t-t)<.02||Math.abs(c.t+c.pat[0][0]-t)<.02))off++;
 if(m==='down')for(const[id,o]of[['d_tight',-.4],['d_more',-.4],['d_max',-.4],['d_free',6.3]]){const t=v.cues.find(c=>c[1]===id)[0];if(!v.cycles.some(c=>c.pat[1]?.[1]===1&&c.pat[1][2]===1&&Math.abs(c.t+o-t)<.02))off++}
 if(ids(v.cues)+''!==ids(S.PROG[m].cues)+'')bad++;
 for(let i=1;i<v.cycles.length;i++)if(v.cycles[i].t<v.cycles[i-1].end-1e-6)bad++;
 for(let t=0;t<v.len;t+=2){const o=S.varied(v,S.paramsAt(v,t),t);const f=v.forms.filter(x=>x[0]<=t).at(-1)?.[1];for(const k in o){let[a,b]=S.P[k];if(k==='gather'&&f!=='eye')b=1;if(!(o[k]>=a-1e-9&&o[k]<=b+1e-9))bad++}}
 const u=JSON.stringify([v.keys.map(k=>k[0]),v.wander.map(w=>w.u)]);if(u===prev)same++;prev=u}
 R[m]={odd:S.PROG[m].maybe?odd:100,bad,late,off,still:stage.filter(x=>Math.max(...x)-Math.min(...x)<2).length,same,len:[Math.min(...len),Math.max(...len)].map(Math.round)}}return R}"""
LEGS="""()=>{const S=__sc;let bad=0,seam=0;for(let n=0;n<200;n++){const v=S.leg(n),w=S.leg(n+1),a=S.varied(v,S.paramsAt(v,v.len),v.len),b=S.varied(w,S.paramsAt(w,0),0);if(v.cues.length||a.world||b.world||a.heart||a.kind===b.kind)bad++;
 for(const k of['light','fold','spin','fall','sink'])seam=Math.max(seam,Math.abs(a[k]-b[k]))}return{bad,seam}}"""
LEDGE="""async kind=>{__sc.start('crash');__sc.seek(__sc.P0.bout-1);const hold=on=>__sc.grip(on),B=__sc.P0.bout;let n=0,was=1;const go=s=>{n=0;return run(s,()=>{const h=__sc.s.flk>1.5;if(h&&!was)n++;was=h},1000/60)},r={};
 await go(2);r.waits=__sc.s.t-B<.1&&!__sc.s.done;
 if(kind==='nobody'){await go(6);r.falls=__sc.s.done}
 if(kind==='hold'){hold(true);await go(6);r.rate=n/6;hold(false);await go(1);r.falls=__sc.s.done;hold(true);await go(1);r.once=!__sc.s.held}
 if(kind==='tap'){hold(true);await go(.5);hold(false);await go(.5);r.stays=!__sc.s.done}
 if(kind==='long'){hold(true);await go(46);r.falls=__sc.s.done}
 if(kind==='again'){for(let i=0;i<50&&!__sc.s.done;i++){hold(true);await go(1.2);hold(false);await go(.1)}r.falls=__sc.s.done}
 if(kind==='blur'){hold(true);await go(3);dispatchEvent(new Event('blur'));await go(.5);r.falls=__sc.s.done&&!__sc.s.held}return r}"""
# a pretend device: how long a picture takes at each step, on a screen of `hz`. Says where quality settles and how often it moves once it has
KEEP="""([hz,cost,kind])=>{const S=__sc,F=S.Field,own=(o,k,d)=>Object.defineProperty(o,k,{configurable:true,...d});let tier=2,near=[3,3],moves=0,asks=0;__sc.start(kind<0?'crash':'temple');
 const real=F;own(F,'tier',{get:()=>tier,set:v=>{tier=Math.min(5,Math.max(0,v));moves++}});own(F,'near',{get:()=>near[F.X.kind],set:v=>{near[F.X.kind]=Math.min(6,Math.max(0,v));moves++}});own(F,'spare',{get:()=>F.X.world>.3&&near[F.X.kind]<6});F.timed=()=>c();F.step=()=>{};
 const c=()=>eval(cost),tick=1000/hz;F.X.world=kind<0?0:1;F.X.kind=Math.max(0,kind);F.S.still=0;let late=0;const go=n=>{for(let i=0;i<n;i++){let g=Math.max(1,Math.ceil(c()/tick-.02))*tick;if(kind>=0)while(g<10.5)g+=tick;S.keepUp(g+Math.sin(i*7)*.3);if(S.Q.ask){asks++;S.tryFiner(.016)}late=g}};
 go(9000);const a=moves;go(9000);return{tier,near:near[F.X.kind],late:+late.toFixed(1),restless:moves-a,asks}}"""
with browser() as b:
    g=page(b,init=STEP)
    for m,r in g.evaluate(VISITS).items(): ok(f"{m}: 200 visits in order, every stage moves, the coin is fair, words and numbers stay on the breath, no line over another",not r["bad"] and not r["late"] and not r["off"] and not r["still"] and not r["same"] and 80<=r["odd"]<=120,f"{r['len'][0]}-{r['len'][1]} s "+str({k:r[k] for k in('bad','late','off','still','odd')}))
    r=g.evaluate(LEGS); ok("Endless: silent, alternates, and each leg takes over from plain static",not r["bad"] and r["seam"]<.05,f"seam {r['seam']:.3f}")
    for k,want in {"nobody":"falls by itself","hold":"flashes under 10 a second, falls on letting go, once","tap":"a tap is not a hold","long":"held for 45 s, it falls","again":"held in pieces, it falls too","blur":"leaving the window lets go"}.items():
        r=g.evaluate(LEDGE,k); g.evaluate("__sc.stop()"); ok("ledge: "+want,all(r.values()) and r.get("rate",5)<=10.5,str(r))
    # screen, ms per picture, world (-1 none), what must come of it
    for name,hz,cost,kind,good in(
        ("a fast phone goes to full quality",120,"3",0,lambda r:r["near"]==0),
        ("a phone that can almost do it settles",120,"17.5-near[0]*2",0,lambda r:r["late"]<17 and r["restless"]<=2),
        ("a slow phone keeps 60",60,"30-near[0]*4",0,lambda r:r["late"]<17 and r["restless"]<=2),
        ("the water is judged by itself",60,"26-near[1]*4",1,lambda r:r["late"]<17 and r["restless"]<=2),
        ("nobody is left at 30",60,"26-tier*4",-1,lambda r:r["late"]<17 and r["restless"]<=2),
        ("static on a fast PC goes to full quality",60,"4",-1,lambda r:r["tier"]==0),
        ("a 30 Hz screen is not a slow device",30,"5",-1,lambda r:r["tier"]<=3 and r["restless"]==0),
        ("a 50 Hz TV is not either",50,"6",0,lambda r:r["restless"]==0)):
        h=page(b); r=h.evaluate(KEEP,[hz,cost,kind]); ok("quality: "+name,good(r),str(r)); h.close()
    for k,v in(("tier2","[2.5]"),("tier2","[99]"),("tier2",'["x"]'),("near5","[9,-3]"),("scene",'"constructor"'),("lab.temple",'{"world":"x","hue":9}'),("vol",'"a"'),("vset","77")):
        h=page(b,init=f"localStorage['sc.{k}']='{v}'"); h.evaluate("__sc.start('lab')"); time.sleep(.3); ok(f"survives {k}={v}",h.evaluate("__sc.s.mode")=="lab"); h.close()
done()
