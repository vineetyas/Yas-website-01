/* Yas Clinic specialty pages: shared behaviour (menu, section highlight, booking, leads, parallax). Each page sets <body data-specialty="Cardiology">. */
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
const mbar=$('#mbar'),hc=$('#herocta')||$('#hero'),bk=$('#lf');// pages without hero buttons (treatments) use the hero itself
function bar(){if(!mbar||!hc||!bk)return;const h=hc.getBoundingClientRect(),a=!(h.top<innerHeight-70&&h.bottom>0),b=bk.getBoundingClientRect();mbar.classList.toggle('show',a&&!(b.top<innerHeight&&b.bottom>0))}

/* ---------- scroll UI: header shadow, section menu (shown once the hero is half gone), highlight, phone bar ---------- */
const tocBar=$('.toc'),heroEl=$('#hero');
let lastY=-1,lastH=-1;
function ui(){if(scrollY===lastY&&innerHeight===lastH)return;lastY=scrollY;lastH=innerHeight;nav.classList.toggle('on',scrollY>30);
 if(tocBar)tocBar.classList.toggle('show',!heroEl||heroEl.getBoundingClientRect().bottom<innerHeight*.45);if(tocU)tocOn();bar();visit();guide()}

/* ---------- Your visit: a progress line fills and each step rises in as the section scrolls through ---------- */
const visEl=$('#visit'),vtr=$('.vtrack'),vSteps=$$('#visit .steps li'),vDots=$$('.vtrack b');
function visit(){if(!visEl||!vSteps.length)return;const r=visEl.getBoundingClientRect(),vh=innerHeight;
 const p=RM?1:Math.max(0,Math.min(1,(vh*.85-r.top)/(r.height*.85)));
 if(vtr)vtr.style.setProperty('--p',p.toFixed(3));
 vSteps.forEach((li,i)=>{const on=RM||p>i/vSteps.length*.9+.04;li.classList.toggle('in',on);if(vDots[i])vDots[i].classList.toggle('on',on)})}

/* ---------- Guide: highlight the question being read in the "In this guide" list ---------- */
const gA=$$('.gnav a'),gH=gA.map(a=>$(a.getAttribute('href')));
function guide(){if(!gA.length)return;const y=innerHeight*.32;let k=-1;gH.forEach((h,i)=>{if(h&&h.getBoundingClientRect().top<=y)k=i});
 const g=$('#guide'),r=g&&g.getBoundingClientRect(),inView=r&&r.top<innerHeight*.6&&r.bottom>y;
 gA.forEach((a,i)=>{const on=!!inView&&i===Math.max(k,0);a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})}

/* ---------- parallax ----------
   [data-px="s"]   moves vertically by s x (distance of its section's centre from the viewport centre)
   [data-pxx="s"]  same, but horizontally (the ghost word behind Conditions)
   [data-mx="s"]   follows the pointer by s px (hero layers, desktop only)
   Transforms only, at most one rAF per frame, off when the visitor prefers reduced motion. */
const PX=$$('[data-px],[data-pxx],[data-mx]').map(el=>({el,v:+el.dataset.px||0,h:+el.dataset.pxx||0,m:+el.dataset.mx||0,box:el.closest('section')||el.parentElement}));
$$('.bigword').forEach(g=>{g.textContent=Array(6).fill(SPECIALTY).join(' · ')});
let mx=0,my=0,tmx=0,tmy=0,ticking=false;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
if(fine)addEventListener('pointermove',e=>{tmx=e.clientX/innerWidth*2-1;tmy=e.clientY/innerHeight*2-1;kick()},{passive:true});
function para(){ticking=false;const vh=innerHeight;
 mx+=(tmx-mx)*.12;my+=(tmy-my)*.12;
 for(const p of PX){const r=p.box.getBoundingClientRect();if(r.bottom<-vh*.5||r.top>vh*1.5)continue;
  const d=(r.top+r.height/2)-vh/2;
  p.el.style.transform='translate3d('+(d*p.h+mx*p.m).toFixed(1)+'px,'+(d*p.v+my*p.m).toFixed(1)+'px,0)'}
 // About banner: --ap goes 0 to 1 as the banner scrolls in; CSS uses it to zoom the photo out and draw the pulse line
 if(AP){const r=AP.getBoundingClientRect();AP.style.setProperty('--ap',Math.max(0,Math.min(1,(vh-r.top)/(vh*.95))).toFixed(3))}
 if(Math.abs(tmx-mx)>.002||Math.abs(tmy-my)>.002)kick()}
const AP=$('.aboutpanel');if(AP&&RM)AP.style.setProperty('--ap','1');
function kick(){if(!ticking&&!RM){ticking=true;requestAnimationFrame(para)}}

addEventListener('scroll',()=>{ui();kick()},{passive:true});addEventListener('resize',()=>{ui();kick()});
/* ---------- reveal: [data-reveal] containers get .in once they scroll into view; CSS staggers the children (--i) ---------- */
const RV=$$('[data-reveal]');
if(RM||!('IntersectionObserver' in window))RV.forEach(el=>el.classList.add('in'));
else{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.2});RV.forEach(el=>io.observe(el))}

ui();kick();
}
