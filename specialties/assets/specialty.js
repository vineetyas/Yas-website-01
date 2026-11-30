/* Yas Clinic specialty pages: shared behaviour. Each page sets <body data-specialty="Cardiology" data-shape="heart|seal|net">. */
{
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const SPECIALTY=document.body.dataset.specialty||'General';
document.querySelectorAll('.lead-form [name=specialty]').forEach(i=>i.value=SPECIALTY);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- nav ---------- */
const nav=$('#nav'),links=$('#links'),menu=$('#menu');
// the section menu sticks directly under the header; match its real height (it differs by breakpoint and font load)
const navH=()=>document.documentElement.style.setProperty("--navh",nav.offsetHeight+"px");navH();
if(window.ResizeObserver)new ResizeObserver(navH).observe(nav);else addEventListener("resize",navH);
menu.addEventListener('click',()=>{const o=links.classList.toggle('open');menu.setAttribute('aria-expanded',o)});
links.addEventListener('click',e=>{if(e.target.tagName==='A'){links.classList.remove('open');menu.setAttribute('aria-expanded','false')}});

/* ---------- on-page nav highlight ---------- */
const tocU=$('#toc'),tocA=$$('#toc a'),secs=tocA.map(a=>$(a.getAttribute('href')));
// keep the active link visible by scrolling the bar sideways only. Never use scrollIntoView here:
// it also scrolls the page and fights the user's wheel/touch scroll (the page "sticks" and jumps back)
function tocOn(){const y=innerHeight*.35;let k=-1;secs.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<=y)k=i});
 tocA.forEach((a,i)=>{const on=i===k;if(a.classList.contains('on')!==on){a.classList.toggle('on',on);
  if(on&&tocU.scrollWidth>tocU.clientWidth){const l=a.offsetLeft-tocU.offsetLeft,r=l+a.offsetWidth;if(l<tocU.scrollLeft||r>tocU.scrollLeft+tocU.clientWidth)tocU.scrollLeft=Math.max(0,l-24)}}})}

/* ---------- leads: every .lead-form records page + campaign context and pushes a dataLayer event ---------- */
const q=new URLSearchParams(location.search),ctx={page:location.pathname,ref:document.referrer||'direct'};
['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid'].forEach(k=>{if(q.get(k))ctx[k]=q.get(k)});
$$('.lead-form [name=source]').forEach(i=>i.value=JSON.stringify(ctx));
window.dataLayer=window.dataLayer||[];
$$('.lead-form').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const ok=$('.ok',f),d=Object.fromEntries(new FormData(f));ok.hidden=false;
 if(!String(d.name||'').trim()||!String(d.phone||'').trim()||!String(d.email||'').trim()){ok.textContent='Please add your full name, email and phone number.';return}
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email).trim())){ok.textContent='Please check your email address.';return}
 window.dataLayer.push({event:'generate_lead',form:f.dataset.form,specialty:SPECIALTY,doctor:d.doctor||''});
 ok.textContent=`Thank you, ${String(d.name).trim()}. This preview form is not yet connected to the booking system, so no request was sent. Please call 800 140.`}));

/* ---------- booking CTAs: every [data-book] is a link to the on-page form (#book), no pop-up.
   A doctor's button (data-doc) pre-selects that doctor and retitles the form; then the name field gets focus. ---------- */
const lf=$('#lf'),lfT=$('#lf-t'),lfT0=lfT?lfT.textContent:'';
document.addEventListener('click',e=>{const b=e.target.closest('[data-book]');if(!b||!lf)return;const doc=b.getAttribute('data-doc')||'';
 // go to the form itself (on phones it sits below the section's text); #book stays as the no-JS fallback
 e.preventDefault();lf.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});try{history.replaceState(null,'','#book')}catch(_){}
 const d=$('[name=doctor]',lf);if(d)d.value=doc;if(lfT)lfT.textContent=doc?`Request an appointment with ${doc}`:lfT0;$('.ok',lf).hidden=true;
 window.dataLayer.push({event:'book_click',location:b.closest('section,header,nav,.mbar')?.id||'page',doctor:doc});
 setTimeout(()=>{const i=$('[name=name]',lf);if(i)i.focus({preventScroll:true})},RM?0:700)});

