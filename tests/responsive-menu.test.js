const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const chrome = process.env.CHROME_BIN || ["google-chrome", "chromium"].find(
  command => spawnSync(command, ["--version"]).status === 0
);

for (const [width, height] of [[320, 568], [360, 800], [568, 320], [768, 1024], [1440, 900]]) {
  test(`contact page is reachable from navigation at ${width}x${height}`, { skip: !chrome && !process.env.CI }, () => {
    assert.ok(chrome, "Install Chrome or provide CHROME_BIN");
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), "nav-layout-"));
    try {
      const html = fs.readFileSync(path.join(root, "about.html"), "utf8").replace('href="/contact"', 'href="./contact.html"');
      const probe = `<script>
        addEventListener("load", () => {
          const toggle = document.querySelector("#menu");
          if (getComputedStyle(toggle).display !== "none") toggle.click();
          const contact = document.querySelector('#nav a[href$="contact.html"]');
          contact.scrollIntoView({block: "center", behavior: "instant"});
          const box = contact.getBoundingClientRect();
          const x = box.left + box.width / 2;
          const y = box.top + box.height / 2;
          if (innerWidth === ${width} && innerHeight === ${height} && box.width && box.height && contact.contains(document.elementFromPoint(x, y))) {
            parent.postMessage("contact-reachable", "*");
          }
        });
      </script>`;
      const base = pathToFileURL(root + path.sep).href;
      const fixture = path.join(temp, "page.html");
      fs.writeFileSync(fixture, html.replace(/<head>/i, '<head><base href="' + base + '">').replace("</body>", probe + "</body>"));
      const frame = path.join(temp, "viewport.html");
      fs.writeFileSync(frame, `<!doctype html><style>*{margin:0;border:0}</style>
        <script>onmessage = event => { if (event.source === frames[0] && event.data === "contact-reachable") document.body.dataset.contactReachable = "yes"; };</script>
        <iframe src="page.html" width="${width}" height="${height}"></iframe>`);
      const result = spawnSync(chrome, [
        "--headless", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage",
        "--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND",
        "--allow-file-access-from-files", "--hide-scrollbars", "--force-device-scale-factor=1", "--force-page-scale-factor=2",
        "--user-data-dir=" + path.join(temp, "profile"), "--window-size=1600,1200",
        "--virtual-time-budget=3000", "--dump-dom", pathToFileURL(frame).href,
      ], { encoding: "utf8", timeout: 30000, maxBuffer: 8 * 1024 * 1024 });
      assert.equal(result.status, 0, result.error?.message || result.stderr);
      assert.match(result.stdout, /<body[^>]*data-contact-reachable="yes"/);
      assert.ok(fs.existsSync(path.join(root, "contact.html")));
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  });
}

