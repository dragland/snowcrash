const Field=(()=>{

const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// The grain's state, which the page writes every frame.
const S={
fall:.25,       // z units per second towards the viewer; the volume is about 3 deep
spin:0,         // rad/s
breath:0,
depth:1,        // 0 flat sheet, 1 full parallax, size and brightness falloff
gather:0,       // share of grains that condense into the current form
agitation:.12,
drift:.35,
settle:.8,      // grain lifetime, 0 = broadcast static (30 ms), 1 = snow (4 s)
attention:0,    // 0 nothing; to .4 an unseen mass moves through the grain; to 1 it stops and comes to the middle
throat:0,       // hollow down the middle
light:.1,       // mean luminance, held by auto exposure
weather:.6,     // slow clumps of density
warmth:.2,      // near grains amber, far grains blue; negative reverses
still:0,
focus:0,        // light gathers to the middle with a wide soft falloff, never an edge
fold:0,folds:6, // symmetry of the currents, and how many-fold
sink:0,         // the whole field settles downward
point:0,        // the middle of the screen glows
amber:0,        // yellow in condensed grain
beat:0,
};
// The world's state and the pose of a form, also written every frame. LOOK lists what a world's shader is given unchanged.
const X={dilate:0,world:0,kind:0,zoom:0,wt:0,vivid:1,order:0,hour:0,hue:0,carve:1,haze:.5,swell:1,petals:7,look:.5,pump:.5,tilt:.5,thick:.35,curl:.4,wind:1,sun:.3,iris:0,core:0,size:1,y:0};
const LOOK=['vivid','order','hour','hue','carve','haze','swell','petals','thick','curl','wind','sun','iris','core'],looks=()=>Object.fromEntries(LOOK.map(k=>[k,X[k]]));

const cv=document.querySelector('#c'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});
if(!gl||!gl.getExtension('EXT_color_buffer_float'))document.body.textContent='Can’t run here.';
const H=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform float asp,time,dt;uniform int frame;
#define EXT 1.12
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec3 p){return vec3(pcg(uvec3(p))>>8u)/16777216.;}
vec2 quv(vec2 q){return q/(vec2(asp,1.)*EXT)*.5+.5;}
`;
const VS=`#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}`;
/* Fluid, 256x144. Screen units (half height = 1) per second. */
const FLU=H+`
uniform sampler2D U,Pr;uniform int pass;uniform vec2 fs;uniform float drift;uniform vec4 body,bvel,stir;uniform vec2 stirv;
out vec4 o;
float n2(vec2 p,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
#define K(a,b) h3(ivec3(i+ivec2(a,b),s)).x
return mix(mix(K(0,0),K(1,0),f.x),mix(K(0,1),K(1,1),f.x),f.y);}
float pot(vec2 p){float t=time*.11;int k=int(floor(t));float f=fract(t);f=f*f*(3.-2.*f);
 return mix(n2(p*.8+7.,k),n2(p*.8+7.,k+1),f)+.35*mix(n2(p*1.9,k+50),n2(p*1.9,k+51),f);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy),m=ivec2(fs)-1;vec2 uv=gl_FragCoord.xy/fs,dom=vec2(asp,1.)*EXT,h=2.*dom/fs;
#define T(s,a,b) texelFetch(s,clamp(c+ivec2(a,b),ivec2(0),m),0)
 if(pass==0){vec2 u=T(U,0,0).xy;vec2 v=texture(U,uv-u*dt/(2.*dom)).xy;vec2 p=(uv*2.-1.)*dom;
  float e=.06;vec2 cu=vec2(pot(p+vec2(0,e))-pot(p-vec2(0,e)),pot(p-vec2(e,0))-pot(p+vec2(e,0)))/(2.*e);
  v*=exp(-dt*.42);v+=cu*drift*.34*dt;
  vec2 d=p-body.xy;v+=(bvel.xy-v)*(1.-exp(-dt*7.*body.w*exp(-dot(d,d)/(body.z*body.z*.7))));
  d=p-stir.xy;v+=stirv*stir.w*exp(-dot(d,d)/.05)*dt;
  vec2 g=smoothstep(0.,.06,uv)*smoothstep(1.,.94,uv);v*=mix(1.,g.x*g.y,.2);o=vec4(v,0,1);}
 else if(pass==1){o=vec4(((T(U,1,0).x-T(U,-1,0).x)/h.x+(T(U,0,1).y-T(U,0,-1).y)/h.y)*.5,0,0,1);}
 else if(pass==2){vec2 w=1./(h*h);o=vec4(((T(Pr,1,0).x+T(Pr,-1,0).x)*w.x+(T(Pr,0,1).x+T(Pr,0,-1).x)*w.y-T(U,0,0).x)/(2.*(w.x+w.y)),0,0,1);}
 else o=vec4(T(U,0,0).xy-.5*vec2(T(Pr,1,0).x-T(Pr,-1,0).x,T(Pr,0,1).x-T(Pr,0,-1).x)/h,0,1);}`;
