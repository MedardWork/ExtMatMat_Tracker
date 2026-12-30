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
  let relayDown = false, ip = 0;
  const fromAnywhere = r => { r.headers.set("cf-connecting-ip", String(++ip)); return r; };   /* the polling is sped up here, past the relay's limit per address */

  async function side(opts, name, br = browser){
    const ctx = await br.newContext(opts);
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
    await ctx.route(RELAY + "/**", async r => relayDown ? r.abort() : answer(r, await worker.fetch(fromAnywhere(asRequest(r.request())), env)));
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
    await mac.evaluate(() => { syncPoll = 200; window.__svg ||= qrSvg; qrSvg = t => { window.__link = t; return window.__svg(t); }; });
    if(!(await mac.$('[data-act="send-phone"]'))) await mac.click('[data-act="send-hide"]');
    await mac.click('[data-act="send-phone"]');
    await mac.waitForSelector("#sendBox .qr");
    return mac.evaluate(() => window.__link);
  };
  const open = async (link, wait = ".recv-tab") => {
    await phone.goto("about:blank");
    await phone.goto(link);
    await phone.waitForSelector(wait);
    await phone.evaluate(() => { syncPoll = 200; });
  };
  const choose = async how => { await phone.click(`[data-how="${how}"]`); await phone.waitForSelector("text=Počítač je hotový"); await mac.waitForSelector("text=Hotovo, počítač a telefón majú rovnaký postup"); };
  const notes = (page, id = "a22") => page.evaluate(id => notesOf(id).map(n => n.title).sort().join(), id);
  const add = (page, title) => page.evaluate(async t => { addNote("a22").title = t; await save(); }, title);

  const link = await send();
  await shot(mac, "1-computer");
  ok(/^https:\/\/medardwork\.github\.io\/ExtMatMat_Tracker\/#\/prijat\/[\w-]{22}\/[\w-]{43}$/.test(link), "the QR code holds the app's address, an id and a key");
  const key = link.split("/").pop();
  ok(seen.length === 1 && !seen[0].includes("TAJNE") && !seen[0].includes(key) && !seen[0].includes(Buffer.from(key, "base64url")), "the relay holds neither the text nor the key");

  /* ---------- an empty phone ---------- */
  await open(link);
  ok(await phone.evaluate(k => location.hash === "#/prijat" && !JSON.stringify([navStack, history.state, sessionStorage, localStorage]).includes(k), key), "id and key are gone from the address and the history");
  ok(await phone.evaluate(() => isEmptyState() && !state.plan.def && document.querySelectorAll(".sync-opt").length === 1), "an empty phone: only the computer's version is offered, nothing changes before the button");
  ok(!kv.has(link.split("/").at(-2)), "the relay forgot it after the first download");
  await choose("mac");
  const same = async () => JSON.stringify(await mac.evaluate(() => [state.slv, state.notes, state.plan.def])) === JSON.stringify(await phone.evaluate(() => [state.slv, state.notes, state.plan.def]));
  ok(await same(), "levels, notes and the plan are the same on both, both say it is done");
  ok(/verzia z počítača/.test(await mac.innerText("#sendBox")) && /nič nezmenilo/.test(await mac.innerText("#sendBox")) && /Poznámky: 1 nová/.test(await phone.innerText("#recvCard")), "each side says which version was used and what changed there");
  ok(kv.size === 0, "nothing is left on the relay");
  await open(link, "#recvCard .warn");
  ok(/už bol použitý/.test(await phone.innerText("#recvCard")) && await same(), "the same code again: says it was used, the saved progress stays");

  /* ---------- both sides worked since ---------- */
  await add(phone, "z telefónu"); await mac.waitForTimeout(20); await add(mac, "z počítača");
  await open(await send());
  await shot(phone, "2-phone-choice");
  ok(await phone.evaluate(() => document.querySelectorAll(".sync-opt").length === 3 && /novšia/.test(document.querySelector(".recv-tab .when td").innerText)), "three choices; the computer's version is marked as the newer one");
  ok(await phone.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "the preview fits the phone");
  await add(mac, "medzitým");
  await choose("both");
  await shot(phone, "3-phone-done"); await shot(mac, "4-computer-done");
  ok(await notes(mac) === "medzitým,z počítača,z telefónu" && await notes(phone) === "z počítača,z telefónu", "Spojiť: the notes of both on both, one written meanwhile on the computer stays");
  await mac.click('[data-act="send-undo"]');
  ok(await notes(mac) === "medzitým,z počítača", "the computer can take it back");
  await phone.click('[data-act="recv-undo"]');
  await phone.reload(); await phone.waitForTimeout(400);
  ok(await notes(phone) === "z telefónu", "the phone can take it back, also after a reload");
  await open(await send());
  await mac.evaluate(() => { location.hash = "#/temy/a"; });
  await phone.click('[data-how="phone"]');
  await mac.waitForFunction(() => /Hotovo/.test(document.querySelector("#toast").innerText));   /* not the toast of the undo above */
  ok(await notes(mac) === "z telefónu" && await notes(phone) === "z telefónu" && /Hotovo/.test(await mac.innerText("#toast")), "Z telefónu: the computer has the phone's version and says so on any page");
  await mac.evaluate(() => { location.hash = "#/nastavenia"; });
  await mac.waitForSelector("text=verzia z telefónu");

  /* ---------- the computer in an ordinary browser: the web app, also in a narrow window ---------- */
  {
    const web = await side({ viewport: { width: 1280, height: 900 } }, "browser");
    await web.goto(PAGES + "/ExtMatMat_Tracker/#/nastavenia");
    for(const w of [1280, 420]){
      await web.setViewportSize({ width: w, height: 800 });
      await web.reload();
      await web.waitForSelector("#sendCard");
      await web.evaluate(async w => { syncPoll = 200; addNote("a22").title = "prehliadač " + w; await save(); const f = qrSvg; qrSvg = t => { window.__link = t; return f(t); }; }, w);
      await web.click('[data-act="send-phone"]');
      await web.waitForSelector("#sendBox .qr");
      await open(await web.evaluate(() => window.__link));
      await phone.click('[data-how="both"]');
      await phone.waitForSelector("text=Počítač je hotový");
      await web.waitForSelector("text=Hotovo, počítač a telefón majú rovnaký postup");
      const a = await notes(web), b = await notes(phone);
      ok(a === b && a.includes("prehliadač " + w) && a.includes("z telefónu"), `the web app in a computer's browser, ${w} px wide: both have the notes of both, both say it is done`);
    }
  }

  /* ---------- the app's own scanner: the code as a picture in front of a made-up camera ---------- */
  {
    const l = await send(), q = require("../vendor/qrcode/qrcode.js")(0, "M");
    q.addData(l); q.make();
    const S = 480, n = q.getModuleCount(), cell = Math.floor(S / (n + 12)), off = Math.floor((S - n * cell) / 2), y = Buffer.alloc(S * S, 235);
    for(let r = 0; r < n * cell; r++) for(let c = 0; c < n * cell; c++) if(q.isDark(Math.floor(r / cell), Math.floor(c / cell))) y[(r + off) * S + c + off] = 16;
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "transfer-cam-")), "qr.y4m"), frame = Buffer.concat([Buffer.from("FRAME\n"), y, Buffer.alloc(S * S / 2, 128)]);
    fs.writeFileSync(f, Buffer.concat([Buffer.from(`YUV4MPEG2 W${S} H${S} F10:1 Ip A1:1 C420jpeg\n`), ...Array(10).fill(frame)]));
    const cam = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-video-capture=" + f] });
    const p2 = await side({ ...devices["Pixel 7"] }, "scanner", cam);
    await p2.goto(PAGES + "/ExtMatMat_Tracker/#/");
    await p2.click('[data-act="menu-open"]');
    await p2.click('#sheet [data-act="scan-open"]');
    await p2.waitForSelector(".sync-opt", { timeout: 15000 });
    ok(await p2.evaluate(() => !scan && !document.querySelector("video")), "☰ → Zosúladiť s počítačom: the camera reads the code, the choice appears, the camera is off");
    await cam.close();
    await phone.goto(PAGES + "/ExtMatMat_Tracker/#/nastavenia");
    await phone.click('#sendCard [data-act="scan-open"]');
    await phone.waitForSelector("#recvCard .warn");
    ok(/[Ff]otoaparát/.test(await phone.innerText("#recvCard .warn")), "no camera: says so");
  }

  /* ---------- what goes wrong ---------- */
  const l2 = await send();
  await open(l2.slice(0, -1) + (l2.endsWith("A") ? "E" : "A"), "#recvCard .warn");
  ok(/nedal odomknúť/.test(await phone.innerText("#recvCard")), "a wrong key opens nothing");
  await open(l2.slice(0, -9), "#recvCard .warn");
  ok(/nie je celý/.test(await phone.innerText("#recvCard")), "half a link is refused before anything is downloaded");
  const l3 = await send();
  relayDown = true;
  await open(l3, '[data-act="recv-again"]');
  relayDown = false;
  await phone.click('[data-act="recv-again"]');
  await phone.waitForSelector(".recv-tab");
  relayDown = true;
  await phone.click('[data-how="both"]');
  await phone.waitForSelector('[data-act="back-again"]');
  relayDown = false;
  await phone.click('[data-act="back-again"]');
  await phone.waitForSelector("text=Počítač je hotový");
  ok(true, "no internet while loading or answering: says so, and a second try works");
  await send();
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
