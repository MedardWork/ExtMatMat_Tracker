// Drives the phone pages (js/phone/) in a real browser at 360 × 640 with touch:
//   node dev/phone-check.js            about 25 s
//   node dev/phone-check.js cards      every card of the full-screen theory instead (all topics, about 1 min):
//                                      nothing wider than the screen, every tool mounted, no console errors
// Starts from an empty save with the starter plan, file://.
const { chromium } = require("playwright");
const path = require("path");
const BASE = "file://" + path.resolve(__dirname, "..", "maturita-matematika-tracker.html");
let bad = 0;
const ok = (c, what) => { if(!c) bad++; console.log(`${c ? "ok  " : "FAIL"} ${what}`); };

async function open(browser, w, h){
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  page.errs = [];
  page.on("console", m => { if(m.type() === "error") page.errs.push(m.text()); });
  page.on("pageerror", e => page.errs.push(e.message));
  await page.goto(BASE + "#/");
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    state.plan.def = planStarter(); state.plan.at = Date.now();
    for(const id of ["a5", "a22", "a29"]) subsOf(id).forEach((s, i) => setSubLevel(id, s.k, 2 + i % 2));
    save(); render();
  });
  return { ctx, page };
}

async function cards(browser){
  const parts = 4;
  const res = await Promise.all(Array.from({ length: parts }, async (_, p) => {
    const { page } = await open(browser, 375, 667);
    const ids = (await page.evaluate(() => THEORY_LIST)).filter((_, i) => i % parts === p), out = [];
    let n = 0;
    for(const id of ids){
      await page.evaluate(id => { location.hash = "#/uc/" + id; }, id);
      await page.waitForFunction(id => deck && deck.id === id && document.querySelector(".lrn-card"), id);
      const r = await page.evaluate(async () => {
        const out = [], frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        for(let i = 0; i < deck.cards.length; i++){
          deck.i = i; deckDraw(0); await frame(); await frame();
          const b = document.querySelector("#lrnBody"), wide = b.scrollWidth - b.clientWidth;
          const off = [...b.querySelectorAll(".tw[data-tool]")].some(t => !t.dataset.on);
          if(wide > 1 || off || b.querySelector(".katex-error")) out.push(`card ${i}: ${wide > 1 ? wide + " px too wide" : off ? "a tool did not start" : "a broken formula"}`);
        }
        return { n: deck.cards.length, out };
      });
      n += r.n;
      r.out.forEach(x => out.push(`${id} ${x}`));
      page.errs.splice(0).forEach(e => out.push(`${id} ${e.slice(0, 160)}`));
    }
    return { n, out };
  }));
  const out = res.flatMap(r => r.out);
  out.forEach(x => console.log("  " + x));
  ok(!out.length, `${res.reduce((a, r) => a + r.n, 0)} cards of all topics fit and work`);
}

