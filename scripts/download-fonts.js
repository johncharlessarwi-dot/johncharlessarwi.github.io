const fs = require("node:fs/promises");
const path = require("node:path");

const cssUrl = "https://fonts.googleapis.com/css2?family=DM+Mono:wght@400&family=Manrope:wght@400;700;800&display=swap";
const outputDir = path.join(process.cwd(), "assets", "fonts");
const userAgent = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

async function main() {
  await fs.mkdir(outputDir, { recursive: true });
  const cssResponse = await fetch(cssUrl, { headers: { "User-Agent": userAgent } });
  if (!cssResponse.ok) throw new Error("Google Fonts CSS request failed: " + cssResponse.status);
  const sourceCss = await cssResponse.text();
  const blocks = sourceCss.match(/@font-face\\s*\\{[^}]+\\}/g) || [];
  const wanted = new Map([["Manrope", new Set(["400", "700", "800"])], ["DM Mono", new Set(["400"])]]);
  const downloaded = new Set();
  const outputRules = [];

  for (const block of blocks) {
    const family = block.match(/font-family:\\s*["']?([^;"']+)["']?/i)?.[1]?.trim();
    const weight = block.match(/font-weight:\\s*(\\d+)/i)?.[1];
    const range = block.match(/unicode-range:\\s*([^;]+);/i)?.[1];
    const source = block.match(/src:\\s*url\\((https:[^)]+)\\)\\s*format\\(["']woff2["']\\)/i)?.[1];
    if (!family || !weight || !range || !source) continue;
    if (!wanted.has(family) || !wanted.get(family).has(weight)) continue;
    if (!/U\\+0000-00FF/i.test(range)) continue;

    const key = family + ":" + weight;
    if (downloaded.has(key)) continue;
    const fontResponse = await fetch(source);
    if (!fontResponse.ok) throw new Error("Font download failed: " + key);
    const filename = family.toLowerCase().replace(/\\s+/g, "-") + "-" + weight + "-latin.woff2";
    await fs.writeFile(path.join(outputDir, filename), Buffer.from(await fontResponse.arrayBuffer()));
    outputRules.push(
      '@font-face{font-family:"' + family + '";font-style:normal;font-weight:' + weight +
      ';font-display:swap;src:url("/assets/fonts/' + filename + '") format("woff2");unicode-range:' + range + ';}'
    );
    downloaded.add(key);
  }

  for (const [family, weights] of wanted) {
    for (const weight of weights) {
      if (!downloaded.has(family + ":" + weight)) throw new Error("Missing Latin font subset: " + family + " " + weight);
    }
  }

  await fs.writeFile(path.join(outputDir, "fonts.css"), outputRules.join("\\n") + "\\n");
  process.stdout.write("Self-hosted " + downloaded.size + " WOFF2 font files.\\n");
}

main().catch(error => {
  process.stderr.write(error.message + "\\n");
  process.exitCode = 1;
});
