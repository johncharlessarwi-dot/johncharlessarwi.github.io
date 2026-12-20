(() => {
  "use strict";
  const endpoint="https://api.github.com/repos/johncharlessarwi-dot/johncharlessarwi.github.io/contributors?per_page=100";
  const list=document.getElementById("github-leader-list"),rank=document.getElementById("github-rank"),label=document.getElementById("github-rank-label"),status=document.getElementById("github-leaders-status"),meter=document.getElementById("github-rank-meter");
  if(!list||!rank||!label||!status)return;
  const username="johncharlessarwi-dot";
  const node=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el};
  const safeProfile=value=>{try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="github.com"&&/^\/[A-Za-z0-9-]+\/?$/.test(u.pathname)?u.href:"https://github.com"}catch{return "https://github.com"}};
  const safeAvatar=value=>{try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="avatars.githubusercontent.com"?u.href:null}catch{return null}};
  const animateCount=(element,target)=>{const duration=950,start=performance.now();const tick=now=>{const progress=Math.min(1,(now-start)/duration);element.textContent=Math.round(target*(1-Math.pow(1-progress,3))).toLocaleString();if(progress<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)};
  fetch(endpoint,{headers:{Accept:"application/vnd.github+json"},cache:"no-store",signal:AbortSignal.timeout(8000)})
    .then(response=>{if(!response.ok)throw Error("GitHub data is temporarily unavailable.");return response.json()})
    .then(data=>{
      if(!Array.isArray(data)||!data.length)throw Error("No public contributor statistics are available.");
      const people=data.filter(p=>p&&typeof p.login==="string"&&/^[A-Za-z0-9-]{1,39}$/.test(p.login)&&Number.isSafeInteger(p.contributions)&&p.contributions>=0).sort((a,b)=>b.contributions-a.contributions);
      if(!people.length)throw Error("GitHub returned no valid contributor records.");
      const ownIndex=people.findIndex(p=>p.login.toLowerCase()===username);
      const mine=ownIndex>=0?people[ownIndex]:null;
      rank.textContent=ownIndex>=0?"#"+(ownIndex+1):"—";
      label.textContent=mine?mine.contributions.toLocaleString()+" verified repository contributions":"Your account is not listed in the current public response.";
      if(meter&&mine){const max=Math.max(people[0].contributions,1);meter.style.width=Math.max(6,Math.round(mine.contributions/max*100))+"%"}
      list.replaceChildren();
      people.slice(0,7).forEach((person,index)=>{
        const self=person.login.toLowerCase()===username;
        const li=node("li",self?"github-leader-self":"");
        const pos=node("span","github-leader-list-rank",String(index+1).padStart(2,"0"));
        const avatarUrl=safeAvatar(person.avatar_url);
        const avatar=avatarUrl?node("img","github-leader-avatar"):node("span","github-leader-avatar-fallback","GH");
        if(avatarUrl){avatar.src=avatarUrl;avatar.alt="";avatar.loading="lazy";avatar.width=36;avatar.height=36}
        const details=node("span","github-leader-details");
        const link=node("a","github-leader-name",person.login+(self?" · YOU":""));
        link.href=safeProfile(person.html_url);link.target="_blank";link.rel="noopener noreferrer";
        details.append(link,node("small","",self?"Repository owner":"Open-source contributor"));
        const count=node("strong","github-leader-count",person.contributions.toLocaleString());
        const unit=node("small","github-leader-unit","commits");
        const total=node("span","github-leader-total");total.append(count,unit);
        li.append(pos,avatar,details,total);
        if(index===0)li.classList.add("is-first");
        list.append(li);
      });
      status.textContent="● UPDATED LIVE";
      status.classList.add("is-live");
    })
    .catch(error=>{rank.textContent="—";label.textContent=error.message;status.textContent="● OFFLINE";status.classList.remove("is-live");list.replaceChildren(node("li","github-leader-loading","Open GitHub insights to inspect the public contributor statistics."))});
})();