/* Grains. A: screen x,y, depth z, age 0..1.  B: velocity x,y (screen), z, and in w both density (whole part, 0..255) and form membership (fraction) */
const GR=H+`
const float ZN=.32,ZF=3.4,ZR=1.3;
float vn(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*(3.-2.*f);
#define Q(a,b,c) h3(i+ivec3(a,b,c)).x
return mix(mix(mix(Q(0,0,0),Q(1,0,0),f.x),mix(Q(0,1,0),Q(1,1,0),f.x),f.y),mix(mix(Q(0,0,1),Q(1,0,1),f.x),mix(Q(0,1,1),Q(1,1,1),f.x),f.y),f.z);}
float memOf(float w){return fract(w)/.99;}float denOf(float w){return floor(w)/255.;}
`;
const UPD=GR+`
uniform sampler2D A,B,U,F0,F1;uniform float fall,spin,bvz,depth,gather,agit,life,throat,share,blink,dil,isEye,kill,formz,fsz,zoff,sink;
uniform vec4 body,stir;uniform vec2 gz,fpos,stirv;uniform mat3 pose;uniform sampler2D Flow;uniform float ride,wake,fold,folds,firm;
vec2 current(vec2 p){vec2 u=texture(U,quv(p)).xy;if(fold<.003)return u;float r=length(p),near=smoothstep(.08,.5,r),a=atan(p.y,p.x),s=6.28318/folds,k=floor(a/s+.5)*s,b=a-k,m=sign(b+1e-6);r=min(r,min(asp,1.)*1.05);b=abs(b);vec2 v=texture(U,quv(r*vec2(cos(b),sin(b)))).xy;float e=s*.5;vec2 n=vec2(-sin(e),cos(e));v.y*=smoothstep(0.,.3,r*b);v-=n*dot(v,n)*(1.-smoothstep(0.,.3,r*(e-b)));v.y*=m;float c=cos(k),d=sin(k);return mix(u,vec2(c*v.x-d*v.y,d*v.x+c*v.y)*1.6,fold*near);}
layout(location=0) out vec4 oA;layout(location=1) out vec4 oB;
vec3 homeAt(vec3 h){ivec2 hc=ivec2(h.xy*256.);vec4 a=texelFetch(F0,hc,0);float w=texelFetch(F1,hc,0).x;vec3 p=a.xyz;
 if(isEye>.5){float r=length(p.xy);if(r<.42){float t=clamp((r-.17)/.25,0.,1.);p.xy*=mix(mix(.17,.33,dil),.42,t)/max(r,.01);}p.xy+=gz*w;float lo=-.40*(1.-p.x*p.x/1.44);p.y=mix(p.y,lo-.01,blink*step(lo,p.y));}
 return pose*p;}
vec2 carried(vec2 p){float r=.16*(1.-smoothstep(.4,1.,wake));vec2 v=texture(Flow,quv(p)).xy;if(r<.004)return v;for(int i=0;i<6;i++){float t=float(i)*2.4;v+=texture(Flow,quv(p+r*sqrt((float(i)+.7)/6.)*vec2(cos(t),sin(t)))).xy;}return v/7.;}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(A,c,0),b=texelFetch(B,c,0);
 vec3 id=h3(ivec3(c,1)),id2=h3(ivec3(c,2));vec3 rn=h3(ivec3(c,frame+100)),rm=h3(ivec3(c.yx,frame+7777));
 vec2 dom=vec2(asp,1.)*EXT;
 float mem=memOf(b.w),den=denOf(b.w),want=step(id.x,gather*share);
 float L=min(life,mix(9.,1.1,ride))*(.5+id.y)*mix(1.,1.6,want);
 a.w+=dt/L;
 vec3 hm=homeAt(h3(ivec3(c,3)));hm.z*=1.-.85*firm;float hz=formz+hm.z*fsz;vec2 hq=(hm.xy*fsz)*(formz/max(hz,.2))+fpos;
 bool dead=a.w>=1.||a.z<ZN||a.z>ZF*1.05||any(greaterThan(abs(a.xy),dom*1.02))||kill>.5;
 float ze;
 if(dead){
  float z=mix(ZN+.1,ZF,pow(rn.z,.62));vec2 q=(rn.xy*2.-1.)*dom;
  if(ride>0.){vec2 q2=(rm.xy*2.-1.)*dom;float m=texture(Flow,quv(q)).z,m2=texture(Flow,quv(q2)).z;m=.12+m*(1.-m)*4.*ride;m2=.12+m2*(1.-m2)*4.*ride;if(rm.z*(m+m2)<m2)q=q2;}
  if(want>.5){float s=sqrt(-2.*log(max(rn.x,1e-4)));vec2 g=s*vec2(cos(6.2832*rn.y),sin(6.2832*rn.y));q=hq+g*mix(.02,.34,rm.x*rm.x);z=hz+(rm.y-.5)*.5;}
  a=vec4(q,clamp(z,ZN+.05,ZF),kill>.5?rm.z:0.);
  ze=mix(ZR,a.z,depth);vec2 u=texture(U,quv(a.xy)).xy;
  b=vec4(u*pow(ZR/ze,.6)+spin*(ze/ZR)*vec2(-a.y,a.x),want>.5?0.:-fall-bvz,want);
  vec3 w=vec3(a.xy*a.z,a.z+zoff);float n=.62*vn(w*vec3(1.5,1.5,1.9)+3.)+.38*vn(w*4.1+vec3(time*.07));den=smoothstep(.27,.73,n);mem=want;
 }
 ze=mix(ZR,a.z,depth);
 vec2 u=current(a.xy);float near=ZR/ze;
 vec3 tv=vec3(u*pow(near,.6)+spin*(.35+.65*ze/ZR)*vec2(-a.y,a.x),-fall*(.8+.4*id2.x)-bvz);tv.y-=sink*(.6+.8*id2.x)*pow(near,.7);
 if(ride>0.)tv=mix(tv,vec3(carried(a.xy),0.),ride*(.8+.2*id2.x));
 float tau=(.12+.5*id2.y*id2.y)*mix(1.,near,.5)*(1.-.97*ride);
 vec3 v=b.xyz;v+=(tv-v)*(1.-exp(-dt/tau));
 v.xy+=(rn.xy-.5)*agit*(1.-.8*ride)*4.5*sqrt(dt)*sqrt(near);v.z+=(rn.z-.5)*agit*(1.-ride)*2.*sqrt(dt);
 if(throat>0.){float R=.42*throat/ze,r=length(a.xy);v.xy+=a.xy/max(r,1e-3)*throat*7.*dt*smoothstep(R,R*.35,r);}
 {vec2 d=a.xy-body.xy;float r=length(d);v.xy+=d/max(r,1e-3)*body.w*2.6*dt*(r/body.z)*exp(-r*r/(body.z*body.z*.8))*near;}
 mem+=(want-mem)*(1.-exp(-dt*(want>.5?2.2:3.5)));
 if(want>.5){
  vec2 d=hq-a.xy,s=a.xy-stir.xy;float r=length(d),melt=min(stir.w,1.)*exp(-dot(s,s)/.08),k=mix(mix(4.,30.,id2.z),mix(26.,60.,id2.z),firm)*mem*(1.-.98*melt);v.xy+=stirv*melt*(.4+id2.x)*dt*6.;
  vec2 acc=d*min(1.,.45/max(r,1e-3))*k;float dz=clamp(hz-a.z,-.6,.6);
  v+=vec3(acc,dz*k)*dt;v*=exp(-dt*mix(2.,2.*sqrt(max(k,.01)),.8)*mem);
  v.xy+=u*dt*2.*(1.-firm*(1.-melt));
  a.w+=dt*smoothstep(.5,1.2,r)*2.;}
 a.xy+=(v.xy-a.xy*v.z/ze*(1.-mem*.85))*dt;a.z+=v.z*dt;
 oA=a;oB=vec4(v,floor(den*255.)+clamp(mem,0.,1.)*.99);}`;