/* ---------- mobile action bar: shown whenever the hero buttons are off-screen (incl. below the first fold), hides over the booking form ---------- */
const mbar=$('#mbar'),hc=$('#herocta'),bk=$('#lf');
function bar(){if(!mbar||!hc||!bk)return;const h=hc.getBoundingClientRect(),a=!(h.top<innerHeight-70&&h.bottom>0),b=bk.getBoundingClientRect();mbar.classList.toggle('show',a&&!(b.top<innerHeight&&b.bottom>0))}

/* ---------- stages (same model as the homepage: a fixed WebGL swarm travels into each section's .viz) ---------- */
// data-stage="hero" uses the page's own figure, set per specialty on <body data-shape="…">: heart | seal | net
const SHAPE={net:0,heart:1,seal:2},HERO=SHAPE[document.body.dataset.shape]??SHAPE.seal;
const stages=$$('[data-stage]').filter(s=>$('.viz',s)),vizs=stages.map(s=>$('.viz',s)),shapeOf=stages.map(s=>s.dataset.stage==='hero'?HERO:(SHAPE[s.dataset.stage]??HERO));
let anchors=[];
function layout(){anchors=stages.map(s=>{const r=s.getBoundingClientRect(),top=r.top+scrollY,h=r.height,vh=innerHeight;return h<=vh?[top+h/2-vh/2,top+h/2-vh/2]:[top,top+h-vh]})}
function target(){const y=scrollY,A=anchors;if(!A.length||y<=A[0][1])return 0;
 for(let i=0;i<A.length;i++){if(y>=A[i][0]&&y<=A[i][1])return i;if(i<A.length-1&&y>A[i][1]&&y<A[i+1][0]){const g=A[i+1][0]-A[i][1],L=innerWidth<=860?Math.min(g,innerHeight*.7):Math.min(g,innerHeight*1.2);return i+Math.min(1,(y-A[i][1])/L)}}return A.length-1}

/* ---------- WebGL particles ---------- */
const cv=$('#gl'),gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'high-performance'});
const small=innerWidth<700,N=small?5500:11000;
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,gs=()=>{let u=0;for(let i=0;i<4;i++)u+=rnd();return (u-2)*.87};
const TAU=Math.PI*2,S=[new Float32Array(N*4),new Float32Array(N*4),new Float32Array(N*4)],R=new Float32Array(N*4);
const sph=()=>{const y=rnd()*2-1,r=Math.sqrt(1-y*y),a=rnd()*TAU;return[Math.cos(a)*r,y,Math.sin(a)*r]};
// tags: 0 brand palette, 1 orange, 2 teal, 3 glass bubble, 4 deep navy
// 0 network: the homepage "specialties" figure, so arriving from the homepage starts where it left off
const NODES=[];for(let i=0;i<23;i++){const y=1-2*(i+.5)/23,r=Math.sqrt(1-y*y),a=i*2.39996;NODES.push([Math.cos(a)*r*.85,y*.85,Math.sin(a)*r*.85])}
const NB=NODES.map((a,i)=>NODES.map((b,j)=>[j,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])]).filter(x=>x[0]!==i).sort((p,q)=>p[1]-q[1]).slice(0,3).map(x=>x[0]));
function net(){const t=rnd(),ni=Math.floor(rnd()*23),n=NODES[ni];
 if(t<.5)return[n[0]+gs()*.045,n[1]+gs()*.045,n[2]+gs()*.045,ni%6===0?1:4];
 if(t<.86){const m=NODES[NB[ni][Math.floor(rnd()*3)]],v=rnd(),q=[n[0]+(m[0]-n[0])*v,n[1]+(m[1]-n[1])*v,n[2]+(m[2]-n[2])*v],L=Math.hypot(...q)||1;return[...q.map(x=>x/L*.85+gs()*.006),2]}
 const d=sph();return[d[0]*1.08,d[1]*1.08,d[2]*1.08,0]}
