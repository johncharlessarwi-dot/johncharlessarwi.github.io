const USER="johncharlessarwi-dot";
const featured=[
{name:"bizflow-ai",title:"BizFlow AI",category:"ai",status:"Demo",caseStudyUrl:"/bizflow-ai",description:"AI-assisted business management demo for sales, stock, expenses and business intelligence.",live:"https://bizflow-ai-xi.vercel.app/",tags:["Next.js","AI","Business intelligence"]},
{name:"fima-microfinance-management-system",title:"FIMA Microfinance Management",category:"systems",status:"Demo",repo:"https://github.com/johncharlessarwi-dot/fima-microfinance-management-system",description:"A digital microfinance management platform for lending operations and financial workflows.",live:"https://fima-microfinance-management-system.vercel.app/",tags:["Next.js","Financial systems"]},
{name:"wpms",title:"WPMS — Pharmacy ERP",category:"systems",status:"In development",caseStudyUrl:"/wpms",repo:"https://github.com/johncharlessarwi-dot/wpms",description:"A pharmacy management system for batch-aware inventory, FEFO stock control, expiry monitoring and operations.",live:"https://wpms-ten.vercel.app/",tags:["Next.js","Prisma","PostgreSQL"]},
{name:"BHOKE-AGROVERT-SYSTEM",title:"Bhoke Agrovet System",category:"systems",status:"Concept",description:"An agrovet management platform for products, inventory, sales and customer orders.",tags:["Inventory","Business system"]},
{name:"JOB-CRAFT-AGENTIC-AI",title:"John JobCraft AI",category:"ai",status:"In development",repo:"https://github.com/johncharlessarwi-dot/JOB-CRAFT-AGENTIC-AI",description:"A browser-based CV and career workflow tool with a local preview, not yet a production SaaS.",tags:["AI","Career tech","Automation"]},
{name:"safe-net",title:"SafeNet",category:"systems",status:"In development",repo:"https://github.com/johncharlessarwi-dot/safe-net",description:"Network access and FreeRADIUS management tooling for safer infrastructure.",tags:["Python","Flask","Networking"]}
];
let projects=[],filter="all",query="",showAllProjects=false;
const INITIAL_PROJECT_LIMIT=6;
const $=id=>document.getElementById(id);
const setBusy=(id,value)=>$(id)?.setAttribute("aria-busy",String(value));
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Escape HTML separately; only absolute HTTPS URLs are safe for external href attributes.
function safeExternalUrl(value){try{const url=new URL(String(value));return url.protocol==="https:"?url.href:null}catch{return null}}
let githubSnapshotPromise;
async function githubSnapshot(){
 if(!githubSnapshotPromise){
  githubSnapshotPromise=fetch("/api/github",{headers:{Accept:"application/json"},signal:AbortSignal.timeout(10000)})
   .then(response=>{if(!response.ok)throw Error("GitHub data is temporarily unavailable.");return response.json()})
   .then(data=>{if(data.staleFallback)throw Error(data.message||"GitHub data is temporarily unavailable.");return data})
   .catch(error=>{githubSnapshotPromise=null;throw error});
 }
 return githubSnapshotPromise;
}
async function api(path){
 const data=await githubSnapshot();
 if(path==="/users/"+USER)return data.profile||{public_repos:0,followers:0};
 if(path.startsWith("/users/"+USER+"/repos"))return Array.isArray(data.repos)?data.repos:[];
 if(path.startsWith("/users/"+USER+"/events/public"))return Array.isArray(data.events)?data.events:[];
 const match=path.match(/^\/repos\/[^/]+\/([^/]+)\/commits/);
 if(match){const name=decodeURIComponent(match[1]);const commit=data.commits?.[name];return commit?[commit]:[]}
 throw Error("Unsupported GitHub data request.");
}
function category(r){const s=(r.name+" "+(r.description||"")).toLowerCase();return /ai|agent|assistant|automation|bot/.test(s)?"ai":/system|management|erp|pharmacy|agrovet|microfinance|attendance|network/.test(s)?"systems":"web"}
function renderProjects(){
 const shown=projects.filter(p=>(filter==="all"||p.category===filter)&&p.searchText.includes(query));
 const visible=showAllProjects?shown:shown.slice(0,INITIAL_PROJECT_LIMIT);
 const statusClass={"Live":"live","Demo":"demo","In development":"development","Concept":"concept"};
 $("count").textContent="SHOWING "+shown.length+" / "+projects.length+" PROJECTS";
 $("projects").innerHTML=visible.length?visible.map(p=>{
  const status=statusClass[p.status]||"development";
  const caseStudy=p.caseStudyUrl
   ? '<a class="case-study-link" href="'+safe(p.caseStudyUrl)+'">Case study ↗</a>'
   : '<button class="case-study-trigger" type="button" data-case-study="'+safe(p.name)+'">Case study ↗</button>';
  return '<article class="card"><div class="cardtop"><span>'+({web:"WEB APPLICATION",ai:"AI & AUTOMATION",systems:"BUSINESS SYSTEM"}[p.category])+'</span><span class="project-status status-'+status+'">'+safe(p.status||"In development")+'</span><span>★ '+(p.stars||0)+'</span></div><h3>'+safe(p.title)+'</h3><p>'+safe(p.description||"A public software project by John Charles Sarwi. Explore the source for more details.")+'</p><div class="cardtags">'+p.tags.slice(0,3).map(t=>"<span>"+safe(t)+"</span>").join("")+'</div><div class="cardlinks">'+caseStudy+(safeExternalUrl(p.url)?'<a href="'+safe(safeExternalUrl(p.url))+'" target="_blank" rel="noopener noreferrer">Source code ↗</a>':'<span>Private source</span>')+(safeExternalUrl(p.live)?'<a href="'+safe(safeExternalUrl(p.live))+'" target="_blank" rel="noopener noreferrer">Live preview ↗</a>':"")+'</div></article>';
 }).join(""):'<div class="empty">No projects match your search.</div>';
 setBusy("projects",false);
 const more=$("projects-more");
 if(more){
  more.hidden=shown.length<=INITIAL_PROJECT_LIMIT;
  more.textContent=showAllProjects?"Show fewer projects":"Show all "+shown.length+" projects";
  more.setAttribute("aria-expanded",String(showAllProjects));
 }
}
async function loadProjects(){
 try{
  const [profile,repos]=await Promise.all([api("/users/"+USER),api("/users/"+USER+"/repos?type=public&sort=updated&per_page=100")]);
  const safeProfile=profile||{public_repos:repos.length,followers:0};$("repos").textContent=safeProfile.public_repos;$("followers").textContent=safeProfile.followers;$("stars").textContent=repos.reduce((n,r)=>n+r.stargazers_count,0);$("sync").textContent=profile?"CACHED GITHUB DATA · UPDATED "+new Date().toLocaleTimeString("en",{hour:"2-digit",minute:"2-digit"}):"PARTIAL GITHUB DATA · PROFILE TEMPORARILY UNAVAILABLE";
  const map=new Map(repos.map(r=>[r.name.toLowerCase(),r]));
  const top=featured.map(p=>{const r=map.get(p.name.toLowerCase());return {...p,url:r?.html_url||p.repo||null,stars:r?.stargazers_count||0,updated_at:r?.updated_at||null}});
  projects=top.map(p=>({...p,searchText:[p.title,p.description,...(p.tags||[])].join(" ").toLowerCase()}));renderProjects();
 }catch(e){$("sync").textContent="CURATED PROJECT LIST · GITHUB TEMPORARILY UNAVAILABLE";projects=featured.map(p=>({...p,url:null,stars:0,updated_at:null,searchText:[p.title,p.description,...(p.tags||[])].join(" ").toLowerCase()}));renderProjects();}
}
async function loadEvents(){
 try{
  const events=await api("/users/"+USER+"/events/public?per_page=30");
  const list=events.filter(e=>["PushEvent","CreateEvent","PullRequestEvent","ReleaseEvent","IssuesEvent","WatchEvent","ForkEvent"].includes(e.type)).slice(0,10);
  $("events").innerHTML=list.length?list.map(e=>{
   let action="updated",detail="Public repository activity";
   if(e.type==="PushEvent"){action="pushed code to";detail=(e.payload.commits?.length||0)+" commit(s) · "+(e.payload.commits?.[0]?.message||"Code update")}
   if(e.type==="CreateEvent"){action="created in";detail="New "+(e.payload.ref_type||"repository")}
   if(e.type==="PullRequestEvent"){action="updated a pull request in";detail=e.payload.pull_request?.title||"Pull request"}
   if(e.type==="ReleaseEvent"){action="published a release in";detail=e.payload.release?.name||"New release"}
   if(e.type==="IssuesEvent"){action="updated an issue in";detail=e.payload.issue?.title||"Issue update"}
   if(e.type==="WatchEvent"){action="starred";detail="Repository received a star"}
   if(e.type==="ForkEvent"){action="had a repository forked";detail="A new public fork"}
   return '<div class="event"><time>'+new Date(e.created_at).toLocaleDateString("en",{day:"2-digit",month:"short",year:"numeric"})+'</time><div>'+safe(action)+' <a href="https://github.com/'+safe(e.repo.name)+'" target="_blank" rel="noopener noreferrer">'+safe(e.repo.name.split("/").pop())+'</a><small>'+safe(detail)+'</small></div></div>'
  }).join(""):'<p class="empty">No recent public activity to display yet.</p>';
  setBusy("events",false);
  $("activitytime").textContent="UPDATED "+new Date().toLocaleTimeString("en",{hour:"2-digit",minute:"2-digit"});
 }catch(e){$("events").innerHTML='<p class="empty">Public activity is temporarily unavailable. <a href="https://github.com/'+USER+'?tab=activity">View activity on GitHub ↗</a></p>';setBusy("events",false);$("activitytime").textContent="OFFLINE"}
}
async function loadProjectUpdates(){
 const box=$("project-updates"),label=$("project-updates-status");
 if(!box||!label)return;
 label.textContent="CHECKING PROJECT REPOSITORIES…";
 const featuredNames=new Set(featured.map(p=>p.name.toLowerCase()));
 const targets=projects.filter(p=>p.url&&featuredNames.has(p.name.toLowerCase())).slice(0,8);
 if(!targets.length){label.textContent="NO PUBLIC FEATURED REPOSITORY UPDATES AVAILABLE";box.innerHTML='<p class="empty">Latest commit details will appear when a featured repository is publicly accessible.</p>';setBusy("project-updates",false);return;}
 const results=await Promise.allSettled(targets.map(async p=>{
  const r=await api("/repos/"+USER+"/"+encodeURIComponent(p.name)+"/commits?per_page=1");
  if(!r.length)return null;
  const c=r[0],commit=c.commit||{};
  return {project:p.title,repo:p.name,sha:c.sha,message:commit.message||"Code update",date:commit.author?.date||commit.committer?.date||null,url:c.html_url};
 }));
 const updates=results.filter(x=>x.status==="fulfilled"&&x.value).map(x=>x.value).sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
 label.textContent=updates.length+" PROJECT REPOSITORIES · LATEST COMMIT PER PROJECT";
 box.innerHTML=updates.length?updates.map(u=>'<article class="update-card"><div class="update-top"><b>'+safe(u.project)+'</b><time>'+safe(u.date?new Date(u.date).toLocaleString("en",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}):"Date unavailable")+'</time></div><p>'+safe(u.message.split("\\n")[0])+'</p><a href="'+safe(u.url)+'" target="_blank" rel="noopener noreferrer">View commit · '+safe(u.sha.slice(0,7))+' ↗</a></article>').join(""):'<p class="empty">No recent commit details could be loaded for the featured repositories.</p>';
 setBusy("project-updates",false);
}
function timeAgo(value){const d=Date.now()-new Date(value).getTime(),m=Math.max(0,Math.floor(d/60000));if(m<60)return m+"m ago";if(m<1440)return Math.floor(m/60)+"h ago";return Math.floor(m/1440)+"d ago"}
async function loadDeployments(){
 const list=$("deployments-list"),status=$("deploy-status");
 if(!list||!status)return;
 status.textContent="CHECKING DELIVERY ACTIVITY…";
 try{
  const r=await fetch("/api/deployments",{headers:{Accept:"application/json"},cache:"no-store"});
  if(r.status===503){
   status.textContent="DELIVERY ACTIVITY UNAVAILABLE";
   list.innerHTML='<div class="empty">Public workflow activity is temporarily unavailable. Please refresh in a moment.</div>';
   setBusy("deployments-list",false);
   return;
  }
  if(!r.ok)throw Error("Deployment feed unavailable");
  const data=await r.json(),items=data.deployments||[];
  if(data.unavailable){
   status.textContent="DELIVERY ACTIVITY UNAVAILABLE";
   list.innerHTML='<div class="empty">GitHub does not currently provide public workflow-run access for this feed. You can still inspect the source repository directly.</div>';
   setBusy("deployments-list",false);
   return;
  }
  status.textContent="LIVE GITHUB ACTIONS · "+items.length+" RECENT WORKFLOW RUNS";
  list.innerHTML=items.length?items.map(d=>{
   const state=String(d.state||"unknown").toLowerCase(),name=d.projectName||d.project||"Portfolio workflow";
   const title=d.commitMessage||"Workflow run";
   const shortSha=d.commitSha?d.commitSha.slice(0,7):"source";
   const href=safeExternalUrl(d.url);
   return '<article class="deploy-card"><div class="deploy-card-top"><span>'+safe(name)+'</span><span class="deploy-state '+safe(state)+'">'+safe(d.state||"UNKNOWN")+'</span></div><h3>'+safe(title)+'</h3><p>'+(d.branch?"Branch: "+safe(d.branch)+" · ":"")+safe(d.commitRef||"Workflow run")+'</p><div class="deploy-meta"><span>'+safe(shortSha)+' · '+safe(timeAgo(d.createdAt))+'</span>'+(href?'<a href="'+safe(href)+'" target="_blank" rel="noopener noreferrer">View workflow ↗</a>':"<span>URL unavailable</span>")+'</div></article>'
  }).join(""):'<div class="empty">No recent GitHub Actions workflow runs were returned.</div>';
  setBusy("deployments-list",false);
 }catch(e){status.textContent="DELIVERY ACTIVITY UNAVAILABLE";list.innerHTML='<div class="empty">The public workflow feed could not be loaded. Check GitHub Actions and refresh shortly.</div>';setBusy("deployments-list",false)}
}
function setProjectFieldError(field,message){
 if(!field?.name)return;
 const error=field.form?.querySelector('[data-error-for="'+field.name+'"]');
 if(error){error.textContent=message||"";error.hidden=!message}
 if(message)field.setAttribute("aria-invalid","true");
 else field.removeAttribute("aria-invalid");
}
function validateTanzanianPhone(field){
 if(!field)return true;
 const value=field.value.trim();
 const compact=value.replace(/[\s().-]/g,"");
 const valid=!value||/^(?:\+255|0)[67]\d{8}$/.test(compact);
 const message=valid?"":"Enter a Tanzanian mobile number in +255, 06x or 07x format.";
 field.setCustomValidity(message);
 setProjectFieldError(field,message);
 return valid;
}
let turnstileWidgetId=null;
async function initContactTurnstile(){
 const container=$("turnstile-container"),tokenInput=$("turnstile-token");
 if(!container||!tokenInput)return;
 try{
  const response=await fetch("/api/contact-config",{headers:{Accept:"application/json"},credentials:"same-origin"});
  if(!response.ok)return;
  const config=await response.json();
  if(!config.turnstileSiteKey)return;
  container.hidden=false;
  if(!window.turnstile){
   await new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async=true;script.defer=true;
    script.onload=resolve;script.onerror=reject;
    document.head.appendChild(script);
   });
  }
  if(!window.turnstile)return;
  turnstileWidgetId=window.turnstile.render("#turnstile-widget",{
   sitekey:config.turnstileSiteKey,
   callback:token=>{tokenInput.value=token},
   "expired-callback":()=>{tokenInput.value=""},
   "error-callback":()=>{tokenInput.value=""}
  });
 }catch{
  container.hidden=false;
  const status=$("form-status");
  if(status)status.textContent="Spam protection could not load. Refresh the page before sending.";
 }
}
async function submitProject(e){
 e.preventDefault();
 const form=e.currentTarget,status=$("form-status"),button=$("submit-project");
 const phoneField=form.elements.namedItem("phone");
 validateTanzanianPhone(phoneField);
 if(!form.reportValidity())return;
 const data=Object.fromEntries(new FormData(form).entries());
 if(data.website){status.textContent="Unable to submit this request.";return}
 const turnstileContainer=$("turnstile-container");
 if(turnstileContainer&&!turnstileContainer.hidden&&!data.turnstileToken){
  status.textContent="Please complete the spam protection check.";
  return;
 }
 button.disabled=true;button.textContent="Sending request…";status.textContent="Sending your project request…";
 try{
  const response=await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok){
   if(result.field==="phone"){setProjectFieldError(phoneField,result.error);phoneField.focus();return}
   throw Error(result.error||"Unable to send your request right now.");
  }
  status.textContent="Your enquiry was received. Preparing your confirmation…";
  status.classList.add("is-success");
  document.dispatchEvent(new CustomEvent("jos:project-form-success"));
  window.setTimeout(()=>window.location.assign("/thank-you?ref="+encodeURIComponent(result.orderId||"")),450);
 }catch(err){status.textContent=err.message+" You can also email johncharlessarwi@gmail.com directly."}
 finally{button.disabled=false;button.textContent="Send project request ↗"}
}
let lastCaseTrigger=null;
const caseDialog=$("case-study-dialog");
$("projects").addEventListener("click",e=>{
 const trigger=e.target.closest("[data-case-study]");if(!trigger)return;
 const p=projects.find(x=>x.name===trigger.dataset.caseStudy);if(!p||!caseDialog)return;
 $("case-study-category").textContent=({web:"WEB APPLICATION",ai:"AI & AUTOMATION",systems:"BUSINESS SYSTEM"}[p.category]||"PROJECT");
 $("case-study-title").textContent=p.title;
 $("case-study-summary").textContent=p.description||"A public software project by John Charles Sarwi.";
 $("case-study-tags").innerHTML=(p.tags||[]).map(t=>"<span>"+safe(t)+"</span>").join("");
 $("case-study-repository").textContent=p.name;
 $("case-study-updated").textContent=p.updated_at?"Repository last updated "+new Date(p.updated_at).toLocaleDateString():"Explore the source repository for implementation details.";
 $("case-study-links").innerHTML=(safeExternalUrl(p.live)?'<a class="primary" href="'+safe(safeExternalUrl(p.live))+'" target="_blank" rel="noopener noreferrer">Open live project ↗</a>':"")+(safeExternalUrl(p.url)?'<a class="secondary" href="'+safe(safeExternalUrl(p.url))+'" target="_blank" rel="noopener noreferrer">Explore source ↗</a>':"");
 lastCaseTrigger=trigger;
 caseDialog.showModal();
 $("case-study-close").focus();
});
$("case-study-close").addEventListener("click",()=>caseDialog.close());
caseDialog.addEventListener("click",e=>{if(e.target===caseDialog)caseDialog.close()});
caseDialog.addEventListener("close",()=>{if(lastCaseTrigger?.isConnected)lastCaseTrigger.focus()});
caseDialog.addEventListener("keydown",e=>{
 if(e.key==="Escape"){e.preventDefault();caseDialog.close();return}
 if(e.key!=="Tab")return;
 const focusable=[...caseDialog.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length);
 if(!focusable.length){e.preventDefault();return}
 const first=focusable[0],last=focusable[focusable.length-1];
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
$("filters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;filter=b.dataset.filter;showAllProjects=false;document.querySelectorAll("#filters button").forEach(x=>x.classList.toggle("active",x===b));renderProjects()});
let projectSearchFrame=0;
$("search").addEventListener("input",e=>{query=e.target.value.toLowerCase().trim();showAllProjects=false;if(projectSearchFrame)cancelAnimationFrame(projectSearchFrame);projectSearchFrame=requestAnimationFrame(()=>{projectSearchFrame=0;renderProjects()})});
$("projects-more")?.addEventListener("click",()=>{showAllProjects=!showAllProjects;renderProjects()});
$("refresh-deployments")?.addEventListener("click",loadDeployments);
const techMarquee=$("tech-marquee"),marqueeToggle=$("marquee-toggle");
if(techMarquee&&marqueeToggle){
 const reduceMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
 const setMarqueePaused=paused=>{
  techMarquee.classList.toggle("is-paused",paused);
  marqueeToggle.setAttribute("aria-pressed",String(paused));
  marqueeToggle.textContent=paused?"Resume marquee":"Pause marquee";
 };
 if(reduceMotion){setMarqueePaused(true);marqueeToggle.disabled=true;marqueeToggle.textContent="Motion reduced"}
 else marqueeToggle.addEventListener("click",()=>setMarqueePaused(!techMarquee.classList.contains("is-paused")));
}
const projectForm=$("project-form");
if(projectForm){
 const phoneField=projectForm.elements.namedItem("phone");
 projectForm.addEventListener("invalid",event=>{
  if(event.target?.name)setProjectFieldError(event.target,event.target.validationMessage);
 },true);
 projectForm.addEventListener("input",event=>{
  const field=event.target;
  if(field?.name==="phone")validateTanzanianPhone(field);
  else if(field?.validity?.valid)setProjectFieldError(field,"");
 });
 projectForm.addEventListener("change",event=>{
  const field=event.target;
  if(field?.name==="phone")validateTanzanianPhone(field);
  else if(field?.validity?.valid)setProjectFieldError(field,"");
 });
 if(phoneField)validateTanzanianPhone(phoneField);
 initContactTurnstile();
 projectForm.addEventListener("submit",submitProject);
}
$("year").textContent=new Date().getFullYear();
if ($("form-started-at")) $("form-started-at").value=String(Date.now());
// Load secondary GitHub feeds only as their sections approach the viewport.
const loadedFeeds=new Set();
let projectsReady=null;
function ensureProjects(){if(!projectsReady)projectsReady=loadProjects();return projectsReady;}
function observeFeed(id,callback){
 const node=$(id);
 if(!node){callback();return}
 if(!("IntersectionObserver" in window)){callback();return}
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(entry=>entry.isIntersecting))return;
  observer.disconnect();
  callback();
 },{rootMargin:"0px",threshold:0.01});
 observer.observe(node);
}
observeFeed("projects",()=>{loadedFeeds.add("projects");ensureProjects()});
observeFeed("events",()=>{loadedFeeds.add("events");loadEvents()});
observeFeed("deployments-list",()=>{loadedFeeds.add("deployments");loadDeployments()});
observeFeed("project-updates",()=>{loadedFeeds.add("project-updates");ensureProjects().then(loadProjectUpdates)});
const FEED_REFRESH_INTERVAL=300000;
function refreshSecondaryFeeds(){
 if(document.visibilityState!=="visible")return;
 if(loadedFeeds.has("events"))loadEvents();
 if(loadedFeeds.has("deployments"))loadDeployments();
}
setInterval(refreshSecondaryFeeds,FEED_REFRESH_INTERVAL);
document.addEventListener("visibilitychange",()=>{
 if(document.visibilityState==="visible")refreshSecondaryFeeds();
});