const DVS=GR+`
uniform sampler2D A,B,F0,Sil;uniform int tw;uniform float shut;uniform float px,depth,gather,warmth,throat,weather,settle,focR,point,amber,fsz;uniform vec2 fpos;uniform vec4 body;uniform sampler2D Place,Flow;uniform float ride;
out vec3 col;out float rad,size;out vec2 seg;
void main(){ivec2 c=ivec2(gl_VertexID%tw,gl_VertexID/tw);vec4 a=texelFetch(A,c,0),b=texelFetch(B,c,0);
 vec3 id=h3(ivec3(c,4)),hr=h3(ivec3(c,3));float ze=mix(ZR,a.z,depth),mem=memOf(b.w);
 float f=smoothstep(0.,.18,a.w)*smoothstep(1.,.78,a.w);f=mix(1.,f,settle);
 f*=smoothstep(ZN,ZN+.3,a.z)*smoothstep(ZF,ZF-.7,a.z);
 float y=pow(ZR/ze,1.35)*(.25+1.9*id.x*id.x*id.x)*mix(1.,.05+2.6*pow(denOf(b.w),1.5),weather*(1.-ride));
 float fb=texelFetch(F0,ivec2(hr.xy*256.),0).w;
 float sil=texture(Sil,(a.xy-fpos)/fsz/vec2(1.7,1.15)*.5+.5).r*gather;
 y=mix(y*(1.-sil),(.3+1.4*id.x*id.x)*fb*1.75,mem*smoothstep(0.,.4,gather+mem*.3));
 float k=ride>0.?smoothstep(.02,.5,texture(Flow,quv(a.xy)).z*1.12-.12*id.z)*ride:0.;y=mix(y,.8+.3*id.x,.85*k);
 float r=length(a.xy);y*=1.-min(throat*1.5,.97)*exp(-pow(r*ze/.34,2.));
 y*=pow(1.+r*r/(focR*focR),-1.5);y*=1.+point*9.*exp(-r*r/.0016);
 {vec2 d=a.xy-body.xy;y*=1.-.55*body.w*exp(-dot(d,d)/(body.z*body.z*.45));}
 float d=clamp(2.55*sqrt(ZR/ze)*(.8+.45*id.y),1.9,6.2); // px at 2160p, 84 px/deg: at most .085 deg with the soft skirt
 d=mix(d,4.6,k);
 d*=px;float over=max(1.,1.35/d);d*=over;y/=over*over;
 float n=smoothstep(ZF,ZN+.3,ze);float w=warmth*(.55+.45*n);
 col=w>0.?mix(vec3(1),vec3(1.18,.97,.78),w):mix(vec3(1),vec3(.74,.98,1.32),-w);col=mix(col,vec3(1.5,1.,.22),amber*mem);col*=y*f/dot(col,vec3(.2126,.7152,.0722));
 if(k>0.){vec3 s=texture(Place,a.xy/vec2(asp,1.)*.5+.5).rgb;s.r=min(s.r,(s.g+s.b)*1.25+.03);col=mix(col,dot(col,vec3(.33))*s*2.6,k);}
 seg=(b.xy-a.xy*b.z/ze*(1.-mem*.85))*shut;float sl=length(seg),mx=44.*px;if(sl>mx){seg*=mx/sl;sl=mx;}col/=1.+sl/d;size=d+1.+sl;
 rad=d*.5+.5;gl_PointSize=y*f<.004?0.:size;gl_Position=y*f<.004?vec4(3,3,0,1):vec4(a.xy/vec2(asp,1.),0,1);}`;
const DFS=`#version 300 es
precision highp float;in vec3 col;in float rad,size;in vec2 seg;out vec4 o;
void main(){vec2 p=(gl_PointCoord-.5)*vec2(size,-size);float r=length(p-seg*clamp(dot(p,seg)/max(dot(seg,seg),1e-4),-.5,.5));o=vec4(col*clamp(rad-r,0.,1.),1);}`;
const TONE=H+`
uniform sampler2D Acc,Ex;uniform float light,fade;out vec4 o;
vec3 lod(vec2 uv,vec2 R,float l){vec2 s=exp2(l)/R*.6;return(textureLod(Acc,uv+s*vec2(1,.4),l).rgb+textureLod(Acc,uv+s*vec2(-.4,1),l).rgb+textureLod(Acc,uv-s*vec2(1,.4),l).rgb+textureLod(Acc,uv-s*vec2(-.4,1),l).rgb)*.25;}
vec3 tone(ivec2 px,vec2 R,float e){vec2 uv=(vec2(px)+.5)/R;float l0=log2(R.y/2160.)+5.;vec3 c=texelFetch(Acc,px,0).rgb,g=(lod(uv,R,l0)+lod(uv,R,l0+1.2)+lod(uv,R,l0+2.4))/3.;
 c=mix(c,g,.07)*e;float G=dot(g,vec3(.2126,.7152,.0722))*e;
 c/=1.+G*1.6;
 return c/pow(1.+c*c*c,vec3(1./3.));}
`;
const SKE=TONE+`
void main(){vec2 R=vec2(textureSize(Acc,0));vec2 r=h3(ivec3(ivec2(gl_FragCoord.xy),frame)).xy;
 o=vec4(dot(tone(ivec2((floor(gl_FragCoord.xy)+r)/vec2(64,32)*R),R,texelFetch(Ex,ivec2(0),0).x),vec3(.2126,.7152,.0722)));}`;