// 1 heart: implicit heart surface (x²+9/4·d²+y²−1)³ − x²y³ − 9/80·d²y³ = 0, tilted like the anatomical heart, with aorta, coronaries and conduction path
const hf=(x,y,z)=>{const a=x*x+2.25*z*z+y*y-1;return a*a*a-x*x*y*y*y-.1125*z*z*y*y*y};
function hr(d){let r=0;while(r<2&&hf(d[0]*r,d[1]*r,d[2]*r)<0)r+=.03;let lo=Math.max(0,r-.03),hi=r;for(let k=0;k<14;k++){const m=(lo+hi)/2;hf(d[0]*m,d[1]*m,d[2]*m)<0?lo=m:hi=m}return lo}
const HS=.84,HT=-.32,hc_=Math.cos(HT),hs_=Math.sin(HT);
const hx=p=>{const x=p[0]*HS,y=p[1]*HS-.08,z=p[2]*HS;return[x*hc_-y*hs_,x*hs_+y*hc_,z]};
const dir=(th,ph)=>[Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)];
const onH=(th,ph,o=1)=>{const d=dir(th,ph),r=hr(d)*o;return hx(d.map(x=>x*r))};
const AO=s=>s<.45?[.12,.72+s*1.1,-.05]:(()=>{const a=(s-.45)/.55*Math.PI;return[.12-.42*(1-Math.cos(a))*.5*2*.5-.0, 1.2+Math.sin(a)*.22,-.05-.18*(1-Math.cos(a))*.5]})();
function heart(){const t=rnd();let p,tag=0;
 if(t<.16){const d=sph(),r=hr(d)*(1+gs()*.008);p=hx(d.map(x=>x*r));tag=rnd()<.15?4:0}
 else if(t<.6){const lat=rnd()<.55,th=lat?rnd()*TAU:Math.floor(rnd()*10)/10*TAU,ph=lat?(Math.floor(rnd()*7)+.5)/7*Math.PI:.06+rnd()*(Math.PI-.12);
  p=onH(th,ph,1.004).map(x=>x+gs()*.004);tag=rnd()<.25?4:0}
 else if(t<.66){const d=sph(),r=hr(d)*Math.cbrt(rnd())*.92;p=hx(d.map(x=>x*r));tag=4}
 else if(t<.8){const b=Math.floor(rnd()*4),s=rnd(),B=[[.55,.9,1.1,.5],[-.2,.95,-.9,.55],[1.35,.95,.4,1.3],[-1.1,1,-.4,1.2]][b];
  p=onH(B[0]+B[2]*s+.08*Math.sin(s*9+b),B[1]+B[3]*s,1.015).map(x=>x+gs()*.006);tag=2}
 else if(t<.9){const s=Math.pow(rnd(),.8),c=AO(s),d=sph(),r=.13*(1-s*.25);p=[c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r];
  p=hx(p.map(x=>x/HS));tag=rnd()<.3?4:0}
 else if(t<.93){const k=Math.floor(rnd()*3),s=rnd(),c=AO(.58+k*.13);p=hx([c[0],c[1]+.06+s*.3,c[2]].map(x=>x/HS+gs()*.01));tag=0}
 else if(t<.96){const s=rnd();p=onH(.5+s*.6,.42+s*1.6,1.02).map(x=>x+gs()*.006);tag=1}
 else{const d=sph(),r=1.25+rnd()*.5;p=[d[0]*r,d[1]*r*.9,d[2]*r*.6];tag=rnd()<.6?3:0}
 return[p[0],p[1]+.04,p[2],tag]}
// 2 seal: the homepage's accreditation seal (rings, core sphere, spokes). Neutral default for any specialty
function seal(){const t=rnd(),a=rnd()*TAU;
 if(t<.3)return[Math.cos(a)*(.92+gs()*.02),Math.sin(a)*(.92+gs()*.02),gs()*.03,4];
 if(t<.45){const k=Math.round(a/TAU*72)/72*TAU;return[Math.cos(k)*.76,Math.sin(k)*.76,gs()*.01,3]}
 if(t<.82){const d=sph();return[d[0]*.52,d[1]*.52,d[2]*.52,0]}
 if(t<.96){const k=Math.floor(rnd()*24)/24*TAU,d=.56+rnd()*.32;return[Math.cos(k)*d,Math.sin(k)*d,0,k%(TAU/4)<.01?1:2]}
 return[(rnd()-.5)*2.3,(rnd()-.5)*2.3,(rnd()-.5)*1.2,0]}
