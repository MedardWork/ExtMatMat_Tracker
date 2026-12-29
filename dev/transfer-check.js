// Progress by QR code, the whole path in a real browser (about 15 s):   node dev/transfer-check.js
// "The computer" is the app served by server/app.js with its Content-Security-Policy, "the phone" the same files at
// GitHub Pages' address (nothing leaves this machine: the requests are answered here), the relay is relay/worker.mjs
// with its storage in memory. The link is taken where the QR code is drawn, not read from the picture.
// SHOTS=<dir> saves pictures.
const { chromium, devices } = require("playwright");
const fs = require("fs"), os = require("os"), path = require("path");
const { createApp } = require("../server/app");
const { openStore } = require("../server/store");
const ROOT = path.resolve(__dirname, ".."), RELAY = "https://relay.example", MAC = "http://localhost:4567", PAGES = "https://medardwork.github.io";
const SHOTS = process.env.SHOTS;
let bad = 0;
const ok = (c, what) => { if(!c) bad++; console.log(`${c ? "ok  " : "FAIL"} ${what}`); };

(async () => {
  const worker = (await import("../relay/worker.mjs")).default, kv = new Map(), seen = [];
  const env = { TRANSFER: { put: async (k, v) => { kv.set(k, v); seen.push(Buffer.from(v)); }, get: async k => kv.get(k) || null, delete: async k => { kv.delete(k); } } };
  const store = openStore(fs.mkdtempSync(path.join(os.tmpdir(), "transfer-check-")));
  const app = createApp({ store, relay: RELAY });
  const browser = await chromium.launch(), errs = [];
  let relayDown = false;

  async function side(opts, name){
    const ctx = await browser.newContext(opts);
    const answer = async (route, res) => route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
    const asRequest = r => new Request(r.url(), { method: r.method(), headers: r.headers(), body: r.postDataBuffer() || undefined });
    const relayJs = fs.readFileSync(path.join(ROOT, "js/data/relay.js"), "utf8").replace(/RELAY_URL = "[^"]*"/, () => `RELAY_URL = "${RELAY}"`);
    await ctx.route(MAC + "/**", async r => r.request().url().endsWith("js/data/relay.js") ? r.fulfill({ contentType: "text/javascript", body: relayJs }) : answer(r, await app(asRequest(r.request()))));
    await ctx.route(PAGES + "/**", async r => {
      const p = new URL(r.request().url()).pathname.replace(/^\/ExtMatMat_Tracker\//, "") || "index.html";
      if(p === "js/data/relay.js") return r.fulfill({ contentType: "text/javascript", body: relayJs });
      const f = path.join(ROOT, p);
      return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
    });
    await ctx.route(RELAY + "/**", async r => relayDown ? r.abort() : answer(r, await worker.fetch(asRequest(r.request()), env)));
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror", e => errs.push(`${name}: ${e.message}`));
    page.on("console", m => { if(m.type() === "error" && !/favicon|404|ERR_FAILED/.test(m.text())) errs.push(`${name}: ${m.text()}`); });
    page.on("dialog", d => d.accept());
    return page;
  }
  const shot = (page, n) => SHOTS && page.screenshot({ path: path.join(SHOTS, `transfer-${n}.png`) });
  const mac = await side({ viewport: { width: 1280, height: 900 } }, "computer");
  const phone = await side({ ...devices["Pixel 7"] }, "phone");

  /* ---------- the computer ---------- */
  await mac.goto(MAC + "/maturita-matematika-tracker.html#/nastavenia");
  await mac.waitForSelector("#sendCard");
  await mac.evaluate(async () => {
    subsOf("a5").forEach(s => setSubLevel("a5", s.k, 3));
    Object.assign(addNote("a5"), { title: "Žltá ťažká poznámka", body: "TAJNE $x^2$" });
    state.plan.def = planStarter(); state.plan.at = Date.now();
    await save(); render();
  });
  /* the link is caught where the QR code is drawn */
  const send = async () => {
    await mac.evaluate(() => { window.__svg ||= qrSvg; qrSvg = t => { window.__link = t; return window.__svg(t); }; });
    await mac.click('[data-act="send-phone"]');
    await mac.waitForSelector("#sendBox .qr");
    return mac.evaluate(() => window.__link);
  };
  const link = await send();
  await shot(mac, "1-computer");
  ok(/^https:\/\/medardwork\.github\.io\/ExtMatMat_Tracker\/#\/prijat\/[\w-]{22}\/[\w-]{43}$/.test(link), "the QR code holds the app's address, an id and a key");
  const key = link.split("/").pop();
  ok(seen.length === 1 && !seen[0].includes("TAJNE") && !seen[0].includes(key) && !seen[0].includes(Buffer.from(key, "base64url")), "the relay holds neither the text nor the key");

  /* ---------- an empty phone ---------- */
  await phone.goto(link);
  await phone.waitForSelector(".recv-tab");
  await shot(phone, "2-phone");
  ok(await phone.evaluate(k => location.hash === "#/prijat" && !JSON.stringify([navStack, history.state, sessionStorage, localStorage]).includes(k), key), "id and key are gone from the address and the history");
  ok(await phone.evaluate(() => isEmptyState() && !state.plan.def), "nothing changes before the button");
  ok(kv.size === 0, "the relay forgot it after the first download");
  await phone.click('[data-how="all"]');
  const same = async () => JSON.stringify(await mac.evaluate(() => [state.slv, state.notes, state.plan.def])) === JSON.stringify(await phone.evaluate(() => [state.slv, state.notes, state.plan.def]));
  ok(await same(), "an empty phone: levels, notes and the plan are the same as on the computer");
  await phone.goto("about:blank");
  await phone.goto(link);
  await phone.waitForSelector("#recvCard .warn");
  ok(/už bol použitý/.test(await phone.innerText("#recvCard")) && await same(), "the same code again: says it was used, the saved progress stays");

  /* ---------- both sides worked since: combine, and the way back ---------- */
  await phone.evaluate(async () => { addNote("a22").title = "z telefónu"; await save(); });
  await mac.evaluate(async () => { addNote("a22").title = "z počítača"; await save(); });
  await phone.goto("about:blank");
  await phone.goto(await send());
  await phone.waitForSelector('[data-how="both"]');
  await shot(phone, "3-phone-both");
  ok(await phone.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "the preview fits the phone");
  await phone.click('[data-how="both"]');
  await phone.waitForFunction(() => /na ceste do počítača/.test(document.querySelector("#recvCard").innerText));
  await mac.waitForSelector('[data-act="back-use"]');
  await shot(mac, "4-computer-back");
  ok(await mac.evaluate(() => state.notes.a22.length === 1), "the computer changes nothing before the button");
  await mac.evaluate(async () => { addNote("a22").title = "medzitým"; await save(); });
  await mac.click('[data-act="back-use"]');
  ok(await mac.evaluate(() => state.notes.a22.map(n => n.title).sort().join() === "medzitým,z počítača,z telefónu"), "the way back: the phone's note arrives, one written meanwhile stays");
  ok(await phone.evaluate(() => state.notes.a22.map(n => n.title).sort().join() === "z počítača,z telefónu"), "the phone has both notes");
  await phone.click('[data-act="recv-undo"]');
  ok(await phone.evaluate(() => state.notes.a22.map(n => n.title).join() === "z telefónu"), "the phone can take it back");
  await phone.reload(); await phone.waitForTimeout(400);
  ok(await phone.evaluate(() => state.notes.a22.map(n => n.title).join() === "z telefónu"), "… also after a reload");

  /* ---------- what goes wrong ---------- */
  const l2 = await send();
  await phone.goto("about:blank");
  await phone.goto(l2.slice(0, -1) + (l2.endsWith("A") ? "E" : "A"));
  await phone.waitForSelector("#recvCard .warn");
  ok(/nedal odomknúť/.test(await phone.innerText("#recvCard")), "a wrong key opens nothing");
  await phone.goto("about:blank");
  await phone.goto(l2.slice(0, -9));
  ok(/nie je celý/.test(await phone.innerText("#recvCard")), "half a link is refused before anything is downloaded");
  const l3 = await send();
  relayDown = true;
  await phone.goto("about:blank");
  await phone.goto(l3);
  await phone.waitForSelector('[data-act="recv-again"]');
  relayDown = false;
  await phone.click('[data-act="recv-again"]');
  await phone.waitForSelector(".recv-tab");
  ok(true, "no internet: says so, and a second try works");
  relayDown = true;
  await mac.click('[data-act="send-phone"]');
  await mac.waitForSelector("#sendBox .warn");
  ok(await mac.evaluate(() => !document.querySelector('[data-act="send-phone"]').disabled), "the computer without internet: says so, the button works again");
  ok(!errs.length, `no errors, nothing blocked by the Content-Security-Policy${errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""}`);
  await browser.close();
  store.close();
  console.log(bad ? `${bad} problem(s)` : "all ok");
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