const EXP=H+`
uniform sampler2D Sk,Ex;uniform float light;out vec4 o;
void main(){float e=texelFetch(Ex,ivec2(0),0).x,m=texelFetch(Sk,ivec2(0),6).x;
 float k=mix(.069,.64,smoothstep(.15,.5,abs(log(max(m,1e-5)/max(light,1e-4)))));o=vec4(clamp(e*pow(clamp(max(light,1e-4)/max(m,1e-5),.2,5.),k),.001,60.),m,0,1);}`;
const OUT=TONE+`
uniform float world;uniform sampler2D Place,Flow;
void main(){vec2 R=vec2(textureSize(Acc,0));vec3 c=tone(ivec2(gl_FragCoord.xy),R,texelFetch(Ex,ivec2(0),0).x);
 if(world>.001){vec2 q=(gl_FragCoord.xy/R*2.-1.)*vec2(asp,1.),e=1./vec2(textureSize(Place,0)),uv=gl_FragCoord.xy/R;
  vec3 s=texture(Place,uv).rgb,b=(texture(Place,uv+vec2(e.x,0)).rgb+texture(Place,uv-vec2(e.x,0)).rgb+texture(Place,uv+vec2(0,e.y)).rgb+texture(Place,uv-vec2(0,e.y)).rgb)*.25;
  s=max(s+(s-b)*.45,min(s,b)*.6);s.r=min(s.r,(s.g+s.b)*1.25+.03);s=min(s*light*6.4,1.1);                                 // never a saturated red
  if(world<1.){float m=texture(Flow,quv(q)).z,g=min(dot(c,vec3(.33))/(dot(s,vec3(.33))+.03),1.);c=mix(c,s,smoothstep(.42,1.,m+.5*(g-.6)*m*(1.-m)));}
  else c=s;}
 c*=fade;c=mix(c*12.92,1.055*pow(min(c,1.),vec3(1./2.4))-.055,step(.0031308,c));
 o=vec4(c+(h3(ivec3(gl_FragCoord.xy,frame)).x-.5)/255.*step(1e-4,light*fade),1);}`;
const start=(vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return p};
function prog(p){if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getAttachedShaders(p).map(h=>gl.getShaderInfoLog(h)).join('')+gl.getProgramInfoLog(p));
 const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=[gl.getUniformLocation(p,a.name),a.type]}
 return o=>{gl.useProgram(p);let unit=0;for(const k in o){const x=u[k];if(!x)continue;const v=o[k];switch(x[1]){case gl.FLOAT_VEC3:gl.uniform3fv(x[0],v);break;case gl.FLOAT:gl.uniform1f(x[0],v);break;case gl.FLOAT_VEC2:gl.uniform2fv(x[0],v);break;case gl.FLOAT_VEC4:gl.uniform4fv(x[0],v);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(x[0],false,v);break;case gl.SAMPLER_2D:gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(x[0],unit++);break;default:gl.uniform1i(x[0],v)}}}}
const[pF,pU,pD,pS,pE,pO]=[[VS,FLU],[VS,UPD],[DVS,DFS],[VS,SKE],[VS,EXP],[VS,OUT]].map(x=>start(...x)).map(prog);
gl.bindVertexArray(gl.createVertexArray());
const places=WORLDS.list.map(w=>({...w,at:{p:start(VS,w.draw)}})),reuse={p:start(VS,WORLDS.REUSE)},flow={p:start(VS,WORLDS.FLOW)},move={p:start(VS,WORLDS.MOVE)},ready=x=>x.run??=prog(x.p);
// [rows of rays, refreshes one picture is painted over] for each step of near, for the Temple and for Acid. Only the Temple can be painted in strips and moved to where you are, because the water moves by itself.
const STEPS=[[[620,1],[620,2],[620,3],[540,4],[470,5],[410,6],[350,8]],[[620,1],[540,1],[470,1],[410,1],[350,1],[300,1],[250,1]]],near=[0,0];let pl=null,pi=0,pn=0,was=null,key=null,last=null,poses=[],lag=0,shown=null;
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r-.5};
// Drivers put off some work until the first draw, so each shader draws a few pixels behind the menu.
const par=gl.getExtension('KHR_parallel_shader_compile'),cold=[...places.map(g=>g.at),flow,reuse,move];let tiny=null;
function prime(){const x=cold[0];if(!x||par&&!gl.getProgramParameter(x.p,par.COMPLETION_STATUS_KHR))return;cold.shift();tiny??=target(4,4).f;
 const id=[1,0,0,0,1,0,0,0,1];bind(tiny,4,4);tri(ready(x),{R:[4,4],T:[4,4],asp:1,ro:[0,2,0],ro0:[0,2,0],look:id,look0:id,wide:1,wide0:1,size:1,unit:1,Pre:sk,Now:sk,Old:sk})}