// the heart is only built on pages that use it
const useHeart=HERO===SHAPE.heart;
for(let i=0;i<N;i++){S[0].set(net(),i*4);S[1].set(useHeart?heart():seal(),i*4);S[2].set(seal(),i*4);R.set([Math.pow(rnd(),2.2),rnd(),rnd(),rnd()],i*4)}

const VS=`precision highp float;
attribute vec4 a0,a1,a2,r;
uniform float uA,uB,uF,uT,uI,uFade,uPx,uBeat;uniform vec2 uOff,uSc,uM;
varying vec3 vC;varying float vA,vB;
vec3 rY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
vec3 rX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 rZ(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
vec4 shp(float i){
 if(i<.5)return vec4(rX(rY(a0.xyz,uT*.13),.25),a0.w);
 if(i<1.5)return vec4(rX(rY(a1.xyz,sin(uT*.3)*.45),.12),a1.w);
 return vec4(rY(rX(rZ(a2.xyz,uT*.12),.35+sin(uT*.3)*.12),sin(uT*.25)*.45),a2.w);}
vec3 col(float g){
 if(g<.5){vec3 c1=vec3(.12,.25,.56),c2=vec3(0.,.4,.66),c3=vec3(.09,.62,.88);vec3 c=r.y<.5?mix(c1,c2,r.y*2.):mix(c2,c3,(r.y-.5)*2.);return mix(c,mix(vec3(.96,.48,.13),vec3(1.,.66,.3),r.y),step(.955,r.w));}
 if(g<1.5)return mix(vec3(.93,.42,.08),vec3(1.,.62,.25),r.y);
 if(g<2.5)return mix(vec3(0.,.62,.68),vec3(.05,.72,.85),r.y);
 if(g<3.5)return mix(vec3(.1,.55,.86),vec3(.2,.68,.92),r.y);
 return mix(vec3(.08,.2,.5),vec3(0.,.33,.6),r.y);}
float bub(float g){return g>2.5&&g<3.5?1.:(g<.5?step(.93,r.x):0.);}
void main(){
 float f=clamp((uF-r.z*.35)/.65,0.,1.);f=f*f*(3.-2.*f);
 vec4 A=shp(uA),B=shp(uB);
 vec3 pos=mix(A.xyz,B.xyz,f);
 float diff=step(.5,abs(uA-uB));
 pos+=diff*sin(f*3.14159)*.35*vec3(sin(r.z*61.),cos(r.w*47.),sin(r.y*29.));
 pos+=.008*vec3(sin(uT*.7+r.z*40.),cos(uT*.6+r.z*31.),sin(uT*.5+r.w*23.));
 float wH=(abs(uA-1.)<.5?1.-f:0.)+(abs(uB-1.)<.5?f:0.);
 pos*=1.+.045*uBeat*wH;
 float e=clamp(uI*1.6-r.z*.6,0.,1.);e=1.-pow(1.-e,3.);
 pos=mix(pos*.015,pos,e);
 pos=rY(rX(pos,uM.y*.18),uM.x*.25);
 float z=3.4/(3.4-pos.z);
 gl_Position=vec4(pos.xy*z*uSc+uOff,0.,1.);
 vB=mix(bub(A.w),bub(B.w),f);
 gl_PointSize=uPx*mix(.75+r.x*1.4,2.3+r.x*1.6,vB)*z*(1.+wH*.3);
 vC=mix(col(A.w),col(B.w),f);
 float hot=mix(step(.5,A.w)*step(A.w,1.5),step(.5,B.w)*step(B.w,1.5),f);
 vA=(.5+.45*(1.-r.x))*clamp(z*1.1-.25,.3,1.)*uFade*(.35+.65*e)*(1.+hot*.25+wH*(.3+uBeat*.35));}`;
