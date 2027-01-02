// Uses the tools the way a reader does: on a phone's width pulls every grip of every prepared example, presses − + ▶, types a formula,
// clicks into tables and pictures, searches the Nástroje page, and pulls with a finger on a phone. About 40 s.
//   node dev/tool-check.js               everything
//   node dev/tool-check.js kruh graf     only the grips of these tools
// dev/check.js looks for what fails to draw; this one for what fails to react.
const { chromium } = require("playwright");
const path = require("path");
const BASE = "file://" + path.resolve(__dirname, "..", "maturita-matematika-tracker.html");
const only = process.argv.slice(2);
let bad = 0;
const ok = (c, what, quiet) => { if(!c) bad++; if(!c || !quiet) console.log(`${c ? "ok  " : "FAIL"} ${what}`); };

async function open(browser, opt){
  const page = await (await browser.newContext(opt)).newPage();
  page.setDefaultTimeout(5000);
  page.errs = [];
  page.on("console", m => { if(m.type() === "error") page.errs.push(m.text()); });
  page.on("pageerror", e => page.errs.push(e.message));
  await page.goto(BASE + "#/nastroje/graf");
  await page.waitForTimeout(700);
  page.go = async (hash, ms = 260) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(ms); };
  /* the tool on the page, its values, and where a grip is on the screen */
  await page.evaluate(() => {
    window.tcSt = () => [...toolLive].find(s => s.root.closest("#toolHost, #lrnBody") && !s.env.thumb);
    window.tcAt = ids => {
      const st = tcSt(), q = gripAt(st, ids), r = st.boardEl.getBoundingClientRect();
      if(!q) return null;
      if(st.board) return [r.left + q[0], r.top + q[1]];
      const p = new DOMPoint(q[0], q[1]).matrixTransform($("svg", st.boardEl).getScreenCTM());
      return [p.x, p.y];
    };
    window.tcGrips = () => {
      const st = tcSt(), r = st.boardEl.getBoundingClientRect();
      st.boardEl.scrollIntoView({block:"center"});
      const all = st.board ? st.grips.map(g => g.ids) : $$("[data-grip]", st.boardEl).map(g => g.dataset.grip);
      return all.filter(g => { const p = tcAt(g), q = st.boardEl.getBoundingClientRect(); return p && p[0] > q.left && p[0] < q.right && p[1] > q.top && p[1] < q.bottom; });
    };
  });
  return page;
}
const P = (page, id) => page.evaluate(id => tcSt().P[id], id);

/* a computer: nothing extra on the picture, only tools whose own points are pulled have grips */
async function quiet(page, list){
  for(const [id, presets, own] of list) for(let i = 0; i < presets; i++){
    await page.go(`#/nastroje/${id}/${i}`, 120);
    const g = await page.evaluate(() => tcGrips());
    ok(own ? g.length : !g.length, `${id} ${i}: on a computer ${own ? "its points are pulled" : "no grips: " + g}`, true);
  }
  return 0;
}

/* every grip: pulled 65 px some way it must change its value and stay within reach of the pointer */
async function grips(page, list){
  let n = 0;
  for(const [id, presets] of list) for(let i = 0; i < presets; i++){
    page.errs.length = 0;
    await page.go(`#/nastroje/${id}/${i}`);
    for(const g of await page.evaluate(() => tcGrips())){
      let moved = false;
      for(const d of [[65, 0], [0, -65], [-65, 0], [0, 65]]){
        const a = await page.evaluate(g => [tcAt(g), g.split(",").map(k => tcSt().P[k]).join()], g);
        if(!a[0]) break;
        await page.mouse.move(a[0][0], a[0][1]); await page.mouse.down();
        await page.mouse.move(a[0][0] + d[0] / 2, a[0][1] + d[1] / 2); await page.mouse.move(a[0][0] + d[0], a[0][1] + d[1]);
        await page.waitForTimeout(40);
        const b = await page.evaluate(g => [tcAt(g), g.split(",").map(k => tcSt().P[k]).join()], g);
        await page.mouse.up();
        if(b[1] === a[1]) continue;
        moved = true;
        const went = b[0] ? (b[0][0] - a[0][0]) * d[0] + (b[0][1] - a[0][1]) * d[1] : 0;
        ok(went > 0, `${id} ${i}: grip ${g} goes the way it is pulled`, true);
        break;
      }
      n++;
      ok(moved, `${id} ${i}: grip ${g} can be pulled`, true);
    }
    ok(!page.errs.length, `${id} ${i}: no console errors ${page.errs.slice(0, 2).join(" | ")}`, true);
  }
  return n;
}

