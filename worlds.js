/* Each world has a shader that writes light (rgb, 0..1) and distance (a), and a walk that decides where you are and which way you face.
   walk.step returns your view and, in `un`, the uniforms the shader needs. */
const WORLDS=(()=>{
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec3 ro,ro0;uniform mat3 look,look0;uniform vec2 R,jit;uniform float asp,wt,vivid,order,lung,hour,wide,wide0,hue,carve,haze,swell,petals,grow,thick,curl,wind,sun,iris,core,arr;uniform sampler2D Pre;out vec4 o;
const float FOC=1.2;float pw=0.;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 h2(vec2 p){uvec2 q=uvec2(ivec2(p)+32768);q=q*1664525u+1013904223u;q.x+=q.y*1664525u;q.y+=q.x*1664525u;q^=q>>16u;q.x+=q.y*1664525u;q.y+=q.x*1664525u;q^=q>>16u;return vec3(q>>8u,(q.x^q.y)>>8u)/16777216.;}
vec3 pal(float t){return .5+.5*cos(6.28318*(t+vec3(.0,.33,.67)));}
vec3 soft(vec3 c){c/=1.+dot(c,vec3(.25,.6,.15))*.55;c=max(c,0.);return c/pow(1.+c*c*c,vec3(1./3.));}
vec3 turnHue(vec3 c){float a=hue*6.28318;return max(c*cos(a)+cross(vec3(.57735),c)*sin(a)+vec3(dot(c,vec3(.33333)))*(1.-cos(a)),0.);}
vec2 view(vec2 uv,float k){return(uv*2.-1.)*vec2(asp,1.)/sqrt(min(1.,asp))*k;}
vec3 seen(out float d){vec2 uv=(gl_FragCoord.xy/R-.5)*1.12+.5;d=texture(Pre,clamp(uv,.002,.998)).a;return normalize(look*vec3(view(uv,wide),1.));}
float arrive(float late){return clamp(grow*1.7-.7*late,0.,1.);}
vec2 onto(vec3 p,mat3 m,float k){vec3 v=p*m;return v.z>0.?v.xy/v.z*FOC*FOC/k*sqrt(min(1.,asp))/vec2(asp,1.)*.5+.5:vec2(-9);}
`;
const V={add:(a,b,k=1)=>a.map((x,i)=>x+b[i]*k),len:a=>Math.hypot(...a),unit(a){const l=V.len(a)||1;return a.map(x=>x/l)},cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]};
const FOC=1.2,rand=n=>{let t=Math.imul(n^n>>>15,n|1);t=t+Math.imul(t^t>>>7,t|61)^t;return((t^t>>>14)>>>0)/4294967296};
const frame=(f,up)=>{const x=V.unit(V.cross(up,f)),y=V.cross(f,x);return{x,y,f}},pack=v=>[...v.x,...v.y,...v.f.map(a=>a*FOC)];

/* TEMPLE. A court is a floor with one, two or four stepped wells in it. Another court is at the bottom of each well, or in its wall. Folding the floor onto itself draws every branch at the cost of one.
   checks/walk.js has a hand copy of map(): change both. */
const TEMPLE=HEAD+`
uniform vec4 Ca[10],Cb[10],Cc[10],Cd[10],Co[10];uniform mat3 Cm[10];   // Ca folds, width at the bottom, depth | Cb well x y, half-width, steps | Cc round, sideways, chance, number | Cd monument x y size, ornament | Co where the next court is, its size | Cm which way it faces
uniform mat3 Up;uniform float us,pump,gear,seal;uniform vec3 Off;uniform float size,cone,rush;uniform vec3 deep;
struct M{vec4 u;float d,lv,id,tr,h,late,cut;};bool plain=false;   // cut: how deep into a carved hole
mat3 glaze(float h){float i=floor(fract(h*5.71)*7.);if(i>4.)return i<6.?mat3(.015,.025,.15, .17,.04,.34, .02,.42,.52):mat3(.05,.015,.13, .02,.07,.24, .60,.08,.30);return i<1.?mat3(.02,.10,.50, .88,.82,.70, .02,.50,.58):i<2.?mat3(.20,.05,.50, .02,.55,.60, .90,.45,.55):i<3.?mat3(.01,.33,.36, .90,.38,.30, .92,.84,.68):i<4.?mat3(.84,.78,.68, .05,.14,.60, .62,.10,.38):mat3(.42,.05,.30, .95,.55,.20, .30,.28,.80);}
// x: raised metal, y: which kind, zw: which way its lines run
vec4 litho(vec2 p,float ft,out float seed,out float al){seed=0.;al=0.;float gut=1.;for(int i=0;i<6;i++){vec2 c=floor(p),f=p-c;vec3 r=h2(c+float(i)*71.);if(r.y<.5&&i>0)f.x=fract(f.x*2.);
  vec2 g=min(f,1.-f);float w=max(ft*1.5,.012);gut*=smoothstep(.02,.02+w,min(g.x,g.y)-.012);seed=r.z;float fade=clamp(1.5-ft*14.,0.,1.);
  if(fade<=0.)return vec4(.5*gut,0.,0.,0.);
  if(r.x<.26){float n=6.+floor(r.y*4.)*2.;bool v=r.z<.5;float a=v?f.x:f.y,b=v?f.y:f.x;a+=step(.5,b)*(r.y<.5?1.:0.)/n*.5*smoothstep(0.,.02,abs(b-.5));float l=abs(fract(a*n)-.5);al=b+floor(a*n)*.37;return vec4(mix(.5,smoothstep(.30,.30-w*n,l),fade)*gut,1.,v?vec2(1,0):vec2(0,1));}
  if(r.x<.46&&i>0){vec2 k=abs(fract(f*vec2(8.,12.))-.5);float l=max(k.x*.9,k.y);return vec4(mix(.5,smoothstep(.36,.36-w*9.,l),fade)*gut,2.,normalize(vec2(1,.6)));}
  if(r.x<.56&&i>0){vec2 k=f-.5;float l=max(abs(k.x),abs(k.y)),v=length(fract(f*3.)-.5);return vec4(mix(.5,max(smoothstep(.4,.4-w,l)*.5,smoothstep(.2,.2-w*3.,v)),fade)*gut,3.,0.,0.);}
  p=(f+c*7.)*(r.y<.4?3.:4.);ft*=r.y<.4?3.:4.;}return vec4(.5*gut,0.,0.,0.);}
float bx(vec3 p,float b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
vec2 cuts(vec3 p,float s,float ft,float hh){float kind=fract(hh*17.7);
 float d=-9.,lv=0.;for(int i=0;i<4;i++){float w=min(clamp(2.-s*ft*4.,0.,1.),clamp(carve*grow*4.-float(i),0.,1.));if(w<=0.)break;
  vec3 a=mod(p*s,2.)-1.;vec3 r=abs(1.-3.*abs(a));s*=3.;vec3 b=1.-abs(a);float c=(kind<.36?min(max(r.x,r.y),min(max(r.y,r.z),max(r.z,r.x)))-1.:kind<.66?1.14-3.*min(length(b.xy),min(length(b.yz),length(b.zx))):.86-3.*min(min(max(b.x,b.y),(b.x+b.y)*.707),min(min(max(b.y,b.z),(b.y+b.z)*.707),min(max(b.z,b.x),(b.z+b.x)*.707))))/s-(1.-w)*.7/s;if(c>d){d=c;lv=float(i)+1.;}}return vec2(d,lv);}
float knob(vec3 p,float w,float rd){return rd>1.5?(abs(p.x)+abs(p.y)+abs(p.z)-w*1.75)*.577:mix(bx(p,w),length(p)-w*1.22,rd);}
float rest(float x){return smoothstep(-.55,.55,sin(x));}
vec2 zig(vec3 p,float ft,float gr,float mx,float rd,float th){mat2 T=rot(th);float d=knob(p,1.,rd),lv=0.,s=1.;for(int i=0;i<5;i++){float w=min(clamp(2.-ft/s*3.,0.,1.),clamp(mx-float(i),0.,1.));if(w<=0.)break;p=abs(p);if(p.x<p.y)p.xy=p.yx;if(p.x<p.z)p.xz=p.zx;
  p.x-=1.+.5*gr;p*=2.;s*=.5;p.xy=T*p.xy;p.xz=T*p.xz;float e=knob(p,w,rd)*s;if(e<d){d=e;lv=float(i)+1.;}}return vec2(d,lv);}
// Stone blades across the mouth of a well. x: distance, y: which blade, zw: where on it
vec4 lid(vec2 e,float z,float R,float h){float a=R*1.55*(1.-iris)-.004,t=1.1*(1.-iris)+.55*length(e)/R,far=-9.,own=0.,s=0.,l=0.;e=rot(-t)*e;vec2 n=vec2(1,0),was=vec2(.70711,-.70711);
 for(int k=0;k<8;k++){float v=dot(e,n)-a;far=max(far,v);if(v>0.&&dot(e,was)-a<=0.){own=float(k);s=v;l=dot(e,vec2(-n.y,n.x));}was=n;n=vec2(n.x-n.y,n.x+n.y)*.70711;}
 float c=s/R*9.,rib=smoothstep(.5,.36,abs(fract(c)-.5))*step(1.,c)*clamp(2.-pw*220.,0.,1.),top=.012+.13*min(s,R*.7)+.007*rib;return vec4(max(max(-far,h-R-.01),max(top-z,z-.12))*.75,own,l,s);}
float chipOf(float h){return smoothstep(0.,.5,order*1.5-.5*h);}
M map(vec3 p){M o=M(vec4(0),9.,0.,0.,0.,0.,0.,0.);vec3 q=Up*p*us+Off;float m=1./us,clip=-1e5;
 for(int i=0;i<10;i++){vec4 A=Ca[i],B=Cb[i],C=Cc[i],D=Cd[i];float s=A.z,N=B.w,w=(B.z-s)/N,r=A.w/N,hh=C.z,f=pw/m,cc=chipOf(hh);
  q.xy=mix(q.xy,abs(q.xy),A.xy);vec2 e=q.xy-B.xy,a=abs(e);bool rnd=C.x>.5,side=C.y>.5;if(side)a.x=max(-e.x,0.);float an=rnd?atan(e.y,e.x):0.,lobe=C.x>1.5?1.+.13*abs(fract(an*1.27324)-.5)*2.+.05*abs(fract(an*3.81972)-.5)*2.:1.,h=rnd?length(e)/lobe:max(a.x,a.y),l=rnd?an*B.z:a.x>a.y?e.y:e.x,st=9.,sk=0.,lv=0.,cut=0.,lb=.5,pu=pump*grow,tw=fract(hh*29.3);tw=tw<.3?0.:tw<.55?.34:tw<.8?.785:-.55;
 
  float k=clamp(ceil((B.z-h)/w),0.,N);
  for(float j=max(k-1.,0.);j<=min(k+1.,N);j++){vec2 v=vec2(B.z-j*w-h,j*r+(j>0.&&j<N?pu*r*.62*(rest(gear*.55-j*1.1+C.w*2.)-.5):0.)-q.z);float g=length(max(v,0.))+min(max(v.x,v.y),0.);if(g<st){st=g;sk=j;}}
  if(k>1.){vec2 v=vec2(B.z-h,-q.z);st=min(st,length(max(v,0.)));}
  st-=.003;
  if(C.x>1.5)st*=.82;
  if(st*m<o.d+.3*m){
   float b1=9.,b2=9.,z1=1.,tall=fract(hh*11.3)<.3?.5:fract(hh*11.3)<.45&&D.w<.5?.3:1.;vec3 v1=vec3(9.);
   for(float j=max(k-1.,0.);j<=min(k+1.,N);j++){float hk=B.z-(j-.5)*w,sp=rnd?6.28318*hk/(8.*max(1.,floor(hk/(w*1.3)+.5))):hk/max(2.,floor(hk/(w*1.15)+.5)),z=min(sp,w)*.36,tk=gear*.16+j*.31+C.w*.17,L=rnd?an*hk+(mod(j,2.)*2.-1.)*sp*(floor(tk)+smoothstep(.45,1.,fract(tk))):abs(l),cl=floor(L/sp+.5);if(!rnd)cl=min(cl,floor(hk/sp+.5));
     float late=fract(j*.37+cl*.23+C.w*.61),g=arrive(late);g*=g*(3.-2.*g);vec3 v=vec3(L-cl*sp,h-hk-z*(2.3*(1.-g)+pu*1.25*rest(gear*.8+cl*1.05+j*1.7+C.w)),q.z-j*r);v.z*=tall;float b=bx(v,z*2.);if(b<b1){b2=b1;b1=b;v1=v;z1=z;lb=late;}else b2=min(b2,b);}
   {vec3 v=vec3(q.xy-D.xy,q.z);float b=bx(v,D.z*2.);if(b<b1){b2=b1;b1=b;v1=v;z1=D.z;lb=.5;}else b2=min(b2,b);}
   if(b1<st){vec2 g=zig(v1/z1,f/z1,.85+.15*sin(wt*.23+C.w*2.),(5.-3.*cc)*carve*(.2+.8*grow),D.w>1.5?(cc<.5?2.:0.):D.w*(1.-cc),tw*(1.-cc)+pump*.22*(rest(gear*.4+C.w*1.3)-.5));g.x*=z1;if(g.x<st){st=g.x;lv=g.y;sk=9.;}}
   st=min(st,max(b2,0.)+max(.012,f*7.));
   if(!plain&&st<.03&&sk<8.){vec2 g=cuts(vec3(l,h,q.z)+vec3(0.,.013,.021),hh<.35?12.:hh<.7?16.:24.,f+cc*.03,hh);if(rnd)g.x*=min(1.,h/B.z)*(C.x>1.5?.8:1.);if(g.x>st){cut=smoothstep(0.,.006,g.x-st);st=g.x;lv=g.y+5.;}}}
  if(k>0.||q.z>-.3)st=min(st,max(w*1.1,.5*st));                                                                 // map() asks only the nearest steps, so a ray must not stride past the next one
  if(side){st=max(st,e.x-B.z);float sq=Co[i].w-max(abs(e.y),abs(q.z-Co[i].z)),fl=max(A.w-q.z,e.x-B.z),wl=max(max(B.z-e.x,-q.z),sq);bool on=min(fl,wl)<st;if(on){bool F=fl<wl;st=min(fl,wl);sk=F?N:0.;lv=0.;if(!plain&&st<.05){vec2 g=cuts(F?vec3(e.x,e.y,q.z-A.w)+.013:vec3(e.y,q.z,e.x-B.z)+.013,hh<.5?8.:16.,f+cc*.03,hh);if(g.x>st){cut=smoothstep(0.,.006,g.x-st);st=g.x;lv=g.y+5.;}}}}
  if(abs(C.w-seal)<.5&&iris>0.){vec4 g=lid(e,q.z,B.z,h);if(g.x<st){st=g.x;sk=mod(g.y,2.)*2.;lv=0.;l=g.z;h=g.w;}}
  if(i<9&&Cc[i+1].y>.5)st=max(st,q.z-A.w-.01);
  float sd=max(st*m,clip);if(sd<o.d)o=M(vec4(l,h,q.z,m),sd,lv,C.w,sk>8.?3.:sk/(N+1.),hh,sk>8.?lb:fract(sk*.37+C.w*.61),cut);if(side)clip=max(clip,-q.z*m);
  float cs=Co[i].w;vec3 c=(q-Co[i].xyz)*Cm[i]/cs;m*=cs;if(m<pw*2.||length(max(vec3(abs(c.xy)-(i<9&&Cc[i+1].y>.5?2.5:1.),-c.z-.3),0.))*m>o.d)break;
  q=c;}
 return o;}
vec3 nrm(vec3 p,float e){vec2 h=vec2(1,-1)*e;return normalize(h.xyy*map(p+h.xyy).d+h.yyx*map(p+h.yyx).d+h.yxy*map(p+h.yxy).d+h.xxx*map(p+h.xxx).d);}
void main(){if(arr>0.){float z;vec3 w=seen(z);z*=arr;pw=z*.002;vec2 c=(gl_FragCoord.xy/R*2.-1.)*vec2(asp,1.);o=vec4(clamp(clamp(grow*(1.+core)-core*length(c)/length(vec2(asp,1.)),0.,1.)*1.7-.7*map(ro+w*z).late,0.,1.));return;}
 vec2 u=view((gl_FragCoord.xy+jit)/R,wide);float px=2./R.y/FOC/sqrt(min(1.,asp));vec3 rd=normalize(look*vec3(u,1.));float far=9.*size,d=.004*size;
 if(cone>0.){for(int i=0;i<44;i++){pw=d*px;M m=map(ro+rd*d);if(m.d<d*cone*1.6||d>far)break;d+=m.d*.8;}o=vec4(d*.94);return;}
 d=max(d,texelFetch(Pre,ivec2(gl_FragCoord.xy)/8,0).x);M m;for(int i=0;i<72;i++){pw=d*px;m=map(ro+rd*d);if(m.d<pw*(.6+.04*float(max(i-20,0)))||d>far)break;d+=m.d*.85;}
 vec3 p=ro+rd*d;pw=d*px;vec3 n=nrm(p,pw*.8);plain=true;
 float sc=max(m.u.w*.085,pw*6.),ao=0.;for(float j=1.;j<4.;j++){float e=sc*j*j*.28;ao+=clamp(map(p+n*e).d/e,0.,1.);}ao/=3.;ao*=ao;
 vec3 l=normalize(look*vec3(-.75,.75,-.62));float sh=1.,q=sc*.3;for(int k=0;k<8;k++){float e=map(p+n*pw*2.+l*q).d;sh=min(sh,e*8./q);if(e<pw*.3)break;q+=clamp(e,sc*.2,sc*3.);}sh=clamp(sh,0.,1.);
 mat3 G=glaze(m.h),own=transpose(Up);for(int i=0;i<9;i++){if(abs(Cc[i].w-m.id)<.5)break;own=own*Cm[i];}vec3 ln=n*own;
 vec3 A=G[0],B=G[1],C=G[2],GOLD=vec3(1.,.58,.16),alb=mix(A,B*.7,step(.5,fract(m.tr*2.5+m.h)))*.62,em=vec3(0);
 if(m.lv>5.){alb=mix(alb,A*.35,m.cut);em=m.cut*mix(vec3(1.,.36,.08)*.5,mix(C,GOLD,step(6.5,m.lv)),vivid)*(m.lv-5.)*.42;}
 else if(m.tr>2.9)alb=m.lv<.5?A:m.lv<1.5?B:m.lv<2.5?GOLD:m.lv<3.5?C:mix(B,vec3(1),.3);
 vec3 rock=mix(vec3(.30,.20,.13),vec3(.16,.15,.17),fract(m.h*3.7+m.lv*.31));if(m.lv>1.5&&m.lv<2.5)rock=vec3(.62,.36,.12);alb=mix(rock,alb,vivid);
 if(m.tr<2.9&&m.lv<.5&&fract(m.h*5.71)*7.>5.&&vivid>.01){float a,b;vec4 g=litho((abs(ln.z)>.6?m.u.xy:m.u.xz)*5.+vec2(0.,m.id*13.),pw/m.u.w*6.,a,b);alb=mix(alb,GOLD*.95,vivid*(g.y>.5?g.x:.0));}
 float on=smoothstep(.1,.6,order*1.5-.5*m.h);
 if(on>.01){bool ax=abs(ln.z)>.6;float sd,al;vec4 li=litho((ax?m.u.xy:m.u.xz)*9.+vec2(0.,m.id*13.),pw/m.u.w*10.8,sd,al);
  bool pad=li.y>2.5,mem=li.y>1.5&&!pad,bus=li.y>.5&&li.y<1.5;vec3 base=vec3(.012,.012,.022)+A*.10,metal=pad?GOLD:mem?mix(A,C,sd)*.55:bus?mix(vec3(.95,.50,.26),vec3(.75,.75,.82),step(.6,sd)):A*.30;
  alb=mix(alb,mix(base,metal,li.x),m.tr>2.9?on*.55:on);ao*=mix(1.,.5+.5*li.x,on);
  vec3 tx=own*(ax?vec3(li.zw,0):vec3(li.z,li.z*.3,li.w));float lit=on*li.x;vec3 hv=normalize(l-rd);float g=dot(tx,hv-rd*.4);
  if(bus||mem)em+=lit*pow(pal(g*4.5+sd*.3),vec3(2.2))*exp(-pow((dot(n,hv)-.72+.25*sin(g*3.+wt*.1))*3.2,2.))*1.5*(.35+.65*sh);
  if(bus)em+=lit*smoothstep(.90,1.,fract(al*.5-wt*.11+sd*7.))*mix(C,GOLD,.4)*3.2;}
 float df=max(dot(n,l),0.)*sh,fr=pow(1.-clamp(dot(n,-rd),0.,1.),4.),sp=pow(max(dot(n,normalize(l-rd)),0.),60.)*sh,bl=max(dot(n,deep)*.5+.5,0.);
 vec3 c=alb*(df*vec3(1.6,1.38,1.1)+ao*(.28*vec3(.5,.6,1.)+.35*bl*mix(vec3(1.,.5,.2),pal(.05+wt*.01),vivid)))+sp*vec3(1.,.9,.7)*.9*(.3+.7*vivid)+fr*ao*.35*vivid*pal(dot(ln,vec3(.5,.3,.4))+wt*.02)+em*ao;
 float gl=max(dot(rd,deep),0.),fog=1.-exp(-max(d/size-1.2,0.)*.105*pow(16.,haze)*(1.+1.6*smoothstep(.2,.36,rush)));vec3 fc=mix(vec3(1.,.42,.12),mix(vec3(1.,.55,.3),vec3(.5,.75,1.),order),vivid)*.9;c=mix(c,fc*(.05+1.1*pow(gl,26.)),fog*.85);
 c*=mix(.16,1.,smoothstep(.10,.55+rush*2.6,d/size));
 o=vec4(soft(turnHue(c)*2.1),d);}`;
function templeWalk(){let seed,L,u,st,past=[],courts,rush=0,gear=0,seal,edge,pace,shut;const mul=(M,v)=>[0,1,2].map(i=>M[i]*v[0]+M[3+i]*v[1]+M[6+i]*v[2]),tmul=(M,v)=>[0,1,2].map(i=>M[3*i]*v[0]+M[3*i+1]*v[1]+M[3*i+2]*v[2]),mm=(A,B)=>[0,1,2].flatMap(i=>mul(A,B.slice(3*i,3*i+3)));   // matrices are columns
 const court=k=>courts.get(k)??(()=>{const r=i=>rand(Math.imul(k+7,7919)^seed+i*104729),up=k>0?court(k-1):{n:4},was=up.n;let x=r(0),n=was===1?(x<.6?4:2):x<.34?1:x<.62?2:4,N=r(1)<.5?3:4,c;
   const side=k>5&&!up.side&&r(8)<.36,round=!side&&r(9)<.45;if(up.round&&n===4&&r(10)<.5)n=1;const star=round&&r(11)<.55;
   if(side&&n===2)n=4;
   if(n===1){const w=side?.6:.66+.1*r(2),s=side?.4:.44,f=up.round?.45:.8;c={fold:[0,0],w,s,o:[(1-w)*f*(r(3)<.5?-1:1),(1-w)*f*(r(4)<.5?-1:1)]}}
   else if(n===2)c=up.round?{fold:[1,0],w:.37,s:.23,o:[.47,0]}:{fold:[1,0],w:.41,s:.25+.05*r(2),o:[.5,.48*(r(3)*2-1)]};
   else c=up.round?{fold:[1,1],w:.29,s:.17+.03*r(2),o:[.41,.41]}:{fold:[1,1],w:.40,s:.23+.05*r(2),o:[.5,.5]};
   if(star)c.w*=.9;
   Object.assign(c,{n,N,round,star,side,D:side?c.w*1.5:1.15*(c.w-c.s)+.14+.12*r(5),h:r(6),id:k});c.mon=n===4?[0,0,.075]:n===2?[0,-Math.sign(c.o[1]||1)*.55,.12]:[-Math.sign(c.o[0])*(c.w*.5+.42),-Math.sign(c.o[1])*(c.w*.5+.42),.09];
   if(up.round)c.mon=[0,0,n===1?0:.05];
   const y=Math.floor(r(7)*4)*Math.PI/2,C=Math.round(Math.cos(y)),S=Math.round(Math.sin(y)),turn=[C,-S,0,S,C,0,0,0,1];
   if(side){c.cs=Math.min(c.D*.5,c.w)*.9;c.O=[c.o[0]+c.w,c.o[1],c.D*.5];c.M=mm([0,1,0,0,0,1,1,0,0],turn)}else{c.cs=c.s;c.O=[...c.o,c.D];c.M=turn}
   courts.set(k,c);return c})();
 const out=(p,k)=>{const c=court(k);return V.add(c.O,mul(c.M,p),c.cs)},into=(p,k)=>{const c=court(k);return tmul(c.M,V.add(p,c.O,-1)).map(x=>x/c.cs)},turn=(v,k)=>tmul(court(k).M,v);
 const knot=(j,L)=>{let k=j>>1,p=j&1?[court(k).o[0]*.94,court(k).o[1]*.94,-.10]:[0,0,-.42];while(k>L)p=out(p,--k);while(k<L)p=into(p,k++);return p};
 const at=v=>{const j=Math.floor(v),f=v-j,w=[(1-f)**3/6,(3*f**3-6*f*f+4)/6,(-3*f**3+3*f*f+3*f+1)/6,f**3/6];let p=[0,0,0];for(let i=0;i<4;i++)p=V.add(p,knot(j-1+i,L),w[i]);return p};
 const HOLD=.36,above=k=>{let a=2*k-1.2,b=2*k+.6;for(let i=0;i<14;i++){const v=(a+b)/2;let p=at(v);for(let j=L;j<k;j++)p=into(p,j);p[2]<-1.6*court(k).w?a=v:b=v}return a},   // where the walk is 1.6 half-widths over the mouth of well k
 big=()=>Math.pow(court(L).cs,u/2-L);
 return{reset(){seed=Math.random()*2**31|0;courts=new Map();L=3;u=6.2;past=[];seal=-9;pace=null;shut=0;const p=at(u);st={f:V.unit(V.add(at(u+1.4),p,-1)),up:[0,1,0]}},
 step(oct,dt,wt,X){let go=1.15*oct,n=0;const per=()=>big()/Math.max(V.len(V.add(at(u+.02),at(u),-1))/.02,1e-4);
  if(dt>0){const free=go*per()/dt;   // pace: u per second while the walk is held above a sealed well, and until it is back to its own speed
   if(X.iris>shut&&seal<0){pace=free;seal=L;while((edge=above(seal))<u+pace/HOLD*1.05)seal++}
   if(pace!==null){if(X.iris>=shut&&X.iris>0)pace+=(HOLD*HOLD*(edge-u)-2*HOLD*pace)*dt;else{pace+=(free-pace)*(1-Math.exp(-dt*1.2));if(X.iris===0&&Math.abs(free-pace)<.002)pace=null}go=Math.max(0,pace)*dt/per()}
   if(X.iris===0)seal=-9;shut=X.iris;rush+=(go/1.15/dt-rush)*(1-Math.exp(-dt*2))}
  while(go>1e-6&&n++<24){const a=at(u),g=V.len(V.add(at(u+.02),a,-1))/.02,d=Math.min(go,.04);u+=d*big()/Math.max(g,1e-4);go-=d;
   while(Math.floor(u/2)>L){const k=L;L++;st.f=turn(st.f,k);st.up=turn(st.up,k);for(const c of past){c.p=into(c.p,k);for(const a of['x','y','f'])c[a]=turn(c[a],k);c.unit/=court(k).cs}courts.delete(L-5)}}
  const p=at(u),b=frame(st.f,st.up);let tf=V.unit(V.add(at(u+1.25),p,-1));
  tf=V.unit(V.add(V.add(tf,b.x,2*X.look*(.20*Math.sin(wt*.23)+.10*Math.sin(wt*.51+1))),b.y,2*X.look*.16*Math.cos(wt*.19)));const to=V.add(tf,st.f,-1),k=1-Math.exp(-dt*(.5+3*oct/Math.max(dt,.004)));st.f=V.unit(V.add(st.f,to,Math.min(k,.55*dt/(V.len(to)+1e-6))));
  const r=.035*Math.sin(wt*.05)*dt*1.6;st.up=V.unit(V.add(b.y,b.x,r));const c={p,unit:1,...frame(st.f,st.up)};past.push(c);if(past.length>60)past.shift();
  const lv=[...Array(10)].map((_,i)=>court(L-2+i)),A=court(L-2),B=court(L-1);
  gear+=dt*X.pump*1.5;c.un={size:big(),rush,seal,pump:X.pump,gear,deep:V.unit(V.add(at(u+3),p,-1)),Up:mm(A.M,B.M),us:A.cs*B.cs,Off:out(out([0,0,0],L-1),L-2),
   Ca:lv.flatMap(c=>[...c.fold,c.s,c.D]),Cb:lv.flatMap(c=>[...c.o,c.w,c.N]),Cc:lv.flatMap(c=>[c.round?c.star?2:1:0,c.side?1:0,c.h,c.id]),Cd:lv.flatMap(c=>[...c.mon,(c.h*7.3)%1<.25?1:(c.h*7.3)%1<.45?2:0]),Co:lv.flatMap(c=>[...c.O,c.cs]),Cm:lv.flatMap(c=>c.M)};return c}}}

/* ACID. `order` is how far the water has fallen into the lattice that a held note makes in water (Faraday, 1831). */
const ACID=HEAD+`
uniform vec3 mid;vec2 at;
float ns(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+1.).x,f.x),f.y);}
float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*ns(p);p=rot(.6)*p*2.1+7.;w*=.5;}return a;}
// Waves after afl_ext, "Very fast procedural ocean", MIT License: https://www.shadertoy.com/view/MdXyzX
float sea(vec2 p,int n){float a=1.,b,f=.62,s=0.,w=0.,t=wt*.25,G=grow<.999?smoothstep(0.,1.,grow*2.6-.5*exp(-length(p-ro.xz)*.10)):1.;for(int i=0;i<n;i++){float an=float(i)*float(i)*1.37+float(i)*2.1+2.6;vec2 d=vec2(sin(an),cos(an));if(i<3)b=a*mix(.3,1.15,.5+.5*cos(dot(d,p)*f*.17+t*.045*sqrt(f)*3.+float(i)*2.));else b=a;float x=dot(d,p)*f+t*sqrt(f)*1.55+float(i)*1.3,e=exp(sin(x)-1.);s+=e*b;w+=a;p-=d*e*cos(x)*b*.42*G;if(i==2)at=p;a*=.775;f*=1.23;}return mix(.34,s/w,G);}
// With seven directions, each scale is the one above it shrunk by the ratio that maps seven-fold order onto itself.
vec3 cells(vec2 p,float px){p=rot(wt*.003)*(p-mid.xy)*(1.+.015*sin(wt*.11));vec3 s=vec3(0),k=vec3(4.6,10.336,23.226),t=wt*vec3(.24,.31,-.37);for(int i=0;i<int(petals);i++){float a=float(i)*3.1415927/petals,x=dot(vec2(cos(a),sin(a)),p);s+=cos(x*k+t);}return s/petals*smoothstep(vec3(1.2),vec3(.3),k*px);}
float held(vec2 p){float r=length(p-mid.xy);return max(thick,order*smoothstep(mid.z+3.,mid.z-1.,r));}
float skin(vec2 p,float px){float g=smoothstep(.3,.7,fb(p*.35+wt*.05)),s=0.,f=9.,a=.011;for(int i=0;i<5;i++){float an=float(i)*2.4+.6;vec2 d=vec2(cos(an),sin(an));s+=a*sin(dot(d,p)*f+wt*sqrt(f)*.75+3.*s/a*.25)*smoothstep(1.4,.4,f*px);p=p.yx*vec2(1,-1)+d*.7;f*=1.55;a*=.62;}return s*(.25+.75*g)*wind;}
float soft2(vec2 p){return .7*ns(p)+.3*ns(rot(.6)*p*2.03+7.);}
vec3 leaf;float folds(vec2 p,float px){float e=curl*(.2+.8*smoothstep(-.5,.6,sin(wt*.21)))*smoothstep(.30,.62,fb(p*.45+vec2(wt*.02,7.)));leaf=vec3(0);if(e<.01)return 0.;
 vec2 q=p*.95,w=vec2(soft2(q+wt*.016),soft2(q+5.2-wt*.013));w=vec2(soft2(q*1.3+2.6*w+wt*.01),soft2(q*1.3+2.6*w.yx+3.7));float x=soft2(q*.8+2.4*w)*15.-wt*.07,t=px*40.,s=fract(x),r=smoothstep(0.,.60,s)*(1.-smoothstep(.56,1.,s));e*=smoothstep(.7,.2,t);leaf=vec3(x,r,e);return r*.040*e;}