const FS=`precision mediump float;varying vec3 vC;varying float vA,vB;
void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
 float a=smoothstep(1.,.15,d);a*=a;
 float ring=smoothstep(.6,.84,d)*smoothstep(1.,.9,d);
 float hl=smoothstep(.28,0.,length(gl_PointCoord-vec2(.36,.34))*2.);
 a=mix(a,ring*.9+.1*smoothstep(1.,0.,d),vB);
 vec3 c=mix(vC,vec3(1.),smoothstep(.45,0.,d)*.3*(1.-vB));
 gl_FragColor=vec4(c*a*vA+vec3(hl*.55*vB*vA),a*vA+hl*.2*vB*vA);}`;
let prog=null,U={};
if(gl){
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
 try{prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
  const buf=(name,data)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);const l=gl.getAttribLocation(prog,name);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,0,0)};
  S.forEach((s,i)=>buf('a'+i,s));buf('r',R);
  ['uA','uB','uF','uT','uI','uFade','uPx','uBeat','uOff','uSc','uM'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);
 }catch(err){console.warn(err);prog=null}
}
let W=0,H=0,dpr=1;
function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;if(w!==W||h!==H){dpr=Math.min(devicePixelRatio||1,small?1.5:1.75);W=w;H=h;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);if(gl)gl.viewport(0,0,cv.width,cv.height)}layout()}
// desktop: swarm sits inside each stage's .viz. mobile: hero keeps its inline figure; elsewhere a calm, faint centred background
function vrect(i){const v=vizs[i],r=v.getBoundingClientRect(),abs=getComputedStyle(v).position==='absolute'||r.height<2,
 o={cx:(r.left+r.width/2)/W*2-1,cy:1-(r.top+r.height/2)/H*2,u:Math.max(60,Math.min(r.height/(+v.dataset.h||2),r.width/(+v.dataset.w||2.4))),a:1};
 if(innerWidth>860)return o;
 const vh=innerHeight,g={cx:0,cy:1-vh/H,u:Math.min(W*.4,vh*.28),a:.12};
 if(i!==0||abs)return g;
 const vis=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0))/Math.max(1,Math.min(r.height,vh)),k=1-Math.min(1,vis*1.25);
 return{cx:o.cx+(g.cx-o.cx)*k,cy:o.cy+(g.cy-o.cy)*k,u:o.u+(g.u-o.u)*k,a:1+(g.a-1)*k}}

// arriving from the homepage: start as the homepage's specialties network, exactly where it was on screen, then become this page's figure
let from=null;try{const s=JSON.parse(sessionStorage.getItem('yas-swarm')||'null');sessionStorage.removeItem('yas-swarm');if(s&&Date.now()-s.ts<8000&&scrollY<innerHeight*.5)from=s}catch(_){}
let P=0,mx=0,my=0,tmx=0,tmy=0,t0=performance.now(),intro=(RM||from)?1:0,last=t0,T=from?from.t||0:0,entry=from&&!RM?0:1;
addEventListener('pointermove',e=>{tmx=e.clientX/innerWidth*2-1;tmy=e.clientY/innerHeight*2-1},{passive:true});
if(from){mx=tmx=from.mx||0;my=tmy=from.my||0}
const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
let lastY=-1,lastH=-1,AW=0;
// header shadow, section-menu highlight and phone bar. Driven by the scroll event (below) so they never wait on the animation loop
// the section menu stays hidden over the first fold and slides in once the hero has scrolled away
const tocBar=$('.toc'),heroEl=$('#hero');
function ui(){if(scrollY===lastY&&innerHeight===lastH)return;lastY=scrollY;lastH=innerHeight;nav.classList.toggle('on',scrollY>30);
 if(tocBar)tocBar.classList.toggle('show',!heroEl||heroEl.getBoundingClientRect().bottom<innerHeight*.45);if(tocU)tocOn();bar()}