function place(){const g=places[X.kind];stepDt=was?X.wt-was.wt:1/60;if(!was)shown=null;
 if(!was||was.kind!==X.kind){fresh=true;g.walk.reset();was=key=last=null;poses=[];lag=0;seedM=X.world>.5?1:0;w0=X.world}
 const now=g.walk.step(was?Math.max(0,X.zoom-was.zoom):0,was?clamp(X.wt-was.wt,0,.1):0,X.wt,X);now.wide=1-(g.pre?.045:0)*S.breath;poses.push(now);if(poses.length>24)poses.shift();was={kind:X.kind,wt:X.wt,zoom:X.zoom};
 const fit=(o,k,w,h)=>{const x=o[k];if(x&&x.w===w&&x.h===h)return x;if(x){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)}return o[k]=target(w,h)};
 if(!key){const[rows,n]=STEPS[X.kind][near[X.kind]],k=Math.min(1,rows/Math.min(W,Hh)),w=Math.round(W*k),h=Math.round(Hh*k),K=Math.min(2,1/k),j=++pn%32+1,wide=now.wide*(n>1?1.05:1);
  pl??={b:[null,null]};fit(pl,'raw',w,h);key={pose:now,n,i:0,wide,to:[Math.round(w*K),Math.round(h*K)],C:{...now.un,arr:0,ro:now.p,look:WORLDS.pack(now),wide,R:[w,h],jit:[halton(j,2),halton(j,3)],asp,wt:X.wt,...looks(),lung:S.breath,grow:growth()}};
  if(g.pre){const p=fit(pl,'pre',Math.ceil(w/8),Math.ceil(h/8)),d=ready(g.at);bind(p.f,p.w,p.h);tri(d,{...key.C,R:[w/8,h/8],jit:[0,0],cone:2/(h/8)/1.2/Math.sqrt(Math.min(1,asp))*.85*wide,Pre:sk})}}
 const{C,n}=key,[w,h]=C.R,y=Math.round(h*key.i/n),y1=Math.round(h*++key.i/n);bind(pl.raw.f,w,h);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,y,w,y1-y);tri(ready(g.at),{...C,cone:0,Pre:g.pre?pl.pre.t:sk});gl.disable(gl.SCISSOR_TEST);
 if(key.i===n){const o=fit(pl.b,1-pi,...key.to),a=key.pose,b=last?.pose||a;bind(o.f,o.w,o.h);
  tri(ready(reuse),{...C,ro:a.p,look:WORLDS.pack(a),ro0:b.p,look0:WORLDS.pack(b),wide0:last?last.wide:key.wide,unit:a.unit,T:[o.w,o.h],Now:pl.raw.t,Old:last?pl.b[pi].t:sk,keep:last?1:0,blend:Math.min(3,1+.4*(n-1))});pi=1-pi;last={pose:a,wide:key.wide};key=null}
 lag+=clamp(1.5*(n-1)-lag,-.1,.1);if(!last)return;if(lag<.01){shown=pl.b[pi];ride(last.pose,poses[poses.length-2],last.wide,g);return}
 const q=Math.max(0,poses.length-1-lag),i=Math.floor(q),A=poses[i],B=poses[Math.min(i+1,poses.length-1)],m=(a,b)=>a.map((x,k)=>x+(b[k]-x)*(q-i)),v={p:m(A.p,B.p),x:m(A.x,B.x),y:m(A.y,B.y),f:m(A.f,B.f)},o=fit(pl,'view',pl.b[pi].w,pl.b[pi].h),a=last.pose;
 bind(o.f,o.w,o.h);tri(ready(move),{asp,ro:v.p,look:WORLDS.pack(v),wide:A.wide+(B.wide-A.wide)*(q-i),ro0:a.p,look0:WORLDS.pack(a),wide0:last.wide,unit:a.unit,T:[o.w,o.h],Old:pl.b[pi].t});shown=o;
 if(X.world<.999){const q0=Math.max(0,q-1),j=Math.floor(q0),A0=poses[j],B0=poses[Math.min(j+1,poses.length-1)],m0=(a,b)=>a.map((x,k)=>x+(b[k]-x)*(q0-j));ride({...v,unit:a.unit},{p:m0(A0.p,B0.p),x:m0(A0.x,B0.x),y:m0(A0.y,B0.y),f:m0(A0.f,B0.f)},A.wide,g)}}
let flowT=null,flow1,arrT,stepDt=1/60,seedM=0,way=1,w0=0,fresh=true;
function ride(a,b,wide,g){if(X.world>.999){seedM=1;w0=1;return}if(!b)return;if(!flowT)[flowT,flow1,arrT]=[0,1,2].map(()=>target(320,320));
 if(X.world!==w0)way=Math.sign(X.world-w0);w0=X.world;bind(arrT.f,320,320);tri(ready(g.at),{...poses.at(-1).un,asp,R:[320,320],ro:a.p,look:WORLDS.pack(a),wide,arr:a.unit,Pre:shown.t,grow:growth(),lung:S.breath,wt:X.wt,...looks()});
 [flowT,flow1]=[flow1,flowT];bind(flowT.f,320,320);tri(ready(flow),{Arr:arrT.t,Was:flow1.t,seed:seedM,way,world:X.world,asp,T:[320,320],ro:a.p,look:WORLDS.pack(a),wide,ro0:b.p,look0:WORLDS.pack(b),wide0:wide,unit:a.unit,sec:Math.max(stepDt,.004),Now:shown.t,Old:g.pre||!pl.b[1-pi]?shown.t:pl.b[1-pi].t,wet:g.pre||!pl.b[1-pi]?0:1});seedM=-1;fresh=false}