float wave(vec2 p,int n,float px){float k=held(p),s=0.;at=p;if(k<.995){s=sea(p,n);at=mix(at,p,k);if(px>0.)s+=skin(at,px);}if(k>.005){vec3 c=cells(at,px);s=mix(s,.34,k)+(.30*c.x+.15*c.y*(.6+c.x)+.055*c.z*(.7+c.y))*k*(1.7-.7*k);}if(px>0.)s+=folds(at,px);return s;}
vec3 dusk(float t){return vec3(.62,.36,.62)+vec3(.38,.30,.38)*cos(6.28318*(t+vec3(0.,.2,.5)));}
vec3 rich(vec3 c,float k){float L=dot(c,vec3(.25,.6,.15));return max(mix(vec3(L),c,1.+k),0.);}
#define SUN normalize(vec3(.18,sun,.937))
vec3 sky(vec3 r){float u=clamp(r.y,0.,1.),s=max(dot(r,SUN),0.),cl=smoothstep(.42,.78,fb(r.xz/(u+.22)*1.1+wt*.015)),a=.5+.5*r.x;
 vec3 lo=mix(vec3(1.,.50,.30),vec3(.95,.36,.48),smoothstep(.55,.95,a)),c=mix(lo,vec3(.62,.30,.52),smoothstep(.04,.28,u));c=mix(c,vec3(.10,.22,.50),smoothstep(.18,.55,u));c=mix(c,vec3(.03,.08,.24),smoothstep(.5,1.,u));
 c=mix(c,mix(vec3(1.,.62,.42),vec3(.55,.45,.70),smoothstep(.1,.5,u)),cl*.55);c=mix(rich(c,-.45),rich(c,.42),vivid);
 vec3 al=pal(.55+u*.9+cl*.25+a*.22);c=mix(c,al*al*1.1,vivid*.30*smoothstep(.12,.5,u));c+=vec3(1.,.66,.32)*(pow(s,10.)*.55+pow(s,90.)*1.6);
 if(hour>.01){vec2 q=normalize(r.xz+1e-4);float v=fb(q*2.6+vec2(wt*.03,-wt*.02)),b=exp(-pow((u-.14-.45*v)*4.,2.)),st=.82+.18*sin(fb(q*5.-wt*.03)*13.+u*3.);
  c=mix(c,mix(vec3(.016,.018,.06),vec3(.002,.003,.018),smoothstep(0.,.45,u))+mix(vec3(.03,.62,.50),vec3(.42,.12,.78),smoothstep(.05,.5,u+.2*v))*b*st*.40,hour);}
 return c;}
