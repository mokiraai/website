// The header's menu on phones: open and close it, and close it after a link.
(function(){
  var tg=document.getElementById('mobile-toggle'),menu=document.getElementById('site-menu');
  tg.addEventListener('click',function(){var o=menu.classList.toggle('open');tg.setAttribute('aria-expanded',o)});
  menu.addEventListener('click',function(e){if(e.target.tagName==='A'){menu.classList.remove('open');tg.setAttribute('aria-expanded',false)}});
})();
