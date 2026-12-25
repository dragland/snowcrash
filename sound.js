/* s=StaticSound.create(ctx,out,{seed}); each frame p=s.update(state,dt); s.voice(buf,{near,db}); s.dispose().
   state: speed (expansion rate, 1/s, + = towards you), turn (rotations/s), coherence 0..1, breath 0..1, breathe 0..1 (how much breath shows),
          gather 0..1, light 0..1, level 0..1, tone 0..1 (a chord out of the hiss), order 0..1 (pulls it onto one note's harmonics), heart 0..1, bpm.
   update returns what the picture should show at this instant: {beat 0..1, voice 0..1}. */
const StaticSound=(()=>{
const SPAN=3.8;          // ln(edge radius / centre radius) of the picture, so a crest passes the ears as the grain passes the edge
const STAGES=6,LO=140,OCT=5.2,REST={speed:0,turn:0,coherence:0,breath:0,breathe:0,gather:0,light:.6,level:0,tone:0,order:0,heart:0,bpm:56};
const hump=x=>x<=0||x>=1?0:Math.sin(Math.PI*Math.pow(x,1.35))**2;
const beatShape=q=>q<0?0:q<.05?q/.05:Math.exp(-(q-.05)/.13);

function create(ctx,out,{seed}){
 let r=seed>>>0;const rnd=()=>{r=r+0x6D2B79F5|0;let t=Math.imul(r^r>>>15,1|r);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/2147483648-1};
 const sr=ctx.sampleRate,gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;if(to)g.connect(to);return g};
 const filt=(type,f,Q,to)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=Q;if(to)b.connect(to);return b};
 const shaper=(c,to)=>{const w=ctx.createWaveShaper();w.curve=Float32Array.from(c);w.connect(to);return w};
 // straight below 0.7, rounds off above it, so it cannot clip
 const curve=[];for(let i=0;i<4097;i++){const x=i/2048-1,a=Math.abs(x);curve.push(Math.sign(x)*(a<.7?a:.7+.25*Math.tanh((a-.7)/.25)))}
 const lim=shaper(curve,out),world=gain(1,lim);
 // 12 s pink, stereo, seamless, -20 dBFS rms
 const N=sr*12|0,X=sr|0,buf=ctx.createBuffer(2,N,sr);
 for(let c=0;c<2;c++){const o=buf.getChannelData(c),t=new Float32Array(N+X);let a=0,b=0,d=0,e=0;
  for(let i=0;i<N+X;i++){const w=rnd();a=.99765*a+w*.099046;b=.963*b+w*.2965164;d=.57*d+w*1.0526913;t[i]=a+b+d+w*.1848}
  for(let i=0;i<N;i++){o[i]=i<X?t[i]*Math.sqrt(i/X)+t[N+i]*Math.sqrt(1-i/X):t[i];e+=o[i]*o[i]}
  const k=.1/Math.sqrt(e/N);for(let i=0;i<N;i++)o[i]*=k}
 const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.start();
 const dip=filt('peaking',1700,.4,world),room=gain(1,dip),pump=gain(1,room);
 const body=gain(0,pump),bodyF=filt('lowpass',800,.3,body),bodyHP=filt('highpass',45,.5,bodyF);src.connect(bodyHP);
 const split=ctx.createChannelSplitter(2);src.connect(split);
 const streamG=gain(0,pump),bands=[];
 for(let i=0;i<STAGES;i++){const b={side:[]};for(const s of[0,1]){const p=ctx.createStereoPanner(),g=gain(0,p),f=filt('bandpass',LO,1,g);p.connect(streamG);split.connect(f,s);b.side.push({p:p.pan,g:g.gain,f})}bands.push(b)}
 const songG=gain(0,pump),song=[[55,55],[82.4,110],[110,165],[164.8,220],[220,275],[277.2,330],[329.6,385],[493.9,495]].map(([f,pure],i)=>{const p=ctx.createStereoPanner(),g=gain(0,p),b=filt('bandpass',f,70,g);p.pan.value=(i%2?1:-1)*i*.11;p.connect(songG);src.connect(b);return{f,pure,g:g.gain,b:b.frequency}});let sung=0;
 // small speakers cannot play the fundamental, so its 2nd and 3rd harmonics carry it
 const heartOut=gain(1,world);
 const vo=gain(1,lim),prox=filt('lowshelf',190,.7,vo),hp=filt('highpass',70,.5,prox);prox.gain.value=2.5;
 const alive=gain(1,lim);
 const ir=ctx.createBuffer(2,sr*2.2|0,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const u=i/sr,a=Math.exp(-u*1.6);l+=(rnd()-l)*a;d[i]=l*Math.exp(-u*2.6)*Math.min(1,u/.02)}}
 const conv=ctx.createConvolver();conv.buffer=ir;conv.connect(gain(.9,alive));const tail=gain(1,conv);

 const last=new Map();let age=1,st={...REST},ph=0,ang=0,next=-1,beats=[],said=[],live=new Set(),hush=-1;
 const thud=ctx.createPeriodicWave(Float32Array.of(0,0,0,0),Float32Array.of(0,1,.55,.3),{disableNormalization:true});
 const now=()=>ctx.currentTime,to=(p,v,k)=>p.setTargetAtTime(v,now(),k),
  // the audio thread pays for every scheduled change
  glide=(p,v,k)=>{const o=last.get(p);if(o!==undefined&&Math.abs(v-o)<=Math.abs(o)*.004+1e-5)return;last.set(p,v);to(p,v,k)};
 const heard=()=>now()-(ctx.outputLatency||0);
 function thump(at,a,f){const o=ctx.createOscillator(),g=gain(0,heartOut);
  o.setPeriodicWave(thud);o.frequency.setValueAtTime(f*1.35,at);o.frequency.exponentialRampToValueAtTime(f,at+.09);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(a,at+.03);g.gain.setTargetAtTime(0,at+.03,.075);o.connect(g);o.start(at);o.stop(at+.7)}

 function update(s,dt){st={...REST,...s};
  age+=dt;const go=age>=.045;if(go)age=0;const n=now(),k=.07,co=clamp(st.coherence),ga=clamp(st.gather),li=clamp(st.light),bd=clamp(st.breathe),b=clamp(st.breath),sp=st.speed;
  const flowing=ease(Math.abs(sp)/.16),stream=co*flowing,L=clamp(st.level),talking=n<hush;
  // an approaching sound gains highs faster than lows
  const cut=clamp(260*Math.pow(2,4.1*li+1.1*(1-co)+bd*(1.5*b-.6)+1.6*ga),120,12000);
  if(go){
  glide(bodyF.frequency,cut,k);
  glide(body.gain,L*(1-.72*stream)*Math.pow(2,bd*(1.5*b-.9))*(1+.9*ga)*.5*Math.pow(1200/clamp(cut,500,9000),.22),k);
  glide(streamG.gain,L*stream*(1+1.5*ga)*.95*(.55+.45*clamp(Math.abs(sp)/.35)),k);
  }
  ph=(ph+dt*sp*(1+1.5*ga)/SPAN)%1;if(ph<0)ph++;
  ang=(ang+dt*TAU*st.turn)%TAU;const lean=Math.sin(ang)*Math.min(.55,Math.abs(st.turn)*3);
  if(go)bands.forEach((B,i)=>{const x=(ph+i/STAGES)%1,f=Math.min(LO*Math.pow(2,x*OCT*(.55+.45*li)),9000),wrap=B.x!==undefined&&Math.abs(x-B.x)>.5;B.x=x;
   B.side.forEach((c,j)=>{const w=(j?1:-1)*ease(x*1.15)*.95*(1-.75*ga);
    if(wrap){c.f.frequency.cancelScheduledValues(n);c.f.frequency.setValueAtTime(f,n)}else to(c.f.frequency,f,.05);
    glide(c.f.Q,.8+2.6*co,.1);glide(c.g,hump(x)*(.55+.45*x),.04);glide(c.p,clamp(w+lean,-1,1),.05)})});
  if(go){glide(dip.gain,talking?-15:0,talking?.09:.5);glide(room.gain,talking?.45:1,talking?.12:.6)}
  if(go){sung+=.045;glide(songG.gain,L*clamp(st.tone)*5,.3);if(st.tone>.01)song.forEach((v,i)=>{const f=v.f+(v.pure-v.f)*clamp(st.order);glide(v.g,(.35+.65*Math.sin(sung*(.11+.023*i)+i*1.7)**2)*Math.pow(110/v.f,.35),.4);glide(v.b,f*(1+.004*(1-.8*clamp(st.order))*Math.sin(sung*.3+i)),.3)})}
  if(st.heart>.01){const T=60/clamp(st.bpm,40,80);if(next<n-.5)next=n+.1;
   while(next<n+.35){const a=.2*st.heart,at=Math.max(next,n);thump(at,a,50);thump(at+.29,a*.55,58);
    const m=.22*st.heart;for(const[d,w]of[[0,1],[.29,.5]]){pump.gain.setTargetAtTime(1+m*w,at+d,.025);pump.gain.setTargetAtTime(1,at+d+.09,.12)}
    beats.push([at,st.heart]);next+=T}}
  else next=-1;
  const h=heard();while(beats.length&&h-beats[0][0]>1.5)beats.shift();while(said.length&&h>said[0].end+.1)said.shift();
  let e=0,v=0;for(const[t0,a]of beats)e=Math.max(e,a*beatShape(h-t0),a*.55*beatShape(h-t0-.29));
  for(const q of said){const i=(h-q.t0)*50|0;if(i>=0&&i<q.env.length)v=Math.max(v,q.env[i])}
  return{beat:e,voice:v}}

 // Sets each line to the same active-speech level.
 function voice(buffer,{near=.6,db=0}={}){
  const x=buffer.getChannelData(0),w=buffer.sampleRate/50|0,env=[];let pk=0;
  for(let i=0;i<x.length;i+=w){let e=0;for(let j=i;j<Math.min(i+w,x.length);j++){e+=x[j]*x[j];pk=Math.max(pk,Math.abs(x[j]))}env.push(Math.sqrt(e/w))}
  const top=Math.max(...env,1e-6),act=env.filter(v=>v>top*.1),rms=Math.sqrt(act.reduce((a,v)=>a+v*v,0)/act.length);
  const g0=Math.min(.115/rms,.66/pk)*Math.pow(10,db/20),n=now()+.01,t0=n+.06,D=buffer.duration,end=t0+D;
  const s=ctx.createBufferSource();s.buffer=buffer;const p=ctx.createStereoPanner();p.connect(hp);
  const dry=gain(0,p),tl=gain(0,tail);s.connect(dry);s.connect(tl);
  dry.gain.value=g0;tl.gain.value=g0*(.12+(1-near)*.25);
  s.start(t0);live.add(s);s.onended=()=>{live.delete(s);dry.disconnect();p.disconnect();setTimeout(()=>tl.disconnect(),50)};
  hush=Math.max(hush,end);
  said.push({t0,end,env:env.map(v=>clamp(v/top))})}

 function dispose(){for(const s of live)try{s.stop()}catch{}try{src.stop()}catch{}lim.disconnect()}
 return{world,update,voice,dispose,nodes:{vo,alive}}}

return{create}})();