void main(){float A=.66*mix(swell,1.,max(order,smoothstep(.2,.7,thick)))*(1.+.10*lung);
 if(arr>0.){float z;vec3 w=seen(z);z*=arr;vec3 p=ro+w*z;o=vec4(arrive(w.y>-.012?mix(.45,.7-.62*pow(max(dot(w,SUN),0.),5.),smoothstep(-.012,.3,w.y)):mix(.45,1.-.85*smoothstep(-.13,.15,1.5*wave(p.xz,7,0.)-sea(p.xz,2)-.17),exp(-z*.04))));return;}
 vec2 u=view((gl_FragCoord.xy+jit)/R,wide);vec3 rd=normalize(look*vec3(u,1.));
 if(rd.y>-.012){o=vec4(soft(turnHue(sky(vec3(rd.x,max(rd.y,0.),rd.z)))*1.4),60.);return;}
 float d=max((ro.y-A)/-rd.y,.02),e1=ro.y/-rd.y;
 for(int i=0;i<14;i++){vec3 p=ro+rd*d;float g=p.y-A*wave(p.xz,7,0.);if(g<.002*d||d>e1)break;d+=g*mix(.7,1.6,clamp(d*.04,0.,1.));}
 d=min(d,60.);vec3 p=ro+rd*d;float px=d*2./R.y/max(-rd.y,.05),e=.004+px*.5,far=1./(1.+d*d*.004);int N=d<6.?22:d<14.?16:10;
 float h=wave(p.xz,N,px),hx=wave(p.xz+vec2(e,0),N,px),hz=wave(p.xz+vec2(0,e),N,px),k=held(p.xz);vec3 n=normalize(vec3((h-hx)*A*far,e,(h-hz)*A*far));
 float nv=clamp(dot(n,-rd),0.,1.),F=.02+.98*pow(1.-nv,5.);vec3 rf=reflect(rd,n);rf.y=abs(rf.y);
 vec2 q0=at;float ko=max(k-thick,0.)/(1.-thick);float m=fb(q0*.22+3.),crest=smoothstep(.25,.85,h),back=pow(max(dot(rd,SUN),0.),2.);
 vec3 body=mix(vec3(.012,.055,.075),mix(vec3(.0,.10,.16),vec3(.09,.03,.22),smoothstep(.35,.65,m)),vivid)*(1.-.88*hour),lit=mix(vec3(.05,.24,.23),mix(vec3(.0,.55,.46),vec3(.34,.20,.75),smoothstep(.4,.7,m)),vivid);
 vec3 c=body+lit*crest*crest*(.45+.75*back+.25*hour)*mix(.35,1.7,smoothstep(-.22,.22,dot(n.xz,vec2(.45,-.8))));
 if(leaf.z>.01){vec3 a=dusk(leaf.x*.13+.45+.12*leaf.y);c=mix(c,a*a*(.25+.85*leaf.y)*(1.-.6*hour),.75*leaf.z*leaf.z*vivid);}
 vec3 S=sky(rf),film=pal(nv*1.5+h*.9-wt*.015);S*=mix(vec3(1.),.6+.8*film,vivid*.5*smoothstep(.05,.45,nv));
 if(k>.005){vec3 q=cells(q0,px);float r=length(p.xz-mid.xy),b=q.x+.45*q.y+.25*q.z;
  float top=smoothstep(-.12,.75,b),up=max(dot(n,normalize(vec3(-.5,.62,.6))),0.),deep=smoothstep(.0,-.38,b);
  vec3 hu=dusk(.62+r*.075+.14*q.x-wt*.014),hv=dusk(.40+.10*sin(r*.6-wt*.05)-.06*q.y),g=mix(hv*hv*.30,hu*hu*1.15,top)*(.18+1.05*up*up)*(1.-.85*deep)+vec3(.004,.010,.04)+smoothstep(.30,.75,q.z)*top*hv*.35*smoothstep(.45,.95,k);
  c=mix(c,mix(vec3(dot(g,vec3(.33))),g,.3+.7*vivid),k*k*(1.6-.6*k)*(1.-.45*hour*(1.-ko)));
  c+=hour*mix(vec3(.02,.42,.60),vec3(.30,.16,.85),smoothstep(.35,.65,m))*(.12+.88*crest)*(smoothstep(.0,.7,b)*.16+exp(-pow((b-.10)*16.,2.))*(.25+.75*smoothstep(-.1,.4,q.y))*.6);}
 c=mix(c,S,mix(F,min(1.,F*1.3+.24*pow(1.-nv,1.3)*(1.-.6*k)),vivid));
 vec3 L=normalize(mix(SUN,normalize(vec3(sin(wt*.07)*.5,.8,.6)),smoothstep(.15,.75,k)));float tilt=dot(rf,L);
 c+=k*pow(max(tilt,0.),14.)*pow(pal(tilt*5.+dot(n.xz,vec2(1.3,.8))-wt*.03),vec3(1.6))*.38*(.3+.7*vivid);
 float sp=.010+.03*vivid;vec3 gl=vec3(dot(rf,normalize(L+vec3(sp,0,0))),dot(rf,L),dot(rf,normalize(L-vec3(sp,0,0))));c+=pow(max(gl,0.),vec3(420.))*mix(vec3(1.,.82,.6),vec3(.7,.9,1.),max(hour,k))*mix(3.,4.5,vivid)*(1.-.45*hour);
 c=mix(c,sky(vec3(rd.x,.03,rd.z))*.8,1.-exp(-max(d-9.,0.)*.035));o=vec4(soft(turnHue(c)*1.9),d);}`;
function seaWalk(){let s;return{reset(){s={x:Math.random()*400,z:Math.random()*400,a:0}},
 step(oct,dt,wt,X){const k=X.order,q=k*k*(3-2*k),v=oct*.75*(1-.85*q);s.a+=dt*(.010*Math.sin(wt*.05)+.008*q);s.x+=Math.sin(s.a)*v;s.z+=Math.cos(s.a)*v;
  const pit=.62+(.5-X.tilt)*.6*(1-q)+.012*Math.sin(wt*.07)+.36*q-.08*X.hour*(1-q),y=1.42+.7*Math.max(0,X.swell-1)+.025*Math.sin(wt*.11)+.95*q,f=[Math.sin(s.a)*Math.cos(pit),-Math.sin(pit),Math.cos(s.a)*Math.cos(pit)],r=.006*Math.sin(wt*.09);
  const R=y/Math.tan(pit)*1.02,g=1-Math.exp(-dt*.12*q);s.m??=[s.x+Math.sin(s.a)*5,s.z+Math.cos(s.a)*5];const gx=(s.m[0]-Math.sin(s.a)*R-s.x)*g,gz=(s.m[1]-Math.cos(s.a)*R-s.z)*g,far=Math.hypot(s.m[0]-s.x,s.m[1]-s.z),c=Math.min(1,.22*dt/(Math.hypot(gx,gz)+1e-9));s.x+=gx*c;s.z+=gz*c;
  return{p:[s.x,y,s.z],unit:1,un:{mid:[...s.m,(24+far)*k]},...frame(V.unit(f),V.unit([Math.cos(s.a)*r,1,-Math.sin(s.a)*r]))}}}}

/* Adds a new picture, whose rays go through slightly different points, to the last one at up to twice the detail. Writes distance in alpha, for MOVE. */
const REUSE=HEAD+`
uniform sampler2D Now,Old;uniform float keep,unit,blend;uniform vec2 T;
void main(){vec2 uv=gl_FragCoord.xy/T,g=uv*R-jit;ivec2 q=ivec2(g),E=ivec2(R)-1;q=clamp(q,ivec2(0),E);vec2 f=g-vec2(q)-.5;
 vec4 c=texelFetch(Now,q,0);vec3 a=vec3(0),b=vec3(0);float z=c.a;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec4 s=texelFetch(Now,clamp(q+ivec2(x,y),ivec2(0),E),0);a+=s.rgb;b+=s.rgb*s.rgb;z=min(z,s.a);}
 a/=9.;b=sqrt(max(b/9.-a*a,0.))*1.3;vec2 h=onto(ro+normalize(look*vec3(view(uv,wide),1.))*z*unit-ro0,look0,wide0);bool ok=keep>0.&&all(greaterThan(h,vec2(0)))&&all(lessThan(h,vec2(1)));
 float near=exp(-2.2*dot(f,f));vec3 now=mix(texture(Now,g/R).rgb,c.rgb,near),old=texture(Old,h).rgb;if(!(dot(old,vec3(1))<9.))ok=false;
 o=vec4(ok?mix(clamp(old,a-b,a+b),now,min(1.,(.02+.13*near)*blend)):now,c.a);}`;
const MOVE=HEAD+`
uniform sampler2D Old;uniform float unit;uniform vec2 T;
void main(){vec2 uv=gl_FragCoord.xy/T;vec3 w=normalize(look*vec3(view(uv,wide),1.));vec2 h=clamp(onto(w,look0,wide0),0.,1.);
 for(int i=0;i<3;i++){float z=texture(Old,h).a*unit;vec3 q=ro0+normalize(look0*vec3(view(h,wide0),1.))*z;h=clamp(onto(ro+w*max(dot(q-ro,w),z*.2)-ro0,look0,wide0),0.,1.);}
 o=texture(Old,h);}`;
/* Writes xy: screen motion of whatever is at each point, in half-heights per second; z: how far that point has come out of the static. Covers a little more than the screen, as the grain does. */
const FLOW=HEAD+`
uniform sampler2D Now,Old,Arr,Was;uniform float unit,sec,wet,seed,way,world;uniform vec2 T;
void main(){vec2 uv=(gl_FragCoord.xy/T-.5)*1.12+.5,e=clamp(uv,.002,.998);vec3 w=normalize(look*vec3(view(uv,wide),1.)),p=ro+w*texture(Now,e).a*unit;vec2 h=onto(p-ro0,look0,wide0);
 if(wet>0.){float was=texture(Old,clamp(h,.002,.998)).a,L=length(p-ro0);p.y-=clamp((was-L)*-w.y,-.04,.04);h=onto(p-ro0,look0,wide0);}
 vec2 v=h.x<-8.?vec2(0):(uv-h)*2.*vec2(asp,1.)/sec;
 float to=texture(Arr,gl_FragCoord.xy/T).x,m=seed>=0.?seed:h.x<-8.?to:texture(Was,(h-.5)/1.12+.5).z;m+=(to-m)*(1.-exp(-sec*((to-m)*way>0.?2.2:.25)));
 o=vec4(v/max(1.,length(v)/2.5),clamp(m,smoothstep(.93,1.,world),smoothstep(0.,.12,world)),1);}`;
return{REUSE,MOVE,FLOW,pack,list:[{draw:TEMPLE,walk:templeWalk(),pre:true},{draw:ACID,walk:seaWalk()}]}})();