async function pages(browser){
  const { ctx, page } = await open(browser, 360, 640);
  const cdp = await ctx.newCDPSession(page);
  const ev = (f, a) => page.evaluate(f, a), wait = ms => page.waitForTimeout(ms);
  const go = async h => { await ev(h => { location.hash = h; }, h); await wait(450); };
  const swipe = async (x1, y1, x2, y2) => {
    const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    await touch("touchStart", x1, y1);
    for(let i = 1; i <= 5; i++) await touch("touchMove", x1 + (x2 - x1) * i / 5, y1 + (y2 - y1) * i / 5);
    await touch("touchEnd");
    await wait(280);
  };

  /* ---------- Dnes, sheets ---------- */
  ok(await ev(() => !!document.querySelector(".hero-t h2") && document.querySelectorAll(".mainnav a, .mainnav button").length === 7
    && [...document.querySelectorAll(".mainnav > *")].filter(e => e.offsetParent).length === 5), "Dnes: the current topic as a card, five buttons in the bottom bar");
  await page.click(".nav-learn"); await wait(280);
  ok(await ev(() => !!sheet && document.querySelectorAll("#sheet .ph-row").length >= 5), "Učiť sa opens its sheet");
  const y = await ev(() => document.querySelector(".sheet-top").getBoundingClientRect().top + 15);
  await swipe(150, y, 150, y + 200);
  ok(await ev(() => !sheet && document.querySelector("#sheet").hidden), "pulling a sheet down closes it");
  await go("#/temy/a");
  const area = await ev(() => ui.area);
  await swipe(300, 420, 60, 425);
  ok(await ev(a => ui.area !== a && document.querySelectorAll("#list .area").length === 1, area), "Témy: one block at a time, a swipe goes to the next");
  await page.fill(".list-tools .search", "parab"); await wait(100);
  ok(await ev(() => !!document.querySelector("#row-a22")), "a search looks through all blocks");
  await page.click("#row-a22 .row-lv"); await wait(250);
  await page.click("#sheet .lv-sub:last-child .b4");
  ok(await ev(() => !!sheet && subLv("a22", subsOf("a22").pop().k) === 4 && document.querySelector("#sheet .lv-sub:last-child .b4").getAttribute("aria-pressed") === "true"), "the level sheet sets a subtopic and stays open");
  await page.click(".sheet-x");

  /* ---------- theory as cards ---------- */
  await go("#/");
  await go("#/uc/a22"); await wait(300);
  const i0 = await ev(() => deck.i);
  await swipe(300, 110, 60, 110);
  ok(await ev(() => deck.i) === i0 + 1, "a swipe turns the card");
  const s = await ev(() => { const b = document.querySelector("#lrnBody input[type=range]"); b.scrollIntoView({ block: "center" }); const q = b.getBoundingClientRect(); return [q.left, q.top + q.height / 2, q.width, [...toolLive][0].P.a]; });
  await swipe(s[0] + s[2] * .8, s[1], s[0] + s[2] * .3, s[1]);
  ok(await ev(([i, a]) => deck.i === i && [...toolLive][0].P.a !== a, [i0 + 1, s[3]]), "a slider moves its value, not the card");
  await page.click('[data-act="lrn-close"]'); await wait(600);
  ok(await ev(() => location.hash === "#/"), "× goes back where it was opened");
  await go("#/uc/a22"); await wait(300);
  ok(await ev(() => deck.i) === i0 + 1, "it opens at the card last read");
  const depth = await ev(() => navStack.length);
  await ev(() => { deck.i = deck.cards.length - 1; deckDraw(1); });
  await page.click('[data-h^="#/cvic"]'); await wait(600);
  ok(await ev(d => location.hash === "#/cvic/a22" && navStack.length === d, depth), "practice from the end of the theory takes its place in the history");

  /* ---------- practice ---------- */
  await page.click('[data-act="lrn-close"]'); await wait(600);
  await go("#/cvic/a29"); await wait(200);
  await page.click('.kp [data-c="1"]'); await page.click('.kp [data-c="0"]'); await page.click('.kp [data-c=";"]'); await page.click('.kp [data-c="1"]'); await page.click('.kp [data-c="3"]');
  await page.click('.kp [data-c="bs"]'); await page.click('.kp [data-c="2"]');
  ok(await ev(() => document.querySelector("#lrnBody .ex-in").value === "10; 12" && document.querySelector("#lrnBody .ex-in").inputMode === "none"), "the keypad types the answer, the phone's keyboard stays away");
  await page.click('.lrn-foot [data-act="ex-check"]'); await wait(100);
  ok(await ev(() => document.querySelector("#lrnFoot").classList.contains("r-ok") && state.ex[prac.items[0].k].r === "ok"), "a right answer is marked ✓ and kept");
  await page.click('.lrn-foot [data-act="prac-next"]'); await wait(80);
  await page.click('.lrn-help [data-act="ex-give"]'); await wait(80);
  ok(await ev(() => state.ex[prac.items[1].k].r === "bad" && !document.querySelector("#lrnBody .th-ex-res").hidden), "Neviem shows the solution, marked ✗");
  const badK = await ev(() => prac.items[1].k);
  await go("#/"); await go("#/cvic/a29"); await wait(200);
  ok(await ev(k => prac.items.some(it => it.k === k) && !exOf(k), badK), "the next round asks it again");
  await go("#/");
  ok(await ev(k => exOf(k).r === "bad", badK), "leaving a round keeps the marks from before");
  await go("#/cvic/mix"); await wait(300);
  ok(await ev(() => prac.items.length === PRAC_N && new Set(prac.items.map(it => it.tid)).size > 1), "Miešaná desiatka: ten examples of several topics");

  /* ---------- note, stopwatch ---------- */
  await page.click(".lrn-note"); await wait(250);
  await page.fill("#qnBody", "Pozor na podmienky."); await page.click('[data-act="qn-save"]'); await wait(100);
  ok(await ev(() => { const t = prac.items[0]; return (state.notes[t.tid] || []).some(n => n.body === "Pozor na podmienky." && n.sub === t.sec.k) && !!document.querySelector(".lrn"); }), "a quick note is saved to the subtopic without leaving the round");
  await go("#/");
  await ev(() => { ecTimer = { k: "2019/14", t: "a22", at0: Date.now() - 93000 }; ecTimerSave(); });
  await page.click('#ecTimerBar [data-r="ok"]');
  ok(await ev(() => !ecTimer && ecRunsOf("2019/14").length === 1 && document.querySelector("#ecTimerBar").hidden), "the stopwatch bar records a past task");

  /* ---------- widths ---------- */
  for(const h of ["#/", "#/temy/a", "#/temy/c", "#/tema/a22/podtemy", "#/tema/a22/precvic", "#/tema/a22/poznamky", "#/tema/a22/teoria", "#/kalendar/t", "#/kalendar/m", "#/kalendar/s", "#/pokrok", "#/nastroje", "#/nastavenia"]){
    await go(h);
    const over = await ev(() => document.documentElement.scrollWidth - 360);
    if(over > 0) ok(false, `${h} is ${over} px too wide`);
  }
  for(const p of ["plan", "temy", "testy"]){
    await go("#/pokrok"); await page.click(`.seg-tabs [data-k="${p}"]`); await wait(100);
    const over = await ev(() => document.documentElement.scrollWidth - 360);
    if(over > 0) ok(false, `Pokrok, ${p} is ${over} px too wide`);
  }
  await go("#/uc/a29");
  await page.setViewportSize({ width: 1100, height: 700 }); await wait(700);
  ok(await ev(() => ui.route.view === "tema" && !!document.querySelector("#thMain .th-sec") && !!document.querySelector(".appbar").offsetHeight), "in a wide window the same link is the Teória tab");
  await go("#/");
  ok(await ev(() => !!document.querySelector("#planToday") && !document.querySelector(".nav-learn").offsetParent && !document.querySelector(".bar-btn").offsetParent && !document.querySelector("#barTitle").offsetParent), "and nothing of the phone's frame shows there");
  ok(!page.errs.length, `no console errors${page.errs.length ? ": " + page.errs.slice(0, 3).join(" | ") : ""}`);
}

(async () => {
  const browser = await chromium.launch();
  await (process.argv[2] === "cards" ? cards : pages)(browser);
  await browser.close();
  console.log(bad ? `${bad} failed` : "all ok");
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL", e.message.slice(0, 400)); process.exit(1); });
