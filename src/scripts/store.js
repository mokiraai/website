(function(){
  var CATS={everyday:'Everyday',home:'Home & family',work:'Work & teams',dev:'Developer tools',agents:'Built by your agents'};
  var CORE=[['Runs on','Mokira Mesh for models and Mokira Conductor for each turn, installed once and shared by every app.']];
  var APPS=[
    {id:'mokira-desktop',name:'Mokira Desktop',sub:'Many agents, organized into projects',cat:'everyday',st:'dev',fe:'Mac app',ic:'≡',img:'mokira-mesh-10',c:'i2',kind:'desktop',mods:['Every module'],
     desc:['A familiar chat window with a list of agents down the side. Each thread is an agent with its own memory and history.','Agents register on a hub, so other agents can ask them what they know. Desktop uses every module in the stack, and it’s where the app drawer will live.'],
     perms:[['Agents','Creates and runs your agents. Each one keeps its memory in its own folder, which you can open.'],['Where it runs','On this Mac, or on a machine in server mode so schedules run while your laptop is closed.']]},
    {id:'mokira-assistant',name:'Mokira Assistant',sub:'Your inbox and calendar as a morning paper',cat:'everyday',st:'dev',fe:'Mac app',ic:'☼',img:'mokira-conductor-10',c:'i3',kind:'paper',mods:['Connectors'],
     desc:['A native Mac app that reads Gmail and Google Calendar and lays out the day: what needs you, your schedule and your to-dos.','You choose the model behind it, from Claude to one running on your own Mac or hub. There’s no Mokira server.'],
     perms:[['Connections','Gmail and Google Calendar.'],['Models','Your choice: Claude, or a model on your own Mac or hub.'],['Where it runs','On this Mac. There’s no Mokira server.'],['What changes on disk','A database on your Mac that holds your mail.']]},
    {id:'mokira-code',name:'Mokira Code',sub:'One coding thread, in your terminal',cat:'dev',st:'dev',fe:'Terminal',ic:'›_',img:'mokira-mesh-07',c:'i1',kind:'term',mods:['Interaction'],
     desc:['A command-line coding agent that works in one linear thread.','It was the first app on the stack, and it’s the most direct way to use Mokira Conductor and Mokira Mesh together.']},
    {id:'group-chat',name:'Group Chat',sub:'An agent in the family WhatsApp group',cat:'home',st:'idea',fe:'WhatsApp group',ic:'✉',img:'mokira-conductor-07',c:'i2',kind:'chat',mods:['Memory','Scheduling','Connectors'],update:true,
     desc:['Add an agent to the family group chat. Send it a voice note with the holiday dates and it adds every one to the shared calendar.','It works on the same Household agent you use in Mokira Desktop, so it already knows the family’s week.'],
     perms:[['Agents','The Household agent, which you pick. It can read and change that agent’s memory.'],['Connections','Google Calendar, through Mokira’s connector.'],['Models','A small model with audio transcription.'],['Where it runs','On a Mac in server mode, so it answers when your laptop is closed.'],['Network','web.whatsapp.com <span class="ext">outside your machines</span>'],['What changes on disk','A new folder in Apps/, and new schedules in the Household agent.']]},
    {id:'kitchen-dashboard',name:'Kitchen Dashboard',sub:'The week ahead, on the counter',cat:'home',st:'idea',fe:'Kitchen display or TV',ic:'▦',img:'mokira-conductor-09',c:'i1',kind:'kitchen',mods:['Scheduling'],
     desc:['The family’s week on an iPad or TV in the kitchen, served by a Mac in the house that stays on.','It asks to read the calendar and nothing else.'],
     perms:[['Agents','The Household agent, read only.'],['Connections','Google Calendar, read only.'],['Where it runs','On a Mac in server mode, which serves the screen to the display.']]},
    {id:'claude-privacy',name:'Privacy for Claude',sub:'Keep private work on your own machine',cat:'everyday',st:'idea',fe:'A toggle inside Claude Desktop',ic:'◐',img:'mokira-mesh-12',c:'i5',kind:'toggle',mods:['Interaction'],
     desc:['Claude stays the app you see. Private work, such as your own notes and files, goes to a model on your own machine instead.','It works like an ad blocker: you keep the app you already use and add the protection to it.']},
    {id:'support-desk',name:'Support Desk',sub:'Works through the ticket queue',cat:'work',st:'idea',fe:'Ticket queue',ic:'#',img:'mokira-conductor-11',c:'i3',kind:'tickets',mods:['Scheduling','Connectors'],
     desc:['An agent that works through a ticket queue on a schedule.','It skips memory and agent coordination because the job doesn’t need them.']},
    {id:'research-workspace',name:'Research Workspace',sub:'Several agents, one question',cat:'work',st:'idea',fe:'Document view',ic:'¶',img:'mokira-mesh-11',c:'i2',kind:'doc',mods:['Memory','Registry','Agent-to-agent'],
     desc:['A document view where several agents work on the same question and share what they find.','It keeps memory and agent coordination and skips scheduling.']},
    {id:'pr-reviewer',name:'PR Reviewer',sub:'Reviews pull requests from Slack',cat:'dev',st:'idea',fe:'Slack channel',ic:'⑂',img:'mokira-mesh-09',c:'i4',kind:'slack',mods:['Connectors','Agent-to-agent'],
     desc:['Mention it in a Slack channel and it reviews the pull request.','When it needs more context, it asks other agents on your hub.']},
    {id:'model-launcher',name:'Model Launcher',sub:'Run a local model in two clicks',cat:'dev',st:'idea',fe:'Small Mac app',ic:'▶',img:'mokira-conductor-08',c:'i4',kind:'launch',mods:['Mesh only'],
     desc:['Pick a local model, download it and run it, from a small Mac app.','It leaves Mokira Mesh and a model on your machine, so every app you install after it starts in seconds.'],
     perms:[['Models','Downloads the local model you pick.'],['What changes on disk','Mokira Mesh, installed once and shared by every app, and the model files.']]},
    {id:'personal-dashboard',name:'Personal Dashboard',sub:'A dashboard your agent built, as an app',cat:'agents',st:'idea',fe:'Browser page or Mac app',ic:'◔',img:'mokira-mesh-08',c:'i6',kind:'dash',mods:['Whatever its agent used'],
     desc:['Your agents already build dashboards. This is where one becomes an app.','Mokira drafts a manifest from what the agent used, you review the install screen, and the dashboard installs on your other machines or your household’s.']}
  ];
  var BY={};APPS.forEach(function(a){BY[a.id]=a});
  var STL={dev:'In development',idea:'Idea'};
  var view=document.getElementById('view'),q=document.getElementById('q'),links=[].slice.call(document.querySelectorAll('#navlist a'));
  function shot(k){
    switch(k){
    case 'term':return '<div class="m-term"><span class="p">~/project ›</span> mokira-code\n<span class="p">›</span> fix the login bug\n<span class="d">planning · reading 6 files · running tests…</span>\n<span class="p">✓</span> tests pass</div>';
    case 'paper':return '<div class="m-paper"><div class="mast">The Morning</div><div class="cols"><div><div class="hl">Three things need you today</div><div class="ln"></div><div class="ln"></div><div class="ln" style="width:70%"></div><div class="hl" style="margin-top:10px;font-size:12px">From your inbox</div><div class="ln"></div><div class="ln" style="width:80%"></div></div><div><div class="hl" style="font-size:12px">Schedule</div><div class="ln"></div><div class="ln" style="width:60%"></div><div class="hl" style="font-size:12px;margin-top:8px">To-dos</div><div class="ln"></div><div class="ln" style="width:75%"></div></div></div></div>';
    case 'desktop':return '<div class="m-win"><div class="bar"><i></i><i></i><i></i></div><div class="body"><div class="sd"><span>+ New agent</span><span class="a">Designer</span><span>Engineer</span><span>Household</span><span>Apps</span></div><div class="mn"><div class="bub me">Draft three logo directions</div><div class="bub ag"><small>Designer</small>Here are three, with notes on each.</div></div></div></div>';
    case 'chat':return '<div class="m-chat"><div class="bub wa" style="align-self:flex-start"><small>Family</small>🎙 Voice note · 0:24</div><div class="bub ag"><small>Household agent</small>Added four holiday dates to the family calendar.</div><div class="bub wa" style="align-self:flex-end"><small>You</small>What’s on Saturday?</div></div>';
    case 'kitchen':return '<div class="m-kitchen"><div class="hd">This week</div><div class="day"><b>MON</b>Swim 5pm</div><div class="day"><b>TUE</b>Dentist 9am</div><div class="day"><b>WED</b>—</div><div class="day"><b>THU</b>Pick-up at 3</div></div>';
    case 'toggle':return '<div class="m-toggle"><div class="tg"><span>Keep private work on this Mac</span><span class="sw" aria-hidden="true"></span></div><div class="tg"><span>My notes folder</span><span class="note">local model</span></div><div class="tg"><span>Everything else</span><span class="note">Claude</span></div></div>';
    case 'tickets':return '<div class="m-tix"><div><span class="dot"></span>Can’t reset my password<em>open</em></div><div><span class="dot ok"></span>Invoice shows the wrong date<em>answered</em></div><div><span class="dot ok"></span>How do I export my data?<em>answered</em></div><div><span class="dot"></span>App won’t start after update<em>open</em></div></div>';
    case 'doc':return '<div class="m-doc"><div class="pg"><div class="t">What changed in Q3?</div><div class="ln"></div><div class="ln"></div><div class="ln" style="width:65%"></div><div class="ln" style="margin-top:10px"></div><div class="ln" style="width:80%"></div></div><div class="ags"><span>Analyst</span><span>Reader</span><span>Editor</span></div></div>';
    case 'slack':return '<div class="m-slack"><div class="ch"># engineering</div><div class="msg"><span class="av"></span><div><b>Sam</b><br>@reviewer can you look at #214?</div></div><div class="msg"><span class="av bot"></span><div><b>PR Reviewer</b><br>Two comments on the auth change, and one test is missing.</div></div></div>';
    case 'launch':return '<div class="m-launch"><div class="on"><span>Small chat model<br><em>fits this Mac</em></span><span class="pill">Running</span></div><div><span>Classifier<br><em>fits this Mac</em></span><em>Get</em></div><div><span>Large model<br><em>needs more memory</em></span><em>—</em></div></div>';
    case 'dash':return '<div class="m-dash"><div><span class="k">12</span><small>unread that matter</small></div><div><span class="k">3</span><small>meetings today</small></div><div><span class="k">5</span><small>to-dos</small></div><div class="bars"><i style="height:40%"></i><i style="height:70%"></i><i style="height:30%"></i><i style="height:90%"></i><i style="height:55%"></i><i style="height:75%"></i><i style="height:45%"></i></div></div>';
    }
    return '';
  }
  CATS.dev='Develop';
  var SHORT={'mokira-desktop':'Mac','mokira-assistant':'Mac','mokira-code':'Terminal','group-chat':'WhatsApp','kitchen-dashboard':'Display','claude-privacy':'Claude','support-desk':'Queue','research-workspace':'Docs','pr-reviewer':'Slack','model-launcher':'Mac','personal-dashboard':'Browser'};
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  // Each app's origami icon, from the branding repo (public/brand/origami-objects).
  function art(a){return '<img src="/brand/origami-objects/white/'+a.img+'.svg" alt="" width="64" height="64">'}
  function ico(a){return '<span class="ico origami c-'+a.cat+'" aria-hidden="true">'+art(a)+'</span>'}
  function getBtn(a,cls){return '<button class="get'+(cls?' '+cls:'')+'" type="button" data-get="'+a.id+'" aria-label="Get '+esc(a.name)+'">Get</button>'}
  function fine(a){return '<span class="fine">'+(a.st==='dev'?'In<br>development':'Idea<br>only')+'</span>'}
  function btile(a){return '<div class="btile"><a href="#/app/'+a.id+'">'+ico(a)+'</a><div class="tx"><a href="#/app/'+a.id+'"><b>'+esc(a.name)+'</b><small>'+esc(a.sub)+'</small></a><div class="gr">'+getBtn(a)+fine(a)+'</div></div></div>'}
  function ctile(a){return '<div class="ctile"><a href="#/app/'+a.id+'">'+ico(a)+'</a><a class="tx" href="#/app/'+a.id+'"><b>'+esc(a.name)+'</b><small>'+CATS[a.cat]+'</small></a><span class="gwrap">'+getBtn(a)+'<span class="fine">'+STL[a.st]+'</span></span></div>'}
  function shelf(title,list,href,kind){
    var body=list.length?'<div class="'+(kind==='compact'?'compact':'big')+'">'+list.map(kind==='compact'?ctile:btile).join('')+'</div>':'<p class="empty">No apps match that yet.</p>';
    return '<section class="shelf"><div class="shelf-h"><h2 class="h2">'+title+'</h2>'+(href?'<a href="'+href+'">See All</a>':'')+'</div>'+body+'</section>';
  }
  function inCat(c){return APPS.filter(function(a){return a.cat===c})}
  function ordered(){return APPS.filter(function(a){return a.st==='dev'}).concat(APPS.filter(function(a){return a.st!=='dev'}))}
  function circ(cls,ids,pos){return '<div class="circ '+cls+'" aria-hidden="true">'+ids.map(function(id,i){var p=pos[i];return '<span class="ico origami c-'+BY[id].cat+'" style="left:'+p[0]+'%;top:'+p[1]+'%">'+art(BY[id])+'</span>'}).join('')+'</div>'}
  function permIcon(name){return {'Agents':'◉','Connections':'⇄','Models':'◆','Where it runs':'⌂','Network':'◎','What changes on disk':'▤','Runs on':'✦'}[name]||'•'}

  function discover(){
    return '<h1 class="h1">Discover</h1>'+
    '<a class="hero-card" href="#/about"><div class="txt"><span class="kicker">HOW THE STORE WORKS</span><h2>Apps come and go. <em>Your agents stay.</em></h2><p>Install an app and your agent shows up with its memory intact.</p></div>'+
      '<div class="hero-art" aria-hidden="true"><span class="ring" style="width:330px;height:330px"></span><span class="ring" style="width:520px;height:520px"></span>'+
      '<div class="core"><div><b>Household</b><small>one agent</small></div></div>'+
      '<div class="orb" style="left:50%;top:14%">'+ico(BY['mokira-desktop'])+'Mokira Desktop</div>'+
      '<div class="orb" style="left:24%;top:74%">'+ico(BY['group-chat'])+'Group Chat</div>'+
      '<div class="orb" style="left:76%;top:74%">'+ico(BY['kitchen-dashboard'])+'Kitchen Dashboard</div></div></a>'+
    '<div class="stories">'+
      '<a class="story" href="#/c/home"><div><span class="kicker">ONE AGENT, THREE APPS</span><b>A household that shares one agent</b><span>Desktop, a WhatsApp group and a screen in the kitchen, all working from the same memory.</span></div>'+circ('c1',['group-chat','kitchen-dashboard','mokira-desktop'],[[35,30],[65,45],[38,68]])+'</a>'+
      '<a class="story" href="#/c/work"><div><span class="kicker">GET PRODUCTIVE</span><b>Agents for the queue and the question</b><span>A support desk that runs on a schedule, and a workspace where agents research together.</span></div>'+circ('c2',['support-desk','research-workspace','pr-reviewer'],[[33,33],[66,40],[45,70]])+'</a>'+
      '<a class="story" href="#/c/agents"><div><span class="kicker">BUILT BY YOUR AGENTS</span><b>Your dashboard, as an app</b><span>Package what your agent made and install it on your other machines.</span></div>'+circ('c3',['personal-dashboard'],[[50,50]])+'</a>'+
    '</div>'+
    shelf('New to Mokira? Try these apps.',ordered().slice(0,10),'#/all')+
    shelf('Home &amp; family',inCat('home').concat(inCat('everyday')),'#/c/home','compact')+
    shelf('Built for work',inCat('work').concat(inCat('dev')),'#/c/work','compact');
  }
  function category(c){
    var subs={everyday:'Apps for the day-to-day: your inbox, your agents, your privacy.',home:'Apps for a household that shares one agent.',work:'Apps for teams with a queue or a question.',dev:'Tools for people who build software, and for running models.',agents:'Dashboards and small apps your own agents made, packaged to install.'};
    return '<h1 class="h1">'+CATS[c]+'</h1><p style="color:var(--muted);margin:-8px 0 22px">'+subs[c]+'</p>'+shelf('All '+CATS[c]+' apps',inCat(c));
  }
  function all(){
    var h='<h1 class="h1">Categories</h1>';
    Object.keys(CATS).forEach(function(c){h+=shelf(CATS[c],inCat(c),'#/c/'+c,'compact')});
    return h;
  }
  function detail(a){
    var rel=APPS.filter(function(x){return x.cat===a.cat&&x.id!==a.id});
    var rows=(a.perms||[]).concat(CORE);
    var cards=(a.perms?'':'<div class="pcard none">The full list arrives with the app’s manifest, before anything installs.</div>')+rows.map(function(p){return '<div class="pcard"><div class="pi">'+permIcon(p[0])+'</div><b>'+p[0]+'</b><span>'+p[1]+'</span></div>'}).join('');
    return '<a class="crumb" href="#/c/'+a.cat+'">‹ '+CATS[a.cat]+'</a>'+
    '<div class="phead">'+ico(a)+'<div><h1>'+esc(a.name)+'</h1><div class="sub">'+esc(a.sub)+'</div><div class="acts">'+getBtn(a)+'<span class="st">'+STL[a.st]+'</span></div></div></div>'+
    '<div class="strip">'+
      '<div><small>Status</small><b>'+(a.st==='dev'?'Building':'Idea')+'</b><span>'+STL[a.st]+'</span></div>'+
      '<div><small>Category</small><b>'+CATS[a.cat].split(' ')[0]+'</b><span>'+CATS[a.cat]+'</span></div>'+
      '<div><small>Works in</small><b>'+SHORT[a.id]+'</b><span>'+esc(a.fe)+'</span></div>'+
      '<div><small>Modules</small><b>'+(/\d|Every|Whatever|only/.test(a.mods[0])?'—':a.mods.length)+'</b><span>'+a.mods.join(' · ')+'</span></div>'+
      '<div><small>Developer</small><b>Mokira</b><span>'+(a.st==='dev'?'First-party':'From product notes')+'</span></div>'+
    '</div>'+
    '<div class="shots"><div class="shot"><div class="frame"><div class="tb"><i></i><i></i><i></i></div><div class="in">'+shot(a.kind)+'</div></div></div>'+
      '<div class="shot mods"><div class="frame"><div class="tb"><i></i><i></i><i></i></div><div class="in"><span class="kicker">Modules it uses</span><div>'+a.mods.map(function(m){return '<span class="chip">'+m+'</span> '}).join('')+'</div><p style="font-size:13px;color:#5e5b68;margin:0">Every app shares one platform and picks only the modules it needs. Mokira Mesh and Mokira Conductor come with every app.</p></div></div></div></div>'+
    '<p class="shot-cap">Illustrations, not screenshots</p>'+
    '<div class="desc"><div>'+a.desc.map(function(p){return '<p>'+p+'</p>'}).join('')+'</div><div class="dev"><a href="/">Mokira</a><small>Developer</small></div></div>'+
    (a.update?'<div class="sec"><div class="sec-h"><h2 class="h2">What’s New</h2><a href="#/updates">Version History</a></div><div class="news"><span>Version 1.3 finds booking confirmations in your email. It asks for one new permission: Gmail.</span><span class="v">Example update</span></div></div>':'')+
    '<div class="sec"><div class="sec-h"><h2 class="h2">What It Can Touch</h2></div><p class="lead">This comes from the app’s manifest, and Mokira Conductor checks every call against it. You see the same list before you install.</p><div class="pcards">'+cards+'</div></div>'+
    '<div class="sec"><h2 class="h2" style="margin-bottom:8px">Information</h2><div class="info">'+
      '<div><small>Developer</small><span>Mokira</span></div><div><small>Category</small><span>'+CATS[a.cat]+'</span></div><div><small>Works in</small><span>'+esc(a.fe)+'</span></div>'+
      '<div><small>Status</small><span>'+STL[a.st]+'</span></div><div><small>Requires</small><span>Mokira Mesh and Mokira Conductor</span></div><div><small>Price</small><span>Not set</span></div></div></div>'+
    (rel.length?shelf('More in '+CATS[a.cat],rel,'#/c/'+a.cat,'compact'):'');
  }
  function updates(){
    var a=BY['group-chat'];
    return '<h1 class="h1">Updates</h1><div class="sec-h" style="margin-bottom:6px"><h2 class="h2">Pending</h2><span class="st">Example</span></div>'+
      '<div class="uprow">'+ico(a)+'<div><b>Group Chat</b><small>Version 1.3 · Household agent</small><p>Finds booking confirmations in your email and adds them to the family calendar.</p><span class="warnline">Asks for a new permission: Gmail</span></div><button class="get" type="button" data-get="group-chat" data-mode="update">Update</button></div>'+
      '<p style="color:var(--muted);font-size:13px;margin-top:22px">An update that asks for more shows only what’s new, and you can turn it down. The app keeps working with what you already allowed.</p>';
  }
  function search(s){
    var t=s.toLowerCase(),r=APPS.filter(function(a){return [a.name,a.sub,a.fe,CATS[a.cat]].concat(a.mods).join(' ').toLowerCase().indexOf(t)>-1});
    return '<h1 class="h1">Results for “'+esc(s)+'”</h1>'+shelf(r.length+' app'+(r.length===1?'':'s'),r);
  }
  function about(){
    return '<div class="prose"><h1 class="h1">How It Works</h1><p>Three rules make this store different from the ones the AI labs run.</p>'+
    '<h2 class="h2">Apps own code. Agents own knowledge.</h2><p>Anything an app learns about you goes into your agent’s memory, where you can open it, and never into the app’s own folder. You can delete an app without losing anything, which makes a new app safe to try.</p>'+
    '<div class="tree"><span class="c">Agents/household/</span>\n  agent.json       <span class="c">identity and settings</span>\n  apps.json        <span class="c">which apps it uses, and what each may do</span>\n  memory/          <span class="c">what it knows</span>\n<span class="c">Apps/group-chat/</span>\n  app.json         <span class="c">the manifest</span>\n  settings.json    <span class="c">preferences, no knowledge of you</span>\n  activity.sqlite  <span class="c">every call, including blocked ones</span></div>'+
    '<h2 class="h2">You see what an app can touch before it installs.</h2><p>The Get button opens a sheet that lists the agents, connections, models, network addresses and files an app will use. It’s built from the app’s manifest, so a developer can’t describe the app one way and ship it another. Try it on <a href="#/app/group-chat">Group Chat</a>.</p>'+
    '<h2 class="h2">Mokira Conductor enforces it on every call.</h2><p>Every model call and tool call runs through Conductor, so it checks each one against the app’s permissions and refuses anything the manifest didn’t declare. App screens run in a sandbox whose only route to the network goes through Conductor.</p>'+
    '<h2 class="h2">Where the apps come from</h2><div class="steps"><div><b>Mokira</b><span>Our apps use the same public contract as everyone else, with no private shortcuts.</span></div><div><b>Your agents</b><span>Dashboards your agents build become apps for your other machines and your household.</span></div><div><b>Outside developers</b><span>They get local models, memory, scheduling and enforced permissions without writing any of it.</span></div></div></div>';
  }
  function developers(){
    return '<div class="prose"><h1 class="h1">For Developers</h1><p>The store isn’t taking submissions yet. Here’s what an app will be.</p>'+
    '<h2 class="h2">No API keys. No model backend.</h2><p>Your app uses the models already running on your user’s machine through Mokira Mesh. Nobody pastes a key into your app, no key expires halfway through a session, and you never end up reselling someone else’s model.</p>'+
    '<h2 class="h2">An app is a frontend plus a manifest.</h2><p>The manifest declares the frontend, the modules the app uses, and what it’s allowed to touch. An app without a permission list can’t be installed, because Conductor would have nothing to enforce.</p>'+
    '<div class="code">{\n  <span class="k">"id"</span>: <span class="s">"group-chat"</span>,\n  <span class="k">"version"</span>: <span class="s">"1.2.0"</span>,\n  <span class="k">"frontend"</span>: { <span class="k">"kind"</span>: <span class="s">"channel"</span>, <span class="k">"channel"</span>: <span class="s">"whatsapp"</span> },\n  <span class="k">"modules"</span>: { <span class="k">"interaction"</span>: <span class="s">"1"</span>, <span class="k">"memory"</span>: <span class="s">"1"</span>, <span class="k">"scheduling"</span>: <span class="s">"1"</span>, <span class="k">"connectors"</span>: <span class="s">"1"</span> },\n  <span class="k">"models"</span>: { <span class="k">"minimum"</span>: <span class="s">"small"</span>, <span class="k">"needs"</span>: [<span class="s">"audio-transcription"</span>] },\n  <span class="k">"runs_on"</span>: [<span class="s">"this-mac"</span>, <span class="s">"server-mode"</span>],\n  <span class="k">"permissions"</span>: {\n    <span class="k">"agents"</span>: { <span class="k">"mode"</span>: <span class="s">"user-picks"</span>, <span class="k">"access"</span>: <span class="s">"read-write"</span> },\n    <span class="k">"connectors"</span>: [<span class="s">"google-calendar"</span>],\n    <span class="k">"network"</span>: [<span class="s">"web.whatsapp.com"</span>]\n  }\n}</div>'+
    '<h2 class="h2">Listings say what an app needs.</h2><p>Each listing will name the version of the Mokira stack it requires and the models it works best with. Users can still pick another model; if it doesn’t work, they’ll know why. Module interfaces carry version numbers, so an update to the memory module can’t break an app that worked yesterday. A planned <code>mokira app check</code> command will run your app against a test agent and print the sheet your users will see.</p></div>';
  }

  function route(){
    var h=location.hash.replace(/^#\/?/,''),html,key='discover',t='Mokira App Store';
    if(h.indexOf('app/')===0&&BY[h.slice(4)]){var a=BY[h.slice(4)];html=detail(a);key='c/'+a.cat;t=a.name+' — '+t}
    else if(h.indexOf('c/')===0&&CATS[h.slice(2)]){html=category(h.slice(2));key=h;t=CATS[h.slice(2)]+' — '+t}
    else if(h.indexOf('search/')===0){var s=decodeURIComponent(h.slice(7));html=search(s);key='';if(q.value!==s)q.value=s;t='Search — '+t}
    else if(h==='all'){html=all();key='all';t='Categories — '+t}
    else if(h==='updates'){html=updates();key='updates';t='Updates — '+t}
    else if(h==='about'){html=about();key='about';t='How it works — '+t}
    else if(h==='developers'){html=developers();key='developers';t='For developers — '+t}
    else html=discover();
    document.title=t;
    if(h.indexOf('search/')!==0)q.value='';
    view.innerHTML=html;
    links.forEach(function(l){var on=l.dataset.r===key;l.classList.toggle('on',on);if(on)l.setAttribute('aria-current','page');else l.removeAttribute('aria-current')});
    if(h.indexOf('search/')!==0){view.scrollTop=0;window.scrollTo(0,0)}
  }
  window.addEventListener('hashchange',route);
  var qt;q.addEventListener('input',function(){clearTimeout(qt);qt=setTimeout(function(){var v=q.value.trim();history.replaceState(null,'',v?'#/search/'+encodeURIComponent(v):'#/');route()},120)});

  // The install sheet
  var scrim=document.getElementById('scrim'),sheet=document.getElementById('sheet'),lastFocus;
  function openSheet(a,startMode){
    lastFocus=document.activeElement;
    var tabs=a.update?'<div class="tabs" role="tablist"><button class="tab on" type="button" role="tab" aria-selected="true" data-v="install">Install 1.2</button><button class="tab" type="button" role="tab" aria-selected="false" data-v="update">Update to 1.3</button></div>':'';
    var rows=(a.perms||[]).concat(CORE);
    sheet.innerHTML='<div class="top">'+ico(a)+'<div><b id="sheetTitle">Get “'+esc(a.name)+'”?</b><small>'+esc(a.fe)+' · '+STL[a.st]+'</small></div></div>'+
      '<div class="warn">Preview: nothing installs yet. This is the sheet you’ll see before an app touches anything.</div>'+tabs+
      '<ul class="plist" id="plist">'+(a.perms?'':'<li class="none">The full list arrives with the app’s manifest.</li>')+rows.map(function(p){return '<li><span class="pi">'+permIcon(p[0])+'</span><div><b>'+p[0]+'</b>'+p[1]+'</div></li>'}).join('')+'</ul>'+
      '<div class="foot"><button class="mb" type="button" id="cancelBtn">Cancel</button><button class="mb" type="button" id="noBtn" hidden>Decline Gmail</button><button class="mb pri" type="button" id="okBtn">Install</button></div><p class="result" id="result" aria-live="polite"></p>';
    scrim.classList.add('open');scrim.setAttribute('aria-hidden','false');
    var ok=sheet.querySelector('#okBtn'),no=sheet.querySelector('#noBtn'),res=sheet.querySelector('#result'),pl=sheet.querySelector('#plist');
    function setMode(m){
      res.textContent='';
      sheet.querySelectorAll('.tab').forEach(function(t){var on=t.dataset.v===m;t.classList.toggle('on',on);t.setAttribute('aria-selected',on)});
      var old=pl.querySelector('li.new');if(old)old.remove();
      [].forEach.call(pl.children,function(li){li.classList.toggle('dim',m==='update')});
      if(m==='update'){var li=document.createElement('li');li.className='new';li.innerHTML='<span class="pi">⇄</span><div><b>Connections<span class="tagnew">NEW</span></b><q>Gmail, to find booking confirmations.</q></div>';pl.insertBefore(li,pl.children[2]||null)}
      ok.hidden=false;ok.textContent=m==='update'?'Allow and Update':'Install';no.hidden=m!=='update';
    }
    sheet.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){setMode(t.dataset.v)})});
    ok.addEventListener('click',function(){
      res.textContent=a.st==='dev'
        ?'Not yet: '+a.name+' is still in development, so there’s nothing to install. When it ships, this button will install it.'
        :'Not yet: '+a.name+' is an idea from our product notes and hasn’t been built. This is the sheet it would show.';
    });
    no.addEventListener('click',function(){
      var li=pl.querySelector('li.new');if(li)li.classList.add('declined');ok.hidden=true;no.hidden=true;
      res.textContent='Declined. Group Chat keeps working with the calendar. If it reaches for Gmail anyway, Mokira Conductor blocks the call and the app’s activity log records the attempt.';
    });
    sheet.querySelector('#cancelBtn').addEventListener('click',closeSheet);
    if(a.update)setMode(startMode||'install');
    ok.focus();
  }
  function closeSheet(){scrim.classList.remove('open');scrim.setAttribute('aria-hidden','true');if(lastFocus)lastFocus.focus()}
  scrim.addEventListener('click',function(e){if(e.target===scrim)closeSheet()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&scrim.classList.contains('open'))closeSheet()});
  document.addEventListener('click',function(e){var g=e.target.closest('[data-get]');if(g)openSheet(BY[g.dataset.get],g.dataset.mode)});

  route();
})();
