/* Yas Clinic treatment pages: small extras on top of /specialties/assets/specialty.js.
   YouTube: each .yt button shows only a thumbnail; on click it is replaced by a privacy-enhanced player (no cookies, no
   YouTube scripts until the visitor asks to watch), which keeps the page fast. */
document.querySelectorAll('.yt[data-yt]').forEach(b=>b.addEventListener('click',()=>{
  const id=b.dataset.yt,f=document.createElement('iframe');
  f.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?autoplay=1&rel=0&modestbranding=1';
  f.title=(b.getAttribute('aria-label')||'Video').replace(/^Play video:\s*/,'');
  f.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';f.allowFullscreen=true;
  f.className='ytf';b.replaceWith(f);f.focus();
  (window.dataLayer=window.dataLayer||[]).push({event:'video_play',video_id:id});
}));
