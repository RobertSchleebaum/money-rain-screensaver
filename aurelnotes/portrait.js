// Invented people: a head built from simple shapes, shaded, then turned into engraved lines. No photo or real person behind any of them.
// hair: 0 bun, 1 long wavy, 2 short combed, 3 curly   dress: 0 high collar + brooch, 1 blouse, 2 coat with lapels, 3 cravat
const PEOPLE = {
  botanist:   { hair: 1, dress: 1, jaw: [.50,.60], nose: [.042,.066], brow: .0,  lip: 1.12, beard: 0, tash: 0, glass: 0, age: 0,  grey: .62, turn: .50, neck: .30 },
  clockmaker: { hair: 2, dress: 2, jaw: [.54,.62], nose: [.052,.090], brow: .03, lip: .85, beard: 0, tash: 1, glass: 1, age: 1,  grey: 1.15, turn: .46, neck: .37 },
  composer:   { hair: 3, dress: 3, jaw: [.52,.61], nose: [.050,.082], brow: .015,lip: 1.15, beard: 0, tash: 0, glass: 0, age: .3, grey: .50, turn: .42, neck: .34 },
  builder:    { hair: 2, dress: 2, jaw: [.57,.64], nose: [.054,.086], brow: .03, lip: .95, beard: 1, tash: 1, glass: 0, age: .5, grey: .55, turn: .52, neck: .40 },
  astronomer: { hair: 0, dress: 0, jaw: [.49,.61], nose: [.044,.068], brow: .0,  lip: 1.05, beard: 0, tash: 0, glass: 0, age: .15, grey: .60, turn: .48, neck: .30 },
};
function portrait(who, W, H, ink, paper) {
  const d = PEOPLE[who], f = v => { const s = String(v); return s.includes(".") ? s : s + "."; };
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: false });
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const vs = `#version 300 es
  in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;
  const fs = `#version 300 es
  precision highp float;out vec4 o;uniform vec2 R;uniform vec3 INK,PAPER;
  #define HAIR ${d.hair}
  #define DRESS ${d.dress}
  #define BEARD ${d.beard}
  #define TASH ${d.tash}
  #define GLASS ${d.glass}
  const float JW=${f(d.jaw[0])},JH=${f(d.jaw[1])},N1=${f(d.nose[0])},N2=${f(d.nose[1])},BROW=${f(d.brow)},LIP=${f(d.lip)},AGE=${f(d.age)},GREY=${f(d.grey)},NECK=${f(d.neck)};
  float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
  float smax(float a,float b,float k){return -smin(-a,-b,k);}
  float el(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
  float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
  float wob(vec3 p){return sin(p.x*5.1+sin(p.y*4.3))*sin(p.y*4.7+sin(p.z*3.9))+.5*sin(p.z*8.3+p.x*6.1)*sin(p.y*9.1);}
  const vec3 EC=vec3(.245,.04,.555);
  float mat;
  float skin(vec3 p){vec3 m=vec3(abs(p.x),p.yz);
   float d=el(p-vec3(0,.26,-.1),vec3(.68,.78,.81));
   d=smin(d,el(p-vec3(0,-.33,.14),vec3(JW,JH,.56)),.3);
   d=smin(d,length(m-vec3(.34,-.17,.41))-.2,.26);
   d=smin(d,cap(m,vec3(.07,.19,.69),vec3(.37,.185,.55),.05+BROW,.04+BROW*.5),.15);
   d=smax(d,-(length(m-vec3(.25,.04,.82))-.125),.14);
   d=smin(d,cap(p,vec3(0,.15,.69),vec3(0,-.19,.845),N1,N2),.1);
   d=smin(d,length(m-vec3(N2*.95,-.215,.775))-N2*.72,.05);
   d=smax(d,-(length(m-vec3(.035,-.262,.81))-.018),.025);
   d=smin(d,el(p-vec3(0,-.42,.63),vec3(.24,.17,.12)),.12);
   d=smin(d,el(m-vec3(.045,-.447,.725),vec3(.13*LIP,.032*LIP,.06)),.04);
   d=smin(d,el(p-vec3(0,-.525,.712),vec3(.125*LIP,.042*LIP,.065)),.045);
   d=smax(d,-cap(m,vec3(0,-.484,.79),vec3(.16*LIP,-.475,.70),.012,.004),.022);
   d=smin(d,length(p-vec3(0,-.77,.50))-.15,.24);
   d=smax(d,-cap(m,vec3(.17,-.27,.80),vec3(.27,-.47,.70),.012+.012*AGE,.006),.09);
   d=smin(d,cap(p,vec3(0,-.55,-.12),vec3(0,-1.7,-.28),NECK,NECK+.05),.16);
   d=smin(d,cap(m,vec3(.24,-.75,-.15),vec3(.06,-1.42,.12),.07,.06),.12);
   d=smin(d,el(m-vec3(.665,-.03,-.08),vec3(.06,.17,.11)),.03);
   float e=length(m-EC)-.133;
   vec3 q=m-EC;float open=.047-.35*(q.x)*(q.x)*4.;
   float up=max(length(q)-.150,-(q.y-open*.95)),lo=max(length(q)-.146,q.y+.062-.9*q.x*q.x);
   d=smin(d,min(up,lo),.03);return min(d,e);}
  float hair(vec3 p){vec3 m=vec3(abs(p.x),p.yz);float d;
  #if HAIR==0
   d=el(p-vec3(0,.31,-.17),vec3(.775,.84,.89));
   d=smax(d,-el(p-vec3(0,-.16,.80),vec3(.60,.74,.74)),.07);
   d=smax(d,-(p.y+.30-.5*(-p.z)),.12);
   d+=.018*sin(atan(p.x,p.y-.25)*15.+p.z*2.)*smoothstep(.62,.25,p.z);
   d=smin(d,length(p-vec3(.0,.62,-.98))-.36-.015*sin(p.y*30.+p.x*12.),.06);
  #elif HAIR==1
   float w=.035*sin(p.y*8.+atan(p.x,p.z)*2.)+.02*sin(atan(p.x-.12,p.z)*17.+p.y*2.);
   d=el(p-vec3(0,.30,-.14),vec3(.80,.88,.90));
   d=smin(d,el(m-vec3(.60,-.52,-.18),vec3(.29,.86,.42)),.25);
   d=smin(d,el(p-vec3(0,-.45,-.52),vec3(.75,.95,.4)),.2);
   d=smax(d,-el(p-vec3(0,-.22,.80),vec3(.565,.86,.78)),.06);
   d=smin(d,1e3,.01)+w; d=smax(d,-(length(vec2(p.x-.14,p.y-1.19))-.05),.06);
  #elif HAIR==2
   d=el(p-vec3(0,.33,-.14),vec3(.745,.835,.87));
   d=smin(d,el(p-vec3(-.1,.83,.33),vec3(.52,.24,.36)),.2);
   d=smax(d,-el(p-vec3(0,-.20,.84),vec3(.66,.80,.72)),.05);
   d=smax(d,-(p.y+.12-.45*(-p.z)),.08);
   d+=.014*sin(p.z*9.+p.y*11.+sin(p.x*7.)*1.4)+.006*sin(p.z*31.+p.y*22.);
  #else
   d=el(p-vec3(0,.38,-.18),vec3(.98,.97,.98));
   d=smin(d,el(m-vec3(.70,-.05,-.2),vec3(.3,.52,.42)),.2);
   d=smax(d,-el(p-vec3(0,-.22,.86),vec3(.60,.80,.86)),.08);
   d+=.05*wob(p*2.1)+.022*wob(p*4.6+2.);
  #endif
  #if BEARD
   float b=el(p-vec3(0,-.55,.20),vec3(.60,.56,.60));
   b=smax(b,-el(p-vec3(0,.02,.62),vec3(.62,.44,.52)),.08);b=smax(b,p.y+.10-.5*max(-p.z+.1,0.),.1);
   b=smax(b,-el(p-vec3(0,-.485,.80),vec3(.16,.065,.2)),.04);
   d=min(d,b+.012*sin(p.x*26.+sin(p.y*9.)*1.5));
  #endif
  #if TASH
   float t=cap(m,vec3(.03,-.345,.80),vec3(.24,-.43,.66),.055,.022);d=min(d,t+.005*sin(p.x*60.+p.y*30.));
  #endif
   return d;}
  float dress(vec3 p){vec3 m=vec3(abs(p.x),p.yz);
   float d=el(p-vec3(0,-2.16,-.28),vec3(1.5,.82,.66));d=smin(d,cap(m,vec3(.25,-1.45,-.3),vec3(1.0,-1.75,-.3),.22,.3),.3);
   float r=length((p.xz-vec2(0,-.2))/vec2(1.,1.04));
  #if DRESS==0
   d=smin(d,max(abs(r-(NECK+.09)+(p.y+1.2)*.12)-.03,abs(p.y+1.24)-.17),.05);
   d+=.012*sin(p.x*16.)*smoothstep(-1.4,-1.7,p.y);d=min(d,el(p-vec3(0,-1.31,.27),vec3(.085,.105,.06)));
  #elif DRESS==1
   d=min(d,cap(m,vec3(.03,-1.55,.34),vec3(.42,-1.18,-.12),.10,.07)+.012*sin(m.x*50.));
   d+=.014*sin(p.x*13.+p.y*3.);
  #elif DRESS==2
   d=min(d,max(abs(r-(NECK+.075))-.03,abs(p.y+1.22)-.13));
   d=min(d,el(m-vec3(.09,-1.36,.27),vec3(.13,.07+.0*m.x,.06)));
   d=min(d,cap(m,vec3(.10,-1.95,.52),vec3(.44,-1.24,-.05),.15,.09));
  #else
   d=min(d,max(abs(r-(NECK+.06))-.045,abs(p.y+1.2)-.15)+.01*sin(p.y*40.));
   d=min(d,el(p-vec3(0,-1.52,.33),vec3(.24,.28,.15))+.02*sin(p.x*28.+p.y*7.));
   d=min(d,cap(m,vec3(.24,-2.0,.46),vec3(.50,-1.22,-.10),.16,.10));
  #endif
   return d;}
  float specs(vec3 p){vec3 m=vec3(abs(p.x),p.yz);
  #if GLASS
   vec3 q=m-vec3(.25,.025,.80);float a=length(vec2(length(q.xy)-.185,q.z+q.x*.35))-.014;
   a=min(a,cap(p,vec3(-.07,.06,.84),vec3(.07,.06,.84),.012,.012));return min(a,cap(m,vec3(.43,.05,.73),vec3(.70,.08,-.05),.012,.012));
  #else
   return 1e3;
  #endif
  }
  float map(vec3 p){float d=skin(p),b=hair(p),c=dress(p),e=specs(p);mat=0.;if(b<d){d=b;mat=1.;}if(c<d){d=c;mat=2.;}if(e<d){d=e;mat=3.;}return d*.62;}
  vec3 nor(vec3 p){vec2 e=vec2(.003,0);float d=map(p);return normalize(vec3(map(p+e.xyy)-d,map(p+e.yxy)-d,map(p+e.yyx)-d));}
  float line(float x,float t){float w=clamp(fwidth(x),1e-4,.5),f=abs(fract(x)-.5)*2.;return smoothstep(t-w*2.,t+w*2.,f);}
  float tone(vec3 p,vec3 rd,mat3 M,out vec3 n,out float mt,out float rim){
   map(p);mt=mat;n=nor(p);vec3 L=normalize(M*vec3(-.62,.62,.62));
   float sh=1.,s=.035;for(int i=0;i<36;i++){float h=map(p+n*.012+L*s);sh=min(sh,7.*h/s);s+=clamp(h,.02,.15);if(h<.001||s>2.5)break;}sh=clamp(sh,0.,1.);
   float ao=1.;for(int i=1;i<5;i++){float h=.06*float(i);ao-=(h*.62-map(p+n*h))*1.1/float(i);}ao=clamp(ao,0.,1.);
   float df=clamp(dot(n,L)*.88+.12,0.,1.);rim=max(dot(n,-rd),0.);
   float l=(.26+.70*df*mix(.35,1.,sh))*mix(.5,1.,ao)*mix(.70,1.,smoothstep(0.,.6,rim));vec3 m=vec3(abs(p.x),p.yz);
   if(mt<.5){vec3 q=m-EC;
    if(length(q)<.137&&p.z>.4){vec3 gz=normalize(mix(vec3(0,0,1),M*vec3(0,0,1),.75));float a=acos(clamp(dot(normalize(p-vec3(sign(p.x)*EC.x,EC.yz)),gz),-1.,1.));
     l=.90*mix(.55,1.,smoothstep(.055,.015,q.y));l=mix(l,.36,smoothstep(.47,.43,a));l=mix(l,.16,smoothstep(.05,.0,abs(a-.44)));l=mix(l,.02,smoothstep(.22,.19,a));
     vec3 hl=normalize(gz+M*vec3(-.22,.22,0));if(acos(clamp(dot(normalize(p-vec3(sign(p.x)*EC.x,EC.yz)),hl),-1.,1.))<.10)l=1.;}
    else if(p.z>.4){float up=abs(length(q)-.150);if(q.y>.012&&q.y<.066-.2*q.x&&length(q)<.158&&up<.02)l*=.25;}
    float bx=m.x-.25,by=p.y-(.225+BROW*.4)+bx*bx*1.3-bx*.06;float bw=.030*(1.-smoothstep(.0,.2,bx))+.006;if(p.z>.35&&m.x>.09&&m.x<.44)l*=mix(mix(.28,.6,step(1.,GREY)),1.,smoothstep(bw*.6,bw*1.3,abs(by)));
    float lp=length(vec2(m.x/(.165*LIP),(p.y+.485)/(.075*LIP)));if(p.z>.5)l*=mix(.66,1.,smoothstep(.85,1.05,lp));
    l*=1.-AGE*.10*smoothstep(.6,1.,sin(p.y*46.+sin(p.x*6.)*.8))*smoothstep(.32,.4,p.y)*step(m.x,.36);
   }
   if(mt>.5&&mt<1.5){l*=GREY;}
   if(mt>1.5&&mt<2.5){
  #if DRESS==0
    l*=.56;if(length(p-vec3(0,-1.31,.27))<.125)l=min(1.,l*2.2);
  #elif DRESS==1
    bool col=min(length(vec3(abs(p.x),p.yz)-vec3(.03,-1.55,.34)),1.)<.0||cap(m,vec3(.03,-1.55,.34),vec3(.42,-1.18,-.12),.10,.07)<.03;l*=col?1.08:.60+.16*step(.0,sin(p.x*34.));
  #else
    bool shirt=m.x<.15+.16*(p.y+1.95)&&p.z>.1||p.y>-1.36&&length(p.xz-vec2(0,-.2))<NECK+.17;l*=shirt?1.05:.46;
  #endif
   }
   if(mt>2.5)l=.08;return clamp(l,0.,1.);}
  void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y*3.72;u.y-=.32;
   float a=${f(d.turn)},ca=cos(a),sa=sin(a);mat3 M=mat3(ca,0,-sa,0,1,0,sa,0,ca);float ti=.05;M=M*mat3(cos(ti),sin(ti),0,-sin(ti),cos(ti),0,0,0,1);
   vec3 ro=M*vec3(0,-.05,8.),rd=normalize(M*vec3(u.x,u.y,-8.));float t=5.,d;bool hit=false;
   for(int i=0;i<260;i++){d=map(ro+rd*t);if(d<.0008){hit=true;break;}t+=d;if(t>12.)break;}
   if(!hit){o=vec4(PAPER,0);return;}
   vec3 p=ro+rd*t,n;float mt,rim;float l=tone(p,rd,M,n,mt,rim);
   float N=100.,x1,x2,k;
   if(mt<.5){float ey=smoothstep(.16,.30,length(vec3(abs(p.x),p.yz)-EC))*smoothstep(.10,.2,length(p-vec3(0,-.22,.8)));x1=(u.y+(n.y*.10-n.x*.06)*ey)*N*.52;x2=(u.x*.8+u.y*.6+n.x*.10)*N*.52;l=pow(l,.92)*1.06;}
   else if(mt<1.5){float z;
  #if HAIR==0
    z=length(p-vec3(0,.62,-.98))<.42?(p.y*.8+p.x*.6)*22.:atan(p.x,p.y-.25)*13.+p.z*1.2;
  #elif HAIR==1
    z=atan(p.x-.12,p.z+.12)*13.+sin(p.y*8.+p.x*2.)*.55;if(p.y<-.55)z=mix(z,p.x*22.+sin(p.y*8.)*.8,smoothstep(-.55,-.95,p.y)*step(p.x,0.));if(p.y>.75)z=mix(z,(p.z*1.+p.x*.25)*20.,.0);
  #elif HAIR==2
    z=atan(p.x+.12,p.y-.12)*12.+p.z*1.6+sin(p.z*5.)*.35;if(p.y<-.02&&p.z>-.1)z=atan(p.x,p.z+.05)*13.+sin(p.y*8.+p.x*3.)*.45;
  #else
    z=(p.y+p.x*.5)*14.+wob(p*2.1)*3.2+wob(p*4.6+2.)*1.2;
  #endif
    x1=z*2.3;x2=z*2.3+u.y*38.;l*=.86+.30*sin(z*1.15+sin(p.y*5.)*.7)*.7;l=clamp(l*1.12,.0,.97);}
   else{x1=(u.y*.8+u.x*.55*sign(p.x+.0)+n.y*.12)*N*.46;x2=(u.y*.8-u.x*.6)*N*.46;}
   k=1.-clamp(l,0.,1.);float ik=line(x1,1.-clamp(k*1.02,0.,.92));if(!(mt>.5&&mt<1.5))ik=max(ik,line(x2,1.-clamp((k-.52)*1.3,0.,.78))*smoothstep(.52,.56,k));
   ik*=smoothstep(.05,.13,k);float edge=smoothstep(.30,.10,rim);ik=max(ik,edge*.85*(mt<.5?.8:1.));if(mt>2.5||(mt<.5&&l<.05))ik=1.;
   o=vec4(mix(PAPER,INK,ik),smoothstep(-1.70,-1.42,u.y+.32));}`;
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; };
  const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, vs)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(pr); g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  g.viewport(0, 0, W, H); g.uniform2f(g.getUniformLocation(pr, "R"), W, H); g.uniform3fv(g.getUniformLocation(pr, "INK"), hex(ink)); g.uniform3fv(g.getUniformLocation(pr, "PAPER"), hex(paper)); g.drawArrays(g.TRIANGLES, 0, 3);
  const q = document.createElement("canvas"); q.width = W; q.height = H; q.getContext("2d").drawImage(c, 0, 0); g.getExtension("WEBGL_lose_context")?.loseContext(); return q;
}