test("about page has no horizontal overflow at an effective 200% zoom width", { skip: !chrome && !process.env.CI }, () => {
  assert.ok(chrome, "Install Chrome or provide CHROME_BIN");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "zoom-layout-"));
  try {
    const html = fs.readFileSync(path.join(root, "about.html"), "utf8");
    const probe = `<script>
      addEventListener("load", () => {
        const doc = document.documentElement;
        const overflow = doc.scrollWidth > doc.clientWidth + 1;
        parent.postMessage(overflow ? "zoom-overflow" : "zoom-layout-ok", "*");
      });
    </script>`;
    const base = pathToFileURL(root + path.sep).href;
    const fixture = path.join(temp, "page.html");
    fs.writeFileSync(fixture, html.replace(/<head>/i, '<head><base href="' + base + '">').replace("</body>", probe + "</body>"));
    const frame = path.join(temp, "viewport.html");
    fs.writeFileSync(frame, `<!doctype html><style>*{margin:0;border:0}</style>
      <script>onmessage = event => { if (event.source === frames[0] && event.data === "zoom-layout-ok") document.body.dataset.zoomLayout = "ok"; };</script>
      <iframe src="page.html" width="720" height="900"></iframe>`);
    const result = spawnSync(chrome, [
      "--headless", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage",
      "--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND",
      "--allow-file-access-from-files", "--hide-scrollbars", "--force-device-scale-factor=1",
      "--force-page-scale-factor=2",
      "--user-data-dir=" + path.join(temp, "profile"), "--window-size=1000,1200",
      "--virtual-time-budget=3000", "--dump-dom", pathToFileURL(frame).href,
    ], { encoding: "utf8", timeout: 30000, maxBuffer: 8 * 1024 * 1024 });
    assert.equal(result.status, 0, result.error?.message || result.stderr);
    assert.match(result.stdout, /<body[^>]*data-zoom-layout="ok"/);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("mobile navigation closes on outside tap and Escape", { skip: !chrome && !process.env.CI }, () => {
  assert.ok(chrome, "Install Chrome or provide CHROME_BIN");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "nav-dismiss-"));
  try {
    const html = fs.readFileSync(path.join(root, "about.html"), "utf8");
    const probe = `<script>
      addEventListener("load", () => {
        const menu = document.querySelector("#menu");
        const nav = document.querySelector("#nav");
        menu.click();
        const opened = nav.classList.contains("open");
        document.body.click();
        const outsideClosed = !nav.classList.contains("open") && menu.getAttribute("aria-expanded") === "false";
        menu.click();
        document.dispatchEvent(new KeyboardEvent("keydown", {key:"Escape", bubbles:true}));
        const escapeClosed = !nav.classList.contains("open") && menu.getAttribute("aria-expanded") === "false";
        if (opened && outsideClosed && escapeClosed) parent.postMessage("nav-dismiss-ok", "*");
      });
    </script>`;
    const base = pathToFileURL(root + path.sep).href;
    const fixture = path.join(temp, "page.html");
    fs.writeFileSync(fixture, html.replace(/<head>/i, '<head><base href="' + base + '">').replace("</body>", probe + "</body>"));
    const frame = path.join(temp, "viewport.html");
    fs.writeFileSync(frame, `<!doctype html><script>onmessage=e=>{if(e.source===frames[0]&&e.data==="nav-dismiss-ok")document.body.dataset.navDismiss="ok"};</script><iframe src="page.html" width="360" height="800"></iframe>`);
    const result = spawnSync(chrome, [
      "--headless", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage",
      "--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND",
      "--allow-file-access-from-files", "--hide-scrollbars", "--force-device-scale-factor=1",
      "--user-data-dir=" + path.join(temp, "profile"), "--window-size=800,1000",
      "--virtual-time-budget=3000", "--dump-dom", pathToFileURL(frame).href,
    ], { encoding: "utf8", timeout: 30000, maxBuffer: 8 * 1024 * 1024 });
    assert.equal(result.status, 0, result.error?.message || result.stderr);
    assert.match(result.stdout, /<body[^>]*data-nav-dismiss="ok"/);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("homepage has no horizontal overflow at 360px effective width and 200% zoom", { skip: !chrome && !process.env.CI }, () => {
  assert.ok(chrome, "Install Chrome or provide CHROME_BIN");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "home-zoom-"));
  try {
    const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
    const probe = `<script>
      addEventListener("load", () => {
        const doc = document.documentElement;
        parent.postMessage(doc.scrollWidth <= doc.clientWidth + 1 ? "home-zoom-ok" : "home-zoom-overflow", "*");
      });
    </script>`;
    const base = pathToFileURL(root + path.sep).href;
    const fixture = path.join(temp, "page.html");
    fs.writeFileSync(fixture, html.replace(/<head>/i, '<head><base href="' + base + '">').replace("</body>", probe + "</body>"));
    const frame = path.join(temp, "viewport.html");
    fs.writeFileSync(frame, `<!doctype html><script>onmessage=e=>{if(e.source===frames[0]&&e.data==="home-zoom-ok")document.body.dataset.homeZoom="ok"};</script><iframe src="page.html" width="720" height="1000"></iframe>`);
    const result = spawnSync(chrome, [
      "--headless", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage",
      "--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND",
      "--allow-file-access-from-files", "--hide-scrollbars", "--force-device-scale-factor=1",
      "--force-page-scale-factor=2", "--user-data-dir=" + path.join(temp, "profile"),
      "--window-size=1000,1200", "--virtual-time-budget=3000", "--dump-dom",
      pathToFileURL(frame).href,
    ], { encoding: "utf8", timeout: 30000, maxBuffer: 8 * 1024 * 1024 });
    assert.equal(result.status, 0, result.error?.message || result.stderr);
    assert.match(result.stdout, /<body[^>]*data-home-zoom="ok"/);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