// 0..1: how deep the reader is inside a long gap between two figures (ramps over half a screen at each end)
function gapW(){const y=scrollY,A=anchors,vh=innerHeight;for(let i=0;i<A.length-1;i++){const s=A[i][1],e=A[i+1][0];
 if(y>s&&y<e){if(e-s<vh*1.2)return 0;return Math.max(0,Math.min(1,(y-s)/(vh*.5),(e-y)/(vh*.5)))}}return 0}
function draw(now){
 const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now; // rAF can report a time before the first draw; a negative step would push the swarm out of range
 if(!RM)T+=dt;
 intro=RM||from?1:Math.min(1,(now-t0)/2600);
 const tg=target();P+=(tg-P)*(RM?1:1-Math.pow(.0009,dt));if(Math.abs(tg-P)<1e-4)P=tg;
 mx+=(tmx-mx)*.04;my+=(tmy-my)*.04;
 ui();
 if(!prog)return;
 const i0=Math.floor(P),i1=Math.min(i0+1,stages.length-1),f0=P-i0,f=f0*f0*(3-2*f0),A=vrect(i0),B=vrect(i1);
 let cx=A.cx+(B.cx-A.cx)*f,cy=A.cy+(B.cy-A.cy)*f,u=A.u+(B.u-A.u)*f,sa=shapeOf[i0],sb=shapeOf[i1],sf=f0;
 let fade=(A.a+(B.a-A.a)*f)*(1-(innerWidth>860?.9:.3)*Math.sin(Math.PI*f0));
 // long stretches between figures (about, conditions, FAQs…): park the swarm as a calm ambient background
 // instead of letting it fade out, and settle its shape (no mid-morph swirl while parked)
 AW+=(gapW()-AW)*(RM?1:1-Math.pow(.004,dt));
 if(AW>.002){const d=innerWidth>860,amb=d?{cx:.86,cy:0,u:Math.min(H*.42,W*.24),a:.34}:{cx:0,cy:1-innerHeight/H,u:Math.min(W*.42,innerHeight*.3),a:.2};
  cx+=(amb.cx-cx)*AW;cy+=(amb.cy-cy)*AW;u+=(amb.u-u)*AW;fade+=(amb.a-fade)*AW;
  const sharp=f0<.45?0:f0>.55?1:(f0-.45)/.1;sf+=(sharp-sf)*AW}
 if(entry<1){entry=Math.min(1,entry+dt/1.7);const k=ease(entry);
  cx=from.cx+(cx-from.cx)*k;cy=from.cy+(cy-from.cy)*k;u=from.u+(u-from.u)*k;fade=(from.a??1)+(fade-(from.a??1))*k;
  sb=sa;sa=SHAPE.net;sf=Math.min(1,k*1.15)}
 if(sa===sb)sf=0;
 const ph=(T%1.05)/1.05,beat=RM?0:Math.exp(-(((ph-.42)/.045)**2))+.55*Math.exp(-(((ph-.6)/.05)**2));
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.uniform1f(U.uA,sa);gl.uniform1f(U.uB,sb);gl.uniform1f(U.uF,sf);
 gl.uniform1f(U.uT,T);gl.uniform1f(U.uI,intro);gl.uniform1f(U.uFade,fade);gl.uniform1f(U.uBeat,beat);
 gl.uniform1f(U.uPx,Math.max(1.4,Math.min(4.2,2.3*u/300))*dpr);
 gl.uniform2f(U.uOff,cx,cy);gl.uniform2f(U.uSc,u*2/W,u*2/H);gl.uniform2f(U.uM,RM?0:mx,RM?0:my);
 gl.drawArrays(gl.POINTS,0,N)}
// schedule the next frame first, so one failing frame (e.g. a lost GPU context) can't stop the loop
function frame(now){requestAnimationFrame(frame);try{draw(now)}catch(err){console.warn(err)}}
addEventListener('resize',size);addEventListener('load',layout);
addEventListener('scroll',ui,{passive:true});addEventListener('resize',ui);
if(document.fonts)document.fonts.ready.then(layout);
size();ui();try{draw(performance.now())}catch(err){console.warn(err)}requestAnimationFrame(frame);
}