async function controls(page){
  await page.go("#/nastroje/kruh/0");
  const r0 = await P(page, "r"), by = '[data-bp="r"][data-by="1"]';
  await page.click(by);
  ok(await P(page, "r") === r0 + .5 && await page.inputValue('[data-pn="r"]') === "4,5", "+ adds one step");
  await page.hover('[data-bp="alfa"][data-by="1"]'); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up();
  const held = await P(page, "alfa");
  ok(held >= 75, "holding + goes on");
  await page.waitForTimeout(200);
  ok(await P(page, "alfa") === held, "letting go stops it");
  await page.click('[data-play="alfa"]'); await page.waitForTimeout(400);
  const a = await P(page, "alfa");
  ok(a > held, "▶ moves the value");
  await page.click('[data-play="alfa"]');
  const b = await P(page, "alfa"); await page.waitForTimeout(200);
  ok(await P(page, "alfa") === b, "▶ again stops it");
  await page.go("#/nastroje/rozdelenie/0");
  const n0 = await P(page, "n");
  await page.click('[data-play="n"]'); await page.waitForTimeout(8900);
  ok(await P(page, "n") === n0 && !await page.$(".tw-play.on"), "▶ comes back to where it began");

  await page.go("#/nastroje/graf/1", 500);
  ok(await page.inputValue('[data-wi="0"]') === "ax² + bx + c", "a formula is shown the way it is written by hand");
  await page.fill('[data-wi="0"]', "y = ");
  await page.click('[data-wk="0"][data-k="√("]'); await page.keyboard.type("x)+2x"); await page.waitForTimeout(600);
  ok(await page.evaluate(() => Math.abs(tcSt().h.scan().F[0](9) - 21) < 1e-9), "y = √(x)+2x is understood");

  await page.go("#/nastroje/sustavy/0");
  await page.click('[data-rad="1"]');
  ok(await P(page, "n") === 47, "a click on a binary digit flips it");
  await page.go("#/nastroje/vyroky/0");
  await page.click('[data-row="1"]');
  ok(await P(page, "a") === true && await P(page, "b") === false, "a click on a row sets its truth values");

  await page.go("#/nastroje/statistika/0");
  const data = () => page.evaluate(() => tcSt().data.join());
  let box = await page.evaluate(() => { const r = $("svg", tcSt().boardEl).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  await page.mouse.click(box[0] + box[2] * .9, box[1] + box[3] * .5);
  ok((await data()).split(",").length === 8, "a click above the axis adds a value");
  const dot = await page.evaluate(() => { const r = $('.st-dot[data-i="7"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.mouse.move(...dot); await page.mouse.down(); await page.mouse.move(dot[0], box[1] - 10, {steps:4}); await page.mouse.up();
  ok(await data() === "2,3,3,4,5,6,8", "a dot pulled out of the picture goes away, no other comes");

  await page.go("#/nastroje/regresia/0");
  const pts = () => page.evaluate(() => tcSt().data.d.length);
  box = await page.evaluate(() => { const r = $("svg", tcSt().boardEl).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  const k = await pts();
  await page.mouse.click(box[0] + box[2] * .3, box[1] + box[3] * .2);
  ok(await pts() === k + 1, "a click on an empty place adds a point");
  const pt = await page.evaluate(i => { const r = $(`[data-drag="${i}"]`, tcSt().boardEl).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, k);
  await page.mouse.move(...pt); await page.mouse.down(); await page.mouse.move(pt[0], box[1] - 20, {steps:4}); await page.mouse.up();
  ok(await pts() === k, "a point pulled out of the picture goes away");

  await page.go("#/nastroje", 1200);
  await page.fill(".tool-find", "talesova veta"); await page.click(".tool-hit >> nth=0"); await page.waitForTimeout(400);
  ok(await page.evaluate(() => location.hash === "#/nastroje/kruh/5" && $(".tool-presets .active").textContent === "Tálesova veta"), "the search opens the right example");
  ok(!page.errs.length, "no console errors " + page.errs.slice(0, 3).join(" | "));
}

/* a finger: the grip follows, the page does not scroll, a card does not turn */
async function phone(browser){
  const page = await open(browser, { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true });
  const cdp = await page.context().newCDPSession(page);
  const pull = async (x, y, dx, dy) => {
    await cdp.send("Input.dispatchTouchEvent", { type:"touchStart", touchPoints:[{ x, y }] });
    for(let i = 1; i <= 6; i++) await cdp.send("Input.dispatchTouchEvent", { type:"touchMove", touchPoints:[{ x:x + dx * i / 6, y:y + dy * i / 6 }] });
    await cdp.send("Input.dispatchTouchEvent", { type:"touchEnd", touchPoints:[] });
    await page.waitForTimeout(150);
  };
  for(const [hash, g, d] of [["#/nastroje/utvary/1", "posun,v", [0, -40]], ["#/nastroje/graf/2", "m,n", [0, -50]], ["#/uc/a22", null, [0, -45]]]){
    await page.go(hash, 900);
    /* theory cards: turn to the first one whose tool has a grip */
    let ids = g;
    for(let i = 0; !ids && i < 8; i++){
      ids = await page.evaluate(() => { const s = tcSt(); return s && s.grips && s.grips.length ? s.grips[0].ids : null; });
      if(!ids) await pull(330, 110, -260, 0);
    }
    if(!ids){ ok(false, hash + ": a grip in the theory"); continue; }
    await page.evaluate(() => tcSt().boardEl.scrollIntoView({block:"center"})); await page.waitForTimeout(150);
    const see = () => page.evaluate(ids => ({v:ids.split(",").map(k => tcSt().P[k]).join(), y:scrollY, h:location.hash, at:tcAt(ids)}), ids);
    const a = await see();
    await pull(a.at[0], a.at[1], ...d);
    const b = await see();
    ok(a.v !== b.v && a.y === b.y && a.h === b.h, `${hash}: a finger pulls ${ids} (${a.v} → ${b.v}) and the page stays`);
  }
  ok(!page.errs.length, "phone: no console errors " + page.errs.slice(0, 3).join(" | "));
}

(async () => {
  const browser = await chromium.launch(), wide = { viewport: { width: 1280, height: 900 } };
  const pages = await Promise.all([0, 1, 2, 3, 4, 5].map(k => open(browser, k < 4 ? { viewport: { width: 390, height: 900 } } : wide)));
  const list = (await pages[0].evaluate(() => Object.values(TOOLS).map(t => [t.id, (t.presets || []).length, !!t.grips]))).filter(t => !only.length || only.includes(t[0]));
  const work = pages.slice(0, 4).map((p, k) => grips(p, list.filter((t, i) => i % 4 === k)));
  work.push(quiet(pages[5], list));
  if(!only.length) work.push(controls(pages[4]).then(() => 0), phone(browser).then(() => 0));
  const n = (await Promise.all(work)).reduce((a, b) => a + b, 0);
  console.log(`${n} grips pulled in ${list.length} tools`);
  await browser.close();
  console.log(bad ? `${bad} problem(s)` : "all good");
  process.exit(bad ? 1 : 0);
})();
