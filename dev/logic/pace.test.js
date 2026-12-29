/* Pace, finish dates, the measured rate and its forecast. The numbers follow by hand from fixtures/plan.json:
   week 1: a5 (Mon, Tue), a6 (Wed, Thu), a7 (Fri); week 2: a8 3, a9 2, a10 1; week 3: a12 6, opak:a5 0,5 (does not fit);
   week 4: a13 2, test t1 1 (30 Jan), opak:a6 0,5. */
const test = require("node:test"), assert = require("node:assert/strict");
const {openApp, fixture} = require("./app.js");
const plan = JSON.parse(fixture("plan.json")), two = JSON.parse(fixture("plan-two-exams.json"));
const rate = (app, id, v = 3) => app.run(a => { setLevel(a.id, a.v); planSyncDone(); }, {id, v});
const pace = (app, tr) => app.run(tr => { const p = planPace(tr === null ? undefined : tr); return {ex:p.ex, done:p.done, delta:p.delta, open:p.open.map(x => x.id)}; }, tr === undefined ? null : tr);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} should be ${b}`);

test("an item is expected only after its last day", () => {
  const app = openApp({plan, today:"2027-01-05"});
  assert.deepEqual(pace(app), {ex:0, done:0, delta:0, open:[]}, "a5 still runs on its last day");
  app.setToday("2027-01-06");
  assert.deepEqual(pace(app), {ex:2, done:0, delta:-2, open:["a5"]});
});

test("a topic counts from 'ide to'; 'neviem' and 'slabo' count nothing", () => {
  const app = openApp({plan, today:"2027-01-08"});
  rate(app, "a5"); rate(app, "a6", 2); rate(app, "a8", 1);
  assert.deepEqual(pace(app), {ex:4, done:2, delta:-2, open:["a6"]});
});

test("finished early is a lead, finished on its own days is on time", () => {
  const app = openApp({plan, today:"2027-01-08"});
  rate(app, "a5"); rate(app, "a6"); rate(app, "a7");
  assert.equal(pace(app).delta, 0);
  rate(app, "a8");
  assert.deepEqual(pace(app), {ex:5, done:8, delta:3, open:[]});
});

test("what did not fit into its week is late only after the next week", () => {
  const app = openApp({plan, today:"2027-01-31"});
  assert.ok(!pace(app).open.includes("opak:a5"));
  app.setToday("2027-02-01");
  assert.ok(pace(app).open.includes("opak:a5"));
});

test("a review is done by a note, a diary entry or a scored test from its week on", () => {
  const st = app => app.run(() => planStatus(PLAN_ITEMS.find(x => x.id === "opak:a5")));
  const ways = {
    note: () => { addNote("a5").body = "zopakované"; },
    diary: () => { addLog(todayIso(), "zopakované", [{t:"a5"}]); },
    test: () => { const x = addTest("a5"); addNote("a5", "", x.id).res = "bad"; }
  };
  for(const k in ways){
    const early = openApp({plan, today:"2027-01-17"}), ok = openApp({plan, today:"2027-01-18"});
    early.run(ways[k]); ok.run(ways[k]);
    assert.deepEqual([k, st(early), st(ok)], [k, 0, 2]);
  }
  const empty = openApp({plan, today:"2027-01-18"});
  empty.run(() => { addNote("a5"); addTest("a5"); });
  assert.equal(st(empty), 0, "an empty note or a test without marks is not a review");
});

test("a plan test is done once it has points, 0 included", () => {
  const app = openApp({plan, today:"2027-01-31"}), st = () => app.run(() => planStatus(PLAN_ITEMS.find(x => x.id === "t1")));
  assert.equal(st(), 0);
  app.run(() => { state.plan.tests.t1 = {s:0, at:1}; });
  assert.equal(st(), 2);
});

test("the finish day is the day of the last rating, and goes away when the level drops", () => {
  const app = openApp({plan, today:"2027-01-05"}), at = () => app.run(() => planDoneAt("a5"));
  app.run(() => setLevel("a5", 3));
  app.setToday("2027-01-08");
  app.run(() => planSyncDone());
  assert.equal(at(), "2027-01-05");
  rate(app, "a5", 2);
  assert.equal(at(), null);
});

test("measured rate, pace needed, forecast and cut line", () => {
  const app = openApp({plan, today:"2027-01-05"});
  rate(app, "a5"); app.setToday("2027-01-07"); rate(app, "a6");
  app.setToday("2027-01-11");
  const m = app.run(() => { const m = planMeasured(); return {...m, fc:{rate:m.fc.rate, at:Object.fromEntries(m.fc.items.map(i => [i.x.id, i.at])), cut:m.fc.cut.map(x => x.id)}}; });
  assert.equal(m.days, 8);
  near(m.rate, 3.5);                      /* 4 sessions in 8 days */
  assert.equal(m.left, 17);
  assert.equal(m.ends[""], "2027-01-31");
  near(m.need, 17 / 3);                   /* 17 sessions, the test's one included, in the 3 weeks to 31 Jan */
  assert.equal(m.fc.at.a7, "2027-01-12"); /* 1 session at half a session a day */
  assert.equal(m.fc.at.a8, "2027-01-18");
  assert.equal(m.fc.at.a10, "2027-01-24");
  assert.deepEqual(m.fc.cut, ["a12", "opak:a5", "a13", "opak:a6"], "the test has a fixed day and is never cut");
});

test("nothing finished: no rate, everything under the line; before the plan starts there is no measure", () => {
  const app = openApp({plan, today:"2027-01-11"});
  assert.deepEqual(app.run(() => { const m = planMeasured(); return [m.rate, m.fc.cut.length]; }), [0, 10]);
  assert.match(app.run(() => planMeasuredText()), /nedá sa odhadnúť/);
  app.setToday("2027-01-03");
  assert.equal(app.run(() => planMeasured()), null);
});

test("at the pace needed the forecast cuts nothing, just below it something (tracks interleaved)", () => {
  for(const p of [plan, two]){
    const app = openApp({plan:p, today:"2027-01-04"});
    const [need, at, below] = app.run(() => { const m = planMeasured(), n = r => planForecast(r, m.ends).cut.length; return [m.need, n(m.need), n(m.need * 0.99)]; });
    assert.equal(at, 0, `need ${need}`);
    assert.ok(below > 0);
  }
});

test("two exams: each has its own deadline, pace and rate", () => {
  const app = openApp({plan:two, today:"2027-01-07"});
  rate(app, "c1");
  app.setToday("2027-01-11");
  assert.deepEqual(pace(app), {ex:7, done:2, delta:-5, open:["a5"]});
  assert.deepEqual(pace(app, ""), {ex:5, done:0, delta:-5, open:["a5"]});
  assert.deepEqual(pace(app, "druha"), {ex:2, done:2, delta:0, open:[]});
  const m = app.run(() => planMeasured());
  assert.deepEqual(m.ends, {"":"2027-01-24", druha:"2027-01-31"});
  near(m.rates[""], 0); near(m.rates.druha, 1.75);
  near(m.needs[""], 6); near(m.needs.druha, 2.5);     /* 12 sessions in 2 weeks; 7,5 in 3 */
});

test("a topic outside the chosen scope neither helps nor hurts", () => {
  const app = openApp({plan, today:"2027-02-01"});
  const r = app.run(() => { state.prefs.scope = "min"; const out = PLAN_ITEMS.filter(x => !planItemIn(x)).map(x => x.id); return {out, open:planPace().open.map(x => x.id)}; });
  assert.ok(r.out.length > 0);
  assert.ok(r.out.every(id => !r.open.includes(id)));
});

test("review queue: exam points × weakness, only for topics already studied", () => {
  const app = openApp({plan, today:"2027-01-11"});
  const has = id => app.run(id => { const q = reviewQueue(), o = q.find(o => o.id === id); return o ? {weak:o.weak, ok:Math.abs(o.pri - o.pts * o.weak) < 1e-9} : null; }, id);
  rate(app, "a7", 2); rate(app, "a13", 1);
  assert.ok(has("a7"), "its days have begun and it is weak");
  assert.equal(has("a13"), null, "still ahead in the plan: only a first guess");
  app.run(() => { const x = addTest("a7"); ["ok", "bad", "bad", "bad"].forEach(r => { addNote("a7", "", x.id).res = r; }); });
  assert.deepEqual(has("a7"), {weak:0.75, ok:true}, "the last test wins over the level");
  app.run(() => { const x = addTest("a7"); x.c++; addNote("a7", "", x.id).res = "ok"; });
  assert.equal(has("a7"), null);
});
