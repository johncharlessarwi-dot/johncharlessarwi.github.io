const test = require("node:test");
const assert = require("node:assert/strict");
const { parseCommittedProfile } = require("../lib/national-ranking");

const profile = `<!doctype html>
<html><head><meta name="description" content="John Charles made 3,235 commits"></head>
<body>
  <h1>John Charles</h1>
  <a href="https://github.com/johncharlessarwi-dot">@johncharlessarwi-dot</a>
  <table><tbody>
    <tr>
      <th scope="row"><a href="/tanzania">🇹🇿 Tanzania</a></th>
      <td class="num"><a href="/tanzania">#10</a></td>
      <td class="num"><a href="/tanzania/commits">#14</a></td>
      <td class="num"><a href="/tanzania/merged-prs">#3</a></td>
      <td class="num"><a href="/tanzania/reviews">#26</a></td>
    </tr>
  </tbody></table>
  <p>Updated <time datetime="2026-12-22T12:00:00Z">December 22, 2026</time></p>
</body></html>`;

test("reads the exact Tanzania commits rank and all displayed placements", () => {
  const result = parseCommittedProfile(profile);
  assert.equal(result.login, "johncharlessarwi-dot");
  assert.equal(result.country, "Tanzania");
  assert.equal(result.metric, "commits");
  assert.equal(result.rank, 14);
  assert.deepEqual(result.ranks, { score: 10, commits: 14, merged: 3, reviews: 26 });
  assert.equal(result.updatedAt, "2026-12-22T12:00:00Z");
});

test("rejects a profile without a Tanzania placement instead of guessing", () => {
  assert.throws(() => parseCommittedProfile(profile.replace(/<tr>[\s\S]*?<\/tr>/, "")), /Tanzania placement/);
});

test("rejects incomplete ranking cells", () => {
  const broken = profile.replace('<td class="num"><a href="/tanzania/reviews">#26</a></td>', "");
  assert.throws(() => parseCommittedProfile(broken), /incomplete/);
});
