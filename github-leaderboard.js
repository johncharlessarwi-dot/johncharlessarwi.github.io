(() => {
  "use strict";
  const link="https://committed.top/tanzania/commits";
  const username="johncharlessarwi-dot";
  const profile="https://github.com/"+username;
  const root=document.getElementById("github-standing");
  if(!root)return;
  root.dataset.rankingScope="tanzania";
  root.dataset.rankingSource=link;
  root.dataset.githubProfile=profile;
  // National rank and snapshot are sourced from committed.top, not this portfolio repository.
  // The source link always opens the current rolling 12-month ranking.
})();