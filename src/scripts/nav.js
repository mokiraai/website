// The header's menu on phones: open and close it, and close it after a link.
(function(){
  var tg=document.getElementById('mobile-toggle'),menu=document.getElementById('site-menu');
  tg.addEventListener('click',function(){var o=menu.classList.toggle('open');tg.setAttribute('aria-expanded',o)});
  menu.addEventListener('click',function(e){if(e.target.tagName==='A'){menu.classList.remove('open');tg.setAttribute('aria-expanded',false)}});
})();

// "The stack" menu: opens on click (and on hover, in CSS), closes on
// Escape, on a click elsewhere, or when focus leaves it.
(function(){
  var group=document.querySelector('.nav-group'); if(!group) return;
  var btn=group.querySelector('.nav-group-btn');
  function set(o){group.classList.toggle('open',o);btn.setAttribute('aria-expanded',o)}
  btn.addEventListener('click',function(){if(matchMedia('(max-width:760px)').matches)return;set(!group.classList.contains('open'))});
  document.addEventListener('click',function(e){if(!group.contains(e.target))set(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&group.classList.contains('open')){set(false);btn.focus()}});
  group.addEventListener('focusout',function(e){if(!group.contains(e.relatedTarget))set(false)});
})();

// The light/dark button: shows the mode it switches to, and remembers
// the choice for every page.
(function(){
  var b=document.getElementById('theme-toggle'),d=document.documentElement; if(!b) return;
  function sync(){var dk=d.getAttribute('data-theme')==='dark';b.setAttribute('aria-label',dk?'Switch to light mode':'Switch to dark mode');b.title=dk?'Light mode':'Dark mode'}
  b.addEventListener('click',function(){var t=d.getAttribute('data-theme')==='dark'?'light':'dark';d.setAttribute('data-theme',t);try{localStorage.setItem('mokira-theme',t)}catch(e){}sync()});
  sync();
})();