const growth=()=>clamp((X.world-.08+.04*S.breath*ss(.2,.35,X.world)*(1-ss(.8,.95,X.world)))/.89);
const riding=()=>was&&shown&&!fresh?ss(0,.28,X.world):0;
function tex(w,h,int,fmt,type,filt,data=null){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,int,w,h,0,fmt,type,data);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,filt],[gl.TEXTURE_MAG_FILTER,filt===gl.LINEAR_MIPMAP_LINEAR?gl.LINEAR:filt],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
const target=(w,h)=>{const t=tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR);return{t,f:fbo(t),w,h}};
function fbo(...t){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);t.forEach((x,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0));gl.drawBuffers(t.map((_,i)=>gl.COLOR_ATTACHMENT0+i));return f}
const TW=1024;const cache=new Map();let TH=0,rows=0,W=0,Hh=0,asp=16/9,g=[],gi=0,acc,accF,kill=1;
const FW=256,FH=144;
let[u0,u1,p0,p1,dv]=Array.from({length:5},()=>target(FW,FH));
const ex=[0,1].map(()=>{const t=tex(1,1,gl.RGBA32F,gl.RGBA,gl.FLOAT,gl.NEAREST);return{t,f:fbo(t)}});let ei=0;const sk=tex(64,32,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR_MIPMAP_LINEAR),skF=fbo(sk);
for(const e of ex){gl.bindFramebuffer(gl.FRAMEBUFFER,e.f);gl.clearColor(1,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)}
// [most rows of pixels, most grains] for each tier
const TIERS=[[2160,1.05e6],[1440,6e5],[1080,3.5e5],[720,2e5],[540,1.1e5],[400,6e4]];let tier=3,probing=false;
function resize(){let w=innerWidth*devicePixelRatio,h=innerHeight*devicePixelRatio;if(probing){const a=screen.width*devicePixelRatio,b=screen.height*devicePixelRatio;w=Math.max(a,b,w);h=Math.min(a,b)}
 const k=Math.min(1,TIERS[tier][0]/Math.min(w,h));const nw=Math.max(1,Math.round(w*k)),nh=Math.max(1,Math.round(h*k));
 if(nw!==W||nh!==Hh||!acc){W=cv.width=nw;Hh=cv.height=nh;asp=W/Hh;if(acc){gl.deleteTexture(acc);gl.deleteFramebuffer(accF)}
  acc=tex(W,Hh,gl.R11F_G11F_B10F,gl.RGB,gl.HALF_FLOAT,gl.LINEAR_MIPMAP_LINEAR);accF=fbo(acc);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindTexture(gl.TEXTURE_2D,acc);gl.generateMipmap(gl.TEXTURE_2D)}
 rows=Math.round(clamp(W*Hh/6,6e4,TIERS[tier][1])/TW);
 if(rows>TH){TH=Math.max(rows,Math.round(3.5e5/TW));for(const x of g){gl.deleteTexture(x.a);gl.deleteTexture(x.b);gl.deleteFramebuffer(x.f)}
  g=[0,1].map(()=>{const a=tex(TW,TH,gl.RGBA32F,gl.RGBA,gl.FLOAT,gl.NEAREST),b=tex(TW,TH,gl.RGBA32F,gl.RGBA,gl.FLOAT,gl.NEAREST);return{a,b,f:fbo(a,b)}});kill=1}
}

let seed=1;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const F0=tex(256,256,gl.RGBA32F,gl.RGBA,gl.FLOAT,gl.NEAREST,new Float32Array(262144)),F1=tex(256,256,gl.R32F,gl.RED,gl.FLOAT,gl.NEAREST,new Float32Array(65536));
const SIL=tex(128,72,gl.R8,gl.RED,gl.UNSIGNED_BYTE,gl.LINEAR);
const FORMS={
eye(x,y){const ax=Math.abs(x)/1.32;if(ax>1)return null;const sk=x*.10,up=.56*(1-(x/1.2)**2)+sk*.5*(1-(x/1.2)**2),lo=-.40*(1-(x/1.2)**2),r=Math.hypot(x,y),t=Math.atan2(y,x);
 if(y<up&&y>lo&&Math.abs(x)<1.2){const w=ss(1.15,.42,r);let b;
  if(r<.17)return null;
  if(r<.42){const f=.5+.5*Math.sin(t*41+4*Math.sin(t*5)+r*12)*Math.sin(t*17+2),g=.5+.5*Math.sin(t*9+3*Math.sin(t*3));b=.10+1.0*f*f*ss(.42,.22,r)+.55*g*Math.exp(-(((r-.225)/.035)**2));b*=ss(.42,.37,r)*(.75+.5*ss(.3,-.3,y))}
  else b=(.34+.10*Math.sin(x*9+y*30)*Math.sin(y*17-x*6))*ss(.42,.50,r)*(1-.88*ss(.42,1.1,Math.abs(x)));
  b*=lerp(.08,1,ss(0,.2,up-y))*lerp(.5,1,ss(0,.05,y-lo));return[b,.25*Math.sqrt(Math.max(0,1-r*r*.6)),w]}
 if(y>=up){const d=y-up,c=.13+.05*(1-ax*ax);const env=ss(1,.45,Math.hypot(x/1.35,(y-.1)/.98));return[env*(.10*ss(0,.03,d)*ss(c,c*.4,d)+.55*ss(c,c+.03,d)*Math.exp(-(d-c)*4.2)*ss(1.05,.45,ax))*ss(1,.7,ax)+.5*Math.exp(-(((d-c*.55)/.04)**2))*ss(.95,.4,ax),.12-.2*d,0]}
 const d=lo-y;return[(.75*Math.exp(-(((d-.02)/.014)**2))+.34*Math.exp(-(((d-.13)/.07)**2))+.10*Math.exp(-d*4))*ss(1,.45,ax),.08-.2*d,0]},
lights(x,y){let b=0;for(const[a,c]of[[-.265,.113],[.265,.113],[0,-.45]])b+=Math.exp(-((x-a)**2+(y-c)**2)/.0011);return[b,.1,0]},
dot(x,y){return[Math.exp(-(x*x+y*y)/.0016),.1,0]}
};
let form,area=1;
const shareNow=()=>clamp(area/(4*asp)*(form==='eye'?3.6:2.3),.012,.62);
function paintForm(f,show=true){let c=cache.get(f);if(!c)cache.set(f,c=makeForm(f));if(!show)return;area=c.area;
 gl.bindTexture(gl.TEXTURE_2D,F0);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,256,gl.RGBA,gl.FLOAT,c.h);
 gl.bindTexture(gl.TEXTURE_2D,F1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,256,gl.RED,gl.FLOAT,c.h1);
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.bindTexture(gl.TEXTURE_2D,SIL);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,128,72,0,gl.RED,gl.UNSIGNED_BYTE,c.sr)}
function makeForm(form){let half=1;const N=384,X0=1.7,w=new Float32Array(N*N),zz=new Float32Array(N*N),ww=new Float32Array(N*N),f=FORMS[form],cx=(i)=>((i+.5)/N*2-1)*X0,cy=j=>((j+.5)/N*2-1)*1.15;
 const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,N,N);
 if(!f){x.save();x.scale(1.15/X0,1);const iw=N*X0/1.15;
  x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';const ls=form.split('|');let s=N*.92/ls.length**.75;x.font=`600 ${s}px Arial,"Liberation Sans",sans-serif`;const m=Math.max(...ls.map(l=>x.measureText(l).width));s*=Math.min(1,iw*.94/m);x.font=`600 ${s}px Arial,"Liberation Sans",sans-serif`;const q=x.measureText(ls[0]),lh=s*.95;half=Math.max(...ls.map(l=>x.measureText(l).width))/iw*X0;ls.forEach((l,i)=>x.fillText(l,iw/2,N/2+(q.actualBoundingBoxAscent-q.actualBoundingBoxDescent)/2+(i-(ls.length-1)/2)*lh));
  x.restore();const d=x.getImageData(0,0,N,N).data;x.filter='blur(12px)';x.drawImage(c,0,0);x.filter='none';const e=x.getImageData(0,0,N,N).data;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=((N-1-j)*N+i)*4,o=j*N+i;w[o]=((d[k]*.21+d[k+1]*.72+d[k+2]*.07)/255)**2;zz[o]=e[k]/255*.2}}
 else for(let j=0;j<N;j++)for(let i=0;i<N;i++){const r=f(cx(i),cy(j));if(r){w[j*N+i]=r[0];zz[j*N+i]=r[1];ww[j*N+i]=r[2]}}
 let area=0;for(let i=0;i<N*N;i++)area+=w[i];area*=4*X0*1.15*.74/(N*N);
 let sum=0;const cdf=new Float64Array(N*N);for(let i=0;i<N*N;i++)cdf[i]=sum+=w[i];
 const h=new Float32Array(262144),h1=new Float32Array(65536);seed=5;const perm=new Uint32Array(65536).map((_,i)=>i);for(let i=65535;i>0;i--){const j=rnd()*(i+1)|0,t=perm[i];perm[i]=perm[j];perm[j]=t}
 let k=0;for(let n=0;n<65536;n++){const t=(n+rnd())/65536*sum;while(k<N*N-1&&cdf[k]<t)k++;const o=perm[n];h[o*4]=((k%N+rnd())/N*2-1)*X0;h[o*4+1]=(((k/N|0)+rnd())/N*2-1)*1.15;h[o*4+2]=zz[k];h[o*4+3]=sum?.5+.5*Math.pow(w[k],.5):0;h1[o]=ww[k]}
 const s=document.createElement('canvas');s.width=128;s.height=72;const y=s.getContext('2d',{willReadFrequently:true});y.fillStyle='#000';y.fillRect(0,0,128,72);const sx=q=>(q/X0*.5+.5)*128,sy=q=>(-q/1.15*.5+.5)*72;
 y.filter='blur(3px)';y.fillStyle='#fff';if(form==='eye'){y.beginPath();y.ellipse(64,sy(.08),sx(1.25)-64,(sy(-.52)-36),0,0,7);y.fill()}else{y.globalAlpha=.8;const t=document.createElement('canvas');t.width=t.height=N;const tx=t.getContext('2d'),im=tx.createImageData(N,N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)im.data.set([255,255,255,Math.min(255,w[j*N+i]*400)],((N-1-j)*N+i)*4);tx.putImageData(im,0,0);y.drawImage(t,sx(-X0),sy(1.15),sx(X0)-sx(-X0),sy(-1.15)-sy(1.15))}
 const sd=y.getImageData(0,0,128,72).data,sr=new Uint8Array(128*72);for(let j=0;j<72;j++)for(let i=0;i<128;i++)sr[j*128+i]=sd[((71-j)*128+i)*4]*(form==='eye'?.9:.75);
 return{h,h1,sr,area,half}}


