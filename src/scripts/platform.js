(function(){
  var tg=document.getElementById('mobile-toggle'),menu=document.getElementById('site-menu');
  tg.addEventListener('click',function(){var o=menu.classList.toggle('open');tg.setAttribute('aria-expanded',o)});
  menu.addEventListener('click',function(e){if(e.target.tagName==='A'){menu.classList.remove('open');tg.setAttribute('aria-expanded',false)}});
  // Stack layer details
  var L = {
    4:{k:"L4 · Apps",t:"Apps",d:"Ready-to-use apps built on the same parts. Each one takes only the modules it needs, so every new app starts with everything below it already working.",li:["Mokira Code: one linear coding thread in the terminal","Mokira Assistant: Gmail and Calendar as a morning paper","Mokira Desktop: many agents, organized into projects"]},
    3:{k:"L3 · App modules",t:"App modules",d:"Shared building blocks that plug into named interfaces. An app takes only the ones it needs.",li:["Memory and conversation history","Scheduling, so work runs when you're not watching","Agent registry and agent-to-agent messaging","Model selection","Connectors: Gmail and Google Calendar today; Microsoft 365, Linear and Slack fit the same slot"]},
    2:{k:"L2 · Platform",t:"Mokira Conductor",d:"The agent harness. It wraps a model, sends it each turn, and runs the tool calls it asks for. Apps program against its SDK.",li:["Sessions, compaction and planning","Tool use through MCP","End conditions that stop a looping model","Embeddable: no command-line interface attached"]},
    1:{k:"L1 · Platform",t:"Mokira Mesh",d:"The model mesh. A runtime that keeps models loaded, serves local and shared models, and connects machines into hubs.",li:["A standard model endpoint for everything above it","Join several hubs at once, one per team","An agent registry on each hub","The same node on a laptop or a server"]},
    0:{k:"L0 · Hardware",t:"The hardware you already own",d:"Apple silicon Macs, AMD GPUs and NVIDIA GPUs. Apple's chips share one pool of memory between CPU and GPU, which makes them weak machines for training and strong ones for inference.",li:["On a Mac, models run through MLX, Apple's machine-learning framework","An inference engine over MLX is in progress, to make local models fast","A team that needs more can buy or lease GPU servers and run models there"]}
  };
  var detail=document.getElementById('layerDetail'), layers=[].slice.call(document.querySelectorAll('.layer'));
  function show(n){
    layers.forEach(function(b){var on=b.dataset.l==n;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
    var x=L[n];
    detail.innerHTML='<div class="label">'+x.k+'</div><h3>'+x.t+'</h3><p class="muted" style="margin:0">'+x.d+'</p><ul>'+x.li.map(function(s){return '<li>'+s+'</li>'}).join('')+'</ul>';
  }
  layers.forEach(function(b){b.addEventListener('click',function(){show(b.dataset.l)})});
  show(1);

  // Composer
  var A={
    desktop:{m:["interaction","memory","scheduling","registry","a2a"],c:"Mokira Desktop uses every module."},
    code:{m:["interaction"],c:"Mokira Code runs one linear thread on Mokira Conductor and Mokira Mesh."},
    support:{m:["interaction","scheduling"],c:"Example: a support desk could drop memory and agent coordination and keep scheduling."},
    research:{m:["interaction","memory","registry","a2a"],c:"Example: a research workspace could keep memory and agent coordination and drop scheduling."}
  };
  var picks=[].slice.call(document.querySelectorAll('.pick')), mods=[].slice.call(document.querySelectorAll('.mod')), cap=document.getElementById('composerCap');
  function pick(k){
    picks.forEach(function(p){var on=p.dataset.app==k;p.classList.toggle('on',on);p.setAttribute('aria-selected',on)});
    mods.forEach(function(m){m.classList.toggle('on',A[k].m.indexOf(m.dataset.m)>-1)});
    cap.textContent=A[k].c;
  }
  picks.forEach(function(p){p.addEventListener('click',function(){pick(p.dataset.app)})});
  pick('desktop');

  // Reveal + chat sequence
  var chat=[].slice.call(document.querySelectorAll('#chat .msg'));
  if(!('IntersectionObserver' in window)){document.querySelectorAll('.reveal').forEach(function(e){e.classList.add('in')});chat.forEach(function(m){m.classList.add('show')});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.15});
  document.querySelectorAll('.reveal').forEach(function(e){io.observe(e)});
  var co=new IntersectionObserver(function(es){if(es[0].isIntersecting){chat.forEach(function(m,i){setTimeout(function(){m.classList.add('show')},250+i*650)});co.disconnect()}},{threshold:.4});
  co.observe(document.getElementById('chat'));
})();