let time=0,frame=0,lastB=0,bv=0,yawS=0,zoff=0,body={x:-2,y:0,vx:0,vy:0,r:.3,w:0},stir=[0,0,0,0],stirv=[0,0],sac={x:.5,y:.1,t:0,tx:.5,ty:.1},blinkT=0,nextBlink=4,fade=1;
const tri=(set,o)=>{set(o);gl.drawArrays(gl.TRIANGLES,0,3)},bind=(f,w,h)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h)};
function step(dt0){
 if(X.world>.999&&pl)return render(true);
 dt0=clamp(dt0,0,.05);const dt=dt0*(1-S.still);
 if(dt>0){lastDt=dt;time+=dt;frame++;zoff+=(S.fall)*dt;
  const C={asp,time,dt,frame},at=S.attention,lock=Math.max(ss(.45,1,at),ss(0,.2,S.throat)*S.gather),hush=1-.75*lock;
  bv=lerp(bv,(S.breath-lastB)/dt,1-Math.exp(-dt/.12));lastB=S.breath;
  {const wx=Math.sin(time*.31+1)*asp*.8,wy=Math.sin(time*.47)*.62,tx=lerp(wx,0,lock),ty=lerp(wy,0,lock),k=1-Math.exp(-dt*1.6);
   const nx=body.x+(tx-body.x)*k,ny=body.y+(ty-body.y)*k;body.vx=(nx-body.x)/dt;body.vy=(ny-body.y)/dt;body.x=nx;body.y=ny;body.w=ss(0,.25,at)*(1-ss(.1,.6,S.gather))*(1-ss(0,.2,S.throat));body.r=lerp(.27,.5,lock)*(1+.12*S.breath)}
  sac.t-=dt;if(sac.t<0){sac.t=.5+rnd()*1.7;sac.tx=(rnd()*2-1)*(1-lock);sac.ty=(rnd()*2-1)*.5*(1-lock)}sac.x+=(sac.tx*(1-lock)-sac.x)*(1-Math.exp(-dt*14));sac.y+=(sac.ty*(1-lock)-sac.y)*(1-Math.exp(-dt*14));
  nextBlink-=dt;if(nextBlink<0){nextBlink=3+rnd()*5+4*lock;blinkT=.34}blinkT=Math.max(0,blinkT-dt);const bl=blinkT>0?Math.sin(blinkT/.34*Math.PI):0;
  const vel=[body.x,body.y,body.r,body.w],bV=[body.vx,body.vy,0,0];
  gl.disable(gl.BLEND);
  if(kill){bind(p0.f,FW,FH);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);bind(u0.f,FW,FH);gl.clear(gl.COLOR_BUFFER_BIT)}
  const fs=[FW,FH],fl=(d,o)=>{bind(d.f,FW,FH);tri(pF,{...C,fs,body:vel,bvel:bV,stir,stirv,drift:S.drift*hush,...o})};
  fl(u1,{pass:0,U:u0.t,Pr:p0.t});fl(dv,{pass:1,U:u1.t,Pr:p0.t});for(let i=0;i<14;i++){fl(p1,{pass:2,U:dv.t,Pr:p0.t});[p0,p1]=[p1,p0]}fl(u0,{pass:3,U:u1.t,Pr:p0.t});stir[3]*=Math.exp(-dt*5);
  const eye=form==='eye',dots=form==='lights'||form==='dot',aim=1-ss(0,.2,S.throat),gz=[aim*sac.x*.42,aim*sac.y*.2],yawT=+form?.16*Math.sin(time*.4):0,yaw=(yawS+=(yawT-yawS)*(1-Math.exp(-dt*1.3))),pit=dots?.12*Math.sin(time*.37)*(1-.6*lock):0;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit);
  // screen right-handed with z away from the viewer, so relief is subtracted
  const pose=[cy,sp*sy,cp*sy, 0,cp,-sp, sy,-sp*cy,-cp*cy];
  bind(g[1-gi].f,TW,rows);tri(pU,{...C,A:g[gi].a,B:g[gi].b,U:u0.t,Flow:flowT?flowT.t:sk,ride:riding(),wake:X.world,fold:S.fold,folds:S.folds,F0,F1,fall:S.fall*(1-.55*lock),spin:S.spin,bvz:bv*.62+S.beat*.35,sink:S.sink,depth:S.depth,gather:S.gather,agit:S.agitation*hush,life:.03*Math.pow(133,S.settle),throat:S.throat,share:shareNow(),blink:eye?bl:0,stir,stirv,firm:/[A-Z]/.test(form)?1:0,dil:X.dilate,isEye:eye?1:0,kill,body:vel,gz,pose,fpos:[0,X.y],fsz:fsz(),zoff:zoff%4096,formz:1.25-.2*S.breath-.1*lock});
  gi=1-gi;kill=0}
 render()}
let exF=-1,lastDt=1/60;
const HALF={eye:1.3,lights:.45,dot:.45},fsz=()=>{const k=form==='lights'||form==='dot'?1:.86,w=(HALF[form]??cache.get(form).half)*k*X.size;return X.size*k*Math.min(1,asp*.9/w)},focR=()=>1.6*Math.pow(.045,S.focus)+.25*(1-S.focus)**4/Math.max(S.focus,.0005);
const lightNow=()=>{const R=focR(),a2=4*asp/Math.PI;return S.light*Math.pow(Math.min(1,2*R*R*(1-1/Math.sqrt(1+a2/(R*R)))/a2),.6)};
function render(hidden){if(!hidden)grain();
 if(X.world>.001)place();else was=null;
 bind(null,W,Hh);tri(pO,{world:!shown||X.world<=.001?0:X.world>.999?1:riding()>0?.5:0,Flow:flowT?flowT.t:sk,Place:shown?shown.t:sk,asp,frame,Acc:acc,Ex:ex[ei].t,light:lightNow(),fade})}
function grain(){
 bind(accF,W,Hh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 pD({Place:shown?shown.t:sk,ride:riding(),Flow:flowT?flowT.t:sk,shut:lastDt*.6*Hh*.5,asp,A:g[gi].a,B:g[gi].b,F0,Sil:SIL,tw:TW,px:Hh/2160,depth:S.depth,gather:S.gather,warmth:S.warmth,throat:S.throat,weather:S.weather*ss(.2,.6,S.settle),settle:ss(.1,.4,S.settle),focR:focR(),point:S.point,amber:S.amber,fpos:[0,X.y],fsz:fsz(),body:[body.x,body.y,body.r,body.w]});gl.drawArrays(gl.POINTS,0,TW*rows);
 gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,acc);gl.generateMipmap(gl.TEXTURE_2D);
 if(frame!==exF){exF=frame;const E={frame:frame+7919,Ex:ex[ei].t,light:lightNow()};
  bind(skF,64,32);tri(pS,{...E,Acc:acc});gl.bindTexture(gl.TEXTURE_2D,sk);gl.generateMipmap(gl.TEXTURE_2D);bind(ex[1-ei].f,1,1);tri(pE,{...E,Sk:sk});ei=1-ei}}


resize();
return{S,X,cv,step,resize,get grains(){return TW*rows},get tier(){return tier},set tier(v){v=clamp(v,0,TIERS.length-1);if(v!==tier){tier=v;resize()}},tiers:TIERS.length,get near(){return near[X.kind]},set near(v){near[X.kind]=clamp(v,0,6)},nears:near,prime,get spare(){return X.world>.3&&near[X.kind]<6},probe(on){probing=on;resize()},
 // Milliseconds for one picture. Reading a pixel back makes the GPU finish first.
 timed(dt){this.mean();const a=performance.now();step(dt);this.mean();return performance.now()-a},cost(n=3){this.mean();const a=performance.now();for(let i=0;i<n;i++)step(1/60);this.mean();return(performance.now()-a)/n},set fade(v){fade=v},reset(){yawS=0;was=null},
 form(f){if(f!==form){form=f;paintForm(f)}},warm(f){if(cache.has(f))return false;paintForm(f,false);return true},
 stir(x,y,vx,vy){stir=[x,y,0,1];stirv=[vx,vy]},get asp(){return asp},
 mean(){const v=new Float32Array(4);gl.bindFramebuffer(gl.FRAMEBUFFER,ex[ei].f);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,v);return v[1]}}})();
